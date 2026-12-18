import { NextRequest } from 'next/server';
import { createMetroCity } from '@/lib/metroStore';
import { metroJson, metroOptionsResponse } from '@/lib/metroCors';

export async function OPTIONS() {
  return metroOptionsResponse();
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { city, error } = createMetroCity(body);
  if (error || !city) {
    return metroJson({ success: false, message: error || 'Failed to add city' }, 400);
  }
  return metroJson({ success: true, city }, 201);
}
