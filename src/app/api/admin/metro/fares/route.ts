import { NextRequest } from 'next/server';
import { addMetroFare } from '@/lib/metroStore';
import { metroJson, metroOptionsResponse } from '@/lib/metroCors';

export async function OPTIONS() {
  return metroOptionsResponse();
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { fare, error, status } = addMetroFare(body?.cityId, body);
  if (error || !fare) {
    return metroJson({ success: false, message: error || 'Failed to save fare' }, status || 400);
  }
  return metroJson({ success: true, fare }, 201);
}
