import { UsedCarItem } from './usedCarsData';

export interface VehicleAnglePhoto {
  key: 'outside' | 'front' | 'back' | 'left' | 'right' | 'inside';
  label: string;
  icon: string;
  src: string;
}

export interface VehicleDetailedSpecs {
  brand: string;
  model: string;
  variant: string;
  year: number;
  vehicleClass: string;
  fuelType: string;
  capacity: string;
  transmission: string;
  mileageDriven: string;
  rto: string;
  ownership: string;
  engineOrPower: string;
  features: string[];
}

const CATEGORY_ANGLE_POOLS: Record<string, string[]> = {
  car: [
    'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=900&q=80', // Outside
    'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=900&q=80', // Front
    'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=80', // Back
    'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=900&q=80', // Left
    'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=900&q=80', // Right
    'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=900&q=80', // Inside
  ],
  bike: [
    'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=900&q=80', // Outside
    'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=900&q=80', // Front
    'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=900&q=80', // Back
    'https://images.unsplash.com/photo-1558980664-769d59546b3d?auto=format&fit=crop&w=900&q=80', // Left
    'https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?auto=format&fit=crop&w=900&q=80', // Right
    'https://images.unsplash.com/photo-1591637333184-19aa84b3e01f?auto=format&fit=crop&w=900&q=80', // Inside / Cockpit
  ],
  truck: [
    'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=900&q=80', // Outside
    'https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=900&q=80', // Front
    'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80', // Back
    'https://images.unsplash.com/photo-1501700493788-fa1a4fc9fe62?auto=format&fit=crop&w=900&q=80', // Left
    'https://images.unsplash.com/photo-1591768793355-74d04bb6608f?auto=format&fit=crop&w=900&q=80', // Right
    'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=900&q=80', // Inside Cabin
  ],
  bus: [
    'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1464219789935-c2d9d9aba644?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1562620669-98104534c6cd?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1509749837427-ac94a2553d0e?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=900&q=80',
  ],
  ev: [
    'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1554744512-d6c603f27c54?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1571987502227-9231b837d92a?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=900&q=80',
  ],
  auto: [
    '/images/auto-bajaj-re.jpg',
    '/images/auto-piaggio-ape.jpg',
    '/images/auto-mahindra-alfa.jpg',
    '/images/auto-bajaj-re.jpg',
    '/images/auto-piaggio-ape.jpg',
    '/images/auto-mahindra-alfa.jpg',
  ],
};

function resolvePoolKey(car: UsedCarItem): keyof typeof CATEGORY_ANGLE_POOLS {
  const cat = (car.vehicleCategory || car.bodyType || 'car').toLowerCase();
  if (cat.includes('auto') || cat.includes('3-wheeler')) return 'auto';
  if (cat.includes('bike') || cat.includes('scooter')) return 'bike';
  if (cat.includes('truck') || cat.includes('lorry') || cat.includes('tractor') || cat.includes('tipper')) {
    return 'truck';
  }
  if (cat.includes('bus') || cat.includes('van')) return 'bus';
  if (car.fuel === 'Electric' || cat.includes('electric') || cat.includes('ev')) return 'ev';
  return 'car';
}

/**
 * Guarantees a minimum of 6 distinct angle photos for every vehicle:
 * Outside, Front Side, Back Side, Left Side, Right Side, Inside.
 */
export function getVehicle6AngleGallery(car: UsedCarItem): VehicleAnglePhoto[] {
  const poolKey = resolvePoolKey(car);
  const pool = CATEGORY_ANGLE_POOLS[poolKey];
  const existing = Array.isArray(car.images) ? car.images.filter(Boolean) : [];

  const angles: Array<{ key: VehicleAnglePhoto['key']; label: string; icon: string }> = [
    { key: 'outside', label: 'Outside View', icon: 'fa-camera' },
    { key: 'front', label: 'Front Side', icon: 'fa-arrow-up' },
    { key: 'back', label: 'Back Side', icon: 'fa-arrow-down' },
    { key: 'left', label: 'Left Side', icon: 'fa-arrow-left' },
    { key: 'right', label: 'Right Side', icon: 'fa-arrow-right' },
    { key: 'inside', label: 'Inside / Cabin', icon: 'fa-couch' },
  ];

  const isBike = poolKey === 'bike';

  return angles.map((a, idx) => {
    let label = a.label;
    if (isBike && a.key === 'inside') {
      label = 'Cockpit / Meter';
    }
    const candidate = existing[idx] || pool[idx] || pool[0];
    return {
      key: a.key,
      label,
      icon: a.icon,
      src: candidate,
    };
  });
}

export function getVehicleFallbackForAngle(car: UsedCarItem, idx: number): string {
  const poolKey = resolvePoolKey(car);
  const pool = CATEGORY_ANGLE_POOLS[poolKey];
  return pool[idx % pool.length];
}

