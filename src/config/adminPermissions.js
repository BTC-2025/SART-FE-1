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
    label: '1. Pass Admin (FASTag, Local Bus, Ride, Metro Passes)',
    permissions: ['passes:fastag', 'passes:local_bus', 'passes:ride_bike', 'passes:metro', 'passes:approve'],
    allowedPaths: ['/dashboard/fastag', '/dashboard/local-buses', '/dashboard/bus-passes', '/dashboard/ride-pass', '/dashboard/metro'],
  },
  RIDES_ADMIN: {
    label: '2. Rides Admin (Auto, Bike, Car, Bus, Train, Flight, Ship, Helicopter)',
    permissions: ['rides:auto', 'rides:bike', 'rides:car', 'rides:bus', 'rides:train', 'rides:flight', 'rides:ship', 'rides:helicopter'],
    allowedPaths: ['/dashboard/ride', '/dashboard/tatkal-monitor'],
  },
  USERS_BUSINESS_ADMIN: {
    label: '3. Users & Business Admin (Users, Primary & Secondary Business)',
    permissions: ['users:read_all', 'users:view_logged_in', 'business_primary:read', 'business_secondary:read'],
    allowedPaths: ['/dashboard/users', '/dashboard/user-person-details', '/dashboard/business-person-details'],
  },
  VEHICLES_ADMIN: {
    label: '4. Vehicles Marketplace Admin (New Vehicles & Used Approvals)',
    permissions: ['vehicles:new_add', 'vehicles:new_launched_add', 'spare_parts:manage', 'vehicles:used_review', 'vehicles:used_approve'],
    allowedPaths: ['/dashboard/New/category', '/dashboard/used-vehicles', '/dashboard/spare-parts'],
  },
  KYC_ADMIN: {
    label: '5. KYC Admin (User, Business & Captain Documents)',
    permissions: ['kyc:users_verify', 'kyc:primary_business_verify', 'kyc:secondary_business_verify', 'kyc:approve', 'kyc:reject'],
    allowedPaths: ['/dashboard/user-person-details', '/dashboard/business-person-details'],
  },
  SUPPORT_ADMIN: {
    label: '6. Support Admin (Customer & Partner Tickets)',
    permissions: ['support:read', 'support:reply', 'support:refund_initiate', 'support:close_ticket'],
    allowedPaths: ['/dashboard/users', '/dashboard/orders'],
  },
  VEHICLE_BUSINESS_ADMIN: {
    label: '7. Vehicle Business Admin (Rentals, Carrier FTL & Parking Fleet)',
    permissions: ['carrier:read', 'vehicle_status:read', 'vehicle_status:override'],
    allowedPaths: ['/dashboard/rentals', '/dashboard/carriers', '/dashboard/parking'],
  },
  BOOKING_ADMIN: {
    label: '8. Booking Admin (Vehicle Bookings & Ride Bookings)',
    permissions: ['dispatch:read', 'dispatch:assign_driver', 'dispatch:assign_vehicle', 'tour_single:read', 'tour_group:read'],
    allowedPaths: ['/dashboard/orders', '/dashboard/ride', '/dashboard/carriers', '/dashboard/rentals'],
  },
  EARNINGS_PAYOUT_ADMIN: {
    label: '9. Earnings & Payout Admin (Business & Captain Payouts)',
    permissions: ['payout:read', 'payout:approve', 'payout:reject', 'payout:utr_update'],
    allowedPaths: ['/dashboard/sales', '/dashboard/rbac'],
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
    Object.values(ADMIN_ROLE_TEMPLATES).forEach((t) => {
      if (Array.isArray(t.allowedPaths) && t.permissions.some((p) => permissions.includes(p))) {
        t.allowedPaths.forEach((p) => matched.add(p));
      }
    });
    if (matched.size > 0) return Array.from(matched);
  }
  return null;
};

export const canAccessPermission = (user, permission) => {
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN') return true;
  return Array.isArray(user.permissions) && user.permissions.includes(permission);
};
