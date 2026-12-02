import { ServiceCategoryDef } from './serviceCatalogData';
import {
  LORRY_ROW_ORDER,
  LORRY_SIDEBAR_CATEGORIES,
  LORRY_TRUCK_SERVICES_CATALOG,
  LorryServiceItem,
} from './lorryServiceCatalogData';
import {
  CAR_ROW_ORDER,
  CAR_SERVICES_CATALOG,
  BIKE_ROW_ORDER,
  BIKE_SERVICES_CATALOG,
  AUTO_ROW_ORDER,
  AUTO_SERVICES_CATALOG,
} from './carBikeAutoServicesData';
import {
  BUS_ROW_ORDER,
  BUS_SERVICES_CATALOG,
  EV_ROW_ORDER,
  EV_SERVICES_CATALOG,
} from './busEvServicesData';

export const VEHICLE_TO_MECHANIC_SLUG: Record<string, string> = {
  Lorry: 'Lorry&Truck',
  Truck: 'Lorry&Truck',
  Car: 'Car&SUV',
  Bike: 'Bike&Scooter',
  Auto: 'Auto',
  Bus: 'Bus',
  EV: 'ElectricVehicle',
  Van: 'Car&SUV',
};

export const MECHANIC_SLUG_TO_VEHICLE: Record<string, string> = {
  'lorry&truck': 'Lorry',
  lorry: 'Lorry',
  truck: 'Lorry',
  'car&suv': 'Car',
  car: 'Car',
  'bike&scooter': 'Bike',
  bike: 'Bike',
  auto: 'Auto',
  bus: 'Bus',
  electricvehicle: 'EV',
  ev: 'EV',
  van: 'Car',
};

export const DEFAULT_VEHICLE_PRESETS: Record<
  string,
  { brand: string; model: string; year: string; fuel: string }
> = {
  Lorry: { brand: 'Ashok Leyland', model: 'Ecomet 1215 HE', year: '2024', fuel: 'Diesel' },
  Car: { brand: 'Honda', model: 'City 5th Gen', year: '2023', fuel: 'Petrol' },
  Bike: { brand: 'Royal Enfield', model: 'Classic 350', year: '2023', fuel: 'Petrol' },
  Auto: { brand: 'Bajaj Auto (RE)', model: 'RE Compact 4S (Petrol/CNG)', year: '2024', fuel: 'CNG' },
  Bus: { brand: 'Ashok Leyland', model: 'Viking Passenger 48-Seater', year: '2024', fuel: 'Diesel' },
  EV: { brand: 'Tata.ev (Nexon/Punch/Tiago)', model: 'Nexon EV MR/LR', year: '2024', fuel: 'Electric' },
  Van: { brand: 'Maruti Suzuki (Eeco/Omni)', model: 'Eeco 5-Seater Std', year: '2024', fuel: 'CNG' },
};

export function resolveMechanicVehicleFromUrl(pathname: string): string | null {
  const decoded = decodeURIComponent(pathname || '').toLowerCase();
  const marker = '/store/mechanicservice/';
  const idx = decoded.indexOf(marker);
  if (idx === -1) return null;
  const segment = decoded.slice(idx + marker.length).split('/')[0].split('?')[0].trim();
  return MECHANIC_SLUG_TO_VEHICLE[segment] || null;
}

