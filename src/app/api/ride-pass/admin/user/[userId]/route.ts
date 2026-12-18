import { NextRequest, NextResponse } from 'next/server';
import { listUserRidePasses } from '@/lib/ridePassStore';

export async function GET(_req: NextRequest, context: { params: Promise<{ userId: string }> }) {
  const { userId } = await context.params;
  const uid = decodeURIComponent(userId);
  return NextResponse.json({ success: true, userId: uid, passes: listUserRidePasses(uid) });
}
