import { NextResponse } from 'next/server';

interface CityFuelRates {
  petrol: number;
  diesel: number;
  cng: number;
  lpg: number;
  change: string;
}

const STATE_CITY_FUEL_RATES: Record<string, Record<string, CityFuelRates>> = {
  'Tamil Nadu': {
    Vellore: { petrol: 101.68, diesel: 93.31, cng: 84.5, lpg: 818.5, change: '0.00' },
    Chennai: { petrol: 100.75, diesel: 92.34, cng: 83.9, lpg: 818.5, change: '0.00' },
    Coimbatore: { petrol: 101.12, diesel: 92.71, cng: 84.2, lpg: 822.0, change: '0.00' },
    Madurai: { petrol: 101.45, diesel: 93.05, cng: 84.6, lpg: 825.0, change: '0.00' },
    Tiruchirappalli: { petrol: 101.32, diesel: 92.94, cng: 84.4, lpg: 824.0, change: '0.00' },
  },
  Maharashtra: {
    Mumbai: { petrol: 103.44, diesel: 89.97, cng: 75.0, lpg: 802.5, change: '0.00' },
    Pune: { petrol: 103.85, diesel: 90.38, cng: 86.0, lpg: 806.0, change: '0.00' },
    Nagpur: { petrol: 104.12, diesel: 90.65, cng: 87.2, lpg: 812.0, change: '0.00' },
  },
  Karnataka: {
    Bengaluru: { petrol: 102.86, diesel: 88.94, cng: 82.5, lpg: 805.5, change: '0.00' },
    Mysuru: { petrol: 102.4, diesel: 88.5, cng: 82.1, lpg: 808.0, change: '0.00' },
    Mangaluru: { petrol: 102.15, diesel: 88.22, cng: 81.9, lpg: 807.0, change: '0.00' },
  },
  Delhi: {
    'New Delhi': { petrol: 94.72, diesel: 87.62, cng: 75.09, lpg: 803.0, change: '0.00' },
    'South Delhi': { petrol: 94.72, diesel: 87.62, cng: 75.09, lpg: 803.0, change: '0.00' },
  },
  Telangana: {
    Hyderabad: { petrol: 107.41, diesel: 95.65, cng: 91.0, lpg: 855.0, change: '0.00' },
    Warangal: { petrol: 107.1, diesel: 95.35, cng: 90.5, lpg: 852.0, change: '0.00' },
  },
  'Andhra Pradesh': {
    Tirupati: { petrol: 109.15, diesel: 97.02, cng: 92.4, lpg: 848.0, change: '0.00' },
    Vijayawada: { petrol: 108.95, diesel: 96.82, cng: 91.8, lpg: 846.0, change: '0.00' },
    Visakhapatnam: { petrol: 108.6, diesel: 96.48, cng: 91.2, lpg: 844.0, change: '0.00' },
  },
  Kerala: {
    Kochi: { petrol: 105.7, diesel: 94.7, cng: 85.0, lpg: 812.0, change: '0.00' },
    Thiruvananthapuram: { petrol: 107.3, diesel: 96.18, cng: 86.2, lpg: 816.0, change: '0.00' },
  },
  Gujarat: {
    Ahmedabad: { petrol: 94.44, diesel: 90.11, cng: 78.9, lpg: 810.0, change: '0.00' },
    Surat: { petrol: 94.31, diesel: 89.99, cng: 78.5, lpg: 808.5, change: '0.00' },
  },
  'West Bengal': {
    Kolkata: { petrol: 104.95, diesel: 91.76, cng: 85.4, lpg: 829.0, change: '0.00' },
  },
  Rajasthan: {
    Jaipur: { petrol: 104.88, diesel: 90.36, cng: 87.0, lpg: 806.5, change: '0.00' },
  },
  'Uttar Pradesh': {
    Lucknow: { petrol: 94.65, diesel: 87.76, cng: 89.2, lpg: 840.5, change: '0.00' },
    Noida: { petrol: 94.87, diesel: 88.01, cng: 79.7, lpg: 800.5, change: '0.00' },
  },
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const selectedState = searchParams.get('state') || 'Tamil Nadu';
  const selectedCity = searchParams.get('city') || 'Vellore';
  const fuelParam = (searchParams.get('fuel') || 'Petrol').toLowerCase();
  const fuelType = (['petrol', 'diesel', 'cng', 'lpg'].includes(fuelParam)
    ? fuelParam
    : 'petrol') as keyof Omit<CityFuelRates, 'change'>;

  // Optional upstream SART backend proxy if configured
  const backendUrl = process.env.SART_BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL;
  if (backendUrl) {
    try {
      const upstream = await fetch(
        `${backendUrl.replace(/\/$/, '')}/api/fuel-prices?state=${encodeURIComponent(selectedState)}&city=${encodeURIComponent(selectedCity)}&fuel=${encodeURIComponent(fuelType)}`,
        { cache: 'no-store', signal: AbortSignal.timeout(4000) }
      );
      if (upstream.ok) {
        const json = await upstream.json().catch(() => null);
        if (json?.success) return NextResponse.json(json, { status: 200 });
      }
    } catch {
      // Fallback to local rates
    }
  }

  const allCitiesFlat = Object.entries(STATE_CITY_FUEL_RATES).flatMap(([state, cities]) =>
    Object.entries(cities).map(([city, rates]) => ({
      name: city,
      slug: city.toLowerCase().replace(/\s+/g, '-'),
      state,
      price: rates[fuelType],
      change: rates.change,
      rates,
    }))
  );

  const stateCitiesMap = STATE_CITY_FUEL_RATES[selectedState] || STATE_CITY_FUEL_RATES['Tamil Nadu'];
  const stateCities = Object.entries(stateCitiesMap).map(([city, rates]) => ({
    name: city,
    slug: city.toLowerCase().replace(/\s+/g, '-'),
    state: selectedState,
    price: rates[fuelType],
    change: rates.change,
    rates,
  }));

  const cityMatch =
    allCitiesFlat.find((c) => c.name.toLowerCase() === selectedCity.toLowerCase()) ||
    stateCities[0] ||
    allCitiesFlat[0];

  const allStates = Object.entries(STATE_CITY_FUEL_RATES).map(([stateName, cities]) => {
    const firstCity = Object.values(cities)[0];
    return {
      name: stateName,
      slug: stateName.toLowerCase().replace(/\s+/g, '-'),
      price: firstCity ? firstCity[fuelType] : null,
      change: firstCity?.change || '0.00',
    };
  });

  const activePrice = cityMatch ? cityMatch.price : 101.68;
  const activeRates = cityMatch?.rates || { petrol: 101.68, diesel: 93.31, cng: 84.5, lpg: 818.5, change: '0.00' };

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - i * 86400000);
    return {
      isoDate: d.toISOString().slice(0, 10),
      date: i === 0 ? 'Today' : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      price: Number(activePrice),
      change: 0,
    };
  });

  return NextResponse.json({
    success: true,
    source: 'sart-fuel-rates',
    selectedState,
    selectedCity: cityMatch?.name || selectedCity,
    fuelType: fuelType.charAt(0).toUpperCase() + fuelType.slice(1),
    states: allStates,
    cities: stateCities,
    citiesInState: stateCities,
    popularCities: allCitiesFlat.slice(0, 12),
    allStates,
    allLocationsCount: allCitiesFlat.length,
    statePrice: allStates.find((s) => s.name.toLowerCase() === selectedState.toLowerCase()) || null,
    cityPrice: cityMatch || null,
    price: activePrice,
    change: activeRates.change,
    currentPrices: {
      petrol: activeRates.petrol,
      petrolChange: 0,
      diesel: activeRates.diesel,
      dieselChange: 0,
      cng: activeRates.cng,
      cngChange: 0,
      lpg: activeRates.lpg,
      lpgChange: 0,
    },
    trend: {
      title: `${fuelType.charAt(0).toUpperCase() + fuelType.slice(1)} Price Trend — ${cityMatch?.name || selectedCity}`,
      startDateLabel: last7Days[last7Days.length - 1]?.date || 'Previous',
      startPrice: Number(activePrice),
      endDateLabel: 'Today',
      endPrice: Number(activePrice),
      unit: '/ Litre',
    },
    historicalPrices: last7Days,
    last7Days,
    updatedAt: new Date().toISOString(),
  });
}
