import { COMPARISON_VEHICLES, ComparisonVehicle } from '../storeData';
import { UsedCarItem } from './usedCarsData';
import {
  VehicleCategoryType,
} from './vehicleBrandsModelsData';
import {
  ALL_BRAND_CAR_CATALOG,
  ALL_BRAND_BIKE_CATALOG,
  ALL_BRAND_TRUCK_CATALOG,
  ALL_BRAND_AUTO_CATALOG,
  ALL_BRAND_BUS_CATALOG,
  ALL_BRAND_TRACTOR_CATALOG,
  ALL_BRAND_VAN_CATALOG,
} from './allBrandVehiclesCatalog';

export interface CompareCategoryDef {
  id: VehicleCategoryType;
  label: string;
  shortLabel: string;
  icon: string;
  desc: string;
}

export const COMPARE_9_CATEGORIES: CompareCategoryDef[] = [
  { id: 'All', label: 'All Vehicles', shortLabel: 'All Vehicles', icon: 'fa-solid fa-shapes', desc: 'All personal & commercial vehicles' },
  { id: 'Car', label: 'Cars & SUVs', shortLabel: 'Cars & SUVs', icon: 'fa-solid fa-car-side', desc: 'Hatchbacks, Sedans, SUVs & MUVs' },
  { id: 'Bike', label: 'Bikes & Scooters', shortLabel: 'Bikes & Scooters', icon: 'fa-solid fa-motorcycle', desc: 'Commuter, Sports, Scooters & Cruisers' },
  { id: 'Van', label: 'Commercial Vans', shortLabel: 'Vans', icon: 'fa-solid fa-van-shuttle', desc: 'Delivery vans & passenger shuttles' },
  { id: 'Bus', label: 'Buses', shortLabel: 'Buses', icon: 'fa-solid fa-bus', desc: 'Staff, school & luxury tourist coaches' },
  { id: 'Truck', label: 'Trucks / Lorries', shortLabel: 'Trucks', icon: 'fa-solid fa-truck-moving', desc: 'Pickups, tippers & heavy haulage trucks' },
  { id: 'Tractor', label: 'Agri Tractors', shortLabel: 'Tractors', icon: 'fa-solid fa-tractor', desc: 'Farm tractors & construction JCB equipment' },
  { id: 'Auto', label: '3-Wheelers', shortLabel: 'Auto', icon: 'fa-solid fa-trailer', desc: 'Passenger auto & cargo loader e-rickshaws' },
  { id: 'Electric', label: 'Electric (EV)', shortLabel: 'Electric (EV)', icon: 'fa-solid fa-bolt', desc: '100% Zero-emission electric fleet' },
];

export interface ExtendedComparisonVehicle extends ComparisonVehicle {
  vehicleClass: VehicleCategoryType;
  transmission: string;
  fuelCapacity: string;
  suspension: string;
  gvw: string;
}

