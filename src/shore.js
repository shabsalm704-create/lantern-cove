// The far shore at each spot: three layers of hills fading into the haze, with the landmark
// that names the place (the willow and cottage by the dock, the lighthouse across open water,
// the black cliffs above the drop-off). Also drawn upside down as the reflection in the lake.
import { HORIZON_Y, VIEW } from './config.js';
import { css, mixRgb, shade } from './color.js';
import { hash01 } from './rng.js';

const LAYER_SHAPES = {
  reeds: [
    { base: 58, amp: 26, f: 0.004, seed: 1 },
    { base: 34, amp: 16, f: 0.007, seed: 2 },
    { base: 14, amp: 8, f: 0.013, seed: 3 },
  ],
  open: [
    { base: 38, amp: 18, f: 0.003, seed: 4 },
    { base: 20, amp: 9, f: 0.006, seed: 5 },
    { base: 7, amp: 4, f: 0.011, seed: 6 },
  ],
  deep: [
    { base: 92, amp: 40, f: 0.005, seed: 7 },
    { base: 58, amp: 34, f: 0.009, seed: 8 },
    { base: 26, amp: 20, f: 0.016, seed: 9 },
  ],
};

function ridge(shape, x) {
  const s = shape.seed * 13.7;
  return shape.base
    + Math.sin(x * shape.f + s) * shape.amp
    + Math.sin(x * shape.f * 2.3 + s * 2) * shape.amp * 0.45
    + Math.sin(x * shape.f * 5.1 + s * 3) * shape.amp * 0.15;
}

function drawRidge(ctx, shape, color, cliffs) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y + 2);
  for (let x = 0; x <= VIEW.width; x += 8) {
    let h = ridge(shape, x);
    if (cliffs) h += Math.max(0, Math.sin(x * 0.011 + shape.seed) - 0.55) * 140;
    ctx.lineTo(x, HORIZON_Y - Math.max(2, h));
  }
  ctx.lineTo(VIEW.width, HORIZON_Y + 2);
  ctx.closePath();
  ctx.fill();
}

