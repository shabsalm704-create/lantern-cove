// Tackle the player owns and can buy at the dock shop: rods (cast reach and reel control),
// lines (snap threshold and colour), and baits/lures (which species they tempt and how fast
// they bite). Equipped gear visibly changes both the rod/line art and the physics.

export const RODS = [
  {
    id: 'bamboo',
    name: 'Willow Cane Rod',
    price: 0,
    castRange: 440, // extra px beyond CAST_MIN_X
    reelPower: 1.0,
    tensionControl: 1.0,
    color: '#c99b52',
    tipColor: '#e4c27c',
    note: 'Grandmother\'s old cane pole. Nimble in the reeds, short reach.',
  },
  {
    id: 'ash',
    name: 'Split-Ash Caster',
    price: 180,
    castRange: 640,
    reelPower: 1.24,
    tensionControl: 1.18,
    color: '#9c6234',
    tipColor: '#d9a468',
    note: 'Longer flex reaches open water and calms sudden lunges.',
  },
  {
    id: 'carbon',
    name: 'Lanternwood Graphite',
    price: 460,
    castRange: 840,
    reelPower: 1.52,
    tensionControl: 1.4,
    color: '#34414f',
    tipColor: '#f0b84c',
    note: 'Reaches right across the deep drop-off with steady drag.',
  },
];

export const LINES = [
  {
    id: 'twine',
    name: 'Hemp Twine (4 lb)',
    price: 0,
    snapThreshold: 0.84, // tension where red danger begins
    snapGrace: 0.9, // seconds in red zone before snapping
    color: '#ece5d0',
    width: 1.5,
    note: 'Honest twine. Holds perch and trout, fears big pike.',
  },
  {
    id: 'silk',
    name: 'Oiled Silk (10 lb)',
    price: 150,
    snapThreshold: 0.9,
    snapGrace: 1.45,
    color: '#d8f0ee',
    width: 1.7,
    note: 'Supple line that rides out hard runs without fraying.',
  },
  {
    id: 'braid',
    name: 'Lantern Braid (24 lb)',
    price: 380,
    snapThreshold: 0.95,
    snapGrace: 2.1,
    color: '#f5d27a',
    width: 2.0,
    note: 'Gold-flecked braided cord built for sturgeon and legends.',
  },
];

export const BAITS = [
  {
    id: 'worm',
    name: 'Garden Worm',
    price: 0,
    biteSpeed: 1.0,
    sinkDepth: 120,
    color: '#c96d5e',
    note: 'Trusted all-rounder for perch, bream, roach and carp.',
  },
  {
    id: 'cricket',
    name: 'Lantern Cricket',
    price: 90,
    biteSpeed: 1.22,
    sinkDepth: 165,
    color: '#d4a644',
    note: 'Chirps on the water. Tempts trout, carp, catfish and the Koi.',
  },
  {
    id: 'spinner',
    name: 'Brass Spoon Spinner',
    price: 140,
    biteSpeed: 1.18,
    sinkDepth: 115,
    color: '#f0c24b',
    note: 'Flashes like a minnow. Drives marsh pike and trout wild.',
  },
  {
    id: 'jig',
    name: 'Glow-Bead Deep Jig',
    price: 220,
    biteSpeed: 1.12,
    sinkDepth: 280,
    color: '#6ce2cc',
    note: 'Sinks fast into the abyss for eels, catfish, sturgeon and the Koi.',
  },
];

export function byId(list, id) {
  return list.find((item) => item.id === id) ?? list[0];
}

export function equippedGear(inventory) {
  return {
    rod: byId(RODS, inventory.rod),
    line: byId(LINES, inventory.line),
    bait: byId(BAITS, inventory.bait),
  };
}
