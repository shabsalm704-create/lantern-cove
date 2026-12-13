// The twelve fish of Lantern Cove: where and when each one bites, which baits it likes, how
// big it grows, what it is worth, how it fights, and the shape parameters fish-art.js paints
// it from. Names and looks are original to this game.

export const SPECIES = [
  {
    id: 'perch', name: 'Sunfleck Perch', rarity: 1, value: 14,
    length: [15, 38], weight: [0.08, 0.9],
    spots: { reeds: 3, open: 2, deep: 0.6 }, times: { dawn: 2, day: 3, dusk: 2, night: 0.3 },
    depth: [40, 170], baits: ['worm', 'spinner'],
    fight: { power: 0.55, endurance: 0.9, run: 0.4, dive: 0.3, rush: 0.3 },
    note: 'Bold striped hunter of the weed edges. Bites all day.',
    art: {
      depth: 0.34, top: 0.58, peak: 0.55, ped: 0.26, noseE1: 1.7, noseE2: 0.75,
      tail: 'fork', tailLen: 0.2, tailH: 0.2,
      fins: { dorsal: [[0.2, 0.4, 0.1, false], [0.42, 0.7, 0.15, true]], anal: [[0.12, 0.26, 0.08]], pelvic: 0.6, pectoral: 0.12 },
      colors: { back: '#4b6a28', side: '#b9b44a', belly: '#f3e8b8', fin: '#ea6f28', pattern: '#24350f', eye: '#f0a020' },
      pattern: 'stripes', stripes: 6, eye: 0.055, eyeU: 0.86,
    },
  },
  {
    id: 'bream', name: 'Reed Bream', rarity: 1, value: 16,
    length: [25, 55], weight: [0.3, 3.2],
    spots: { reeds: 3, open: 1, deep: 0 }, times: { dawn: 3, day: 1, dusk: 3, night: 1 },
    depth: [80, 230], baits: ['worm', 'cricket'],
    fight: { power: 0.7, endurance: 1.15, run: 0.3, dive: 0.5, rush: 0.2 },
    note: 'Tall, flat and bronze. Shoals in the reeds at dawn and dusk.',
    art: {
      depth: 0.46, top: 0.53, peak: 0.5, ped: 0.18, noseE1: 1.9, noseE2: 0.6,
      tail: 'fork', tailLen: 0.22, tailH: 0.26,
      fins: { dorsal: [[0.47, 0.62, 0.17, false]], anal: [[0.08, 0.42, 0.08]], pelvic: 0.55, pectoral: 0.11 },
      colors: { back: '#4f4430', side: '#b89c5e', belly: '#ecdfb8', fin: '#6a5a3e', pattern: '#7a6640', eye: '#d8c890' },
      pattern: 'scales', eye: 0.045, eyeU: 0.88,
    },
  },
  {
    id: 'roach', name: 'Copper Roach', rarity: 1, value: 9,
    length: [12, 32], weight: [0.05, 0.6],
    spots: { reeds: 3, open: 3, deep: 1 }, times: { dawn: 2, day: 2, dusk: 2, night: 0.5 },
    depth: [30, 150], baits: ['worm', 'cricket'],
    fight: { power: 0.4, endurance: 0.7, run: 0.5, dive: 0.2, rush: 0.3 },
    note: 'Silver sides, red eyes and copper fins. Everywhere, always hungry.',
    art: {
      depth: 0.3, top: 0.55, peak: 0.55, ped: 0.24, noseE1: 1.8, noseE2: 0.7,
      tail: 'fork', tailLen: 0.2, tailH: 0.2,
      fins: { dorsal: [[0.42, 0.58, 0.13, false]], anal: [[0.18, 0.32, 0.08]], pelvic: 0.55, pectoral: 0.1 },
      colors: { back: '#3c5768', side: '#c8d2d6', belly: '#f6f3ec', fin: '#d4442c', pattern: '#9fb4bf', eye: '#d23a2a' },
      pattern: 'shine', eye: 0.06, eyeU: 0.87,
    },
  },
  {
    id: 'trout', name: 'Freckled Trout', rarity: 2, value: 32,
    length: [25, 62], weight: [0.25, 3.0],
    spots: { reeds: 0.3, open: 3, deep: 1 }, times: { dawn: 4, day: 1.5, dusk: 2, night: 0.2 },
    depth: [60, 200], baits: ['spinner', 'cricket'],
    fight: { power: 0.9, endurance: 1.1, run: 0.5, dive: 0.2, rush: 0.35 },
    note: 'A rose stripe and a sky of black freckles. Rises at first light.',
    art: {
      depth: 0.24, top: 0.5, peak: 0.5, ped: 0.3, noseE1: 1.8, noseE2: 0.7,
      tail: 'square', tailLen: 0.17, tailH: 0.17,
      fins: { dorsal: [[0.45, 0.6, 0.1, false]], adipose: 0.14, anal: [[0.15, 0.27, 0.07]], pelvic: 0.5, pectoral: 0.1 },
      colors: { back: '#4a5c36', side: '#b8b27a', belly: '#f3e9d4', fin: '#8c7a50', pattern: '#1e2214', band: '#e8868a', eye: '#e6c870' },
      pattern: 'spots', eye: 0.045, eyeU: 0.88,
    },
  },
  {
    id: 'darter', name: 'Silver Darter', rarity: 1, value: 7,
    length: [10, 24], weight: [0.03, 0.25],
    spots: { reeds: 2, open: 3, deep: 0.5 }, times: { dawn: 2, day: 3, dusk: 1, night: 0.2 },
    depth: [25, 110], baits: ['spinner', 'worm'],
    fight: { power: 0.3, endurance: 0.55, run: 0.6, dive: 0.1, rush: 0.3 },
    note: 'A flicker of silver with a blue streak. Quick and small.',
    art: {
      depth: 0.19, top: 0.5, peak: 0.55, ped: 0.22, noseE1: 1.8, noseE2: 0.75,
      tail: 'fork', tailLen: 0.22, tailH: 0.2,
      fins: { dorsal: [[0.38, 0.5, 0.1, false]], anal: [[0.2, 0.34, 0.06]], pelvic: 0.5, pectoral: 0.09 },
      colors: { back: '#2f557a', side: '#d9e5ec', belly: '#ffffff', fin: '#a8c4d2', pattern: '#3a7ac0', eye: '#e8eef2' },
      pattern: 'streak', eye: 0.075, eyeU: 0.87,
    },
  },
  {
    id: 'pike', name: 'Marsh Pike', rarity: 3, value: 58,
    length: [50, 115], weight: [1.2, 12],
    spots: { reeds: 2, open: 2, deep: 1 }, times: { dawn: 1, day: 1.5, dusk: 3.5, night: 0.4 },
    depth: [70, 240], baits: ['spinner'],
    fight: { power: 1.25, endurance: 1.4, run: 0.6, dive: 0.15, rush: 0.25 },
    note: 'A long green ambusher with a duck-bill jaw. Hunts hardest at dusk.',
    art: {
      depth: 0.15, top: 0.5, peak: 0.32, ped: 0.48, noseE1: 1.25, noseE2: 0.85,
      tail: 'fork', tailLen: 0.16, tailH: 0.13,
      fins: { dorsal: [[0.12, 0.26, 0.1, false]], anal: [[0.1, 0.22, 0.08]], pelvic: 0.45, pectoral: 0.08 },
      colors: { back: '#33491f', side: '#8a9c46', belly: '#ece8b4', fin: '#a2682e', pattern: '#e4dc8a', eye: '#e8c040' },
      pattern: 'bars', eye: 0.035, eyeU: 0.8, mouth: 'long',
    },
  },
  {
    id: 'catfish', name: 'Mudwhisker Catfish', rarity: 3, value: 48,
    length: [40, 120], weight: [1, 16],
    spots: { reeds: 1, open: 1, deep: 3 }, times: { dawn: 0.5, day: 0.15, dusk: 1.5, night: 4 },
    depth: [210, 400], baits: ['cricket', 'jig', 'worm'],
    fight: { power: 1.3, endurance: 1.8, run: 0.3, dive: 0.6, rush: 0.1 },
    note: 'Broad head, six long whiskers. Grubs along the bottom after dark.',
    art: {
      depth: 0.2, top: 0.45, peak: 0.72, ped: 0.34, noseE1: 2.2, noseE2: 0.45,
      tail: 'round', tailLen: 0.14, tailH: 0.13,
      fins: { dorsal: [[0.6, 0.7, 0.11, false]], adipose: 0.2, anal: [[0.04, 0.42, 0.06]], pelvic: 0.45, pectoral: 0.12 },
      colors: { back: '#2b2724', side: '#5a5144', belly: '#cbbfa2', fin: '#3a322b', pattern: '#1a1714', eye: '#c8b060' },
      pattern: 'mottled', eye: 0.022, eyeU: 0.88, barbels: 6,
    },
  },
  {
    id: 'carp', name: 'Moonscale Carp', rarity: 2, value: 40,
    length: [35, 90], weight: [1, 14],
    spots: { reeds: 3, open: 1, deep: 0.4 }, times: { dawn: 3, day: 1, dusk: 2, night: 2 },
    depth: [120, 280], baits: ['worm', 'cricket'],
    fight: { power: 1.1, endurance: 1.6, run: 0.4, dive: 0.4, rush: 0.2 },
    note: 'Big golden scales like coins. Cruises the shallows at dawn.',
    art: {
      depth: 0.34, top: 0.56, peak: 0.55, ped: 0.3, noseE1: 2, noseE2: 0.55,
      tail: 'fork', tailLen: 0.2, tailH: 0.22,
      fins: { dorsal: [[0.3, 0.62, 0.1, false]], anal: [[0.15, 0.25, 0.08]], pelvic: 0.55, pectoral: 0.12 },
      colors: { back: '#56461c', side: '#cba348', belly: '#f2dca2', fin: '#8c5a28', pattern: '#7a5a1a', eye: '#e8c058' },
      pattern: 'bigscales', eye: 0.04, eyeU: 0.88, barbels: 2,
    },
  },
  {
    id: 'eel', name: 'Gloom Eel', rarity: 3, value: 62,
    length: [50, 110], weight: [0.4, 3.5],
    spots: { reeds: 1, open: 0.3, deep: 3 }, times: { dawn: 0.3, day: 0, dusk: 1, night: 4 },
    depth: [240, 420], baits: ['jig', 'cricket', 'worm'],
    fight: { power: 0.95, endurance: 1.3, run: 0.2, dive: 0.4, rush: 0.45 },
    note: 'A ribbon of night. Writhes back toward the boat to throw the hook.',
    art: {
      depth: 0.065, top: 0.5, peak: 0.72, ped: 0.55, noseE1: 1.6, noseE2: 0.8,
      tail: 'eel', tailLen: 0, tailH: 0,
      fins: { ribbon: true, pectoral: 0.05 },
      colors: { back: '#1c2824', side: '#465a3e', belly: '#aaa272', fin: '#2a3428', pattern: '#0e1412', eye: '#d0d8a0' },
      pattern: 'plain', eye: 0.022, eyeU: 0.93, waves: 1.6, swing: 0.07,
    },
  },
  {
    id: 'sturgeon', name: 'Stonejaw Sturgeon', rarity: 4, value: 110,
    length: [80, 170], weight: [4, 30],
    spots: { reeds: 0, open: 0.5, deep: 3 }, times: { dawn: 1.5, day: 2, dusk: 1, night: 0.6 },
    depth: [300, 440], baits: ['jig'],
    fight: { power: 1.6, endurance: 2.2, run: 0.4, dive: 0.6, rush: 0.05 },
    note: 'Armoured in bony plates, older than the lantern. Hugs the deepest water.',
    art: {
      depth: 0.14, top: 0.5, peak: 0.45, ped: 0.3, noseE1: 1.15, noseE2: 1.0,
      tail: 'shark', tailLen: 0.2, tailH: 0.2,
      fins: { dorsal: [[0.17, 0.28, 0.08, false]], anal: [[0.13, 0.22, 0.06]], pelvic: 0.42, pectoral: 0.1 },
      colors: { back: '#474b54', side: '#8a9098', belly: '#e2ded4', fin: '#5a5e66', pattern: '#c8c6bc', eye: '#c0c0b0' },
      pattern: 'plates', eye: 0.02, eyeU: 0.82, barbels: 4, mouth: 'under',
    },
  },
  {
    id: 'tench', name: 'Velvet Tench', rarity: 2, value: 30,
    length: [25, 60], weight: [0.4, 4],
    spots: { reeds: 3, open: 0.5, deep: 0 }, times: { dawn: 2, day: 0.5, dusk: 3, night: 1 },
    depth: [150, 270], baits: ['worm', 'cricket'],
    fight: { power: 0.85, endurance: 1.3, run: 0.2, dive: 0.6, rush: 0.2 },
    note: 'Olive velvet skin and ruby eyes. Stirs in the mud as the light fades.',
    art: {
      depth: 0.3, top: 0.55, peak: 0.55, ped: 0.38, noseE1: 2, noseE2: 0.55,
      tail: 'square', tailLen: 0.17, tailH: 0.2,
      fins: { dorsal: [[0.45, 0.6, 0.13, false]], anal: [[0.18, 0.3, 0.1]], pelvic: 0.55, pectoral: 0.13 },
      colors: { back: '#283a1a', side: '#6a7a2c', belly: '#ccbb62', fin: '#2c381a', pattern: '#1c2a10', eye: '#d0302a' },
      pattern: 'velvet', eye: 0.035, eyeU: 0.88, barbels: 2,
    },
  },
  {
    id: 'koi', name: 'Lantern Koi', rarity: 5, value: 520,
    length: [70, 100], weight: [8, 18],
    spots: { reeds: 0, open: 0, deep: 1.1 }, times: { dawn: 0, day: 0, dusk: 0, night: 1 },
    depth: [230, 380], baits: ['cricket', 'jig'],
    fight: { power: 1.5, endurance: 2.0, run: 0.45, dive: 0.2, rush: 0.35 },
    note: 'The legend of the cove: a koi that glows like a lantern. Only at night, only over the drop-off.',
    legendary: true,
    art: {
      depth: 0.3, top: 0.55, peak: 0.55, ped: 0.3, noseE1: 2, noseE2: 0.6,
      tail: 'flowing', tailLen: 0.27, tailH: 0.3,
      fins: { dorsal: [[0.3, 0.62, 0.12, false]], anal: [[0.15, 0.26, 0.1]], pelvic: 0.55, pectoral: 0.18 },
      colors: { back: '#fff3df', side: '#fff0d8', belly: '#fffaf0', fin: '#ffe8d0', pattern: '#ff5a1e', accent: '#ffcc33', eye: '#202020' },
      pattern: 'koi', eye: 0.035, eyeU: 0.88, barbels: 2, glow: '#ffc04a',
    },
  },
];

