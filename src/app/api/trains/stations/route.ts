import { NextRequest, NextResponse } from 'next/server';
import { searchAllIndiaStations } from '@/lib/allIndiaRailwaysLoader';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q') || '';
  if (!q.trim()) {
    return NextResponse.json({ success: true, stations: [] });
  }
  try {
    const stations = await searchAllIndiaStations(q, 15);
    return NextResponse.json({ success: true, stations });
  } catch {
    return NextResponse.json({ success: false, stations: [] }, { status: 500 });
  }
}
