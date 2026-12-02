'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { UsedCarItem } from './usedCarsData';
import { useSartStore } from '@/store/useSartStore';
import './UsedCarsImage1Cards.css';

interface UsedCarGridCardProps {
  car: UsedCarItem;
  catalogMode?: 'used' | 'new_explore';
  onMakeOffer: (car: UsedCarItem) => void;
  onViewSellerDetails: (car: UsedCarItem) => void;
  showToast: (msg: string) => void;
}

export default function UsedCarGridCard({
  car,
  catalogMode = 'used',
  onViewSellerDetails,
  showToast
}: UsedCarGridCardProps) {
  const router = useRouter();
  const { wishlist, toggleWishlist, addToCart } = useSartStore();

  const isFavorited = wishlist.includes(car.id);
  const primaryImage =
    car.images && car.images.length > 0
      ? car.images[0]
      : 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=700&q=80';

  const ownerLabel =
    car.ownership === 'Second owner'
      ? '2nd Owner'
      : car.ownership === 'Third owner or more'
        ? '3rd+ Owner'
        : '1st Owner';

  const cityShort = car.location.includes(',')
    ? car.location.split(',').pop()?.trim() || car.location
    : car.location;

  const badgeText =
    car.seats >= 1
      ? `${car.seats}-Seater ${car.vehicleCategory && car.vehicleCategory !== 'Car' ? car.vehicleCategory : car.bodyType}`
      : car.bodyType;

  const seatDescription =
    car.seatType || `${car.seats}-Seater • ${car.transmission} Cabin`;

  const handleFavoriteToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(car.id);
    if (!isFavorited) {
      showToast(`Saved ${car.brand} ${car.model} to Wishlist`);
    } else {
      showToast(`Removed ${car.brand} ${car.model} from Wishlist`);
    }
  };

  const buildCartPayload = () => ({
    id: car.id,
    name: `${car.year} ${car.brand} ${car.model} (${car.fuel})`,
    price: car.rawPrice,
    originalPrice: car.rawPrice + (car.discountNumber || 25000),
    icon: car.vehicleCategory === 'Bike' ? 'fa-motorcycle' : 'fa-car-side',
    image: primaryImage,
    quantity: 1,
    category: `${car.vehicleCategory || car.bodyType} - Buy & Sell`,
    brand: car.brand,
    description: `${car.year} • ${car.kmsDisplay} • ${car.fuel} • ${car.location}`,
    rating: car.sellerDetails.rating || 4.8,
    inStock: true
  });

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(buildCartPayload());
    showToast(`Added ${car.brand} ${car.model} to Cart`);
  };

  const handlePayBookingAmount = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(buildCartPayload());
    showToast(`Proceeding to Pay Booking Amount for ${car.brand} ${car.model}`);
    router.push('/home/cart');
  };

  return (
    <article className="used-car-card image1-style-card animate-fade-in">
      {/* 1. CLEAN VEHICLE IMAGE WITH BADGE & HEART */}
      <div className="used-car-card-media image1-media" onClick={() => onViewSellerDetails(car)}>
        <img
          src={primaryImage}
          alt={`${car.brand} ${car.model}`}
          className="used-car-card-img"
          loading="lazy"
          onError={(e) => {
            const img = e.currentTarget;
            if (!img.dataset.fallbackApplied) {
              img.dataset.fallbackApplied = '1';
              img.src = 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=700&q=80';
            }
          }}
        />

        <span className="image1-bottom-left-badge">{badgeText}</span>

        <button
          type="button"
          className={`card-heart-btn image1-heart-btn ${isFavorited ? 'favorited' : ''}`}
          onClick={handleFavoriteToggle}
          title={isFavorited ? 'Saved to Wishlist' : 'Save to Wishlist'}
        >
          <i className={`fa-${isFavorited ? 'solid' : 'regular'} fa-heart`}></i>
        </button>
      </div>

      {/* 2. IMAGE-1 CLEAN CONTENT BODY */}
      <div className="used-car-card-body image1-body" onClick={() => onViewSellerDetails(car)}>
        <div className="image1-brand-row">
          {car.brandLogo && (
            <img
              src={car.brandLogo}
              alt={car.brand}
              className="image1-brand-logo"
            />
          )}
          <span className="image1-brand-name">{car.brand.toUpperCase()}</span>
        </div>

        <h4 className="image1-model-title" title={`${car.brand} ${car.model}`}>
          {car.model} <span className="image1-variant-inline">{car.fuel}</span>
        </h4>

        <div className="image1-meta-pills-row">
          <span className="image1-meta-text">
            {catalogMode === 'new_explore'
              ? 'Brand New • 2026 • 0 km'
              : `${car.year} • ${car.kms.toLocaleString('en-IN')} km • ${ownerLabel}`}
          </span>
          <span className="image1-mini-pill">{car.fuel}</span>
          <span className="image1-mini-pill">{cityShort}</span>
        </div>

        <div className="image1-seat-box">
          <i className="fa-solid fa-couch"></i>
          <span>
            Seat Type: <strong>{seatDescription}</strong>
          </span>
        </div>

        <div className="image1-price-block">
          <div className="image1-price-val">{car.price}</div>
          <div className="image1-price-sub">
            {catalogMode === 'new_explore'
              ? `Authorized Ex-Showroom Price • EMI ${car.emi}`
              : `Estimated Market Value • EMI ${car.emi}`}
          </div>
        </div>

        <div className="image1-actions-row">
          <button
            type="button"
            className="image1-add-cart-btn"
            onClick={handleAddToCart}
          >
            <i className="fa-solid fa-cart-shopping"></i>
            <span>Add to Cart</span>
          </button>

          <button
            type="button"
            className="image1-pay-booking-btn"
            onClick={handlePayBookingAmount}
          >
            <i className="fa-regular fa-credit-card"></i>
            <span>Pay Booking Amount</span>
          </button>
        </div>

        <div className="image1-wishlist-footer">
          <button
            type="button"
            className={`image1-wishlist-link ${isFavorited ? 'active' : ''}`}
            onClick={handleFavoriteToggle}
          >
            <i className={`fa-${isFavorited ? 'solid' : 'regular'} fa-heart`}></i>
            <span>{isFavorited ? 'Saved to Wishlist' : 'Save to Wishlist'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
