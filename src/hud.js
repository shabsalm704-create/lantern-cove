// Slim top HUD bar (44px, completely out of the water) plus diegetic cast-power and fight
// gauges tucked cleanly into the sky near the rod. Every interactive button registers its
// hit-box so canvas clicks feel crisp and responsive.
import { CAST_MIN_X, COLORS, DAY, FIGHT, FONT_UI, GOAL, HUD_H, SURFACE_Y, VIEW } from './config.js';
import { clamp } from './rng.js';
import { PHASE_LABELS, formatClock, phaseOf } from './clock.js';
import { SPOTS } from './spots.js';
import { equippedGear } from './gear.js';
import { isMuted } from './audio.js';
import { roundRectPath } from './fishing.js';
import { surfaceAt } from './water.js';

function drawPillButton(ctx, hitboxes, id, x, y, w, h, label, active = false, accent = false) {
  hitboxes.push({ id, x, y, w, h });
  roundRectPath(ctx, x, y, w, h, 7);
  ctx.fillStyle = active
    ? 'rgba(242, 195, 91, 0.24)'
    : accent
      ? 'rgba(111, 207, 122, 0.2)'
      : 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.strokeStyle = active
    ? COLORS.gold
    : accent
      ? COLORS.green
      : 'rgba(247, 240, 225, 0.18)';
  ctx.lineWidth = active ? 1.5 : 1;
  ctx.stroke();

  ctx.fillStyle = active ? COLORS.gold : accent ? '#b7f2be' : COLORS.text;
  ctx.font = `${active ? '700' : '600'} 13px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 0.5);
}

/** Draw the slim top HUD bar and return clickable hitboxes. */
export function drawHud(ctx, game, hitboxes) {
  const phase = phaseOf(game.hour);
  const { rod, bait } = equippedGear(game.inventory);

  ctx.save();
  // Dark translucent ledger strip along the top edge.
  ctx.fillStyle = COLORS.hud;
  ctx.fillRect(0, 0, VIEW.width, HUD_H);
  ctx.fillStyle = COLORS.hudLine;
  ctx.fillRect(0, HUD_H - 1, VIEW.width, 1);

  ctx.textBaseline = 'middle';
  const cy = HUD_H * 0.5;

  // Left: Day + Clock + Time phase icon.
  ctx.textAlign = 'left';
  ctx.font = `700 14px ${FONT_UI}`;
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(`DAY ${game.day}/${DAY.totalDays}`, 16, cy);

  // Small sun / moon glyph.
  const iconX = 98;
  ctx.fillStyle = phase === 'night' ? '#d8e4ff' : phase === 'dusk' ? '#ff9d57' : '#ffd86b';
  ctx.beginPath();
  ctx.arc(iconX, cy, 6, 0, Math.PI * 2);
  ctx.fill();
  if (phase === 'night') {
    ctx.fillStyle = '#141724';
    ctx.beginPath();
    ctx.arc(iconX + 3, cy - 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.font = `600 14px ${FONT_UI}`;
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`${formatClock(game.hour)} · ${PHASE_LABELS[phase]}`, 112, cy);

  // Center-left: Spot switcher pills (1, 2, 3).
  let sx = 248;
  const spotWidths = [122, 108, 122];
  SPOTS.forEach((spot, idx) => {
    const w = spotWidths[idx];
    const active = game.spotIndex === idx;
    drawPillButton(ctx, hitboxes, `spot:${idx}`, sx, 7, w, 30, `${idx + 1} ${spot.name}`, active);
    sx += w + 6;
  });

  // Center-right: Catch counter + Coins / Debt goal.
  const catchText = `Caught: ${game.totalCatches}`;
  ctx.textAlign = 'left';
  ctx.font = `700 13.5px ${FONT_UI}`;
  ctx.fillStyle = COLORS.teal;
  ctx.fillText(catchText, 648, cy);

  // Coin badge + debt progress bar.
  const coinX = 746;
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(coinX, cy, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7c5312';
  ctx.font = `800 9px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText('g', coinX, cy + 0.5);

  ctx.textAlign = 'left';
  ctx.font = `700 14px ${FONT_UI}`;
  ctx.fillStyle = game.coins >= GOAL.debt ? COLORS.green : COLORS.text;
  ctx.fillText(`${game.coins.toLocaleString()} / ${GOAL.debt.toLocaleString()}g`, coinX + 12, cy);

  // Right-side utility buttons: Shop (S), Log (J), End Day, Mute (M).
  const canPay = game.coins >= GOAL.debt;
  drawPillButton(ctx, hitboxes, 'open:shop', 922, 7, canPay ? 114 : 96, 30, canPay ? 'Shop · Pay!' : 'Shop [S]', game.screen === 'shop', canPay);
  drawPillButton(ctx, hitboxes, 'open:journal', canPay ? 1042 : 1024, 7, 102, 30, `Log ${Object.keys(game.log).length}/12 [J]`, game.screen === 'journal');
  drawPillButton(ctx, hitboxes, 'end:day', canPay ? 1150 : 1132, 7, 74, 30, 'Dock', false);
  drawPillButton(ctx, hitboxes, 'toggle:mute', canPay ? 1230 : 1212, 7, 52, 30, isMuted() ? 'Off' : 'Sfx', false);

  // Subtle gear summary chip tucked in the top-right sky just below the bar (never over water).
  if (game.screen === 'play') {
    const chipW = 282;
    const chipX = VIEW.width - chipW - 14;
    const chipY = HUD_H + 10;
    roundRectPath(ctx, chipX, chipY, chipW, 28, 7);
    ctx.fillStyle = 'rgba(14, 17, 29, 0.56)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(247, 240, 225, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.font = `600 12px ${FONT_UI}`;
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = 'right';
    ctx.fillText(`${rod.name} · ${bait.name}`, chipX + chipW - 10, chipY + 14.5);
  }

  ctx.restore();
}

