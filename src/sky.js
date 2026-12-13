// The sky over the cove: a palette for every hour (dawn pinks, noon blues, golden hour,
// violet dusk, moonlit night), the sun or moon on its arc, stars, drifting clouds and birds,
// and the god rays of a low sun. skyAt(hour) is also read by the water, hills and lights.
import { HORIZON_Y, HUD_H, VIEW } from './config.js';
import { css, mixRgb, rgb, shade } from './color.js';
import { hash01, clamp } from './rng.js';
import { sunProgress } from './clock.js';

/** Hour-by-hour key colours: top of sky, middle, horizon glow, water body, deep water, light level. */
const KEYS = [
  { h: 3.5, top: '#070a1e', mid: '#111a3a', hor: '#2a3360', water: '#142441', deep: '#02050d', light: 0.14 },
  { h: 5.2, top: '#1a1f4e', mid: '#4b3f78', hor: '#d98a7c', water: '#33466a', deep: '#071120', light: 0.38 },
  { h: 6.6, top: '#35609f', mid: '#97a9cf', hor: '#f6c79a', water: '#3c7590', deep: '#0a2131', light: 0.72 },
  { h: 9.5, top: '#2a6dc0', mid: '#6eaadf', hor: '#cde5f1', water: '#2b8aa2', deep: '#062636', light: 1 },
  { h: 15, top: '#2a68bb', mid: '#77b0df', hor: '#dbe8ea', water: '#2b85a0', deep: '#062636', light: 1 },
  { h: 17.4, top: '#3a5c9c', mid: '#d79f74', hor: '#ffd28c', water: '#4f7b8c', deep: '#0d2230', light: 0.86 },
  { h: 18.7, top: '#2f356f', mid: '#c76579', hor: '#ff9c4f', water: '#5b4c6c', deep: '#120f24', light: 0.64 },
  { h: 19.9, top: '#1a1d4b', mid: '#4e3471', hor: '#c35e66', water: '#30304f', deep: '#09081a', light: 0.36 },
  { h: 21.3, top: '#080c26', mid: '#141c40', hor: '#2e3764', water: '#152240', deep: '#03060f', light: 0.15 },
  { h: 27.5, top: '#070a1e', mid: '#111a3a', hor: '#2a3360', water: '#142441', deep: '#02050d', light: 0.14 },
];

/** Everything the scene needs to know about the light at this hour. */
export function skyAt(hour) {
  let h = hour;
  if (h < KEYS[0].h) h += 24;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) i += 1;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = clamp((h - a.h) / (b.h - a.h), 0, 1);
  const pick = (key) => mixRgb(rgb(a[key]), rgb(b[key]), t);
  const p = sunProgress(hour);
  const sunUp = p > -0.04 && p < 1.04;
  const night = clamp(1 - (a.light + (b.light - a.light) * t) / 0.4, 0, 1);
  const moonP = hour >= 19.7 ? (hour - 19.7) / 10 : (hour + 24 - 19.7) / 10;
  return {
    hour,
    top: pick('top'),
    mid: pick('mid'),
    horizon: pick('hor'),
    water: pick('water'),
    deep: pick('deep'),
    light: a.light + (b.light - a.light) * t,
    night,
    // A low sun (dawn and golden hour) paints things warm.
    warmth: sunUp ? clamp(1 - Math.sin(Math.PI * clamp(p, 0, 1)) * 1.6, 0, 1) : 0,
    sunUp,
    sunX: 70 + clamp(p, -0.05, 1.05) * 1140,
    sunY: HORIZON_Y + 30 - Math.sin(Math.PI * clamp(p, -0.05, 1.05)) * 205,
    moonUp: !sunUp || night > 0.5,
    moonX: 180 + moonP * 920,
    moonY: HORIZON_Y - 40 - Math.sin(Math.PI * clamp(moonP, 0, 1)) * 150,
  };
}

function drawStars(ctx, sky, t) {
  if (sky.night <= 0.02) return;
  for (let i = 0; i < 120; i += 1) {
    const x = hash01(i * 7 + 1) * VIEW.width;
    const y = HUD_H + hash01(i * 7 + 2) * (HORIZON_Y - HUD_H - 30);
    const twinkle = 0.55 + 0.45 * Math.sin(t * (1 + hash01(i) * 3) + i);
    const size = hash01(i * 7 + 3) < 0.12 ? 1.8 : 1.1;
    ctx.fillStyle = `rgba(255,248,230,${(sky.night * twinkle * (0.4 + hash01(i * 7 + 4) * 0.6)).toFixed(3)})`;
    ctx.fillRect(x, y, size, size);
  }
}

