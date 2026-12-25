'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Search, TrainFront, MapPin, Calendar, ChevronDown } from 'lucide-react';
import type { RouteMapLive, RouteMapStop } from './TrainLiveRouteMap';
import TrainJourneyView from './TrainJourneyView';

interface StationSuggestion {
  code: string;
  name: string;
  state: string;
  lat: number;
  lng: number;
}

type DateFilterMode = 'ALL' | 'TODAY' | 'TOMORROW' | 'CALENDAR';
const DAY_CODES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateLabel(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

interface SearchTrainItem {
  trainNumber: string;
  trainName: string;
  type: string;
  sourceStation: string;
  destinationStation: string;
  runningDays: string[];
  runsToday?: boolean;
  todayCode?: string;
  stopsCount: number;
  stops: RouteMapStop[];
  live: RouteMapLive;
}

interface AllIndiaTrainTrackerProps {
  initialFrom?: string;
  initialTo?: string;
}

export default function AllIndiaTrainTracker({
  initialFrom = '',
  initialTo = '',
}: AllIndiaTrainTrackerProps) {
  const [query, setQuery] = useState('');
  const [fromLocation, setFromLocation] = useState(initialFrom);
  const [toLocation, setToLocation] = useState(initialTo);
  const [dateFilterMode, setDateFilterMode] = useState<DateFilterMode>('ALL');
  const [customDate, setCustomDate] = useState<string>(() => getTodayIso());
  const [showDateModal, setShowDateModal] = useState(false);
  const [fromSuggestions, setFromSuggestions] = useState<StationSuggestion[]>([]);
  const [toSuggestions, setToSuggestions] = useState<StationSuggestion[]>([]);
  const [activeField, setActiveField] = useState<'from' | 'to' | null>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const [trains, setTrains] = useState<SearchTrainItem[]>([]);
  const [selectedTrain, setSelectedTrain] = useState<SearchTrainItem | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialFrom) setFromLocation(initialFrom);
  }, [initialFrom]);

  useEffect(() => {
    if (initialTo) setToLocation(initialTo);
  }, [initialTo]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setActiveField(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (activeField !== 'from') return;
    const q = fromLocation.trim();
    if (!q) {
      setFromSuggestions([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/trains/stations?q=${encodeURIComponent(q)}`);
        const d = await res.json();
        if (d.success && Array.isArray(d.stations)) {
          setFromSuggestions(d.stations);
        }
      } catch {
        setFromSuggestions([]);
      }
    }, 180);
    return () => clearTimeout(t);
  }, [fromLocation, activeField]);

  useEffect(() => {
    if (activeField !== 'to') return;
    const q = toLocation.trim();
    if (!q) {
      setToSuggestions([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/trains/stations?q=${encodeURIComponent(q)}`);
        const d = await res.json();
        if (d.success && Array.isArray(d.stations)) {
          setToSuggestions(d.stations);
        }
      } catch {
        setToSuggestions([]);
      }
    }, 180);
    return () => clearTimeout(t);
  }, [toLocation, activeField]);

  const hasSearchInput = Boolean(query.trim() || (fromLocation.trim() && toLocation.trim()));

  useEffect(() => {
    const trimmed = query.trim();
    const fromTrim = fromLocation.trim();
    const toTrim = toLocation.trim();

    if (!trimmed && !(fromTrim && toTrim)) {
      setTrains([]);
      setSelectedTrain(null);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      const mergedMap = new Map<string, SearchTrainItem>();

      try {
        // 1. Google Maps DirectionsService (TransitMode.RAIL) for live trains & stations across all India
        if (fromTrim && toTrim && typeof window !== 'undefined' && (window as any).google?.maps?.DirectionsService) {
          try {
            const gMaps = (window as any).google.maps;
            const svc = new gMaps.DirectionsService();
            const dirRes: any = await new Promise((resolve) => {
              svc.route(
                {
                  origin: `${fromTrim}, India`,
                  destination: `${toTrim}, India`,
                  travelMode: gMaps.TravelMode.TRANSIT,
                  transitOptions: { modes: [gMaps.TransitMode.RAIL] },
                  provideRouteAlternatives: true,
                },
                (result: any, status: string) => resolve(status === 'OK' ? result : null)
              );
            });

            if (dirRes && Array.isArray(dirRes.routes)) {
              dirRes.routes.forEach((route: any, rIdx: number) => {
                const leg = route.legs?.[0];
                const transitSteps = (leg?.steps || []).filter(
                  (st: any) => st.travel_mode === 'TRANSIT' && st.transit
                );
                if (transitSteps.length === 0) return;

                const mainStep = transitSteps[0];
                const line = mainStep.transit?.line;
                const trNo = String(line?.short_name || `GM${1200 + rIdx}`).replace(/[^A-Za-z0-9]/g, '');
                const trName = String(line?.name || `${fromTrim} → ${toTrim} Rail`);
                const stops: RouteMapStop[] = [];

                transitSteps.forEach((st: any, sIdx: number) => {
                  const depStop = st.transit?.departure_stop;
                  const arrStop = st.transit?.arrival_stop;
                  if (depStop) {
                    stops.push({
                      stopOrder: stops.length + 1,
                      stationCode: String(depStop.name || 'ORG').slice(0, 4).toUpperCase(),
                      stationName: String(depStop.name || fromTrim),
                      stateCode: 'IN',
                      arrivalTime: sIdx === 0 ? '--' : (st.transit?.departure_time?.text || '--'),
                      departureTime: st.transit?.departure_time?.text || '--',
                      haltMinutes: 2,
                      distanceKm: sIdx * 120,
                      lat: typeof depStop.location?.lat === 'function' ? depStop.location.lat() : 13.0827,
                      lng: typeof depStop.location?.lng === 'function' ? depStop.location.lng() : 80.2707,
                    });
                  }
                  if (arrStop) {
                    stops.push({
                      stopOrder: stops.length + 1,
                      stationCode: String(arrStop.name || 'DST').slice(0, 4).toUpperCase(),
                      stationName: String(arrStop.name || toTrim),
                      stateCode: 'IN',
                      arrivalTime: st.transit?.arrival_time?.text || '--',
                      departureTime: sIdx === transitSteps.length - 1 ? '--' : (st.transit?.arrival_time?.text || '--'),
                      haltMinutes: 2,
                      distanceKm: (sIdx + 1) * 120,
                      lat: typeof arrStop.location?.lat === 'function' ? arrStop.location.lat() : 12.9716,
                      lng: typeof arrStop.location?.lng === 'function' ? arrStop.location.lng() : 77.5946,
                    });
                  }
                });

                if (stops.length >= 2) {
                  const first = stops[0];
                  const next = stops[1];
                  mergedMap.set(trNo, {
                    trainNumber: trNo,
                    trainName: trName,
                    type: 'RAIL',
                    sourceStation: first.stationName,
                    destinationStation: stops[stops.length - 1].stationName,
                    runningDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
                    runsToday: true,
                    stopsCount: stops.length,
                    stops,
                    live: {
                      trainNumber: trNo,
                      currentStationCode: first.stationCode,
                      currentStationName: first.stationName,
                      currentStopOrder: first.stopOrder,
                      nextStationCode: next.stationCode,
                      nextStationName: next.stationName,
                      delayMinutes: 0,
                      statusLabel: 'On Time',
                      source: 'NTES',
                      updatedAt: Date.now(),
                      liveLat: first.lat,
                      liveLng: first.lng,
                      statusHeadline: `Google Maps Live Rail • ${first.stationName} → ${stops[stops.length - 1].stationName}`,
                    },
                  });
                }
              });
            }
          } catch { }
        }

        // 2. Also query /api/trains/search for Train Number / Name / From -> To
        const params = new URLSearchParams();
        if (trimmed) params.set('q', trimmed);
        if (fromTrim) params.set('from', fromTrim);
        if (toTrim) params.set('to', toTrim);

        const res = await fetch(`/api/trains/search?${params.toString()}`, {
          cache: 'no-store',
        });
        const d = await res.json();
        if (d.success && Array.isArray(d.trains)) {
          d.trains.forEach((tr: SearchTrainItem) => {
            if (!mergedMap.has(tr.trainNumber)) {
              mergedMap.set(tr.trainNumber, tr);
            }
          });
        }

        const finalList = Array.from(mergedMap.values());
        setTrains(finalList);
        setSelectedTrain(finalList[0] || null);
      } catch {
        setTrains([]);
        setSelectedTrain(null);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, fromLocation, toLocation]);

  const dateButtonLabel =
    dateFilterMode === 'ALL'
      ? 'All Dates'
      : dateFilterMode === 'TODAY'
      ? 'Today'
      : dateFilterMode === 'TOMORROW'
      ? 'Tomorrow'
      : formatDateLabel(customDate);

  const originStationTitle =
    fromLocation.trim() || selectedTrain?.sourceStation || 'Origin Station';

  const targetDayCode = (() => {
    if (dateFilterMode === 'ALL') return null;
    if (dateFilterMode === 'TODAY') return DAY_CODES[new Date().getDay()];
    if (dateFilterMode === 'TOMORROW') return DAY_CODES[(new Date().getDay() + 1) % 7];
    const parsed = new Date(`${customDate}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : DAY_CODES[parsed.getDay()];
  })();

  return (
    <div className="space-y-4">
      {/* Search Header: From / To (Google Maps Rail) + Train Number / Name */}
      <div ref={searchBoxRef} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-extrabold text-[#2A1373]">
            Live Train Tracker on Google Maps (All India)
          </div>
          <button
            type="button"
            onClick={() => setShowDateModal(true)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition inline-flex items-center gap-1.5 ${
              dateFilterMode !== 'ALL'
                ? 'bg-[#2A1373] text-white border-[#2A1373]'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{dateButtonLabel}</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={fromLocation}
              onFocus={() => setActiveField('from')}
              onChange={(e) => {
                setFromLocation(e.target.value);
                setActiveField('from');
              }}
              placeholder="From Station / City (e.g. Vellore, Delhi)..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A1373]"
            />
            {activeField === 'from' && fromSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100">
                {fromSuggestions.map((st) => (
                  <button
                    key={`${st.code}-${st.name}`}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setFromLocation(st.name);
                      setActiveField(null);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-indigo-50/70 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{st.name}</div>
                      {st.state && (
                        <div className="text-[10px] text-slate-500 truncate">{st.state}</div>
                      )}
                    </div>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-[#2A1373] text-[10px] font-extrabold shrink-0">
                      {st.code}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={toLocation}
              onFocus={() => setActiveField('to')}
              onChange={(e) => {
                setToLocation(e.target.value);
                setActiveField('to');
              }}
              placeholder="To Station / City (e.g. Chennai, Mumbai)..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A1373]"
            />
            {activeField === 'to' && toSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-50 bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100">
                {toSuggestions.map((st) => (
                  <button
                    key={`${st.code}-${st.name}`}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setToLocation(st.name);
                      setActiveField(null);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-indigo-50/70 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{st.name}</div>
                      {st.state && (
                        <div className="text-[10px] text-slate-500 truncate">{st.state}</div>
                      )}
                    </div>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-[#2A1373] text-[10px] font-extrabold shrink-0">
                      {st.code}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Or Train Number / Name..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A1373]"
            />
          </div>
        </div>
      </div>

      {/* Choose Date Modal (Image 3 style) */}
      {showDateModal && (
        <div
          className="fixed inset-0 z-[1000] bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowDateModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl overflow-hidden bg-[#1e2533] text-white shadow-2xl border border-slate-700"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#273247] px-5 py-4 text-center space-y-1 border-b border-slate-700">
              <div className="text-xs text-slate-300 font-medium">
                Choose the date when the train starts from
              </div>
              <div className="text-sm font-bold text-white truncate">
                {originStationTitle}
              </div>
            </div>

            <div className="p-4 space-y-2.5">
              {(
                [
                  { id: 'ALL', label: 'All Dates' },
                  { id: 'TODAY', label: 'Today' },
                  { id: 'TOMORROW', label: 'Tomorrow' },
                  { id: 'CALENDAR', label: 'Choose from Calendar' },
                ] as { id: DateFilterMode; label: string }[]
              ).map((opt) => {
                const checked = dateFilterMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setDateFilterMode(opt.id);
                      if (opt.id !== 'CALENDAR') {
                        setShowDateModal(false);
                      }
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 text-left transition cursor-pointer"
                  >
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        checked ? 'border-sky-400' : 'border-slate-400'
                      }`}
                    >
                      {checked && <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />}
                    </span>
                    <span className="text-sm font-semibold text-slate-100">{opt.label}</span>
                  </button>
                );
              })}

              {dateFilterMode === 'CALENDAR' && (
                <div className="px-3 pt-1 pb-2 flex items-center gap-2">
                  <input
                    type="date"
                    value={customDate}
                    onChange={(e) => {
                      if (e.target.value) {
                        setCustomDate(e.target.value);
                        setShowDateModal(false);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#141923] border border-slate-600 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>
              )}
            </div>

            <div className="border-t border-slate-700 px-5 py-3 flex justify-center">
              <button
                type="button"
                onClick={() => setShowDateModal(false)}
                className="text-sm font-bold text-slate-200 hover:text-white px-6 py-1 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Empty State when no search entered (No default trains shown) */}
      {!hasSearchInput ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
          <TrainFront className="w-8 h-8 mx-auto text-[#2A1373]" />
          <div className="text-sm font-bold text-slate-800">
            Enter From &amp; To locations or a Train Number to track live on Google Maps
          </div>
          <p className="text-xs text-slate-500">
            No default trains are shown. Search any route or train across India to view live Google Maps rail stations and direction.
          </p>
        </div>
      ) : loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs font-semibold text-slate-500">
          Finding live trains &amp; stations on Google Maps...
        </div>
      ) : trains.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs font-semibold text-slate-500">
          No live train found for this search. Try entering From &amp; To cities or an exact train number.
        </div>
      ) : (
        <div className="space-y-4">
          {(() => {
            const visibleTrains = targetDayCode
              ? trains.filter((t) => {
                  if (dateFilterMode === 'TODAY' && t.runsToday === false) return false;
                  if (Array.isArray(t.runningDays) && t.runningDays.length > 0) {
                    return t.runningDays.some((d) =>
                      String(d).toUpperCase().startsWith(targetDayCode)
                    );
                  }
                  return true;
                })
              : trains;
            const activeTrain =
              visibleTrains.find((t) => t.trainNumber === selectedTrain?.trainNumber) ||
              visibleTrains[0] ||
              null;
            if (visibleTrains.length === 0) {
              return (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
                  <div className="text-xs font-semibold text-slate-600">
                    No trains running on <span className="font-bold text-[#2A1373]">{dateButtonLabel}</span> for this route.
                  </div>
                  <button
                    type="button"
                    onClick={() => setDateFilterMode('ALL')}
                    className="px-4 py-1.5 rounded-full bg-[#2A1373] text-white text-xs font-bold cursor-pointer"
                  >
                    Show All Dates
                  </button>
                </div>
              );
            }
            return (
              <>
                <div className="flex flex-wrap gap-2">
                  {visibleTrains.map((t) => {
                    const active = activeTrain?.trainNumber === t.trainNumber;
                    return (
                      <button
                        key={t.trainNumber}
                        type="button"
                        onClick={() => setSelectedTrain(t)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition flex items-center gap-2 ${
                          active
                            ? 'bg-[#2A1373] text-white border-[#2A1373]'
                            : 'bg-white text-slate-800 border-slate-200 hover:border-[#2A1373]'
                        }`}
                      >
                        <span>
                          {t.trainNumber} • {t.trainName} ({t.sourceStation} → {t.destinationStation})
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            t.runsToday === false
                              ? 'bg-amber-500 text-white'
                              : active
                              ? 'bg-emerald-400 text-slate-900'
                              : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {t.runsToday === false ? 'Not Today' : 'Running Today'}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {activeTrain ? (
                  <TrainJourneyView
                    trainNumber={activeTrain.trainNumber}
                    trainName={activeTrain.trainName}
                    stops={activeTrain.stops}
                    live={activeTrain.live}
                  />
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs font-semibold text-slate-500">
                    None of the matching trains run today. Disable &ldquo;Showing Running Today Only&rdquo; to inspect schedule.
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}
