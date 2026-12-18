import fs from 'fs';
import path from 'path';

export type MetroDataSource = 'MANUAL' | 'GOV_API';
export type MetroJourneyType = 'ONE_WAY' | 'RETURN';
export type MetroBookingStatus = 'PAYMENT_PENDING' | 'CONFIRMED' | 'EXPIRED' | 'CANCELLED';

export interface MetroStation {
  id: string;
  name: string;
  line: string;
  platform: number;
  isInterchange?: boolean;
  isActive?: boolean;
  isDeleted?: boolean;
}

export interface MetroInterchangeInfo {
  stationName: string;
  switchToLine: string;
  switchToPlatform: number;
}

export interface MetroFareRule {
  id: string;
  cityId: string;
  originId: string;
  destId: string;
  singleFare: number;
  returnFare: number;
  originPlatform?: number;
  requiresChange?: boolean;
  interchange?: MetroInterchangeInfo | null;
  updatedAt: string;
}

export interface MetroCity {
  id: string;
  name: string;
  shortName: string;
  dataSource: MetroDataSource;
  accentColor: string;
  operatingHours: string;
  isActive: boolean;
  stations: MetroStation[];
  fares?: MetroFareRule[];
}

export interface MetroBookingRecord {
  ticketId: string;
  orderId: string;
  paymentId?: string;
  userId: string;
  userName?: string;
  cityId: string;
  cityName: string;
  shortName: string;
  dataSource: MetroDataSource;
  status: MetroBookingStatus;
  journeyType: MetroJourneyType;
  passengers: number;
  unitFare: number;
  totalFare: number;
  mobile: string;
  bookedAt: string;
  createdAtIso: string;
  validUpto: string;
  route: {
    origin: { name: string; line: string; platformNo: number };
    destination: { name: string; line: string };
    requiresChange: boolean;
    interchange: MetroInterchangeInfo | null;
  };
  qrTickets: Array<{ passengerIndex: number; qrPayload: string }>;
}

const CITIES_FILE = path.join(process.cwd(), '.metro_cities.json');
const BOOKINGS_FILE = path.join(process.cwd(), '.metro_bookings.json');

