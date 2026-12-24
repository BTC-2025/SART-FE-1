export interface RoutePoint {
  stationCode: string;
  stationName: string;
  stopOrder: number;
  lat: number;
  lng: number;
}

const KM_PER_DEG = 111.2;
/** Further than this from every leg means the phone is not on this route. */
const MAX_OFF_ROUTE_KM = 8;
/** Within this distance of a station the train counts as "at" it. */
const AT_STATION_KM = 1.5;

/** Snap a GPS fix to the nearest leg of the route. Pure maths, so it works offline. */
export function locateOnRoute(lat: number, lng: number, stops: RoutePoint[]) {
  const scale = Math.cos((lat * Math.PI) / 180);
  const xy = (p: { lat: number; lng: number }) => ({
    x: (p.lng - lng) * scale * KM_PER_DEG,
    y: (p.lat - lat) * KM_PER_DEG,
  });
  let best: { index: number; t: number; off: number; length: number } | null = null;
  for (let i = 0; i < stops.length - 1; i += 1) {
    const a = xy(stops[i]);
    const b = xy(stops[i + 1]);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.hypot(dx, dy);
    const t = length ? Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / (length * length))) : 0;
    const off = Math.hypot(a.x + dx * t, a.y + dy * t);
    if (!best || off < best.off) best = { index: i, t, off, length };
  }
  if (!best || best.off > MAX_OFF_ROUTE_KM) return null;

  const fromStart = best.t * best.length;
  const toNext = best.length - fromStart;
  let index = best.index;
  let between = true;
  if (toNext <= AT_STATION_KM) {
    index += 1;
    between = false;
  } else if (fromStart <= AT_STATION_KM) {
    between = false;
  }
  const current = stops[index];
  const next = stops[Math.min(index + 1, stops.length - 1)];
  return {
    current,
    next,
    between,
    progress: between ? best.t : 0,
    kmToNext: between ? toNext : 0,
  };
}
