/**
 * Formats SART Booking / Order IDs by vehicle & service mode:
 * - Bike Ride: SART-BK-YYMMDD-XXXX
 * - Auto Ride: SART-AU-YYMMDD-XXXX
 * - Car Ride: SART-CR-YYMMDD-XXXX
 * - Train Booking: 10-digit numeric PNR (e.g. 4829105734)
 * - Flight Booking: PNR: K7M9PQ · Ref: SART-FL-YYMMDD-XXXXX
 * - Car (Rental / Outstation): SART-CRB-YYMMDD-XXXXX
 * - Bus / Carrier / Parking / Driver / Other: SART-<CODE>-YYMMDD-XXXX
 */

function toYYMMDD(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  }
  return `${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

function hashSeed(str) {
  let h = 2166136261;
  const s = String(str || 'SART');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function shortAlphaNum(raw, len = 4) {
  const clean = String(raw || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
  if (clean.length >= len) return clean.slice(-len);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let seed = hashSeed(raw);
  let out = clean;
  while (out.length < len) {
    out += chars[seed % chars.length];
    seed = Math.floor(seed / chars.length) + 7;
  }
  return out;
}

function numericCode(raw, len = 5) {
  let seed = hashSeed(raw);
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += String((seed + i * 3) % 10);
    seed = Math.floor(seed / 7) + 13;
  }
  return out;
}

export function formatOrderBookingId(order) {
  if (!order) return '—';
  const rawNum = String(order.orderNumber || order.id || '');
  // Preserve if already formatted as SART-* or 10-digit PNR
  if (/^SART-[A-Z]{2,4}-\d{6}-[A-Z0-9]{4,6}$/i.test(rawNum)) return rawNum.toUpperCase();
  if (/^\d{10}$/.test(rawNum)) return rawNum;

  const yymmdd = toYYMMDD(order.createdAt || order.placedAt || order.date);
  const serviceType = String(order.serviceType || '').toUpperCase();
  const detailsText = `${order.itemTitle || ''} ${order.routeSummary || ''} ${order.serviceDetails?.vehicleType || ''} ${order.serviceDetails?.mode || ''} ${order.serviceDetails?.vehicleName || ''}`.toLowerCase();

  if (serviceType === 'RENTAL' || detailsText.includes('rental') || detailsText.includes('outstation')) {
    return `SART-CRB-${yymmdd}-${numericCode(rawNum, 5)}`;
  }
  if (detailsText.includes('train') || detailsText.includes('irctc') || detailsText.includes('vande bharat') || detailsText.includes('express')) {
    if (order.serviceDetails?.pnr && /^\d{10}$/.test(String(order.serviceDetails.pnr))) {
      return String(order.serviceDetails.pnr);
    }
    const firstDigit = String((hashSeed(rawNum) % 8) + 1);
    return `${firstDigit}${numericCode(rawNum, 9)}`;
  }
  if (detailsText.includes('flight') || detailsText.includes('air') || detailsText.includes('indigo')) {
    const pnr = shortAlphaNum(order.serviceDetails?.pnr || `${rawNum}FL`, 6);
    return `PNR: ${pnr} · Ref: SART-FL-${yymmdd}-${numericCode(rawNum, 5)}`;
  }
  if (detailsText.includes('bike') || detailsText.includes('moto') || detailsText.includes('scooter')) {
    return `SART-BK-${yymmdd}-${shortAlphaNum(rawNum, 4)}`;
  }
  if (detailsText.includes('auto') || detailsText.includes('rickshaw')) {
    return `SART-AU-${yymmdd}-${shortAlphaNum(rawNum, 4)}`;
  }
  if (detailsText.includes('bus') || detailsText.includes('volvo') || detailsText.includes('sleeper') || detailsText.includes('rtc') || detailsText.includes('travels')) {
    return `SART-BS-${yymmdd}-${shortAlphaNum(rawNum, 4)}`;
  }
  if (detailsText.includes('metro')) {
    return `SART-MT-${yymmdd}-${shortAlphaNum(rawNum, 4)}`;
  }
  if (detailsText.includes('ship') || detailsText.includes('ferry')) {
    return `SART-SH-${yymmdd}-${shortAlphaNum(rawNum, 4)}`;
  }
  if (detailsText.includes('helicopter') || detailsText.includes('heli')) {
    return `SART-HL-${yymmdd}-${shortAlphaNum(rawNum, 4)}`;
  }
  if (serviceType === 'CARRIER') {
    return `SART-FTL-${yymmdd}-${shortAlphaNum(rawNum, 4)}`;
  }
  if (serviceType === 'PARKING') {
    return `SART-PK-${yymmdd}-${shortAlphaNum(rawNum, 4)}`;
  }
  if (serviceType === 'DRIVER_HIRE') {
    return `SART-DR-${yymmdd}-${shortAlphaNum(rawNum, 4)}`;
  }
  if (serviceType === 'VEHICLE_BUY') {
    return `SART-VB-${yymmdd}-${shortAlphaNum(rawNum, 4)}`;
  }
  // Default Car / Cab Ride
  return `SART-CR-${yymmdd}-${shortAlphaNum(rawNum, 4)}`;
}