export function getSidebarCategoriesForVehicle(vehicleType: string): ServiceCategoryDef[] {
  const norm = (vehicleType || 'Car').toLowerCase();
  if (norm === 'lorry' || norm === 'truck') {
    return LORRY_SIDEBAR_CATEGORIES;
  }
  if (norm === 'ev' || norm === 'electric') {
    return [
      { id: 'All Services', label: 'All Services (9)', icon: 'fa-bolt' },
      { id: 'EV Periodic & HV Battery', label: 'EV Periodic & HV Battery', icon: 'fa-car-battery' },
      { id: 'Charging, Brakes & Suspension', label: 'Charging, Brakes & Tyres', icon: 'fa-plug-circle-bolt' },
      { id: 'Motor, HVAC & HV-Safe Wash', label: 'Motor, HVAC & HV Wash', icon: 'fa-snowflake' },
    ];
  }
  if (norm === 'bike') {
    return [
      { id: 'All Services', label: 'All Services (9)', icon: 'fa-motorcycle' },
      { id: 'Periodic & Tune-Up', label: 'Periodic & Mileage Tune', icon: 'fa-screwdriver-wrench' },
      { id: 'Chain, Clutch & Brakes', label: 'Chain, Clutch & Brakes', icon: 'fa-gears' },
      { id: 'Suspension & Electricals', label: 'Fork, Shock & Electricals', icon: 'fa-car-battery' },
      { id: 'Wash, Rebuild & SOS', label: 'Wash, Engine & Roadside', icon: 'fa-truck-medical' },
    ];
  }
  if (norm === 'auto') {
    return [
      { id: 'All Services', label: 'All Services (9)', icon: 'fa-grip' },
      { id: 'Maintenance, CNG & Brakes', label: 'Daily Service, CNG & Brakes', icon: 'fa-gas-pump' },
      { id: 'Clutch, Suspension & Electrics', label: 'Clutch, Fork & Fare Meter', icon: 'fa-gears' },
      { id: 'Wash, Body & Engine Rebuild', label: 'Wash, Welding & Overhaul', icon: 'fa-sparkles' },
    ];
  }
  if (norm === 'bus') {
    return [
      { id: 'All Services', label: 'All Services (9)', icon: 'fa-bus' },
      { id: 'Fleet Maintenance & Air Brakes', label: 'Fleet, Air Brakes & ECAS', icon: 'fa-compact-disc' },
      { id: 'Coach AC, Gearbox & Electrics', label: 'Coach AC, Gearbox & 24V', icon: 'fa-snowflake' },
      { id: 'Sanitization, BS6 & Engine Swap', label: 'Wash, BS6 & Engine Swap', icon: 'fa-screwdriver-wrench' },
    ];
  }
  // Car & SUV default
  return [
    { id: 'All Services', label: 'All Services (9)', icon: 'fa-car' },
    { id: 'Periodic & Diagnostics', label: 'Periodic & OBD-II Scan', icon: 'fa-screwdriver-wrench' },
    { id: 'Brakes & Suspension', label: 'Brakes & 3D Alignment', icon: 'fa-compact-disc' },
    { id: 'AC & Detailing Wash', label: 'Car AC & Foam Detailing', icon: 'fa-snowflake' },
    { id: 'Clutch, Fuel & Engine', label: 'Clutch, Injector & Engine', icon: 'fa-gears' },
  ];
}

export function getVehicleCatalogAndRows(vehicleType: string): {
  rowOrder: string[];
  items: LorryServiceItem[];
} {
  const norm = (vehicleType || 'Car').toLowerCase();
  if (norm === 'lorry' || norm === 'truck') {
    return { rowOrder: LORRY_ROW_ORDER, items: LORRY_TRUCK_SERVICES_CATALOG };
  }
  if (norm === 'bike') {
    return { rowOrder: BIKE_ROW_ORDER, items: BIKE_SERVICES_CATALOG };
  }
  if (norm === 'auto') {
    return { rowOrder: AUTO_ROW_ORDER, items: AUTO_SERVICES_CATALOG };
  }
  if (norm === 'bus') {
    return { rowOrder: BUS_ROW_ORDER, items: BUS_SERVICES_CATALOG };
  }
  if (norm === 'ev' || norm === 'electric') {
    return { rowOrder: EV_ROW_ORDER, items: EV_SERVICES_CATALOG };
  }
  return { rowOrder: CAR_ROW_ORDER, items: CAR_SERVICES_CATALOG };
}
