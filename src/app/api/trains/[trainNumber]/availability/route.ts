import { NextRequest, NextResponse } from 'next/server';
import { RailwayAdapter } from '@/lib/railwayAdapter';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ trainNumber: string }> }
) {
  const { trainNumber } = await context.params;
  const from = req.nextUrl.searchParams.get('from') || '';
  const to = req.nextUrl.searchParams.get('to') || '';
  const date = req.nextUrl.searchParams.get('date') || new Date().toISOString().slice(0, 10);
  const travelClass = req.nextUrl.searchParams.get('class') || '3A';
  const quota = req.nextUrl.searchParams.get('quota') || 'GN';

  const availability = await RailwayAdapter.getAvailability({
    trainNo: trainNumber,
    from,
    to,
    date,
    travelClass,
    quota,
  });
  return NextResponse.json({ success: true, ...availability });
}
