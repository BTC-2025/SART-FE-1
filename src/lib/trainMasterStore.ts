import fs from 'fs';
import path from 'path';
import {
  ALL_CHENNAI_BANGALORE_TRAINS,
  EXPANDED_CORRIDOR_TRAINS,
  INITIAL_TRAINS,
  TrainItem,
} from '@/components/trainData';
import {
  getAllIndiaTrainRoute,
  getAllIndiaTrainTrackPath,
  getExactStationCoordsByCode,
  searchAllIndiaTrains,
} from './allIndiaRailwaysLoader';

export interface StateRecord {
  _id: string;
  name: string;
  zoneCodes: string[];
}

export interface StationRecord {
  code: string;
  name: string;
  stateCode: string;
  stateName: string;
  zone: string;
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  platforms: number;
}

export interface TrainMasterRecord {
  trainNumber: string;
  trainName: string;
  type: string;
  sourceStation: string;
  destinationStation: string;
  runningDays: string[];
}

export interface TrainRouteStopRecord {
  trainNumber: string;
  stopOrder: number;
  stationCode: string;
  stationName: string;
  stateCode: string;
  arrivalTime: string;
  departureTime: string;
  haltMinutes: number;
  distanceKm: number;
  day: number;
  lat?: number;
  lng?: number;
}

export interface CellTowerRecord {
  towerKey: string;
  lat: number;
  lng: number;
  nearestStationCode: string;
  stateCode: string;
}

export interface TrainLiveState {
  trainNumber: string;
  currentStationCode: string;
  currentStationName: string;
  currentStopOrder: number;
  nextStationCode: string;
  nextStationName: string;
  delayMinutes: number;
  statusLabel: 'On Time' | 'Delayed' | 'Diverted route';
  source: 'NTES' | 'CROWDSOURCED' | 'SCHEDULE';
  updatedAt: number;
  telemetryCount: number;
  isBetweenStations?: boolean;
  segmentProgress?: number;
  liveLat?: number;
  liveLng?: number;
  etaNextMins?: number;
  statusHeadline?: string;
}

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const TELEMETRY_FILE = path.join(DATA_DIR, 'train-live-telemetry.json');
const GEOCODE_CACHE_FILE = path.join(DATA_DIR, 'station-geocode-cache.json');

export const ALL_INDIAN_STATES: StateRecord[] = [
  { _id: 'AP', name: 'Andhra Pradesh', zoneCodes: ['SCR', 'ECoR'] },
  { _id: 'AR', name: 'Arunachal Pradesh', zoneCodes: ['NFR'] },
  { _id: 'AS', name: 'Assam', zoneCodes: ['NFR'] },
  { _id: 'BR', name: 'Bihar', zoneCodes: ['ECR', 'ER'] },
  { _id: 'CG', name: 'Chhattisgarh', zoneCodes: ['SECR', 'ECoR'] },
  { _id: 'GA', name: 'Goa', zoneCodes: ['KR', 'SWR'] },
  { _id: 'GJ', name: 'Gujarat', zoneCodes: ['WR'] },
  { _id: 'HR', name: 'Haryana', zoneCodes: ['NR', 'NWR'] },
  { _id: 'HP', name: 'Himachal Pradesh', zoneCodes: ['NR'] },
  { _id: 'JH', name: 'Jharkhand', zoneCodes: ['ECR', 'SER'] },
  { _id: 'KA', name: 'Karnataka', zoneCodes: ['SWR', 'KR', 'SR'] },
  { _id: 'KL', name: 'Kerala', zoneCodes: ['SR'] },
  { _id: 'MP', name: 'Madhya Pradesh', zoneCodes: ['WCR', 'CR', 'WR'] },
  { _id: 'MH', name: 'Maharashtra', zoneCodes: ['CR', 'WR', 'SCR'] },
  { _id: 'MN', name: 'Manipur', zoneCodes: ['NFR'] },
  { _id: 'ML', name: 'Meghalaya', zoneCodes: ['NFR'] },
  { _id: 'MZ', name: 'Mizoram', zoneCodes: ['NFR'] },
  { _id: 'NL', name: 'Nagaland', zoneCodes: ['NFR'] },
  { _id: 'OD', name: 'Odisha', zoneCodes: ['ECoR', 'SER'] },
  { _id: 'PB', name: 'Punjab', zoneCodes: ['NR'] },
  { _id: 'RJ', name: 'Rajasthan', zoneCodes: ['NWR', 'WCR'] },
  { _id: 'SK', name: 'Sikkim', zoneCodes: ['NFR'] },
  { _id: 'TN', name: 'Tamil Nadu', zoneCodes: ['SR', 'SWR'] },
  { _id: 'TS', name: 'Telangana', zoneCodes: ['SCR'] },
  { _id: 'TR', name: 'Tripura', zoneCodes: ['NFR'] },
  { _id: 'UP', name: 'Uttar Pradesh', zoneCodes: ['NR', 'NCR', 'NER'] },
  { _id: 'UK', name: 'Uttarakhand', zoneCodes: ['NR', 'NER'] },
  { _id: 'WB', name: 'West Bengal', zoneCodes: ['ER', 'SER', 'NFR'] },
  { _id: 'AN', name: 'Andaman and Nicobar Islands', zoneCodes: [] },
  { _id: 'CH', name: 'Chandigarh', zoneCodes: ['NR'] },
  { _id: 'DN', name: 'Dadra and Nagar Haveli and Daman and Diu', zoneCodes: ['WR'] },
  { _id: 'DL', name: 'Delhi', zoneCodes: ['NR'] },
  { _id: 'JK', name: 'Jammu and Kashmir', zoneCodes: ['NR'] },
  { _id: 'LA', name: 'Ladakh', zoneCodes: ['NR'] },
  { _id: 'LD', name: 'Lakshadweep', zoneCodes: [] },
  { _id: 'PY', name: 'Puducherry', zoneCodes: ['SR'] },
];

// Zero hardcoded default stations, trains, routes, or cell towers.
export const ALL_STATIONS: StationRecord[] = [];
export const ALL_TRAINS: TrainMasterRecord[] = [];
export const ALL_TRAIN_ROUTES: TrainRouteStopRecord[] = [];
export const CELL_TOWERS: CellTowerRecord[] = [];

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJsonSafe<T>(file: string, fallback: T): T {
  try {
    ensureDataDir();
    if (!fs.existsSync(file)) return fallback;
    return (JSON.parse(fs.readFileSync(file, 'utf8')) as T) || fallback;
  } catch {
    return fallback;
  }
}

