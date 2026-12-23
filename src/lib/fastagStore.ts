import fs from 'fs';
import path from 'path';

export type FastTagDataSource = 'MANUAL' | 'GOV_API';

export interface FastTagClassMeta {
  code: '04' | '05' | '06' | '07' | '12' | '15' | '16';
  label: string;
  vehicles: string;
  tagColorName: string;
  tagColorHex: string;
  typicalUse: string;
}

export const FASTAG_CLASSES: FastTagClassMeta[] = [
  {
    code: '04',
    label: 'Class 4',
    vehicles: 'Car, Jeep, Van, Tata Ace / mini LCVs',
    tagColorName: 'Violet',
    tagColorHex: '#7C3AED',
    typicalUse: 'Personal cars, cabs, last-mile mini vans',
  },
  {
    code: '05',
    label: 'Class 5',
    vehicles: 'Light Commercial Vehicle (LCV), Mini Bus',
    tagColorName: 'Orange',
    tagColorHex: '#EA580C',
    typicalUse: 'Small delivery trucks, tempo travellers, mini buses',
  },
  {
    code: '06',
    label: 'Class 6',
    vehicles: 'Bus (3-axle), Truck (3-axle)',
    tagColorName: 'Yellow',
    tagColorHex: '#CA8A04',
    typicalUse: 'Inter-city sleeper/Volvo buses, mid-size haulage',
  },
  {
    code: '07',
    label: 'Class 7',
    vehicles: 'Bus (2-axle), Truck (2-axle)',
    tagColorName: 'Green',
    tagColorHex: '#16A34A',
    typicalUse: 'Regional trucking, standard route buses',
  },
  {
    code: '12',
    label: 'Class 12',
    vehicles: 'Tractor / Tractor-Trailer, Truck (4, 5, or 6-axle)',
    tagColorName: 'Pink',
    tagColorHex: '#DB2777',
    typicalUse: 'Long-haul freight, farm haulage',
  },
  {
    code: '15',
    label: 'Class 15',
    vehicles: 'Truck (7-axle and above)',
    tagColorName: 'Blue',
    tagColorHex: '#2563EB',
    typicalUse: 'Heavy & over-dimensional cargo',
  },
  {
    code: '16',
    label: 'Class 16',
    vehicles: 'Earth-moving / heavy construction machinery',
    tagColorName: 'Blue',
    tagColorHex: '#1D4ED8',
    typicalUse: 'Construction & mining equipment',
  },
];

export interface FastTagPlanRecord {
  id: string;
  planName: string;
  fastagClass: '04' | '05' | '06' | '07' | '12' | '15' | '16';
  passType: 'TAG_ISSUE' | 'ANNUAL_PASS' | 'MONTHLY_PASS' | 'RECHARGE';
  price: number;
  tagFee: number;
  validityLabel: string;
  description: string;
  isActive: boolean;
  updatedAt: string;
}

export interface FastTagOrderRecord {
  id: string;
  fastagId: string;
  userId: string;
  userName: string;
  mobile: string;
  planId: string;
  planName: string;
  fastagClass: '04' | '05' | '06' | '07' | '12' | '15' | '16';
  tagColorName: string;
  tagColorHex: string;
  vehicleType: string;
  vehicleBrand: string;
  vehicleModel: string;
  rcNumber: string;
  plateNumber: string;
  bank: string;
  amountPaid: number;
  paymentMethod: string;
  qrPayload: string;
  barcodeValue: string;
  status: 'ACTIVE' | 'EXPIRED';
  createdAt: string;
  validUntil: string;
}

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const CONFIG_FILE = path.join(DATA_DIR, 'fastag-config.json');
const PLANS_FILE = path.join(DATA_DIR, 'fastag-plans.json');
const ORDERS_FILE = path.join(DATA_DIR, 'fastag-orders.json');

const DEFAULT_PLANS: FastTagPlanRecord[] = [
  {
    id: 'ft_plan_cls4_annual',
    planName: 'Class 4 Private Annual Pass (200 Tolls / 1 Year)',
    fastagClass: '04',
    passType: 'ANNUAL_PASS',
    price: 3000,
    tagFee: 0,
    validityLabel: '1 Year or 200 Toll Crossings',
    description: 'Private Car/Jeep/Van only (2026 NHAI Annual Pass).',
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ft_plan_cls4_issue',
    planName: 'Class 4 Car / Jeep / Van FASTag + Recharge',
    fastagClass: '04',
    passType: 'TAG_ISSUE',
    price: 500,
    tagFee: 100,
    validityLabel: 'Lifetime Tag • ₹400 Wallet Balance',
    description: 'Violet Tag for personal cars, cabs & mini vans.',
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ft_plan_cls5_lcv',
    planName: 'Class 5 LCV / Mini Bus FASTag',
    fastagClass: '05',
    passType: 'TAG_ISSUE',
    price: 800,
    tagFee: 150,
    validityLabel: 'Lifetime Tag • ₹650 Wallet Balance',
    description: 'Orange Tag for LCVs, tempo travellers & mini buses.',
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ft_plan_cls6_bus3',
    planName: 'Class 6 Bus / Truck (3-Axle) FASTag',
    fastagClass: '06',
    passType: 'TAG_ISSUE',
    price: 1200,
    tagFee: 200,
    validityLabel: 'Lifetime Tag • ₹1,000 Wallet Balance',
    description: 'Yellow Tag for 3-axle sleeper buses & haulage trucks.',
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ft_plan_cls7_bus2',
    planName: 'Class 7 Bus / Truck (2-Axle) FASTag',
    fastagClass: '07',
    passType: 'TAG_ISSUE',
    price: 1000,
    tagFee: 150,
    validityLabel: 'Lifetime Tag • ₹850 Wallet Balance',
    description: 'Green Tag for 2-axle route buses & regional trucks.',
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
];

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJson<T>(file: string, fallback: T): T {
  try {
    ensureDir();
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, JSON.stringify(fallback, null, 2), 'utf8');
      return fallback;
    }
    return (JSON.parse(fs.readFileSync(file, 'utf8')) as T) || fallback;
  } catch {
    return fallback;
  }
}