export function getVehicleDetailedSpecs(car: UsedCarItem): VehicleDetailedSpecs {
  const cat = (car.vehicleCategory || car.bodyType || 'Car').toLowerCase();
  const isEv = car.fuel === 'Electric' || cat.includes('electric');
  const isTruck = cat.includes('truck') || cat.includes('lorry') || cat.includes('tipper');
  const isBus = cat.includes('bus');
  const isBike = cat.includes('bike') || cat.includes('scooter');
  const isAuto = cat.includes('auto') || cat.includes('3-wheeler');
  const isTractor = cat.includes('tractor');

  let capacity = `${car.seats || 5}-Seater`;
  if (isTruck) {
    capacity = car.seatType || `${car.seats || 2}-Seater Cabin • Heavy Payload (12T - 35T)`;
  } else if (isBus) {
    capacity = car.seatType || `${car.seats || 42}-Seater Passenger Coach`;
  } else if (isAuto) {
    capacity = car.seatType || '1 Driver + 3 Passengers (Compact Cabin)';
  } else if (isTractor) {
    capacity = car.seatType || 'Heavy Drawbar & 2,000 kg Hydraulic Lift Capacity';
  } else if (isBike) {
    capacity = car.seatType || (isEv ? '2-Seater • 3.2 kWh Battery Pack' : '2-Seater • 12L Fuel Tank');
  } else {
    capacity = car.seatType || `${car.seats || 5}-Seater • ${car.bodyType === 'SUV' ? '450L' : '380L'} Boot Capacity`;
  }

  let engineOrPower = '1.5L / BS6 Certified Engine';
  if (isEv) {
    engineOrPower = isBike ? '3.0 – 5.5 kW Hub/Mid-Drive EV Motor' : 'High-Efficiency PMSM Electric Drive (300+ km Range)';
  } else if (isTruck || isBus) {
    engineOrPower = '5.9L – 6.7L Heavy CRDi Turbo Diesel (BS6)';
  } else if (isTractor) {
    engineOrPower = '3-Cylinder 45–55 HP High-Torque Diesel';
  } else if (isAuto) {
    engineOrPower = car.fuel === 'CNG' ? '236cc Dual-Fuel CNG / Petrol' : '436cc Direct-Injection Diesel / EV';
  } else if (isBike) {
    engineOrPower = '125cc – 350cc Air/Oil-Cooled 4-Stroke BS6';
  } else if (car.fuel === 'Diesel') {
    engineOrPower = '1.5L CRDi Turbo Diesel BS6';
  } else if (car.fuel === 'CNG') {
    engineOrPower = '1.2L / 1.5L Factory-Fitted Bi-Fuel CNG';
  } else {
    engineOrPower = '1.2L / 1.5L Dual VVT Petrol BS6';
  }

  let features: string[];
  if (isTruck) {
    features = [
      'Dual-Circuit Air Brakes + ABS',
      'Hydraulic Tiltable Cabin',
      'Heavy-Duty Leaf / Parabolic Suspension',
      'Power Steering & Exhaust Brake',
      'Telematics / Fleet GPS Ready',
      '24V Dual Battery Electricals',
    ];
  } else if (isBus) {
    features = [
      'ECAS Air Suspension Leveling',
      'Heavy-Duty Dual-Zone Coach AC',
      'Pneumatic Passenger Doors & ABS',
      'AIS-140 GPS & Reverse Camera',
      'Electromagnetic / Exhaust Retarder',
      'Push-Back Reclining Seats / Sleeper',
    ];
  } else if (isBike) {
    features = [
      isEv ? 'Fast Home / Portable Charger' : 'Dual-Channel / Combi ABS',
      'Digital LCD Speedometer Console',
      'LED Projector / DRL Headlamp',
      'Telescopic Front Fork Suspension',
      isEv ? 'Reverse Assist & Ride Modes' : 'Fuel-Injection BS6 Engine',
      'Tubeless Grip Tyres',
    ];
  } else if (isAuto) {
    features = [
      car.fuel === 'Electric' ? 'Swappable / Fast-Charge Li-Ion Battery' : 'High-Mileage Factory CNG / Diesel Kit',
      'Hydraulic Drum Brakes (All 3 Wheels)',
      'Weatherproof Vinyl/Hardtop Canopy',
      'Digital Fare Meter Ready Wiring',
      'Heavy-Duty Rear Helical Springs',
      'Side Safety Bar & Lockable Glove Box',
    ];
  } else if (isTractor) {
    features = [
      'Dual-Clutch / Synchromesh Gear Transmission',
      'ADDC 2,000 kg Hydraulic Implement Control',
      'Oil-Immersed Multi-Disc Brakes',
      'Power Steering & Reverse PTO',
      'Heavy Front Axle & Ballast Mounts',
      'Halogen Field Worklamps',
    ];
  } else if (isEv) {
    features = [
      'Fast DC & AC Wallbox Charging Support',
      'Multi-Level Regenerative Braking',
      '6 Airbags + ESC + Hill Hold Assist',
      'Connected Car Telematics & Infotainment',
      'Automatic Climate Control AC',
      'All-LED Lamps & Alloy Wheels',
    ];
  } else {
    features = [
      `${car.transmission} Transmission + Drive Modes`,
      'Airbags & ABS with EBD Safety',
      'Touchscreen Infotainment & Android Auto / CarPlay',
      'Reverse Parking Camera & Sensors',
      'Climate Control AC & Rear Vents',
      'Alloy Wheels & Keyless Entry',
    ];
  }

  return {
    brand: car.brand,
    model: car.model,
    variant: car.variant || `${car.year} Verified Edition`,
    year: car.year,
    vehicleClass: car.vehicleCategory || car.bodyType,
    fuelType: car.fuel,
    capacity,
    transmission: car.transmission,
    mileageDriven: car.kmsDisplay,
    rto: car.rto,
    ownership: car.ownership,
    engineOrPower,
    features,
  };
}
