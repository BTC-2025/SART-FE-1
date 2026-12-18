import { NextRequest, NextResponse } from 'next/server';
import { buyRidePass } from '@/lib/ridePassStore';

function extractUserFromHeaders(req: NextRequest): { userId: string; userName?: string; userPhone?: string } {
  const auth = req.headers.get('authorization');
  if (auth?.startsWith('Bearer ')) {
    try {
      const payloadPart = auth.slice(7).split('.')[1];
      if (payloadPart) {
        const decoded = JSON.parse(Buffer.from(payloadPart.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
        const uid = decoded?.id || decoded?._id || decoded?.userId || decoded?.email;
        if (uid) return { userId: String(uid), userName: decoded?.name, userPhone: decoded?.phone };
      }
    } catch {
      /* ignore */
    }
  }
  const headerUid = req.headers.get('x-user-id') || '';
  return { userId: headerUid.trim() };
}

export async function POST(req: NextRequest) {
  try {
    const { userId, userName, userPhone } = extractUserFromHeaders(req);
    if (!userId || userId === 'guest-user') {
      return NextResponse.json({ success: false, message: 'Login required to purchase a Ride Pass.' }, { status: 401 });
    }
    const body = await req.json();
    const planId = String(body?.planId || '').trim();
    if (!planId) {
      return NextResponse.json({ success: false, message: 'planId is required.' }, { status: 400 });
    }
    const pass = buyRidePass({ userId, userName, userPhone, planId });
    if (!pass) {
      return NextResponse.json({ success: false, message: 'Active Ride Pass plan not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, pass }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err.message || 'Failed to buy Ride Pass.' }, { status: 500 });
  }
}
