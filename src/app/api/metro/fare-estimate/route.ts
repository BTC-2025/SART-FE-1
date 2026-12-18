import { NextRequest } from 'next/server';
import { estimateMetroFare } from '@/lib/metroStore';
import { metroJson, metroOptionsResponse } from '@/lib/metroCors';

export async function OPTIONS() {
  return metroOptionsResponse();
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const estimate = estimateMetroFare(body?.cityId, body?.originId, body?.destId);
  if (!estimate) {
    return metroJson({ success: false, message: 'Invalid city or station pair' }, 400);
  }
  return metroJson({ success: true, estimate });
}
