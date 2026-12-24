'use client';

import React, { useEffect, useState } from 'react';
import { Lock, Unlock, ShieldCheck, Users, Clock, CheckCircle2, RotateCcw, AlertTriangle } from 'lucide-react';

interface SimAttempt {
  user: string;
  status: 'LOCKED' | 'REJECTED';
  message: string;
  bookingId?: string;
}

export default function TatkalLockSimulator() {
  const [aadhaar, setAadhaar] = useState('123456789012');
  const [mobile, setMobile] = useState('9876543210');
  const [otp, setOtp] = useState('123456');
  const [aadhaarVerified, setAadhaarVerified] = useState(false);

  const [trainNo] = useState('12675');
  const [travelClass] = useState('3A');
  const [attempts, setAttempts] = useState<SimAttempt[]>([]);
  const [activeHold, setActiveHold] = useState<{
    bookingId: string;
    lockExpiresAt: string;
    paymentOrderId: string;
  } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [outcome, setOutcome] = useState<{
    status: string;
    message: string;
    pnr?: string;
    refundRefId?: string;
  } | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!activeHold) {
      setSecondsLeft(0);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, Math.ceil((new Date(activeHold.lockExpiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [activeHold]);

  const handleVerifyAadhaar = async () => {
    const res = await fetch('/api/auth/aadhaar-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aadhaarNumber: aadhaar, mobile, otp }),
    });
    const d = await res.json();
    if (d.success && d.aadhaarVerified) {
      setAadhaarVerified(true);
    }
  };

  const handleRunRaceSimulation = async () => {
    setRunning(true);
    setOutcome(null);
    setActiveHold(null);
    setAttempts([]);
    const journeyDate = new Date().toISOString().slice(0, 10);

    try {
      await fetch('/api/admin/tatkal-monitor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset_sim',
          trainNo,
          journeyDate,
          travelClass,
          totalSeats: 1,
        }),
      });

      const users = Array.from({ length: 10 }, (_, i) => `User_${i + 1}`);
      const results = await Promise.all(
        users.map(async (u) => {
          const res = await fetch('/api/bookings/hold', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Idempotency-Key': `sim-${Date.now()}-${u}`,
            },
            body: JSON.stringify({
              trainNo,
              journeyDate,
              travelClass,
              userId: `${u}_${Date.now()}`,
              passengerCount: 1,
              quota: 'TQ',
              overrideTtlSeconds: 5,
            }),
          });
          const data = await res.json();
          if (res.ok && data.success) {
            return {
              user: u,
              status: 'LOCKED' as const,
              message: `Acquired 5s Atomic Lock (${data.paymentOrderId})`,
              bookingId: data.bookingId,
              lockExpiresAt: data.lockExpiresAt,
              paymentOrderId: data.paymentOrderId,
            };
          }
          return {
            user: u,
            status: 'REJECTED' as const,
            message: data.message || 'Seat held by another passenger (409)',
          };
        })
      );

      setAttempts(results);
      const winner = results.find((r) => r.status === 'LOCKED');
      if (winner && winner.bookingId && winner.lockExpiresAt && winner.paymentOrderId) {
        setActiveHold({
          bookingId: winner.bookingId,
          lockExpiresAt: winner.lockExpiresAt,
          paymentOrderId: winner.paymentOrderId,
        });
      }
    } finally {
      setRunning(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!activeHold) return;
    if (secondsLeft === 0) {
      // Another passenger takes and pays for the freed seat before the late payment lands.
      const post = (url: string, body: object) =>
        fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
          .then((r) => r.json());
      const next = await post('/api/bookings/hold', {
        trainNo,
        journeyDate: new Date().toISOString().slice(0, 10),
        travelClass,
        userId: `Next_${Date.now()}`,
      });
      if (next.bookingId) await post('/api/webhooks/payment', { bookingId: next.bookingId, paymentStatus: 'SUCCESS' });
    }
    const res = await fetch('/api/webhooks/payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bookingId: activeHold.bookingId,
        paymentStatus: 'SUCCESS',
        paymentRefId: `UTR_${Date.now()}`,
      }),
    });
    const d = await res.json();
    setOutcome({
      status: d.status || (d.success ? 'CONFIRMED' : 'LATE_PAYMENT_REFUND_PENDING'),
      message: d.message,
      pnr: d.pnr,
      refundRefId: d.refundRefId,
    });
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#2A1373] flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#FF5201]" />
              Tatkal Atomic Seat Lock &amp; Late-Payment Refund Simulator
            </h2>
            <p className="text-xs text-slate-500">
              Simulates 10 concurrent users competing for the last 1 Tatkal seat (5-second atomic lock + auto-refund on late payment).
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunRaceSimulation}
            disabled={running}
            className="px-4 py-2 rounded-xl bg-[#FF5201] hover:bg-[#e04800] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Users className="w-4 h-4" />
            {running ? 'Running 10 Concurrent Requests...' : 'Launch 10-User Tatkal Race'}
          </button>
        </div>

        {/* 2025/2026 Aadhaar Identity Gate */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center gap-3 text-xs">
          <ShieldCheck className={`w-4 h-4 shrink-0 ${aadhaarVerified ? 'text-emerald-600' : 'text-amber-600'}`} />
          <span className="font-bold text-slate-800">2026 Aadhaar Tatkal Gate:</span>
          <input
            type="text"
            value={aadhaar}
            onChange={(e) => setAadhaar(e.target.value)}
            placeholder="12-digit Aadhaar"
            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white w-32 font-mono"
          />
          <input
            type="text"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="Mobile"
            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white w-28"
          />
          <input
            type="text"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="OTP"
            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white w-20"
          />
          <button
            type="button"
            onClick={handleVerifyAadhaar}
            className="px-3 py-1 rounded-lg bg-[#2A1373] text-white font-bold cursor-pointer"
          >
            {aadhaarVerified ? 'Aadhaar Verified ✓' : 'Verify Aadhaar OTP'}
          </button>
        </div>

        {/* Active Lock Countdown Card */}
        {activeHold && (
          <div className="rounded-xl border-2 border-[#2A1373] bg-indigo-50/70 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#2A1373]">
                {secondsLeft > 0 ? <Lock className="w-4 h-4 text-emerald-600" /> : <Unlock className="w-4 h-4 text-rose-600" />}
                <span>
                  {secondsLeft > 0
                    ? `Seat Held! Pay within ${secondsLeft}s (${activeHold.bookingId})`
                    : `Lock Expired! Seat Released (${activeHold.bookingId})`}
                </span>
              </div>
              <div className="text-xs text-slate-600">
                {secondsLeft > 0
                  ? 'Click Confirm Payment now to get PNR, or wait until 0s to test a late payment.'
                  : 'Next passenger takes the seat; the late payer goes to the waiting list (refund if the list is full).'}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className={`px-3 py-1.5 rounded-xl font-mono text-sm font-black flex items-center gap-1 ${secondsLeft > 0 ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'}`}>
                <Clock className="w-4 h-4" />
                00:0{secondsLeft}
              </span>
              <button
                type="button"
                onClick={handleConfirmPayment}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
              >
                {secondsLeft > 0 ? 'Confirm Payment (Get PNR)' : 'Next user books, then late payment arrives'}
              </button>
              <button
                type="button"
                onClick={handleRunRaceSimulation}
                className="p-2 rounded-xl bg-white border border-slate-300 text-slate-700 cursor-pointer"
                title="Reset Simulator"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Payment Outcome Banner */}
        {outcome && (
          <div
            className={`p-4 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
              outcome.status === 'CONFIRMED'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {outcome.status === 'CONFIRMED' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              )}
              <span>
                [{outcome.status}] {outcome.message}
              </span>
            </div>
          </div>
        )}

        {/* 10 Concurrent Requests Results */}
        {attempts.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {attempts.map((a) => (
              <div
                key={a.user}
                className={`p-2.5 rounded-xl border text-[11px] ${
                  a.status === 'LOCKED'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-rose-50/70 border-rose-200 text-rose-800'
                }`}
              >
                <div className="font-extrabold flex items-center justify-between">
                  <span>{a.user}</span>
                  <span>{a.status === 'LOCKED' ? 'LOCKED' : '409 HELD'}</span>
                </div>
                <div className="text-[10px] mt-0.5 leading-snug">{a.message}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
