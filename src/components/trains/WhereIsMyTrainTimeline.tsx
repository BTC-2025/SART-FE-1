'use client';

import React, { useState } from 'react';
import { TrainFront, MapPin } from 'lucide-react';
import { RouteMapLive, RouteMapStop } from './TrainLiveRouteMap';

function parseHhMmToMins(hhmm?: string): number | null {
  if (!hhmm || hhmm === '--' || hhmm === 'Start' || hhmm === 'End') return null;
  const m = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function formatMinsToHhMm(totalMins: number): string {
  const wrapped = ((Math.round(totalMins) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const mm = String(wrapped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function addMinutesToHhMm(hhmm: string, delayMins: number): string {
  if (!hhmm || hhmm === '--' || hhmm === 'Start' || hhmm === 'End' || delayMins <= 0) {
    return hhmm;
  }
  const m = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return hhmm;
  const total = (Number(m[1]) * 60 + Number(m[2]) + delayMins) % 1440;
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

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
          const delayMins = Number(live?.delayMinutes || 0);

          return (
            <div key={stop.stationCode} className="relative">
              <div
                className={`grid grid-cols-12 items-center px-4 py-3 text-xs ${
                  isCurrentStation ? 'bg-blue-50/70' : ''
                }`}
              >
                {/* Arrival Time */}
                <div className="col-span-3 font-semibold text-slate-700">
                  {stop.arrivalTime === '--' ? (
                    <div className={isPassed || isCurrentStation ? 'text-emerald-700 font-bold' : ''}>
                      Start
                    </div>
                  ) : delayMins > 0 ? (
                    <div className="flex flex-col leading-tight">
                      <span className="line-through text-slate-400 text-[10px] font-medium">
                        {stop.arrivalTime}
                      </span>
                      <span className="text-rose-600 font-bold">
                        {addMinutesToHhMm(stop.arrivalTime, delayMins)}
                      </span>
                    </div>
                  ) : (
                    <div className={isPassed || isCurrentStation ? 'text-emerald-700 font-bold' : ''}>
                      {stop.arrivalTime}
                    </div>
                  )}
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
                  {stop.departureTime === '--' ? (
                    <div className={isPassed || isDepartedSegment ? 'text-emerald-700 font-bold' : ''}>
                      End
                    </div>
                  ) : delayMins > 0 ? (
                    <div className="flex flex-col items-end leading-tight">
                      <span className="line-through text-slate-400 text-[10px] font-medium">
                        {stop.departureTime}
                      </span>
                      <span className="text-rose-600 font-bold">
                        {addMinutesToHhMm(stop.departureTime, delayMins)}
                      </span>
                      <span className="text-[9.5px] text-rose-500 font-semibold">
                        +{delayMins}m delay
                      </span>
                    </div>
                  ) : (
                    <div className={isPassed || isDepartedSegment ? 'text-emerald-700 font-bold' : ''}>
                      {stop.departureTime}
                    </div>
                  )}
                </div>
              </div>

              {/* Moving Train Indicator BETWEEN two stations (shown here unless positioned after a passed sub-station) */}
              {isDepartedSegment && idx < stops.length - 1 && (() => {
                const segKey = `${stop.stationCode}-${stops[idx + 1].stationCode}-${idx}`;
                const isOpen = Boolean(expandedSegments[segKey]);
                const isLoading = Boolean(loadingSeg[segKey]);
                const subs = subStationsBySeg[segKey];
                const segSpanKm = Math.max(1, (stops[idx + 1]?.distanceKm || 0) - (stop.distanceKm || 0));
                const segProg = live?.segmentProgress ?? 0.5;
                const hasPassedSubInOpen =
                  isOpen &&
                  !isLoading &&
                  Array.isArray(subs) &&
                  subs.some((s) => ((s.distanceKm || 0) - (stop.distanceKm || 0)) / segSpanKm <= segProg);
                if (hasPassedSubInOpen) return null;
                return (
                  <div className="bg-blue-50/90 border-y border-blue-100 px-4 py-2 grid grid-cols-12 items-center">
                    <div className="col-span-3" />
                    <div className="col-span-6 flex items-center gap-2.5">
                      <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md animate-pulse shrink-0">
                        <TrainFront className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-[11px] font-extrabold text-blue-900 truncate">
                        Traveling to {stops[idx + 1].stationName}
                      </div>
                    </div>
                    <div className="col-span-3" />
                  </div>
                );
              })()}

              {/* Blank Clickable Between-Stations Row to Expand Intermediate Sub-Stations */}
              {idx < stops.length - 1 && (() => {
                const segKey = `${stop.stationCode}-${stops[idx + 1].stationCode}-${idx}`;
                const isOpen = Boolean(expandedSegments[segKey]);
                const isLoading = Boolean(loadingSeg[segKey]);
                const subs = subStationsBySeg[segKey];
                return (
                  <div className="bg-slate-50/40 border-t border-slate-100">
                    {(!isOpen || isLoading) && (
                      <button
                        type="button"
                        onClick={() => toggleSegmentSubStations(idx)}
                        title="Click to show sub-stations"
                        aria-label={`Toggle sub-stations between ${stop.stationName} and ${stops[idx + 1].stationName}`}
                        className="w-full grid grid-cols-12 items-center px-4 py-1 hover:bg-slate-100/80 transition cursor-pointer"
                      >
                        <div className="col-span-3" />
                        <div className="col-span-6 flex items-center gap-3">
                          <div className="w-6 flex justify-center shrink-0">
                            <div className={`w-1 h-4 ${idx < currentIdx ? 'bg-blue-600' : 'bg-slate-200'}`} />
                          </div>
                          {isLoading && (
                            <span className="text-[10px] text-slate-400">Loading...</span>
                          )}
                        </div>
                        <div className="col-span-3" />
                      </button>
                    )}

                    {isOpen && !isLoading && (
                      <div
                        onClick={() => toggleSegmentSubStations(idx)}
                        title="Click to hide sub-stations"
                        className="divide-y divide-slate-100/80 bg-white/80 cursor-pointer"
                      >
                        {(!subs || subs.length === 0) ? (
                          <div className="px-4 py-2 text-[10.5px] text-slate-400 text-center">
                            No intermediate sub-stations found between {stop.stationCode} and {stops[idx + 1].stationCode}.
                          </div>
                        ) : (
                          (() => {
                            const nextStop = stops[idx + 1];
                            const segSpanKm = Math.max(1, (nextStop?.distanceKm || 0) - (stop.distanceKm || 0));
                            const segProg = live?.segmentProgress ?? 0.5;
                            let lastPassedSubIdx = -1;
                            subs.forEach((s, sIdx) => {
                              const f = Math.min(1, Math.max(0, ((s.distanceKm || 0) - (stop.distanceKm || 0)) / segSpanKm));
                              if (f <= segProg) lastPassedSubIdx = sIdx;
                            });

                            return subs.map((sub, subIdx) => {
                              const depA = parseHhMmToMins(stop.departureTime) ?? parseHhMmToMins(stop.arrivalTime);
                              let arrB = parseHhMmToMins(nextStop?.arrivalTime) ?? parseHhMmToMins(nextStop?.departureTime);
                              if (depA !== null && arrB !== null && arrB < depA) arrB += 1440;
                              const frac = Math.min(1, Math.max(0, ((sub.distanceKm || 0) - (stop.distanceKm || 0)) / segSpanKm));
                              const subSchedMins = depA !== null && arrB !== null ? depA + (arrB - depA) * frac : null;
                              const subEffMins = subSchedMins !== null ? subSchedMins + delayMins : null;

                              const curStop = stops[currentIdx];
                              const nextCurStop = stops[Math.min(currentIdx + 1, stops.length - 1)];
                              const curA = parseHhMmToMins(curStop?.departureTime) ?? parseHhMmToMins(curStop?.arrivalTime);
                              let curB = parseHhMmToMins(nextCurStop?.arrivalTime) ?? parseHhMmToMins(nextCurStop?.departureTime);
                              if (curA !== null && curB !== null && curB < curA) curB += 1440;
                              let trainEffMins =
                                curA !== null
                                  ? (isBetween && curB !== null
                                      ? curA + (curB - curA) * segProg
                                      : curA) + delayMins
                                  : null;
                              if (trainEffMins !== null && subEffMins !== null && idx < currentIdx && trainEffMins < subEffMins) {
                                trainEffMins += 1440;
                              }

                              const isPassedSub =
                                idx < currentIdx ||
                                (idx === currentIdx && isBetween && frac <= segProg);
                              const isPast10Mins =
                                isPassedSub &&
                                trainEffMins !== null &&
                                subEffMins !== null &&
                                trainEffMins - subEffMins >= 10;

                              return (
                                <React.Fragment key={sub.code}>
                                  <div className="grid grid-cols-12 items-center px-4 py-2 text-[11px] text-slate-600">
                                    <div className="col-span-3 text-[10px] text-slate-400 font-medium">
                                      {sub.distanceKm} km
                                    </div>
                                    <div className="col-span-6 flex items-center gap-3">
                                      <div className="w-6 flex justify-center shrink-0">
                                        <div className={`w-2 h-2 rounded-full ${isPassedSub ? 'bg-blue-400' : 'bg-slate-300'}`} />
                                      </div>
                                      <div className="min-w-0">
                                        <div className="font-semibold text-slate-700 truncate">{sub.name}</div>
                                        <div className="text-[9.5px] text-slate-400">{sub.code}</div>
                                      </div>
                                    </div>
                                    <div className="col-span-3 text-right text-[11px] font-semibold">
                                      {isPast10Mins || subEffMins === null ? (
                                        <span className="text-slate-400">-- --</span>
                                      ) : (
                                        <span className={delayMins > 0 ? 'text-rose-600 font-bold' : isPassedSub ? 'text-emerald-700 font-bold' : 'text-slate-700'}>
                                          {formatMinsToHhMm(subEffMins)}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {isDepartedSegment && subIdx === lastPassedSubIdx && (
                                    <div className="bg-blue-50/90 border-y border-blue-100 px-4 py-2 grid grid-cols-12 items-center">
                                      <div className="col-span-3" />
                                      <div className="col-span-6 flex items-center gap-2.5">
                                        <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md animate-pulse shrink-0">
                                          <TrainFront className="w-3.5 h-3.5" />
                                        </div>
                                        <div className="text-[11px] font-extrabold text-blue-900 truncate">
                                          Traveling to {stops[idx + 1].stationName}
                                        </div>
                                      </div>
                                      <div className="col-span-3" />
                                    </div>
                                  )}
                                </React.Fragment>
                              );
                            });
                          })()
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
