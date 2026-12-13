// Grandmother's lantern skiff, the angler, the hanging bow lantern, and the bending fishing
// rod. The boat bobs and pitches with the lake swell; rodTip() computes the live tip point
// so line.js and the cast arc always anchor exactly to the flexing rod.
import { BOAT } from './config.js';
import { css, mixRgb, shade } from './color.js';
import { clamp } from './rng.js';
import { surfaceAt } from './water.js';

/** Boat bob offset and pitch angle at time t. */
export function boatPose(t, rowWave = 0) {
  const y = surfaceAt(BOAT.x, t) + Math.sin(t * 1.45) * 1.6;
  const slope = (surfaceAt(BOAT.x + 60, t) - surfaceAt(BOAT.x - 60, t)) / 120;
  const tilt = slope * 0.65 + Math.sin(t * 1.2 + 0.6) * 0.014 + Math.sin(rowWave * Math.PI * 2) * 0.025;
  return { x: BOAT.x, y, tilt };
}

/**
 * Compute the rod's butt, mid control point and flexing tip in stage coordinates.
 * `bend` in [0, 1.3]: tension pulls the tip down and toward the water.
 * `castSwing` in [-1, 1]: negative pulls back while charging, positive whips forward on cast.
 */
export function rodGeometry(t, bend = 0, castSwing = 0, pullDir = 1) {
  const pose = boatPose(t);
  const baseX = pose.x + (BOAT.rodBaseX - BOAT.x);
  const baseY = pose.y - 52;
  // Unbent rod vector from butt to tip.
  const restDx = BOAT.rodTipX - BOAT.rodBaseX;
  const restDy = BOAT.rodTipY - BOAT.rodBaseY;
  const len = Math.hypot(restDx, restDy);
  const baseAngle = Math.atan2(restDy, restDx) + pose.tilt * 0.7 + castSwing * 0.52;

  const restTipX = baseX + Math.cos(baseAngle) * len;
  const restTipY = baseY + Math.sin(baseAngle) * len;

  // Tension bends the upper two-thirds of the blank forward and down toward the hooked fish.
  const flex = clamp(bend, 0, 1.35);
  const tipX = restTipX + flex * 34 * pullDir;
  const tipY = restTipY + flex * flex * 72 + flex * 22;
  const ctrlX = baseX + Math.cos(baseAngle) * len * 0.62 + flex * 12 * pullDir;
  const ctrlY = baseY + Math.sin(baseAngle) * len * 0.62 + flex * 10;

  return { baseX, baseY, ctrlX, ctrlY, tipX, tipY, pose };
}

