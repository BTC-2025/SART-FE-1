'use client';

import React, { useMemo, useState } from 'react';
import { INSURANCE_QUOTES, InsuranceQuote } from '../storeData';
import { getBrandsForCategory, VehicleCategoryType } from './vehicleBrandsModelsData';
import { buildVehicleImageUrl } from './allBrandVehiclesCatalog';

interface NewVehicleExtrasCommonProps {
  userLocationCity: string;
  onBackToPortal: () => void;
  showToast: (msg: string) => void;
}

/* ------------------------------------------------------------------ */
/* 1. VEHICLE INSURANCE VIEW (/store/VehicleInsurance)                */
/* ------------------------------------------------------------------ */
export function NewVehicleInsuranceView({
  userLocationCity,
  onBackToPortal,
  showToast
}: NewVehicleExtrasCommonProps) {
  const [vehType, setVehType] = useState<'Car' | 'Bike' | 'Electric' | 'Commercial'>('Car');
  const [regNumber, setRegNumber] = useState('TN-09-CR-4521');
  const [planFilter, setPlanFilter] = useState<'all' | 'zero_dep'>('all');
  const [selectedQuote, setSelectedQuote] = useState<InsuranceQuote | null>(null);

  const typeMultiplier =
    vehType === 'Bike' ? 0.35 : vehType === 'Electric' ? 1.15 : vehType === 'Commercial' ? 1.85 : 1;

  const filteredQuotes = useMemo(() => {
    return INSURANCE_QUOTES.filter((q) => {
      if (planFilter === 'zero_dep') {
        return q.planName.toLowerCase().includes('zero') || q.features.some((f) => f.toLowerCase().includes('zero'));
      }
      return true;
    }).map((q) => ({
      ...q,
      adjustedPrice: Math.round(q.pricePerYear * typeMultiplier)
    }));
  }, [planFilter, typeMultiplier]);

  return (
    <div className="cb360-page-container animate-fade-in">
      <div className="cb360-breadcrumb-row">
        <div className="cb360-crumbs-list">
          <span className="crumb-link" onClick={onBackToPortal}>Store Home</span>
          <i className="fa-solid fa-chevron-right crumb-sep"></i>
          <span className="crumb-current">Vehicle Insurance</span>
        </div>
        <button type="button" className="cb360-back-portal-btn" onClick={onBackToPortal}>
          <i className="fa-solid fa-arrow-left"></i>
          <span>Back to Certified Vehicles</span>
        </button>
      </div>

      <div className="cb360-page-header-card" style={{ marginBottom: 20 }}>
        <h1 className="cb360-page-title">
          <i className="fa-solid fa-shield-halved" style={{ color: '#2563eb', marginRight: 10 }}></i>
          Vehicle Insurance &amp; Zero-Dep Renewal in {userLocationCity || 'Chennai'}
        </h1>
        <p className="cb360-page-desc">
          Compare instant motor insurance plans, cashless garage networks, and zero-depreciation add-ons for Cars, Two-Wheelers, EVs, and Commercial Fleets.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 16, alignItems: 'center' }}>
          {(['Car', 'Bike', 'Electric', 'Commercial'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setVehType(t)}
              style={{
                padding: '8px 16px',
                borderRadius: 999,
                border: vehType === t ? '1px solid #2563eb' : '1px solid #e2e8f0',
                background: vehType === t ? '#eff6ff' : '#ffffff',
                color: vehType === t ? '#1d4ed8' : '#334155',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer'
              }}
            >
              {t === 'Electric' ? 'EV Policy' : `${t} Insurance`}
            </button>
          ))}

          <input
            type="text"
            value={regNumber}
            onChange={(e) => setRegNumber(e.target.value.toUpperCase())}
            placeholder="Enter Reg No. (e.g. TN09AB1234)"
            style={{
              marginLeft: 'auto',
              padding: '8px 14px',
              borderRadius: 10,
              border: '1px solid #cbd5e1',
              fontSize: 13,
              fontWeight: 600,
              minWidth: 210
            }}
          />

          <button
            type="button"
            onClick={() => setPlanFilter((prev) => (prev === 'all' ? 'zero_dep' : 'all'))}
            style={{
              padding: '8px 14px',
              borderRadius: 10,
              border: '1px solid #cbd5e1',
              background: planFilter === 'zero_dep' ? '#0f172a' : '#ffffff',
              color: planFilter === 'zero_dep' ? '#ffffff' : '#0f172a',
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer'
            }}
          >
            {planFilter === 'zero_dep' ? 'Showing Zero-Dep Only' : 'Filter: Zero-Dep Cover'}
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16 }}>
        {filteredQuotes.map((quote) => (
          <div
            key={quote.id}
            style={{
              background: '#ffffff',
              border: selectedQuote?.id === quote.id ? '2px solid #2563eb' : '1px solid #e2e8f0',
              borderRadius: 16,
              padding: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 800, fontSize: 16, color: '#0f172a' }}>{quote.provider}</span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: '#dbeafe',
                  color: '#1d4ed8'
                }}
              >
                {quote.badge || 'INSTANT POLICY'}
              </span>
            </div>

            <div style={{ fontSize: 13, color: '#475569', fontWeight: 600 }}>{quote.planName}</div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '10px 12px', background: '#f8fafc', borderRadius: 10 }}>
              <div>
                <div style={{ fontSize: 11, color: '#64748b' }}>Annual Premium ({vehType})</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a' }}>
                  ₹ {quote.adjustedPrice.toLocaleString('en-IN')}<span style={{ fontSize: 12, fontWeight: 500 }}>/yr</span>
                </div>
              </div>
              <div style={{ textAlign: 'right', fontSize: 12, color: '#15803d', fontWeight: 700 }}>
                <div>Claims Settled: {quote.claimsRatio}</div>
                <div style={{ color: '#475569', fontWeight: 500 }}>{quote.cashlessGarages.toLocaleString('en-IN')}+ Cashless Garages</div>
              </div>
            </div>

            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: '#334155', display: 'flex', flexDirection: 'column', gap: 4 }}>
              {quote.features.map((feat) => (
                <li key={feat}>{feat}</li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => {
                setSelectedQuote(quote);
                showToast(`Quote locked for ${regNumber || vehType}: ${quote.provider} (₹${quote.adjustedPrice.toLocaleString('en-IN')}/yr)`);
              }}
              style={{
                marginTop: 'auto',
                padding: '10px 14px',
                borderRadius: 10,
                border: 'none',
                background: '#f97316',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer'
              }}
            >
              Get Instant Quote for {regNumber || vehType}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 2. POPULAR BRANDS VIEW (/store/PopularBrands)                      */
/* ------------------------------------------------------------------ */
export function PopularBrandsView({
  onBackToPortal,
  onSelectBrandToExplore,
  showToast
}: NewVehicleExtrasCommonProps & {
  onSelectBrandToExplore: (brandName: string, category: string) => void;
}) {
  const [selectedCategory, setSelectedCategory] = useState<VehicleCategoryType>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const CATEGORIES: { id: VehicleCategoryType; label: string }[] = [
    { id: 'All', label: 'All Vehicles' },
    { id: 'Car', label: 'Cars & SUVs' },
    { id: 'Bike', label: 'Bikes & Scooters' },
    { id: 'Electric', label: 'Electric (EV)' },
    { id: 'Truck', label: 'Trucks / Lorries' },
    { id: 'Bus', label: 'Buses' },
    { id: 'Van', label: 'Commercial Vans' },
    { id: 'Tractor', label: 'Agri Tractors' },
    { id: 'Auto', label: '3-Wheelers' }
  ];

  const brandEntries = useMemo(() => {
    const brandsMap = getBrandsForCategory(selectedCategory);
    const q = searchQuery.trim().toLowerCase();
    return Object.entries(brandsMap)
      .filter(([name, info]) => {
        if (!q) return true;
        return name.toLowerCase().includes(q) || info.models.some((m) => m.toLowerCase().includes(q));
      })
      .sort((a, b) => a[0].localeCompare(b[0]));
  }, [selectedCategory, searchQuery]);

  return (
    <div className="cb360-page-container animate-fade-in">
      <div className="cb360-breadcrumb-row">
        <div className="cb360-crumbs-list">
          <span className="crumb-link" onClick={onBackToPortal}>Store Home</span>
          <i className="fa-solid fa-chevron-right crumb-sep"></i>
          <span className="crumb-current">Popular Vehicle Brands</span>
        </div>
        <button type="button" className="cb360-back-portal-btn" onClick={onBackToPortal}>
          <i className="fa-solid fa-arrow-left"></i>
          <span>Back to Certified Vehicles</span>
        </button>
      </div>

      <div className="cb360-page-header-card" style={{ marginBottom: 20 }}>
        <h1 className="cb360-page-title">Popular Vehicle Brands Across India</h1>
        <p className="cb360-page-desc">
          Browse {brandEntries.length} verified OEM manufacturers across passenger cars, two-wheelers, EVs, commercial trucks, buses, and farm tractors. Click any brand to explore its models.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14, alignItems: 'center' }}>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCategory(c.id)}
              style={{
                padding: '7px 14px',
                borderRadius: 999,
                border: selectedCategory === c.id ? '1px solid #2563eb' : '1px solid #e2e8f0',
                background: selectedCategory === c.id ? '#eff6ff' : '#ffffff',
                color: selectedCategory === c.id ? '#1d4ed8' : '#334155',
                fontWeight: 700,
                fontSize: 12.5,
                cursor: 'pointer'
              }}
            >
              {c.label}
            </button>
          ))}

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search brand or model..."
            style={{
              marginLeft: 'auto',
              padding: '8px 14px',
              borderRadius: 10,
              border: '1px solid #cbd5e1',
              fontSize: 13,
              minWidth: 220
            }}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 14 }}>
        {brandEntries.map(([brandName, brandInfo]) => (
          <div
            key={brandName}
            onClick={() => {
              onSelectBrandToExplore(brandName, selectedCategory);
              showToast(`Exploring ${brandName} new vehicles`);
            }}
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: 14,
              padding: 16,
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              transition: 'transform 0.15s ease, box-shadow 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <img
                src={brandInfo.logo}
                alt={brandName}
                style={{ width: 42, height: 42, objectFit: 'contain', borderRadius: 8, background: '#f8fafc', padding: 4 }}
              />
              <div>
                <div style={{ fontWeight: 800, fontSize: 14.5, color: '#0f172a' }}>{brandName}</div>
                <div style={{ fontSize: 12, color: '#64748b' }}>{brandInfo.models.length} Popular Models</div>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {brandInfo.models.slice(0, 4).map((m) => (
                <span
                  key={m}
                  style={{
                    fontSize: 11,
                    padding: '3px 8px',
                    borderRadius: 6,
                    background: '#f1f5f9',
                    color: '#334155',
                    fontWeight: 600
                  }}
                >
                  {m}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3. NEW VEHICLE OFFERS & DISCOUNTS (/store/NewVehicleOffers)        */
/* ------------------------------------------------------------------ */
interface VehicleOfferCard {
  id: string;
  brand: string;
  model: string;
  category: 'Car' | 'Bike' | 'Electric' | 'Commercial';
  fuel: string;
  exShowroom: string;
  totalBenefit: string;
  cashDiscount: string;
  exchangeBonus: string;
  emiStarts: string;
  validTill: string;
}

const VEHICLE_OFFERS_CATALOG: VehicleOfferCard[] = [
  {
    id: 'off-creta',
    brand: 'Hyundai',
    model: 'Creta',
    category: 'Car',
    fuel: 'Petrol / Diesel',
    exShowroom: '₹11.00 Lakh',
    totalBenefit: 'Up to ₹65,000 Off',
    cashDiscount: '₹30,000',
    exchangeBonus: '₹25,000',
    emiStarts: '₹18,999/mo',
    validTill: 'Limited Festive Scheme'
  },
  {
    id: 'off-nexon-ev',
    brand: 'Tata Motors',
    model: 'Nexon EV',
    category: 'Electric',
    fuel: 'Electric',
    exShowroom: '₹12.49 Lakh',
    totalBenefit: 'Up to ₹1.15 Lakh Off',
    cashDiscount: '₹70,000',
    exchangeBonus: '₹35,000',
    emiStarts: '₹21,450/mo',
    validTill: 'Green Bonus Month'
  },
  {
    id: 'off-swift',
    brand: 'Maruti Suzuki',
    model: 'Swift',
    category: 'Car',
    fuel: 'Petrol / CNG',
    exShowroom: '₹6.49 Lakh',
    totalBenefit: 'Up to ₹52,000 Off',
    cashDiscount: '₹25,000',
    exchangeBonus: '₹20,000',
    emiStarts: '₹10,850/mo',
    validTill: 'Exchange Carnival'
  },
  {
    id: 'off-classic350',
    brand: 'Royal Enfield',
    model: 'Classic 350',
    category: 'Bike',
    fuel: 'Petrol',
    exShowroom: '₹1.93 Lakh',
    totalBenefit: 'Up to ₹12,500 Benefits',
    cashDiscount: '₹5,000 Accessories',
    exchangeBonus: '₹7,500',
    emiStarts: '₹3,990/mo',
    validTill: 'Zero Down Payment Available'
  },
  {
    id: 'off-ola-s1',
    brand: 'Ola Electric',
    model: 'S1 Pro',
    category: 'Electric',
    fuel: 'Electric',
    exShowroom: '₹1.35 Lakh',
    totalBenefit: 'Up to ₹22,000 Off',
    cashDiscount: '₹15,000',
    exchangeBonus: '₹7,000',
    emiStarts: '₹2,899/mo',
    validTill: 'EV Subsidy + Extended Warranty'
  },
  {
    id: 'off-ace-gold',
    brand: 'Tata Motors',
    model: 'Ace Gold',
    category: 'Commercial',
    fuel: 'Diesel / CNG',
    exShowroom: '₹5.99 Lakh',
    totalBenefit: 'Up to ₹48,000 Fleet Deal',
    cashDiscount: '₹28,000',
    exchangeBonus: '₹20,000',
    emiStarts: '₹9,750/mo',
    validTill: 'Commercial Upgrade Offer'
  }
];

export function NewVehicleOffersView({
  userLocationCity,
  onBackToPortal,
  showToast
}: NewVehicleExtrasCommonProps) {
  const [activeCat, setActiveCat] = useState<'All' | 'Car' | 'Bike' | 'Electric' | 'Commercial'>('All');

  const items = VEHICLE_OFFERS_CATALOG.filter((o) => activeCat === 'All' || o.category === activeCat);

  return (
    <div className="cb360-page-container animate-fade-in">
      <div className="cb360-breadcrumb-row">
        <div className="cb360-crumbs-list">
          <span className="crumb-link" onClick={onBackToPortal}>Store Home</span>
          <i className="fa-solid fa-chevron-right crumb-sep"></i>
          <span className="crumb-current">New Vehicle Offers &amp; Discounts</span>
        </div>
        <button type="button" className="cb360-back-portal-btn" onClick={onBackToPortal}>
          <i className="fa-solid fa-arrow-left"></i>
          <span>Back to Certified Vehicles</span>
        </button>
      </div>

      <div className="cb360-page-header-card" style={{ marginBottom: 20 }}>
        <h1 className="cb360-page-title">
          Active Cash Discounts, Exchange Bonuses &amp; EMI Deals in {userLocationCity || 'Chennai'}
        </h1>
        <p className="cb360-page-desc">
          Save on your new vehicle purchase with dealer cash discounts, loyalty/exchange bonuses, and low-interest financing schemes.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          {(['All', 'Car', 'Bike', 'Electric', 'Commercial'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setActiveCat(c)}
              style={{
                padding: '7px 16px',
                borderRadius: 999,
                border: activeCat === c ? '1px solid #f97316' : '1px solid #e2e8f0',
                background: activeCat === c ? '#fff7ed' : '#ffffff',
                color: activeCat === c ? '#c2410c' : '#334155',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer'
              }}
            >
              {c === 'All' ? 'All Offers' : c}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
        {items.map((item) => (
          <div
            key={item.id}
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: 16,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)'
            }}
          >
            <div style={{ position: 'relative', height: 170, background: '#f8fafc' }}>
              <img
                src={buildVehicleImageUrl(item.brand, item.model, item.category)}
                alt={`${item.brand} ${item.model}`}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <span
                style={{
                  position: 'absolute',
                  top: 12,
                  left: 12,
                  background: '#16a34a',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: 12,
                  padding: '5px 10px',
                  borderRadius: 8
                }}
              >
                {item.totalBenefit}
              </span>
            </div>

            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#2563eb' }}>{item.brand}</span>
                <span style={{ fontSize: 11.5, color: '#64748b' }}>{item.fuel}</span>
              </div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#0f172a' }}>
                {item.brand} {item.model}
              </h3>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#334155' }}>
                Ex-Showroom: {item.exShowroom} &bull; EMI {item.emiStarts}
              </div>

              <div style={{ background: '#f8fafc', borderRadius: 10, padding: '8px 10px', fontSize: 12, color: '#475569', display: 'flex', justifyContent: 'space-between' }}>
                <span>Cash Discount: <strong>{item.cashDiscount}</strong></span>
                <span>Exchange: <strong>{item.exchangeBonus}</strong></span>
              </div>

              <button
                type="button"
                onClick={() => showToast(`Offer unlocked for ${item.brand} ${item.model} in ${userLocationCity || 'Chennai'}: ${item.totalBenefit}`)}
                style={{
                  marginTop: 'auto',
                  padding: '10px 14px',
                  borderRadius: 10,
                  border: 'none',
                  background: '#0f172a',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: 'pointer'
                }}
              >
                Claim Deal in {userLocationCity || 'Chennai'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
