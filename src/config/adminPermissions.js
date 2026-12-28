export const VEHICLE_SCOPES = [
  'ALL',
  'CAR',
  'BIKE',
  'AUTO',
  'BUS',
  'TRUCK',
  'METRO',
  'SHIP',
  'HELICOPTER',
];

export const ADMIN_ROLE_TEMPLATES = {
  PASSES_ADMIN: {
    label: '1. Passes Admin (FASTag, Local Bus, Bike Ride Pass, Metro)',
    permissions: ['passes:fastag', 'passes:local_bus', 'passes:ride_bike', 'passes:metro', 'passes:approve'],
    allowedPaths: ['/dashboard/fastag', '/dashboard/local-buses', '/dashboard/bus-passes', '/dashboard/ride-pass', '/dashboard/metro'],
  },
  RIDES_ADMIN: {
    label: '2. Rides & Transit Admin (Auto, Bike, Car, Bus, Train, Flight, Ship, Helicopter)',
    permissions: ['rides:auto', 'rides:bike', 'rides:car', 'rides:bus', 'rides:train', 'rides:flight', 'rides:ship', 'rides:helicopter'],
    allowedPaths: ['/dashboard/ride', '/dashboard/tatkal-monitor'],
  },
  USERS_BUSINESS_ADMIN: {
    label: '3. Users & Business Directory Admin (Users, Primary & Secondary Business)',
    permissions: ['users:read_all', 'users:view_logged_in', 'business_primary:read', 'business_secondary:read'],
    allowedPaths: ['/dashboard/users', '/dashboard/user-person-details', '/dashboard/business-person-details'],
  },
  VEHICLES_ADMIN: {
    label: '4. Vehicles & Spare Parts Admin (New, Newly Launched, Spare Parts, Used)',
    permissions: ['vehicles:new_add', 'vehicles:new_launched_add', 'spare_parts:manage', 'vehicles:used_review', 'vehicles:used_approve'],
    allowedPaths: ['/dashboard/New/category', '/dashboard/used-vehicles', '/dashboard/spare-parts'],
  },
  KYC_ADMIN: {
    label: '5. KYC Verification Admin (Users, Primary & Secondary Business KYC)',
    permissions: ['kyc:users_verify', 'kyc:primary_business_verify', 'kyc:secondary_business_verify', 'kyc:approve', 'kyc:reject'],
    allowedPaths: ['/dashboard/user-person-details', '/dashboard/business-person-details'],
  },
  CARRIER_BOOKING_ADMIN: {
    label: '6. Carrier Booking & Costing Admin',
    permissions: ['carrier:read', 'carrier:update', 'carrier:costing', 'carrier:route_manage'],
    allowedPaths: ['/dashboard/carriers'],
  },
  CARRIER_INSURANCE_ADMIN: {
    label: '7. Carrier Insurance Admin',
    permissions: ['insurance:read', 'insurance:create', 'insurance:approve', 'insurance:claims_manage'],
    allowedPaths: ['/dashboard/carriers'],
  },
  VEHICLE_STATUS_ADMIN: {
    label: '8. Vehicle Status & Live Ops Admin',
    permissions: ['vehicle_status:read', 'vehicle_status:override'],
    allowedPaths: ['/dashboard/rentals', '/dashboard/carriers'],
  },
  ASSIGNMENT_ADMIN: {
    label: '9. Dispatch & Assignment Admin',
    permissions: ['dispatch:read', 'dispatch:assign_driver', 'dispatch:assign_vehicle', 'dispatch:reassign'],
    allowedPaths: ['/dashboard/driver', '/dashboard/ride', '/dashboard/carriers'],
  },
  SUPPORT_ADMIN: {
    label: '10. User & Business Support Admin',
    permissions: ['support:read', 'support:reply', 'support:refund_initiate', 'support:close_ticket'],
    allowedPaths: ['/dashboard/users', '/dashboard/orders'],
  },
  SINGLE_TOUR_ADMIN: {
    label: '11. Single Tour Admin',
    permissions: ['tour_single:read', 'tour_single:update', 'tour_single:cancel', 'tour_single:swap_resolve'],
    allowedPaths: ['/dashboard/orders'],
  },
  GROUP_TOUR_ADMIN: {
    label: '12. Group Tour Admin',
    permissions: ['tour_group:read', 'tour_group:update', 'tour_group:bill_split_manage', 'tour_group:bulk_assign'],
    allowedPaths: ['/dashboard/orders'],
  },
  PRIMARY_BUSINESS_ADMIN: {
    label: '13. Primary Business Admin (GST/CIN)',
    permissions: ['business_primary:read', 'business_primary:approve', 'business_primary:suspend', 'business_primary:tds_manage'],
    allowedPaths: ['/dashboard/business-person-details'],
  },
  SECONDARY_BUSINESS_ADMIN: {
    label: '14. Secondary Business Admin (Non-GST)',
    permissions: ['business_secondary:read', 'business_secondary:approve', 'business_secondary:slots_manage'],
    allowedPaths: ['/dashboard/business-person-details'],
  },
  WHATSAPP_NOTIF_ADMIN: {
    label: '15. WhatsApp & SMS Messaging Admin',
    permissions: ['notif:read_bookings', 'notif:send_whatsapp', 'notif:send_sms', 'notif:templates_manage'],
    allowedPaths: ['/dashboard/orders', '/dashboard/users'],
  },
  CAPTAIN_ADMIN: {
    label: '16. Captains Management Admin',
    permissions: ['captain:read', 'captain:approve', 'captain:status_override', 'captain:violation_manage'],
    allowedPaths: ['/dashboard/ride', '/dashboard/driver'],
  },
  ADMIN_DIRECTORY_ADMIN: {
    label: '17. Admin Oversight & Directory Admin',
    permissions: ['admin_dir:read', 'admin_dir:view_vehicles', 'audit_logs:read'],
    allowedPaths: ['/dashboard/rbac'],
  },
  PAYOUT_FINANCE_ADMIN: {
    label: '18. Captain & Business Payouts Admin',
    permissions: ['payout:read', 'payout:approve', 'payout:reject', 'payout:utr_update', 'payout:ledger_export'],
    allowedPaths: ['/dashboard/rbac', '/dashboard/sales'],
  },
  CUSTOM_ADMIN: {
    label: 'Custom Admin (Super Admin Selects Permissions)',
    permissions: [],
    allowedPaths: null,
  },
};

