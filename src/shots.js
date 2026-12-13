// Deterministic screenshot scenes behind ?shot=title|fight|catch|report&seed=N.
// Each scene stages the real game state and advances real simulation steps so every
// screenshot is a genuine, repeatable render of Lantern Cove's own code.
import { STEP, SURFACE_Y } from './config.js';
import { SPECIES_BY_ID, measureFish } from './fish-species.js';
import { beginFight, populateSpotFish, startNewVoyage, updateGame } from './fishing.js';
import { addRipple } from './water.js';
import { spawnBubbles, spawnSplash } from './particles.js';

const NO_INPUT = { x: 680, y: 360, held: false, pressed: false, released: false, clicks: [], keys: [] };

function recordCatch(game, speciesId, size, spotName, hour, isNew = true) {
  const species = SPECIES_BY_ID[speciesId];
  const m = measureFish(species, size);
  const existing = game.log[speciesId];
  if (!existing) {
    game.log[speciesId] = { count: 1, bestWeight: m.weight, bestLength: m.length, bestValue: m.value };
  } else {
    existing.count += 1;
    existing.bestWeight = Math.max(existing.bestWeight, m.weight);
    existing.bestLength = Math.max(existing.bestLength, m.length);
    existing.bestValue = Math.max(existing.bestValue, m.value);
  }
  const entry = {
    species,
    weight: m.weight,
    length: m.length,
    value: m.value,
    isNew,
    isRecord: false,
    spotName,
    hour,
  };
  game.dayCatches.push(entry);
  game.totalCatches += 1;
  game.coins += m.value;
  game.totalEarned += m.value;
  game.lastCatch = entry;
  if (!game.bestCatchOverall || m.weight > game.bestCatchOverall.weight) game.bestCatchOverall = entry;
  return entry;
}

