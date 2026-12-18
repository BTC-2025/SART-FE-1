import { listMetroCities } from '@/lib/metroStore';
import { metroJson, metroOptionsResponse } from '@/lib/metroCors';

export async function OPTIONS() {
  return metroOptionsResponse();
}

export async function GET() {
  const cities = listMetroCities();
  return metroJson({ success: true, cities });
}
