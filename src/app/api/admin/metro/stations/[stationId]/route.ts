import { NextRequest } from 'next/server';
import { deleteMetroStation, updateMetroStation } from '@/lib/metroStore';
import { metroJson, metroOptionsResponse } from '@/lib/metroCors';

export async function OPTIONS() {
  return metroOptionsResponse();
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ stationId: string }> }
) {
  const { stationId } = await context.params;
  const body = await req.json().catch(() => ({}));
  const { station, error, status } = updateMetroStation(stationId, body);
  if (error || !station) {
    return metroJson({ success: false, message: error || 'Failed to update station' }, status || 400);
  }
  return metroJson({ success: true, station });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ stationId: string }> }
) {
  const { stationId } = await context.params;
  const { deleted, error, status } = deleteMetroStation(stationId);
  if (error || !deleted) {
    return metroJson({ success: false, message: error || 'Failed to delete station' }, status || 400);
  }
  return metroJson({ success: true, message: 'Station soft-deleted' });
}
