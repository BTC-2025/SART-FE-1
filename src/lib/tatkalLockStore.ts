import fs from 'fs';
import path from 'path';

export type TatkalBookingStatus =
  | 'HELD'
  | 'CONFIRMED'
  | 'EXPIRED'
  | 'LATE_PAYMENT_REFUND_PENDING'
  | 'REFUNDED'
  | 'FAILED_SEAT_RELEASED'
  | 'WAITLISTED';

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
  isWaitlist?: boolean; // hold that owns no seat
  waitlistedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TatkalLockConfig {
  lockTimeoutSeconds: number;
  maxHoldAttemptsPerMin: number;
  agentLockoutEnabled: boolean;
  aadhaarRequired: boolean;
  waitlistLimit: number; // max waiting-list passengers per train/date/class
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
  waitlistLimit: 10,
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
  return { ...DEFAULT_CONFIG, ...readJson<TatkalLockConfig>(CONFIG_FILE, DEFAULT_CONFIG) };
}

export function updateTatkalConfig(patch: Partial<TatkalLockConfig>): TatkalLockConfig {
  const current = getTatkalConfig();
  const next: TatkalLockConfig = {
    lockTimeoutSeconds: Math.max(5, Math.min(600, Number(patch.lockTimeoutSeconds ?? current.lockTimeoutSeconds))),
    maxHoldAttemptsPerMin: Math.max(1, Math.min(50, Number(patch.maxHoldAttemptsPerMin ?? current.maxHoldAttemptsPerMin))),
    agentLockoutEnabled: patch.agentLockoutEnabled ?? current.agentLockoutEnabled,
    aadhaarRequired: patch.aadhaarRequired ?? current.aadhaarRequired,
    waitlistLimit: Math.max(0, Math.min(200, Number(patch.waitlistLimit ?? current.waitlistLimit))),
  };
  writeJson(CONFIG_FILE, next);
  return next;
}

const bucketKey = (b: { trainNo: string; journeyDate: string; travelClass: string }) =>
  `${b.trainNo.trim()}:${b.journeyDate.trim()}:${b.travelClass.trim().toUpperCase()}`;

const newPnr = () => `${Math.floor(1000000000 + Math.random() * 8999999999)}`;

/** Waiting-list entries for one bucket, first come first served. */
function waitlistFor(bookings: TatkalBookingRecord[], key: string): TatkalBookingRecord[] {
  return bookings
    .filter((b) => b.status === 'WAITLISTED' && bucketKey(b) === key)
    .sort((a, b) => String(a.waitlistedAt).localeCompare(String(b.waitlistedAt)));
}

const passengersIn = (list: TatkalBookingRecord[]) => list.reduce((n, b) => n + b.passengerCount, 0);

