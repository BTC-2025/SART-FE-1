'use client';

import React, { useEffect, useMemo, useState } from 'react';
import './StoreTab.css';
import { useSartStore } from '@/store/useSartStore';
import {
  EquipmentOption,
  VehicleType,
  StoreHubTab,
  MainCategory,
  StoreProduct,
  NearbyStore,
  VEHICLE_SPECIFIC_CATEGORIES,
  VEHICLE_TYPES,
  BRANDS_BY_VEHICLE,
  MODELS_BY_BRAND,
  YEARS_LIST,
  NEARBY_STORES,
  NEW_LAUNCH_PRODUCTS,
  TRENDING_PRODUCTS,
  TOP_SELLING_PRODUCTS,
  CATALOG_ITEMS,
  ALL_STORE_PRODUCTS,
  formatPrice
} from './storeProductsData';
import { VehicleShowcaseItem } from './storeData';
import { Carbike360OnRoadPriceModal } from './CarBike360Views';
import { ACCESSORIES_POINTS } from './storeSparesAccessoriesData';

// Subcomponents for each SART Automotive Hub Tab
import StoreBuySellHub from './store/StoreBuySellHub';
import StoreSparesHub from './store/StoreSparesHub';
import StoreServicesHub from './store/StoreServicesHub';
import {
  DEFAULT_VEHICLE_PRESETS,
  resolveMechanicVehicleFromUrl,
} from './store/vehicleExclusiveServicesData';
import StoreCompareHub from './store/StoreCompareHub';
import StoreFuelHub from './store/StoreFuelHub';
import FuelEnergyPortalsHub from './store/FuelEnergyPortalsHub';
import StoreFinanceHub from './store/StoreFinanceHub';
import StoreSosHub from './store/StoreSosHub';

// Re-export types & products for other tabs (e.g. FavoritesTab)
export type { EquipmentOption, VehicleType, StoreHubTab, MainCategory, StoreProduct, NearbyStore };
export { VEHICLE_SPECIFIC_CATEGORIES, VEHICLE_TYPES, BRANDS_BY_VEHICLE, MODELS_BY_BRAND, YEARS_LIST, NEARBY_STORES, NEW_LAUNCH_PRODUCTS, TRENDING_PRODUCTS, TOP_SELLING_PRODUCTS, CATALOG_ITEMS, ALL_STORE_PRODUCTS, formatPrice };

interface SavedGarageVehicle {
  id: string;
  type: string;
  brand: string;
  model: string;
  year: string;
  fuel: string;
  regNumber?: string;
  nickname?: string;
}

