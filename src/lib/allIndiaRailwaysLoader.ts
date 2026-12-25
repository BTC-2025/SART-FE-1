const TRAINS_URL = 'https://raw.githubusercontent.com/datameet/railways/master/trains.json';
const STATIONS_URL = 'https://raw.githubusercontent.com/datameet/railways/master/stations.json';

export interface AllIndiaTrainFeature {
  properties: {
    number: string;
    name: string;
    type?: string;
    zone?: string;
    from_station_code: string;
    from_station_name: string;
    to_station_code: string;
    to_station_name: string;
    departure?: string;
    arrival?: string;
    duration_h?: number;
    duration_m?: number;
    distance?: number;
  };
  geometry?: {
    type?: string;
    coordinates?: [number, number][];
  };
}

interface StationPoint {
  code: string;
  name: string;
  state: string;
  lat: number;
  lng: number;
}

interface GlobalRailCache {
  trainsPromise?: Promise<AllIndiaTrainFeature[]>;
  stationsPromise?: Promise<StationPoint[]>;
}

const g = globalThis as typeof globalThis & { __sartAllIndiaRail?: GlobalRailCache };
if (!g.__sartAllIndiaRail) g.__sartAllIndiaRail = {};

async function loadAllIndiaTrains(): Promise<AllIndiaTrainFeature[]> {
  if (!g.__sartAllIndiaRail!.trainsPromise) {
    g.__sartAllIndiaRail!.trainsPromise = fetch(TRAINS_URL, {
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    })
      .then((r) => (r.ok ? r.json() : { features: [] }))
      .then((d) => (Array.isArray(d?.features) ? d.features : []))
      .catch(() => {
        g.__sartAllIndiaRail!.trainsPromise = undefined;
        return [];
      });
  }
  return g.__sartAllIndiaRail!.trainsPromise;
}

async function loadAllIndiaStations(): Promise<StationPoint[]> {
  if (!g.__sartAllIndiaRail!.stationsPromise) {
    g.__sartAllIndiaRail!.stationsPromise = fetch(STATIONS_URL, {
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    })
      .then((r) => (r.ok ? r.json() : { features: [] }))
      .then((d) => {
        const feats = Array.isArray(d?.features) ? d.features : [];
        const out: StationPoint[] = [];
        for (const f of feats) {
          const coords = f?.geometry?.coordinates;
          const props = f?.properties || {};
          if (Array.isArray(coords) && coords.length >= 2 && props.code && props.name) {
            out.push({
              code: String(props.code).toUpperCase(),
              name: String(props.name),
              state: String(props.state || 'IN'),
              lng: Number(coords[0]),
              lat: Number(coords[1]),
            });
          }
        }
        return out;
      })
      .catch(() => {
        g.__sartAllIndiaRail!.stationsPromise = undefined;
        return [];
      });
  }
  return g.__sartAllIndiaRail!.stationsPromise;
}

function parseHhMmToMins(hhmm?: string): number {
  if (!hhmm) return 360;
  const parts = hhmm.split(':').map((n) => parseInt(n, 10));
  if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return 360;
  return parts[0] * 60 + parts[1];
}

