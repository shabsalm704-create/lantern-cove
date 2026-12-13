// The lake: the far water (reflections of the shore, sun or moon glitter), the wavy surface
// line where the view cuts underwater, the water body with its light shafts and caustics,
// and ripples spreading from the float, splashes and rising fish.
import { HORIZON_Y, SURFACE_Y, VIEW } from './config.js';
import { css, mixRgb, shade } from './color.js';
import { hash01 } from './rng.js';
import { drawShore } from './shore.js';

/** The surface height at x (gentle swell made of two waves). */
export function surfaceAt(x, t) {
  return SURFACE_Y + Math.sin(x * 0.022 + t * 1.6) * 2.2 + Math.sin(x * 0.057 - t * 2.3) * 1.2;
}

/** The water colour at this spot and hour: the sky's water tone pulled toward the spot's tint. */
export function waterColors(sky, spot) {
  const body = mixRgb(sky.water, spot.tint, spot.tintAmount);
  return {
    top: shade(body, 0.08 * sky.light),
    bottom: mixRgb(sky.deep, spot.tint, spot.tintAmount * 0.25),
    far: mixRgb(sky.horizon, body, 0.55),
  };
}

function drawGlitter(ctx, cx, color, strength, t) {
  ctx.fillStyle = color;
  for (let i = 0; i < 70; i += 1) {
    const depth = hash01(i * 3 + 1);
    const y = HORIZON_Y + 3 + depth * (SURFACE_Y - HORIZON_Y - 6);
    const spread = 18 + depth * 120;
    const x = cx + (hash01(i * 3 + 2) - 0.5) * 2 * spread + Math.sin(t * 1.3 + i) * 4;
    const flicker = 0.5 + 0.5 * Math.sin(t * (2 + hash01(i) * 3) + i * 1.7);
    ctx.globalAlpha = strength * flicker * (1 - depth * 0.5);
    ctx.fillRect(x, y, 6 + depth * 18, 1.4 + depth);
  }
  ctx.globalAlpha = 1;
}

/** Far water between the horizon and the surface line: mirrored shore, glitter, shimmer. */
export function drawFarWater(ctx, sky, spot, t) {
  const colors = waterColors(sky, spot);
  const gradient = ctx.createLinearGradient(0, HORIZON_Y, 0, SURFACE_Y);
  gradient.addColorStop(0, css(mixRgb(sky.horizon, colors.far, 0.35)));
  gradient.addColorStop(1, css(shade(colors.top, -0.1)));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, HORIZON_Y, VIEW.width, SURFACE_Y - HORIZON_Y + 8);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, HORIZON_Y, VIEW.width, SURFACE_Y - HORIZON_Y + 8);
  ctx.clip();
  ctx.globalAlpha = 0.38;
  ctx.translate(0, HORIZON_Y * 2 + 2);
  ctx.scale(1, -1);
  drawShore(ctx, sky, spot, t, true);
  ctx.restore();

  // Haze pulls the reflection back into the water colour further down.
  const haze = ctx.createLinearGradient(0, HORIZON_Y, 0, SURFACE_Y);
  haze.addColorStop(0, css(colors.far, 0.05));
  haze.addColorStop(1, css(colors.top, 0.75));
  ctx.fillStyle = haze;
  ctx.fillRect(0, HORIZON_Y, VIEW.width, SURFACE_Y - HORIZON_Y + 8);

  // Long shimmer streaks drifting across.
  ctx.fillStyle = css(shade(sky.horizon, 0.3), 0.18);
  for (let i = 0; i < 26; i += 1) {
    const y = HORIZON_Y + 4 + hash01(i + 300) * (SURFACE_Y - HORIZON_Y - 8);
    const w = 30 + hash01(i + 301) * 120;
    const x = ((hash01(i + 302) * 1500 + t * (6 + hash01(i) * 8)) % 1500) - 120;
    ctx.fillRect(x, y, w, 1);
  }
  if (sky.sunUp) {
    const sunColor = css(mixRgb([255, 250, 220], [255, 170, 90], sky.warmth));
    drawGlitter(ctx, sky.sunX, sunColor, 0.75, t);
  }
  if (sky.moonUp && sky.night > 0.3) drawGlitter(ctx, sky.moonX, 'rgb(220,230,255)', 0.5 * sky.night, t);
}

