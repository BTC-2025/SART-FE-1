'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, MapPin, Layers, MessageSquareText, Share2 } from 'lucide-react';

function format12hTime(hhmm?: string, delayMins = 0): string {
  if (!hhmm || hhmm === '--') return '--';
  const m = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return hhmm;
  const total = (Number(m[1]) * 60 + Number(m[2]) + Math.max(0, delayMins)) % 1440;
  const h24 = Math.floor(total / 60);
  const mins = String(total % 60).padStart(2, '0');
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mins} ${suffix}`;
}

export interface RouteMapStop {
  stopOrder: number;
  stationCode: string;
  stationName: string;
  stateCode: string;
  arrivalTime: string;
  departureTime: string;
  haltMinutes: number;
  distanceKm: number;
  lat: number;
  lng: number;
}

export interface RouteMapLive {
  trainNumber: string;
  currentStationCode: string;
  currentStationName: string;
  currentStopOrder: number;
  nextStationCode: string;
  nextStationName: string;
  delayMinutes: number;
  statusLabel: 'On Time' | 'Delayed' | 'Diverted route';
  source: 'NTES' | 'CROWDSOURCED' | 'SCHEDULE' | 'GPS';
  updatedAt: number;
  isBetweenStations?: boolean;
  segmentProgress?: number;
  liveLat?: number;
  liveLng?: number;
  etaNextMins?: number;
  statusHeadline?: string;
  speedKmh?: number;
}

interface TrainLiveRouteMapProps {
  trainNumber: string;
  trainName: string;
  stops: RouteMapStop[];
  routePath?: [number, number][];
  initialLive?: RouteMapLive | null;
  /** Position from the phone's GPS; wins over the server estimate. */
  gpsLive?: RouteMapLive | null;
}

function computeBearingDeg(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return (brng + 360) % 360;
}

function snapToTrack(lat: number, lng: number, track: [number, number][]): [number, number] {
  if (!Array.isArray(track) || track.length < 2) return [lat, lng];
  let bestLat = lat;
  let bestLng = lng;
  let bestDistSq = Infinity;
  for (let i = 0; i < track.length - 1; i += 1) {
    const [aLat, aLng] = track[i];
    const [bLat, bLng] = track[i + 1];
    const dLat = bLat - aLat;
    const dLng = bLng - aLng;
    const lenSq = dLat * dLat + dLng * dLng;
    const t = lenSq > 1e-10 ? Math.max(0, Math.min(1, ((lat - aLat) * dLat + (lng - aLng) * dLng) / lenSq)) : 0;
    const pLat = aLat + t * dLat;
    const pLng = aLng + t * dLng;
    const distSq = (lat - pLat) ** 2 + (lng - pLng) ** 2;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestLat = pLat;
      bestLng = pLng;
    }
  }
  // Snap if within ~15km (0.15 deg) of the railway track line
  return bestDistSq <= 0.15 * 0.15 ? [bestLat, bestLng] : [lat, lng];
}

export default function TrainLiveRouteMap({
  trainNumber,
  trainName,
  stops,
  routePath,
  initialLive = null,
  gpsLive = null,
}: TrainLiveRouteMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const tileLayerRef = useRef<any>(null);
  const layerGroupRef = useRef<any>(null);

  const [serverLive, setLive] = useState<RouteMapLive | null>(initialLive);
  const [fetchedRoutePath, setFetchedRoutePath] = useState<[number, number][] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const live = gpsLive || serverLive;

  useEffect(() => {
    if (Array.isArray(routePath) && routePath.length > 2) return;
    let active = true;
    fetch(`/api/trains/${encodeURIComponent(trainNumber)}/map-route`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && Array.isArray(d?.routePath) && d.routePath.length > 2) {
          setFetchedRoutePath(d.routePath);
        }
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [trainNumber, routePath]);
  const [mapStyle, setMapStyle] = useState<'satellite' | 'roadmap'>('satellite');

  const fetchLive = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/trains/${encodeURIComponent(trainNumber)}/live`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok && data.success && data.live) {
        setLive(data.live);
      }
    } catch {
      /* ignore */
    } finally {
      setRefreshing(false);
    }
  }, [trainNumber]);

  useEffect(() => {
    if (!initialLive) {
      fetchLive();
    } else {
      setLive(initialLive);
    }
    const interval = setInterval(fetchLive, 30000);
    return () => clearInterval(interval);
  }, [trainNumber, initialLive, fetchLive]);

  // Build Google Maps Satellite Transit URL matching the user's reference URL
  const googleMapsUrl = useMemo(() => {
    if (!stops || stops.length < 2) return 'https://www.google.com/maps';
    const origin = encodeURIComponent(`${stops[0].stationName} railway station`);
    const dest = encodeURIComponent(`${stops[stops.length - 1].stationName} railway station`);
    const mid = stops[Math.floor(stops.length / 2)];
    return `https://www.google.com/maps/dir/${origin}/${dest}/@${mid.lat},${mid.lng},9z/data=!3m1!1e3!4m2!4m1!3e3`;
  }, [stops]);

  useEffect(() => {
    let cancelled = false;

    async function initOrUpdateMap() {
      if (!mapContainerRef.current || stops.length === 0) return;

      const L = (await import('leaflet')).default;
      if (cancelled) return;

      if (!document.getElementById('sart-leaflet-css')) {
        const link = document.createElement('link');
        link.id = 'sart-leaflet-css';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }

      if (!document.getElementById('sart-leaflet-label-css')) {
        const style = document.createElement('style');
        style.id = 'sart-leaflet-label-css';
        style.textContent =
          '.sart-map-station-label{background:transparent!important;border:none!important;box-shadow:none!important;padding:0!important}.sart-map-station-label::before{display:none!important}';
        document.head.appendChild(style);
      }

      const tileUrl =
        mapStyle === 'satellite'
          ? 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}'
          : 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';

      if (!mapInstanceRef.current) {
        const map = L.map(mapContainerRef.current, {
          zoomControl: true,
          attributionControl: false,
        });
        tileLayerRef.current = L.tileLayer(tileUrl, { maxZoom: 19 }).addTo(map);
        mapInstanceRef.current = map;
        layerGroupRef.current = L.layerGroup().addTo(map);
      } else if (tileLayerRef.current) {
        tileLayerRef.current.setUrl(tileUrl);
      }

      const map = mapInstanceRef.current;
      const group = layerGroupRef.current;
      group.clearLayers();

      const activeTrackPath =
        Array.isArray(routePath) && routePath.length > 2
          ? routePath
          : Array.isArray(fetchedRoutePath) && fetchedRoutePath.length > 2
            ? fetchedRoutePath
            : stops.map((s) => [s.lat, s.lng] as [number, number]);
      const latLngs: [number, number][] = activeTrackPath;

      // Google Maps style blue route polyline following exact railway track coordinates
      L.polyline(latLngs, {
        color: '#2563eb',
        weight: 3.5,
        opacity: 0.95,
      }).addTo(group);

      // Small crisp white directional chevrons spaced along each segment
      for (let i = 0; i < stops.length - 1; i += 1) {
        const a = stops[i];
        const b = stops[i + 1];
        const bearing = computeBearingDeg(a.lat, a.lng, b.lat, b.lng);
        const segDist = Math.hypot(b.lat - a.lat, b.lng - a.lng);
        const steps = Math.max(2, Math.min(8, Math.round(segDist * 10)));
        for (let k = 1; k < steps; k += 1) {
          const t = k / steps;
          if (t < 0.14 || t > 0.86) continue;
          const lat = a.lat + (b.lat - a.lat) * t;
          const lng = a.lng + (b.lng - a.lng) * t;
          const arrowIcon = L.divIcon({
            className: 'sart-train-arrow-icon',
            html: `<div style="transform: rotate(${bearing}deg); display:flex; align-items:center; justify-content:center; width:10px; height:10px;">
              <svg viewBox="0 0 12 12" width="8" height="8" fill="#ffffff" style="filter: drop-shadow(0 1px 2px rgba(0,0,0,0.85));">
                <polygon points="6,1 11,10 6,7.5 1,10" />
              </svg>
            </div>`,
            iconSize: [10, 10],
            iconAnchor: [5, 5],
          });
          L.marker([lat, lng], { icon: arrowIcon, interactive: false }).addTo(group);
        }
      }

      const trainSvg = (size: number, color = '#ffffff') =>
        `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${color}">
          <path d="M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h2l2-2h4l2 2h2v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-4-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm3.5-6H6V6h5v5zm5.5 6c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-6h-5V6h5v5z"/>
        </svg>`;

      // Station markers + Live Train teardrop marker (matching Image 2)
      const currentCode = live?.currentStationCode || stops[0].stationCode;
      const isBetween = Boolean(live?.isBetweenStations);
      stops.forEach((stop) => {
        const isCurrentStationPin = !isBetween && stop.stationCode === currentCode;
        const iconHtml = isCurrentStationPin
          ? `<div style="position:relative; width:38px; height:44px; display:flex; flex-direction:column; align-items:center;">
              <div style="width:36px; height:36px; border-radius:50%; background:#0284c7; border:3px solid #ffffff; box-shadow:0 4px 12px rgba(0,0,0,0.65); display:flex; align-items:center; justify-content:center;">
                ${trainSvg(19, '#ffffff')}
              </div>
              <div style="width:0; height:0; border-left:7px solid transparent; border-right:7px solid transparent; border-top:9px solid #ffffff; margin-top:-2px;"></div>
            </div>`
          : `<div style="width:22px; height:22px; border-radius:50%; background:#1e40af; border:2px solid #ffffff; box-shadow:0 2px 6px rgba(0,0,0,0.65); display:flex; align-items:center; justify-content:center;">
              ${trainSvg(12, '#ffffff')}
            </div>`;

        const markerIcon = L.divIcon({
          className: 'sart-train-station-marker',
          html: iconHtml,
          iconSize: isCurrentStationPin ? [38, 44] : [22, 22],
          iconAnchor: isCurrentStationPin ? [19, 42] : [11, 11],
        });

        const [snappedLat, snappedLng] =
          activeTrackPath.length > 2 ? snapToTrack(stop.lat, stop.lng, activeTrackPath) : [stop.lat, stop.lng];

        L.marker([snappedLat, snappedLng], { icon: markerIcon, zIndexOffset: isCurrentStationPin ? 500 : 0 })
          .bindTooltip(
            `<div style="background: rgba(15,23,42,0.88); color: #ffffff; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 700; border: 1px solid rgba(255,255,255,0.25); white-space: nowrap;">${stop.stationName} (${stop.stationCode})</div>`,
            {
              permanent: true,
              direction: 'bottom',
              offset: [0, 8],
              className: 'sart-map-station-label',
            }
          )
          .addTo(group);
      });

      // When actively traveling between two stations, place the live moving train pin at [liveLat, liveLng]
      if (isBetween && typeof live?.liveLat === 'number' && typeof live?.liveLng === 'number') {
        const movingIcon = L.divIcon({
          className: 'sart-train-station-marker',
          html: `<div style="position:relative; width:40px; height:46px; display:flex; flex-direction:column; align-items:center;">
            <div style="width:38px; height:38px; border-radius:50%; background:#0284c7; border:3px solid #ffffff; box-shadow:0 0 0 6px rgba(2,132,199,0.35), 0 4px 14px rgba(0,0,0,0.7); display:flex; align-items:center; justify-content:center;">
              ${trainSvg(20, '#ffffff')}
            </div>
            <div style="width:0; height:0; border-left:7px solid transparent; border-right:7px solid transparent; border-top:9px solid #ffffff; margin-top:-2px;"></div>
          </div>`,
          iconSize: [40, 46],
          iconAnchor: [20, 44],
        });
        const [liveSnappedLat, liveSnappedLng] =
          activeTrackPath.length > 2
            ? snapToTrack(live.liveLat, live.liveLng, activeTrackPath)
            : [live.liveLat, live.liveLng];
        L.marker([liveSnappedLat, liveSnappedLng], { icon: movingIcon, zIndexOffset: 700 })
          .bindTooltip(live.statusHeadline || `${trainNumber} Live`, { direction: 'top', offset: [0, -42] })
          .addTo(group);
      }

      const bounds = L.latLngBounds(latLngs);
      map.fitBounds(bounds, {
        paddingTopLeft: [45, 50],
        paddingBottomRight: [260, 45],
      });
    }

    initOrUpdateMap();

    return () => {
      cancelled = true;
    };
  }, [stops, routePath, fetchedRoutePath, live?.currentStationCode, live?.liveLat, live?.liveLng, mapStyle]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const currentIdx = Math.max(
    0,
    stops.findIndex((s) => s.stationCode === (live?.currentStationCode || stops[0]?.stationCode))
  );
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [isSheetCollapsed, setIsSheetCollapsed] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      if (mapInstanceRef.current && typeof mapInstanceRef.current.invalidateSize === 'function') {
        mapInstanceRef.current.invalidateSize();
      }
    }, 60);
    return () => clearTimeout(t);
  }, [isSheetCollapsed]);

  const minsAgo = live?.updatedAt
    ? Math.max(0, Math.round((Date.now() - live.updatedAt) / 60000))
    : 0;

  const delayMins = Number(live?.delayMinutes || 0);
  const curStop = stops[currentIdx];
  const nextIdx = Math.min(currentIdx + 1, Math.max(0, stops.length - 1));
  const nextStop = stops[nextIdx];
  const destStop = stops[stops.length - 1];
  const segProg = typeof live?.segmentProgress === 'number' ? live.segmentProgress : 0.5;
  const segDist = Math.max(0, (nextStop?.distanceKm || 0) - (curStop?.distanceKm || 0));
  const remNextKm = live?.isBetweenStations
    ? Math.max(1, Math.round(segDist * (1 - segProg)))
    : segDist;
  const currentDistKm = live?.isBetweenStations
    ? Math.round((curStop?.distanceKm || 0) + segDist * segProg)
    : (curStop?.distanceKm || 0);
  const remDestKm = Math.max(0, (destStop?.distanceKm || 0) - currentDistKm);
  const exactProgressPct =
    stops.length > 1
      ? Math.min(
          100,
          Math.max(
            2,
            Math.round(
              ((currentIdx + (live?.isBetweenStations ? segProg : 0)) / (stops.length - 1)) * 100
            )
          )
        )
      : 0;
  const headerHeadline =
    live?.isBetweenStations && nextStop
      ? `${remNextKm} km to ${nextStop.stationName}`
      : live?.statusHeadline || `At ${curStop?.stationName || ''}`;

  const handleShare = async () => {
    const text = `${trainNumber} ${trainName} - ${headerHeadline} (${delayMins > 0 ? `Delayed by ${delayMins} mins` : 'On Time'})`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: `${trainNumber} Live Status`, text });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setActionMsg('Live status copied to clipboard');
        setTimeout(() => setActionMsg(null), 2500);
      }
    } catch {
      // Ignore user cancel
    }
  };

  const handleFeedback = () => {
    setActionMsg('Thanks for your live train status feedback!');
    setTimeout(() => setActionMsg(null), 2500);
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-700 bg-[#0b1320] text-white shadow-xl">
      {/* Map Area: Google Maps Satellite + Transit Direction Overlay */}
      <div
        className={`relative w-full transition-all duration-200 ${
          isSheetCollapsed ? 'h-[480px] sm:h-[540px]' : 'h-[280px] sm:h-[310px]'
        }`}
      >
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        {/* Left Satellite / Road Layer Toggle */}
        <button
          type="button"
          onClick={() => setMapStyle((s) => (s === 'satellite' ? 'roadmap' : 'satellite'))}
          className="absolute bottom-3 left-3 z-[400] px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-slate-900 text-xs font-bold shadow-lg flex items-center gap-1.5 cursor-pointer border border-slate-300"
        >
          <Layers className="w-3.5 h-3.5 text-[#2A1373]" />
          <span>{mapStyle === 'satellite' ? 'Satellite View' : 'Map View'}</span>
        </button>

        {/* Floating Google Maps Callout Card */}
        <div className="absolute top-3 right-3 z-[400] max-w-[270px] bg-white text-slate-900 rounded-xl shadow-2xl p-3 border border-slate-200 space-y-1">
          <div className="text-xs font-extrabold text-slate-900 truncate">
            {trainNumber}: {trainName}
          </div>
          <div className="text-xs font-semibold text-slate-700">
            {live?.statusHeadline || `Departed ${live?.currentStationName || stops[0]?.stationName}`}
          </div>
          <div
            className={`text-xs font-bold ${
              (live?.delayMinutes || 0) >= 10 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {(live?.delayMinutes || 0) > 0
              ? `Delayed by ${live?.delayMinutes} minutes at ${live?.currentStationName}`
              : live?.source === 'NTES' || live?.source === 'CROWDSOURCED' ? 'Running On Time' : 'Delay information not available'}
          </div>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 pt-1 text-xs font-bold text-blue-600 hover:underline"
          >
            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
            <span>View in Google Maps</span>
          </a>
        </div>
      </div>

      {/* Bottom Live Status & Transit Timeline Sheet */}
      <div
        className={`bg-[#1b2232] px-4 border-t border-slate-800 transition-all duration-200 ${
          isSheetCollapsed ? 'py-2' : 'pt-2 pb-4 space-y-3'
        }`}
      >
        <button
          type="button"
          onClick={() => setIsSheetCollapsed((v) => !v)}
          title={isSheetCollapsed ? 'Show live status card' : 'Hide live status card (map only)'}
          aria-label={isSheetCollapsed ? 'Expand live status card' : 'Collapse live status card'}
          className="w-full py-1.5 flex items-center justify-center cursor-pointer group"
        >
          <span className="w-12 h-1.5 bg-slate-500/80 group-hover:bg-slate-300 rounded-full transition-colors" />
        </button>

        {!isSheetCollapsed && (
          <>
            <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div
              className={`text-sm sm:text-base font-bold truncate ${
                delayMins > 0 ? 'text-[#f87171]' : 'text-emerald-400'
              }`}
            >
              {headerHeadline}
            </div>
            <div className="text-xs text-slate-300">
              {minsAgo <= 1 ? 'Updated few seconds ago' : `Updated ${minsAgo} minutes ago`}
            </div>
          </div>

          <button
            type="button"
            onClick={fetchLive}
            disabled={refreshing}
            title="Refresh Live Train Location"
            className="w-10 h-10 rounded-full bg-[#93c5fd] hover:bg-[#60a5fa] text-slate-900 flex items-center justify-center shadow-lg cursor-pointer shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Route Progress Card */}
        {stops.length > 1 && (
          <div className="bg-[#1c1f24] rounded-xl overflow-hidden border border-slate-700/70">
            <div className="p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-100 gap-2">
                <span className="truncate">{stops[0].stationName}</span>
                <span className="truncate text-right">{destStop.stationName}</span>
              </div>

              <div className="relative h-4 flex items-center">
                <div className="w-full h-1 bg-slate-200/90 rounded-full relative">
                  <div
                    className="h-full bg-[#22c55e] rounded-full transition-all duration-300"
                    style={{ width: `${exactProgressPct}%` }}
                  />
                </div>
                <div className="absolute left-0 w-3 h-3 rounded-full bg-[#22c55e]" />
                <div
                  className="absolute -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#22c55e] ring-[3px] ring-white shadow"
                  style={{ left: `${exactProgressPct}%` }}
                />
                <div className="absolute right-0 w-3 h-3 rounded-full bg-white" />
              </div>
            </div>

            <div className="border-t border-slate-700/70 grid grid-cols-2 divide-x divide-slate-700/70 text-center py-3 px-2">
              <div className="px-2 min-w-0">
                <div className="text-[11px] text-slate-300 font-medium">Next Stop</div>
                <div className="text-xs sm:text-sm font-bold text-white truncate mt-1">
                  {nextStop?.stationName || live?.nextStationName}
                </div>
                <div className="text-[11px] text-slate-200 font-medium mt-1">
                  {remNextKm}km - {format12hTime(nextStop?.arrivalTime, delayMins)}
                </div>
              </div>

              <div className="px-2 min-w-0">
                <div className="text-[11px] text-slate-300 font-medium">To Reach</div>
                <div className="text-xs sm:text-sm font-bold text-white truncate mt-1">
                  {destStop.stationName}
                </div>
                <div className="text-[11px] text-slate-200 font-medium mt-1">
                  {remDestKm}km - {format12hTime(destStop.arrivalTime, delayMins)}
                </div>
              </div>
            </div>

            <div
              className={`text-white text-center py-2 px-3 text-xs font-semibold ${
                delayMins > 0 ? 'bg-[#b91c1c]' : 'bg-[#15803d]'
              }`}
            >
              {delayMins > 0
                ? `Delayed by ${delayMins} ${delayMins === 1 ? 'minute' : 'minutes'} at ${curStop?.stationName || live?.currentStationName}`
                : `On Time at ${curStop?.stationName || live?.currentStationName}`}
            </div>
          </div>
        )}

        {/* Feedback & Share Pill Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-0.5">
          <button
            type="button"
            onClick={handleFeedback}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#2a3242] hover:bg-[#343e52] text-white text-xs font-semibold transition cursor-pointer"
          >
            <MessageSquareText className="w-4 h-4 text-slate-200" />
            <span>Feedback</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#2a3242] hover:bg-[#343e52] text-white text-xs font-semibold transition cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-slate-200" />
            <span>Share</span>
          </button>
        </div>

        {actionMsg && (
          <div className="text-center text-[11px] text-sky-300 font-medium">
            {actionMsg}
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
}