function writeJsonSafe(file: string, data: unknown) {
  ensureDataDir();
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

function readTelemetryMap(): Record<string, TrainLiveState> {
  return readJsonSafe<Record<string, TrainLiveState>>(TELEMETRY_FILE, {});
}

function writeTelemetryMap(map: Record<string, TrainLiveState>) {
  writeJsonSafe(TELEMETRY_FILE, map);
}

function parseHhMmToMinutes(timeStr: string): number {
  const cleaned = String(timeStr || '').trim().toUpperCase();
  const m = cleaned.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/);
  if (!m) return -1;
  let hours = Number(m[1]);
  const mins = Number(m[2]);
  const meridiem = m[3];
  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return hours * 60 + mins;
}

const STATION_COORDS_GAZETTEER: Record<string, { lat: number; lng: number }> = {
  MAS: { lat: 13.0827, lng: 80.2707 },
  MS: { lat: 13.0777, lng: 80.2610 },
  MSB: { lat: 13.0928, lng: 80.2925 },
  BZA: { lat: 16.5186, lng: 80.6199 },
  TEL: { lat: 16.2442, lng: 80.6400 },
  OGL: { lat: 15.4979, lng: 80.0499 },
  NLR: { lat: 14.4426, lng: 79.9865 },
  GDR: { lat: 14.1487, lng: 79.8458 },
  PER: { lat: 13.1086, lng: 80.2442 },
  AVD: { lat: 13.1143, lng: 80.0970 },
  TIR: { lat: 13.1436, lng: 79.9089 },
  TBM: { lat: 12.9258, lng: 80.1167 },
  CGL: { lat: 12.6921, lng: 79.9765 },
  AJJ: { lat: 13.0846, lng: 79.6716 },
  SHU: { lat: 13.1137, lng: 79.4201 },
  WJR: { lat: 12.9427, lng: 79.3547 },
  KPD: { lat: 12.9718, lng: 79.1381 },
  AB: { lat: 12.7905, lng: 78.7166 },
  VN: { lat: 12.6825, lng: 78.6177 },
  JTJ: { lat: 12.5697, lng: 78.5734 },
  MAP: { lat: 12.1180, lng: 78.3845 },
  BQI: { lat: 11.9936, lng: 78.2481 },
  KPN: { lat: 12.7495, lng: 78.3422 },
  BWT: { lat: 12.9912, lng: 78.1811 },
  MLM: { lat: 13.0038, lng: 77.9395 },
  WFD: { lat: 12.9964, lng: 77.7614 },
  KJM: { lat: 12.9999, lng: 77.6746 },
  BNC: { lat: 12.9916, lng: 77.5980 },
  SBC: { lat: 12.9781, lng: 77.5680 },
  YPR: { lat: 13.0238, lng: 77.5504 },
  MYS: { lat: 12.3143, lng: 76.6448 },
  SA: { lat: 11.6694, lng: 78.1118 },
  SGE: { lat: 11.4776, lng: 77.8732 },
  ED: { lat: 11.3282, lng: 77.7274 },
  TUP: { lat: 11.1085, lng: 77.3411 },
  CBF: { lat: 11.0195, lng: 76.9606 },
  CBE: { lat: 10.9974, lng: 76.9661 },
  VM: { lat: 11.9401, lng: 79.4861 },
  VRI: { lat: 11.5194, lng: 79.3227 },
  ALU: { lat: 11.1401, lng: 79.0762 },
  TPJ: { lat: 10.7955, lng: 78.6856 },
  DG: { lat: 10.3624, lng: 77.9803 },
  MDU: { lat: 9.9195, lng: 78.1132 },
  VPT: { lat: 9.5851, lng: 77.9579 },
  TEN: { lat: 8.7291, lng: 77.7118 },
  NCJ: { lat: 8.1705, lng: 77.4419 },
  CAPE: { lat: 8.0844, lng: 77.5484 },
  KMU: { lat: 10.9554, lng: 79.3834 },
  TJ: { lat: 10.7796, lng: 79.1378 },
  CHZ: { lat: 17.4561, lng: 78.6095 },
  BZA: { lat: 16.5186, lng: 80.6200 },
  GDR: { lat: 14.1487, lng: 79.8504 },
  VKI: { lat: 13.9585, lng: 79.5833 },
  KHT: { lat: 13.7498, lng: 79.6996 },
  RU: { lat: 13.6354, lng: 79.5122 },
  TPTY: { lat: 13.6288, lng: 79.4192 },
  CTO: { lat: 13.2172, lng: 79.1003 },
  LKO: { lat: 26.8318, lng: 80.9200 },
  SC: { lat: 17.4344, lng: 78.5015 },
  HYB: { lat: 17.3924, lng: 78.4673 },
  NDLS: { lat: 28.6419, lng: 77.2195 },
  CSMT: { lat: 18.9398, lng: 72.8355 },
  PUNE: { lat: 18.5289, lng: 73.8745 },
  NGP: { lat: 21.1517, lng: 79.0882 },
  HWH: { lat: 22.5839, lng: 88.3426 },
  ERS: { lat: 9.9693, lng: 76.2909 },
  ADI: { lat: 23.0265, lng: 72.6012 },
  WL: { lat: 17.9689, lng: 79.6079 },
  // Approximate; replace with the official station master.

};

interface LookupTrainDef {
  number: string;
  name: string;
  trainType: string;
  departureStationCode: string;
  departureStation: string;
  arrivalStationCode: string;
  arrivalStation: string;
  runningDays: string;
  stops: { code: string; station: string; arr: string; dep: string; halt: string; distance: string }[];
}

