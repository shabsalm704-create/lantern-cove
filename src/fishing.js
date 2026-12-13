// Core gameplay simulation and state machine for Lantern Cove:
// ambient underwater fish ecology, casting arc, nibble vs bite reading, tactical tension
// fight, dramatic fish landing, rowing between spots, day progression, and win/lose checks.
import { BOAT, CAST_MIN_X, COLORS, DAY, FIGHT, GOAL, PX_PER_M, SURFACE_Y, VIEW } from './config.js';
import { clamp, lerp, weightedPick } from './rng.js';
import { phaseOf } from './clock.js';
import { SPOTS, bottomY, swimBand } from './spots.js';
import { SPECIES, appetite, fishPixels, measureFish } from './fish-species.js';
import { equippedGear } from './gear.js';
import { addRipple, createRipples, surfaceAt, updateRipples } from './water.js';
import { rodGeometry } from './boat.js';
import { createParticles, spawnBubbles, spawnPopup, spawnSplash, updateParticles } from './particles.js';
import { setAudioPhase, setLineTension, sfx } from './audio.js';

let nextFishId = 1;

/** Create a fresh game state ready for the title screen or a new 5-day voyage. */
export function createGame(rng) {
  const game = {
    rng,
    screen: 'title', // title | play | catch | shop | journal | report | win | lose
    winReason: null, // 'debt' | 'koi'
    time: 0,
    day: 1,
    hour: 17.6, // golden hour on title screen
    spotIndex: 0,
    coins: 0,
    totalEarned: 0,
    debtPaid: false,
    inventory: {
      rod: 'bamboo',
      line: 'twine',
      bait: 'worm',
      ownedRods: ['bamboo'],
      ownedLines: ['twine'],
      ownedBaits: ['worm'],
    },
    log: {}, // speciesId -> { count, bestWeight, bestLength, bestValue }
    dayCatches: [],
    totalCatches: 0,
    bestCatchOverall: null,
    lastCatch: null,
    ripples: createRipples(),
    particles: createParticles(),
    ambientFish: [],
    cast: freshCast(),
    shake: { mag: 0, x: 0, y: 0 },
    slowMo: 0,
    toast: { text: '', timer: 0 },
  };
  populateSpotFish(game);
  return game;
}

function freshCast() {
  return {
    mode: 'idle', // idle | charging | casting | waiting | nibble | bite | fighting | landing | rowing
    aimX: 660,
    power: 0,
    chargeDir: 1,
    castSwing: 0,
    bobber: { x: 600, y: SURFACE_Y, startX: 370, startY: 170, targetX: 600, targetY: SURFACE_Y, t: 0, duration: 0.55, submerge: 0, tilt: 0, hookY: SURFACE_Y + 90 },
    biteTimer: 0,
    waitTimer: 0,
    biteFish: null,
    fight: null,
    landing: null,
    row: null,
  };
}

export function currentSpot(game) {
  return SPOTS[game.spotIndex];
}

export function showToast(game, text, duration = 2.6) {
  game.toast.text = text;
  game.toast.timer = duration;
}

/** Begin a fresh 5-day voyage from Day 1 Dawn at Reed Shallows. */
export function startNewVoyage(game) {
  game.screen = 'play';
  game.winReason = null;
  game.day = 1;
  game.hour = DAY.startHour;
  game.spotIndex = 0;
  game.coins = 0;
  game.totalEarned = 0;
  game.debtPaid = false;
  game.inventory = {
    rod: 'bamboo',
    line: 'twine',
    bait: 'worm',
    ownedRods: ['bamboo'],
    ownedLines: ['twine'],
    ownedBaits: ['worm'],
  };
  game.log = {};
  game.dayCatches = [];
  game.totalCatches = 0;
  game.bestCatchOverall = null;
  game.lastCatch = null;
  game.ripples = createRipples();
  game.particles = createParticles();
  game.cast = freshCast();
  game.slowMo = 0;
  game.shake.mag = 0;
  populateSpotFish(game);
  setAudioPhase(phaseOf(game.hour));
  showToast(game, 'Hold Click or Space to cast · Pay 1,500g debt in 5 days or land the Lantern Koi', 4.5);
}

