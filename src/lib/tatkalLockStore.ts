import fs from 'fs';
import path from 'path';

export type TatkalBookingStatus =
  | 'HELD'
  | 'CONFIRMED'
  | 'EXPIRED'
  | 'LATE_PAYMENT_REFUND_PENDING'
  | 'REFUNDED'
  | 'FAILED_SEAT_RELEASED';

export interface SeatInventoryRecord {
  key: string; // `${trainNo}:${journeyDate}:${travelClass}`
  trainNo: string;
  journeyDate: string;
  travelClass: string;
  totalSeats: number;
  available: number;
  held: number;
  booked: number;
  updatedAt: string;
}

export interface TatkalBookingRecord {
  id: string;
  userId: string;
  trainNo: string;
  journeyDate: string;
  travelClass: string;
  quota: 'TQ' | 'GN';
  passengerCount: number;
  status: TatkalBookingStatus;
  lockExpiresAt: string;
  paymentOrderId: string;
  paymentRefId?: string;
  refundRefId?: string;
  pnr?: string;
  idempotencyKey?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TatkalLockConfig {
  lockTimeoutSeconds: number;
  maxHoldAttemptsPerMin: number;
  agentLockoutEnabled: boolean;
  aadhaarRequired: boolean;
}

export interface VelocityAlertRecord {
  userId: string;
  attemptsInLastMin: number;
  lastAttemptAt: string;
  blocked: boolean;
}

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const INVENTORY_FILE = path.join(DATA_DIR, 'tatkal-inventory.json');
const BOOKINGS_FILE = path.join(DATA_DIR, 'tatkal-bookings.json');
const CONFIG_FILE = path.join(DATA_DIR, 'tatkal-config.json');
const VELOCITY_FILE = path.join(DATA_DIR, 'tatkal-velocity.json');

const DEFAULT_CONFIG: TatkalLockConfig = {
  lockTimeoutSeconds: 120,
  maxHoldAttemptsPerMin: 5,
  agentLockoutEnabled: true,
  aadhaarRequired: true,
};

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

export function getTatkalConfig(): TatkalLockConfig {
  return readJson<TatkalLockConfig>(CONFIG_FILE, DEFAULT_CONFIG);
}

export function updateTatkalConfig(patch: Partial<TatkalLockConfig>): TatkalLockConfig {
  const current = getTatkalConfig();
  const next: TatkalLockConfig = {
    lockTimeoutSeconds: Math.max(5, Math.min(600, Number(patch.lockTimeoutSeconds ?? current.lockTimeoutSeconds))),
    maxHoldAttemptsPerMin: Math.max(1, Math.min(50, Number(patch.maxHoldAttemptsPerMin ?? current.maxHoldAttemptsPerMin))),
    agentLockoutEnabled: patch.agentLockoutEnabled ?? current.agentLockoutEnabled,
    aadhaarRequired: patch.aadhaarRequired ?? current.aadhaarRequired,
  };
  writeJson(CONFIG_FILE, next);
  return next;
}

/**
 * Automated Expiry Worker:
 * Finds any HELD booking whose lockExpiresAt < now, marks it EXPIRED,
 * and atomically restores available += passengerCount / held -= passengerCount.
 */
export function releaseExpiredHolds(): { expiredCount: number } {
  const bookings = readJson<TatkalBookingRecord[]>(BOOKINGS_FILE, []);
  const inventory = readJson<Record<string, SeatInventoryRecord>>(INVENTORY_FILE, {});
  const nowMs = Date.now();
  let expiredCount = 0;

  for (const b of bookings) {
    if (b.status === 'HELD' && new Date(b.lockExpiresAt).getTime() <= nowMs) {
      b.status = 'EXPIRED';
      b.updatedAt = new Date().toISOString();
      expiredCount += 1;

      const invKey = `${b.trainNo}:${b.journeyDate}:${b.travelClass}`;
      const bucket = inventory[invKey];
      if (bucket) {
        bucket.available = Math.min(bucket.totalSeats, bucket.available + b.passengerCount);
        bucket.held = Math.max(0, bucket.held - b.passengerCount);
        bucket.updatedAt = new Date().toISOString();
      }
    }
  }

  if (expiredCount > 0) {
    writeJson(BOOKINGS_FILE, bookings);
    writeJson(INVENTORY_FILE, inventory);
  }
  return { expiredCount };
}

export function getOrCreateInventoryBucket(
  trainNo: string,
  journeyDate: string,
  travelClass: string,
  defaultSeats = 12
): SeatInventoryRecord {
  releaseExpiredHolds();
  const inventory = readJson<Record<string, SeatInventoryRecord>>(INVENTORY_FILE, {});
  const key = `${trainNo.trim()}:${journeyDate.trim()}:${travelClass.trim().toUpperCase()}`;
  if (!inventory[key]) {
    inventory[key] = {
      key,
      trainNo: trainNo.trim(),
      journeyDate: journeyDate.trim(),
      travelClass: travelClass.trim().toUpperCase(),
      totalSeats: defaultSeats,
      available: defaultSeats,
      held: 0,
      booked: 0,
      updatedAt: new Date().toISOString(),
    };
    writeJson(INVENTORY_FILE, inventory);
  }
  return inventory[key];
}

export function resetInventoryBucketForSimulation(
  trainNo: string,
  journeyDate: string,
  travelClass: string,
  totalSeats = 1
): SeatInventoryRecord {
  const inventory = readJson<Record<string, SeatInventoryRecord>>(INVENTORY_FILE, {});
  const key = `${trainNo.trim()}:${journeyDate.trim()}:${travelClass.trim().toUpperCase()}`;
  inventory[key] = {
    key,
    trainNo: trainNo.trim(),
    journeyDate: journeyDate.trim(),
    travelClass: travelClass.trim().toUpperCase(),
    totalSeats,
    available: totalSeats,
    held: 0,
    booked: 0,
    updatedAt: new Date().toISOString(),
  };
  writeJson(INVENTORY_FILE, inventory);
  return inventory[key];
}

function recordAndCheckVelocity(userId: string, maxPerMin: number): boolean {
  const velMap = readJson<Record<string, number[]>>(VELOCITY_FILE, {});
  const now = Date.now();
  const oneMinAgo = now - 60000;
  const recent = (velMap[userId] || []).filter((ts) => ts >= oneMinAgo);
  recent.push(now);
  velMap[userId] = recent;
  writeJson(VELOCITY_FILE, velMap);
  return recent.length > maxPerMin;
}

export function holdTatkalSeat(params: {
  trainNo: string;
  journeyDate: string;
  travelClass: string;
  userId: string;
  passengerCount?: number;
  quota?: 'TQ' | 'GN';
  idempotencyKey?: string;
  overrideTtlSeconds?: number;
}): {
  ok: boolean;
  status: number;
  code?: string;
  message?: string;
  booking?: TatkalBookingRecord;
  inventory?: SeatInventoryRecord;
} {
  releaseExpiredHolds();

  const passengerCount = Math.max(1, Math.min(4, Number(params.passengerCount || 1)));
  const bookings = readJson<TatkalBookingRecord[]>(BOOKINGS_FILE, []);
  const cfg = getTatkalConfig();

  // 1. Idempotency check (prevents duplicate locks/charges on double-tap)
  if (params.idempotencyKey) {
    const existing = bookings.find(
      (b) => b.idempotencyKey === params.idempotencyKey && b.userId === params.userId
    );
    if (existing) {
      const inv = getOrCreateInventoryBucket(params.trainNo, params.journeyDate, params.travelClass);
      return { ok: true, status: 200, booking: existing, inventory: inv };
    }
  }

  // 2. Rate / bot velocity check
  if (recordAndCheckVelocity(params.userId, cfg.maxHoldAttemptsPerMin)) {
    return {
      ok: false,
      status: 429,
      code: 'RATE_LIMITED',
      message: `Too many hold attempts (>${cfg.maxHoldAttemptsPerMin}/min). Account flagged for velocity review.`,
    };
  }

  // 3. Atomic check-and-decrement on SeatInventory
  const inventory = readJson<Record<string, SeatInventoryRecord>>(INVENTORY_FILE, {});
  const key = `${params.trainNo.trim()}:${params.journeyDate.trim()}:${params.travelClass.trim().toUpperCase()}`;
  const bucket = inventory[key] || getOrCreateInventoryBucket(params.trainNo, params.journeyDate, params.travelClass);

  if (bucket.available < passengerCount) {
    return {
      ok: false,
      status: 409,
      code: 'SEAT_UNAVAILABLE',
      message: 'Seat currently held by another passenger — retry or switch to RAC / TQWL.',
      inventory: bucket,
    };
  }

  bucket.available -= passengerCount;
  bucket.held += passengerCount;
  bucket.updatedAt = new Date().toISOString();
  inventory[key] = bucket;
  writeJson(INVENTORY_FILE, inventory);

  const ttlSeconds = Number(params.overrideTtlSeconds || cfg.lockTimeoutSeconds || 120);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlSeconds * 1000).toISOString();

