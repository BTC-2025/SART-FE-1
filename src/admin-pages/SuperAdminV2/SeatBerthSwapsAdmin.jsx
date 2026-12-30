import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, ShieldCheck, KeyRound, XCircle } from 'lucide-react';
import { toast } from 'react-toastify';

export default function SeatBerthSwapsAdmin() {
  const [swaps, setSwaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modeFilter, setModeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [otpModalSwap, setOtpModalSwap] = useState(null);
  const [otpInput, setOtpInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadSwaps = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/bookings/berth-swap?all=true', {
        headers: { 'x-admin-role': 'SUPER_ADMIN' },
        cache: 'no-store',
      });
      const data = await res.json();
      if (data?.success && Array.isArray(data.swaps)) {
        setSwaps(data.swaps);
      }
    } catch {
      toast.error('Failed to load seat & berth swaps.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSwaps();
  }, []);

  const filtered = useMemo(() => {
    return swaps.filter((s) => {
      if (modeFilter !== 'ALL' && s.mode !== modeFilter) return false;
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${s.swapId} ${s.mode} ${s.vehicleId} ${s.vehicleName} ${s.requester?.passengerName} ${s.requester?.referenceId} ${s.acceptor?.passengerName || ''} ${s.acceptor?.referenceId || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [swaps, modeFilter, statusFilter, search]);

  const handleSendOtp = async (swapId) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/bookings/berth-swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'ADMIN_SEND_OTP', swapId }),
      });
      const data = await res.json();
      if (data?.success) {
        toast.success(data.message || 'OTPs generated and sent.');
        loadSwaps();
      } else {
        toast.error(data?.error || 'Could not send OTP.');
      }
    } catch {
      toast.error('Failed to send OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otpModalSwap || !otpInput.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/bookings/berth-swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ADMIN_VERIFY_OTP',
          swapId: otpModalSwap.swapId,
          otp: otpInput.trim(),
        }),
      });
      const data = await res.json();
      if (data?.success) {
        toast.success(data.message || 'Swap completed!');
        setOtpModalSwap(null);
        setOtpInput('');
        loadSwaps();
      } else {
        toast.error(data?.error || 'OTP verification failed.');
      }
    } catch {
      toast.error('Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (swapId) => {
    try {
      const res = await fetch('/api/bookings/berth-swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'ADMIN_REJECT', swapId }),
      });
      const data = await res.json();
      if (data?.success) {
        toast.info(data.message || 'Swap rejected.');
        loadSwaps();
      }
    } catch {
      toast.error('Reject failed.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div
        className="sa2-card"
        style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'space-between' }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          {['ALL', 'TRAIN', 'BUS', 'FLIGHT', 'SHIP'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModeFilter(m)}
              style={{
                padding: '5px 10px',
                borderRadius: '8px',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
                border: modeFilter === m ? '1px solid #2a1373' : '1px solid #e2e8f0',
                background: modeFilter === m ? '#2a1373' : '#ffffff',
                color: modeFilter === m ? '#ffffff' : '#334155',
              }}
            >
              {m}
            </button>
          ))}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ padding: '5px 9px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '11.5px', fontWeight: 600 }}
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">OPEN</option>
            <option value="PENDING_REQUESTER_APPROVAL">PENDING_APPROVAL</option>
            <option value="OTP_PENDING">OTP_PENDING</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Swap ID, PNR, Name..."
            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', width: '220px' }}
          />
          <button
            type="button"
            onClick={loadSwaps}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <RefreshCw size={13} /> {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className="sa2-card">
        <div className="sa2-table-wrap">
          <table className="sa2-table" style={{ fontSize: '11.5px' }}>
            <thead>
              <tr>
                <th>Swap ID &amp; Mode</th>
                <th>Type &amp; Scope</th>
                <th>Service &amp; Date</th>
                <th>Passenger A</th>
                <th>Passenger B</th>
                <th>Split Fee</th>
                <th>Status &amp; OTP</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '28px', color: '#64748b' }}>
                    No seat or berth swap requests found.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.swapId}>
                    <td>
                      <div style={{ fontWeight: 800, color: '#2a1373', fontFamily: 'monospace' }}>{s.swapId}</div>
                      <span style={{ fontSize: '10px', fontWeight: 700, background: '#eef2ff', color: '#4338ca', padding: '1px 6px', borderRadius: '999px' }}>
                        {s.mode}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{s.swapType || 'SINGLE'}</div>
                      <div style={{ fontSize: '10.5px', color: '#64748b' }}>{s.swapScope || 'SAME_COACH'}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{s.vehicleId} {s.vehicleName ? `• ${s.vehicleName}` : ''}</div>
                      <div style={{ fontSize: '10.5px', color: '#64748b' }}>{s.journeyDate}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{s.requester?.passengerName}</div>
                      <div style={{ fontSize: '10.5px', color: '#475569' }}>
                        {s.requester?.coachOrDeck ? `${s.requester.coachOrDeck} - ` : ''}{s.requester?.seatNumber} ({s.requester?.berthType})
                      </div>
                      <div style={{ fontSize: '10px', color: '#64748b', fontFamily: 'monospace' }}>
                        PNR: {s.requester?.referenceId || '—'}
                      </div>
                    </td>
                    <td>
                      {s.acceptor ? (
                        <>
                          <div style={{ fontWeight: 700 }}>{s.acceptor.passengerName}</div>
                          <div style={{ fontSize: '10.5px', color: '#475569' }}>
                            {s.acceptor.coachOrDeck ? `${s.acceptor.coachOrDeck} - ` : ''}{s.acceptor.seatNumber} ({s.acceptor.berthType})
                          </div>
                          <div style={{ fontSize: '10px', color: '#64748b', fontFamily: 'monospace' }}>
                            PNR: {s.acceptor.referenceId || '—'}
                          </div>
                        </>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>Waiting for Passenger B</span>
                      )}
                    </td>
                    <td style={{ fontWeight: 700 }}>
                      {Number(s.splitFeeAmount || 0) > 0 ? `₹${s.splitFeeAmount}` : '₹0 (Even)'}
                    </td>
                    <td>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '999px',
                          fontSize: '10px',
                          fontWeight: 700,
                          background: s.status === 'COMPLETED' ? '#dcfce7' : s.status === 'OTP_PENDING' ? '#fef3c7' : '#eff6ff',
                          color: s.status === 'COMPLETED' ? '#15803d' : s.status === 'OTP_PENDING' ? '#b45309' : '#1d4ed8',
                        }}
                      >
                        {s.status}
                      </span>
                      {s.requesterOtp && (
                        <div style={{ fontSize: '10px', marginTop: '4px', fontFamily: 'monospace', color: '#0f172a' }}>
                          OTP: {s.requesterOtp} / {s.acceptorOtp || '—'}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'nowrap' }}>
                        {s.acceptor && s.status !== 'COMPLETED' && s.status !== 'REJECTED' && (
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleSendOtp(s.swapId)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: '6px',
                              border: 'none',
                              background: '#4f46e5',
                              color: '#ffffff',
                              fontSize: '10px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                            }}
                          >
                            <KeyRound size={11} /> Send OTP
                          </button>
                        )}
                        {s.status === 'OTP_PENDING' && (
                          <button
                            type="button"
                            onClick={() => {
                              setOtpModalSwap(s);
                              setOtpInput(s.requesterOtp || '');
                            }}
                            style={{
                              padding: '4px 8px',
                              borderRadius: '6px',
                              border: 'none',
                              background: '#16a34a',
                              color: '#ffffff',
                              fontSize: '10px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                            }}
                          >
                            <ShieldCheck size={11} /> Verify
                          </button>
                        )}
                        {s.status !== 'COMPLETED' && s.status !== 'REJECTED' && (
                          <button
                            type="button"
                            onClick={() => handleReject(s.swapId)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: '6px',
                              border: 'none',
                              background: '#dc2626',
                              color: '#ffffff',
                              fontSize: '10px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              whiteSpace: 'nowrap',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                            }}
                          >
                            <XCircle size={11} /> Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {otpModalSwap && (
        <div
          onClick={() => setOtpModalSwap(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px',
          }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleVerifyOtp}
            style={{ background: '#ffffff', borderRadius: '14px', padding: '20px', width: '100%', maxWidth: '380px' }}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: '15px', fontWeight: 800 }}>
              Verify Swap OTP — {otpModalSwap.swapId}
            </h3>
            <p style={{ margin: '0 0 12px', fontSize: '12px', color: '#475569' }}>
              Enter the 6-digit OTP to atomically swap seats between {otpModalSwap.requester?.passengerName} and {otpModalSwap.acceptor?.passengerName}.
            </p>
            <input
              type="text"
              required
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
              placeholder="Enter 6-digit OTP"
              style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', fontFamily: 'monospace', marginBottom: '12px' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" onClick={() => setOtpModalSwap(null)} style={{ padding: '7px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>
                Cancel
              </button>
              <button type="submit" disabled={submitting} style={{ padding: '7px 14px', borderRadius: '8px', border: 'none', background: '#16a34a', color: '#ffffff', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>
                {submitting ? 'Verifying...' : 'Complete Swap'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
