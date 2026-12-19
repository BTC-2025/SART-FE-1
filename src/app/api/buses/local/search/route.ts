import { NextRequest, NextResponse } from 'next/server';
import {
  buyLocalBusTicket,
  listUserLocalBusTickets,
  searchLocalBusesForUser,
} from '@/lib/localBusStore';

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
  return (req.headers.get('x-user-id') || req.nextUrl.searchParams.get('userId') || '').trim();
}

export async function GET(req: NextRequest) {
  const userId = extractUserId(req);
  const state = req.nextUrl.searchParams.get('state') || '';
  const from = req.nextUrl.searchParams.get('from') || '';
  const to = req.nextUrl.searchParams.get('to') || '';
  const busNumber = req.nextUrl.searchParams.get('busNumber') || '';
  const busClass = req.nextUrl.searchParams.get('busClass') || req.nextUrl.searchParams.get('type') || 'All';
  const next30Mins = req.nextUrl.searchParams.get('next30Mins') === 'true';

  const result = searchLocalBusesForUser({ userId, state, from, to, busNumber, busClass, next30Mins });
  const tickets = listUserLocalBusTickets(userId);
  return NextResponse.json({
    success: true,
    buses: result.buses,
    activePass: result.activePass,
    currentTime: result.currentTime,
    tickets,
  });
}

export async function POST(req: NextRequest) {
  try {
    const userId = extractUserId(req);
    if (!userId || userId === 'guest-user') {
      return NextResponse.json({ success: false, message: 'Login required to buy a local bus ticket.' }, { status: 401 });
    }
    const body = await req.json();
    const busId = String(body?.busId || '').trim();
    if (!busId) {
      return NextResponse.json({ success: false, message: 'busId is required.' }, { status: 400 });
    }
    const ticket = buyLocalBusTicket({ userId, busId });
    if (!ticket) {
      return NextResponse.json({ success: false, message: 'Approved government local bus not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, ticket }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Failed to buy ticket.' }, { status: 500 });
  }
}
