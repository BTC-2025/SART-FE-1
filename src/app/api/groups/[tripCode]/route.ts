import { NextRequest, NextResponse } from 'next/server';
import { calculateSettlements, GroupExpense, SplitEntry } from '@/lib/billSplit';
import { readGroupTrips, writeGroupTrips } from '@/lib/groupTripsStore';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ tripCode: string }> }
) {
  const { tripCode } = await context.params;
  const userId = (req.nextUrl.searchParams.get('userId') || '').trim();
  const all = readGroupTrips();
  const trip = all.find((t) => t.tripCode.toUpperCase() === String(tripCode).toUpperCase());

  if (!trip) {
    return NextResponse.json({ success: false, error: 'Group trip not found.' }, { status: 404 });
  }
  if (userId && !trip.members.some((m) => m.userId === userId)) {
    return NextResponse.json({ success: false, error: 'Only joined members can view this trip.' }, { status: 403 });
  }

  return NextResponse.json({
    success: true,
    trip,
    summary: calculateSettlements(trip.members, trip.expenses),
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ tripCode: string }> }
) {
  try {
    const { tripCode } = await context.params;
    const body = await req.json();
    const action = String(body.action || '').toUpperCase();
    const userId = String(body.userId || '').trim();

    const all = readGroupTrips();
    const idx = all.findIndex((t) => t.tripCode.toUpperCase() === String(tripCode).toUpperCase());
    if (idx === -1) {
      return NextResponse.json({ success: false, error: 'Group trip not found.' }, { status: 404 });
    }

    const trip = all[idx];

    if (action === 'JOIN') {
      const name = String(body.userName || body.name || 'Member').trim();
      const memberId = userId || `MEM-${Math.floor(1000 + Math.random() * 9000)}`;
      const existing = trip.members.find((m) => m.userId === memberId);
      if (!existing) {
        trip.members.push({
          userId: memberId,
          name,
          role: 'MEMBER',
          joinedAt: new Date().toISOString(),
        });
        writeGroupTrips(all);
      } else if (name && name !== 'Member' && name !== 'Traveler' && name !== 'Host' && existing.name !== name) {
        existing.name = name;
        writeGroupTrips(all);
      }
      return NextResponse.json({
        success: true,
        trip,
        summary: calculateSettlements(trip.members, trip.expenses),
      });
    }

    if (action === 'ADD_MEMBER') {
      const name = String(body.name || '').trim();
      if (!name) {
        return NextResponse.json({ success: false, error: 'Member name is required.' }, { status: 400 });
      }
      const memberId = String(body.memberUserId || `MEM-${Math.floor(1000 + Math.random() * 9000)}`).trim();
      if (!trip.members.some((m) => m.userId === memberId)) {
        trip.members.push({
          userId: memberId,
          name,
          role: 'MEMBER',
          joinedAt: new Date().toISOString(),
        });
        writeGroupTrips(all);
      }
      return NextResponse.json({
        success: true,
        trip,
        summary: calculateSettlements(trip.members, trip.expenses),
      });
    }

    if (action === 'ADD_EXPENSE') {
      const title = String(body.title || '').trim();
      const totalAmount = Number(body.totalAmount || 0);
      const paidByUserId = String(body.paidByUserId || userId || trip.members[0]?.userId || '');
      const splitType = (['EQUAL', 'EXACT', 'PERCENTAGE'].includes(String(body.splitType).toUpperCase())
        ? String(body.splitType).toUpperCase()
        : 'EQUAL') as 'EQUAL' | 'EXACT' | 'PERCENTAGE';

      if (!title || totalAmount <= 0) {
        return NextResponse.json({ success: false, error: 'Title and positive amount are required.' }, { status: 400 });
      }

      let splits: SplitEntry[] = [];
      if (splitType === 'EQUAL') {
        const ids: string[] =
          Array.isArray(body.participants) && body.participants.length > 0
            ? body.participants.map((p: unknown) => String(p))
            : trip.members.map((m) => m.userId);
        const share = Math.round((totalAmount / ids.length) * 100) / 100;
        splits = ids.map((uid) => ({
          userId: uid,
          amount: share,
          markedPaid: uid === paidByUserId,
          settled: uid === paidByUserId,
        }));
      } else if (splitType === 'EXACT') {
        const parts: { userId: string; value: number }[] = Array.isArray(body.participants)
          ? body.participants
          : [];
        const sum = parts.reduce((acc, p) => acc + Number(p.value || 0), 0);
        if (Math.abs(sum - totalAmount) > 0.5) {
          return NextResponse.json(
            { success: false, error: `Exact split sum (₹${sum}) must equal ₹${totalAmount}.` },
            { status: 400 }
          );
        }
        splits = parts.map((p) => ({
          userId: String(p.userId),
          amount: Math.round(Number(p.value) * 100) / 100,
          markedPaid: String(p.userId) === paidByUserId,
          settled: String(p.userId) === paidByUserId,
        }));
      } else if (splitType === 'PERCENTAGE') {
        const parts: { userId: string; value: number }[] = Array.isArray(body.participants)
          ? body.participants
          : [];
        const pctSum = parts.reduce((acc, p) => acc + Number(p.value || 0), 0);
        if (Math.abs(pctSum - 100) > 0.5) {
          return NextResponse.json(
            { success: false, error: `Percentage split sum (${pctSum}%) must equal 100%.` },
            { status: 400 }
          );
        }
        splits = parts.map((p) => ({
          userId: String(p.userId),
          amount: Math.round(((totalAmount * Number(p.value)) / 100) * 100) / 100,
          markedPaid: String(p.userId) === paidByUserId,
          settled: String(p.userId) === paidByUserId,
        }));
      }

      const expense: GroupExpense = {
        expenseId: `EXP-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 90)}`,
        title,
        category: body.category || 'OTHER',
        linkedBookingId: body.linkedBookingId || null,
        totalAmount,
        paidByUserId,
        splitType,
        splits,
        createdAt: new Date().toISOString(),
      };

      trip.expenses.push(expense);
      trip.status = 'ACTIVE';
      writeGroupTrips(all);

      return NextResponse.json(
        {
          success: true,
          trip,
          summary: calculateSettlements(trip.members, trip.expenses),
        },
        { status: 201 }
      );
    }

    if (action === 'MARK_PAID') {
      const fromUserId = String(body.fromUserId || userId);
      const toUserId = String(body.toUserId || '');
      for (const exp of trip.expenses) {
        if (toUserId && exp.paidByUserId !== toUserId) continue;
        for (const s of exp.splits) {
          if (s.userId === fromUserId && !s.settled) {
            s.markedPaid = true;
          }
        }
      }
      writeGroupTrips(all);
      return NextResponse.json({
        success: true,
        trip,
        summary: calculateSettlements(trip.members, trip.expenses),
      });
    }

    if (action === 'CONFIRM_RECEIVED') {
      const fromUserId = String(body.fromUserId || '');
      const toUserId = String(body.toUserId || userId);
      for (const exp of trip.expenses) {
        if (toUserId && exp.paidByUserId !== toUserId) continue;
        for (const s of exp.splits) {
          if (s.userId === fromUserId) {
            s.markedPaid = true;
            s.settled = true;
          }
        }
      }
      const summary = calculateSettlements(trip.members, trip.expenses);
      if (summary.allSettled) {
        trip.status = 'SETTLED';
      }
      writeGroupTrips(all);
      return NextResponse.json({ success: true, trip, summary });
    }

    if (action === 'REMOVE_MEMBER') {
      const targetMemberId = String(body.memberUserId || '').trim();
      if (!targetMemberId) {
        return NextResponse.json({ success: false, error: 'memberUserId is required.' }, { status: 400 });
      }
      const target = trip.members.find((m) => m.userId === targetMemberId);
      if (!target) {
        return NextResponse.json({ success: false, error: 'Member not found.' }, { status: 404 });
      }
      if (target.role === 'HOST') {
        return NextResponse.json({ success: false, error: 'Cannot remove the trip host.' }, { status: 400 });
      }
      trip.members = trip.members.filter((m) => m.userId !== targetMemberId);
      writeGroupTrips(all);
      return NextResponse.json({
        success: true,
        trip,
        summary: calculateSettlements(trip.members, trip.expenses),
      });
    }

    if (action === 'CLOSE_TRIP') {
      trip.status = 'COMPLETED';
      writeGroupTrips(all);
      return NextResponse.json({
        success: true,
        trip,
        summary: calculateSettlements(trip.members, trip.expenses),
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to update group trip' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ tripCode: string }> }
) {
  try {
    const { tripCode } = await context.params;
    const all = readGroupTrips();
    const next = all.filter((t) => t.tripCode.toUpperCase() !== String(tripCode).toUpperCase());
    if (next.length === all.length) {
      return NextResponse.json({ success: false, error: 'Group trip not found.' }, { status: 404 });
    }
    writeGroupTrips(next);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to delete group trip' },
      { status: 500 }
    );
  }
}
