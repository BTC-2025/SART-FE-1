'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import './TrainBookingView.css';
import './trains/TrainRedRailStyles.css';
import BusBookingView from './BusBookingView';
import BikeBookingView from './BikeBookingView';
import AutoBookingView from './AutoBookingView';
import CarBookingView from './CarBookingView';
import FlightBookingView from './FlightBookingView';
import HelicopterBookingView from './helicopter/HelicopterBookingView';
import ShipBookingView from './ship/ShipBookingView';
import MetroBookingApp from './metro/MetroBookingApp';
import TrainPassengerDetailsModal from './TrainPassengerDetails';
import { useSartStore } from '@/store/useSartStore';

import {
  TrainClassOption,
  TrainItem,
  BikeStopItem,
  CityLocation,
  POPULAR_CITIES,
  INDIAN_STATIONS,
  INITIAL_TRAINS,
  EXPANDED_CORRIDOR_TRAINS,
  ALL_CHENNAI_BANGALORE_TRAINS,
  getCorridorTrains
} from './trainData';

import TrainSearchBar from './trains/TrainSearchBar';
import TrainFilterSidebar from './trains/TrainFilterSidebar';
import TrainCard from './trains/TrainCard';
import TrainRouteModal from './trains/TrainRouteModal';
import TrainScheduleModal from './trains/TrainScheduleModal';
import TrainAvailabilityCalendarModal from './trains/TrainAvailabilityCalendarModal';
import AllIndiaTrainTracker from './trains/AllIndiaTrainTracker';
import TatkalLockSimulator from './trains/TatkalLockSimulator';
import TourBuilderView from './trains/TourBuilderView';
import { TrainApi } from '@/apis/trainApi';

export type { TrainClassOption, TrainItem, BikeStopItem, CityLocation };
export { POPULAR_CITIES, INDIAN_STATIONS, INITIAL_TRAINS, EXPANDED_CORRIDOR_TRAINS, ALL_CHENNAI_BANGALORE_TRAINS, getCorridorTrains };

export type RideMode = 'bike' | 'auto' | 'car' | 'bus' | 'train' | 'flight' | 'helicopter' | 'ship' | 'metro' | 'tour';

export function getRideModeFromPath(urlPath?: string, fallbackMode?: RideMode): RideMode {
  if (typeof window !== 'undefined') {
    const sp = new URLSearchParams(window.location.search);
    const m = (sp.get('mode') || sp.get('vehicle'))?.toLowerCase();
    if (m === 'tour') return 'tour';
    if (m === 'metro') return 'metro';
    if (m === 'helicopter' || m === 'heli' || m === 'chopper') return 'helicopter';
    if (m === 'ship' || m === 'boat' || m === 'cruise' || m === 'ferry') return 'ship';
    if (m === 'flight' || m === 'filght') return 'flight';
    if (m === 'bus') return 'bus';
    if (m === 'train') return 'train';
    if (m === 'car' || m === 'cab') return 'car';
    if (m === 'auto') return 'auto';
    if (m === 'bike' || m === 'bick') return 'bike';
  }

  const p = typeof window !== 'undefined' && window.location.pathname ? window.location.pathname : urlPath || '';
  const lower = p.toLowerCase();

  if (/(?:^|\/)tour(?:\/|$|\?)/.test(lower)) return 'tour';
  if (/(?:^|\/)metro(?:\/|$|\?)/.test(lower)) return 'metro';
  if (/(?:^|\/)helicopter(?:\/|$|\?)/.test(lower) || /(?:^|\/)heli(?:\/|$|\?)/.test(lower) || /(?:^|\/)chopper(?:\/|$|\?)/.test(lower)) return 'helicopter';
  if (/(?:^|\/)ship(?:\/|$|\?)/.test(lower) || /(?:^|\/)cruise(?:\/|$|\?)/.test(lower) || /(?:^|\/)ferry(?:\/|$|\?)/.test(lower)) return 'ship';
  if (/(?:^|\/)bus(?:\/|$|\?)/.test(lower)) return 'bus';
  if (/(?:^|\/)flight(?:\/|$|\?)/.test(lower) || /(?:^|\/)filght(?:\/|$|\?)/.test(lower)) return 'flight';
  if (/(?:^|\/)car(?:\/|$|\?)/.test(lower) || /(?:^|\/)cab(?:\/|$|\?)/.test(lower)) return 'car';
  if (/(?:^|\/)auto(?:\/|$|\?)/.test(lower)) return 'auto';
  if (/(?:^|\/)bike(?:\/|$|\?)/.test(lower) || /(?:^|\/)bick(?:\/|$|\?)/.test(lower)) return 'bike';
  if (/(?:^|\/)train(?:\/|$|\?)/.test(lower)) return 'train';

  if (fallbackMode) return fallbackMode;
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('sart_active_ride_mode') as RideMode;
    if (['bike', 'auto', 'car', 'bus', 'train', 'flight', 'helicopter', 'ship', 'metro', 'tour'].includes(stored)) {
      return stored;
    }
  }
  return 'bike';
}

export const INITIAL_MODE_ORDER: { id: RideMode; label: string; icon: string }[] = [
  { id: 'bike', label: 'Bike', icon: 'fa-motorcycle' },
  { id: 'auto', label: 'Auto', icon: 'fa-taxi' },
  { id: 'car', label: 'Car', icon: 'fa-car' },
  { id: 'bus', label: 'Bus', icon: 'fa-bus' },
  { id: 'train', label: 'Train', icon: 'fa-train' },
  { id: 'flight', label: 'Flight', icon: 'fa-plane' },
  { id: 'ship', label: 'Ship', icon: 'fa-ship' }
];