function enrichDetailedSpecs(
  item: ComparisonVehicle,
  vehicleClass: VehicleCategoryType,
  rawSeats?: number
): {
  engine: string;
  power: string;
  mileage: string;
  transmission: string;
  fuelCapacity: string;
  safety: string;
  airbags: string;
  seating: string;
  suspension: string;
  gvw: string;
} {
  const lower = `${item.brand} ${item.name}`.toLowerCase();
  const isEv = vehicleClass === 'Electric' || item.category === 'EV' || lower.includes('ev') || lower.includes('electric');

  if (vehicleClass === 'Bus') {
    const isAshok = lower.includes('ashok');
    const isVolvo = lower.includes('volvo');
    const isUrban = lower.includes('ultra') || lower.includes('starbus') || lower.includes('city');
    return {
      engine: isEv
        ? 'High-Torque Zero-Emission Bus Drive (250 kW)'
        : isAshok
          ? 'Heavy BS6 Diesel Powertrain (H-Series 6-Cyl)'
          : isVolvo
            ? 'Volvo D8K 350 HP Euro-VI'
            : 'Heavy BS6 Diesel Powertrain (Cummins ISBe 5.9L)',
      power: isEv ? '250 kW / 2,400 Nm Instant Torque' : '220 - 320 HP Coach Drive',
      mileage: isEv ? '200 - 240 km Range' : isAshok ? '3.5 - 4.5 kmpl' : '4.2 - 7.5 kmpl',
      transmission: isAshok ? 'Manual 6-Speed / Automated Manual' : 'Manual 6-Speed / Automatic (Optional)',
      fuelCapacity: isEv ? '250 kWh LFP Battery Pack' : isAshok ? '350 L Diesel / 40 L DEF' : '300 L Diesel / 60 L DEF',
      safety: 'Full Air Brakes + ABS + EBD + Fleet GPS',
      airbags: 'Heavy Duty Modular Chassis',
      seating: isAshok ? '45-Seater Full Coach' : isUrban ? '40-Seater Urban Coach' : `${rawSeats || 42}-Seater Luxury Coach`,
      suspension: 'Front Parabolic Leaf, Rear Air Suspension',
      gvw: isVolvo ? '18,500 kg' : '20,200 kg',
    };
  }

  if (vehicleClass === 'Truck') {
    return {
      engine: isEv ? 'Heavy Electric Axle Drive' : lower.includes('ashok') ? 'Ashok H-Series 6-Cyl i-Gen6 Diesel' : 'Cummins ISBe 6.7L Heavy BS6 Diesel',
      power: '180 - 280 HP Heavy Torque',
      mileage: isEv ? '180 km Range' : '3.5 - 5.2 kmpl',
      transmission: '6-Speed / 9-Speed Heavy Synchromesh',
      fuelCapacity: isEv ? '230 kWh LFP Pack' : '365 L Diesel / 50 L DEF',
      safety: 'Full Air Brakes + ABS + Exhaust Brake',
      airbags: 'Heavy Ladder-Frame C-Channel Chassis',
      seating: '2-Seater Hydraulic Tilt Cabin',
      suspension: 'Semi-Elliptical Multi-Leaf Heavy Springs',
      gvw: '28,000 kg',
    };
  }

  if (vehicleClass === 'Tractor') {
    return {
      engine: '3-Cyl / 4-Cyl 50 HP High-Torque BS4 Diesel',
      power: '45 - 55 HP • Dual Speed PTO',
      mileage: '3.8 - 4.5 L/hr',
      transmission: '8 Forward + 2 Reverse Constant Mesh',
      fuelCapacity: '60 L Diesel Fuel Tank',
      safety: 'Oil-Immersed Multi-Disc Brakes + ROPS',
      airbags: 'Heavy Cast-Iron Transmission & Axle Housing',
      seating: '1-Seater Adjustable Operator Seat',
      suspension: 'Heavy-Duty Solid Front Axle',
      gvw: '2,150 kg',
    };
  }

  if (vehicleClass === 'Van') {
    return {
      engine: lower.includes('traveller') ? 'FM2.6 CR ED Turbo Diesel BS6' : '1.2L K-Series Petrol / Factory CNG',
      power: lower.includes('traveller') ? '115 HP / 350 Nm' : '81 PS / 104 Nm',
      mileage: lower.includes('traveller') ? '12.5 kmpl' : '20.2 kmpl / 27.0 km/kg',
      transmission: '5-Speed Manual Gearbox',
      fuelCapacity: lower.includes('traveller') ? '70 L Diesel / 12 L DEF' : '40 L Petrol / 65 L CNG Water Eq.',
      safety: 'ABS with EBD + Dual Airbags',
      airbags: 'Monocoque Steel Commercial Body',
      seating: lower.includes('traveller') ? '13-17 Seater Luxury Van' : '7-Seater Multi-Utility Van',
      suspension: 'McPherson Front, Heavy Leaf Rear',
      gvw: lower.includes('traveller') ? '3,550 kg' : '1,540 kg',
    };
  }

  if (vehicleClass === 'Auto') {
    return {
      engine: item.engine || (isEv ? 'AC Induction Motor / 7.37 kWh Li-ion' : '236cc 4-Stroke BS6 CNG / Diesel'),
      power: item.power || '10.2 HP / 17.5 Nm',
      mileage: item.mileage || (isEv ? '130 km Range' : '36 km/kg'),
      transmission: isEv ? 'Direct-Drive Automatic' : '4-Speed Constant Mesh Hand-Shift',
      fuelCapacity: isEv ? '7.37 kWh Li-ion Battery' : '40 L CNG Cylinder / 8 L Petrol',
      safety: item.safety || 'Twin-Circuit Hydraulic Drum Brakes',
      airbags: 'High-Rigidity Pressed Steel Monocoque',
      seating: item.seating || 'Driver + 3 Passenger Cabin',
      suspension: 'Leading-Link Helical Spring & Dampers',
      gvw: '685 kg',
    };
  }

  if (vehicleClass === 'Bike') {
    const isScooter = item.category === 'Scooter' || lower.includes('activa') || lower.includes('jupiter') || lower.includes('ntorq') || lower.includes('ray');
    return {
      engine: item.engine || '125cc - 350cc Air/Oil-Cooled BS6',
      power: item.power || '12 - 27 PS Agile Drive',
      mileage: item.mileage || '42 - 52 kmpl',
      transmission: isScooter || isEv ? 'CVT / Direct Automatic' : '5-Speed / 6-Speed Wet Multi-Plate',
      fuelCapacity: isEv ? '3.4 kWh IP67 Battery' : isScooter ? '5.3 L Fuel Tank' : '13 L Fuel Tank',
      safety: item.safety || 'Disc Brake + Single / Dual-Channel ABS',
      airbags: 'Tubular Diamond / Cradle Frame',
      seating: '2-Seater Ergonomic Saddle',
      suspension: 'Telescopic Front Fork, Mono-Shock / Twin Shock',
      gvw: isScooter ? '118 kg (Kerb)' : '165 kg (Kerb)',
    };
  }

  if (vehicleClass === 'Electric' || isEv) {
    return {
      engine: item.engine || 'Permanent Magnet Synchronous Motor (PMSM)',
      power: item.power || '143 PS / 215 Nm Instant Torque',
      mileage: item.mileage || '365 - 465 km Range',
      transmission: 'Single-Speed Automatic EV Drive',
      fuelCapacity: '40.5 kWh LFP High-Voltage Battery',
      safety: item.safety || '6 Airbags + ESC + Regenerative Braking',
      airbags: 'Reinforced Underbody Battery Safety Cage',
      seating: item.seating || '5-Seater Electric SUV',
      suspension: 'McPherson Strut Front, Twist Beam Rear',
      gvw: '1,920 kg',
    };
  }

  // Default Car & SUV
  return {
    engine: item.engine || '1.5L MPi / 1.5L Turbo / 1.5L Diesel',
    power: item.power || '115 - 160 PS / 253 Nm',
    mileage: item.mileage || '17.4 - 21.8 kmpl',
    transmission: lower.includes('creta') || lower.includes('seltos') ? '6-Speed MT / IVT / 7-Speed DCT' : '5-Speed MT / 6-Speed AT',
    fuelCapacity: '45 - 50 L Fuel Tank',
    safety: item.safety || '6 Airbags + ABS with EBD + ESC',
    airbags: item.airbags || '6 Airbags + High-Strength Steel Frame',
    seating: item.seating || `${rawSeats || 5}-Seater SUV / Sedan`,
    suspension: 'McPherson Strut Front, Coupled Torsion Beam Rear',
    gvw: '1,680 kg',
  };
}

