export function normalizeDate(dateStr?: string | null): string {
  const raw = String(dateStr || '').trim();
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  if (raw.toLowerCase() === 'today') {
    return new Date().toISOString().split('T')[0];
  }
  if (raw.toLowerCase() === 'tomorrow') {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toISOString().split('T')[0];
}

export interface SwapValidationParty {
  type: string;
  code: string;
  date: string;
  travelClass?: string;
  isLadiesSeat?: boolean;
  gender?: string;
}

export function validateSameVehicleSwap(
  requesterBooking: SwapValidationParty | null | undefined,
  acceptorBooking: SwapValidationParty | null | undefined
): { ok: boolean; error?: string } {
  if (!requesterBooking || !acceptorBooking) {
    return { ok: false, error: 'One or both bookings could not be found.' };
  }

  const reqMode = String(requesterBooking.type || '').toUpperCase();
  const accMode = String(acceptorBooking.type || '').toUpperCase();
  if (reqMode !== accMode) {
    return { ok: false, error: 'Cannot swap between different transport modes.' };
  }

  if (!['TRAIN', 'BUS', 'FLIGHT', 'SHIP'].includes(reqMode)) {
    return { ok: false, error: 'Swap is only available for Train, Bus, Flight, and Ship tickets.' };
  }

  if (String(requesterBooking.code || '').trim() !== String(acceptorBooking.code || '').trim()) {
    return {
      ok: false,
      error: `Only passengers on ${reqMode} ${requesterBooking.code} can swap this seat.`,
    };
  }

  const reqDate = normalizeDate(requesterBooking.date);
  const accDate = normalizeDate(acceptorBooking.date);
  if (reqDate && accDate && reqDate !== accDate) {
    return {
      ok: false,
      error: `Journey date mismatch (${reqDate} vs ${accDate}).`,
    };
  }

  if (
    requesterBooking.travelClass &&
    acceptorBooking.travelClass &&
    requesterBooking.travelClass !== acceptorBooking.travelClass
  ) {
    return {
      ok: false,
      error: `Class mismatch: ${requesterBooking.travelClass} can only swap with ${requesterBooking.travelClass}.`,
    };
  }

  if (
    reqMode === 'BUS' &&
    (requesterBooking.isLadiesSeat || acceptorBooking.isLadiesSeat) &&
    requesterBooking.gender &&
    acceptorBooking.gender &&
    requesterBooking.gender !== acceptorBooking.gender
  ) {
    return {
      ok: false,
      error: 'Ladies-reserved bus seats can only be swapped with a female passenger.',
    };
  }

  return { ok: true };
}