export default function StoreTab() {
  const { activeTab, addToCart, wishlist, toggleWishlist } = useSartStore();
  const [mounted, setMounted] = useState(false);

  // Top Vehicle Selector State (Default unselected, users choose step-by-step)
  const [selectedVehicleType, setSelectedVehicleType] = useState<string>('');
  const [selectedVehicleCategory, setSelectedVehicleCategory] = useState<string>('All Categories');
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedFuel, setSelectedFuel] = useState<string>('');

  // Garage and Applied Search (null by default so full universal catalog shows)
  const [garageActive, setGarageActive] = useState<boolean>(false);
  const [appliedVehicleSearch, setAppliedVehicleSearch] = useState<{
    type: string;
    brand: string;
    model: string;
    year: string;
    fuel: string;
    category: string;
  } | null>(null);

  // Accessories Point Modal State
  const [showAccessoriesPointModal, setShowAccessoriesPointModal] = useState<boolean>(false);
  const [accPointCityFilter, setAccPointCityFilter] = useState<string>('Chennai');

  const [savedVehicles, setSavedVehicles] = useState<SavedGarageVehicle[]>([
    { id: 'v-1', type: 'Car', brand: 'Maruti Suzuki', model: 'Swift', year: '2023', fuel: 'Petrol', nickname: 'Daily Swift', regNumber: 'TN 09 BX 2023' },
    { id: 'v-2', type: 'Bike', brand: 'Royal Enfield', model: 'Classic 350', year: '2022', fuel: 'Petrol', nickname: 'Bullet 350', regNumber: 'TN 07 AB 3500' },
  ]);
  const [activeVehicleId, setActiveVehicleId] = useState<string>('v-1');

  // Add Vehicle Modal State
  const [showAddVehicleModal, setShowAddVehicleModal] = useState<boolean>(false);
  const [newVehicleType, setNewVehicleType] = useState<string>('Car');
  const [newVehicleBrand, setNewVehicleBrand] = useState<string>('Hyundai');
  const [newVehicleModel, setNewVehicleModel] = useState<string>('Creta');
  const [newVehicleYear, setNewVehicleYear] = useState<string>('2024');
  const [newVehicleFuel, setNewVehicleFuel] = useState<string>('Petrol');
  const [newVehicleNickname, setNewVehicleNickname] = useState<string>('');
  const [newVehicleReg, setNewVehicleReg] = useState<string>('');

  // Store fulfillment, nearby stores, filters & modals
  const [fulfillmentMode, setFulfillmentMode] = useState<'delivery' | 'nearby'>('delivery');
  const [showStoreLocatorModal, setShowStoreLocatorModal] = useState<boolean>(false);
  const [nearbyStoreFilter, setNearbyStoreFilter] = useState<'all' | 'store' | 'mechanic' | 'service_center' | 'modification'>('all');
  const [preferredStore, setPreferredStore] = useState<NearbyStore>(NEARBY_STORES[0]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<MainCategory>('All');
  const [selectedEquipment, setSelectedEquipment] = useState<Record<string, string[]>>({});
  const [customVehicleNote, setCustomVehicleNote] = useState<Record<string, string>>({});
  const [selectedProductModal, setSelectedProductModal] = useState<StoreProduct | null>(null);

  // Active SART Automotive Hub Tab
  const [activeHubTab, setActiveHubTab] = useState<StoreHubTab>('buy_sell');

  // Slug mapping for URL synchronization
  const TAB_TO_SLUG: Record<StoreHubTab, string> = {
    buy_sell: 'Buy&Sell',
    spare_parts: 'SpareParts',
    mechanic_service: 'MechanicService',
    emergency_sos: 'RoadSideAssist',
    compare_vehicles: 'CompareVehicles',
    ev_fuel_stations: 'EV&Fuel',
    finance_insurance: 'CompareVehicles/EMI&Loan'
  };

  const handleSelectHubTab = (tabId: StoreHubTab, showToastMsg: boolean = true) => {
    setActiveHubTab(tabId);
    const slug = TAB_TO_SLUG[tabId] || tabId;
    if (typeof window !== 'undefined') {
      window.history.pushState({ storeTab: tabId }, '', `/store/${slug}`);
    }
  };

  // Location & Top Search (synced bidirectionally with Navbar)
  const [userLocationCity, setUserLocationCity] = useState<string>('Chennai');
  const [selectedFuelCity, setSelectedFuelCity] = useState<string>('Chennai');
  const handleLocationCityUpdate = (city: string) => {
    const cleanCity = (city || '').trim() || 'Chennai';
    setUserLocationCity(cleanCity);
    setSelectedFuelCity(cleanCity);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('sart_user_location', cleanCity);
        window.dispatchEvent(new CustomEvent('updateLocation', { detail: cleanCity }));
      } catch {}
    }
  };
  const [topVehicleSearch, setTopVehicleSearch] = useState<string>('');

  // On-Road Price Modal
  const [onRoadPriceModalVehicle, setOnRoadPriceModalVehicle] = useState<VehicleShowcaseItem | null>(null);

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);

    const resolveTab = (path: string): StoreHubTab | null => {
      const s = decodeURIComponent(path.toLowerCase());
      if (s.includes('compare')) return 'compare_vehicles';
      if (
        s.includes('buy') || s.includes('sell') || s.includes('usedcar') || s.includes('valuation') ||
        s.includes('dealership') || s.includes('findvehicledealers') || s.includes('explorenew') ||
        s.includes('allelectric') || s.includes('popularvehicle') || s.includes('upcomingvehicle') ||
        s.includes('newlaunch') || s.includes('popularbrand') || s.includes('newvehicleoffer') ||
        s.includes('vehicleinsurance')
      ) return 'buy_sell';
      if (s.includes('emi') || s.includes('loan') || s.includes('finance') || s.includes('insurance')) return 'finance_insurance';
      if (s.includes('spare') || s.includes('accessori')) return 'spare_parts';
      if (
        s.includes('fuelstations') ||
        s.includes('checkfuelprices') ||
        s.includes('findevchargingstations') ||
        s.includes('chargingstation') ||
        s.includes('servicecenters') ||
        s.includes('servicecenter') ||
        s.includes('ev') ||
        s.includes('fuel')
      ) return 'ev_fuel_stations';
      if (s.includes('mechanic') || s.includes('service')) return 'mechanic_service';
      if (s.includes('sos') || s.includes('roadside') || s.includes('emergency')) return 'emergency_sos';
      return null;
    };

    if (typeof window !== 'undefined') {
      try {
        const storedLoc = localStorage.getItem('sart_user_location');
        if (storedLoc && storedLoc.trim()) {
          setUserLocationCity(storedLoc.trim());
          setSelectedFuelCity(storedLoc.trim());
        }
      } catch {}

      const handleNavbarLocSync = (e: Event) => {
        const nextLoc = (e as CustomEvent<string>).detail;
        if (typeof nextLoc === 'string' && nextLoc.trim()) {
          setUserLocationCity(nextLoc.trim());
          setSelectedFuelCity(nextLoc.trim());
        }
      };
      window.addEventListener('updateLocation', handleNavbarLocSync);

      const p = window.location.pathname;
      if (p.startsWith('/store/')) {
        const found = resolveTab(p.replace('/store/', ''));
        if (found) setActiveHubTab(found);
        const mechVehicle = resolveMechanicVehicleFromUrl(p);
        if (mechVehicle) {
          const preset = DEFAULT_VEHICLE_PRESETS[mechVehicle];
          setSelectedVehicleType(mechVehicle);
          if (preset) {
            setSelectedBrand(preset.brand);
            setSelectedModel(preset.model);
            setSelectedYear(preset.year);
            setSelectedFuel(preset.fuel);
            setAppliedVehicleSearch({
              type: mechVehicle,
              brand: preset.brand,
              model: preset.model,
              year: preset.year,
              fuel: preset.fuel,
              category: 'All Categories',
            });
          }
          setGarageActive(true);
        }
      }
      const handlePop = () => {
        const cur = window.location.pathname;
        if (cur.startsWith('/store/')) {
          const f = resolveTab(cur.replace('/store/', ''));
          if (f) setActiveHubTab(f);
          const mechVeh = resolveMechanicVehicleFromUrl(cur);
          if (mechVeh) {
            const preset = DEFAULT_VEHICLE_PRESETS[mechVeh];
            setSelectedVehicleType(mechVeh);
            if (preset) {
              setSelectedBrand(preset.brand);
              setSelectedModel(preset.model);
              setSelectedYear(preset.year);
              setSelectedFuel(preset.fuel);
              setAppliedVehicleSearch({
                type: mechVeh,
                brand: preset.brand,
                model: preset.model,
                year: preset.year,
                fuel: preset.fuel,
                category: 'All Categories',
              });
            }
            setGarageActive(true);
          }
        } else if (cur === '/store') setActiveHubTab('buy_sell');
      };
      window.addEventListener('popstate', handlePop);
      return () => {
        window.removeEventListener('popstate', handlePop);
        window.removeEventListener('updateLocation', handleNavbarLocSync);
      };
    }
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  const availableBrands = useMemo(() => {
    return BRANDS_BY_VEHICLE[selectedVehicleType] || ['Universal Brands'];
  }, [selectedVehicleType]);

  const availableModels = useMemo(() => {
    return MODELS_BY_BRAND[selectedBrand] || ['All Models / Universal'];
  }, [selectedBrand]);

  const modalAvailableBrands = useMemo(() => {
    return BRANDS_BY_VEHICLE[newVehicleType] || ['Universal Brands'];
  }, [newVehicleType]);

  const modalAvailableModels = useMemo(() => {
    return MODELS_BY_BRAND[newVehicleBrand] || ['All Models / Universal'];
  }, [newVehicleBrand]);

  const handleModalVehicleTypeChange = (type: string) => {
    setNewVehicleType(type);
    const brands = BRANDS_BY_VEHICLE[type] || [];
    const firstBrand = brands[0] || 'Universal';
    setNewVehicleBrand(firstBrand);
    const models = MODELS_BY_BRAND[firstBrand] || [];
    setNewVehicleModel(models[0] || 'All Models');
  };

  const handleModalBrandChange = (brand: string) => {
    setNewVehicleBrand(brand);
    const models = MODELS_BY_BRAND[brand] || [];
    setNewVehicleModel(models[0] || 'All Models');
  };

  const handleVehicleTypeChange = (type: string) => {
    setSelectedVehicleType(type);
    setSelectedVehicleCategory('All Categories');
    setSelectedBrand('');
    setSelectedModel('');
    setSelectedYear('');
    setSelectedFuel('');
  };

  const handleBrandChange = (brand: string) => {
    setSelectedBrand(brand);
    setSelectedModel('');
    setSelectedYear('');
    setSelectedFuel('');
  };

  const handleSaveNewVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    const newId = `v-${Date.now()}`;
    const newVeh: SavedGarageVehicle = {
      id: newId,
      type: newVehicleType,
      brand: newVehicleBrand,
      model: newVehicleModel,
      year: newVehicleYear,
      fuel: newVehicleFuel,
      nickname: newVehicleNickname.trim() || `${newVehicleBrand} ${newVehicleModel}`,
      regNumber: newVehicleReg.trim().toUpperCase(),
    };

    setSavedVehicles((prev) => [newVeh, ...prev]);
    setActiveVehicleId(newId);
    setSelectedVehicleType(newVeh.type);
    setSelectedBrand(newVeh.brand);
    setSelectedModel(newVeh.model);
    setSelectedYear(newVeh.year);
    setSelectedFuel(newVeh.fuel);
    setSelectedVehicleCategory('All Categories');
    setGarageActive(true);
    setAppliedVehicleSearch({
      type: newVeh.type,
      brand: newVeh.brand,
      model: newVeh.model,
      year: newVeh.year,
      fuel: newVeh.fuel,
      category: 'All Categories',
    });

    setShowAddVehicleModal(false);
    setNewVehicleNickname('');
    setNewVehicleReg('');
    showToast(`Vehicle Added! Showing exact parts & services for ${newVeh.brand} ${newVeh.model}`);
  };

  const handleApplyVehicleSearch = () => {
    if (!selectedVehicleType) {
      showToast('Please select a Vehicle Type first');
      return;
    }
    const preset = DEFAULT_VEHICLE_PRESETS[selectedVehicleType];
    const resolvedBrand = selectedBrand || preset?.brand || 'Universal';
    const resolvedModel = selectedModel || preset?.model || 'All Models';
    const resolvedYear = selectedYear || preset?.year || '2024';
    const resolvedFuel = selectedFuel || preset?.fuel || 'Petrol';
    setGarageActive(true);
    setAppliedVehicleSearch({
      type: selectedVehicleType,
      brand: resolvedBrand,
      model: resolvedModel,
      year: resolvedYear,
      fuel: resolvedFuel,
      category: selectedVehicleCategory,
    });
    showToast(`Showing guaranteed services for: ${resolvedBrand} ${resolvedModel} (${selectedVehicleType})`);
  };

  const filteredNearbyStores = useMemo(() => {
    if (nearbyStoreFilter === 'all') return NEARBY_STORES;
    return NEARBY_STORES.filter((s) => s.hubCategory === nearbyStoreFilter);
  }, [nearbyStoreFilter]);

  const getSelectedEquipmentItems = (product: StoreProduct) => {
    return (product.equipmentOptions || []).filter((opt) =>
      (selectedEquipment[product.id] ?? []).includes(opt.name)
    );
  };

  const getProductTotalPrice = (product: StoreProduct) => {
    const addOnsTotal = getSelectedEquipmentItems(product).reduce((sum, o) => sum + o.price, 0);
    return product.price + addOnsTotal;
  };

  const toggleEquipmentOption = (productId: string, optionName: string) => {
    setSelectedEquipment((prev) => {
      const current = prev[productId] ?? [];
      const updated = current.includes(optionName)
        ? current.filter((n) => n !== optionName)
        : [...current, optionName];
      return { ...prev, [productId]: updated };
    });
  };

  const handleAddToCart = (product: StoreProduct) => {
    const chosenAddOns = getSelectedEquipmentItems(product);
    const userModelNote = customVehicleNote[product.id]?.trim();
    const vehicleSpec = garageActive ? `${selectedBrand} ${selectedModel} (${selectedYear})` : '';

    const details = [
      product.name,
      vehicleSpec ? `Vehicle: ${vehicleSpec}` : '',
      userModelNote ? `Note: ${userModelNote}` : '',
      chosenAddOns.length ? `Add-ons: ${chosenAddOns.map((a) => a.name).join(', ')}` : '',
      fulfillmentMode === 'nearby' ? `Pickup: ${preferredStore.name}` : 'Home Delivery',
    ]
      .filter(Boolean)
      .join(' | ');

    addToCart({
      id: `${product.id}-${Date.now()}`,
      name: details,
      price: getProductTotalPrice(product),
      originalPrice: product.originalPrice,
      image: product.image,
      icon: product.icon || 'fa-box',
      category: product.category,
      quantity: 1,
    });

    showToast(`Added to Cart: ${product.name}`);
  };

  if (!mounted) return null;

  return (
    <section className={`tab-screen ${activeTab === 'store' ? 'active' : ''}`} id="tab-store">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="store-toast-alert animate-pop">
          <i className="fa-solid fa-circle-check"></i>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TOP CLEAN WHITE HEADER: 7 BUTTONS + SEARCH BAR + LOCATION ALL IN A SINGLE ROW */}
      <div className="store-top-bar-clean">
        <div className="store-top-bar-content">
          <div className="store-single-row-header">
            {/* Left: All 7 Buttons */}
            <div className="sart-super-hub-nav single-row-nav">
              {[
                { id: 'buy_sell', label: 'Buy / Sell Vehicle', icon: 'fa-car-side' },
                { id: 'spare_parts', label: 'Spare Parts & Accessories', icon: 'fa-gears' },
                { id: 'mechanic_service', label: 'Mechanic & Service', icon: 'fa-wrench' },
                { id: 'emergency_sos', label: '24/7 Roadside Assistance', icon: 'fa-truck-medical', badge: 'SOS' },
                { id: 'compare_vehicles', label: 'Compare Vehicles', icon: 'fa-code-compare' },
                { id: 'ev_fuel_stations', label: 'EV & Fuel', icon: 'fa-charging-station' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`super-hub-tab-btn ${activeHubTab === tab.id ? 'active' : ''}`}
                  onClick={() => {
                    handleSelectHubTab(tab.id as StoreHubTab);
                    showToast(`Opened ${tab.label}`);
                  }}
                  title={tab.label}
                >
                  <i className={`fa-solid ${tab.icon} tab-direct-icon`}></i>
                  <span className="tab-main-label">{tab.label}</span>
                  {tab.badge && (
                    <span className="tab-badge-pill badge-alert">{tab.badge}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* MAIN CONTAINER */}
      <div className="store-container">
        {/* TAB 1: BUY / SELL VEHICLE */}
        {activeHubTab === 'buy_sell' && (
          <StoreBuySellHub
            showToast={showToast}
            userLocationCity={userLocationCity}
            setUserLocationCity={handleLocationCityUpdate}
            topVehicleSearch={topVehicleSearch}
            setTopVehicleSearch={setTopVehicleSearch}
            setOnRoadPriceModalVehicle={setOnRoadPriceModalVehicle}
            selectedFuelCity={selectedFuelCity}
            setActiveHubTab={setActiveHubTab}
          />
        )}

        {/* TAB 2: SPARE PARTS & ACCESSORIES */}
        {activeHubTab === 'spare_parts' && (
          <StoreSparesHub
            showToast={showToast}
            setSelectedProductModal={setSelectedProductModal}
            handleAddToCart={handleAddToCart}
            wishlist={wishlist}
            toggleWishlist={toggleWishlist}
            selectedVehicleType={selectedVehicleType}
            selectedBrand={selectedBrand}
            selectedModel={selectedModel}
            selectedYear={selectedYear}
            selectedFuel={selectedFuel}
            setSelectedFuel={setSelectedFuel}
            garageActive={garageActive}
            setShowAddVehicleModal={setShowAddVehicleModal}
            appliedVehicleSearch={appliedVehicleSearch}
            handleVehicleTypeChange={handleVehicleTypeChange}
            availableBrands={availableBrands}
            handleBrandChange={handleBrandChange}
            setSelectedModel={setSelectedModel}
            availableModels={availableModels}
            setSelectedYear={setSelectedYear}
            handleApplyVehicleSearch={handleApplyVehicleSearch}
            search={search}
            setSearch={setSearch}
            onOpenAccessoriesPointModal={() => {
              setAccPointCityFilter(userLocationCity || 'Chennai');
              setShowAccessoriesPointModal(true);
            }}
          />
        )}

        {/* TAB 3: MECHANIC & SERVICE */}
        {activeHubTab === 'mechanic_service' && (
          <StoreServicesHub
            showToast={showToast}
            setSelectedProductModal={setSelectedProductModal}
            handleAddToCart={handleAddToCart}
            selectedVehicleType={selectedVehicleType}
            selectedBrand={selectedBrand}
            selectedModel={selectedModel}
            selectedYear={selectedYear}
            selectedFuel={selectedFuel}
            setSelectedFuel={setSelectedFuel}
            appliedVehicleSearch={appliedVehicleSearch}
            handleVehicleTypeChange={handleVehicleTypeChange}
            availableBrands={availableBrands}
            handleBrandChange={handleBrandChange}
            setSelectedModel={setSelectedModel}
            availableModels={availableModels}
            setSelectedYear={setSelectedYear}
            handleApplyVehicleSearch={handleApplyVehicleSearch}
            userLocationCity={userLocationCity}
            setUserLocationCity={handleLocationCityUpdate}
            selectedEquipment={selectedEquipment}
            getProductTotalPrice={getProductTotalPrice}
          />
        )}

        {/* TAB 4: COMPARE VEHICLES */}
        {activeHubTab === 'compare_vehicles' && (
          <StoreCompareHub
            showToast={showToast}
            userLocationCity={userLocationCity}
            setActiveHubTab={setActiveHubTab}
          />
        )}

        {/* TAB 5: EV & FUEL STATIONS / PORTALS (MATCHING IMAGES 1, 2, 3, 4) */}
        {activeHubTab === 'ev_fuel_stations' && (
          <FuelEnergyPortalsHub
            showToast={showToast}
            selectedFuelCity={selectedFuelCity}
            setSelectedFuelCity={setSelectedFuelCity}
            userLocationCity={userLocationCity}
            setUserLocationCity={handleLocationCityUpdate}
          />
        )}

        {/* TAB 6: FINANCE & INSURANCE */}
        {activeHubTab === 'finance_insurance' && (
          <StoreFinanceHub
            showToast={showToast}
            userLocationCity={userLocationCity}
            setActiveHubTab={setActiveHubTab}
          />
        )}

        {/* TAB 7: 24/7 ROADSIDE SOS */}
        {activeHubTab === 'emergency_sos' && (
          <StoreSosHub showToast={showToast} />
        )}

        {/* 6. TRUST & BRAND BENEFITS (AutoZone / Boodmo style trust badges) */}
        <div className={`store-trust-grid ${activeHubTab === 'compare_vehicles' ? 'cb-compare-trust-theme' : ''}`}>
          <div className="trust-card">
            <div className="trust-icon-box">
              <i className="fa-solid fa-certificate"></i>
            </div>
            <h4>100% Genuine Auto Parts</h4>
            <p>Direct sourcing from authorized OEM &amp; OES global automotive suppliers.</p>
          </div>
          <div className="trust-card">
            <div className="trust-icon-box">
              <i className="fa-solid fa-truck-ramp-box"></i>
            </div>
            <h4>Fast Delivery or Store Pickup</h4>
            <p>Get doorstep delivery or pick up in 15 minutes at 2,400+ verified partner hubs.</p>
          </div>
          <div className="trust-card">
            <div className="trust-icon-box">
              <i className="fa-solid fa-rotate-left"></i>
            </div>
            <h4>Hassle-Free 10-Day Returns</h4>
            <p>Guaranteed compatibility check with zero-question return &amp; instant refund.</p>
          </div>
          <div className="trust-card">
            <div className="trust-icon-box">
              <i className="fa-solid fa-headset"></i>
            </div>
            <h4>24x7 Expert Auto Support</h4>
            <p>Certified automotive engineers ready to assist with part numbers &amp; fitment.</p>
          </div>
        </div>

      </div>

      {/* 7. NEARBY STORE LOCATOR MODAL (Reference AutoZone / Boodmo) */}
      {showStoreLocatorModal && (
        <div className="modal-backdrop-store" onClick={() => setShowStoreLocatorModal(false)}>
          <div
            className="store-locator-modal animate-scale"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header-store">
              <div className="modal-title-wrap">
                <i className="fa-solid fa-shop"></i>
                <div>
                  <h3>Select Nearby Auto Store &amp; Fitment Hub</h3>
                  <p>Choose your preferred store for instant pickup, fitting or doorstep dispatch.</p>
                </div>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setShowStoreLocatorModal(false)}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <div className="modal-body-stores">
              {/* Hub Category Filter Tabs */}
              <div className="modal-hub-filter-tabs">
                {[
                  { id: 'all', label: 'All Locations', icon: 'fa-location-dot' },
                  { id: 'mechanic', label: 'Nearby Mechanics', icon: 'fa-wrench' },
                  { id: 'service_center', label: 'Service Centers', icon: 'fa-building-shield' },
                  { id: 'modification', label: 'Vehicle Modification', icon: 'fa-wand-magic-sparkles' },
                  { id: 'store', label: 'Auto Parts Stores', icon: 'fa-shop' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`hub-filter-tab-btn ${nearbyStoreFilter === tab.id ? 'active' : ''}`}
                    onClick={() => setNearbyStoreFilter(tab.id as any)}
                  >
                    <i className={`fa-solid ${tab.icon}`}></i>
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              <div className="store-list-container">
                {filteredNearbyStores.map((store) => (
                  <div
                    key={store.id}
                    className={`store-item-card ${preferredStore.id === store.id ? 'selected' : ''}`}
                    onClick={() => {
                      setPreferredStore(store);
                      setFulfillmentMode('nearby');
                      setShowStoreLocatorModal(false);
                      showToast(`Selected Store: ${store.name}`);
                    }}
                  >
                    <div className="store-item-header">
                      <div>
                        <div className="store-name-row">
                          <h4 className="store-item-name">{store.name}</h4>
                          <span className={`hub-category-tag tag-${store.hubCategory}`}>
                            {store.hubCategory === 'mechanic' && '🛠️ On-Demand Mechanic'}
                            {store.hubCategory === 'service_center' && '🏢 Authorized Service Center'}
                            {store.hubCategory === 'modification' && '✨ Modification & Tuning Studio'}
                            {store.hubCategory === 'store' && '📦 Auto Spares Hub'}
                          </span>
                        </div>
                        <span className="store-type-badge">{store.type}</span>
                      </div>
                      <div className="store-distance-box">
                        <span className="store-dist">{store.distance}</span>
                        <span className="store-rating">
                          <i className="fa-solid fa-star"></i> {store.rating} ({store.reviews})
                        </span>
                      </div>
                    </div>

                    <p className="store-address-text">
                      <i className="fa-solid fa-location-dot"></i> {store.address}
                    </p>

                    <div className="store-status-row">
                      <span className="open-indicator">
                        <i className="fa-solid fa-clock"></i> {store.openStatus}
                      </span>
                      <span className="stock-count-indicator">
                        <i className="fa-solid fa-boxes-stacked"></i> {store.partsInStock}+ items in stock
                      </span>
                    </div>

                    <div className="store-services-pills">
                      {store.servicesAvailable.map((srv) => (
                        <span key={srv} className="srv-pill">
                          <i className="fa-solid fa-check"></i> {srv}
                        </span>
                      ))}
                    </div>

                    <div className="store-card-footer">
                      <span className="store-phone">
                        <i className="fa-solid fa-phone"></i> {store.phone}
                      </span>
                      <button
                        type="button"
                        className={`btn-select-store ${preferredStore.id === store.id ? 'btn-active' : ''}`}
                      >
                        {preferredStore.id === store.id ? '✓ Selected Store' : 'Select This Store'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD VEHICLE MODAL */}
      {showAddVehicleModal && (
        <div className="store-locator-backdrop animate-pop" onClick={() => setShowAddVehicleModal(false)}>
          <div
            className="store-locator-modal add-vehicle-modal-card animate-scale"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-add-vehicle-title"
          >
            <div className="store-modal-header">
              <div className="modal-header-left">
                <div className="modal-icon-badge">
                  <i className="fa-solid fa-car-side"></i>
                </div>
                <div>
                  <h3 id="modal-add-vehicle-title">Add Your Vehicle</h3>
                  <p>Save your vehicle to get exact compatible spare parts &amp; verified workshop services</p>
                </div>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setShowAddVehicleModal(false)}
                aria-label="Close Modal"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <form className="add-vehicle-modal-form" onSubmit={handleSaveNewVehicle}>
              {/* Vehicle Type */}
              <div className="modal-form-group">
                <label className="modal-form-label">
                  <i className="fa-solid fa-shapes"></i> Vehicle Type
                </label>
                <div className="modal-type-chips">
                  {VEHICLE_TYPES.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`modal-type-btn ${newVehicleType === v.id ? 'active' : ''}`}
                      onClick={() => handleModalVehicleTypeChange(v.id)}
                    >
                      <i className={`fa-solid ${v.icon}`}></i>
                      <span>{v.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Brand and Model Row */}
              <div className="modal-form-row">
                <div className="modal-form-group">
                  <label className="modal-form-label">
                    <i className="fa-solid fa-industry"></i> Brand / Manufacturer
                  </label>
                  <div className="select-wrapper">
                    <select
                      value={newVehicleBrand}
                      onChange={(e) => handleModalBrandChange(e.target.value)}
                      aria-label="Select Brand"
                    >
                      {modalAvailableBrands.map((brand) => (
                        <option key={brand} value={brand}>
                          {brand}
                        </option>
                      ))}
                    </select>
                    <i className="fa-solid fa-chevron-down select-arrow"></i>
                  </div>
                </div>

                <div className="modal-form-group">
                  <label className="modal-form-label">
                    <i className="fa-solid fa-car-rear"></i> Model
                  </label>
                  <div className="select-wrapper">
                    <select
                      value={newVehicleModel}
                      onChange={(e) => setNewVehicleModel(e.target.value)}
                      aria-label="Select Model"
                    >
                      {modalAvailableModels.map((model) => (
                        <option key={model} value={model}>
                          {model}
                        </option>
                      ))}
                    </select>
                    <i className="fa-solid fa-chevron-down select-arrow"></i>
                  </div>
                </div>
              </div>

              {/* Year and Fuel Row */}
              <div className="modal-form-row">
                <div className="modal-form-group">
                  <label className="modal-form-label">
                    <i className="fa-regular fa-calendar"></i> Year
                  </label>
                  <div className="select-wrapper">
                    <select
                      value={newVehicleYear}
                      onChange={(e) => setNewVehicleYear(e.target.value)}
                      aria-label="Select Year"
                    >
                      {YEARS_LIST.map((year) => (
                        <option key={year} value={year}>
                          {year}
                        </option>
                      ))}
                    </select>
                    <i className="fa-solid fa-chevron-down select-arrow"></i>
                  </div>
                </div>

                <div className="modal-form-group">
                  <label className="modal-form-label">
                    <i className="fa-solid fa-gas-pump"></i> Fuel / Engine Type
                  </label>
                  <div className="select-wrapper">
                    <select
                      value={newVehicleFuel}
                      onChange={(e) => setNewVehicleFuel(e.target.value)}
                      aria-label="Select Fuel"
                    >
                      <option value="Petrol">Petrol</option>
                      <option value="Diesel">Diesel</option>
                      <option value="CNG">CNG</option>
                      <option value="Electric">Electric / EV</option>
                      <option value="Hybrid">Hybrid</option>
                    </select>
                    <i className="fa-solid fa-chevron-down select-arrow"></i>
                  </div>
                </div>
              </div>

              {/* Optional Registration Number & Nickname */}
              <div className="modal-form-row">
                <div className="modal-form-group">
                  <label className="modal-form-label">
                    <i className="fa-solid fa-id-card"></i> Vehicle Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={newVehicleReg}
                    onChange={(e) => setNewVehicleReg(e.target.value)}
                    placeholder="e.g. TN 09 BK 2024"
                    className="modal-text-input"
                  />
                </div>

                <div className="modal-form-group">
                  <label className="modal-form-label">
                    <i className="fa-solid fa-tag"></i> Nickname (Optional)
                  </label>
                  <input
                    type="text"
                    value={newVehicleNickname}
                    onChange={(e) => setNewVehicleNickname(e.target.value)}
                    placeholder="e.g. My Weekend Beast"
                    className="modal-text-input"
                  />
                </div>
              </div>

              {/* Modal Actions */}
              <div className="modal-form-actions">
                <button
                  type="button"
                  className="btn-modal-cancel"
                  onClick={() => setShowAddVehicleModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-modal-submit">
                  <i className="fa-solid fa-car-circle-check"></i>
                  <span>Save &amp; View Vehicle Parts</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRODUCT QUICK-VIEW & BOOKING DETAIL MODAL */}
      {selectedProductModal && (
        <div
          className="store-locator-backdrop animate-pop"
          onClick={() => setSelectedProductModal(null)}
        >
          <div
            className="store-locator-modal product-quickview-modal-card animate-scale"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-product-title"
          >
            {/* Modal Header */}
            <div className="store-modal-header">
              <div className="modal-header-left">
                <div className="modal-icon-badge">
                  <i className={`fa-solid ${selectedProductModal.icon || 'fa-box'}`}></i>
                </div>
                <div>
                  <h3 id="modal-product-title">{selectedProductModal.name}</h3>
                  <p>
                    Category: <strong>{selectedProductModal.category}</strong> • Vehicle: <strong>{selectedProductModal.vehicle}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setSelectedProductModal(null)}
                aria-label="Close modal"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            {/* Modal Body */}
            <div className="product-quickview-body">
              {/* Product Media & Core Specs */}
              <div className="quickview-media-grid">
                <div className="quickview-image-box">
                  <img
                    src={selectedProductModal.image}
                    alt={selectedProductModal.name}
                    onError={(e) => {
                      e.currentTarget.src = 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=600&q=80';
                    }}
                  />
                  {selectedProductModal.badge && (
                    <span className="catalog-card-badge">{selectedProductModal.badge}</span>
                  )}
                </div>

                <div className="quickview-summary-box">
                  <div className="quickview-price-banner">
                    <div>
                      <span className="total-label">Total Price:</span>
                      <div className="catalog-price-wrap">
                        <span className="quickview-current-price">
                          {formatPrice(getProductTotalPrice(selectedProductModal))}
                        </span>
                        {selectedProductModal.originalPrice && (
                          <span className="catalog-strike-price">
                            {formatPrice(selectedProductModal.originalPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                    {selectedProductModal.originalPrice && (
                      <span className="discount-tag">
                        Save {Math.round(((selectedProductModal.originalPrice - selectedProductModal.price) / selectedProductModal.originalPrice) * 100)}%
                      </span>
                    )}
                  </div>

                  <p className="quickview-desc">{selectedProductModal.desc}</p>

                  <div className="quickview-meta-badges">
                    {selectedProductModal.warranty && (
                      <span className="warranty-tag">
                        <i className="fa-solid fa-shield-halved"></i> Warranty: {selectedProductModal.warranty}
                      </span>
                    )}
                    {selectedProductModal.duration && (
                      <span className="duration-pill">
                        <i className="fa-regular fa-clock"></i> Duration: {selectedProductModal.duration}
                      </span>
                    )}
                    <span className="pickup-tag">
                      <i className="fa-solid fa-truck-ramp-box"></i> {fulfillmentMode === 'nearby' ? preferredStore.name : 'Doorstep Service / Delivery'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Inclusions List */}
              {(selectedProductModal.includes || []).length > 0 && (
                <div className="quickview-section">
                  <h4 className="quickview-section-title">
                    <i className="fa-solid fa-circle-check"></i> What's Included:
                  </h4>
                  <div className="quickview-inc-grid">
                    {selectedProductModal.includes?.map((inc) => (
                      <div key={inc} className="quickview-inc-item">
                        <i className="fa-solid fa-check"></i>
                        <span>{inc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Equipment & Recommended Add-ons */}
              {(selectedProductModal.equipmentOptions || []).length > 0 && (
                <div className="quickview-section">
                  <h4 className="quickview-section-title">
                    <i className="fa-solid fa-toolbox"></i> Optional Equipment &amp; Add-ons:
                  </h4>
                  <div className="quickview-addons-grid">
                    {selectedProductModal.equipmentOptions?.map((opt) => {
                      const isSelected = (selectedEquipment[selectedProductModal.id] ?? []).includes(opt.name);
                      return (
                        <label key={opt.name} className={`quickview-addon-label ${isSelected ? 'active' : ''}`}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleEquipmentOption(selectedProductModal.id, opt.name)}
                          />
                          <span className="addon-text">{opt.name}</span>
                          <span className="addon-price">+{formatPrice(opt.price)}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Vehicle Compatibility Banner */}
              <div className="quickview-fitment-bar">
                <i className="fa-solid fa-shield-cat"></i>
                <div>
                  <strong>Guaranteed Fitment:</strong> Compatible with {selectedProductModal.compatibleWith || selectedProductModal.vehicle || 'all verified models'}.
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="product-quickview-footer">
              <button
                type="button"
                className={`btn-quickview-wishlist ${wishlist.includes(selectedProductModal.id) ? 'active' : ''}`}
                onClick={() => {
                  toggleWishlist(selectedProductModal.id);
                  showToast(
                    wishlist.includes(selectedProductModal.id)
                      ? `Removed from Wishlist: ${selectedProductModal.name}`
                      : `Added to Wishlist: ${selectedProductModal.name}`
                  );
                }}
              >
                <i className={wishlist.includes(selectedProductModal.id) ? 'fa-solid fa-heart' : 'fa-regular fa-heart'}></i>
                <span>{wishlist.includes(selectedProductModal.id) ? 'In Wishlist' : 'Add to Wishlist'}</span>
              </button>

              <button
                type="button"
                className="btn-quickview-add-cart"
                onClick={() => {
                  handleAddToCart(selectedProductModal);
                  setSelectedProductModal(null);
                }}
              >
                <i className="fa-solid fa-cart-shopping"></i>
                <span>Add To Cart • {formatPrice(getProductTotalPrice(selectedProductModal))}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACCESSORIES POINT NEARBY STORES MODAL */}
      {showAccessoriesPointModal && (
        <div className="modal-backdrop-accessories-point" onClick={() => setShowAccessoriesPointModal(false)}>
          <div className="acc-point-modal-card animate-scale" onClick={(e) => e.stopPropagation()}>
            <div className="acc-point-modal-header">
              <div className="acc-point-title-group">
                <i className="fa-solid fa-building-circle-check"></i>
                <div>
                  <h3>Nearby Authorized Service Centers &amp; Accessories Points</h3>
                  <p>Certified multi-brand car &amp; bike service stations, authorized garages &amp; genuine accessories fitment studios.</p>
                </div>
              </div>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setShowAccessoriesPointModal(false)}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            {/* City Tabs */}
            <div className="acc-point-city-tabs">
              {['Chennai', 'Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad'].map((city) => (
                <button
                  key={city}
                  type="button"
                  className={`acc-city-tab-btn ${accPointCityFilter === city ? 'active' : ''}`}
                  onClick={() => setAccPointCityFilter(city)}
                >
                  📍 {city}
                </button>
              ))}
            </div>

            {/* Stores List */}
            <div className="acc-point-modal-body">
              {ACCESSORIES_POINTS
                .filter(pt => pt.city === accPointCityFilter)
                .map((point) => (
                  <div key={point.id} className="acc-store-card">
                    <div className="acc-store-info">
                      <h4>
                        <span>{point.name}</span>
                        <span className="acc-store-distance">{point.distance}</span>
                      </h4>
                      <p className="acc-store-address">
                        <i className="fa-solid fa-location-dot" style={{ color: '#ef4444', marginRight: '6px' }}></i>
                        {point.address}
                      </p>
                      <div className="acc-store-tags">
                        <span className="acc-store-tag">⭐ {point.rating} ({point.reviewsCount}+ Reviews)</span>
                        <span className="acc-store-tag" style={{ color: '#059669', background: '#d1fae5' }}>● {point.openStatus}</span>
                        {point.specialization.map((spec, i) => (
                          <span key={i} className="acc-store-tag">{spec}</span>
                        ))}
                      </div>
                    </div>

                    <div className="acc-store-actions">
                      <a href={`tel:${point.phone}`} className="btn-acc-store-call">
                        <i className="fa-solid fa-phone"></i>
                        <span>Call Store</span>
                      </a>
                      <button
                        type="button"
                        className="btn-acc-store-visit"
                        onClick={() => {
                          showToast(`Directions to ${point.name} sent to your GPS map!`);
                          setShowAccessoriesPointModal(false);
                        }}
                      >
                        <i className="fa-solid fa-diamond-turn-right"></i>
                        <span>Get Directions</span>
                      </button>
                    </div>
                  </div>
                ))}

              {ACCESSORIES_POINTS.filter(pt => pt.city === accPointCityFilter).length === 0 && (
                <div style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>
                  <i className="fa-solid fa-store-slash" style={{ fontSize: '32px', marginBottom: '8px' }}></i>
                  <p>Expanding verified accessory points in {accPointCityFilter} soon. Direct seller doorstep dispatch is active!</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CarBike360 On-Road Price Breakdown Modal */}
      {onRoadPriceModalVehicle && (
        <Carbike360OnRoadPriceModal
          vehicle={onRoadPriceModalVehicle}
          userLocationCity={userLocationCity}
          onClose={() => setOnRoadPriceModalVehicle(null)}
          showToast={showToast}
        />
      )}
    </section>
  );
}
