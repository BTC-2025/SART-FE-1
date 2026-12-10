export type FuelKind = 'Petrol' | 'Diesel' | 'CNG' | 'EV DC';

export interface VerifiedFuelStation {
  id: string;
  name: string;
  brand: string;
  brandKey: 'IOCL' | 'BPCL' | 'HPCL' | 'Shell' | 'Tata Power' | 'Jio-bp' | 'Statiq' | 'Zeon' | 'Ather';
  city: string;
  state: string;
  locality: string;
  address: string;
  phone?: string;
  status: string;
  fuels: string[];
  type: 'fuel' | 'ev' | 'both';
  hasCng: boolean;
  hasEv: boolean;
  distanceKm: number;
  distance: string;
  rating: number;
  chargerSpec?: string;
  slotsAvailable?: string;
  lat?: number;
  lon?: number;
  isLiveOsm?: boolean;
}

export interface FuelDayRow {
  date: string;
  shortDate: string;
  isoDate: string;
  petrol: number;
  diesel: number;
  cng: number;
  ev: number;
  price: number;
  change: number;
}

export interface StateFuelSummary {
  name: string;
  slug: string;
  petrol: number;
  diesel: number;
  cng: number;
  ev: number;
  petrolChange: number;
  dieselChange: number;
  cngChange: number;
}

export interface CityFuelSummary {
  name: string;
  slug: string;
  state: string;
  petrol: number;
  diesel: number;
  cng: number;
  ev: number;
  petrolChange: number;
  dieselChange: number;
  cngChange: number;
}

export interface FuelPricesPayload {
  success: boolean;
  message?: string;
  liveDate: string;
  liveDateLong: string;
  revisionTime: string;
  syncedAtIST: string;
  monthName: string;
  source: string;
  isOnlineLive: boolean;
  stationsLiveCount: number;
  fetchedAt: string;
  selectedState: string;
  selectedCity: string;
  selectedFuel: FuelKind;
  currentPrices: {
    petrol: number;
    diesel: number;
    cng: number;
    ev: number;
    petrolChange: number;
    dieselChange: number;
    cngChange: number;
    evChange: number;
    units: {
      Petrol: string;
      Diesel: string;
      CNG: string;
      'EV DC': string;
    };
  };
  trend: {
    title: string;
    monthName: string;
    startDateLabel: string;
    startPrice: number;
    endDateLabel: string;
    endPrice: number;
    highestPrice: number;
    lowestPrice: number;
    unit: string;
  };
  last7Days: FuelDayRow[];
  states: StateFuelSummary[];
  citiesInState: CityFuelSummary[];
  popularCities: CityFuelSummary[];
  stations: VerifiedFuelStation[];
  allLocationsCount: number;
}