const SEED_CITIES: MetroCity[] = [
  {
    id: 'HYDERABAD',
    name: 'Hyderabad Metro',
    shortName: 'HMRL',
    dataSource: 'GOV_API',
    accentColor: '#005691',
    operatingHours: '06:00 AM - 11:00 PM',
    isActive: true,
    stations: [
      { id: 'HYD-AMR', name: 'Ameerpet', line: 'Red / Blue Line', platform: 2, isInterchange: true, isActive: true },
      { id: 'HYD-DRG', name: 'Durgam Cheruvu', line: 'Blue Line', platform: 1, isActive: true },
      { id: 'HYD-SEC', name: 'Secunderabad East', line: 'Blue Line', platform: 2, isActive: true },
      { id: 'HYD-NGR', name: 'NGRI', line: 'Blue Line', platform: 1, isActive: true },
      { id: 'HYD-RDG', name: 'Raidurg', line: 'Blue Line', platform: 2, isActive: true },
      { id: 'HYD-MYP', name: 'Miyapur', line: 'Red Line', platform: 1, isActive: true },
      { id: 'HYD-LBN', name: 'LB Nagar', line: 'Red Line', platform: 2, isActive: true },
      { id: 'HYD-MGB', name: 'MG Bus Station', line: 'Red / Green Line', platform: 3, isInterchange: true, isActive: true },
      { id: 'HYD-JBS', name: 'JBS Parade Ground', line: 'Green / Blue Line', platform: 1, isInterchange: true, isActive: true },
    ],
    fares: [],
  },
  {
    id: 'CHENNAI',
    name: 'Chennai Metro Rail',
    shortName: 'CMRL',
    dataSource: 'GOV_API',
    accentColor: '#0072CE',
    operatingHours: '05:00 AM - 11:00 PM',
    isActive: true,
    stations: [
      { id: 'CHN-THM', name: 'Thirumangalam', line: 'Green Line', platform: 2, isActive: true },
      { id: 'CHN-CNT', name: 'Puratchi Thalaivar Dr. M.G. Ramachandran Central', line: 'Blue / Green Line', platform: 1, isInterchange: true, isActive: true },
      { id: 'CHN-VDP', name: 'Vadapalani', line: 'Green Line', platform: 1, isActive: true },
      { id: 'CHN-GND', name: 'Guindy', line: 'Blue Line', platform: 2, isActive: true },
      { id: 'CHN-AIR', name: 'Chennai Airport', line: 'Blue Line', platform: 1, isActive: true },
      { id: 'CHN-ALD', name: 'Alandur', line: 'Blue / Green Line', platform: 3, isInterchange: true, isActive: true },
      { id: 'CHN-TNG', name: 'Teynampet', line: 'Blue Line', platform: 2, isActive: true },
      { id: 'CHN-EG', name: 'Egmore', line: 'Green Line', platform: 1, isActive: true },
    ],
    fares: [],
  },
  {
    id: 'BENGALURU',
    name: 'Namma Metro',
    shortName: 'BMRCL',
    dataSource: 'MANUAL',
    accentColor: '#6A1B9A',
    operatingHours: '05:00 AM - 11:00 PM',
    isActive: true,
    stations: [
      { id: 'BLR-MJP', name: 'Nadaprabhu Kempegowda (Majestic)', line: 'Purple / Green Line', platform: 1, isInterchange: true, isActive: true },
      { id: 'BLR-IND', name: 'Indiranagar', line: 'Purple Line', platform: 2, isActive: true },
      { id: 'BLR-MGR', name: 'MG Road', line: 'Purple Line', platform: 1, isActive: true },
      { id: 'BLR-WFD', name: 'Whitefield (Kadugodi)', line: 'Purple Line', platform: 2, isActive: true },
      { id: 'BLR-YPR', name: 'Yeshwanthpur', line: 'Green Line', platform: 1, isActive: true },
      { id: 'BLR-JYN', name: 'Jayanagar', line: 'Green Line', platform: 2, isActive: true },
      { id: 'BLR-SLK', name: 'Silk Institute', line: 'Green Line', platform: 1, isActive: true },
    ],
    fares: [],
  },
  {
    id: 'PUNE',
    name: 'Pune Metro (Maha Metro)',
    shortName: 'PMRCL',
    dataSource: 'MANUAL',
    accentColor: '#4E342E',
    operatingHours: '06:00 AM - 10:30 PM',
    isActive: true,
    stations: [
      { id: 'PUN-PRS', name: 'Pune Railway Station', line: 'Aqua Line', platform: 2, isActive: true },
      { id: 'PUN-PMC', name: 'PMC', line: 'Aqua Line', platform: 1, isActive: true },
      { id: 'PUN-CVL', name: 'Civil Court', line: 'Purple / Aqua Line', platform: 3, isInterchange: true, isActive: true },
      { id: 'PUN-VAN', name: 'Vanaz', line: 'Aqua Line', platform: 1, isActive: true },
      { id: 'PUN-PCM', name: 'PCMC', line: 'Purple Line', platform: 2, isActive: true },
      { id: 'PUN-SWG', name: 'Swargate', line: 'Purple Line', platform: 1, isActive: true },
    ],
    fares: [],
  },
];

function readCities(): MetroCity[] {
  try {
    if (!fs.existsSync(CITIES_FILE)) {
      fs.writeFileSync(CITIES_FILE, JSON.stringify(SEED_CITIES, null, 2), 'utf8');
      return SEED_CITIES;
    }
    const parsed = JSON.parse(fs.readFileSync(CITIES_FILE, 'utf8'));
    return Array.isArray(parsed) && parsed.length ? parsed : SEED_CITIES;
  } catch {
    return SEED_CITIES;
  }
}

function writeCities(cities: MetroCity[]) {
  try {
    fs.writeFileSync(CITIES_FILE, JSON.stringify(cities, null, 2), 'utf8');
  } catch {
    // ignore
  }
}

