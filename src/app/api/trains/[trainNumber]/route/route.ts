import { NextRequest, NextResponse } from 'next/server';
import { getTrainLiveStatus, getTrainRouteWithCoordsAsync } from '@/lib/trainMasterStore';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ trainNumber: string }> }
) {
  const { trainNumber } = await context.params;
  const { train, stops } = await getTrainRouteWithCoordsAsync(trainNumber);
  if (!train) {
    return NextResponse.json({ success: false, message: 'Train not found' }, { status: 404 });
  }
  const live = getTrainLiveStatus(trainNumber);
  return NextResponse.json({
    success: true,
    train,
    stops,
    live,
  });
}
