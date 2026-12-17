'use client';

import React, { useState, useMemo } from 'react';
import { UsedCarItem, UsedCarsFilterState } from './usedCarsData';
import { VehicleCategoryType } from './vehicleBrandsModelsData';
import './UsedCarFilterSidebar.css';

interface UsedCarFilterSidebarProps {
  filters: UsedCarsFilterState;
  setFilters: React.Dispatch<React.SetStateAction<UsedCarsFilterState>>;
  totalCount: number;
  onResetFilters: () => void;
  vehicleType?: VehicleCategoryType;
  /** Vehicles added by Admin / Business (already narrowed to the chosen type). */
  vehicles: UsedCarItem[];
}

interface Option {
  id: string;
  label: string;
  count: number;
}

/** Unique non-empty values of `pick(v)` with how many vehicles carry each. */
function tally(vehicles: UsedCarItem[], pick: (v: UsedCarItem) => string | number | undefined): Option[] {
  const counts = new Map<string, number>();
  vehicles.forEach((v) => {
    const raw = pick(v);
    if (raw === undefined || raw === '' || raw === 0) return;
    const key = String(raw);
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  return Array.from(counts, ([id, count]) => ({ id, label: id, count })).sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label)
  );
}

function Block({
  title,
  isCollapsed,
  onToggle,
  children
}: {
  title: string;
  isCollapsed: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="filter-block">
      <div className="filter-block-title" onClick={onToggle}>
        <span>{title}</span>
        <i className={`fa-solid ${isCollapsed ? 'fa-chevron-down' : 'fa-chevron-up'}`}></i>
      </div>
      {!isCollapsed && <div className="filter-block-body">{children}</div>}
    </div>
  );
}

function CheckGroup({
  options,
  isChecked,
  onToggle,
  showCount = true,
  singleColumn = false
}: {
  options: Option[];
  isChecked: (o: Option) => boolean;
  onToggle: (o: Option) => void;
  showCount?: boolean;
  singleColumn?: boolean;
}) {
  return (
    <div className="filter-checkbox-grid" style={singleColumn ? { gridTemplateColumns: '1fr' } : undefined}>
      {options.map((o) => (
        <label key={o.id} className="filter-checkbox-item">
          <input type="checkbox" checked={isChecked(o)} onChange={() => onToggle(o)} />
          <span>{showCount ? `${o.label} (${o.count})` : o.label}</span>
        </label>
      ))}
    </div>
  );
}

