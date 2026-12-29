'use client';

import React, { useMemo, useState } from 'react';
import { toast } from 'react-toastify';

const BOOKING_STATUS_FLOW = [
  'PENDING',
  'CONFIRMED',
  'PRE_SHIPPED',
  'LOADING',
  'SHIPPED',
  'IN_TRANSIT',
  'NEAR_DELIVERY',
  'UNLOADING',
  'DELIVERED',
];

const STATUS_BADGE_MAP = {
  PENDING: { bg: '#fef3c7', color: '#b45309', label: 'PENDING' },
  CONFIRMED: { bg: '#dbeafe', color: '#1d4ed8', label: 'CONFIRMED' },
  PRE_SHIPPED: { bg: '#e0e7ff', color: '#4338ca', label: 'PRE-SHIPPED' },
  LOADING: { bg: '#fef9c3', color: '#a16207', label: 'LOADING' },
  SHIPPED: { bg: '#d1fae5', color: '#047857', label: 'SHIPPED' },
  IN_TRANSIT: { bg: '#dbeafe', color: '#1e40af', label: 'IN TRANSIT' },
  NEAR_DELIVERY: { bg: '#ffedd5', color: '#c2410c', label: 'NEAR DELIVERY' },
  UNLOADING: { bg: '#f3e8ff', color: '#7e22ce', label: 'UNLOADING' },
  DELIVERED: { bg: '#dcfce7', color: '#15803d', label: 'DELIVERED' },
  DELAYED: { bg: '#fef3c7', color: '#d97706', label: 'DELAYED' },
  CANCELLED: { bg: '#fee2e2', color: '#dc2626', label: 'CANCELLED' },
};

const INITIAL_LIVE_TRIPS = [
  {
    id: '#SART-24349',
    mode: 'Flight',
    vendor: 'IndiGo 6E-402',
    weather: '15°C • Clear',
    origin: 'MAA',
    destination: 'DEL',
    progress: 42,
    distanceInfo: '820 km • 01h 15m',
    status: 'IN_TRANSIT',
    etaTime: '08:26 PM',
    etaDate: 'Today',
    driverOrCode: '6E-402',
  },
  {
    id: '#SART-12673',
    mode: 'Train',
    vendor: 'Cheran SF Express',
    weather: '28°C • Sunny',
    origin: 'MAS',
    destination: 'CBE',
    progress: 68,
    distanceInfo: '335 km • 04h 50m',
    status: 'NEAR_DELIVERY',
    etaTime: '07:23 PM',
    etaDate: 'Today',
    driverOrCode: '12673',
  },
  {
    id: '#SART-FTL-1042',
    mode: 'FTL Cargo',
    vendor: 'Vellore Freight Logistics',
    weather: '24°C • Wind',
    origin: 'KPD',
    destination: 'BLR',
    progress: 55,
    distanceInfo: '140 km • 02h 40m',
    status: 'SHIPPED',
    etaTime: '06:45 PM',
    etaDate: 'Today',
    driverOrCode: 'TN-23-AX-9011',
  },
  {
    id: '#SART-BUS-8841',
    mode: 'Bus',
    vendor: 'TNSTC AC Sleeper',
    weather: '26°C • Clear',
    origin: 'VLR',
    destination: 'MDU',
    progress: 18,
    distanceInfo: '80 km • 01h 10m',
    status: 'LOADING',
    etaTime: '11:30 PM',
    etaDate: 'Today',
    driverOrCode: 'TN-01-N-4421',
  },
  {
    id: '#SART-22267',
    mode: 'Car Ride',
    vendor: 'SART Prime Sedan',
    weather: '29°C • Clear',
    origin: 'KPD',
    destination: 'MAA',
    progress: 0,
    distanceInfo: '135 km • 02h 20m',
    status: 'PENDING',
    etaTime: '09:15 PM',
    etaDate: 'Today',
    driverOrCode: 'TN-23-CY-1180',
  },
];

const DAILY_BARS = [
  { day: 'Dec 22', completed: 72, cancelled: 28 },
  { day: 'Dec 23', completed: 56, cancelled: 36 },
  { day: 'Dec 24', completed: 62, cancelled: 20 },
  { day: 'Dec 25', completed: 78, cancelled: 18 },
  { day: 'Dec 26', completed: 48, cancelled: 26 },
  { day: 'Dec 27', completed: 66, cancelled: 19 },
  { day: 'Dec 28', completed: 58, cancelled: 24 },
  { day: 'Dec 29', completed: 64, cancelled: 30 },
];

