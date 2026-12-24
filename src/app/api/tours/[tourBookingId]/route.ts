import { NextRequest, NextResponse } from 'next/server';
import { getTourById } from '@/lib/tourStore';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ tourBookingId: string }> }
) {
  const { tourBookingId } = await context.params;
  const tour = getTourById(decodeURIComponent(tourBookingId));
  if (!tour) {
    return NextResponse.json({ success: false, message: 'Tour not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: tour });
}
