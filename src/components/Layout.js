import React, { useState } from 'react';
import Image from 'next/image';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAdminPresence } from '../hooks/useAdminPresence';
import { getAllowedSidebarPaths } from '../config/adminPermissions';
import '../admin-pages/adminNeonTheme.css';
import '../admin-pages/SuperAdminV2/SuperAdminV2.css';
import logo from '../assets/logo1.png';

const NAV_ITEMS = [
  { label: 'Dashboard', icon: 'fa-home', path: '/dashboard' },
  { label: 'Ride', icon: 'fa-car', path: '/dashboard/ride' },
  { label: 'Carriers', icon: 'fa-truck', path: '/dashboard/carriers' },
  { label: 'Rentals', icon: 'fa-key', path: '/dashboard/rentals' },
  { label: 'Driver', icon: 'fa-id-card', path: '/dashboard/driver' },
  { label: 'Parking', icon: 'fa-parking', path: '/dashboard/parking' },
  { label: 'Communities', icon: 'fa-users', path: '/dashboard/communities' },
  { label: 'User Person Details', icon: 'fa-id-badge', path: '/dashboard/user-person-details' },
  { label: 'Pass for Buss', icon: 'fa-bus', path: '/dashboard/bus-passes' },
  { label: 'Local Buses', icon: 'fa-bus', path: '/dashboard/local-buses' },
  { label: 'Ride Pass', icon: 'fa-ticket', path: '/dashboard/ride-pass' },
  { label: 'Metro', icon: 'fa-subway', path: '/dashboard/metro' },
  { label: 'FASTag / TollGate', icon: 'fa-road', path: '/dashboard/fastag' },
  { label: 'Tatkal Lock Monitor', icon: 'fa-lock', path: '/dashboard/tatkal-monitor' },
  { label: 'Business Person Details', icon: 'fa-briefcase', path: '/dashboard/business-person-details' },
  { label: 'New / Used Vehicle', icon: 'fa-car', path: '/dashboard/New/category' },
  { label: 'Used Vehicle Approvals', icon: 'fa-car-side', path: '/dashboard/used-vehicles' },
  { label: 'Spare Parts', icon: 'fa-cogs', path: '/dashboard/spare-parts' },
  { label: 'EV & Fuel', icon: 'fa-bolt', path: '/dashboard/ev-fuel-stations' },
  // { label: 'Reviews',          icon: 'fa-star-half-o', path: '/dashboard/reviews' },
  { label: 'Orders', icon: 'fa-shopping-cart', path: '/dashboard/orders' },
  { label: 'Sales', icon: 'fa-bar-chart', path: '/dashboard/sales' },
  { label: 'All Users', icon: 'fa-users', path: '/dashboard/users' },
  // { label: 'Logo / Brand',     icon: 'fa-flag',        path: '/dashboard/logo' },
  // { label: 'Coupon Codes',     icon: 'fa-ticket',      path: '/dashboard/coupons' },
  { label: 'Address', icon: 'fa-address-book', path: '/dashboard/address' },
];