const TRAIN_LOOKUP_INDEX: LookupTrainDef[] = [
  {
    number: '12675',
    name: 'Kovai Superfast Express',
    trainType: 'SF',
    departureStationCode: 'MAS',
    departureStation: 'MGR Chennai Central',
    arrivalStationCode: 'CBE',
    arrivalStation: 'Coimbatore Junction',
    runningDays: 'M T W T F S S',
    stops: [
      { code: 'MAS', station: 'MGR Chennai Central', arr: '--', dep: '06:10', halt: '0', distance: '0 km' },
      { code: 'PER', station: 'Perambur', arr: '06:18', dep: '06:20', halt: '2', distance: '6 km' },
      { code: 'AJJ', station: 'Arakkonam Junction', arr: '07:03', dep: '07:05', halt: '2', distance: '69 km' },
      { code: 'SHU', station: 'Sholinghur', arr: '07:19', dep: '07:20', halt: '1', distance: '91 km' },
      { code: 'WJR', station: 'Walajah Road Junction', arr: '07:32', dep: '07:33', halt: '1', distance: '105 km' },
      { code: 'KPD', station: 'Katpadi Junction', arr: '07:53', dep: '07:55', halt: '2', distance: '130 km' },
      { code: 'AB', station: 'Ambur', arr: '08:33', dep: '08:35', halt: '2', distance: '182 km' },
      { code: 'VN', station: 'Vaniyambadi', arr: '08:48', dep: '08:50', halt: '2', distance: '198 km' },
      { code: 'JTJ', station: 'Jolarpettai Junction', arr: '09:08', dep: '09:10', halt: '2', distance: '214 km' },
      { code: 'MAP', station: 'Morappur', arr: '09:54', dep: '09:55', halt: '1', distance: '269 km' },
      { code: 'SA', station: 'Salem Junction', arr: '10:52', dep: '10:55', halt: '3', distance: '334 km' },
      { code: 'ED', station: 'Erode Junction', arr: '11:50', dep: '11:55', halt: '5', distance: '396 km' },
      { code: 'TUP', station: 'Tiruppur', arr: '12:38', dep: '12:40', halt: '2', distance: '446 km' },
      { code: 'CBF', station: 'Coimbatore North', arr: '13:33', dep: '13:35', halt: '2', distance: '493 km' },
      { code: 'CBE', station: 'Coimbatore Junction', arr: '14:00', dep: '--', halt: '0', distance: '497 km' },
    ],
  },
  {
    number: '12673',
    name: 'Cheran Superfast Express',
    trainType: 'SF',
    departureStationCode: 'MAS',
    departureStation: 'MGR Chennai Central',
    arrivalStationCode: 'CBE',
    arrivalStation: 'Coimbatore Junction',
    runningDays: 'M T W T F S S',
    stops: [
      { code: 'MAS', station: 'MGR Chennai Central', arr: '--', dep: '22:00', halt: '0', distance: '0 km' },
      { code: 'AJJ', station: 'Arakkonam Junction', arr: '22:58', dep: '23:00', halt: '2', distance: '69 km' },
      { code: 'KPD', station: 'Katpadi Junction', arr: '23:48', dep: '23:50', halt: '2', distance: '130 km' },
      { code: 'JTJ', station: 'Jolarpettai Junction', arr: '01:03', dep: '01:05', halt: '2', distance: '214 km' },
      { code: 'SA', station: 'Salem Junction', arr: '02:32', dep: '02:35', halt: '3', distance: '334 km' },
      { code: 'SGE', station: 'Sankari Durg', arr: '03:05', dep: '03:06', halt: '1', distance: '374 km' },
      { code: 'ED', station: 'Erode Junction', arr: '03:35', dep: '03:40', halt: '5', distance: '396 km' },
      { code: 'TUP', station: 'Tiruppur', arr: '04:23', dep: '04:25', halt: '2', distance: '446 km' },
      { code: 'CBE', station: 'Coimbatore Junction', arr: '05:30', dep: '--', halt: '0', distance: '497 km' },
    ],
  },
  {
    number: '20608',
    name: 'MGR Chennai Central Vande Bharat Express',
    trainType: 'VB',
    departureStationCode: 'MYS',
    departureStation: 'Mysuru Junction',
    arrivalStationCode: 'MAS',
    arrivalStation: 'MGR Chennai Central',
    runningDays: 'M T W T F S',
    stops: [
      { code: 'MYS', station: 'Mysuru Junction', arr: '--', dep: '07:20', halt: '0', distance: '0 km' },
      { code: 'SBC', station: 'KSR Bengaluru City Junction', arr: '09:05', dep: '09:10', halt: '5', distance: '138 km' },
      { code: 'KJM', station: 'Krishnarajapuram', arr: '09:24', dep: '09:25', halt: '1', distance: '152 km' },
      { code: 'KPD', station: 'Katpadi Junction', arr: '10:30', dep: '10:31', halt: '1', distance: '370 km' },
      { code: 'MAS', station: 'MGR Chennai Central', arr: '12:08', dep: '--', halt: '0', distance: '500 km' },
    ],
  },
  {
    number: '12637',
    name: 'Pandian Superfast Express',
    trainType: 'SF',
    departureStationCode: 'MS',
    departureStation: 'Chennai Egmore',
    arrivalStationCode: 'MDU',
    arrivalStation: 'Madurai Junction',
    runningDays: 'M T W T F S S',
    stops: [
      { code: 'MS', station: 'Chennai Egmore', arr: '--', dep: '21:40', halt: '0', distance: '0 km' },
      { code: 'TBM', station: 'Tambaram', arr: '22:08', dep: '22:10', halt: '2', distance: '25 km' },
      { code: 'CGL', station: 'Chengalpattu Junction', arr: '22:38', dep: '22:40', halt: '2', distance: '56 km' },
      { code: 'VM', station: 'Villupuram Junction', arr: '00:05', dep: '00:10', halt: '5', distance: '159 km' },
      { code: 'VRI', station: 'Vriddhachalam Junction', arr: '00:53', dep: '00:55', halt: '2', distance: '214 km' },
      { code: 'TPJ', station: 'Tiruchchirappalli Junction', arr: '02:45', dep: '02:50', halt: '5', distance: '336 km' },
      { code: 'DG', station: 'Dindigul Junction', arr: '04:08', dep: '04:10', halt: '2', distance: '430 km' },
      { code: 'MDU', station: 'Madurai Junction', arr: '05:20', dep: '--', halt: '0', distance: '492 km' },
    ],
  },
  {
    number: '12635',
    name: 'Vaigai Superfast Express',
    trainType: 'SF',
    departureStationCode: 'MS',
    departureStation: 'Chennai Egmore',
    arrivalStationCode: 'MDU',
    arrivalStation: 'Madurai Junction',
    runningDays: 'M T W T F S S',
    stops: [
      { code: 'MS', station: 'Chennai Egmore', arr: '--', dep: '13:50', halt: '0', distance: '0 km' },
      { code: 'TBM', station: 'Tambaram', arr: '14:18', dep: '14:20', halt: '2', distance: '25 km' },
      { code: 'CGL', station: 'Chengalpattu Junction', arr: '14:48', dep: '14:50', halt: '2', distance: '56 km' },
      { code: 'VM', station: 'Villupuram Junction', arr: '16:05', dep: '16:10', halt: '5', distance: '159 km' },
      { code: 'ALU', station: 'Ariyalur', arr: '17:28', dep: '17:30', halt: '2', distance: '268 km' },
      { code: 'TPJ', station: 'Tiruchchirappalli Junction', arr: '18:35', dep: '18:40', halt: '5', distance: '336 km' },
      { code: 'DG', station: 'Dindigul Junction', arr: '19:53', dep: '19:55', halt: '2', distance: '430 km' },
      { code: 'MDU', station: 'Madurai Junction', arr: '21:15', dep: '--', halt: '0', distance: '492 km' },
    ],
  },
  {
    number: '12633',
    name: 'Kanniyakumari Superfast Express',
    trainType: 'SF',
    departureStationCode: 'MS',
    departureStation: 'Chennai Egmore',
    arrivalStationCode: 'CAPE',
    arrivalStation: 'Kanniyakumari',
    runningDays: 'M T W T F S S',
    stops: [
      { code: 'MS', station: 'Chennai Egmore', arr: '--', dep: '17:15', halt: '0', distance: '0 km' },
      { code: 'TBM', station: 'Tambaram', arr: '17:43', dep: '17:45', halt: '2', distance: '25 km' },
      { code: 'VM', station: 'Villupuram Junction', arr: '19:35', dep: '19:40', halt: '5', distance: '159 km' },
      { code: 'TPJ', station: 'Tiruchchirappalli Junction', arr: '22:05', dep: '22:10', halt: '5', distance: '336 km' },
      { code: 'MDU', station: 'Madurai Junction', arr: '00:25', dep: '00:30', halt: '5', distance: '492 km' },
      { code: 'VPT', station: 'Virudhunagar Junction', arr: '01:13', dep: '01:15', halt: '2', distance: '535 km' },
      { code: 'TEN', station: 'Tirunelveli Junction', arr: '03:05', dep: '03:10', halt: '5', distance: '649 km' },
      { code: 'NCJ', station: 'Nagercoil Junction', arr: '04:35', dep: '04:40', halt: '5', distance: '722 km' },
      { code: 'CAPE', station: 'Kanniyakumari', arr: '05:15', dep: '--', halt: '0', distance: '738 km' },
    ],
  },
  {
    number: '16177',
    name: 'Rockfort Express',
    trainType: 'EXP',
    departureStationCode: 'MS',
    departureStation: 'Chennai Egmore',
    arrivalStationCode: 'TPJ',
    arrivalStation: 'Tiruchchirappalli Junction',
    runningDays: 'M T W T F S S',
    stops: [
      { code: 'MS', station: 'Chennai Egmore', arr: '--', dep: '23:25', halt: '0', distance: '0 km' },
      { code: 'TBM', station: 'Tambaram', arr: '23:53', dep: '23:55', halt: '2', distance: '25 km' },
      { code: 'VM', station: 'Villupuram Junction', arr: '02:05', dep: '02:10', halt: '5', distance: '159 km' },
      { code: 'KMU', station: 'Kumbakonam', arr: '04:28', dep: '04:30', halt: '2', distance: '312 km' },
      { code: 'TJ', station: 'Thanjavur Junction', arr: '05:15', dep: '05:20', halt: '5', distance: '351 km' },
      { code: 'TPJ', station: 'Tiruchchirappalli Junction', arr: '06:35', dep: '--', halt: '0', distance: '401 km' },
    ],
  },
  {
    number: '17077',
    name: 'Charlapalli - Tiruchchirappalli Special',
    trainType: 'EXP',
    departureStationCode: 'CHZ',
    departureStation: 'Charlapalli',
    arrivalStationCode: 'TPJ',
    arrivalStation: 'Tiruchchirappalli Junction',
    runningDays: 'M W F S',
    stops: [
      { code: 'CHZ', station: 'Charlapalli', arr: '--', dep: '18:30', halt: '0', distance: '0 km' },
      { code: 'BZA', station: 'Vijayawada Junction', arr: '23:10', dep: '23:20', halt: '10', distance: '338 km' },
      { code: 'GDR', station: 'Gudur Junction', arr: '03:15', dep: '03:20', halt: '5', distance: '632 km' },
      { code: 'VKI', station: 'Venkatagiri', arr: '03:54', dep: '03:55', halt: '1', distance: '669 km' },
      { code: 'KHT', station: 'Srikalahasti', arr: '04:18', dep: '04:20', halt: '2', distance: '693 km' },
      { code: 'RU', station: 'Renigunta Junction', arr: '04:45', dep: '04:50', halt: '5', distance: '716 km' },
      { code: 'TPTY', station: 'Tirupati', arr: '05:05', dep: '05:10', halt: '5', distance: '726 km' },
      { code: 'CTO', station: 'Chittoor', arr: '06:08', dep: '06:10', halt: '2', distance: '798 km' },
      { code: 'KPD', station: 'Katpadi Junction', arr: '06:50', dep: '07:00', halt: '10', distance: '831 km' },
      { code: 'TPJ', station: 'Tiruchchirappalli Junction', arr: '11:45', dep: '--', halt: '0', distance: '1124 km' },
    ],
  },
  {
    number: '12711',
    name: 'Pinakini Superfast Express',
    trainType: 'SF',
    departureStationCode: 'BZA',
    departureStation: 'Vijayawada Junction',
    arrivalStationCode: 'MAS',
    arrivalStation: 'MGR Chennai Central',
    runningDays: 'M T W T F S S',
    stops: [
      { code: 'BZA', station: 'Vijayawada Junction', arr: '--', dep: '06:00', halt: '0', distance: '0 km' },
      { code: 'TEL', station: 'Tenali Junction', arr: '06:28', dep: '06:30', halt: '2', distance: '32 km' },
      { code: 'OGL', station: 'Ongole', arr: '07:53', dep: '07:55', halt: '2', distance: '138 km' },
      { code: 'NLR', station: 'Nellore', arr: '09:18', dep: '09:20', halt: '2', distance: '255 km' },
      { code: 'GDR', station: 'Gudur Junction', arr: '10:03', dep: '10:05', halt: '2', distance: '293 km' },
      { code: 'MAS', station: 'MGR Chennai Central', arr: '13:00', dep: '--', halt: '0', distance: '431 km' },
    ],
  },
  {
    number: '22612',
    name: 'NJP MAS Express',
    trainType: 'SF',
    departureStationCode: 'BZA',
    departureStation: 'Vijayawada Junction',
    arrivalStationCode: 'MAS',
    arrivalStation: 'MGR Chennai Central',
    runningDays: '- - - - - - S',
    stops: [
      { code: 'BZA', station: 'Vijayawada Junction', arr: '--', dep: '07:25', halt: '0', distance: '0 km' },
      { code: 'TEL', station: 'Tenali Junction', arr: '07:53', dep: '07:55', halt: '2', distance: '32 km' },
      { code: 'OGL', station: 'Ongole', arr: '09:18', dep: '09:20', halt: '2', distance: '138 km' },
      { code: 'NLR', station: 'Nellore', arr: '10:53', dep: '10:55', halt: '2', distance: '255 km' },
      { code: 'GDR', station: 'Gudur Junction', arr: '11:33', dep: '11:35', halt: '2', distance: '293 km' },
      { code: 'MAS', station: 'MGR Chennai Central', arr: '14:55', dep: '--', halt: '0', distance: '431 km' },
    ],
  },
  {
    number: '15630',
    name: 'Nagaon Express',
    trainType: 'EXP',
    departureStationCode: 'BZA',
    departureStation: 'Vijayawada Junction',
    arrivalStationCode: 'MAS',
    arrivalStation: 'MGR Chennai Central',
    runningDays: '- - - - - - S',
    stops: [
      { code: 'BZA', station: 'Vijayawada Junction', arr: '--', dep: '12:25', halt: '0', distance: '0 km' },
      { code: 'TEL', station: 'Tenali Junction', arr: '12:58', dep: '13:00', halt: '2', distance: '32 km' },
      { code: 'OGL', station: 'Ongole', arr: '14:33', dep: '14:35', halt: '2', distance: '138 km' },
      { code: 'NLR', station: 'Nellore', arr: '16:13', dep: '16:15', halt: '2', distance: '255 km' },
      { code: 'GDR', station: 'Gudur Junction', arr: '16:58', dep: '17:00', halt: '2', distance: '293 km' },
      { code: 'MAS', station: 'MGR Chennai Central', arr: '20:50', dep: '--', halt: '0', distance: '431 km' },
    ],
  },
  {
    number: '06009',
    name: 'CAPE BNRS KTS Special',
    trainType: 'SPL',
    departureStationCode: 'BZA',
    departureStation: 'Vijayawada Junction',
    arrivalStationCode: 'MAS',
    arrivalStation: 'MGR Chennai Central',
    runningDays: '- T - - - - -',
    stops: [
      { code: 'BZA', station: 'Vijayawada Junction', arr: '--', dep: '09:20', halt: '0', distance: '0 km' },
      { code: 'TEL', station: 'Tenali Junction', arr: '09:53', dep: '09:55', halt: '2', distance: '32 km' },
      { code: 'OGL', station: 'Ongole', arr: '11:28', dep: '11:30', halt: '2', distance: '138 km' },
      { code: 'NLR', station: 'Nellore', arr: '13:13', dep: '13:15', halt: '2', distance: '255 km' },
      { code: 'GDR', station: 'Gudur Junction', arr: '14:03', dep: '14:05', halt: '2', distance: '293 km' },
      { code: 'MAS', station: 'MGR Chennai Central', arr: '18:00', dep: '--', halt: '0', distance: '431 km' },
    ],
  },
  {
    number: '12521',
    name: 'Rapti Sagar Exp',
    trainType: 'SF',
    departureStationCode: 'BZA',
    departureStation: 'Vijayawada Junction',
    arrivalStationCode: 'MAS',
    arrivalStation: 'MGR Chennai Central',
    runningDays: '- - W - - - -',
    stops: [
      { code: 'BZA', station: 'Vijayawada Junction', arr: '--', dep: '15:55', halt: '0', distance: '0 km' },
      { code: 'TEL', station: 'Tenali Junction', arr: '16:23', dep: '16:25', halt: '2', distance: '32 km' },
      { code: 'OGL', station: 'Ongole', arr: '17:48', dep: '17:50', halt: '2', distance: '138 km' },
      { code: 'NLR', station: 'Nellore', arr: '19:23', dep: '19:25', halt: '2', distance: '255 km' },
      { code: 'GDR', station: 'Gudur Junction', arr: '20:03', dep: '20:05', halt: '2', distance: '293 km' },
      { code: 'MAS', station: 'MGR Chennai Central', arr: '23:20', dep: '--', halt: '0', distance: '431 km' },
    ],
  },
  {
    number: '16794',
    name: 'Shraddha Sethu',
    trainType: 'EXP',
    departureStationCode: 'BZA',
    departureStation: 'Vijayawada Junction',
    arrivalStationCode: 'MS',
    arrivalStation: 'Chennai Egmore',
    runningDays: '- - - - F - -',
    stops: [
      { code: 'BZA', station: 'Vijayawada Junction', arr: '--', dep: '10:00', halt: '0', distance: '0 km' },
      { code: 'TEL', station: 'Tenali Junction', arr: '10:28', dep: '10:30', halt: '2', distance: '32 km' },
      { code: 'OGL', station: 'Ongole', arr: '11:48', dep: '11:50', halt: '2', distance: '138 km' },
      { code: 'NLR', station: 'Nellore', arr: '13:18', dep: '13:20', halt: '2', distance: '255 km' },
      { code: 'GDR', station: 'Gudur Junction', arr: '13:58', dep: '14:00', halt: '2', distance: '293 km' },
      { code: 'MS', station: 'Chennai Egmore', arr: '16:55', dep: '--', halt: '0', distance: '434 km' },
    ],
  },
  {
    number: '02841',
    name: 'SHM MSB Special',
    trainType: 'SPL',
    departureStationCode: 'BZA',
    departureStation: 'Vijayawada Junction',
    arrivalStationCode: 'MSB',
    arrivalStation: 'Chennai Beach',
    runningDays: '- - - - - S -',
    stops: [
      { code: 'BZA', station: 'Vijayawada Junction', arr: '--', dep: '08:00', halt: '0', distance: '0 km' },
      { code: 'TEL', station: 'Tenali Junction', arr: '08:33', dep: '08:35', halt: '2', distance: '32 km' },
      { code: 'OGL', station: 'Ongole', arr: '10:08', dep: '10:10', halt: '2', distance: '138 km' },
      { code: 'NLR', station: 'Nellore', arr: '11:53', dep: '11:55', halt: '2', distance: '255 km' },
      { code: 'GDR', station: 'Gudur Junction', arr: '12:43', dep: '12:45', halt: '2', distance: '293 km' },
      { code: 'MSB', station: 'Chennai Beach', arr: '16:40', dep: '--', halt: '0', distance: '435 km' },
    ],
  },
];

