'use client';

import React, { useState } from 'react';
import { TrainFront, Clock, MapPin, ChevronDown, ChevronUp } from 'lucide-react';
import { RouteMapLive, RouteMapStop } from './TrainLiveRouteMap';

interface SubStationItem {
  code: string;
  name: string;
  state: string;
  lat: number;
  lng: number;
  distanceKm: number;
}

interface WhereIsMyTrainTimelineProps {
  trainNumber: string;
  trainName: string;
  stops: RouteMapStop[];
  live: RouteMapLive | null;
  onOpenMap?: () => void;
}

export default function WhereIsMyTrainTimeline({
  trainNumber,
  trainName,
  stops,
  live,
  onOpenMap,
}: WhereIsMyTrainTimelineProps) {
  const [expandedSegments, setExpandedSegments] = useState<Record<string, boolean>>({});
  const [subStationsBySeg, setSubStationsBySeg] = useState<Record<string, SubStationItem[]>>({});
  const [loadingSeg, setLoadingSeg] = useState<Record<string, boolean>>({});

  const currentIdx = Math.max(
    0,
    stops.findIndex((s) => s.stationCode === (live?.currentStationCode || stops[0]?.stationCode))
  );
  const isBetween = Boolean(live?.isBetweenStations);

  const toggleSegmentSubStations = async (idx: number) => {
    const a = stops[idx];
    const b = stops[idx + 1];
    if (!a || !b) return;
    const key = `${a.stationCode}-${b.stationCode}-${idx}`;
    const nextOpen = !expandedSegments[key];
    setExpandedSegments((prev) => ({ ...prev, [key]: nextOpen }));

    if (nextOpen && !subStationsBySeg[key] && a.lat && a.lng && b.lat && b.lng) {
      setLoadingSeg((prev) => ({ ...prev, [key]: true }));
      try {
        const qs = new URLSearchParams({
          fromLat: String(a.lat),
          fromLng: String(a.lng),
          toLat: String(b.lat),
          toLng: String(b.lng),
          fromCode: a.stationCode,
          toCode: b.stationCode,
          fromDist: String(a.distanceKm || 0),
          toDist: String(b.distanceKm || 0),
        });
        const res = await fetch(`/api/trains/substations?${qs.toString()}`, { cache: 'no-store' });
        const json = await res.json().catch(() => null);
        setSubStationsBySeg((prev) => ({
          ...prev,
          [key]: Array.isArray(json?.subStations) ? json.subStations : [],
        }));
      } catch {
        setSubStationsBySeg((prev) => ({ ...prev, [key]: [] }));
      } finally {
        setLoadingSeg((prev) => ({ ...prev, [key]: false }));
      }
    }
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm flex flex-col">
      {/* Top Header (Where is my Train style) */}
      <div className="bg-[#2A1373] text-white px-4 py-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-extrabold truncate">
            {trainNumber} • {trainName}
          </div>
          <div className="text-[11px] text-indigo-200 font-medium truncate">
            {live?.statusHeadline || `At ${stops[currentIdx]?.stationName || ''}`}
          </div>
        </div>
        {onOpenMap && (
          <button
            type="button"
            onClick={onOpenMap}
            title="Show on Google Maps"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-white" />
          </button>
        )}
      </div>

      {/* Column Headers */}
      <div className="grid grid-cols-12 px-4 py-2 bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
        <div className="col-span-3">Arrival</div>
        <div className="col-span-6">Station</div>
        <div className="col-span-3 text-right">Departure</div>
      </div>

      {/* Vertical Live Station Timeline */}
      <div className="divide-y divide-slate-100 max-h-[430px] overflow-y-auto">
        {stops.map((stop, idx) => {
          const isPassed = idx < currentIdx;
          const isCurrentStation = idx === currentIdx && !isBetween;
          const isDepartedSegment = idx === currentIdx && isBetween;

          return (
            <div key={stop.stationCode} className="relative">
              <div
                className={`grid grid-cols-12 items-center px-4 py-3 text-xs ${
                  isCurrentStation ? 'bg-blue-50/70' : ''
                }`}
              >
                {/* Arrival Time */}
                <div className="col-span-3 font-semibold text-slate-700">
                  <div className={isPassed || isCurrentStation ? 'text-emerald-700 font-bold' : ''}>
                    {stop.arrivalTime === '--' ? 'Start' : stop.arrivalTime}
                  </div>
                  <div className="text-[10px] text-slate-400">{stop.distanceKm} km</div>
                </div>

                {/* Vertical Track + Station Name */}
                <div className="col-span-6 flex items-center gap-3 relative">
                  <div className="relative flex flex-col items-center justify-center w-6 shrink-0">
                    {idx > 0 && (
                      <div
                        className={`w-1 h-4 -mt-4 ${
                          idx <= currentIdx ? 'bg-blue-600' : 'bg-slate-200'
                        }`}
                      />
                    )}
                    {isCurrentStation ? (
                      <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md ring-4 ring-blue-200 z-10">
                        <TrainFront className="w-3.5 h-3.5" />
                      </div>
                    ) : (
                      <div
                        className={`w-3.5 h-3.5 rounded-full border-2 z-10 ${
                          idx <= currentIdx
                            ? 'bg-blue-600 border-blue-600'
                            : 'bg-white border-slate-400'
                        }`}
                      />
                    )}
                    {idx < stops.length - 1 && (
                      <div
                        className={`w-1 h-4 -mb-4 ${
                          idx < currentIdx || isDepartedSegment ? 'bg-blue-600' : 'bg-slate-200'
                        }`}
                      />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">
                      {stop.stationName}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {stop.stationCode}
                      {stop.haltMinutes > 0 ? ` • ${stop.haltMinutes}m halt` : ''}
                    </div>
                  </div>
                </div>

                {/* Departure Time */}
                <div className="col-span-3 text-right font-semibold text-slate-700">
                  <div className={isPassed || isDepartedSegment ? 'text-emerald-700 font-bold' : ''}>
                    {stop.departureTime === '--' ? 'End' : stop.departureTime}
                  </div>
                </div>
              </div>

              {/* Moving Train Indicator BETWEEN two stations */}
              {isDepartedSegment && idx < stops.length - 1 && (
                <div className="bg-blue-50/90 border-y border-blue-100 px-4 py-2 flex items-center gap-3">
                  <div className="w-3/12 text-[10px] font-bold text-blue-700">
                    {Math.round((live?.segmentProgress || 0.5) * 100)}% way
                  </div>
                  <div className="w-6/12 flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md animate-pulse shrink-0">
                      <TrainFront className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-[11px] font-extrabold text-blue-900 truncate">
                      Traveling to {stops[idx + 1].stationName}
                    </div>
                  </div>
                  <div className="w-3/12 text-right text-[10px] font-bold text-emerald-700 flex items-center justify-end gap-1">
                    <Clock className="w-3 h-3" />
                    {live?.etaNextMins ? `${live.etaNextMins}m` : ''}
                  </div>
                </div>
              )}

              {/* Clickable Between-Stations Row to Expand Intermediate Sub-Stations */}
              {idx < stops.length - 1 && (() => {
                const segKey = `${stop.stationCode}-${stops[idx + 1].stationCode}-${idx}`;
                const isOpen = Boolean(expandedSegments[segKey]);
                const isLoading = Boolean(loadingSeg[segKey]);
                const subs = subStationsBySeg[segKey];
                return (
                  <div className="bg-slate-50/60 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => toggleSegmentSubStations(idx)}
                      className="w-full grid grid-cols-12 items-center px-4 py-1.5 text-[10.5px] text-slate-500 hover:bg-indigo-50/60 hover:text-[#2A1373] transition cursor-pointer"
                    >
                      <div className="col-span-3 text-left font-medium">
                        {Math.max(0, (stops[idx + 1].distanceKm || 0) - (stop.distanceKm || 0))} km
                      </div>
                      <div className="col-span-6 flex items-center gap-3">
                        <div className="w-6 flex justify-center shrink-0">
                          <div className={`w-1 h-4 ${idx < currentIdx ? 'bg-blue-600' : 'bg-slate-300'}`} />
                        </div>
                        <span className="inline-flex items-center gap-1 font-semibold">
                          {isOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          {isLoading
                            ? 'Loading sub-stations...'
                            : subs
                              ? `${subs.length} intermediate sub-stations`
                              : 'Show sub-stations'}
                        </span>
                      </div>
                      <div className="col-span-3 text-right text-[10px] text-slate-400">
                        {isOpen ? 'Hide' : 'View'}
                      </div>
                    </button>

                    {isOpen && !isLoading && (
                      <div className="divide-y divide-slate-100/80 bg-white/80">
                        {(!subs || subs.length === 0) ? (
                          <div className="px-4 py-2 text-[10.5px] text-slate-400 text-center">
                            No intermediate sub-stations found between {stop.stationCode} and {stops[idx + 1].stationCode}.
                          </div>
                        ) : (
                          subs.map((sub) => (
                            <div key={sub.code} className="grid grid-cols-12 items-center px-4 py-2 text-[11px] text-slate-600">
                              <div className="col-span-3 text-[10px] text-slate-400 font-medium">
                                {sub.distanceKm} km
                              </div>
                              <div className="col-span-6 flex items-center gap-3">
                                <div className="w-6 flex justify-center shrink-0">
                                  <div className={`w-2 h-2 rounded-full ${idx < currentIdx ? 'bg-blue-400' : 'bg-slate-300'}`} />
                                </div>
                                <div className="min-w-0">
                                  <div className="font-semibold text-slate-700 truncate">{sub.name}</div>
                                  <div className="text-[9.5px] text-slate-400">{sub.code} • Non-stop / Sub-station</div>
                                </div>
                              </div>
                              <div className="col-span-3 text-right text-[10px] text-slate-400">
                                Passes
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          );
        })}
      </div>

      {/* Bottom Live Summary Strip */}
      <div className="bg-slate-900 text-white px-4 py-2.5 text-xs flex items-center justify-between gap-2">
        <span className="font-semibold truncate">
          {live?.statusHeadline || `Departed ${stops[currentIdx]?.stationName}`}
        </span>
        <span className="px-2 py-0.5 rounded bg-emerald-600 text-[10px] font-bold shrink-0">
          {live?.source === 'GPS' ? 'Your GPS' : live?.source === 'NTES' || live?.source === 'CROWDSOURCED' ? live.statusLabel : 'Timetable estimate'}
        </span>
      </div>
    </div>
  );
}
