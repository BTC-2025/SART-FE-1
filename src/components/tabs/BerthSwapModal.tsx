'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type { Booking } from '../../data/mockBookings';

interface BerthSwapItem {
  swapId: string;
  bookingId: string;
  pnr: string;
  userId: string;
  passengerName: string;
  mode: 'TRAIN' | 'BUS' | 'FLIGHT' | 'SHIP';
  vehicleNumber: string;
  vehicleName: string;
  travelDate: string;
  currentBerth: string;
  desiredBerth: string;
  notes?: string;
  status: 'OPEN' | 'SWAPPED' | 'CANCELLED';
  swappedWith?: {
    bookingId: string;
    passengerName: string;
    newBerth: string;
    swappedAt: string;
  };
  createdAt: string;
}

interface BerthSwapModalProps {
  booking: Booking;
  userId: string;
  currentBerthOverride?: string;
  onClose: () => void;
  onSwapCompleted: (bookingKey: string, newBerth: string) => void;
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
  const vehicleNumber = String(booking.number || booking.bookingId || mode);
  const vehicleName = String(
    booking.title ||
      (isFlight ? 'Flight' : isShip ? 'Ship / Cruise' : isBus ? 'Bus Service' : 'Express Train')
  );
  const travelDate = String(booking.sourceDate || '');
  const bookingKey = String(booking.id || booking.bookingId || booking.pnr || '');
  const pnr = String(booking.pnr || booking.bookingId || bookingKey);

  let defaultBerth = currentBerthOverride || '';
  if (!defaultBerth) {
    const coach = booking.coach || (isFlight ? 'Seat' : isShip ? 'Deck-2' : isBus ? 'Deck-L' : 'B2');
    const berthNo = booking.berthNo || (isFlight ? '14A' : isShip ? 'C-12' : isBus ? 'L4' : '32');
    defaultBerth = `${coach} - ${berthNo} (${
      isFlight ? 'Window' : isShip ? 'Cabin' : isBus ? 'Upper Sleeper' : 'Upper Berth'
    })`;
  }

  const options = isFlight
    ? FLIGHT_SEAT_OPTIONS
    : isShip
    ? SHIP_CABIN_OPTIONS
    : isBus
    ? BUS_SEAT_OPTIONS
    : TRAIN_BERTH_OPTIONS;

