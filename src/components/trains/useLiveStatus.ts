'use client';

import { useEffect, useState } from 'react';
import type { RouteMapLive } from './TrainLiveRouteMap';

/** Re-reads the train position every 30 seconds. Keeps the last value when offline. */
export function useLiveStatus(trainNumber: string, initial: RouteMapLive | null) {
  const [live, setLive] = useState(initial);

  useEffect(() => {
    setLive(initial);
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/trains/${encodeURIComponent(trainNumber)}/live`, { cache: 'no-store' });
        const data = await res.json();
        if (!cancelled && res.ok && data.live) setLive(data.live);
      } catch {
        /* offline: keep what we have */
      }
    };
    load();
    const timer = setInterval(load, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [trainNumber, initial]);

  return live;
}
