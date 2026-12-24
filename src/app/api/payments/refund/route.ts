import { NextRequest, NextResponse } from 'next/server';
import { completeLatePaymentRefund } from '@/lib/tatkalLockStore';
import { denyUnlessAdmin } from '@/lib/adminGuard';

export async function POST(req: NextRequest) {
  const denied = denyUnlessAdmin(req);
  if (denied) return denied;
  try {
    const body = await req.json();
    const bookingId = String(body?.bookingId || '').trim();
    if (!bookingId) {
      return NextResponse.json({ success: false, message: 'bookingId is required.' }, { status: 400 });
    }
    const updated = completeLatePaymentRefund(bookingId);
    if (!updated) {
      return NextResponse.json({ success: false, message: 'No pending refund for this booking.' }, { status: 404 });
    }
    return NextResponse.json({
      success: true,
      booking: updated,
      message: `Refund completed (${updated.refundRefId}).`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Refund failed.' },
      { status: 500 }
    );
  }
}
