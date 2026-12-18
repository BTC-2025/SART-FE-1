import { NextRequest } from 'next/server';
import { addMetroStation } from '@/lib/metroStore';
import { metroJson, metroOptionsResponse } from '@/lib/metroCors';

export async function OPTIONS() {
  return metroOptionsResponse();
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { station, error, status } = addMetroStation(body?.cityId, body);
  if (error || !station) {
    return metroJson({ success: false, message: error || 'Failed to add station' }, status || 400);
  }
  return metroJson({ success: true, station }, 201);
}
