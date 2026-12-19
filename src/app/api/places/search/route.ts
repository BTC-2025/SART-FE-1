import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') || '').trim();
  if (!q) {
    return NextResponse.json({ success: true, places: [] });
  }

  const googleKey =
    process.env.GOOGLE_MAPS_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';

  if (googleKey) {
    try {
      const gUrl = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(q)}&components=country:in&key=${encodeURIComponent(googleKey)}`;
      const gRes = await fetch(gUrl, { cache: 'no-store' });
      if (gRes.ok) {
        const gData = await gRes.json();
        if (Array.isArray(gData?.predictions) && gData.predictions.length > 0) {
          const places = gData.predictions.map((p: any) => ({
            name: p.structured_formatting?.main_text || p.description?.split(',')[0]?.trim() || q,
            state: p.structured_formatting?.secondary_text || 'India',
            description: p.description || '',
            isOnlineResult: true,
          }));
          return NextResponse.json({ success: true, source: 'google_places', places });
        }
      }
    } catch {
      /* fallback to Nominatim */
    }
  }

  try {
    const nUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&countrycodes=in&limit=15&addressdetails=1`;
    const nRes = await fetch(nUrl, {
      headers: { 'User-Agent': 'SART-Transport-App/1.0' },
      cache: 'no-store',
    });
    if (nRes.ok) {
      const data = await nRes.json();
      if (Array.isArray(data)) {
        const places = data.map((item: any) => ({
          name: item.name || item.display_name?.split(',')[0]?.trim() || q,
          state:
            [item.address?.city || item.address?.town || item.address?.county, item.address?.state]
              .filter(Boolean)
              .join(', ') || 'India',
          description: item.display_name || '',
          isOnlineResult: true,
        }));
        return NextResponse.json({ success: true, source: 'map_places', places });
      }
    }
  } catch {
    /* ignore */
  }

  return NextResponse.json({ success: true, places: [] });
}
