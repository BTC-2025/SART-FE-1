'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { BRANDS_BY_VEHICLE, MODELS_BY_BRAND } from '../storeProductsData';
import { USED_CARS_MOCK_DATA, UsedCarItem } from './usedCarsData';
import { USED_BIKES_MOCK_DATA } from './usedBikesData';
import { USED_COMMERCIAL_MOCK_DATA } from './commercialVehiclesData';
import { FULL_INDIA_VEHICLE_CATALOG } from './allBrandVehiclesCatalog';
import TruckCompareDetailView, { CompareVehicleCandidate } from './TruckCompareDetailView';
import CarCompareDetailView from './CarCompareDetailView';
import BusCompareDetailView from './BusCompareDetailView';
import CompareCategorySections from './CompareCategorySections';

interface StoreCompareHubProps {
  showToast: (msg: string) => void;
  userLocationCity?: string;
  setActiveHubTab?: (tab: any) => void;
  compareSelectedVehicles?: UsedCarItem[];
  setCompareSelectedVehicles?: React.Dispatch<React.SetStateAction<UsedCarItem[]>>;
  openComparePickerForSlot?: (slotIndex: number) => void;
  isComparePickerOpen?: boolean;
  setIsComparePickerOpen?: (open: boolean) => void;
  activeCompareSlot?: number;
  fullVehiclePool?: UsedCarItem[];
  handleSelectVehicleForCompare?: (v: UsedCarItem) => void;
  onAddToCart?: (v: UsedCarItem) => void;
  onBookNow?: (v: UsedCarItem) => void;
}

const VEHICLE_CATEGORIES = [
  'All Vehicles',
  'Cars & SUVs',
  'Bikes & Scooters',
  'Commercial Vans',
  'Buses',
  'Trucks / Lorries',
  'Agri Tractors',
  '3-Wheelers',
  'Electric (EV)'
];

const CATEGORY_TO_PRODUCT_KEY: Record<string, string[]> = {
  'All Vehicles': ['Car', 'Bike', 'Van', 'Bus', 'Lorry', 'Tractor', 'Auto', 'EV'],
  'Cars & SUVs': ['Car'],
  'Bikes & Scooters': ['Bike'],
  'Commercial Vans': ['Van'],
  Buses: ['Bus'],
  'Trucks / Lorries': ['Lorry'],
  'Agri Tractors': ['Tractor'],
  '3-Wheelers': ['Auto'],
  'Electric (EV)': ['EV']
};

const DEFAULT_IMAGES_BY_KEY: Record<string, string> = {
  Car: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80',
  Bike: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=600&q=80',
  Van: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=600&q=80',
  Bus: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80',
  Lorry: 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=600&q=80',
  Tractor: 'https://images.unsplash.com/photo-1592805144716-feeccccef5ac?auto=format&fit=crop&w=600&q=80',
  Auto: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=600&q=80',
  EV: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=600&q=80'
};

interface CompareCandidate {
  id: string;
  brand: string;
  model: string;
  name: string;
  categoryKey: string;
  fuel: string;
  price: string;
  rawPrice: number;
  variant: string;
  bodyType: string;
  transmission: string;
  image: string;
}

