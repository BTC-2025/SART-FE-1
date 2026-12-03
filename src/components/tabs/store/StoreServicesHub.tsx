'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  StoreProduct,
  formatPrice,
  VEHICLE_TYPES,
  YEARS_LIST
} from '../storeProductsData';
import { ACCESSORIES_POINTS } from '../storeSparesAccessoriesData';
import { VisualServiceItem } from './serviceCatalogData';
import { LorryServiceItem } from './lorryServiceCatalogData';
import {
  VEHICLE_TO_MECHANIC_SLUG,
  resolveMechanicVehicleFromUrl,
  getSidebarCategoriesForVehicle,
  getVehicleCatalogAndRows
} from './vehicleExclusiveServicesData';
import './StoreServicesHubNew.css';

interface StoreServicesHubProps {
  showToast: (msg: string) => void;
  setSelectedProductModal: (product: StoreProduct) => void;
  handleAddToCart: (product: StoreProduct) => void;
  selectedVehicleType: string;
  selectedBrand: string;
  selectedModel: string;
  selectedYear: string;
  selectedFuel: string;
  setSelectedFuel: (fuel: string) => void;
  appliedVehicleSearch: {
    type: string;
    brand: string;
    model: string;
    year: string;
    fuel: string;
    category: string;
  } | null;
  handleVehicleTypeChange: (type: string) => void;
  availableBrands: string[];
  handleBrandChange: (brand: string) => void;
  setSelectedModel: (model: string) => void;
  availableModels: string[];
  setSelectedYear: (year: string) => void;
  handleApplyVehicleSearch: () => void;
  userLocationCity: string;
  setUserLocationCity: (city: string) => void;
  selectedEquipment: Record<string, string[]>;
  getProductTotalPrice: (product: StoreProduct) => number;
}

