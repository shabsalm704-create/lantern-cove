// Composes every visual layer of Lantern Cove in back-to-front order:
// sky -> shore -> far water -> underwater -> lakebed -> fish -> surface & ripples ->
// spot props -> boat & flexing rod -> line & bobber -> particles -> HUD & screens.
import { FIGHT, SURFACE_Y, VIEW } from './config.js';
import { clamp } from './rng.js';
import { skyAt, drawSky, drawSkyLight } from './sky.js';
import { drawShore } from './shore.js';
import { drawFarWater, drawRipples, drawSurfaceLine, drawUnderwater, waterColors } from './water.js';
import { drawLakebed } from './lakebed.js';
import { drawSpotProps } from './spot-props.js';
import { drawBoat } from './boat.js';
import { drawBobber } from './bobber.js';
import { drawLine } from './line.js';
import { drawFish } from './fish-art.js';
import { drawBubbles, drawParticles, drawPopups } from './particles.js';
import { currentSpot } from './fishing.js';
import { fishPixels } from './fish-species.js';
import { equippedGear } from './gear.js';
import { drawCastGauge, drawFightGauge, drawHud, drawToast } from './hud.js';
import { drawCatchCard } from './catch-card.js';
import { drawShop } from './shop.js';
import { drawJournal } from './journal.js';
import { drawDayReport } from './day-report.js';
import { drawEndScreen, drawTitleScreen } from './screens.js';

