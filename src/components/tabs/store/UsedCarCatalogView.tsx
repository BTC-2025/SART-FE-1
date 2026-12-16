'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  UsedCarItem,
  USED_CARS_MOCK_DATA,
  UsedCarsFilterState,
  INITIAL_USED_CARS_FILTER
} from './usedCarsData';
import { USED_BIKES_MOCK_DATA } from './usedBikesData';
import { USED_COMMERCIAL_MOCK_DATA } from './commercialVehiclesData';
import { VehicleCategoryType } from './vehicleBrandsModelsData';
import {
  ALL_BRAND_CAR_CATALOG,
  ALL_BRAND_BIKE_CATALOG,
  ALL_BRAND_TRUCK_CATALOG,
  ALL_BRAND_AUTO_CATALOG,
  ALL_BRAND_BUS_CATALOG,
  ALL_BRAND_TRACTOR_CATALOG,
  ALL_BRAND_VAN_CATALOG,
  FULL_INDIA_VEHICLE_CATALOG
} from './allBrandVehiclesCatalog';
import UsedCarFilterSidebar from './UsedCarFilterSidebar';
import UsedCarGridCard from './UsedCarGridCard';
import VehicleSelectorHeader from './VehicleSelectorHeader';
import VerifiedSellerDetailsModal from './VerifiedSellerDetailsModal';
import './UsedCarsLayout.css';

interface UsedCarCatalogViewProps {
  catalogMode?: 'used' | 'new_explore';
  showToast: (msg: string) => void;
  userLocationCity?: string;
  setUserLocationCity?: (city: string) => void;
  onSelectSellVehicle?: () => void;
  cityCatalogFilter?: string;
  onClearCityCatalogFilter?: () => void;
}