function drawLantern(ctx, lx, ly, sky, t) {
  const sway = Math.sin(t * 1.9) * 0.14;
  ctx.save();
  ctx.translate(lx, ly);
  ctx.rotate(sway);

  // Brass iron hook & lantern cage.
  ctx.strokeStyle = '#2c221b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 8);
  ctx.stroke();

  // Warm flame glass.
  const flicker = 0.88 + 0.12 * Math.sin(t * 9.5) + 0.06 * Math.sin(t * 17.3);
  const glowStrength = (0.35 + sky.night * 0.65 + sky.warmth * 0.25) * flicker;
  ctx.fillStyle = '#36271c';
  ctx.fillRect(-7, 8, 14, 3);
  ctx.fillRect(-6, 23, 12, 3);
  ctx.fillStyle = `rgba(255, 206, 108, ${clamp(0.75 + sky.night * 0.25, 0, 1).toFixed(3)})`;
  ctx.fillRect(-5, 11, 10, 12);
  ctx.fillStyle = '#fff5d1';
  ctx.beginPath();
  ctx.ellipse(0, 17, 2.4, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2c221b';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-5, 11, 10, 12);
  ctx.restore();

  // Soft additive lantern halo over the bow and water.
  if (glowStrength > 0.2) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = 68 + sky.night * 72;
    const halo = ctx.createRadialGradient(lx, ly + 17, 2, lx, ly + 17, r);
    halo.addColorStop(0, `rgba(255, 198, 92, ${(0.42 * glowStrength).toFixed(3)})`);
    halo.addColorStop(0.45, `rgba(255, 148, 52, ${(0.16 * glowStrength).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(lx, ly + 17, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawAngler(ctx, sky, reelTurn, rowPhase) {
  const shadeAmt = sky.night * 0.48;
  const coat = css(mixRgb([184, 114, 52], [30, 26, 44], shadeAmt));
  const coatDark = css(mixRgb([132, 74, 34], [18, 16, 30], shadeAmt));
  const scarf = css(mixRgb([196, 62, 54], [48, 22, 34], shadeAmt));
  const skin = css(mixRgb([224, 178, 138], [80, 62, 68], shadeAmt));
  const hat = css(mixRgb([214, 182, 114], [62, 54, 58], shadeAmt));
  const hatBand = css(mixRgb([150, 48, 42], [44, 18, 24], shadeAmt));

  // Seated torso leaning slightly toward the bow.
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-26, -16);
  ctx.quadraticCurveTo(-24, -56, -6, -60);
  ctx.quadraticCurveTo(14, -58, 18, -18);
  ctx.closePath();
  ctx.fill();

  // Coat fold shadow.
  ctx.fillStyle = coatDark;
  ctx.beginPath();
  ctx.moveTo(-22, -16);
  ctx.quadraticCurveTo(-18, -46, -6, -54);
  ctx.lineTo(-4, -18);
  ctx.closePath();
  ctx.fill();

  // Warm scarf around neck.
  ctx.fillStyle = scarf;
  ctx.beginPath();
  ctx.ellipse(-4, -57, 11, 5, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Head.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(-2, -70, 10, 0, Math.PI * 2);
  ctx.fill();

  // Wide woven sun/rain hat.
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.ellipse(-2, -76, 21, 5.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-2, -77, 11, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = hatBand;
  ctx.fillRect(-13, -80, 22, 3.2);

  // Arms holding rod or oar.
  ctx.strokeStyle = coat;
  ctx.lineWidth = 8.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (rowPhase > 0) {
    const ox = Math.cos(rowPhase * Math.PI * 2) * 10;
    ctx.moveTo(4, -46);
    ctx.lineTo(16 + ox, -30);
  } else {
    ctx.moveTo(4, -46);
    ctx.lineTo(24, -44);
    ctx.lineTo(36, -50);
  }
  ctx.stroke();

  // Reel hand circling slightly while reeling.
  if (rowPhase === 0) {
    const rx = 28 + Math.cos(reelTurn) * 3.5;
    const ry = -45 + Math.sin(reelTurn) * 3.5;
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(rx, ry, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw the boat, angler, lantern and bending rod. */
export function drawBoat(ctx, sky, rod, t, state = {}) {
  const { bend = 0, castSwing = 0, pullDir = 1, reelTurn = 0, rowPhase = 0 } = state;
  const geom = rodGeometry(t, bend, castSwing, pullDir);
  const { pose } = geom;

  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.tilt);

  // Water reflection / soft hull shadow just beneath the waterline.
  ctx.fillStyle = 'rgba(6, 12, 20, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 7, 98, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Angler sits inside the hull before the near gunwale is painted.
  drawAngler(ctx, sky, reelTurn, rowPhase);

  // Woven wicker fish creel resting in the stern behind the angler.
  const creel = css(mixRgb([184, 140, 82], [44, 34, 42], sky.night * 0.52));
  const creelDark = css(mixRgb([122, 86, 44], [24, 20, 28], sky.night * 0.52));
  ctx.fillStyle = creel;
  ctx.beginPath();
  ctx.roundRect?.(-76, -34, 30, 18, 4);
  if (!ctx.roundRect) ctx.rect(-76, -34, 30, 18);
  ctx.fill();
  ctx.strokeStyle = creelDark;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = creelDark;
  ctx.fillRect(-77, -34, 32, 4);

  // Wooden clinker hull (warm cedar planks, darkened cleanly at night).
  const woodMain = mixRgb([146, 92, 52], [28, 22, 34], sky.night * 0.56);
  const woodDark = shade(woodMain, -0.34);
  const woodTrim = mixRgb([214, 168, 102], [68, 56, 62], sky.night * 0.52);

  // Inner boat wall behind the seats.
  ctx.fillStyle = css(woodDark);
  ctx.beginPath();
  ctx.moveTo(-98, -22);
  ctx.lineTo(108, -26);
  ctx.lineTo(82, 4);
  ctx.lineTo(-82, 4);
  ctx.closePath();
  ctx.fill();

  // Outer hull body.
  ctx.fillStyle = css(woodMain);
  ctx.beginPath();
  ctx.moveTo(-104, -22);
  ctx.quadraticCurveTo(-100, 10, -76, 14);
  ctx.lineTo(68, 14);
  ctx.quadraticCurveTo(98, 10, 114, -28);
  ctx.lineTo(104, -24);
  ctx.lineTo(-96, -20);
  ctx.closePath();
  ctx.fill();

  // Clinker plank seams.
  ctx.strokeStyle = css(woodDark, 0.7);
  ctx.lineWidth = 1.4;
  for (const offset of [-10, -1, 7]) {
    ctx.beginPath();
    ctx.moveTo(-94 + Math.max(0, offset), offset);
    ctx.quadraticCurveTo(0, offset + 4, 96 - Math.max(0, offset) * 1.4, offset - 3);
    ctx.stroke();
  }

  // Painted teal/cream stripe along the bow — Grandmother's boat emblem.
  ctx.strokeStyle = css(mixRgb([78, 158, 152], [26, 48, 60], sky.night * 0.55));
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-98, -16);
  ctx.quadraticCurveTo(0, -13, 106, -21);
  ctx.stroke();

  // Gunwale trim rail.
  ctx.strokeStyle = css(woodTrim);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-105, -22);
  ctx.quadraticCurveTo(4, -18, 114, -28);
  ctx.stroke();

  // Bow lantern pole curving off the front of the boat.
  ctx.strokeStyle = '#3b2819';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(94, -24);
  ctx.quadraticCurveTo(106, -54, 122, -52);
  ctx.stroke();

  // Rowing oar when travelling between spots.
  if (rowPhase > 0) {
    const stroke = Math.sin(rowPhase * Math.PI * 2);
    const dip = Math.cos(rowPhase * Math.PI * 2);
    ctx.strokeStyle = css(woodTrim);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(14, -22);
    ctx.lineTo(14 - stroke * 36, 12 + dip * 14);
    ctx.stroke();
  }

  // Lantern hangs from the bow post (drawn in boat-local coords so it pitches naturally).
  drawLantern(ctx, 122, -52, sky, t);
  ctx.restore();

  // Fishing rod (drawn in stage coords from rodGeometry so it matches line.js exactly).
  if (rowPhase === 0) {
    ctx.save();
    // Cork grip & brass reel at the butt.
    ctx.strokeStyle = '#6c4928';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    const gripX = geom.baseX + (geom.ctrlX - geom.baseX) * 0.16;
    const gripY = geom.baseY + (geom.ctrlY - geom.baseY) * 0.16;
    ctx.beginPath();
    ctx.moveTo(geom.baseX - 8, geom.baseY + 8);
    ctx.lineTo(gripX, gripY);
    ctx.stroke();

    // Reel drum.
    ctx.fillStyle = '#c89b44';
    ctx.beginPath();
    ctx.arc(geom.baseX + 12, geom.baseY - 4, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2c1c';
    ctx.beginPath();
    ctx.arc(geom.baseX + 12, geom.baseY - 4, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Main flexing blank: thicker at butt, tapering cleanly to tip.
    const rodGrad = ctx.createLinearGradient(geom.baseX, geom.baseY, geom.tipX, geom.tipY);
    rodGrad.addColorStop(0, rod.color);
    rodGrad.addColorStop(1, rod.tipColor);
    ctx.strokeStyle = rodGrad;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(gripX, gripY);
    ctx.quadraticCurveTo(geom.ctrlX, geom.ctrlY, geom.tipX, geom.tipY);
    ctx.stroke();

    // Tip eyelet highlight.
    ctx.fillStyle = '#f8e6b8';
    ctx.beginPath();
    ctx.arc(geom.tipX, geom.tipY, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return geom;
}