/** Start the next morning after closing the Day Report. */
export function startNextDay(game) {
  if (game.day >= DAY.totalDays) {
    game.screen = 'lose';
    sfx.lose();
    return;
  }
  game.day += 1;
  game.hour = DAY.startHour;
  game.dayCatches = [];
  game.cast = freshCast();
  game.screen = 'play';
  populateSpotFish(game);
  setAudioPhase(phaseOf(game.hour));
  showToast(game, `Day ${game.day} of ${DAY.totalDays} · Dawn breaks over ${currentSpot(game).name}`, 3.2);
}

/** Pay Grandmother's boat debt if affordable and trigger victory! */
export function payBoatDebt(game) {
  if (game.coins < GOAL.debt) return false;
  game.coins -= GOAL.debt;
  game.debtPaid = true;
  game.winReason = 'debt';
  game.screen = 'win';
  setLineTension(0, false);
  sfx.win();
  return true;
}

/** Row the skiff to another spot (0, 1 or 2). Costs DAY.rowHours. */
export function rowToSpot(game, nextIndex) {
  if (nextIndex < 0 || nextIndex >= SPOTS.length) return false;
  if (nextIndex === game.spotIndex) return false;
  if (game.cast.mode === 'fighting' || game.cast.mode === 'landing' || game.cast.mode === 'rowing') return false;
  game.cast = freshCast();
  game.cast.mode = 'rowing';
  game.cast.row = { targetSpot: nextIndex, t: 0, duration: 1.05, switched: false };
  setLineTension(0, false);
  sfx.row();
  return true;
}

function pickSpeciesForSpot(game) {
  const spot = currentSpot(game);
  const phase = phaseOf(game.hour);
  const { bait } = equippedGear(game.inventory);
  const entries = SPECIES.map((species) => ({
    item: species,
    weight: appetite(species, spot.id, phase, bait.id),
  })).filter((e) => e.weight > 0);
  return weightedPick(game.rng, entries) ?? SPECIES[0];
}

function spawnOneAmbientFish(game, randomX = true) {
  const spot = currentSpot(game);
  const species = pickSpeciesForSpot(game);
  const size = clamp(Math.pow(game.rng(), 1.25), 0.06, 0.99);
  const m = measureFish(species, size);
  const x = randomX ? game.rng.range(360, VIEW.width - 60) : (game.rng.chance(0.5) ? VIEW.width + 50 : 320);
  const band = swimBand(spot, clamp(x, 340, VIEW.width - 40));
  const desiredTop = SURFACE_Y + species.depth[0] * 0.72;
  const desiredBot = SURFACE_Y + species.depth[1] * 0.78;
  const y = clamp(game.rng.range(desiredTop, desiredBot), band.top + 8, band.bottom - 12);
  const dir = game.rng.chance(0.5) ? 1 : -1;
  const speed = game.rng.range(18, 38) * (species.legendary ? 0.75 : 1);
  return {
    id: nextFishId++,
    species,
    size,
    length: m.length,
    weight: m.weight,
    value: m.value,
    x,
    y,
    vx: dir * speed,
    vy: 0,
    dir,
    phase: game.rng.range(0, Math.PI * 2),
    state: 'swim',
    nibblesLeft: 0,
    nibbleTimer: 0,
    spookTimer: 0,
    baseSpeed: speed,
  };
}

/** Populate the current spot with ambient underwater fish suitable for spot + time + bait. */
export function populateSpotFish(game) {
  game.ambientFish = [];
  const count = 8;
  for (let i = 0; i < count; i += 1) {
    game.ambientFish.push(spawnOneAmbientFish(game, true));
  }
}

function addShake(game, amount) {
  game.shake.mag = Math.max(game.shake.mag, amount);
}