export default function UsedCarCatalogView({
  catalogMode = 'used',
  showToast,
  userLocationCity = 'Chennai',
  setUserLocationCity,
  onSelectSellVehicle,
  cityCatalogFilter = '',
  onClearCityCatalogFilter
}: UsedCarCatalogViewProps) {
  // Primary vehicle category switcher
  const [vehicleType, setVehicleType] = useState<VehicleCategoryType>('All');
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('');

  const [filters, setFilters] = useState<UsedCarsFilterState>(INITIAL_USED_CARS_FILTER);
  const [topSearchKeyword, setTopSearchKeyword] = useState('');
  const [sortBy, setSortBy] = useState<'relevance' | 'price_asc' | 'price_desc' | 'year_desc' | 'km_asc'>('relevance');
  const [currentPage, setCurrentPage] = useState(1);
  const [backendVehicles, setBackendVehicles] = useState<UsedCarItem[] | null>(null);
  const [backendSourceLoaded, setBackendSourceLoaded] = useState(false);
  const ITEMS_PER_PAGE = 8; // 2 columns per row x 4 rows

  // Sync URL /store/Buy&Sell/<Category> and /store/ExploreNewVehicles(?brand=..&type=..)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncCategoryFromUrl = () => {
      const p = decodeURIComponent(window.location.pathname.toLowerCase());
      const params = new URLSearchParams(window.location.search);
      const qType = params.get('type') as VehicleCategoryType | null;
      const qBrand = params.get('brand');

      if (qBrand) {
        setSelectedBrand(qBrand);
      }
      if (qType) {
        setVehicleType(qType);
      } else if (p.includes('explorenew')) {
        if (!qType) setVehicleType('All');
      } else if (p.includes('buy&sell') || p.includes('buyusedcars')) {
        if (p.includes('cars&suvs') || p.includes('/cars')) setVehicleType('Car');
        else if (p.includes('bikes&scooters') || p.includes('/bikes')) setVehicleType('Bike');
        else if (p.includes('commercialvans') || p.includes('/vans')) setVehicleType('Van');
        else if (p.includes('/buses')) setVehicleType('Bus');
        else if (p.includes('trucks&lorries') || p.includes('/trucks')) setVehicleType('Truck');
        else if (p.includes('agritractors') || p.includes('/tractors')) setVehicleType('Tractor');
        else if (p.includes('3-wheelers') || p.includes('/autos')) setVehicleType('Auto');
        else if (p.includes('electricev') || p.includes('/electric')) setVehicleType('Electric');
        else if (p.endsWith('/buy&sell') || p.endsWith('/buyusedcars')) setVehicleType('All');
      }
    };
    syncCategoryFromUrl();
    window.addEventListener('popstate', syncCategoryFromUrl);
    return () => window.removeEventListener('popstate', syncCategoryFromUrl);
  }, []);

  // Fetch all brands, models & vehicles from Backend API (/api/vehicles)
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    Promise.all([
      fetch('/AdminSart/api/product/all', {
        cache: 'no-store',
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      fetch('/AdminSart/api/category/all', {
        cache: 'no-store',
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    ])
      .then(([adminData, catData]) => {
        if (cancelled) return;

        const rawCategories = Array.isArray(catData?.categories)
          ? catData.categories
          : Array.isArray(catData?.data)
            ? catData.data
            : Array.isArray(catData)
              ? catData
              : [];
        const categoryMap = new Map<string, any>();
        rawCategories.forEach((c: any) => {
          if (c?._id) categoryMap.set(String(c._id), c);
        });

        const rawAdminProducts = Array.isArray(adminData?.products)
          ? adminData.products
          : Array.isArray(adminData?.data)
            ? adminData.data
            : [];

        const normalizeVehicleCategory = (p: any): VehicleCategoryType => {
          const catObj =
            typeof p.categoryId === 'object' && p.categoryId !== null
              ? p.categoryId
              : categoryMap.get(String(p.categoryId || ''));
          const raw = [
            p.vehicleType,
            catObj?.vehicleType,
            catObj?.type,
            catObj?.categoryType,
            catObj?.name,
            p.category?.name,
            typeof p.category === 'string' ? p.category : '',
            p.subcategoryId?.name,
            p.specs?.category,
            p.bodyType,
            p.name,
            p.model,
            p.slug,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          if (/bike|scooter|two.?wheeler|motorcycle|splendor|pulsar|raider|ntorq|activa|komaki|classic\s*350/.test(raw)) return 'Bike';
          if (/truck|lorry|tipper|trailer|furio|signa|prima|ultra\s*e|dost|ace\s*gold/.test(raw)) return 'Truck';
          if (/bus|starbus|coach|staff\s*bus/.test(raw)) return 'Bus';
          if (/van|tempo|minivan/.test(raw)) return 'Van';
          if (/tractor|agri/.test(raw)) return 'Tractor';
          if (/auto|3.?wheeler|rickshaw/.test(raw)) return 'Auto';
          return 'Car';
        };

        const mappedAdminItems: UsedCarItem[] = rawAdminProducts
          .map((p: any, idx: number): UsedCarItem => {
            const firstVariant = Array.isArray(p.variants) && p.variants.length > 0 ? p.variants[0] : null;
            const firstSize = Array.isArray(firstVariant?.sizes) && firstVariant.sizes.length > 0 ? firstVariant.sizes[0] : null;
            const rawPrice = Number(
              firstVariant?.price ??
              firstSize?.price ??
              p.price ??
              p.specs?.exShowroomPrice ??
              p.specs?.onRoadPrice ??
              550000
            );
            const priceDisplay =
              rawPrice >= 100000
                ? `₹${(rawPrice / 100000).toFixed(2)} Lakh`
                : `₹${rawPrice.toLocaleString('en-IN')}`;
            const img =
              (Array.isArray(p.image) ? p.image[0] : p.image) ||
              firstVariant?.images?.[0]?.url ||
              '/cars/tata-tiago-white.jpg';
            const vehCat = normalizeVehicleCategory(p);
            return {
              id: p._id || `admin-veh-${idx}`,
              vehicleCategory: vehCat,
              name: `${p.brand ? `${p.brand} ` : ''}${p.name || p.model || 'Vehicle'}`.trim(),
              brand: p.brand || 'SART',
              model: p.name || p.model || 'Vehicle',
              year: Number(p.year) || new Date().getFullYear(),
              variant: firstVariant?.size || firstVariant?.label || p.variant || p.specs?.category || 'Standard',
              price: priceDisplay,
              rawPrice,
              emi: `₹${Math.round(rawPrice / 60).toLocaleString('en-IN')}/m`,
              kms: Number(p.km) || 0,
              kmsDisplay: `${Number(p.km) || 0} km`,
              fuel: (p.fuelType || p.specs?.fuelType || p.fuel || 'Petrol') as UsedCarItem['fuel'],
              transmission: (p.transmission || p.specs?.transmission || p.specs?.gearbox || 'Manual') as UsedCarItem['transmission'],
              rto: 'DL-01',
              rtoState: 'Delhi',
              bodyType: (p.bodyType || p.specs?.bodyType || (vehCat === 'Bike' ? 'Hatchback' : 'SUV')) as UsedCarItem['bodyType'],
              ownership: 'First owner',
              sellerType: 'Enterprise Cars',
              partnerTag: 'Admin Added',
              seats: Number(p.seats) || (vehCat === 'Bike' ? 2 : 5),
              badges: ['Certified', 'Admin Added'],
              location: p.city || userLocationCity || 'Delhi',
              images: [img],
              sellerDetails: {
                name: 'SART Admin',
                phone: '+91 90000 00000',
                type: 'Authorized Hub',
                verified: true,
                rating: 4.9,
                address: p.city || userLocationCity || 'Delhi',
                inspectionScore: '9.5/10',
              },
              isCertified: true,
              isPriceDrop: false,
              isLuxury: false,
            };
          })
          .filter((item: UsedCarItem) =>
            vehicleType === 'All' || item.vehicleCategory === vehicleType
          );

        setBackendVehicles(mappedAdminItems);
        setBackendSourceLoaded(true);
      })
      .catch(() => {
        if (!cancelled) {
          setBackendVehicles([]);
          setBackendSourceLoaded(false);
        }
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [vehicleType, userLocationCity]);

  // Modals state
  const [offerModalCar, setOfferModalCar] = useState<UsedCarItem | null>(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerPhone, setOfferPhone] = useState('');

  const [sellerModalCar, setSellerModalCar] = useState<UsedCarItem | null>(null);

  // Show only Admin-added vehicles from backend API
  const baseVehicles = useMemo(() => {
    return backendVehicles || [];
  }, [backendVehicles]);

  // Filter application
  const filteredVehicles = useMemo(() => {
    return baseVehicles.filter((car) => {
      // 0. Selected Brand & Model from Top Header Selector
      if (selectedBrand) {
        if (!car.brand.toLowerCase().includes(selectedBrand.toLowerCase())) {
          return false;
        }
      }
      if (selectedModel) {
        const m = selectedModel.toLowerCase();
        const matchesModel = car.model.toLowerCase().includes(m) ||
          car.variant.toLowerCase().includes(m) ||
          car.name.toLowerCase().includes(m);
        if (!matchesModel) return false;
      }

      // 1. Recommended
      if (filters.certifiedOnly && !car.isCertified) return false;
      if (filters.priceDropOnly && !car.isPriceDrop) return false;
      if (filters.under5LakhOnly && car.rawPrice > (vehicleType === 'Bike' ? 150000 : 500000)) return false;
      if (filters.luxuryOnly && !car.isLuxury && car.rawPrice < (vehicleType === 'Bike' ? 200000 : 2500000)) return false;

      // 2. Budget slider
      if (car.rawPrice > filters.maxBudget) return false;

      // 3. Budget Tiers
      if (filters.budgetTiers.length > 0) {
        const matchesTier = filters.budgetTiers.some((tier) => {
          if (vehicleType === 'Bike') {
            if (tier === 'under_2l') return car.rawPrice < 50000;
            if (tier === '2l_3l') return car.rawPrice >= 50000 && car.rawPrice <= 100000;
            if (tier === '3l_5l') return car.rawPrice >= 100000 && car.rawPrice <= 150000;
            if (tier === '5l_8l') return car.rawPrice >= 150000 && car.rawPrice <= 200000;
            if (tier === '8l_10l') return car.rawPrice >= 200000 && car.rawPrice <= 300000;
            if (tier === 'above_10l') return car.rawPrice > 300000;
          } else {
            if (tier === 'under_2l') return car.rawPrice < 200000;
            if (tier === '2l_3l') return car.rawPrice >= 200000 && car.rawPrice <= 300000;
            if (tier === '3l_5l') return car.rawPrice >= 300000 && car.rawPrice <= 500000;
            if (tier === '5l_8l') return car.rawPrice >= 500000 && car.rawPrice <= 800000;
            if (tier === '8l_10l') return car.rawPrice >= 800000 && car.rawPrice <= 1000000;
            if (tier === 'above_10l') return car.rawPrice > 1000000;
          }
          return true;
        });
        if (!matchesTier) return false;
      }

      // 4. Brand + Model from Sidebar
      if (
        filters.selectedBrands.length > 0 &&
        !filters.selectedBrands.some(
          (b) =>
            car.brand.toLowerCase().includes(b.toLowerCase()) ||
            b.toLowerCase().includes(car.brand.toLowerCase())
        )
      ) {
        return false;
      }
      if (filters.brandSearchText.trim()) {
        const query = filters.brandSearchText.toLowerCase();
        const text = `${car.brand} ${car.model} ${car.variant} ${car.name}`.toLowerCase();
        if (!text.includes(query)) return false;
      }

      // 5. Model Year
      if (car.year < filters.minYear) return false;

      // 6. Age
      if (filters.carAge.length > 0) {
        const currentYear = 2024;
        const age = currentYear - car.year;
        const matchesAge = filters.carAge.some((a) => {
          if (a === '<1yr') return age <= 1;
          if (a === '<3yr') return age <= 3;
          if (a === '<5yr') return age <= 5;
          return true;
        });
        if (!matchesAge) return false;
      }

      // 7. Fuel Type
      if (filters.fuelTypes.length > 0 && !filters.fuelTypes.includes(car.fuel)) {
        return false;
      }

      // 8. Transmission
      if (filters.transmissions.length > 0 && !filters.transmissions.includes(car.transmission)) {
        return false;
      }

      // 9. Kilometer Driven
      if (car.kms > filters.maxKms) return false;

      // 10. Ownership
      if (filters.ownerships.length > 0 && !filters.ownerships.includes(car.ownership)) {
        return false;
      }

      // 11. Body Type
      if (filters.bodyTypes.length > 0 && !filters.bodyTypes.includes(car.bodyType)) {
        return false;
      }

      // 12. Seller Type
      if (filters.sellerType && !filters.sellerType.startsWith('All')) {
        const wantPrefix = filters.sellerType.split(' ')[0].toLowerCase();
        if (!car.sellerType.toLowerCase().startsWith(wantPrefix)) {
          return false;
        }
      }

      // 13. Premium Sellers
      if (filters.premiumSellers.length > 0) {
        if (!car.premiumSeller || !filters.premiumSellers.includes(car.premiumSeller)) {
          return false;
        }
      }

      // 14. RTO
      if (
        filters.rtoStates.length > 0 &&
        !filters.rtoStates.some((s) => s.toLowerCase() === car.rtoState.toLowerCase())
      ) {
        return false;
      }

      // 15. Seats (for cars)
      if (vehicleType === 'Car' && filters.seats.length > 0 && !filters.seats.includes(Number(car.seats))) {
        return false;
      }

      // 16. Discount
      if (filters.discounts.length > 0) {
        const disc = car.discountNumber || 0;
        const matchesDisc = filters.discounts.some((d) => {
          if (d === 'upto_20k') return disc > 0 && disc <= 20000;
          if (d === 'upto_50k') return disc > 20000 && disc <= 50000;
          if (d === 'upto_1l') return disc > 50000 && disc <= 100000;
          if (d === 'above_1l') return disc > 100000;
          return true;
        });
        if (!matchesDisc) return false;
      }

      // 17. City in Your City Route Filter (if active)
      if (cityCatalogFilter) {
        const cityNorm = cityCatalogFilter.toLowerCase().replace('delhi ncr', 'delhi');
        if (!car.location.toLowerCase().includes(cityNorm)) return false;
      }

      // 18. Top keyword search
      if (topSearchKeyword.trim()) {
        const q = topSearchKeyword.toLowerCase();
        const fullStr = `${car.name} ${car.brand} ${car.model} ${car.variant} ${car.location} ${car.rto}`.toLowerCase();
        if (!fullStr.includes(q)) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price_asc') return a.rawPrice - b.rawPrice;
      if (sortBy === 'price_desc') return b.rawPrice - a.rawPrice;
      if (sortBy === 'year_desc') return b.year - a.year;
      if (sortBy === 'km_asc') return a.kms - b.kms;
      return 0; // relevance
    });
  }, [baseVehicles, selectedBrand, selectedModel, filters, topSearchKeyword, sortBy, vehicleType, cityCatalogFilter]);

  const handleResetFilters = () => {
    setFilters(INITIAL_USED_CARS_FILTER);
    setTopSearchKeyword('');
    setSelectedBrand('');
    setSelectedModel('');
    setSortBy('relevance');
    showToast('Reset all filters to default');
    setCurrentPage(1);
  };

  // Reset to page 1 whenever filters, brand, model or sort changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedBrand, selectedModel, filters, topSearchKeyword, sortBy, vehicleType]);

  // Paginated items (2 rows of 3 items = 6 items per page)
  const totalPages = Math.ceil(filteredVehicles.length / ITEMS_PER_PAGE);
  const paginatedVehicles = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredVehicles.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredVehicles, currentPage]);

  const handleOpenOfferModal = (car: UsedCarItem) => {
    setOfferModalCar(car);
    setOfferPrice('');
    setOfferPhone('');
  };

  const handleCloseOfferModal = () => {
    setOfferModalCar(null);
  };

  const handleSubmitOffer = () => {
    if (!offerPrice) {
      showToast('Please enter your offer price in Rupees');
      return;
    }
    if (!offerPhone) {
      showToast('Please enter your 10-digit mobile number');
      return;
    }
    showToast(`Offer of ₹${offerPrice} submitted for ${offerModalCar?.name}! Seller will contact ${offerPhone}`);
    handleCloseOfferModal();
  };

  const handleOpenSellerModal = (car: UsedCarItem) => {
    const rawCat = String((car as any).vehicleCategory || (car as any).category || 'cars-suvs').toLowerCase();
    let folder = 'explore-new-cars-suvs';
    if (rawCat.includes('bus')) folder = 'explore-new-buses';
    else if (rawCat.includes('truck') || rawCat.includes('lorr')) folder = 'explore-new-trucks';
    else if (rawCat.includes('bike') || rawCat.includes('scooter')) folder = 'explore-new-bikes';
    const slug = String(car.name || car.id || 'vehicle')
      .toLowerCase()
      .replace(/\+/g, '-plus-')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const target = `/store/CompareVehicles/${folder}/${slug}`;
    window.history.pushState({}, '', target);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const handleCloseSellerModal = () => {
    setSellerModalCar(null);
  };

  return (
    <div className="used-cars-catalog-wrapper">
      {/* 1. TOP VEHICLE SELECTOR & DROPDOWN BAR: Directly below Store Nav (Image 5) */}
      <VehicleSelectorHeader
        selectedVehicleType={vehicleType}
        onVehicleTypeChange={(t) => {
          setVehicleType(t);
          setSelectedBrand('');
          setSelectedModel('');
          setTopSearchKeyword('');
          setFilters({
            ...INITIAL_USED_CARS_FILTER,
            maxBudget: t === 'Bike' ? 500000 : 50000000,
            maxKms: t === 'Bike' ? 60000 : 260000
          });
        }}
        selectedBrand={selectedBrand}
        onBrandChange={(b) => setSelectedBrand(b)}
        selectedModel={selectedModel}
        onModelChange={(m) => setSelectedModel(m)}
        showToast={showToast}
        onOpenSellVehicle={onSelectSellVehicle || (() => {})}
        userCity={userLocationCity}
        baseRouteMode={catalogMode === 'new_explore' ? 'explore_new' : 'buy_sell'}
      />

      {/* 2. CATALOG HEADER STRIP */}
      <div className="catalog-top-header-strip">
        <div className="catalog-top-title-group">
          <h2>
            {catalogMode === 'new_explore'
              ? vehicleType === 'Truck'
                ? `Explore New Commercial Trucks & Lorries in ${userLocationCity}`
                : vehicleType === 'Auto'
                ? `Explore New 3-Wheelers & Auto Rickshaws in ${userLocationCity}`
                : vehicleType === 'Bus'
                ? `Explore New Buses & Tourist Coaches in ${userLocationCity}`
                : vehicleType === 'Tractor'
                ? `Explore New Agri Tractors & Equipment in ${userLocationCity}`
                : vehicleType === 'Van'
                ? `Explore New Commercial Delivery Vans in ${userLocationCity}`
                : vehicleType === 'Bike'
                ? `Explore New Bikes & Scooters in ${userLocationCity}`
                : vehicleType === 'Electric'
                ? `Explore New 100% Electric Vehicles (EV) in ${userLocationCity}`
                : vehicleType === 'Car'
                ? `Explore New Cars & SUVs in ${userLocationCity}`
                : `Explore All New Vehicles in ${userLocationCity}`
              : vehicleType === 'Truck'
              ? `Certified Commercial Trucks & Lorries for Sale in ${userLocationCity}`
              : vehicleType === 'Auto'
              ? `Certified 3-Wheelers & Auto Rickshaws in ${userLocationCity}`
              : vehicleType === 'Bus'
              ? `Certified Buses & Passenger Vans in ${userLocationCity}`
              : vehicleType === 'Tractor'
              ? `Certified Agri Tractors & Heavy Equipment in ${userLocationCity}`
              : vehicleType === 'Van'
              ? `Certified Commercial Delivery Vans in ${userLocationCity}`
              : vehicleType === 'Bike'
              ? `Certified Used Bikes & Scooters for Sale in ${userLocationCity}`
              : vehicleType === 'Electric'
              ? `100% Certified Electric Vehicles (EV) in ${userLocationCity}`
              : vehicleType === 'All'
              ? `All Certified Commercial & Passenger Vehicles in ${userLocationCity}`
              : `Certified Used Cars for Sale in ${userLocationCity}`}
            {selectedBrand && <span> • {selectedBrand} {selectedModel}</span>}
          </h2>
          <span className="catalog-cars-count-badge">
            {filteredVehicles.length} of {baseVehicles.length} Vehicles Available {backendSourceLoaded ? '• Live Backend Catalog' : ''}
          </span>
        </div>

        <div className="catalog-top-actions">
          {/* Quick search input */}
          <div className="catalog-top-search-bar">
            <i className="fa-solid fa-magnifying-glass"></i>
            <input
              type="text"
              placeholder="Search vehicle model, brand or location..."
              value={topSearchKeyword}
              onChange={(e) => setTopSearchKeyword(e.target.value)}
            />
            {topSearchKeyword && (
              <button
                type="button"
                className="clear-search-btn"
                onClick={() => setTopSearchKeyword('')}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            )}
          </div>

          {/* Sort By Dropdown */}
          <div className="catalog-sort-wrap">
            <label>Sort by:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="catalog-sort-select"
            >
              <option value="relevance">Relevance / Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="year_desc">Year: Newest First</option>
              <option value="km_asc">Kilometers: Lowest First</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. ACTIVE FILTER CHIPS (IF ANY ACTIVE) */}
      {(selectedBrand ||
        selectedModel ||
        cityCatalogFilter ||
        filters.selectedBrands.length > 0 ||
        filters.fuelTypes.length > 0 ||
        filters.transmissions.length > 0 ||
        filters.minYear > 2000 ||
        topSearchKeyword) && (
        <div className="active-filters-chips-strip animate-fade-in">
          <span className="active-filters-label">Active Filters:</span>
          {cityCatalogFilter && (
            <span className="active-chip brand-chip">
              City: {cityCatalogFilter} <i className="fa-solid fa-xmark" onClick={() => onClearCityCatalogFilter?.()}></i>
            </span>
          )}
          {selectedBrand && (
            <span className="active-chip brand-chip">
              Brand: {selectedBrand} <i className="fa-solid fa-xmark" onClick={() => setSelectedBrand('')}></i>
            </span>
          )}
          {selectedModel && (
            <span className="active-chip model-chip">
              Model: {selectedModel} <i className="fa-solid fa-xmark" onClick={() => setSelectedModel('')}></i>
            </span>
          )}

          {filters.selectedBrands.map(b => (
            <span key={b} className="active-chip">
              {b} <i className="fa-solid fa-xmark" onClick={() => setFilters(p => ({ ...p, selectedBrands: p.selectedBrands.filter(x => x !== b) }))}></i>
            </span>
          ))}
          {filters.fuelTypes.map(f => (
            <span key={f} className="active-chip">
              {f} <i className="fa-solid fa-xmark" onClick={() => setFilters(p => ({ ...p, fuelTypes: p.fuelTypes.filter(x => x !== f) }))}></i>
            </span>
          ))}
          {topSearchKeyword && (
            <span className="active-chip">
              &quot;{topSearchKeyword}&quot; <i className="fa-solid fa-xmark" onClick={() => setTopSearchKeyword('')}></i>
            </span>
          )}
          <button
            type="button"
            className="clear-all-chips-link"
            onClick={handleResetFilters}
          >
            Clear All
          </button>
        </div>
      )}

      {/* 4. TWO-COLUMN MAIN LAYOUT: LEFT SIDEBAR + RIGHT GRID */}
      <div className="used-cars-split-container">
        {/* LEFT COLUMN: Filter Sidebar matching Image 1 */}
        <div className="catalog-sidebar-column">
          <UsedCarFilterSidebar
            filters={filters}
            setFilters={setFilters}
            totalCount={filteredVehicles.length}
            onResetFilters={handleResetFilters}
            vehicleType={vehicleType}
          />
        </div>

        {/* RIGHT COLUMN: Used Car/Bike Cards Grid matching Image 2 */}
        <div className="catalog-grid-column">
          {filteredVehicles.length > 0 ? (
            <>
              <div className="used-cars-cards-grid">
                {paginatedVehicles.map((car) => (
                  <UsedCarGridCard
                    key={car.id}
                    car={car}
                    catalogMode={catalogMode}
                    onMakeOffer={handleOpenOfferModal}
                    onViewSellerDetails={handleOpenSellerModal}
                    showToast={showToast}
                  />
                ))}
              </div>

              {/* Dynamic Pagination Controls: max 10 visible page numbers (< 1..10 >) */}
              {totalPages > 1 && (() => {
                const maxVisible = 10;
                const startPage = Math.max(
                  1,
                  Math.min(currentPage - Math.floor(maxVisible / 2), totalPages - maxVisible + 1)
                );
                const endPage = Math.min(totalPages, startPage + maxVisible - 1);
                const visiblePages = Array.from(
                  { length: endPage - startPage + 1 },
                  (_, i) => startPage + i
                );

                return (
                  <div className="used-cars-pagination-wrap">
                    <button
                      type="button"
                      className="pagination-btn pagination-arrow"
                      onClick={() => {
                        setCurrentPage((prev) => Math.max(1, prev - 1));
                        document.querySelector('.catalog-grid-column')?.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      disabled={currentPage === 1}
                      title="Previous Page"
                    >
                      <i className="fa-solid fa-chevron-left"></i>
                    </button>

                    {visiblePages.map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        className={`pagination-btn ${currentPage === pageNum ? 'active' : ''}`}
                        onClick={() => {
                          setCurrentPage(pageNum);
                          document.querySelector('.catalog-grid-column')?.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      >
                        {pageNum}
                      </button>
                    ))}

                    <button
                      type="button"
                      className="pagination-btn pagination-arrow"
                      onClick={() => {
                        setCurrentPage((prev) => Math.min(totalPages, prev + 1));
                        document.querySelector('.catalog-grid-column')?.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      disabled={currentPage === totalPages}
                      title="Next Page"
                    >
                      <i className="fa-solid fa-chevron-right"></i>
                    </button>
                  </div>
                );
              })()}
            </>
          ) : (
            <div className="used-cars-empty-state animate-fade-in">
              <div className="empty-state-icon">
                <i className={`fa-solid ${vehicleType === 'Bike' ? 'fa-motorcycle' : 'fa-car-side'}`}></i>
              </div>
              <h3>No matching {vehicleType === 'Bike' ? 'bikes' : vehicleType === 'Truck' ? 'trucks' : vehicleType === 'Van' ? 'commercial vans' : vehicleType === 'Bus' ? 'buses' : vehicleType === 'Tractor' ? 'tractors' : vehicleType === 'Auto' ? '3-wheelers' : 'vehicles'} found</h3>
              <p>We couldn&apos;t find any {vehicleType.toLowerCase()} matching your selected brand, model, or filter criteria.</p>
              <button
                type="button"
                className="btn-empty-reset"
                onClick={handleResetFilters}
              >
                <i className="fa-solid fa-arrow-rotate-left"></i>
                <span>Reset All Filters</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* MODAL 1: MAKE AN OFFER */}
      {offerModalCar && (
        <div className="used-car-modal-overlay" onClick={handleCloseOfferModal}>
          <div className="used-car-modal-card animate-scale" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-header-title">
                <i className="fa-solid fa-handshake"></i>
                <span>Make an Offer for {offerModalCar.name}</span>
              </div>
              <button type="button" className="modal-close-btn" onClick={handleCloseOfferModal}>
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>

            <div className="modal-car-summary">
              <img src={offerModalCar.images[0]} alt={offerModalCar.name} className="modal-car-thumb" />
              <div>
                <h4>{offerModalCar.name} - {offerModalCar.variant}</h4>
                <div className="modal-listed-price">Listed Price: <strong>{offerModalCar.price}</strong></div>
                <div className="modal-car-meta">{offerModalCar.kmsDisplay} • {offerModalCar.fuel} • {offerModalCar.location}</div>
              </div>
            </div>

            <div className="modal-form-body">
              <div className="modal-input-field">
                <label>Your Expected Offer Price (₹)</label>
                <input
                  type="number"
                  placeholder="e.g. 450000"
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="modal-input-field">
                <label>Your 10-Digit Mobile Number</label>
                <input
                  type="tel"
                  placeholder="Enter mobile number"
                  value={offerPhone}
                  onChange={(e) => setOfferPhone(e.target.value)}
                />
              </div>

              <div className="modal-notice">
                <i className="fa-solid fa-shield-halved"></i>
                <span>Your offer will be directly communicated to the verified seller. No spam guaranteed.</span>
              </div>
            </div>

            <div className="modal-actions-row">
              <button type="button" className="modal-btn-cancel" onClick={handleCloseOfferModal}>
                Cancel
              </button>
              <button type="button" className="modal-btn-submit" onClick={handleSubmitOffer}>
                <i className="fa-solid fa-paper-plane"></i>
                <span>Submit My Offer</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: VERIFIED SELLER & 6-ANGLE VEHICLE DETAILS */}
      <VerifiedSellerDetailsModal
        car={sellerModalCar}
        onClose={handleCloseSellerModal}
        showToast={showToast}
      />
    </div>
  );
}
