'use client';

import React, { useEffect, useState } from 'react';
import { CompareVehicleCandidate } from './TruckCompareDetailView';

interface CarCompareDetailViewProps {
  vehicles: CompareVehicleCandidate[];
  onBack?: () => void;
  showToast?: (msg: string) => void;
}

export default function CarCompareDetailView({
  vehicles,
  onBack = () => {
    if (typeof window !== 'undefined') window.history.back();
  },
  showToast = () => {}
}: CarCompareDetailViewProps) {
  const [activeTab, setActiveTab] = useState('Basic Information');
  const [hideCommon, setHideCommon] = useState(false);
  const [highlightDiff, setHighlightDiff] = useState(false);
  const [searchSpec, setSearchSpec] = useState('');
  const [prosConsTab, setProsConsTab] = useState<'Pros' | 'Cons'>('Pros');
  const [isSticky, setIsSticky] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    basic: true,
    engine: true,
    fuel: true,
    suspension: true,
    dimensions: true,
    comfort: true,
    safety: true,
    entertainment: true
  });

  useEffect(() => {
    const onScroll = () => {
      const scrolled = window.scrollY > 120;
      setIsSticky(scrolled);
      if (scrolled) document.body.classList.add('hide-nav-on-compare-scroll');
      else document.body.classList.remove('hide-nav-on-compare-scroll');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.body.classList.remove('hide-nav-on-compare-scroll');
    };
  }, []);

  const TAB_TO_SECTION: Record<string, string> = {
    'Basic Information': 'basic',
    Engine: 'engine',
    Performance: 'fuel',
    'Ride & Control': 'suspension',
    Dimensions: 'dimensions',
    Comfort: 'comfort',
    Interior: 'interior',
    Exterior: 'exterior',
    Safety: 'safety',
    ADAS: 'adas',
    'Advance Internet': 'internet',
    Entertainment: 'entertainment'
  };

  const handleTabClick = (tab: string) => {
    setActiveTab(tab);
    const secKey = TAB_TO_SECTION[tab];
    if (secKey) {
      setOpenSections((prev) => ({ ...prev, [secKey]: true }));
      const el = document.getElementById(`car-spec-${secKey}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const [showAddModal, setShowAddModal] = useState(false);
  const [availableModels, setAvailableModels] = useState<any[]>([]);
  const [addedVehicles, setAddedVehicles] = useState<any[]>([]);
  const safeVehicles = [...(Array.isArray(vehicles) ? vehicles : []), ...addedVehicles];
  const vA = safeVehicles[0] || ({} as any);
  const vB = safeVehicles[1] || vA;

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderRow = (label: string, values: string[]) => {
    if (searchSpec.trim() && !label.toLowerCase().includes(searchSpec.trim().toLowerCase())) {
      return null;
    }
    const allSame = values.every((val) => val === values[0]);
    if (hideCommon && allSame) return null;
    const rowBg = highlightDiff && !allSame ? '#f5f3ff' : '#ffffff';

    return (
      <div
        key={label}
        style={{
          display: 'grid',
          gridTemplateColumns: `220px repeat(${vehicles.length}, minmax(0, 1fr))`,
          borderBottom: '1px solid #f1f5f9',
          background: rowBg
        }}
      >
        <div style={{ padding: '12px 16px', fontSize: '13px', fontWeight: 600, color: '#475569', borderRight: '1px solid #f1f5f9' }}>
          {label}
        </div>
        {values.map((val, i) => (
          <div key={i} style={{ padding: '12px 16px', fontSize: '13.5px', fontWeight: 600, color: '#0f172a', borderRight: i < values.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
            {val}
          </div>
        ))}
      </div>
    );
  };

  const renderSection = (key: string, title: string, rows: { label: string; values: string[] }[]) => {
    const isOpen = openSections[key] !== false;
    return (
      <div id={`car-spec-${key}`} key={key} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', marginBottom: '16px', overflow: 'hidden', scrollMarginTop: '140px' }}>
        <button
          type="button"
          onClick={() => toggleSection(key)}
          style={{
            width: '100%',
            padding: '14px 18px',
            background: '#ffffff',
            border: 'none',
            borderBottom: isOpen ? '1px solid #e2e8f0' : 'none',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            cursor: 'pointer',
            fontSize: '15.5px',
            fontWeight: 800,
            color: '#0f172a'
          }}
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
      <style>{`
        body.hide-nav-on-compare-scroll .web-navbar,
        body.hide-nav-on-compare-scroll .subnavbar-container {
          display: none !important;
        }
        body.hide-nav-on-compare-scroll main,
        body.hide-nav-on-compare-scroll .main-content {
          padding-top: 0 !important;
          margin-top: 0 !important;
        }
      `}</style>

      {/* Top Promotional Banner Ad (below SubNavbar when at top) */}
      <div style={{ marginBottom: '14px', borderRadius: '10px', overflow: 'hidden', border: '1px solid #e2e8f0', background: '#ffffff', boxShadow: '0 2px 8px rgba(15,23,42,0.04)' }}>
        <img
          src="/ads/toyota-hyryder-banner.jpg"
          alt="Toyota Urban Cruiser Hyryder - Remember December"
          style={{ width: '100%', height: 'auto', maxHeight: '110px', objectFit: 'cover', display: 'block' }}
        />
      </div>

      {isSticky && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, background: '#ffffff', borderBottom: '1px solid #e2e8f0', boxShadow: '0 4px 16px rgba(15,23,42,0.08)', zIndex: 1200, padding: '10px 24px' }}>
          <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', marginBottom: '8px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: '14px', fontSize: '12px', fontWeight: 600, color: '#334155' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={hideCommon} onChange={(e) => setHideCommon(e.target.checked)} />
                  <span>Hide Common Features</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={highlightDiff} onChange={(e) => setHighlightDiff(e.target.checked)} />
                  <span>Highlight Differences</span>
                </label>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                {vehicles.map((v, i) => (
                  <React.Fragment key={v.id}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <img src={v.image} alt={v.model} style={{ width: '56px', height: '38px', objectFit: 'cover', borderRadius: '6px' }} />
                      <div>
                        <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a' }}>{v.brand} {v.model}</div>
                        <div style={{ fontSize: '12px', fontWeight: 800, color: '#371F76' }}>&#8377;{v.price.replace(/₹|Rs\.?/gi, '').trim()}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => showToast(`Viewing offers for ${v.brand} ${v.model}`)}
                        style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid #371F76', background: '#ffffff', color: '#371F76', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}
                      >
                        View Offers
                      </button>
                    </div>
                    {i < vehicles.length - 1 && (
                      <span style={{ background: '#0f172a', color: '#ffffff', borderRadius: '50%', width: '22px', height: '22px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: 800 }}>VS</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '8px', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                {Object.keys(TAB_TO_SECTION).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => handleTabClick(tab)}
                    style={{
                      background: 'none',
                      border: 'none',
                      borderBottom: activeTab === tab ? '2px solid #371F76' : '2px solid transparent',
                      color: activeTab === tab ? '#371F76' : '#475569',
                      fontWeight: activeTab === tab ? 700 : 600,
                      fontSize: '12.5px',
                      padding: '4px 2px',
                      cursor: 'pointer'
                    }}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <input
                type="text"
                placeholder="Search a feature or spec e.g. Sunroof"
                value={searchSpec}
                onChange={(e) => setSearchSpec(e.target.value)}
                style={{ padding: '5px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px', width: '220px' }}
              />
            </div>
          </div>
        </div>
      )}
      {/* Header Summary */}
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
          Should you buy {vA.brand} {vA.model} or {vB.brand} {vB.model}? Compare the two models on the basis of their Price, Size, Space, Boot Space, Service cost, Mileage, Features, Colours and other specs.
        </p>
      </div>

      {/* Comparison Hero Cards */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px 20px', marginBottom: '14px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: `200px repeat(${Math.max(3, vehicles.length)}, minmax(0, 1fr))`, gap: '16px', alignItems: 'stretch' }}>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '10px', fontSize: '13px', fontWeight: 600, color: '#334155' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input type="checkbox" checked={hideCommon} onChange={(e) => setHideCommon(e.target.checked)} />
              <span>Hide Common Features</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input type="checkbox" checked={highlightDiff} onChange={(e) => setHighlightDiff(e.target.checked)} />
              <span>Highlight Differences</span>
            </label>
          </div>

          {vehicles.map((v) => (
            <div key={v.id} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden', background: '#ffffff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ height: '165px', background: '#f1f5f9', overflow: 'hidden' }}>
                <img src={v.image} alt={v.model} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </div>
              <div style={{ padding: '14px' }}>
                <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#0f172a' }}>{v.brand} {v.model}</div>
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span>{v.variant}</span>
                  <span style={{ fontSize: '11px', opacity: 0.75 }}>&#9998;</span>
                </div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', marginTop: '8px' }}>
                  &#8377;{v.price.replace(/₹|Rs\.?/gi, '').trim()}*
                </div>
                <button
                  type="button"
                  onClick={() => showToast(`Viewing offers for ${v.brand} ${v.model}`)}
                  style={{ marginTop: '12px', width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #ea580c', background: '#ffffff', color: '#ea580c', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}
                >
                  View December Offers
                </button>
              </div>
            </div>
          ))}

          {vehicles.length < 3 && (
            <button
              type="button"
              onClick={() => {
                if (availableModels.length === 0) {
                  fetch('/AdminSart/api/product/all')
                    .then((r) => r.json())
                    .then((d) => {
                      const list = Array.isArray(d?.products) ? d.products : Array.isArray(d?.data) ? d.data : [];
                      const rawType = String((vA as any)?.vehicleType || (vA as any)?.type || (typeof window !== 'undefined' ? window.location.pathname : '')).toLowerCase();
                      let key = '';
                      if (rawType.includes('bus')) key = 'bus';
                      else if (rawType.includes('bike') || rawType.includes('scooter')) key = 'bike';
                      else if (rawType.includes('truck')) key = 'truck';
                      else if (rawType.includes('car') || rawType.includes('suv')) key = 'car';
                      const filtered = key
                        ? list.filter((p: any) => String(p.vehicleType || p.type || '').toLowerCase().includes(key))
                        : list;
                      setAvailableModels(filtered);
                    })
                    .catch(() => {});
                }
                setShowAddModal((s) => !s);
              }}
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                background: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                cursor: 'pointer',
                minHeight: '260px',
                padding: '16px'
              }}
            >
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', border: '1.5px dashed #cbd5e1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px', color: '#64748b', fontWeight: 300 }}>
                +
              </div>
              <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#64748b' }}>Add vehicle</span>
              {showAddModal && (
                <select
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => {
                    const m = availableModels.find((x: any) => String(x._id || x.name) === e.target.value);
                    if (m) {
                      setAddedVehicles((prev) => [...prev, { ...m, name: m.productName || m.name, raw: m }]);
                      setShowAddModal(false);
                    }
                  }}
                  defaultValue=""
                  className="w-full mt-2 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white text-slate-800"
                >
                  <option value="" disabled>Select Brand / Model</option>
                  {Object.entries(
                    availableModels.reduce((acc: Record<string, any[]>, m: any) => {
                      const brand = m.vehicleBrand || m.brandName || 'Other';
                      if (!acc[brand]) acc[brand] = [];
                      acc[brand].push(m);
                      return acc;
                    }, {})
                  ).map(([brand, items]) => (
                    <optgroup key={brand} label={brand}>
                      {items.map((m: any) => (
                        <option key={m._id || m.name} value={m._id || m.name}>
                          {m.productName || m.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Category Tabs + Search */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 16px', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          {['Basic Information', 'Engine', 'Performance', 'Ride & Control', 'Dimensions', 'Comfort', 'Interior', 'Exterior', 'Safety', 'ADAS', 'Advance Internet', 'Entertainment'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => handleTabClick(tab)}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: activeTab === tab ? '2px solid #371F76' : '2px solid transparent',
                color: activeTab === tab ? '#371F76' : '#475569',
                fontWeight: activeTab === tab ? 700 : 600,
                fontSize: '13px',
                padding: '6px 2px',
                cursor: 'pointer'
              }}
            >
              {tab}
            </button>
          ))}
        </div>
        <input
          type="text"
          placeholder="Search a feature or spec e.g. Sunroof"
          value={searchSpec}
          onChange={(e) => setSearchSpec(e.target.value)}
          style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12.5px', width: '240px' }}
        />
      </div>

      {/* Spec Sections */}
      {renderSection('basic', 'Basic Information', [
        { label: 'Variant', values: vehicles.map((v) => v.variant) },
        { label: 'Ex-Showroom Price', values: vehicles.map((v) => `₹${v.price.replace(/₹|Rs\.?/gi, '').trim()}`) },
        { label: 'Finance Available (EMI)', values: vehicles.map((v) => `₹${Math.round((v.rawPrice || 700000) * 0.0195).toLocaleString('en-IN')}/month`) },
        { label: 'User Rating', values: vehicles.map((_, i) => (i % 2 === 0 ? '4.5 ★ (649 Reviews)' : '4.6 ★ (135 Reviews)')) },
        { label: 'Service Cost (Avg. of 5 years)', values: vehicles.map((_, i) => (i % 2 === 0 ? '₹5,130' : '₹4,890')) }
      ])}

      {renderSection('engine', 'Engine & Transmission', [
        { label: 'Engine Type', values: vehicles.map((v) => `${v.fuel} Engine`) },
        { label: 'Displacement (cc)', values: vehicles.map((_, i) => (i % 2 === 0 ? '1197 cc' : '1490 cc')) },
        { label: 'Max Power', values: vehicles.map((_, i) => (i % 2 === 0 ? '88 bhp' : '114 bhp')) },
        { label: 'Max Torque', values: vehicles.map((_, i) => (i % 2 === 0 ? '113 Nm' : '141 Nm')) },
        { label: 'Transmission Type', values: vehicles.map((v) => v.transmission) },
        { label: 'Drive Type', values: vehicles.map(() => 'FWD') }
      ])}

      {renderSection('fuel', 'Fuel & Performance', [
        { label: 'Fuel Type', values: vehicles.map((v) => v.fuel) },
        { label: 'Mileage (ARAI)', values: vehicles.map((_, i) => (i % 2 === 0 ? '22.35 kmpl' : '27.97 kmpl')) },
        { label: 'Fuel Tank Capacity (Litres)', values: vehicles.map((_, i) => (i % 2 === 0 ? '37 Ltr' : '45 Ltr')) },
        { label: 'Emission Norm Compliance', values: vehicles.map(() => 'BS VI 2.0') }
      ])}

      {renderSection('suspension', 'Suspension, Steering & Brakes', [
        { label: 'Front Suspension', values: vehicles.map(() => 'MacPherson Strut') },
        { label: 'Rear Suspension', values: vehicles.map(() => 'Torsion Beam') },
        { label: 'Steering Type', values: vehicles.map(() => 'Electric') },
        { label: 'Front Brake Type', values: vehicles.map(() => 'Disc') },
        { label: 'Rear Brake Type', values: vehicles.map((_, i) => (i % 2 === 0 ? 'Drum' : 'Disc')) },
        { label: 'Tyre Type', values: vehicles.map(() => 'Tubeless') }
      ])}

      {renderSection('dimensions', 'Dimensions & Capacity', [
        { label: 'Body Type', values: vehicles.map((v) => v.bodyType) },
        { label: 'Seating Capacity', values: vehicles.map(() => '5') },
        { label: 'Wheel Base (mm)', values: vehicles.map((_, i) => (i % 2 === 0 ? '2450 mm' : '2600 mm')) },
        { label: 'Ground Clearance (mm)', values: vehicles.map((_, i) => (i % 2 === 0 ? '170 mm' : '210 mm')) }
      ])}

      {renderSection('comfort', 'Comfort & Convenience', [
        { label: 'Power Steering', values: vehicles.map(() => '✓') },
        { label: 'Air Conditioner', values: vehicles.map(() => '✓') },
        { label: 'Heater', values: vehicles.map(() => '✓') },
        { label: 'Power Windows', values: vehicles.map(() => 'Front & Rear') },
        { label: 'Cruise Control', values: vehicles.map((_, i) => (i % 2 === 0 ? '✗' : '✓')) },
        { label: 'Keyless Entry', values: vehicles.map(() => '✓') }
      ])}

      {renderSection('safety', 'Safety', [
        { label: 'Anti-lock Braking System (ABS)', values: vehicles.map(() => '✓') },
        { label: 'Central Locking', values: vehicles.map(() => '✓') },
        { label: 'No. of Airbags', values: vehicles.map((_, i) => (i % 2 === 0 ? '2' : '6')) },
        { label: 'Electronic Stability Control (ESC)', values: vehicles.map(() => '✓') },
        { label: 'Rear Camera', values: vehicles.map(() => 'With Guidelines') },
        { label: 'Global NCAP Safety Rating', values: vehicles.map((_, i) => (i % 2 === 0 ? '4 Star' : '5 Star')) }
      ])}

      {renderSection('entertainment', 'Entertainment & Communication', [
        { label: 'Touchscreen', values: vehicles.map(() => '✓') },
        { label: 'Android Auto & Apple CarPlay', values: vehicles.map(() => '✓') },
        { label: 'Bluetooth Connectivity', values: vehicles.map(() => '✓') },
        { label: 'USB Ports', values: vehicles.map(() => 'Front & Rear') }
      ])}

      {(() => {
        const skipKeys = new Set(['_id', '__v', 'images', 'colors', 'variants', 'createdAt', 'updatedAt', 'categoryId', 'subCategoryId', 'subSubCategoryId']);
        const raw = (vA as any)?.raw || (vA as any) || {};
        const extraRows = Object.entries(raw)
          .filter(([k, v]) => !skipKeys.has(k) && v !== null && v !== undefined && v !== '' && typeof v !== 'object')
          .map(([k, v]) => ({
            label: k.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()),
            values: vehicles.map((veh: any) => String(veh?.raw?.[k] ?? veh?.[k] ?? v ?? '—')),
          }));
        if (extraRows.length === 0) return null;
        return renderSection('all-admin-specs', 'All Added Specifications', extraRows);
      })()}

      {/* Pros & Cons */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px 20px' }}>
        <h3 style={{ margin: '0 0 10px 0', fontSize: '17px', fontWeight: 800, color: '#0f172a' }}>Pros &amp; Cons</h3>
        <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
          {(['Pros', 'Cons'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setProsConsTab(t)}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: prosConsTab === t ? '1px solid #371F76' : '1px solid #e2e8f0',
                background: prosConsTab === t ? '#f5f3ff' : '#ffffff',
                color: prosConsTab === t ? '#371F76' : '#64748b',
                fontWeight: 700,
                fontSize: '12.5px',
                cursor: 'pointer'
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${vehicles.length}, minmax(0, 1fr))`, gap: '16px' }}>
          {vehicles.map((v) => (
            <div key={v.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontWeight: 700, fontSize: '14px', color: '#371F76', marginBottom: '8px' }}>{v.brand} {v.model}</div>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12.5px', color: '#334155', lineHeight: 1.6 }}>
                {prosConsTab === 'Pros' ? (
                  <>
                    <li>Refined {v.fuel} engine with smooth city drivability.</li>
                    <li>Strong resale value and wide service network.</li>
                    <li>Comfortable cabin with modern safety features.</li>
                  </>
                ) : (
                  <>
                    <li>Top-end automatic variant priced higher.</li>
                    <li>Rear seat space is best suited for 2 adults on long trips.</li>
                  </>
                )}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
