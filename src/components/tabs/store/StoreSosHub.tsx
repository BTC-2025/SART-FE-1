'use client';

import React, { useMemo, useState } from 'react';
import EmergencyBookingConfirmView, { SelectedSosServiceInfo } from './EmergencyBookingConfirmView';
import './StoreSosModern.css';

interface StoreSosHubProps {
  showToast: (msg: string) => void;
}

interface SosServiceItem {
  id: string;
  issueKey: string;
  vehicleTags: string[];
  icon: string;
  etaBadge: string;
  title: string;
  price: string;
  priceSub: string;
  desc: string;
  bullets: string[];
  driverName: string;
  driverPhone: string;
  assignedUnit: string;
}

const SOS_DISPATCH_SERVICES: SosServiceItem[] = [
  {
    id: 'srv-breakdown',
    issueKey: 'breakdown',
    vehicleTags: ['All', 'Car', 'Bike', 'Auto', 'Van', 'Truck', 'EV'],
    icon: 'fa-screwdriver-wrench',
    etaBadge: '12-15 Mins • 2.4 km away',
    title: 'On-Spot Mechanical Breakdown Repair',
    price: '₹349 Visit Fee',
    priceSub: 'Base charge',
    desc: 'Minor engine issues, radiator, belts, wiring, sensor faults & clutch triage.',
    bullets: [
      'Certified mobile mechanic dispatch',
      'On-spot diagnostic & minor spares',
      '30-min included technician labor'
    ],
    driverName: 'Murugan K. (4.9 ★ • 1,420+ Dispatches)',
    driverPhone: '+91 98400 12345',
    assignedUnit: 'Patrol Van #TN-09-RSA-412'
  },
  {
    id: 'srv-towing',
    issueKey: 'towing',
    vehicleTags: ['All', 'Car', 'Bike', 'Auto', 'Van', 'Truck', 'EV'],
    icon: 'fa-truck-pickup',
    etaBadge: '18-20 Mins • Flatbed nearby',
    title: 'Hydraulic Flatbed & Crane Towing',
    price: '₹999 Starting',
    priceSub: '+ ₹35 / km',
    desc: 'Safe hydraulic tilt flatbed & wheel-lift crane for cars, SUVs & bikes.',
    bullets: [
      'Zero-damage hydraulic flatbed',
      'Towing to nearest authorized garage',
      'Live GPS towing tracking'
    ],
    driverName: 'Selvam R. (4.8 ★ • 980+ Tow Dispatches)',
    driverPhone: '+91 98400 54321',
    assignedUnit: 'Flatbed Recovery Truck #TN-07-TOW-881'
  },
  {
    id: 'srv-puncture',
    issueKey: 'puncture',
    vehicleTags: ['All', 'Car', 'Bike', 'Auto', 'Van', 'Truck', 'EV'],
    icon: 'fa-circle-dot',
    etaBadge: '10-12 Mins • Quick Response',
    title: 'Tubeless Puncture & Wheel Swap',
    price: '₹199 per Tyre',
    priceSub: 'Includes air',
    desc: 'Stepney wheel change or on-site tubeless tyre puncture repair.',
    bullets: [
      'Puncture strip installation & air top-up',
      'Spare wheel swap using hydraulic jack',
      'High-pressure portable inflator check'
    ],
    driverName: 'Vignesh P. (4.9 ★ • 2,100+ Punctures)',
    driverPhone: '+91 98400 67890',
    assignedUnit: 'Rapid Tyre Patrol #TN-01-RSA-109'
  },
  {
    id: 'srv-battery',
    issueKey: 'battery',
    vehicleTags: ['All', 'Car', 'Bike', 'Auto', 'Van', 'Truck'],
    icon: 'fa-car-battery',
    etaBadge: '12-15 Mins • Rapid Arrival',
    title: 'Emergency Battery Jumpstart',
    price: '₹299 Jumpstart',
    priceSub: 'Test included',
    desc: 'Jumpstart service with professional booster cables or battery replacement.',
    bullets: [
      'Heavy-duty booster cable jumpstart',
      'Battery health & alternator output test',
      'Instant on-spot replacement if required'
    ],
    driverName: 'Karthik S. (4.9 ★ • 850+ Dispatches)',
    driverPhone: '+91 98400 99887',
    assignedUnit: 'Battery Support Unit #TN-09-BAT-304'
  },
  {
    id: 'srv-fuel-ev',
    issueKey: 'fuel_ev',
    vehicleTags: ['All', 'Car', 'Bike', 'Auto', 'Van', 'Truck', 'EV'],
    icon: 'fa-gas-pump',
    etaBadge: '15 Mins • Emergency Dispatch',
    title: 'Emergency Fuel & Mobile EV Charger',
    price: '₹249 / ₹699 EV',
    priceSub: 'Delivery fee',
    desc: '5L emergency Petrol/Diesel delivery or portable EV emergency charging.',
    bullets: [
      '5 Litres emergency fuel delivery',
      'Fast mobile EV charging (up to 15 km range)',
      'Spill-proof approved safety transport'
    ],
    driverName: 'Aravind M. (4.8 ★ • 1,120+ Fuel Rescues)',
    driverPhone: '+91 98400 11223',
    assignedUnit: 'Mobile Fuel & EV Van #TN-02-EV-550'
  },
  {
    id: 'srv-accident',
    issueKey: 'towing',
    vehicleTags: ['All', 'Car', 'Bike', 'Auto', 'Van', 'Truck', 'EV'],
    icon: 'fa-triangle-exclamation',
    etaBadge: 'Priority 1 • Immediate Dispatch',
    title: 'Accident Triage & Insurance Drop',
    price: '100% Free Triage',
    priceSub: 'Towing as per policy',
    desc: 'Critical accident towing, documentation help & safe cashless garage drop.',
    bullets: [
      'Priority towing & flatbed dispatch',
      'Police / insurance desk coordination',
      'Safe transit to cashless network garage'
    ],
    driverName: 'Dinesh Kumar (Accident Commander)',
    driverPhone: '+91 98400 44556',
    assignedUnit: 'Heavy Recovery Crane #TN-09-REC-901'
  },
  {
    id: 'srv-lockout',
    issueKey: 'locked',
    vehicleTags: ['All', 'Car', 'Van', 'Truck', 'EV'],
    icon: 'fa-key',
    etaBadge: '15-20 Mins • Lockout Unit',
    title: 'Key Lockout Rescue Assistance',
    price: '₹449 Fixed Fee',
    priceSub: 'Zero damage entry',
    desc: 'Non-destructive unlocking when keys are locked inside cabin or trunk.',
    bullets: [
      '100% scratch-free air wedge unlocking',
      'Smart key fob battery check on spot',
      'RC & ID verification at dispatch'
    ],
    driverName: 'Ramesh Babu (Lockout Specialist)',
    driverPhone: '+91 98400 77889',
    assignedUnit: 'Rapid Lockout Patrol #TN-01-KEY-007'
  }
];

