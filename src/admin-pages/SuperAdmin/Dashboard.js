import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  getAllUsersSuperAdmin,
  getAllOrdersSuperAdmin,
  updateOrderStatusSuperAdmin,
  getCouponUsageReport,
} from '../../services/superadminApi';
import { DataTable, Badge, Spinner } from '../../components/UI';
import logo from '../../assets/logo1.png';

const STATUS_COLORS = {
  Pending: 'bg-yellow-100 text-yellow-700',
  Confirmed: 'bg-blue-100 text-blue-700',
  Shipped: 'bg-purple-100 text-purple-700',
  'Out for Delivery': 'bg-indigo-100 text-indigo-700',
  Delivered: 'bg-green-100 text-green-700',
  Cancelled: 'bg-red-100 text-red-600',
};
const STATUSES = ['Pending', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];

const TABS = [
  { key: 'overview', label: 'Overview', icon: 'fa-th-large' },
  { key: 'users', label: 'Users', icon: 'fa-users' },
  { key: 'orders', label: 'Orders', icon: 'fa-shopping-cart' },
  { key: 'coupons', label: 'Coupon Usage', icon: 'fa-tags' },
];

function money(n) {
  return `\u20b9${Number(n || 0).toLocaleString('en-IN')}`;
}

export default function SuperAdminDashboard() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');

  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState({});
  const [orderFilter, setOrderFilter] = useState('All');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [u, o, c] = await Promise.all([
        getAllUsersSuperAdmin(),
        getAllOrdersSuperAdmin(),
        getCouponUsageReport(),
      ]);
      setUsers(u.data?.data?.users || []);
      setOrders(o.data?.data?.orders || []);
      setCoupons(c.data?.data?.coupons || []);
    } catch (err) {
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        toast.error('Session expired. Please log in again.');
        navigate('/superadmin/login');
      } else {
        toast.error('Failed to load dashboard data.');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (!localStorage.getItem('superadmin_token')) {
      navigate('/superadmin/login');
      return;
    }
    const timer = window.setTimeout(() => loadAll(), 0);
    return () => window.clearTimeout(timer);
  }, [loadAll, navigate]);

  const handleStatusChange = async (id, status) => {
    try {
      await updateOrderStatusSuperAdmin(id, status);
      toast.success('Delivery status updated!');
      setOrders((prev) => prev.map((o) => (o._id === id ? { ...o, status } : o)));
    } catch {
      toast.error('Failed to update status.');
    }
  };

  const toggleExpand = (id) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const handleLogout = () => {
    localStorage.removeItem('superadmin_token');
    localStorage.removeItem('superadmin');
    navigate('/superadmin/login');
  };

  const stats = useMemo(() => {
    const totalRevenue = orders.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0);
    const totalDiscount = orders.reduce((s, o) => s + (Number(o.totalDiscount) || 0), 0);
    const delivered = orders.filter((o) => o.status === 'Delivered').length;
    const cod = orders.filter((o) => (o.paymentMethod || 'COD') === 'COD').length;
    return {
      totalUsers: users.length,
      totalOrders: orders.length,
      totalRevenue,
      totalDiscount,
      delivered,
      cod,
      onlinePaid: orders.length - cod,
    };
  }, [users, orders]);

  const filteredOrders =
    orderFilter === 'All' ? orders : orders.filter((o) => (o.status || 'Pending') === orderFilter);

  const userColumns = [
    {
      key: 'name',
      label: 'Name',
      searchable: true,
      render: (r) => (
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
            style={{ backgroundColor: '#0f3460' }}
          >
            {(r.name || r.phone || '?')[0].toUpperCase()}
          </div>
          <span className="font-medium">{r.name || '—'}</span>
        </div>
      ),
    },
    { key: 'email', label: 'Email', searchable: true },
    { key: 'phone', label: 'Phone', searchable: true },
    {
      key: 'isVerified',
      label: 'Verified',
      render: (r) => <Badge value={r.isVerified} truthy="Verified" falsy="Unverified" />,
    },
    {
      key: 'createdAt',
      label: 'Joined',
      render: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'),
    },
  ];

  const couponColumns = [
    { key: 'code', label: 'Coupon Code', searchable: true },
    {
      key: 'source',
      label: 'Type',
      render: (r) => (
        <span
          className={`px-2 py-0.5 rounded-full text-xs font-medium ${
            r.meta?.source === 'superadmin'
              ? 'bg-indigo-100 text-indigo-700'
              : 'bg-gray-100 text-gray-700'
          }`}
        >
          {r.meta?.source === 'superadmin' ? 'Super Admin Coupon' : 'Admin Coupon'}
        </span>
      ),
    },
    {
      key: 'value',
      label: 'Discount Value',
      render: (r) =>
        r.meta?.type === 'percentage' ? `${r.meta?.value ?? '—'}%` : money(r.meta?.value),
    },
    { key: 'timesUsed', label: 'Times Used' },
    {
      key: 'totalDiscountGiven',
      label: 'Total Discount Given',
      render: (r) => money(r.totalDiscountGiven),
    },
    {
      key: 'active',
      label: 'Status',
      render: (r) => <Badge value={r.meta?.active} />,
    },
  ];

  return (
    <div className="min-h-screen" style={{ background: '#f5f6fa' }}>
      {/* Top bar — same visual language as the customer/admin panel */}
      <div className="bg-white shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Image src={logo} alt="Kanchira" className="h-9" />
            <div>
              <h1 className="text-sm font-bold text-gray-800 leading-tight">Super Admin</h1>
              <p className="text-[11px] text-gray-500 leading-tight">Full platform overview</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn-secondary" onClick={() => navigate('/superadmin/coupons')}>
              <i className="fa fa-ticket mr-1.5" /> Special Coupons
            </button>
            <button className="btn-secondary" onClick={handleLogout}>
              <i className="fa fa-sign-out mr-1.5" /> Logout
            </button>
          </div>
        </div>
        {/* Tabs */}
        <div className="max-w-7xl mx-auto px-6 flex gap-1 border-t border-gray-100">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className="px-4 py-2.5 text-sm font-medium border-b-2 transition-colors"
              style={{
                borderColor: tab === t.key ? '#0f3460' : 'transparent',
                color: tab === t.key ? '#0f3460' : '#6b7280',
              }}
            >
              <i className={`fa ${t.icon} mr-1.5`} />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : (
          <>
            {tab === 'overview' && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  {[
                    { label: 'Total Users', value: stats.totalUsers, icon: 'fa-users' },
                    { label: 'Total Orders', value: stats.totalOrders, icon: 'fa-shopping-cart' },
                    { label: 'Total Revenue', value: money(stats.totalRevenue), icon: 'fa-indian-rupee-sign' },
                    { label: 'Total Discounts Given', value: money(stats.totalDiscount), icon: 'fa-percent' },
                    { label: 'Delivered', value: stats.delivered, icon: 'fa-truck' },
                    { label: 'Cash on Delivery', value: stats.cod, icon: 'fa-money-bill' },
                  ].map((s) => (
                    <div key={s.label} className="bg-white rounded-xl p-4 shadow-sm">
                      <i className={`fa ${s.icon} text-lg mb-2`} style={{ color: '#0f3460' }} />
                      <p className="text-xs text-gray-500">{s.label}</p>
                      <p className="text-lg font-bold text-gray-800">{s.value}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-white rounded-xl shadow-sm p-4">
                  <h3 className="font-semibold text-gray-800 mb-3">Recent Orders</h3>
                  <DataTable
                    columns={[
                      { key: 'orderNumber', label: 'Order #' },
                      { key: 'address', label: 'Customer', render: (r) => r.address?.fullName || r.userId },
                      { key: 'totalAmount', label: 'Total', render: (r) => money(r.totalAmount) },
                      {
                        key: 'status',
                        label: 'Delivery Status',
                        render: (r) => (
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[r.status || 'Pending']}`}
                          >
                            {r.status || 'Pending'}
                          </span>
                        ),
                      },
                      {
                        key: 'createdAt',
                        label: 'Placed On',
                        render: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleString() : '—'),
                      },
                    ]}
                    data={orders.slice(0, 5)}
                    searchPlaceholder=""
                  />
                </div>
              </div>
            )}

            {tab === 'users' && (
              <div className="bg-white rounded-xl shadow-sm p-4">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-semibold text-gray-800">All Users</h3>
                  <span className="text-xs text-gray-500">Total: {users.length}</span>
                </div>
                <DataTable columns={userColumns} data={users} searchPlaceholder="Search users..." />
              </div>
            )}

            {tab === 'orders' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {['All', ...STATUSES].map((s) => (
                    <button
                      key={s}
                      onClick={() => setOrderFilter(s)}
                      className="px-3 py-1.5 rounded-full text-xs font-medium border"
                      style={
                        orderFilter === s
                          ? { background: '#0f3460', color: '#fff', borderColor: '#0f3460' }
                          : { background: '#fff', color: '#374151', borderColor: '#e5e7eb' }
                      }
                    >
                      {s}
                    </button>
                  ))}
                </div>

                <div className="bg-white rounded-xl shadow-sm divide-y divide-gray-100">
                  {filteredOrders.length === 0 && (
                    <p className="text-center text-sm text-gray-500 py-10">No orders found.</p>
                  )}
                  {filteredOrders.map((o) => (
                    <div key={o._id} className="p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-gray-800 text-sm">
                            {o.orderNumber || `KAN-${o._id.slice(-8).toUpperCase()}`}
                          </p>
                          <p className="text-xs text-gray-500">
                            {o.address?.fullName || o.userId} &middot;{' '}
                            {o.createdAt ? new Date(o.createdAt).toLocaleString() : '—'}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[o.status || 'Pending']}`}
                          >
                            {o.status || 'Pending'}
                          </span>
                          <select
                            className="kanchira-input text-xs py-1"
                            value={o.status || 'Pending'}
                            onChange={(e) => handleStatusChange(o._id, e.target.value)}
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                          <button
                            className="btn-secondary text-xs"
                            onClick={() => toggleExpand(o._id)}
                          >
                            {expanded[o._id] ? 'Hide' : 'Details'}
                          </button>
                        </div>
                      </div>

                      {expanded[o._id] && (
                        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="font-medium text-gray-700 mb-1">Products Ordered</p>
                            <ul className="space-y-1">
                              {(o.items || []).map((it, idx) => (
                                <li key={idx} className="flex justify-between text-xs text-gray-600">
                                  <span>
                                    {it.name} &times; {it.quantity}
                                  </span>
                                  <span>{money(it.finalPrice || it.price)}</span>
                                </li>
                              ))}
                            </ul>
                            <div className="mt-2 pt-2 border-t text-xs space-y-0.5">
                              <div className="flex justify-between">
                                <span>Coupon</span>
                                <span>{o.couponCode || '—'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Coupon Discount</span>
                                <span>{money(o.couponDiscount)}</span>
                              </div>
                              <div className="flex justify-between font-semibold">
                                <span>Total Paid</span>
                                <span>{money(o.totalAmount)}</span>
                              </div>
                            </div>
                          </div>
                          <div>
                            <p className="font-medium text-gray-700 mb-1">Delivery Address</p>
                            <p className="text-xs text-gray-600 leading-relaxed">
                              {o.address?.houseNumber}, {o.address?.currentAddress}
                              <br />
                              {o.address?.city}, {o.address?.district}, {o.address?.state} —{' '}
                              {o.address?.pincode}
                              <br />
                              Phone: {o.address?.phone}
                            </p>
                            <p className="font-medium text-gray-700 mt-2 mb-1">Payment</p>
                            <p className="text-xs text-gray-600">
                              Method: {o.paymentMethod === 'COD' ? 'Cash on Delivery' : o.paymentMethod}
                              <br />
                              Status: {o.paymentStatus}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'coupons' && (
              <div className="bg-white rounded-xl shadow-sm p-4">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-semibold text-gray-800">Coupon Usage Report</h3>
                  <span className="text-xs text-gray-500">
                    Both regular admin coupons and super-admin special coupons
                  </span>
                </div>
                <DataTable
                  columns={couponColumns}
                  data={coupons}
                  searchPlaceholder="Search coupon code..."
                  actions={(row) => (
                    <button
                      className="btn-secondary text-xs"
                      onClick={() => toggleExpand(`coupon-${row.code}`)}
                    >
                      {expanded[`coupon-${row.code}`] ? 'Hide' : 'Usage Log'}
                    </button>
                  )}
                />
                {coupons.map(
                  (c) =>
                    expanded[`coupon-${c.code}`] && (
                      <div key={c.code} className="mt-2 mb-4 border rounded-lg p-3">
                        <p className="text-xs font-semibold text-gray-700 mb-2">
                          {c.code} — usage history
                        </p>
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-left text-gray-500">
                              <th className="pb-1">Order #</th>
                              <th className="pb-1">Used On</th>
                              <th className="pb-1">Customer</th>
                              <th className="pb-1">Discount Given</th>
                              <th className="pb-1">Order Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {c.usage.map((u) => (
                              <tr key={u.orderId} className="border-t">
                                <td className="py-1">{u.orderNumber}</td>
                                <td className="py-1">
                                  {u.usedAt ? new Date(u.usedAt).toLocaleString() : '—'}
                                </td>
                                <td className="py-1">{u.customer}</td>
                                <td className="py-1">{money(u.discountGiven)}</td>
                                <td className="py-1">{money(u.orderTotal)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ),
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
