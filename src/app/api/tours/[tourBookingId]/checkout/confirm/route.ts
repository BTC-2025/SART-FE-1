import { NextRequest, NextResponse } from 'next/server';
import { confirmTourCheckout } from '@/lib/tourStore';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ tourBookingId: string }> }
) {
  const { tourBookingId } = await context.params;
  const body = await req.json();
  const tour = confirmTourCheckout(
    decodeURIComponent(tourBookingId),
    String(body?.paymentRefId || `PAY-${Date.now()}`),
    body?.paymentStatus === 'FAILED' ? 'FAILED' : 'SUCCESS'
  );
  if (!tour) {
    return NextResponse.json({ success: false, message: 'Tour not found' }, { status: 404 });
  }
  return NextResponse.json({
    success: true,
    tourBookingId: tour.tourBookingId,
    overallStatus: tour.overallStatus,
    totalPaid: tour.totalPaid,
    data: tour,
  });
}
