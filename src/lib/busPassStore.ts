import fs from 'node:fs';
import path from 'node:path';

export interface BusPassPlan {
  _id: string;
  name: string;
  state: string;
  durationType: 'Daily' | 'Weekly' | 'Monthly';
  validityDays: number;
  busType: 'Ordinary' | 'AC';
  allowedBusTypes: string[];
  scope: string;
  price: number;
  exclusionNote: string;
  approvalStatus: 'Pending' | 'Approved' | 'Rejected';
  rejectionReason: string;
  isActive: boolean;
  createdBy: string;
  approvedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookedBusPass {
  _id: string;
  bookingId: string;
  passId: string;
  passName: string;
  userId: string;
  passengerName: string;
  phone: string;
  idNumber: string;
  aadhaarNumber?: string;
  facePhoto?: string;
  state: string;
  durationType: 'Daily' | 'Weekly' | 'Monthly';
  validityDays?: number;
  busType: 'Ordinary' | 'AC';
  allowedBusTypes: string[];
  exclusionNote?: string;
  price: number;
  validFrom: string;
  validUntil: string;
  status?: 'ACTIVE' | 'CANCELLED' | 'REVOKED';
  allowAirportBus?: boolean;
  qrPayload: string;
  createdAt: string;
}

export interface BusQrRecord {
  _id: string;
  busId: string;
  busNumber: string;
  state: string;
  isLocal: boolean;
  isAC: boolean;
  isAirportBus: boolean;
  isActive: boolean;
  qrPayload: string;
  createdAt: string;
}

export interface PassScanLogRecord {
  _id: string;
  passId: string;
  bookingId: string;
  userId: string;
  busId: string;
  busNumber: string;
  state: string;
  isAC: boolean;
  result: 'VALID' | 'INVALID';
  reason: string;
  createdAt: string;
}

const PASSES_FILE = path.join(process.cwd(), '.bus_passes.json');
const BOOKINGS_FILE = path.join(process.cwd(), '.bus_pass_bookings.json');
const BUSES_FILE = path.join(process.cwd(), '.bus_qr_buses.json');
const SCAN_LOGS_FILE = path.join(process.cwd(), '.bus_pass_scan_logs.json');

function readJson<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJson<T>(filePath: string, data: T[]) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // ignore
  }
}