export default function StoreSosHub({ showToast }: StoreSosHubProps) {
  const [sosVehicleType, setSosVehicleType] = useState<string>('All');
  const [sosEmergencyIssue, setSosEmergencyIssue] = useState<string>('all');
  const [selectedServiceTile, setSelectedServiceTile] = useState<string>('Towing');
  const [sosLocationName, setSosLocationName] = useState<string>(
    'Anna Salai, Guindy, Chennai • NH-45 Highway km 18'
  );
  const [sosActiveSubView, setSosActiveSubView] = useState<'overview' | 'tracking'>('overview');

  // Booking Online form state (Image 1)
  const [bookingPhone, setBookingPhone] = useState<string>('');
  const [bookingRegNo, setBookingRegNo] = useState<string>('');
  const [bookingModel, setBookingModel] = useState<string>('');
  const [pickupLocation, setPickupLocation] = useState<string>('Anna Salai, Guindy, Chennai');
  const [dropLocation, setDropLocation] = useState<string>('');
  const [initialDispatched, setInitialDispatched] = useState<boolean>(false);

  const [selectedSosService, setSelectedSosService] = useState<SelectedSosServiceInfo | null>(null);

  const filteredDispatchCards = useMemo(() => {
    return SOS_DISPATCH_SERVICES.filter((card) => {
      if (sosVehicleType !== 'All' && !card.vehicleTags.includes(sosVehicleType)) {
        return false;
      }
      if (sosEmergencyIssue !== 'all' && card.issueKey !== sosEmergencyIssue) {
        return false;
      }
      return true;
    });
  }, [sosVehicleType, sosEmergencyIssue]);

  const launchTrackingFor = (svc: SelectedSosServiceInfo, markDispatched = false) => {
    setSelectedSosService(svc);
    setInitialDispatched(markDispatched);
    setSosActiveSubView('tracking');
    showToast(`Opened booking confirmation for ${svc.title}`);
  };

  const handleBookOnlineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetPhone = bookingPhone.trim() || '+91 98765 43210';
    const targetReg = bookingRegNo.trim() || 'TN-09-AB-4321';
    const targetModel = bookingModel.trim() || 'Hyundai Creta SX';
    const targetPickup = pickupLocation.trim() || sosLocationName;
    if (!bookingPhone.trim()) setBookingPhone(targetPhone);
    if (!bookingRegNo.trim()) setBookingRegNo(targetReg);
    if (!bookingModel.trim()) setBookingModel(targetModel);
    setSosLocationName(targetPickup);
    launchTrackingFor(
      {
        title: `${selectedServiceTile} Dispatch (${targetModel})`,
        icon: 'fa-truck-medical',
        time: '11-15 Mins',
        price: 'Confirmed',
        categoryTag: targetReg,
        desc: `Emergency booking confirmed for ${targetPhone}${dropLocation ? ` -> Drop: ${dropLocation}` : ''}`,
        features: [
          `Pickup: ${targetPickup}`,
          `Vehicle: ${targetModel} (${targetReg})`,
          'Real-time GPS tracking active',
          'Zero hidden fees guarantee'
        ],
        assignedUnit: 'Patrol Van #TN-09-RSA-412',
        driverName: 'Murugan K. (4.9 ★ • 1,420+ Dispatches)',
        driverPhone: '+91 98400 12345'
      },
      true
    );
  };

  const ROADSIDE_TILES = [
    { id: 'Towing', desc: 'Anything from flatbed to safe lifting', icon: 'fa-truck-pickup', issue: 'towing' },
    { id: 'Flat-Tyre', desc: 'Tube or Tubeless puncture repair', icon: 'fa-circle-dot', issue: 'puncture' },
    { id: 'Battery-Jumpstart', desc: 'Get jumpstart from professionals', icon: 'fa-car-battery', issue: 'battery' },
    { id: 'Starting Problem', desc: 'Make your vehicle moving', icon: 'fa-screwdriver-wrench', issue: 'breakdown' },
    { id: 'Key-Unlock-Assistance', desc: 'One-stop unlock assistance', icon: 'fa-key', issue: 'locked' },
    { id: 'Fuel-Delivery', desc: 'Petrol/Diesel & EV fast charge', icon: 'fa-gas-pump', issue: 'fuel_ev' }
  ];

  const FITMENT_TILES = [
    { id: 'Fitment Service', desc: 'Make your vehicle upgrade', icon: 'fa-gear', issue: 'breakdown' },
    { id: 'Dashcam Installation', desc: 'Capture every driving moment', icon: 'fa-video', issue: 'breakdown' },
    { id: 'Multimedia System Installation', desc: 'Enhance your driving experience', icon: 'fa-tv', issue: 'breakdown' }
  ];

  const GENERAL_REPAIR_TILES = [
    { id: 'Car Inspection', desc: 'Get your car inspected', icon: 'fa-clipboard-check', issue: 'breakdown' },
    { id: 'Bike Express Services', desc: 'Full bike service at your doorstep', icon: 'fa-motorcycle', issue: 'breakdown' }
  ];

  return (
    <section className="rsa-page-wrap">
      {sosActiveSubView === 'overview' ? (
        <>
          {/* SECTION 1 (IMAGE 1): HERO BANNER + BOOKING ONLINE + CONNECT WITH US */}
          <div className="rsa-hero-shell animate-fade-in">
            <div className="rsa-hero-top-grid">
              <div>
                <span className="rsa-eyebrow">YOUR VEHICLE, OUR PRIORITY</span>
                <h1 className="rsa-hero-title">
                  Highway Breakdown, Accident or Flat Tyre?
                </h1>
                <p className="rsa-hero-desc">
                  SART dispatches certified mechanics, hydraulic flatbeds, emergency fuel, or mobile EV chargers in 12-15 mins.
                </p>

                <div className="rsa-hero-chips-row">
                  <span className="rsa-chip"><i className="fa-solid fa-motorcycle" style={{ color: '#ea580c' }}></i> Bike &amp; Car Towing</span>
                  <span className="rsa-chip"><i className="fa-solid fa-bolt" style={{ color: '#16a34a' }}></i> EV Mobile Charging</span>
                  <span className="rsa-chip"><i className="fa-solid fa-truck-moving" style={{ color: '#0284c7' }}></i> Heavy Truck SOS</span>
                </div>

                <div className="rsa-hero-chips-row">
                  <span className="rsa-chip"><span className="rsa-chip-dot"></span> 14 Units Active Nearby</span>
                  <span className="rsa-chip"><i className="fa-regular fa-clock" style={{ color: '#f97316' }}></i> 11.4 Mins Avg Arrival</span>
                  <span className="rsa-chip"><i className="fa-solid fa-location-dot" style={{ color: '#ef4444' }}></i> NH-45 &bull; NH-4 &bull; ECR &bull; OMR</span>
                </div>
              </div>

              <div className="rsa-hero-visual-box">
                <img src="/images/sos-highway-breakdown-2.jpg" alt="SART Roadside Tow & Recovery" />
                <span className="rsa-hero-visual-badge">
                  <i className="fa-solid fa-shield-halved"></i>
                  <span>SART 24/7 Roadside Fleet</span>
                </span>
              </div>
            </div>

            <div className="rsa-booking-connect-grid">
              {/* Left: Booking Online Form */}
              <form className="rsa-booking-card" onSubmit={handleBookOnlineSubmit}>
                <h3 className="rsa-card-head-title">Booking Online</h3>
                <p className="rsa-card-head-sub">Instant dispatch to your exact live GPS location</p>

                <div className="rsa-form-row-3">
                  <div className="rsa-field">
                    <label>Mobile Number</label>
                    <input
                      type="tel"
                      value={bookingPhone}
                      onChange={(e) => setBookingPhone(e.target.value)}
                      placeholder="Enter Mobile Number"
                    />
                  </div>
                  <div className="rsa-field">
                    <label>Vehicle Reg No</label>
                    <input
                      type="text"
                      value={bookingRegNo}
                      onChange={(e) => setBookingRegNo(e.target.value.toUpperCase())}
                      placeholder="e.g., DL03-CW-3122"
                    />
                  </div>
                  <div className="rsa-field">
                    <label>Vehicle Make &amp; Model</label>
                    <input
                      type="text"
                      value={bookingModel}
                      onChange={(e) => setBookingModel(e.target.value)}
                      placeholder="e.g., Maruti Swift, Hyundai Creta"
                    />
                  </div>
                </div>

                <div className="rsa-form-row-action">
                  <div className="rsa-field">
                    <label>Pickup Location</label>
                    <input
                      type="text"
                      value={pickupLocation}
                      onChange={(e) => setPickupLocation(e.target.value)}
                      placeholder="Enter current GPS / highway point"
                    />
                  </div>
                  <div className="rsa-field">
                    <label>Drop Location</label>
                    <input
                      type="text"
                      value={dropLocation}
                      onChange={(e) => setDropLocation(e.target.value)}
                      placeholder="Enter Drop Location / Garage (Optional)"
                    />
                  </div>
                  <button type="submit" className="rsa-book-now-btn">
                    <span>BOOK NOW</span>
                    <i className="fa-solid fa-arrow-right"></i>
                  </button>
                </div>

                <div className="rsa-trust-line">
                  <span><i className="fa-solid fa-check" style={{ color: '#16a34a' }}></i> Instant GPS tracking</span>
                  <span><i className="fa-solid fa-check" style={{ color: '#16a34a' }}></i> No hidden charges</span>
                  <span><i className="fa-solid fa-check" style={{ color: '#16a34a' }}></i> Certified mechanics</span>
                </div>
              </form>

              {/* Right: Connect With Us */}
              <div className="rsa-connect-card">
                <h3 className="rsa-card-head-title" style={{ marginBottom: 12 }}>Connect with us</h3>
                <a href="tel:18007278767" className="rsa-hotline-box">
                  <div className="rsa-hotline-icon">
                    <i className="fa-solid fa-headset"></i>
                  </div>
                  <div className="rsa-hotline-meta">
                    <small>24/7 EMERGENCY HOTLINE</small>
                    <strong>1800-SART-SOS</strong>
                    <span>(1800-7278-767)</span>
                  </div>
                </a>

                <button
                  type="button"
                  className="rsa-wa-btn"
                  onClick={() => {
                    window.open('https://wa.me/918197852852?text=Hi%20SART%20SOS%2C%20I%20need%20roadside%20assistance!', '_blank');
                    showToast('Opening WhatsApp SOS Live Channel (8197 852 852)...');
                  }}
                >
                  <i className="fa-brands fa-whatsapp" style={{ fontSize: 16 }}></i>
                  <span>WhatsApp SOS &bull; Chat Live (8197 852 852)</span>
                </button>

                <div className="rsa-trust-line" style={{ marginTop: 12 }}>
                  <span><i className="fa-solid fa-check" style={{ color: '#16a34a' }}></i> 100% Secure</span>
                  <span><i className="fa-solid fa-check" style={{ color: '#16a34a' }}></i> Dispatch within 3 Mins</span>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2 (IMAGE 2): OUR ASSISTANCE & REPAIR SERVICES */}
          <div className="rsa-services-directory animate-fade-in">
            <div className="rsa-dir-header">
              <h2>Our Assistance &amp; Repair Services</h2>
              <p>Instant dispatch for breakdown rescue, vehicle fitments, and doorstep services nationwide</p>

              <div className="rsa-vtype-pills">
                {[
                  { id: 'All', label: 'All Vehicles', icon: 'fa-layer-group' },
                  { id: 'Car', label: 'Car / SUV', icon: 'fa-car-side' },
                  { id: 'Bike', label: 'Bike / Scooter', icon: 'fa-motorcycle' },
                  { id: 'Auto', label: '3-Wheeler', icon: 'fa-trailer' },
                  { id: 'Van', label: 'Commercial Van', icon: 'fa-van-shuttle' },
                  { id: 'Truck', label: 'Heavy Truck', icon: 'fa-truck-moving' },
                  { id: 'EV', label: 'Electric Vehicle (EV)', icon: 'fa-bolt' }
                ].map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={`rsa-vtype-pill ${sosVehicleType === v.id ? 'active' : ''}`}
                    onClick={() => {
                      setSosVehicleType(v.id);
                      showToast(`Selected vehicle type: ${v.label}`);
                    }}
                  >
                    <i className={`fa-solid ${v.icon}`}></i>
                    <span>{v.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rsa-3col-directory">
              {/* Column 1: Roadside Assistance */}
              <div>
                <h3 className="rsa-col-heading">
                  <i className="fa-solid fa-wrench" style={{ color: '#f97316' }}></i> Roadside Assistance
                </h3>
                <div className="rsa-tiles-2col">
                  {ROADSIDE_TILES.map((t) => (
                    <div
                      key={t.id}
                      className={`rsa-service-tile ${selectedServiceTile === t.id ? 'highlighted' : ''}`}
                      onClick={() => {
                        setSelectedServiceTile(t.id);
                        setSosEmergencyIssue(t.issue);
                        showToast(`Selected ${t.id}`);
                      }}
                    >
                      <div className="rsa-tile-top">
                        <div className="rsa-tile-icon"><i className={`fa-solid ${t.icon}`}></i></div>
                        {selectedServiceTile === t.id && (
                          <span className="rsa-tile-book-badge">Book &rarr;</span>
                        )}
                      </div>
                      <strong>{t.id}</strong>
                      <span>{t.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Column 2: Fitment Services */}
              <div>
                <h3 className="rsa-col-heading">
                  <i className="fa-solid fa-gear" style={{ color: '#0284c7' }}></i> Fitment Services
                </h3>
                <div className="rsa-tiles-1col">
                  {FITMENT_TILES.map((t) => (
                    <div
                      key={t.id}
                      className={`rsa-service-tile ${selectedServiceTile === t.id ? 'highlighted' : ''}`}
                      onClick={() => {
                        setSelectedServiceTile(t.id);
                        showToast(`Selected ${t.id} - Click Dispatch or Book Now`);
                      }}
                    >
                      <div className="rsa-tile-top">
                        <div className="rsa-tile-icon" style={{ color: '#0284c7' }}>
                          <i className={`fa-solid ${t.icon}`}></i>
                        </div>
                        {selectedServiceTile === t.id && (
                          <span className="rsa-tile-book-badge">Book &rarr;</span>
                        )}
                      </div>
                      <strong>{t.id}</strong>
                      <span>{t.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Column 3: General Repair Services */}
              <div>
                <h3 className="rsa-col-heading">
                  <i className="fa-solid fa-clipboard-list" style={{ color: '#ca8a04' }}></i> General Repair Services
                </h3>
                <div className="rsa-tiles-1col">
                  {GENERAL_REPAIR_TILES.map((t) => (
                    <div
                      key={t.id}
                      className={`rsa-service-tile ${selectedServiceTile === t.id ? 'highlighted' : ''}`}
                      onClick={() => {
                        setSelectedServiceTile(t.id);
                        showToast(`Selected ${t.id}`);
                      }}
                    >
                      <div className="rsa-tile-top">
                        <div className="rsa-tile-icon" style={{ color: '#ca8a04' }}>
                          <i className={`fa-solid ${t.icon}`}></i>
                        </div>
                        {selectedServiceTile === t.id && (
                          <span className="rsa-tile-book-badge">Book &rarr;</span>
                        )}
                      </div>
                      <strong>{t.id}</strong>
                      <span>{t.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 3 (IMAGE 3): LIVE LOCATION + ISSUE FILTER + DISPATCH CARDS */}
          <div className="rsa-live-loc-bar">
            <div className="rsa-loc-left">
              <div className="rsa-loc-pin"><i className="fa-solid fa-location-dot"></i></div>
              <div className="rsa-loc-meta">
                <small>LIVE LOCATION</small>
                <strong>Detected Highway / City Location: {sosLocationName}</strong>
                <span>Nearest Patrol Unit: 2.4 km away (Est. 11 Mins) &bull; 14 Units Active Nearby</span>
              </div>
            </div>
            <button
              type="button"
              className="rsa-change-loc-btn"
              onClick={() => {
                const updated = prompt('Enter your current highway location or city:', sosLocationName);
                if (updated && updated.trim()) {
                  setSosLocationName(updated.trim());
                  setPickupLocation(updated.trim());
                  showToast(`Updated SOS location to ${updated.trim()}`);
                }
              }}
            >
              Change Location <i className="fa-solid fa-location-dot"></i>
            </button>
          </div>

          <div className="rsa-issue-pills-row">
            <span style={{ fontSize: 13, fontWeight: 700, color: '#475569', marginRight: 4 }}>Filter by Issue:</span>
            {[
              { id: 'all', label: 'All Emergency Services' },
              { id: 'breakdown', label: 'Engine Breakdown' },
              { id: 'puncture', label: 'Flat Tyre' },
              { id: 'battery', label: 'Dead Battery' },
              { id: 'fuel_ev', label: 'Out of Fuel / EV 0%' },
              { id: 'towing', label: 'Accident / Towing' },
              { id: 'locked', label: 'Key Lockout' }
            ].map((iss) => (
              <button
                key={iss.id}
                type="button"
                className={`rsa-vtype-pill ${sosEmergencyIssue === iss.id ? 'active' : ''}`}
                onClick={() => setSosEmergencyIssue(iss.id)}
              >
                {iss.label}
              </button>
            ))}
          </div>

          <div className="rsa-dispatch-grid">
            {filteredDispatchCards.map((card) => (
              <article key={card.id} className="rsa-dispatch-card animate-fade-in">
                <span className="rsa-eta-pill">
                  <i className="fa-regular fa-clock" style={{ marginRight: 4 }}></i>
                  {card.etaBadge}
                </span>

                <h4 className="rsa-dispatch-title">
                  <i className={`fa-solid ${card.icon}`} style={{ color: '#ea580c' }}></i>
                  <span>{card.title}</span>
                </h4>

                <p className="rsa-dispatch-desc">{card.desc}</p>

                <ul className="rsa-dispatch-bullets">
                  {card.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>

                <div className="rsa-dispatch-footer">
                  <div className="rsa-dispatch-price">
                    <strong>{card.price}</strong>
                    <span>{card.priceSub}</span>
                  </div>
                  <button
                    type="button"
                    className="rsa-dispatch-btn"
                    onClick={() =>
                      launchTrackingFor({
                        title: card.title,
                        icon: card.icon,
                        time: card.etaBadge.split('•')[0].trim(),
                        price: card.price,
                        categoryTag: sosVehicleType === 'All' ? 'All Vehicles' : sosVehicleType,
                        desc: card.desc,
                        features: card.bullets,
                        assignedUnit: card.assignedUnit,
                        driverName: card.driverName,
                        driverPhone: card.driverPhone
                      })
                    }
                  >
                    Dispatch Now &rarr;
                  </button>
                </div>
              </article>
            ))}
          </div>

          <div className="rsa-command-footer">
            Need immediate phone assistance? Speak to our 24/7 Command Center:{' '}
            <strong style={{ color: '#ea580c' }}>1800-SART-SOS (1800-7278-767)</strong> &bull; WhatsApp SOS:{' '}
            <strong style={{ color: '#15803d' }}>8197 852 852</strong> &bull; 11.4 Mins Avg Arrival
          </div>
        </>
      ) : (
        /* CONFIRM EMERGENCY BOOKING & DISPATCH VIEW (IMAGE 1) */
        selectedSosService && (
          <EmergencyBookingConfirmView
            selectedService={selectedSosService}
            bookingPhone={bookingPhone}
            setBookingPhone={setBookingPhone}
            bookingRegNo={bookingRegNo}
            setBookingRegNo={setBookingRegNo}
            bookingModel={bookingModel}
            setBookingModel={setBookingModel}
            pickupLocation={pickupLocation}
            setPickupLocation={setPickupLocation}
            dropLocation={dropLocation}
            setDropLocation={setDropLocation}
            initialDispatched={initialDispatched}
            onBackToServices={() => setSosActiveSubView('overview')}
            showToast={showToast}
          />
        )
      )}
    </section>
  );
}
