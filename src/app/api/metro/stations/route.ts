import { NextRequest } from 'next/server';
import { getMetroCity } from '@/lib/metroStore';
import { metroJson, metroOptionsResponse } from '@/lib/metroCors';

export async function OPTIONS() {
  return metroOptionsResponse();
}

export async function GET(req: NextRequest) {
  const cityId = req.nextUrl.searchParams.get('city') || 'HYDERABAD';
  const city = getMetroCity(cityId);
  if (!city) {
    return metroJson({ success: false, message: 'Metro city not found', stations: [] }, 404);
  }
  return metroJson({
    success: true,
    city: {
      id: city.id,
      name: city.name,
      shortName: city.shortName,
      dataSource: city.dataSource,
      operatingHours: city.operatingHours,
    },
    stations: city.stations,
  });
}
