'use client';

import React, { useEffect, useState } from 'react';
import { Search, TrainFront } from 'lucide-react';
import TrainLiveRouteMap, { RouteMapLive, RouteMapStop } from './TrainLiveRouteMap';
import WhereIsMyTrainTimeline from './WhereIsMyTrainTimeline';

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

export default function AllIndiaTrainTracker() {
  const [query, setQuery] = useState('');
  const [runningTodayOnly, setRunningTodayOnly] = useState(false);
  const [trains, setTrains] = useState<SearchTrainItem[]>([]);
  const [selectedTrain, setSelectedTrain] = useState<SearchTrainItem | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setTrains([]);
      setSelectedTrain(null);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/trains/search?q=${encodeURIComponent(trimmed)}`, {
          cache: 'no-store',
        });
        const d = await res.json();
        if (d.success && Array.isArray(d.trains)) {
          setTrains(d.trains);
          setSelectedTrain(d.trains[0] || null);
        } else {
          setTrains([]);
          setSelectedTrain(null);
        }
      } catch {
        setTrains([]);
        setSelectedTrain(null);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="space-y-4">
      {/* Search-only Header: Enter Train Number or Train Name */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-extrabold text-[#2A1373]">
            Live Train Tracker on Google Maps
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
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter Train Number or Train Name (e.g. 12007, 12673, Vande Bharat)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2A1373]"
          />
        </div>
      </div>

      {/* Empty State when no Train Number / Name entered */}
      {!query.trim() ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
          <TrainFront className="w-8 h-8 mx-auto text-[#2A1373]" />
          <div className="text-sm font-bold text-slate-800">
            Enter a Train Number or Train Name to track live
          </div>
          <p className="text-xs text-slate-500">
            Only the searched train&apos;s live Google Maps route, direction, and dynamic timings will be shown.
          </p>
        </div>
      ) : loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs font-semibold text-slate-500">
          Finding live train route and Google Maps coordinates...
        </div>
      ) : trains.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs font-semibold text-slate-500">
          No train found matching &ldquo;{query.trim()}&rdquo;.
        </div>
      ) : (
        <div className="space-y-4">
          {/* Matching trains selector with Running Today indicator */}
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
                          className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                            t.runsToday !== false
                              ? 'bg-emerald-500 text-white'
                              : 'bg-amber-500 text-white'
                          }`}
                        >
                          {t.runsToday !== false ? 'Running Today' : 'Not Today'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {activeTrain && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                    <div className="lg:col-span-5">
                      <WhereIsMyTrainTimeline
                        trainNumber={activeTrain.trainNumber}
                        trainName={activeTrain.trainName}
                        stops={activeTrain.stops}
                        live={activeTrain.live}
                      />
                    </div>
                    <div className="lg:col-span-7">
                      <TrainLiveRouteMap
                        trainNumber={activeTrain.trainNumber}
                        trainName={activeTrain.trainName}
                        stops={activeTrain.stops}
                        initialLive={activeTrain.live}
                      />
                    </div>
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
