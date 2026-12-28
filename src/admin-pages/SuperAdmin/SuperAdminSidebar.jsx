import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutGrid, Users, Shield,
  Building2, UserCheck, FileCheck2, Store, UserCog,
  Package, Car, Ticket, Percent, Megaphone, Wrench,
  Route, TrainFront, ShoppingCart, Truck, Warehouse, MessageSquareWarning,
  Wallet, CreditCard,
  Plug, BarChart3, Lock, Server,
} from 'lucide-react';

export const SART_SIDEBAR_GROUPS = [
  {
    title: 'CONSOLE',
    items: [
      { label: 'Overview', to: '/superadmin/dashboard', icon: LayoutGrid, perm: 'overview:read' },
      { label: 'Admin Staff', to: '/superadmin/admins', icon: Users, perm: 'superadmin:manage_admins' },
      { label: 'Audit & Presence', to: '/superadmin/audit', icon: Shield, perm: 'audit_logs:read' },
    ],
  },
  {
    title: 'PEOPLE & ACCOUNTS',
    items: [
      { label: 'Roles & Access', to: '/superadmin/roles', icon: Building2, perm: 'admin_dir:read' },
      { label: 'Captains (Locked)', to: '/superadmin/captains', icon: UserCheck, perm: 'captain:read' },
      { label: 'Users', to: '/superadmin/users', icon: Users, perm: 'users:read_all' },
      { label: 'Partners', to: '/superadmin/partners', icon: Store, perm: 'business_primary:read' },
      { label: 'KYC Center', to: '/superadmin/kyc', icon: FileCheck2, perm: 'kyc:approve' },
      { label: 'Driver Hire', to: '/superadmin/driver-hire', icon: UserCog, perm: 'dispatch:read' },
    ],
  },
  {
    title: 'VEHICLES & PASSES',
    items: [
      { label: 'New Vehicles', to: '/superadmin/vehicles', icon: Package, perm: 'vehicles:new_add' },
      { label: 'Used Vehicles', to: '/superadmin/used-vehicles', icon: Car, perm: 'vehicles:used_review' },
      { label: 'Passes', to: '/superadmin/passes', icon: Ticket, perm: 'passes:approve' },
      { label: 'Pass Discounts', to: '/superadmin/pass-discounts', icon: Percent, perm: 'passes:discount_manage' },
      { label: 'Alerts & WhatsApp', to: '/superadmin/notifications', icon: Megaphone, perm: 'notif:send_whatsapp' },
      { label: 'Auto Services', to: '/superadmin/auto-services', icon: Wrench, perm: 'spare_parts:manage' },
    ],
  },
  {
    title: 'OPERATIONS',
    items: [
      { label: 'Rides & Transit', to: '/superadmin/rides', icon: Route, perm: 'rides:car' },
      { label: 'Metro Ops & Alerts', to: '/superadmin/metro-ops', icon: TrainFront, perm: 'passes:metro' },
      { label: 'Bookings & Tours', to: '/superadmin/bookings', icon: ShoppingCart, perm: 'dispatch:read' },
      { label: 'FTL Cargo', to: '/superadmin/carrier', icon: Truck, perm: 'carrier:read' },
      { label: 'Rentals & Parking', to: '/superadmin/fleet-parking', icon: Warehouse, perm: 'vehicle_status:read' },
      { label: 'Support Desk', to: '/superadmin/support', icon: MessageSquareWarning, perm: 'support:read' },
    ],
  },
  {
    title: 'FINANCE & PLANS',
    items: [
      { label: 'Payouts & Wallet', to: '/superadmin/payouts', icon: Wallet, perm: 'payout:read' },
      { label: 'Subscriptions', to: '/superadmin/subscriptions', icon: CreditCard, perm: 'business_secondary:slots_manage' },
    ],
  },
  {
    title: 'GOVERNANCE',
    items: [
      { label: 'API & Adapters', to: '/superadmin/integrations', icon: Plug, perm: 'superadmin:manage_admins' },
      { label: 'Environments', to: '/superadmin/environments', icon: Server, perm: 'superadmin:manage_admins' },
      { label: 'Analytics', to: '/superadmin/analytics', icon: BarChart3, perm: 'overview:read' },
      { label: 'Security & Masking', to: '/superadmin/security', icon: Lock, perm: 'superadmin:manage_admins' },
    ],
  },
];

export default function SuperAdminSidebar({ user, apiEnv = 'LOCAL' }) {
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const canView = (perm) =>
    isSuperAdmin || (user?.permissions || []).includes(perm);

  return (
    <aside className="fixed top-0 left-0 w-64 h-screen z-50 flex flex-col bg-[#F8F9FB] border-r border-slate-200 select-none">
      {/* Brand Header */}
      <div className="px-4 py-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h1 className="text-sm font-bold text-slate-900 tracking-tight">SART Universal</h1>
          <p className="text-[11px] text-slate-500">
            {isSuperAdmin ? 'Super Admin Console' : user?.adminRole || 'Admin Portal'}
          </p>
        </div>
        <span
          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
            apiEnv === 'PROD'
              ? 'bg-emerald-100 text-emerald-700'
              : 'bg-amber-100 text-amber-700'
          }`}
        >
          {apiEnv === 'PROD' ? 'LIVE' : 'LOCAL'}
        </span>
      </div>

      {/* Scrollable Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        {SART_SIDEBAR_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => canView(item.perm));
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.title} className="mb-5">
              <p className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                {group.title}
              </p>
              <nav className="space-y-0.5">
                {visibleItems.map(({ label, to, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-700 hover:bg-slate-200/70'
                      }`
                    }
                  >
                    <Icon className="w-[17px] h-[17px] shrink-0" strokeWidth={1.8} />
                    <span className="truncate">{label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>
          );
        })}
      </div>

      {/* Footer Admin Info */}
      <div className="px-4 py-3 border-t border-slate-200 bg-white">
        <p className="text-xs font-semibold text-slate-800 truncate">
          {user?.name || 'Super Admin'}
        </p>
        <p className="text-[11px] text-slate-500 truncate">
          {user?.email || 'balajiravi@bnxmail.com'}
        </p>
      </div>
    </aside>
  );
}
