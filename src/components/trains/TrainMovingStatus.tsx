'use client';

import React, { useEffect, useState } from 'react';
import type { RouteMapLive, RouteMapStop } from './TrainLiveRouteMap';

interface Props {
  stops: RouteMapStop[];
  live: RouteMapLive | null;
}

/** "Moving / Stopped" card: last station, next station, speed and how fresh the data is. */
export default function TrainMovingStatus({ stops, live }: Props) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);

  if (!live || stops.length === 0) return null;

  const headline = live.statusHeadline || '';
  const gps = live.source === 'GPS';
  const moving = gps && live.speedKmh != null ? live.speedKmh > 3 : Boolean(live.isBetweenStations);
  const state = headline.startsWith('Starts at')
    ? 'Not started'
    : headline.startsWith('Arrived at')
      ? 'Journey complete'
      : moving
        ? 'Moving'
        : 'Stopped';
  const title =
    state === 'Moving'
      ? `Departed ${live.currentStationName}`
      : state === 'Stopped'
        ? live.isBetweenStations ? `Stopped after ${live.currentStationName}` : `At ${live.currentStationName}`
        : headline;

  const next = stops.find((s) => s.stationCode === live.nextStationCode);
  const showNext = (state === 'Moving' || state === 'Stopped') && next && next.stationCode !== live.currentStationCode;
  const age = Math.max(0, Math.round((now - live.updatedAt) / 1000));
  const feed = live.source === 'NTES' || live.source === 'CROWDSOURCED';

  return (
    <div role="status" className="rounded-2xl bg-slate-900 text-white p-4 space-y-1.5">
      <div className="flex items-center gap-2">
        <span className={`w-2.5 h-2.5 rounded-full ${state === 'Moving' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
        <span className="text-xs font-extrabold uppercase tracking-wide">{state}</span>
        {gps && live.speedKmh != null && <span className="text-xs font-bold text-emerald-300">{live.speedKmh} km/h</span>}
      </div>
      <div className="text-base font-extrabold">{title}</div>
      {showNext && (
        <div className="text-xs font-semibold text-slate-200">
          Next: {next.stationName}
          {!gps && live.isBetweenStations && live.etaNextMins ? ` in about ${live.etaNextMins} min` : ''}
          {next.arrivalTime !== '--' ? ` (scheduled ${next.arrivalTime})` : ''}
        </div>
      )}
      {feed && live.delayMinutes > 0 && <div className="text-xs font-bold text-rose-400">Delayed by {live.delayMinutes} min</div>}
      <div className="text-[11px] text-slate-400">
        {gps ? 'From your GPS' : feed ? `From ${live.source}` : 'Timetable estimate, not the real position'}
        {' • '}
        {age < 60 ? 'updated just now' : `updated ${Math.floor(age / 60)} min ago`}
      </div>
    </div>
  );
}