function getAllKnownTrainsCatalog(): (TrainItem | LookupTrainDef)[] {
  const merged: (TrainItem | LookupTrainDef)[] = [
    ...TRAIN_LOOKUP_INDEX,
    ...ALL_CHENNAI_BANGALORE_TRAINS,
    ...EXPANDED_CORRIDOR_TRAINS,
    ...INITIAL_TRAINS,
  ];
  const seen = new Set<string>();
  return merged.filter((t) => {
    if (!t?.number || seen.has(t.number)) return false;
    seen.add(t.number);
    return true;
  });
}

async function geocodeStationName(
  stationName: string,
  stationCode?: string
): Promise<{ lat: number; lng: number } | null> {
  const codeKey = String(stationCode || '').trim().toUpperCase();
  if (codeKey && STATION_COORDS_GAZETTEER[codeKey]) {
    return STATION_COORDS_GAZETTEER[codeKey];
  }

  const clean = stationName
    .replace(/\(.*?\)/g, '')
    .replace(/\bJn\b/gi, 'Junction')
    .replace(/\bCtl\b/gi, 'Central')
    .trim();
  if (!clean) return null;
  const cache = readJsonSafe<Record<string, { lat: number; lng: number }>>(GEOCODE_CACHE_FILE, {});
  const key = clean.toLowerCase();
  if (cache[key]) return cache[key];

  const googleKey =
    process.env.GOOGLE_MAPS_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';

  if (googleKey) {
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
        `${clean} railway station, India`
      )}&key=${encodeURIComponent(googleKey)}`;
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      const loc = data?.results?.[0]?.geometry?.location;
      if (loc && typeof loc.lat === 'number' && typeof loc.lng === 'number') {
        cache[key] = { lat: loc.lat, lng: loc.lng };
        writeJsonSafe(GEOCODE_CACHE_FILE, cache);
        return cache[key];
      }
    } catch {
      /* fallback to Nominatim */
    }
  }

  for (const query of [`${clean} railway station India`, `${clean}, India`]) {
    try {
      const nUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        query
      )}&countrycodes=in&limit=1`;
      const nRes = await fetch(nUrl, {
        headers: { 'User-Agent': 'SART-Transport-App/1.0' },
        cache: 'no-store',
      });
      if (nRes.ok) {
        const arr = await nRes.json();
        if (Array.isArray(arr) && arr[0]?.lat && arr[0]?.lon) {
          cache[key] = { lat: parseFloat(arr[0].lat), lng: parseFloat(arr[0].lon) };
          writeJsonSafe(GEOCODE_CACHE_FILE, cache);
          return cache[key];
        }
      }
    } catch {
      /* ignore */
    }
  }
  return null;
}

