'use client';

import { useEffect, useState } from 'react';
import { locateOnRoute } from '@/lib/locateOnRoute';
import type { RouteMapLive, RouteMapStop } from './TrainLiveRouteMap';

/** Tracks the train from the phone's own GPS. Needs no internet, only location permission. */
export function useGpsTrain(trainNumber: string, stops: RouteMapStop[]) {
  const [enabled, setEnabled] = useState(false);
  const [live, setLive] = useState<RouteMapLive | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setLive(null);
    setMessage('');
    if (!enabled || stops.length < 2) return;
    if (!navigator.geolocation) {
      setMessage('This device cannot share its location.');
      return;
    }
    setMessage('Waiting for GPS...');
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const at = locateOnRoute(coords.latitude, coords.longitude, stops);
        if (!at) {
          setLive(null);
          setMessage('You are not on this train route.');
          return;
        }
        const headline = at.between
          ? `${Math.round(at.kmToNext)} km to ${at.next.stationName}`
          : `At ${at.current.stationName}`;
        setMessage(headline);
        setLive({
          trainNumber,
          currentStationCode: at.current.stationCode,
          currentStationName: at.current.stationName,
          currentStopOrder: at.current.stopOrder,
          nextStationCode: at.next.stationCode,
          nextStationName: at.next.stationName,
          delayMinutes: 0,
          statusLabel: 'On Time',
          source: 'GPS',
          updatedAt: Date.now(),
          isBetweenStations: at.between,
          segmentProgress: at.progress,
          liveLat: coords.latitude,
          liveLng: coords.longitude,
          speedKmh: coords.speed == null ? undefined : Math.round(coords.speed * 3.6),
          statusHeadline: headline,
        });
      },
      (err) => setMessage(err.code === 1 ? 'Allow location access to use GPS tracking.' : 'No GPS signal yet. Try near a window.'),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 }
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [enabled, trainNumber, stops]);

  return { enabled, toggle: () => setEnabled((v) => !v), live, message };
}
