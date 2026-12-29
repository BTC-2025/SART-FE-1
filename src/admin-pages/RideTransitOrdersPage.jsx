import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { io as socketIO } from 'socket.io-client';
import { toast } from 'react-toastify';
import { getManagedOrders, updateManagedOrderStatus, deleteManagedOrder } from '../services/api';
import { maskMobile } from '../utils/masking';
import { detectTransitMode, formatTransitBookingId } from '../utils/bookingIdFormat';
import { ConfirmModal } from '../components/UI';

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  'http://localhost:5000';

const TRANSIT_MODES = [
  { key: 'ALL', label: 'All Bookings' },
  { key: 'BIKE', label: 'Bike Rides' },
  { key: 'AUTO', label: 'Auto Rides' },
  { key: 'CAR', label: 'Car Rides' },
  { key: 'BUS', label: 'Bus Bookings' },
  { key: 'TRAIN', label: 'Train Bookings' },
  { key: 'FLIGHT', label: 'Flight Bookings' },
  { key: 'SHIP', label: 'Ship Bookings' },
  { key: 'HELICOPTER', label: 'Helicopter Bookings' },
];

const MODE_BADGE = {
  BIKE: 'bg-emerald-100 text-emerald-800',
  AUTO: 'bg-amber-100 text-amber-800',
  CAR: 'bg-blue-100 text-blue-800',
  BUS: 'bg-purple-100 text-purple-800',
  TRAIN: 'bg-indigo-100 text-indigo-800',
  FLIGHT: 'bg-sky-100 text-sky-800',
  SHIP: 'bg-cyan-100 text-cyan-800',
  HELICOPTER: 'bg-rose-100 text-rose-800',
};

const STATUS_BADGE = {
  PENDING: 'bg-amber-100 text-amber-800',
  CONFIRMED: 'bg-blue-100 text-blue-800',
  ACTIVE: 'bg-sky-100 text-sky-800',
  IN_TRANSIT: 'bg-indigo-100 text-indigo-800',
  DELIVERED: 'bg-green-100 text-green-800',
  COMPLETED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-700',
};

