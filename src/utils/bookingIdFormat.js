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

  const yymmdd = toYYMMDD(order.createdAt || order.placedAt || order.date);
  const serviceType = String(order.serviceType || '').toUpperCase();
  const detailsText = `${order.itemTitle || ''} ${order.routeSummary || ''} ${order.serviceDetails?.vehicleType || ''} ${order.serviceDetails?.mode || ''} ${order.serviceDetails?.vehicleName || ''}`.toLowerCase();

  // 1. Carrier / Parcels (FTL & Logistics): PRT + 7 digits (e.g. PRT4920183)
  if (serviceType === 'CARRIER') {
    return `PRT${numericCode(rawNum, 7)}`;
  }

  // 2. Vehicle Rentals (Cars & Bikes): RB + YYMMDD + 3 digits for bikes, JPS + 9 digits for cars
  if (serviceType === 'RENTAL' || detailsText.includes('rental') || detailsText.includes('outstation')) {
    if (detailsText.includes('bike') || detailsText.includes('scooter') || detailsText.includes('moto')) {
      return `RB${yymmdd}${numericCode(rawNum, 3)}`;
    }
    return `JPS${numericCode(rawNum, 9)}`;
  }

  // 3. Parking: PKP + 8 digits (e.g. PKP84920173)
  if (serviceType === 'PARKING') {
    return `PKP${numericCode(rawNum, 8)}`;
  }

  // 4. New Vehicle Bookings: BK + YYMMDD + 4 digits (bikes) or ORD-YYMMDD-XXXXX (cars/others)
  if (serviceType === 'VEHICLE_BUY') {
    if (detailsText.includes('bike') || detailsText.includes('scooter') || detailsText.includes('moto')) {
      return `BK${yymmdd}${numericCode(rawNum, 4)}`;
    }
    return `ORD-${yymmdd}-${numericCode(rawNum, 5)}`;
  }

  // 5. Driver Bookings (Hire): DRV + YYMMDD + 3 digits (e.g. DRV261229504)
  if (serviceType === 'DRIVER_HIRE') {
    return `DRV${yymmdd}${numericCode(rawNum, 3)}`;
  }

  // Fallback for any other order
  return rawNum || `ORD-${yymmdd}-${numericCode(rawNum, 5)}`;
}

export function detectTransitMode(order) {
  if (!order) return 'CAR';
  const text = `${order.serviceDetails?.mode || ''} ${order.serviceDetails?.vehicleType || ''} ${order.serviceDetails?.vehicleName || ''} ${order.itemTitle || ''} ${order.routeSummary || ''} ${order.summaryLine || ''}`.toLowerCase();

  if (text.includes('helicopter') || text.includes('heli') || text.includes('pawan hans')) return 'HELICOPTER';
  if (text.includes('ship') || text.includes('ferry') || text.includes('cordelia') || text.includes('cruise')) return 'SHIP';
  if (text.includes('flight') || text.includes('indigo') || text.includes('air india') || text.includes('airlines') || text.includes('airport')) return 'FLIGHT';
  if (text.includes('train') || text.includes('irctc') || text.includes('vande bharat') || text.includes('express') || text.includes('shatabdi') || text.includes('rajdhani')) return 'TRAIN';
  if (text.includes('bus') || text.includes('volvo') || text.includes('sleeper') || text.includes('travels') || text.includes('rtc') || text.includes('redbus')) return 'BUS';
  if (text.includes('auto') || text.includes('rickshaw')) return 'AUTO';
  if (text.includes('bike') || text.includes('moto') || text.includes('scooter') || text.includes('rapido')) return 'BIKE';
  return 'CAR';
}

export function formatTransitBookingId(order) {
  if (!order) return '—';
  const rawNum = String(order.orderNumber || order.id || '');
  const yymmdd = toYYMMDD(order.createdAt || order.placedAt || order.date);
  const mode = detectTransitMode(order);

  switch (mode) {
    case 'BIKE':
      return `RD${yymmdd}${numericCode(rawNum, 4)}`;
    case 'AUTO':
      return `AU${numericCode(rawNum, 9)}`;
    case 'CAR':
      return `CRN${numericCode(rawNum, 10)}`;
    case 'BUS':
      return `T${shortAlphaNum(rawNum, 3)}${numericCode(rawNum, 8)}`;
    case 'TRAIN': {
      if (order.serviceDetails?.pnr && /^\d{10}$/.test(String(order.serviceDetails.pnr))) {
        return String(order.serviceDetails.pnr);
      }
      const firstDigit = String((hashSeed(rawNum) % 8) + 1);
      return `${firstDigit}${numericCode(rawNum, 9)}`;
    }
    case 'FLIGHT': {
      const pnr = shortAlphaNum(order.serviceDetails?.pnr || `${rawNum}FL`, 6);
      return `${pnr} / NF${numericCode(rawNum, 13)}`;
    }
    case 'SHIP':
      return `SHP${numericCode(rawNum, 8)}`;
    case 'HELICOPTER':
      return `HLY${yymmdd}${numericCode(rawNum, 4)}`;
    default:
      return `CRN${numericCode(rawNum, 10)}`;
  }
}
