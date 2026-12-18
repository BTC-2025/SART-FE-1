import { NextRequest } from 'next/server';
import { updateMetroFare } from '@/lib/metroStore';
import { metroJson, metroOptionsResponse } from '@/lib/metroCors';

export async function OPTIONS() {
  return metroOptionsResponse();
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ fareId: string }> }
) {
  const { fareId } = await context.params;
  const body = await req.json().catch(() => ({}));
  const { fare, error, status } = updateMetroFare(fareId, body);
  if (error || !fare) {
    return metroJson({ success: false, message: error || 'Failed to update fare' }, status || 400);
  }
  return metroJson({ success: true, fare });
}