export default function Layout({ isSuperAdmin = false }) {
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [adminMeta, setAdminMeta] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { admin, logout } = useAuth();
  const [resolvedAdmin, setResolvedAdmin] = useState(null);

  const presenceIdentity = React.useMemo(() => {
    if (isSuperAdmin) {
      let sa = {};
      try { sa = JSON.parse(localStorage.getItem('superadmin') || '{}'); } catch {}
      return { email: sa.email || 'balajiravi@bnxmail.com', name: sa.name || 'Super Admin', adminRole: 'SUPER_ADMIN', role: 'SUPER_ADMIN' };
    }
    let stored = admin;
    if (!stored && typeof window !== 'undefined') {
      try { stored = JSON.parse(localStorage.getItem('admin') || 'null'); } catch {}
    }
    let email = resolvedAdmin?.email || stored?.admin?.email || stored?.user?.email || stored?.data?.email || stored?.email || '';
    let name = resolvedAdmin?.name || stored?.admin?.name || stored?.user?.name || stored?.data?.name || stored?.name || '';
    if (!email && typeof window !== 'undefined') {
      try {
        const tok = stored?.token || localStorage.getItem('token') || '';
        if (tok.includes('.')) {
          const payload = JSON.parse(atob(tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
          email = payload.email || '';
          name = name || payload.name || (email ? email.split('@')[0] : '');
        }
      } catch {}
    }
    return email
      ? { email, name: name || email.split('@')[0], adminRole: stored?.adminRole || 'ADMIN', role: stored?.role || 'ADMIN' }
      : null;
  }, [isSuperAdmin, admin, resolvedAdmin]);

  React.useEffect(() => {
    if (isSuperAdmin || presenceIdentity?.email || typeof window === 'undefined') return;
    const tok = localStorage.getItem('token');
    if (!tok) return;
    fetch('/AdminSart/api/admin/me', {
      headers: { Authorization: tok.startsWith('Bearer ') ? tok : `Bearer ${tok}` },
      cache: 'no-store',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.admin?.email) {
          setResolvedAdmin(data.admin);
          try {
            const prev = JSON.parse(localStorage.getItem('admin') || '{}');
            localStorage.setItem('admin', JSON.stringify({ ...prev, admin: data.admin, email: data.admin.email, name: data.admin.name }));
          } catch {}
        }
      })
      .catch(() => null);
  }, [isSuperAdmin, presenceIdentity?.email]);

  React.useEffect(() => {
    if (!presenceIdentity?.email || isSuperAdmin) return;
    fetch('/api/admin/rbac', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const match = (data?.admins || []).find(
          (a) => String(a.email || '').toLowerCase() === String(presenceIdentity.email).toLowerCase()
        );
        if (match) setAdminMeta(match);
      })
      .catch(() => null);
  }, [presenceIdentity?.email, isSuperAdmin]);

  useAdminPresence(presenceIdentity);

  const basePath = isSuperAdmin ? '/superadmin/dashboard' : '/dashboard';

  const navItems = React.useMemo(() => {
    const mappedAdminItems = NAV_ITEMS.map((item) => ({
      ...item,
      path:
        item.path === '/dashboard'
          ? basePath
          : item.path.replace(/^\/dashboard/, basePath),
    }));

    const rbacItem = { label: 'Roles & Presence', icon: 'fa-shield', path: `${basePath}/rbac` };

    if (!isSuperAdmin) {
      const effectiveRole = adminMeta?.adminRole || presenceIdentity?.adminRole;
      const effectivePerms = adminMeta?.permissions || [];
      const allowed = getAllowedSidebarPaths(effectiveRole, effectivePerms);
      if (Array.isArray(allowed) && allowed.length > 0) {
        return mappedAdminItems.filter((item) => allowed.includes(item.path));
      }
      return [mappedAdminItems[0], rbacItem, ...mappedAdminItems.slice(1)];
    }

    return [
      mappedAdminItems[0],
      { label: 'Manage Admins', icon: 'fa-user-plus', path: '/superadmin/dashboard/admins' },
      rbacItem,
      ...mappedAdminItems.slice(1),
    ];
  }, [basePath, isSuperAdmin, adminMeta, presenceIdentity]);

  React.useEffect(() => {
    if (isSuperAdmin || !adminMeta) return;
    const allowed = getAllowedSidebarPaths(adminMeta.adminRole, adminMeta.permissions || []);
    if (Array.isArray(allowed) && allowed.length > 0) {
      const current = location.pathname;
      const isAllowed = allowed.some((p) => current === p || current.startsWith(`${p}/`));
      if (!isAllowed) {
        navigate(allowed[0], { replace: true });
      }
    }
  }, [isSuperAdmin, adminMeta, location.pathname, navigate]);

  const handleLogout = () => {
    if (isSuperAdmin) {
      localStorage.removeItem('superadmin_token');
      localStorage.removeItem('superadmin');
      navigate('/superadmin/login');
      return;
    }
    logout();
    navigate('/login');
  };

  const sidebarW = isSuperAdmin ? 0 : collapsed ? 60 : 250;

  return (
    <div className={`min-h-screen ${isSuperAdmin ? 'bg-[#f5f7fa] text-slate-900' : 'sart-neon-portal'}`}>
      {/* ── Sidebar ── */}
      {isSuperAdmin ? null : (
      <aside
        className="fixed top-0 left-0 h-screen sidebar-scroll z-50 transition-all duration-300 flex flex-col sart-neon-sidebar"
        style={{ width: sidebarW }}
        onMouseEnter={() => collapsed && setCollapsed(false)}
        onMouseLeave={() => !collapsed && setCollapsed(true)}
      >
        {/* Brand */}
        <div >
          <div className="flex items-center justify-center w-full">
            <div className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden">
              <Image
                src="/sart-logo.jpg"
                alt="SART Logo"
                width={36}
                height={36}
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            {!collapsed && (
              <div className="ml-2.5 overflow-hidden">
                <p className="text-white font-bold text-sm leading-tight whitespace-nowrap">SART</p>
                <p className="text-yellow-300 text-[11px] leading-tight whitespace-nowrap">
                  {isSuperAdmin ? 'Super Admin Panel' : 'Admin Panel'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Nav items */}
        <nav className="flex-1 py-3">
          {navItems.map(item => {
            const active = location.pathname === item.path ||
              (item.path !== basePath && location.pathname.startsWith(item.path));
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="w-full flex items-center px-4 py-3 text-left transition-all duration-200 cursor-pointer border-0"
                style={{
                  backgroundColor: active ? '#2A1373' : 'transparent',
                  color: 'white',
                }}
                onMouseEnter={e => { if (!active) e.currentTarget.style.backgroundColor = 'rgba(210,174,78,0.3)'; }}
                onMouseLeave={e => { if (!active) e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                <i className={`fa ${item.icon} text-lg flex-shrink-0`} style={{ width: 28, textAlign: 'center' }} />
                {!collapsed && (
                  <span className="ml-3 text-sm font-medium whitespace-nowrap overflow-hidden transition-all">
                    {item.label}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="border-t border-yellow-600/30 p-3">
          <button
            onClick={handleLogout}
            className="w-full flex items-center px-3 py-2 rounded-lg text-white hover:bg-white/10 transition cursor-pointer border-0 bg-transparent"
          >
            <i className="fa fa-sign-out text-lg flex-shrink-0" style={{ width: 28, textAlign: 'center' }} />
            {!collapsed && <span className="ml-3 text-sm">Logout</span>}
          </button>
        </div>
      </aside>
      )}

      {/* ── Top Navbar ── */}
      <header
        className={`fixed top-0 right-0 z-40 flex items-center justify-between px-4 transition-all duration-300 ${
          isSuperAdmin ? 'h-12 bg-[#141824] border-b border-slate-800' : 'h-14 shadow sart-neon-topbar'
        }`}
        style={{ left: sidebarW }}
      >
        <div className="flex items-center gap-3">
          {!isSuperAdmin && (
            <button
              onClick={() => setCollapsed(c => !c)}
              className="text-white hover:text-white/80 transition text-xl border-0 bg-transparent cursor-pointer"
            >
              <i className={`fa ${collapsed ? 'fa-bars' : 'fa-bars'}`} />
            </button>
          )}
          <span className="text-white font-semibold text-sm">
            {isSuperAdmin ? 'Welcome back, Super Admin' : 'Welcome back, Admin'}
          </span>
        </div>
        <div className="flex items-center gap-3 relative">
          <button
            type="button"
            onClick={() => setProfileOpen((v) => !v)}
            className="flex items-center gap-2 border-0 bg-transparent cursor-pointer px-2 py-1 rounded-full hover:bg-white/10 transition"
          >
            <i className="fa fa-user-circle text-white text-2xl" />
            <span className="text-white font-semibold text-sm">
              {isSuperAdmin ? 'Super Admin' : 'Admin'}
            </span>
            <i className="fa fa-chevron-down text-white/70 text-[10px]" />
          </button>

          {profileOpen && (
            <div
              className="absolute right-0 top-12 w-72 rounded-2xl p-4 shadow-2xl z-50 bg-white"
              style={{ border: '1.5px solid #2563eb' }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700">
                  {isSuperAdmin ? 'Super Admin Profile' : 'Admin Profile'}
                </span>
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="text-blue-600 hover:text-blue-900 border-0 bg-transparent cursor-pointer text-sm font-bold"
                >
                  ×
                </button>
              </div>
              <div className="space-y-1.5 text-xs">
                <div>
                  <span className="text-blue-600 block text-[10.5px] font-semibold">Person Name</span>
                  <strong className="text-blue-900 text-sm font-bold">
                    {adminMeta?.name || presenceIdentity?.name || (isSuperAdmin ? 'Super Admin' : 'Admin')}
                  </strong>
                </div>
                <div>
                  <span className="text-blue-600 block text-[10.5px] font-semibold">Person Email</span>
                  <span className="text-blue-800 font-medium">
                    {adminMeta?.email || presenceIdentity?.email || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-blue-600 block text-[10.5px] font-semibold">Working Purpose / Role</span>
                  <span
                    className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 border border-blue-200 text-blue-800"
                  >
                    {isSuperAdmin
                      ? 'Full Platform Control (SUPER_ADMIN)'
                      : adminMeta?.purpose || adminMeta?.adminRole || presenceIdentity?.adminRole || 'General Admin'}
                  </span>
                </div>
                {!isSuperAdmin && (
                  <div>
                    <span className="text-purple-300 block text-[10.5px]">Assigned Vehicle Scope</span>
                    <span className="text-purple-100 font-semibold">
                      {Array.isArray(adminMeta?.assignedVehicleTypes) && adminMeta.assignedVehicleTypes.length
                        ? adminMeta.assignedVehicleTypes.join(', ')
                        : 'ALL'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          <button
            onClick={handleLogout}
            className="flex items-center gap-1 text-white hover:text-white/80 transition text-sm border-0 bg-transparent cursor-pointer"
          >
            <i className="fa fa-sign-out" /> Logout
          </button>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main
        className={`transition-all duration-300 ${isSuperAdmin ? 'pt-12' : 'pt-14'}`}
        style={{ marginLeft: sidebarW }}
      >
        <div className={isSuperAdmin ? '' : 'p-6'}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
