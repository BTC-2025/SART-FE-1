import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { io as socketIO } from 'socket.io-client';
import { toast } from 'react-toastify';
import { getManagedOrders, updateManagedOrderStatus, deleteManagedOrder } from '../services/api';
import { maskMobile } from '../utils/masking';
import { formatOrderBookingId } from '../utils/bookingIdFormat';
import { ConfirmModal } from '../components/UI';

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  'http://localhost:5000';

const ALLOWED_SERVICES = new Set(['CARRIER', 'RENTAL', 'PARKING', 'VEHICLE_BUY', 'DRIVER_HIRE']);

const SERVICE_FILTERS = [
  { key: 'ALL', label: 'All Orders', icon: 'fa-th-large' },
  { key: 'CARRIER', label: 'Carrier / Parcels', icon: 'fa-truck' },
  { key: 'RENTAL', label: 'Vehicle Rentals', icon: 'fa-key' },
  { key: 'PARKING', label: 'Parking', icon: 'fa-parking' },
  { key: 'VEHICLE_BUY', label: 'Vehicle Purchases', icon: 'fa-shopping-bag' },
  { key: 'DRIVER_HIRE', label: 'Driver Bookings', icon: 'fa-id-card' },
];

const SERVICE_BADGE = {
  RIDE: 'bg-blue-100 text-blue-800',
  CARRIER: 'bg-purple-100 text-purple-800',
  RENTAL: 'bg-teal-100 text-teal-800',
  PARKING: 'bg-amber-100 text-amber-800',
  VEHICLE_BUY: 'bg-indigo-100 text-indigo-800',
  DRIVER_HIRE: 'bg-orange-100 text-orange-800',
};

const STATUS_BADGE = {
  PENDING: 'bg-yellow-100 text-yellow-700',
  ACTIVE: 'bg-blue-100 text-blue-700',
  CONFIRMED: 'bg-blue-100 text-blue-700',
  SHIPPED: 'bg-purple-100 text-purple-700',
  DELIVERED: 'bg-green-100 text-green-700',
  COMPLETED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-600',
};

const STATUS_OPTIONS = ['ALL', 'PENDING', 'ACTIVE', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'COMPLETED', 'CANCELLED'];