/** Start a fight with `fish` (used by live bite strike and by deterministic shots). */
export function beginFight(game, fish) {
  const { bait } = equippedGear(game.inventory);
  const spot = currentSpot(game);
  const distPx = Math.max(120, fish.x - BOAT.x);
  const distM = clamp(distPx / PX_PER_M, 6, FIGHT.maxLine - 4);
  const weightFactor = 0.65 + Math.log10(1 + fish.weight * 2.2) * 0.85;
  const maxStamina = 100 * fish.species.fight.endurance * weightFactor;

  fish.state = 'hooked';
  game.cast.mode = 'fighting';
  game.cast.biteFish = null;
  game.cast.fight = {
    fish,
    distance: distM,
    startDistance: distM,
    tension: 0.42,
    danger: 0,
    slackTime: 0,
    stamina: maxStamina,
    maxStamina,
    surgeType: 'run',
    surgeTimer: 1.15,
    surgeStrength: fish.species.fight.power * weightFactor,
    reelTickAcc: 0,
    reelTurn: 0,
    fishX: fish.x,
    fishY: clamp(fish.y, SURFACE_Y + 34, Math.min(bottomY(spot, fish.x) - 20, 670)),
    fishAngle: 0,
    fishDir: 1,
    baitId: bait.id,
    splashAcc: 0,
  };
  addShake(game, 5);
  addRipple(game.ripples, fish.x, 0.9);
  spawnSplash(game.particles, fish.x, SURFACE_Y, 0.85, game.rng);
  spawnPopup(game.particles, fish.x, SURFACE_Y - 40, 'HOOKED!', COLORS.gold, 26, 1.1);
  sfx.hooked();
}

function finishCatch(game, fish) {
  const spot = currentSpot(game);
  const entry = game.log[fish.species.id];
  const isNew = !entry;
  const isRecord = Boolean(entry && fish.weight > entry.bestWeight);

  if (!entry) {
    game.log[fish.species.id] = {
      count: 1,
      bestWeight: fish.weight,
      bestLength: fish.length,
      bestValue: fish.value,
    };
  } else {
    entry.count += 1;
    entry.bestWeight = Math.max(entry.bestWeight, fish.weight);
    entry.bestLength = Math.max(entry.bestLength, fish.length);
    entry.bestValue = Math.max(entry.bestValue, fish.value);
  }

  const record = {
    species: fish.species,
    weight: fish.weight,
    length: fish.length,
    value: fish.value,
    isNew,
    isRecord,
    spotName: spot.name,
    hour: game.hour,
  };
  game.dayCatches.push(record);
  game.totalCatches += 1;
  game.coins += fish.value;
  game.totalEarned += fish.value;
  game.lastCatch = record;
  if (!game.bestCatchOverall || fish.weight > game.bestCatchOverall.weight) {
    game.bestCatchOverall = record;
  }

  // Remove caught fish and replace it in the spot pool.
  const idx = game.ambientFish.indexOf(fish);
  if (idx !== -1) game.ambientFish.splice(idx, 1);
  game.ambientFish.push(spawnOneAmbientFish(game, false));

  game.cast = freshCast();
  setLineTension(0, false);
  game.screen = 'catch';
  sfx.fanfare(fish.species.rarity);
  sfx.coin(Math.ceil(fish.value / 25));
}

function endDay(game) {
  game.cast = freshCast();
  setLineTension(0, false);
  game.screen = 'report';
  sfx.dayEnd();
}

