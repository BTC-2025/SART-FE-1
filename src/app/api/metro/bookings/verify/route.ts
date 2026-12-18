import { NextRequest } from 'next/server';
import { verifyMetroBooking } from '@/lib/metroStore';
import { metroJson, metroOptionsResponse } from '@/lib/metroCors';

export async function OPTIONS() {
  return metroOptionsResponse();
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { booking, error } = verifyMetroBooking({
    ticketId: body?.ticketId || body?.orderId,
    paymentId: body?.paymentId,
  });
  if (error || !booking) {
    return metroJson({ success: false, message: error || 'Verification failed' }, 404);
  }
  return metroJson({ success: true, booking });
}