export default function PhoenixOverview({
  usersCount = 0,
  ordersCount = 0,
  adminsCount = 0,
  businessCount = 0,
  vehiclesCount = 0,
  totalRevenue = 0,
}) {
  const [trips, setTrips] = useState(INITIAL_LIVE_TRIPS);
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('All');
  const [selectedTripId, setSelectedTripId] = useState(INITIAL_LIVE_TRIPS[1].id);

  const filteredTrips = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trips.filter((t) => {
      const modeOk = modeFilter === 'All' || t.mode === modeFilter;
      const qOk =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.vendor.toLowerCase().includes(q) ||
        t.origin.toLowerCase().includes(q) ||
        t.destination.toLowerCase().includes(q);
      return modeOk && qOk;
    });
  }, [trips, search, modeFilter]);

  const activeTrip = trips.find((t) => t.id === selectedTripId) || trips[0];

  const handleAdvanceStatus = (tripId) => {
    setTrips((prev) =>
      prev.map((t) => {
        if (t.id !== tripId) return t;
        const idx = BOOKING_STATUS_FLOW.indexOf(t.status);
        const nextStatus =
          idx >= 0 && idx < BOOKING_STATUS_FLOW.length - 1
            ? BOOKING_STATUS_FLOW[idx + 1]
            : 'DELIVERED';
        const nextProgress = Math.min(100, Math.round(((BOOKING_STATUS_FLOW.indexOf(nextStatus) + 1) / BOOKING_STATUS_FLOW.length) * 100));
        toast.success(
          `${t.id} → ${nextStatus} (WhatsApp/SMS alert queued for ETA ${t.etaTime})`
        );
        return { ...t, status: nextStatus, progress: nextProgress };
      })
    );
  };

  return (
    <div className="space-y-5">
      {/* Top 2-Column Analytics Row (Phoenix Slim Style) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Gross Profit / Revenue by Transit Vertical */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Gross Profit &amp; Platform Volume</h3>
              <p className="text-xs text-slate-500">
                Users: <strong>{usersCount}</strong> • Businesses: <strong>{businessCount}</strong> • Vehicles: <strong>{vehiclesCount}</strong> • Admins: <strong>{adminsCount}</strong>
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 bg-slate-50">
              Total Revenue: ₹{Number(totalRevenue || 0).toLocaleString('en-IN')}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-8 space-y-3">
              {[
                { label: 'Multi-Mode Rides & Transit', val: '₹1,62,79,400', pct: '+15.50%', color: '#3874ff', up: true },
                { label: 'FTL Cargo & Carrier Bookings', val: '₹1,35,65,500', pct: '+11.09%', color: '#0097eb', up: true },
                { label: 'Vehicle Rentals & Marketplace', val: '₹2,71,31,900', pct: '+29.98%', color: '#25b003', up: true },
                { label: 'Bus, Metro & Bike Passes', val: '₹62,79,100', pct: '+03.90%', color: '#e5780b', up: true },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-b-0">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <span className="w-2.5 h-2.5 rounded-xs inline-block" style={{ background: row.color }} />
                      <span>{row.label}</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">{row.val}</div>
                  </div>
                  <span className="text-xs font-bold text-emerald-600">{row.pct}</span>
                </div>
              ))}
            </div>

            {/* Multi-Ring SVG Donut */}
            <div className="md:col-span-4 flex items-center justify-center">
              <svg viewBox="0 0 120 120" className="w-36 h-36">
                <circle cx="60" cy="60" r="48" fill="none" stroke="#e2e8f0" strokeWidth="10" />
                <circle cx="60" cy="60" r="48" fill="none" stroke="#3874ff" strokeWidth="10" strokeDasharray="190 302" strokeDashoffset="0" transform="rotate(-90 60 60)" />
                <circle cx="60" cy="60" r="34" fill="none" stroke="#e2e8f0" strokeWidth="10" />
                <circle cx="60" cy="60" r="34" fill="none" stroke="#25b003" strokeWidth="10" strokeDasharray="140 214" strokeDashoffset="0" transform="rotate(-90 60 60)" />
                <circle cx="60" cy="60" r="20" fill="none" stroke="#e5780b" strokeWidth="10" strokeDasharray="85 126" transform="rotate(-90 60 60)" />
              </svg>
            </div>
          </div>
        </div>

        {/* Right: Bookings Completed vs Cancelled Bar Chart */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Bookings ({ordersCount})</h3>
              <p className="text-xs text-slate-500">Completed and cancelled bookings</p>
            </div>
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white"
            >
              {['All', 'Flight', 'Train', 'FTL Cargo', 'Bus', 'Car Ride'].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-slate-500 mb-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#3874ff]" /> Fulfilled
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#85d2ff]" /> Cancelled
            </span>
          </div>

          <div className="h-44 flex items-end justify-between gap-2 pt-2 border-b border-slate-100">
            {DAILY_BARS.map((b) => (
              <div key={b.day} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                <div className="w-full max-w-[20px] flex flex-col items-center gap-0.5">
                  <div
                    className="w-full rounded-t-sm bg-[#3874ff]"
                    style={{ height: `${b.completed}px` }}
                    title={`Fulfilled: ${b.completed}`}
                  />
                  <div
                    className="w-full rounded-b-sm bg-[#85d2ff]"
                    style={{ height: `${b.cancelled}px` }}
                    title={`Cancelled: ${b.cancelled}`}
                  />
                </div>
                <span className="text-[10px] text-slate-400 whitespace-nowrap">{b.day}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Middle: Live Multi-Mode Bookings & Status Lifecycle Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="text-base font-bold text-slate-900">Live Transit &amp; Cargo Lifecycle</h3>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Booking ID, Route, or Mode..."
              className="border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 w-64 bg-slate-50"
            />
          </div>
          <span className="text-xs text-slate-500">
            1 to {filteredTrips.length} items of {trips.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 bg-slate-50">
                <th className="py-2.5 px-3">Booking ID</th>
                <th className="py-2.5 px-3">Mode / Operator</th>
                <th className="py-2.5 px-3">Weather</th>
                <th className="py-2.5 px-3">Route</th>
                <th className="py-2.5 px-3 min-w-[220px]">Destination Progress</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">ETA / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTrips.map((t) => {
                const badge = STATUS_BADGE_MAP[t.status] || STATUS_BADGE_MAP.PENDING;
                return (
                  <tr
                    key={t.id}
                    onClick={() => setSelectedTripId(t.id)}
                    className={`cursor-pointer transition ${
                      selectedTripId === t.id ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3 px-3 font-bold text-blue-600">{t.id}</td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">{t.vendor}</div>
                      <div className="text-[11px] text-slate-500">{t.mode}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{t.weather}</td>
                    <td className="py-3 px-3 font-bold text-slate-800">
                      {t.origin} → {t.destination}
                    </td>
                    <td className="py-3 px-3">
                      <div className="w-full bg-slate-200 rounded-full h-1.5 relative">
                        <div
                          className="bg-blue-600 h-1.5 rounded-full transition-all"
                          style={{ width: `${t.progress}%` }}
                        />
                      </div>
                      <div className="text-[10.5px] text-slate-500 mt-1">{t.distanceInfo}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className="px-2.5 py-0.5 rounded-md text-[10.5px] font-bold"
                        style={{ background: badge.bg, color: badge.color }}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-800">{t.etaTime}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAdvanceStatus(t.id);
                          }}
                          className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[10.5px] font-semibold cursor-pointer"
                        >
                          Next Stage
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom: Live Tracking Ticker & Route Status Panel */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="bg-[#1e2430] text-white px-4 py-2.5 flex items-center gap-4 overflow-x-auto text-xs">
          <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold shrink-0">
            ● Live Tracking
          </span>
          {trips.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedTripId(t.id)}
              className={`px-2.5 py-1 rounded-md whitespace-nowrap cursor-pointer border-0 ${
                selectedTripId === t.id ? 'bg-blue-600 text-white font-bold' : 'bg-white/10 text-slate-200'
              }`}
            >
              {t.driverOrCode} ({t.origin} → {t.destination}) • {t.status}
            </button>
          ))}
        </div>

        <div className="p-5 bg-gradient-to-r from-slate-50 via-blue-50/40 to-slate-50 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase text-slate-500">
              Active Route Telemetry • {activeTrip.mode}
            </div>
            <div className="text-lg font-extrabold text-slate-900 mt-0.5">
              {activeTrip.vendor} ({activeTrip.origin} → {activeTrip.destination})
            </div>
            <div className="text-xs text-slate-600 mt-1">
              Status: <strong>{activeTrip.status}</strong> • ETA: <strong>{activeTrip.etaTime}</strong> • Remaining: {activeTrip.distanceInfo}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {BOOKING_STATUS_FLOW.map((st) => {
              const reached =
                BOOKING_STATUS_FLOW.indexOf(activeTrip.status) >= BOOKING_STATUS_FLOW.indexOf(st);
              return (
                <span
                  key={st}
                  className={`px-2 py-1 rounded text-[10px] font-bold ${
                    reached ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {st}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
