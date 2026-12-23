'use client';

import React, { useState, useEffect } from 'react';
import './SellVehicleView.css';
import UsedCarValuationView from './UsedCarValuationView';
import AddUsedVehicleModal from './AddUsedVehicleModal';
import { getCurrentUserId } from '@/lib/currentUser';

interface SellVehicleViewProps {
  onBackToBuy: () => void;
  showToast: (msg: string) => void;
  userLocationCity?: string;
}

export default function SellVehicleView({
  onBackToBuy,
  showToast,
  userLocationCity = 'Chennai'
}: SellVehicleViewProps) {
  // Toggle between Sell Vehicle form and Used Car Price Calculator
  const [showPriceCalculator, setShowPriceCalculator] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const p = decodeURIComponent(window.location.pathname.toLowerCase());
      return p.includes('valuation') || p.includes('checkprice');
    }
    return false;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const syncFromUrl = () => {
        const p = decodeURIComponent(window.location.pathname.toLowerCase());
        setShowPriceCalculator(p.includes('valuation') || p.includes('checkprice'));
      };
      syncFromUrl();
      window.addEventListener('popstate', syncFromUrl);
      return () => window.removeEventListener('popstate', syncFromUrl);
    }
  }, []);

  // Vehicle type toggle (defaults to Car as in user's image)
  const [selectedType] = useState<'Car' | 'Bike' | 'Truck' | 'Auto'>('Car');
  const [regNumber, setRegNumber] = useState<string>('TN-10-EF-7821');
  const [isValuationOpen, setIsValuationOpen] = useState<boolean>(false);
  const [ownerPhone, setOwnerPhone] = useState<string>('');
  const [inspectionDate, setInspectionDate] = useState<string>('Tomorrow, 10:00 AM');
  const [inspectionAddress, setInspectionAddress] = useState<string>('');
  const [isBookingConfirmed, setIsBookingConfirmed] = useState<boolean>(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [myListings, setMyListings] = useState<any[]>([]);

  const loadMyListings = async () => {
    try {
      const uid = getCurrentUserId();
      const res = await fetch(`/api/used-vehicles/my-listings/${encodeURIComponent(uid)}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.data)) setMyListings(data.data);
      }
    } catch { }
  };

  useEffect(() => {
    loadMyListings();
  }, []);

  // Auto format registration number to uppercase
  const handleRegChange = (val: string) => {
    setRegNumber(val.toUpperCase());
    setIsValuationOpen(false);
    setIsBookingConfirmed(false);
  };

  const handleSellSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regNumber.trim() || regNumber.trim().length < 6) {
      showToast('Please enter a valid vehicle registration number (e.g. TN-10-EF-7821)');
      return;
    }
    setIsValuationOpen(true);
    showToast(`Registration verified for ${regNumber}! Valuation generated.`);
  };

  const handleConfirmInspection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerPhone || ownerPhone.length < 10) {
      showToast('Please enter your 10-digit mobile number for inspection callback');
      return;
    }
    setIsBookingConfirmed(true);
    showToast(`Doorstep inspection booked for ${regNumber}! Technician will arrive at ${inspectionDate}`);
  };

  // 1. If user clicked "Check Price", render the Used Car Valuation Price Calculator (Matching User's Image)
  if (showPriceCalculator) {
    return (
      <UsedCarValuationView
        onBackToSell={() => setShowPriceCalculator(false)}
        showToast={showToast}
        userLocationCity={userLocationCity}
      />
    );
  }

  return (
    <div className="sart-sell-vehicle-page-wrapper animate-fade-in">
      {/* 1. TOP NAV STRIP WITH BACK BUTTON */}
      <div className="sell-top-nav-bar">
        <button
          type="button"
          className="btn-back-to-catalog"
          onClick={onBackToBuy}
          title="Back to Certified Used Vehicles"
        >
          <i className="fa-solid fa-arrow-left"></i>
          <span>Back to Certified Cars &amp; Vehicles</span>
        </button>
      </div>

      {/* 2. MAIN HERO SECTION (EXACT REPLICA OF USER'S IMAGE) */}
      <section className="sell-hero-section">
        <div className="sell-hero-inner-container">
          {/* HERO LEFT COLUMN: TEXT, 3 BENEFIT BADGES & 3-STEP PILL */}
          <div className="sell-hero-left-col">
            <h1 className="sell-hero-main-title">
              Sell Your Vehicle for the Best Price
            </h1>
            <p className="sell-hero-subtitle">
              Get Up to <strong>₹25,000 More</strong> with SART!
            </p>

            {/* THREE CIRCULAR VALUE PROPOSITIONS */}
            <div className="sell-value-props-row">
              {/* Badge 1: Verified Vehicle Buyers */}
              <div className="value-prop-item">
                <div className="value-prop-circle-icon">
                  <i className="fa-regular fa-user"></i>
                </div>
                <div className="value-prop-text">
                  <span className="prop-line-1">Verified</span>
                  <span className="prop-line-2">Vehicle Buyers</span>
                </div>
              </div>

              {/* Badge 2: Zero Commission */}
              <div className="value-prop-item">
                <div className="value-prop-circle-icon">
                  <span className="rupee-char">₹</span>
                </div>
                <div className="value-prop-text">
                  <span className="prop-line-1">Zero</span>
                  <span className="prop-line-2">Commission</span>
                </div>
              </div>

              {/* Badge 3: No Unwanted Calls */}
              <div className="value-prop-item">
                <div className="value-prop-circle-icon">
                  <i className="fa-solid fa-phone-slash"></i>
                </div>
                <div className="value-prop-text">
                  <span className="prop-line-1">No Unwanted</span>
                  <span className="prop-line-2">Calls</span>
                </div>
              </div>
            </div>

            {/* 3-STEP FLOW PILL (ALIGNED UNDER BADGES) */}
            <div className="floating-steps-card">
              <div className="flow-step-item">
                <i className="fa-solid fa-car-side step-icon"></i>
                <span>Share your Vehicle Details</span>
              </div>
              <span className="flow-step-divider">&gt;&gt;&gt;</span>
              <div className="flow-step-item">
                <i className="fa-solid fa-users step-icon"></i>
                <span>Get details of interested buyers</span>
              </div>
              <span className="flow-step-divider">&gt;&gt;&gt;</span>
              <div className="flow-step-item">
                <i className="fa-regular fa-circle-user step-icon"></i>
                <span>Connect with Buyers to Sell Vehicle</span>
              </div>
            </div>
          </div>

          {/* HERO RIGHT COLUMN: CIRCULAR VEHICLE SHOWCASE */}
          <div className="sell-hero-right-col">
            <div className="man-photo-backdrop-wrapper">
              <div className="man-circle-glow-halo"></div>
              <div className="man-circle-inner-ring">
                <img
                  src="https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=600&q=85"
                  alt="Sell Your Vehicle on SART"
                  className="man-thumbs-up-img"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. CENTERED REGISTRATION NUMBER CARD (MATCHING USER'S IMAGE) */}
      <section className="sell-reg-card-section">
        <div className="sell-reg-card-box">
          <h2 className="reg-card-heading">
            Enter Your Vehicle Registration Number
          </h2>

          <form onSubmit={handleSellSubmit} className="reg-input-action-form">
            <div className="reg-input-field-group">
              <label className="reg-input-floating-label">
                Enter Your Vehicle No. (DL03-CW-3121)
              </label>
              <input
                type="text"
                className="reg-plate-input"
                value={regNumber}
                onChange={(e) => handleRegChange(e.target.value)}
                placeholder="e.g. TN-10-EF-7821"
                maxLength={14}
                required
              />
            </div>

            <button type="submit" className="btn-sell-my-car-submit">
              Sell My Vehicle
            </button>
          </form>

          <div className="reg-card-sub-hint">
            <span>Just here to check price? </span>
            <button
              type="button"
              className="check-price-link-btn"
              onClick={() => {
                setShowPriceCalculator(true);
                showToast('Switched to Used Car Price Calculator');
              }}
            >
              Check Price
            </button>
          </div>
        </div>
      </section>

      {/* 4. INSTANT VALUATION & FREE DOORSTEP INSPECTION FORM (AFTER ENTERING REG NO) */}
      {isValuationOpen && (
        <section className="valuation-results-section animate-scale">
          <div className="valuation-card-container">
            {!isBookingConfirmed ? (
              <>
                <div className="val-card-header">
                  <div className="val-title-left">
                    <span className="verified-reg-pill">
                      <i className="fa-solid fa-circle-check"></i> {regNumber}
                    </span>
                    <h3>Vehicle Valuation &amp; Instant Offer</h3>
                    <p className="val-sub">
                      Registered at RTO {regNumber.split('-').slice(0, 2).join('-')} ({userLocationCity}) • Verified VAHAN Database
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                    <div className="val-price-box">
                      <span className="price-tag-label">Estimated Fair Market Value</span>
                      <span className="price-amount-highlight">
                        {selectedType === 'Bike' ? '₹72,000 - ₹85,000' : selectedType === 'Truck' ? '₹4,80,000 - ₹5,40,000' : selectedType === 'Auto' ? '₹1,45,000 - ₹1,70,000' : '₹5,40,000 - ₹5,85,000'}
                      </span>
                      <span className="festive-bonus-badge">
                        <i className="fa-solid fa-gift"></i> Includes ₹25,000 Special SART Exchange Bonus
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsAddModalOpen(true)}
                      style={{
                        background: '#2a1373',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '10px 18px',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        boxShadow: '0 4px 12px rgba(42, 19, 115, 0.25)',
                      }}
                    >
                      + Add Used Vehicle
                    </button>
                  </div>
                </div>

                <div className="val-card-body">
                  <form onSubmit={handleConfirmInspection} className="inspection-booking-form">
                    <h4>Book Free Doorstep Inspection &amp; Receive Same-Day Payment</h4>
                    <p className="inspection-subtext">
                      Our certified evaluator visits your location in {userLocationCity}, conducts a 140-point inspection, and transfers funds directly to your bank account upon sale.
                    </p>

                    <div className="inspection-inputs-grid">
                      <div className="insp-field">
                        <label>Your Mobile Number (OTP Verified)</label>
                        <input
                          type="tel"
                          placeholder="e.g. 9876543210"
                          value={ownerPhone}
                          onChange={(e) => setOwnerPhone(e.target.value)}
                          maxLength={10}
                          required
                        />
                      </div>

                      <div className="insp-field">
                        <label>Preferred Inspection Time</label>
                        <select
                          value={inspectionDate}
                          onChange={(e) => setInspectionDate(e.target.value)}
                        >
                          <option value="Today, 03:00 PM - 05:00 PM">Today, 03:00 PM - 05:00 PM</option>
                          <option value="Tomorrow, 10:00 AM - 12:00 PM">Tomorrow, 10:00 AM - 12:00 PM</option>
                          <option value="Tomorrow, 02:00 PM - 04:00 PM">Tomorrow, 02:00 PM - 04:00 PM</option>
                          <option value="This Weekend, Morning">This Weekend, Morning</option>
                        </select>
                      </div>

                      <div className="insp-field full-width">
                        <label>Inspection Address in {userLocationCity}</label>
                        <input
                          type="text"
                          placeholder="Enter house/office address or landmark..."
                          value={inspectionAddress}
                          onChange={(e) => setInspectionAddress(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="insp-submit-row">
                      <button type="submit" className="btn-confirm-inspection">
                        <i className="fa-solid fa-calendar-check"></i>
                        <span>Confirm Free Doorstep Inspection</span>
                      </button>
                      <span className="guarantee-note">
                        <i className="fa-solid fa-shield-halved"></i> 100% Free Doorstep Evaluation • Zero Obligation
                      </span>
                    </div>
                  </form>
                </div>
              </>
            ) : (
              <div className="booking-confirmed-box animate-fade-in">
                <div className="success-icon-circle">
                  <i className="fa-solid fa-check"></i>
                </div>
                <h3>Inspection Successfully Scheduled!</h3>
                <p className="confirm-desc">
                  Our certified vehicle evaluator will visit you for registration <strong>{regNumber}</strong> at <strong>{inspectionDate}</strong> in <strong>{userLocationCity}</strong>.
                </p>
                <div className="confirm-summary-card">
                  <div><strong>Vehicle:</strong> {selectedType} ({regNumber})</div>
                  <div><strong>Mobile Contact:</strong> {ownerPhone}</div>
                  <div><strong>Estimated Payout:</strong> {selectedType === 'Bike' ? '₹72,000 - ₹85,000' : selectedType === 'Truck' ? '₹4,80,000 - ₹5,40,000' : '₹5,40,000 - ₹5,85,000'}</div>
                  <div><strong>Payment Mode:</strong> Instant Bank Transfer (IMPS/RTGS) upon handover</div>
                </div>
                <button
                  type="button"
                  className="btn-back-after-confirm"
                  onClick={onBackToBuy}
                >
                  <i className="fa-solid fa-arrow-left"></i>
                  <span>Back to Certified Cars &amp; Vehicles</span>
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* My Submitted Used Vehicles (User Approval Tracker) */}
      {myListings.length > 0 && (
        <section style={{ maxWidth: '1120px', margin: '18px auto', padding: '0 16px' }}>
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>
              My Submitted Used Vehicles ({myListings.length})
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '14px' }}>
              {myListings.map((item) => {
                const mainImg = Array.isArray(item.photoUrls) && item.photoUrls.length > 0 ? item.photoUrls[0] : '';
                return (
                <div
                  key={item.vehicleId}
                  style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px 14px', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: '8px' }}
                >
                  {mainImg && (
                    <div style={{ width: '100%', height: '140px', borderRadius: '8px', overflow: 'hidden', background: '#ffffff', border: '1px solid #e2e8f0' }}>
                      <img src={mainImg} alt={item.vehicleName} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#2a1373' }}>{item.vehicleId}</span>
                    <span
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '9999px',
                        background:
                          item.status === 'APPROVED'
                            ? '#dcfce7'
                            : item.status === 'REJECTED'
                            ? '#fee2e2'
                            : '#fef3c7',
                        color:
                          item.status === 'APPROVED'
                            ? '#166534'
                            : item.status === 'REJECTED'
                            ? '#991b1b'
                            : '#92400e',
                      }}
                    >
                      {item.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{item.vehicleName}</div>
                  <div style={{ fontSize: '12px', color: '#475569', display: 'grid', gap: '2px' }}>
                    <div><strong>Type:</strong> {item.vehicleType} • <strong>Brand:</strong> {item.brand} • <strong>Model:</strong> {item.model}</div>
                    <div><strong>KMs Traveled:</strong> {Number(item.kilometersTraveled || 0).toLocaleString('en-IN')} km{item.purchasedOn ? ` • Purchased: ${item.purchasedOn}` : ''}</div>
                    <div>
                      <strong>Fuel:</strong> {item.fuelType || 'Petrol'}
                      {item.seatingCapacity ? ` • Seats: ${item.seatingCapacity}` : ''}
                    </div>
                    {item.description && <div><strong>Details:</strong> {item.description}</div>}
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>
                    ₹{Number(item.expectedPrice || 0).toLocaleString('en-IN')}
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 5. TRUST BADGES FOOTER */}
      <div className="sell-trust-footer-strip">
        <div className="trust-item">
          <i className="fa-solid fa-certificate"></i>
          <span>100% Free RC Transfer Assistance</span>
        </div>
        <div className="trust-item">
          <i className="fa-solid fa-bolt"></i>
          <span>Instant Payment Before Vehicle Handover</span>
        </div>
        <div className="trust-item">
          <i className="fa-solid fa-headset"></i>
          <span>Dedicated SART Relationship Manager</span>
        </div>
      </div>

      <AddUsedVehicleModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        defaultPlate={regNumber}
        userLocationCity={userLocationCity}
        showToast={showToast}
        onSubmitted={() => loadMyListings()}
      />
    </div>
  );
}
