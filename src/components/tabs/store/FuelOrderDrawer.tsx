'use client';

import React, { useState } from 'react';
import './FuelOrderDrawer.css';

interface FuelOrderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  city: string;
  stateName: string;
  prices: {
    petrol: number;
    diesel: number;
    cng: number;
    ev: number;
  };
  initialFuelType?: 'Petrol' | 'Diesel' | 'CNG' | 'EV DC';
  preferredStationName?: string;
  showToast: (msg: string) => void;
}

export default function FuelOrderDrawer({
  isOpen,
  onClose,
  city,
  stateName,
  prices,
  initialFuelType = 'Petrol',
  preferredStationName,
  showToast
}: FuelOrderDrawerProps) {
  const [fuelType, setFuelType] = useState<'Petrol' | 'Diesel' | 'CNG' | 'EV DC'>(initialFuelType);
  const [quantity, setQuantity] = useState<number>(initialFuelType === 'EV DC' ? 15 : initialFuelType === 'CNG' ? 4 : 5);
  const [customerName, setCustomerName] = useState<string>('');
  const [mobile, setMobile] = useState<string>('');
  const [vehicleReg, setVehicleReg] = useState<string>('');
  const [address, setAddress] = useState<string>(`${city}, ${stateName}`);
  const [urgentSos, setUrgentSos] = useState<boolean>(true);
  const [submittedTrackingId, setSubmittedTrackingId] = useState<string | null>(null);

  if (!isOpen) return null;

  const unitRate =
    fuelType === 'Petrol'
      ? prices.petrol
      : fuelType === 'Diesel'
        ? prices.diesel
        : fuelType === 'CNG'
          ? prices.cng
          : prices.ev;

  const deliveryFee = fuelType === 'EV DC' ? 79 : quantity <= 2 ? 129 : quantity <= 5 ? 169 : 219;
  const subtotal = quantity * unitRate;
  const total = subtotal + deliveryFee;
  const unitLabel = fuelType === 'EV DC' ? 'kWh' : fuelType === 'CNG' ? 'Kg' : 'L';

  const quickChips =
    fuelType === 'EV DC' ? [10, 15, 25, 40] : fuelType === 'CNG' ? [2, 4, 6, 10] : [1, 2, 5, 10, 20];

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      showToast('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    const id = `#SART-EN-${Math.floor(10000 + Math.random() * 89999)}`;
    setSubmittedTrackingId(id);
    showToast(`${fuelType} request ${id} confirmed for ${city}!`);
  };

  return (
    <div className="fuel-modal-backdrop" onClick={onClose}>
      <div className="fuel-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="fuel-modal-header">
          <div>
            <span className="fuel-modal-pill">PESO-Certified Doorstep &amp; Slot Desk</span>
            <h3>
              {preferredStationName ? `Book Slot / Order • ${preferredStationName}` : `Buy Fuel & EV Support • ${city}`}
            </h3>
          </div>
          <button type="button" className="fuel-modal-close" onClick={onClose} aria-label="Close">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {submittedTrackingId ? (
          <div className="fuel-modal-success">
            <div className="fuel-success-icon">
              <i className="fa-solid fa-circle-check"></i>
            </div>
            <h4>Dispatch Confirmed ({submittedTrackingId})</h4>
            <p>
              <strong>{quantity} {unitLabel}</strong> of <strong>{fuelType}</strong> queued for{' '}
              <strong>{address || `${city}, ${stateName}`}</strong> ({urgentSos ? 'Priority SOS • ~15 mins' : 'Scheduled Window'}).
            </p>
            <div className="fuel-modal-summary-box">
              <div>
                <span>Fuel Cost ({quantity} {unitLabel} × ₹{unitRate.toFixed(2)})</span>
                <strong>₹{subtotal.toFixed(2)}</strong>
              </div>
              <div>
                <span>Service &amp; Safety Fee</span>
                <strong>₹{deliveryFee.toFixed(2)}</strong>
              </div>
              <div className="total-row">
                <span>Total Payable on Delivery</span>
                <strong>₹{total.toFixed(2)}</strong>
              </div>
            </div>
            <div className="fuel-modal-actions">
              <button
                type="button"
                className="fuel-btn-secondary"
                onClick={() => setSubmittedTrackingId(null)}
              >
                New Request
              </button>
              <button type="button" className="fuel-btn-primary" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="fuel-modal-form">
            <div className="fuel-type-grid">
              {(['Petrol', 'Diesel', 'CNG', 'EV DC'] as const).map((ft) => {
                const rate =
                  ft === 'Petrol' ? prices.petrol : ft === 'Diesel' ? prices.diesel : ft === 'CNG' ? prices.cng : prices.ev;
                const u = ft === 'EV DC' ? '/kWh' : ft === 'CNG' ? '/Kg' : '/L';
                return (
                  <button
                    key={ft}
                    type="button"
                    className={`fuel-type-choice ${fuelType === ft ? 'active' : ''}`}
                    onClick={() => {
                      setFuelType(ft);
                      setQuantity(ft === 'EV DC' ? 15 : ft === 'CNG' ? 4 : 5);
                    }}
                  >
                    <strong>{ft}</strong>
                    <span>₹{rate.toFixed(2)} {u}</span>
                  </button>
                );
              })}
            </div>

            <div className="fuel-qty-row">
              <label>Quantity ({unitLabel})</label>
              <div className="fuel-chip-group">
                {quickChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className={`fuel-qty-chip ${quantity === chip ? 'active' : ''}`}
                    onClick={() => setQuantity(chip)}
                  >
                    {chip} {unitLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="fuel-inputs-grid">
              <label>
                <span>Mobile Number *</span>
                <input
                  type="tel"
                  maxLength={10}
                  required
                  placeholder="9840012345"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                />
              </label>
              <label>
                <span>Customer Name</span>
                <input
                  type="text"
                  placeholder="Optional"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </label>
              <label>
                <span>Vehicle Registration</span>
                <input
                  type="text"
                  placeholder="e.g. TN 23 AB 4567"
                  value={vehicleReg}
                  onChange={(e) => setVehicleReg(e.target.value.toUpperCase())}
                />
              </label>
              <label>
                <span>Urgency</span>
                <select value={urgentSos ? 'sos' : 'std'} onChange={(e) => setUrgentSos(e.target.value === 'sos')}>
                  <option value="sos">Emergency SOS (~15 mins)</option>
                  <option value="std">Scheduled Slot</option>
                </select>
              </label>
            </div>

            <label className="fuel-address-field">
              <span>Location / Landmark</span>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, highway marker, or charging bay"
              />
            </label>

            <div className="fuel-modal-summary-box">
              <div>
                <span>{quantity} {unitLabel} × ₹{unitRate.toFixed(2)}</span>
                <strong>₹{subtotal.toFixed(2)}</strong>
              </div>
              <div>
                <span>Dispenser / Slot Charge</span>
                <strong>+₹{deliveryFee}.00</strong>
              </div>
              <div className="total-row">
                <span>Estimated Total</span>
                <strong>₹{total.toFixed(2)}</strong>
              </div>
            </div>

            <div className="fuel-modal-actions">
              <button type="button" className="fuel-btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="fuel-btn-primary">
                <i className="fa-solid fa-bolt"></i> Confirm Dispatch
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