function updateAmbientFish(game, dt) {
  const spot = currentSpot(game);
  const cast = game.cast;
  const { bait } = equippedGear(game.inventory);
  const bob = cast.bobber;
  const hookX = bob.x;
  const hookY = bob.hookY;

  for (let i = 0; i < game.ambientFish.length; i += 1) {
    const f = game.ambientFish[i];
    if (f.state === 'hooked') continue;

    f.phase += dt * (f.state === 'spooked' ? 14 : f.state === 'approach' ? 7 : 4.2);

    if (f.state === 'spooked') {
      f.spookTimer -= dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.spookTimer <= 0) {
        f.state = 'swim';
        f.vx = f.dir * f.baseSpeed;
        f.vy = 0;
      }
      continue;
    }

    if (f.state === 'approach' || f.state === 'nibble') {
      const dx = hookX - f.x;
      const dy = hookY - f.y;
      const dist = Math.hypot(dx, dy);
      f.dir = dx >= 0 ? 1 : -1;
      if (dist > 14) {
        const spd = 66;
        f.x += (dx / dist) * spd * dt;
        f.y += (dy / dist) * spd * dt;
      } else if (cast.mode === 'waiting') {
        // Begin nibbling!
        f.state = 'nibble';
        cast.mode = 'nibble';
        f.nibblesLeft = game.rng.int(1, 3);
        f.nibbleTimer = game.rng.range(0.55, 1.05) / bait.biteSpeed;
        bob.submerge = 0.25;
        bob.tilt = game.rng.range(-0.35, 0.35);
        addRipple(game.ripples, bob.x, 0.3);
        sfx.nibble();
      }
      continue;
    }

    // Normal leisurely cruise within the spot's swim band (scatters away from a thrashing hooked fish).
    if (cast.mode === 'fighting' && cast.fight) {
      const dx = f.x - cast.fight.fishX;
      const dy = f.y - cast.fight.fishY;
      const d = Math.hypot(dx, dy);
      if (d < 175 && d > 1) {
        f.vx = (dx / d) * 115;
        f.dir = f.vx >= 0 ? 1 : -1;
        f.y += (dy / d) * 55 * dt;
      }
    }
    f.x += f.vx * dt;
    f.y += Math.sin(game.time * 0.9 + f.id) * 6 * dt;
    if (f.x < 330) {
      f.x = 330;
      f.dir = 1;
      f.vx = Math.abs(f.baseSpeed);
    } else if (f.x > VIEW.width - 45) {
      f.x = VIEW.width - 45;
      f.dir = -1;
      f.vx = -Math.abs(f.baseSpeed);
    }
    const band = swimBand(spot, f.x);
    f.y = clamp(f.y, band.top + 8, band.bottom - 14);
  }
}

function spookBiteFish(game, reason) {
  const f = game.cast.biteFish;
  if (f) {
    f.state = 'spooked';
    f.dir = 1;
    f.vx = 260;
    f.vy = 35;
    f.spookTimer = 1.6;
  }
  const bx = game.cast.bobber.x;
  spawnPopup(game.particles, bx, SURFACE_Y - 30, reason, COLORS.red, 18, 1.2);
  addRipple(game.ripples, bx, 0.45);
  game.cast = freshCast();
  sfx.escape();
}

