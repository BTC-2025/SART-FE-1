import fs from 'node:fs';
import path from 'node:path';
import { BookedBusPass, listUserBookedPasses } from './busPassStore';

export type BusClassType = 'AC' | 'Non-AC';

export interface LocalBusRecord {
  _id: string;
  busNumber: string;
  state: string;
  city: string;
  operatorName: string;
  isGovernmentBus: boolean;
  busClass: BusClassType;
  routeFrom: string;
  routeTo: string;
  stops: string[];
  timings: string[];
  durationMinutes: number;
  fare: number;
  source: 'admin' | 'govt_api';
  approvalStatus: 'approved' | 'pending' | 'disabled';
  updatedAt: string;
}

export interface GovtBusApiConfig {
  id: string;
  state: string;
  operatorName: string;
  apiBaseUrl: string;
  apiKey: string;
  syncInterval: string;
  isActive: boolean;
  lastSyncedAt: string | null;
  updatedAt: string;
}

export interface LocalBusTicket {
  id: string;
  userId: string;
  busId: string;
  busNumber: string;
  operatorName: string;
  busClass: BusClassType;
  routeFrom: string;
  routeTo: string;
  fare: number;
  qrPayload: string;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const LOCAL_BUSES_FILE = path.join(DATA_DIR, 'local-buses.json');
const GOVT_APIS_FILE = path.join(DATA_DIR, 'govt-bus-apis.json');
const LOCAL_TICKETS_FILE = path.join(DATA_DIR, 'local-bus-tickets.json');

const DEFAULT_GOVT_APIS: GovtBusApiConfig[] = [
  {
    id: 'govt_api_mtc',
    state: 'Tamil Nadu',
    operatorName: 'MTC Chennai',
    apiBaseUrl: 'https://mtcbus.tn.gov.in/api/v1/local-routes',
    apiKey: 'MTC-LIVE-DEMO-KEY',
    syncInterval: '15 mins',
    isActive: true,
    lastSyncedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'govt_api_bmtc',
    state: 'Karnataka',
    operatorName: 'BMTC',
    apiBaseUrl: 'https://mybmtc.karnataka.gov.in/api/v1/schedules',
    apiKey: 'BMTC-LIVE-DEMO-KEY',
    syncInterval: '15 mins',
    isActive: true,
    lastSyncedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'govt_api_tgsrtc',
    state: 'Telangana',
    operatorName: 'TGSRTC',
    apiBaseUrl: 'https://tgsrtc.telangana.gov.in/api/v1/city-buses',
    apiKey: 'TGSRTC-LIVE-DEMO-KEY',
    syncInterval: '30 mins',
    isActive: true,
    lastSyncedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'govt_api_apsrtc',
    state: 'Andhra Pradesh',
    operatorName: 'APSRTC',
    apiBaseUrl: 'https://apsrtc.ap.gov.in/api/v1/city-services',
    apiKey: 'APSRTC-LIVE-DEMO-KEY',
    syncInterval: '30 mins',
    isActive: true,
    lastSyncedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const DEFAULT_LOCAL_BUSES: LocalBusRecord[] = [
  {
    _id: 'lb_mtc_21g',
    busNumber: '21G',
    state: 'Tamil Nadu',
    city: 'Chennai',
    operatorName: 'MTC',
    isGovernmentBus: true,
    busClass: 'Non-AC',
    routeFrom: 'Tambaram',
    routeTo: 'Broadway',
    stops: ['Tambaram', 'Chromepet', 'Guindy', 'Saidapet', 'T. Nagar', 'Mylapore', 'Broadway'],
    timings: ['06:00 AM', '06:30 AM', '07:00 AM', '07:30 AM', '08:15 AM', '09:00 AM', '01:30 PM', '02:15 PM', '05:30 PM', '07:00 PM'],
    durationMinutes: 75,
    fare: 25,
    source: 'govt_api',
    approvalStatus: 'approved',
    updatedAt: new Date().toISOString(),
  },
  {
    _id: 'lb_mtc_47a_ac',
    busNumber: '47A',
    state: 'Tamil Nadu',
    city: 'Chennai',
    operatorName: 'MTC',
    isGovernmentBus: true,
    busClass: 'AC',
    routeFrom: 'Guindy',
    routeTo: 'T. Nagar',
    stops: ['Guindy', 'Little Mount', 'Saidapet', 'Nandanam', 'T. Nagar'],
    timings: ['06:15 AM', '06:45 AM', '07:15 AM', '08:00 AM', '08:45 AM', '01:15 PM', '03:00 PM', '06:30 PM'],
    durationMinutes: 45,
    fare: 45,
    source: 'admin',
    approvalStatus: 'approved',
    updatedAt: new Date().toISOString(),
  },
  {
    _id: 'lb_bmtc_335e',
    busNumber: '335E',
    state: 'Karnataka',
    city: 'Bengaluru',
    operatorName: 'BMTC',
    isGovernmentBus: true,
    busClass: 'AC',
    routeFrom: 'Majestic',
    routeTo: 'ITPL Whitefield',
    stops: ['Majestic', 'MG Road', 'Indiranagar', 'Marathahalli', 'ITPL Whitefield'],
    timings: ['06:00 AM', '06:20 AM', '06:40 AM', '07:10 AM', '07:45 AM', '01:20 PM', '04:00 PM', '07:30 PM'],
    durationMinutes: 65,
    fare: 55,
    source: 'govt_api',
    approvalStatus: 'approved',
    updatedAt: new Date().toISOString(),
  },
  {
    _id: 'lb_tgsrtc_10h',
    busNumber: '10H',
    state: 'Telangana',
    city: 'Hyderabad',
    operatorName: 'TGSRTC',
    isGovernmentBus: true,
    busClass: 'Non-AC',
    routeFrom: 'Secunderabad',
    routeTo: 'Kondapur',
    stops: ['Secunderabad', 'Begumpet', 'Ameerpet', 'Madhapur', 'HITEC City', 'Kondapur'],
    timings: ['06:10 AM', '06:40 AM', '07:10 AM', '07:50 AM', '08:30 AM', '01:40 PM', '05:15 PM', '08:00 PM'],
    durationMinutes: 60,
    fare: 30,
    source: 'govt_api',
    approvalStatus: 'approved',
    updatedAt: new Date().toISOString(),
  },
];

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

export function checkLocalPassEligibility(
  activePass: BookedBusPass | null | undefined,
  bus: LocalBusRecord
): { isPassValid: boolean; reason: string; badgeType: 'valid' | 'upgrade' | 'none' } {
  // Rule 1: Pass ONLY works on approved Government Local Buses
  if (!bus.isGovernmentBus) {
    return {
      isPassValid: false,
      reason: 'Pass valid only on government local buses',
      badgeType: 'none',
    };
  }

  // Rule 2: Must have an active pass belonging to this userId (not expired)
  const now = new Date();
  if (
    !activePass ||
    String(activePass.status || '').toUpperCase() !== 'ACTIVE' ||
    now > new Date(activePass.validUntil)
  ) {
    return {
      isPassValid: false,
      reason: 'No active local bus pass',
      badgeType: 'none',
    };
  }

  // Rule 3: AC Pass works on both AC & Non-AC; Non-AC Pass works ONLY on Non-AC
  const passBusClass: BusClassType = activePass.busType === 'AC' ? 'AC' : 'Non-AC';
  if (passBusClass === 'Non-AC' && bus.busClass === 'AC') {
    return {
      isPassValid: false,
      reason: 'Upgrade / Ticket Required (Non-AC Pass not valid on AC)',
      badgeType: 'upgrade',
    };
  }

  return {
    isPassValid: true,
    reason:
      passBusClass === 'AC'
        ? `${activePass.durationType} AC Pass Valid (AC & Non-AC)`
        : `${activePass.durationType} Non-AC Pass Valid`,
    badgeType: 'valid',
  };
}

export function listGovtBusApis(): GovtBusApiConfig[] {
  return readJson<GovtBusApiConfig>(GOVT_APIS_FILE, DEFAULT_GOVT_APIS);
}

export function upsertGovtBusApi(input: {
  id?: string;
  state: string;
  operatorName: string;
  apiBaseUrl: string;
  apiKey?: string;
  syncInterval?: string;
  isActive?: boolean;
}): GovtBusApiConfig {
  const list = listGovtBusApis();
  const now = new Date().toISOString();
  if (input.id) {
    const idx = list.findIndex((a) => a.id === input.id);
    if (idx !== -1) {
      list[idx] = {
        ...list[idx],
        state: input.state || list[idx].state,
        operatorName: input.operatorName || list[idx].operatorName,
        apiBaseUrl: input.apiBaseUrl || list[idx].apiBaseUrl,
        apiKey: input.apiKey ?? list[idx].apiKey,
        syncInterval: input.syncInterval || list[idx].syncInterval,
        isActive: input.isActive !== undefined ? input.isActive : list[idx].isActive,
        updatedAt: now,
      };
      writeJson(GOVT_APIS_FILE, list);
      return list[idx];
    }
  }

  const created: GovtBusApiConfig = {
    id: `govt_api_${Date.now().toString(36)}`,
    state: input.state.trim(),
    operatorName: input.operatorName.trim(),
    apiBaseUrl: input.apiBaseUrl.trim(),
    apiKey: (input.apiKey || '').trim(),
    syncInterval: (input.syncInterval || '15 mins').trim(),
    isActive: input.isActive !== false,
    lastSyncedAt: null,
    updatedAt: now,
  };
  list.unshift(created);
  writeJson(GOVT_APIS_FILE, list);
  return created;
}

export function toggleGovtBusApi(id: string): GovtBusApiConfig | null {
  const list = listGovtBusApis();
  const idx = list.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  list[idx] = {
    ...list[idx],
    isActive: !list[idx].isActive,
    updatedAt: new Date().toISOString(),
  };
  writeJson(GOVT_APIS_FILE, list);
  return list[idx];
}

export function listAllLocalBuses(): LocalBusRecord[] {
  return readJson<LocalBusRecord>(LOCAL_BUSES_FILE, DEFAULT_LOCAL_BUSES);
}

export function createLocalBus(input: {
  busNumber: string;
  state: string;
  city: string;
  operatorName: string;
  isGovernmentBus?: boolean;
  busClass: BusClassType;
  routeFrom: string;
  routeTo: string;
  stops: string[];
  timings: string[];
  durationMinutes?: number;
  fare?: number;
  source?: 'admin' | 'govt_api';
  approvalStatus?: 'approved' | 'pending' | 'disabled';
}): LocalBusRecord {
  const list = listAllLocalBuses();
  const stops = Array.isArray(input.stops) && input.stops.length > 0
    ? input.stops
    : [input.routeFrom, input.routeTo].filter(Boolean);
  const timings = Array.isArray(input.timings) && input.timings.length > 0
    ? input.timings
    : ['06:00 AM', '07:00 AM', '08:00 AM'];

  const record: LocalBusRecord = {
    _id: `lb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    busNumber: input.busNumber.trim().toUpperCase(),
    state: input.state.trim(),
    city: input.city.trim(),
    operatorName: input.operatorName.trim(),
    isGovernmentBus: input.isGovernmentBus !== false,
    busClass: input.busClass === 'AC' ? 'AC' : 'Non-AC',
    routeFrom: input.routeFrom.trim(),
    routeTo: input.routeTo.trim(),
    stops,
    timings,
    durationMinutes: Number(input.durationMinutes) > 0 ? Number(input.durationMinutes) : 60,
    fare: Number(input.fare || (input.busClass === 'AC' ? 45 : 25)),
    source: input.source || 'admin',
    approvalStatus: input.approvalStatus || 'approved',
    updatedAt: new Date().toISOString(),
  };

  list.unshift(record);
  writeJson(LOCAL_BUSES_FILE, list);
  return record;
}

export function updateLocalBus(id: string, patch: Partial<LocalBusRecord>): LocalBusRecord | null {
  const list = listAllLocalBuses();
  const idx = list.findIndex((b) => b._id === id);
  if (idx === -1) return null;
  list[idx] = {
    ...list[idx],
    ...patch,
    _id: list[idx]._id,
    updatedAt: new Date().toISOString(),
  };
  writeJson(LOCAL_BUSES_FILE, list);
  return list[idx];
}

export function deleteLocalBus(id: string): boolean {
  const list = listAllLocalBuses();
  const filtered = list.filter((b) => b._id !== id);
  if (filtered.length === list.length) return false;
  writeJson(LOCAL_BUSES_FILE, filtered);
  return true;
}

export function syncLocalBusesFromActiveGovtApis(): {
  syncedCount: number;
  activeApis: number;
  buses: LocalBusRecord[];
} {
  const apis = listGovtBusApis();
  const activeApis = apis.filter((a) => a.isActive);
  const buses = listAllLocalBuses();
  const now = new Date().toISOString();
  let syncedCount = 0;

  const feedTemplates: Record<string, Omit<LocalBusRecord, '_id' | 'updatedAt'>[]> = {
    'Tamil Nadu': [
      {
        busNumber: '29C',
        state: 'Tamil Nadu',
        city: 'Chennai',
        operatorName: 'MTC',
        isGovernmentBus: true,
        busClass: 'Non-AC',
        routeFrom: 'Perambur',
        routeTo: 'Besant Nagar',
        stops: ['Perambur', 'Vepery', 'Egmore', 'Mylapore', 'Adyar', 'Besant Nagar'],
        timings: ['06:20 AM', '07:05 AM', '07:50 AM', '08:40 AM', '01:00 PM', '05:30 PM'],
        durationMinutes: 65,
        fare: 25,
        source: 'govt_api',
        approvalStatus: 'approved',
      },
    ],
    Karnataka: [
      {
        busNumber: '500D',
        state: 'Karnataka',
        city: 'Bengaluru',
        operatorName: 'BMTC',
        isGovernmentBus: true,
        busClass: 'AC',
        routeFrom: 'Hebbal',
        routeTo: 'Silk Board',
        stops: ['Hebbal', 'KR Puram', 'Marathahalli', 'Bellandur', 'HSR Layout', 'Silk Board'],
        timings: ['06:10 AM', '06:35 AM', '07:00 AM', '07:30 AM', '01:15 PM', '06:00 PM'],
        durationMinutes: 70,
        fare: 50,
        source: 'govt_api',
        approvalStatus: 'approved',
      },
    ],
    Telangana: [
      {
        busNumber: '49M',
        state: 'Telangana',
        city: 'Hyderabad',
        operatorName: 'TGSRTC',
        isGovernmentBus: true,
        busClass: 'AC',
        routeFrom: 'Secunderabad',
        routeTo: 'Mehdipatnam',
        stops: ['Secunderabad', 'Tank Bund', 'Lakdikapul', 'Masab Tank', 'Mehdipatnam'],
        timings: ['06:30 AM', '07:00 AM', '07:30 AM', '08:00 AM', '01:30 PM', '06:15 PM'],
        durationMinutes: 55,
        fare: 40,
        source: 'govt_api',
        approvalStatus: 'approved',
      },
    ],
    'Andhra Pradesh': [
      {
        busNumber: '114',
        state: 'Andhra Pradesh',
        city: 'Vijayawada',
        operatorName: 'APSRTC',
        isGovernmentBus: true,
        busClass: 'Non-AC',
        routeFrom: 'Vijayawada Bus Stand',
        routeTo: 'Gannavaram',
        stops: ['Vijayawada Bus Stand', 'Benz Circle', 'Ramavarappadu', 'Enikepadu', 'Gannavaram'],
        timings: ['06:00 AM', '06:45 AM', '07:30 AM', '08:15 AM', '01:00 PM', '05:45 PM'],
        durationMinutes: 50,
        fare: 25,
        source: 'govt_api',
        approvalStatus: 'approved',
      },
    ],
  };

  for (const api of activeApis) {
    const candidates = feedTemplates[api.state] || [
      {
        busNumber: `${api.operatorName.slice(0, 3).toUpperCase()}-101`,
        state: api.state,
        city: api.state,
        operatorName: api.operatorName,
        isGovernmentBus: true,
        busClass: 'Non-AC' as BusClassType,
        routeFrom: 'Central Bus Stand',
        routeTo: 'City Terminal',
        stops: ['Central Bus Stand', 'Main Market', 'City Terminal'],
        timings: ['06:30 AM', '07:30 AM', '08:30 AM', '01:30 PM', '06:00 PM'],
        durationMinutes: 45,
        fare: 25,
        source: 'govt_api' as const,
        approvalStatus: 'approved' as const,
      },
    ];
    for (const c of candidates) {
      const exists = buses.some(
        (b) => b.busNumber.toLowerCase() === c.busNumber.toLowerCase() && b.state.toLowerCase() === c.state.toLowerCase()
      );
      if (!exists) {
        buses.unshift({
          ...c,
          _id: `lb_sync_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          updatedAt: now,
        });
        syncedCount += 1;
      }
    }
    api.lastSyncedAt = now;
    api.updatedAt = now;
  }

  writeJson(GOVT_APIS_FILE, apis);
  writeJson(LOCAL_BUSES_FILE, buses);
  return { syncedCount, activeApis: activeApis.length, buses };
}