function drawPines(ctx, color, shape, from, to, step, scale) {
  ctx.fillStyle = color;
  for (let x = from; x < to; x += step) {
    const h = (14 + hash01(x) * 14) * scale;
    const y = HORIZON_Y - ridge(shape, x) + 2;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x - h * 0.32, y);
    ctx.lineTo(x + h * 0.32, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWillow(ctx, color, x, y, t) {
  ctx.fillStyle = color;
  // Slightly curved trunk with forked upper boughs.
  ctx.beginPath();
  ctx.moveTo(x - 5, y);
  ctx.quadraticCurveTo(x - 2, y - 24, x - 3, y - 48);
  ctx.lineTo(x + 3, y - 48);
  ctx.quadraticCurveTo(x + 4, y - 24, x + 6, y);
  ctx.closePath();
  ctx.fill();
  // Layered organic crown clusters instead of a single flat ellipse.
  const puffs = [
    [-22, -52, 22, 15],
    [0, -64, 28, 18],
    [22, -54, 21, 14],
    [-10, -56, 20, 14],
    [12, -58, 19, 13],
  ];
  for (const [ox, oy, rx, ry] of puffs) {
    ctx.beginPath();
    ctx.ellipse(x + ox, y + oy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gracefully draping willow fronds tapering down toward the shore.
  ctx.strokeStyle = color;
  for (let i = 0; i < 16; i += 1) {
    const frac = i / 15;
    const sx = x - 38 + frac * 76;
    const arch = Math.sin(frac * Math.PI);
    const startY = y - 50 - arch * 12;
    const len = 24 + arch * 22 + hash01(i + 19) * 10;
    const sway = Math.sin(t * 0.8 + i * 0.7) * 2.5;
    ctx.lineWidth = 1.6 + arch * 0.6;
    ctx.beginPath();
    ctx.moveTo(sx, startY);
    ctx.quadraticCurveTo(sx + (frac - 0.5) * 14 + sway, startY + len * 0.5, sx + (frac - 0.5) * 18 + sway * 1.4, startY + len);
    ctx.stroke();
  }
}

function drawCottage(ctx, color, x, y, sky) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y - 16, 26, 16);
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 16);
  ctx.lineTo(x + 13, y - 28);
  ctx.lineTo(x + 30, y - 16);
  ctx.fill();
  const lit = Math.max(0.15, sky.night);
  ctx.fillStyle = `rgba(255,196,96,${lit.toFixed(3)})`;
  ctx.fillRect(x + 5, y - 11, 5, 5);
  ctx.fillRect(x + 16, y - 11, 5, 5);
}

function drawLighthouse(ctx, color, x, y, sky, t, mirrored) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 7, y);
  ctx.lineTo(x - 4, y - 46);
  ctx.lineTo(x + 4, y - 46);
  ctx.lineTo(x + 7, y);
  ctx.fill();
  ctx.fillRect(x - 6, y - 52, 12, 6);
  const glow = 0.35 + sky.night * 0.65;
  ctx.fillStyle = `rgba(255,214,120,${glow.toFixed(3)})`;
  ctx.fillRect(x - 3, y - 51, 6, 4);
  if (sky.night > 0.25 && !mirrored) {
    const sweep = Math.sin(t * 0.6);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beam = ctx.createLinearGradient(x, y - 49, x + sweep * 320, y - 60);
    beam.addColorStop(0, `rgba(255,220,140,${(0.35 * sky.night).toFixed(3)})`);
    beam.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x, y - 49);
    ctx.lineTo(x + sweep * 320, y - 74);
    ctx.lineTo(x + sweep * 320, y - 34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/** The far shore for `spot`; `mirrored` draws its paler reflection (the caller flips and clips). */
export function drawShore(ctx, sky, spot, t, mirrored = false) {
  const shapes = LAYER_SHAPES[spot.id];
  const dark = mixRgb(sky.top, [8, 10, 18], 0.55);
  const haze = mixRgb(sky.horizon, sky.mid, 0.35);
  const colors = [
    css(mixRgb(haze, dark, 0.28)),
    css(mixRgb(haze, dark, 0.55)),
    css(mixRgb(haze, dark, 0.8)),
  ];
  const cliffs = spot.id === 'deep';
  drawRidge(ctx, shapes[0], colors[0], cliffs);
  if (spot.id === 'deep') drawPines(ctx, colors[0], shapes[0], 40, 1260, 26, 0.8);
  drawRidge(ctx, shapes[1], colors[1], false);
  drawPines(ctx, colors[1], shapes[1], spot.id === 'open' ? 600 : 20, spot.id === 'open' ? 900 : 1270, 15 + hash01(shapes[1].seed) * 8, spot.id === 'deep' ? 1.3 : 0.9);
  drawRidge(ctx, shapes[2], colors[2], false);
  const nearY = (x) => HORIZON_Y - ridge(shapes[2], x) + 1;
  if (spot.id === 'reeds') {
    drawWillow(ctx, colors[2], 1010, nearY(1010) + 4, t);
    drawCottage(ctx, colors[2], 760, nearY(760) + 2, sky);
  } else if (spot.id === 'open') {
    drawLighthouse(ctx, colors[2], 1080, nearY(1080) + 2, sky, t, mirrored);
  } else {
    drawPines(ctx, colors[2], shapes[2], 0, 1280, 21, 1.6);
  }
  if (sky.warmth > 0.1 && !mirrored) {
    // Rim light along the near ridge where the low sun catches it.
    ctx.strokeStyle = css(shade(sky.horizon, 0.2), 0.25 * sky.warmth);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 8) ctx.lineTo(x, HORIZON_Y - Math.max(2, ridge(shapes[2], x)));
    ctx.stroke();
  }
}
