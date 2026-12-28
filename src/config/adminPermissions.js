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