  const [currentBerth, setCurrentBerth] = useState(defaultBerth);
  const [desiredBerth, setDesiredBerth] = useState(options[0]);
  const [notes, setNotes] = useState('');
  const [swaps, setSwaps] = useState<BerthSwapItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadSwaps = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        vehicleNumber,
        mode,
      });
      if (travelDate) qs.set('travelDate', travelDate);
      const res = await fetch(`/api/bookings/berth-swap?${qs.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.swaps)) {
        setSwaps(data.swaps);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [vehicleNumber, travelDate, mode]);

  useEffect(() => {
    loadSwaps();
  }, [loadSwaps]);

  const handlePostRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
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
          vehicleNumber,
          vehicleName,
          travelDate,
          currentBerth,
          desiredBerth,
          notes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedback({ type: 'ok', text: `Swap request ${data.swap?.swapId} posted for ${vehicleNumber}!` });
        setNotes('');
        await loadSwaps();
      } else {
        setFeedback({ type: 'err', text: data.message || 'Could not post swap request.' });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Network error while posting swap request.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptSwap = async (item: BerthSwapItem) => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/bookings/berth-swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ACCEPT_SWAP',
          swapId: item.swapId,
          accepterBookingId: bookingKey,
          accepterName: booking.passengerName || 'Co-Passenger',
          accepterCurrentBerth: currentBerth,
        }),
      });
      const data = await res.json();
      if (data.success && data.yourNewBerth) {
        setCurrentBerth(data.yourNewBerth);
        onSwapCompleted(bookingKey, data.yourNewBerth);
        setFeedback({
          type: 'ok',
          text: `Swapped! Your new ${isBus ? 'seat' : 'berth'} is ${data.yourNewBerth}.`,
        });
        await loadSwaps();
      } else {
        setFeedback({ type: 'err', text: data.message || 'Could not complete swap.' });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Network error while accepting swap.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelSwap = async (swapId: string) => {
    setSubmitting(true);
    try {
      await fetch('/api/bookings/berth-swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'CANCEL_REQUEST', swapId }),
      });
      await loadSwaps();
    } finally {
      setSubmitting(false);
    }
  };

  const unitLabel = isFlight || isBus ? 'Seat' : isShip ? 'Cabin / Berth' : 'Berth';
  const openOthers = swaps.filter((s) => s.status === 'OPEN' && s.bookingId !== bookingKey);
  const myRequests = swaps.filter((s) => s.bookingId === bookingKey);

  return (
    <div
      className="fixed inset-0 z-[10000] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#2A1373] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <div className="text-sm font-extrabold flex items-center gap-2">
              <span>⇄ {mode === 'FLIGHT' ? 'Flight Seat Swap' : mode === 'SHIP' ? 'Ship Cabin / Berth Swap' : mode === 'BUS' ? 'Bus Seat Swap' : 'Train Berth Swap'}</span>
            </div>
            <div className="text-xs text-indigo-200 mt-0.5">
              {vehicleNumber} • {vehicleName} • {travelDate || 'Upcoming'}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer font-bold"
          >
            ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Current Assignment */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase text-slate-500">
                Your Current {unitLabel}
              </div>
              <div className="text-sm font-extrabold text-slate-900 mt-0.5">{currentBerth}</div>
              <div className="text-[11px] text-slate-500">PNR / ID: {pnr}</div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold">
              {mode}
            </span>
          </div>

          {feedback && (
            <div
              className={`px-3 py-2.5 rounded-xl text-xs font-bold ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Post a Swap Request */}
          <form onSubmit={handlePostRequest} className="border border-slate-200 rounded-xl p-3.5 space-y-3">
            <div className="text-xs font-extrabold text-slate-800">
              Post a {isBus ? 'Seat' : 'Berth'} Swap Request
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Your {isBus ? 'Seat' : 'Coach / Berth'}
                </label>
                <input
                  type="text"
                  value={currentBerth}
                  onChange={(e) => setCurrentBerth(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Preferred {isBus ? 'Seat' : 'Berth'}
                </label>
                <select
                  value={desiredBerth}
                  onChange={(e) => setDesiredBerth(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-900 bg-white"
                >
                  {options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional note (e.g. Traveling with senior citizen)..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#2A1373] hover:bg-[#1f0d59] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Posting...' : `Post ${isBus ? 'Seat' : 'Berth'} Swap Request`}
            </button>
          </form>

          {/* My Swap Requests */}
          {myRequests.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-slate-800">Your Swap Requests</div>
              {myRequests.map((reqItem) => (
                <div
                  key={reqItem.swapId}
                  className="border border-indigo-200 bg-indigo-50/50 rounded-xl p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {reqItem.currentBerth} → {reqItem.desiredBerth}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {reqItem.swapId} • Status:{' '}
                      <strong className={reqItem.status === 'SWAPPED' ? 'text-emerald-700' : 'text-[#2A1373]'}>
                        {reqItem.status}
                      </strong>
                    </div>
                  </div>
                  {reqItem.status === 'OPEN' && (
                    <button
                      type="button"
                      onClick={() => handleCancelSwap(reqItem.swapId)}
                      className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-700 font-bold text-[11px] cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Available Co-Passenger Swap Offers */}
          <div className="space-y-2">
            <div className="text-xs font-extrabold text-slate-800">
              Co-Passenger Swap Offers ({openOthers.length})
            </div>
            {loading ? (
              <div className="text-xs text-slate-500 py-3 text-center">Checking swap offers...</div>
            ) : openOthers.length === 0 ? (
              <div className="text-xs text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-xl p-4 text-center">
                No co-passenger swap offers yet for {vehicleNumber}. Post your request above so co-passengers can match with you.
              </div>
            ) : (
              openOthers.map((item) => (
                <div
                  key={item.swapId}
                  className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900">
                      Offering: <span className="text-[#2A1373]">{item.currentBerth}</span>
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Wants: <strong>{item.desiredBerth}</strong> • {item.passengerName}
                    </div>
                    {item.notes && <div className="text-[10.5px] text-slate-400 mt-0.5">{item.notes}</div>}
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleAcceptSwap(item)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    ⇄ Accept Swap
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
