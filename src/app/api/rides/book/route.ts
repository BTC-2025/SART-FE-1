import { NextRequest, NextResponse } from 'next/server';
import { applyRidePassAndIncrementUsage } from '@/lib/ridePassStore';

function extractUserId(req: NextRequest): string {
  const auth = req.headers.get('authorization');
  if (auth?.startsWith('Bearer ')) {
    try {
      const payloadPart = auth.slice(7).split('.')[1];
      if (payloadPart) {
        const decoded = JSON.parse(
          Buffer.from(payloadPart.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')
        );
        const uid = decoded?.id || decoded?._id || decoded?.userId || decoded?.email;
        if (uid) return String(uid);
      }
    } catch {
      /* ignore */
    }
  }
  return (req.headers.get('x-user-id') || '').trim();
}

export async function POST(req: NextRequest) {
  try {
    const userId = extractUserId(req);
    const body = await req.json();
    const vehicleType = String(body?.vehicleType || body?.vehicleCategory || 'bike');
    const baseFare = Number(body?.baseFare ?? body?.fare ?? body?.cost ?? 0);

    const result = applyRidePassAndIncrementUsage({
      userId,
      vehicleType,
      baseFare,
      rideId: body?.rideId ? String(body.rideId) : undefined,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Failed to apply Ride Pass discount.' },
      { status: 500 }
    );
  }
}