function updateFight(game, dt, input) {
  const fight = game.cast.fight;
  const fish = fight.fish;
  const spot = currentSpot(game);
  const { rod, line } = equippedGear(game.inventory);
  const reeling = input.held;

  // Surge state machine: fish switches between resting, running away, diving deep, or rushing boat.
  fight.surgeTimer -= dt;
  if (fight.surgeTimer <= 0) {
    const fStats = fish.species.fight;
    const tired = 1 - clamp(fight.stamina / fight.maxStamina, 0, 1);
    const choice = weightedPick(game.rng, [
      { item: 'idle', weight: 0.42 + tired * 0.65 },
      { item: 'run', weight: fStats.run * (1.1 - tired * 0.45) },
      { item: 'dive', weight: fStats.dive * (1.1 - tired * 0.4) },
      { item: 'rush', weight: fStats.rush * (1.0 - tired * 0.35) },
    ]);
    fight.surgeType = choice;
    fight.surgeTimer = choice === 'idle' ? game.rng.range(1.1, 1.8) : game.rng.range(0.85, 1.55);
    if (choice === 'run' || choice === 'dive') {
      spawnBubbles(game.particles, fight.fishX, fight.fishY, 4, game.rng);
    }
  }

  // Compute target tension from fish surge + player reeling.
  const power = fight.surgeStrength / rod.tensionControl;
  let surgePull = 0;
  if (fight.surgeType === 'run') surgePull = 0.56 * power;
  else if (fight.surgeType === 'dive') surgePull = 0.48 * power;
  else if (fight.surgeType === 'rush') surgePull = -0.26;
  else surgePull = 0.16 * power;

  const reelLoad = reeling ? 0.54 : -0.08;
  const targetTension = clamp(surgePull + reelLoad, 0.02, 1.18);
  const rate = targetTension > fight.tension ? FIGHT.tensionRise : FIGHT.tensionFall;
  fight.tension = clamp(fight.tension + (targetTension - fight.tension) * Math.min(1, rate * dt), 0, 1.15);

  // Distance & stamina updates.
  const tiredFactor = clamp(fight.stamina / fight.maxStamina, 0.12, 1);
  if (reeling) {
    fight.reelTurn += dt * 13;
    fight.reelTickAcc += dt;
    if (fight.reelTickAcc > 0.09) {
      fight.reelTickAcc = 0;
      sfx.reelTick();
    }
    if (fight.surgeType === 'run') {
      // Fighting a hard run head-on barely gains distance, mostly heats tension.
      fight.distance += (0.8 * tiredFactor - 0.5 * rod.reelPower) * dt;
    } else if (fight.surgeType === 'dive') {
      fight.distance -= 1.5 * rod.reelPower * dt;
    } else if (fight.surgeType === 'rush') {
      fight.distance -= 5.2 * rod.reelPower * dt;
    } else {
      fight.distance -= (4.6 * rod.reelPower + (1 - tiredFactor) * 2.2) * dt;
    }
  } else {
    // Giving line relieves tension, fish takes line if running or swims closer if rushing.
    if (fight.surgeType === 'run') fight.distance += (3.8 * tiredFactor) * dt;
    else if (fight.surgeType === 'dive') fight.distance += (1.8 * tiredFactor) * dt;
    else if (fight.surgeType === 'rush') fight.distance -= 2.4 * dt;
    else fight.distance += 0.4 * dt;
  }

  // Fish tires fastest when player keeps tension in the readable sweet band!
  const inSweet = fight.tension >= FIGHT.sweetLow && fight.tension <= line.snapThreshold;
  const drain = (inSweet ? 22 : fight.tension > 0.25 ? 11 : 3) * (fight.surgeType === 'idle' ? 0.85 : 1.35);
  fight.stamina = Math.max(0, fight.stamina - drain * dt);

  // Snap danger when tension stays past line.snapThreshold.
  if (fight.tension >= line.snapThreshold) {
    fight.danger += dt / line.snapGrace;
    addShake(game, 2.2);
  } else {
    fight.danger = Math.max(0, fight.danger - dt * 0.85);
  }

  // Slack timer when line goes completely loose.
  if (fight.tension < FIGHT.slackAt) {
    fight.slackTime += dt;
  } else {
    fight.slackTime = Math.max(0, fight.slackTime - dt * 1.8);
  }

  // Position the fighting fish vividly in the water so the player sees its struggle!
  const targetX = clamp(BOAT.x + 115 + fight.distance * PX_PER_M, BOAT.x + 120, VIEW.width - 70);
  const band = swimBand(spot, targetX);
  const closeRatio = clamp(1 - fight.distance / Math.max(8, fight.startDistance), 0, 1);
  // As fish comes closer or tires, it rises right up near the surface with dramatic splashes!
  let desiredY = lerp(SURFACE_Y + 135, SURFACE_Y + 22, closeRatio);
  if (fight.surgeType === 'dive') desiredY += 85;
  else if (fight.surgeType === 'run') desiredY -= 16;
  desiredY = clamp(desiredY, SURFACE_Y + 14, band.bottom - 18);

  const prevX = fight.fishX;
  const prevY = fight.fishY;
  fight.fishX = lerp(fight.fishX, targetX, Math.min(1, dt * 6));
  fight.fishY = lerp(fight.fishY, desiredY, Math.min(1, dt * 4.5));
  fight.fishDir = fight.surgeType === 'rush' ? -1 : 1;
  const dx = fight.fishX - prevX;
  const dy = fight.fishY - prevY;
  const targetAngle = fight.surgeType === 'dive'
    ? 0.42
    : fight.surgeType === 'rush'
      ? -0.15
      : clamp(Math.atan2(dy, Math.abs(dx) + 8) * 0.45 - 0.14, -0.5, 0.45);
  fight.fishAngle = lerp(fight.fishAngle, targetAngle, Math.min(1, dt * 8));
  fish.x = fight.fishX;
  fish.y = fight.fishY;
  fish.phase += dt * (11 + fight.tension * 10);

  // Surface splashes & bubbles during the fight.
  fight.splashAcc += dt;
  if (fight.fishY < SURFACE_Y + 46 && fight.splashAcc > 0.24) {
    fight.splashAcc = 0;
    addRipple(game.ripples, fight.fishX, 0.55);
    spawnSplash(game.particles, fight.fishX, SURFACE_Y, 0.48, game.rng);
    spawnBubbles(game.particles, fight.fishX, fight.fishY, 3, game.rng);
  }

  setLineTension(fight.tension, true);

  // Check lose conditions for the fight: snapped line, thrown hook, or spooled out.
  if (fight.danger >= 1) {
    addShake(game, 10);
    spawnPopup(game.particles, fight.fishX, SURFACE_Y - 40, 'LINE SNAPPED!', COLORS.red, 24, 1.5);
    sfx.snap();
    fish.state = 'spooked';
    fish.vx = 280;
    fish.spookTimer = 1.8;
    game.cast = freshCast();
    setLineTension(0, false);
    showToast(game, 'The line snapped! Release reel during red surges or upgrade your line.', 3.4);
    return;
  }
  if (fight.slackTime >= FIGHT.slackGrace) {
    spawnPopup(game.particles, fight.fishX, SURFACE_Y - 40, 'HOOK THROWN!', COLORS.red, 22, 1.4);
    sfx.escape();
    fish.state = 'spooked';
    fish.vx = 240;
    fish.spookTimer = 1.6;
    game.cast = freshCast();
    setLineTension(0, false);
    showToast(game, 'Too much slack! Hold reel when the fish rushes toward the boat.', 3.4);
    return;
  }
  if (fight.distance >= FIGHT.maxLine) {
    spawnPopup(game.particles, VIEW.width - 120, SURFACE_Y - 40, 'SPOOLED!', COLORS.red, 22, 1.4);
    sfx.escape();
    fish.state = 'swim';
    game.cast = freshCast();
    setLineTension(0, false);
    return;
  }

  // Landed! Dramatic leap out of the water with weight-scaled shake and slow-mo beat.
  if (fight.distance <= FIGHT.landAt) {
    const weightImpact = clamp(0.45 + Math.log10(1 + fish.weight * 1.5) * 0.75, 0.45, 1.4);
    addShake(game, 6 + weightImpact * 9);
    game.slowMo = 0.28;
    addRipple(game.ripples, fight.fishX, 1.0);
    addRipple(game.ripples, fight.fishX, 0.75, 0.16);
    spawnSplash(game.particles, fight.fishX, SURFACE_Y, 1.15 * weightImpact, game.rng);
    spawnPopup(game.particles, fight.fishX, SURFACE_Y - 56, `+${fish.value}g`, COLORS.gold, 28, 1.4);
    sfx.splash(weightImpact);
    setLineTension(0, false);
    game.cast.mode = 'landing';
    game.cast.landing = {
      fish,
      startX: fight.fishX,
      startY: SURFACE_Y,
      x: fight.fishX,
      y: SURFACE_Y,
      t: 0,
      duration: 0.78,
      angle: -0.6,
    };
    game.cast.fight = null;
  }
}

