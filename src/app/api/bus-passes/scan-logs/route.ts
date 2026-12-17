import { NextRequest, NextResponse } from 'next/server';
import { listPassScanLogs } from '@/lib/busPassStore';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const logs = listPassScanLogs({
    userId: sp.get('userId') || undefined,
    passId: sp.get('passId') || undefined,
    busId: sp.get('busId') || undefined,
  });
  return NextResponse.json({ success: true, logs });
}
