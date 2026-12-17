import { NextRequest, NextResponse } from 'next/server';
import { bookBusPass, listUserBookedPasses } from '@/lib/busPassStore';

function getUserIdFromAuthHeader(req: NextRequest): string | null {
  const auth = req.headers.get('authorization') || '';
  if (!auth.toLowerCase().startsWith('bearer ')) return null;
  const token = auth.slice(7).trim();
  if (!token || !token.includes('.')) return null;
  try {
    const payloadStr = Buffer.from(token.split('.')[1], 'base64url').toString('utf8');
    const payload = JSON.parse(payloadStr);
    const uid = payload?.id || payload?._id || payload?.userId || payload?.email;
    return uid ? String(uid) : null;
  } catch {
    return null;
  }
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: corsHeaders });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const jwtUserId = getUserIdFromAuthHeader(req);
  const userId = searchParams.get('userId') === 'all' ? 'all' : jwtUserId || searchParams.get('userId') || '';
  if (!userId) {
    return NextResponse.json({ success: true, bookings: [] }, { headers: corsHeaders });
  }
  const bookings = listUserBookedPasses(userId);
  return NextResponse.json({ success: true, bookings }, { headers: corsHeaders });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const jwtUserId = getUserIdFromAuthHeader(req);
    const userId = jwtUserId || body?.userId || 'guest-user';
    const booked = bookBusPass({
      passId: body?.passId,
      userId,
      passengerName: body?.passengerName || 'Passenger',
      phone: body?.phone || '',
      idNumber: body?.idNumber || body?.aadhaarNumber || '',
      aadhaarNumber: body?.aadhaarNumber || body?.idNumber || '',
      facePhoto: body?.facePhoto || '',
    });
    if (!booked) {
      return NextResponse.json({ success: false, message: 'Pass is not approved or active' }, { status: 400 });
    }
    return NextResponse.json({ success: true, booking: booked }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Booking failed' }, { status: 400 });
  }
}
