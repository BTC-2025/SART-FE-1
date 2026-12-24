import fs from 'fs';
import path from 'path';

export type TourMode =
  | 'BIKE'
  | 'AUTO'
  | 'CAR'
  | 'BUS'
  | 'METRO'
  | 'TRAIN'
  | 'FLIGHT'
  | 'SHIP'
  | 'VISIT_STOP';

export type TourOverallStatus =
  | 'PLANNING'
  | 'PAYMENT_PENDING'
  | 'CONFIRMED'
  | 'PARTIAL_CONFIRM'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'EXPIRED'
  | 'CANCELLED';

export type TourPlanWindow = '1_WEEK' | '1_MONTH';

export interface TourLegRecord {
  id: string;
  legOrder: number;
  dayNumber: number;
  mode: TourMode;
  fromName: string;
  toName: string;
  startTime: string;
  reachTime: string;
  fare: number;
  bufferMinutes: number;
  bookingStatus: 'PLANNED' | 'HELD' | 'CONFIRMED' | 'CANCELLED';
  bookingRef?: string;
}

export interface TourRecord {
  tourBookingId: string;
  shareToken: string;
  userId: string;
  tourTitle: string;
  planWindow: TourPlanWindow;
  startDate: string;
  endDate: string;
  legs: TourLegRecord[];
  totalFare: number;
  totalPaid: number;
  partialRefundAmount: number;
  overallStatus: TourOverallStatus;
  paymentOrderId?: string;
  paymentRefId?: string;
  holdExpiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const TOURS_FILE = path.join(DATA_DIR, 'tours.json');

function readTours(): TourRecord[] {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(TOURS_FILE)) {
      fs.writeFileSync(TOURS_FILE, JSON.stringify([], null, 2), 'utf8');
      return [];
    }
    const parsed = JSON.parse(fs.readFileSync(TOURS_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeTours(list: TourRecord[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(TOURS_FILE, JSON.stringify(list, null, 2), 'utf8');
  } catch {
    // ignore
  }
}

function computeEndDate(startDateStr: string, planWindow: TourPlanWindow): string {
  const base = startDateStr ? new Date(startDateStr) : new Date();
  const validBase = Number.isNaN(base.getTime()) ? new Date() : base;
  const days = planWindow === '1_MONTH' ? 30 : 7;
  const end = new Date(validBase.getTime() + days * 24 * 60 * 60 * 1000);
  return end.toISOString().slice(0, 10);
}

export function createTour(input: {
  userId: string;
  tourTitle?: string;
  planWindow?: TourPlanWindow;
  startDate?: string;
}): TourRecord {
  const list = readTours();
  const now = new Date();
  const planWindow: TourPlanWindow = input.planWindow === '1_MONTH' ? '1_MONTH' : '1_WEEK';
  const startDate = input.startDate || now.toISOString().slice(0, 10);
  const endDate = computeEndDate(startDate, planWindow);

  const tourBookingId = `TOUR-${now.getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
  const shareToken = `SHR_${Math.random().toString(36).slice(2, 10).toUpperCase()}`;

  const record: TourRecord = {
    tourBookingId,
    shareToken,
    userId: String(input.userId || 'guest-user'),
    tourTitle: String(input.tourTitle || (planWindow === '1_MONTH' ? '1-Month Full Tour Plan' : '1-Week Full Tour Plan')),
    planWindow,
    startDate,
    endDate,
    legs: [],
    totalFare: 0,
    totalPaid: 0,
    partialRefundAmount: 0,
    overallStatus: 'PLANNING',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  list.unshift(record);
  writeTours(list);
  return record;
}

export function getToursByUser(userId: string): TourRecord[] {
  return readTours().filter((t) => String(t.userId) === String(userId));
}

export function getTourById(tourBookingId: string): TourRecord | null {
  return readTours().find((t) => t.tourBookingId === tourBookingId) || null;
}

export function getTourByShareToken(shareToken: string): TourRecord | null {
  return readTours().find((t) => t.shareToken === shareToken || t.tourBookingId === shareToken) || null;
}

export function addTourLeg(
  tourBookingId: string,
  legInput: Omit<TourLegRecord, 'id' | 'legOrder' | 'bookingStatus'>
): TourRecord | null {
  const list = readTours();
  const idx = list.findIndex((t) => t.tourBookingId === tourBookingId);
  if (idx === -1) return null;

  const tour = list[idx];
  const leg: TourLegRecord = {
    ...legInput,
    id: `LEG-${Date.now()}-${Math.floor(10 + Math.random() * 90)}`,
    legOrder: tour.legs.length + 1,
    dayNumber: Math.max(1, Number(legInput.dayNumber || 1)),
    fare: legInput.mode === 'VISIT_STOP' ? 0 : Math.max(0, Number(legInput.fare || 0)),
    bookingStatus: 'PLANNED',
  };

  tour.legs.push(leg);
  tour.totalFare = tour.legs.reduce((sum, l) => sum + (l.mode === 'VISIT_STOP' ? 0 : l.fare), 0);
  tour.updatedAt = new Date().toISOString();
  list[idx] = tour;
  writeTours(list);
  return tour;
}

export function removeTourLeg(tourBookingId: string, legId: string): TourRecord | null {
  const list = readTours();
  const idx = list.findIndex((t) => t.tourBookingId === tourBookingId);
  if (idx === -1) return null;

  const tour = list[idx];
  tour.legs = tour.legs
    .filter((l) => l.id !== legId)
    .map((l, i) => ({ ...l, legOrder: i + 1 }));
  tour.totalFare = tour.legs.reduce((sum, l) => sum + (l.mode === 'VISIT_STOP' ? 0 : l.fare), 0);
  tour.updatedAt = new Date().toISOString();
  list[idx] = tour;
  writeTours(list);
  return tour;
}

export function initiateTourCheckout(tourBookingId: string): TourRecord | null {
  const list = readTours();
  const idx = list.findIndex((t) => t.tourBookingId === tourBookingId);
  if (idx === -1 || list[idx].legs.length === 0) return null;

  const tour = list[idx];
  const payable = tour.legs.filter((l) => l.mode !== 'VISIT_STOP' && l.bookingStatus === 'PLANNED');
  const totalFare = payable.reduce((sum, l) => sum + Number(l.fare || 0), 0);
  tour.legs = tour.legs.map((l) =>
    l.mode !== 'VISIT_STOP' && l.bookingStatus === 'PLANNED' ? { ...l, bookingStatus: 'HELD' } : l
  );
  tour.totalFare = totalFare;
  tour.overallStatus = 'PAYMENT_PENDING';
  tour.paymentOrderId = `ORD_TOUR_${Date.now()}`;
  tour.holdExpiresAt = new Date(Date.now() + 120 * 1000).toISOString();
  tour.updatedAt = new Date().toISOString();
  list[idx] = tour;
  writeTours(list);
  return tour;
}

export function confirmTourCheckout(
  tourBookingId: string,
  paymentRefId: string,
  paymentStatus: 'SUCCESS' | 'FAILED' = 'SUCCESS'
): TourRecord | null {
  const list = readTours();
  const idx = list.findIndex((t) => t.tourBookingId === tourBookingId);
  if (idx === -1) return null;

  const tour = list[idx];
  if (paymentStatus !== 'SUCCESS') {
    tour.legs = tour.legs.map((l) => (l.bookingStatus === 'HELD' ? { ...l, bookingStatus: 'PLANNED' } : l));
    tour.overallStatus = 'PLANNING';
    tour.updatedAt = new Date().toISOString();
    list[idx] = tour;
    writeTours(list);
    return tour;
  }

  tour.legs = tour.legs.map((l) => ({
    ...l,
    bookingStatus: 'CONFIRMED',
    bookingRef:
      l.bookingRef ||
      (l.mode === 'VISIT_STOP' ? 'STAY-STOP' : `${l.mode}-${Math.floor(100000 + Math.random() * 900000)}`),
  }));
  tour.totalPaid = tour.totalFare;
  tour.paymentRefId = paymentRefId || `PAY-${Date.now()}`;
  tour.overallStatus = 'CONFIRMED';
  tour.updatedAt = new Date().toISOString();
  list[idx] = tour;
  writeTours(list);
  return tour;
}
