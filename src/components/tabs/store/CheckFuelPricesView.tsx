'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import type { FuelKind, FuelPricesPayload } from './fuelTypes';
import FuelOrderDrawer from './FuelOrderDrawer';
import './CheckFuelPricesView.css';

interface CheckFuelPricesViewProps {
  showToast: (msg: string) => void;
  userLocationCity?: string;
  setUserLocationCity?: (city: string) => void;
  onNavigateTab?: (path: string) => void;
}

const BRAND_PILLS = ['All Brands', 'IOCL', 'BPCL', 'HPCL', 'Shell', 'Tata Power', 'Jio-bp', 'Statiq'] as const;

function formatPrice(val: number): string {
  return `₹${Number(val).toFixed(2)}`;
}

function renderDeltaBadge(delta: number) {
  if (!delta || Math.abs(delta) < 0.005) {
    return <span className="fuel-delta-pill flat">Steady</span>;
  }
  const isUp = delta > 0;
  return (
    <span className={`fuel-delta-pill ${isUp ? 'up' : 'down'}`}>
      {isUp ? `+₹${delta.toFixed(2)} ▲` : `-₹${Math.abs(delta).toFixed(2)} ▼`}
    </span>
  );
}

export default function CheckFuelPricesView({
  showToast,
  userLocationCity,
  setUserLocationCity,
  onNavigateTab
}: CheckFuelPricesViewProps) {
  const [selectedState, setSelectedState] = useState<string>('Tamil Nadu');
  const [selectedCity, setSelectedCity] = useState<string>(userLocationCity || 'Vellore');
  const [selectedFuelType, setSelectedFuelType] = useState<FuelKind>('Petrol');

  const [stationSearch, setStationSearch] = useState<string>('');
  const [brandFilter, setBrandFilter] = useState<string>('All Brands');
  const [stationCategory, setStationCategory] = useState<'all' | 'fuel' | 'cng' | 'ev'>('all');

  const [fuelData, setFuelData] = useState<FuelPricesPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [detectingGps, setDetectingGps] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [locationTab, setLocationTab] = useState<'state_cities' | 'popular_cities' | 'all_states'>('state_cities');
  const [locationSearch, setLocationSearch] = useState<string>('');

  const [orderOpen, setOrderOpen] = useState<boolean>(false);
  const [orderInitialFuel, setOrderInitialFuel] = useState<FuelKind>('Petrol');
  const [orderStationName, setOrderStationName] = useState<string | undefined>(undefined);

  const fetchBackendFuelPrices = useCallback(
    async (
      stateName: string,
      cityName: string,
      fuelKind: FuelKind,
      forceRefresh = false,
      coords?: { lat: number; lon: number }
    ) => {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);
      setErrorMsg(null);

      try {
        const params = new URLSearchParams();
        if (stateName) params.set('state', stateName);
        if (cityName) params.set('city', cityName);
        params.set('fuel', fuelKind);
        if (forceRefresh) params.set('refresh', 'true');
        if (coords) {
          params.set('lat', coords.lat.toFixed(4));
          params.set('lon', coords.lon.toFixed(4));
        }

        const res = await fetch(`/api/fuel-prices?${params.toString()}`, { cache: 'no-store' });
        const data: FuelPricesPayload = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || `Failed to load live fuel rates (${res.status})`);
        }

        setFuelData(data);
        setSelectedState(data.selectedState);
        setSelectedCity(data.selectedCity);
        if (setUserLocationCity && data.selectedCity) {
          setUserLocationCity(data.selectedCity);
        }
      } catch (err: any) {
        setErrorMsg(err?.message || 'Unable to load live fuel rates.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [setUserLocationCity]
  );

  useEffect(() => {
    const startCity = userLocationCity && userLocationCity !== 'Chennai' ? userLocationCity : 'Vellore';
    fetchBackendFuelPrices('Tamil Nadu', startCity, 'Petrol', false);
  }, []); // initial mount sync

  const handleStateChange = (newState: string) => {
    setLocationSearch('');
    fetchBackendFuelPrices(newState, '', selectedFuelType, false);
    showToast(`Loading live fuel rates for ${newState}...`);
  };

  const handleCityChange = (newCity: string, overrideState?: string) => {
    const targetState = overrideState ?? selectedState;
    fetchBackendFuelPrices(targetState, newCity, selectedFuelType, false);
    showToast(`Loaded exact live rates for ${newCity}`);
  };

  const handleFuelSelect = (fuel: FuelKind) => {
    setSelectedFuelType(fuel);
    fetchBackendFuelPrices(selectedState, selectedCity, fuel, false);
  };

  const handleAutoDetectGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('Browser geolocation unavailable. Using Vellore live feed.');
      return;
    }

    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        let detectedState = selectedState;
        let detectedCity = selectedCity;

        try {
          const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
            { signal: AbortSignal.timeout(4000) }
          );
          if (geoRes.ok) {
            const geo = await geoRes.json();
            const addr = geo?.address || {};
            detectedState = addr.state || detectedState;
            detectedCity = addr.city || addr.town || addr.state_district || addr.county || detectedCity;
          }
        } catch {
          // Proceed with coordinates for Overpass proximity even if reverse geocode times out
        }

        await fetchBackendFuelPrices(detectedState, detectedCity, selectedFuelType, true, { lat, lon });
        setDetectingGps(false);
        showToast(`GPS synced: ${detectedCity}, ${detectedState} (${lat.toFixed(2)}, ${lon.toFixed(2)})`);
      },
      () => {
        setDetectingGps(false);
        showToast('Location permission declined. Showing verified India live feed.');
      },
      { timeout: 6000 }
    );
  };

  const navigateTo = (path: string) => {
    if (onNavigateTab) {
      onNavigateTab(path);
    } else if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const openOrderModal = (fuelKind: FuelKind = selectedFuelType, stationName?: string) => {
    setOrderInitialFuel(fuelKind);
    setOrderStationName(stationName);
    setOrderOpen(true);
  };

  const filteredStations = useMemo(() => {
    const list = fuelData?.stations || [];
    const q = stationSearch.trim().toLowerCase();

    return list.filter((st) => {
      if (brandFilter !== 'All Brands') {
        const bKey = brandFilter.toLowerCase();
        const hit =
          st.brandKey.toLowerCase().includes(bKey) ||
          st.brand.toLowerCase().includes(bKey) ||
          st.name.toLowerCase().includes(bKey);
        if (!hit) return false;
      }

      if (stationCategory === 'fuel' && st.type === 'ev') return false;
      if (stationCategory === 'cng' && !st.hasCng) return false;
      if (stationCategory === 'ev' && !st.hasEv) return false;

      if (q) {
        const hay = `${st.name} ${st.brand} ${st.address} ${st.locality} ${st.fuels.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [fuelData?.stations, brandFilter, stationCategory, stationSearch]);

  const filteredDirectoryRows = useMemo(() => {
    if (!fuelData) return [];
    const q = locationSearch.trim().toLowerCase();

    if (locationTab === 'state_cities') {
      return fuelData.citiesInState.filter((c) => !q || c.name.toLowerCase().includes(q));
    }
    if (locationTab === 'popular_cities') {
      return fuelData.popularCities.filter(
        (c) => !q || c.name.toLowerCase().includes(q) || c.state.toLowerCase().includes(q)
      );
    }
    return fuelData.states.filter((s) => !q || s.name.toLowerCase().includes(q));
  }, [fuelData, locationTab, locationSearch]);

  const activeUnit =
    selectedFuelType === 'CNG' ? '/KG' : selectedFuelType === 'EV DC' ? '/kWh' : '/L';

  return (
    <div className="energy-hub-wrapper animate-fade-in">
      {/* 1. TOP LIVE HEADER & ACTION BAR */}
      <div className="energy-top-hero">
        <div className="energy-meta-toolbar">
          <div className="energy-meta-badges">
            <span className={`energy-feed-badge ${fuelData?.isOnlineLive ? 'online' : 'benchmark'}`}>
              <span className="energy-pulse-dot"></span>
              {fuelData?.source || 'Live Online Feed + SART Daily Price Engine'}
            </span>
            {fuelData && (
              <span className="energy-date-badge">
                <i className="fa-regular fa-calendar-check"></i>
                {fuelData.liveDateLong} • Revised {fuelData.revisionTime} ({fuelData.syncedAtIST})
              </span>
            )}
          </div>

          <div className="energy-top-actions">
            <button
              type="button"
              className="energy-btn-gps"
              onClick={handleAutoDetectGps}
              disabled={detectingGps}
            >
              <i className={`fa-solid ${detectingGps ? 'fa-spinner fa-spin' : 'fa-crosshairs'}`}></i>
              <span>{detectingGps ? 'Detecting...' : 'Auto-Detect GPS'}</span>
            </button>

            <button
              type="button"
              className="energy-btn-refresh"
              onClick={() => fetchBackendFuelPrices(selectedState, selectedCity, selectedFuelType, true)}
              disabled={loading || refreshing}
            >
              <i className={`fa-solid fa-arrows-rotate ${refreshing ? 'fa-spin' : ''}`}></i>
              <span>{refreshing ? 'Syncing...' : 'Refresh Live Rates'}</span>
            </button>

            <button
              type="button"
              className="energy-btn-buy"
              onClick={() => openOrderModal(selectedFuelType)}
            >
              <i className="fa-solid fa-truck-droplet"></i>
              <span>Buy Fuel &amp; EV</span>
            </button>
          </div>
        </div>

        <h1 className="energy-main-heading">LIVE AUTOMOTIVE ENERGY &amp; PUMP FINDER</h1>
        <p className="energy-sub-heading">
          Daily Fuel Rates &amp; Nearby Fuel &amp; EV Stations — Location-based live directory across{' '}
          {fuelData ? `${fuelData.states.length} states & ${fuelData.allLocationsCount}+ cities in India` : 'India'}
        </p>

        {/* Sub-portal Switch Tabs */}
        <div className="energy-nav-pills">
          <button type="button" className="energy-nav-pill" onClick={() => navigateTo('/store/FuelStations')}>
            <i className="fa-solid fa-gas-pump"></i>
            <span>Fuel Stations</span>
          </button>
          <button type="button" className="energy-nav-pill active">
            <i className="fa-solid fa-chart-line"></i>
            <span>Check Fuel Prices</span>
          </button>
          <button type="button" className="energy-nav-pill" onClick={() => navigateTo('/store/FindEVChargingStations')}>
            <i className="fa-solid fa-bolt"></i>
            <span>Charging Station</span>
          </button>
          <button type="button" className="energy-nav-pill" onClick={() => navigateTo('/store/ServiceCenters')}>
            <i className="fa-solid fa-wrench"></i>
            <span>Service Centers</span>
          </button>
        </div>
      </div>

      {errorMsg && !loading && (
        <div className="energy-error-banner">
          <span>
            <i className="fa-solid fa-triangle-exclamation"></i> {errorMsg}
          </span>
          <button type="button" onClick={() => fetchBackendFuelPrices(selectedState, selectedCity, selectedFuelType, true)}>
            Retry
          </button>
        </div>
      )}

      {/* 2. UNIFIED FILTER RIBBON CARD (State + City + Station Search + Brand Pills) */}
      <div className="energy-filter-card">
        <div className="energy-filter-grid">
          <div className="energy-field-group">
            <label>State</label>
            <div className="energy-select-wrap">
              <i className="fa-solid fa-earth-asia"></i>
              <select
                value={selectedState}
                onChange={(e) => handleStateChange(e.target.value)}
                disabled={!fuelData}
              >
                {(fuelData?.states || []).map((st) => (
                  <option key={st.slug} value={st.name}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="energy-field-group">
            <label>City / District</label>
            <div className="energy-select-wrap">
              <i className="fa-solid fa-location-dot"></i>
              <select
                value={selectedCity}
                onChange={(e) => handleCityChange(e.target.value)}
                disabled={!fuelData}
              >
                {(fuelData?.citiesInState || []).map((city) => (
                  <option key={city.slug} value={city.name}>
                    {city.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="energy-field-group energy-search-col">
            <div>

              {stationSearch && (
                <button type="button" className="clear-x" onClick={() => setStationSearch('')}>
                  <i className="fa-solid fa-xmark"></i>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="energy-brand-ribbon">
          <span className="brand-prefix">
            <i className="fa-solid fa-filter"></i> Brand:
          </span>
          <div className="brand-pills-list">
            {BRAND_PILLS.map((brand) => (
              <button
                key={brand}
                type="button"
                className={`brand-pill ${brandFilter === brand ? 'active' : ''}`}
                onClick={() => setBrandFilter(brand)}
              >
                {brand}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Loading state */}
      {loading && !fuelData && (
        <div className="energy-loading-box">
          <i className="fa-solid fa-spinner fa-spin"></i>
          <span>Syncing live Indian OMC rates &amp; verified stations...</span>
        </div>
      )}

      {fuelData && (
        <>
          {/* 3. FOUR LIVE RATE KPI CARDS */}
          <div className="energy-kpi-grid">
            <div
              className={`energy-kpi-card petrol ${selectedFuelType === 'Petrol' ? 'active' : ''}`}
              onClick={() => handleFuelSelect('Petrol')}
            >
              <div className="kpi-head">
                <span className="kpi-title-dot petrol"><i className="fa-solid fa-gas-pump"></i></span>
                <span className="kpi-label">Petrol - {fuelData.selectedCity} Today</span>
              </div>
              <div className="kpi-price-row">
                <div className="kpi-price">
                  {formatPrice(fuelData.currentPrices.petrol)} <span>/ Litre</span>
                </div>
                {renderDeltaBadge(fuelData.currentPrices.petrolChange)}
              </div>
              <div className="kpi-foot">
                <i className="fa-regular fa-clock"></i> Today 06:00 AM —{' '}
                {Math.abs(fuelData.currentPrices.petrolChange) < 0.005 ? 'Steady' : 'Daily Revision'}
              </div>
            </div>

            <div
              className={`energy-kpi-card diesel ${selectedFuelType === 'Diesel' ? 'active' : ''}`}
              onClick={() => handleFuelSelect('Diesel')}
            >
              <div className="kpi-head">
                <span className="kpi-title-dot diesel"><i className="fa-solid fa-oil-can"></i></span>
                <span className="kpi-label">Diesel - {fuelData.selectedCity} Today</span>
              </div>
              <div className="kpi-price-row">
                <div className="kpi-price">
                  {formatPrice(fuelData.currentPrices.diesel)} <span>/ Litre</span>
                </div>
                {renderDeltaBadge(fuelData.currentPrices.dieselChange)}
              </div>
              <div className="kpi-foot">
                <i className="fa-regular fa-clock"></i> Today 06:00 AM —{' '}
                {Math.abs(fuelData.currentPrices.dieselChange) < 0.005 ? 'Steady' : 'Daily Revision'}
              </div>
            </div>

            <div
              className={`energy-kpi-card cng ${selectedFuelType === 'CNG' ? 'active' : ''}`}
              onClick={() => handleFuelSelect('CNG')}
            >
              <div className="kpi-head">
                <span className="kpi-title-dot cng"><i className="fa-solid fa-fire-flame-simple"></i></span>
                <span className="kpi-label">Auto CNG - {fuelData.selectedCity} Today</span>
              </div>
              <div className="kpi-price-row">
                <div className="kpi-price">
                  {formatPrice(fuelData.currentPrices.cng)} <span>/ Kg</span>
                </div>
                {renderDeltaBadge(fuelData.currentPrices.cngChange)}
              </div>
              <div className="kpi-foot">
                <i className="fa-solid fa-leaf"></i> Today 06:00 AM — Eco Clean
              </div>
            </div>

            <div
              className={`energy-kpi-card ev ${selectedFuelType === 'EV DC' ? 'active' : ''}`}
              onClick={() => handleFuelSelect('EV DC')}
            >
              <div className="kpi-head">
                <span className="kpi-title-dot ev"><i className="fa-solid fa-bolt"></i></span>
                <span className="kpi-label">EV DC Fast Rate</span>
              </div>
              <div className="kpi-price-row">
                <div className="kpi-price">
                  {formatPrice(fuelData.currentPrices.ev)} <span>/ kWh</span>
                </div>
                <span className="fuel-delta-pill ev-sub">Subsidized</span>
              </div>
              <div className="kpi-foot">
                <i className="fa-solid fa-plug-circle-bolt"></i> 60kW - 150kW Ultra Fast
              </div>
            </div>
          </div>

          {/* 4. MIDDLE ANALYTICS GRID: TREND CARD + 7-DAY HISTORY TABLE */}
          <div className="energy-two-col-grid">
            <div className="energy-panel-card">
              <div className="panel-card-head">
                <h3>{fuelData.trend.title}</h3>
                <span className="panel-source-pill">Source: {fuelData.source}</span>
              </div>
              <div className="energy-trend-rows">
                <div className="trend-item-row">
                  <span>{fuelData.trend.startDateLabel}</span>
                  <strong>{formatPrice(fuelData.trend.startPrice)} {fuelData.trend.unit}</strong>
                </div>
                <div className="trend-item-row">
                  <span>{fuelData.trend.endDateLabel} (Today)</span>
                  <strong>{formatPrice(fuelData.trend.endPrice)} {fuelData.trend.unit}</strong>
                </div>
                <div className="trend-item-row">
                  <span>Highest Rate in {fuelData.trend.monthName}</span>
                  <strong className="high-text">{formatPrice(fuelData.trend.highestPrice)} {fuelData.trend.unit}</strong>
                </div>
                <div className="trend-item-row">
                  <span>Lowest Rate in {fuelData.trend.monthName}</span>
                  <strong className="low-text">{formatPrice(fuelData.trend.lowestPrice)} {fuelData.trend.unit}</strong>
                </div>
              </div>
            </div>

            <div className="energy-panel-card">
              <div className="panel-card-head">
                <h3>Last 7 Days Fuel Prices in {fuelData.selectedCity}</h3>
                <div className="energy-mini-tabs">
                  {(['Petrol', 'Diesel', 'CNG', 'EV DC'] as const).map((fuel) => (
                    <button
                      key={fuel}
                      type="button"
                      className={selectedFuelType === fuel ? 'active' : ''}
                      onClick={() => handleFuelSelect(fuel)}
                    >
                      {fuel}
                    </button>
                  ))}
                </div>
              </div>
              <div className="energy-table-scroll">
                <table className="energy-data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Price (cost{activeUnit})</th>
                      <th>Daily Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fuelData.last7Days.map((row, idx) => (
                      <tr key={row.isoDate} className={idx === 0 ? 'today-row' : ''}>
                        <td>
                          {row.date}
                          {idx === 0 && <span className="today-tag">Today</span>}
                        </td>
                        <td className="num-bold">{formatPrice(row.price)}</td>
                        <td>{renderDeltaBadge(row.change)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* 5. BOTTOM DIRECTORY GRID: VERIFIED STATIONS + ALL LOCATIONS TABLE */}
          <div className="energy-two-col-grid bottom-split">
            {/* Left: Verified Fuel & EV Stations Near Selected City */}
            <div className="energy-panel-card">
              <div className="panel-card-head">
                <div>
                  <h3>
                    Verified Fuel &amp; EV Stations Near {fuelData.selectedCity} ({filteredStations.length} Stations Located)
                  </h3>
                  {fuelData.stationsLiveCount > 0 && (
                    <span className="live-osm-hint">
                      Includes {fuelData.stationsLiveCount} live OpenStreetMap stations
                    </span>
                  )}
                </div>
              </div>

              <div className="station-filter-chips">
                {[
                  { id: 'all', label: 'All Stations' },
                  { id: 'fuel', label: 'Petrol & Diesel' },
                  { id: 'cng', label: 'CNG Available' },
                  { id: 'ev', label: 'EV Fast Charging' }
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={stationCategory === cat.id ? 'active' : ''}
                    onClick={() => setStationCategory(cat.id as any)}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {filteredStations.length === 0 ? (
                <div className="station-empty-state">
                  No stations matched your brand or search filter in {fuelData.selectedCity}.{' '}
                  <button type="button" onClick={() => { setBrandFilter('All Brands'); setStationCategory('all'); setStationSearch(''); }}>
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="verified-stations-grid">
                  {filteredStations.map((st) => (
                    <div key={st.id} className="verified-station-card">
                      <div className="station-card-top">
                        <strong>{st.name}</strong>
                        <span className="station-dist-badge">{st.distance}</span>
                      </div>
                      <div className="station-addr">{st.address}</div>
                      <div className="station-rates-line">
                        {st.type === 'ev'
                          ? `${st.chargerSpec || 'CCS2 DC 60kW'}, ₹${fuelData.currentPrices.ev.toFixed(2)}/kWh`
                          : `Petrol ₹${fuelData.currentPrices.petrol.toFixed(2)}, Diesel ₹${fuelData.currentPrices.diesel.toFixed(2)}${st.hasCng ? `, CNG ₹${fuelData.currentPrices.cng.toFixed(2)}` : ''}`}
                      </div>
                      <div className="station-card-foot">
                        <span className="station-open-status">
                          <span className="green-dot"></span> {st.slotsAvailable || st.status}
                        </span>
                        <div className="station-actions-row">
                          <a
                            className="station-btn-nav"
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(st.lat && st.lon ? `${st.lat},${st.lon}` : `${st.name} ${st.city}`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <i className="fa-solid fa-location-arrow"></i> Navigate
                          </a>
                          <button
                            type="button"
                            className="station-btn-book"
                            onClick={() => openOrderModal(st.hasEv && st.type === 'ev' ? 'EV DC' : 'Petrol', st.name)}
                          >
                            <i className="fa-regular fa-calendar-check"></i> {st.hasEv && st.type === 'ev' ? 'Book Slot' : 'Order'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Live Fuel Prices Across All Locations */}
            <div className="energy-panel-card">
              <div className="panel-card-head directory-head-wrap">
                <h3>Live Fuel Prices Across All Locations ({fuelData.liveDate})</h3>
                <div className="directory-search-mini">
                  <i className="fa-solid fa-magnifying-glass"></i>
                  <input
                    type="text"
                    placeholder={locationTab === 'all_states' ? 'Search any Indian state...' : 'Search any city / district...'}
                    value={locationSearch}
                    onChange={(e) => setLocationSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="energy-mini-tabs directory-tabs">
                <button
                  type="button"
                  className={locationTab === 'state_cities' ? 'active' : ''}
                  onClick={() => {
                    setLocationTab('state_cities');
                    setLocationSearch('');
                  }}
                >
                  Cities in {fuelData.selectedState} ({fuelData.citiesInState.length})
                </button>
                <button
                  type="button"
                  className={locationTab === 'popular_cities' ? 'active' : ''}
                  onClick={() => {
                    setLocationTab('popular_cities');
                    setLocationSearch('');
                  }}
                >
                  Popular Cities ({fuelData.popularCities.length})
                </button>
                <button
                  type="button"
                  className={locationTab === 'all_states' ? 'active' : ''}
                  onClick={() => {
                    setLocationTab('all_states');
                    setLocationSearch('');
                  }}
                >
                  All States in India ({fuelData.states.length})
                </button>
              </div>

              <div className="energy-table-scroll directory-scroll">
                <table className="energy-data-table">
                  <thead>
                    <tr>
                      <th>{locationTab === 'all_states' ? 'State / UT' : 'City / District'}</th>
                      {locationTab === 'popular_cities' && <th>State</th>}
                      <th>Petrol (/L)</th>
                      <th>Diesel (/L)</th>
                      <th>CNG (/KG)</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDirectoryRows.length === 0 ? (
                      <tr>
                        <td colSpan={locationTab === 'popular_cities' ? 6 : 5} className="empty-cell">
                          No matching locations found.
                        </td>
                      </tr>
                    ) : (
                      filteredDirectoryRows.map((item: any) => {
                        const isStateRow = locationTab === 'all_states';
                        const isSelected = isStateRow
                          ? item.name === fuelData.selectedState
                          : item.name === fuelData.selectedCity;

                        return (
                          <tr
                            key={`${item.slug}-${item.state || 'st'}`}
                            className={`clickable-row ${isSelected ? 'today-row' : ''}`}
                            onClick={() => {
                              if (isStateRow) handleStateChange(item.name);
                              else handleCityChange(item.name, item.state);
                            }}
                          >
                            <td className="num-bold">{item.name}</td>
                            {locationTab === 'popular_cities' && <td>{item.state}</td>}
                            <td>
                              <div className="cell-price-delta">
                                <span>{formatPrice(item.petrol)}</span>
                                {renderDeltaBadge(item.petrolChange)}
                              </div>
                            </td>
                            <td>
                              <div className="cell-price-delta">
                                <span>{formatPrice(item.diesel)}</span>
                                {renderDeltaBadge(item.dieselChange)}
                              </div>
                            </td>
                            <td>
                              <div className="cell-price-delta">
                                <span>{formatPrice(item.cng)}</span>
                                {renderDeltaBadge(item.cngChange)}
                              </div>
                            </td>
                            <td>
                              <span className="view-trend-btn">
                                {isSelected ? 'Selected' : 'View Trend →'}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      <FuelOrderDrawer
        isOpen={orderOpen}
        onClose={() => setOrderOpen(false)}
        city={fuelData?.selectedCity || selectedCity}
        stateName={fuelData?.selectedState || selectedState}
        prices={{
          petrol: fuelData?.currentPrices.petrol ?? 101.62,
          diesel: fuelData?.currentPrices.diesel ?? 93.24,
          cng: fuelData?.currentPrices.cng ?? 92.0,
          ev: fuelData?.currentPrices.ev ?? 18.0
        }}
        initialFuelType={orderInitialFuel}
        preferredStationName={orderStationName}
        showToast={showToast}
      />
    </div>
  );
}
