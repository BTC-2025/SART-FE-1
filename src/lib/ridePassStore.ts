import fs from 'node:fs';
import path from 'node:path';

export type RideVehicleType = 'BIKE' | 'AUTO' | 'CAR';
export type RidePassDuration = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export interface RidePassPlanItem {
  id: string;
  vehicleType: RideVehicleType;
  duration: RidePassDuration;
  name: string;
  price: number;
  discountPercent: number;
  validityDays: number;
  isActive: boolean;
  description: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserRidePassItem {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  planId: string;
  planName?: string;
  vehicleType: RideVehicleType;
  duration: RidePassDuration;
  pricePaid: number;
  discountPercentSnapshot: number;
  usageCount?: number;
  startDate: string;
  expiryDate: string;
  status: 'ACTIVE' | 'EXPIRED';
  createdAt: string;
}

export interface RidePassAuditItem {
  id: string;
  rideBookingId: string;
  userId: string;
  vehicleType: RideVehicleType;
  passUsedId: string;
  discountPercentSnapshot: number;
  originalFare: number;
  discountApplied: number;
  finalFare: number;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const PLANS_FILE = path.join(DATA_DIR, 'ride-pass-plans.json');
const USER_PASSES_FILE = path.join(DATA_DIR, 'ride-pass-user-passes.json');
const AUDIT_FILE = path.join(DATA_DIR, 'ride-pass-audit.json');

const DURATION_DAYS: Record<RidePassDuration, number> = {
  DAILY: 1,
  WEEKLY: 7,
  MONTHLY: 30,
};

const DEFAULT_PLANS: RidePassPlanItem[] = [];

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJson<T>(filePath: string, fallback: T[]): T[] {
  ensureDir();
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), 'utf8');
    return [...fallback];
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return Array.isArray(parsed) ? parsed : [...fallback];
  } catch {
    return [...fallback];
  }
}

