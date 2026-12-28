import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  getAllUsersSuperAdmin,
  getAllOrdersSuperAdmin,
  updateOrderStatusSuperAdmin,
  getCouponUsageReport,
  getAdminsSuperAdmin,
  createAdminSuperAdmin,
  deleteAdminSuperAdmin,
} from '../../services/superadminApi';
import { getAllBusinessUsers, getProducts } from '../../services/api';
import { DataTable, Badge, Spinner } from '../../components/UI';
import { ADMIN_ROLE_TEMPLATES, VEHICLE_SCOPES } from '../../config/adminPermissions';
import '../adminNeonTheme.css';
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
  { key: 'admins', label: 'Admins', icon: 'fa-user-plus' },
  { key: 'users', label: 'Users', icon: 'fa-users' },
  { key: 'orders', label: 'Orders', icon: 'fa-shopping-cart' },
  { key: 'coupons', label: 'Coupon Usage', icon: 'fa-tags' },
];

function money(n) {
  return `\u20b9${Number(n || 0).toLocaleString('en-IN')}`;
}

export default function SuperAdminDashboard({ initialTab = 'overview' }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState(initialTab);

  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [businessUsersCount, setBusinessUsersCount] = useState(0);
  const [vehiclesCount, setVehiclesCount] = useState(0);
  const [adminForm, setAdminForm] = useState({
    name: '',
    email: '',
    password: '',
    adminRole: 'KYC_ADMIN',
    purpose: ADMIN_ROLE_TEMPLATES.KYC_ADMIN.label,
    vehicleScope: 'ALL',
  });
  const [showAdminPwd, setShowAdminPwd] = useState(false);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState({});
  const [orderFilter, setOrderFilter] = useState('All');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [u, o, c, a, bu, pr, rbac] = await Promise.all([
        getAllUsersSuperAdmin(),
        getAllOrdersSuperAdmin(),
        getCouponUsageReport(),
        getAdminsSuperAdmin(),
        getAllBusinessUsers().catch(() => null),
        getProducts().catch(() => null),
        fetch('/api/admin/rbac', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]);
      setUsers(u.data?.data?.users || []);
      setOrders(o.data?.data?.orders || []);
      setCoupons(c.data?.data?.coupons || []);
      const rawAdmins = a.data?.data?.admins || a.data?.admins || [];
      const rbacByEmail = new Map(
        (rbac?.admins || []).map((ra) => [String(ra.email || '').toLowerCase(), ra])
      );
      const mergedAdmins = rawAdmins.map((adm) => {
        const meta = rbacByEmail.get(String(adm.email || '').toLowerCase());
        return meta
          ? {
              ...adm,
              adminRole: meta.adminRole || adm.adminRole,
              purpose: meta.purpose || adm.purpose,
              assignedVehicleTypes: meta.assignedVehicleTypes || adm.assignedVehicleTypes,
              isActive: typeof meta.isActive === 'boolean' ? meta.isActive : adm.isActive,
            }
          : adm;
      });
      setAdmins(mergedAdmins);
      const buList = bu?.data?.data?.users || bu?.data?.users || bu?.data?.data || (Array.isArray(bu?.data) ? bu.data : []);
      setBusinessUsersCount(Array.isArray(buList) ? buList.length : 0);
      const prList = pr?.data?.products || pr?.data?.data || (Array.isArray(pr?.data) ? pr.data : []);
      setVehiclesCount(Array.isArray(prList) ? prList.length : 0);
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

  const handleCreateAdmin = async (ev) => {
    ev.preventDefault();
    if (!adminForm.name.trim() || !adminForm.email.trim() || !adminForm.password) {
      toast.error('Name, email, and password are required.');
      return;
    }
    setCreatingAdmin(true);
    try {
      const res = await createAdminSuperAdmin(adminForm);
      const created = res.data?.data?.admin || res.data?.admin;
      const tpl = ADMIN_ROLE_TEMPLATES[adminForm.adminRole];
      await fetch('/api/admin/rbac', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'CREATE_ADMIN',
          name: adminForm.name.trim(),
          email: adminForm.email.trim(),
          adminRole: adminForm.adminRole,
          purpose: adminForm.purpose || tpl?.label || adminForm.adminRole,
          permissions: tpl?.permissions || [],
          assignedVehicleTypes: [adminForm.vehicleScope || 'ALL'],
        }),
      }).catch(() => null);

      const enriched = created
        ? {
            ...created,
            adminRole: adminForm.adminRole,
            purpose: adminForm.purpose || tpl?.label || adminForm.adminRole,
            assignedVehicleTypes: [adminForm.vehicleScope || 'ALL'],
          }
        : null;
      if (enriched) {
        setAdmins((prev) => [enriched, ...prev]);
      } else {
        await loadAll();
      }
      setAdminForm({
        name: '',
        email: '',
        password: '',
        adminRole: 'KYC_ADMIN',
        purpose: ADMIN_ROLE_TEMPLATES.KYC_ADMIN.label,
        vehicleScope: 'ALL',
      });
      toast.success('Admin created!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create admin.');
    } finally {
      setCreatingAdmin(false);
    }
  };

  const handleDeleteAdmin = async (id) => {
    try {
      await deleteAdminSuperAdmin(id);
      setAdmins((prev) => prev.filter((a) => a._id !== id));
      toast.success('Admin deleted!');
    } catch {
      toast.error('Failed to delete admin.');
    }
  };

  const handleSaveEditAdmin = async (ev) => {
    ev.preventDefault();
    if (!editingAdmin) return;
    setSavingEdit(true);
    try {
      const tpl = ADMIN_ROLE_TEMPLATES[editingAdmin.adminRole];
      const res = await fetch('/api/admin/rbac', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'UPDATE_ADMIN',
          id: editingAdmin._id || editingAdmin.id,
          email: editingAdmin.email,
          name: editingAdmin.name,
          adminRole: editingAdmin.adminRole,
          purpose: editingAdmin.purpose || tpl?.label || editingAdmin.adminRole,
          permissions: tpl?.permissions || [],
          assignedVehicleTypes: [editingAdmin.vehicleScope || 'ALL'],
        }),
      });
      const data = await res.json();
      if (!data.success) {
        toast.error(data.message || 'Failed to update admin.');
        return;
      }
      setAdmins((prev) =>
        prev.map((a) =>
          (a._id && a._id === editingAdmin._id) || a.email === editingAdmin.email
            ? {
                ...a,
                name: editingAdmin.name,
                adminRole: editingAdmin.adminRole,
                purpose: editingAdmin.purpose || tpl?.label || editingAdmin.adminRole,
                assignedVehicleTypes: [editingAdmin.vehicleScope || 'ALL'],
              }
            : a
        )
      );
      setEditingAdmin(null);
      toast.success('Admin updated!');
    } catch {
      toast.error('Failed to update admin.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('superadmin_token');
    localStorage.removeItem('superadmin');
    navigate('/superadmin/login');
  };

  const stats = useMemo(() => {
    const totalRevenue = orders.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0);
    const totalDiscount = orders.reduce((s, o) => s + (Number(o.totalDiscount) || 0), 0);
    const delivered = orders.filter((o) => o.status === 'Delivered').length;
    const pending = orders.filter((o) => (o.status || 'Pending') === 'Pending').length;
    const cod = orders.filter((o) => (o.paymentMethod || 'COD') === 'COD').length;
    return {
      totalAdmins: admins.length,
      totalBusinessUsers: businessUsersCount,
      totalUsers: users.length,
      totalOrders: orders.length,
      totalRevenue,
      totalDiscount,
      totalProfit: totalRevenue - totalDiscount,
      totalVehicles: vehiclesCount,
      pending,
      delivered,
      cod,
      onlinePaid: orders.length - cod,
    };
  }, [admins.length, businessUsersCount, users.length, orders, vehiclesCount]);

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
          className={`px-2 py-0.5 rounded-full text-xs font-medium ${r.meta?.source === 'superadmin'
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
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Admins', value: stats.totalAdmins, icon: 'fa-user-shield' },
                    { label: 'Total Business Users', value: stats.totalBusinessUsers, icon: 'fa-briefcase' },
                    { label: 'Total Users', value: stats.totalUsers, icon: 'fa-users' },
                    { label: 'Total Sales', value: money(stats.totalRevenue), icon: 'fa-chart-line' },
                    { label: 'Total Vehicles', value: stats.totalVehicles, icon: 'fa-car' },
                    { label: 'Total Profit', value: money(stats.totalProfit), icon: 'fa-indian-rupee-sign' },
                    { label: 'Total Pending', value: stats.pending, icon: 'fa-clock' },
                    { label: 'Total Completed', value: stats.delivered, icon: 'fa-check-circle' },
                  ].map((s) => (
                    <div key={s.label} className="bg-white rounded-xl p-4 shadow-sm">
                      <i className={`fa ${s.icon} text-lg mb-2`} style={{ color: '#0f3460' }} />
                      <p className="text-xs text-gray-500">{s.label}</p>
                      <p className="text-lg font-bold text-gray-800">{s.value}</p>
                    </div>
                  ))}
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

            {tab === 'admins' && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl shadow p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold text-gray-800">
                      Admins ({admins.length})
                    </h2>
                  </div>
                  <form onSubmit={handleCreateAdmin} className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
                    <input
                      type="text"
                      className="kanchira-input text-black"
                      placeholder="Name"
                      value={adminForm.name}
                      onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                    />
                    <input
                      type="email"
                      className="kanchira-input text-black"
                      placeholder="Email (@bnxmail.com)"
                      value={adminForm.email}
                      onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                    />
                    <div className="relative">
                      <input
                        type={showAdminPwd ? 'text' : 'password'}
                        className="kanchira-input text-black pr-10 w-full"
                        placeholder="Password"
                        autoComplete="new-password"
                        value={adminForm.password}
                        onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 border-0 bg-transparent cursor-pointer"
                        onClick={() => setShowAdminPwd((s) => !s)}
                      >
                        <i className={`fa ${showAdminPwd ? 'fa-eye-slash' : 'fa-eye'}`} />
                      </button>
                    </div>
                    <select
                      className="kanchira-input text-black"
                      value={adminForm.adminRole}
                      onChange={(e) => {
                        const nextRole = e.target.value;
                        const tpl = ADMIN_ROLE_TEMPLATES[nextRole];
                        setAdminForm({
                          ...adminForm,
                          adminRole: nextRole,
                          purpose: tpl ? tpl.label : nextRole,
                        });
                      }}
                    >
                      {Object.entries(ADMIN_ROLE_TEMPLATES).map(([key, tpl]) => (
                        <option key={key} value={key}>
                          {tpl.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      className="kanchira-input text-black"
                      placeholder="Work Purpose (e.g. KYC Verification, Payouts...)"
                      value={adminForm.purpose}
                      onChange={(e) => setAdminForm({ ...adminForm, purpose: e.target.value })}
                    />
                    <div className="flex items-center gap-2">
                      <select
                        className="kanchira-input text-black flex-1"
                        value={adminForm.vehicleScope}
                        onChange={(e) => setAdminForm({ ...adminForm, vehicleScope: e.target.value })}
                      >
                        {VEHICLE_SCOPES.map((vt) => (
                          <option key={vt} value={vt}>
                            Vehicle: {vt}
                          </option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        disabled={creatingAdmin}
                        className="px-5 py-2 text-xs font-bold cursor-pointer sart-neon-pill-btn shrink-0"
                      >
                        {creatingAdmin ? 'Adding...' : 'Add Admin'}
                      </button>
                    </div>
                  </form>
                  {editingAdmin && (
                    <form
                      onSubmit={handleSaveEditAdmin}
                      className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-5 p-4 rounded-2xl bg-purple-50 border border-purple-200"
                    >
                      <input
                        type="text"
                        className="kanchira-input text-black"
                        placeholder="Name"
                        value={editingAdmin.name}
                        onChange={(e) => setEditingAdmin({ ...editingAdmin, name: e.target.value })}
                      />
                      <select
                        className="kanchira-input text-black"
                        value={editingAdmin.adminRole}
                        onChange={(e) => {
                          const nextRole = e.target.value;
                          const tpl = ADMIN_ROLE_TEMPLATES[nextRole];
                          setEditingAdmin({
                            ...editingAdmin,
                            adminRole: nextRole,
                            purpose: tpl ? tpl.label : nextRole,
                          });
                        }}
                      >
                        {Object.entries(ADMIN_ROLE_TEMPLATES).map(([key, tpl]) => (
                          <option key={key} value={key}>
                            {tpl.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        className="kanchira-input text-black"
                        placeholder="Work Purpose"
                        value={editingAdmin.purpose}
                        onChange={(e) => setEditingAdmin({ ...editingAdmin, purpose: e.target.value })}
                      />
                      <select
                        className="kanchira-input text-black"
                        value={editingAdmin.vehicleScope}
                        onChange={(e) => setEditingAdmin({ ...editingAdmin, vehicleScope: e.target.value })}
                      >
                        {VEHICLE_SCOPES.map((vt) => (
                          <option key={vt} value={vt}>
                            Vehicle: {vt}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={savingEdit}
                          className="px-4 py-2 text-xs font-bold cursor-pointer sart-neon-pill-btn"
                        >
                          {savingEdit ? 'Saving...' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingAdmin(null)}
                          className="px-3 py-2 text-xs font-bold rounded-full border border-gray-300 text-gray-700 bg-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  <DataTable
                    columns={[
                      { key: 'name', label: 'Name', searchable: true },
                      { key: 'email', label: 'Email', searchable: true },
                      {
                        key: 'purpose',
                        label: 'Purpose / Role',
                        searchable: true,
                        render: (r) =>
                          r.purpose ||
                          ADMIN_ROLE_TEMPLATES[r.adminRole]?.label ||
                          r.adminRole ||
                          'General Admin',
                      },
                      {
                        key: 'assignedVehicleTypes',
                        label: 'Vehicle Scope',
                        render: (r) =>
                          Array.isArray(r.assignedVehicleTypes) && r.assignedVehicleTypes.length
                            ? r.assignedVehicleTypes.join(', ')
                            : 'ALL',
                      },
                      {
                        key: 'createdAt',
                        label: 'Created',
                        render: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'),
                      },
                      {
                        key: 'actions',
                        label: 'Actions',
                        render: (r) => (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setEditingAdmin({
                                  _id: r._id,
                                  id: r.id,
                                  name: r.name || '',
                                  email: r.email || '',
                                  adminRole: r.adminRole || 'KYC_ADMIN',
                                  purpose:
                                    r.purpose ||
                                    ADMIN_ROLE_TEMPLATES[r.adminRole]?.label ||
                                    ADMIN_ROLE_TEMPLATES.KYC_ADMIN.label,
                                  vehicleScope:
                                    Array.isArray(r.assignedVehicleTypes) && r.assignedVehicleTypes[0]
                                      ? r.assignedVehicleTypes[0]
                                      : 'ALL',
                                })
                              }
                              className="px-2.5 py-1 text-xs rounded-full bg-purple-50 text-purple-700 border border-purple-300 hover:bg-purple-100 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAdmin(r._id)}
                              className="px-2.5 py-1 text-xs rounded-full bg-red-50 text-red-600 hover:bg-red-100 cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        ),
                      },
                    ]}
                    data={admins}
                  />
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