export default function UsedCarFilterSidebar({
  filters,
  setFilters,
  totalCount,
  onResetFilters,
  vehicleType = 'All',
  vehicles
}: UsedCarFilterSidebarProps) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [allCollapsed, setAllCollapsed] = useState(false);
  const [showAllBrands, setShowAllBrands] = useState(false);

  const isBike = vehicleType === 'Bike';
  const labelSingle =
    vehicleType === 'Bike' ? 'Bike'
    : vehicleType === 'Truck' ? 'Truck'
    : vehicleType === 'Auto' ? 'Auto'
    : vehicleType === 'Bus' ? 'Bus'
    : vehicleType === 'Tractor' ? 'Tractor'
    : vehicleType === 'Van' ? 'Van'
    : vehicleType === 'Car' ? 'Car'
    : 'Vehicle';

  // ---- every option below comes from the listings themselves ----
  const brandOptions = useMemo(() => tally(vehicles, (v) => v.brand), [vehicles]);
  const fuelOptions = useMemo(() => tally(vehicles, (v) => v.fuel), [vehicles]);
  const transmissionOptions = useMemo(() => tally(vehicles, (v) => v.transmission), [vehicles]);
  const ownershipOptions = useMemo(() => tally(vehicles, (v) => v.ownership), [vehicles]);
  const bodyOptions = useMemo(() => tally(vehicles, (v) => v.bodyType), [vehicles]);
  const rtoOptions = useMemo(() => tally(vehicles, (v) => v.rtoState), [vehicles]);
  const seatOptions = useMemo(
    () =>
      tally(vehicles, (v) => v.seats)
        .sort((a, b) => Number(a.id) - Number(b.id))
        .map((o) => ({ ...o, label: `${o.id} Seater` })),
    [vehicles]
  );
  const hasYears = vehicles.some((v) => v.hasYear);
  const hasKms = vehicles.some((v) => v.hasKms && v.kms > 0);
  const sourcesPresent = new Set(vehicles.map((v) => v.source).filter(Boolean));
  const showSources = sourcesPresent.size > 1;

  const currentYear = new Date().getFullYear();
  const budgetMax = isBike ? 500000 : 50000000;
  const kmsMax = isBike ? 60000 : 260000;

  const toggleSection = (sec: string) => setCollapsed((prev) => ({ ...prev, [sec]: !prev[sec] }));

  const handleToggleAll = () => {
    const nextVal = !allCollapsed;
    setAllCollapsed(nextVal);
    const secs = ['budget', 'brand', 'year', 'age', 'fuel', 'transmission', 'kms', 'ownership', 'bodyType', 'source', 'rto', 'seats'];
    const updated: Record<string, boolean> = {};
    secs.forEach((s) => { updated[s] = nextVal; });
    setCollapsed(updated);
  };

  const toggleArrayItem = (key: keyof UsedCarsFilterState, value: string) => {
    setFilters((prev) => {
      const arr = (prev[key] as string[]) || [];
      return { ...prev, [key]: arr.includes(value) ? arr.filter((x) => x !== value) : [...arr, value] };
    });
  };

  const toggleSeatItem = (seatVal: number) => {
    setFilters((prev) => ({
      ...prev,
      seats: prev.seats.includes(seatVal) ? prev.seats.filter((s) => s !== seatVal) : [...prev.seats, seatVal]
    }));
  };

  const visibleBrands = showAllBrands ? brandOptions : brandOptions.slice(0, 10);
  const filteredBrands = filters.brandSearchText.trim()
    ? brandOptions.filter((b) => b.label.toLowerCase().includes(filters.brandSearchText.toLowerCase()))
    : visibleBrands;

  return (
    <aside className="used-car-filter-sidebar animate-fade-in">
      <div className="filter-sidebar-header">
        <button
          type="button"
          className="btn-collapse-all"
          onClick={handleToggleAll}
          title={allCollapsed ? 'Expand All Filters' : 'Collapse All Filters'}
        >
          <i className={`fa-solid ${allCollapsed ? 'fa-chevron-right' : 'fa-chevron-left'}`}></i>
          <span>{allCollapsed ? 'Expand All Filters' : 'Collapse All Filters'}</span>
        </button>

        <button type="button" className="btn-reset-filters" onClick={onResetFilters} title="Reset all filters">
          <i className="fa-solid fa-arrow-rotate-left"></i>
          <span>Reset</span>
        </button>
      </div>

      {/* BUDGET */}
      <Block title="Budget" isCollapsed={!!collapsed.budget} onToggle={() => toggleSection('budget')}>
        <div className="slider-range-labels">
          <span>₹0</span>
          <span>{isBike ? '₹5 Lakh' : '₹5 Crore'}</span>
        </div>
        <input
          type="range"
          min="0"
          max={budgetMax}
          step={isBike ? 5000 : 50000}
          value={filters.maxBudget}
          onChange={(e) => setFilters((p) => ({ ...p, maxBudget: Number(e.target.value) }))}
          className="filter-range-slider"
        />
        <div className="slider-current-val">
          Up to:{' '}
          <strong>
            {filters.maxBudget >= budgetMax
              ? isBike ? '₹5 Lakh+' : '₹5 Crore+'
              : `₹${(filters.maxBudget / 100000).toFixed(1)} Lakh`}
          </strong>
        </div>
      </Block>

      {/* BRAND + MODEL */}
      {brandOptions.length > 0 && (
        <Block title="Brand + Model" isCollapsed={!!collapsed.brand} onToggle={() => toggleSection('brand')}>
          <div className="brand-search-box">
            <i className="fa-solid fa-magnifying-glass"></i>
            <input
              type="text"
              placeholder={`Search ${labelSingle} Brand or Model`}
              value={filters.brandSearchText}
              onChange={(e) => setFilters((p) => ({ ...p, brandSearchText: e.target.value }))}
            />
            {filters.brandSearchText && (
              <button
                type="button"
                className="clear-search-btn"
                onClick={() => setFilters((p) => ({ ...p, brandSearchText: '' }))}
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            )}
          </div>

          <CheckGroup
            options={filteredBrands}
            isChecked={(o) => filters.selectedBrands.includes(o.id)}
            onToggle={(o) => toggleArrayItem('selectedBrands', o.id)}
          />

          {!filters.brandSearchText && brandOptions.length > 10 && (
            <button type="button" className="filter-show-more-link" onClick={() => setShowAllBrands((prev) => !prev)}>
              {showAllBrands ? 'Show Less Brands' : 'Show More Brands'}
            </button>
          )}
        </Block>
      )}

      {/* MODEL YEAR */}
      {hasYears && (
        <Block title="Model Year" isCollapsed={!!collapsed.year} onToggle={() => toggleSection('year')}>
          <div className="slider-range-labels">
            <span>{filters.minYear}</span>
            <span>{currentYear}</span>
          </div>
          <input
            type="range"
            min="2000"
            max={currentYear}
            step="1"
            value={filters.minYear}
            onChange={(e) => setFilters((p) => ({ ...p, minYear: Number(e.target.value) }))}
            className="filter-range-slider"
          />
          <div className="slider-current-val">
            From year <strong>{filters.minYear}</strong> and newer
          </div>
        </Block>
      )}

      {/* AGE */}
      {hasYears && (
        <Block title={`${labelSingle} Age`} isCollapsed={!!collapsed.age} onToggle={() => toggleSection('age')}>
          <CheckGroup
            showCount={false}
            singleColumn
            options={[
              { id: '<1yr', label: 'Less than 1 year old', count: 0 },
              { id: '<3yr', label: 'Less than 3 years old', count: 0 },
              { id: '<5yr', label: 'Less than 5 years old', count: 0 }
            ]}
            isChecked={(o) => filters.carAge.includes(o.id)}
            onToggle={(o) => toggleArrayItem('carAge', o.id)}
          />
        </Block>
      )}

      {/* FUEL */}
      {fuelOptions.length > 0 && (
        <Block title="Fuel Type" isCollapsed={!!collapsed.fuel} onToggle={() => toggleSection('fuel')}>
          <CheckGroup
            options={fuelOptions}
            isChecked={(o) => filters.fuelTypes.includes(o.id)}
            onToggle={(o) => toggleArrayItem('fuelTypes', o.id)}
          />
        </Block>
      )}

      {/* TRANSMISSION */}
      {transmissionOptions.length > 0 && (
        <Block title="Transmission" isCollapsed={!!collapsed.transmission} onToggle={() => toggleSection('transmission')}>
          <CheckGroup
            options={transmissionOptions}
            isChecked={(o) => filters.transmissions.includes(o.id)}
            onToggle={(o) => toggleArrayItem('transmissions', o.id)}
          />
        </Block>
      )}

      {/* KILOMETERS */}
      {hasKms && (
        <Block title="Kilometer Driven" isCollapsed={!!collapsed.kms} onToggle={() => toggleSection('kms')}>
          <div className="slider-range-labels">
            <span>0 kms</span>
            <span>{kmsMax.toLocaleString('en-IN')} kms</span>
          </div>
          <input
            type="range"
            min="0"
            max={kmsMax}
            step={isBike ? 1000 : 5000}
            value={filters.maxKms}
            onChange={(e) => setFilters((p) => ({ ...p, maxKms: Number(e.target.value), popularKmChip: null }))}
            className="filter-range-slider"
          />
          <div className="slider-current-val">
            Driven up to: <strong>{filters.maxKms.toLocaleString('en-IN')} km</strong>
          </div>
        </Block>
      )}

      {/* OWNERSHIP */}
      {ownershipOptions.length > 0 && (
        <Block title="Ownership" isCollapsed={!!collapsed.ownership} onToggle={() => toggleSection('ownership')}>
          <CheckGroup
            singleColumn
            options={ownershipOptions}
            isChecked={(o) => filters.ownerships.includes(o.id)}
            onToggle={(o) => toggleArrayItem('ownerships', o.id)}
          />
        </Block>
      )}

      {/* BODY TYPE */}
      {bodyOptions.length > 0 && (
        <Block title="Body Type" isCollapsed={!!collapsed.bodyType} onToggle={() => toggleSection('bodyType')}>
          <CheckGroup
            options={bodyOptions}
            isChecked={(o) => filters.bodyTypes.includes(o.id)}
            onToggle={(o) => toggleArrayItem('bodyTypes', o.id)}
          />
        </Block>
      )}

      {/* LISTED BY (only when both Admin and Business have added vehicles) */}
      {showSources && (
        <Block title="Listed By" isCollapsed={!!collapsed.source} onToggle={() => toggleSection('source')}>
          <div className="filter-checkbox-grid" style={{ gridTemplateColumns: '1fr' }}>
            {['All Vehicles', 'Admin Listed', 'Business Listed'].map((s) => (
              <label key={s} className="filter-checkbox-item">
                <input
                  type="radio"
                  name="sellerTypeRadio"
                  checked={s.startsWith('All') ? filters.sellerType.startsWith('All') : filters.sellerType === s}
                  onChange={() => setFilters((p) => ({ ...p, sellerType: s }))}
                />
                <span>{s}</span>
              </label>
            ))}
          </div>
        </Block>
      )}

      {/* RTO */}
      {rtoOptions.length > 0 && (
        <Block title="RTO" isCollapsed={!!collapsed.rto} onToggle={() => toggleSection('rto')}>
          <CheckGroup
            options={rtoOptions}
            isChecked={(o) => filters.rtoStates.includes(o.id)}
            onToggle={(o) => toggleArrayItem('rtoStates', o.id)}
          />
        </Block>
      )}

      {/* SEATS */}
      {seatOptions.length > 0 && (
        <Block title="Seats" isCollapsed={!!collapsed.seats} onToggle={() => toggleSection('seats')}>
          <CheckGroup
            options={seatOptions}
            isChecked={(o) => filters.seats.includes(Number(o.id))}
            onToggle={(o) => toggleSeatItem(Number(o.id))}
          />
        </Block>
      )}
    </aside>
  );
}