/** The water body from the surface down: colour, light shafts and dancing caustics. */
export function drawUnderwater(ctx, sky, spot, t) {
  const colors = waterColors(sky, spot);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let x = 0; x <= VIEW.width; x += 16) ctx.lineTo(x, surfaceAt(x, t));
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(0, SURFACE_Y, 0, VIEW.height);
  gradient.addColorStop(0, css(colors.top));
  gradient.addColorStop(0.55, css(mixRgb(colors.top, colors.bottom, 0.6)));
  gradient.addColorStop(1, css(colors.bottom));
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.clip();

  ctx.globalCompositeOperation = 'lighter';
  const rayLight = 0.03 + sky.light * 0.06;
  const rayColor = mixRgb([200, 240, 255], [255, 200, 140], sky.warmth);
  const lean = sky.sunUp ? (sky.sunX - 640) / 900 : 0.15;
  for (let i = 0; i < 9; i += 1) {
    const x = hash01(i + 90) * 1400 - 60 + Math.sin(t * 0.25 + i * 1.3) * 30;
    const w = 26 + hash01(i + 91) * 60;
    const length = 220 + hash01(i + 92) * 200;
    const alpha = rayLight * (0.5 + 0.5 * Math.sin(t * 0.4 + i * 2.1));
    const shaft = ctx.createLinearGradient(0, SURFACE_Y, 0, SURFACE_Y + length);
    shaft.addColorStop(0, css(rayColor, alpha));
    shaft.addColorStop(1, css(rayColor, 0));
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + w, SURFACE_Y);
    ctx.lineTo(x + w * 1.8 - lean * length, SURFACE_Y + length);
    ctx.lineTo(x - w * 0.4 - lean * length, SURFACE_Y + length);
    ctx.closePath();
    ctx.fill();
  }
  // Caustics: a net of bright wavering lines just under the surface.
  ctx.strokeStyle = css(rayColor, 0.05 + sky.light * 0.07);
  ctx.lineWidth = 1.2;
  for (let row = 0; row < 4; row += 1) {
    const base = SURFACE_Y + 10 + row * 13;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 10) {
      const y = base + Math.sin(x * 0.045 + t * 1.7 + row * 2) * 4 + Math.sin(x * 0.11 - t * 2.2 + row) * 2;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** The bright skin of the surface, drawn over everything underwater. */
export function drawSurfaceLine(ctx, sky, t) {
  ctx.strokeStyle = css(mixRgb(shade(sky.horizon, 0.35), [255, 255, 255], 0.3), 0.75);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 8) {
    const y = surfaceAt(x, t);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const band = ctx.createLinearGradient(0, SURFACE_Y - 2, 0, SURFACE_Y + 24);
  band.addColorStop(0, css(shade(sky.horizon, 0.2), 0.22));
  band.addColorStop(1, css(sky.horizon, 0));
  ctx.fillStyle = band;
  ctx.fillRect(0, SURFACE_Y - 2, VIEW.width, 26);
}

export function createRipples() {
  return [];
}

/** A ring spreading on the surface at x; strength 0..1 sets its size. */
export function addRipple(ripples, x, strength = 0.5, delay = 0) {
  ripples.push({ x, age: -delay, life: 1.4 + strength * 1.4, max: 30 + strength * 120 });
}

export function updateRipples(ripples, dt) {
  for (let i = ripples.length - 1; i >= 0; i -= 1) {
    ripples[i].age += dt;
    if (ripples[i].age > ripples[i].life) ripples.splice(i, 1);
  }
}

export function drawRipples(ctx, ripples, sky, t) {
  const color = mixRgb(shade(sky.horizon, 0.4), [255, 255, 255], 0.4);
  for (const ripple of ripples) {
    if (ripple.age < 0) continue;
    const k = ripple.age / ripple.life;
    const r = 4 + (1 - (1 - k) * (1 - k)) * ripple.max;
    const y = surfaceAt(ripple.x, t);
    ctx.strokeStyle = css(color, (1 - k) * 0.8);
    ctx.lineWidth = 2 * (1 - k) + 0.6;
    ctx.beginPath();
    ctx.ellipse(ripple.x, y, r, r * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (r > 20) {
      ctx.strokeStyle = css(color, (1 - k) * 0.35);
      ctx.beginPath();
      ctx.ellipse(ripple.x, y, r * 0.6, r * 0.1, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
