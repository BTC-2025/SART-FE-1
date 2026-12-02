'use client';

import React, { useState } from 'react';

export interface SelectedSosServiceInfo {
  title: string;
  icon: string;
  time: string;
  price: string;
  categoryTag: string;
  desc: string;
  features: string[];
  assignedUnit: string;
  driverName: string;
  driverPhone: string;
}

interface EmergencyBookingConfirmViewProps {
  selectedService: SelectedSosServiceInfo;
  bookingPhone: string;
  setBookingPhone: (v: string) => void;
  bookingRegNo: string;
  setBookingRegNo: (v: string) => void;
  bookingModel: string;
  setBookingModel: (v: string) => void;
  pickupLocation: string;
  setPickupLocation: (v: string) => void;
  dropLocation: string;
  setDropLocation: (v: string) => void;
  initialDispatched?: boolean;
  onBackToServices: () => void;
  showToast: (msg: string) => void;
}

export default function EmergencyBookingConfirmView({
  selectedService,
  bookingPhone,
  setBookingPhone,
  bookingRegNo,
  setBookingRegNo,
  bookingModel,
  setBookingModel,
  pickupLocation,
  setPickupLocation,
  dropLocation,
  setDropLocation,
  initialDispatched = false,
  onBackToServices,
  showToast
}: EmergencyBookingConfirmViewProps) {
  const [dispatched, setDispatched] = useState(initialDispatched);
  const [bookingRefId] = useState(() => `SART-SOS-${Math.floor(10000 + Math.random() * 89999)}`);

  const effectivePhone = bookingPhone.trim() || '+91 98765 43210';
  const effectiveReg = bookingRegNo.trim() || 'TN-09-AB-4321';
  const effectiveModel = bookingModel.trim() || 'Hyundai Creta SX';
  const effectivePickup = pickupLocation.trim() || 'Anna Salai, Guindy, Chennai';
  const effectiveDrop = dropLocation.trim() || 'Nearest Authorized Workshop (Within 5 km)';

  const cityLabel = effectivePickup.includes(',')
    ? effectivePickup.split(',').slice(-2).join(',').trim()
    : 'Guindy, Chennai';

  const handleConfirmDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingPhone.trim()) setBookingPhone(effectivePhone);
    if (!bookingRegNo.trim()) setBookingRegNo(effectiveReg);
    if (!bookingModel.trim()) setBookingModel(effectiveModel);
    if (!pickupLocation.trim()) setPickupLocation(effectivePickup);
    setDispatched(true);
    showToast(`Booking Confirmed! #${bookingRefId} • ${selectedService.assignedUnit} dispatched.`);
  };

  return (
    <div className="rsa-confirm-wrap animate-fade-in">
      <button type="button" className="rsa-confirm-back-link" onClick={onBackToServices}>
        <i className="fa-solid fa-arrow-left"></i>
        <span>
          {dispatched
            ? 'Back to Services / Booking Confirmed'
            : 'Back to Services / Emergency Booking Confirmation'}
        </span>
      </button>

      {dispatched ? (
        /* BOOKING CONFIRMED SCREEN (SHOWN IMMEDIATELY ON BOOK NOW CLICK) */
        <div className="rsa-booked-confirmed-shell animate-pop">
          <div className="rsa-booked-banner-top">
            <div className="rsa-booked-check-circle">
              <i className="fa-solid fa-check"></i>
            </div>
            <div>
              <span className="rsa-booked-status-pill">BOOKING CONFIRMED &bull; PATROL EN ROUTE</span>
              <h2>Emergency Booking Confirmed!</h2>
              <p>
                Booking ID: <strong>#{bookingRefId}</strong> &bull; {selectedService.assignedUnit} is heading to{' '}
                <strong>{effectivePickup}</strong> (Est. Arrival: <strong>{selectedService.time || '11 Mins'}</strong>)
              </p>
            </div>
          </div>

          <div className="rsa-confirm-2col">
            {/* LEFT SUMMARY RECEIPT */}
            <div className="rsa-confirm-card">
              <h3 className="rsa-card-head-title">Confirmed Booking Details</h3>
              <p className="rsa-card-head-sub">Your roadside responder &amp; live telemetry summary</p>

              <div className="rsa-selected-service-pills">
                <span className="rsa-selected-pill">
                  <i className={`fa-solid ${selectedService.icon}`}></i>
                  <span>
                    {selectedService.title} &bull; {selectedService.price}
                  </span>
                </span>
                <span className="rsa-priority-badge" style={{ color: '#15803d' }}>
                  <i className="fa-solid fa-circle-check"></i> Confirmed
                </span>
              </div>

              <div className="rsa-receipt-grid">
                <div className="rsa-receipt-row">
                  <span>Customer Mobile</span>
                  <strong>{effectivePhone}</strong>
                </div>
                <div className="rsa-receipt-row">
                  <span>Vehicle</span>
                  <strong>{effectiveModel} ({effectiveReg})</strong>
                </div>
                <div className="rsa-receipt-row">
                  <span>Pickup Location</span>
                  <strong>{effectivePickup}</strong>
                </div>
                <div className="rsa-receipt-row">
                  <span>Drop Location</span>
                  <strong>{effectiveDrop}</strong>
                </div>
                <div className="rsa-receipt-row">
                  <span>Assigned Responder</span>
                  <strong>{selectedService.driverName}</strong>
                </div>
                <div className="rsa-receipt-row">
                  <span>Patrol Unit &amp; ETA</span>
                  <strong>{selectedService.assignedUnit} &bull; 11 Mins</strong>
                </div>
              </div>

              <div className="rsa-confirm-map-actions" style={{ marginTop: 14 }}>
                <button
                  type="button"
                  className="rsa-call-sos-outline"
                  onClick={() => setDispatched(false)}
                >
                  <i className="fa-solid fa-pen"></i>
                  <span>Edit Booking Details</span>
                </button>
                <button
                  type="button"
                  className="rsa-wa-live-orange"
                  onClick={onBackToServices}
                >
                  <i className="fa-solid fa-list-check"></i>
                  <span>Back to Roadside Services</span>
                </button>
              </div>
            </div>

            {/* RIGHT CARD: LIVE GPS DISPATCH MAP */}
            <div className="rsa-confirm-card">
              <h3 className="rsa-card-head-title">Live GPS Dispatch Map &bull; {cityLabel}</h3>
              <p className="rsa-card-head-sub" style={{ marginBottom: 10 }}>
                {selectedService.assignedUnit} &bull; 2.4 km away &bull; ETA 11 Mins
              </p>

              <div className="rsa-map-preview-box">
                <svg viewBox="0 0 480 210" className="rsa-map-svg" aria-label="Live GPS Dispatch Route Map">
                  <rect width="480" height="210" fill="#eef3ee" />
                  <path d="M0 70 Q140 95 260 60 T480 90" stroke="#ffffff" strokeWidth="14" fill="none" />
                  <path d="M60 0 L150 210" stroke="#ffffff" strokeWidth="10" fill="none" />
                  <path d="M290 0 L350 210" stroke="#ffffff" strokeWidth="9" fill="none" />
                  <path d="M95 142 Q210 155 315 88" stroke="#16a34a" strokeWidth="5" strokeLinecap="round" fill="none" />
                  <circle cx="95" cy="142" r="14" fill="rgba(239,68,68,0.22)" />
                  <circle cx="95" cy="142" r="6" fill="#ef4444" />
                  <circle cx="315" cy="88" r="12" fill="rgba(22,163,74,0.25)" />
                  <circle cx="315" cy="88" r="6" fill="#16a34a" />
                  <text x="195" y="45" fill="#475569" fontSize="11" fontWeight="700">Kathipara</text>
                  <text x="392" y="138" fill="#15803d" fontSize="11" fontWeight="700">NH-45</text>
                </svg>

                <div className="rsa-map-badge-stranded">
                  <i className="fa-solid fa-car-burst" style={{ color: '#ef4444' }}></i>
                  <span>Your Vehicle</span>
                </div>

                <div className="rsa-map-badge-unit">
                  <i className="fa-solid fa-truck-pickup" style={{ color: '#16a34a' }}></i>
                  <div>
                    <strong>Unit En Route</strong>
                    <span>(2.4 km away &bull; ETA 11 Mins)</span>
                  </div>
                </div>

                <div className="rsa-map-loc-footer">
                  <i className="fa-solid fa-location-dot" style={{ color: '#16a34a' }}></i>
                  <span>Pickup Confirmed: {effectivePickup}</span>
                </div>
              </div>

              <div className="rsa-confirm-map-actions">
                <a href={`tel:${selectedService.driverPhone}`} className="rsa-call-sos-outline">
                  <i className="fa-solid fa-phone"></i>
                  <span>Call Responder ({selectedService.driverPhone})</span>
                </a>
                <button
                  type="button"
                  className="rsa-wa-live-orange"
                  onClick={() => {
                    window.open('https://wa.me/918197852852?text=Sharing%20live%20GPS%20location%20for%20SART%20SOS', '_blank');
                    showToast('Live GPS location shared with Patrol Controller on WhatsApp!');
                  }}
                >
                  <i className="fa-brands fa-whatsapp"></i>
                  <span>Share WhatsApp Live Location</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="rsa-confirm-heading-block">
            <h2>Confirm Emergency Booking &amp; Dispatch</h2>
            <p>
              Dispatching nearest certified mechanic &amp; hydraulic flatbed to {effectivePickup}
            </p>
          </div>

          <div className="rsa-confirm-2col">
            {/* LEFT CARD: CONFIRM EMERGENCY BOOKING */}
            <form className="rsa-confirm-card" onSubmit={handleConfirmDispatch}>
              <h3 className="rsa-card-head-title">Confirm Emergency Booking</h3>

              <div className="rsa-selected-service-pills">
                <span className="rsa-selected-pill">
                  <i className={`fa-solid ${selectedService.icon}`}></i>
                  <span>
                    {selectedService.title} &bull; {selectedService.price}
                  </span>
                </span>
                <span className="rsa-priority-badge">
                  <i className="fa-solid fa-circle-check"></i> Selected &bull; Priority Rescue
                </span>
              </div>

              <div className="rsa-confirm-fields-3">
                <div className="rsa-field">
                  <label>Mobile Number</label>
                  <input
                    type="tel"
                    value={bookingPhone}
                    onChange={(e) => setBookingPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div className="rsa-field">
                  <label>Vehicle Reg No</label>
                  <input
                    type="text"
                    value={bookingRegNo}
                    onChange={(e) => setBookingRegNo(e.target.value.toUpperCase())}
                    placeholder="TN-09-AB-4321"
                  />
                </div>
                <div className="rsa-field">
                  <label>Vehicle Make &amp; Model</label>
                  <input
                    type="text"
                    value={bookingModel}
                    onChange={(e) => setBookingModel(e.target.value)}
                    placeholder="Hyundai Creta SX (White SUV)"
                  />
                </div>
              </div>

              <div className="rsa-confirm-fields-2">
                <div className="rsa-field">
                  <label>Pickup Location</label>
                  <input
                    type="text"
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    placeholder="Anna Salai, Guindy, Chennai"
                  />
                </div>
                <div className="rsa-field">
                  <label>Drop Location</label>
                  <input
                    type="text"
                    value={dropLocation}
                    onChange={(e) => setDropLocation(e.target.value)}
                    placeholder="Nearest Authorized Workshop / Garage (Within 5 km)"
                  />
                </div>
              </div>

              <button type="submit" className="rsa-book-dispatch-btn">
                <span>BOOK NOW</span>
                <i className="fa-solid fa-arrow-right"></i>
              </button>

              <div className="rsa-confirm-subnote">
                <i className="fa-regular fa-clock"></i> Instant confirmation &bull; Dispatching within 3 Mins &bull; GPS tracked
              </div>
            </form>

            {/* RIGHT CARD: LIVE GPS DISPATCH MAP */}
            <div className="rsa-confirm-card">
              <h3 className="rsa-card-head-title">Live GPS Dispatch Map &bull; {cityLabel}</h3>
              <p className="rsa-card-head-sub" style={{ marginBottom: 10 }}>
                SART Patrol Unit #14 &bull; 2.4 km away &bull; ETA 11 Mins
              </p>

              <div className="rsa-map-preview-box">
                <svg viewBox="0 0 480 210" className="rsa-map-svg" aria-label="Live GPS Dispatch Route Map">
                  <rect width="480" height="210" fill="#eef3ee" />
                  <path d="M0 70 Q140 95 260 60 T480 90" stroke="#ffffff" strokeWidth="14" fill="none" />
                  <path d="M60 0 L150 210" stroke="#ffffff" strokeWidth="10" fill="none" />
                  <path d="M290 0 L350 210" stroke="#ffffff" strokeWidth="9" fill="none" />
                  <path d="M95 142 Q210 155 315 88" stroke="#f97316" strokeWidth="5" strokeLinecap="round" fill="none" />
                  <circle cx="95" cy="142" r="14" fill="rgba(239,68,68,0.22)" />
                  <circle cx="95" cy="142" r="6" fill="#ef4444" />
                  <circle cx="315" cy="88" r="12" fill="rgba(249,115,22,0.25)" />
                  <circle cx="315" cy="88" r="6" fill="#f97316" />
                  <text x="195" y="45" fill="#475569" fontSize="11" fontWeight="700">Kathipara</text>
                  <text x="392" y="138" fill="#15803d" fontSize="11" fontWeight="700">NH-45</text>
                </svg>

                <div className="rsa-map-badge-stranded">
                  <i className="fa-solid fa-car-burst" style={{ color: '#ef4444' }}></i>
                  <span>Stranded Vehicle</span>
                </div>

                <div className="rsa-map-badge-unit">
                  <i className="fa-solid fa-truck-pickup" style={{ color: '#f97316' }}></i>
                  <div>
                    <strong>SART Flatbed Unit #14</strong>
                    <span>(2.4 km away &bull; ETA 11 Mins)</span>
                  </div>
                </div>

                <div className="rsa-map-loc-footer">
                  <i className="fa-solid fa-location-dot" style={{ color: '#ea580c' }}></i>
                  <span>Live Location: {effectivePickup}</span>
                </div>
              </div>

              <div className="rsa-confirm-map-actions">
                <a href="tel:18007278767" className="rsa-call-sos-outline">
                  <i className="fa-solid fa-phone"></i>
                  <span>Call 1800-SART-SOS</span>
                </a>
                <button
                  type="button"
                  className="rsa-wa-live-orange"
                  onClick={() => {
                    window.open('https://wa.me/918197852852?text=Sharing%20live%20GPS%20location%20for%20SART%20SOS', '_blank');
                    showToast('Live GPS location shared with Patrol Controller on WhatsApp!');
                  }}
                >
                  <i className="fa-brands fa-whatsapp"></i>
                  <span>WhatsApp Live Location</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* BOTTOM SECTION: HIGHWAY EMERGENCY SAFETY PROTOCOL */}
      <div className="rsa-safety-protocol-block">
        <h3>Highway Emergency Safety Protocol</h3>
        <p>Critical safety steps while waiting for your SART Flatbed truck on highway corridors</p>

        <div className="rsa-safety-4grid">
          <div className="rsa-safety-card">
            <h4><i className="fa-solid fa-car-on" style={{ color: '#ea580c' }}></i> 1. Hazard Lights On</h4>
            <p>Turn on hazard indicators immediately. Keep parking lights active if stranded at night.</p>
          </div>
          <div className="rsa-safety-card">
            <h4><i className="fa-solid fa-triangle-exclamation" style={{ color: '#f97316' }}></i> 2. Warning Triangle 50m Back</h4>
            <p>Place reflective triangle 50m behind your vehicle (100m on high-speed expressways).</p>
          </div>
          <div className="rsa-safety-card">
            <h4><i className="fa-solid fa-person-walking-arrow-right" style={{ color: '#ea580c' }}></i> 3. Stand Behind Barrier</h4>
            <p>Exit the vehicle from the non-traffic side. Stand safely behind highway guardrails.</p>
          </div>
          <div className="rsa-safety-card">
            <h4><i className="fa-solid fa-phone-volume" style={{ color: '#ef4444' }}></i> 4. Emergency 112 &amp; 1033 Sync</h4>
            <p>Our dispatch is synced with NHAI Highway Helpline 1033 &amp; National Helpline 112.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
