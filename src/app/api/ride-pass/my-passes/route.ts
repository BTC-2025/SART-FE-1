import { NextRequest, NextResponse } from 'next/server';
import { listUserRidePasses } from '@/lib/ridePassStore';

function extractUserId(req: NextRequest): string {
  const auth = req.headers.get('authorization');
  if (auth?.startsWith('Bearer ')) {
    try {
      const payloadPart = auth.slice(7).split('.')[1];
      if (payloadPart) {
        const decoded = JSON.parse(Buffer.from(payloadPart.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
        const uid = decoded?.id || decoded?._id || decoded?.userId || decoded?.email;
        if (uid) return String(uid);
      }
    } catch {
      /* ignore */
    }
  }
  return (req.headers.get('x-user-id') || '').trim();
}

export async function GET(req: NextRequest) {
  const userId = extractUserId(req);
  if (!userId || userId === 'guest-user') {
    return NextResponse.json({ success: true, passes: [] });
  }
  return NextResponse.json({ success: true, passes: listUserRidePasses(userId) });
}