export default function StoreCompareHub({
  showToast,
  compareSelectedVehicles = [],
  setCompareSelectedVehicles
}: StoreCompareHubProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All Vehicles');
  const [backendVehicles, setBackendVehicles] = useState<UsedCarItem[]>([]);
  const [slots, setSlots] = useState<(CompareCandidate | null)[]>([null, null, null, null]);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(null);
  const [slotTab, setSlotTab] = useState<'brand' | 'variant'>('brand');
  const [searchQuery, setSearchQuery] = useState('');
  const [showComparisonResult, setShowComparisonResult] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/vehicles', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const list = Array.isArray(data.vehicles) ? data.vehicles : Array.isArray(data.items) ? data.items : Array.isArray(data) ? data : [];
        setBackendVehicles(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const catalogPool = useMemo<CompareCandidate[]>(() => {
    const items: CompareCandidate[] = [];
    const seen = new Set<string>();

    const allSourceVehicles = [
      ...backendVehicles,
      ...USED_CARS_MOCK_DATA,
      ...USED_BIKES_MOCK_DATA,
      ...USED_COMMERCIAL_MOCK_DATA,
      ...FULL_INDIA_VEHICLE_CATALOG,
      ...compareSelectedVehicles
    ];

    allSourceVehicles.forEach((v) => {
      const catKey = v.vehicleCategory || (String(v.bodyType || '').toLowerCase().includes('bike') ? 'Bike' : 'Car');
      const key = `${catKey}|${v.brand}|${v.model || v.name}|${v.variant || 'Std'}`.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      items.push({
        id: v.id,
        brand: v.brand,
        model: v.model || v.name,
        name: v.name || `${v.brand} ${v.model}`,
        categoryKey: catKey,
        fuel: v.fuel || 'Petrol',
        price: v.price || `Rs.${(v.rawPrice / 100000).toFixed(2)} Lakh*`,
        rawPrice: v.rawPrice || 650000,
        variant: v.variant || 'Standard',
        bodyType: v.bodyType || catKey,
        transmission: v.transmission || 'Manual',
        image: v.images?.[0] || DEFAULT_IMAGES_BY_KEY[catKey] || DEFAULT_IMAGES_BY_KEY.Car
      });
    });

    Object.entries(BRANDS_BY_VEHICLE).forEach(([vehKey, brands]) => {
      brands.forEach((brand) => {
        const models = MODELS_BY_BRAND[brand] || [];
        models.forEach((model) => {
          const baseFuel = vehKey === 'EV' ? 'Electric' : vehKey === 'Lorry' || vehKey === 'Bus' || vehKey === 'Tractor' ? 'Diesel' : 'Petrol';
          const basePriceNum =
            vehKey === 'Bike'
              ? 125000
              : vehKey === 'Auto'
                ? 240000
                : vehKey === 'Lorry' || vehKey === 'Bus'
                  ? 2450000
                  : vehKey === 'Tractor'
                    ? 720000
                    : 850000;
          const key = `${vehKey}|${brand}|${model}|standard`.toLowerCase();
          if (seen.has(key)) return;
          seen.add(key);
          items.push({
            id: `cmp-${vehKey}-${brand}-${model}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            brand,
            model,
            name: model,
            categoryKey: vehKey,
            fuel: baseFuel,
            price: `${(basePriceNum / 100000).toFixed(2)} Lakh*`,
            rawPrice: basePriceNum,
            variant: 'Standard',
            bodyType: vehKey,
            transmission: vehKey === 'EV' ? 'Automatic' : 'Manual',
            image: DEFAULT_IMAGES_BY_KEY[vehKey] || DEFAULT_IMAGES_BY_KEY.Car
          });
        });
      });
    });

    const extraCompareModels: CompareCandidate[] = [
      { id: 'al-8x4-tipper', brand: 'Ashok Leyland', model: '8x4 Tipper', name: 'Ashok Leyland 8x4 Tipper', categoryKey: 'Lorry', fuel: 'Diesel', price: '55.00 Lakh*', rawPrice: 5500000, variant: 'Heavy Tipper', bodyType: 'Tipper', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=600&q=80' },
      { id: 'al-10x2-tipper', brand: 'Ashok Leyland', model: '10x2 Tipper', name: 'Ashok Leyland 10x2 Tipper', categoryKey: 'Lorry', fuel: 'Diesel', price: '58.00 Lakh*', rawPrice: 5800000, variant: 'Heavy Tipper', bodyType: 'Tipper', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1586191582151-f73872dfd183?auto=format&fit=crop&w=600&q=80' },
      { id: 'al-boom-pump', brand: 'Ashok Leyland', model: 'Boom Pump', name: 'Ashok Leyland Boom Pump', categoryKey: 'Lorry', fuel: 'Diesel', price: '41.00 Lakh*', rawPrice: 4100000, variant: 'Concrete Pump', bodyType: 'Truck', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=600&q=80' },
      { id: 'al-transit-mixer', brand: 'Ashok Leyland', model: 'Transit Mixers', name: 'Ashok Leyland Transit Mixers', categoryKey: 'Lorry', fuel: 'Diesel', price: '51.00 Lakh*', rawPrice: 5100000, variant: 'Transit Mixer', bodyType: 'Transit Mixer', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1591768793355-74d04bb6608f?auto=format&fit=crop&w=600&q=80' },
      { id: 'al-10x4-tipper', brand: 'Ashok Leyland', model: '10X4 Tipper', name: 'Ashok Leyland 10X4 Tipper', categoryKey: 'Lorry', fuel: 'Diesel', price: '59.00 Lakh*', rawPrice: 5900000, variant: 'Heavy Tipper', bodyType: 'Tipper', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=600&q=80' },
      { id: 'al-bus-sunshine', brand: 'Ashok Leyland Bus', model: 'Sunshine', name: 'Ashok Leyland Sunshine', categoryKey: 'Bus', fuel: 'Diesel', price: '13.50 Lakh*', rawPrice: 1350000, variant: 'School Bus', bodyType: 'Bus', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=600&q=80' },
      { id: 'al-bus-oyster', brand: 'Ashok Leyland Bus', model: 'Oyster', name: 'Ashok Leyland Oyster', categoryKey: 'Bus', fuel: 'Diesel', price: '34.20 Lakh*', rawPrice: 3420000, variant: 'Staff / Intercity', bodyType: 'Bus', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80' },
      { id: 'al-bus-oyster-wide', brand: 'Ashok Leyland Bus', model: 'Oyster Wide', name: 'Ashok Leyland Oyster Wide', categoryKey: 'Bus', fuel: 'Diesel', price: '39.60 Lakh*', rawPrice: 3960000, variant: 'Wide Body AC', bodyType: 'Bus', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80' },
      { id: 'al-bus-oyster-max', brand: 'Ashok Leyland Bus', model: 'Oyster Max', name: 'Ashok Leyland Oyster Max', categoryKey: 'Bus', fuel: 'Diesel', price: '37.50 Lakh*', rawPrice: 3750000, variant: 'Max Capacity', bodyType: 'Bus', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=600&q=80' },
      { id: 'al-bus-garud-135m', brand: 'Ashok Leyland Bus', model: 'GARUD 13.5M', name: 'Ashok Leyland GARUD 13.5M', categoryKey: 'Bus', fuel: 'Diesel', price: '43.90 Lakh*', rawPrice: 4390000, variant: '13.5M Chassis', bodyType: 'Bus', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80' },
      { id: 'al-bus-15m-garud', brand: 'Ashok Leyland Bus', model: '15M Garud', name: 'Ashok Leyland 15M Garud', categoryKey: 'Bus', fuel: 'Diesel', price: '65.40 Lakh*', rawPrice: 6540000, variant: '15M Multi-Axle', bodyType: 'Bus', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80' },
      { id: 'al-bus-lynx-strong', brand: 'Ashok Leyland Bus', model: 'Lynx Strong', name: 'Ashok Leyland Lynx Strong', categoryKey: 'Bus', fuel: 'Diesel', price: '26.60 Lakh*', rawPrice: 2660000, variant: 'Heavy Chassis', bodyType: 'Bus', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=600&q=80' },
      { id: 'al-bus-lynx-smart', brand: 'Ashok Leyland Bus', model: 'Lynx Smart', name: 'Ashok Leyland Lynx Smart', categoryKey: 'Bus', fuel: 'Diesel', price: '22.50 Lakh*', rawPrice: 2250000, variant: 'Smart Chassis', bodyType: 'Bus', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=600&q=80' },
      { id: 'al-bus-garud-12m', brand: 'Ashok Leyland Bus', model: 'GARUD 12M', name: 'Ashok Leyland GARUD 12M', categoryKey: 'Bus', fuel: 'Diesel', price: '36.30 Lakh*', rawPrice: 3630000, variant: '12M Chassis', bodyType: 'Bus', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80' },
      { id: 'al-bus-viking', brand: 'Ashok Leyland Bus', model: 'Viking', name: 'Ashok Leyland Viking', categoryKey: 'Bus', fuel: 'Diesel', price: '33.20 Lakh*', rawPrice: 3320000, variant: 'Intercity Coach', bodyType: 'Bus', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80' },
      { id: 'al-bus-cheetah', brand: 'Ashok Leyland Bus', model: 'Cheetah', name: 'Ashok Leyland Cheetah', categoryKey: 'Bus', fuel: 'Diesel', price: '32.60 Lakh*', rawPrice: 3260000, variant: 'Intercity AC', bodyType: 'Bus', transmission: 'Manual', image: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=600&q=80' }
    ];
    extraCompareModels.forEach((m) => {
      const key = `${m.categoryKey}|${m.brand}|${m.model}|standard`.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        items.push(m);
      }
    });

    return items;
  }, [backendVehicles, compareSelectedVehicles]);

  const filteredPool = useMemo(() => {
    const allowedKeys = CATEGORY_TO_PRODUCT_KEY[selectedCategory] || ['Car'];
    return catalogPool.filter((v) => {
      if (selectedCategory === 'All Vehicles') return true;
      if (allowedKeys.includes(v.categoryKey)) return true;
      const body = `${v.bodyType} ${v.fuel} ${v.name}`.toLowerCase();
      if (selectedCategory === 'Bikes & Scooters') return body.includes('bike') || body.includes('scooter');
      if (selectedCategory === 'Electric (EV)') return body.includes('electric') || body.includes('ev');
      return false;
    });
  }, [catalogPool, selectedCategory]);

  const groupedByBrand = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map: Record<string, CompareCandidate[]> = {};
    filteredPool.forEach((v) => {
      const hay = `${v.brand} ${v.model} ${v.name}`.toLowerCase();
      if (q && !hay.includes(q)) return;
      if (!map[v.brand]) map[v.brand] = [];
      if (!map[v.brand].some((existing) => existing.model.toLowerCase() === v.model.toLowerCase())) {
        map[v.brand].push(v);
      }
    });
    return map;
  }, [filteredPool, searchQuery]);

  const getVariantsForCandidate = (candidate: CompareCandidate | null): CompareCandidate[] => {
    if (!candidate) return [];
    const matching = filteredPool.filter(
      (v) => v.brand.toLowerCase() === candidate.brand.toLowerCase() && v.model.toLowerCase() === candidate.model.toLowerCase()
    );
    if (matching.length >= 2) return matching;
    const basePrice = candidate.rawPrice || 750000;
    return [
      { ...candidate, id: `${candidate.id}-base`, variant: `Smart ${candidate.fuel} MT`, price: `${(basePrice / 100000).toFixed(2)} Lakh*`, rawPrice: basePrice },
      { ...candidate, id: `${candidate.id}-mid`, variant: `Pure ${candidate.fuel} MT`, price: `${((basePrice * 1.15) / 100000).toFixed(2)} Lakh*`, rawPrice: Math.round(basePrice * 1.15) },
      { ...candidate, id: `${candidate.id}-top`, variant: `Top ${candidate.fuel} AT`, transmission: 'Automatic', price: `${((basePrice * 1.3) / 100000).toFixed(2)} Lakh*`, rawPrice: Math.round(basePrice * 1.3) }
    ];
  };

  const handleSelectModel = (slotIdx: number, vehicle: CompareCandidate) => {
    const next = [...slots];
    next[slotIdx] = vehicle;
    setSlots(next);
    setSlotTab('variant');
    setSearchQuery('');
  };

  const handleClearSlot = (slotIdx: number) => {
    const next = [...slots];
    next[slotIdx] = null;
    setSlots(next);
    if (activeSlotIdx === slotIdx) setActiveSlotIdx(null);
  };

  const handleCompareNow = () => {
    const selected = slots.filter((s): s is CompareCandidate => Boolean(s));
    if (selected.length < 2) {
      showToast('Please select at least 2 vehicles to compare.');
      return;
    }
    setShowComparisonResult(true);
    if (setCompareSelectedVehicles) {
      setCompareSelectedVehicles(selected as unknown as UsedCarItem[]);
    }
    const slug = selected.map((v) => `${v.brand}-${v.model}`.replace(/\s+/g, '-')).join('-vs-');
    if (typeof window !== 'undefined') {
      window.history.pushState({ storeTab: 'finance_insurance' }, '', `/store/CompareVehicles/${encodeURIComponent(slug)}`);
    }
  };

  const selectedVehicles = slots.filter((s): s is CompareCandidate => Boolean(s));

  useEffect(() => {
    if (typeof window === 'undefined' || catalogPool.length === 0) return;
    const prefix = '/store/comparevehicles/';
    const pathLower = window.location.pathname.toLowerCase();
    if (!pathLower.startsWith(prefix)) return;
    const rawSlug = decodeURIComponent(window.location.pathname.slice(prefix.length)).replace(/\/$/, '');
    if (!rawSlug) return;
    if (!rawSlug.includes('-vs-')) {
      const slugNorm = rawSlug.toLowerCase().replace(/[^a-z0-9]+/g, '');
      const matchedCat = VEHICLE_CATEGORIES.find(
        (cat) => cat.toLowerCase().replace(/[^a-z0-9]+/g, '') === slugNorm
      );
      if (matchedCat) setSelectedCategory(matchedCat);
      return;
    }
    const parts = rawSlug.split('-vs-');
    const matched = parts.map((part) => {
      const normalized = part.toLowerCase().replace(/-/g, ' ').trim();
      return (
        catalogPool.find((c) => `${c.brand} ${c.model}`.toLowerCase() === normalized) ||
        catalogPool.find((c) => normalized.includes(c.model.toLowerCase())) ||
        null
      );
    });
    const valid = matched.filter((m): m is CompareCandidate => Boolean(m));
    if (valid.length >= 2) {
      setSlots([valid[0] || null, valid[1] || null, valid[2] || null, valid[3] || null]);
      setShowComparisonResult(true);
    }
  }, [catalogPool]);

  const isTruckComparison =
    selectedCategory === 'Trucks / Lorries' ||
    selectedVehicles.some((v) => v.categoryKey === 'Lorry' || v.bodyType.toLowerCase().includes('truck'));

  const isBusComparison =
    selectedCategory === 'Buses' ||
    selectedVehicles.some((v) => v.categoryKey === 'Bus' || v.bodyType.toLowerCase().includes('bus'));

  if (showComparisonResult && selectedVehicles.length >= 2) {
    if (isTruckComparison) {
      return (
        <TruckCompareDetailView
          vehicles={selectedVehicles as CompareVehicleCandidate[]}
          allPool={catalogPool as CompareVehicleCandidate[]}
          showToast={showToast}
          onBack={() => {
            setShowComparisonResult(false);
            if (typeof window !== 'undefined') {
              window.history.pushState({ storeTab: 'finance_insurance' }, '', '/store/CompareVehicles');
            }
          }}
          onSelectPair={(vA, vB) => {
            setSlots([vA, vB, null, null]);
            const slug = `${vA.brand}-${vA.model}-vs-${vB.brand}-${vB.model}`.replace(/\s+/g, '-');
            if (typeof window !== 'undefined') {
              window.history.pushState({ storeTab: 'finance_insurance' }, '', `/store/CompareVehicles/${encodeURIComponent(slug)}`);
            }
          }}
        />
      );
    }

    if (isBusComparison) {
      return (
        <BusCompareDetailView
          vehicles={selectedVehicles as CompareVehicleCandidate[]}
          allPool={catalogPool as CompareVehicleCandidate[]}
          showToast={showToast}
          onBack={() => {
            setShowComparisonResult(false);
            if (typeof window !== 'undefined') {
              window.history.pushState({ storeTab: 'finance_insurance' }, '', '/store/CompareVehicles');
            }
          }}
          onSelectPair={(vA, vB) => {
            setSlots([vA, vB, null, null]);
            const slug = `${vA.brand}-${vA.model}-vs-${vB.brand}-${vB.model}`.replace(/\s+/g, '-');
            if (typeof window !== 'undefined') {
              window.history.pushState({ storeTab: 'finance_insurance' }, '', `/store/CompareVehicles/${encodeURIComponent(slug)}`);
            }
          }}
        />
      );
    }

    return (
      <CarCompareDetailView
        vehicles={selectedVehicles as CompareVehicleCandidate[]}
        showToast={showToast}
        onBack={() => {
          setShowComparisonResult(false);
          if (typeof window !== 'undefined') {
            window.history.pushState({ storeTab: 'finance_insurance' }, '', '/store/CompareVehicles');
          }
        }}
      />
    );
  }

  return (
    <section style={{ padding: '20px 24px', maxWidth: '1280px', margin: '0 auto' }}>
      {/* Top Vehicle Type Selector */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '18px', flexWrap: 'wrap' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', border: '1.5px solid #371F76', borderRadius: '12px', padding: '6px 14px', background: '#ffffff' }}>
          <span style={{ fontSize: '12px', fontWeight: 800, color: '#371F76', letterSpacing: '0.4px' }}>CHOOSE VEHICLE:</span>
          <select
            value={selectedCategory}
            onChange={(e) => {
              const nextCat = e.target.value;
              setSelectedCategory(nextCat);
              setSearchQuery('');
              if (typeof window !== 'undefined') {
                const catSlug = nextCat === 'All Vehicles' ? '' : `/${encodeURIComponent(nextCat.replace(/\s*&\s*/g, '-').replace(/\s*\/\s*/g, '-').replace(/\s+/g, '-'))}`;
                window.history.pushState({ storeTab: 'finance_insurance' }, '', `/store/CompareVehicles${catSlug}`);
              }
            }}
            style={{ background: '#371F76', color: '#ffffff', border: 'none', borderRadius: '999px', padding: '6px 14px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', outline: 'none' }}
          >
            {VEHICLE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat} style={{ background: '#ffffff', color: '#0f172a' }}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4-Slot Comparison Card */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '22px', boxShadow: '0 4px 16px rgba(15,23,42,0.04)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '16px' }}>
          {slots.map((vehicle, idx) => {
            const isOpen = activeSlotIdx === idx;
            return (
              <div
                key={idx}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '14px',
                  background: '#ffffff',
                  position: 'relative',
                  minHeight: '260px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}
              >
                {vehicle && !isOpen ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleClearSlot(idx)}
                      style={{ position: 'absolute', top: '8px', right: '8px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer', fontWeight: 700, color: '#0f172a' }}
                    >
                      &times;
                    </button>
                    <div style={{ height: '130px', background: '#f8fafc', borderRadius: '8px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <img src={vehicle.image} alt={vehicle.model} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <div style={{ marginTop: '10px' }}>
                      <div
                        onClick={() => {
                          setActiveSlotIdx(idx);
                          setSlotTab('brand');
                        }}
                        style={{ fontSize: '14.5px', fontWeight: 700, color: '#0f172a', cursor: 'pointer' }}
                      >
                        {vehicle.brand} {vehicle.model} <i className="fa-solid fa-pen" style={{ fontSize: '11px', color: '#371F76', marginLeft: '4px' }}></i>
                      </div>
                      <div style={{ fontSize: '15px', fontWeight: 800, color: '#371F76', marginTop: '4px' }}>
                        &#8377;{vehicle.price.replace(/₹|Rs\.?/gi, '').trim()}
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                        {vehicle.variant} ({vehicle.fuel}) &bull; *Ex-showroom Price
                      </div>
                    </div>
                  </>
                ) : isOpen ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                      <div style={{ display: 'flex', gap: '12px', fontSize: '12.5px', fontWeight: 700 }}>
                        <button
                          type="button"
                          onClick={() => setSlotTab('brand')}
                          style={{ background: 'none', border: 'none', borderBottom: slotTab === 'brand' ? '2px solid #371F76' : 'none', color: slotTab === 'brand' ? '#371F76' : '#64748b', cursor: 'pointer', paddingBottom: '4px', fontWeight: 700 }}
                        >
                          Brand / Model
                        </button>
                        <button
                          type="button"
                          onClick={() => setSlotTab('variant')}
                          style={{ background: 'none', border: 'none', borderBottom: slotTab === 'variant' ? '2px solid #371F76' : 'none', color: slotTab === 'variant' ? '#371F76' : '#64748b', cursor: 'pointer', paddingBottom: '4px', fontWeight: 700 }}
                        >
                          Variant
                        </button>
                      </div>
                      <button type="button" onClick={() => setActiveSlotIdx(null)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#334155', lineHeight: 1 }}>&times;</button>
                    </div>

                    {slotTab === 'brand' ? (
                      <>
                        <input
                          type="text"
                          placeholder="Select Brand/Model"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          autoFocus
                          style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12.5px', width: '100%', boxSizing: 'border-box' }}
                        />
                        <div style={{ maxHeight: '175px', overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px', background: '#ffffff' }}>
                          {Object.keys(groupedByBrand).length === 0 ? (
                            <div style={{ padding: '12px', fontSize: '12px', color: '#64748b', textAlign: 'center' }}>No matching models found</div>
                          ) : (
                            Object.entries(groupedByBrand).map(([brand, items]) => (
                              <div key={brand} style={{ marginBottom: '8px' }}>
                                <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#371F76', padding: '3px 6px', textTransform: 'uppercase', background: '#f5f3ff', borderRadius: '4px' }}>
                                  {brand}
                                </div>
                                {items.map((item) => (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => handleSelectModel(idx, item)}
                                    style={{ display: 'block', width: '100%', textAlign: 'left', padding: '6px 8px', background: 'none', border: 'none', borderRadius: '6px', fontSize: '12.5px', cursor: 'pointer', color: '#0f172a', fontWeight: 500 }}
                                  >
                                    {item.model}
                                  </button>
                                ))}
                              </div>
                            ))
                          )}
                        </div>
                      </>
                    ) : (
                      <div style={{ maxHeight: '205px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {getVariantsForCandidate(vehicle).map((variantItem) => (
                          <button
                            key={variantItem.id}
                            type="button"
                            onClick={() => {
                              const next = [...slots];
                              next[idx] = variantItem;
                              setSlots(next);
                              setActiveSlotIdx(null);
                            }}
                            style={{ textAlign: 'left', padding: '8px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc', cursor: 'pointer', fontSize: '12px' }}
                          >
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>{variantItem.variant}</div>
                            <div style={{ color: '#371F76', fontWeight: 700, marginTop: '2px' }}>
                              ({variantItem.fuel}) &#8377;{variantItem.price.replace(/₹|Rs\.?/gi, '').trim()}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: '12px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSlotIdx(idx);
                        setSlotTab('brand');
                      }}
                      style={{ width: '54px', height: '54px', borderRadius: '50%', border: '1.5px dashed #cbd5e1', background: '#f8fafc', color: '#64748b', fontSize: '20px', cursor: 'pointer' }}
                    >
                      +
                    </button>
                    <div style={{ fontSize: '12.5px', color: '#64748b', fontWeight: 600 }}>Add vehicle</div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSlotIdx(idx);
                        setSlotTab('brand');
                      }}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#ffffff', color: '#64748b', fontSize: '12.5px', textAlign: 'left', cursor: 'pointer' }}
                    >
                      Select Brand/Model
                    </button>
                    <button
                      type="button"
                      disabled
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #f1f5f9', background: '#f8fafc', color: '#94a3b8', fontSize: '12.5px', textAlign: 'left' }}
                    >
                      Select Variant
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '20px' }}>
          <button
            type="button"
            onClick={handleCompareNow}
            style={{
              background: '#371F76',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              padding: '12px 44px',
              fontSize: '14.5px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            Compare Now
          </button>
        </div>
      </div>

      {/* Comparison Overview Table */}
      {showComparisonResult && selectedVehicles.length >= 2 && (
        <div style={{ marginTop: '24px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px' }}>
          <h3 style={{ margin: '0 0 14px 0', fontSize: '18px', fontWeight: 800, color: '#371F76' }}>
            {selectedVehicles.map((v) => `${v.brand} ${v.model}`).join(' vs ')}
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px', borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>Specification</th>
                  {selectedVehicles.map((v) => (
                    <th key={v.id} style={{ padding: '10px 12px', borderBottom: '1px solid #e2e8f0', color: '#371F76', fontWeight: 800 }}>
                      {v.brand} {v.model}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { label: 'Brand', fn: (v: CompareCandidate) => v.brand },
                  { label: 'Model', fn: (v: CompareCandidate) => v.model },
                  { label: 'Ex-Showroom Price', fn: (v: CompareCandidate) => `₹${v.price.replace(/₹|Rs\.?/gi, '').trim()}` },
                  { label: 'Variant', fn: (v: CompareCandidate) => v.variant },
                  { label: 'Fuel Type', fn: (v: CompareCandidate) => v.fuel },
                  { label: 'Body Type', fn: (v: CompareCandidate) => v.bodyType },
                  { label: 'Transmission', fn: (v: CompareCandidate) => v.transmission }
                ].map((row) => (
                  <tr key={row.label} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 12px', fontWeight: 700, color: '#475569' }}>{row.label}</td>
                    {selectedVehicles.map((v) => (
                      <td key={v.id} style={{ padding: '10px 12px', color: '#0f172a', fontWeight: 600 }}>{row.fn(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {/* Category-specific Popular Comparisons & Popular Models */}
      <CompareCategorySections
        selectedCategory={selectedCategory}
        allPool={catalogPool as CompareVehicleCandidate[]}
        showToast={showToast}
        onComparePair={(vA, vB) => {
          setSlots([vA, vB, null, null]);
          setShowComparisonResult(true);
          const slug = `${vA.brand}-${vA.model}-vs-${vB.brand}-${vB.model}`.replace(/\s+/g, '-');
          if (typeof window !== 'undefined') {
            window.history.pushState({ storeTab: 'finance_insurance' }, '', `/store/CompareVehicles/${encodeURIComponent(slug)}`);
          }
        }}
      />
    </section>
  );
}