function writeJson<T>(filePath: string, data: T[]) {
  ensureDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

export function normalizeVehicleType(raw: any): RideVehicleType | null {
  const v = String(raw || '').trim().toUpperCase();
  return v === 'BIKE' || v === 'AUTO' || v === 'CAR' ? v : null;
}

export function normalizeDuration(raw: any): RidePassDuration | null {
  const d = String(raw || '').trim().toUpperCase();
  return d === 'DAILY' || d === 'WEEKLY' || d === 'MONTHLY' ? d : null;
}

export function listRidePassPlans(opts?: { onlyActive?: boolean; vehicleType?: string | null }): RidePassPlanItem[] {
  let plans = readJson<RidePassPlanItem>(PLANS_FILE, DEFAULT_PLANS);
  if (opts?.onlyActive) plans = plans.filter((p) => p.isActive);
  const vt = normalizeVehicleType(opts?.vehicleType);
  if (vt) plans = plans.filter((p) => p.vehicleType === vt);
  return plans;
}

export function createRidePassPlan(input: {
  vehicleType: RideVehicleType;
  duration: RidePassDuration;
  name: string;
  price: number;
  discountPercent: number;
  description?: string;
  isActive?: boolean;
  createdBy?: string;
}): RidePassPlanItem {
  const plans = readJson<RidePassPlanItem>(PLANS_FILE, DEFAULT_PLANS);
  const now = new Date().toISOString();
  const plan: RidePassPlanItem = {
    id: `rpp_${input.vehicleType.toLowerCase()}_${input.duration.toLowerCase()}_${Date.now().toString(36)}`,
    vehicleType: input.vehicleType,
    duration: input.duration,
    name: input.name.trim(),
    price: Number(input.price),
    discountPercent: Number(input.discountPercent),
    validityDays: DURATION_DAYS[input.duration] || 30,
    isActive: input.isActive !== false,
    description: (input.description || '').trim(),
    createdBy: input.createdBy || 'admin',
    createdAt: now,
    updatedAt: now,
  };
  plans.unshift(plan);
  writeJson(PLANS_FILE, plans);
  return plan;
}

export function updateRidePassPlan(id: string, patch: Partial<RidePassPlanItem>): RidePassPlanItem | null {
  const plans = readJson<RidePassPlanItem>(PLANS_FILE, DEFAULT_PLANS);
  const idx = plans.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  const prev = plans[idx];
  const nextDuration = normalizeDuration(patch.duration) || prev.duration;
  const updated: RidePassPlanItem = {
    ...prev,
    vehicleType: normalizeVehicleType(patch.vehicleType) || prev.vehicleType,
    duration: nextDuration,
    validityDays: DURATION_DAYS[nextDuration] || prev.validityDays,
    name: patch.name !== undefined ? String(patch.name).trim() : prev.name,
    price: patch.price !== undefined ? Number(patch.price) : prev.price,
    discountPercent: patch.discountPercent !== undefined ? Number(patch.discountPercent) : prev.discountPercent,
    description: patch.description !== undefined ? String(patch.description) : prev.description,
    isActive: patch.isActive !== undefined ? Boolean(patch.isActive) : prev.isActive,
    updatedAt: new Date().toISOString(),
  };
  plans[idx] = updated;
  writeJson(PLANS_FILE, plans);
  return updated;
}

export function toggleRidePassPlan(id: string): RidePassPlanItem | null {
  const plans = readJson<RidePassPlanItem>(PLANS_FILE, DEFAULT_PLANS);
  const idx = plans.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  plans[idx] = { ...plans[idx], isActive: !plans[idx].isActive, updatedAt: new Date().toISOString() };
  writeJson(PLANS_FILE, plans);
  return plans[idx];
}

export function deleteRidePassPlan(id: string): boolean {
  const plans = readJson<RidePassPlanItem>(PLANS_FILE, DEFAULT_PLANS);
  const filtered = plans.filter((p) => p.id !== id);
  if (filtered.length === plans.length) return false;
  writeJson(PLANS_FILE, filtered);
  return true;
}

function expirePasses(passes: UserRidePassItem[]): UserRidePassItem[] {
  const nowMs = Date.now();
  let changed = false;
  const next = passes.map((p) => {
    if (p.status === 'ACTIVE' && new Date(p.expiryDate).getTime() <= nowMs) {
      changed = true;
      return { ...p, status: 'EXPIRED' as const };
    }
    return p;
  });
  if (changed) writeJson(USER_PASSES_FILE, next);
  return next;
}

export function buyRidePass(input: {
  userId: string;
  userName?: string;
  userPhone?: string;
  planId: string;
}): UserRidePassItem | null {
  const plans = listRidePassPlans({ onlyActive: true });
  const plan = plans.find((p) => p.id === input.planId);
  if (!plan) return null;

  let passes = expirePasses(readJson<UserRidePassItem>(USER_PASSES_FILE, []));
  passes = passes.map((p) =>
    p.userId === input.userId && p.vehicleType === plan.vehicleType && p.status === 'ACTIVE'
      ? { ...p, status: 'EXPIRED' as const }
      : p
  );

  const now = new Date();
  const expiry = new Date(now.getTime() + plan.validityDays * 24 * 60 * 60 * 1000);
  const created: UserRidePassItem = {
    id: `urp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    userId: input.userId,
    userName: input.userName || 'SART User',
    userPhone: input.userPhone || '',
    planId: plan.id,
    planName: plan.name,
    vehicleType: plan.vehicleType,
    duration: plan.duration,
    pricePaid: plan.price,
    discountPercentSnapshot: plan.discountPercent,
    usageCount: 0,
    startDate: now.toISOString(),
    expiryDate: expiry.toISOString(),
    status: 'ACTIVE',
    createdAt: now.toISOString(),
  };

  passes.unshift(created);
  writeJson(USER_PASSES_FILE, passes);
  return created;
}

export function listUserRidePasses(userId: string): UserRidePassItem[] {
  const passes = expirePasses(readJson<UserRidePassItem>(USER_PASSES_FILE, []));
  return passes.filter((p) => p.userId === userId);
}

export function getSuperAdminRidePassOverview() {
  const plans = listRidePassPlans();
  const userPasses = expirePasses(readJson<UserRidePassItem>(USER_PASSES_FILE, []));
  const auditLogs = readJson<RidePassAuditItem>(AUDIT_FILE, []);
  return { plans, userPasses, auditLogs };
}

export function checkRidePassEligibility(userId: string, vehicleTypeRaw: string) {
  const vt = normalizeVehicleType(vehicleTypeRaw);
  if (!userId || userId === 'guest-user' || !vt) {
    return { eligible: false, discountPercent: 0 };
  }
  const nowMs = Date.now();
  const passes = expirePasses(readJson<UserRidePassItem>(USER_PASSES_FILE, []));
  const match = passes.find(
    (p) =>
      p.userId === userId &&
      p.vehicleType === vt &&
      p.status === 'ACTIVE' &&
      new Date(p.startDate).getTime() <= nowMs &&
      new Date(p.expiryDate).getTime() >= nowMs
  );
  if (!match) {
    return { eligible: false, discountPercent: 0 };
  }
  return {
    eligible: true,
    passId: match.id,
    discountPercent: Number(match.discountPercentSnapshot || 0),
    planType: match.duration.toLowerCase(),
  };
}

export function applyRidePassAndIncrementUsage(params: {
  userId: string;
  vehicleType: string;
  baseFare: number;
  rideId?: string;
}) {
  const numericBase = Math.max(0, Math.round(Number(params.baseFare) || 0));
  const rideId = params.rideId || `rid_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const vt = normalizeVehicleType(params.vehicleType);

  if (!params.userId || params.userId === 'guest-user' || !vt || numericBase <= 0) {
    return {
      rideId,
      baseFare: numericBase,
      discountPercent: 0,
      discountAmount: 0,
      finalFare: numericBase,
      caption: '',
    };
  }

  const nowMs = Date.now();
  const passes = expirePasses(readJson<UserRidePassItem>(USER_PASSES_FILE, []));
  const idx = passes.findIndex(
    (p) =>
      p.userId === params.userId &&
      p.vehicleType === vt &&
      p.status === 'ACTIVE' &&
      new Date(p.startDate).getTime() <= nowMs &&
      new Date(p.expiryDate).getTime() >= nowMs
  );

  if (idx === -1) {
    return {
      rideId,
      baseFare: numericBase,
      discountPercent: 0,
      discountAmount: 0,
      finalFare: numericBase,
      caption: '',
    };
  }

  const activePass = passes[idx];
  const discountPercent = Math.max(0, Math.min(100, Number(activePass.discountPercentSnapshot || 0)));
  const discountAmount = Math.round((numericBase * discountPercent) / 100);
  const finalFare = Math.max(0, numericBase - discountAmount);
  const caption = discountPercent > 0 ? `${discountPercent}% Ride Pass discount applied` : '';

  passes[idx] = {
    ...activePass,
    usageCount: Number(activePass.usageCount || 0) + 1,
  };
  writeJson(USER_PASSES_FILE, passes);

  const auditLogs = readJson<RidePassAuditItem>(AUDIT_FILE, []);
  auditLogs.unshift({
    id: `rpa_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    rideBookingId: rideId,
    userId: params.userId,
    vehicleType: vt,
    passUsedId: activePass.id,
    discountPercentSnapshot: discountPercent,
    originalFare: numericBase,
    discountApplied: discountAmount,
    finalFare,
    createdAt: new Date().toISOString(),
  });
  writeJson(AUDIT_FILE, auditLogs);

  return {
    rideId,
    baseFare: numericBase,
    discountPercent,
    discountAmount,
    finalFare,
    caption,
  };
}