/** Advance the world by `dt` seconds (called at fixed 1/60s steps from main.js). */
export function updateGame(game, dt, input) {
  const realDt = dt;
  if (game.slowMo > 0) {
    game.slowMo = Math.max(0, game.slowMo - realDt);
    dt = realDt * 0.32;
  }
  game.time += dt;

  // Decay screen shake smoothly.
  if (game.shake.mag > 0.1) {
    game.shake.mag = Math.max(0, game.shake.mag - realDt * 24);
    game.shake.x = (game.rng() - 0.5) * 2 * game.shake.mag;
    game.shake.y = (game.rng() - 0.5) * 2 * game.shake.mag;
  } else {
    game.shake.mag = 0;
    game.shake.x = 0;
    game.shake.y = 0;
  }

  if (game.toast.timer > 0) game.toast.timer = Math.max(0, game.toast.timer - realDt);

  updateRipples(game.ripples, dt);
  updateParticles(game.particles, dt);

  // Ambient fish keep swimming softly even behind title or menus.
  updateAmbientFish(game, dt);

  if (game.screen !== 'play') {
    setLineTension(0, false);
    return;
  }

  // Advance day clock (paused during rowing transition).
  const prevPhase = phaseOf(game.hour);
  if (game.cast.mode !== 'rowing') {
    game.hour += dt / DAY.secondsPerHour;
    const nextPhase = phaseOf(game.hour);
    if (nextPhase !== prevPhase) {
      setAudioPhase(nextPhase);
      // Gently refresh half the fish pool when the time-of-day shifts so dusk/night fish appear!
      for (let i = 0; i < game.ambientFish.length; i += 2) {
        if (game.ambientFish[i].state === 'swim') {
          game.ambientFish[i] = spawnOneAmbientFish(game, true);
        }
      }
      if (nextPhase === 'dusk') showToast(game, 'Dusk settles · Marsh Pike are on the hunt', 3.0);
      else if (nextPhase === 'night') showToast(game, 'Night falls · Catfish, Eels & the Lantern Koi stir in the deep', 3.4);
    }
    // End the day once the hour hits 01:00 (and not mid-fight/landing).
    if (game.hour >= DAY.endHour && game.cast.mode !== 'fighting' && game.cast.mode !== 'landing') {
      endDay(game);
      return;
    }
  }

  const cast = game.cast;
  const { rod, bait } = equippedGear(game.inventory);
  const maxCastX = Math.min(VIEW.width - 70, CAST_MIN_X + rod.castRange);
  cast.aimX = clamp(input.x, CAST_MIN_X, maxCastX);
  cast.castSwing *= Math.pow(0.08, dt);

  if (cast.mode === 'rowing') {
    const r = cast.row;
    r.t += realDt;
    const half = r.duration * 0.5;
    if (!r.switched && r.t >= half) {
      r.switched = true;
      game.spotIndex = r.targetSpot;
      game.hour = Math.min(DAY.endHour - 0.1, game.hour + DAY.rowHours);
      setAudioPhase(phaseOf(game.hour));
      game.ripples = createRipples();
      populateSpotFish(game);
      showToast(game, `Arrived at ${currentSpot(game).name} (+30 min)`, 2.4);
    }
    if (r.t >= r.duration) {
      cast.mode = 'idle';
      cast.row = null;
    }
    return;
  }

  if (cast.mode === 'idle') {
    // Only start charging when clicking in the play area (below HUD).
    if (input.pressed && input.y > 46) {
      cast.mode = 'charging';
      cast.power = 0.08;
      cast.chargeDir = 1;
    }
  } else if (cast.mode === 'charging') {
    cast.power += cast.chargeDir * dt * 1.28;
    if (cast.power >= 1) {
      cast.power = 1;
      cast.chargeDir = -1;
    } else if (cast.power <= 0.15) {
      cast.power = 0.15;
      cast.chargeDir = 1;
    }
    cast.castSwing = -0.35 - cast.power * 0.5;
    if (input.released) {
      const geom = rodGeometry(game.time, 0, cast.castSwing);
      // Combine aim direction & cast power so both aiming and gear range matter!
      const reach = CAST_MIN_X + rod.castRange * (0.22 + cast.power * 0.78);
      const targetX = clamp(lerp(reach, cast.aimX, 0.45), CAST_MIN_X, maxCastX);
      cast.mode = 'casting';
      cast.castSwing = 0.65;
      cast.bobber = {
        x: geom.tipX,
        y: geom.tipY,
        startX: geom.tipX,
        startY: geom.tipY,
        targetX,
        targetY: surfaceAt(targetX, game.time),
        t: 0,
        duration: 0.46 + cast.power * 0.28,
        submerge: 0,
        tilt: 0,
        hookY: SURFACE_Y + 40,
      };
      sfx.cast(cast.power);
    }
  } else if (cast.mode === 'casting') {
    const b = cast.bobber;
    b.t += dt;
    const f = clamp(b.t / b.duration, 0, 1);
    b.x = lerp(b.startX, b.targetX, f);
    const arcHeight = 85 + cast.power * 75;
    b.y = lerp(b.startY, b.targetY, f) - Math.sin(f * Math.PI) * arcHeight;
    if (f >= 1) {
      const spot = currentSpot(game);
      const maxHook = Math.min(bottomY(spot, b.targetX) - 24, 675);
      b.x = b.targetX;
      b.y = surfaceAt(b.x, game.time);
      b.hookY = clamp(SURFACE_Y + bait.sinkDepth, SURFACE_Y + 55, maxHook);
      cast.mode = 'waiting';
      cast.waitTimer = game.rng.range(1.1, 2.6) / bait.biteSpeed;
      addRipple(game.ripples, b.x, 0.65);
      spawnSplash(game.particles, b.x, b.y, 0.52, game.rng);
      spawnBubbles(game.particles, b.x, b.y + 12, 3, game.rng);
      sfx.plop();
    }
  } else if (cast.mode === 'waiting') {
    const b = cast.bobber;
    b.y = surfaceAt(b.x, game.time);
    b.tilt = Math.sin(game.time * 2.2) * 0.08;
    b.submerge = 0;

    // Clicking during waiting reels the line back in cleanly.
    if (input.pressed && input.y > 46) {
      cast.mode = 'idle';
      cast.biteFish = null;
      sfx.click();
      return;
    }

    cast.waitTimer -= dt;
    if (cast.waitTimer <= 0 && !cast.biteFish) {
      // Pick the nearest swimming fish (or spawn one tempted by the current bait).
      let candidate = null;
      let bestDist = Infinity;
      for (const f of game.ambientFish) {
        if (f.state !== 'swim') continue;
        const d = Math.hypot(f.x - b.x, f.y - b.hookY);
        if (d < bestDist) {
          bestDist = d;
          candidate = f;
        }
      }
      if (!candidate) {
        candidate = spawnOneAmbientFish(game, false);
        game.ambientFish.push(candidate);
      }
      candidate.state = 'approach';
      cast.biteFish = candidate;
    }
  } else if (cast.mode === 'nibble') {
    const b = cast.bobber;
    const f = cast.biteFish;
    b.y = surfaceAt(b.x, game.time) + b.submerge * 10;
    b.submerge = Math.max(0, b.submerge - dt * 1.4);
    b.tilt *= Math.pow(0.1, dt);

    // Striking too early on a nibble scares the fish!
    if (input.pressed && input.y > 46) {
      spookBiteFish(game, 'TOO EARLY!');
      return;
    }

    f.nibbleTimer -= dt;
    if (f.nibbleTimer <= 0) {
      f.nibblesLeft -= 1;
      if (f.nibblesLeft > 0) {
        f.nibbleTimer = game.rng.range(0.5, 0.95) / bait.biteSpeed;
        b.submerge = 0.42;
        b.tilt = game.rng.range(-0.45, 0.45);
        addRipple(game.ripples, b.x, 0.35);
        sfx.nibble();
      } else {
        // Real bite! Float plunges, big ring, "!" flash, sound chime.
        cast.mode = 'bite';
        cast.biteTimer = FIGHT.biteWindow;
        b.submerge = 1.0;
        b.y = surfaceAt(b.x, game.time) + 22;
        addRipple(game.ripples, b.x, 0.95);
        spawnSplash(game.particles, b.x, SURFACE_Y, 0.72, game.rng);
        spawnPopup(game.particles, b.x, SURFACE_Y - 46, '!', COLORS.gold, 42, 0.85);
        addShake(game, 3.5);
        sfx.bite();
      }
    }
  } else if (cast.mode === 'bite') {
    const b = cast.bobber;
    b.y = surfaceAt(b.x, game.time) + 20 + Math.sin(game.time * 36) * 3;
    b.submerge = 1;
    cast.biteTimer -= dt;

    if (input.pressed && input.y > 46) {
      beginFight(game, cast.biteFish);
      return;
    }
    if (cast.biteTimer <= 0) {
      spookBiteFish(game, 'TOO LATE!');
    }
  } else if (cast.mode === 'fighting') {
    updateFight(game, dt, input);
  } else if (cast.mode === 'landing') {
    const land = cast.landing;
    land.t += dt;
    const f = clamp(land.t / land.duration, 0, 1);
    land.x = lerp(land.startX, BOAT.x + 28, f);
    land.y = lerp(land.startY, SURFACE_Y - 38, f) - Math.sin(f * Math.PI) * 145;
    land.angle = lerp(-0.75, 0.65, f);
    land.fish.phase += dt * 22;
    if (f >= 1) {
      finishCatch(game, land.fish);
    }
  }
}

/** Shared helper for drawing rounded rectangles cleanly. */
export function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