function money(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

export default function UnifiedOrdersPage({
  portalRole = 'ADMIN',
  businessId = '',
  embedded = false,
  title = 'Unified Multi-Service Orders',
}) {
  const [orders, setOrders] = useState([]);
  const [counts, setCounts] = useState({ ALL: 0 });
  const [salesSummary, setSalesSummary] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    deliveredCount: 0,
    pendingCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [activeOrder, setActiveOrder] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadOrders = useCallback(async () => {
    try {
      const params = {};
      if (portalRole === 'BUSINESS' && businessId) {
        params.role = 'BUSINESS';
        params.businessId = businessId;
      }
      const { data } = await getManagedOrders(params);
      const rawOrders = Array.isArray(data?.orders) ? data.orders : [];
      const scopedOrders = rawOrders.filter((o) =>
        ALLOWED_SERVICES.has(String(o.serviceType || '').toUpperCase())
      );
      setOrders(scopedOrders);
      const computedCounts = {
        ALL: scopedOrders.length,
        CARRIER: 0,
        RENTAL: 0,
        PARKING: 0,
        VEHICLE_BUY: 0,
        DRIVER_HIRE: 0,
      };
      let totalRevenue = 0;
      let delivered = 0;
      let activePending = 0;
      for (const o of scopedOrders) {
        const st = String(o.serviceType || '').toUpperCase();
        if (computedCounts[st] !== undefined) computedCounts[st] += 1;
        totalRevenue += Number(o.totalAmount || 0);
        const os = String(o.status || '').toUpperCase();
        if (os === 'DELIVERED' || os === 'COMPLETED' || os === 'DONE') delivered += 1;
        else if (os !== 'CANCELLED' && os !== 'REJECTED') activePending += 1;
      }
      setCounts(computedCounts);
      setSalesSummary({
        totalOrders: scopedOrders.length,
        totalRevenue,
        deliveredCount: delivered,
        pendingCount: activePending,
      });
    } catch {
      /* ignore silent fetch errors */
    } finally {
      setLoading(false);
    }
  }, [portalRole, businessId]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadOrders(), 0);
    return () => window.clearTimeout(timer);
  }, [loadOrders]);

  // Real-time Socket.io sync across Business, Admin, and Super Admin
  useEffect(() => {
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('superadmin_token') || localStorage.getItem('token') || ''
        : '';

    const socket = socketIO(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      auth: token ? { token } : undefined,
    });

    socket.on('connect', () => {
      socket.emit('join_portal_room', { role: portalRole, businessId });
    });

    socket.on('order:created', (newOrder) => {
      if (!newOrder || !newOrder.id) return;
      if (!ALLOWED_SERVICES.has(String(newOrder.serviceType || '').toUpperCase())) return;
      if (portalRole === 'BUSINESS' && businessId && newOrder.businessId !== businessId) {
        return;
      }
      setOrders((prev) => {
        if (prev.some((o) => o.id === newOrder.id)) return prev;
        return [newOrder, ...prev];
      });
      setCounts((prev) => ({
        ...prev,
        ALL: (prev.ALL || 0) + 1,
        [newOrder.serviceType]: (prev[newOrder.serviceType] || 0) + 1,
      }));
      setSalesSummary((prev) => ({
        ...prev,
        totalOrders: (prev.totalOrders || 0) + 1,
        totalRevenue: (prev.totalRevenue || 0) + Number(newOrder.totalAmount || 0),
        pendingCount: (prev.pendingCount || 0) + 1,
      }));
      toast.info(`New ${newOrder.serviceType} booking: ${newOrder.orderNumber}`);
    });

    socket.on('order:updated', (updatedOrder) => {
      if (!updatedOrder || !updatedOrder.id) return;
      setOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id ? { ...o, ...updatedOrder } : o)),
      );
      setActiveOrder((prev) =>
        prev && prev.id === updatedOrder.id ? { ...prev, ...updatedOrder } : prev,
      );
    });

    socket.on('order:deleted', (payload) => {
      if (!payload || !payload.id) return;
      setOrders((prev) => prev.filter((o) => o.id !== payload.id));
      setActiveOrder((prev) => (prev && prev.id === payload.id ? null : prev));
    });

    return () => {
      socket.disconnect();
    };
  }, [portalRole, businessId]);

  const handleStatusUpdate = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      const { data } = await updateManagedOrderStatus(orderId, nextStatus);
      const updated = data?.order || { id: orderId, status: nextStatus };
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: updated.status || nextStatus } : o)),
      );
      setActiveOrder((prev) =>
        prev && prev.id === orderId ? { ...prev, status: updated.status || nextStatus } : prev,
      );
      toast.success(`Order status updated to ${nextStatus}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteOrder = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    try {
      await deleteManagedOrder(target.id);
      setOrders((prev) => prev.filter((o) => o.id !== target.id));
      setCounts((prev) => ({
        ...prev,
        ALL: Math.max(0, (prev.ALL || 1) - 1),
        [target.serviceType]: Math.max(0, (prev[target.serviceType] || 1) - 1),
      }));
      setSalesSummary((prev) => ({
        ...prev,
        totalOrders: Math.max(0, (prev.totalOrders || 1) - 1),
        totalRevenue: Math.max(0, (prev.totalRevenue || 0) - Number(target.totalAmount || 0)),
      }));
      if (activeOrder && activeOrder.id === target.id) setActiveOrder(null);
      toast.success(`Order ${target.orderNumber} permanently deleted.`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to delete order.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (!ALLOWED_SERVICES.has(String(o.serviceType || '').toUpperCase())) {
        return false;
      }
      if (serviceFilter !== 'ALL' && String(o.serviceType).toUpperCase() !== serviceFilter) {
        return false;
      }
      if (statusFilter !== 'ALL' && String(o.status || '').toUpperCase() !== statusFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          String(o.id || '').toLowerCase().includes(q) ||
          String(o.orderNumber || '').toLowerCase().includes(q) ||
          formatOrderBookingId(o).toLowerCase().includes(q) ||
          String(o.customerName || '').toLowerCase().includes(q) ||
          String(o.customerPhone || '').toLowerCase().includes(q) ||
          String(o.businessName || '').toLowerCase().includes(q) ||
          String(o.summaryLine || '').toLowerCase().includes(q) ||
          String(o.serviceDetails?.trackingId || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, serviceFilter, statusFilter, search]);

  useEffect(() => {
    setPage(1);
  }, [serviceFilter, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const visibleOrders = useMemo(
    () => filteredOrders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredOrders, page]
  );

  return (
    <div className="space-y-5">
      {!embedded && (
        <div className="page-header flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="page-title">{title}</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Live bookings across Rides, Carriers, Rentals, Parking, Vehicle Purchases &amp; Driver Bookings
            </p>
          </div>
          <button
            type="button"
            onClick={loadOrders}
            className="btn-secondary text-xs flex items-center gap-1.5"
          >
            <i className="fa fa-refresh" /> Refresh
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Orders', value: salesSummary.totalOrders || orders.length, icon: 'fa-shopping-cart', color: '#52378A' },
          { label: 'Total Revenue', value: money(salesSummary.totalRevenue), icon: 'fa-inr', color: '#52378A' },
          { label: 'Delivered / Done', value: salesSummary.deliveredCount, icon: 'fa-check-circle', color: '#52378A' },
          { label: 'Active / Pending', value: salesSummary.pendingCount, icon: 'fa-clock-o', color: '#52378A' },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl px-3 py-2 text-white flex items-center gap-2.5 shadow-sm"
            style={{ backgroundColor: card.color }}
          >
            <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0 text-xs">
              <i className={`fa ${card.icon} text-yellow-200`} />
            </div>
            <div>
              <p className="text-[10px] font-semibold text-yellow-200 uppercase tracking-wide m-0 leading-tight">
                {card.label}
              </p>
              <p className="text-base font-bold m-0 leading-tight mt-0.5">{card.value ?? 0}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Category Filter Pills with Live Counts */}
      <div className="flex flex-wrap gap-2">
        {SERVICE_FILTERS.map((cat) => {
          const isActive = serviceFilter === cat.key;
          const count = counts[cat.key] ?? (cat.key === 'ALL' ? orders.length : 0);
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setServiceFilter(cat.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                isActive
                  ? 'text-white border-transparent'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400'
              }`}
              style={isActive ? { backgroundColor: '#52378A' } : {}}
            >
              <i className={`fa ${cat.icon}`} />
              <span>{cat.label}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[11px] ${isActive ? 'bg-white/20' : 'bg-gray-100 text-gray-600'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Status Dropdown */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <i className="fa fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
          <input
            type="text"
            className="w-full border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs bg-white text-slate-800 outline-none focus:border-indigo-500"
            placeholder="Search by Order ID or Customer name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white text-slate-800 outline-none focus:border-indigo-500"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st === 'ALL' ? 'All Statuses' : st}
            </option>
          ))}
        </select>
      </div>

      {/* Master Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-12">
            <div
              className="spinner"
              style={{
                width: 36,
                height: 36,
                borderTopColor: '#52378A',
                borderColor: 'rgba(100,1,1,0.2)',
                borderWidth: 4,
              }}
            />
          </div>
        ) : (
          <table className="w-full text-[11px] text-left border-collapse">
            <thead>
              <tr className="text-white text-[11px] uppercase" style={{ backgroundColor: '#52378A' }}>
                <th className="px-2.5 py-2.5">#</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">Order #</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">Service</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap max-w-[135px]">Customer</th>
                <th className="px-2.5 py-2.5 max-w-[160px]">Route / Item</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">Business</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">Total</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">Status</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">Placed On</th>
                <th className="px-2.5 py-2.5 whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visibleOrders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center text-gray-500 py-10">
                    No records found.
                  </td>
                </tr>
              ) : (
                visibleOrders.map((o, idx) => {
                  const statusUpper = String(o.status || 'PENDING').toUpperCase();
                  return (
                    <tr key={o.id} className="hover:bg-gray-50">
                      <td className="px-2.5 py-2.5 text-gray-500">{(page - 1) * PAGE_SIZE + idx + 1}</td>
                      <td className="px-2.5 py-2.5 font-mono text-[11px] font-semibold text-indigo-800 whitespace-nowrap">
                        {formatOrderBookingId(o)}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                            SERVICE_BADGE[o.serviceType] || 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {o.serviceType}
                        </span>
                      </td>
                      <td className="px-2.5 py-2.5 max-w-[135px]">
                        <div className="font-medium text-gray-800 truncate" title={o.customerName || 'Customer'}>
                          {o.customerName || 'Customer'}
                        </div>
                        <div className="font-mono text-[10.5px] text-gray-500 whitespace-nowrap">
                          {maskMobile(o.customerPhone)}
                        </div>
                      </td>
                      <td className="px-2.5 py-2.5 max-w-[160px] truncate text-gray-700" title={o.summaryLine}>
                        {o.summaryLine || '—'}
                      </td>
                      <td className="px-2.5 py-2.5 text-[11px] text-gray-600 whitespace-nowrap max-w-[165px] truncate" title={o.businessName || 'SART Partner'}>
                        {o.businessName || 'SART Partner'}
                      </td>
                      <td className="px-2.5 py-2.5 font-semibold text-gray-800 whitespace-nowrap">{money(o.totalAmount)}</td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                            STATUS_BADGE[statusUpper] || 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {statusUpper}
                        </span>
                      </td>
                      <td className="px-2.5 py-2.5 text-[10.5px] text-gray-500 whitespace-nowrap">
                        {o.createdAt ? new Date(o.createdAt).toLocaleString() : '—'}
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setActiveOrder(o)}
                            className="px-2.5 py-1 rounded bg-[#52378A] text-white text-[11px] font-semibold border-0 cursor-pointer hover:opacity-90"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            title="Delete Order Permanently"
                            onClick={() => setDeleteTarget(o)}
                            className="btn-danger btn-icon"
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
        {!loading && filteredOrders.length > 0 && (
          <div className="px-4 py-2.5 border-t border-gray-100 text-xs text-gray-600 flex flex-wrap items-center justify-between gap-2">
            <span>
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredOrders.length)} of {filteredOrders.length} bookings (10 per page)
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
                        ? 'bg-[#52378A] text-white border-[#52378A] font-semibold'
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

      {/* Dynamic Service-Specific Details Modal */}
      {activeOrder && (
        <div className="modal-overlay" onClick={() => setActiveOrder(null)}>
          <div
            className="bg-white rounded-xl shadow-2xl p-6 max-w-xl w-full mx-4 max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b pb-3 mb-4">
              <div>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                    SERVICE_BADGE[activeOrder.serviceType] || 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {activeOrder.serviceType}
                </span>
                <h3 className="text-lg font-bold text-gray-800 mt-1">
                  Order {formatOrderBookingId(activeOrder)}
                </h3>
                <p className="text-xs text-gray-500">
                  {activeOrder.createdAt ? new Date(activeOrder.createdAt).toLocaleString() : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveOrder(null)}
                className="text-gray-400 hover:text-gray-700 text-lg bg-transparent border-0 cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm mb-4">
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500">Customer</p>
                <p className="font-semibold text-gray-800">{activeOrder.customerName}</p>
                <p className="font-mono text-xs text-gray-600">{maskMobile(activeOrder.customerPhone)}</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-500">Business / Payment</p>
                <p className="font-semibold text-gray-800">{activeOrder.businessName}</p>
                <p className="text-xs text-gray-600">
                  {money(activeOrder.totalAmount)} &middot; {activeOrder.paymentMethod}
                </p>
              </div>
            </div>

            {/* Service-Specific Details */}
            <div className="border rounded-lg p-3 mb-4 text-xs space-y-1.5 bg-gray-50/60">
              <p className="font-semibold text-gray-700 text-sm mb-1">Service Details</p>
              <p><strong>Summary:</strong> {activeOrder.summaryLine || '—'}</p>

              {activeOrder.serviceType === 'CARRIER' && (
                <>
                  <p><strong>Pickup:</strong> {activeOrder.serviceDetails?.pickupLocation || '—'}</p>
                  <p><strong>Drop:</strong> {activeOrder.serviceDetails?.dropLocation || '—'}</p>
                  <p><strong>Receiver:</strong> {activeOrder.serviceDetails?.receiverName || '—'}</p>
                  <p><strong>Package Weight:</strong> {activeOrder.serviceDetails?.packageWeight || '—'}</p>
                  <p><strong>Tracking ID / E-Way Bill:</strong> {activeOrder.serviceDetails?.trackingId || activeOrder.orderNumber}</p>
                </>
              )}

              {activeOrder.serviceType === 'PARKING' && (
                <>
                  <p><strong>Spot:</strong> {activeOrder.serviceDetails?.spotName || '—'}</p>
                  <p><strong>Slot Number:</strong> {activeOrder.serviceDetails?.slotNumber || '—'}</p>
                  <p><strong>Entry Time:</strong> {activeOrder.serviceDetails?.entryTime || '—'}</p>
                  <p><strong>Exit / Duration:</strong> {activeOrder.serviceDetails?.exitTime || '—'}</p>
                  <p><strong>Vehicle #:</strong> {activeOrder.serviceDetails?.vehicleNumber || '—'}</p>
                </>
              )}

              {activeOrder.serviceType === 'RENTAL' && (
                <>
                  <p><strong>Vehicle:</strong> {activeOrder.serviceDetails?.vehicleName || '—'}</p>
                  <p><strong>Pickup:</strong> {activeOrder.serviceDetails?.pickupLocation} ({activeOrder.serviceDetails?.pickupDate} {activeOrder.serviceDetails?.pickupTime})</p>
                  <p><strong>Return:</strong> {activeOrder.serviceDetails?.dropLocation} ({activeOrder.serviceDetails?.returnDate} {activeOrder.serviceDetails?.returnTime})</p>
                </>
              )}

              {(activeOrder.serviceType === 'RIDE' || activeOrder.serviceType === 'DRIVER_HIRE') && (
                <>
                  <p><strong>Pickup:</strong> {activeOrder.serviceDetails?.pickupLocation || '—'}</p>
                  <p><strong>Drop:</strong> {activeOrder.serviceDetails?.dropLocation || '—'}</p>
                  {activeOrder.serviceDetails?.details && (
                    <p><strong>Notes:</strong> {activeOrder.serviceDetails.details}</p>
                  )}
                </>
              )}

              {activeOrder.serviceType === 'VEHICLE_BUY' && Array.isArray(activeOrder.serviceDetails?.items) && (
                <ul className="space-y-1 pt-1">
                  {activeOrder.serviceDetails.items.map((it, i) => (
                    <li key={i} className="flex justify-between">
                      <span>{it.name} &times; {it.quantity}</span>
                      <span>{money(it.finalPrice || it.price)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Status Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
              <div className="flex flex-wrap gap-2">
                {activeOrder.serviceType === 'CARRIER' && (
                  <button
                    type="button"
                    disabled={updatingId === activeOrder.id}
                    onClick={() => handleStatusUpdate(activeOrder.id, 'SHIPPED')}
                    className="px-3 py-1.5 rounded bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold border-0 cursor-pointer"
                  >
                    Mark as Shipped
                  </button>
                )}
                {['CONFIRMED', 'DELIVERED', 'COMPLETED', 'CANCELLED'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    disabled={updatingId === activeOrder.id}
                    onClick={() => handleStatusUpdate(activeOrder.id, st)}
                    className="px-3 py-1.5 rounded bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-semibold border-0 cursor-pointer"
                  >
                    {st}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveOrder(null)}
                className="btn-secondary text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteOrder}
        message={
          deleteTarget
            ? `Permanently delete order ${deleteTarget.orderNumber} for ${deleteTarget.customerName}? This cannot be undone.`
            : ''
        }
      />
    </div>
  );
}