/** Paint the entire frame and return the list of clickable UI hit-boxes. */
export function renderScene(ctx, view, game) {
  const hitboxes = [];
  const spot = currentSpot(game);
  const sky = skyAt(game.hour);
  const wColors = waterColors(sky, spot);
  const { rod, line, bait } = equippedGear(game.inventory);
  const cast = game.cast;

  view.begin(ctx);
  ctx.save();
  // Apply weight-scaled screen shake only to the world layers (HUD stays rock-steady).
  if (game.shake.mag > 0) ctx.translate(game.shake.x, game.shake.y);

  // 1. Sky, far shore, god rays and far water reflection.
  drawSky(ctx, sky, game.time);
  drawShore(ctx, sky, spot, game.time, false);
  drawSkyLight(ctx, sky, game.time);
  drawFarWater(ctx, sky, spot, game.time);

  // 2. Underwater volume, lakebed and swaying weeds.
  drawUnderwater(ctx, sky, spot, game.time);
  drawLakebed(ctx, sky, spot, game.time);

  // 3. Ambient fish cruising underwater (submerged tint scales with depth).
  for (const fish of game.ambientFish) {
    if (fish.state === 'hooked') continue;
    if (cast.mode === 'landing' && cast.landing?.fish === fish) continue;
    const len = fishPixels(fish.length) * 0.85;
    const depthFrac = clamp((fish.y - SURFACE_Y) / 310, 0.15, 0.92);
    // Keep underwater fish readable yet atmospheric; legendary Koi glows clearly!
    const tintAmt = fish.species.legendary ? 0.15 : 0.42 + depthFrac * 0.4;
    drawFish(ctx, fish.species, fish.x, fish.y, len, {
      dir: fish.dir,
      phase: fish.phase,
      tintColor: wColors.bottom,
      tintAmount: tintAmt,
      alpha: fish.species.legendary ? 0.96 : 0.72 - depthFrac * 0.18,
    });
  }

  // 4. Underwater hooked fish (drawn vividly so the catch on the line reads unmistakably!).
  let hookPoint = null;
  if (cast.mode === 'fighting' && cast.fight) {
    const f = cast.fight;
    const fish = f.fish;
    const len = Math.max(92, fishPixels(fish.length) * 1.18);
    const depthFrac = clamp((f.fishY - SURFACE_Y) / 260, 0, 0.55);
    // Bright crisp fish on the end of the line (lightly water-blended only when deep).
    drawFish(ctx, fish.species, f.fishX, f.fishY, len, {
      dir: f.fishDir,
      angle: f.fishAngle,
      phase: fish.phase,
      tintColor: wColors.top,
      tintAmount: depthFrac * 0.22,
      alpha: 1,
    });
    // Mouth attachment point for the fishing line.
    const mouthOffset = len * 0.46 * f.fishDir;
    hookPoint = {
      x: f.fishX + Math.cos(f.fishAngle) * mouthOffset,
      y: f.fishY + Math.sin(f.fishAngle) * mouthOffset,
    };
  }

  drawBubbles(ctx, game.particles);

  // 5. Water surface shimmer line, expanding ripples and above-water spot props.
  drawSurfaceLine(ctx, sky, game.time);
  drawRipples(ctx, game.ripples, sky, game.time);
  drawSpotProps(ctx, sky, spot, game.time);

  // 6. Grandmother's lantern skiff, angler, lantern and bending rod.
  const fight = cast.fight;
  const bend = fight
    ? 0.25 + clamp(fight.tension, 0, 1.15) * 0.9
    : cast.mode === 'bite'
      ? 0.32
      : cast.mode === 'nibble'
        ? 0.12
        : 0;
  const rowPhase = cast.mode === 'rowing' && cast.row ? (cast.row.t / cast.row.duration) * 2 : 0;
  const rodGeom = drawBoat(ctx, sky, rod, game.time, {
    bend,
    castSwing: cast.castSwing,
    pullDir: 1,
    reelTurn: fight ? fight.reelTurn : 0,
    rowPhase,
  });

  // 7. Fishing line, bobber + bait, or leaping fish during landing!
  if (cast.mode === 'casting') {
    const b = cast.bobber;
    drawLine(ctx, rodGeom.tipX, rodGeom.tipY, b.x, b.y, line, game.time, { tension: 0.2 });
    drawBobber(ctx, b.x, b.y, sky, game.time, { submerge: 0 });
  } else if (cast.mode === 'waiting' || cast.mode === 'nibble' || cast.mode === 'bite') {
    const b = cast.bobber;
    drawLine(ctx, rodGeom.tipX, rodGeom.tipY, b.x, b.y - 4, line, game.time, {
      tension: cast.mode === 'bite' ? 0.55 : 0.1,
      fighting: cast.mode === 'bite',
    });
    drawBobber(ctx, b.x, b.y, sky, game.time, {
      submerge: b.submerge,
      tilt: b.tilt,
      bite: cast.mode === 'bite',
      bait,
      hookY: b.hookY,
    });
  } else if (cast.mode === 'fighting' && fight && hookPoint) {
    drawLine(ctx, rodGeom.tipX, rodGeom.tipY, hookPoint.x, hookPoint.y, line, game.time, {
      tension: fight.tension,
      snapThreshold: line.snapThreshold,
      fighting: true,
      slack: fight.tension < FIGHT.slackAt,
    });
  } else if (cast.mode === 'landing' && cast.landing) {
    const land = cast.landing;
    const len = Math.max(96, fishPixels(land.fish.length) * 1.2);
    drawLine(ctx, rodGeom.tipX, rodGeom.tipY, land.x, land.y, line, game.time, { tension: 0.35 });
    drawFish(ctx, land.fish.species, land.x, land.y, len, {
      dir: -1,
      angle: land.angle,
      phase: land.fish.phase,
    });
  } else if (cast.mode === 'idle' || cast.mode === 'charging') {
    // Resting bobber dangling gently from the rod tip so the tackle always looks complete.
    const restX = rodGeom.tipX + 6;
    const restY = rodGeom.tipY + 54;
    drawLine(ctx, rodGeom.tipX, rodGeom.tipY, restX, restY, line, game.time, { tension: 0.05 });
    drawBobber(ctx, restX, restY, sky, game.time, { submerge: 0 });
  }

  // 8. Above-water splash droplets, fireflies and floating world callouts.
  drawParticles(ctx, game.particles, sky, game.time);
  drawPopups(ctx, game.particles);

  ctx.restore();

  // Rowing transition dip-to-dark veil.
  if (cast.mode === 'rowing' && cast.row) {
    const f = cast.row.t / cast.row.duration;
    const veil = Math.sin(clamp(f, 0, 1) * Math.PI);
    ctx.fillStyle = `rgba(10, 14, 24, ${(veil * 0.72).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  // 9. UI layer: either Title screen OR gameplay HUD + diegetic gauges + modal panels.
  if (game.screen === 'title') {
    drawTitleScreen(ctx, game, hitboxes);
  } else {
    drawHud(ctx, game, hitboxes);
    if (game.screen === 'play') {
      drawCastGauge(ctx, game, rodGeom);
      drawFightGauge(ctx, game);
      drawToast(ctx, game);
    } else if (game.screen === 'catch') {
      drawCatchCard(ctx, game, hitboxes);
    } else if (game.screen === 'shop') {
      drawShop(ctx, game, hitboxes);
    } else if (game.screen === 'journal') {
      drawJournal(ctx, game, hitboxes);
    } else if (game.screen === 'report') {
      drawDayReport(ctx, game, hitboxes);
    } else if (game.screen === 'win' || game.screen === 'lose') {
      drawEndScreen(ctx, game, hitboxes);
    }
  }

  view.end(ctx);
  return hitboxes;
}