/** Places stations with unknown coordinates between their known neighbours. */
function fillMissingCoords<T extends { lat: number | null; lng: number | null }>(rawStops: T[]) {
  // Interpolate any missing intermediate station coordinates between known stops (never snap to Chennai)
  return rawStops.map((st, idx) => {
    if (st.lat !== null && st.lng !== null) {
      return { ...st, lat: st.lat, lng: st.lng };
    }
    let prevIdx = idx - 1;
    while (prevIdx >= 0 && rawStops[prevIdx].lat === null) prevIdx -= 1;
    let nextIdx = idx + 1;
    while (nextIdx < rawStops.length && rawStops[nextIdx].lat === null) nextIdx += 1;

    if (prevIdx >= 0 && nextIdx < rawStops.length) {
      const t = (idx - prevIdx) / (nextIdx - prevIdx);
      return {
        ...st,
        lat: rawStops[prevIdx].lat! + (rawStops[nextIdx].lat! - rawStops[prevIdx].lat!) * t,
        lng: rawStops[prevIdx].lng! + (rawStops[nextIdx].lng! - rawStops[prevIdx].lng!) * t,
      };
    }
    if (prevIdx >= 0) return { ...st, lat: rawStops[prevIdx].lat!, lng: rawStops[prevIdx].lng! };
    if (nextIdx < rawStops.length) return { ...st, lat: rawStops[nextIdx].lat!, lng: rawStops[nextIdx].lng! };
    return { ...st, lat: 20.5937, lng: 78.9629 };
  });
}