function mapBaseCategoryToClass(v: ComparisonVehicle): VehicleCategoryType {
  if (v.category === 'Car') return 'Car';
  if (v.category === 'Bike' || v.category === 'Scooter') return 'Bike';
  if (v.category === 'EV') return 'Electric';
  if (v.category === 'Auto') return 'Auto';
  if (v.category === 'Commercial') {
    const lower = v.name.toLowerCase();
    if (lower.includes('bus') || lower.includes('coach')) return 'Bus';
    return 'Truck';
  }
  return 'Car';
}

function usedItemToCompareVehicle(
  item: UsedCarItem,
  vehicleClass: VehicleCategoryType
): ExtendedComparisonVehicle {
  const isEv = item.fuel === 'Electric' || vehicleClass === 'Electric';
  const cat: ComparisonVehicle['category'] =
    isEv
      ? 'EV'
      : vehicleClass === 'Bike'
        ? 'Bike'
        : vehicleClass === 'Auto'
          ? 'Auto'
          : vehicleClass === 'Truck' || vehicleClass === 'Bus' || vehicleClass === 'Van' || vehicleClass === 'Tractor'
            ? 'Commercial'
            : 'Car';

  const resolvedClass = isEv && vehicleClass === 'Car' ? 'Electric' : vehicleClass;
  const draft: ComparisonVehicle = {
    id: `ext-${item.id}`,
    name: `${item.brand} ${item.model}`,
    brand: item.brand,
    category: cat,
    price: item.price,
    image: item.images[0] || '/images/sos-road-assist-1.jpg',
    engine: '',
    power: '',
    mileage: '',
    safety: '',
    airbags: '',
    seating: '',
    warranty: '3 Years / Unlimited km',
  };
  const enriched = enrichDetailedSpecs(draft, resolvedClass, item.seats);

  return {
    ...draft,
    vehicleClass: resolvedClass,
    ...enriched,
  };
}