  const booking: TatkalBookingRecord = {
    id: `HOLD_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    userId: params.userId,
    trainNo: params.trainNo.trim(),
    journeyDate: params.journeyDate.trim(),
    travelClass: params.travelClass.trim().toUpperCase(),
    quota: params.quota || 'TQ',
    passengerCount,
    status: 'HELD',
    lockExpiresAt: expiresAt,
    paymentOrderId: `ORD_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
    idempotencyKey: params.idempotencyKey,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  bookings.unshift(booking);
  writeJson(BOOKINGS_FILE, bookings);

  return { ok: true, status: 200, booking, inventory: bucket };
}

export function processTatkalPaymentWebhook(params: {
  bookingId: string;
  paymentStatus: 'SUCCESS' | 'FAILED';
  paymentRefId?: string;
}): {
  ok: boolean;
  status: number;
  booking?: TatkalBookingRecord;
  message: string;
} {
  releaseExpiredHolds();

  const bookings = readJson<TatkalBookingRecord[]>(BOOKINGS_FILE, []);
  const inventory = readJson<Record<string, SeatInventoryRecord>>(INVENTORY_FILE, {});
  const idx = bookings.findIndex((b) => b.id === params.bookingId);
  if (idx === -1) {
    return { ok: false, status: 404, message: 'Booking hold not found.' };
  }

  const booking = bookings[idx];
  const invKey = `${booking.trainNo}:${booking.journeyDate}:${booking.travelClass}`;
  const bucket = inventory[invKey];
  const nowMs = Date.now();
  const isLockStillValid =
    booking.status === 'HELD' && nowMs <= new Date(booking.lockExpiresAt).getTime();

  if (params.paymentStatus === 'SUCCESS' && isLockStillValid) {
    // Paid inside lock window -> Hard DB Commit + 10-digit PNR
    booking.status = 'CONFIRMED';
    booking.paymentRefId = params.paymentRefId || `PAY_${Date.now()}`;
    booking.pnr = `${Math.floor(1000000000 + Math.random() * 8999999999)}`;
    booking.updatedAt = new Date().toISOString();

    if (bucket) {
      bucket.held = Math.max(0, bucket.held - booking.passengerCount);
      bucket.booked += booking.passengerCount;
      bucket.updatedAt = new Date().toISOString();
    }

    writeJson(BOOKINGS_FILE, bookings);
    writeJson(INVENTORY_FILE, inventory);
    return {
      ok: true,
      status: 200,
      booking,
      message: `Ticket Confirmed! PNR: ${booking.pnr}`,
    };
  }

  if (params.paymentStatus === 'SUCCESS' && !isLockStillValid) {
    // Paid AFTER lock expired (the "6th second" video case) -> Auto-trigger Refund
    booking.status = 'LATE_PAYMENT_REFUND_PENDING';
    booking.paymentRefId = params.paymentRefId || `PAY_${Date.now()}`;
    booking.refundRefId = `RFD_${Date.now().toString(36).toUpperCase()}`;
    booking.updatedAt = new Date().toISOString();
    writeJson(BOOKINGS_FILE, bookings);

    return {
      ok: false,
      status: 409,
      booking,
      message: `Lock expired before payment confirmation. Auto-refund initiated (${booking.refundRefId}).`,
    };
  }

  // Payment FAILED -> Release seat immediately
  if (booking.status === 'HELD' && bucket) {
    bucket.available = Math.min(bucket.totalSeats, bucket.available + booking.passengerCount);
    bucket.held = Math.max(0, bucket.held - booking.passengerCount);
    bucket.updatedAt = new Date().toISOString();
  }
  booking.status = 'FAILED_SEAT_RELEASED';
  booking.updatedAt = new Date().toISOString();
  writeJson(BOOKINGS_FILE, bookings);
  writeJson(INVENTORY_FILE, inventory);

  return {
    ok: false,
    status: 200,
    booking,
    message: 'Payment failed — held seat released immediately for the next passenger.',
  };
}

export function completeLatePaymentRefund(bookingId: string): TatkalBookingRecord | null {
  const bookings = readJson<TatkalBookingRecord[]>(BOOKINGS_FILE, []);
  const idx = bookings.findIndex((b) => b.id === bookingId);
  if (idx === -1) return null;
  bookings[idx].status = 'REFUNDED';
  bookings[idx].refundRefId = bookings[idx].refundRefId || `RFD_${Date.now().toString(36).toUpperCase()}`;
  bookings[idx].updatedAt = new Date().toISOString();
  writeJson(BOOKINGS_FILE, bookings);
  return bookings[idx];
}

export function getTatkalMonitorSnapshot() {
  releaseExpiredHolds();
  const bookings = readJson<TatkalBookingRecord[]>(BOOKINGS_FILE, []);
  const inventory = Object.values(readJson<Record<string, SeatInventoryRecord>>(INVENTORY_FILE, {}));
  const velMap = readJson<Record<string, number[]>>(VELOCITY_FILE, {});
  const cfg = getTatkalConfig();
  const oneMinAgo = Date.now() - 60000;

  const velocityAlerts: VelocityAlertRecord[] = Object.entries(velMap)
    .map(([userId, timestamps]) => {
      const recent = timestamps.filter((t) => t >= oneMinAgo);
      return {
        userId,
        attemptsInLastMin: recent.length,
        lastAttemptAt: recent.length > 0 ? new Date(recent[recent.length - 1]).toISOString() : '',
        blocked: recent.length > cfg.maxHoldAttemptsPerMin,
      };
    })
    .filter((v) => v.attemptsInLastMin > 0);

  return {
    config: cfg,
    inventory,
    bookings: bookings.slice(0, 60),
    refundQueue: bookings.filter((b) => b.status === 'LATE_PAYMENT_REFUND_PENDING'),
    velocityAlerts,
  };
}
