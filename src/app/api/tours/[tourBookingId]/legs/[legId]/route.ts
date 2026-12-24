import { NextRequest, NextResponse } from 'next/server';
import { removeTourLeg } from '@/lib/tourStore';

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ tourBookingId: string; legId: string }> }
) {
  const { tourBookingId, legId } = await context.params;
  const updated = removeTourLeg(decodeURIComponent(tourBookingId), decodeURIComponent(legId));
  if (!updated) {
    return NextResponse.json({ success: false, message: 'Tour or leg not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: updated });
}
