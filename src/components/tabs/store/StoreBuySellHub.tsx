'use client';

import React, { useState, useEffect } from 'react';
import UsedCarCatalogView from './UsedCarCatalogView';
import SellVehicleView from './SellVehicleView';
import LocationMapPickerModal from './LocationMapPickerModal';
import './LocationMapPickerModal.css';
import {
  NewVehicleInsuranceView,
  PopularBrandsView,
  NewVehicleOffersView
} from './NewVehicleExtrasViews';
import { VehicleShowcaseItem } from '../storeData';
import {
  Carbike360FindNewView,
  Carbike360LatestView,
  Carbike360UpcomingView,
  Carbike360ElectricView,
  Carbike360TrendingView,
  Carbike360UsedCatalogView,
  Carbike360DealershipsView
} from '../CarBike360Views';

interface StoreBuySellHubProps {
  showToast: (msg: string) => void;
  userLocationCity: string;
  setUserLocationCity: (city: string) => void;
  topVehicleSearch: string;
  setTopVehicleSearch: (s: string) => void;
  setOnRoadPriceModalVehicle: (v: VehicleShowcaseItem | null) => void;
  selectedFuelCity: string;
  setActiveHubTab: (tab: any) => void;
}

export default function StoreBuySellHub({
  showToast,
  userLocationCity,
  setUserLocationCity,
  topVehicleSearch,
  setTopVehicleSearch,
  setOnRoadPriceModalVehicle,
  selectedFuelCity,
  setActiveHubTab
}: StoreBuySellHubProps) {
  // CarDekho Buy / Sell view mode: 'buy' vs 'sell'
  const [cardekhoViewMode, setCardekhoViewMode] = useState<'buy' | 'sell'>('buy');
  const [cardekhoSelectedType, setCardekhoSelectedType] = useState<string>('All');
  const [cardekhoCityFilter, setCardekhoCityFilter] = useState<string>('All Cities');

  const [cityCatalogFilter, setCityCatalogFilter] = useState<string>('');
  const [showLocationMapModal, setShowLocationMapModal] = useState<boolean>(false);

  // Synchronize with URLs:
  // /store/BuyUsedCars | /store/UsedCarsInYourCity | /store/SellMyCar | /store/UsedCarValuation | /store/DealershipNearMe
  // /store/ExploreNewVehicles | /store/AllElectricVehicles | /store/PopularVehicles | /store/UpcomingVehicles
  // /store/NewLaunches | /store/VehicleInsurance | /store/PopularBrands | /store/NewVehicleOffers | /store/FindVehicleDealers
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const checkBuySellUrl = () => {
        const p = decodeURIComponent(window.location.pathname.toLowerCase());
        const searchParams = new URLSearchParams(window.location.search);
        const qCity = searchParams.get('city');
        const qBrand = searchParams.get('brand');
        const qType = searchParams.get('type');

        if (qBrand) setCb360SelectedBrands([qBrand]);
        if (qType) setCardekhoSelectedType(qType);

        if (p.includes('dealership') || p.includes('findvehicledealers')) {
          setCardekhoViewMode('buy');
          setCarbike360PageMode('dealerships');
          setCityCatalogFilter('');
        } else if (p.includes('explorenew')) {
          setCardekhoViewMode('buy');
          setCarbike360PageMode('explore_new');
          setCityCatalogFilter('');
        } else if (p.includes('allelectric')) {
          setCardekhoViewMode('buy');
          setCarbike360PageMode('electric');
          setCityCatalogFilter('');
        } else if (p.includes('popularvehicle')) {
          setCardekhoViewMode('buy');
          setCarbike360PageMode('trending');
          setCityCatalogFilter('');
        } else if (p.includes('upcomingvehicle')) {
          setCardekhoViewMode('buy');
          setCarbike360PageMode('upcoming');
          setCityCatalogFilter('');
        } else if (p.includes('newlaunch')) {
          setCardekhoViewMode('buy');
          setCarbike360PageMode('latest');
          setCityCatalogFilter('');
        } else if (p.includes('vehicleinsurance')) {
          setCardekhoViewMode('buy');
          setCarbike360PageMode('insurance');
          setCityCatalogFilter('');
        } else if (p.includes('popularbrand')) {
          setCardekhoViewMode('buy');
          setCarbike360PageMode('brands');
          setCityCatalogFilter('');
        } else if (p.includes('newvehicleoffer')) {
          setCardekhoViewMode('buy');
          setCarbike360PageMode('offers');
          setCityCatalogFilter('');
        } else if (p.includes('sellvehicle') || p.includes('sellmycar') || p.includes('valuation') || p.includes('checkprice')) {
          setCardekhoViewMode('sell');
          setCarbike360PageMode('portal_home');
          setCityCatalogFilter('');
        } else if (p.includes('usedcarsinyourcity')) {
          setCardekhoViewMode('buy');
          setCarbike360PageMode('portal_home');
          if (qCity) {
            setUserLocationCity(qCity);
            setCityCatalogFilter(qCity);
          } else {
            setCityCatalogFilter(userLocationCity || 'Chennai');
          }
        } else {
          setCardekhoViewMode('buy');
          setCarbike360PageMode('portal_home');
          setCityCatalogFilter('');
        }
      };
      checkBuySellUrl();
      window.addEventListener('popstate', checkBuySellUrl);
      return () => window.removeEventListener('popstate', checkBuySellUrl);
    }
  }, [userLocationCity, setUserLocationCity]);

  const handleNavigateToSell = () => {
    setCardekhoViewMode('sell');
    setCarbike360PageMode('portal_home');
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/store/SellMyCar');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
    showToast('Switched to Sell Vehicle Portal');
  };

  const handleNavigateToBuy = () => {
    setCardekhoViewMode('buy');
    setCarbike360PageMode('portal_home');
    setCityCatalogFilter('');
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/store/BuyUsedCars');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
    showToast('Returned to Certified Vehicles Catalog');
  };

  // CarBike360.com page mode
  const [carbike360PageMode, setCarbike360PageMode] = useState<
    | 'portal_home'
    | 'explore_new'
    | 'find_new'
    | 'latest'
    | 'upcoming'
    | 'electric'
    | 'trending'
    | 'used_catalog'
    | 'dealerships'
    | 'insurance'
    | 'brands'
    | 'offers'
  >('portal_home');

  // CarBike360 Left Sidebar Filters
  const [cb360PriceRange, setCb360PriceRange] = useState<string>('all');
  const [cb360SelectedBrands, setCb360SelectedBrands] = useState<string[]>([]);
  const [cb360SelectedBodyTypes, setCb360SelectedBodyTypes] = useState<string[]>([]);
  const [cb360SelectedFuels, setCb360SelectedFuels] = useState<string[]>([]);
  const [cb360SelectedTransmissions, setCb360SelectedTransmissions] = useState<string[]>([]);
  const [cb360SelectedSeating, setCb360SelectedSeating] = useState<string>('all');
  const [cb360SortBy, setCb360SortBy] = useState<'popular' | 'price_low' | 'price_high' | 'rating'>('popular');

  // CarBike360 Upcoming Cars Filter Bar
  const [cb360UpcomingBrand, setCb360UpcomingBrand] = useState<string>('All Brands');
  const [cb360UpcomingBodyType, setCb360UpcomingBodyType] = useState<string>('All Body Types');
  const [cb360UpcomingBudget, setCb360UpcomingBudget] = useState<string>('All Prices');
  const [cb360FaqOpenIndex, setCb360FaqOpenIndex] = useState<number | null>(0);

  return (
    <section className="sart-buysell-main-page">
      {/* 1. SELL VEHICLE VIEW (http://localhost:3005/store/Buy&Sell/SellVehicle) */}
      {cardekhoViewMode === 'sell' ? (
        <SellVehicleView
          onBackToBuy={handleNavigateToBuy}
          showToast={showToast}
          userLocationCity={userLocationCity}
        />
      ) : carbike360PageMode === 'portal_home' || carbike360PageMode === 'explore_new' ? (
        /* 2. OVERVIEW ON /store/Buy&Sell AND /store/ExploreNewVehicles (Identical Clean Store Catalog UI) */
        <UsedCarCatalogView
          catalogMode={
            carbike360PageMode === 'explore_new'
              ? 'new_explore'
              : (typeof window !== 'undefined' && window.location.pathname.toLowerCase().includes('buyusedcars')
                ? 'used'
                : 'all')
          }
          showToast={showToast}
          userLocationCity={userLocationCity}
          setUserLocationCity={setUserLocationCity}
          onSelectSellVehicle={handleNavigateToSell}
          cityCatalogFilter={cityCatalogFilter}
          onClearCityCatalogFilter={() => {
            setCityCatalogFilter('');
            if (typeof window !== 'undefined') {
              window.history.pushState({}, '', '/store/BuyUsedCars');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }
          }}
        />
      ) : (
        /* 3. DEDICATED CARBIKE360 SUB-PAGES */
        <>
          <div className="cb360-quick-status-bar animate-fade-in">
            <button
              type="button"
              className="cb360-top-return-portal-btn"
              onClick={handleNavigateToBuy}
            >
              <i className="fa-solid fa-arrow-left"></i>
              <span>Back to Certified Cars</span>
            </button>
            <div className="cb360-quick-status-right">
              <span className="cb360-active-mode-badge">
                <i className="fa-solid fa-layer-group"></i>
                {carbike360PageMode === 'find_new' ? 'CarBike360 • New Cars in India' :
                  carbike360PageMode === 'latest' ? 'CarBike360 • Latest Cars in India' :
                    carbike360PageMode === 'upcoming' ? 'Upcoming Cars' :
                      carbike360PageMode === 'electric' ? 'CarBike360 • 100% Electric Vehicles' :
                        carbike360PageMode === 'trending' ? 'CarBike360 • Trending Vehicles' :
                          carbike360PageMode === 'insurance' ? 'SART Shield • Vehicle Insurance' :
                            carbike360PageMode === 'brands' ? 'CarBike360 • Popular Brands' :
                              carbike360PageMode === 'offers' ? 'CarBike360 • Active Offers & Discounts' :
                                carbike360PageMode === 'used_catalog' ? 'CarBike360 • Certified Pre-Owned' : 'CarBike360 • Dealerships'}
              </span>
              <div className="cb360-location-control-group">
                <span className="cb360-active-city-note">
                  <i className="fa-solid fa-location-dot"></i> City: <strong>{userLocationCity}</strong>
                </span>
                <button
                  type="button"
                  className="cb360-edit-city-btn"
                  onClick={() => setShowLocationMapModal(true)}
                  title="Edit location on Google Map"
                >
                  <i className="fa-solid fa-pen-to-square"></i>
                  <span>Edit</span>
                </button>
              </div>
            </div>
          </div>

          {carbike360PageMode === 'find_new' && (
            <Carbike360FindNewView
              cardekhoSelectedType={cardekhoSelectedType}
              setCardekhoSelectedType={setCardekhoSelectedType}
              cb360PriceRange={cb360PriceRange}
              setCb360PriceRange={setCb360PriceRange}
              cb360SelectedBrands={cb360SelectedBrands}
              setCb360SelectedBrands={setCb360SelectedBrands}
              cb360SelectedBodyTypes={cb360SelectedBodyTypes}
              setCb360SelectedBodyTypes={setCb360SelectedBodyTypes}
              cb360SelectedFuels={cb360SelectedFuels}
              setCb360SelectedFuels={setCb360SelectedFuels}
              cb360SelectedTransmissions={cb360SelectedTransmissions}
              setCb360SelectedTransmissions={setCb360SelectedTransmissions}
              cb360SelectedSeating={cb360SelectedSeating}
              setCb360SelectedSeating={setCb360SelectedSeating}
              cb360SortBy={cb360SortBy}
              setCb360SortBy={setCb360SortBy}
              userLocationCity={userLocationCity}
              onSelectOnRoadPrice={(v) => setOnRoadPriceModalVehicle(v)}
              onBackToPortal={handleNavigateToBuy}
              showToast={showToast}
            />
          )}

          {carbike360PageMode === 'latest' && (
            <Carbike360LatestView
              userLocationCity={userLocationCity}
              onSelectOnRoadPrice={(v) => setOnRoadPriceModalVehicle(v)}
              onBackToPortal={handleNavigateToBuy}
              showToast={showToast}
              onSelectBrand={(brand) => {
                setCarbike360PageMode('find_new');
                setCb360SelectedBrands([brand]);
                showToast(`Filtered for ${brand} cars`);
              }}
            />
          )}

          {carbike360PageMode === 'upcoming' && (
            <Carbike360UpcomingView
              userLocationCity={userLocationCity}
              cb360UpcomingBrand={cb360UpcomingBrand}
              setCb360UpcomingBrand={setCb360UpcomingBrand}
              cb360UpcomingBodyType={cb360UpcomingBodyType}
              setCb360UpcomingBodyType={setCb360UpcomingBodyType}
              cb360UpcomingBudget={cb360UpcomingBudget}
              setCb360UpcomingBudget={setCb360UpcomingBudget}
              cb360FaqOpenIndex={cb360FaqOpenIndex}
              setCb360FaqOpenIndex={setCb360FaqOpenIndex}
              onBackToPortal={handleNavigateToBuy}
              showToast={showToast}
            />
          )}

          {carbike360PageMode === 'electric' && (
            <Carbike360ElectricView
              userLocationCity={userLocationCity}
              onSelectOnRoadPrice={(v) => setOnRoadPriceModalVehicle(v)}
              onBackToPortal={handleNavigateToBuy}
              showToast={showToast}
            />
          )}

          {carbike360PageMode === 'trending' && (
            <Carbike360TrendingView
              userLocationCity={userLocationCity}
              onSelectOnRoadPrice={(v) => setOnRoadPriceModalVehicle(v)}
              onBackToPortal={handleNavigateToBuy}
              showToast={showToast}
            />
          )}

          {carbike360PageMode === 'used_catalog' && (
            <Carbike360UsedCatalogView
              cardekhoSelectedType={cardekhoSelectedType}
              setCardekhoSelectedType={setCardekhoSelectedType}
              userLocationCity={userLocationCity}
              setUserLocationCity={setUserLocationCity}
              cardekhoCityFilter={cardekhoCityFilter}
              setCardekhoCityFilter={setCardekhoCityFilter}
              onBackToPortal={handleNavigateToBuy}
              showToast={showToast}
            />
          )}

          {carbike360PageMode === 'dealerships' && (
            <Carbike360DealershipsView
              userLocationCity={userLocationCity}
              setUserLocationCity={setUserLocationCity}
              onBackToPortal={handleNavigateToBuy}
              showToast={showToast}
            />
          )}

          {carbike360PageMode === 'insurance' && (
            <NewVehicleInsuranceView
              userLocationCity={userLocationCity}
              onBackToPortal={handleNavigateToBuy}
              showToast={showToast}
            />
          )}

          {carbike360PageMode === 'brands' && (
            <PopularBrandsView
              userLocationCity={userLocationCity}
              onBackToPortal={handleNavigateToBuy}
              showToast={showToast}
              onSelectBrandToExplore={(brandName, category) => {
                setCb360SelectedBrands([brandName]);
                if (category && category !== 'Electric') setCardekhoSelectedType(category);
                if (typeof window !== 'undefined') {
                  window.history.pushState({}, '', `/store/ExploreNewVehicles?brand=${encodeURIComponent(brandName)}`);
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }
              }}
            />
          )}

          {carbike360PageMode === 'offers' && (
            <NewVehicleOffersView
              userLocationCity={userLocationCity}
              onBackToPortal={handleNavigateToBuy}
              showToast={showToast}
            />
          )}
        </>
      )}

      <LocationMapPickerModal
        isOpen={showLocationMapModal}
        currentCity={userLocationCity}
        onClose={() => setShowLocationMapModal(false)}
        onSelectLocation={(city) => {
          setUserLocationCity(city);
          showToast(`Location updated to ${city}`);
        }}
      />
    </section>
  );
}
