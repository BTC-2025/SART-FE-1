export type TripAlertKind = 'departure' | 'destination';

export function playTripAlertSound(kind: TripAlertKind = 'departure') {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const notes =
      kind === 'departure'
        ? [523.25, 659.25, 783.99] // C5 - E5 - G5 rising chime
        : [783.99, 659.25, 1046.5]; // G5 - E5 - C6 destination chime

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.16;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.22, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  } catch {
    // Ignore autoplay restrictions
  }
}

export function mapVehicleToRideRoute(vehicle: string): string {
  const v = vehicle.toLowerCase();
  if (v.includes('bike') || v.includes('scooty')) return 'bike';
  if (v.includes('auto')) return 'auto';
  if (v.includes('car') || v.includes('van') || v.includes('cab')) return 'car';
  if (v.includes('bus')) return 'bus';
  if (v.includes('train')) return 'train';
  if (v.includes('flight')) return 'flight';
  if (v.includes('ship') || v.includes('ferry') || v.includes('cruise')) return 'ship';
  if (v.includes('metro')) return 'metro';
  if (v.includes('helicopter')) return 'helicopter';
  return 'car';
}