export function getStationByCode(_code: string): StationRecord | undefined {
  return undefined;
}

export function listStatesWithCounts() {
  return ALL_INDIAN_STATES.map((st) => ({
    ...st,
    stationCount: 0,
  }));
}

export function searchStations(_params: { state?: string; search?: string }) {
  return [];
}

export async function getTrainRouteWithCoordsAsync(trainNumber: string) {
  const num = String(trainNumber || '').trim();
  const match = getAllKnownTrainsCatalog().find((t) => t.number === num);
  if (!match) {
    const [res, trackPath] = await Promise.all([
      getAllIndiaTrainRoute(num),
      getAllIndiaTrainTrackPath(num),
    ]);
    return { ...res, trackPath };
  }

  const train: TrainMasterRecord = {
    trainNumber: match.number,
    trainName: match.name,
    type: match.trainType || 'EXP',
    sourceStation: match.departureStationCode,
    destinationStation: match.arrivalStationCode,
    runningDays: (match.runningDays || 'M T W T F S S').split(' '),
  };

  const rawStops = [];
  for (let idx = 0; idx < (match.stops || []).length; idx += 1) {
    const s = match.stops[idx];
    const exactRailwayCoords = await getExactStationCoordsByCode(s.code);
    const coords = exactRailwayCoords || (await geocodeStationName(s.station, s.code));
    rawStops.push({
      trainNumber: match.number,
      stopOrder: idx + 1,
      stationCode: s.code,
      stationName: s.station,
      stateCode: 'IN',
      arrivalTime: s.arr,
      departureTime: s.dep,
      haltMinutes: parseInt(s.halt, 10) || 2,
      distanceKm: parseInt(s.distance, 10) || idx * 65,
      day: 1,
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
    });
  }

  const stops = fillMissingCoords(rawStops);
  const trackPath = await getAllIndiaTrainTrackPath(num);

  return { train, stops, trackPath };
}

