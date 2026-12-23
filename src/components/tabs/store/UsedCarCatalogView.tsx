'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  UsedCarItem,
  UsedCarsFilterState,
  INITIAL_USED_CARS_FILTER
} from './usedCarsData';
import { VehicleCategoryType } from './vehicleBrandsModelsData';
import { loadCatalogVehicles } from '@/services/vehicleCatalogApi';
import UsedCarFilterSidebar from './UsedCarFilterSidebar';
import UsedCarGridCard from './UsedCarGridCard';
import VehicleSelectorHeader from './VehicleSelectorHeader';
import VerifiedSellerDetailsModal from './VerifiedSellerDetailsModal';
import './UsedCarsLayout.css';

interface UsedCarCatalogViewProps {
  catalogMode?: 'all' | 'used' | 'new_explore';
  showToast: (msg: string) => void;
  userLocationCity?: string;
  setUserLocationCity?: (city: string) => void;
  onSelectSellVehicle?: () => void;
  cityCatalogFilter?: string;
  onClearCityCatalogFilter?: () => void;
}

export default function UsedCarCatalogView({
  catalogMode = 'all',
  showToast,
  userLocationCity = 'Chennai',
  setUserLocationCity,
  onSelectSellVehicle,
  cityCatalogFilter = '',
  onClearCityCatalogFilter
}: UsedCarCatalogViewProps) {
  const router = useRouter();
  // Primary vehicle category switcher
  const [vehicleType, setVehicleType] = useState<VehicleCategoryType>('All');
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('');

  const [filters, setFilters] = useState<UsedCarsFilterState>(INITIAL_USED_CARS_FILTER);
  const [topSearchKeyword, setTopSearchKeyword] = useState('');
  const [sortBy, setSortBy] = useState<'relevance' | 'price_asc' | 'price_desc' | 'year_desc' | 'km_asc'>('relevance');
  const [currentPage, setCurrentPage] = useState(1);
  const [catalogVehicles, setCatalogVehicles] = useState<UsedCarItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [adminLoaded, setAdminLoaded] = useState(false);
  const [businessLoaded, setBusinessLoaded] = useState(false);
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

  // Load vehicles added by Admin (/AdminSart/api/product/all) and Business
  // (/api/business/vehicles-catalog/products). Loaded once; the vehicle type
  // switcher filters the in-memory list instead of refetching.
  useEffect(() => {
    const controller = new AbortController();
    setCatalogLoading(true);
    Promise.all([
      loadCatalogVehicles(controller.signal),
      fetch('/api/used-vehicles', { signal: controller.signal, cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ])
      .then(([res, approvedUsedRes]) => {
        if (controller.signal.aborted) return;
        try {
          localStorage.removeItem('sart_user_used_vehicles');
        } catch { }
        const approvedApiUsed: UsedCarItem[] = Array.isArray(approvedUsedRes?.data)
          ? approvedUsedRes.data.map((u: any) => ({
              id: u.vehicleId,
              isUserUploaded: true,
              name: u.vehicleName || `${u.brand} ${u.model}`,
              brand: u.brand || 'User Listed',
              model: u.model || '',
              variant: u.modelVariant || 'Verified Used',
              year: 2021,
              kms: Number(u.kilometersTraveled || 0),
              hasKms: true,
              ownership: '1st Owner',
              fuel: 'Petrol',
              transmission: 'Manual',
              bodyType: u.vehicleType === 'Bike' ? 'Hatchback' : 'Hatchback',
              vehicleCategory: u.vehicleType === 'Bike' ? 'Bike' : u.vehicleType === 'Truck' ? 'Truck' : 'Car',
              price: `₹${Number(u.expectedPrice || 0).toLocaleString('en-IN')}`,
              rawPrice: Number(u.expectedPrice || 0),
              location: u.city || 'Chennai',
              rtoState: String(u.plateNumber || 'TN').slice(0, 2),
              sellerType: 'Direct Owner Cars',
              isCertified: true,
              images:
                Array.isArray(u.photoUrls) && u.photoUrls.length > 0
                  ? u.photoUrls
                  : ['https://images.unsplash.com/photo-1549317661-bd82c8377279?auto=format&fit=crop&w=800&q=80'],
              sellerDetails: {
                name: u.ownerName || 'Direct Owner',
                phone: '',
                type: 'User Listing',
                city: u.city || 'Chennai',
              },
            }))
          : [];
        setCatalogVehicles([...approvedApiUsed, ...res.vehicles]);
        setAdminLoaded(res.adminLoaded);
        setBusinessLoaded(res.businessLoaded);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setCatalogLoading(false);
      });
    return () => controller.abort();
  }, []);

  // Modals state
  const [offerModalCar, setOfferModalCar] = useState<UsedCarItem | null>(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerPhone, setOfferPhone] = useState('');

  const [sellerModalCar, setSellerModalCar] = useState<UsedCarItem | null>(null);

  // Filter by catalogMode ('all' = New + Used, 'used' = User-uploaded Used only, 'new_explore' = New only)
  const baseVehicles = useMemo(() => {
    const modeFiltered = catalogVehicles.filter((v) => {
      const isUsedListing = Boolean(
        (v.hasKms && v.kms > 0) ||
        (v.ownership && v.ownership.trim() !== '') ||
        v.sellerType === 'Direct Owner Cars' ||
        (v as any).isUserUploaded
      );
      if (catalogMode === 'used') return isUsedListing;
      if (catalogMode === 'new_explore') return !isUsedListing;
      return true;
    });
    if (vehicleType === 'All') return modeFiltered;
    if (vehicleType === 'Electric') return modeFiltered.filter((v) => v.fuel === 'Electric');
    return modeFiltered.filter((v) => v.vehicleCategory === vehicleType);
  }, [catalogVehicles, catalogMode, vehicleType]);

  // Brand -> models map built from the real listings (drives header dropdowns)
  const brandsModels = useMemo(() => {
    const map: Record<string, { logo: string; models: string[] }> = {};
    baseVehicles.forEach((v) => {
      if (!v.brand) return;
      const entry = (map[v.brand] ||= { logo: '', models: [] });
      if (!entry.logo && v.images[0]) entry.logo = v.images[0];
      if (v.model && !entry.models.includes(v.model)) entry.models.push(v.model);
    });
    return map;
  }, [baseVehicles]);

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

      // 5. Model Year (vehicles without a year are not hidden by the default range)
      if (car.year && car.year < filters.minYear) return false;

      // 6. Age
      if (filters.carAge.length > 0) {
        if (!car.year) return false;
        const currentYear = new Date().getFullYear();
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

      // 15. Seats
      if (filters.seats.length > 0 && !filters.seats.includes(Number(car.seats))) {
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
    const slug = String(car.detailKey || car.model || car.name || car.id || 'vehicle')
      .toLowerCase()
      .replace(/\+/g, '-plus-')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    router.push(`/store/newvehicle/${slug}`);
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
        brandsModels={brandsModels}
        vehicles={baseVehicles}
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
              ? `All New & Used Bikes & Scooters for Sale in ${userLocationCity}`
              : vehicleType === 'Electric'
              ? `100% Certified Electric Vehicles (EV) in ${userLocationCity}`
              : vehicleType === 'All'
              ? `All New & Used Vehicles in ${userLocationCity}`
              : `All New & Used Cars for Sale in ${userLocationCity}`}
            {selectedBrand && <span> • {selectedBrand} {selectedModel}</span>}
          </h2>
          <span className="catalog-cars-count-badge">
            {catalogLoading
              ? 'Loading vehicles…'
              : `${filteredVehicles.length} of ${baseVehicles.length} Vehicles Available${
                  adminLoaded || businessLoaded ? ' • Live Backend Catalog' : ''
                }`}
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
            vehicles={baseVehicles}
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
                    catalogMode={catalogMode === 'new_explore' ? 'new_explore' : 'used'}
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
                <i className={`fa-solid ${catalogLoading ? 'fa-spinner fa-spin' : vehicleType === 'Bike' ? 'fa-motorcycle' : 'fa-car-side'}`}></i>
              </div>
              {catalogLoading ? (
                <h3>Loading vehicles…</h3>
              ) : !adminLoaded && !businessLoaded ? (
                <>
                  <h3>Vehicle catalog is unreachable</h3>
                  <p>We couldn&apos;t reach the Admin or Business vehicle services. Please try again in a moment.</p>
                </>
              ) : baseVehicles.length === 0 ? (
                <>
                  <h3>No vehicles added yet</h3>
                  <p>Vehicles added by Admin and Business partners will appear here.</p>
                </>
              ) : (
                <>
                  <h3>No matching vehicles found</h3>
                  <p>We couldn&apos;t find any vehicle matching your selected brand, model, or filter criteria.</p>
                  <button
                    type="button"
                    className="btn-empty-reset"
                    onClick={handleResetFilters}
                  >
                    <i className="fa-solid fa-arrow-rotate-left"></i>
                    <span>Reset All Filters</span>
                  </button>
                </>
              )}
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
