import { NextRequest, NextResponse } from 'next/server';
import { getOfflineSyncBundle } from '@/lib/trainMasterStore';

export async function GET(req: NextRequest) {
  const version = req.nextUrl.searchParams.get('version') || '2026.12';
  return NextResponse.json({
    success: true,
    ...getOfflineSyncBundle(version),
  });
}
