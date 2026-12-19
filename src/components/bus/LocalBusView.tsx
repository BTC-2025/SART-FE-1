'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  MapPin,
  QrCode,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Ticket,
  Wallet,
  X,
} from 'lucide-react';
import { getAuthHeaders, getCurrentUserId } from '@/lib/currentUser';

interface TimelineSlot {
  time: string;
  minutes: number;
  status: 'missed' | 'next' | 'upcoming';
}

interface NextBusInfo {
  time: string;
  inMinutes: number;
  arrivalTime: string;
  durationText: string;
}

interface LocalBusItem {
  _id: string;
  busNumber: string;
  state: string;
  city: string;
  operatorName: string;
  isGovernmentBus: boolean;
  busClass: 'AC' | 'Non-AC';
  routeFrom: string;
  routeTo: string;
  stops: string[];
  timings: string[];
  durationMinutes?: number;
  durationText?: string;
  timeline?: TimelineSlot[];
  nextBus?: NextBusInfo | null;
  fare: number;
  source: 'admin' | 'govt_api';
  isPassValid: boolean;
  passMessage: string;
  passBadgeType: 'valid' | 'upgrade' | 'none';
}

interface LocalBusTicketItem {
  id: string;
  busNumber: string;
  operatorName: string;
  busClass: 'AC' | 'Non-AC';
  routeFrom: string;
  routeTo: string;
  fare: number;
  qrPayload: string;
  createdAt: string;
}

function SimpleQrSvg({ payload }: { payload: string }) {
  const size = 19;
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const cells: boolean[][] = [];
  for (let r = 0; r < size; r += 1) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c += 1) {
      const inTL = r < 7 && c < 7;
      const inTR = r < 7 && c >= size - 7;
      const inBL = r >= size - 7 && c < 7;
      if (inTL || inTR || inBL) {
        const lr = r >= size - 7 ? r - (size - 7) : r;
        const lc = c >= size - 7 ? c - (size - 7) : c;
        const border = lr === 0 || lr === 6 || lc === 0 || lc === 6;
        const inner = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
        row.push(border || inner);
      } else {
        const bit = (hash ^ Math.imul(r * 37 + c * 17, 2654435761)) >>> 0;
        row.push(bit % 100 < 48);
      }
    }
    cells.push(row);
  }

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-44 h-44 mx-auto bg-white p-2 rounded-xl border border-slate-200">
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width={0.95} height={0.95} fill="#0F172A" /> : null
        )
      )}
    </svg>
  );
}

