import { NextRequest, NextResponse } from 'next/server';
import { searchTrainsByQueryAsync } from '@/lib/trainMasterStore';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q') || '';
  const from = req.nextUrl.searchParams.get('from') || '';
  const to = req.nextUrl.searchParams.get('to') || '';
  const state = req.nextUrl.searchParams.get('state') || '';

  const trains = await searchTrainsByQueryAsync({ q, from, to, state });
  return NextResponse.json({
    success: true,
    trains,
  });
}
