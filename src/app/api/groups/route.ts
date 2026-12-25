import { NextRequest, NextResponse } from 'next/server';
import { calculateSettlements, GroupMember } from '@/lib/billSplit';
import { GroupTripRecord, readGroupTrips, writeGroupTrips } from '@/lib/groupTripsStore';

export const dynamic = 'force-dynamic';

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
