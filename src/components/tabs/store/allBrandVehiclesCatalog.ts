import { UsedCarItem } from './usedCarsData';
import {
  CAR_BRANDS_DATA,
  BIKE_BRANDS_DATA,
  BrandInfo,
  VehicleCategoryType
} from './vehicleBrandsModelsData';
import {
  TRUCK_BRANDS_DATA,
  AUTO_BRANDS_DATA,
  BUS_BRANDS_DATA,
  TRACTOR_BRANDS_DATA,
  COMMERCIAL_VAN_BRANDS_DATA
} from './commercialVehiclesData';

export function buildVehicleImageUrl(brand: string, model: string, type: string): string {
  const params = new URLSearchParams();
  if (brand) params.set('brand', brand);
  if (model) params.set('model', model);
  if (type) params.set('type', type);
  return `/api/vehicle-image?${params.toString()}`;
}

function hashNumber(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function formatLakhsOrRupees(rawPrice: number): string {
  if (rawPrice >= 10000000) {
    return `₹${(rawPrice / 10000000).toFixed(2)} Cr`;
  }
  if (rawPrice >= 100000) {
    return `₹${(rawPrice / 100000).toFixed(2)} L`;
  }
  return `₹${rawPrice.toLocaleString('en-IN')}`;
}

function getSegmentPriceAndMeta(
  brandName: string,
  modelName: string,
  brandInfo: BrandInfo,
  cat: VehicleCategoryType,
  seed: number
): {
  rawPrice: number;
  fuel: 'Petrol' | 'Diesel' | 'CNG' | 'Electric';
  transmission: 'Manual' | 'Automatic';
  bodyType: UsedCarItem['bodyType'];
  seats: number;
  seatType: string;
} {
  const mLower = modelName.toLowerCase();
  const isEv =
    brandInfo.category === 'electric' ||
    mLower.includes('ev') ||
    mLower.includes('electric') ||
    mLower.includes('e-city') ||
    mLower.includes('e-xtra') ||
    mLower.includes('e-alfa') ||
    mLower.includes('ioniq') ||
    mLower.includes('taycan') ||
    mLower.includes('model ') ||
    mLower.includes('cybertruck') ||
    mLower.includes('e-tron') ||
    mLower.includes('eq');

  if (cat === 'Bike') {
    const isSuperbike = brandInfo.category === 'performance' || brandName === 'Harley-Davidson' || brandName === 'BMW Motorrad';
    const rawPrice = isSuperbike
      ? 450000 + (seed % 14) * 85000
      : brandInfo.category === 'retro'
        ? 145000 + (seed % 8) * 18000
        : isEv
          ? 78000 + (seed % 6) * 14000
          : 58000 + (seed % 12) * 12000;
    return {
      rawPrice,
      fuel: isEv ? 'Electric' : 'Petrol',
      transmission: isEv || mLower.includes('activa') || mLower.includes('jupiter') || mLower.includes('access') ? 'Automatic' : 'Manual',
      bodyType: 'SUV',
      seats: 2,
      seatType: '2-Seater Ergonomic Touring Saddle'
    };
  }

  if (cat === 'Truck') {
    return {
      rawPrice: 680000 + (seed % 18) * 145000,
      fuel: isEv ? 'Electric' : 'Diesel',
      transmission: 'Manual',
      bodyType: 'Pickup Truck',
      seats: 2,
      seatType: '2-Seater Heavy-Duty Air-Suspended Cabin'
    };
  }

  if (cat === 'Auto') {
    return {
      rawPrice: 145000 + (seed % 8) * 24000,
      fuel: isEv ? 'Electric' : 'CNG',
      transmission: isEv ? 'Automatic' : 'Manual',
      bodyType: 'Minivan',
      seats: 4,
      seatType: '3+1 Passenger Cushioned Canopy Cabin'
    };
  }

  if (cat === 'Bus') {
    return {
      rawPrice: 1450000 + (seed % 14) * 280000,
      fuel: isEv ? 'Electric' : 'Diesel',
      transmission: isEv ? 'Automatic' : 'Manual',
      bodyType: 'Minivan',
      seats: 40,
      seatType: '40-Seater High-Back Reclining Coach'
    };
  }

  if (cat === 'Tractor') {
    return {
      rawPrice: 460000 + (seed % 12) * 85000,
      fuel: 'Diesel',
      transmission: 'Manual',
      bodyType: 'Pickup Truck',
      seats: 1,
      seatType: 'Hydraulic Cushioned Operator Seat'
    };
  }

  if (cat === 'Van') {
    return {
      rawPrice: 480000 + (seed % 10) * 95000,
      fuel: isEv ? 'Electric' : seed % 3 === 0 ? 'CNG' : 'Diesel',
      transmission: isEv ? 'Automatic' : 'Manual',
      bodyType: 'Minivan',
      seats: 7,
      seatType: '7-Seater / Cargo Configurable Van Cabin'
    };
  }

  // Personal Cars & SUVs
  const isLuxury = brandInfo.category === 'luxury';
  const rawPrice = isLuxury
    ? 2650000 + (seed % 16) * 350000
    : isEv
      ? 980000 + (seed % 10) * 180000
      : 420000 + (seed % 14) * 85000;

  const isSuv =
    mLower.includes('suv') ||
    mLower.includes('creta') ||
    mLower.includes('seltos') ||
    mLower.includes('nexon') ||
    mLower.includes('harrier') ||
    mLower.includes('safari') ||
    mLower.includes('scorpio') ||
    mLower.includes('thar') ||
    mLower.includes('xuv') ||
    mLower.includes('fortuner') ||
    mLower.includes('brezza') ||
    mLower.includes('vitara') ||
    mLower.includes('x1') ||
    mLower.includes('x3') ||
    mLower.includes('x5') ||
    mLower.includes('q3') ||
    mLower.includes('q5') ||
    mLower.includes('q7') ||
    mLower.includes('gla') ||
    mLower.includes('glc') ||
    mLower.includes('defender') ||
    mLower.includes('hector');

  const seatsNum = isSuv && seed % 2 === 0 ? 7 : 5;
  const bodyType = isSuv ? 'SUV' : mLower.includes('sedan') || mLower.includes('city') || mLower.includes('verna') || mLower.includes('dzire') ? 'Sedan' : 'Hatchback';
  return {
    rawPrice,
    fuel: isEv ? 'Electric' : seed % 3 === 0 ? 'Diesel' : 'Petrol',
    transmission: isLuxury || isEv || seed % 2 === 0 ? 'Automatic' : 'Manual',
    bodyType,
    seats: seatsNum,
    seatType: `${seatsNum}-Seater Fabric / Dual-tone Leatherette`
  };
}

const CITIES_POOL = [
  { city: 'Anna Nagar, Chennai', rto: 'TN02', state: 'Tamil Nadu' },
  { city: 'Velachery, Chennai', rto: 'TN09', state: 'Tamil Nadu' },
  { city: 'Katpadi, Vellore', rto: 'TN23', state: 'Tamil Nadu' },
  { city: 'RS Puram, Coimbatore', rto: 'TN37', state: 'Tamil Nadu' },
  { city: 'Indiranagar, Bengaluru', rto: 'KA03', state: 'Karnataka' },
  { city: 'Andheri West, Mumbai', rto: 'MH02', state: 'Maharashtra' },
  { city: 'Kothrud, Pune', rto: 'MH12', state: 'Maharashtra' },
  { city: 'Jubilee Hills, Hyderabad', rto: 'TS09', state: 'Telangana' },
  { city: 'Dwarka, New Delhi', rto: 'DL09', state: 'Delhi NCR' }
];

function generateFromBrandMap(
  brandMap: Record<string, BrandInfo>,
  cat: VehicleCategoryType,
  prefix: string
): UsedCarItem[] {
  const items: UsedCarItem[] = [];

  Object.entries(brandMap).forEach(([brandKey, brandInfo]) => {
    brandInfo.models.forEach((modelName, idx) => {
      const seed = hashNumber(`${cat}|${brandKey}|${modelName}`);
      const year = 2020 + (seed % 6); // 2020 - 2025
      const kms = 3500 + (seed % 48) * 1100;
      const loc = CITIES_POOL[seed % CITIES_POOL.length];
      const meta = getSegmentPriceAndMeta(brandKey, modelName, brandInfo, cat, seed);
      const emiAmt = Math.round(meta.rawPrice / 48);
      const saveAmt = meta.rawPrice > 1000000 ? 35000 : meta.rawPrice > 300000 ? 18000 : 8000;
      const autoPhotos = [
        '/images/auto-bajaj-re.jpg',
        '/images/auto-piaggio-ape.jpg',
        '/images/auto-mahindra-alfa.jpg'
      ];
      let autoPrimary = autoPhotos[idx % autoPhotos.length];
      if (brandKey.toLowerCase().includes('piaggio')) autoPrimary = '/images/auto-piaggio-ape.jpg';
      else if (brandKey.toLowerCase().includes('mahindra')) autoPrimary = '/images/auto-mahindra-alfa.jpg';
      else if (brandKey.toLowerCase().includes('bajaj')) autoPrimary = '/images/auto-bajaj-re.jpg';

      const imgUrl = cat === 'Auto' ? autoPrimary : buildVehicleImageUrl(brandKey, modelName, cat);
      const itemImages =
        cat === 'Auto'
          ? [autoPrimary, ...autoPhotos.filter((p) => p !== autoPrimary)]
          : [imgUrl];

      items.push({
        id: `${prefix}-${brandKey.toLowerCase().replace(/[^a-z0-9]/g, '')}-${idx}`,
        vehicleCategory: cat,
        name: `${year} ${brandKey} ${modelName}`,
        brand: brandKey,
        brandLogo: brandInfo.logo,
        model: modelName,
        variant: meta.fuel === 'Electric' ? 'EV Top Variant' : 'Verified Edition',
        year,
        price: formatLakhsOrRupees(meta.rawPrice),
        rawPrice: meta.rawPrice,
        emi: `₹${emiAmt.toLocaleString('en-IN')}/m`,
        kms,
        kmsDisplay: `${kms.toLocaleString('en-IN')} km`,
        fuel: meta.fuel,
        transmission: meta.transmission,
        rto: loc.rto,
        rtoState: loc.state,
        ownership: seed % 3 === 0 ? 'Second owner' : 'First owner',
        bodyType: meta.bodyType,
        seats: meta.seats,
        seatType: meta.seatType,
        sellerType: seed % 2 === 0 ? 'Partner Cars' : 'Direct Owner Cars',
        isCertified: true,
        isPriceDrop: seed % 4 === 0,
        isLuxury: brandInfo.category === 'luxury',
        badges: ['Certified', 'Warranty', 'RC transfer'],
        saveAmount: `Save ₹${saveAmt >= 1000 ? `${Math.round(saveAmt / 1000)}k` : saveAmt}`,
        partnerTag: brandInfo.category === 'electric' ? 'EV Verified' : 'Partner',
        images: itemImages,
        location: loc.city,
        sellerDetails: {
          name: `${brandKey} Certified Hub - ${loc.city.split(',')[0]}`,
          type: '',
          phone: '+91 98401 23456',
          verified: true,
          address: `${loc.city}, India`,
          rating: 4.8,
          inspectionScore: '200-Point Inspected • Verified Documents'
        }
      });
    });
  });

  return items;
}

export const ALL_BRAND_CAR_CATALOG: UsedCarItem[] = generateFromBrandMap(CAR_BRANDS_DATA, 'Car', 'cat-car');
export const ALL_BRAND_BIKE_CATALOG: UsedCarItem[] = generateFromBrandMap(BIKE_BRANDS_DATA, 'Bike', 'cat-bike');
export const ALL_BRAND_TRUCK_CATALOG: UsedCarItem[] = generateFromBrandMap(TRUCK_BRANDS_DATA, 'Truck', 'cat-truck');
export const ALL_BRAND_AUTO_CATALOG: UsedCarItem[] = generateFromBrandMap(AUTO_BRANDS_DATA, 'Auto', 'cat-auto');
export const ALL_BRAND_BUS_CATALOG: UsedCarItem[] = generateFromBrandMap(BUS_BRANDS_DATA, 'Bus', 'cat-bus');
export const ALL_BRAND_TRACTOR_CATALOG: UsedCarItem[] = generateFromBrandMap(TRACTOR_BRANDS_DATA, 'Tractor', 'cat-tractor');
export const ALL_BRAND_VAN_CATALOG: UsedCarItem[] = generateFromBrandMap(COMMERCIAL_VAN_BRANDS_DATA, 'Van', 'cat-van');

export const FULL_INDIA_VEHICLE_CATALOG: UsedCarItem[] = [
  ...ALL_BRAND_CAR_CATALOG,
  ...ALL_BRAND_BIKE_CATALOG,
  ...ALL_BRAND_VAN_CATALOG,
  ...ALL_BRAND_BUS_CATALOG,
  ...ALL_BRAND_TRUCK_CATALOG,
  ...ALL_BRAND_TRACTOR_CATALOG,
  ...ALL_BRAND_AUTO_CATALOG
];
