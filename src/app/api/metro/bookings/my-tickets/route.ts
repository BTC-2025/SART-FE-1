import { NextRequest } from 'next/server';
import { listUserMetroBookings } from '@/lib/metroStore';
import { getMetroUserIdFromRequest, metroJson, metroOptionsResponse } from '@/lib/metroCors';

export async function OPTIONS() {
  return metroOptionsResponse();
}

export async function GET(req: NextRequest) {
  const qpUser = req.nextUrl.searchParams.get('userId') || '';
  const jwtUser = getMetroUserIdFromRequest(req, '');
  const userId = qpUser || jwtUser;
  if (!userId) {
    return metroJson({ success: true, tickets: [] });
  }
  const byPrimary = listUserMetroBookings(userId);
  if (jwtUser && jwtUser !== userId) {
    const byJwt = listUserMetroBookings(jwtUser);
    const seen = new Set(byPrimary.map((t) => t.ticketId));
    return metroJson({
      success: true,
      tickets: [...byPrimary, ...byJwt.filter((t) => !seen.has(t.ticketId))],
    });
  }
  return metroJson({ success: true, tickets: byPrimary });
}