/** Configure `game` deterministically for the requested screenshot name. */
export function stageShot(name, game) {
  if (name === 'title' || name === 'start') {
    game.screen = 'title';
    game.day = 1;
    game.hour = 17.85;
    game.spotIndex = 0;
    populateSpotFish(game);
    // Gently float a cast line in open golden water so the cover immediately reads as a fishing scene.
    game.cast.mode = 'waiting';
    game.cast.bobber.x = 764;
    game.cast.bobber.y = SURFACE_Y;
    game.cast.bobber.hookY = SURFACE_Y + 115;
    addRipple(game.ripples, 764, 0.78);
    addRipple(game.ripples, 764, 0.42, 0.28);
    for (let i = 0; i < 90; i += 1) updateGame(game, STEP, NO_INPUT);
    return;
  }

  startNewVoyage(game);
  game.toast.timer = 0;

  if (name === 'fight' || name === 'play') {
    game.day = 2;
    game.hour = 18.7; // glowing crimson-amber dusk
    game.spotIndex = 1; // Open Water with lighthouse
    game.inventory.ownedRods.push('ash');
    game.inventory.rod = 'ash';
    game.inventory.ownedLines.push('silk');
    game.inventory.line = 'silk';
    game.inventory.ownedBaits.push('spinner');
    game.inventory.bait = 'spinner';

    // Prior catches already tallied in the creel and purse.
    recordCatch(game, 'perch', 0.62, 'Reed Shallows', 6.4, true);
    recordCatch(game, 'bream', 0.55, 'Reed Shallows', 7.8, true);
    recordCatch(game, 'trout', 0.72, 'Open Water', 9.2, true);
    recordCatch(game, 'carp', 0.68, 'Reed Shallows', 16.5, true);
    game.coins = 342;
    game.totalEarned = 522;
    populateSpotFish(game);

    // Stage a dramatic trophy Marsh Pike fighting near the surface on a taut bent line!
    const pikeSpec = SPECIES_BY_ID.pike;
    const pm = measureFish(pikeSpec, 0.84);
    const pike = {
      id: 9001,
      species: pikeSpec,
      size: 0.84,
      length: pm.length,
      weight: pm.weight,
      value: pm.value,
      x: 760,
      y: SURFACE_Y + 42,
      vx: 0,
      vy: 0,
      dir: 1,
      phase: 1.4,
      state: 'swim',
      baseSpeed: 28,
    };
    game.ambientFish.push(pike);
    beginFight(game, pike);

    // Advance the real fight with reeling active so tension, bend, bubbles & splashes are authentic.
    const reelInput = { ...NO_INPUT, held: true };
    for (let i = 0; i < 48; i += 1) updateGame(game, STEP, reelInput);
    // Fine-tune composition so the fish breaks clearly near the upper water with vivid splash.
    if (game.cast.fight) {
      // Keep ambient fish outside the hero pike's immediate silhouette so the catch reads crisply.
      for (const f of game.ambientFish) {
        if (f !== pike && Math.hypot(f.x - 710, f.y - (SURFACE_Y + 42)) < 210) {
          f.x = f.x < 710 ? 420 : 1020;
          f.y = Math.max(f.y, SURFACE_Y + 125);
        }
      }
      game.cast.fight.fishX = 710;
      game.cast.fight.fishY = SURFACE_Y + 38;
      game.cast.fight.fishDir = 1;
      game.cast.fight.fishAngle = -0.22;
      game.cast.fight.tension = 0.84;
      game.cast.fight.stamina = game.cast.fight.maxStamina * 0.44;
      game.cast.fight.distance = 13.8;
      game.cast.fight.surgeType = 'run';
      const entryX = 788;
      addRipple(game.ripples, entryX, 0.96);
      addRipple(game.ripples, entryX, 0.56, 0.12);
      spawnSplash(game.particles, entryX, SURFACE_Y, 1.05, game.rng);
      spawnBubbles(game.particles, 725, SURFACE_Y + 50, 8, game.rng);
      // Clear initial "HOOKED!" popup and advance a few frames so droplets arc naturally.
      game.particles.popups.length = 0;
      for (let i = 0; i < 10; i += 1) updateGame(game, STEP, reelInput);
    }
    return;
  }

  if (name === 'catch') {
    game.day = 2;
    game.hour = 17.65; // golden hour
    game.spotIndex = 1; // Open Water
    game.inventory.ownedRods.push('ash');
    game.inventory.rod = 'ash';
    populateSpotFish(game);

    recordCatch(game, 'perch', 0.65, 'Reed Shallows', 6.3, false);
    recordCatch(game, 'roach', 0.52, 'Reed Shallows', 8.0, false);
    recordCatch(game, 'bream', 0.7, 'Reed Shallows', 11.4, false);
    recordCatch(game, 'carp', 0.6, 'Reed Shallows', 15.2, false);
    // Hero catch card: a gleaming Freckled Trout with rose stripe & freckles!
    recordCatch(game, 'trout', 0.86, 'Open Water', 17.65, true);
    game.coins = 394;
    game.totalEarned = 574;
    game.screen = 'catch';
    addRipple(game.ripples, 360, 0.9);
    for (let i = 0; i < 24; i += 1) updateGame(game, STEP, NO_INPUT);
    return;
  }

  if (name === 'report' || name === 'end') {
    game.day = 2;
    game.hour = 23.6; // starlit moonlit cove behind the Evening Ledger
    game.spotIndex = 2; // Deep Drop-off
    game.inventory.ownedRods.push('ash');
    game.inventory.rod = 'ash';
    game.inventory.ownedLines.push('silk');
    game.inventory.line = 'silk';
    populateSpotFish(game);

    // Earlier Day 1 discoveries in the journal.
    game.log.roach = { count: 3, bestWeight: 0.42, bestLength: 26, bestValue: 11 };
    game.log.darter = { count: 2, bestWeight: 0.18, bestLength: 21, bestValue: 9 };
    game.totalCatches = 5;
    game.coins = 264;
    game.totalEarned = 444;

    // Day 2 varied haul across spots & times of day.
    recordCatch(game, 'pike', 0.82, 'Open Water', 18.6, true);
    recordCatch(game, 'catfish', 0.76, 'Deep Drop-off', 22.1, true);
    recordCatch(game, 'eel', 0.71, 'Deep Drop-off', 23.2, true);
    recordCatch(game, 'trout', 0.78, 'Open Water', 6.8, true);
    recordCatch(game, 'carp', 0.66, 'Reed Shallows', 7.5, false);
    recordCatch(game, 'tench', 0.62, 'Reed Shallows', 19.3, true);
    recordCatch(game, 'perch', 0.74, 'Reed Shallows', 13.4, false);

    game.screen = 'report';
    for (let i = 0; i < 30; i += 1) updateGame(game, STEP, NO_INPUT);
    return;
  }

  if (name === 'shop' || name === 'journal') {
    game.day = 2;
    game.hour = 17.5;
    game.spotIndex = 0;
    game.coins = 480;
    recordCatch(game, 'perch', 0.65, 'Reed Shallows', 6.5, true);
    recordCatch(game, 'trout', 0.75, 'Open Water', 7.2, true);
    recordCatch(game, 'pike', 0.8, 'Open Water', 18.2, true);
    recordCatch(game, 'koi', 0.9, 'Deep Drop-off', 23.4, true);
    game.screen = name;
    for (let i = 0; i < 16; i += 1) updateGame(game, STEP, NO_INPUT);
  }
}