function minsToHhMm(totalMins: number): string {
  const norm = ((Math.round(totalMins) % 1440) + 1440) % 1440;
  const h = String(Math.floor(norm / 60)).padStart(2, '0');
  const m = String(norm % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export async function searchAllIndiaStations(query: string, limit = 15): Promise<StationPoint[]> {
  const q = (query || '').trim().toLowerCase();
  if (!q) return [];
  const stations = await loadAllIndiaStations();
  const exactCode: StationPoint[] = [];
  const prefixMatch: StationPoint[] = [];
  const partialMatch: StationPoint[] = [];

  for (const st of stations) {
    const code = st.code.toLowerCase();
    const name = st.name.toLowerCase();
    if (code === q) {
      exactCode.push(st);
    } else if (code.startsWith(q) || name.startsWith(q)) {
      prefixMatch.push(st);
    } else if (code.includes(q) || name.includes(q) || st.state.toLowerCase().includes(q)) {
      partialMatch.push(st);
    }
    if (exactCode.length + prefixMatch.length + partialMatch.length >= limit * 2) break;
  }

  return [...exactCode, ...prefixMatch, ...partialMatch].slice(0, limit);
}

export async function searchAllIndiaTrains(params: {
  q?: string;
  from?: string;
  to?: string;
}): Promise<AllIndiaTrainFeature[]> {
  const q = (params.q || '').trim().toLowerCase();
  const fromQ = (params.from || '').trim().toLowerCase();
  const toQ = (params.to || '').trim().toLowerCase();
  if (!q && !fromQ && !toQ) return [];

  const features = await loadAllIndiaTrains();
  return features
    .filter((f) => {
      const p = f.properties;
      if (!p?.number) return false;
      if (q) {
        const hit =
          String(p.number).toLowerCase().includes(q) ||
          String(p.name || '').toLowerCase().includes(q) ||
          String(p.from_station_name || '').toLowerCase().includes(q) ||
          String(p.to_station_name || '').toLowerCase().includes(q) ||
          String(p.from_station_code || '').toLowerCase().includes(q) ||
          String(p.to_station_code || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (fromQ) {
        const hitFrom =
          String(p.from_station_code || '').toLowerCase() === fromQ ||
          String(p.from_station_name || '').toLowerCase().includes(fromQ) ||
          String(p.name || '').toLowerCase().includes(fromQ);
        if (!hitFrom) return false;
      }
      if (toQ) {
        const hitTo =
          String(p.to_station_code || '').toLowerCase() === toQ ||
          String(p.to_station_name || '').toLowerCase().includes(toQ) ||
          String(p.name || '').toLowerCase().includes(toQ);
        if (!hitTo) return false;
      }
      return true;
    })
    .slice(0, 15);
}

export async function getAllIndiaTrainRoute(trainNumber: string) {
  const num = String(trainNumber || '').trim();
  if (!num) return { train: null, stops: [] };

  const [features, stations] = await Promise.all([loadAllIndiaTrains(), loadAllIndiaStations()]);
  const feat = features.find((f) => String(f.properties?.number || '').trim() === num);
  if (!feat) return { train: null, stops: [] };

  const p = feat.properties;
  const coords = feat.geometry?.coordinates || [];
  const totalDistance = Number(p.distance || 500);
  const depMins = parseHhMmToMins(p.departure);
  const durationMins = Math.max(60, Number(p.duration_h || 6) * 60 + Number(p.duration_m || 0));

  const train = {
    trainNumber: String(p.number),
    trainName: String(p.name || `Train ${p.number}`),
    type: String(p.type || 'EXP').toUpperCase(),
    sourceStation: String(p.from_station_code || 'SRC'),
    destinationStation: String(p.to_station_code || 'DST'),
    runningDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
  };

  // Sample up to 24 evenly-spaced coordinates along the route and snap to nearest stations/sub-stations
  const sampleCount = Math.min(24, Math.max(2, coords.length));
  const rawPoints: StationPoint[] = [];
  const seenCodes = new Set<string>();

  for (let i = 0; i < sampleCount; i += 1) {
    const idx = i === sampleCount - 1 ? coords.length - 1 : Math.floor((i * (coords.length - 1)) / Math.max(1, sampleCount - 1));
    const pt = coords[idx];
    if (!pt || pt.length < 2) continue;
    const [lng, lat] = pt;

    let best: StationPoint | null = null;
    let bestDist = Infinity;
    for (const st of stations) {
      const d = (st.lat - lat) ** 2 + (st.lng - lng) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = st;
      }
    }

    if (best && !seenCodes.has(best.code)) {
      seenCodes.add(best.code);
      rawPoints.push(best);
    } else if (!best) {
      rawPoints.push({
        code: i === 0 ? train.sourceStation : i === sampleCount - 1 ? train.destinationStation : `ST${i}`,
        name: i === 0 ? p.from_station_name : i === sampleCount - 1 ? p.to_station_name : `Sub-Station ${i}`,
        state: 'IN',
        lat,
        lng,
      });
    }
  }

  // Ensure source and destination match the train's official origin/dest
  if (rawPoints.length >= 2) {
    rawPoints[0] = { ...rawPoints[0], code: train.sourceStation, name: p.from_station_name || rawPoints[0].name };
    rawPoints[rawPoints.length - 1] = {
      ...rawPoints[rawPoints.length - 1],
      code: train.destinationStation,
      name: p.to_station_name || rawPoints[rawPoints.length - 1].name,
    };
  }

  const stops = rawPoints.map((st, idx) => {
    const frac = rawPoints.length <= 1 ? 0 : idx / (rawPoints.length - 1);
    const arrM = depMins + frac * durationMins;
    const depM = idx === rawPoints.length - 1 ? arrM : arrM + 2;
    return {
      trainNumber: train.trainNumber,
      stopOrder: idx + 1,
      stationCode: st.code,
      stationName: st.name,
      stateCode: st.state || 'IN',
      arrivalTime: idx === 0 ? '--' : minsToHhMm(arrM),
      departureTime: idx === rawPoints.length - 1 ? '--' : minsToHhMm(depM),
      haltMinutes: idx === 0 || idx === rawPoints.length - 1 ? 0 : 2,
      distanceKm: Math.round(frac * totalDistance),
      day: Math.floor((depMins + frac * durationMins) / 1440) + 1,
      lat: st.lat,
      lng: st.lng,
    };
  });

  return { train, stops };
}

export async function getSubStationsBetweenCoords(params: {
  fromLat: number;
  fromLng: number;
  toLat: number;
  toLng: number;
  fromCode?: string;
  toCode?: string;
  fromDistKm?: number;
  toDistKm?: number;
}) {
  const { fromLat, fromLng, toLat, toLng, fromCode = '', toCode = '', fromDistKm = 0, toDistKm = 0 } = params;
  const stations = await loadAllIndiaStations();
  const dx = toLng - fromLng;
  const dy = toLat - fromLat;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-8) return [];

  const segLen = Math.sqrt(lenSq);
  // Corridor width scales slightly with segment length (min ~6km, max ~18km)
  const maxPerp = Math.min(0.16, Math.max(0.05, segLen * 0.14));
  const fCode = fromCode.trim().toUpperCase();
  const tCode = toCode.trim().toUpperCase();

  const candidates: { code: string; name: string; state: string; lat: number; lng: number; t: number; distanceKm: number }[] = [];

  for (const st of stations) {
    if (st.code === fCode || st.code === tCode) continue;
    const px = st.lng - fromLng;
    const py = st.lat - fromLat;
    const t = (px * dx + py * dy) / lenSq;
    if (t <= 0.04 || t >= 0.96) continue;

    // Perpendicular distance in degrees
    const projX = fromLng + t * dx;
    const projY = fromLat + t * dy;
    const perp = Math.sqrt((st.lng - projX) ** 2 + (st.lat - projY) ** 2);
    if (perp <= maxPerp) {
      candidates.push({
        ...st,
        t,
        distanceKm: Math.round(fromDistKm + t * Math.max(0, toDistKm - fromDistKm)),
      });
    }
  }

  candidates.sort((a, b) => a.t - b.t);
  return candidates.slice(0, 20);
}

export async function getExactStationCoordsByCode(
  code: string
): Promise<{ lat: number; lng: number } | null> {
  const target = String(code || '').trim().toUpperCase();
  if (!target) return null;
  const stations = await loadAllIndiaStations();
  const match = stations.find((s) => s.code === target);
  return match ? { lat: match.lat, lng: match.lng } : null;
}

export async function getAllIndiaTrainTrackPath(
  trainNumber: string
): Promise<[number, number][]> {
  const num = String(trainNumber || '').trim();
  if (!num) return [];
  const features = await loadAllIndiaTrains();
  const feat = features.find((f) => String(f.properties?.number || '').trim() === num);
  const coords = feat?.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return [];
  return coords
    .filter((pt) => Array.isArray(pt) && pt.length >= 2)
    .map(([lng, lat]) => [Number(lat), Number(lng)] as [number, number]);
}