/** Give freed seats to the waiting list first (strict queue order). */
function promoteWaitlist(bookings: TatkalBookingRecord[], bucket: SeatInventoryRecord) {
  for (const b of waitlistFor(bookings, bucket.key)) {
    if (b.passengerCount > bucket.available) break;
    bucket.available -= b.passengerCount;
    bucket.booked += b.passengerCount;
    b.status = 'CONFIRMED';
    b.updatedAt = new Date().toISOString();
  }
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

      const bucket = inventory[bucketKey(b)];
      if (bucket && !b.isWaitlist) {
        bucket.available = Math.min(bucket.totalSeats, bucket.available + b.passengerCount);
        bucket.held = Math.max(0, bucket.held - b.passengerCount);
        bucket.updatedAt = new Date().toISOString();
        promoteWaitlist(bookings, bucket);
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
  // Drop this bucket's old test bookings so a stale waiting list can't block the next run.
  writeJson(
    BOOKINGS_FILE,
    readJson<TatkalBookingRecord[]>(BOOKINGS_FILE, []).filter((b) => bucketKey(b) !== key)
  );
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
  waitlistOnly?: boolean;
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
      (b) =>
        b.idempotencyKey === params.idempotencyKey &&
        b.userId === params.userId &&
        b.status === 'HELD'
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

  // 3. Take a seat, or a waiting-list place. No `await` between read and write,
  // so this is atomic within ONE Node process only.
  getOrCreateInventoryBucket(params.trainNo, params.journeyDate, params.travelClass);
  const inventory = readJson<Record<string, SeatInventoryRecord>>(INVENTORY_FILE, {});
  const key = bucketKey(params);
  const bucket = inventory[key];
  const queue = waitlistFor(bookings, key);
  // Newcomers never jump ahead of people already waiting.
  const hasSeat = !params.waitlistOnly && queue.length === 0 && bucket.available >= passengerCount;

  if (!hasSeat) {
    if (passengersIn(queue) + passengerCount > cfg.waitlistLimit) {
      return { ok: false, status: 409, code: 'NOT_AVAILABLE', message: 'Not available.' };
    }
  } else {
    bucket.available -= passengerCount;
    bucket.held += passengerCount;
    bucket.updatedAt = new Date().toISOString();
    writeJson(INVENTORY_FILE, inventory);
  }

  // A caller may shorten its own hold (simulator) but never lengthen it.
  const ttlSeconds = Math.min(
    cfg.lockTimeoutSeconds,
    Math.max(5, Number(params.overrideTtlSeconds) || cfg.lockTimeoutSeconds)
  );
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
    isWaitlist: !hasSeat,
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
  const key = bucketKey(booking);
  const bucket = inventory[key];
  const now = new Date().toISOString();
  const save = () => {
    booking.updatedAt = now;
    writeJson(BOOKINGS_FILE, bookings);
    writeJson(INVENTORY_FILE, inventory);
  };
  const reply = (ok: boolean, status: number, message: string) => ({ ok, status, booking, message });
  const waitlistNo = () => waitlistFor(bookings, key).findIndex((b) => b.id === booking.id) + 1;

  // Gateways repeat webhooks: a finished booking must never change again.
  if (booking.status === 'CONFIRMED') return reply(true, 200, `Ticket confirmed. PNR: ${booking.pnr}`);
  if (booking.status === 'WAITLISTED') return reply(true, 200, `Waiting List WL ${waitlistNo()}. PNR: ${booking.pnr}`);
  if (booking.status === 'LATE_PAYMENT_REFUND_PENDING' || booking.status === 'REFUNDED') {
    return reply(false, 409, 'Not available. Your amount will be refunded.');
  }

  const holding = booking.status === 'HELD';

  if (params.paymentStatus === 'FAILED') {
    if (holding && !booking.isWaitlist && bucket) {
      bucket.available = Math.min(bucket.totalSeats, bucket.available + booking.passengerCount);
      bucket.held = Math.max(0, bucket.held - booking.passengerCount);
    }
    booking.status = 'FAILED_SEAT_RELEASED';
    if (bucket) promoteWaitlist(bookings, bucket);
    save();
    return reply(false, 200, 'Payment failed. You have not been booked.');
  }

  booking.paymentRefId = params.paymentRefId || `PAY_${Date.now()}`;
  const confirm = (message: string) => {
    booking.status = 'CONFIRMED';
    booking.pnr = newPnr();
    save();
    return reply(true, 200, `${message} PNR: ${booking.pnr}`);
  };

  // 1. Paid in time and a seat is held for this user.
  if (holding && !booking.isWaitlist && bucket) {
    bucket.held = Math.max(0, bucket.held - booking.passengerCount);
    bucket.booked += booking.passengerCount;
    return confirm('Ticket confirmed.');
  }

  // 2. Paid late, but nobody else has taken the seat.
  const queue = waitlistFor(bookings, key);
  if (!holding && !booking.isWaitlist && bucket && queue.length === 0 && bucket.available >= booking.passengerCount) {
    bucket.available -= booking.passengerCount;
    bucket.booked += booking.passengerCount;
    return confirm('Ticket confirmed.');
  }

  // 3. Seat gone (or this was a waiting-list booking): join the queue if there is room.
  if (bucket && passengersIn(queue) + booking.passengerCount <= getTatkalConfig().waitlistLimit) {
    booking.status = 'WAITLISTED';
    booking.waitlistedAt = now;
    booking.pnr = newPnr();
    save();
    return reply(true, 200, `Waiting List WL ${waitlistNo()}. PNR: ${booking.pnr}`);
  }

  // 4. Nothing left: refund.
  booking.status = 'LATE_PAYMENT_REFUND_PENDING';
  booking.refundRefId = `RFD_${Date.now().toString(36).toUpperCase()}`;
  save();
  return reply(false, 409, `Not available. Refund started (${booking.refundRefId}).`);
}

/** The only booking fields a passenger's browser is allowed to see. */
export function toPublicBooking(b: TatkalBookingRecord) {
  const queue = waitlistFor(readJson<TatkalBookingRecord[]>(BOOKINGS_FILE, []), bucketKey(b));
  const pos = queue.findIndex((q) => q.id === b.id);
  return {
    bookingId: b.id,
    status: b.status,
    pnr: b.pnr,
    waitlistNumber: pos >= 0 ? pos + 1 : undefined,
    refundRefId: b.refundRefId,
    secondsLeft: Math.max(0, Math.ceil((new Date(b.lockExpiresAt).getTime() - Date.now()) / 1000)),
  };
}

export function completeLatePaymentRefund(bookingId: string): TatkalBookingRecord | null {
  const bookings = readJson<TatkalBookingRecord[]>(BOOKINGS_FILE, []);
  const idx = bookings.findIndex((b) => b.id === bookingId);
  if (idx === -1 || bookings[idx].status !== 'LATE_PAYMENT_REFUND_PENDING') return null;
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
