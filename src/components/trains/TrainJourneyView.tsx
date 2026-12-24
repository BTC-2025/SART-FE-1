'use client';

import React, { useEffect, useState } from 'react';
import TrainLiveRouteMap, { RouteMapLive, RouteMapStop } from './TrainLiveRouteMap';
import WhereIsMyTrainTimeline from './WhereIsMyTrainTimeline';
import { useGpsTrain } from './useGpsTrain';
import { useLiveStatus } from './useLiveStatus';
import TrainMovingStatus from './TrainMovingStatus';

interface Props {
  trainNumber: string;
  trainName: string;
  stops: RouteMapStop[];
  live: RouteMapLive | null;
}

/** Station list + Google map + GPS button for one train. */
export default function TrainJourneyView({ trainNumber, trainName, stops, live: initialLive }: Props) {
  const live = useLiveStatus(trainNumber, initialLive);
  const gps = useGpsTrain(trainNumber, stops);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
        <button type="button" onClick={gps.toggle} className="px-4 py-2 rounded-xl bg-[#2A1373] text-white cursor-pointer">
          {gps.enabled ? 'Stop GPS tracking' : 'I am on this train (use GPS)'}
        </button>
        <span className="text-slate-700">{gps.enabled ? gps.message : 'Without GPS, the position is estimated from the timetable.'}</span>
        {!online && <span className="text-amber-700">Offline: station list and GPS still work, map images may not load.</span>}
      </div>
      <TrainMovingStatus stops={stops} live={gps.live || live} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5">
          <WhereIsMyTrainTimeline trainNumber={trainNumber} trainName={trainName} stops={stops} live={gps.live || live} />
        </div>
        <div className="lg:col-span-7">
          <TrainLiveRouteMap trainNumber={trainNumber} trainName={trainName} stops={stops} initialLive={live} gpsLive={gps.live} />
        </div>
      </div>
    </div>
  );
}
