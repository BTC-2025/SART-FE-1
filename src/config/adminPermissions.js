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

export const EXACT_DEPARTMENTS = {
  'Passes': 'PASSES_ADMIN',
  'Rides': 'RIDES_ADMIN',
  'Users & Business': 'USERS_BUSINESS_ADMIN',
  'Vehicles': 'VEHICLES_ADMIN',
  'KYC': 'KYC_ADMIN',
  'Support': 'SUPPORT_ADMIN',
  'Vehicle Business': 'VEHICLE_BUSINESS_ADMIN',
  'Booking': 'BOOKING_ADMIN',
  'Earnings & Payout': 'EARNINGS_PAYOUT_ADMIN',
  'Ads & Brand': 'ADS_BRAND_ADMIN',
  'Warehouse & Sales': 'WAREHOUSE_SALES_ADMIN',
  'HR & Finance': 'HR_FINANCE_ADMIN',
};

export const VALID_DEPARTMENT_NAMES = Object.keys(EXACT_DEPARTMENTS);

export const ADMIN_ROLE_TEMPLATES = {
  PASSES_ADMIN: {
    department: 'Passes',
    label: '1. Pass Admin (FASTag, Local Bus, Ride, Metro Passes)',
    permissions: ['passes:fastag', 'passes:local_bus', 'passes:ride_bike', 'passes:metro', 'passes:approve'],
    allowedPaths: ['/dashboard/fastag', '/dashboard/local-buses', '/dashboard/bus-passes', '/dashboard/ride-pass', '/dashboard/metro'],
  },
  RIDES_ADMIN: {
    department: 'Rides',
    label: '2. Rides Admin (Auto, Bike, Car, Bus, Train, Flight, Ship, Helicopter)',
    permissions: ['rides:auto', 'rides:bike', 'rides:car', 'rides:bus', 'rides:train', 'rides:flight', 'rides:ship', 'rides:helicopter'],
    allowedPaths: ['/dashboard/ride', '/dashboard/tatkal-monitor'],
  },
  USERS_BUSINESS_ADMIN: {
    department: 'Users & Business',
    label: '3. Users & Business Admin (Customers, Primary, Secondary, B2B)',
    permissions: ['users:read_all', 'users:view_logged_in', 'business_primary:read', 'business_secondary:read'],
    allowedPaths: ['/dashboard/users', '/dashboard/user-person-details', '/dashboard/business-person-details'],
  },
  VEHICLES_ADMIN: {
    department: 'Vehicles',
    label: '4. Vehicles Marketplace Admin (New, Used, Spare Parts)',
    permissions: ['vehicles:new_add', 'vehicles:new_launched_add', 'spare_parts:manage', 'vehicles:used_review', 'vehicles:used_approve'],
    allowedPaths: ['/dashboard/New/category', '/dashboard/used-vehicles', '/dashboard/spare-parts'],
  },
  KYC_ADMIN: {
    department: 'KYC',
    label: '5. KYC Admin (User, Business & Captain Documents)',
    permissions: ['kyc:users_verify', 'kyc:primary_business_verify', 'kyc:secondary_business_verify', 'kyc:approve', 'kyc:reject'],
    allowedPaths: ['/dashboard/user-person-details', '/dashboard/business-person-details'],
  },
  SUPPORT_ADMIN: {
    department: 'Support',
    label: '6. Support Admin (Tickets, Disputes, Refunds & SOS)',
    permissions: ['support:read', 'support:reply', 'support:refund_initiate', 'support:close_ticket'],
    allowedPaths: ['/dashboard/users', '/dashboard/orders'],
  },
  VEHICLE_BUSINESS_ADMIN: {
    department: 'Vehicle Business',
    label: '7. Vehicle Business Admin (Rentals, Carrier FTL & Parking Fleet)',
    permissions: ['carrier:read', 'vehicle_status:read', 'vehicle_status:override'],
    allowedPaths: ['/dashboard/rentals', '/dashboard/carriers', '/dashboard/parking'],
  },
  BOOKING_ADMIN: {
    department: 'Booking',
    label: '8. Booking Admin (Vehicle & Ride Bookings + Lifecycle)',
    permissions: ['dispatch:read', 'dispatch:assign_driver', 'dispatch:assign_vehicle', 'tour_single:read', 'tour_group:read'],
    allowedPaths: ['/dashboard/orders', '/dashboard/ride', '/dashboard/carriers', '/dashboard/rentals'],
  },
  EARNINGS_PAYOUT_ADMIN: {
    department: 'Earnings & Payout',
    label: '9. Earnings & Payout Admin (Business & Captain Withdrawals)',
    permissions: ['payout:read', 'payout:approve', 'payout:reject', 'payout:utr_update'],
    allowedPaths: ['/dashboard/sales', '/dashboard/rbac'],
  },
  ADS_BRAND_ADMIN: {
    department: 'Ads & Brand',
    label: '10. Ads & Brand Admin (Video/Image Ads & Brand Logos)',
    permissions: ['ads:upload', 'ads:schedule', 'ads:placements', 'brand_logos:manage'],
    allowedPaths: ['/dashboard/rbac'],
  },
  WAREHOUSE_SALES_ADMIN: {
    department: 'Warehouse & Sales',
    label: '11. Warehouse & Sales Admin (Stock, Loading Bay, B2B Manifests)',
    permissions: ['warehouse:read', 'warehouse:bay_update', 'sales:pipeline', 'orders:bulk_csv'],
    allowedPaths: ['/dashboard/orders', '/dashboard/sales', '/dashboard/carriers'],
  },
  HR_FINANCE_ADMIN: {
    department: 'HR & Finance',
    label: '12. HR & Finance / Subscription Admin (Hiring, Plans, GST/TDS)',
    permissions: ['hr:hire_admin', 'subscriptions:manage', 'finance:gst_export', 'presence:read'],
    allowedPaths: ['/dashboard/rbac', '/dashboard/sales'],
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
