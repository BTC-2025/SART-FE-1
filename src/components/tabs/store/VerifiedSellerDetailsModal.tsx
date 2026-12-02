'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { UsedCarItem } from './usedCarsData';
import {
  getVehicle6AngleGallery,
  getVehicleFallbackForAngle,
  getVehicleDetailedSpecs,
} from './vehicleDetailsHelper';
import './VerifiedSellerDetailsModal.css';

interface VerifiedSellerDetailsModalProps {
  car: UsedCarItem | null;
  onClose: () => void;
  showToast: (msg: string) => void;
}

export default function VerifiedSellerDetailsModal({
  car,
  onClose,
  showToast,
}: VerifiedSellerDetailsModalProps) {
  const [activeAngleIdx, setActiveAngleIdx] = useState<number>(0);

  useEffect(() => {
    setActiveAngleIdx(0);
  }, [car?.id]);

  const gallery = useMemo(() => (car ? getVehicle6AngleGallery(car) : []), [car]);
  const specs = useMemo(() => (car ? getVehicleDetailedSpecs(car) : null), [car]);

  if (!car || !specs || gallery.length === 0) return null;

  const activePhoto = gallery[activeAngleIdx] || gallery[0];

  const handleStep = (dir: -1 | 1) => {
    setActiveAngleIdx((prev) => (prev + dir + gallery.length) % gallery.length);
  };

  return (
    <div className="vsdm-backdrop" onClick={onClose}>
      <div
        className="vsdm-dialog animate-scale"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Verified Seller and Vehicle Details for ${car.name}`}
      >
        {/* Modal Header */}
        <div className="vsdm-header">
          <div className="vsdm-header-title">
            <div className="vsdm-header-icon">
              <i className="fa-solid fa-store"></i>
            </div>
            <div>
              <h3>Verified Seller &amp; Vehicle Details</h3>
              <p>
                {car.name} &bull; {car.price} &bull; {specs.vehicleClass}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="vsdm-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="vsdm-body">
          {/* 1. Interactive 6-Angle Gallery (Outside, Front, Back, Left, Right, Inside) */}
          <div className="vsdm-gallery-card">
            <div className="vsdm-main-stage">
              <img
                src={activePhoto.src}
                alt={`${car.name} - ${activePhoto.label}`}
                onError={(e) => {
                  const fallback = getVehicleFallbackForAngle(car, activeAngleIdx);
                  if (e.currentTarget.src !== fallback) {
                    e.currentTarget.src = fallback;
                  }
                }}
              />
              <span className="vsdm-angle-badge">
                <i className={`fa-solid ${activePhoto.icon}`}></i> {activePhoto.label}
              </span>
              <span className="vsdm-count-pill">
                {activeAngleIdx + 1} / {gallery.length} Photos
              </span>
              <button
                type="button"
                className="vsdm-nav-arrow left"
                onClick={() => handleStep(-1)}
                aria-label="Previous angle"
              >
                <i className="fa-solid fa-chevron-left"></i>
              </button>
              <button
                type="button"
                className="vsdm-nav-arrow right"
                onClick={() => handleStep(1)}
                aria-label="Next angle"
              >
                <i className="fa-solid fa-chevron-right"></i>
              </button>
            </div>

            <div className="vsdm-thumbs-grid">
              {gallery.map((photo, idx) => (
                <button
                  type="button"
                  key={photo.key}
                  className={`vsdm-thumb-btn ${activeAngleIdx === idx ? 'active' : ''}`}
                  onClick={() => setActiveAngleIdx(idx)}
                >
                  <img
                    src={photo.src}
                    alt={`${car.name} ${photo.label}`}
                    onError={(e) => {
                      const fallback = getVehicleFallbackForAngle(car, idx);
                      if (e.currentTarget.src !== fallback) {
                        e.currentTarget.src = fallback;
                      }
                    }}
                  />
                  <span>{photo.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Vehicle Specifications: Brand, Model, Fuel Type, Capacity, Transmission */}
          <div className="vsdm-section-card">
            <div className="vsdm-section-head">
              <h4>
                <i className="fa-solid fa-car-side"></i> Vehicle Specifications &amp; Capacity
              </h4>
              <span className="vsdm-price-badge">{car.price}</span>
            </div>

            <div className="vsdm-specs-grid">
              <div className="vsdm-spec-box">
                <span className="vsdm-spec-label">Brand</span>
                <strong>{specs.brand}</strong>
              </div>
              <div className="vsdm-spec-box">
                <span className="vsdm-spec-label">Model &amp; Year</span>
                <strong>
                  {specs.model} ({specs.year})
                </strong>
              </div>
              <div className="vsdm-spec-box">
                <span className="vsdm-spec-label">Fuel Type</span>
                <strong>{specs.fuelType}</strong>
              </div>
              <div className="vsdm-spec-box">
                <span className="vsdm-spec-label">Capacity</span>
                <strong>{specs.capacity}</strong>
              </div>
              <div className="vsdm-spec-box">
                <span className="vsdm-spec-label">Powertrain</span>
                <strong>{specs.engineOrPower}</strong>
              </div>
              <div className="vsdm-spec-box">
                <span className="vsdm-spec-label">Transmission / KMS / RTO</span>
                <strong>
                  {specs.transmission} &bull; {specs.mileageDriven} &bull; {specs.rto}
                </strong>
              </div>
            </div>

            <div className="vsdm-features-wrap">
              <span className="vsdm-features-title">
                <i className="fa-solid fa-sparkles"></i> Vehicle Features ({specs.variant})
              </span>
              <div className="vsdm-features-grid">
                {specs.features.map((feat, i) => (
                  <div key={i} className="vsdm-feature-pill">
                    <i className="fa-solid fa-circle-check"></i>
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Verified Seller & Hub Details */}
          <div className="vsdm-section-card">
            <div className="vsdm-seller-banner">
              <div className="vsdm-seller-avatar">
                <i className="fa-solid fa-building-user"></i>
              </div>
              <div className="vsdm-seller-meta">
                <h4>{car.sellerDetails.name}</h4>
                <div className="vsdm-seller-sub">
                  <span className="vsdm-verified-tag">
                    <i className="fa-solid fa-circle-check"></i> {car.sellerDetails.type}
                  </span>
                  <span className="vsdm-star-tag">★ {car.sellerDetails.rating}</span>
                </div>
              </div>
            </div>

            <div className="vsdm-seller-grid">
              <div className="vsdm-seller-row">
                <i className="fa-solid fa-phone"></i>
                <div>
                  <label>Contact Number</label>
                  <a href={`tel:${car.sellerDetails.phone}`}>{car.sellerDetails.phone}</a>
                </div>
              </div>
              <div className="vsdm-seller-row">
                <i className="fa-solid fa-location-dot"></i>
                <div>
                  <label>Hub / Dealership Address</label>
                  <p>{car.sellerDetails.address}</p>
                </div>
              </div>
              <div className="vsdm-seller-row">
                <i className="fa-solid fa-certificate"></i>
                <div>
                  <label>Quality &amp; Inspection Status</label>
                  <p className="vsdm-inspected">{car.sellerDetails.inspectionScore}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer Actions */}
        <div className="vsdm-footer">
          <button
            type="button"
            className="vsdm-btn-call"
            onClick={() => {
              if (typeof window !== 'undefined') window.location.href = `tel:${car.sellerDetails.phone}`;
              showToast(`Calling ${car.sellerDetails.name}`);
            }}
          >
            <i className="fa-solid fa-phone-volume"></i>
            <span>Call Seller Now</span>
          </button>
          <button
            type="button"
            className="vsdm-btn-book"
            onClick={() => {
              showToast(`Test drive appointment requested for ${car.name}! Executive will confirm schedule.`);
              onClose();
            }}
          >
            <i className="fa-solid fa-key"></i>
            <span>Book Free Doorstep Inspection</span>
          </button>
        </div>
      </div>
    </div>
  );
}
