'use client';

import React, { useState } from 'react';

export interface CompareVehicleCandidate {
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

interface TruckCompareDetailViewProps {
  vehicles: CompareVehicleCandidate[];
  allPool: CompareVehicleCandidate[];
  onBack: () => void;
  onSelectPair: (vA: CompareVehicleCandidate, vB: CompareVehicleCandidate) => void;
  showToast: (msg: string) => void;
}

interface TruckSpecs {
  priceRange: string;
  emi: string;
  rating: string;
  maxPower: string;
  displacement: string;
  fuelTank: string;
  engine: string;
  emission: string;
  maxTorque: string;
  mileage: string;
  gradeability: string;
  maxSpeed: string;
  cylinders: string;
  turningRadius: string;
  batteryCap: string;
  productType: string;
  carrierType: string;
  length: string;
  width: string;
  height: string;
  groundClearance: string;
  wheelbase: string;
  axle: string;
  loadingLength: string;
  payload: string;
  gvw: string;
  kerbWeight: string;
  gearbox: string;
  clutch: string;
  powerSteering: string;
  ac: string;
  cruiseControl: string;
  navigation: string;
  telematics: string;
  tiltableSteering: string;
  armRest: string;
  seatType: string;
  driverDisplay: string;
  adjustableSeat: string;
  seatingCapacity: string;
  tubelessTyres: string;
  seatBelts: string;
  hillHold: string;
  brakes: string;
  frontAxle: string;
  frontSuspension: string;
  rearSuspension: string;
  abs: string;
  parkingBrakes: string;
  chassisType: string;
  bodyOption: string;
  cabinType: string;
  tiltableCabin: string;
  numTyres: string;
  rearTyre: string;
  frontTyre: string;
  chassis: string;
  batteryVolts: string;
  fogLights: string;
}

function getTruckSpecs(v: CompareVehicleCandidate, idx: number): TruckSpecs {
  const nameLower = `${v.brand} ${v.model}`.toLowerCase();
  const isLight = nameLower.includes('407') || nameLower.includes('dost') || nameLower.includes('2049') || nameLower.includes('furio 7');
  const isHeavy = nameLower.includes('signa') || nameLower.includes('prima') || nameLower.includes('blazo') || nameLower.includes('volvo') || nameLower.includes('5528') || nameLower.includes('8035');

  const baseLakh = (v.rawPrice || 2450000) / 100000;
  const priceRange = `₹${baseLakh.toFixed(2)} - ₹${(baseLakh + 2.4).toFixed(2)} Lakh`;
  const emiVal = Math.round((v.rawPrice || 2450000) * 0.0195);

  if (isLight) {
    return {
      priceRange,
      emi: `₹${emiVal.toLocaleString('en-IN')}`,
      rating: '4.6',
      maxPower: '100 hp',
      displacement: '2956 cc',
      fuelTank: '60 Ltr',
      engine: '4SPCR BS6 Phase 2',
      emission: 'BS VI',
      maxTorque: '300 Nm',
      mileage: '10.5 kmpl',
      gradeability: '28 %',
      maxSpeed: '80',
      cylinders: '4',
      turningRadius: '11900',
      batteryCap: '100 Ah',
      productType: 'N1 (Light Commercial Vehicle)',
      carrierType: 'Goods Carrier',
      length: '4815',
      width: '2055',
      height: '2270',
      groundClearance: '215',
      wheelbase: '2955',
      axle: '4x2',
      loadingLength: '3050',
      payload: '2255 Kgs',
      gvw: '4650 kg',
      kerbWeight: '2395',
      gearbox: 'G400 5-Speed Synchromesh',
      clutch: '280 mm',
      powerSteering: 'Yes',
      ac: 'Optional',
      cruiseControl: 'No',
      navigation: 'No',
      telematics: 'Yes',
      tiltableSteering: 'Tilt & Telescopic',
      armRest: 'No',
      seatType: 'Standard',
      driverDisplay: 'Yes',
      adjustableSeat: '4-way adjustable',
      seatingCapacity: 'D+2 Passenger',
      tubelessTyres: 'No',
      seatBelts: 'Yes',
      hillHold: 'No',
      brakes: 'Dual circuit hydraulic / vacuum assisted',
      frontAxle: 'Forged I-Beam Reverse Elliot',
      frontSuspension: 'Parabolic leaf spring',
      rearSuspension: 'Semi-elliptical leaf spring',
      abs: 'Yes',
      parkingBrakes: 'Mechanical transmission brake',
      chassisType: 'Chassis with Cabin',
      bodyOption: 'Customizable body',
      cabinType: 'Day Cabin',
      tiltableCabin: 'No',
      numTyres: '6',
      rearTyre: '7.50 R 16 LT',
      frontTyre: '7.50 R 16 LT',
      chassis: 'Yes',
      batteryVolts: '12 V',
      fogLights: 'Yes'
    };
  }

  if (isHeavy) {
    return {
      priceRange,
      emi: `₹${emiVal.toLocaleString('en-IN')}`,
      rating: '4.8',
      maxPower: idx % 2 === 0 ? '250 hp' : '300 hp',
      displacement: idx % 2 === 0 ? '6700 cc' : '7200 cc',
      fuelTank: '365 / 425 Ltr',
      engine: idx % 2 === 0 ? 'Cummins ISBe 6.7L CRS' : 'mPower 7.2L FuelSmart',
      emission: 'BS VI',
      maxTorque: idx % 2 === 0 ? '950 Nm' : '1100 Nm',
      mileage: idx % 2 === 0 ? '4.5 kmpl' : '4.2 kmpl',
      gradeability: '32 %',
      maxSpeed: '80',
      cylinders: '6',
      turningRadius: '18500',
      batteryCap: '240 Ah',
      productType: 'N3 (Heavy Commercial Tipper / Haulage)',
      carrierType: 'Goods Carrier',
      length: '7620',
      width: '2490',
      height: '2980',
      groundClearance: '268',
      wheelbase: '3880',
      axle: '6x4 / 10-Wheeler',
      loadingLength: '5400',
      payload: '18500 Kgs',
      gvw: '28000 kg',
      kerbWeight: '9500',
      gearbox: 'G1150 9-Speed (8F + 1 Crawler + 1R)',
      clutch: '395 mm',
      powerSteering: 'Yes',
      ac: 'Yes',
      cruiseControl: 'Yes',
      navigation: 'Yes',
      telematics: 'Yes',
      tiltableSteering: 'Tilt & Telescopic',
      armRest: 'Yes',
      seatType: 'Suspended Air Seat',
      driverDisplay: 'Yes',
      adjustableSeat: '6-way adjustable',
      seatingCapacity: 'D+1',
      tubelessTyres: 'Yes',
      seatBelts: 'Yes',
      hillHold: 'Yes',
      brakes: 'Dual circuit full air S-Cam Brakes with ABS',
      frontAxle: 'Heavy Duty Forged I-Beam',
      frontSuspension: 'Parabolic leaf spring with shock absorber',
      rearSuspension: 'Heavy duty bogie suspension',
      abs: 'Yes',
      parkingBrakes: 'Pneumatically operated',
      chassisType: 'Chassis with Cabin',
      bodyOption: 'Customizable / Tipper Body',
      cabinType: 'Sleeper Cabin',
      tiltableCabin: 'Yes',
      numTyres: '10',
      rearTyre: '11 R 20 / 295/90 R20',
      frontTyre: '11 R 20 / 295/90 R20',
      chassis: 'Yes',
      batteryVolts: '24 V',
      fogLights: 'Yes'
    };
  }

  return {
    priceRange,
    emi: `₹${emiVal.toLocaleString('en-IN')}`,
    rating: idx % 2 === 0 ? '4.5' : '4.7',
    maxPower: idx % 2 === 0 ? '160 hp' : '134 kW',
    displacement: idx % 2 === 0 ? '3760 cc' : '3800 cc',
    fuelTank: idx % 2 === 0 ? '190 Ltr' : '190/425 Ltr',
    engine: idx % 2 === 0 ? 'E494 4, 4V CRS' : 'E494 CRS',
    emission: 'BS VI',
    maxTorque: idx % 2 === 0 ? '500 Nm' : '600 Nm',
    mileage: idx % 2 === 0 ? '6.8 kmpl' : '6.5 kmpl',
    gradeability: idx % 2 === 0 ? '20 %' : '23 %',
    maxSpeed: '80',
    cylinders: '4',
    turningRadius: idx % 2 === 0 ? '21600' : '16600',
    batteryCap: idx % 2 === 0 ? '100 Ah' : '240 Ah',
    productType: 'L5N (High Speed Goods Carrier)',
    carrierType: 'Goods Carrier',
    length: idx % 2 === 0 ? '7364' : '8380',
    width: idx % 2 === 0 ? '2338' : '2332',
    height: idx % 2 === 0 ? '1695' : '2722',
    groundClearance: idx % 2 === 0 ? '241' : '258',
    wheelbase: idx % 2 === 0 ? '5490' : '4900',
    axle: '4x2',
    loadingLength: idx % 2 === 0 ? '7364' : '6067',
    payload: idx % 2 === 0 ? '12200 Kgs' : '10690 Kgs',
    gvw: idx % 2 === 0 ? '17750 kg' : '18500 kg',
    kerbWeight: idx % 2 === 0 ? '6000' : '7310',
    gearbox: idx % 2 === 0 ? 'ET 60 S7, 7 Forward + 1 Reverse' : 'ET60S7 (6 Forward + 1 Reverse)',
    clutch: '362 mm',
    powerSteering: 'Yes',
    ac: idx % 2 === 0 ? 'HVAC (Optional)' : 'Yes',
    cruiseControl: 'Yes',
    navigation: 'No',
    telematics: idx % 2 === 0 ? 'Yes' : 'No',
    tiltableSteering: 'Tilt & Telescopic',
    armRest: 'No',
    seatType: 'Standard',
    driverDisplay: 'Yes',
    adjustableSeat: '6 way adjustable',
    seatingCapacity: idx % 2 === 0 ? 'D+2 Passenger' : 'D+1',
    tubelessTyres: 'No',
    seatBelts: 'Yes',
    hillHold: 'No',
    brakes: idx % 2 === 0 ? 'Full Air brake divided line with auto slack adjuster and APDA' : "Dual circuit full air 'S' Cam Brakes",
    frontAxle: idx % 2 === 0 ? 'Parabolic leaf spring suspension' : 'Forged I Beam - Reverse Elliot Type',
    frontSuspension: idx % 2 === 0 ? 'Parabolic with shock absorber' : 'Parabolic suspension',
    rearSuspension: idx % 2 === 0 ? 'Semi elliptical laminated leaves with helper spring' : 'Semi Elliptical suspension',
    abs: 'Yes',
    parkingBrakes: idx % 2 === 0 ? 'Pneumatically operated' : 'Yes',
    chassisType: 'Chassis with Cabin',
    bodyOption: 'Customizable body',
    cabinType: 'Sleeper Cabin',
    tiltableCabin: idx % 2 === 0 ? 'Manually tiltable' : 'Yes',
    numTyres: '6',
    rearTyre: '295/90 R 20',
    frontTyre: '295/90 R 20',
    chassis: 'Yes',
    batteryVolts: idx % 2 === 0 ? '12 V' : '24 V',
    fogLights: 'Yes'
  };
}

export default function TruckCompareDetailView({
  vehicles,
  allPool,
  onBack,
  onSelectPair,
  showToast
}: TruckCompareDetailViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'rating' | 'proscons' | 'specs'>('overview');
  const [hideCommon, setHideCommon] = useState(false);
  const [recTab, setRecTab] = useState<'popular' | 'latest'>('popular');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    basic: true,
    performance: true,
    dimension: true,
    transmission: true,
    features: true,
    brakes: true,
    body: true,
    tyres: true,
    others: true
  });

  const vA = vehicles[0];
  const vB = vehicles[1];
  const specsList = vehicles.map((v, idx) => getTruckSpecs(v, idx));

  const similarTrucks = allPool
    .filter((item) => item.categoryKey === 'Lorry' && !vehicles.some((sel) => sel.model === item.model))
    .slice(0, 4);

  const recommendedTrucks = allPool
    .filter((item) => item.categoryKey === 'Lorry')
    .slice(recTab === 'popular' ? 0 : 4, recTab === 'popular' ? 4 : 8);

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderSpecRow = (label: string, values: string[]) => {
    if (hideCommon && values.every((val) => val === values[0])) {
      return null;
    }
    return (
      <div key={label} style={{ borderBottom: '1px solid #f1f5f9', padding: '12px 16px' }}>
        <div style={{ textAlign: 'center', fontSize: '12px', color: '#64748b', fontWeight: 600, marginBottom: '6px' }}>
          {label}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${vehicles.length}, minmax(0, 1fr))`, gap: '16px', textAlign: 'center' }}>
          {values.map((val, i) => (
            <div key={i} style={{ fontSize: '14px', fontWeight: 600, color: '#0f172a' }}>
              {val}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderAccordionSection = (key: string, title: string, rows: { label: string; values: string[] }[]) => {
    const isOpen = openSections[key] !== false;
    return (
      <div key={key} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', marginBottom: '16px', overflow: 'hidden' }}>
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
        {isOpen && <div>{rows.map((r) => renderSpecRow(r.label, r.values))}</div>}
      </div>
    );
  };

  return (
    <div style={{ padding: '16px 24px', maxWidth: '1280px', margin: '0 auto', background: '#f8fafc' }}>
      {/* Top Back + Comparison Summary Header */}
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
          Below is the detailed Truck comparison, based on price, specifications &amp; other features, of {vA.brand} {vA.model} and {vB.brand} {vB.model}. {vA.brand} {vA.model} is priced between {specsList[0].priceRange} while {vB.brand} {vB.model} is priced between {specsList[1].priceRange}. Talking about technical specifications, {vA.brand} {vA.model} houses a {specsList[0].displacement} engine while {vB.brand} {vB.model} houses a {specsList[1].displacement} engine.
        </p>
      </div>

      {/* Hero Cards + Similar Truck */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px 20px', marginBottom: '12px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${vehicles.length}, minmax(0, 1fr)) 260px`, gap: '16px', alignItems: 'stretch' }}>
          {vehicles.map((v, idx) => (
            <div key={v.id} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ height: '135px', borderRadius: '8px', overflow: 'hidden', background: '#f8fafc', marginBottom: '10px' }}>
                  <img src={v.image} alt={v.model} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#0f172a' }}>{v.brand} {v.model}</div>
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>{v.variant}</div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#371F76', marginTop: '6px' }}>{specsList[idx].priceRange}</div>
              </div>
              <button
                type="button"
                onClick={() => showToast(`Dealer request sent for ${v.brand} ${v.model}!`)}
                style={{
                  marginTop: '12px',
                  width: '100%',
                  padding: '9px',
                  borderRadius: '8px',
                  border: '1.5px solid #371F76',
                  background: '#ffffff',
                  color: '#371F76',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Talk to Dealer
              </button>
            </div>
          ))}

          {/* Similar Truck Box */}
          <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>Similar Truck</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {similarTrucks.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onSelectPair(vA, st)}
                    style={{ textAlign: 'left', background: 'none', border: 'none', padding: '3px 0', color: '#371F76', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    + {st.brand} {st.model}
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

      {/* Navigation Tabs & Hide Common Features */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0 16px', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', gap: '20px' }}>
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'rating', label: 'Rating & Review' },
            { id: 'proscons', label: 'Pros & Cons' },
            { id: 'specs', label: 'Technical Specifications' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveSubTab(t.id as any)}
              style={{
                padding: '12px 4px',
                background: 'none',
                border: 'none',
                borderBottom: activeSubTab === t.id ? '2.5px solid #371F76' : '2.5px solid transparent',
                color: activeSubTab === t.id ? '#371F76' : '#475569',
                fontWeight: activeSubTab === t.id ? 700 : 600,
                fontSize: '13.5px',
                cursor: 'pointer'
              }}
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

      {/* Overview Table */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', marginBottom: '16px', overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', fontSize: '16.5px', fontWeight: 800, color: '#0f172a' }}>
          Overview: {vehicles.map((v) => `${v.brand} ${v.model}`).join(' vs ')}
        </div>
        {renderSpecRow('Brand', vehicles.map((v) => v.brand))}
        {renderSpecRow('Ex-Showroom Price*', specsList.map((s) => s.priceRange))}
        {renderSpecRow('Variant', vehicles.map((v) => `${v.brand} ${v.model} (${v.variant})`))}
        {renderSpecRow('User Rating', specsList.map((s) => `${s.rating} ★`))}
        {renderSpecRow('Fuel Type', vehicles.map((v) => v.fuel))}
        {renderSpecRow('Vehicle Type', vehicles.map(() => 'Truck'))}
      </div>

      {/* Detailed Spec Accordions */}
      {renderAccordionSection('basic', 'Basic Information', [
        { label: 'Model Name', values: vehicles.map((v) => v.model) },
        { label: 'Brand Name', values: vehicles.map((v) => v.brand) },
        { label: 'Body Type', values: vehicles.map(() => 'Truck') },
        { label: 'Finance Available (EMI)', values: specsList.map((s) => s.emi) }
      ])}

      {renderAccordionSection('performance', 'Performance', [
        { label: 'Max Power', values: specsList.map((s) => s.maxPower) },
        { label: 'Engine Displacement (cc)', values: specsList.map((s) => s.displacement) },
        { label: 'Fuel Tank (Litres)', values: specsList.map((s) => s.fuelTank) },
        { label: 'Engine', values: specsList.map((s) => s.engine) },
        { label: 'Fuel Type', values: vehicles.map((v) => v.fuel) },
        { label: 'Emission Norms', values: specsList.map((s) => s.emission) },
        { label: 'Max Torque', values: specsList.map((s) => s.maxTorque) },
        { label: 'Mileage', values: specsList.map((s) => s.mileage) },
        { label: 'Gradeability (%)', values: specsList.map((s) => s.gradeability) },
        { label: 'Max Speed (km/h)', values: specsList.map((s) => s.maxSpeed) },
        { label: 'Engine Cylinders', values: specsList.map((s) => s.cylinders) },
        { label: 'Turning Radius (mm)', values: specsList.map((s) => s.turningRadius) },
        { label: 'Battery Capacity', values: specsList.map((s) => s.batteryCap) },
        { label: 'Product Type', values: specsList.map((s) => s.productType) },
        { label: 'Carrier Type', values: specsList.map((s) => s.carrierType) }
      ])}

      {renderAccordionSection('dimension', 'Dimension', [
        { label: 'Overall Length (mm)', values: specsList.map((s) => s.length) },
        { label: 'Overall Width (mm)', values: specsList.map((s) => s.width) },
        { label: 'Overall Height (mm)', values: specsList.map((s) => s.height) },
        { label: 'Ground Clearance (mm)', values: specsList.map((s) => s.groundClearance) },
        { label: 'Wheelbase (mm)', values: specsList.map((s) => s.wheelbase) },
        { label: 'Axle Configuration', values: specsList.map((s) => s.axle) },
        { label: 'Loading Length (mm)', values: specsList.map((s) => s.loadingLength) }
      ])}

      {renderAccordionSection('transmission', 'Transmission & Loading Capacity', [
        { label: 'Transmission', values: vehicles.map((v) => v.transmission) },
        { label: 'Payload (Kgs)', values: specsList.map((s) => s.payload) },
        { label: 'GVW / GCW (Kgs)', values: specsList.map((s) => s.gvw) },
        { label: 'Kerb Weight (Kgs)', values: specsList.map((s) => s.kerbWeight) },
        { label: 'Gear Box', values: specsList.map((s) => s.gearbox) },
        { label: 'Clutch', values: specsList.map((s) => s.clutch) },
        { label: 'Power Steering', values: specsList.map((s) => s.powerSteering) }
      ])}

      {renderAccordionSection('features', 'Features', [
        { label: 'Steering', values: specsList.map(() => 'Power Steering') },
        { label: 'A/C', values: specsList.map((s) => s.ac) },
        { label: 'Cruise Control', values: specsList.map((s) => s.cruiseControl) },
        { label: 'Navigation System', values: specsList.map((s) => s.navigation) },
        { label: 'Telematics', values: specsList.map((s) => s.telematics) },
        { label: 'Tiltable Steering', values: specsList.map((s) => s.tiltableSteering) },
        { label: 'Arm-rest', values: specsList.map((s) => s.armRest) },
        { label: 'Seat Type', values: specsList.map((s) => s.seatType) },
        { label: 'Driver Information Display', values: specsList.map((s) => s.driverDisplay) },
        { label: 'Adjustable Driver Seat', values: specsList.map((s) => s.adjustableSeat) },
        { label: 'Seating Capacity', values: specsList.map((s) => s.seatingCapacity) },
        { label: 'Tubeless Tyres', values: specsList.map((s) => s.tubelessTyres) },
        { label: 'Seat Belts', values: specsList.map((s) => s.seatBelts) },
        { label: 'Hill Hold', values: specsList.map((s) => s.hillHold) }
      ])}

      {renderAccordionSection('brakes', 'Brakes & Suspension', [
        { label: 'Brakes', values: specsList.map((s) => s.brakes) },
        { label: 'Front Axle', values: specsList.map((s) => s.frontAxle) },
        { label: 'Front Suspension', values: specsList.map((s) => s.frontSuspension) },
        { label: 'Rear Suspension', values: specsList.map((s) => s.rearSuspension) },
        { label: 'ABS', values: specsList.map((s) => s.abs) },
        { label: 'Parking Brakes', values: specsList.map((s) => s.parkingBrakes) }
      ])}

      {renderAccordionSection('body', 'Body Option & Cabin Type', [
        { label: 'Chassis Type', values: specsList.map((s) => s.chassisType) },
        { label: 'Body Option', values: specsList.map((s) => s.bodyOption) },
        { label: 'Cabin Type', values: specsList.map((s) => s.cabinType) },
        { label: 'Tiltable Cabin', values: specsList.map((s) => s.tiltableCabin) }
      ])}

      {renderAccordionSection('tyres', 'Tyres', [
        { label: 'Number of Tyre', values: specsList.map((s) => s.numTyres) },
        { label: 'Rear Tyre', values: specsList.map((s) => s.rearTyre) },
        { label: 'Front Tyre', values: specsList.map((s) => s.frontTyre) }
      ])}

      {renderAccordionSection('others', 'Others', [
        { label: 'Chassis', values: specsList.map((s) => s.chassis) },
        { label: 'Battery (Volts)', values: specsList.map((s) => s.batteryVolts) },
        { label: 'Fog Lights', values: specsList.map((s) => s.fogLights) }
      ])}

      {/* Compare With Similar Truck */}
      {[vA, vB].map((baseTruck) => (
        <div key={baseTruck.id} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px 20px', marginBottom: '16px' }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>
            Compare {baseTruck.brand} {baseTruck.model} With Similar Truck
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '14px' }}>
            {similarTrucks.slice(0, 3).map((sim) => (
              <div key={sim.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', background: '#ffffff' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: '95px', position: 'relative' }}>
                  <img src={baseTruck.image} alt={baseTruck.model} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <img src={sim.image} alt={sim.model} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <span style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', background: '#ffffff', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 800, color: '#371F76', boxShadow: '0 2px 6px rgba(0,0,0,0.15)' }}>VS</span>
                </div>
                <div style={{ padding: '10px 12px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                    {baseTruck.model} vs {sim.model}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectPair(baseTruck, sim)}
                    style={{ background: 'none', border: 'none', padding: 0, color: '#371F76', fontSize: '11.5px', fontWeight: 800, cursor: 'pointer', textTransform: 'uppercase' }}
                  >
                    {baseTruck.model} VS {sim.model} &rsaquo;
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Recommended Trucks */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '18px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>Recommended Trucks</h3>
          <button
            type="button"
            onClick={onBack}
            style={{ background: 'none', border: 'none', color: '#371F76', fontSize: '12px', fontWeight: 800, cursor: 'pointer' }}
          >
            VIEW ALL POPULAR TRUCKS &rsaquo;
          </button>
        </div>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
          {(['popular', 'latest'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setRecTab(t)}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: recTab === t ? '1px solid #371F76' : '1px solid #e2e8f0',
                background: recTab === t ? '#f5f3ff' : '#ffffff',
                color: recTab === t ? '#371F76' : '#64748b',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
                textTransform: 'capitalize'
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '14px' }}>
          {recommendedTrucks.map((trk) => (
            <div key={trk.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden', paddingBottom: '10px' }}>
              <img src={trk.image} alt={trk.model} style={{ width: '100%', height: '110px', objectFit: 'cover' }} />
              <div style={{ padding: '10px 12px 0 12px' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>{trk.brand} {trk.model}</div>
                <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#371F76', marginTop: '4px' }}>₹{(trk.rawPrice / 100000).toFixed(2)} Lakh*</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
