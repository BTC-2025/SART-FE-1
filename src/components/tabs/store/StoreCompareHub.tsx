'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { StoreHubTab } from '../storeProductsData';
import { VehicleCategoryType } from './vehicleBrandsModelsData';
import {
  COMPARE_9_CATEGORIES,
  ExtendedComparisonVehicle,
  ComparisonPairItem,
  buildExtendedComparisonPool,
  buildDefaultComparisonPairs,
} from './compareVehiclesHelper';
import './VehicleSelectorHeader.css';
import './StoreCompareRedesigned.css';

interface StoreCompareHubProps {
  showToast: (msg: string) => void;
  userLocationCity?: string;
  setActiveHubTab?: (tab: StoreHubTab) => void;
}

type PickerTarget =
  | { kind: 'slot'; slotIdx: number }
  | { kind: 'pair_change'; pairId: string; side: 'vA' | 'vB' }
  | { kind: 'new_pair_a' }
  | { kind: 'new_pair_b'; vehicleA: ExtendedComparisonVehicle };

const STORAGE_SLOTS_KEY = 'sart_compare_slots_v1';
const STORAGE_PAIRS_KEY = 'sart_compare_pairs_v1';
const STORAGE_CAT_KEY = 'sart_compare_category_v1';

export default function StoreCompareHub({
  showToast,
  userLocationCity = '',
  setActiveHubTab,
}: StoreCompareHubProps) {
  const fullVehiclePool = useMemo(() => buildExtendedComparisonPool(), []);
  const defaultPairs = useMemo(() => buildDefaultComparisonPairs(fullVehiclePool), [fullVehiclePool]);

  const [selectedCompareVehicleType, setSelectedCompareVehicleType] = useState<VehicleCategoryType>('All');
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const hasHydratedRef = useRef<boolean>(false);
  const [isStorageHydrated, setIsStorageHydrated] = useState<boolean>(false);

  const [compareSelectedVehicles, setCompareSelectedVehicles] = useState<(ExtendedComparisonVehicle | null)[]>([
    null,
    null,
  ]);

  const [comparisonPairs, setComparisonPairs] = useState<ComparisonPairItem[]>([]);
  const [popularCategoryFilter, setPopularCategoryFilter] = useState<VehicleCategoryType | null>(null);

  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
  const [pickerCategoryFilter, setPickerCategoryFilter] = useState<VehicleCategoryType>('All');
  const [compareVehicleSearchQuery, setCompareVehicleSearchQuery] = useState<string>('');
  const [likedPopularIds, setLikedPopularIds] = useState<Record<string, boolean>>({});

  // Hydrate persisted slots, comparison pairs, and category so deletions/edits survive refresh
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const savedCat = localStorage.getItem(STORAGE_CAT_KEY);
      if (savedCat) {
        setSelectedCompareVehicleType(savedCat as VehicleCategoryType);
      }

      const syncLatestVehicle = (item: ExtendedComparisonVehicle | null) => {
        if (!item) return null;
        return fullVehiclePool.find((v) => v.id === item.id) || item;
      };

      const savedSlotsRaw = localStorage.getItem(STORAGE_SLOTS_KEY);
      if (savedSlotsRaw !== null) {
        const parsedSlots = JSON.parse(savedSlotsRaw);
        if (Array.isArray(parsedSlots) && parsedSlots.length >= 2) {
          setCompareSelectedVehicles([
            syncLatestVehicle(parsedSlots[0] ?? null),
            syncLatestVehicle(parsedSlots[1] ?? null),
          ]);
        }
      } else {
        setCompareSelectedVehicles([
          fullVehiclePool.find((v) => v.id === 'comp-creta') || fullVehiclePool[0],
          fullVehiclePool.find((v) => v.id === 'comp-seltos') || fullVehiclePool[1],
        ]);
      }

      const savedPairsRaw = localStorage.getItem(STORAGE_PAIRS_KEY);
      if (savedPairsRaw !== null) {
        const parsedPairs = JSON.parse(savedPairsRaw);
        if (Array.isArray(parsedPairs)) {
          setComparisonPairs(
            parsedPairs.map((p: ComparisonPairItem) => ({
              ...p,
              vA: syncLatestVehicle(p.vA) || p.vA,
              vB: syncLatestVehicle(p.vB) || p.vB,
            }))
          );
        }
      } else {
        setComparisonPairs(defaultPairs);
      }
    } catch {
      setComparisonPairs(defaultPairs);
    } finally {
      hasHydratedRef.current = true;
      setIsStorageHydrated(true);
    }
  }, [fullVehiclePool, defaultPairs]);

  useEffect(() => {
    if (!hasHydratedRef.current || typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_SLOTS_KEY, JSON.stringify(compareSelectedVehicles));
    } catch { }
  }, [compareSelectedVehicles]);

  useEffect(() => {
    if (!hasHydratedRef.current || typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_PAIRS_KEY, JSON.stringify(comparisonPairs));
    } catch { }
  }, [comparisonPairs]);

  useEffect(() => {
    if (!hasHydratedRef.current || typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_CAT_KEY, selectedCompareVehicleType);
    } catch { }
  }, [selectedCompareVehicleType]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const activeCategoryObj =
    COMPARE_9_CATEGORIES.find((c) => c.id === selectedCompareVehicleType) || COMPARE_9_CATEGORIES[0];

  const filledVehicles = compareSelectedVehicles.filter(
    (v): v is ExtendedComparisonVehicle => v !== null
  );

  // Filter vehicles in picker modal
  const modalAvailableVehicles = useMemo(() => {
    const q = compareVehicleSearchQuery.trim().toLowerCase();
    return fullVehiclePool.filter((v) => {
      const matchesCat =
        pickerCategoryFilter === 'All' || v.vehicleClass === pickerCategoryFilter;
      const matchesSearch =
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.brand.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [fullVehiclePool, pickerCategoryFilter, compareVehicleSearchQuery]);

  // Visible comparison pairs filtered by popularCategoryFilter (or showing all when null)
  const visiblePairs = useMemo(() => {
    if (!popularCategoryFilter || popularCategoryFilter === 'All') return comparisonPairs;
    return comparisonPairs.filter((p) => p.vehicleClass === popularCategoryFilter);
  }, [comparisonPairs, popularCategoryFilter]);

  const openPickerModal = (target: PickerTarget, defaultCat?: VehicleCategoryType) => {
    setPickerCategoryFilter(defaultCat || selectedCompareVehicleType || 'All');
    setCompareVehicleSearchQuery('');
    setPickerTarget(target);
  };

  const handleSelectVehicleFromPicker = (item: ExtendedComparisonVehicle) => {
    if (!pickerTarget) return;

    if (pickerTarget.kind === 'slot') {
      const updated = [...compareSelectedVehicles];
      updated[pickerTarget.slotIdx] = item;
      setCompareSelectedVehicles(updated);
      setPickerTarget(null);
      showToast(`Added ${item.name} to Slot ${pickerTarget.slotIdx + 1}`);
      return;
    }

    if (pickerTarget.kind === 'pair_change') {
      setComparisonPairs((prev) =>
        prev.map((pair) =>
          pair.id === pickerTarget.pairId
            ? { ...pair, [pickerTarget.side]: item }
            : pair
        )
      );
      setPickerTarget(null);
      showToast(`Changed vehicle in comparison to ${item.name}`);
      return;
    }

    if (pickerTarget.kind === 'new_pair_a') {
      // Advance immediately to pick second vehicle for new comparison card
      setCompareVehicleSearchQuery('');
      setPickerTarget({ kind: 'new_pair_b', vehicleA: item });
      showToast(`Selected ${item.name} (1 of 2). Now pick the second vehicle.`);
      return;
    }

    if (pickerTarget.kind === 'new_pair_b') {
      const newPair: ComparisonPairItem = {
        id: `pair-custom-${Date.now()}`,
        vehicleClass: item.vehicleClass,
        vA: pickerTarget.vehicleA,
        vB: item,
      };
      setComparisonPairs((prev) => [newPair, ...prev]);
      // Also load the new pair directly into CompareVehicles slots!
      setCompareSelectedVehicles([pickerTarget.vehicleA, item]);
      setPickerTarget(null);
      showToast(`Added ${pickerTarget.vehicleA.name} vs ${item.name} to Popular Comparisons & Compare Table!`);
    }
  };

  const handleSelectCategoryDropdown = (catId: VehicleCategoryType, catLabel: string) => {
    setSelectedCompareVehicleType(catId);
    setPickerCategoryFilter(catId);
    setPopularCategoryFilter(catId === 'All' ? null : catId);
    setDropdownOpen(false);

    const matching =
      catId === 'All'
        ? fullVehiclePool
        : fullVehiclePool.filter((v) => v.vehicleClass === catId);

    if (matching.length >= 2) {
      setCompareSelectedVehicles([matching[0], matching[1]]);
    } else if (matching.length === 1) {
      setCompareSelectedVehicles([matching[0], null]);
    } else {
      setCompareSelectedVehicles([null, null]);
    }

    showToast(`Selected ${catLabel} for comparison`);
  };

  const popularVehiclesToShow = useMemo(() => {
    const base =
      selectedCompareVehicleType === 'All'
        ? fullVehiclePool
        : fullVehiclePool.filter((v) => v.vehicleClass === selectedCompareVehicleType);
    return base.slice(0, 8);
  }, [fullVehiclePool, selectedCompareVehicleType]);

  return (
    <section className="cb-compare-hub-shell">
      {/* 1. TOP HEADER & INTRO + IMAGE 2 CHOOSE VEHICLE (9 CATEGORIES) DROPDOWN */}
      <div className="cb-compare-header">
        <div className="cb-header-title-row">
          <div>
            <h2>
              Compare Your Dream{' '}
              {selectedCompareVehicleType === 'All' ? 'Vehicle' : activeCategoryObj.label}
            </h2>
            <p>
              Planning on buying a vehicle? Confused between options? Choose a vehicle category below, pick{' '}
              <strong>two vehicles</strong>, and compare specifications, real on-road pricing, fuel economy, and safety.
            </p>
          </div>

          <button
            type="button"
            className="cb-compare-emi-btn"
            onClick={() => {
              if (setActiveHubTab) setActiveHubTab('finance_insurance');
              if (typeof window !== 'undefined') {
                window.history.pushState({ storeTab: 'finance_insurance' }, '', '/store/CompareVehicles/EMI&Loan');
              }
              showToast('Opened EMI & Loan Calculator');
            }}
            title="Calculate Vehicle EMI & Loan Options"
          >
            <i className="fa-solid fa-calculator"></i>
            <span>EMI &amp; Loan</span>
          </button>
        </div>

        {/* Image 2 CHOOSE VEHICLE 9-Category Dropdown */}
        <div className="sart-vehicle-nav-selector-bar animate-fade-in" ref={dropdownRef}>
          <div className="vehicle-selector-inner-row">
            <div className="choose-vehicle-dropdown-wrapper">
              <button
                type="button"
                className={`choose-vehicle-dropdown-btn ${dropdownOpen ? 'open' : ''}`}
                onClick={() => setDropdownOpen((prev) => !prev)}
              >
                <div className="choose-vehicle-btn-content">
                  <i className="fa-solid fa-layer-group label-prefix-icon"></i>
                  <span className="choose-vehicle-prefix">CHOOSE VEHICLE:</span>
                  <span className="choose-vehicle-current-pill">
                    <i className={activeCategoryObj.icon}></i>
                    <strong>{activeCategoryObj.label}</strong>
                  </span>
                </div>
                <i
                  className={`fa-solid ${dropdownOpen ? 'fa-chevron-up' : 'fa-chevron-down'
                    } caret-indicator`}
                ></i>
              </button>

              {dropdownOpen && (
                <div className="choose-vehicle-dropdown-menu animate-fade-in">
                  <div className="choose-dropdown-header">
                    <i className="fa-solid fa-shapes"></i>
                    <span>Select Vehicle ({COMPARE_9_CATEGORIES.length} Categories)</span>
                  </div>
                  <div className="choose-dropdown-list">
                    {COMPARE_9_CATEGORIES.map((tab) => {
                      const isSelected = selectedCompareVehicleType === tab.id;
                      return (
                        <div
                          key={tab.id}
                          className={`choose-dropdown-option ${isSelected ? 'active' : ''}`}
                          onClick={() => handleSelectCategoryDropdown(tab.id, tab.label)}
                        >
                          <div className="option-info-group">
                            <div className={`option-icon-box ${isSelected ? 'selected' : ''}`}>
                              <i className={tab.icon}></i>
                            </div>
                            <div className="option-label-group">
                              <span className="option-title">{tab.label}</span>
                              <span className="option-sub">{tab.desc}</span>
                            </div>
                          </div>
                          {isSelected ? (
                            <i className="fa-solid fa-circle-check check-selected-icon"></i>
                          ) : (
                            <i className="fa-solid fa-chevron-right arrow-indicator"></i>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. 2 COMPACT COMPARISON SLOTS ROW (ADD / CHANGE / DELETE) */}
      <div className="cb-compare-slots-row">
        {[0, 1].map((slotIdx) => {
          const veh = compareSelectedVehicles[slotIdx];
          const slotLabel =
            selectedCompareVehicleType === 'All' ? 'Vehicle' : activeCategoryObj.shortLabel;
          return (
            <div key={slotIdx} className={`cb-slot-card ${veh ? 'has-vehicle' : 'is-empty'}`}>
              {veh ? (
                <div className="cb-slot-filled">
                  <button
                    type="button"
                    className="btn-slot-remove"
                    title="Delete vehicle from slot"
                    onClick={() => {
                      const updated = [...compareSelectedVehicles];
                      updated[slotIdx] = null;
                      setCompareSelectedVehicles(updated);
                      showToast(`Removed ${veh.name}`);
                    }}
                  >
                    <i className="fa-solid fa-xmark"></i>
                  </button>
                  <img src={veh.image} alt={veh.name} className="cb-slot-img" />
                  <span className="cb-slot-brand">{veh.brand}</span>
                  <h4 className="cb-slot-name" title={veh.name}>
                    {veh.name}
                  </h4>
                  <span className="cb-slot-price">{veh.price}</span>
                  <button
                    type="button"
                    className="btn-slot-change"
                    onClick={() => openPickerModal({ kind: 'slot', slotIdx })}
                  >
                    <i className="fa-solid fa-arrows-rotate"></i> Change Vehicle
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="cb-slot-empty-btn"
                  onClick={() => openPickerModal({ kind: 'slot', slotIdx })}
                >
                  <div className="slot-plus-circle">
                    <i className="fa-solid fa-plus"></i>
                  </div>
                  <span className="slot-btn-label">
                    Add {slotLabel} {slotIdx + 1}
                  </span>
                  <span className="slot-btn-sub">Click to select from search</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* COMPARE ACTION BAR + ADD VEHICLE + REMOVE ALL */}
      <div className="cb-compare-action-bar" style={{ flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn-primary-compare"
          disabled={filledVehicles.length < 2}
          onClick={() => {
            const tableElem = document.getElementById('sart-compare-table-anchor');
            if (tableElem) tableElem.scrollIntoView({ behavior: 'smooth' });
            showToast(`Comparing ${filledVehicles.length} vehicles side-by-side!`);
          }}
        >
          <i className="fa-solid fa-code-compare"></i> Compare ({filledVehicles.length} Selected)
        </button>

        {filledVehicles.length < 2 && (
          <button
            type="button"
            className="cb-action-btn-secondary"
            onClick={() => {
              const firstEmpty = compareSelectedVehicles.findIndex((s) => s === null);
              openPickerModal({ kind: 'slot', slotIdx: firstEmpty >= 0 ? firstEmpty : 0 });
            }}
          >
            <i className="fa-solid fa-plus"></i> Add Vehicle
          </button>
        )}

        {filledVehicles.length > 0 && (
          <button
            type="button"
            className="cb-action-btn-danger"
            onClick={() => {
              setCompareSelectedVehicles([null, null]);
              showToast('Cleared all selected vehicles');
            }}
          >
            <i className="fa-solid fa-trash-can"></i> Remove All
          </button>
        )}

        {filledVehicles.length < 2 && (
          <span className="compare-hint-text">
            <i className="fa-solid fa-circle-info"></i> Select at least 2 vehicles to compare specs.
          </span>
        )}
      </div>

      {/* 3. POPULAR VEHICLE COMPARISONS (IMAGE 4 - WITHOUT "All" BUTTON, WITH ADD / CHANGE / DELETE / REMOVE ALL) */}
      <div className="cb-popular-comparisons-section">
        <div className="section-head-line">
          <h3>Popular Vehicle Comparisons</h3>

          <div className="cb-popular-controls-row">
            {COMPARE_9_CATEGORIES.filter((c) => c.id !== 'All').map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`cb-cat-pill-btn ${popularCategoryFilter === cat.id ? 'active' : ''}`}
                onClick={() =>
                  setPopularCategoryFilter((prev) => (prev === cat.id ? null : cat.id))
                }
              >
                {cat.shortLabel}
              </button>
            ))}

            <button
              type="button"
              className="cb-popular-add-btn"
              onClick={() => openPickerModal({ kind: 'new_pair_a' })}
            >
              <i className="fa-solid fa-plus"></i> Add Comparison
            </button>

            {comparisonPairs.length > 0 && (
              <button
                type="button"
                className="cb-popular-remove-all-btn"
                onClick={() => {
                  setComparisonPairs([]);
                  showToast('Removed all Popular Vehicle Comparisons');
                }}
              >
                <i className="fa-solid fa-trash-can"></i> Remove All
              </button>
            )}
          </div>
        </div>

        {!isStorageHydrated ? null : visiblePairs.length > 0 ? (
          <div className="cb-popular-cards-grid">
            {visiblePairs.map((pair) => (
              <div key={pair.id} className="cb-popular-pair-card">
                <button
                  type="button"
                  className="cb-pair-delete-btn"
                  title="Delete comparison card"
                  onClick={() => {
                    setComparisonPairs((prev) => prev.filter((p) => p.id !== pair.id));
                    showToast(`Removed ${pair.vA.name} vs ${pair.vB.name}`);
                  }}
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>

                <div className="pair-images-row">
                  <div className="pair-side">
                    <img src={pair.vA.image} alt={pair.vA.name} />
                    <h5 className="pair-veh-title">{pair.vA.name}</h5>
                    <span className="pair-veh-price">{pair.vA.price}</span>
                    <div>
                      <button
                        type="button"
                        className="cb-pair-change-btn"
                        onClick={() =>
                          openPickerModal(
                            { kind: 'pair_change', pairId: pair.id, side: 'vA' },
                            pair.vehicleClass
                          )
                        }
                      >
                        <i className="fa-solid fa-arrows-rotate"></i> Change
                      </button>
                    </div>
                  </div>

                  <div className="pair-vs-badge">VS</div>

                  <div className="pair-side">
                    <img src={pair.vB.image} alt={pair.vB.name} />
                    <h5 className="pair-veh-title">{pair.vB.name}</h5>
                    <span className="pair-veh-price">{pair.vB.price}</span>
                    <div>
                      <button
                        type="button"
                        className="cb-pair-change-btn"
                        onClick={() =>
                          openPickerModal(
                            { kind: 'pair_change', pairId: pair.id, side: 'vB' },
                            pair.vehicleClass
                          )
                        }
                      >
                        <i className="fa-solid fa-arrows-rotate"></i> Change
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-compare-now-pair"
                  onClick={() => {
                    setCompareSelectedVehicles([pair.vA, pair.vB]);
                    showToast(`Added ${pair.vA.name} vs ${pair.vB.name} to CompareVehicles!`);
                    const anchor = document.getElementById('sart-compare-table-anchor');
                    if (anchor) anchor.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <span>Compare Now</span>
                  <i className="fa-solid fa-chevron-right"></i>
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="cb-popular-empty-box">
            <p>No comparison cards in this view. Add a new comparison pair or restore defaults.</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="cb-popular-add-btn"
                onClick={() => openPickerModal({ kind: 'new_pair_a' })}
              >
                <i className="fa-solid fa-plus"></i> Add Comparison Pair
              </button>
              <button
                type="button"
                className="cb-action-btn-secondary"
                onClick={() => {
                  setComparisonPairs(defaultPairs);
                  setPopularCategoryFilter(null);
                  showToast('Restored default comparison pairs');
                }}
              >
                <i className="fa-solid fa-rotate-left"></i> Restore Defaults
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 4. POPULAR MODELS IN INDIA */}
      <div className="cb-popular-vehicles-section">
        <div className="section-head-line">
          <h3>
            Popular {selectedCompareVehicleType === 'All' ? 'Vehicles' : activeCategoryObj.label} In India
          </h3>
          <span className="sec-sub-count">{popularVehiclesToShow.length} Models Verified</span>
        </div>

        <div className="cb-vehicles-scroll-row">
          {popularVehiclesToShow.map((veh) => {
            const isLiked = !!likedPopularIds[veh.id];
            return (
              <div key={veh.id} className="cb-vehicle-mini-card">
                <button
                  type="button"
                  className={`card-top-fav ${isLiked ? 'is-liked' : ''}`}
                  onClick={() =>
                    setLikedPopularIds((prev) => ({ ...prev, [veh.id]: !prev[veh.id] }))
                  }
                  aria-label={`Favorite ${veh.name}`}
                >
                  <i className={`${isLiked ? 'fa-solid' : 'fa-regular'} fa-heart`}></i>
                </button>
                <img src={veh.image} alt={veh.name} className="cb-mini-img" />
                <h4 className="cb-mini-name">{veh.name}</h4>
                <div className="cb-mini-price">{veh.price}</div>
                <button
                  type="button"
                  className="btn-get-onroad-link"
                  onClick={() => {
                    const firstEmpty = compareSelectedVehicles.findIndex((s) => s === null);
                    const targetIdx = firstEmpty >= 0 ? firstEmpty : 1;
                    const updated = [...compareSelectedVehicles];
                    updated[targetIdx] = veh;
                    setCompareSelectedVehicles(updated);
                    showToast(
                      `Added ${veh.name} to Compare Slot ${targetIdx + 1} (${userLocationCity || 'Chennai'}: ${veh.price})`
                    );
                  }}
                >
                  <span>+ Add to Compare</span>
                  <i className="fa-solid fa-chevron-right"></i>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. SIDE-BY-SIDE SPEC COMPARISON TABLE */}
      <div id="sart-compare-table-anchor" className="comparison-table-wrap">
        <div className="cb-matrix-heading-block">
          <h3>
            <i className="fa-solid fa-table-columns"></i> Side-by-Side Detailed Specification Matrix
          </h3>
          <span className="cb-matrix-active-sub">{filledVehicles.length} of 2 vehicles active</span>
        </div>

        {filledVehicles.length >= 2 ? (
          <div className="table-responsive-box">
            <table className="comparison-table multi-slot-table">
              <thead>
                <tr>
                  <th className="th-feature-metric">Features &amp; Metrics</th>
                  {filledVehicles.map((v, idx) => (
                    <th key={`${v.id}-${idx}`} className="th-veh-col">
                      <div className="th-veh-card">
                        <div className="th-img-box">
                          <img src={v.image} alt={v.name} />
                        </div>
                        <span className="th-brand-tag">{v.brand}</span>
                        <h4 className="th-model-name">{v.name}</h4>
                        <span className="th-price-pill">{v.price}</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="table-group-header">
                  <td colSpan={filledVehicles.length + 1}>
                    <i className="fa-solid fa-indian-rupee-sign"></i> 1. Pricing &amp; Warranty
                  </td>
                </tr>
                <tr>
                  <td className="spec-label">Price Range</td>
                  {filledVehicles.map((v, idx) => (
                    <td key={`${v.id}-price-${idx}`}>
                      <strong className="highlight-metric">{v.price}</strong>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="spec-label">Manufacturer Warranty</td>
                  {filledVehicles.map((v, idx) => (
                    <td key={`${v.id}-warr-${idx}`}>{v.warranty}</td>
                  ))}
                </tr>

                <tr className="table-group-header">
                  <td colSpan={filledVehicles.length + 1}>
                    <i className="fa-solid fa-gauge-high"></i> 2. Powertrain, Power &amp; Mileage
                  </td>
                </tr>
                <tr>
                  <td className="spec-label">Engine / Battery Spec</td>
                  {filledVehicles.map((v, idx) => (
                    <td key={`${v.id}-eng-${idx}`}>{v.engine}</td>
                  ))}
                </tr>
                <tr>
                  <td className="spec-label">Max Power &amp; Output</td>
                  {filledVehicles.map((v, idx) => (
                    <td key={`${v.id}-pwr-${idx}`}>
                      <strong className="highlight-metric">{v.power}</strong>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="spec-label">Certified Mileage / Range</td>
                  {filledVehicles.map((v, idx) => (
                    <td key={`${v.id}-mil-${idx}`}>
                      <span className="mileage-badge">{v.mileage}</span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="spec-label">Transmission</td>
                  {filledVehicles.map((v, idx) => (
                    <td key={`${v.id}-trans-${idx}`}>{v.transmission}</td>
                  ))}
                </tr>
                <tr>
                  <td className="spec-label">Fuel / DEF Tank Capacity</td>
                  {filledVehicles.map((v, idx) => (
                    <td key={`${v.id}-tank-${idx}`}>{v.fuelCapacity}</td>
                  ))}
                </tr>

                <tr className="table-group-header">
                  <td colSpan={filledVehicles.length + 1}>
                    <i className="fa-solid fa-shield-halved"></i> 3. Safety, Brakes &amp; Ergonomics
                  </td>
                </tr>
                <tr>
                  <td className="spec-label">Braking &amp; Safety Tech</td>
                  {filledVehicles.map((v, idx) => (
                    <td key={`${v.id}-saf-${idx}`}>
                      <span className="safety-badge">{v.safety}</span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="spec-label">Chassis &amp; Protective Frame</td>
                  {filledVehicles.map((v, idx) => (
                    <td key={`${v.id}-airb-${idx}`}>{v.airbags}</td>
                  ))}
                </tr>
                <tr>
                  <td className="spec-label">Seating &amp; Class</td>
                  {filledVehicles.map((v, idx) => (
                    <td key={`${v.id}-seat-${idx}`}>{v.seating}</td>
                  ))}
                </tr>
                <tr>
                  <td className="spec-label">Suspension</td>
                  {filledVehicles.map((v, idx) => (
                    <td key={`${v.id}-susp-${idx}`}>{v.suspension}</td>
                  ))}
                </tr>
                <tr>
                  <td className="spec-label">GVW (Gross Vehicle Weight)</td>
                  {filledVehicles.map((v, idx) => (
                    <td key={`${v.id}-gvw-${idx}`}>{v.gvw}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <div className="choose-atleast-two-card">
            <i className="fa-solid fa-arrows-split-up-and-left fa-3x"></i>
            <h4>Select at least 2 vehicles to unlock detailed side-by-side comparison</h4>
            <p>Click on any &ldquo;+ Add Vehicle&rdquo; slot above or choose a Popular Comparison pair!</p>
          </div>
        )}
      </div>

      {/* 6. VEHICLE PICKER MODAL (CENTERED VIA BODY PORTAL) */}
      {pickerTarget !== null &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="cb-picker-modal-overlay" onClick={() => setPickerTarget(null)}>
            <div className="cb-picker-modal-card cb-picker-centered-card" onClick={(e) => e.stopPropagation()}>
              <div className="picker-modal-header">
                <div>
                  <h3>
                    {pickerTarget.kind === 'slot'
                      ? `Select Vehicle for Slot ${pickerTarget.slotIdx + 1}`
                      : pickerTarget.kind === 'pair_change'
                        ? 'Change Vehicle in Comparison Card'
                        : pickerTarget.kind === 'new_pair_a'
                          ? 'Step 1 of 2: Select First Vehicle'
                          : `Step 2 of 2: Compare Against ${pickerTarget.vehicleA.name}`}
                  </h3>
                  <p>Choose from all 9 vehicle classes in SART to add or change your comparison</p>
                </div>
                <button
                  type="button"
                  className="btn-close-picker"
                  onClick={() => setPickerTarget(null)}
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>

              <div className="picker-category-tabs">
                {COMPARE_9_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`picker-cat-btn ${pickerCategoryFilter === cat.id ? 'active' : ''}`}
                    onClick={() => setPickerCategoryFilter(cat.id)}
                  >
                    {cat.shortLabel}
                  </button>
                ))}
              </div>

              <div className="picker-search-bar">
                <i className="fa-solid fa-magnifying-glass"></i>
                <input
                  type="text"
                  value={compareVehicleSearchQuery}
                  onChange={(e) => setCompareVehicleSearchQuery(e.target.value)}
                  placeholder="Search model or brand (e.g., Creta, Winger, Volvo, Truck, Tractor, EV)..."
                  autoFocus
                />
              </div>

              <div className="picker-vehicles-list">
                {modalAvailableVehicles.map((item) => (
                  <div
                    key={item.id}
                    className="picker-vehicle-item"
                    onClick={() => handleSelectVehicleFromPicker(item)}
                  >
                    <img src={item.image} alt={item.name} />
                    <div className="picker-item-info">
                      <span className="picker-item-cat">
                        {item.vehicleClass} &bull; {item.brand}
                      </span>
                      <h5>{item.name}</h5>
                      <strong>{item.price}</strong>
                    </div>
                    <button type="button" className="btn-select-pill">
                      {pickerTarget.kind === 'new_pair_a' ? 'Next' : 'Select'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