export default function StoreServicesHub({
  showToast,
  setSelectedProductModal,
  handleAddToCart,
  selectedVehicleType,
  selectedBrand,
  selectedModel,
  selectedYear,
  selectedFuel,
  setSelectedFuel,
  appliedVehicleSearch,
  handleVehicleTypeChange,
  availableBrands,
  handleBrandChange,
  setSelectedModel,
  availableModels,
  setSelectedYear,
  handleApplyVehicleSearch,
  userLocationCity,
  getProductTotalPrice
}: StoreServicesHubProps) {
  const [summaryCompactMode, setSummaryCompactMode] = useState(false);
  const [selectedServiceCat, setSelectedServiceCat] = useState<string>('All Services');
  const [showNearbyGaragesModal, setShowNearbyGaragesModal] = useState(false);

  const effectiveType = appliedVehicleSearch?.type || selectedVehicleType || 'Car';
  const effectiveBrand = appliedVehicleSearch?.brand || selectedBrand || 'Maruti Suzuki';
  const effectiveModel = appliedVehicleSearch?.model || selectedModel || 'Alto';
  const effectiveYear = appliedVehicleSearch?.year || selectedYear || '2024';
  const effectiveFuel = appliedVehicleSearch?.fuel || selectedFuel || 'Petrol';

  // Auto-open compact service catalog when navigating directly to /store/MechanicService/<VehicleSlug>
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncFromPath = () => {
      const urlVeh = resolveMechanicVehicleFromUrl(window.location.pathname);
      if (urlVeh) {
        setSummaryCompactMode(true);
        setSelectedServiceCat('All Services');
      } else if (window.location.pathname.toLowerCase().endsWith('/mechanicservice')) {
        setSummaryCompactMode(false);
      }
    };
    syncFromPath();
    window.addEventListener('popstate', syncFromPath);
    return () => window.removeEventListener('popstate', syncFromPath);
  }, []);

  const navigateMechanicVehicleUrl = (vehicleType: string | null) => {
    if (typeof window === 'undefined') return;
    if (!vehicleType) {
      window.history.pushState({ storeTab: 'mechanic_service' }, '', '/store/MechanicService');
      return;
    }
    const slug = VEHICLE_TO_MECHANIC_SLUG[vehicleType] || vehicleType;
    window.history.pushState(
      { storeTab: 'mechanic_service', vehicle: vehicleType },
      '',
      `/store/MechanicService/${slug}`
    );
  };

  const activeSidebarCategories = useMemo(() => {
    return getSidebarCategoriesForVehicle(effectiveType);
  }, [effectiveType]);

  const { rowOrder: activeRowOrder, items: activeVehicleItems } = useMemo(() => {
    return getVehicleCatalogAndRows(effectiveType);
  }, [effectiveType]);

  const filteredServices = useMemo(() => {
    if (selectedServiceCat === 'All Services') return activeVehicleItems;
    return activeVehicleItems.filter((s) => s.serviceCategoryKey === selectedServiceCat);
  }, [activeVehicleItems, selectedServiceCat]);

  const sidebarTitle = useMemo(() => {
    const vNorm = effectiveType.toLowerCase();
    if (vNorm === 'lorry' || vNorm === 'truck') return 'Lorry & Truck Categories';
    if (vNorm === 'bike') return 'Bike & Scooter Categories';
    if (vNorm === 'auto') return 'Auto (3-Wheeler) Categories';
    if (vNorm === 'bus') return 'Bus & Coach Categories';
    if (vNorm === 'ev' || vNorm === 'electric') return 'EV Service Categories';
    return 'Car & SUV Categories';
  }, [effectiveType]);

  const nearbyGaragesCount = useMemo(() => {
    const cityLower = (userLocationCity || 'Chennai').toLowerCase();
    return ACCESSORIES_POINTS.filter((p) =>
      p.city.toLowerCase().includes(cityLower) || cityLower.includes(p.city.toLowerCase())
    ).length;
  }, [userLocationCity]);

  return (
    <section className="srv23-wrapper">
      {/* 1. TOP VEHICLE SELECTOR (IMAGE 3) OR COMPACT SUMMARY BAR (IMAGE 2) */}
      {summaryCompactMode ? (
        <div className="srv23-summary-banner animate-fade-in">
          <div className="srv23-summary-top-row">
            <div className="srv23-brand-pills">
              <button
                type="button"
                className="srv23-back-btn"
                onClick={() => {
                  setSummaryCompactMode(false);
                  navigateMechanicVehicleUrl(null);
                }}
              >
                <i className="fa-solid fa-arrow-left"></i>
                <span>Back</span>
              </button>
              <span className="srv23-brand-badge">
                <i className="fa-regular fa-star"></i>
                <span>SART Service &amp; Spares</span>
              </span>
            </div>

            <div className="srv23-meta-right">
              <span>
                <i className="fa-solid fa-location-dot" style={{ color: '#ea580c', marginRight: 5 }}></i>
                {userLocationCity || 'Chennai'}
              </span>
              <span>
                <i className="fa-solid fa-phone" style={{ color: '#475569', marginRight: 5 }}></i>
                Help: 1800-200-3000
              </span>
              <button
                type="button"
                className="srv23-back-btn"
                onClick={() => setShowNearbyGaragesModal(true)}
              >
                <i className="fa-solid fa-map-location-dot"></i>
                <span>Workshops ({nearbyGaragesCount || ACCESSORIES_POINTS.length})</span>
              </button>
            </div>
          </div>

          <div className="srv23-summary-veh-row">
            <span>Vehicle: <strong>{effectiveType}</strong></span>
            <span>&bull;</span>
            <span>Brand: <strong>{effectiveBrand}</strong></span>
            <span>&bull;</span>
            <span>Model: <strong>{effectiveModel} ({effectiveYear} {effectiveFuel})</strong></span>
            <button
              type="button"
              className="srv23-change-veh-btn"
              onClick={() => {
                setSummaryCompactMode(false);
                navigateMechanicVehicleUrl(null);
              }}
            >
              <i className="fa-solid fa-pen"></i>
              <span>Change Vehicle</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="boodmo-fitment-selector-card">
          <div className="fitment-header-row">
            <div className="fitment-title-wrap">
              <i className="fa-solid fa-screwdriver-wrench"></i>
              <div>
                <h3>Choose Your Vehicle For Guaranteed Service Compatibility</h3>
                <p>Select vehicle make, model &amp; year to find certified doorstep mechanics and authorized local service centers.</p>
              </div>
            </div>


          </div>

          <div className="boodmo-dropdown-row">
            <div className="boodmo-select-col">
              <label><i className="fa-solid fa-shapes"></i> 1. Vehicle Type</label>
              <select
                value={selectedVehicleType}
                onChange={(e) => handleVehicleTypeChange(e.target.value)}
              >
                <option value="">Select Vehicle Type</option>
                {VEHICLE_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>

            <div className="boodmo-select-col">
              <label><i className="fa-solid fa-copyright"></i> 2. Brand / Make</label>
              <select
                value={selectedBrand}
                onChange={(e) => handleBrandChange(e.target.value)}
                disabled={!selectedVehicleType}
              >
                <option value="">Select Brand</option>
                {availableBrands.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            <div className="boodmo-select-col">
              <label><i className="fa-solid fa-car-rear"></i> 3. Model</label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                disabled={!selectedBrand}
              >
                <option value="">Select Model</option>
                {availableModels.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div className="boodmo-select-col">
              <label><i className="fa-regular fa-calendar-check"></i> 4. Year</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                disabled={!selectedModel}
              >
                <option value="">Select Year</option>
                {YEARS_LIST.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            <div className="boodmo-select-col">
              <label><i className="fa-solid fa-gas-pump"></i> 5. Fuel / Variant</label>
              <select
                value={selectedFuel}
                onChange={(e) => setSelectedFuel(e.target.value)}
                disabled={!selectedYear}
              >
                <option value="">Select Fuel</option>
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="CNG">CNG</option>
                <option value="Electric">Electric (EV)</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>

            <div className="boodmo-btn-col">
              <button
                type="button"
                className="btn-boodmo-find-parts"
                onClick={() => {
                  if (!selectedVehicleType) {
                    handleApplyVehicleSearch();
                    return;
                  }
                  handleApplyVehicleSearch();
                  setSelectedServiceCat('All Services');
                  setSummaryCompactMode(true);
                  navigateMechanicVehicleUrl(selectedVehicleType);
                }}
              >
                <i className="fa-solid fa-magnifying-glass"></i>
                <span>Find Services</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POPULAR SPARE PARTS & SERVICES */}
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '14px',
          padding: '20px 22px',
          marginBottom: '20px',
          boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
        }}
      >
        <div style={{ marginBottom: '12px' }}>
          <h3 style={{ margin: '0 0 4px 0', fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>
            Popular Spare Parts &amp; Services
          </h3>
          <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
            Genuine OEM &amp; Aftermarket spares, expert certified maintenance
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
          {[
            { label: 'All Parts', icon: 'fa-sliders' },
            { label: 'Brakes & Discs', icon: 'fa-compact-disc' },
            { label: 'Filters & Oils', icon: 'fa-filter' },
            { label: 'Tyres & Wheels', icon: 'fa-dharmachakra' },
            { label: 'Side Mirrors & Glass', icon: 'fa-mirror' },
            { label: 'Seats & Interior', icon: 'fa-chair' },
            { label: 'Clutch & Gears', icon: 'fa-gears' },
            { label: 'Batteries & Electrical', icon: 'fa-car-battery' }
          ].map((cat, idx) => (
            <button
              key={cat.label}
              type="button"
              onClick={() => showToast(`Filtered: ${cat.label}`)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 13px',
                borderRadius: '999px',
                border: idx === 0 ? '1px solid #bfdbfe' : '1px solid #e2e8f0',
                background: idx === 0 ? '#eff6ff' : '#ffffff',
                color: idx === 0 ? '#2563eb' : '#334155',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <i className={`fa-solid ${cat.icon}`}></i>
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: '14px'
          }}
        >
          {[
            {
              id: 'pop-spare-1',
              name: 'Bosch Premium Front Brake Pad Set',
              price: 3418,
              priceLabel: '₹3,418',
              rating: '4.8 (1.2k+)',
              desc: 'Genuine Bosch copper-free pads for Cars/SUVs',
              image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=300&q=80'
            },
            {
              id: 'pop-spare-2',
              name: 'MRF ZTX Tubeless Car Tyre',
              price: 5500,
              priceLabel: '₹5,500',
              rating: '4.7 (850+)',
              desc: 'All-season radial tubeless tyre',
              image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=300&q=80'
            },
            {
              id: 'pop-spare-3',
              name: 'PWX Air & Engine Oil Filter Combo',
              price: 690,
              priceLabel: '₹690',
              rating: '4.6 (430+)',
              desc: 'OEM standard engine protection kit',
              image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=300&q=80'
            },
            {
              id: 'pop-spare-4',
              name: 'Sachs High-Performance Clutch Kit',
              price: 8510,
              priceLabel: '₹8,510',
              rating: '4.9 (120+)',
              desc: 'Complete assembly for smooth transmission',
              image: 'https://images.unsplash.com/photo-1625047509168-a7026f36de04?auto=format&fit=crop&w=300&q=80'
            }
          ].map((item) => (
            <div
              key={item.id}
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '12px',
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                background: '#ffffff'
              }}
            >
              <img
                src={item.image}
                alt={item.name}
                style={{ width: '74px', height: '74px', objectFit: 'cover', borderRadius: '8px', flexShrink: 0 }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                  {item.name}
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a', marginBottom: '3px' }}>
                  {item.priceLabel}{' '}
                  <span style={{ color: '#f59e0b', fontSize: '11.5px', fontWeight: 600 }}>★ {item.rating}</span>
                </div>
                <div style={{ fontSize: '11.5px', color: '#64748b', marginBottom: '8px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {item.desc}
                </div>
                <button
                  type="button"
                  onClick={() => handleAddServiceToCart({ id: item.id, name: item.name, price: item.price, category: 'Spares' })}
                  style={{
                    width: '100%',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#0f172a',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <i className="fa-solid fa-cart-shopping" style={{ marginRight: '6px' }}></i>
                  Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. HEADING STRIP & SERVICE CATALOG (Shown ONLY after clicking Find Services) */}
      {summaryCompactMode && (
        <>
          <div>
            <h3 style={{ margin: '0 0 4px', fontSize: 19, fontWeight: 800, color: '#0f172a' }}>
              {selectedServiceCat === 'All Services'
                ? `Services Available for ${effectiveBrand} ${effectiveModel} (${effectiveYear} ${effectiveFuel})`
                : `${selectedServiceCat} for ${effectiveBrand} ${effectiveModel}`}
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
              Showing {filteredServices.length} certified service packages in {userLocationCity || 'Chennai'} &bull; Upfront Pricing &bull; Genuine {effectiveBrand} Parts
            </p>
          </div>

          {/* 3. SPLIT LAYOUT: LEFT SERVICE CATEGORIES + RIGHT 3-COL VISUAL CARDS */}
          <div className="srv23-main-split animate-fade-in">
            <aside className="srv23-sidebar">
              <h4 className="srv23-sidebar-title">{sidebarTitle}</h4>
              <div className="srv23-cat-list">
                {activeSidebarCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`srv23-cat-btn ${selectedServiceCat === cat.id ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedServiceCat(cat.id);
                      showToast(`Showing ${cat.label}`);
                    }}
                  >
                    <i className={`fa-solid ${cat.icon}`}></i>
                    <span>{cat.label}</span>
                  </button>
                ))}
              </div>
            </aside>

            {(() => {
              const renderCard = (srv: VisualServiceItem | LorryServiceItem) => {
                const totalCost = getProductTotalPrice(srv);
                const priceSubLabel = 'priceSubLabel' in srv ? srv.priceSubLabel : undefined;
                return (
                  <article key={srv.id} className="srv23-card animate-fade-in">
                    <div className="srv23-card-media">
                      <img src={srv.image} alt={srv.name} loading="lazy" />
                      {srv.badge && (
                        <span className={`srv23-card-badge ${srv.badgeColor || 'green'}`}>
                          {srv.badge}
                        </span>
                      )}
                    </div>

                    <div className="srv23-card-body">
                      <h4 className="srv23-card-title">{srv.name}</h4>
                      <p className="srv23-card-desc">{srv.desc}</p>

                      <div className="srv23-card-meta">
                        <i className="fa-regular fa-clock"></i>
                        <span>{srv.duration || '45 Mins'} &bull; {srv.warranty || '30-Day Warranty'}</span>
                      </div>

                      {srv.includes && srv.includes.length > 0 ? (
                        <ul className="srv23-card-includes-list">
                          {srv.includes.map((inc, idx) => (
                            <li key={idx}>
                              <i className="fa-solid fa-check"></i>
                              <span>{inc}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="srv23-card-check">
                          <i className="fa-solid fa-check"></i>
                          <span>{srv.highlightNote}</span>
                        </div>
                      )}

                      <div className="srv23-card-footer">
                        <div className="srv23-price-stack">
                          <div className="srv23-price-wrap">
                            <span className="srv23-price-now">{formatPrice(totalCost)}</span>
                            {srv.originalPrice && (
                              <span className="srv23-price-old">{formatPrice(srv.originalPrice)}</span>
                            )}
                          </div>
                          {priceSubLabel && (
                            <span className="srv23-price-sub">{priceSubLabel}</span>
                          )}
                        </div>

                        <button
                          type="button"
                          className="srv23-btn-add"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddToCart(srv);
                          }}
                        >
                          <span>Add to Cart</span>
                          <i className="fa-solid fa-plus"></i>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              };

              if (selectedServiceCat === 'All Services' && activeRowOrder.length > 0) {
                return (
                  <main className="srv23-grouped-rows">
                    {activeRowOrder.map((rowTitle, rIdx) => {
                      const rowItems = filteredServices.filter(
                        (item) => item.rowGroup === rowTitle
                      );
                      if (rowItems.length === 0) return null;
                      return (
                        <section key={rowTitle} className="srv23-row-section">
                          <div className="srv23-row-section-header">
                            <h4>{rowTitle}</h4>
                            <span className="srv23-row-section-tag">
                              Row {rIdx + 1} &bull; {rowItems.length} Services
                            </span>
                          </div>
                          <div className="srv23-cards-grid">
                            {rowItems.map((item) => renderCard(item))}
                          </div>
                        </section>
                      );
                    })}
                  </main>
                );
              }

              return (
                <main className="srv23-cards-grid">
                  {filteredServices.map((srv) => renderCard(srv))}
                </main>
              );
            })()}
          </div>
        </>
      )}

      {/* 4. NEARBY WORKSHOPS MODAL (WHEN CLICKED) */}
      {showNearbyGaragesModal && (
        <div className="cb360-modal-backdrop animate-fade-in" onClick={() => setShowNearbyGaragesModal(false)}>
          <div className="cb360-modal-dialog animate-scale" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div className="cb360-modal-header">
              <div className="cb360-modal-title-wrap">
                <h3>Verified Workshops &amp; Service Centers in {userLocationCity || 'Chennai'}</h3>
              </div>
              <button type="button" className="cb360-modal-close" onClick={() => setShowNearbyGaragesModal(false)}>
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            <div className="cb360-modal-body" style={{ maxHeight: 420, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {ACCESSORIES_POINTS.slice(0, 8).map((center) => (
                <div key={center.id} style={{ padding: 12, border: '1px solid #e2e8f0', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>{center.name}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{center.address} &bull; {center.distance}</div>
                  </div>
                  <button
                    type="button"
                    className="srv23-btn-add"
                    onClick={() => {
                      showToast(`Service slot requested at ${center.name}`);
                      setShowNearbyGaragesModal(false);
                    }}
                  >
                    Book Bay
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* POPULAR SPARE PARTS & SERVICES */}
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '14px',
          padding: '20px 22px',
          marginBottom: '20px',
          boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
        }}
      >
        <div style={{ marginBottom: '12px' }}>
          <h3 style={{ margin: '0 0 4px 0', fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>
            Popular Spare Parts &amp; Services
          </h3>
          <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
            Genuine OEM &amp; Aftermarket spares, expert certified maintenance
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
          {[
            { label: 'All Parts', icon: 'fa-sliders' },
            { label: 'Brakes & Discs', icon: 'fa-compact-disc' },
            { label: 'Filters & Oils', icon: 'fa-filter' },
            { label: 'Tyres & Wheels', icon: 'fa-dharmachakra' },
            { label: 'Side Mirrors & Glass', icon: 'fa-mirror' },
            { label: 'Seats & Interior', icon: 'fa-chair' },
            { label: 'Clutch & Gears', icon: 'fa-gears' },
            { label: 'Batteries & Electrical', icon: 'fa-car-battery' }
          ].map((cat, idx) => (
            <button
              key={cat.label}
              type="button"
              onClick={() => showToast(`Filtered: ${cat.label}`)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 13px',
                borderRadius: '999px',
                border: idx === 0 ? '1px solid #bfdbfe' : '1px solid #e2e8f0',
                background: idx === 0 ? '#eff6ff' : '#ffffff',
                color: idx === 0 ? '#2563eb' : '#334155',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <i className={`fa-solid ${cat.icon}`}></i>
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: '14px'
          }}
        >
          {[
            {
              id: 'pop-spare-1',
              name: 'Bosch Premium Front Brake Pad Set',
              price: 3418,
              priceLabel: '₹3,418',
              rating: '4.8 (1.2k+)',
              desc: 'Genuine Bosch copper-free pads for Cars/SUVs',
              image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=300&q=80'
            },
            {
              id: 'pop-spare-2',
              name: 'MRF ZTX Tubeless Car Tyre',
              price: 5500,
              priceLabel: '₹5,500',
              rating: '4.7 (850+)',
              desc: 'All-season radial tubeless tyre',
              image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=300&q=80'
            },
            {
              id: 'pop-spare-3',
              name: 'PWX Air & Engine Oil Filter Combo',
              price: 690,
              priceLabel: '₹690',
              rating: '4.6 (430+)',
              desc: 'OEM standard engine protection kit',
              image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=300&q=80'
            },
            {
              id: 'pop-spare-4',
              name: 'Sachs High-Performance Clutch Kit',
              price: 8510,
              priceLabel: '₹8,510',
              rating: '4.9 (120+)',
              desc: 'Complete assembly for smooth transmission',
              image: 'https://images.unsplash.com/photo-1625047509168-a7026f36de04?auto=format&fit=crop&w=300&q=80'
            }
          ].map((item) => (
            <div
              key={item.id}
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '12px',
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                background: '#ffffff'
              }}
            >
              <img
                src={item.image}
                alt={item.name}
                style={{ width: '74px', height: '74px', objectFit: 'cover', borderRadius: '8px', flexShrink: 0 }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>
                  {item.name}
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a', marginBottom: '3px' }}>
                  {item.priceLabel}{' '}
                  <span style={{ color: '#f59e0b', fontSize: '11.5px', fontWeight: 600 }}>★ {item.rating}</span>
                </div>
                <div style={{ fontSize: '11.5px', color: '#64748b', marginBottom: '8px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {item.desc}
                </div>
                <button
                  type="button"
                  onClick={() => handleAddServiceToCart({ id: item.id, name: item.name, price: item.price, category: 'Spares' })}
                  style={{
                    width: '100%',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#0f172a',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  <i className="fa-solid fa-cart-shopping" style={{ marginRight: '6px' }}></i>
                  Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
