import { NextRequest, NextResponse } from 'next/server';
import { createTour, getToursByUser } from '@/lib/tourStore';

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId') || 'guest-user';
  const tours = getToursByUser(userId);
  return NextResponse.json({ success: true, count: tours.length, data: tours });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const tour = createTour({
      userId: String(body?.userId || 'guest-user'),
      tourTitle: body?.tourTitle,
      planWindow: body?.planWindow === '1_MONTH' ? '1_MONTH' : '1_WEEK',
      startDate: body?.startDate,
    });
    return NextResponse.json({ success: true, tourBookingId: tour.tourBookingId, data: tour }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Failed to create tour' }, { status: 400 });
  }
}
