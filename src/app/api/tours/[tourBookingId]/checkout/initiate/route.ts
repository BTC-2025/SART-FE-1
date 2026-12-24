import { NextRequest, NextResponse } from 'next/server';
import { initiateTourCheckout } from '@/lib/tourStore';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ tourBookingId: string }> }
) {
  const { tourBookingId } = await context.params;
  const tour = initiateTourCheckout(decodeURIComponent(tourBookingId));
  if (!tour) {
    return NextResponse.json({ success: false, message: 'Tour not found or has no legs' }, { status: 404 });
  }
  return NextResponse.json({
    success: true,
    tourBookingId: tour.tourBookingId,
    paymentOrderId: tour.paymentOrderId,
    totalFare: tour.totalFare,
    holdExpiresAt: tour.holdExpiresAt,
    data: tour,
  });
}