export function listBusPasses(filters?: {
  state?: string;
  durationType?: string;
  approvalStatus?: string;
  isActive?: string;
}): BusPassPlan[] {
  let list = readJson<BusPassPlan>(PASSES_FILE);
  if (filters?.state && filters.state !== 'All') {
    const st = filters.state.trim().toLowerCase();
    list = list.filter((p) => p.state.trim().toLowerCase() === st);
  }
  if (filters?.durationType && filters.durationType !== 'All') {
    const dt = filters.durationType.trim().toLowerCase();
    list = list.filter((p) => p.durationType.trim().toLowerCase() === dt);
  }
  if (filters?.approvalStatus && filters.approvalStatus !== 'All') {
    const ap = filters.approvalStatus.trim().toLowerCase();
    list = list.filter((p) => p.approvalStatus.trim().toLowerCase() === ap);
  }
  if (filters?.isActive === 'true') {
    list = list.filter((p) => p.isActive === true);
  } else if (filters?.isActive === 'false') {
    list = list.filter((p) => p.isActive === false);
  }
  return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function createBusPass(input: {
  name: string;
  state: string;
  durationType: 'Daily' | 'Weekly' | 'Monthly';
  busType: 'Ordinary' | 'AC';
  price: number;
  exclusionNote?: string;
  createdBy?: string;
  autoApprove?: boolean;
}): BusPassPlan {
  const passes = readJson<BusPassPlan>(PASSES_FILE);
  const now = new Date().toISOString();
  const durationType = input.durationType || 'Daily';
  const validityDays = durationType === 'Monthly' ? 30 : durationType === 'Weekly' ? 7 : 1;
  const busType = input.busType === 'AC' ? 'AC' : 'Ordinary';
  const allowedBusTypes =
    busType === 'AC' ? ['Ordinary', 'Non-AC', 'AC'] : ['Ordinary', 'Non-AC'];

  const pass: BusPassPlan = {
    _id: `bp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: String(input.name || `${busType} ${durationType} Pass`).trim(),
    state: String(input.state || 'Karnataka').trim(),
    durationType,
    validityDays,
    busType,
    allowedBusTypes,
    scope: 'STATE_LOCAL_ONLY',
    price: Number(input.price) || 0,
    exclusionNote: String(input.exclusionNote || '').trim(),
    approvalStatus: input.autoApprove ? 'Approved' : 'Pending',
    rejectionReason: '',
    isActive: Boolean(input.autoApprove),
    createdBy: String(input.createdBy || 'admin'),
    approvedBy: input.autoApprove ? String(input.createdBy || 'superadmin') : null,
    createdAt: now,
    updatedAt: now,
  };
  passes.unshift(pass);
  writeJson(PASSES_FILE, passes);
  return pass;
}

export function approveBusPass(
  id: string,
  payload: { approvalStatus: 'Approved' | 'Rejected'; approvedBy?: string; rejectionReason?: string }
): BusPassPlan | null {
  const passes = readJson<BusPassPlan>(PASSES_FILE);
  const idx = passes.findIndex((p) => p._id === id);
  if (idx === -1) return null;
  const isApproved = payload.approvalStatus === 'Approved';
  passes[idx] = {
    ...passes[idx],
    approvalStatus: payload.approvalStatus,
    isActive: isApproved,
    approvedBy: payload.approvedBy || 'superadmin',
    rejectionReason: isApproved ? '' : String(payload.rejectionReason || 'Rejected by Super Admin'),
    updatedAt: new Date().toISOString(),
  };
  writeJson(PASSES_FILE, passes);
  return passes[idx];
}

export function toggleBusPass(id: string): BusPassPlan | null {
  const passes = readJson<BusPassPlan>(PASSES_FILE);
  const idx = passes.findIndex((p) => p._id === id);
  if (idx === -1) return null;
  if (passes[idx].approvalStatus !== 'Approved') return passes[idx];
  passes[idx] = {
    ...passes[idx],
    isActive: !passes[idx].isActive,
    updatedAt: new Date().toISOString(),
  };
  writeJson(PASSES_FILE, passes);
  return passes[idx];
}

export function getBusPassById(id: string): BusPassPlan | null {
  const passes = readJson<BusPassPlan>(PASSES_FILE);
  return passes.find((p) => p._id === id) || null;
}

export function updateBusPass(
  id: string,
  updates: {
    name?: string;
    state?: string;
    durationType?: 'Daily' | 'Weekly' | 'Monthly';
    busType?: 'Ordinary' | 'AC';
    price?: number;
    exclusionNote?: string;
    isActive?: boolean;
  }
): BusPassPlan | null {
  const passes = readJson<BusPassPlan>(PASSES_FILE);
  const idx = passes.findIndex((p) => p._id === id);
  if (idx === -1) return null;
  const current = passes[idx];
  const durationType = updates.durationType || current.durationType;
  const validityDays = durationType === 'Monthly' ? 30 : durationType === 'Weekly' ? 7 : 1;
  const busType = updates.busType ? (updates.busType === 'AC' ? 'AC' : 'Ordinary') : current.busType;
  const allowedBusTypes =
    busType === 'AC' ? ['Ordinary', 'Non-AC', 'AC'] : ['Ordinary', 'Non-AC'];

  passes[idx] = {
    ...current,
    name: updates.name !== undefined ? String(updates.name).trim() : current.name,
    state: updates.state !== undefined ? String(updates.state).trim() : current.state,
    durationType,
    validityDays,
    busType,
    allowedBusTypes,
    price: updates.price !== undefined ? Number(updates.price) : current.price,
    exclusionNote:
      updates.exclusionNote !== undefined ? String(updates.exclusionNote).trim() : current.exclusionNote,
    isActive: updates.isActive !== undefined ? Boolean(updates.isActive) : current.isActive,
    updatedAt: new Date().toISOString(),
  };
  writeJson(PASSES_FILE, passes);
  return passes[idx];
}

export function deleteBusPass(id: string): boolean {
  const passes = readJson<BusPassPlan>(PASSES_FILE);
  const next = passes.filter((p) => p._id !== id);
  if (next.length === passes.length) return false;
  writeJson(PASSES_FILE, next);
  return true;
}

export function bookBusPass(input: {
  passId: string;
  userId: string;
  passengerName: string;
  phone: string;
  idNumber?: string;
  aadhaarNumber?: string;
  facePhoto?: string;
}): BookedBusPass | null {
  const passes = readJson<BusPassPlan>(PASSES_FILE);
  const pass = passes.find((p) => p._id === input.passId && p.approvalStatus === 'Approved' && p.isActive);
  if (!pass) return null;

  const bookings = readJson<BookedBusPass>(BOOKINGS_FILE);
  const now = new Date();
  const until = new Date(now.getTime() + pass.validityDays * 24 * 60 * 60 * 1000);
  const bookingId = `PASS-${1000 + bookings.length + 1}`;

  const qrData = {
    bookingId,
    passId: pass._id,
    userId: input.userId,
    state: pass.state,
    busType: pass.busType,
    allowedBusTypes: pass.allowedBusTypes,
    scope: pass.scope,
    validFrom: now.toISOString(),
    validUntil: until.toISOString(),
  };

  const booked: BookedBusPass = {
    _id: `bpb_${Date.now().toString(36)}`,
    bookingId,
    passId: pass._id,
    passName: pass.name,
    userId: String(input.userId || 'guest-user'),
    passengerName: String(input.passengerName || 'Passenger'),
    phone: String(input.phone || ''),
    idNumber: String(input.idNumber || input.aadhaarNumber || ''),
    aadhaarNumber: String(input.aadhaarNumber || input.idNumber || ''),
    facePhoto: String(input.facePhoto || ''),
    state: pass.state,
    durationType: pass.durationType,
    validityDays: pass.validityDays,
    busType: pass.busType,
    allowedBusTypes: pass.allowedBusTypes,
    exclusionNote: pass.exclusionNote || '',
    price: pass.price,
    validFrom: now.toISOString(),
    validUntil: until.toISOString(),
    status: 'ACTIVE',
    allowAirportBus: !String(pass.exclusionNote || '').toLowerCase().includes('airport'),
    qrPayload: JSON.stringify(qrData),
    createdAt: now.toISOString(),
  };

  bookings.unshift(booked);
  writeJson(BOOKINGS_FILE, bookings);
  return booked;
}

export function listUserBookedPasses(userId: string): BookedBusPass[] {
  if (!userId) return [];
  const bookings = readJson<BookedBusPass>(BOOKINGS_FILE);
  if (userId === 'all') return bookings;
  return bookings.filter((b) => String(b.userId) === String(userId));
}

export function listBuses(filters?: { state?: string; isActive?: string }): BusQrRecord[] {
  let list = readJson<BusQrRecord>(BUSES_FILE);
  if (filters?.state && filters.state !== 'All') {
    const st = filters.state.trim().toLowerCase();
    list = list.filter((b) => b.state.trim().toLowerCase() === st);
  }
  if (filters?.isActive === 'true') list = list.filter((b) => b.isActive);
  if (filters?.isActive === 'false') list = list.filter((b) => !b.isActive);
  return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function createBus(input: {
  busId: string;
  busNumber: string;
  state: string;
  isLocal?: boolean;
  isAC?: boolean;
  isAirportBus?: boolean;
}): { bus?: BusQrRecord; error?: string } {
  const buses = readJson<BusQrRecord>(BUSES_FILE);
  const cleanBusId = String(input.busId || '').trim().toUpperCase();
  const cleanBusNumber = String(input.busNumber || '').trim().toUpperCase();
  const cleanState = String(input.state || 'Karnataka').trim();
  if (!cleanBusId || !cleanBusNumber) {
    return { error: 'Bus ID and Bus Number are required' };
  }
  if (buses.some((b) => b.busId.toUpperCase() === cleanBusId)) {
    return { error: `Bus ID ${cleanBusId} already exists` };
  }
  const isLocal = input.isLocal !== false;
  const isAC = Boolean(input.isAC);
  const isAirportBus = Boolean(input.isAirportBus);
  const qrPayload = JSON.stringify({
    busId: cleanBusId,
    busNumber: cleanBusNumber,
    state: cleanState,
    isLocal,
    isAC,
    isAirportBus,
  });
  const bus: BusQrRecord = {
    _id: `bus_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    busId: cleanBusId,
    busNumber: cleanBusNumber,
    state: cleanState,
    isLocal,
    isAC,
    isAirportBus,
    isActive: true,
    qrPayload,
    createdAt: new Date().toISOString(),
  };
  buses.unshift(bus);
  writeJson(BUSES_FILE, buses);
  return { bus };
}

export function toggleBusActive(busId: string): BusQrRecord | null {
  const buses = readJson<BusQrRecord>(BUSES_FILE);
  const idx = buses.findIndex((b) => b.busId === busId || b._id === busId);
  if (idx === -1) return null;
  buses[idx] = { ...buses[idx], isActive: !buses[idx].isActive };
  writeJson(BUSES_FILE, buses);
  return buses[idx];
}

export function updateBus(
  idOrBusId: string,
  updates: {
    busNumber?: string;
    state?: string;
    isLocal?: boolean;
    isAC?: boolean;
    isAirportBus?: boolean;
    isActive?: boolean;
  }
): BusQrRecord | null {
  const buses = readJson<BusQrRecord>(BUSES_FILE);
  const idx = buses.findIndex((b) => b.busId === idOrBusId || b._id === idOrBusId);
  if (idx === -1) return null;
  const cur = buses[idx];
  const busNumber = updates.busNumber !== undefined ? String(updates.busNumber).trim().toUpperCase() : cur.busNumber;
  const state = updates.state !== undefined ? String(updates.state).trim() : cur.state;
  const isLocal = updates.isLocal !== undefined ? Boolean(updates.isLocal) : cur.isLocal;
  const isAC = updates.isAC !== undefined ? Boolean(updates.isAC) : cur.isAC;
  const isAirportBus = updates.isAirportBus !== undefined ? Boolean(updates.isAirportBus) : cur.isAirportBus;
  const isActive = updates.isActive !== undefined ? Boolean(updates.isActive) : cur.isActive;
  const qrPayload = JSON.stringify({
    busId: cur.busId,
    busNumber,
    state,
    isLocal,
    isAC,
    isAirportBus,
  });
  buses[idx] = { ...cur, busNumber, state, isLocal, isAC, isAirportBus, isActive, qrPayload };
  writeJson(BUSES_FILE, buses);
  return buses[idx];
}

export function deleteBus(idOrBusId: string): boolean {
  const buses = readJson<BusQrRecord>(BUSES_FILE);
  const next = buses.filter((b) => b.busId !== idOrBusId && b._id !== idOrBusId);
  if (next.length === buses.length) return false;
  writeJson(BUSES_FILE, next);
  return true;
}

export function listPassScanLogs(filters?: {
  userId?: string;
  passId?: string;
  busId?: string;
}): PassScanLogRecord[] {
  let logs = readJson<PassScanLogRecord>(SCAN_LOGS_FILE);
  if (filters?.userId) logs = logs.filter((l) => l.userId === filters.userId);
  if (filters?.passId) logs = logs.filter((l) => l.passId === filters.passId || l.bookingId === filters.passId);
  if (filters?.busId) logs = logs.filter((l) => l.busId === filters.busId);
  return logs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function verifyBusPassScan(input: {
  passId: string;
  busId: string;
  userId?: string;
  scanTimestamp?: string;
}): {
  statusCode: number;
  valid: boolean;
  reason: string;
  verifiedAt?: string;
  cooldownWarning?: string;
  pass?: {
    name: string;
    busType: 'Ordinary' | 'AC';
    state: string;
    validFrom: string;
    validUntil: string;
    userName: string;
    facePhoto?: string;
    aadhaarNumber?: string;
  };
  bus?: {
    busNumber: string;
    busId: string;
    isAC: boolean;
    isAirportBus: boolean;
    state: string;
  };
} {
  const bookings = readJson<BookedBusPass>(BOOKINGS_FILE);
  const buses = readJson<BusQrRecord>(BUSES_FILE);
  const logs = readJson<PassScanLogRecord>(SCAN_LOGS_FILE);

  const pass = bookings.find(
    (b) => b._id === input.passId || b.bookingId === input.passId || b.passId === input.passId
  );
  if (!pass) {
    return { statusCode: 404, valid: false, reason: 'Pass not found' };
  }

  let targetBusId = String(input.busId || '').trim();
  if (targetBusId.startsWith('{')) {
    try {
      const parsed = JSON.parse(targetBusId);
      if (parsed?.busId) targetBusId = String(parsed.busId).trim();
    } catch {
      // ignore invalid JSON, treat as raw busId
    }
  }

  const bus = buses.find(
    (b) => b.busId.toLowerCase() === targetBusId.toLowerCase() && b.isActive
  );
  if (!bus) {
    return { statusCode: 404, valid: false, reason: 'Invalid or inactive Bus QR' };
  }

  const now = input.scanTimestamp ? new Date(input.scanTimestamp) : new Date();
  let valid = true;
  let reason = 'Pass Verified — Valid for travel';

  // 1. Check active status
  if ((pass.status || 'ACTIVE') !== 'ACTIVE') {
    valid = false;
    reason = 'This pass is inactive or cancelled';
  }
  // 2. Check date validity
  else if (now < new Date(pass.validFrom) || now > new Date(pass.validUntil)) {
    valid = false;
    reason = 'Pass has expired or is not yet active';
  }
  // 3. Check local bus only
  else if (!bus.isLocal) {
    valid = false;
    reason = 'This pass is valid only on local buses';
  }
  // 4. Check same state
  else if (pass.state.trim().toLowerCase() !== bus.state.trim().toLowerCase()) {
    valid = false;
    reason = `Valid in ${pass.state} only (this bus is in ${bus.state})`;
  }
  // 5. Check Airport bus exclusion
  else if (bus.isAirportBus && !(pass.allowAirportBus ?? false)) {
    valid = false;
    reason = 'This pass cannot be used on Airport Buses';
  }
  // 6. Check AC vs Ordinary rule
  else if (bus.isAC && pass.busType !== 'AC') {
    valid = false;
    reason = 'Ordinary (Non-AC) pass is not valid on AC buses';
  }

  let cooldownWarning: string | undefined;
  if (valid) {
    const threeMinsAgo = now.getTime() - 3 * 60 * 1000;
    const recentOtherBus = logs.find(
      (l) =>
        l.passId === pass._id &&
        l.result === 'VALID' &&
        l.busId !== bus.busId &&
        new Date(l.createdAt).getTime() >= threeMinsAgo
    );
    if (recentOtherBus) {
      cooldownWarning = `Duplicate scan alert: Pass was scanned on bus ${recentOtherBus.busNumber} within the last 3 minutes.`;
    }
  }

  const logEntry: PassScanLogRecord = {
    _id: `psl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    passId: pass._id,
    bookingId: pass.bookingId,
    userId: input.userId || pass.userId,
    busId: bus.busId,
    busNumber: bus.busNumber,
    state: bus.state,
    isAC: bus.isAC,
    result: valid ? 'VALID' : 'INVALID',
    reason,
    createdAt: now.toISOString(),
  };
  logs.unshift(logEntry);
  writeJson(SCAN_LOGS_FILE, logs);

  return {
    statusCode: 200,
    valid,
    reason,
    verifiedAt: now.toISOString(),
    cooldownWarning,
    pass: {
      name: pass.passName,
      busType: pass.busType,
      state: pass.state,
      validFrom: pass.validFrom,
      validUntil: pass.validUntil,
      userName: pass.passengerName,
      facePhoto: pass.facePhoto || '',
      aadhaarNumber: pass.aadhaarNumber || pass.idNumber || '',
    },
    bus: {
      busNumber: bus.busNumber,
      busId: bus.busId,
      isAC: bus.isAC,
      isAirportBus: bus.isAirportBus,
      state: bus.state,
    },
  };
}