/** Diegetic cast power gauge in the sky near the rod + subtle aim ring on the surface. */
export function drawCastGauge(ctx, game, rodGeom) {
  const cast = game.cast;
  const { rod } = equippedGear(game.inventory);

  if (cast.mode === 'idle' && game.screen === 'play') {
    // Subtle translucent cast range marker on the water surface where the pointer aims.
    const x = cast.aimX;
    const y = surfaceAt(x, game.time);
    ctx.save();
    ctx.strokeStyle = 'rgba(247, 240, 225, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(x, y, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }

  if (cast.mode !== 'charging') return;

  // Compact power meter floating in the sky beside the rod tip.
  const gx = clamp(rodGeom.tipX - 54, 24, 380);
  const gy = clamp(rodGeom.tipY - 38, HUD_H + 14, 180);
  const w = 136;
  const h = 34;

  ctx.save();
  roundRectPath(ctx, gx, gy, w, h, 8);
  ctx.fillStyle = 'rgba(14, 17, 29, 0.8)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 195, 91, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.font = `700 11px ${FONT_UI}`;
  ctx.fillStyle = COLORS.gold;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CAST POWER', gx + 10, gy + 11);

  const reachM = Math.round(((CAST_MIN_X + rod.castRange * (0.22 + cast.power * 0.78)) - 200) / 20);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`${reachM}m`, gx + w - 10, gy + 11);

  const bx = gx + 10;
  const by = gy + 21;
  const bw = w - 20;
  const bh = 7;
  roundRectPath(ctx, bx, by, bw, bh, 3.5);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();

  const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, '#69d2c6');
  grad.addColorStop(0.65, '#f2c35b');
  grad.addColorStop(1, '#f2744b');
  roundRectPath(ctx, bx, by, bw * cast.power, bh, 3.5);
  ctx.fillStyle = grad;
  ctx.fill();

  // Dotted golden cast trajectory preview arc + landing ring so gear range reads immediately.
  const maxCastX = Math.min(VIEW.width - 70, CAST_MIN_X + rod.castRange);
  const previewX = clamp(CAST_MIN_X + rod.castRange * (0.22 + cast.power * 0.78), CAST_MIN_X, maxCastX);
  const py = surfaceAt(previewX, game.time);
  const arcH = 85 + cast.power * 75;
  ctx.strokeStyle = 'rgba(246, 208, 114, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  for (let i = 0; i <= 16; i += 1) {
    const f = i / 16;
    const ax = rodGeom.tipX + (previewX - rodGeom.tipX) * f;
    const ay = rodGeom.tipY + (py - rodGeom.tipY) * f - Math.sin(f * Math.PI) * arcH;
    if (i === 0) ctx.moveTo(ax, ay);
    else ctx.lineTo(ax, ay);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(242, 195, 91, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(previewX, py, 20, 5.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Tactical fight gauge placed cleanly in the upper-left sky near the rod (never over water). */
export function drawFightGauge(ctx, game) {
  const fight = game.cast.fight;
  if (!fight) return;
  const { line } = equippedGear(game.inventory);

  const x = 18;
  const y = HUD_H + 14;
  const w = 292;
  const h = 112;

  ctx.save();
  roundRectPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = 'rgba(14, 17, 29, 0.84)';
  ctx.fill();
  ctx.strokeStyle = fight.tension >= line.snapThreshold
    ? COLORS.red
    : fight.tension < FIGHT.slackAt
      ? '#74b7f0'
      : 'rgba(242, 195, 91, 0.5)';
  ctx.lineWidth = fight.tension >= line.snapThreshold ? 2 : 1.3;
  ctx.stroke();

  // Header: Fish surge cue + distance to boat.
  let cue = 'HOLD TO REEL';
  let cueColor = COLORS.green;
  if (fight.tension >= line.snapThreshold) {
    cue = 'HIGH TENSION · RELEASE!';
    cueColor = COLORS.red;
  } else if (fight.tension < FIGHT.slackAt) {
    cue = 'LINE SLACK · REEL IN!';
    cueColor = '#7ec8ff';
  } else if (fight.surgeType === 'run') {
    cue = 'FISH SURGING · EASE REEL';
    cueColor = COLORS.gold;
  } else if (fight.surgeType === 'dive') {
    cue = 'DIVING DEEP · PULSE REEL';
    cueColor = COLORS.gold;
  } else if (fight.surgeType === 'rush') {
    cue = 'RUSHING BOAT · REEL FAST!';
    cueColor = '#7ec8ff';
  }

  ctx.textBaseline = 'middle';
  ctx.font = `800 12.5px ${FONT_UI}`;
  ctx.fillStyle = cueColor;
  ctx.textAlign = 'left';
  ctx.fillText(cue, x + 12, y + 18);

  ctx.font = `700 13px ${FONT_UI}`;
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'right';
  ctx.fillText(`${fight.distance.toFixed(1)}m`, x + w - 12, y + 18);

  // 1) Tension bar with sweet zone & red snap threshold.
  const bx = x + 12;
  const bw = w - 24;
  const ty = y + 36;
  const th = 16;

  ctx.font = `600 10.5px ${FONT_UI}`;
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'left';
  ctx.fillText('LINE TENSION', bx, ty - 6);

  roundRectPath(ctx, bx, ty, bw, th, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  ctx.fill();

  // Sweet spot band (green tint).
  const sweetStart = bx + bw * FIGHT.sweetLow;
  const sweetEnd = bx + bw * line.snapThreshold;
  ctx.fillStyle = 'rgba(111, 207, 122, 0.24)';
  ctx.fillRect(sweetStart, ty, sweetEnd - sweetStart, th);

  // Red danger zone.
  ctx.fillStyle = 'rgba(226, 87, 76, 0.35)';
  ctx.fillRect(sweetEnd, ty, bx + bw - sweetEnd, th);

  // Active tension fill.
  const fillFrac = clamp(fight.tension, 0, 1);
  const fillCol = fight.tension >= line.snapThreshold
    ? COLORS.red
    : fight.tension >= FIGHT.sweetLow
      ? COLORS.gold
      : '#69d2c6';
  roundRectPath(ctx, bx, ty, bw * fillFrac, th, 4);
  ctx.fillStyle = fillCol;
  ctx.fill();

  // Redline snap-threshold marker (subtle vertical dash) + crisp pointer triangle for live tension.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 2]);
  ctx.beginPath();
  ctx.moveTo(sweetEnd, ty - 1);
  ctx.lineTo(sweetEnd, ty + th + 1);
  ctx.stroke();
  ctx.setLineDash([]);

  const needleX = bx + bw * fillFrac;
  ctx.fillStyle = '#fff9eb';
  ctx.beginPath();
  ctx.moveTo(needleX, ty + 2);
  ctx.lineTo(needleX - 5, ty - 5);
  ctx.lineTo(needleX + 5, ty - 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(needleX - 1, ty, 2, th);

  // 2) Fish Stamina & Distance progress bars side by side.
  const sy = y + 72;
  const halfW = (bw - 12) * 0.5;
  ctx.font = `600 10.5px ${FONT_UI}`;
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'left';
  ctx.fillText('FISH STAMINA', bx, sy - 6);
  ctx.fillText('DISTANCE TO BOAT', bx + halfW + 12, sy - 6);

  // Stamina bar.
  roundRectPath(ctx, bx, sy, halfW, 9, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  const stamFrac = clamp(fight.stamina / fight.maxStamina, 0, 1);
  roundRectPath(ctx, bx, sy, halfW * stamFrac, 9, 4);
  ctx.fillStyle = '#f29e4c';
  ctx.fill();

  // Distance progress bar (fills as fish nears boat).
  const distX = bx + halfW + 12;
  roundRectPath(ctx, distX, sy, halfW, 9, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  const distProg = clamp(1 - (fight.distance - FIGHT.landAt) / Math.max(4, fight.startDistance - FIGHT.landAt), 0.04, 1);
  roundRectPath(ctx, distX, sy, halfW * distProg, 9, 4);
  ctx.fillStyle = COLORS.teal;
  ctx.fill();

  // Snap danger warning bar when in red zone.
  if (fight.danger > 0.02) {
    roundRectPath(ctx, bx, y + 92, bw * clamp(fight.danger, 0, 1), 6, 3);
    ctx.fillStyle = COLORS.red;
    ctx.fill();
  } else {
    ctx.font = `600 11px ${FONT_UI}`;
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = 'left';
    ctx.fillText('Hold Click/Space to reel · Release on red', bx, y + 96);
  }

  ctx.restore();
}

/** Subtle status toast in the lower-left corner when helpful (fades out cleanly). */
export function drawToast(ctx, game) {
  if (!game.toast.text || game.toast.timer <= 0 || game.screen !== 'play') return;
  const alpha = clamp(game.toast.timer * 1.4, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `600 13.5px ${FONT_UI}`;
  const pad = 16;
  const tw = ctx.measureText(game.toast.text).width + pad * 2;
  const x = 18;
  const y = VIEW.height - 46;
  roundRectPath(ctx, x, y, tw, 32, 8);
  ctx.fillStyle = 'rgba(14, 17, 29, 0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 195, 91, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(game.toast.text, x + pad, y + 16.5);
  ctx.restore();
}
