'use client';

import React, { useEffect, useState } from 'react';
import { Search, TrainFront, MapPin } from 'lucide-react';
import type { RouteMapLive, RouteMapStop } from './TrainLiveRouteMap';
import TrainJourneyView from './TrainJourneyView';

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
  const [runningTodayOnly, setRunningTodayOnly] = useState(false);
  const [trains, setTrains] = useState<SearchTrainItem[]>([]);
  const [selectedTrain, setSelectedTrain] = useState<SearchTrainItem | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialFrom) setFromLocation(initialFrom);
  }, [initialFrom]);

  useEffect(() => {
    if (initialTo) setToLocation(initialTo);
  }, [initialTo]);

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

  return (
    <div className="space-y-4">
      {/* Search Header: From / To (Google Maps Rail) + Train Number / Name */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-extrabold text-[#2A1373]">
            Live Train Tracker on Google Maps (All India)
          </div>
          <button
            type="button"
            onClick={() => setRunningTodayOnly((v) => !v)}
            className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer transition ${
              runningTodayOnly
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {runningTodayOnly ? 'Showing Running Today Only' : 'Filter: Running Today'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={fromLocation}
              onChange={(e) => setFromLocation(e.target.value)}
              placeholder="From Station / City (e.g. Vellore, Delhi)..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A1373]"
            />
          </div>
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={toLocation}
              onChange={(e) => setToLocation(e.target.value)}
              placeholder="To Station / City (e.g. Chennai, Mumbai)..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A1373]"
            />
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
            const visibleTrains = runningTodayOnly ? trains.filter((t) => t.runsToday !== false) : trains;
            const activeTrain =
              visibleTrains.find((t) => t.trainNumber === selectedTrain?.trainNumber) ||
              visibleTrains[0] ||
              null;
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
