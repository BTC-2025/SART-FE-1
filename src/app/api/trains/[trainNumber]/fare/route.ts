import { NextRequest, NextResponse } from 'next/server';
import { RailwayAdapter } from '@/lib/railwayAdapter';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ trainNumber: string }> }
) {
  const { trainNumber } = await context.params;
  const from = req.nextUrl.searchParams.get('from') || '';
  const to = req.nextUrl.searchParams.get('to') || '';
  const travelClass = req.nextUrl.searchParams.get('class') || '3A';
  const quota = req.nextUrl.searchParams.get('quota') || 'GN';

  const fare = await RailwayAdapter.getFareBreakdown({
    trainNo: trainNumber,
    from,
    to,
    travelClass,
    quota,
  });
  return NextResponse.json({ success: true, ...fare });
}
