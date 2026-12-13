// The day clock: which part of the day an hour falls in, and how it is written in the HUD.
// Hours run from 5 (dawn) past 24 to 25 (01:00, when the lanterns go out and the day ends).

export const PHASES = ['dawn', 'day', 'dusk', 'night'];
export const PHASE_LABELS = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' };

export function phaseOf(hour) {
  const h = hour % 24;
  if (h >= 5 && h < 8) return 'dawn';
  if (h >= 8 && h < 17) return 'day';
  if (h >= 17 && h < 20.5) return 'dusk';
  return 'night';
}

export function formatClock(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour % 1) * 60 / 10) * 10;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** 0 at sunrise/sunset, 1 at noon; negative at night (used for the sun's arc). */
export function sunProgress(hour) {
  return (hour - 5.8) / (19.7 - 5.8);
}
