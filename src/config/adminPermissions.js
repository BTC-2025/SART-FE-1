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
  KYC_ADMIN: {
    label: '1. KYC Verification Admin',
    permissions: ['kyc:read', 'kyc:approve', 'kyc:reject', 'kyc:suspend', 'kyc:unmask_view'],
  },
  VEHICLE_ADMIN: {
    label: '2. Vehicle Catalog & Inventory Admin',
    permissions: ['vehicle:read', 'vehicle:create', 'vehicle:update', 'vehicle:delete', 'vehicle:category_manage'],
  },
  CARRIER_BOOKING_ADMIN: {
    label: '3. Carrier Booking & Costing Admin',
    permissions: ['carrier:read', 'carrier:update', 'carrier:costing', 'carrier:route_manage'],
  },
  CARRIER_INSURANCE_ADMIN: {
    label: '4. Carrier Insurance Admin',
    permissions: ['insurance:read', 'insurance:create', 'insurance:approve', 'insurance:claims_manage'],
  },
  VEHICLE_STATUS_ADMIN: {
    label: '5. Vehicle Status & Live Ops Admin',
    permissions: ['vehicle_status:read', 'vehicle_status:override'],
  },
  ASSIGNMENT_ADMIN: {
    label: '6. Dispatch & Assignment Admin',
    permissions: ['dispatch:read', 'dispatch:assign_driver', 'dispatch:assign_vehicle', 'dispatch:reassign'],
  },
  SUPPORT_ADMIN: {
    label: '7. User & Business Support Admin',
    permissions: ['support:read', 'support:reply', 'support:refund_initiate', 'support:close_ticket'],
  },
  SINGLE_TOUR_ADMIN: {
    label: '8. Single Tour Admin',
    permissions: ['tour_single:read', 'tour_single:update', 'tour_single:cancel', 'tour_single:swap_resolve'],
  },
  GROUP_TOUR_ADMIN: {
    label: '9. Group Tour Admin',
    permissions: ['tour_group:read', 'tour_group:update', 'tour_group:bill_split_manage', 'tour_group:bulk_assign'],
  },
  PRIMARY_BUSINESS_ADMIN: {
    label: '10. Primary Business Admin (GST/CIN)',
    permissions: ['business_primary:read', 'business_primary:approve', 'business_primary:suspend', 'business_primary:tds_manage'],
  },
  SECONDARY_BUSINESS_ADMIN: {
    label: '11. Secondary Business Admin (Non-GST)',
    permissions: ['business_secondary:read', 'business_secondary:approve', 'business_secondary:slots_manage'],
  },
  WHATSAPP_NOTIF_ADMIN: {
    label: '12. WhatsApp & SMS Messaging Admin',
    permissions: ['notif:read_bookings', 'notif:send_whatsapp', 'notif:send_sms', 'notif:templates_manage'],
  },
  PASSES_ADMIN: {
    label: '13. Transit Passes Admin (Metro/Bike/Bus/Auto)',
    permissions: ['passes:read', 'passes:create', 'passes:approve', 'passes:reject', 'passes:discount_manage'],
  },
  CAPTAIN_ADMIN: {
    label: '14. Captains Management Admin',
    permissions: ['captain:read', 'captain:approve', 'captain:status_override', 'captain:violation_manage'],
  },
  ADMIN_DIRECTORY_ADMIN: {
    label: '15. Admin Oversight & Directory Admin',
    permissions: ['admin_dir:read', 'admin_dir:view_vehicles', 'audit_logs:read'],
  },
  PAYOUT_FINANCE_ADMIN: {
    label: '16. Captain & Business Payouts Admin',
    permissions: ['payout:read', 'payout:approve', 'payout:reject', 'payout:utr_update', 'payout:ledger_export'],
  },
  USER_VEHICLE_ADMIN: {
    label: '17. User-Added Vehicles Admin',
    permissions: ['user_vehicle:read', 'user_vehicle:approve', 'user_vehicle:reject', 'user_vehicle:remove'],
  },
  CUSTOM_ADMIN: {
    label: 'Custom Admin (Super Admin Selects Permissions)',
    permissions: [],
  },
};

export const ALL_PERMISSIONS = [
  ...new Set(Object.values(ADMIN_ROLE_TEMPLATES).flatMap((r) => r.permissions)),
];

export const canAccessPermission = (user, permission) => {
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN') return true;
  return Array.isArray(user.permissions) && user.permissions.includes(permission);
};
