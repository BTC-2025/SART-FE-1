'use client';

import React, { useState } from 'react';
import { CompareVehicleCandidate } from './TruckCompareDetailView';

interface BusCompareDetailViewProps {
  vehicles: CompareVehicleCandidate[];
  allPool: CompareVehicleCandidate[];
  onBack: () => void;
  onSelectPair: (vA: CompareVehicleCandidate, vB: CompareVehicleCandidate) => void;
  showToast: (msg: string) => void;
}

export default function BusCompareDetailView({
  vehicles,
  allPool,
  onBack,
  onSelectPair,
  showToast
}: BusCompareDetailViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'specs'>('overview');
  const [hideCommon, setHideCommon] = useState(false);
  const [recTab, setRecTab] = useState<'popular' | 'latest'>('popular');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    basic: true,
    others: true,
    comfort: true,
    safety: true,
    design: true,
    performance: true
  });

  const vA = vehicles[0];
  const vB = vehicles[1];
  const similarBuses = allPool.filter((b) => b.categoryKey === 'Bus' && !vehicles.some((v) => v.model === b.model)).slice(0, 4);
  const recommendedBuses = allPool.filter((b) => b.categoryKey === 'Bus').slice(recTab === 'popular' ? 0 : 4, recTab === 'popular' ? 4 : 8);

  const toggleSection = (key: string) => setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const renderRow = (label: string, values: string[]) => {
    if (hideCommon && values.every((val) => val === values[0])) return null;
    return (
      <div key={label} style={{ borderBottom: '1px solid #f1f5f9', padding: '12px 16px' }}>
        <div style={{ textAlign: 'center', fontSize: '12px', color: '#64748b', fontWeight: 600, marginBottom: '6px' }}>{label}</div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${vehicles.length}, minmax(0, 1fr))`, gap: '16px', textAlign: 'center' }}>
          {values.map((val, i) => (
            <div key={i} style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a' }}>{val}</div>
          ))}
        </div>
      </div>
    );
  };

  const renderAccordion = (key: string, title: string, rows: { label: string; values: string[] }[]) => {
    const isOpen = openSections[key] !== false;
    return (
      <div key={key} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', marginBottom: '16px', overflow: 'hidden' }}>
        <button
          type="button"
          onClick={() => toggleSection(key)}
          style={{ width: '100%', padding: '14px 18px', background: '#ffffff', border: 'none', borderBottom: isOpen ? '1px solid #e2e8f0' : 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', fontSize: '15.5px', fontWeight: 800, color: '#0f172a' }}
        >
          <span>{title}</span>
          <i className={`fa-solid fa-chevron-${isOpen ? 'up' : 'down'}`} style={{ color: '#371F76', fontSize: '13px' }}></i>
        </button>
        {isOpen && <div>{rows.map((r) => renderRow(r.label, r.values))}</div>}
      </div>
    );
  };

  return (
    <div style={{ padding: '16px 24px', maxWidth: '1280px', margin: '0 auto', background: '#f8fafc' }}>
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px 20px', marginBottom: '16px' }}>
        <button
          type="button"
          onClick={onBack}
          style={{ marginBottom: '10px', padding: '6px 12px', borderRadius: '8px', border: '1px solid #371F76', background: '#ffffff', color: '#371F76', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer' }}
        >
          &larr; Change Vehicles
        </button>
        <h1 style={{ margin: '0 0 6px 0', fontSize: '22px', fontWeight: 800, color: '#0f172a' }}>
          {vehicles.map((v) => `${v.brand} ${v.model}`).join(' vs ')}
        </h1>
        <p style={{ margin: 0, fontSize: '13px', color: '#475569', lineHeight: 1.5 }}>
          Below is the detailed Bus comparison, based on price, specifications &amp; other features, of {vA.brand} {vA.model} and {vB.brand} {vB.model}.
        </p>
      </div>

      {/* Hero Cards + Similar Bus */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px 20px', marginBottom: '12px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${vehicles.length}, minmax(0, 1fr)) 260px`, gap: '16px' }}>
          {vehicles.map((v) => (
            <div key={v.id} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ height: '135px', borderRadius: '8px', overflow: 'hidden', background: '#f8fafc', marginBottom: '10px' }}>
                  <img src={v.image} alt={v.model} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#0f172a' }}>{v.brand} {v.model}</div>
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>{v.variant}</div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#371F76', marginTop: '6px' }}>&#8377;{v.price.replace(/₹|Rs\.?/gi, '').trim()}</div>
              </div>
              <button
                type="button"
                onClick={() => showToast(`Viewing offers for ${v.brand} ${v.model}`)}
                style={{ marginTop: '12px', width: '100%', padding: '9px', borderRadius: '8px', border: '1.5px solid #371F76', background: '#ffffff', color: '#371F76', fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}
              >
                View Offers
              </button>
            </div>
          ))}

          <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>Similar Bus</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {similarBuses.map((sb) => (
                  <button
                    key={sb.id}
                    type="button"
                    onClick={() => onSelectPair(vA, sb)}
                    style={{ textAlign: 'left', background: 'none', border: 'none', padding: '3px 0', color: '#371F76', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    + {sb.brand} {sb.model}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={onBack}
              style={{ marginTop: '12px', width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc', color: '#334155', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}
            >
              Add Vehicle
            </button>
          </div>
        </div>
      </div>

      {/* Tabs + Hide Common */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0 16px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '20px' }}>
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'specs', label: 'Technical Specifications' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveSubTab(t.id as any)}
              style={{ padding: '12px 4px', background: 'none', border: 'none', borderBottom: activeSubTab === t.id ? '2.5px solid #371F76' : '2.5px solid transparent', color: activeSubTab === t.id ? '#371F76' : '#475569', fontWeight: 700, fontSize: '13.5px', cursor: 'pointer' }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 600, color: '#475569', cursor: 'pointer' }}>
          <input type="checkbox" checked={hideCommon} onChange={(e) => setHideCommon(e.target.checked)} />
          <span>Hide Common Features</span>
        </label>
      </div>

      {/* Overview */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', marginBottom: '16px', overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', fontSize: '16.5px', fontWeight: 800, color: '#0f172a' }}>
          Overview: {vehicles.map((v) => `${v.brand} ${v.model}`).join(' vs ')}
        </div>
        {renderRow('Brand', vehicles.map((v) => v.brand))}
        {renderRow('Ex-Showroom Price*', vehicles.map((v) => `₹${v.price.replace(/₹|Rs\.?/gi, '').trim()}`))}
        {renderRow('Variant', vehicles.map((v) => `${v.brand} ${v.model} (${v.variant})`))}
        {renderRow('Fuel Type', vehicles.map((v) => v.fuel))}
        {renderRow('Vehicle Type', vehicles.map(() => 'Bus'))}
      </div>

      {renderAccordion('basic', 'Basic Information', [
        { label: 'Model Name', values: vehicles.map((v) => v.model) },
        { label: 'Brand Name', values: vehicles.map((v) => v.brand) },
        { label: 'Body Type', values: vehicles.map(() => 'Bus') },
        { label: 'Finance Available (EMI)', values: vehicles.map((v) => `₹${Math.round((v.rawPrice || 2450000) * 0.0195).toLocaleString('en-IN')}`) }
      ])}

      {renderAccordion('others', 'Others', [
        { label: 'Passenger Door', values: vehicles.map(() => 'Yes') },
        { label: 'First Aid Kit', values: vehicles.map(() => 'Yes') },
        { label: 'Lights', values: vehicles.map(() => 'Yes') },
        { label: 'Luggage Boot', values: vehicles.map(() => 'Yes') }
      ])}

      {renderAccordion('comfort', 'Comfort', [
        { label: 'Steering', values: vehicles.map(() => 'Power Steering') },
        { label: 'A/C', values: vehicles.map((_, i) => (i % 2 === 0 ? 'Yes' : 'No')) },
        { label: 'Cruise Control', values: vehicles.map(() => 'No') },
        { label: 'Driver Information Display', values: vehicles.map(() => 'Yes') },
        { label: 'Adjustable Driver Seat', values: vehicles.map((_, i) => (i % 2 === 0 ? 'No' : 'Yes')) },
        { label: 'Arm-rest', values: vehicles.map(() => 'No') }
      ])}

      {renderAccordion('safety', 'Safety', [
        { label: 'Front Brakes', values: vehicles.map(() => 'Air Brakes') },
        { label: 'Front Suspension', values: vehicles.map((_, i) => (i % 2 === 0 ? 'Rubber ended leaf Spring' : 'Parabolic suspension')) },
        { label: 'Rear Suspension', values: vehicles.map((_, i) => (i % 2 === 0 ? 'Air Suspension' : 'Parabolic suspension')) },
        { label: 'ABS', values: vehicles.map(() => 'Yes') },
        { label: 'Power Steering', values: vehicles.map(() => 'Yes') },
        { label: 'Fog Lights', values: vehicles.map(() => 'Yes') },
        { label: 'Tubeless Tyres', values: vehicles.map(() => 'Yes') },
        { label: 'Seat Belts', values: vehicles.map(() => 'Yes') },
        { label: 'Rear Brakes', values: vehicles.map(() => 'Air Brakes') }
      ])}

      {renderAccordion('design', 'Design & Build', [
        { label: 'Body Option', values: vehicles.map((_, i) => (i % 2 === 0 ? 'Customizable' : 'Fully Built')) },
        { label: 'Chassis Type', values: vehicles.map(() => 'Chassis with Cabin') },
        { label: 'Engine Location', values: vehicles.map(() => 'Front') },
        { label: 'Front Tyre', values: vehicles.map((_, i) => (i % 2 === 0 ? '295/80 R22.5' : '7.0 R 16 - 12PR')) },
        { label: 'Rear Tyre', values: vehicles.map((_, i) => (i % 2 === 0 ? '295/80 R22.5' : '7.0 R 16 - 12PR')) },
        { label: 'Wheelbase (mm)', values: vehicles.map((_, i) => (i % 2 === 0 ? '7000 mm' : '2955 mm')) },
        { label: 'Overall Length (mm)', values: vehicles.map((_, i) => (i % 2 === 0 ? '13265' : '5368')) },
        { label: 'GVW / GCW (Kgs)', values: vehicles.map((_, i) => (i % 2 === 0 ? '18500 kg' : '4950 kg')) },
        { label: 'Seating Capacity', values: vehicles.map((_, i) => (i % 2 === 0 ? 'D+58 Passenger' : '18+D')) }
      ])}

      {renderAccordion('performance', 'Performance', [
        { label: 'Engine', values: vehicles.map((_, i) => (i % 2 === 0 ? 'A Series with i-Gen technology' : 'TATA 4SP CR')) },
        { label: 'Emission Norms', values: vehicles.map(() => 'BS VI') },
        { label: 'Engine Cylinders', values: vehicles.map(() => '4') },
        { label: 'Max Power', values: vehicles.map((_, i) => (i % 2 === 0 ? '248 hp' : '99 hp')) },
        { label: 'Max Torque', values: vehicles.map((_, i) => (i % 2 === 0 ? '900 Nm' : '300 Nm')) },
        { label: 'Transmission', values: vehicles.map((v) => v.transmission) },
        { label: 'Clutch', values: vehicles.map((_, i) => (i % 2 === 0 ? 'Diaphragm type with air assisted' : '280 mm')) },
        { label: 'Gear Box', values: vehicles.map((_, i) => (i % 2 === 0 ? '6 Forward + 1 Reverse' : 'GB400 - Cable Shift')) },
        { label: 'Fuel Tank (Litres)', values: vehicles.map((_, i) => (i % 2 === 0 ? '375 Ltr' : '60 Ltr')) },
        { label: 'Fuel Type', values: vehicles.map((v) => v.fuel) }
      ])}

      {/* Recommended Buses */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>Recommended Buses</h3>
          <button type="button" onClick={onBack} style={{ background: 'none', border: 'none', color: '#371F76', fontSize: '12px', fontWeight: 800, cursor: 'pointer' }}>
            VIEW ALL POPULAR BUSES &rsaquo;
          </button>
        </div>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
          {(['popular', 'latest'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setRecTab(t)}
              style={{ padding: '6px 14px', borderRadius: '8px', border: recTab === t ? '1px solid #371F76' : '1px solid #e2e8f0', background: recTab === t ? '#f5f3ff' : '#ffffff', color: recTab === t ? '#371F76' : '#64748b', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer', textTransform: 'capitalize' }}
            >
              {t}
            </button>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '14px' }}>
          {recommendedBuses.map((b) => (
            <div key={b.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', paddingBottom: '10px' }}>
              <img src={b.image} alt={b.model} style={{ width: '100%', height: '110px', objectFit: 'cover' }} />
              <div style={{ padding: '10px 12px 0 12px' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>{b.brand} {b.model}</div>
                <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#371F76', marginTop: '4px' }}>&#8377;{b.price.replace(/₹|Rs\.?/gi, '').trim()}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