export const ALL_PERMISSIONS = [
  ...new Set(Object.values(ADMIN_ROLE_TEMPLATES).flatMap((r) => r.permissions)),
];

export const getAllowedSidebarPaths = (adminRole, permissions = []) => {
  if (!adminRole) return null;
  const tpl = ADMIN_ROLE_TEMPLATES[adminRole];
  if (tpl && Array.isArray(tpl.allowedPaths)) {
    return tpl.allowedPaths;
  }
  if (Array.isArray(permissions) && permissions.length > 0) {
    const matched = new Set();
    if (permissions.some((p) => p.startsWith('passes:'))) {
      ADMIN_ROLE_TEMPLATES.PASSES_ADMIN.allowedPaths.forEach((p) => matched.add(p));
    }
    if (permissions.some((p) => p.startsWith('rides:'))) {
      ADMIN_ROLE_TEMPLATES.RIDES_ADMIN.allowedPaths.forEach((p) => matched.add(p));
    }
    if (permissions.some((p) => p.startsWith('users:') || p.startsWith('business_'))) {
      ADMIN_ROLE_TEMPLATES.USERS_BUSINESS_ADMIN.allowedPaths.forEach((p) => matched.add(p));
    }
    if (permissions.some((p) => p.startsWith('vehicles:') || p.startsWith('spare_parts:'))) {
      ADMIN_ROLE_TEMPLATES.VEHICLES_ADMIN.allowedPaths.forEach((p) => matched.add(p));
    }
    if (permissions.some((p) => p.startsWith('kyc:'))) {
      ADMIN_ROLE_TEMPLATES.KYC_ADMIN.allowedPaths.forEach((p) => matched.add(p));
    }
    if (matched.size > 0) return Array.from(matched);
  }
  return null;
};

export const canAccessPermission = (user, permission) => {
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN') return true;
  return Array.isArray(user.permissions) && user.permissions.includes(permission);
};
