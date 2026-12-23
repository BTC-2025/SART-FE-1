import fs from 'fs';
import path from 'path';

export type UsedVehicleStatus = 'PENDING_ADMIN' | 'PENDING_SUPERADMIN' | 'APPROVED' | 'REJECTED';

export interface UsedVehicleRecord {
  vehicleId: string;
  userId: string;
  ownerName: string;
  vehicleType: 'Car' | 'Bike' | 'Truck';
  brand: string;
  model: string;
  modelVariant: string;
  vehicleName: string;
  plateNumber: string;
  rcNumber: string;
  drivingLicenseNumber: string;
  kilometersTraveled: number;
  expectedPrice: number;
  purchasedOn?: string;
  rcCopyUrl: string;
  photoUrls: string[];
  city?: string;
  description?: string;
  fuelType?: string;
  transmission?: string;
  tags?: string;
  subCategory?: string;
  exShowroomMin?: string;
  exShowroomMax?: string;
  onRoadEstimate?: string;
  startingEmi?: string;
  warranty?: string;
  launchStatus?: string;
  displacement?: string;
  mileage?: string;
  maxPower?: string;
  maxTorque?: string;
  seatingCapacity?: string;
  bootSpace?: string;
  fuelTank?: string;
  topSpeed?: string;
  acceleration?: string;
  engineCode?: string;
  status: UsedVehicleStatus;
  adminRemarks: string;
  superAdminRemarks: string;
  createdAt: string;
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const STORE_FILE = path.join(DATA_DIR, 'used-vehicles.json');

function ensureStore(): UsedVehicleRecord[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_FILE)) {
      fs.writeFileSync(STORE_FILE, JSON.stringify([], null, 2), 'utf8');
      return [];
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStore(list: UsedVehicleRecord[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(list, null, 2), 'utf8');
  } catch {
    // ignore write errors in read-only environments
  }
}

export function createUsedVehicleSubmission(
  input: Omit<UsedVehicleRecord, 'vehicleId' | 'status' | 'adminRemarks' | 'superAdminRemarks' | 'createdAt' | 'updatedAt'>
): UsedVehicleRecord {
  const list = ensureStore();
  const now = new Date().toISOString();
  const vehicleId = `VEH-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
  const record: UsedVehicleRecord = {
    ...input,
    vehicleId,
    plateNumber: String(input.plateNumber || '').toUpperCase().trim(),
    rcNumber: String(input.rcNumber || '').toUpperCase().trim(),
    drivingLicenseNumber: String(input.drivingLicenseNumber || '').toUpperCase().trim(),
    kilometersTraveled: Math.max(0, Number(input.kilometersTraveled || 0)),
    expectedPrice: Math.max(0, Number(input.expectedPrice || 0)),
    photoUrls: Array.isArray(input.photoUrls) ? input.photoUrls : [],
    status: 'PENDING_ADMIN',
    adminRemarks: '',
    superAdminRemarks: '',
    createdAt: now,
    updatedAt: now,
  };
  list.unshift(record);
  saveStore(list);
  return record;
}

export function getUserUsedVehicles(userId: string): UsedVehicleRecord[] {
  const list = ensureStore();
  return list.filter((v) => String(v.userId) === String(userId));
}

export function getPendingAdminUsedVehicles(): UsedVehicleRecord[] {
  return ensureStore().filter((v) => v.status === 'PENDING_ADMIN');
}

export function getPendingSuperAdminUsedVehicles(): UsedVehicleRecord[] {
  return ensureStore().filter((v) => v.status === 'PENDING_SUPERADMIN');
}

export function getApprovedUsedVehicles(filters?: { vehicleType?: string; brand?: string }): UsedVehicleRecord[] {
  return ensureStore().filter((v) => {
    if (v.status !== 'APPROVED') return false;
    if (filters?.vehicleType && filters.vehicleType !== 'All' && v.vehicleType.toLowerCase() !== filters.vehicleType.toLowerCase()) {
      return false;
    }
    if (filters?.brand && !v.brand.toLowerCase().includes(filters.brand.toLowerCase())) {
      return false;
    }
    return true;
  });
}

export function reviewUsedVehicleByAdmin(vehicleId: string, action: 'APPROVE' | 'REJECT', remarks = ''): UsedVehicleRecord | null {
  const list = ensureStore();
  const idx = list.findIndex((v) => v.vehicleId === vehicleId && v.status === 'PENDING_ADMIN');
  if (idx === -1) return null;
  list[idx] = {
    ...list[idx],
    status: action === 'APPROVE' ? 'PENDING_SUPERADMIN' : 'REJECTED',
    adminRemarks: remarks,
    updatedAt: new Date().toISOString(),
  };
  saveStore(list);
  return list[idx];
}

export function reviewUsedVehicleBySuperAdmin(vehicleId: string, action: 'APPROVE' | 'REJECT', remarks = ''): UsedVehicleRecord | null {
  const list = ensureStore();
  const idx = list.findIndex((v) => v.vehicleId === vehicleId && v.status === 'PENDING_SUPERADMIN');
  if (idx === -1) return null;
  list[idx] = {
    ...list[idx],
    status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
    superAdminRemarks: remarks,
    updatedAt: new Date().toISOString(),
  };
  saveStore(list);
  return list[idx];
}
