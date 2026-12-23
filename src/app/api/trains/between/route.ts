import { NextRequest, NextResponse } from 'next/server';
import { RailwayAdapter } from '@/lib/railwayAdapter';

export async function GET(req: NextRequest) {
  const from = req.nextUrl.searchParams.get('from') || '';
  const to = req.nextUrl.searchParams.get('to') || '';
  const date = req.nextUrl.searchParams.get('date') || new Date().toISOString().slice(0, 10);
  const state = req.nextUrl.searchParams.get('state') || 'TN';

  const trains = await RailwayAdapter.searchTrainsBetween(from, to, date, state);
  return NextResponse.json({
    success: true,
    state,
    date,
    trains,
  });
}
