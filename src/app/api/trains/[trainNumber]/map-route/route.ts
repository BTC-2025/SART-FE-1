import { NextRequest, NextResponse } from 'next/server';
import { RailwayAdapter } from '@/lib/railwayAdapter';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ trainNumber: string }> }
) {
  const { trainNumber } = await context.params;
  const date = req.nextUrl.searchParams.get('date') || new Date().toISOString().slice(0, 10);
  const { train, stops } = await RailwayAdapter.getTrainRoute(trainNumber);
  if (!train) {
    return NextResponse.json({ success: false, message: 'Train not found' }, { status: 404 });
  }
  const live = await RailwayAdapter.getLiveStatus(trainNumber, date);
  const routePath = stops.map((s: any) => [s.lat, s.lng]);

  return NextResponse.json(
    {
      success: true,
      train,
      stops,
      subStationsCount: stops.length,
      routePath,
      live: {
        ...live,
        timestamp: Date.now(),
        isoTimestamp: new Date().toISOString(),
        coordinates: { lat: live.liveLat ?? null, lng: live.liveLng ?? null },
      },
    },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}
