import { NextRequest } from 'next/server';
import { initiateMetroBooking } from '@/lib/metroStore';
import { getMetroUserIdFromRequest, metroJson, metroOptionsResponse } from '@/lib/metroCors';

export async function OPTIONS() {
  return metroOptionsResponse();
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const userId = getMetroUserIdFromRequest(req, body?.userId || 'guest-user');
  const { booking, error } = initiateMetroBooking({
    userId,
    userName: body?.userName,
    cityId: body?.cityId,
    originId: body?.originId,
    destId: body?.destId,
    mobile: body?.mobile,
    journeyType: body?.journeyType,
    passengers: body?.passengers,
  });
  if (error || !booking) {
    return metroJson({ success: false, message: error || 'Unable to initiate booking' }, 400);
  }
  return metroJson({ success: true, booking }, 201);
}