export function getTrainRouteWithCoords(trainNumber: string) {
  const num = String(trainNumber || '').trim();
  const match = getAllKnownTrainsCatalog().find((t) => t.number === num);
  if (!match) return { train: null, stops: [] };

  const cache = readJsonSafe<Record<string, { lat: number; lng: number }>>(GEOCODE_CACHE_FILE, {});
  const train: TrainMasterRecord = {
    trainNumber: match.number,
    trainName: match.name,
    type: match.trainType || 'EXP',
    sourceStation: match.departureStationCode,
    destinationStation: match.arrivalStationCode,
    runningDays: (match.runningDays || 'M T W T F S S').split(' '),
  };

  const rawStops = (match.stops || []).map((s, idx) => {
    const codeCoords = STATION_COORDS_GAZETTEER[String(s.code || '').trim().toUpperCase()];
    const clean = s.station
      .replace(/\(.*?\)/g, '')
      .replace(/\bJn\b/gi, 'Junction')
      .replace(/\bCtl\b/gi, 'Central')
      .trim()
      .toLowerCase();
    const coords = codeCoords || cache[clean];
    return {
      trainNumber: match.number,
      stopOrder: idx + 1,
      stationCode: s.code,
      stationName: s.station,
      stateCode: 'IN',
      arrivalTime: s.arr,
      departureTime: s.dep,
      haltMinutes: parseInt(s.halt, 10) || 2,
      distanceKm: parseInt(s.distance, 10) || idx * 65,
      day: 1,
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
    };
  });

  return { train, stops: fillMissingCoords(rawStops) };
}

export async function searchTrainsByQueryAsync(params: {
  q?: string;
  from?: string;
  to?: string;
  state?: string;
}) {
  const q = (params.q || '').trim().toLowerCase();
  const fromQ = (params.from || '').trim().toLowerCase();
  const toQ = (params.to || '').trim().toLowerCase();

  // Never return default data when nothing was searched
  if (!q && !fromQ && !toQ) {
    return [];
  }

  const matches = getAllKnownTrainsCatalog().filter((t) => {
    if (q) {
      const hit =
        t.number.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.departureStation.toLowerCase().includes(q) ||
        t.arrivalStation.toLowerCase().includes(q);
      if (!hit) return false;
    }
    if (fromQ || toQ) {
      const stops = t.stops || [];
      const fromIdx = fromQ
        ? stops.findIndex(
            (s) => s.code.toLowerCase() === fromQ || s.station.toLowerCase().includes(fromQ)
          )
        : 0;
      const toIdx = toQ
        ? stops.findIndex(
            (s) => s.code.toLowerCase() === toQ || s.station.toLowerCase().includes(toQ)
          )
        : stops.length - 1;
      if (fromQ && fromIdx === -1) return false;
      if (toQ && toIdx === -1) return false;
      if (fromQ && toQ && fromIdx >= toIdx) return false;
    }
    return true;
  });

  const allIndiaMatches = await searchAllIndiaTrains({ q, from: fromQ, to: toQ });
  const mergedNumbers = Array.from(
    new Set([
      ...matches.map((m) => m.number),
      ...allIndiaMatches.map((a) => String(a.properties.number)),
    ])
  ).slice(0, 12);

  const todayIdx = new Date().getDay(); // 0=SUN..6=SAT
  const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const todayCode = dayNames[todayIdx];
  // Positional index in 'M T W T F S S' (Mon=0..Sun=6)
  const monFirstIdx = todayIdx === 0 ? 6 : todayIdx - 1;

  const results = await Promise.all(
    mergedNumbers.map(async (trainNum) => {
      const { train, stops } = await getTrainRouteWithCoordsAsync(trainNum);
      if (!train) return null;
      const live = computeTrainLiveStatusFromStops(trainNum, stops);
      const daysArr = (train?.runningDays || []).map((d) => d.trim().toUpperCase());
      const runsToday =
        daysArr.length === 7
          ? daysArr[monFirstIdx] !== '-' && daysArr[monFirstIdx] !== 'N'
          : daysArr.includes(todayCode) || daysArr.length === 0;
      return {
        ...train,
        runsToday,
        todayCode,
        stopsCount: stops.length,
        stops,
        live,
      };
    })
  );

  return results.filter(Boolean);
}

export function searchTrainsBetweenStations(params: { from?: string; to?: string; state?: string }) {
  const fromQ = (params.from || '').trim().toLowerCase();
  const toQ = (params.to || '').trim().toLowerCase();
  if (!fromQ && !toQ) return [];

  return getAllKnownTrainsCatalog()
    .filter((t) => {
      const stops = t.stops || [];
      const fromIdx = fromQ
        ? stops.findIndex(
            (s) => s.code.toLowerCase() === fromQ || s.station.toLowerCase().includes(fromQ)
          )
        : 0;
      const toIdx = toQ
        ? stops.findIndex(
            (s) => s.code.toLowerCase() === toQ || s.station.toLowerCase().includes(toQ)
          )
        : stops.length - 1;
      if (fromQ && fromIdx === -1) return false;
      if (toQ && toIdx === -1) return false;
      if (fromQ && toQ && fromIdx >= toIdx) return false;
      return true;
    })
    .slice(0, 12)
    .map((m) => {
      const { train, stops } = getTrainRouteWithCoords(m.number);
      return {
        ...train!,
        stopsCount: stops.length,
        stops,
        live: getTrainLiveStatus(m.number),
      };
    });
}

export async function getTrainLiveStatusAsync(trainNumber: string): Promise<TrainLiveState> {
  const num = String(trainNumber || '').trim();
  const { stops } = await getTrainRouteWithCoordsAsync(num);
  return computeTrainLiveStatusFromStops(num, stops);
}

export function getTrainLiveStatus(trainNumber: string): TrainLiveState {
  const num = String(trainNumber || '').trim();
  const { stops } = getTrainRouteWithCoords(num);
  return computeTrainLiveStatusFromStops(num, stops);
}