export default function RideTransitOrdersPage({ onlyGroupTours = false }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modeFilter, setModeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const loadOrders = useCallback(async () => {
    try {
      const { data } = await getManagedOrders({});
      const rawOrders = Array.isArray(data?.orders) ? data.orders : [];
      const rideOrders = rawOrders.filter((o) => {
        if (onlyGroupTours) {
          const text = `${o.summaryLine || ''} ${o.itemTitle || ''} ${o.routeSummary || ''} ${o.serviceDetails?.mode || ''}`.toLowerCase();
          return (
            Boolean(o.serviceDetails?.isGroupTrip) ||
            text.includes('planning trip') ||
            text.includes('legs)') ||
            text.includes('group') ||
            text.includes('tour')
          );
        }
        return String(o.serviceType || '').toUpperCase() === 'RIDE';
      });
      setOrders(rideOrders);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('superadmin_token') || localStorage.getItem('token') || ''
        : '';

    const socket = socketIO(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      auth: token ? { token } : undefined,
    });

    socket.on('order:created', (newOrder) => {
      if (!newOrder || String(newOrder.serviceType || '').toUpperCase() !== 'RIDE') return;
      setOrders((prev) => (prev.some((o) => o.id === newOrder.id) ? prev : [newOrder, ...prev]));
    });

    socket.on('order:status', (payload) => {
      if (!payload?.id) return;
      setOrders((prev) =>
        prev.map((o) => (o.id === payload.id ? { ...o, status: payload.status } : o))
      );
    });

    return () => socket.disconnect();
  }, []);

  const modeCounts = useMemo(() => {
    const c = {
      ALL: orders.length,
      BIKE: 0,
      AUTO: 0,
      CAR: 0,
      BUS: 0,
      TRAIN: 0,
      FLIGHT: 0,
      SHIP: 0,
      HELICOPTER: 0,
    };
    orders.forEach((o) => {
      const m = detectTransitMode(o);
      if (c[m] !== undefined) c[m] += 1;
    });
    return c;
  }, [orders]);

  const summary = useMemo(() => {
    let revenue = 0;
    let completed = 0;
    let pending = 0;
    orders.forEach((o) => {
      revenue += Number(o.totalAmount || 0);
      const st = String(o.status || '').toUpperCase();
      if (st === 'DELIVERED' || st === 'COMPLETED' || st === 'DONE') completed += 1;
      else if (st !== 'CANCELLED' && st !== 'REJECTED') pending += 1;
    });
    return { total: orders.length, revenue, completed, pending };
  }, [orders]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const m = detectTransitMode(o);
      if (modeFilter !== 'ALL' && m !== modeFilter) return false;
      if (statusFilter !== 'ALL' && String(o.status || '').toUpperCase() !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          formatTransitBookingId(o).toLowerCase().includes(q) ||
          String(o.orderNumber || '').toLowerCase().includes(q) ||
          String(o.customerName || '').toLowerCase().includes(q) ||
          String(o.summaryLine || o.itemTitle || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, modeFilter, statusFilter, search]);

  useEffect(() => {
    setPage(1);
  }, [modeFilter, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visibleRows = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page]
  );

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      await updateManagedOrderStatus(orderId, nextStatus);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)));
      toast.success(`Booking updated to ${nextStatus}`);
    } catch {
      toast.error('Failed to update status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteManagedOrder(deleteTarget.id);
      setOrders((prev) => prev.filter((o) => o.id !== deleteTarget.id));
      toast.success('Booking removed.');
    } catch {
      toast.error('Failed to delete booking.');
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 m-0">
            {onlyGroupTours ? 'Booked Multi-Leg & Group Tour Rides' : '8-Mode Ride & Transit Bookings'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {onlyGroupTours
              ? 'Planning Trip legs, chained Booking IDs & group tour rides'
              : 'Bike, Auto, Car, Bus, Train, Flight, Ship & Helicopter bookings with mode-specific IDs'}
          </p>
        </div>
        <button type="button" onClick={loadOrders} className="btn-secondary text-xs">
          <i className="fa fa-refresh mr-1" /> Refresh
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Bookings', value: summary.total },
          { label: 'Total Revenue', value: `₹${summary.revenue.toLocaleString('en-IN')}` },
          { label: 'Completed', value: summary.completed },
          { label: 'Active / Pending', value: summary.pending },
        ].map((k) => (
          <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-3.5">
            <div className="text-[10.5px] font-bold uppercase text-slate-500">{k.label}</div>
            <div className="text-lg font-extrabold text-slate-900 mt-1">{k.value}</div>
          </div>
        ))}
      </div>

      {/* 8-Mode Filter Tabs + Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
        <div className="flex flex-wrap gap-1.5">
          {TRANSIT_MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setModeFilter(m.key)}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                modeFilter === m.key
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {m.label} ({modeCounts[m.key] ?? 0})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <input
            type="text"
            className="w-64 border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white text-slate-800 outline-none"
            placeholder="Search Booking ID, PNR, Customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white text-slate-800 outline-none"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {['ALL', 'PENDING', 'CONFIRMED', 'ACTIVE', 'COMPLETED', 'DELIVERED', 'CANCELLED'].map((st) => (
              <option key={st} value={st}>
                {st === 'ALL' ? 'All Statuses' : st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-12">
            <div
              className="spinner"
              style={{
                width: 34,
                height: 34,
                borderTopColor: '#4f46e5',
                borderColor: '#e2e8f0',
                borderWidth: 4,
              }}
            />
          </div>
        ) : (
          <table className="w-full text-[11px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase">
                <th className="px-3 py-2.5">#</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Booking / PNR ID</th>
                <th className="px-3 py-2.5">Mode</th>
                <th className="px-3 py-2.5">Customer</th>
                <th className="px-3 py-2.5">Route / Service Details</th>
                <th className="px-3 py-2.5">Fare</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Placed On</th>
                <th className="px-3 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center text-slate-500 py-10">
                    No {modeFilter === 'ALL' ? 'ride or transit' : modeFilter.toLowerCase()} bookings found.
                  </td>
                </tr>
              ) : (
                visibleRows.map((o, idx) => {
                  const mode = detectTransitMode(o);
                  const st = String(o.status || 'PENDING').toUpperCase();
                  return (
                    <tr key={o.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2 text-slate-500">{(page - 1) * PAGE_SIZE + idx + 1}</td>
                      <td className="px-3 py-2 font-mono font-bold text-indigo-800 whitespace-nowrap">
                        {formatTransitBookingId(o)}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${MODE_BADGE[mode] || 'bg-slate-100 text-slate-700'}`}>
                          {mode}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <div className="font-semibold text-slate-800 whitespace-nowrap">{o.customerName || 'Customer'}</div>
                        <div className="font-mono text-[10px] text-slate-500 whitespace-nowrap">{maskMobile(o.customerPhone)}</div>
                      </td>
                      <td className="px-3 py-2 text-slate-700 max-w-[260px] truncate">
                        {o.summaryLine || o.itemTitle || o.routeSummary || '—'}
                      </td>
                      <td className="px-3 py-2 font-semibold whitespace-nowrap">
                        ₹{Number(o.totalAmount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${STATUS_BADGE[st] || 'bg-slate-100 text-slate-700'}`}>
                          {st}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-slate-500 whitespace-nowrap">
                        {o.createdAt ? new Date(o.createdAt).toLocaleString() : '—'}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {st !== 'COMPLETED' && st !== 'DELIVERED' && (
                            <button
                              type="button"
                              disabled={updatingId === o.id}
                              onClick={() => handleStatusChange(o.id, 'COMPLETED')}
                              className="px-2 py-1 rounded bg-green-600 hover:bg-green-700 text-white text-[10.5px] font-semibold border-0 cursor-pointer"
                            >
                              Complete
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(o)}
                            className="btn-danger btn-icon"
                            title="Delete"
                          >
                            <i className="fa fa-trash text-xs" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
        {!loading && filtered.length > 0 && (
          <div className="px-4 py-2.5 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
            <span>
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} bookings (10 per page)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-700 disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              {[0, 1]
                .map((offset) => Math.floor((page - 1) / 2) * 2 + 1 + offset)
                .filter((pg) => pg <= totalPages)
                .map((pg) => (
                  <button
                    key={pg}
                    type="button"
                    onClick={() => setPage(pg)}
                    className={`px-2.5 py-1 rounded border cursor-pointer ${
                      pg === page
                        ? 'bg-indigo-600 text-white border-indigo-600 font-semibold'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {pg}
                  </button>
                ))}
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-700 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        message={deleteTarget ? `Delete booking ${formatTransitBookingId(deleteTarget)}?` : ''}
      />
    </div>
  );
}
