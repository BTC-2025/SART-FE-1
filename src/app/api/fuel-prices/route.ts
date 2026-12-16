import { NextResponse } from 'next/server';

const INDIAN_API_KEY = 'sk-live-VtGY9CYe8rLq4DRvM6TLSjl7LkKJ9T8nb6tvfAOj';
const INDIAN_API_BASE = 'https://fuel.indianapi.in';

const cache = new Map<string, { data: any; expiresAt: number }>();

async function fetchIndianApi(path: string, ttlMs = 300_000) {
  const now = Date.now();
  const hit = cache.get(path);
  if (hit && hit.expiresAt > now) return hit.data;

  const res = await fetch(`${INDIAN_API_BASE}${path}`, {
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      'x-api-key': INDIAN_API_KEY,
    },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`IndianAPI ${path} returned ${res.status}`);
  const json = await res.json();
  cache.set(path, { data: json, expiresAt: now + ttlMs });
  return json;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const selectedState = searchParams.get('state') || 'Tamil Nadu';
    const selectedCity = searchParams.get('city') || 'Vellore';
    const fuelParam = (searchParams.get('fuel') || 'Petrol').toLowerCase();
    const fuelType = ['petrol', 'diesel', 'cng', 'lpg'].includes(fuelParam) ? fuelParam : 'petrol';

    const [statesRaw, citiesRaw, statePricesRaw, cityPricesRaw, histRaw] = await Promise.all([
      fetchIndianApi('/states', 3_600_000).catch(() => []),
      fetchIndianApi('/cities', 3_600_000).catch(() => []),
      fetchIndianApi(`/live_fuel_price?fuel_type=${fuelType}&location_type=state`, 300_000).catch(() => []),
      fetchIndianApi(`/live_fuel_price?fuel_type=${fuelType}&location_type=city`, 300_000).catch(() => []),
      fetchIndianApi(
        `/historical_fuel_price?fuel_type=${fuelType}&location_type=city&location=${encodeURIComponent(selectedCity)}`,
        300_000
      ).catch(() => []),
    ]);

    const states: string[] = Array.isArray(statesRaw)
      ? statesRaw.map((s: any) => (typeof s === 'string' ? s : s?.name || s?.state || '')).filter(Boolean)
      : [];

    const stateList = Array.isArray(statePricesRaw) ? statePricesRaw : [];
    const cityList = Array.isArray(cityPricesRaw) ? cityPricesRaw : [];

    const stateMatch = stateList.find(
      (item: any) => String(item?.city || item?.state || '').toLowerCase() === selectedState.toLowerCase()
    );
    const cityMatch = cityList.find(
      (item: any) => String(item?.city || '').toLowerCase() === selectedCity.toLowerCase()
    );

    const activePrice = cityMatch?.price ?? stateMatch?.price ?? null;
    const activeChange = cityMatch?.change ?? stateMatch?.change ?? '0.00';

    const mappedCities = cityList
      .map((c: any) => ({
        name: String(c?.city || c?.name || ''),
        slug: String(c?.city || c?.name || '').toLowerCase().replace(/\s+/g, '-'),
        price: c?.price ?? null,
        change: c?.change ?? '0.00',
        state: c?.state || '',
      }))
      .filter((c: any) => c.name);

    const mappedStates = stateList
      .map((s: any) => ({
        name: String(s?.city || s?.state || s?.name || ''),
        slug: String(s?.city || s?.state || s?.name || '').toLowerCase().replace(/\s+/g, '-'),
        price: s?.price ?? null,
        change: s?.change ?? '0.00',
      }))
      .filter((s: any) => s.name);

    const stateFilteredCities = mappedCities.filter(
      (c: any) => !c.state || c.state.toLowerCase() === selectedState.toLowerCase()
    );
    const finalCities = stateFilteredCities.length ? stateFilteredCities : mappedCities;
    const finalStates = states.length
      ? states.map((name) => {
          const match = mappedStates.find((s: any) => s.name.toLowerCase() === name.toLowerCase());
          return {
            name,
            slug: name.toLowerCase().replace(/\s+/g, '-'),
            price: match?.price ?? null,
            change: match?.change ?? '0.00',
          };
        })
      : mappedStates;

    return NextResponse.json({
      success: true,
      source: 'fuel.indianapi.in',
      selectedState,
      selectedCity,
      fuelType: fuelType.charAt(0).toUpperCase() + fuelType.slice(1),
      states: finalStates,
      cities: finalCities,
      citiesInState: finalCities,
      popularCities: mappedCities.slice(0, 12),
      allStates: finalStates,
      allLocationsCount: mappedCities.length,
      statePrice: stateMatch || null,
      cityPrice: cityMatch || null,
      price: activePrice,
      change: activeChange,
      currentPrices: {
        petrol: activePrice !== null ? Number(activePrice) : 0,
        petrolChange: Number(activeChange) || 0,
        diesel: activePrice !== null ? Number(activePrice) : 0,
        dieselChange: Number(activeChange) || 0,
        cng: activePrice !== null ? Number(activePrice) : 0,
        cngChange: Number(activeChange) || 0,
        lpg: activePrice !== null ? Number(activePrice) : 0,
        lpgChange: Number(activeChange) || 0,
      },
      trend: {
        title: `${fuelType.charAt(0).toUpperCase() + fuelType.slice(1)} Price Trend — ${selectedCity}`,
        startDateLabel: Array.isArray(histRaw) && histRaw[0]?.date ? histRaw[0].date : 'Previous',
        startPrice: Array.isArray(histRaw) && histRaw[0]?.price ? Number(histRaw[0].price) : (Number(activePrice) || 0),
        endDateLabel: 'Today',
        endPrice: Number(activePrice) || 0,
        unit: '/ Litre',
      },
      historicalPrices: Array.isArray(histRaw) ? histRaw : [],
      last7Days:
        Array.isArray(histRaw) && histRaw.length
          ? histRaw.slice(0, 7).map((h: any, i: number) => ({
              isoDate: h?.date || new Date(Date.now() - i * 86400000).toISOString().slice(0, 10),
              date: h?.date || 'Today',
              price: Number(h?.price ?? activePrice ?? 0),
              change: Number(h?.change ?? activeChange ?? 0),
            }))
          : [
              {
                isoDate: new Date().toISOString().slice(0, 10),
                date: 'Today',
                price: Number(activePrice) || 0,
                change: Number(activeChange) || 0,
              },
            ],
      updatedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('[Next.js API /api/fuel-prices] IndianAPI error:', err?.message);
    return NextResponse.json(
      {
        success: false,
        message: err?.message || 'Unable to reach fuel.indianapi.in',
      },
      { status: 502 }
    );
  }
}