export function buildExtendedComparisonPool(): ExtendedComparisonVehicle[] {
  const baseMapped: ExtendedComparisonVehicle[] = COMPARISON_VEHICLES.map((v) => {
    const cls = mapBaseCategoryToClass(v);
    const enriched = enrichDetailedSpecs(v, cls);
    return {
      ...v,
      vehicleClass: cls,
      ...enriched,
    };
  });

  const seenNames = new Set(baseMapped.map((x) => `${x.brand.toLowerCase()}::${x.name.toLowerCase()}`));

  const extraSources: Array<{ list: UsedCarItem[]; cls: VehicleCategoryType; limit: number }> = [
    { list: ALL_BRAND_VAN_CATALOG, cls: 'Van', limit: 12 },
    { list: ALL_BRAND_BUS_CATALOG, cls: 'Bus', limit: 12 },
    { list: ALL_BRAND_TRUCK_CATALOG, cls: 'Truck', limit: 14 },
    { list: ALL_BRAND_TRACTOR_CATALOG, cls: 'Tractor', limit: 12 },
    { list: ALL_BRAND_AUTO_CATALOG, cls: 'Auto', limit: 10 },
    { list: ALL_BRAND_CAR_CATALOG, cls: 'Car', limit: 24 },
    { list: ALL_BRAND_BIKE_CATALOG, cls: 'Bike', limit: 20 },
  ];

  const extras: ExtendedComparisonVehicle[] = [];
  for (const src of extraSources) {
    let added = 0;
    for (const item of src.list) {
      if (added >= src.limit) break;
      const converted = usedItemToCompareVehicle(item, src.cls);
      const key = `${converted.brand.toLowerCase()}::${converted.name.toLowerCase()}`;
      if (!seenNames.has(key)) {
        seenNames.add(key);
        extras.push(converted);
        added++;
      }
    }
  }

  return [...baseMapped, ...extras];
}

export interface ComparisonPairItem {
  id: string;
  vehicleClass: VehicleCategoryType;
  vA: ExtendedComparisonVehicle;
  vB: ExtendedComparisonVehicle;
}

export function buildDefaultComparisonPairs(
  pool: ExtendedComparisonVehicle[]
): ComparisonPairItem[] {
  const byIdOrFirst = (id: string, cls: VehicleCategoryType, fallbackIdx: number) =>
    pool.find((v) => v.id === id) ||
    pool.filter((v) => v.vehicleClass === cls)[fallbackIdx] ||
    pool[fallbackIdx % pool.length];

  return [
    {
      id: 'pair-car-1',
      vehicleClass: 'Car',
      vA: byIdOrFirst('comp-creta', 'Car', 0),
      vB: byIdOrFirst('comp-seltos', 'Car', 1),
    },
    {
      id: 'pair-car-2',
      vehicleClass: 'Car',
      vA: byIdOrFirst('comp-nexon', 'Car', 2),
      vB: byIdOrFirst('comp-thar', 'Car', 3),
    },
    {
      id: 'pair-bike-1',
      vehicleClass: 'Bike',
      vA: byIdOrFirst('comp-r15', 'Bike', 0),
      vB: byIdOrFirst('comp-rr300', 'Bike', 1),
    },
    {
      id: 'pair-scooter-1',
      vehicleClass: 'Bike',
      vA: byIdOrFirst('comp-activa', 'Bike', 2),
      vB: byIdOrFirst('comp-jupiter', 'Bike', 3),
    },
    {
      id: 'pair-ev-1',
      vehicleClass: 'Electric',
      vA: byIdOrFirst('comp-curvv', 'Electric', 0),
      vB: byIdOrFirst('comp-olas1x', 'Electric', 1),
    },
    {
      id: 'pair-truck-1',
      vehicleClass: 'Truck',
      vA: byIdOrFirst('comp-signa', 'Truck', 0),
      vB: byIdOrFirst('comp-ashok', 'Truck', 1),
    },
    {
      id: 'pair-auto-1',
      vehicleClass: 'Auto',
      vA: byIdOrFirst('comp-bajaj-re', 'Auto', 0),
      vB: byIdOrFirst('comp-mahindra-treo', 'Auto', 1),
    },
    {
      id: 'pair-bus-1',
      vehicleClass: 'Bus',
      vA: byIdOrFirst('', 'Bus', 0),
      vB: byIdOrFirst('', 'Bus', 1),
    },
    {
      id: 'pair-van-1',
      vehicleClass: 'Van',
      vA: byIdOrFirst('', 'Van', 0),
      vB: byIdOrFirst('', 'Van', 1),
    },
    {
      id: 'pair-tractor-1',
      vehicleClass: 'Tractor',
      vA: byIdOrFirst('', 'Tractor', 0),
      vB: byIdOrFirst('', 'Tractor', 1),
    },
  ];
}