export function isStateGovtApiLocked(state: string): boolean {
  const s = (state || '').trim().toLowerCase();
  if (!s) return false;
  return listGovtBusApis().some(
    (api) => api.isActive && api.state.trim().toLowerCase() === s
  );
}

export function parseTimeToMinutes(timeStr: string): number {
  const cleaned = String(timeStr || '').trim().toUpperCase();
  const match = cleaned.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/);
  if (!match) return -1;
  let hours = Number(match[1]);
  const mins = Number(match[2]);
  const meridiem = match[3];
  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return hours * 60 + mins;
}

export function formatMinutesTo12h(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const meridiem = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${meridiem}`;
}

export function formatDurationText(durationMinutes: number): string {
  const hrs = Math.floor(durationMinutes / 60);
  const mins = durationMinutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}

export function computeBusSchedule(bus: LocalBusRecord, nowMinutes: number) {
  const durationMinutes = Number(bus.durationMinutes) > 0 ? Number(bus.durationMinutes) : 60;
  const parsed = (bus.timings || [])
    .map((t) => ({ raw: t, mins: parseTimeToMinutes(t) }))
    .filter((t) => t.mins >= 0)
    .sort((a, b) => a.mins - b.mins);

  let foundNext = false;
  const timeline = parsed.map((t) => {
    const label = formatMinutesTo12h(t.mins);
    if (t.mins < nowMinutes) {
      return { time: label, minutes: t.mins, status: 'missed' as const };
    }
    if (!foundNext) {
      foundNext = true;
      return { time: label, minutes: t.mins, status: 'next' as const };
    }
    return { time: label, minutes: t.mins, status: 'upcoming' as const };
  });

  const nextItem = timeline.find((t) => t.status === 'next') || null;
  const nextBus = nextItem
    ? {
        time: nextItem.time,
        inMinutes: nextItem.minutes - nowMinutes,
        arrivalTime: formatMinutesTo12h(nextItem.minutes + durationMinutes),
        durationText: formatDurationText(durationMinutes),
      }
    : null;

  return {
    durationMinutes,
    durationText: formatDurationText(durationMinutes),
    timeline,
    nextBus,
  };
}

export function searchLocalBusesForUser(params: {
  userId?: string;
  state?: string;
  from?: string;
  to?: string;
  busNumber?: string;
  busClass?: string;
  next30Mins?: boolean;
}) {
  const stateQ = (params.state || '').trim().toLowerCase();
  const fromQ = (params.from || '').trim().toLowerCase();
  const toQ = (params.to || '').trim().toLowerCase();
  const numQ = (params.busNumber || '').trim().toLowerCase();
  const classQ = (params.busClass || '').trim().toLowerCase();

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const userPasses = params.userId && params.userId !== 'guest-user'
    ? listUserBookedPasses(params.userId)
    : [];
  const activePass =
    userPasses.find(
      (p) => String(p.status).toUpperCase() === 'ACTIVE' && new Date(p.validUntil) >= new Date()
    ) || null;

  const approvedGovBuses = listAllLocalBuses().filter(
    (b) => b.approvalStatus === 'approved' && b.isGovernmentBus
  );

  const matched = approvedGovBuses.filter((b) => {
    if (stateQ && b.state.trim().toLowerCase() !== stateQ) return false;
    if (classQ && classQ !== 'all' && b.busClass.toLowerCase() !== classQ) return false;
    if (numQ && !b.busNumber.toLowerCase().includes(numQ)) return false;

    const orderedStops = (b.stops && b.stops.length > 0 ? b.stops : [b.routeFrom, b.routeTo]).map(
      (s) => s.toLowerCase()
    );

    const fromIdx = fromQ ? orderedStops.findIndex((s) => s.includes(fromQ)) : -1;
    const toIdx = toQ ? orderedStops.findIndex((s) => s.includes(toQ)) : -1;

    if (fromQ && fromIdx === -1) return false;
    if (toQ && toIdx === -1) return false;
    if (fromQ && toQ && fromIdx >= toIdx) return false;
    return true;
  });

  const busesWithSchedule = matched
    .map((bus) => {
      const eligibility = checkLocalPassEligibility(activePass, bus);
      const schedule = computeBusSchedule(bus, nowMinutes);
      return {
        ...bus,
        ...schedule,
        isPassValid: eligibility.isPassValid,
        passMessage: eligibility.reason,
        passBadgeType: eligibility.badgeType,
      };
    })
    .filter((bus) => {
      if (!params.next30Mins) return true;
      return bus.nextBus !== null && bus.nextBus.inMinutes <= 30;
    });

  return {
    buses: busesWithSchedule,
    activePass,
    currentTime: formatMinutesTo12h(nowMinutes),
  };
}

export function buyLocalBusTicket(input: {
  userId: string;
  busId: string;
}): LocalBusTicket | null {
  const bus = listAllLocalBuses().find((b) => b._id === input.busId && b.approvalStatus === 'approved');
  if (!bus) return null;

  const tickets = readJson<LocalBusTicket>(LOCAL_TICKETS_FILE, []);
  const id = `LBT-${Date.now().toString(36).toUpperCase()}`;
  const ticket: LocalBusTicket = {
    id,
    userId: input.userId,
    busId: bus._id,
    busNumber: bus.busNumber,
    operatorName: bus.operatorName,
    busClass: bus.busClass,
    routeFrom: bus.routeFrom,
    routeTo: bus.routeTo,
    fare: bus.fare,
    qrPayload: `SART_LOCAL|${id}|${bus.busNumber}|${bus.busClass}|${input.userId}`,
    createdAt: new Date().toISOString(),
  };
  tickets.unshift(ticket);
  writeJson(LOCAL_TICKETS_FILE, tickets);
  return ticket;
}

export function listUserLocalBusTickets(userId: string): LocalBusTicket[] {
  if (!userId || userId === 'guest-user') return [];
  return readJson<LocalBusTicket>(LOCAL_TICKETS_FILE, []).filter((t) => t.userId === userId);
}