function getBusLast4Code(busNumber: string, payload?: string): string {
  const clean = String(busNumber || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const digits = clean.replace(/\D/g, '');
  if (digits.length >= 4) {
    return digits.slice(-4);
  }
  if (clean.length >= 4) {
    return clean.slice(-4);
  }
  let h = 2166136261;
  const seed = `${clean}|${payload || ''}`;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const suffix = String((h >>> 0) % 10000).padStart(4, '0');
  return clean ? `${clean}${suffix}`.slice(-4) : suffix;
}

export default function LocalBusView({
  source = '',
  destination = '',
}: {
  source?: string;
  destination?: string;
}) {
  const [fromStop, setFromStop] = useState(source);
  const [toStop, setToStop] = useState(destination);
  const [fromSuggestions, setFromSuggestions] = useState<{ name: string; state: string }[]>([]);
  const [toSuggestions, setToSuggestions] = useState<{ name: string; state: string }[]>([]);
  const [searchingFrom, setSearchingFrom] = useState(false);
  const [searchingTo, setSearchingTo] = useState(false);
  const [showFromDrop, setShowFromDrop] = useState(false);
  const [showToDrop, setShowToDrop] = useState(false);
  const [busNumber, setBusNumber] = useState('');
  const [busClassFilter, setBusClassFilter] = useState<'All' | 'AC' | 'Non-AC'>('All');
  const [next30Mins, setNext30Mins] = useState(false);
  const [buses, setBuses] = useState<LocalBusItem[]>([]);
  const [activePass, setActivePass] = useState<any>(null);
  const [currentTime, setCurrentTime] = useState('');
  const [myTickets, setMyTickets] = useState<LocalBusTicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [buyingBusId, setBuyingBusId] = useState<string | null>(null);
  const [payModalBus, setPayModalBus] = useState<LocalBusItem | null>(null);
  const [payMethod, setPayMethod] = useState<'UPI' | 'Wallet' | 'Cash'>('UPI');
  const [qrModal, setQrModal] = useState<{
    title: string;
    subtitle: string;
    payload: string;
    meta: string;
    busNumber: string;
    operatorName: string;
    isPassVerified?: boolean;
  } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [liveState, setLiveState] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem('sart_user_state') || '';
  });

  const userId = getCurrentUserId();

  useEffect(() => {
    setFromStop(source || '');
  }, [source]);

  useEffect(() => {
    setToStop(destination || '');
  }, [destination]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const resolveStateForLocation = async (locName: string) => {
      const trimmed = (locName || '').trim();
      if (!trimmed || trimmed.toLowerCase() === 'current location') return;
      const quickMap: Record<string, string> = {
        chennai: 'Tamil Nadu',
        bengaluru: 'Karnataka',
        bangalore: 'Karnataka',
        hyderabad: 'Telangana',
        mumbai: 'Maharashtra',
        pune: 'Maharashtra',
        vijayawada: 'Andhra Pradesh',
        kolkata: 'West Bengal',
        delhi: 'Delhi',
      };
      const direct = quickMap[trimmed.toLowerCase()];
      if (direct) {
        localStorage.setItem('sart_user_state', direct);
        setLiveState(direct);
        return;
      }
      try {
        const res = await fetch(`/api/places/search?q=${encodeURIComponent(trimmed)}&limit=1`);
        const data = await res.json();
        const resolved = data?.places?.[0]?.state;
        if (resolved) {
          localStorage.setItem('sart_user_state', resolved);
          setLiveState(resolved);
        }
      } catch {
        /* ignore */
      }
    };

    const existingState = localStorage.getItem('sart_user_state') || '';
    const existingLoc = localStorage.getItem('sart_user_location') || '';
    if (existingState) {
      setLiveState(existingState);
    } else if (existingLoc) {
      resolveStateForLocation(existingLoc);
    }

    const onStateUpdate = (e: any) => {
      setLiveState(String(e?.detail || ''));
    };
    const onLocationUpdate = (e: any) => {
      const nextState = localStorage.getItem('sart_user_state') || '';
      if (nextState) {
        setLiveState(nextState);
      } else if (e?.detail) {
        resolveStateForLocation(String(e.detail));
      }
    };

    window.addEventListener('updateLocationState', onStateUpdate);
    window.addEventListener('updateLocation', onLocationUpdate);
    return () => {
      window.removeEventListener('updateLocationState', onStateUpdate);
      window.removeEventListener('updateLocation', onLocationUpdate);
    };
  }, []);

  const fetchLocalBuses = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (liveState.trim()) qs.set('state', liveState.trim());
      if (fromStop.trim()) qs.set('from', fromStop.trim());
      if (toStop.trim()) qs.set('to', toStop.trim());
      if (busNumber.trim()) qs.set('busNumber', busNumber.trim());
      if (busClassFilter !== 'All') qs.set('busClass', busClassFilter);
      if (next30Mins) qs.set('next30Mins', 'true');
      if (userId && userId !== 'guest-user') qs.set('userId', userId);

      const res = await fetch(`/api/buses/local/search?${qs.toString()}`, {
        headers: {
          ...getAuthHeaders(),
          ...(userId && userId !== 'guest-user' ? { 'x-user-id': userId } : {}),
        },
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setBuses(Array.isArray(data.buses) ? data.buses : []);
        setActivePass(data.activePass || null);
        setCurrentTime(data.currentTime || '');
        setMyTickets(Array.isArray(data.tickets) ? data.tickets : []);
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, [liveState, fromStop, toStop, busNumber, busClassFilter, next30Mins, userId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLocalBuses();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchLocalBuses]);

  useEffect(() => {
    const q = fromStop.trim();
    if (q.length < 1) {
      setFromSuggestions([]);
      setSearchingFrom(false);
      return;
    }
    setSearchingFrom(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/places/search?q=${encodeURIComponent(q)}&limit=10`);
        const data = await res.json();
        if (Array.isArray(data.places)) setFromSuggestions(data.places);
      } catch {
        /* ignore */
      } finally {
        setSearchingFrom(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [fromStop]);

  useEffect(() => {
    const q = toStop.trim();
    if (q.length < 1) {
      setToSuggestions([]);
      setSearchingTo(false);
      return;
    }
    setSearchingTo(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/places/search?q=${encodeURIComponent(q)}&limit=10`);
        const data = await res.json();
        if (Array.isArray(data.places)) setToSuggestions(data.places);
      } catch {
        /* ignore */
      } finally {
        setSearchingTo(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [toStop]);

  const handleSwapStops = () => {
    const temp = fromStop;
    setFromStop(toStop);
    setToStop(temp);
    setShowFromDrop(false);
    setShowToDrop(false);
  };

  const handleActionClick = (bus: LocalBusItem) => {
    if (bus.isPassValid && activePass) {
      setQrModal({
        title: `${bus.operatorName} ${bus.busNumber} • Pass Verified`,
        subtitle: `${bus.routeFrom} → ${bus.routeTo} (${bus.busClass})`,
        payload: `SART-PASS|${activePass.id}|${userId}|${bus.busNumber}|${bus.busClass}`,
        meta: `Or Scan with SART App to Verify Pass • ₹0 Fare (${activePass.planType || 'Monthly'} ${activePass.busClass || bus.busClass} Pass)`,
        busNumber: bus.busNumber,
        operatorName: bus.operatorName,
        isPassVerified: true,
      });
      return;
    }
    setPayModalBus(bus);
  };

  const handlePayOnBoard = async () => {
    if (!payModalBus) return;
    if (!userId || userId === 'guest-user') {
      setFeedback('Please login to pay on board and generate your QR ticket.');
      setPayModalBus(null);
      return;
    }
    setBuyingBusId(payModalBus._id);
    setFeedback(null);
    try {
      const res = await fetch('/api/buses/local/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
          'x-user-id': userId,
        },
        body: JSON.stringify({ busId: payModalBus._id, paymentMethod: payMethod }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.ticket) {
        const t = data.ticket as LocalBusTicketItem;
        setMyTickets((prev) => [t, ...prev]);
        setPayModalBus(null);
        setQrModal({
          title: `${t.operatorName} ${t.busNumber} • Single-Ride QR`,
          subtitle: `${t.routeFrom} → ${t.routeTo} (${t.busClass})`,
          payload: t.qrPayload,
          meta: `Paid ₹${t.fare} (${payMethod}) • Ticket ID: ${t.id}`,
          busNumber: t.busNumber,
          operatorName: t.operatorName,
          isPassVerified: false,
        });
      } else {
        setFeedback(data.message || 'Could not generate local bus ticket.');
      }
    } catch {
      setFeedback('Network error while generating ticket.');
    } finally {
      setBuyingBusId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top From / To Search Card + Filter Chips */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="relative flex items-center gap-3">
          <div className="flex-1 divide-y divide-slate-100">
            {/* From Input */}
            <div className="relative pb-2.5 flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="text-xs font-semibold text-slate-500 shrink-0">From:</span>
              <input
                type="text"
                value={fromStop}
                onFocus={() => setShowFromDrop(true)}
                onBlur={() => setTimeout(() => setShowFromDrop(false), 180)}
                onChange={(e) => {
                  setFromStop(e.target.value);
                  setShowFromDrop(true);
                }}
                placeholder="Tambaram Bus Terminus (or any stop)"
                className="w-full text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
              />
              {showFromDrop && (searchingFrom || fromSuggestions.length > 0) && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-30 max-h-60 overflow-y-auto">
                  <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                    <span>{searchingFrom ? 'Finding places on map...' : 'Google Map Places'}</span>
                    <MapPin className="w-3 h-3 text-blue-600" />
                  </div>
                  {fromSuggestions.map((p, idx) => (
                    <button
                      key={`${p.name}-${idx}`}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setFromStop(p.name);
                        setShowFromDrop(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-indigo-50 flex items-center justify-between gap-2 border-b border-slate-50 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800 truncate">{p.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">{p.state}</div>
                      </div>
                      <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 text-[10px] font-bold shrink-0">
                        Map
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* To Input */}
            <div className="relative pt-2.5 flex items-center gap-2.5">
              <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span className="text-xs font-semibold text-slate-500 shrink-0">To:</span>
              <input
                type="text"
                value={toStop}
                onFocus={() => setShowToDrop(true)}
                onBlur={() => setTimeout(() => setShowToDrop(false), 180)}
                onChange={(e) => {
                  setToStop(e.target.value);
                  setShowToDrop(true);
                }}
                placeholder="Broadway Bus Terminus (or any stop)"
                className="w-full text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
              />
              {showToDrop && (searchingTo || toSuggestions.length > 0) && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-30 max-h-60 overflow-y-auto">
                  <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                    <span>{searchingTo ? 'Finding places on map...' : 'Google Map Places'}</span>
                    <MapPin className="w-3 h-3 text-blue-600" />
                  </div>
                  {toSuggestions.map((p, idx) => (
                    <button
                      key={`${p.name}-${idx}`}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setToStop(p.name);
                        setShowToDrop(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-indigo-50 flex items-center justify-between gap-2 border-b border-slate-50 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800 truncate">{p.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">{p.state}</div>
                      </div>
                      <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 text-[10px] font-bold shrink-0">
                        Map
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSwapStops}
            title="Swap From and To"
            className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-600 shrink-0 cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Chips Row */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setBusClassFilter('All');
                setNext30Mins(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                busClassFilter === 'All' && !next30Mins
                  ? 'bg-[#2A1373] text-white border-[#2A1373]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              All Local Buses
            </button>

            {(['AC', 'Non-AC'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setBusClassFilter(busClassFilter === tab ? 'All' : tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  busClassFilter === tab
                    ? 'bg-[#2A1373] text-white border-[#2A1373]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setNext30Mins((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                next30Mins
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Next 30 Mins
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={busNumber}
                onChange={(e) => setBusNumber(e.target.value)}
                placeholder="Bus No. (21G)"
                className="w-32 pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#2A1373]"
              />
            </div>
            {activePass ? (
              <span className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                Active: {activePass.planType || 'Bus'} Pass
              </span>
            ) : (
              <Link
                href="/account?tab=bus-pass"
                className="px-2.5 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-[#2A1373] text-xs font-bold hover:bg-indigo-100"
              >
                Buy Bus Pass
              </Link>
            )}
          </div>
        </div>
      </div>

      {feedback && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium px-4 py-2.5 rounded-xl flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} className="text-amber-700 font-bold ml-3">
            Dismiss
          </button>
        </div>
      )}

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="text-sm font-bold text-slate-900">
          {buses.length} Government {buses.length === 1 ? 'Bus' : 'Buses'} Found
          {liveState && (
            <span className="font-semibold text-[#2A1373]"> • {liveState}</span>
          )}
          {(fromStop.trim() || toStop.trim()) && (
            <span className="font-semibold text-slate-600">
              {' '}
              ({fromStop.trim() || 'Any'} → {toStop.trim() || 'Any'})
            </span>
          )}
        </div>
        {currentTime && (
          <div className="text-xs font-medium text-slate-500">
            Current Time: <span className="font-bold text-slate-700">{currentTime}</span>
          </div>
        )}
      </div>

      {/* Bus List */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Searching government local buses...
        </div>
      ) : buses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
          <div className="text-sm font-bold text-slate-800">No matching government local buses found</div>
          <p className="text-xs text-slate-500">
            Check the stop names or direction (From → To) or switch between All / AC / Non-AC.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {buses.map((bus) => (
            <div
              key={bus._id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-3.5"
            >
              {/* Card Top Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="px-3 py-2 rounded-xl bg-[#2A1373] text-white text-center shrink-0 min-w-[64px]">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200">
                      {bus.operatorName}
                    </div>
                    <div className="text-sm font-extrabold leading-tight">{bus.busNumber}</div>
                  </div>
                  <div>
                    <div className="text-base font-bold text-slate-900">
                      {bus.routeFrom} → {bus.routeTo}
                    </div>
                    <div className="text-xs text-slate-500">
                      {bus.city}, {bus.state} • Government Local Bus
                    </div>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                    bus.busClass === 'AC'
                      ? 'bg-sky-50 text-sky-700 border border-sky-200'
                      : 'bg-slate-100 text-slate-700 border border-slate-200'
                  }`}
                >
                  {bus.busClass}
                </span>
              </div>

              {/* Next Bus Banner */}
              <div className="bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-800 flex items-center gap-2">
                {bus.nextBus ? (
                  <>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        bus.nextBus.inMinutes <= 20 ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'
                      }`}
                    />
                    <span>
                      NEXT BUS AT {bus.nextBus.time} (In {bus.nextBus.inMinutes} mins)
                    </span>
                  </>
                ) : (
                  <>
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-slate-600">All scheduled buses for today have departed</span>
                  </>
                )}
              </div>

              {/* Timeline Chips */}
              {bus.timeline && bus.timeline.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {bus.timeline.map((slot, idx) => {
                    if (slot.status === 'missed') {
                      return (
                        <span
                          key={`${bus._id}-t-${idx}`}
                          className="px-2 py-1 rounded-md bg-slate-100 text-slate-400 text-[11px] font-medium line-through"
                        >
                          {slot.time} (Missed / Departed)
                        </span>
                      );
                    }
                    if (slot.status === 'next') {
                      return (
                        <span
                          key={`${bus._id}-t-${idx}`}
                          className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold"
                        >
                          {slot.time} (Next Bus • Boarding soon)
                        </span>
                      );
                    }
                    return (
                      <span
                        key={`${bus._id}-t-${idx}`}
                        className="px-2 py-1 rounded-md bg-indigo-50 text-[#2A1373] text-[11px] font-semibold"
                      >
                        {slot.time}
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Departs -> Duration -> Arrives */}
              {bus.nextBus && (
                <div className="flex items-center justify-between gap-4 pt-1 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">Departs: {bus.nextBus.time}</div>
                    <div className="text-slate-500">({bus.routeFrom})</div>
                  </div>

                  <div className="flex-1 flex items-center gap-2 text-slate-400">
                    <div className="h-px bg-slate-200 flex-1" />
                    <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                      {bus.nextBus.durationText}
                    </span>
                    <div className="h-px bg-slate-200 flex-1" />
                  </div>

                  <div className="text-right">
                    <div className="font-bold text-slate-900">Arrives: {bus.nextBus.arrivalTime}</div>
                    <div className="text-slate-500">({bus.routeTo})</div>
                  </div>
                </div>
              )}

              {/* Stops List */}
              <div className="text-xs text-slate-600">
                <span className="font-bold text-slate-800">Stops:</span>{' '}
                {(bus.stops || []).join(' • ')}
              </div>

              {/* Pass Validity Banner */}
              <div
                className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 ${
                  bus.isPassValid
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : bus.passBadgeType === 'upgrade'
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-slate-50 text-slate-700 border border-slate-200'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {bus.isPassValid ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
                  )}
                  <span>{bus.passMessage}</span>
                </div>
                {!bus.isPassValid && (
                  <span className="font-extrabold text-slate-900 shrink-0">On-Board Fare: ₹{bus.fare}</span>
                )}
              </div>

              {/* Footer Row */}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                  <Wallet className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Pay After Boarding / Pay on Board • No Advance Payment Required</span>
                </div>

                <button
                  type="button"
                  onClick={() => handleActionClick(bus)}
                  disabled={buyingBusId === bus._id}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60"
                >
                  <QrCode className="w-4 h-4" />
                  {bus.isPassValid ? 'Show Pass QR / Pay on Bus' : `Show Pass QR / Pay ₹${bus.fare}`}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* User's Single-Ride Local Bus Tickets */}
      {myTickets.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Ticket className="w-4 h-4 text-[#2A1373]" />
            <span>My Local Bus Tickets ({myTickets.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {myTickets.slice(0, 6).map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 border border-slate-100 rounded-xl p-3 bg-slate-50"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    {t.operatorName} {t.busNumber} ({t.busClass})
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {t.routeFrom} → {t.routeTo} • ₹{t.fare}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setQrModal({
                      title: `${t.operatorName} ${t.busNumber} • Single-Ride QR`,
                      subtitle: `${t.routeFrom} → ${t.routeTo} (${t.busClass})`,
                      payload: t.qrPayload,
                      meta: `Paid ₹${t.fare} • Ticket ID: ${t.id}`,
                      busNumber: t.busNumber,
                      operatorName: t.operatorName,
                      isPassVerified: false,
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-indigo-50 text-[#2A1373] text-xs font-bold hover:bg-indigo-100 cursor-pointer"
                >
                  View QR
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pay on Board Modal (when no valid pass) */}
      {payModalBus && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setPayModalBus(null)}
              className="absolute right-3 top-3 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <div className="text-base font-extrabold text-slate-900">
                Pay After Boarding • {payModalBus.operatorName} {payModalBus.busNumber}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {payModalBus.routeFrom} → {payModalBus.routeTo} ({payModalBus.busClass})
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
              {payModalBus.passMessage}. Pay on board to generate your single-ride QR ticket.
            </div>

            <div className="flex items-center justify-between bg-slate-50 rounded-xl p-3 border border-slate-200">
              <span className="text-xs font-semibold text-slate-600">On-Board Ticket Fare</span>
              <span className="text-lg font-extrabold text-[#2A1373]">₹{payModalBus.fare}</span>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-700">Select On-Board Payment Method</div>
              <div className="grid grid-cols-3 gap-2">
                {(['UPI', 'Wallet', 'Cash'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPayMethod(m)}
                    className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      payMethod === m
                        ? 'bg-[#2A1373] text-white border-[#2A1373]'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handlePayOnBoard}
              disabled={buyingBusId === payModalBus._id}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {buyingBusId === payModalBus._id
                ? 'Generating QR...'
                : `Pay ₹${payModalBus.fare} & Show Single-Ride QR`}
            </button>
          </div>
        </div>
      )}

      {/* QR Verification Modal (Bus OTP / QR Sticker UI) */}
      {qrModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="relative w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl bg-[#0D1E3A] text-white border border-slate-700/70">
            {/* Decorative diagonal accents */}
            <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rotate-45 bg-teal-400/20" />
            <div className="pointer-events-none absolute right-20 -bottom-16 w-48 h-48 rotate-45 bg-amber-400/80" />

            <button
              type="button"
              onClick={() => setQrModal(null)}
              aria-label="Close QR Modal"
              className="absolute right-3.5 top-3.5 z-20 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="relative z-10 p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Left Side: Bus OTP Code & Details */}
              <div className="md:col-span-7 space-y-4">
                <div>
                  <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                    Book Bus Tickets &amp; Verify Pass
                  </h3>
                  <div className="text-base sm:text-lg font-bold text-teal-300 mt-0.5">
                    SART App Bus OTP / QR
                  </div>
                </div>

                {/* Large Bus Last-4 Code */}
                <div className="text-5xl sm:text-6xl font-black tracking-[0.18em] text-white font-mono leading-none py-1">
                  {getBusLast4Code(qrModal.busNumber, qrModal.payload)}
                </div>

                <div className="text-xs sm:text-sm font-bold tracking-wider uppercase text-sky-300">
                  BUS CODE • BUS NO: {qrModal.operatorName} {qrModal.busNumber}
                </div>

                <div className="text-xs text-slate-300 font-medium">
                  {qrModal.subtitle}
                </div>

                {/* UPI Badges */}
                <div className="pt-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[#5F259F] text-white text-[11px] font-extrabold shadow-sm">
                      PhonePe
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-white text-slate-900 text-[11px] font-extrabold shadow-sm">
                      GPay
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-white text-slate-800 text-[11px] font-extrabold shadow-sm">
                      UPI
                    </span>
                  </div>
                  <div className="text-[11px] font-bold tracking-wide text-slate-200 uppercase">
                    SART BUS SYSTEM • PAY VIA UPI (PhonePe, GPay, Paytm)
                  </div>
                  <div className="text-xs font-semibold text-teal-200">
                    {qrModal.meta}
                  </div>
                </div>
              </div>

              {/* Right Side: White Scannable QR Card */}
              <div className="md:col-span-5">
                <div className="bg-white rounded-2xl p-4 text-center border-2 border-teal-400 shadow-xl space-y-2.5">
                  <div className="text-xs font-bold text-slate-800 leading-snug">
                    Activate tickets / Verify pass using bus OTP/QR
                  </div>
                  <SimpleQrSvg payload={qrModal.payload} />
                  <div className="text-xs font-extrabold text-slate-900">
                    {qrModal.operatorName} • SART Universal
                  </div>
                  <div className="text-[11px] font-bold text-emerald-600 flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{qrModal.isPassVerified ? 'Verified Pass & UPI Accepted' : 'Verified Single-Ride Ticket'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
