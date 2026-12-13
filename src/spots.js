// The three places the boat can row between. Each has its own depth profile, water tint and
// mood; which fish live where is in fish-species.js (each species lists its spots).
import { SURFACE_Y } from './config.js';
import { smoothstep } from './rng.js';

export const SPOTS = [
  {
    id: 'reeds',
    name: 'Reed Shallows',
    blurb: 'Warm, weedy and shallow by the old dock. Perch, bream and tench; carp at dawn.',
    tint: [70, 120, 70],
    tintAmount: 0.22,
    hasShop: true,
  },
  {
    id: 'open',
    name: 'Open Water',
    blurb: 'The wide middle of the lake. Trout at dawn, pike hunting at dusk.',
    tint: [40, 110, 150],
    tintAmount: 0.12,
    hasShop: false,
  },
  {
    id: 'deep',
    name: 'Deep Drop-off',
    blurb: 'A cliff falls away into black water. Eels and catfish at night, and the old legend.',
    tint: [20, 40, 70],
    tintAmount: 0.3,
    hasShop: false,
  },
];

export function spotIndex(id) {
  return SPOTS.findIndex((spot) => spot.id === id);
}

/** The lake bed's height (stage y) under x at this spot. Deep Drop-off falls off the screen. */
export function bottomY(spot, x) {
  if (spot.id === 'reeds') return 588 + x * 0.034 + Math.sin(x * 0.013) * 8 + Math.sin(x * 0.041) * 3;
  if (spot.id === 'open') return 668 + Math.sin(x * 0.008 + 1) * 12 + Math.sin(x * 0.027) * 5;
  const shelf = 596 + x * 0.025 + Math.sin(x * 0.02) * 7;
  const drop = smoothstep((x - 610) / 170);
  return shelf + drop * 340 + Math.sin(x * 0.05) * 6 * drop;
}

/** The band of water a fish may swim in under x: below the surface and above the bed. */
export function swimBand(spot, x) {
  return { top: SURFACE_Y + 28, bottom: Math.min(bottomY(spot, x) - 16, 704) };
}
