import { NextRequest, NextResponse } from 'next/server';
import { getTrainLiveStatus, getTrainRouteWithCoords } from '@/lib/trainMasterStore';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ trainNumber: string }> }
) {
  const { trainNumber } = await context.params;
  const { train, stops } = getTrainRouteWithCoords(trainNumber);
  if (!train) {
    return NextResponse.json({ success: false, message: 'Train not found' }, { status: 404 });
  }
  return NextResponse.json({
    success: true,
    train,
    stops,
    live: getTrainLiveStatus(trainNumber),
  });
}
