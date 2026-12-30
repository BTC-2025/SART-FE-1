'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { X, ArrowLeftRight, CheckCircle2, Clock, ShieldCheck, Trash2, User } from 'lucide-react';
import type { Booking } from '../../data/mockBookings';
import { normalizeDate } from '@/lib/swapValidation';

interface SwapParty {
  userId: string;
  bookingId: string;
  referenceId?: string;
  coachOrDeck?: string;
  seatNumber: string;
  berthType: string;
  passengerName: string;
  age: number;
  gender: string;
  otpVerified?: boolean;
}

export interface SwappedSeatInfo {
  coachOrDeck: string;
  seatNumber: string;
  berthType: string;
}

interface SwapRecord {
  swapId: string;
  mode: 'TRAIN' | 'BUS' | 'FLIGHT' | 'SHIP';
  vehicleId: string;
  vehicleName?: string;
  journeyDate: string;
  travelClass?: string;
  status: 'OPEN' | 'PENDING_REQUESTER_APPROVAL' | 'OTP_PENDING' | 'COMPLETED' | 'REJECTED' | 'EXPIRED';
  desiredSeat: {
    coachOrDeck?: string;
    seatNumber?: string;
    berthType: string;
    note?: string;
  };
  requester: SwapParty;
  acceptor?: SwapParty | null;
  otpExpiresAt?: string | null;
  myOtp?: string | null;
  myNewSeat?: SwappedSeatInfo | null;
}

interface BerthSwapModalProps {
  booking: Booking;
  userId: string;
  currentBerthOverride?: string;
  onClose: () => void;
  onSwapCompleted: (bookingKey: string, newSeat: SwappedSeatInfo) => void;
}

const TRAIN_BERTH_OPTIONS = [
  'Lower Berth (LB)',
  'Middle Berth (MB)',
  'Upper Berth (UB)',
  'Side Lower (SL)',
  'Side Upper (SU)',
  'Window Seat (WS)',
  'Adjacent Seat (Family)',
];

const BUS_SEAT_OPTIONS = [
  'Lower Deck Sleeper',
  'Upper Deck Sleeper',
  'Window Seat',
  'Aisle Seat',
  'Front Row Seat',
  'Adjacent Seat (Together)',
];

const FLIGHT_SEAT_OPTIONS = [
  'Window Seat',
  'Aisle Seat',
  'Middle Seat',
  'Extra Legroom / Exit Row',
  'Front Row Seat',
  'Adjacent Seat (Together)',
];

const SHIP_CABIN_OPTIONS = [
  'Ocean View Cabin',
  'Balcony Cabin',
  'Lower Deck Berth',
  'Upper Deck Berth',
  'Window Lounge Seat',
  'Adjacent Cabin / Berth',
];

