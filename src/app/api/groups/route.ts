import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { calculateSettlements, GroupExpense, GroupMember } from '@/lib/billSplit';

export const dynamic = 'force-dynamic';

export interface GroupTripRecord {
  tripCode: string;
  title: string;
  startDate: string;
  endDate: string;
  members: GroupMember[];
  expenses: GroupExpense[];
  status: 'PLANNING' | 'ACTIVE' | 'SETTLED' | 'COMPLETED';
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), '.sart-data');
const GROUPS_FILE = path.join(DATA_DIR, 'group-trips.json');

function ensureFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(GROUPS_FILE)) fs.writeFileSync(GROUPS_FILE, '[]', 'utf8');
}

export function readGroupTrips(): GroupTripRecord[] {
  try {
    ensureFile();
    const raw = fs.readFileSync(GROUPS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeGroupTrips(trips: GroupTripRecord[]) {
  ensureFile();
  fs.writeFileSync(GROUPS_FILE, JSON.stringify(trips, null, 2), 'utf8');
}

export async function GET(req: NextRequest) {
  const userId = (req.nextUrl.searchParams.get('userId') || '').trim();
  const all = readGroupTrips();
  const mine = userId
    ? all.filter((t) => Array.isArray(t.members) && t.members.some((m) => m.userId === userId))
    : all;

  const trips = mine.map((trip) => ({
    trip,
    summary: calculateSettlements(trip.members || [], trip.expenses || []),
  }));

  return NextResponse.json({ success: true, trips });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const startDate = String(body.startDate || '').trim();
    const endDate = String(body.endDate || '').trim();
    const hostUserId = String(body.userId || 'guest').trim();
    const hostName = String(body.userName || 'Traveler').trim();

    if (!title || !startDate || !endDate) {
      return NextResponse.json(
        { success: false, error: 'Title, startDate, and endDate are required.' },
        { status: 400 }
      );
    }

    const all = readGroupTrips();
    let tripCode = `GRP-${Math.floor(1000 + Math.random() * 9000)}`;
    while (all.some((t) => t.tripCode === tripCode)) {
      tripCode = `GRP-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const initialMembers: GroupMember[] = [
      {
        userId: hostUserId,
        name: hostName,
        role: 'HOST',
        joinedAt: new Date().toISOString(),
      },
    ];

    if (Array.isArray(body.extraMembers)) {
      for (const em of body.extraMembers) {
        const name = String(em?.name || '').trim();
        const uid = String(em?.userId || `MEM-${Math.floor(1000 + Math.random() * 9000)}`).trim();
        if (name && !initialMembers.some((m) => m.userId === uid)) {
          initialMembers.push({
            userId: uid,
            name,
            role: 'MEMBER',
            joinedAt: new Date().toISOString(),
          });
        }
      }
    }

    const trip: GroupTripRecord = {
      tripCode,
      title,
      startDate,
      endDate,
      members: initialMembers,
      expenses: [],
      status: 'PLANNING',
      createdAt: new Date().toISOString(),
    };

    all.unshift(trip);
    writeGroupTrips(all);

    return NextResponse.json(
      {
        success: true,
        trip,
        summary: calculateSettlements(trip.members, trip.expenses),
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to create group trip' },
      { status: 500 }
    );
  }
}
