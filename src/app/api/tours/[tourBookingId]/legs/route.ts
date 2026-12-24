import { NextRequest, NextResponse } from 'next/server';
import { addTourLeg } from '@/lib/tourStore';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ tourBookingId: string }> }
) {
  try {
    const { tourBookingId } = await context.params;
    const body = await req.json();
    const updated = addTourLeg(decodeURIComponent(tourBookingId), {
      dayNumber: Number(body?.dayNumber || 1),
      mode: body?.mode || 'TRAIN',
      fromName: String(body?.fromName || ''),
      toName: String(body?.toName || ''),
      startTime: String(body?.startTime || '06:00 AM'),
      reachTime: String(body?.reachTime || '09:30 AM'),
      fare: Number(body?.fare || 0),
      bufferMinutes: Number(body?.bufferMinutes || 15),
    });
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Tour not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: updated }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, message: err?.message || 'Failed to add leg' }, { status: 400 });
  }
}
