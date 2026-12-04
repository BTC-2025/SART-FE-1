'use client';

import React, { useState } from 'react';
import { CompareVehicleCandidate } from './TruckCompareDetailView';

interface CompareCategorySectionsProps {
  selectedCategory: string;
  allPool: CompareVehicleCandidate[];
  onComparePair: (vA: CompareVehicleCandidate, vB: CompareVehicleCandidate) => void;
  showToast: (msg: string) => void;
}

export default function CompareCategorySections({
  selectedCategory,
  allPool,
  onComparePair,
  showToast
}: CompareCategorySectionsProps) {
  const [busTab, setBusTab] = useState<'Buses' | 'Vans' | 'Autos'>('Buses');

  const isCars = selectedCategory === 'Cars & SUVs' || selectedCategory === 'All Vehicles';
  const isBuses = selectedCategory === 'Buses' || selectedCategory === 'Commercial Vans' || selectedCategory === '3-Wheelers';
  const isTrucks = selectedCategory === 'Trucks / Lorries' || selectedCategory === 'All Vehicles';

  const getByKey = (key: string) => allPool.filter((v) => v.categoryKey === key);
  const cars = getByKey('Car');
  const buses = getByKey('Bus');
  const vans = getByKey('Van');
  const autos = getByKey('Auto');
  const trucks = getByKey('Lorry');
  const bikes = getByKey('Bike');
  const tractors = getByKey('Tractor');
  const evs = getByKey('EV');

  const renderVsCard = (vA: CompareVehicleCandidate | undefined, vB: CompareVehicleCandidate | undefined, idx: number) => {
    if (!vA || !vB) return null;
    return (
      <div key={`${vA.id}-${vB.id}-${idx}`} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden', background: '#ffffff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: '125px', overflow: 'hidden', position: 'relative', flexShrink: 0, background: '#f8fafc' }}>
          <img src={vA.image} alt={vA.model} style={{ width: '100%', height: '125px', objectFit: 'cover', display: 'block' }} />
          <img src={vB.image} alt={vB.model} style={{ width: '100%', height: '125px', objectFit: 'cover', display: 'block' }} />
          <span style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', background: '#0f172a', color: '#ffffff', borderRadius: '50%', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10.5px', fontWeight: 800, border: '2px solid #ffffff', zIndex: 2 }}>
            VS
          </span>
        </div>
        <div style={{ padding: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px' }}>
            <div>
              <div style={{ fontSize: '11px', color: '#64748b' }}>{vA.brand}</div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{vA.model}</div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#371F76', marginTop: '2px' }}>&#8377;{vA.price.replace(/₹|Rs\.?/gi, '').trim()}</div>
            </div>
            <div>
              <div style={{ fontSize: '11px', color: '#64748b' }}>{vB.brand}</div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{vB.model}</div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#371F76', marginTop: '2px' }}>&#8377;{vB.price.replace(/₹|Rs\.?/gi, '').trim()}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onComparePair(vA, vB)}
            style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1.5px solid #371F76', background: '#ffffff', color: '#371F76', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
          >
            {vA.model} vs {vB.model}
          </button>
        </div>
      </div>
    );
  };

  const renderGenericCategorySection = (label: string, items: CompareVehicleCandidate[]) => {
    if (items.length < 2) return null;
    const pairs = [
      [items[0], items[1]],
      [items[1], items[2] || items[0]],
      [items[2] || items[0], items[3] || items[1]]
    ];
    return (
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px', marginTop: '20px' }}>
        <h3 style={{ margin: '0 0 14px 0', fontSize: '17px', fontWeight: 800, color: '#0f172a' }}>
          Popular {label} Comparison
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '16px' }}>
          {pairs.map(([a, b], i) => renderVsCard(a, b, i))}
        </div>
      </div>
    );
  };

  return (
    <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* CARS & SUVS SECTIONS (Image 2) */}
      {isCars && cars.length >= 2 && (
        <>


          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px' }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: '17px', fontWeight: 800, color: '#0f172a' }}>Popular cars comparison</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '16px' }}>
              {renderVsCard(cars[0], cars[1], 0)}
              {renderVsCard(cars[2] || cars[0], cars[3] || cars[1], 1)}
              {renderVsCard(cars[4] || cars[0], cars[5] || cars[1], 2)}
            </div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px' }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: '17px', fontWeight: 800, color: '#0f172a' }}>Latest expert comparisons</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '14px' }}>
              {[
                { title: 'MG Astor vs Hyundai Creta vs Skoda Kushaq', img: cars[0]?.image },
                { title: 'Mahindra Thar vs Mahindra XUV300', img: cars[1]?.image },
                { title: 'Honda City vs Hyundai Verna', img: cars[2]?.image || cars[0]?.image },
                { title: 'Mahindra XUV 7XO vs Mahindra XEV 9S', img: cars[3]?.image || cars[1]?.image }
              ].map((art) => (
                <div
                  key={art.title}
                  onClick={() => showToast(`Opening comparison: ${art.title}`)}
                  style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', cursor: 'pointer', background: '#ffffff' }}
                >
                  <img src={art.img} alt={art.title} style={{ width: '100%', height: '120px', objectFit: 'cover' }} />
                  <div style={{ padding: '10px 12px', fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>{art.title}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* BUS, VAN & AUTO SECTIONS (Image 3) */}
      {(isBuses || selectedCategory === 'All Vehicles') && (buses.length >= 2 || vans.length >= 2 || autos.length >= 2) && (
        <>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px' }}>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>
              Compare to buy the right Bus, Van &amp; Auto
            </h3>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
              {(['Bus', 'Van', 'Auto'] as const).map((pill) => (
                <span key={pill} style={{ padding: '5px 12px', borderRadius: '6px', background: '#f5f3ff', color: '#371F76', fontSize: '12px', fontWeight: 700 }}>
                  {pill}
                </span>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '16px' }}>
              {(() => {
                const list = selectedCategory === 'Commercial Vans' ? vans : selectedCategory === '3-Wheelers' ? autos : buses;
                return (
                  <>
                    {renderVsCard(list[0], list[1], 0)}
                    {renderVsCard(list[2] || list[0], list[3] || list[1], 1)}
                    {renderVsCard(list[4] || list[0], list[5] || list[1], 2)}
                  </>
                );
              })()}
            </div>
          </div>

          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>Popular Models</h3>
              <span style={{ color: '#371F76', fontSize: '12px', fontWeight: 800 }}>VIEW ALL POPULAR {busTab.toUpperCase()} &rsaquo;</span>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
              {(['Buses', 'Vans', 'Autos'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setBusTab(t)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '8px',
                    border: busTab === t ? '1px solid #371F76' : '1px solid #e2e8f0',
                    background: busTab === t ? '#f5f3ff' : '#ffffff',
                    color: busTab === t ? '#371F76' : '#64748b',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '14px' }}>
              {(busTab === 'Buses' ? buses : busTab === 'Vans' ? vans : autos).slice(0, 4).map((m) => (
                <div key={m.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', background: '#ffffff', paddingBottom: '12px' }}>
                  <img src={m.image} alt={m.model} style={{ width: '100%', height: '120px', objectFit: 'cover' }} />
                  <div style={{ padding: '10px 12px 0 12px' }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>{m.brand} {m.model}</div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#371F76', marginTop: '4px' }}>&#8377;{m.price.replace(/₹|Rs\.?/gi, '').trim()}</div>
                    <button
                      type="button"
                      onClick={() => showToast(`Viewing offers for ${m.brand} ${m.model}`)}
                      style={{ marginTop: '10px', width: '100%', padding: '7px', borderRadius: '8px', border: '1.5px solid #371F76', background: '#ffffff', color: '#371F76', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      View Offers
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* TRUCKS / LORRIES SECTIONS (Image 4) */}
      {isTrucks && trucks.length >= 2 && (
        <>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px' }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>
              Compare to buy the right truck
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '16px' }}>
              {renderVsCard(trucks[0], trucks[1], 0)}
              {renderVsCard(trucks[2] || trucks[0], trucks[3] || trucks[1], 1)}
              {renderVsCard(trucks[4] || trucks[0], trucks[5] || trucks[1], 2)}
            </div>
          </div>


        </>
      )}

      {/* BIKES, TRACTORS & EV */}
      {selectedCategory === 'Bikes & Scooters' && renderGenericCategorySection('Bikes & Scooters', bikes)}
      {selectedCategory === 'Agri Tractors' && renderGenericCategorySection('Agri Tractors', tractors)}
      {selectedCategory === 'Electric (EV)' && renderGenericCategorySection('Electric (EV)', evs)}
    </div>
  );
}