function drawSun(ctx, sky) {
  if (!sky.sunUp) return;
  const warm = sky.warmth;
  const core = mixRgb([255, 251, 225], [255, 190, 110], warm);
  const glow = ctx.createRadialGradient(sky.sunX, sky.sunY, 4, sky.sunX, sky.sunY, 190 + warm * 120);
  glow.addColorStop(0, css(core, 0.85));
  glow.addColorStop(0.15, css(mixRgb(core, [255, 160, 80], warm), 0.35));
  glow.addColorStop(1, css(core, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, HUD_H, VIEW.width, HORIZON_Y - HUD_H + 40);
  ctx.fillStyle = css(core);
  ctx.beginPath();
  ctx.arc(sky.sunX, sky.sunY, 24 + warm * 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawMoon(ctx, sky) {
  if (!sky.moonUp || sky.night < 0.15) return;
  const alpha = clamp((sky.night - 0.15) * 2, 0, 1);
  const glow = ctx.createRadialGradient(sky.moonX, sky.moonY, 10, sky.moonX, sky.moonY, 130);
  glow.addColorStop(0, `rgba(210,225,255,${0.28 * alpha})`);
  glow.addColorStop(1, 'rgba(210,225,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sky.moonX - 130, sky.moonY - 130, 260, 260);
  ctx.fillStyle = `rgba(243,240,226,${alpha})`;
  ctx.beginPath();
  ctx.arc(sky.moonX, sky.moonY, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(200,198,185,${0.5 * alpha})`;
  ctx.beginPath();
  ctx.arc(sky.moonX - 6, sky.moonY - 4, 4, 0, Math.PI * 2);
  ctx.arc(sky.moonX + 5, sky.moonY + 6, 3, 0, Math.PI * 2);
  ctx.fill();
}

/** Low-sun shafts fanning from the sun (dawn and golden hour only). */
function drawGodRays(ctx, sky, t) {
  if (!sky.sunUp || sky.warmth < 0.2) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const strength = (sky.warmth - 0.2) * 0.09;
  for (let i = 0; i < 7; i += 1) {
    const angle = Math.PI * 0.5 + (i - 3) * 0.32 + Math.sin(t * 0.1 + i) * 0.03;
    const spread = 0.05 + hash01(i + 40) * 0.05;
    const length = 900;
    ctx.fillStyle = `rgba(255,200,130,${(strength * (0.5 + hash01(i + 50))).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(sky.sunX, sky.sunY);
    ctx.lineTo(sky.sunX + Math.cos(angle - spread) * length, sky.sunY + Math.sin(angle - spread) * length);
    ctx.lineTo(sky.sunX + Math.cos(angle + spread) * length, sky.sunY + Math.sin(angle + spread) * length);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function cloudPath(ctx, x, y, w, seed) {
  // One unified silhouette (flat soft base + billowy upper puffs) with no overlapping alpha seams.
  const h = w * 0.17;
  const left = x - w * 0.5;
  const right = x + w * 0.5;
  ctx.beginPath();
  ctx.moveTo(left + w * 0.08, y);
  ctx.quadraticCurveTo(left - w * 0.02, y - h * 0.55, left + w * 0.18, y - h * 0.72);
  ctx.quadraticCurveTo(left + w * 0.28, y - h * (1.25 + hash01(seed + 1) * 0.35), left + w * 0.44, y - h * 1.05);
  ctx.quadraticCurveTo(left + w * 0.58, y - h * (1.55 + hash01(seed + 2) * 0.35), left + w * 0.72, y - h * 0.92);
  ctx.quadraticCurveTo(left + w * 0.9, y - h * (0.95 + hash01(seed + 3) * 0.25), right - w * 0.06, y);
  ctx.closePath();
}

function drawClouds(ctx, sky, t) {
  const lit = mixRgb(shade(sky.horizon, 0.28), [255, 250, 240], 0.32 * (1 - sky.night));
  const body = mixRgb(sky.mid, sky.top, 0.25);
  for (let i = 0; i < 6; i += 1) {
    const speed = 4 + hash01(i + 9) * 6;
    const w = 175 + hash01(i + 3) * 185;
    const x = ((hash01(i + 11) * 1700 + t * speed) % 1700) - 220;
    const y = HUD_H + 46 + hash01(i + 5) * 110;
    const h = w * 0.28;
    const grad = ctx.createLinearGradient(0, y - h, 0, y + 6);
    grad.addColorStop(0, css(lit, 0.48 * (1 - sky.night * 0.6)));
    grad.addColorStop(1, css(body, 0.28 + 0.15 * (1 - sky.night)));
    ctx.fillStyle = grad;
    cloudPath(ctx, x, y, w, i * 31);
    ctx.fill();
  }
}

function drawBirds(ctx, sky, t) {
  if (sky.night > 0.6) return;
  ctx.strokeStyle = css(shade(sky.top, -0.55), 0.75);
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i += 1) {
    const x = ((hash01(i + 70) * 1600 + t * (22 + i * 4)) % 1600) - 160;
    const y = HUD_H + 60 + hash01(i + 71) * 90 + Math.sin(t * 0.7 + i) * 6;
    const flap = Math.sin(t * 7 + i * 2) * 4;
    const s = 6 + hash01(i + 72) * 3;
    ctx.beginPath();
    ctx.moveTo(x - s, y - flap);
    ctx.quadraticCurveTo(x - s * 0.4, y - 2, x, y + 1);
    ctx.quadraticCurveTo(x + s * 0.4, y - 2, x + s, y - flap);
    ctx.stroke();
  }
}

/** The whole sky band, from under the HUD down to the horizon. */
export function drawSky(ctx, sky, t) {
  const gradient = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
  gradient.addColorStop(0, css(sky.top));
  gradient.addColorStop(0.55, css(sky.mid));
  gradient.addColorStop(1, css(sky.horizon));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, HORIZON_Y + 2);
  drawStars(ctx, sky, t);
  drawSun(ctx, sky);
  drawMoon(ctx, sky);
  drawClouds(ctx, sky, t);
  drawBirds(ctx, sky, t);
}

/** Drawn after the hills so the shafts fall over them. */
export function drawSkyLight(ctx, sky, t) {
  drawGodRays(ctx, sky, t);
}
