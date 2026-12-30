import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { normalizeDate, validateSameVehicleSwap } from '@/lib/swapValidation';

export const dynamic = 'force-dynamic';

export type SwapMode = 'TRAIN' | 'BUS' | 'FLIGHT' | 'SHIP';
export type SwapStatus =
  | 'OPEN'
  | 'PENDING_REQUESTER_APPROVAL'
  | 'OTP_PENDING'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'EXPIRED';

export interface SwapParty {
  userId: string;
  bookingId: string;
  referenceId: string;
  coachOrDeck: string;
  seatNumber: string;
  berthType: string;
  passengerName: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  travelClass?: string;
  otpHash?: string | null;
  devOtp?: string | null;
  otpVerified?: boolean;
  otpAttempts?: number;
}

export interface BerthSwapRecord {
  swapId: string;
  mode: SwapMode;
  swapType?: 'SINGLE' | 'GROUP' | 'CROSS_COACH' | 'UPGRADE_SPLIT';
  swapScope?: 'SAME_COACH' | 'ADJACENT_COACH' | 'ANY_IN_CLASS';
  splitFeeAmount?: number;
  splitSettled?: boolean;
  vehicleId: string;
  vehicleName: string;
  journeyDate: string;
  travelClass: string;
  status: SwapStatus;
  desiredSeat: {
    coachOrDeck: string;
    seatNumber: string;
    berthType: string;
    note: string;
  };
  requester: SwapParty;
  acceptor: SwapParty | null;
  otpExpiresAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const SWAPS_FILE = path.join(DATA_DIR, 'berth-swaps.json');

function ensureFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(SWAPS_FILE)) fs.writeFileSync(SWAPS_FILE, '[]', 'utf8');
}