function writeJson(file: string, data: unknown) {
  ensureDir();
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

export function getFastTagDataSource(): FastTagDataSource {
  const cfg = readJson<{ dataSource: FastTagDataSource }>(CONFIG_FILE, { dataSource: 'MANUAL' });
  return cfg.dataSource === 'GOV_API' ? 'GOV_API' : 'MANUAL';
}

export function setFastTagDataSource(dataSource: FastTagDataSource): FastTagDataSource {
  const next: FastTagDataSource = dataSource === 'GOV_API' ? 'GOV_API' : 'MANUAL';
  writeJson(CONFIG_FILE, { dataSource: next, updatedAt: new Date().toISOString() });
  return next;
}

export function listFastTagPlans(): FastTagPlanRecord[] {
  return readJson<FastTagPlanRecord[]>(PLANS_FILE, DEFAULT_PLANS);
}

export function upsertFastTagPlan(input: Partial<FastTagPlanRecord>): FastTagPlanRecord {
  const list = listFastTagPlans();
  const now = new Date().toISOString();
  if (input.id) {
    const idx = list.findIndex((p) => p.id === input.id);
    if (idx !== -1) {
      list[idx] = {
        ...list[idx],
        ...input,
        price: Number(input.price ?? list[idx].price),
        tagFee: Number(input.tagFee ?? list[idx].tagFee),
        updatedAt: now,
      };
      writeJson(PLANS_FILE, list);
      return list[idx];
    }
  }
  const created: FastTagPlanRecord = {
    id: `ft_plan_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    planName: String(input.planName || 'FASTag Plan').trim(),
    fastagClass: (input.fastagClass || '04') as FastTagPlanRecord['fastagClass'],
    passType: input.passType || 'TAG_ISSUE',
    price: Number(input.price || 500),
    tagFee: Number(input.tagFee || 0),
    validityLabel: String(input.validityLabel || '1 Year / Lifetime Tag').trim(),
    description: String(input.description || '').trim(),
    isActive: input.isActive !== false,
    updatedAt: now,
  };
  list.unshift(created);
  writeJson(PLANS_FILE, list);
  return created;
}

export function deleteFastTagPlan(id: string): boolean {
  const list = listFastTagPlans();
  const filtered = list.filter((p) => p.id !== id);
  if (filtered.length === list.length) return false;
  writeJson(PLANS_FILE, filtered);
  return true;
}

export function listAllFastTagOrders(): FastTagOrderRecord[] {
  return readJson<FastTagOrderRecord[]>(ORDERS_FILE, []);
}

export function listUserFastTagOrders(userId: string): FastTagOrderRecord[] {
  const uid = String(userId || '').trim();
  if (!uid || uid === 'guest-user') return [];
  return listAllFastTagOrders().filter((o) => o.userId === uid);
}

export function createFastTagOrder(input: {
  userId: string;
  userName: string;
  mobile: string;
  planId: string;
  planName: string;
  fastagClass: FastTagClassMeta['code'];
  vehicleType: string;
  vehicleBrand: string;
  vehicleModel: string;
  rcNumber: string;
  plateNumber: string;
  bank: string;
  amountPaid: number;
  paymentMethod: string;
}): FastTagOrderRecord {
  const list = listAllFastTagOrders();
  const clsMeta =
    FASTAG_CLASSES.find((c) => c.code === input.fastagClass) || FASTAG_CLASSES[0];

  const uniqueDigits = `${Math.floor(1000000 + Math.random() * 9000000)}`;
  const fastagId = `607469-009-${uniqueDigits}`;
  const barcodeValue = `607469009${uniqueDigits}`;
  const now = new Date();
  const validUntil = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString();
  const sig = Math.random().toString(36).slice(2, 8).toUpperCase();

  const record: FastTagOrderRecord = {
    id: `ft_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    fastagId,
    userId: input.userId.trim(),
    userName: input.userName.trim(),
    mobile: input.mobile.trim(),
    planId: input.planId,
    planName: input.planName,
    fastagClass: clsMeta.code,
    tagColorName: clsMeta.tagColorName,
    tagColorHex: clsMeta.tagColorHex,
    vehicleType: input.vehicleType.trim(),
    vehicleBrand: input.vehicleBrand.trim(),
    vehicleModel: input.vehicleModel.trim(),
    rcNumber: input.rcNumber.trim().toUpperCase(),
    plateNumber: input.plateNumber.trim().toUpperCase(),
    bank: input.bank.trim(),
    amountPaid: Number(input.amountPaid),
    paymentMethod: input.paymentMethod.trim(),
    qrPayload: `SART-FASTAG|${fastagId}|UID:${input.userId}|${input.plateNumber.toUpperCase()}|CLS:${clsMeta.code}|${sig}`,
    barcodeValue,
    status: 'ACTIVE',
    createdAt: now.toISOString(),
    validUntil,
  };

  list.unshift(record);
  writeJson(ORDERS_FILE, list);
  return record;
}
