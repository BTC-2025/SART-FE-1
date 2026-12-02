'use client';

import React, { useState } from 'react';
import './UsedCarValuationResults.css';

export type ValuationCondition = 'Fair' | 'Good' | 'Very Good' | 'Excellent';
export type SellChannelType = 'individual' | 'dealer' | 'exchange';

export interface ValuationDataPayload {
  brand: string;
  model: string;
  year: string;
  variant: string;
  city: string;
  kilometers: string;
  ownership: string;
  regNumber: string;
  basePriceLakhs: number; // e.g., 12.10 for Creta
}

interface UsedCarValuationResultsProps {
  data: ValuationDataPayload;
  step: 'valuation' | 'choose_sell' | 'channel_page';
  selectedChannel: SellChannelType;
  onBackToCalculator: () => void;
  onGoToValuation: () => void;
  onGoToChooseSell: () => void;
  onOpenChannelPage: (channel: SellChannelType) => void;
  onBackToSellVehicle?: () => void;
  showToast: (msg: string) => void;
}

function toFullINR(lakhs: number): string {
  const rupees = Math.round(lakhs * 100000);
  return `₹${rupees.toLocaleString('en-IN')}`;
}

export default function UsedCarValuationResults({
  data,
  step,
  selectedChannel,
  onBackToCalculator,
  onGoToValuation,
  onGoToChooseSell,
  onOpenChannelPage,
  onBackToSellVehicle,
  showToast
}: UsedCarValuationResultsProps) {
  const [condition, setCondition] = useState<ValuationCondition>('Good');

  // Step 3 form states
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [pickupAddress, setPickupAddress] = useState('');
  const [inspectionDate, setInspectionDate] = useState('Tomorrow (10:00 AM - 01:00 PM)');
  const [preferredUpgradeModel, setPreferredUpgradeModel] = useState('Hyundai Creta Facelift');
  const [askingPrice, setAskingPrice] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const conditionMultipliers: Record<ValuationCondition, { min: number; max: number; markerPct: number }> = {
    Fair: { min: 0.89, max: 0.96, markerPct: 24 },
    Good: { min: 0.946, max: 1.041, markerPct: 60 },
    'Very Good': { min: 1.0, max: 1.09, markerPct: 78 },
    Excellent: { min: 1.05, max: 1.14, markerPct: 92 }
  };

  const mult = conditionMultipliers[condition];
  const minLakhs = Number((data.basePriceLakhs * mult.min).toFixed(2));
  const maxLakhs = Number((data.basePriceLakhs * mult.max).toFixed(2));
  const avgLakhs = Number(((minLakhs + maxLakhs) / 2).toFixed(2));

  const lowRangeLakhs = Number((data.basePriceLakhs * 0.892).toFixed(2));
  const midRangeLakhs = Number((data.basePriceLakhs * 0.979).toFixed(2));
  const highRangeLakhs = Number((data.basePriceLakhs * 1.058).toFixed(2));

  const indivMin = Number((data.basePriceLakhs * 0.983).toFixed(2));
  const indivMax = Number((data.basePriceLakhs * 1.041).toFixed(2));
  const dealerMin = Number((data.basePriceLakhs * 0.917).toFixed(2));
  const dealerMax = Number((data.basePriceLakhs * 0.963).toFixed(2));
  const exchangeUpTo = Number((data.basePriceLakhs * 1.004).toFixed(2));

  const vehicleShort = `${data.year} ${data.brand} ${data.model}`;
  const vehicleFull = `${vehicleShort} ${data.variant}`;
  const summaryMeta = `${vehicleFull} • ${data.kilometers} km • ${data.ownership} • ${data.city}${data.regNumber ? ` (${data.regNumber})` : ''}`;

  const handleStep3Submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || phone.replace(/\D/g, '').length < 10) {
      showToast('Please enter a valid 10-digit mobile number.');
      return;
    }
    const refId = `SART-${Math.floor(100000 + Math.random() * 900000)}`;
    setSubmittedRef(refId);
    showToast(`Confirmed! Reference ID: ${refId}`);
  };

  // =========================================================================
  // IMAGE 1: ESTIMATED MARKET VALUE VIEW
  // =========================================================================
  if (step === 'valuation') {
    return (
      <div className="val-stage-wrapper animate-fade-in">
        <div className="smartprice-pill-badge">
          <span className="star-icon">☆</span>
          <span>CarDekho SmartPrice</span>
        </div>

        {/* Top Summary Bar */}
        <div className="val-stage-topbar">
          <button type="button" className="val-topbar-back" onClick={onBackToCalculator}>
            <i className="fa-solid fa-arrow-left"></i>
            <span>Back</span>
          </button>

          <div className="val-topbar-summary">{summaryMeta}</div>

          <button type="button" className="val-topbar-edit-btn" onClick={onBackToCalculator}>
            Edit Details
          </button>
        </div>

        {/* Main 2-Column Valuation Content */}
        <div className="val-estimated-grid">
          {/* Left Card: Estimated Market Value */}
          <div className="val-market-card">
            <h2 className="val-card-heading">Estimated Market Value</h2>
            <p className="val-card-sub">Estimated value for {vehicleFull}</p>

            {/* Condition Filter Pills */}
            <div className="val-condition-tabs">
              {(['Fair', 'Good', 'Very Good', 'Excellent'] as ValuationCondition[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  className={`val-cond-pill ${condition === tier ? 'active' : ''}`}
                  onClick={() => setCondition(tier)}
                >
                  {tier}
                </button>
              ))}
            </div>

            <div className="val-big-price-range">
              ₹{minLakhs.toFixed(2)} Lakh - ₹{maxLakhs.toFixed(2)} Lakh
            </div>
            <div className="val-range-caption">Fair Market Resale Range</div>

            {/* Gradient Market Meter */}
            <div className="val-meter-wrap">
              <div className="val-meter-marker" style={{ left: `${mult.markerPct}%` }}>
                <span className="val-marker-label">₹{avgLakhs.toFixed(2)} Lakh</span>
                <span className="val-marker-arrow">▼</span>
              </div>
              <div className="val-meter-bar">
                <span className="seg seg-yellow"></span>
                <span className="seg seg-amber"></span>
                <span className="seg seg-orange"></span>
                <span className="seg seg-green"></span>
              </div>
              <div className="val-meter-ticks">
                <span>Low (₹{lowRangeLakhs.toFixed(2)}L)</span>
                <span>Average (₹{midRangeLakhs.toFixed(2)}L)</span>
                <span>High (₹{highRangeLakhs.toFixed(2)}L)</span>
              </div>
            </div>

            <div className="val-demand-pill">
              <i className="fa-solid fa-wand-magic-sparkles"></i>
              <span>High Demand in {data.city} • Based on 120+ similar listings</span>
            </div>

            <div className="val-updated-note">
              Value updated today based on real-time market data
            </div>
          </div>

          {/* Right Card: Sell Your Car Faster */}
          <div className="val-faster-card">
            <div className="val-faster-head">
              <div>
                <h3 className="val-faster-title">Sell Your Car Faster</h3>
                <p className="val-faster-sub">Get the best price with zero hassle</p>
              </div>
              <div className="val-faster-badge-icon">
                <i className="fa-solid fa-car-rear"></i>
                <i className="fa-solid fa-shield-halved shield-mini"></i>
              </div>
            </div>

            <button
              type="button"
              className="btn-faster-primary"
              onClick={onGoToChooseSell}
            >
              <i className="fa-regular fa-calendar"></i>
              <span>Book Free Inspection</span>
            </button>

            <button
              type="button"
              className="btn-faster-outline"
              onClick={() => onOpenChannelPage('individual')}
            >
              List Car for Free
            </button>

            <div className="val-faster-checks">
              <span><i className="fa-solid fa-check"></i> Free doorstep inspection</span>
              <span><i className="fa-solid fa-check"></i> Instant payment</span>
              <span><i className="fa-solid fa-check"></i> Free RC transfer</span>
            </div>

            <div className="val-faster-bonus-bar">
              Get up to ₹25,000 more with instant offers
            </div>
          </div>
        </div>

        {/* Bottom Section: Price by Selling Channel */}
        <h3 className="val-channel-section-title">Price by Selling Channel</h3>
        <div className="val-channel-summary-grid">
          <div
            className="val-channel-mini-card"
            onClick={onGoToChooseSell}
            role="button"
            tabIndex={0}
          >
            <div className="mini-card-top">
              <span className="mini-title">
                <i className="fa-regular fa-user"></i> Sell to Individual
              </span>
              <span className="mini-badge-green">Highest Price</span>
            </div>
            <div className="mini-price">
              ₹{indivMin.toFixed(2)}L - ₹{indivMax.toFixed(2)}L
            </div>
            <div className="mini-desc">Takes 10-15 days, requires paperwork</div>
          </div>

          <div
            className="val-channel-mini-card"
            onClick={onGoToChooseSell}
            role="button"
            tabIndex={0}
          >
            <div className="mini-card-top">
              <span className="mini-title">
                <i className="fa-regular fa-handshake"></i> Sell to Dealer
              </span>
            </div>
            <div className="mini-price">
              ₹{dealerMin.toFixed(2)}L - ₹{dealerMax.toFixed(2)}L
            </div>
            <div className="mini-desc">Quick 1-day sale, instant payment</div>
          </div>

          <div
            className="val-channel-mini-card"
            onClick={onGoToChooseSell}
            role="button"
            tabIndex={0}
          >
            <div className="mini-card-top">
              <span className="mini-title">
                <i className="fa-solid fa-arrow-right-arrow-left"></i> Exchange Bonus
              </span>
            </div>
            <div className="mini-price">
              Up to ₹{exchangeUpTo.toFixed(2)}L
            </div>
            <div className="mini-desc">Upgrade to a new car with bonus benefits</div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // IMAGE 2: CHOOSE HOW TO SELL (3 CHANNEL CARDS)
  // =========================================================================
  if (step === 'choose_sell') {
    return (
      <div className="val-stage-wrapper animate-fade-in">
        <div className="smartprice-pill-badge">
          <span className="star-icon">☆</span>
          <span>CarDekho SmartPrice</span>
        </div>

        {/* Top Summary Bar */}
        <div className="val-stage-topbar">
          <button type="button" className="val-topbar-back" onClick={onGoToValuation}>
            <i className="fa-solid fa-arrow-left"></i>
            <span>Back to Valuation</span>
          </button>

          <div className="val-topbar-summary">
            {summaryMeta} • Estimated Value: <strong>₹{minLakhs.toFixed(2)}L - ₹{maxLakhs.toFixed(2)}L</strong>
          </div>

          <span className="val-step-label">Step 2 of 3: Choose How to Sell</span>
        </div>

        <div className="choose-sell-header">
          <h2 className="choose-sell-title">How would you like to sell your car?</h2>
          <p className="choose-sell-sub">
            Compare detailed offers, timelines, and next steps for your {vehicleShort}
          </p>
        </div>

        <div className="choose-sell-3col">
          {/* Card 1: Sell to Individual */}
          <div className="sell-option-card">
            <div className="sell-pill-top green">
              ★ HIGHEST PRICE • ₹{indivMin.toFixed(2)}L - ₹{indivMax.toFixed(2)}L
            </div>

            <div className="sell-card-body">
              <div className="sell-card-head">
                <span className="sell-icon-box green">
                  <i className="fa-regular fa-handshake"></i>
                </span>
                <h3>Sell to Individual</h3>
              </div>

              <div className="sell-full-price">
                {toFullINR(indivMin)} - {toFullINR(indivMax)}
              </div>
              <div className="sell-price-note">Best price, directly to private buyers</div>

              <ul className="sell-checklist">
                <li><i className="fa-solid fa-check"></i> List 100% Free on CarDekho (Visible to 20 Lakh+ buyers)</li>
                <li><i className="fa-solid fa-check"></i> Verified buyers only with verified phone numbers</li>
                <li><i className="fa-solid fa-check"></i> Set your own price &amp; negotiate directly</li>
                <li><i className="fa-solid fa-check"></i> Free digital RC transfer &amp; paperwork guidance</li>
              </ul>

              <div className="sell-meta-footer">
                <div><i className="fa-regular fa-calendar"></i> Takes 7-14 days • Average 12 inquiries</div>
                <div><i className="fa-solid fa-user-check"></i> Moderate (Showings &amp; negotiation required)</div>
              </div>

              <button
                type="button"
                className="btn-sell-option-primary"
                onClick={() => onOpenChannelPage('individual')}
              >
                <span>List Car for Free</span>
                <i className="fa-solid fa-arrow-right"></i>
              </button>
              <button
                type="button"
                className="btn-sell-option-link"
                onClick={() => showToast('Direct buyer listing connects verified buyers with zero brokerage.')}
              >
                How listing works →
              </button>
            </div>
          </div>

          {/* Card 2: Sell to Dealer / CarDekho Buyback */}
          <div className="sell-option-card highlighted">
            <div className="sell-pill-top orange">
              ⚡ FASTEST • INSTANT CASH • ₹{dealerMin.toFixed(2)}L - ₹{dealerMax.toFixed(2)}L
            </div>

            <div className="sell-card-body">
              <div className="sell-card-head">
                <span className="sell-icon-box orange">
                  <i className="fa-solid fa-car-side"></i>
                </span>
                <h3>Sell to Dealer / CarDekho Buyback</h3>
              </div>

              <div className="sell-full-price">
                {toFullINR(dealerMin)} - {toFullINR(dealerMax)}
              </div>
              <div className="sell-price-note">Instant evaluation, immediate payment</div>

              <ul className="sell-checklist">
                <li><i className="fa-solid fa-check"></i> Book doorstep inspection - 100% free</li>
                <li><i className="fa-solid fa-check"></i> Receive instant verified offers from 5,000+ dealers</li>
                <li><i className="fa-solid fa-check"></i> Payment credited in 60 minutes after agreement</li>
                <li><i className="fa-solid fa-check"></i> Zero hassle - Free RC transfer &amp; full documentation</li>
                <li><i className="fa-solid fa-check"></i> No visits needed - we come to your home</li>
              </ul>

              <div className="sell-meta-footer">
                <div><i className="fa-regular fa-clock"></i> Same day • Money in 1 hour</div>
                <div><i className="fa-solid fa-sparkles"></i> Zero effort (Complete doorstep service)</div>
              </div>

              <button
                type="button"
                className="btn-sell-option-primary"
                onClick={() => onOpenChannelPage('dealer')}
              >
                <i className="fa-solid fa-bolt"></i>
                <span>Book Free Inspection</span>
              </button>
              <div className="sell-option-caption">100% Free • No obligation to sell</div>
            </div>
          </div>

          {/* Card 3: Exchange & Upgrade */}
          <div className="sell-option-card">
            <div className="sell-pill-top purple">
              ⇄ NEW CAR BONUS • Up to ₹{exchangeUpTo.toFixed(2)} Lakh
            </div>

            <div className="sell-card-body">
              <div className="sell-card-head">
                <span className="sell-icon-box purple">
                  <i className="fa-solid fa-arrows-rotate"></i>
                </span>
                <h3>Exchange &amp; Upgrade</h3>
              </div>

              <div className="sell-full-price">
                Up to {toFullINR(exchangeUpTo)}
              </div>
              <div className="sell-price-note">Including ₹25,000 Exchange Bonus</div>

              <ul className="sell-checklist">
                <li><i className="fa-solid fa-check"></i> Swap directly for any new car of your choice</li>
                <li><i className="fa-solid fa-check"></i> Extra exchange bonus added on top of car value</li>
                <li><i className="fa-solid fa-check"></i> Seamless single-window paperwork</li>
                <li><i className="fa-solid fa-check"></i> Drive in your old car, drive out in a new one</li>
                <li><i className="fa-solid fa-check"></i> Lowest down payment options available</li>
              </ul>

              <div className="sell-meta-footer">
                <div><i className="fa-regular fa-calendar"></i> 1-3 days • Integrated with new car delivery</div>
                <div><i className="fa-solid fa-thumbs-up"></i> Low (Dealer handles old car exchange)</div>
              </div>

              <button
                type="button"
                className="btn-sell-option-outline"
                onClick={() => onOpenChannelPage('exchange')}
              >
                <i className="fa-solid fa-car-on"></i>
                <span>Explore Exchange Offers</span>
              </button>
              <div className="sell-option-caption">View discounts on Maruti, Hyundai, Tata &amp; more</div>
            </div>
          </div>
        </div>

        {/* Bottom Expert Help Bar */}
        <div className="choose-sell-helpline">
          <span><i className="fa-solid fa-phone"></i> Need help choosing? Call our Selling Expert at <strong>1800-200-3000</strong> (Free)</span>
          <span><i className="fa-solid fa-check" style={{ color: '#059669' }}></i> 100% Safe &amp; Secure</span>
          <span><i className="fa-solid fa-check" style={{ color: '#059669' }}></i> Trusted by 10 Lakh+ Sellers</span>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 3: NEW PAGE WHEN CLICKING ANY CHANNEL CTA BUTTON
  // =========================================================================
  const channelTitleMap: Record<SellChannelType, string> = {
    individual: 'List Your Car for Free (Sell to Individual)',
    dealer: 'Book Free Doorstep Car Inspection',
    exchange: 'Exchange & Upgrade Bonus Offers'
  };

  const channelDescMap: Record<SellChannelType, string> = {
    individual: `Publish your ${vehicleShort} directly to 20 Lakh+ verified buyers in ${data.city} with zero brokerage.`,
    dealer: `Schedule a 200-point free home inspection for your ${vehicleShort} and get instant cash buyout offers.`,
    exchange: `Unlock up to ₹25,000 extra exchange bonus when upgrading your ${vehicleShort} to a brand-new car.`
  };

  return (
    <div className="val-stage-wrapper animate-fade-in">
      <div className="smartprice-pill-badge">
        <span className="star-icon">☆</span>
        <span>CarDekho SmartPrice</span>
      </div>

      <div className="val-stage-topbar">
        <button
          type="button"
          className="val-topbar-back"
          onClick={() => {
            setSubmittedRef(null);
            onGoToChooseSell();
          }}
        >
          <i className="fa-solid fa-arrow-left"></i>
          <span>Back to Selling Options</span>
        </button>

        <div className="val-topbar-summary">{summaryMeta}</div>

        <span className="val-step-label">Step 3 of 3: Complete Request</span>
      </div>

      <div className="val-step3-card">
        {submittedRef ? (
          <div className="val-step3-success">
            <div className="step3-success-icon">
              <i className="fa-solid fa-circle-check"></i>
            </div>
            <h2>
              {selectedChannel === 'individual'
                ? 'Your Free Listing Is Live!'
                : selectedChannel === 'dealer'
                  ? 'Free Doorstep Inspection Confirmed!'
                  : 'Exchange & Upgrade Request Registered!'}
            </h2>
            <p>
              Reference ID: <strong>{submittedRef}</strong> • Our team will reach out to{' '}
              <strong>{phone}</strong> shortly regarding your {vehicleFull}.
            </p>
            <div className="step3-success-actions">
              <button
                type="button"
                className="btn-faster-primary"
                onClick={() => {
                  setSubmittedRef(null);
                  onGoToValuation();
                }}
              >
                Back to Valuation Overview
              </button>
              {onBackToSellVehicle && (
                <button
                  type="button"
                  className="btn-faster-outline"
                  onClick={onBackToSellVehicle}
                >
                  Go to Sell Vehicle Home
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleStep3Submit} className="val-step3-form">
            <div className="step3-form-head">
              <h2>{channelTitleMap[selectedChannel]}</h2>
              <p>{channelDescMap[selectedChannel]}</p>
            </div>

            <div className="step3-fields-grid">
              <div className="calc-form-field">
                <label className="calc-floating-label">Your Full Name</label>
                <input
                  type="text"
                  className="calc-text-input"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Enter your name"
                  required
                />
              </div>

              <div className="calc-form-field">
                <label className="calc-floating-label">10-Digit Mobile Number</label>
                <input
                  type="tel"
                  className="calc-text-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  required
                />
              </div>

              {selectedChannel === 'individual' && (
                <div className="calc-form-field">
                  <label className="calc-floating-label">Expected Selling Price (₹)</label>
                  <input
                    type="text"
                    className="calc-text-input"
                    value={askingPrice || toFullINR(indivMax)}
                    onChange={(e) => setAskingPrice(e.target.value)}
                  />
                </div>
              )}

              {selectedChannel === 'dealer' && (
                <>
                  <div className="calc-form-field">
                    <label className="calc-floating-label">Preferred Inspection Slot</label>
                    <select
                      className="calc-text-input"
                      value={inspectionDate}
                      onChange={(e) => setInspectionDate(e.target.value)}
                    >
                      <option value="Today (03:00 PM - 06:00 PM)">Today (03:00 PM - 06:00 PM)</option>
                      <option value="Tomorrow (10:00 AM - 01:00 PM)">Tomorrow (10:00 AM - 01:00 PM)</option>
                      <option value="Tomorrow (02:00 PM - 05:00 PM)">Tomorrow (02:00 PM - 05:00 PM)</option>
                    </select>
                  </div>
                  <div className="calc-form-field">
                    <label className="calc-floating-label">Doorstep Address / Locality</label>
                    <input
                      type="text"
                      className="calc-text-input"
                      value={pickupAddress}
                      onChange={(e) => setPickupAddress(e.target.value)}
                      placeholder={`Enter address in ${data.city}`}
                      required
                    />
                  </div>
                </>
              )}

              {selectedChannel === 'exchange' && (
                <div className="calc-form-field">
                  <label className="calc-floating-label">Preferred New Car Model to Upgrade</label>
                  <select
                    className="calc-text-input"
                    value={preferredUpgradeModel}
                    onChange={(e) => setPreferredUpgradeModel(e.target.value)}
                  >
                    <option value="Hyundai Creta Facelift">Hyundai Creta Facelift (+₹25,000 Bonus)</option>
                    <option value="Maruti Suzuki Grand Vitara">Maruti Suzuki Grand Vitara (+₹25,000 Bonus)</option>
                    <option value="Tata Harrier / Safari">Tata Harrier / Safari (+₹30,000 Bonus)</option>
                    <option value="Mahindra XUV700">Mahindra XUV700 (+₹25,000 Bonus)</option>
                  </select>
                </div>
              )}
            </div>

            <button type="submit" className="btn-calc-check-value">
              <i className="fa-solid fa-check-double"></i>
              <span>
                {selectedChannel === 'individual'
                  ? 'Publish Free Car Listing Now'
                  : selectedChannel === 'dealer'
                    ? 'Confirm Free Doorstep Inspection'
                    : 'Unlock My Exchange Bonus'}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