export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((species) => [species.id, species]));

/** Length (cm), weight (kg) and coin value of a fish of this species at size 0..1. */
export function measureFish(species, size) {
  const [l0, l1] = species.length;
  const [w0, w1] = species.weight;
  const length = l0 + (l1 - l0) * size;
  const cube = (length ** 3 - l0 ** 3) / (l1 ** 3 - l0 ** 3);
  const weight = w0 + (w1 - w0) * cube;
  const value = Math.round(species.value * (0.7 + 0.9 * size ** 1.3));
  return { length: Math.round(length), weight: Math.round(weight * 100) / 100, value };
}

/** How tempted this species is right now, here, by this bait (0 = never shows up). */
export function appetite(species, spotId, phase, baitId) {
  const place = species.spots[spotId] ?? 0;
  const time = species.times[phase] ?? 0;
  const bait = species.baits.includes(baitId) ? 1.6 : 0.45;
  if (species.legendary && !species.baits.includes(baitId)) return 0;
  return place * time * bait;
}

/** On-screen length in pixels of a fish this long (cm). */
export function fishPixels(lengthCm) {
  return 28 + lengthCm * 1.3;
}

/** The hint the journal shows for a species not yet caught. */
export function speciesHint(species) {
  const bestSpot = Object.entries(species.spots).sort((a, b) => b[1] - a[1])[0][0];
  const bestTime = Object.entries(species.times).sort((a, b) => b[1] - a[1])[0][0];
  const spotNames = { reeds: 'Reed Shallows', open: 'Open Water', deep: 'Deep Drop-off' };
  return `${spotNames[bestSpot]} · ${bestTime}`;
}
