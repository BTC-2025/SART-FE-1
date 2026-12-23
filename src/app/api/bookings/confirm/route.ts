import { NextRequest, NextResponse } from 'next/server';
import { processTatkalPaymentWebhook } from '@/lib/tatkalLockStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const bookingId = String(body?.bookingId || '').trim();
    const paymentStatus = body?.paymentStatus === 'FAILED' ? 'FAILED' : 'SUCCESS';
    const paymentRefId = body?.paymentRefId ? String(body.paymentRefId) : undefined;

    if (!bookingId) {
      return NextResponse.json({ success: false, message: 'bookingId is required.' }, { status: 400 });
    }

    const result = processTatkalPaymentWebhook({ bookingId, paymentStatus, paymentRefId });
    return NextResponse.json(
      {
        success: result.ok,
        status: result.booking?.status,
        pnr: result.booking?.pnr,
        refundRefId: result.booking?.refundRefId,
        booking: result.booking,
        message: result.message,
      },
      { status: result.status }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Booking confirmation failed.' },
      { status: 500 }
    );
  }
}