function computeTrainLiveStatusFromStops(num: string, stops: any[]): TrainLiveState {
  const map = readTelemetryMap();
  const cachedTelemetry = map[num];
  if (cachedTelemetry && Date.now() - Number(cachedTelemetry.updatedAt || 0) < 5 * 60 * 1000) {
    return cachedTelemetry;
  }

  // Timetables are in Indian time, whatever zone the server runs in.
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  const nowMinutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();

  if (stops.length === 0) {
    return {
      trainNumber: num,
      currentStationCode: '',
      currentStationName: '',
      currentStopOrder: 1,
      nextStationCode: '',
      nextStationName: '',
      delayMinutes: 0,
      statusLabel: 'On Time',
      source: 'SCHEDULE',
      updatedAt: Date.now(),
      telemetryCount: 1,
    };
  }

  // Build unwrapped monotonic minutes across stops (handles overnight journeys)
  let dayOffset = 0;
  let prevM = -1;
  const stopTimes = stops.map((s) => {
    let arr = parseHhMmToMinutes(s.arrivalTime);
    let dep = parseHhMmToMinutes(s.departureTime);
    if (arr >= 0) {
      if (prevM >= 0 && arr + dayOffset < prevM) dayOffset += 1440;
      arr += dayOffset;
      prevM = arr;
    }
    if (dep >= 0) {
      if (prevM >= 0 && dep + dayOffset < prevM) dayOffset += 1440;
      dep += dayOffset;
      prevM = dep;
    }
    return { arr, dep };
  });

  const firstDep = stopTimes[0].dep >= 0 ? stopTimes[0].dep : stopTimes[0].arr;
  const lastArr = stopTimes[stops.length - 1].arr >= 0 ? stopTimes[stops.length - 1].arr : stopTimes[stops.length - 1].dep;

  // Match current clock into active journey window
  let effNow = nowMinutes;
  if (lastArr >= 1440 && effNow < firstDep - 120) {
    effNow += 1440;
  }

  let currentIdx = 0;
  let isBetweenStations = false;
  let segmentProgress = 0;
  let etaNextMins = 0;
  let statusHeadline = `At ${stops[0].stationName}`;

  if (effNow < firstDep) {
    currentIdx = 0;
    etaNextMins = firstDep - effNow;
    statusHeadline = `Starts at ${stops[0].stationName} at ${stops[0].departureTime}`;
  } else if (effNow >= lastArr) {
    currentIdx = stops.length - 1;
    statusHeadline = `Arrived at ${stops[currentIdx].stationName}`;
  } else {
    for (let i = 0; i < stops.length - 1; i += 1) {
      const depA = stopTimes[i].dep >= 0 ? stopTimes[i].dep : stopTimes[i].arr;
      const arrB = stopTimes[i + 1].arr >= 0 ? stopTimes[i + 1].arr : stopTimes[i + 1].dep;
      const depB = stopTimes[i + 1].dep >= 0 ? stopTimes[i + 1].dep : arrB;

      if (effNow >= depA && effNow < arrB) {
        currentIdx = i;
        isBetweenStations = true;
        const span = Math.max(1, arrB - depA);
        segmentProgress = Math.min(0.95, Math.max(0.05, (effNow - depA) / span));
        etaNextMins = Math.max(1, arrB - effNow);
        statusHeadline = `Traveling: ${stops[i].stationName} → ${stops[i + 1].stationName}`;
        break;
      }
      if (effNow >= arrB && effNow < depB) {
        currentIdx = i + 1;
        isBetweenStations = false;
        segmentProgress = 0;
        etaNextMins = Math.max(0, depB - effNow);
        statusHeadline = `At ${stops[i + 1].stationName} (Halting)`;
        break;
      }
    }
  }

  const current = stops[currentIdx] || stops[0];
  const next = isBetweenStations
    ? stops[Math.min(currentIdx + 1, stops.length - 1)]
    : stops[Math.min(currentIdx + 1, stops.length - 1)] || current;

  const liveLat =
    isBetweenStations && current && next
      ? current.lat + (next.lat - current.lat) * segmentProgress
      : current.lat;
  const liveLng =
    isBetweenStations && current && next
      ? current.lng + (next.lng - current.lng) * segmentProgress
      : current.lng;

  return {
    trainNumber: num,
    currentStationCode: current?.stationCode || '',
    currentStationName: current?.stationName || '',
    currentStopOrder: current?.stopOrder || 1,
    nextStationCode: next?.stationCode || '',
    nextStationName: next?.stationName || '',
    delayMinutes: 0,
    statusLabel: 'On Time',
    source: 'SCHEDULE',
    updatedAt: Date.now(),
    telemetryCount: 1,
    isBetweenStations,
    segmentProgress,
    liveLat,
    liveLng,
    etaNextMins,
    statusHeadline,
  };
}

export function recordTrainTelemetry(params: {
  trainNumber: string;
  towerKey?: string;
  estimatedStationCode?: string;
  stopOrder?: number;
  delayMinutes?: number;
}): { live: TrainLiveState; matchedTower: CellTowerRecord | null } {
  const num = String(params.trainNumber || '').trim();
  const { stops } = getTrainRouteWithCoords(num);
  const targetCode = (params.estimatedStationCode || '').trim().toUpperCase();

  let currentIdx = stops.findIndex(
    (s) =>
      (targetCode && s.stationCode === targetCode) ||
      (typeof params.stopOrder === 'number' && s.stopOrder === params.stopOrder)
  );
  if (currentIdx === -1) currentIdx = 0;

  const current = stops[currentIdx] || stops[0];
  const next = stops[Math.min(currentIdx + 1, Math.max(0, stops.length - 1))] || current;
  const prev = getTrainLiveStatus(num);
  const delay = typeof params.delayMinutes === 'number' ? params.delayMinutes : prev.delayMinutes;

  const updated: TrainLiveState = {
    trainNumber: num,
    currentStationCode: current?.stationCode || prev.currentStationCode,
    currentStationName: current?.stationName || prev.currentStationName,
    currentStopOrder: current?.stopOrder || prev.currentStopOrder,
    nextStationCode: next?.stationCode || prev.nextStationCode,
    nextStationName: next?.stationName || prev.nextStationName,
    delayMinutes: delay,
    statusLabel: delay >= 10 ? 'Delayed' : 'On Time',
    source: 'CROWDSOURCED',
    updatedAt: Date.now(),
    telemetryCount: (prev.telemetryCount || 0) + 1,
  };

  const map = readTelemetryMap();
  map[num] = updated;
  writeTelemetryMap(map);

  return { live: updated, matchedTower: null };
}

export function getStationLiveBoard(stationCode: string) {
  return { station: getStationByCode(stationCode) || null, trains: [] };
}

export function getOfflineSyncBundle(version = '2026.12') {
  return {
    version,
    generatedAt: new Date().toISOString(),
    counts: {
      states: ALL_INDIAN_STATES.length,
      stations: 0,
      trains: 0,
      routeStops: 0,
      cellTowers: 0,
    },
    states: ALL_INDIAN_STATES,
    stations: [],
    trains: [],
    trainRoutes: [],
    cellTowers: [],
  };
}
