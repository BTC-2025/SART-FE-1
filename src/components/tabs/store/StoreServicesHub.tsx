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
  const [isRegisteredMechanicVendor, setIsRegisteredMechanicVendor] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('sart_mechanic_vendor_registered') === 'true';
  });
  const [showMechanicRegModal, setShowMechanicRegModal] = useState(false);
  const [showAddMechanicServiceModal, setShowAddMechanicServiceModal] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [showAddedServicesPage, setShowAddedServicesPage] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.pathname.toLowerCase().includes('addmechanic');
  });
  const [customMechanicServices, setCustomMechanicServices] = useState<any[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('sart_custom_mechanic_services');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [regForm, setRegForm] = useState({
    shopName: '',
    location: '',
    mobile: '',
    alternateMobile: '',
    establishedYear: '',
    gstNumber: '',
    noGst: false
  });
  const [serviceForm, setServiceForm] = useState({
    serviceName: '',
    vehicleType: 'Cars & SUVs',
    serviceType: 'Car Cleaning',
    price: '',
    duration: '1-2 Hours',
    costEstimate: 'Low to Moderate',
    image: '',
    imageName: '',
    description: ''
  });

  const handleServiceImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setServiceForm((p) => ({ ...p, image: reader.result as string, imageName: file.name }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRegisterServiceClick = () => {
    if (isRegisteredMechanicVendor) {
      setShowAddMechanicServiceModal(true);
    } else {
      setShowMechanicRegModal(true);
    }
  };

  const handleMechanicRegSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regForm.shopName.trim() || !regForm.location.trim() || !regForm.mobile.trim() || !regForm.establishedYear.trim()) {
      showToast('Please fill in Shop Name, Location, Mobile Number, and Established Year.');
      return;
    }
    if (!regForm.noGst && !regForm.gstNumber.trim()) {
      showToast('Please enter GST Number or select "No GST".');
      return;
    }
    localStorage.setItem('sart_mechanic_vendor_registered', 'true');
    setIsRegisteredMechanicVendor(true);
    setShowMechanicRegModal(false);
    showToast('Service Shop registered! You can now add Mechanic & Service.');
    setShowAddMechanicServiceModal(true);
  };

  const handleAddMechanicServiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceForm.serviceName.trim() || !serviceForm.price.trim()) {
      showToast('Service Name and Price are required.');
      return;
    }
    const updated = editingServiceId
      ? customMechanicServices.map((s) => (s.id === editingServiceId ? { ...s, ...serviceForm } : s))
      : [{ id: `mech-svc-${Date.now()}`, ...serviceForm }, ...customMechanicServices];
    setCustomMechanicServices(updated);
    localStorage.setItem('sart_custom_mechanic_services', JSON.stringify(updated));
    setShowAddMechanicServiceModal(false);
    setEditingServiceId(null);
    if (typeof window !== 'undefined') {
      setShowAddedServicesPage(true);
      window.history.pushState({}, '', '/store/MechanicService/AddMechanic&Service');
    }
    setServiceForm({
      serviceName: '',
      vehicleType: 'Cars & SUVs',
      serviceType: 'Car Cleaning',
      price: '',
      duration: '1-2 Hours',
      costEstimate: 'Low to Moderate',
      image: '',
      imageName: '',
      description: ''
    });
    showToast(editingServiceId ? 'Mechanic & Service updated!' : 'Mechanic & Service added!');
  };

  const handleEditMechanicService = (svc: any) => {
    setEditingServiceId(svc.id);
    setServiceForm({
      serviceName: svc.serviceName || '',
      vehicleType: svc.vehicleType || 'Cars & SUVs',
      serviceType: svc.serviceType || 'Car Cleaning',
      price: String(svc.price || ''),
      duration: svc.duration || '1-2 Hours',
      costEstimate: svc.costEstimate || 'Low to Moderate',
      image: svc.image || '',
      imageName: svc.imageName || '',
      description: svc.description || ''
    });
    setShowAddMechanicServiceModal(true);
  };

  const handleDeleteMechanicService = (id: string) => {
    const updated = customMechanicServices.filter((s) => s.id !== id);
    setCustomMechanicServices(updated);
    localStorage.setItem('sart_custom_mechanic_services', JSON.stringify(updated));
    showToast('Service deleted.');
  };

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

  if (showAddedServicesPage) {
    return (
      <section className="srv23-wrapper" style={{ padding: '24px', maxWidth: '1280px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              onClick={() => {
                setShowAddedServicesPage(false);
                if (typeof window !== 'undefined') {
                  window.history.pushState({}, '', '/store/MechanicService');
                }
              }}
              style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', fontWeight: 700, cursor: 'pointer' }}
            >
              Back
            </button>
            <div>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: '#0f172a' }}>Added Mechanic &amp; Service Listings</h2>
              <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#64748b' }}>Showing {customMechanicServices.length} published services</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRegisterServiceClick}
            style={{ background: '#2563eb', color: '#ffffff', border: 'none', borderRadius: '999px', padding: '10px 18px', fontSize: '13.5px', fontWeight: 700, cursor: 'pointer' }}
          >
            + Add Mechanic &amp; Service
          </button>
        </div>

        {customMechanicServices.length === 0 ? (
          <div style={{ padding: '48px 24px', textAlign: 'center', background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '14px', color: '#64748b' }}>
            No services added yet. Click <strong>+ Add Mechanic &amp; Service</strong> to publish one.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '18px' }}>
            {customMechanicServices.map((svc) => (
              <div key={svc.id} style={{ border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden', background: '#ffffff', boxShadow: '0 2px 8px rgba(15,23,42,0.04)' }}>
                {svc.image && (
                  <img src={svc.image} alt={svc.serviceName} style={{ width: '100%', height: '170px', objectFit: 'cover', display: 'block' }} />
                )}
                <div style={{ padding: '14px' }}>
                  <div style={{ fontWeight: 700, fontSize: '16px', color: '#0f172a' }}>{svc.serviceName}</div>
                  <div style={{ fontWeight: 800, fontSize: '15px', color: '#0f172a', marginTop: '4px' }}>
                    ₹     {Number(svc.price).toLocaleString('en-IN')} <span style={{ fontSize: '12px', fontWeight: 500, color: '#64748b' }}>onwards / service</span>
                  </div>
                  {svc.description && (
                    <p style={{ fontSize: '12.5px', color: '#334155', lineHeight: 1.5, margin: '8px 0 10px 0' }}>{svc.description}</p>
                  )}
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12.5px', color: '#1e293b' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#0284c7', display: 'inline-block' }} />
                      <span>Type : {svc.serviceType || 'Service'}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#0284c7', display: 'inline-block' }} />
                      <span>Vehicle Type : {svc.vehicleType}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#0284c7', display: 'inline-block' }} />
                      <span>Turnaround Time : {svc.duration}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#0284c7', display: 'inline-block' }} />
                      <span>Cost Estimate : {svc.costEstimate || 'Low to Moderate'}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <button
                      type="button"
                      onClick={() => handleEditMechanicService(svc)}
                      title="Edit Service"
                      style={{ flex: 1, padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#334155', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                    >
                      <i className="fa-solid fa-pen-to-square"></i> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMechanicService(svc.id)}
                      title="Delete Service"
                      style={{ flex: 1, padding: '7px 10px', borderRadius: '8px', border: '1px solid #fecdd3', background: '#fff1f2', color: '#e11d48', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                    >
                      <i className="fa-solid fa-trash"></i> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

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

            <button
              type="button"
              onClick={handleRegisterServiceClick}
              style={{
                background: 'linear-gradient(135deg, #2563eb 0%, #06b6d4 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '999px',
                padding: '8px 16px',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                whiteSpace: 'nowrap',
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.24)'
              }}
            >
              <i className="fa-solid fa-circle-plus"></i>
              <span>{isRegisteredMechanicVendor ? 'Add Mechanic & Service' : 'Register Your Service'}</span>
            </button>
          </div>

          <div className="boodmo-dropdown-row">
            <div className="boodmo-select-col">
              <label><i className="fa-solid fa-car-side" style={{ color: '#0284c7' }}></i> Vehicle Type</label>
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
              <label><i className="fa-solid fa-shield-halved" style={{ color: '#0284c7' }}></i> Brand / Make</label>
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
              <label><i className="fa-solid fa-car-rear" style={{ color: '#0284c7' }}></i> Model</label>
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
              <label><i className="fa-regular fa-calendar-check" style={{ color: '#0284c7' }}></i> Year</label>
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
              <label><i className="fa-solid fa-gas-pump" style={{ color: '#0284c7' }}></i> Fuel / Variant</label>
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

      {true && (
        <>
          <div className="srv23-catalog-header" style={{ marginTop: 20 }}>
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

      {/* Mechanic & Service Registration Popup */}
      {showMechanicRegModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '14px', maxWidth: '480px', width: '100%', padding: '20px', maxHeight: '88vh', overflowY: 'auto' }}>

            <form onSubmit={handleMechanicRegSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input required placeholder="Shop Name *" value={regForm.shopName} onChange={(e) => setRegForm((p) => ({ ...p, shopName: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input required placeholder="Location / Address *" value={regForm.location} onChange={(e) => setRegForm((p) => ({ ...p, location: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input required placeholder="Mobile Number *" value={regForm.mobile} onChange={(e) => setRegForm((p) => ({ ...p, mobile: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                <input placeholder="Alternate Number" value={regForm.alternateMobile} onChange={(e) => setRegForm((p) => ({ ...p, alternateMobile: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              </div>
              <input required placeholder="Established Year (e.g. 2018) *" value={regForm.establishedYear} onChange={(e) => setRegForm((p) => ({ ...p, establishedYear: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                  <input type="checkbox" checked={regForm.noGst} onChange={(e) => setRegForm((p) => ({ ...p, noGst: e.target.checked, gstNumber: e.target.checked ? '' : p.gstNumber }))} />
                  <span>No GST</span>
                </label>
                {!regForm.noGst && (
                  <input required placeholder="Enter GST Number *" value={regForm.gstNumber} onChange={(e) => setRegForm((p) => ({ ...p, gstNumber: e.target.value }))} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                )}
              </div>
              <button type="submit" style={{ padding: '10px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                Register &amp; Continue
              </button>
            </form>
          </div>
        </div>
      )}


    </section>
  );
}