function readBookings(): MetroBookingRecord[] {
  try {
    if (!fs.existsSync(BOOKINGS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(BOOKINGS_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeBookings(bookings: MetroBookingRecord[]) {
  try {
    fs.writeFileSync(BOOKINGS_FILE, JSON.stringify(bookings, null, 2), 'utf8');
  } catch {
    // ignore
  }
}

export function listMetroCities(): MetroCity[] {
  return readCities()
    .filter((c) => c.isActive !== false)
    .map((c) => ({
      ...c,
      stations: (c.stations || []).filter((s) => !s.isDeleted),
    }));
}

export function getMetroCity(cityId: string): MetroCity | null {
  const target = String(cityId || '').trim().toUpperCase();
  const city = readCities().find((c) => c.id.toUpperCase() === target);
  if (!city) return null;
  return {
    ...city,
    stations: (city.stations || []).filter((s) => !s.isDeleted),
  };
}

export function createMetroCity(input: {
  id?: string;
  name: string;
  shortName?: string;
  accentColor?: string;
  operatingHours?: string;
}): { city?: MetroCity; error?: string } {
  const name = String(input.name || '').trim();
  if (!name) return { error: 'City name is required' };
  const id = String(input.id || name.split(' ')[0])
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_]/g, '_');

  const cities = readCities();
  if (cities.some((c) => c.id.toUpperCase() === id)) {
    return { error: `City ${id} already exists` };
  }

  const city: MetroCity = {
    id,
    name,
    shortName: String(input.shortName || id.slice(0, 4)).trim().toUpperCase(),
    dataSource: 'MANUAL',
    accentColor: String(input.accentColor || '#2A1373'),
    operatingHours: String(input.operatingHours || '06:00 AM - 11:00 PM'),
    isActive: true,
    stations: [],
    fares: [],
  };
  cities.push(city);
  writeCities(cities);
  return { city };
}

export function setMetroCityMode(
  cityId: string,
  dataSource: MetroDataSource
): MetroCity | null {
  const cities = readCities();
  const idx = cities.findIndex((c) => c.id.toUpperCase() === String(cityId || '').toUpperCase());
  if (idx === -1) return null;
  cities[idx] = {
    ...cities[idx],
    dataSource: dataSource === 'GOV_API' ? 'GOV_API' : 'MANUAL',
  };
  writeCities(cities);
  return cities[idx];
}

export function addMetroStation(
  cityId: string,
  input: { name: string; line: string; platform?: number; isInterchange?: boolean }
): { station?: MetroStation; error?: string; status?: number } {
  const cities = readCities();
  const idx = cities.findIndex((c) => c.id.toUpperCase() === String(cityId || '').toUpperCase());
  if (idx === -1) return { error: 'City not found', status: 404 };
  if (cities[idx].dataSource === 'GOV_API') {
    return { error: 'City is in GOV_API mode. Admin write access is locked.', status: 403 };
  }
  const name = String(input.name || '').trim();
  const line = String(input.line || '').trim();
  if (!name || !line) return { error: 'Station name and line are required', status: 400 };

  const prefix = cities[idx].id.slice(0, 3);
  const station: MetroStation = {
    id: `${prefix}-${Date.now().toString(36).toUpperCase()}`,
    name,
    line,
    platform: Number(input.platform) || 1,
    isInterchange: Boolean(input.isInterchange),
    isActive: true,
    isDeleted: false,
  };
  cities[idx].stations.push(station);
  writeCities(cities);
  return { station, status: 201 };
}

export function updateMetroStation(
  stationId: string,
  patch: Partial<MetroStation>
): { station?: MetroStation; error?: string; status?: number } {
  const cities = readCities();
  for (const city of cities) {
    const sIdx = (city.stations || []).findIndex((s) => s.id === stationId && !s.isDeleted);
    if (sIdx !== -1) {
      if (city.dataSource === 'GOV_API') {
        return { error: 'City is in GOV_API mode. Admin write access is locked.', status: 403 };
      }
      const prev = city.stations[sIdx];
      city.stations[sIdx] = {
        ...prev,
        ...(patch.name !== undefined ? { name: String(patch.name).trim() } : {}),
        ...(patch.line !== undefined ? { line: String(patch.line).trim() } : {}),
        ...(patch.platform !== undefined ? { platform: Number(patch.platform) || 1 } : {}),
        ...(patch.isInterchange !== undefined ? { isInterchange: Boolean(patch.isInterchange) } : {}),
        ...(patch.isActive !== undefined ? { isActive: Boolean(patch.isActive) } : {}),
      };
      writeCities(cities);
      return { station: city.stations[sIdx], status: 200 };
    }
  }
  return { error: 'Station not found', status: 404 };
}

export function deleteMetroStation(
  stationId: string
): { deleted?: boolean; error?: string; status?: number } {
  const cities = readCities();
  for (const city of cities) {
    const sIdx = (city.stations || []).findIndex((s) => s.id === stationId && !s.isDeleted);
    if (sIdx !== -1) {
      if (city.dataSource === 'GOV_API') {
        return { error: 'City is in GOV_API mode. Admin write access is locked.', status: 403 };
      }
      city.stations[sIdx].isDeleted = true;
      city.stations[sIdx].isActive = false;
      writeCities(cities);
      return { deleted: true, status: 200 };
    }
  }
  return { error: 'Station not found', status: 404 };
}

export function addMetroFare(
  cityId: string,
  input: {
    originId: string;
    destId: string;
    singleFare: number;
    returnFare?: number;
    originPlatform?: number;
    requiresChange?: boolean;
    interchange?: MetroInterchangeInfo | null;
  }
): { fare?: MetroFareRule; error?: string; status?: number } {
  const cities = readCities();
  const idx = cities.findIndex((c) => c.id.toUpperCase() === String(cityId || '').toUpperCase());
  if (idx === -1) return { error: 'City not found', status: 404 };
  if (cities[idx].dataSource === 'GOV_API') {
    return { error: 'City is in GOV_API mode. Admin write access is locked.', status: 403 };
  }
  const singleFare = Number(input.singleFare) || 0;
  const returnFare = Number(input.returnFare) || Math.round(singleFare * 2 * 0.95);
  const fares = cities[idx].fares || [];
  const existingIdx = fares.findIndex(
    (f) => f.originId === input.originId && f.destId === input.destId
  );
  const fare: MetroFareRule = {
    id: existingIdx !== -1 ? fares[existingIdx].id : `FARE-${Date.now().toString(36).toUpperCase()}`,
    cityId: cities[idx].id,
    originId: input.originId,
    destId: input.destId,
    singleFare,
    returnFare,
    originPlatform: input.originPlatform,
    requiresChange: input.requiresChange,
    interchange: input.interchange || null,
    updatedAt: new Date().toISOString(),
  };
  if (existingIdx !== -1) fares[existingIdx] = fare;
  else fares.push(fare);
  cities[idx].fares = fares;
  writeCities(cities);
  return { fare, status: 201 };
}

export function updateMetroFare(
  fareId: string,
  patch: Partial<MetroFareRule>
): { fare?: MetroFareRule; error?: string; status?: number } {
  const cities = readCities();
  for (const city of cities) {
    const fIdx = (city.fares || []).findIndex((f) => f.id === fareId);
    if (fIdx !== -1) {
      if (city.dataSource === 'GOV_API') {
        return { error: 'City is in GOV_API mode. Admin write access is locked.', status: 403 };
      }
      const prev = city.fares![fIdx];
      city.fares![fIdx] = {
        ...prev,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      writeCities(cities);
      return { fare: city.fares![fIdx], status: 200 };
    }
  }
  return { error: 'Fare rule not found', status: 404 };
}

export function estimateMetroFare(cityId: string, originId: string, destId: string) {
  const city = getMetroCity(cityId);
  if (!city) return null;
  const originStation = city.stations.find((s) => s.id === originId);
  const destStation = city.stations.find((s) => s.id === destId);
  if (!originStation || !destStation || originStation.id === destStation.id) return null;

  const customFare = (city.fares || []).find(
    (f) => f.originId === originId && f.destId === destId
  );

  const originIdx = city.stations.findIndex((s) => s.id === originStation.id);
  const destIdx = city.stations.findIndex((s) => s.id === destStation.id);
  const distanceFactor = Math.max(1, Math.abs(originIdx - destIdx));

  const baseSingleFare = customFare ? customFare.singleFare : Math.min(60, 15 + distanceFactor * 7);
  const returnFare = customFare ? customFare.returnFare : Math.round(baseSingleFare * 2 * 0.95);

  const originPrimary = originStation.line.split('/')[0].trim();
  const destPrimary = destStation.line.split('/')[0].trim();
  const computedRequiresChange =
    originPrimary !== destPrimary &&
    !originStation.line.includes(destPrimary) &&
    !destStation.line.includes(originPrimary);

  const requiresChange =
    customFare?.requiresChange !== undefined ? customFare.requiresChange : computedRequiresChange;

  let interchange: MetroInterchangeInfo | null = customFare?.interchange ?? null;
  if (requiresChange && !interchange) {
    const interchangeStation = city.stations.find((s) => s.isInterchange);
    interchange = {
      stationName: interchangeStation?.name || 'Central Interchange',
      switchToLine: `${destPrimary} (Towards ${destStation.name})`,
      switchToPlatform: interchangeStation?.platform || 1,
    };
  }

  return {
    cityId: city.id,
    cityName: city.name,
    shortName: city.shortName,
    dataSource: city.dataSource,
    singleFare: baseSingleFare,
    returnFare,
    estimatedMins: 8 + distanceFactor * 4,
    originPlatform: customFare?.originPlatform || originStation.platform || 1,
    originStation,
    destStation,
    requiresChange,
    interchange,
  };
}

export function initiateMetroBooking(input: {
  userId: string;
  userName?: string;
  cityId: string;
  originId: string;
  destId: string;
  mobile: string;
  journeyType: MetroJourneyType;
  passengers: number;
}): { booking?: MetroBookingRecord; error?: string } {
  const est = estimateMetroFare(input.cityId, input.originId, input.destId);
  if (!est) return { error: 'Invalid city or station pair' };

  const passengers = Math.max(1, Math.min(6, Number(input.passengers) || 1));
  const journeyType: MetroJourneyType = input.journeyType === 'RETURN' ? 'RETURN' : 'ONE_WAY';
  const unitFare = journeyType === 'ONE_WAY' ? est.singleFare : est.returnFare;
  const totalFare = unitFare * passengers;

  const now = new Date();
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.floor(10000 + Math.random() * 90000);
  const cityCode = est.cityId.slice(0, 3);
  const ticketId = `SART-${cityCode}-${datePart}-${rand}`;
  const orderId = `ORD-MTR-${Date.now().toString(36).toUpperCase()}`;

  const formattedTime = now.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const validUptoDate = new Date(now);
  validUptoDate.setHours(23, 0, 0, 0);
  const validUpto = validUptoDate.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const booking: MetroBookingRecord = {
    ticketId,
    orderId,
    userId: String(input.userId || 'guest-user'),
    userName: String(input.userName || 'Passenger'),
    cityId: est.cityId,
    cityName: est.cityName,
    shortName: est.shortName,
    dataSource: est.dataSource,
    status: 'PAYMENT_PENDING',
    journeyType,
    passengers,
    unitFare,
    totalFare,
    mobile: String(input.mobile || ''),
    bookedAt: formattedTime,
    createdAtIso: now.toISOString(),
    validUpto,
    route: {
      origin: {
        name: est.originStation.name,
        line: est.originStation.line.split('/')[0].trim(),
        platformNo: est.originPlatform,
      },
      destination: {
        name: est.destStation.name,
        line: est.destStation.line.split('/')[0].trim(),
      },
      requiresChange: est.requiresChange,
      interchange: est.interchange,
    },
    qrTickets: [],
  };

  const bookings = readBookings();
  bookings.unshift(booking);
  writeBookings(bookings);
  return { booking };
}

export function verifyMetroBooking(input: {
  ticketId: string;
  paymentId?: string;
}): { booking?: MetroBookingRecord; error?: string } {
  const bookings = readBookings();
  const idx = bookings.findIndex(
    (b) => b.ticketId === input.ticketId || b.orderId === input.ticketId
  );
  if (idx === -1) return { error: 'Booking not found' };

  const b = bookings[idx];
  const cityCode = b.cityId.slice(0, 3);
  const codeSuffix = b.ticketId.split('-').pop() || '00001';

  const qrTickets = Array.from({ length: b.passengers }, (_, i) => ({
    passengerIndex: i + 1,
    qrPayload: `SART|${cityCode}|${codeSuffix}|P${i + 1}|${b.journeyType}|${b.dataSource}|CONFIRMED`,
  }));

  bookings[idx] = {
    ...b,
    status: 'CONFIRMED',
    paymentId: input.paymentId || `PAY-${Date.now().toString(36).toUpperCase()}`,
    qrTickets,
  };
  writeBookings(bookings);
  return { booking: bookings[idx] };
}

export function listUserMetroBookings(userId: string): MetroBookingRecord[] {
  const uid = String(userId || '').trim();
  if (!uid) return [];
  return readBookings().filter((b) => String(b.userId) === uid);
}

export function listAllMetroBookings(filters?: {
  city?: string;
  source?: string;
  destination?: string;
  status?: string;
}): MetroBookingRecord[] {
  let list = readBookings();
  if (filters?.city && filters.city !== 'All') {
    const c = filters.city.trim().toUpperCase();
    list = list.filter((b) => b.cityId.toUpperCase() === c);
  }
  if (filters?.status && filters.status !== 'All') {
    const st = filters.status.trim().toUpperCase();
    list = list.filter((b) => b.status.toUpperCase() === st);
  }
  if (filters?.source) {
    const s = filters.source.trim().toLowerCase();
    list = list.filter((b) => b.route.origin.name.toLowerCase().includes(s));
  }
  if (filters?.destination) {
    const d = filters.destination.trim().toLowerCase();
    list = list.filter((b) => b.route.destination.name.toLowerCase().includes(d));
  }
  return list;
}