export default function BerthSwapModal({
  booking,
  userId,
  currentBerthOverride,
  onClose,
  onSwapCompleted,
}: BerthSwapModalProps) {
  const isFlight =
    booking.type?.toLowerCase() === 'flight' ||
    booking.type?.toLowerCase() === 'aeroplane' ||
    booking.type?.toLowerCase() === 'air' ||
    Boolean((booking as unknown as Record<string, unknown>).airline) ||
    booking.title?.toLowerCase().includes('flight') ||
    booking.title?.toLowerCase().includes('air') ||
    booking.bookingId?.startsWith('FLT');

  const isShip =
    !isFlight &&
    (booking.type?.toLowerCase() === 'ship' ||
      booking.type?.toLowerCase() === 'cruise' ||
      booking.title?.toLowerCase().includes('cruise') ||
      booking.title?.toLowerCase().includes('ship') ||
      booking.title?.toLowerCase().includes('ferry') ||
      booking.bookingId?.startsWith('SHP'));

  const isBus =
    !isFlight &&
    !isShip &&
    (booking.type === 'bus' ||
      booking.title?.toLowerCase().includes('bus') ||
      booking.title?.toLowerCase().includes('volvo') ||
      booking.title?.toLowerCase().includes('travels') ||
      booking.title?.toLowerCase().includes('scania') ||
      booking.number?.startsWith('BUS'));

  const mode: 'TRAIN' | 'BUS' | 'FLIGHT' | 'SHIP' = isFlight
    ? 'FLIGHT'
    : isShip
    ? 'SHIP'
    : isBus
    ? 'BUS'
    : 'TRAIN';

  const vehicleId = String(booking.number || booking.bookingId || mode).trim();
  const vehicleName = String(
    booking.title ||
      (isFlight ? 'Flight' : isShip ? 'Ship / Cruise' : isBus ? 'Bus Service' : 'Express Train')
  );
  const travelDate = String(booking.sourceDate || '');
  const normalizedJourneyDate = normalizeDate(travelDate);
  const bookingKey = String(booking.id || booking.bookingId || booking.pnr || '');
  const pnr = String(booking.pnr || booking.bookingId || bookingKey);

  let parsedExtra: Record<string, any> = {};
  try {
    if (booking.extraData) {
      parsedExtra =
        typeof booking.extraData === 'string'
          ? JSON.parse(booking.extraData)
          : (booking.extraData as Record<string, any>);
    }
  } catch {}

  const paxArr: any[] =
    (booking as any).passengers ||
    parsedExtra.passengers ||
    parsedExtra.allPassengers ||
    [];
  const rawBookedBerthType =
    (booking as any).berthType ||
    (booking as any).berthPreference ||
    (booking as any).seatType ||
    parsedExtra.berthType ||
    parsedExtra.berthPreference ||
    parsedExtra.seatType ||
    paxArr[0]?.berthPreference ||
    paxArr[0]?.berthType ||
    paxArr[0]?.seatType ||
    '';
  const actualBerthType =
    String(rawBookedBerthType || '').trim() ||
    (isFlight ? 'Window' : isShip ? 'Cabin' : isBus ? 'Sleeper' : 'Lower');

  const defaultCoach = booking.coach || parsedExtra.coach || (isFlight ? 'Seat' : isShip ? 'Deck-2' : isBus ? 'Deck-L' : 'B2');
  const defaultSeatNo = String(
    booking.berthNo ||
      parsedExtra.berthNo ||
      parsedExtra.seatNumber ||
      (isFlight ? '14A' : isShip ? 'C-12' : isBus ? 'L4' : '32')
  );
  const defaultBerthDisplay =
    currentBerthOverride ||
    `${defaultCoach} - ${defaultSeatNo} (${actualBerthType})`;

  const options = isFlight
    ? FLIGHT_SEAT_OPTIONS
    : isShip
    ? SHIP_CABIN_OPTIONS
    : isBus
    ? BUS_SEAT_OPTIONS
    : TRAIN_BERTH_OPTIONS;

  const [swappedSeatDisplay, setSwappedSeatDisplay] = useState<string | null>(null);
  const [swapType, setSwapType] = useState<'SINGLE' | 'GROUP' | 'CROSS_COACH' | 'UPGRADE_SPLIT'>('SINGLE');
  const [swapScope, setSwapScope] = useState<'SAME_COACH' | 'ADJACENT_COACH' | 'ANY_IN_CLASS'>('SAME_COACH');
  const [splitFeeAmount, setSplitFeeAmount] = useState('0');
  const [desiredBerth, setDesiredBerth] = useState(options[0]);
  const [desiredSeatNumber, setDesiredSeatNumber] = useState('');
  const [note, setNote] = useState('');
  const [mySwaps, setMySwaps] = useState<SwapRecord[]>([]);
  const [offers, setOffers] = useState<SwapRecord[]>([]);
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [devOtpsBySwap, setDevOtpsBySwap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const fetchBoard = useCallback(async () => {
    try {
      const qs = new URLSearchParams({
        vehicleId,
        mode,
        userId,
      });
      if (normalizedJourneyDate) qs.set('journeyDate', normalizedJourneyDate);
      const res = await fetch(`/api/bookings/berth-swap?${qs.toString()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const mine: SwapRecord[] = Array.isArray(data.mySwaps) ? data.mySwaps : [];
      setMySwaps(mine);
      setOffers(Array.isArray(data.coPassengerOffers) ? data.coPassengerOffers : []);

      // If any swap for this booking just completed, update the displayed seat & booking card
      const completedForThis = mine.find(
        (s) =>
          s.status === 'COMPLETED' &&
          s.myNewSeat &&
          (s.requester?.bookingId === bookingKey || s.acceptor?.bookingId === bookingKey)
      );
      if (completedForThis?.myNewSeat) {
        const ns = completedForThis.myNewSeat;
        setSwappedSeatDisplay(`${ns.coachOrDeck ? ns.coachOrDeck + ' - ' : ''}${ns.seatNumber} (${ns.berthType})`);
        onSwapCompleted(bookingKey, ns);
      }
    } catch {
      // ignore polling error
    } finally {
      setLoading(false);
    }
  }, [vehicleId, normalizedJourneyDate, mode, userId, bookingKey, onSwapCompleted]);

  useEffect(() => {
    fetchBoard();
    const timer = setInterval(fetchBoard, 10000);
    return () => clearInterval(timer);
  }, [fetchBoard]);

  const handlePostRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/bookings/berth-swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'POST_REQUEST',
          bookingId: bookingKey,
          pnr,
          userId,
          passengerName: booking.passengerName || 'Passenger',
          mode,
          vehicleId,
          vehicleName,
          journeyDate: normalizedJourneyDate || travelDate,
          travelClass: booking.classCode || booking.subType || '',
          coachOrDeck: defaultCoach,
          seatNumber: defaultSeatNo,
          currentBerthType: actualBerthType,
          desiredBerth,
          desiredSeatNumber,
          swapType,
          swapScope,
          splitFeeAmount: Number(splitFeeAmount) || 0,
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusMsg({ type: 'err', text: data.error || 'Failed to post swap request.' });
      } else {
        setNote('');
        setDesiredSeatNumber('');
        setStatusMsg({ type: 'ok', text: `Swap request ${data.swap?.swapId} posted for ${vehicleId}!` });
        await fetchBoard();
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'Network error while posting swap request.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptOffer = async (swapId: string) => {
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/bookings/berth-swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ACCEPT_OFFER',
          swapId,
          userId,
          mode,
          vehicleId,
          journeyDate: normalizedJourneyDate || travelDate,
          travelClass: booking.classCode || booking.subType || '',
          acceptorBookingId: bookingKey,
          acceptorReferenceId: pnr,
          acceptorCoach: defaultCoach,
          acceptorSeatNumber: defaultSeatNo,
          acceptorBerthType: actualBerthType,
          acceptorName: booking.passengerName || 'Co-Passenger',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusMsg({ type: 'err', text: data.error || 'Unable to accept swap offer.' });
      } else {
        setStatusMsg({ type: 'ok', text: 'Your details & PNR were sent to the requester for approval.' });
        await fetchBoard();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (swapId: string) => {
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/bookings/berth-swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'APPROVE', swapId, userId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusMsg({ type: 'err', text: data.error || 'Approval failed.' });
      } else {
        if (data.devOtp) {
          setDevOtpsBySwap((prev) => ({ ...prev, [swapId]: data.devOtp }));
        }
        setStatusMsg({ type: 'ok', text: 'Approved! Dual OTPs generated (valid for 10 min).' });
        await fetchBoard();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (swapId: string) => {
    setSubmitting(true);
    try {
      await fetch('/api/bookings/berth-swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'REJECT', swapId, userId }),
      });
      setStatusMsg({ type: 'ok', text: 'Offer rejected and reopened.' });
      await fetchBoard();
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (swapId: string) => {
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/bookings/berth-swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'VERIFY_OTP', swapId, userId, otp: otpInputs[swapId] || '' }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusMsg({ type: 'err', text: data.error || 'Invalid OTP.' });
      } else {
        setStatusMsg({ type: 'ok', text: data.message });
        if (data.status === 'COMPLETED' && data.yourNewSeat) {
          const ns: SwappedSeatInfo = data.yourNewSeat;
          setSwappedSeatDisplay(`${ns.coachOrDeck ? ns.coachOrDeck + ' - ' : ''}${ns.seatNumber} (${ns.berthType})`);
          onSwapCompleted(bookingKey, ns);
        }
        await fetchBoard();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (swapId: string) => {
    setSubmitting(true);
    try {
      await fetch('/api/bookings/berth-swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'CANCEL_REQUEST', swapId, userId }),
      });
      await fetchBoard();
    } finally {
      setSubmitting(false);
    }
  };

  const unitLabel = isFlight || isBus ? 'Seat' : isShip ? 'Cabin / Berth' : 'Berth';

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-[#2A1373] px-5 py-4 text-white">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold">
              <ArrowLeftRight className="h-4 w-4 text-[#FF5201]" />
              {mode === 'FLIGHT'
                ? 'Flight Seat Swap'
                : mode === 'SHIP'
                ? 'Ship Cabin / Berth Swap'
                : mode === 'BUS'
                ? 'Bus Seat Swap'
                : 'Train Berth Swap'}
            </h2>
            <p className="text-xs text-white/80">
              {vehicleId} • {vehicleName} • {travelDate || normalizedJourneyDate}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/15 p-1.5 hover:bg-white/25 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[80vh] space-y-5 overflow-y-auto p-5">
          {statusMsg && (
            <div
              className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                statusMsg.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {statusMsg.text}
            </div>
          )}

          {/* Post Form */}
          <form
            onSubmit={handlePostRequest}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Post a {unitLabel} Swap Request
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Swap Type
                </label>
                <select
                  value={swapType}
                  onChange={(e) => setSwapType(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                >
                  <option value="SINGLE">Single Seat / Berth</option>
                  <option value="GROUP">Multi-Seat / Group (2+)</option>
                  <option value="CROSS_COACH">Cross-Coach / Deck</option>
                  <option value="UPGRADE_SPLIT">Cross-Preference (Split Fee)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Swap Scope / Range
                </label>
                <select
                  value={swapScope}
                  onChange={(e) => setSwapScope(e.target.value as any)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                >
                  <option value="SAME_COACH">Same Coach / Deck ({defaultCoach})</option>
                  <option value="ADJACENT_COACH">Adjacent Coach / Deck</option>
                  <option value="ANY_IN_CLASS">Any Coach in Same Class</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Split / Diff Fee (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={splitFeeAmount}
                  onChange={(e) => setSplitFeeAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  placeholder="0"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Your {unitLabel}
                </label>
                <input
                  readOnly
                  value={swappedSeatDisplay || defaultBerthDisplay}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Preferred {unitLabel}
                </label>
                <select
                  value={desiredBerth}
                  onChange={(e) => setDesiredBerth(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                >
                  {options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                placeholder="Specific seat wanted (optional, e.g. B2-19)"
                value={desiredSeatNumber}
                onChange={(e) => setDesiredSeatNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                placeholder="Optional note (e.g. Senior citizen)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#2A1373] py-2.5 text-xs font-bold text-white hover:bg-[#1e0d54] cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Posting...' : `Post ${unitLabel} Swap Request`}
            </button>
          </form>

          {/* Your Swap Requests */}
          <div>
            <h3 className="mb-2 text-xs font-bold text-slate-800">Your Swap Requests</h3>
            <div className="space-y-2.5">
              {mySwaps.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500">
                  No active requests yet.
                </p>
              ) : (
                mySwaps.map((s) => {
                  const isRequester = s.requester.userId === userId;
                  return (
                    <div
                      key={s.swapId}
                      className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {s.requester.coachOrDeck ? `${s.requester.coachOrDeck} - ` : ''}
                            {s.requester.seatNumber} ({s.requester.berthType}) → {s.desiredSeat.berthType}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {s.swapId} • Status:{' '}
                            <strong className="text-[#2A1373]">{s.status}</strong>
                          </p>
                        </div>
                        {s.status === 'OPEN' && isRequester && (
                          <button
                            type="button"
                            onClick={() => handleRemove(s.swapId)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        )}
                      </div>

                      {s.status === 'PENDING_REQUESTER_APPROVAL' && s.acceptor && isRequester && (
                        <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs">
                          <p className="font-semibold text-amber-900">
                            Match Request Received — Review Passenger Details:
                          </p>
                          <p className="text-slate-700">
                            <strong>{s.acceptor.passengerName}</strong> • {s.acceptor.age} yrs •{' '}
                            {s.acceptor.gender} • {mode === 'TRAIN' ? 'PNR' : 'ID'}:{' '}
                            <strong>{s.acceptor.referenceId || 'Verified'}</strong> • Seat:{' '}
                            <strong>
                              {s.acceptor.coachOrDeck ? `${s.acceptor.coachOrDeck}-` : ''}
                              {s.acceptor.seatNumber}
                            </strong>
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleApprove(s.swapId)}
                              className="rounded-lg bg-[#2A1373] px-3 py-1.5 font-semibold text-white cursor-pointer"
                            >
                              Approve &amp; Generate OTP
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReject(s.swapId)}
                              className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 font-semibold text-rose-600 cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      )}

                      {s.status === 'OTP_PENDING' && (
                        <div className="space-y-2 rounded-lg border border-indigo-200 bg-white p-3 text-xs">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="flex items-center gap-1 font-semibold text-[#2A1373]">
                              <ShieldCheck className="h-3.5 w-3.5" /> Dual-OTP Verification
                            </span>
                            <span className="flex items-center gap-1 text-slate-500">
                              <Clock className="h-3 w-3" /> Expires in 10 min
                            </span>
                          </div>
                          {(s.myOtp || devOtpsBySwap[s.swapId]) && (
                            <div className="rounded bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-[#2A1373]">
                              Your OTP: <span className="font-mono">{s.myOtp || devOtpsBySwap[s.swapId]}</span>
                            </div>
                          )}
                          <div className="flex gap-2">
                            <input
                              maxLength={4}
                              placeholder="Enter 4-digit OTP"
                              value={otpInputs[s.swapId] || ''}
                              onChange={(e) =>
                                setOtpInputs((prev) => ({ ...prev, [s.swapId]: e.target.value }))
                              }
                              className="w-36 rounded-lg border border-slate-300 px-3 py-1.5 text-center font-mono text-sm tracking-widest"
                            />
                            <button
                              type="button"
                              onClick={() => handleVerifyOtp(s.swapId)}
                              className="rounded-lg bg-[#FF5201] px-4 py-1.5 font-bold text-white hover:bg-[#e04800] cursor-pointer"
                            >
                              Verify OTP
                            </button>
                          </div>
                          <div className="flex gap-3 text-[11px]">
                            <span className={s.requester.otpVerified ? 'font-semibold text-emerald-600' : 'text-slate-500'}>
                              Requester OTP: {s.requester.otpVerified ? 'Verified ✓' : 'Waiting...'}
                            </span>
                            <span className={s.acceptor?.otpVerified ? 'font-semibold text-emerald-600' : 'text-slate-500'}>
                              Partner OTP: {s.acceptor?.otpVerified ? 'Verified ✓' : 'Waiting...'}
                            </span>
                          </div>
                        </div>
                      )}

                      {s.status === 'COMPLETED' && (
                        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-2.5 text-xs font-semibold text-emerald-800">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span>
                            Seats swapped successfully!
                            {s.myNewSeat && (
                              <>
                                {' '}New {unitLabel}:{' '}
                                <strong>
                                  {s.myNewSeat.coachOrDeck ? `${s.myNewSeat.coachOrDeck} - ` : ''}
                                  {s.myNewSeat.seatNumber} ({s.myNewSeat.berthType})
                                </strong>
                              </>
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Co-Passenger Swap Offers */}
          <div>
            <h3 className="mb-2 text-xs font-bold text-slate-800">
              Co-Passenger Swap Offers ({offers.length})
            </h3>
            {loading ? (
              <div className="py-3 text-center text-xs text-slate-500">Checking swap offers...</div>
            ) : offers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
                No co-passenger swap offers yet for {vehicleId}. Post your request above so co-passengers can match with you.
              </div>
            ) : (
              <div className="space-y-2">
                {offers.map((offer) => (
                  <div
                    key={offer.swapId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3.5"
                  >
                    <div className="space-y-0.5">
                      <span className="rounded bg-[#0A3161] px-2 py-0.5 text-[11px] font-bold text-white">
                        {offer.requester.coachOrDeck ? `${offer.requester.coachOrDeck} - ` : ''}
                        {offer.requester.seatNumber} ({offer.requester.berthType})
                      </span>
                      <p className="flex items-center gap-1 pt-1 text-xs text-slate-600">
                        <User className="h-3 w-3 text-slate-400" />
                        {offer.requester.passengerName} • {offer.requester.age} yrs •{' '}
                        {offer.requester.gender}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Wants: {offer.desiredSeat.berthType}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleAcceptOffer(offer.swapId)}
                      className="rounded-lg bg-[#2A1373] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1e0d54] cursor-pointer"
                    >
                      Accept Swap
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
