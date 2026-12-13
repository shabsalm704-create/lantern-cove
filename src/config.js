// Every layout number, tuning constant and shared colour of Lantern Cove in one place.
// The scene is a fixed 1280x720 logical stage; view.js scales it to the window.

export const VIEW = { width: 1280, height: 720 };

/** Fixed simulation step (seconds): the world advances 60 times a second whatever the display rate. */
export const STEP = 1 / 60;

/** The slim top bar: everything the player reads lives here or in the sky, never over the water. */
export const HUD_H = 44;

/** The far shore line and the near water surface (the cut where the underwater view begins). */
export const HORIZON_Y = 262;
export const SURFACE_Y = 356;

/** The rowing boat and its rod, in stage pixels. */
export const BOAT = { x: 196, width: 210, rodBaseX: 236, rodBaseY: 300, rodTipX: 372, rodTipY: 168 };

/** Stage pixels per metre of line: distance to the fish, cast range and the fight meter share it. */
export const PX_PER_M = 20;

/** Where a cast can land, before the rod's range is added. */
export const CAST_MIN_X = 360;

export const DAY = {
  startHour: 5,
  endHour: 25, // 01:00 the next morning
  secondsPerHour: 15, // real seconds per in-game hour: a full day is five minutes of play
  rowHours: 0.5, // rowing to another spot costs half an hour
  totalDays: 5,
};

export const GOAL = { debt: 1500 };

export const FIGHT = {
  tensionRise: 3.4, // how fast tension climbs toward its target (per second)
  tensionFall: 2.7,
  slackAt: 0.1, // below this the line is slack
  slackGrace: 2.0, // seconds of slack before the fish throws the hook
  sweetLow: 0.42, // the band where the fish tires fastest
  landAt: 1.7, // metres from the boat when the fish is landed
  maxLine: 56, // metres on the spool
  biteWindow: 0.85, // seconds to strike once the float plunges
};

export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';
export const FONT_TITLE = 'Georgia, "Palatino Linotype", "Book Antiqua", "Noto Serif", serif';

export const COLORS = {
  hud: 'rgba(16, 18, 30, 0.84)',
  hudLine: 'rgba(242, 195, 91, 0.35)',
  gold: '#f2c35b',
  goldDeep: '#c98f2a',
  text: '#f7f0e1',
  muted: '#b8ae9c',
  ink: '#3a2716',
  inkSoft: '#6e5536',
  parchment: '#f5e9cd',
  parchmentDark: '#e6d3a8',
  wood: '#6f4524',
  woodLight: '#9a6537',
  red: '#e2574c',
  green: '#6fcf7a',
  teal: '#69d2c6',
  line: '#efe9d8',
};

export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Trophy', 'Legendary'];
export const RARITY_COLORS = ['', '#78826b', '#4d915c', '#2f7fb8', '#8d4ec4', '#d88b12'];