export default function TrainBookingView({ findVehicleOnly = false }: { findVehicleOnly?: boolean } = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const { setActiveTab, setActiveRideMode, activeRideMode: storeMode } = useSartStore();

  const [activeMode, setActiveMode] = useState<RideMode>(() => {
    if (findVehicleOnly) return 'train';
    return getRideModeFromPath(pathname, (storeMode as RideMode) || undefined);
  });
  const [tourLegMode, setTourLegMode] = useState<'BIKE' | 'AUTO' | 'CAR' | 'BUS' | 'TRAIN' | 'FLIGHT' | 'SHIP' | 'METRO' | 'VISIT_STOP'>('BIKE');
  const [isLoadingMode, setIsLoadingMode] = useState<boolean>(false);
  const activeReqIdRef = useRef<number>(0);

  const [showOtherRidesDropdown, setShowOtherRidesDropdown] = useState<boolean>(false);
  const otherRidesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (findVehicleOnly) return;
    const currentPathMode = getRideModeFromPath(pathname, (storeMode as RideMode) || undefined);
    if (currentPathMode !== activeMode) {
      setActiveMode(currentPathMode);
      if (currentPathMode !== 'tour') setActiveRideMode(currentPathMode);
    }
  }, [pathname, activeMode, setActiveRideMode, storeMode, findVehicleOnly]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (otherRidesRef.current && !otherRidesRef.current.contains(e.target as Node)) {
        setShowOtherRidesDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleModeChange = (mode: RideMode) => {
    if (activeMode === 'tour' && mode !== 'tour') {
      const upper = mode.toUpperCase();
      if (
        upper === 'BIKE' ||
        upper === 'AUTO' ||
        upper === 'CAR' ||
        upper === 'BUS' ||
        upper === 'TRAIN' ||
        upper === 'FLIGHT' ||
        upper === 'SHIP' ||
        upper === 'METRO'
      ) {
        setTourLegMode(upper);
        return;
      }
    }
    if (mode === activeMode && !isLoadingMode) return;

    setActiveMode(mode);
    if (mode !== 'tour') setActiveRideMode(mode);
    if (typeof window !== 'undefined') {
      localStorage.setItem('sart_active_ride_mode', mode);
    }

    if (!findVehicleOnly) {
      const targetUrl = `/home/ride/${mode}`;
      if (typeof window !== 'undefined') {
        window.history.pushState({ mode }, '', targetUrl);
      }
      router.push(targetUrl);
    }

    const reqId = ++activeReqIdRef.current;
    setIsLoadingMode(true);
    setTimeout(() => {
      if (reqId === activeReqIdRef.current) {
        setIsLoadingMode(false);
      }
    }, 180);
  };

  const formatStationName = (name: string) => name.replace(/\s*-\s*[A-Z0-9]+$/i, '').trim();

  const [source, setSource] = useState(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const s = sp.get('source');
      if (s) return s;
    }
    return '';
  });

  const [destination, setDestination] = useState(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const d = sp.get('destination');
      if (d) return d;
    }
    return '';
  });

  const [dateOfJourney, setDateOfJourney] = useState(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const dt = sp.get('date');
      if (dt) return dt;
    }
    const today = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${String(today.getDate()).padStart(2, '0')} ${months[today.getMonth()]}, ${today.getFullYear()}`;
  });

  const [selectedDay, setSelectedDay] = useState(() => String(new Date().getDate()).padStart(2, '0'));

  const handleSwapStations = () => {
    const temp = source;
    setSource(destination);
    setDestination(temp);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const s = sp.get('source');
      const d = sp.get('destination');
      const dt = sp.get('date');
      if (s !== null) setSource(s);
      if (d !== null) setDestination(d);
      if (dt !== null) setDateOfJourney(dt);
    }
  }, [pathname]);

  const [showCalendarPicker, setShowCalendarPicker] = useState(false);
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth());
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());
  const calendarRef = useRef<HTMLDivElement>(null);
  const sourceRef = useRef<HTMLDivElement>(null);
  const destRef = useRef<HTMLDivElement>(null);

  const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (calendarRef.current && !calendarRef.current.contains(e.target as Node)) {
        setShowCalendarPicker(false);
      }
      if (sourceRef.current && !sourceRef.current.contains(e.target as Node)) {
        setShowSourceDropdown(false);
      }
      if (destRef.current && !destRef.current.contains(e.target as Node)) {
        setShowDestDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleCalendarPicker = () => {
    const parts = dateOfJourney.split(' ');
    if (parts.length >= 3) {
      const monthPart = parts[1].replace(',', '').trim().toLowerCase();
      const mIdx = MONTH_SHORT.findIndex((m) => m.toLowerCase() === monthPart);
      if (mIdx !== -1) setCalMonth(mIdx);
      const yr = parseInt(parts[2]);
      if (!isNaN(yr)) setCalYear(yr);
    }
    setShowCalendarPicker((prev) => !prev);
  };

  const handleSelectDate = (dayNum: number, monthIdx = calMonth, yr = calYear) => {
    const formattedDay = String(dayNum).padStart(2, '0');
    const newDateStr = `${formattedDay} ${MONTH_SHORT[monthIdx]}, ${yr}`;
    setDateOfJourney(newDateStr);
    setSelectedDay(String(dayNum));
    setShowCalendarPicker(false);
  };

  const [showSourceDropdown, setShowSourceDropdown] = useState(false);
  const [showDestDropdown, setShowDestDropdown] = useState(false);
  const [sourceOnlineResults, setSourceOnlineResults] = useState<CityLocation[]>([]);
  const [destOnlineResults, setDestOnlineResults] = useState<CityLocation[]>([]);
  const [isSearchingSource, setIsSearchingSource] = useState(false);
  const [isSearchingDest, setIsSearchingDest] = useState(false);

  useEffect(() => {
    const q = formatStationName(source).trim();
    if (!q) {
      setSourceOnlineResults([]);
      setIsSearchingSource(false);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        setIsSearchingSource(true);
        const res = await fetch(`/api/places/search?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.places)) {
            const mapped: CityLocation[] = data.places;
            setSourceOnlineResults(
              mapped.filter((m) => !POPULAR_CITIES.some((p) => p.name.toLowerCase() === m.name.toLowerCase()))
            );
          }
        }
      } catch {
        /* ignore */
      } finally {
        setIsSearchingSource(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [source]);

  useEffect(() => {
    const q = formatStationName(destination).trim();
    if (!q) {
      setDestOnlineResults([]);
      setIsSearchingDest(false);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        setIsSearchingDest(true);
        const res = await fetch(`/api/places/search?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.places)) {
            const mapped: CityLocation[] = data.places;
            setDestOnlineResults(
              mapped.filter((m) => !POPULAR_CITIES.some((p) => p.name.toLowerCase() === m.name.toLowerCase()))
            );
          }
        }
      } catch {
        /* ignore */
      } finally {
        setIsSearchingDest(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [destination]);

  const [sortBy, setSortBy] = useState<'Default' | 'Availability' | 'Duration' | 'Departure' | 'Arrival'>('Default');
  const [filterAvailable, setFilterAvailable] = useState(false);
  const [filterAC, setFilterAC] = useState(false);
  const [filterTatkal, setFilterTatkal] = useState(false);
  const [filterAltTrip, setFilterAltTrip] = useState(false);

  const [selectedAvailability, setSelectedAvailability] = useState<string[]>([]);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [selectedClassFilter, setSelectedClassFilter] = useState('All Classes');
  const [selectedQuotaFilter, setSelectedQuotaFilter] = useState('GENERAL');
  const [selectedQuota, setSelectedQuota] = useState<'general' | 'tatkal' | 'ladies' | 'senior'>('general');
  const [tatkalTimingInfo, setTatkalTimingInfo] = useState<{ acOpen: boolean; slOpen: boolean; currentIST: string } | null>(null);

  useEffect(() => {
    if (selectedQuota !== 'tatkal' && !filterTatkal) return;
    let active = true;
    Promise.all([
      fetch('/api/trains/tatkal-status?classCode=3A', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
      fetch('/api/trains/tatkal-status?classCode=SL', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null))
    ])
      .then(([acRes, slRes]) => {
        if (!active) return;
        setTatkalTimingInfo({
          acOpen: Boolean(acRes?.isOpen),
          slOpen: Boolean(slRes?.isOpen),
          currentIST: acRes?.currentISTTime || slRes?.currentISTTime || ''
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedQuota, filterTatkal]);
  const [selectedDepTimeRanges, setSelectedDepTimeRanges] = useState<string[]>([]);
  const [selectedArrTimeRanges, setSelectedArrTimeRanges] = useState<string[]>([]);
  const [selectedDepStations, setSelectedDepStations] = useState<string[]>([]);
  const [selectedArrStations, setSelectedArrStations] = useState<string[]>([]);
  const [selectedTrainTypes, setSelectedTrainTypes] = useState<string[]>([]);
  const [freeCancel, setFreeCancel] = useState(false);

  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({
    quickFilters: true,
    ticketTypes: true,
    quota: true,
    journeyClass: true,
    arrivalIn: true,
    departureFrom: true,
    trainTypes: true,
    stationsFrom: true,
    stationsTo: true
  });

  const [viewRouteTrain, setViewRouteTrain] = useState<TrainItem | null>(null);
  const [viewScheduleTrain, setViewScheduleTrain] = useState<TrainItem | null>(null);
  const [selectedTrainCardClass, setSelectedTrainCardClass] = useState<Record<string, TrainClassOption | null>>({});
  const [trainQuery, setTrainQuery] = useState('');
  const [trainSubMode, setTrainSubMode] = useState<'book' | 'tracker' | 'tatkal'>('book');
  const [bookingClassModal, setBookingClassModal] = useState<{ train: TrainItem; classOption: TrainClassOption } | null>(null);
  const [passengerName, setPassengerName] = useState('');
  const [passengerAge, setPassengerAge] = useState('');
  const [passengerBerth, setPassengerBerth] = useState('');
  const [bookingConfirmed, setBookingConfirmed] = useState(false);

  const toggleAccordion = (key: string) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const dateList = useMemo(() => {
    const list = [];
    const today = new Date();
    const daysShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (let i = 0; i < 15; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      list.push({
        num: String(d.getDate()).padStart(2, '0'),
        day: daysShort[d.getDay()],
        month: monthsShort[d.getMonth()],
        year: d.getFullYear(),
        pip: i % 2 === 0 ? 'green' : 'orange'
      });
    }
    return list;
  }, []);

  const [backendTrains, setBackendTrains] = useState<TrainItem[] | null>(null);

  // Fetch real trains from backend /api/trains/search, master catalog, & Google Maps Transit RAIL when route or trainQuery changes
  useEffect(() => {
    let isMounted = true;
    const q = trainQuery.trim();
    const hasRoute = Boolean(source.trim() && destination.trim());

    if (!hasRoute && !q) {
      setBackendTrains([]);
      return () => { isMounted = false; };
    }

    const fetchTrains = async () => {
      try {
        const cleanSrc = formatStationName(source).trim();
        const cleanDst = formatStationName(destination).trim();
        const resultsMap = new Map<string, TrainItem>();

        const addTrain = (t: TrainItem) => {
          const key = String(t.number || t.id);
          if (key && !resultsMap.has(key)) {
            resultsMap.set(key, t);
          }
        };

        // 1. Query backend /api/trains/search when From & To are entered
        if (hasRoute) {
          try {
            const data = await TrainApi.searchTrains(cleanSrc, cleanDst, dateOfJourney);
            if (Array.isArray(data)) {
              data.forEach(addTrain);
            }
          } catch { }
        }

        // 2. Query All-India /api/trains/search (supports Train Number, Name, or From -> To)
        try {
          const params = new URLSearchParams();
          if (q) params.set('q', q);
          if (cleanSrc) params.set('from', cleanSrc);
          if (cleanDst) params.set('to', cleanDst);
          const res = await fetch(`/api/trains/search?${params.toString()}`, { cache: 'no-store' });
          if (res.ok) {
            const json = await res.json();
            const list = Array.isArray(json?.trains) ? json.trains : [];
            list.forEach((tr: any) => {
              const stopsArr = Array.isArray(tr.stops) ? tr.stops : [];
              const firstStop = stopsArr[0];
              const lastStop = stopsArr[stopsArr.length - 1];
              const mapped: TrainItem = {
                id: `trn-${tr.trainNumber}`,
                number: String(tr.trainNumber),
                name: String(tr.trainName || `Train ${tr.trainNumber}`),
                runningDays: Array.isArray(tr.runningDays) ? tr.runningDays.join(' ') : 'M T W T F S S',
                departureTime: firstStop?.departureTime || '06:00',
                departureStation: firstStop?.stationName || tr.sourceStation || cleanSrc || 'Origin',
                departureStationCode: firstStop?.stationCode || tr.sourceStation || 'ORG',
                duration: '06h 30m',
                arrivalTime: lastStop?.arrivalTime || '12:30',
                arrivalStation: lastStop?.stationName || tr.destinationStation || cleanDst || 'Destination',
                arrivalStationCode: lastStop?.stationCode || tr.destinationStation || 'DST',
                distance: lastStop?.distanceKm ? `${lastStop.distanceKm} km` : '350 km',
                trainType: tr.type || 'EXP',
                classes: [
                  { code: 'SL', fare: 380, status: 'AVL 42', statusType: 'available', updated: 'Just now' },
                  { code: '3A', fare: 980, status: 'AVL 18', statusType: 'available', updated: 'Just now' },
                  { code: '2A', fare: 1420, status: 'AVL 9', statusType: 'available', updated: 'Just now' },
                  { code: 'CC', fare: 760, status: 'AVL 24', statusType: 'available', updated: 'Just now' },
                  { code: 'SL', fare: 480, status: 'AVL 12', statusType: 'available', updated: 'Just now', isTatkal: true },
                  { code: '3A', fare: 1280, status: 'AVL 6', statusType: 'available', updated: 'Just now', isTatkal: true },
                ],
                stops: stopsArr.map((s: any) => ({
                  station: s.stationName || s.stationCode,
                  code: s.stationCode,
                  arr: s.arrivalTime || '--',
                  dep: s.departureTime || '--',
                  halt: `${s.haltMinutes || 2}m`,
                  distance: `${s.distanceKm || 0} km`,
                })),
              };
              addTrain(mapped);
            });
          }
        } catch { }

        // 3. When searching by Train Number / Name, also match local master trains across all corridors
        if (q) {
          const ql = q.toLowerCase();
          [...ALL_CHENNAI_BANGALORE_TRAINS, ...EXPANDED_CORRIDOR_TRAINS, ...INITIAL_TRAINS].forEach((t) => {
            if (`${t.number} ${t.name}`.toLowerCase().includes(ql)) {
              addTrain(t);
            }
          });
        }

        // 4. Google Maps DirectionsService (TransitMode.RAIL) for any India From -> To route
        if (hasRoute && typeof window !== 'undefined' && (window as any).google?.maps?.DirectionsService) {
          try {
            const gMaps = (window as any).google.maps;
            const svc = new gMaps.DirectionsService();
            const dirRes: any = await new Promise((resolve) => {
              svc.route(
                {
                  origin: `${cleanSrc}, India`,
                  destination: `${cleanDst}, India`,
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
                const railStep = leg?.steps?.find((st: any) => st.travel_mode === 'TRANSIT' && st.transit);
                const line = railStep?.transit?.line;
                if (!railStep) return;
                const trNo = String(line?.short_name || `GM${1200 + rIdx}`).replace(/[^A-Za-z0-9]/g, '');
                const trName = String(line?.name || `${cleanSrc} - ${cleanDst} Rail Express`);
                const depTimeStr = railStep.transit?.departure_time?.text || leg?.departure_time?.text || '07:00 AM';
                const arrTimeStr = railStep.transit?.arrival_time?.text || leg?.arrival_time?.text || '01:30 PM';
                const depStop = railStep.transit?.departure_stop?.name || cleanSrc;
                const arrStop = railStep.transit?.arrival_stop?.name || cleanDst;
                addTrain({
                  id: `gmaps-${trNo}-${rIdx}`,
                  number: trNo,
                  name: trName,
                  runningDays: 'M T W T F S S',
                  departureTime: depTimeStr,
                  departureStation: depStop,
                  departureStationCode: depStop.slice(0, 3).toUpperCase(),
                  duration: leg?.duration?.text || '05h 30m',
                  arrivalTime: arrTimeStr,
                  arrivalStation: arrStop,
                  arrivalStationCode: arrStop.slice(0, 3).toUpperCase(),
                  distance: leg?.distance?.text || '300 km',
                  trainType: 'EXP',
                  classes: [
                    { code: 'SL', fare: 360, status: 'AVL 48', statusType: 'available', updated: 'Google Maps Live' },
                    { code: '3A', fare: 950, status: 'AVL 22', statusType: 'available', updated: 'Google Maps Live' },
                    { code: '2A', fare: 1390, status: 'AVL 11', statusType: 'available', updated: 'Google Maps Live' },
                    { code: 'CC', fare: 740, status: 'AVL 29', statusType: 'available', updated: 'Google Maps Live' },
                    { code: 'SL', fare: 460, status: 'AVL 10', statusType: 'available', updated: 'Google Maps Live', isTatkal: true },
                    { code: '3A', fare: 1250, status: 'AVL 5', statusType: 'available', updated: 'Google Maps Live', isTatkal: true },
                  ],
                  stops: [
                    { station: depStop, code: depStop.slice(0, 3).toUpperCase(), arr: '--', dep: depTimeStr, halt: '0m', distance: '0 km' },
                    { station: arrStop, code: arrStop.slice(0, 3).toUpperCase(), arr: arrTimeStr, dep: '--', halt: '0m', distance: leg?.distance?.text || '300 km' },
                  ],
                });
              });
            }
          } catch { }
        }

        if (isMounted) {
          setBackendTrains(Array.from(resultsMap.values()));
        }
      } catch (err) {
        if (isMounted) {
          console.warn('Train search error:', err);
          setBackendTrains([]);
        }
      }
    };

    const timer = setTimeout(fetchTrains, q ? 250 : 50);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [source, destination, dateOfJourney, trainQuery]);

  const corridorTrains = useMemo(() => {
    // If backend data is loaded (or backend is stopped/empty), strictly return backendTrains
    if (backendTrains !== null) {
      return backendTrains;
    }
    // Initial loading state: start with empty array so nothing is shown until backend responds
    return [];
  }, [backendTrains]);

  // Persistent seat adjustments: reduce AVL (e.g. 396 -> 395) or increase WL (e.g. 32 -> 33) across refreshes
  const adjustedCorridorTrains = useMemo(() => {
    if (!corridorTrains || corridorTrains.length === 0) return [];
    if (typeof window === 'undefined') return corridorTrains;

    let adjustments: any[] = [];
    try {
      const saved = localStorage.getItem('sart_train_seat_adjustments');
      if (saved) {
        adjustments = JSON.parse(saved);
      }
    } catch (_) {}

    try {
      const globalBookings = localStorage.getItem('sart_global_bookings');
      if (globalBookings) {
        const parsed = JSON.parse(globalBookings);
        if (Array.isArray(parsed)) {
          parsed.forEach((gb) => {
            if (gb.type?.toLowerCase() === 'train' && !gb.isCancelled) {
              const gbId = gb.txnId || gb.bookingId || gb.pnr;
              if (!adjustments.some((a) => a.id === gbId)) {
                adjustments.push({
                  id: gbId,
                  trainNumber: String(gb.number),
                  classCode: String(gb.classCode),
                  seatsBooked: Array.isArray(gb.passengers) ? gb.passengers.length : (Array.isArray(gb.allPassengers) ? gb.allPassengers.length : 1),
                  fare: Number(gb.price || gb.cost || 0)
                });
              }
            }
          });
        }
      }
    } catch (_) {}

    if (adjustments.length === 0) {
      return corridorTrains;
    }

    return corridorTrains.map((train) => {
      const trainDigits = String(train.number || train.id || '').replace(/\D/g, '');
      const trainAdjs = adjustments.filter((a) => {
        const aNum = String(a.trainNumber || a.number || '').trim();
        const aDigits = aNum.replace(/\D/g, '');
        if (trainDigits && aDigits && trainDigits === aDigits) return true;
        if (aNum && (aNum === String(train.number) || aNum === String(train.id))) return true;
        if (a.trainName && train.name && a.trainName.toLowerCase().trim() === train.name.toLowerCase().trim()) return true;
        if (a.title && train.name && a.title.toLowerCase().includes(train.name.toLowerCase())) return true;
        return false;
      });

      if (trainAdjs.length === 0) return train;

      const newClasses = train.classes.map((cls) => {
        const matchingAdjs = trainAdjs.filter((a) => {
          const aCode = String(a.classCode || a.subType || '').trim().toUpperCase();
          const targetCode = String(cls.code || '').trim().toUpperCase();
          if (aCode !== targetCode) {
            const cleanACode = aCode.replace(/[^A-Z0-9]/g, '');
            const cleanTCode = targetCode.replace(/[^A-Z0-9]/g, '');
            if (!cleanACode.includes(cleanTCode) && !cleanTCode.includes(cleanACode)) {
              return false;
            }
          }
          if (typeof a.isTatkal === 'boolean' && typeof cls.isTatkal === 'boolean') {
            if (a.isTatkal !== cls.isTatkal) return false;
          }
          if (a.fare && cls.fare && Math.abs(Number(a.fare) - Number(cls.fare)) > 25 && typeof a.isTatkal === 'boolean' && typeof cls.isTatkal === 'boolean') {
            return false;
          }
          return true;
        });

        if (matchingAdjs.length === 0) return cls;

        const totalBooked = matchingAdjs.reduce((sum, a) => sum + (Number(a.seatsBooked) || 1), 0);
        if (totalBooked <= 0) return cls;

        let newStatus = cls.status;
        let newStatusType = cls.statusType;

        // 1. Available seats -> REDUCE count (e.g. AVL 396 -> AVL 395, or AVL 12 -> AVL 11)
        if (cls.statusType === 'available' || cls.status.toUpperCase().includes('AVL') || cls.status.toUpperCase().includes('AVAILABLE')) {
          const numMatch = cls.status.match(/\d+/);
          if (numMatch) {
            const baseCount = parseInt(numMatch[0], 10);
            const remaining = baseCount - totalBooked;
            if (remaining > 0) {
              newStatus = cls.status.replace(/\d+/, String(remaining));
            } else {
              newStatusType = 'wl';
              newStatus = `WL ${Math.abs(remaining) + 1}`;
            }
          } else {
            const remaining = Math.max(0, 10 - totalBooked);
            newStatus = remaining > 0 ? `AVL ${remaining}` : 'WL 1';
            if (remaining <= 0) newStatusType = 'wl';
          }
        }
        // 2. Waiting list -> INCREASE count (e.g. WL 32 -> WL 33, or PQWL 3 -> PQWL 4)
        else if (cls.statusType === 'wl' || cls.status.toUpperCase().includes('WL') || cls.status.toUpperCase().includes('WAITING') || cls.status.toUpperCase().includes('PQWL') || cls.status.toUpperCase().includes('RLWL') || cls.status.toUpperCase().includes('GNWL')) {
          const numMatch = cls.status.match(/\d+/);
          if (numMatch) {
            const baseWl = parseInt(numMatch[0], 10);
            const updatedWl = baseWl + totalBooked;
            newStatus = cls.status.replace(/\d+/, String(updatedWl));
          } else {
            newStatus = `WL ${1 + totalBooked}`;
          }
        }

        return {
          ...cls,
          status: newStatus,
          statusType: newStatusType
        };
      });

      return {
        ...train,
        classes: newClasses
      };
    });
  }, [corridorTrains]);

  const availableDepartingStations = useMemo(() => {
    const map = new Map<string, string>();
    adjustedCorridorTrains.forEach((t) => map.set(t.departureStation, t.departureStationCode));
    return Array.from(map.entries()).map(([name, code]) => ({ name, code }));
  }, [adjustedCorridorTrains]);

  const availableArrivingStations = useMemo(() => {
    const map = new Map<string, string>();
    adjustedCorridorTrains.forEach((t) => map.set(t.arrivalStation, t.arrivalStationCode));
    return Array.from(map.entries()).map(([name, code]) => ({ name, code }));
  }, [adjustedCorridorTrains]);

  const parseTimeToMinutes = (timeStr: string): number => {
    if (!timeStr) return 0;
    const clean = timeStr.trim().toUpperCase();
    const isPM = clean.includes('PM');
    const isAM = clean.includes('AM');
    const parts = clean.replace(/[APM]/g, '').trim().split(':');
    let hours = parseInt(parts[0], 10) || 0;
    const minutes = parseInt(parts[1], 10) || 0;
    if (isPM && hours < 12) hours += 12;
    if (isAM && hours === 12) hours = 0;
    return hours * 60 + minutes;
  };

  const matchesTimeRange = (timeStr: string, rangeKey: string): boolean => {
    const mins = parseTimeToMinutes(timeStr);
    switch (rangeKey) {
      case 'early_morning':
        return mins >= 0 && mins < 6 * 60;
      case 'morning':
        return mins >= 6 * 60 && mins < 12 * 60;
      case 'afternoon':
        return mins >= 12 * 60 && mins < 18 * 60;
      case 'night':
        return mins >= 18 * 60 && mins <= 24 * 60;
      default:
        return true;
    }
  };

  // Only classes of the chosen quota and class that still have tickets on the selected date.
  const wantsTatkal = filterTatkal || selectedQuota === 'tatkal' || /TATKAL/.test(selectedQuotaFilter);
  const classInTopBar =
    selectedClassFilter && selectedClassFilter !== 'All Classes'
      ? (selectedClassFilter.match(/\((.*?)\)/)?.[1] || selectedClassFilter).toUpperCase()
      : '';
  const numberQuery = trainQuery.trim().toLowerCase();
  let displayedTrains = adjustedCorridorTrains
    .filter((t) => !numberQuery || `${t.number} ${t.name}`.toLowerCase().includes(numberQuery))
    .map((t) => ({
      ...t,
      classes: t.classes.filter(
        (c) =>
          c.statusType === 'available' &&
          Boolean(c.isTatkal) === wantsTatkal &&
          (!classInTopBar || c.code.toUpperCase() === classInTopBar) &&
          (selectedClasses.length === 0 || selectedClasses.includes(c.code))
      )
    }))
    .filter((t) => t.classes.length > 0);
  if (filterAvailable) displayedTrains = displayedTrains.filter((t) => t.classes.some((c) => c.statusType === 'available'));
  if (filterAC) displayedTrains = displayedTrains.filter((t) => t.classes.some((c) => ['1A', '2A', '3A', '3E', 'CC', 'EC', 'EA'].includes(c.code)));
  if (filterAltTrip) displayedTrains = displayedTrains.filter((t) => t.stops && t.stops.length > 3);
  if (selectedAvailability.length > 0) {
    displayedTrains = displayedTrains.filter((t) =>
      t.classes.some((c) => {
        if (selectedAvailability.includes('available') && c.statusType === 'available') return true;
        if (selectedAvailability.includes('rac') && (c.status.toUpperCase().includes('RAC') || c.statusType === 'update')) return true;
        if (selectedAvailability.includes('wl') && (c.statusType === 'wl' || c.status.toUpperCase().includes('WL'))) return true;
        return false;
      })
    );
  }

  if (selectedDepTimeRanges.length > 0) {
    displayedTrains = displayedTrains.filter((t) => selectedDepTimeRanges.some((r) => matchesTimeRange(t.departureTime, r)));
  }
  if (selectedArrTimeRanges.length > 0) {
    displayedTrains = displayedTrains.filter((t) => selectedArrTimeRanges.some((r) => matchesTimeRange(t.arrivalTime, r)));
  }
  if (selectedDepStations.length > 0) {
    displayedTrains = displayedTrains.filter((t) => selectedDepStations.includes(t.departureStation) || selectedDepStations.includes(t.departureStationCode));
  }
  if (selectedArrStations.length > 0) {
    displayedTrains = displayedTrains.filter((t) => selectedArrStations.includes(t.arrivalStation) || selectedArrStations.includes(t.arrivalStationCode));
  }

  if (selectedTrainTypes.length > 0) {
    displayedTrains = displayedTrains.filter((t) => {
      const isSuf = t.name.toLowerCase().includes('sf') || t.name.toLowerCase().includes('superfast') || t.departureTag === 'SUF';
      const isMex = t.name.toLowerCase().includes('exp') || t.name.toLowerCase().includes('mail') || t.departureTag === 'MEX';
      const isOther = !isSuf && !isMex;
      if (selectedTrainTypes.includes('SUF') && isSuf) return true;
      if (selectedTrainTypes.includes('MEX') && isMex) return true;
      if (selectedTrainTypes.includes('O') && isOther) return true;
      return false;
    });
  }

  if (sortBy === 'Duration') {
    displayedTrains.sort((a, b) => a.duration.localeCompare(b.duration));
  } else if (sortBy === 'Departure') {
    displayedTrains.sort((a, b) => parseTimeToMinutes(a.departureTime) - parseTimeToMinutes(b.departureTime));
  } else if (sortBy === 'Arrival') {
    displayedTrains.sort((a, b) => parseTimeToMinutes(a.arrivalTime) - parseTimeToMinutes(b.arrivalTime));
  } else if (sortBy === 'Availability') {
    displayedTrains.sort((a, b) => {
      const aAvail = a.classes.filter((c) => c.statusType === 'available').length;
      const bAvail = b.classes.filter((c) => c.statusType === 'available').length;
      return bAvail - aAvail;
    });
  }

  const handleClearAllFilters = () => {
    setFilterAvailable(false);
    setFilterAC(false);
    setFilterTatkal(false);
    setFilterAltTrip(false);
    setSelectedAvailability([]);
    setSelectedClasses([]);
    setSelectedQuota('general');
    setSelectedDepTimeRanges([]);
    setSelectedArrTimeRanges([]);
    setSelectedDepStations([]);
    setSelectedArrStations([]);
    setSelectedTrainTypes([]);
    setFreeCancel(false);
  };

  const handleConfirmTicketBooking = async (bookingMeta?: {
    passengers: any[];
    email?: string;
    phone?: string;
    irctcId?: string;
    boardingStation?: string;
    paymentDetails?: any;
  }) => {
    if (!bookingClassModal) return;
    const { train, classOption } = bookingClassModal;
    let pnr = `${Math.floor(2000000000 + Math.random() * 8000000000)}`;
    const allPax = bookingMeta?.passengers && bookingMeta.passengers.length > 0
      ? bookingMeta.passengers
      : [{ name: passengerName || 'Passenger', age: passengerAge || '25', gender: 'Male', berthPreference: passengerBerth }];

    const primaryPax = allPax[0];
    const paxNamesStr = allPax.map((p: any) => `${p.name} (${p.age || '25'}, ${p.gender || 'Male'})`).join(', ');

    // Persist booking to backend API /api/trains/confirm-booking
    try {
      const beRes = await TrainApi.confirmBooking({
        trainNumber: train.number,
        trainName: train.name,
        classCode: classOption.code,
        source: source.split('-')[0].trim(),
        sourceCode: train.departureStationCode,
        destination: destination.split('-')[0].trim(),
        destinationCode: train.arrivalStationCode,
        travelDate: dateOfJourney,
        departureTime: train.departureTime,
        arrivalTime: train.arrivalTime,
        passenger: {
          name: primaryPax.name,
          age: primaryPax.age || '25',
          gender: primaryPax.gender || 'Male',
          berthPreference: primaryPax.berthPreference
        },
        passengers: allPax.map((p: any) => ({
          name: p.name,
          age: p.age || '25',
          gender: p.gender || 'Male',
          berthPreference: p.berthPreference
        })),
        email: bookingMeta?.email,
        phone: bookingMeta?.phone,
        irctcId: bookingMeta?.irctcId,
        boardingStation: bookingMeta?.boardingStation,
        paymentDetails: bookingMeta?.paymentDetails,
        fare: (classOption.fare * allPax.length) + (freeCancel ? 50 : 0)
      });
      if (beRes?.data?.pnr) {
        pnr = beRes.data.pnr;
      }
    } catch (e) {
      console.warn('Backend train booking sync failed:', e);
    }

    const newBooking = {
      id: `train-${Date.now()}`,
      title: train.name,
      number: train.number,
      type: 'Train',
      pnr,
      bookingId: `TRN${Math.floor(100000 + Math.random() * 900000)}`,
      source: source.split('-')[0].trim(),
      sourceCode: train.departureStationCode,
      destination: destination.split('-')[0].trim(),
      destinationCode: train.arrivalStationCode,
      sourceTime: train.departureTime,
      sourceDate: dateOfJourney,
      destinationTime: train.arrivalTime,
      destinationDate: dateOfJourney,
      passengerName: paxNamesStr,
      passengerPhone: bookingMeta?.phone || '',
      passengerEmail: bookingMeta?.email || '',
      allPassengers: allPax,
      boardingStation: bookingMeta?.boardingStation || source.split('-')[0].trim(),
      irctcId: bookingMeta?.irctcId || '',
      seatStatus: `Confirmed (${classOption.code} - Coach D8, Berth 24)`,
      statusBadge: 'CNF',
      statusText: 'Ticket Confirmed',
      price: (classOption.fare * allPax.length) + (freeCancel ? 50 : 0),
      paymentDetails: bookingMeta?.paymentDetails,
      isActive: true,
      isCancelled: false
    };

    if (typeof window !== 'undefined') {
      const existing = localStorage.getItem('sart_global_bookings');
      const list = existing ? JSON.parse(existing) : [];
      list.unshift(newBooking);
      localStorage.setItem('sart_global_bookings', JSON.stringify(list));
    }

    setBookingConfirmed(true);
  };

  const triggerSearchNavigation = () => {
    const src = formatStationName(source);
    const dst = formatStationName(destination);
    const q = new URLSearchParams({ source: src, destination: dst, date: dateOfJourney }).toString();
    const targetUrl = `/home/ride/${activeMode}?${q}`;
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', targetUrl);
    }
    router.push(targetUrl);
  };

  return (
    <div className="tb-container">
      {/* Top Navigation */}
      <div className="tb-top-nav-bar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
        <button
          onClick={() => {
            setActiveTab('home');
            if (typeof window !== 'undefined') window.history.pushState(null, '', '/home');
            router.push('/home');
          }}
          className="tb-back-home-btn"
          style={{
            background: 'white',
            border: '1px solid #cbd5e1',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '18px',
            color: '#0f172a',
            cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(0,0,0,0.06)'
          }}
          title="Back to Home Page"
        >
          <i className="fa-solid fa-arrow-left"></i>
        </button>


      </div>

      {/* Top Search Bar */}
      <TrainSearchBar
        source={source}
        destination={destination}
        dateOfJourney={dateOfJourney}
        activeMode={activeMode}
        tourLegMode={tourLegMode}
        showSourceDropdown={showSourceDropdown}
        setShowSourceDropdown={setShowSourceDropdown}
        showDestDropdown={showDestDropdown}
        setShowDestDropdown={setShowDestDropdown}
        isSearchingSource={isSearchingSource}
        isSearchingDest={isSearchingDest}
        sourceOnlineResults={sourceOnlineResults}
        destOnlineResults={destOnlineResults}
        setSource={setSource}
        setDestination={setDestination}
        setDateOfJourney={setDateOfJourney}
        setSelectedDay={setSelectedDay}
        handleSwapStations={handleSwapStations}
        formatStationName={formatStationName}
        showCalendarPicker={showCalendarPicker}
        setShowCalendarPicker={setShowCalendarPicker}
        calMonth={calMonth}
        setCalMonth={setCalMonth}
        calYear={calYear}
        setCalYear={setCalYear}
        toggleCalendarPicker={toggleCalendarPicker}
        handleSelectDate={handleSelectDate}
        sourceRef={sourceRef}
        destRef={destRef}
        calendarRef={calendarRef}
        otherRidesRef={otherRidesRef}
        showOtherRidesDropdown={showOtherRidesDropdown}
        setShowOtherRidesDropdown={setShowOtherRidesDropdown}
        handleModeChange={handleModeChange}
        onSearch={triggerSearchNavigation}
        INITIAL_MODE_ORDER={INITIAL_MODE_ORDER}
        selectedClassFilter={selectedClassFilter}
        setSelectedClassFilter={setSelectedClassFilter}
        selectedQuotaFilter={selectedQuotaFilter}
        setSelectedQuotaFilter={setSelectedQuotaFilter}
        findVehicleOnly={findVehicleOnly}
      />

      {/* Mode Views or Skeleton */}
      {isLoadingMode ? (
        <div className="tb-mode-skeleton-container">
          <div className="tb-skeleton-pulse tb-skeleton-banner"></div>
          <div className="tb-skeleton-grid">
            <div className="tb-skeleton-pulse tb-skeleton-sidebar"></div>
            <div className="tb-skeleton-cards-col">
              <div className="tb-skeleton-pulse tb-skeleton-card"></div>
              <div className="tb-skeleton-pulse tb-skeleton-card"></div>
              <div className="tb-skeleton-pulse tb-skeleton-card"></div>
            </div>
          </div>
        </div>
      ) : activeMode === 'bus' ? (
        <BusBookingView
          source={formatStationName(source)}
          destination={formatStationName(destination)}
          dateOfJourney={dateOfJourney}
          onDateChange={(newDate) => {
            setDateOfJourney(newDate);
            const d = newDate.split(' ')[0].replace(/^0+/, '');
            setSelectedDay(d);
          }}
        />
      ) : activeMode === 'bike' ? (
        <BikeBookingView
          sourceLocation={formatStationName(source)}
          destinationLocation={formatStationName(destination)}
          onSourceChange={(newSource) => setSource(newSource)}
          onDestinationChange={(newDest) => setDestination(newDest)}
          onBackToHome={() => {
            setActiveTab('home');
            router.push('/home');
          }}
        />
      ) : activeMode === 'auto' ? (
        <AutoBookingView
          sourceLocation={formatStationName(source)}
          destinationLocation={formatStationName(destination)}
          onSourceChange={(newSource) => setSource(newSource)}
          onDestinationChange={(newDest) => setDestination(newDest)}
        />
      ) : activeMode === 'car' ? (
        <CarBookingView
          sourceLocation={formatStationName(source)}
          destinationLocation={formatStationName(destination)}
          onSourceChange={(newSource) => setSource(newSource)}
          onDestinationChange={(newDest) => setDestination(newDest)}
          onBackToHome={() => {
            setActiveTab('home');
            router.push('/home');
          }}
        />
      ) : activeMode === 'flight' ? (
        <FlightBookingView
          source={formatStationName(source)}
          destination={formatStationName(destination)}
          dateOfJourney={dateOfJourney}
        />
      ) : activeMode === 'helicopter' ? (
        <HelicopterBookingView
          source={formatStationName(source)}
          destination={formatStationName(destination)}
          dateOfJourney={dateOfJourney}
        />
      ) : activeMode === 'ship' ? (
        <ShipBookingView
          source={formatStationName(source)}
          destination={formatStationName(destination)}
          dateOfJourney={dateOfJourney}
        />
      ) : activeMode === 'metro' ? (
        <MetroBookingApp />
      ) : activeMode === 'tour' ? (
        <TourBuilderView
          defaultFrom={formatStationName(source)}
          defaultTo={formatStationName(destination)}
          dateOfJourney={dateOfJourney}
          selectedMode={tourLegMode}
          onModeChange={setTourLegMode}
        />
      ) : activeMode === 'train' ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-2xl p-2 mb-3 shadow-xs">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTrainSubMode('book')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  trainSubMode === 'book'
                    ? 'bg-[#2A1373] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Book Train Tickets
              </button>
              <button
                type="button"
                onClick={() => setTrainSubMode('tracker')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  trainSubMode === 'tracker'
                    ? 'bg-[#2A1373] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Live Train Map &amp; All-India Tracker
              </button>
              {process.env.NEXT_PUBLIC_SHOW_TATKAL_SIM === 'true' && (
              <button
                type="button"
                onClick={() => setTrainSubMode('tatkal')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  trainSubMode === 'tatkal'
                    ? 'bg-[#2A1373] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Tatkal Lock &amp; Refund Simulator
              </button>
              )}
            </div>
            <span className="text-[11px] font-semibold text-slate-500 px-2">
              {trainSubMode === 'tracker'
                ? 'Live Train Number / Name Lookup & Google Maps Satellite'
                : trainSubMode === 'tatkal'
                ? 'Atomic Seat Lock & Late-Payment Auto-Refund'
                : 'IRCTC Corridor Search & Seat Availability'}
            </span>
          </div>

          {trainSubMode === 'tracker' ? (
            <AllIndiaTrainTracker
              initialFrom={formatStationName(source)}
              initialTo={formatStationName(destination)}
              selectedDate={dateOfJourney}
              onDateChange={(newDate) => setDateOfJourney(newDate)}
            />
          ) : trainSubMode === 'tatkal' ? (
            <TatkalLockSimulator />
          ) : (
          <>
          {(selectedQuota === 'tatkal' || filterTatkal) && tatkalTimingInfo && (
            <div
              style={{
                background: '#fff7ed',
                border: '1px solid #fed7aa',
                borderRadius: '10px',
                padding: '10px 14px',
                marginBottom: '12px',
                fontSize: '12.5px',
                fontWeight: 600,
                color: '#9a3412',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: '8px'
              }}
            >
              <span>
                <strong>Tatkal Timings:</strong> AC Classes (1A/2A/3A/CC/EC/EA) open at <strong>10:00 AM IST</strong> ({tatkalTimingInfo.acOpen ? 'OPEN' : 'Closed'}) • Sleeper (SL / 2S) opens at <strong>11:00 AM IST</strong> ({tatkalTimingInfo.slOpen ? 'OPEN' : 'Closed'})
              </span>
              {tatkalTimingInfo.currentIST && <span>Current Time: {tatkalTimingInfo.currentIST}</span>}
            </div>
          )}
          <div className="tb-main-grid">
          {/* Left Filter Sidebar */}
          <TrainFilterSidebar
            source={source}
            destination={destination}
            trains={adjustedCorridorTrains}
            filterAvailable={filterAvailable}
            setFilterAvailable={setFilterAvailable}
            filterAC={filterAC}
            setFilterAC={setFilterAC}
            filterTatkal={filterTatkal}
            setFilterTatkal={setFilterTatkal}
            filterAltTrip={filterAltTrip}
            setFilterAltTrip={setFilterAltTrip}
            selectedClasses={selectedClasses}
            setSelectedClasses={setSelectedClasses}
            selectedAvailability={selectedAvailability}
            setSelectedAvailability={setSelectedAvailability}
            selectedQuota={selectedQuota}
            setSelectedQuota={setSelectedQuota}
            selectedDepTimeRanges={selectedDepTimeRanges}
            setSelectedDepTimeRanges={setSelectedDepTimeRanges}
            selectedArrTimeRanges={selectedArrTimeRanges}
            setSelectedArrTimeRanges={setSelectedArrTimeRanges}
            selectedDepStations={selectedDepStations}
            setSelectedDepStations={setSelectedDepStations}
            selectedArrStations={selectedArrStations}
            setSelectedArrStations={setSelectedArrStations}
            selectedTrainTypes={selectedTrainTypes}
            setSelectedTrainTypes={setSelectedTrainTypes}
            openAccordions={openAccordions}
            toggleAccordion={toggleAccordion}
            availableDepartingStations={availableDepartingStations}
            availableArrivingStations={availableArrivingStations}
            handleClearAllFilters={handleClearAllFilters}
            freeCancel={freeCancel}
            setFreeCancel={setFreeCancel}
          />

          {/* Right Main Results Area */}
          <main className="tb-results-area">
            {/* Calendar Dates Strip */}
            <div className="tb-date-strip-container">
              <span className="tb-month-label">{dateList[0]?.month?.toUpperCase() || 'LIVE'}</span>
              <div className="tb-dates-scroll">
                {dateList.map((item) => (
                  <div
                    key={`${item.num}-${item.month}`}
                    className={`tb-date-card ${selectedDay === item.num ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedDay(item.num);
                      setDateOfJourney(`${item.num} ${item.month}, ${item.year}`);
                    }}
                  >
                    <span className="tb-date-num">{item.num}</span>
                    <span className="tb-date-day">{item.day}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Results Header (Count + Sorting) */}
            <div className="tb-results-header">
              <span className="tb-trains-count">
                {displayedTrains.length} {displayedTrains.length === 1 ? 'Train' : 'Trains'}
              </span>

              <input
                type="search"
                value={trainQuery}
                onChange={(e) => setTrainQuery(e.target.value)}
                placeholder="Train number or name"
                aria-label="Search by train number or name"
                style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', minWidth: '220px' }}
              />

              <div className="tb-sort-group">
                <span className="tb-sort-label">Sort By:</span>
                {(['Default', 'Availability', 'Duration', 'Departure', 'Arrival'] as const).map((option) => (
                  <button
                    key={option}
                    className={`tb-sort-btn ${sortBy === option ? 'active' : ''}`}
                    onClick={() => setSortBy(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            {/* Empty State */}
            {displayedTrains.length === 0 ? (
              <div style={{ background: 'white', borderRadius: '16px', padding: '48px 24px', textAlign: 'center', border: '1px dashed #cbd5e1' }}>
                <i className="fa-solid fa-train" style={{ fontSize: '32px', color: '#94a3b8', marginBottom: '12px' }}></i>
                <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a', margin: '0 0 8px 0' }}>
                  {!source.trim() && !destination.trim() && !trainQuery.trim()
                    ? 'Enter From & To stations or a Train Number to search trains'
                    : 'No trains found for this date and selection'}
                </h3>
              </div>
            ) : null}

            {/* Train Cards List with Inline Availability below the selected class */}
            {displayedTrains.map((train) => {
              const activeClass = selectedTrainCardClass[train.id] || null;
              return (
                <TrainCard
                  key={train.id}
                  train={train}
                  allClasses={adjustedCorridorTrains.find((t) => t.id === train.id)?.classes || train.classes}
                  selectedClassOption={activeClass}
                  dateOfJourney={dateOfJourney}
                  onViewRoute={(t) => {
                    // Navigate to full train history & live status page
                    router.push(`/home/ride/train/${t.number}`);
                  }}
                  onViewSchedule={(t) => {
                    setViewScheduleTrain(t);
                  }}
                  onSelectClass={(t, cls) => {
                    setSelectedTrainCardClass((prev) => {
                      const current = prev[t.id];
                      // Toggle off if already selected, or switch to clicked class
                      if (current?.code === cls.code && current?.isTatkal === cls.isTatkal) {
                        return { ...prev, [t.id]: null };
                      }
                      return { ...prev, [t.id]: cls };
                    });
                  }}
                  onSelectBooking={(tr, cl, dt) => {
                    setDateOfJourney(dt);
                    const bookingPayload = {
                      trainName: tr.name,
                      trainNumber: tr.number,
                      classCode: cl.code,
                      isTatkal: Boolean(cl.isTatkal),
                      status: cl.status,
                      statusType: cl.statusType,
                      fare: cl.fare,
                      totalAmount: cl.fare,
                      source: source || tr.departureStation,
                      sourceCode: tr.departureStationCode,
                      destination: destination || tr.arrivalStation,
                      destinationCode: tr.arrivalStationCode,
                      dateOfJourney: dt,
                      depTime: tr.departureTime,
                      arrTime: tr.arrivalTime,
                      duration: tr.duration,
                      boardingStation: tr.departureStation,
                      passengers: []
                    };
                    try {
                      localStorage.setItem('sart_pending_train_booking', JSON.stringify(bookingPayload));
                    } catch (e) {
                      console.error('Error saving pending booking on select', e);
                    }
                    router.push('/home/ride/train/PassengerDetails');
                  }}
                />
              );
            })}
          </main>
        </div>
          </>
          )}
        </>
      ) : null}

      {/* Route Timeline Modal */}
      {viewRouteTrain && <TrainRouteModal train={viewRouteTrain} onClose={() => setViewRouteTrain(null)} />}

      {/* Train Schedule Modal (Matching Image 1) */}
      {viewScheduleTrain && <TrainScheduleModal train={viewScheduleTrain} onClose={() => setViewScheduleTrain(null)} />}

      {/* Passenger Details & Booking Modal */}
      {bookingClassModal && (
        <TrainPassengerDetailsModal
          trainName={bookingClassModal.train.name}
          trainNumber={bookingClassModal.train.number}
          classCode={bookingClassModal.classOption.code}
          fare={bookingClassModal.classOption.fare}
          source={source}
          destination={destination}
          dateOfJourney={dateOfJourney}
          depTime={bookingClassModal.train.departureTime}
          passenger={{
            name: passengerName,
            age: passengerAge,
            gender: 'Male',
            berthPreference: passengerBerth as any
          }}
          freeCancel={freeCancel}
          onPassengerChange={(p) => {
            setPassengerName(p.name);
            setPassengerAge(p.age);
            setPassengerBerth(p.berthPreference);
          }}
          onConfirmBooking={handleConfirmTicketBooking}
          onClose={() => {
            setBookingClassModal(null);
            setBookingConfirmed(false);
          }}
          isConfirmed={bookingConfirmed}
        />
      )}
    </div>
  );
}
