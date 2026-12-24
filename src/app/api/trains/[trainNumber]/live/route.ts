import { NextRequest, NextResponse } from 'next/server';
import { RailwayAdapter } from '@/lib/railwayAdapter';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ trainNumber: string }> }
) {
  const { trainNumber } = await context.params;
  const { train, stops } = await RailwayAdapter.getTrainRoute(trainNumber);
  if (!train) {
    return NextResponse.json({ success: false, message: 'Train not found' }, { status: 404 });
  }
  const live = await RailwayAdapter.getLiveStatus(trainNumber);
  return NextResponse.json({ success: true, train, stops, live });
}
