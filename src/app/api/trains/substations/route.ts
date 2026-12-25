import { NextRequest, NextResponse } from 'next/server';
import { getSubStationsBetweenCoords } from '@/lib/allIndiaRailwaysLoader';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const fromLat = Number(sp.get('fromLat'));
  const fromLng = Number(sp.get('fromLng'));
  const toLat = Number(sp.get('toLat'));
  const toLng = Number(sp.get('toLng'));
  const fromCode = sp.get('fromCode') || '';
  const toCode = sp.get('toCode') || '';
  const fromDistKm = Number(sp.get('fromDist') || 0);
  const toDistKm = Number(sp.get('toDist') || 0);

  if (!Number.isFinite(fromLat) || !Number.isFinite(fromLng) || !Number.isFinite(toLat) || !Number.isFinite(toLng)) {
    return NextResponse.json({ success: false, subStations: [], message: 'Invalid coordinates' }, { status: 400 });
  }

  const subStations = await getSubStationsBetweenCoords({
    fromLat,
    fromLng,
    toLat,
    toLng,
    fromCode,
    toCode,
    fromDistKm,
    toDistKm,
  });

  return NextResponse.json(
    { success: true, count: subStations.length, subStations },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}
