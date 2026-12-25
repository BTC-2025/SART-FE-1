import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

export interface BerthSwapRequest {
  swapId: string;
  bookingId: string;
  pnr: string;
  userId: string;
  passengerName: string;
  mode: 'TRAIN' | 'BUS' | 'FLIGHT' | 'SHIP';
  vehicleNumber: string;
  vehicleName: string;
  travelDate: string;
  currentBerth: string;
  desiredBerth: string;
  notes?: string;
  status: 'OPEN' | 'SWAPPED' | 'CANCELLED';
  swappedWith?: {
    bookingId: string;
    passengerName: string;
    newBerth: string;
    swappedAt: string;
  };
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const SWAPS_FILE = path.join(DATA_DIR, 'berth-swaps.json');

function ensureFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(SWAPS_FILE)) fs.writeFileSync(SWAPS_FILE, '[]', 'utf8');
}

function readSwaps(): BerthSwapRequest[] {
  try {
    ensureFile();
    const raw = fs.readFileSync(SWAPS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSwaps(items: BerthSwapRequest[]) {
  ensureFile();
  fs.writeFileSync(SWAPS_FILE, JSON.stringify(items, null, 2), 'utf8');
}

export async function GET(req: NextRequest) {
  const vehicleNumber = (req.nextUrl.searchParams.get('vehicleNumber') || '').trim().toLowerCase();
  const travelDate = (req.nextUrl.searchParams.get('travelDate') || '').trim().toLowerCase();
  const mode = (req.nextUrl.searchParams.get('mode') || '').trim().toUpperCase();

  const all = readSwaps();
  const filtered = all.filter((s) => {
    if (mode && s.mode !== mode) return false;
    if (vehicleNumber && s.vehicleNumber.toLowerCase() !== vehicleNumber) return false;
    if (travelDate && s.travelDate && s.travelDate.toLowerCase() !== travelDate) return false;
    return s.status !== 'CANCELLED';
  });

  return NextResponse.json({
    success: true,
    swaps: filtered,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body.action || 'POST_REQUEST').toUpperCase();
    const all = readSwaps();

    if (action === 'POST_REQUEST') {
      const reqMode = String(body.mode || 'TRAIN').toUpperCase();
      const validMode: 'TRAIN' | 'BUS' | 'FLIGHT' | 'SHIP' =
        reqMode === 'BUS' || reqMode === 'FLIGHT' || reqMode === 'SHIP' ? reqMode : 'TRAIN';
      const swap: BerthSwapRequest = {
        swapId: `SWP-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`,
        bookingId: String(body.bookingId || ''),
        pnr: String(body.pnr || ''),
        userId: String(body.userId || 'guest'),
        passengerName: String(body.passengerName || 'Passenger'),
        mode: validMode,
        vehicleNumber: String(body.vehicleNumber || ''),
        vehicleName: String(body.vehicleName || ''),
        travelDate: String(body.travelDate || ''),
        currentBerth: String(body.currentBerth || 'C1 - 32 (Window)'),
        desiredBerth: String(body.desiredBerth || 'Lower Berth'),
        notes: String(body.notes || ''),
        status: 'OPEN',
        createdAt: new Date().toISOString(),
      };
      all.unshift(swap);
      writeSwaps(all);
      return NextResponse.json({ success: true, swap });
    }

    if (action === 'ACCEPT_SWAP') {
      const swapId = String(body.swapId || '');
      const idx = all.findIndex((s) => s.swapId === swapId && s.status === 'OPEN');
      if (idx === -1) {
        return NextResponse.json({ success: false, message: 'Swap request not found or already completed.' }, { status: 404 });
      }
      const target = all[idx];
      const accepterBerth = String(body.accepterCurrentBerth || 'C1 - 18');
      all[idx] = {
        ...target,
        status: 'SWAPPED',
        swappedWith: {
          bookingId: String(body.accepterBookingId || ''),
          passengerName: String(body.accepterName || 'Co-Passenger'),
          newBerth: accepterBerth,
          swappedAt: new Date().toISOString(),
        },
      };
      writeSwaps(all);
      return NextResponse.json({
        success: true,
        swap: all[idx],
        yourNewBerth: target.currentBerth,
      });
    }

    if (action === 'CANCEL_REQUEST') {
      const swapId = String(body.swapId || '');
      const idx = all.findIndex((s) => s.swapId === swapId);
      if (idx === -1) {
        return NextResponse.json({ success: false, message: 'Swap request not found.' }, { status: 404 });
      }
      all[idx] = { ...all[idx], status: 'CANCELLED' };
      writeSwaps(all);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, message: 'Invalid action' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, message: err instanceof Error ? err.message : 'Failed to process berth swap' },
      { status: 500 }
    );
  }
}
