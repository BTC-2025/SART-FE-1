import { NextRequest } from 'next/server';
import { setMetroCityMode } from '@/lib/metroStore';
import { metroJson, metroOptionsResponse } from '@/lib/metroCors';

export async function OPTIONS() {
  return metroOptionsResponse();
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ cityId: string }> }
) {
  const { cityId } = await context.params;
  const body = await req.json().catch(() => ({}));
  const mode = body?.dataSource === 'GOV_API' ? 'GOV_API' : 'MANUAL';
  const city = setMetroCityMode(cityId, mode);
  if (!city) {
    return metroJson({ success: false, message: 'City not found' }, 404);
  }
  return metroJson({ success: true, city });
}
