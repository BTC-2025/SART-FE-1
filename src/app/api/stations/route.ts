import { NextRequest, NextResponse } from 'next/server';
import { searchStations } from '@/lib/trainMasterStore';

export async function GET(req: NextRequest) {
  const state = req.nextUrl.searchParams.get('state') || '';
  const search = req.nextUrl.searchParams.get('search') || '';
  return NextResponse.json({
    success: true,
    stations: searchStations({ state, search }),
  });
}
