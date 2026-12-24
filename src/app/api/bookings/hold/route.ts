import { NextRequest, NextResponse } from 'next/server';
import { holdTatkalSeat, toPublicBooking } from '@/lib/tatkalLockStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const idempotencyKey = req.headers.get('idempotency-key') || body?.idempotencyKey || undefined;
    const trainNo = String(body?.trainNo || '').trim();
    const journeyDate = String(body?.journeyDate || new Date().toISOString().slice(0, 10)).trim();
    const travelClass = String(body?.travelClass || '3A').trim();
    const userId = String(body?.userId || req.headers.get('x-user-id') || 'guest-user').trim();
    const passengerCount = Number(body?.passengerCount || 1);
    const quota = body?.quota === 'GN' ? 'GN' : 'TQ';
    const overrideTtlSeconds = body?.overrideTtlSeconds ? Number(body.overrideTtlSeconds) : undefined;

    if (!trainNo) {
      return NextResponse.json({ success: false, message: 'trainNo is required.' }, { status: 400 });
    }

    const result = holdTatkalSeat({
      trainNo,
      journeyDate,
      travelClass,
      userId,
      passengerCount,
      quota,
      idempotencyKey,
      overrideTtlSeconds,
      waitlistOnly: body?.waitlistOnly === true,
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          success: false,
          code: result.code,
          message: result.message,
        },
        { status: result.status }
      );
    }

    return NextResponse.json(
      {
        success: true,
        bookingId: result.booking!.id,
        lockExpiresAt: result.booking!.lockExpiresAt,
        paymentOrderId: result.booking!.paymentOrderId,
        secondsLeft: toPublicBooking(result.booking!).secondsLeft,
        waitlist: Boolean(result.booking!.isWaitlist),
      },
      { status: 200 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Failed to hold seat.' },
      { status: 500 }
    );
  }
}
