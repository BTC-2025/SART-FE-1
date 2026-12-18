import { NextRequest } from 'next/server';
import { listAllMetroBookings } from '@/lib/metroStore';
import { metroJson, metroOptionsResponse } from '@/lib/metroCors';

export async function OPTIONS() {
  return metroOptionsResponse();
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const bookings = listAllMetroBookings({
    city: sp.get('city') || undefined,
    source: sp.get('source') || undefined,
    destination: sp.get('destination') || undefined,
    status: sp.get('status') || undefined,
  });
  return metroJson({ success: true, bookings });
}