function readSwaps(): BerthSwapRecord[] {
  try {
    ensureFile();
    const raw = fs.readFileSync(SWAPS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSwaps(items: BerthSwapRecord[]) {
  ensureFile();
  fs.writeFileSync(SWAPS_FILE, JSON.stringify(items, null, 2), 'utf8');
}

function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
}

function sanitizeParty(party: SwapParty | null, hideReference = false): SwapParty | null {
  if (!party) return null;
  const copy = { ...party };
  delete copy.otpHash;
  delete copy.devOtp;
  if (hideReference) copy.referenceId = '';
  return copy;
}

function sanitizeSwap(s: BerthSwapRecord, hideRequesterRef = false, viewerUserId = '') {
  let myOtp: string | null = null;
  let myNewSeat: { coachOrDeck: string; seatNumber: string; berthType: string } | null = null;
  if (s.status === 'OTP_PENDING' && viewerUserId) {
    if (s.requester?.userId === viewerUserId) myOtp = s.requester.devOtp || null;
    else if (s.acceptor?.userId === viewerUserId) myOtp = s.acceptor.devOtp || null;
  }
  if (s.status === 'COMPLETED' && viewerUserId && s.acceptor) {
    if (s.requester?.userId === viewerUserId) {
      myNewSeat = {
        coachOrDeck: s.acceptor.coachOrDeck || '',
        seatNumber: s.acceptor.seatNumber || '',
        berthType: s.acceptor.berthType || '',
      };
    } else if (s.acceptor?.userId === viewerUserId) {
      myNewSeat = {
        coachOrDeck: s.requester.coachOrDeck || '',
        seatNumber: s.requester.seatNumber || '',
        berthType: s.requester.berthType || '',
      };
    }
  }
  return {
    ...s,
    myOtp,
    myNewSeat,
    requester: sanitizeParty(s.requester, hideRequesterRef),
    acceptor: sanitizeParty(s.acceptor, false),
  };
}

export async function GET(req: NextRequest) {
  const vehicleId = (req.nextUrl.searchParams.get('vehicleId') || req.nextUrl.searchParams.get('vehicleNumber') || '').trim();
  const journeyDateRaw = (req.nextUrl.searchParams.get('journeyDate') || req.nextUrl.searchParams.get('travelDate') || '').trim();
  const journeyDate = journeyDateRaw ? normalizeDate(journeyDateRaw) : '';
  const mode = (req.nextUrl.searchParams.get('mode') || '').trim().toUpperCase();
  const userId = (req.nextUrl.searchParams.get('userId') || '').trim();

  const isSuperAdmin = req.nextUrl.searchParams.get('all') === 'true' || String(req.headers.get('x-admin-role') || '').toUpperCase() === 'SUPER_ADMIN';

  const all = readSwaps().filter((s) => s && s.swapId && s.requester);
  if (isSuperAdmin && !vehicleId && !journeyDate && !userId) {
    const adminSwaps = all
      .filter((s) => !mode || s.mode === mode)
      .map((s) => ({
        ...s,
        requesterOtp: s.requester?.devOtp || null,
        acceptorOtp: s.acceptor?.devOtp || null,
        requester: sanitizeParty(s.requester, false),
        acceptor: sanitizeParty(s.acceptor, false),
      }));
    return NextResponse.json({ success: true, swaps: adminSwaps });
  }
  const matching = all.filter((s) => {
    if (s.status === 'EXPIRED' || s.status === 'REJECTED' || s.status === 'CANCELLED') return false;
    if (mode && s.mode !== mode) return false;
    const recVehicleId = String(
      s.vehicleId || (s as unknown as Record<string, unknown>).vehicleNumber || ''
    ).trim();
    if (vehicleId && recVehicleId.toLowerCase() !== vehicleId.toLowerCase()) return false;
    const recDate =
      s.journeyDate ||
      normalizeDate(String((s as unknown as Record<string, unknown>).travelDate || ''));
    if (journeyDate && recDate && recDate !== journeyDate) return false;
    return true;
  });

  const mySwaps = matching
    .filter((s) => !userId || s.requester?.userId === userId || s.acceptor?.userId === userId)
    .map((s) => sanitizeSwap(s, false, userId));

  const coPassengerOffers = matching
    .filter((s) => s.status === 'OPEN' && (!userId || s.requester?.userId !== userId))
    .map((s) => sanitizeSwap(s, true, userId));

  return NextResponse.json({
    success: true,
    mySwaps,
    coPassengerOffers,
    swaps: matching.map((s) => sanitizeSwap(s, false, userId)),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body.action || 'POST_REQUEST').toUpperCase();
    const all = readSwaps();

    if (action === 'POST_REQUEST') {
      const reqMode = String(body.mode || 'TRAIN').toUpperCase();
      if (!['TRAIN', 'BUS', 'FLIGHT', 'SHIP'].includes(reqMode)) {
        return NextResponse.json({ success: false, error: 'Swap is only supported for Train, Bus, Flight, and Ship.' }, { status: 400 });
      }
      const validMode = reqMode as SwapMode;
      const swapId = `SWP-${Math.floor(100000 + Math.random() * 900000)}-${Math.floor(100 + Math.random() * 900)}`;
      const journeyDate = normalizeDate(body.journeyDate || body.travelDate || new Date().toISOString());

      const swap: BerthSwapRecord = {
        swapId,
        mode: validMode,
        swapType: (['SINGLE', 'GROUP', 'CROSS_COACH', 'UPGRADE_SPLIT'].includes(String(body.swapType || '').toUpperCase())
          ? String(body.swapType).toUpperCase()
          : 'SINGLE') as BerthSwapRecord['swapType'],
        swapScope: (['SAME_COACH', 'ADJACENT_COACH', 'ANY_IN_CLASS'].includes(String(body.swapScope || '').toUpperCase())
          ? String(body.swapScope).toUpperCase()
          : 'SAME_COACH') as BerthSwapRecord['swapScope'],
        splitFeeAmount: Number(body.splitFeeAmount || 0),
        splitSettled: false,
        vehicleId: String(body.vehicleId || body.vehicleNumber || '').trim(),
        vehicleName: String(body.vehicleName || '').trim(),
        journeyDate,
        travelClass: String(body.travelClass || '').trim(),
        status: 'OPEN',
        desiredSeat: {
          coachOrDeck: String(body.desiredCoach || ''),
          seatNumber: String(body.desiredSeatNumber || ''),
          berthType: String(body.desiredBerth || 'Lower Berth (LB)'),
          note: String(body.note || body.notes || ''),
        },
        requester: {
          userId: String(body.userId || 'guest'),
          bookingId: String(body.bookingId || ''),
          referenceId: String(body.pnr || body.referenceId || body.bookingId || ''),
          coachOrDeck: String(body.coachOrDeck || ''),
          seatNumber: String(body.seatNumber || body.currentBerth || '32'),
          berthType: String(body.currentBerthType || body.currentBerth || 'Upper Berth'),
          passengerName: String(body.passengerName || 'Passenger'),
          age: Number(body.age || 28),
          gender: body.gender === 'Female' || body.gender === 'Other' ? body.gender : 'Male',
          travelClass: String(body.travelClass || ''),
          otpHash: null,
          otpVerified: false,
          otpAttempts: 0,
        },
        acceptor: null,
        otpExpiresAt: null,
        completedAt: null,
        createdAt: new Date().toISOString(),
      };

      all.unshift(swap);
      writeSwaps(all);
      return NextResponse.json({ success: true, swap: sanitizeSwap(swap, false) }, { status: 201 });
    }

    if (action === 'ACCEPT_OFFER' || action === 'ACCEPT_SWAP') {
      const swapId = String(body.swapId || '');
      const userId = String(body.userId || 'guest');
      const idx = all.findIndex((s) => s.swapId === swapId && s.status === 'OPEN');
      if (idx === -1) {
        return NextResponse.json({ success: false, error: 'Swap offer is no longer available.' }, { status: 404 });
      }
      const target = all[idx];
      if (target.requester.userId === userId) {
        return NextResponse.json({ success: false, error: 'You cannot accept your own swap request.' }, { status: 400 });
      }

      const check = validateSameVehicleSwap(
        {
          type: target.mode,
          code: target.vehicleId,
          date: target.journeyDate,
          travelClass: target.travelClass,
          gender: target.requester.gender,
        },
        {
          type: String(body.mode || target.mode),
          code: String(body.vehicleId || body.vehicleNumber || target.vehicleId),
          date: String(body.journeyDate || body.travelDate || target.journeyDate),
          travelClass: String(body.travelClass || target.travelClass || ''),
          gender: String(body.gender || 'Male'),
        }
      );
      if (!check.ok) {
        return NextResponse.json({ success: false, error: check.error }, { status: 400 });
      }

      all[idx] = {
        ...target,
        status: 'PENDING_REQUESTER_APPROVAL',
        acceptor: {
          userId,
          bookingId: String(body.acceptorBookingId || body.accepterBookingId || ''),
          referenceId: String(body.acceptorReferenceId || body.pnr || ''),
          coachOrDeck: String(body.acceptorCoach || ''),
          seatNumber: String(body.acceptorSeatNumber || body.accepterCurrentBerth || ''),
          berthType: String(body.acceptorBerthType || body.accepterCurrentBerth || 'Window Seat'),
          passengerName: String(body.acceptorName || body.accepterName || 'Co-Passenger'),
          age: Number(body.acceptorAge || 28),
          gender: body.acceptorGender === 'Female' || body.acceptorGender === 'Other' ? body.acceptorGender : 'Male',
          otpHash: null,
          otpVerified: false,
          otpAttempts: 0,
        },
      };
      writeSwaps(all);
      return NextResponse.json({ success: true, status: 'PENDING_REQUESTER_APPROVAL', swap: sanitizeSwap(all[idx], false) });
    }

    if (action === 'APPROVE') {
      const swapId = String(body.swapId || '');
      const userId = String(body.userId || '');
      const idx = all.findIndex((s) => s.swapId === swapId && s.status === 'PENDING_REQUESTER_APPROVAL');
      if (idx === -1) {
        return NextResponse.json({ success: false, error: 'Pending swap request not found.' }, { status: 404 });
      }
      const target = all[idx];
      if (userId && target.requester.userId !== userId) {
        return NextResponse.json({ success: false, error: 'Only the ticket owner can approve and generate OTPs.' }, { status: 403 });
      }
      if (!target.acceptor) {
        return NextResponse.json({ success: false, error: 'No co-passenger details found.' }, { status: 400 });
      }

      const otpA = String(crypto.randomInt(1000, 9999));
      const otpB = String(crypto.randomInt(1000, 9999));
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

      all[idx] = {
        ...target,
        status: 'OTP_PENDING',
        otpExpiresAt: expiresAt,
        requester: { ...target.requester, otpHash: hashOtp(otpA), devOtp: otpA, otpVerified: false, otpAttempts: 0 },
        acceptor: { ...target.acceptor, otpHash: hashOtp(otpB), devOtp: otpB, otpVerified: false, otpAttempts: 0 },
      };
      writeSwaps(all);
      return NextResponse.json({
        success: true,
        status: 'OTP_PENDING',
        otpExpiresAt: expiresAt,
        devOtp: userId === target.requester.userId ? otpA : otpB,
        swap: sanitizeSwap(all[idx], false, userId),
        message: 'Approval confirmed. Dual OTPs generated (valid 10 min).',
      });
    }

    if (action === 'VERIFY_OTP') {
      const swapId = String(body.swapId || '');
      const userId = String(body.userId || '');
      const otp = String(body.otp || '').trim();
      const idx = all.findIndex((s) => s.swapId === swapId && s.status === 'OTP_PENDING');
      if (idx === -1) {
        return NextResponse.json({ success: false, error: 'Active OTP swap not found.' }, { status: 404 });
      }
      const target = all[idx];
      if (target.otpExpiresAt && Date.now() > new Date(target.otpExpiresAt).getTime()) {
        all[idx] = { ...target, status: 'OPEN', acceptor: null, otpExpiresAt: null };
        writeSwaps(all);
        return NextResponse.json({ success: false, error: 'OTP expired. Swap request reopened.' }, { status: 410 });
      }

      const isRequester = target.requester.userId === userId;
      const isAcceptor = target.acceptor?.userId === userId;
      if (!isRequester && !isAcceptor) {
        return NextResponse.json({ success: false, error: 'Unauthorized for this swap.' }, { status: 403 });
      }

      const party = isRequester ? target.requester : target.acceptor!;
      if ((party.otpAttempts || 0) >= 3) {
        return NextResponse.json({ success: false, error: 'Too many wrong OTP attempts. Swap locked.' }, { status: 429 });
      }

      if (hashOtp(otp) !== party.otpHash) {
        party.otpAttempts = (party.otpAttempts || 0) + 1;
        writeSwaps(all);
        return NextResponse.json(
          { success: false, error: 'Invalid OTP', attemptsLeft: 3 - party.otpAttempts },
          { status: 400 }
        );
      }

      party.otpVerified = true;

      if (target.requester.otpVerified && target.acceptor?.otpVerified) {
        all[idx] = {
          ...target,
          status: 'COMPLETED',
          completedAt: new Date().toISOString(),
        };
        writeSwaps(all);
        const yourNewSeat = isRequester
          ? {
              coachOrDeck: target.acceptor.coachOrDeck || '',
              seatNumber: target.acceptor.seatNumber || '',
              berthType: target.acceptor.berthType || '',
            }
          : {
              coachOrDeck: target.requester.coachOrDeck || '',
              seatNumber: target.requester.seatNumber || '',
              berthType: target.requester.berthType || '',
            };
        const yourNewBerth = `${yourNewSeat.coachOrDeck ? yourNewSeat.coachOrDeck + ' - ' : ''}${yourNewSeat.seatNumber} (${yourNewSeat.berthType})`;
        return NextResponse.json({
          success: true,
          status: 'COMPLETED',
          yourNewBerth,
          yourNewSeat,
          swap: sanitizeSwap(all[idx], false, userId),
          message: `Both OTPs verified. Your new seat is ${yourNewBerth}!`,
        });
      }

      writeSwaps(all);
      return NextResponse.json({
        success: true,
        status: 'OTP_PENDING',
        swap: sanitizeSwap(all[idx], false),
        message: 'Your OTP is verified. Waiting for the other passenger.',
      });
    }

    if (action === 'REJECT') {
      const swapId = String(body.swapId || '');
      const userId = String(body.userId || '');
      const idx = all.findIndex((s) => s.swapId === swapId && s.status === 'PENDING_REQUESTER_APPROVAL');
      if (idx === -1 || (userId && all[idx].requester.userId !== userId)) {
        return NextResponse.json({ success: false, error: 'Cannot reject this swap.' }, { status: 403 });
      }
      all[idx] = { ...all[idx], status: 'OPEN', acceptor: null };
      writeSwaps(all);
      return NextResponse.json({ success: true, status: 'OPEN', message: 'Request rejected. Your offer is open again.' });
    }

    if (action === 'ADMIN_SEND_OTP') {
      const swapId = String(body.swapId || '');
      const idx = all.findIndex((s) => s.swapId === swapId);
      if (idx === -1) {
        return NextResponse.json({ success: false, error: 'Swap request not found.' }, { status: 404 });
      }
      const target = all[idx];
      if (!target.acceptor) {
        return NextResponse.json({ success: false, error: 'Waiting for Passenger B to accept before sending OTP.' }, { status: 400 });
      }
      const otpA = String(crypto.randomInt(100000, 999999));
      const otpB = String(crypto.randomInt(100000, 999999));
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

      all[idx] = {
        ...target,
        status: 'OTP_PENDING',
        otpExpiresAt: expiresAt,
        requester: { ...target.requester, otpHash: hashOtp(otpA), devOtp: otpA, otpVerified: false, otpAttempts: 0 },
        acceptor: { ...target.acceptor, otpHash: hashOtp(otpB), devOtp: otpB, otpVerified: false, otpAttempts: 0 },
      };
      writeSwaps(all);
      return NextResponse.json({
        success: true,
        status: 'OTP_PENDING',
        requesterOtp: otpA,
        acceptorOtp: otpB,
        message: `6-digit OTPs generated for ${target.requester.passengerName} (${otpA}) & ${target.acceptor.passengerName} (${otpB}).`,
      });
    }

    if (action === 'ADMIN_VERIFY_OTP') {
      const swapId = String(body.swapId || '');
      const otp = String(body.otp || '').trim();
      const idx = all.findIndex((s) => s.swapId === swapId);
      if (idx === -1) {
        return NextResponse.json({ success: false, error: 'Swap request not found.' }, { status: 404 });
      }
      const target = all[idx];
      if (!target.acceptor) {
        return NextResponse.json({ success: false, error: 'Both passengers must accept first.' }, { status: 400 });
      }
      const validA = target.requester.otpHash && hashOtp(otp) === target.requester.otpHash;
      const validB = target.acceptor.otpHash && hashOtp(otp) === target.acceptor.otpHash;
      if (!validA && !validB) {
        return NextResponse.json({ success: false, error: 'Invalid OTP. Enter either passenger OTP to complete verification.' }, { status: 400 });
      }
      all[idx] = {
        ...target,
        status: 'COMPLETED',
        splitSettled: true,
        completedAt: new Date().toISOString(),
        requester: { ...target.requester, otpVerified: true },
        acceptor: { ...target.acceptor, otpVerified: true },
      };
      writeSwaps(all);
      return NextResponse.json({
        success: true,
        status: 'COMPLETED',
        message: `Swap ${swapId} verified & completed! Seats swapped atomically.`,
      });
    }

    if (action === 'ADMIN_REJECT') {
      const swapId = String(body.swapId || '');
      const idx = all.findIndex((s) => s.swapId === swapId);
      if (idx === -1) {
        return NextResponse.json({ success: false, error: 'Swap request not found.' }, { status: 404 });
      }
      all[idx] = { ...all[idx], status: 'REJECTED' };
      writeSwaps(all);
      return NextResponse.json({ success: true, status: 'REJECTED', message: `Swap ${swapId} rejected.` });
    }

    if (action === 'CANCEL_REQUEST') {
      const swapId = String(body.swapId || '');
      const userId = String(body.userId || '');
      const filtered = all.filter((s) => !(s.swapId === swapId && (!userId || s.requester.userId === userId) && s.status === 'OPEN'));
      if (filtered.length === all.length) {
        return NextResponse.json({ success: false, error: 'Open swap request not found.' }, { status: 404 });
      }
      writeSwaps(filtered);
      return NextResponse.json({ success: true, deleted: true });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to process berth swap' },
      { status: 500 }
    );
  }
}
