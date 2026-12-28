'use client';

import React, { useState } from 'react';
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

const CATEGORY_ICON: Record<string, string> = {
  Bike: 'fa-motorcycle',
  Truck: 'fa-truck-moving',
  Bus: 'fa-bus',
  Van: 'fa-van-shuttle',
  Tractor: 'fa-tractor',
  Auto: 'fa-trailer',
};

const OWNER_SHORT: Record<string, string> = {
  'First owner': '1st Owner',
  'Second owner': '2nd Owner',
  'Third owner or more': '3rd+ Owner',
};

export default function UsedCarGridCard({
  car,
  catalogMode = 'used',
  onViewSellerDetails,
  showToast
}: UsedCarGridCardProps) {
  const router = useRouter();
  const { wishlist, toggleWishlist, addToCart } = useSartStore();
  const [imageFailed, setImageFailed] = useState(false);

  const isFavorited = wishlist.includes(car.id);
  const primaryImage = car.images?.[0] || '';
  const showImage = !!primaryImage && !imageFailed;
  const placeholderIcon = CATEGORY_ICON[car.vehicleCategory || ''] || 'fa-car-side';

  // Everything below is read from the vehicle the Admin / Business user added.
  // Anything they did not enter is simply not rendered.
  const cityShort = car.location.includes(',')
    ? car.location.split(',').pop()?.trim() || car.location
    : car.location;

  const typeLabel = car.bodyType || '';
  const badgeText = car.seats > 0 ? `${car.seats}-Seater ${typeLabel}`.trim() : typeLabel;

  const metaText = [
    car.hasYear ? String(car.year) : '',
    car.hasKms ? `${car.kms.toLocaleString('en-IN')} km` : '',
    OWNER_SHORT[car.ownership] || car.ownership
  ]
    .filter(Boolean)
    .join(' • ');

  const seatDescription =
    car.seatType || [car.seats > 0 ? `${car.seats}-Seater` : '', car.cabin || ''].filter(Boolean).join(' • ');

  const hasValidPrice = Boolean(car.hasPrice ?? car.rawPrice > 0);

  const priceSub = [
    hasValidPrice
      ? catalogMode === 'new_explore'
        ? 'Ex-Showroom Price'
        : 'Estimated Market Value'
      : '',
    car.emi ? `EMI ${car.emi}` : ''
  ]
    .filter(Boolean)
    .join(' • ');

  const handleFavoriteToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(car.id);
    showToast(
      !isFavorited
        ? `Saved ${car.brand} ${car.model} to Wishlist`
        : `Removed ${car.brand} ${car.model} from Wishlist`
    );
  };

  const buildCartPayload = () => ({
    id: car.id,
    name: [car.hasYear ? car.year : '', car.brand, car.model, car.fuel ? `(${car.fuel})` : '']
      .filter(Boolean)
      .join(' '),
    price: car.rawPrice,
    originalPrice: car.rawPrice + (car.discountNumber || 0),
    icon: car.vehicleCategory === 'Bike' ? 'fa-motorcycle' : 'fa-car-side',
    image: primaryImage || undefined,
    quantity: 1,
    category: `${car.vehicleCategory || car.bodyType || 'Vehicle'} - Buy & Sell`,
    brand: car.brand,
    description: [metaText, car.fuel, car.location].filter(Boolean).join(' • '),
    inStock: true
  });

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hasValidPrice) return;
    addToCart(buildCartPayload());
    showToast(`Added ${car.brand} ${car.model} to Cart`);
  };

  const handlePayBookingAmount = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hasValidPrice) return;
    addToCart(buildCartPayload());
    showToast(`Proceeding to Pay Booking Amount for ${car.brand} ${car.model}`);
    router.push('/home/cart');
  };

  return (
    <article className="used-car-card image1-style-card animate-fade-in">
      {/* IMAGE WITH BADGE & HEART */}
      <div className="used-car-card-media image1-media" onClick={() => onViewSellerDetails(car)}>
        {showImage ? (
          <img
            src={primaryImage}
            alt={`${car.brand} ${car.model}`}
            className="used-car-card-img"
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="image1-media-placeholder">
            <i className={`fa-solid ${placeholderIcon}`}></i>
          </div>
        )}

        {badgeText && <span className="image1-bottom-left-badge">{badgeText}</span>}

        <button
          type="button"
          className={`card-heart-btn image1-heart-btn ${isFavorited ? 'favorited' : ''}`}
          onClick={handleFavoriteToggle}
          title={isFavorited ? 'Saved to Wishlist' : 'Save to Wishlist'}
        >
          <i className={`fa-${isFavorited ? 'solid' : 'regular'} fa-heart`}></i>
        </button>
      </div>

      {/* BODY */}
      <div className="used-car-card-body image1-body" onClick={() => onViewSellerDetails(car)}>
        {car.brand && (
          <div className="image1-brand-row">
            {car.brandLogo && <img src={car.brandLogo} alt={car.brand} className="image1-brand-logo" />}
            <span className="image1-brand-name">{car.brand.toUpperCase()}</span>
          </div>
        )}

        <h4 className="image1-model-title" title={car.name}>
          {car.model}
        </h4>

        {(metaText || car.fuel || cityShort) && (
          <div className="image1-meta-pills-row">
            {metaText && <span className="image1-meta-text">{metaText}</span>}
            {car.fuel && <span className="image1-mini-pill">{car.fuel}</span>}
            {cityShort && <span className="image1-mini-pill">{cityShort}</span>}
          </div>
        )}

        {seatDescription && (
          <div className="image1-seat-box">
            <i className="fa-solid fa-couch"></i>
            <span>
              Seat Type: <strong>{seatDescription}</strong>
            </span>
          </div>
        )}

        <div className="image1-price-block">
          <div className="image1-price-val">{car.price}</div>
          {priceSub && <div className="image1-price-sub">{priceSub}</div>}
        </div>

        <div className="image1-actions-row">
          <button
            type="button"
            className="image1-add-cart-btn"
            onClick={handleAddToCart}
            disabled={!hasValidPrice}
            title={hasValidPrice ? undefined : 'Price on request'}
          >
            <i className="fa-solid fa-cart-shopping"></i>
            <span>Add to Cart</span>
          </button>

          <button
            type="button"
            className="image1-pay-booking-btn"
            onClick={handlePayBookingAmount}
            disabled={!hasValidPrice}
            title={hasValidPrice ? undefined : 'Price on request'}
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
