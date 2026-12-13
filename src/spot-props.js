// The things that stand above the water at each spot: the old dock and the reed bank with
// lily pads in the shallows, a marker buoy on open water, black rocks at the drop-off.
import { SURFACE_Y } from './config.js';
import { css, mixRgb, shade } from './color.js';
import { hash01 } from './rng.js';
import { surfaceAt } from './water.js';

function litWood(sky, base) {
  return mixRgb(base, [20, 18, 30], 0.15 + sky.night * 0.55);
}

function drawDock(ctx, sky, t) {
  const plank = css(litWood(sky, [128, 88, 54]));
  const post = css(litWood(sky, [84, 56, 34]));
  ctx.fillStyle = post;
  for (const x of [14, 70]) ctx.fillRect(x, SURFACE_Y - 46, 9, 90);
  ctx.fillStyle = plank;
  ctx.fillRect(-10, SURFACE_Y - 52, 100, 10);
  ctx.fillStyle = css(shade(litWood(sky, [128, 88, 54]), -0.25));
  ctx.fillRect(-10, SURFACE_Y - 42, 100, 3);
  // A lantern post at the end of the dock.
  ctx.fillStyle = post;
  ctx.fillRect(80, SURFACE_Y - 112, 4, 62);
  ctx.fillRect(80, SURFACE_Y - 112, 18, 3);
  const glow = 0.35 + sky.night * 0.65;
  ctx.fillStyle = `rgba(255,200,110,${glow.toFixed(3)})`;
  ctx.fillRect(92, SURFACE_Y - 106, 8, 10);
  if (sky.night > 0.1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(96, SURFACE_Y - 101, 2, 96, SURFACE_Y - 101, 70);
    halo.addColorStop(0, `rgba(255,190,90,${(0.4 * sky.night).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(26, SURFACE_Y - 171, 140, 140);
    ctx.restore();
  }
  // A hand-painted sign: this is where the shop is.
  ctx.fillStyle = plank;
  ctx.fillRect(20, SURFACE_Y - 84, 52, 22);
  ctx.fillStyle = post;
  ctx.fillRect(44, SURFACE_Y - 62, 4, 12);
  ctx.fillStyle = css(mixRgb([250, 230, 190], [80, 70, 90], sky.night * 0.5));
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BAIT', 46, SURFACE_Y - 73);
}

function drawReedBank(ctx, sky, t) {
  const stem = css(mixRgb([88, 112, 52], [20, 24, 30], sky.night * 0.6 + 0.1));
  const head = css(mixRgb([104, 64, 36], [20, 18, 24], sky.night * 0.6));
  for (let i = 0; i < 18; i += 1) {
    const x = 1140 + i * 8 + hash01(i + 800) * 6;
    const h = 60 + hash01(i + 801) * 70;
    const sway = Math.sin(t * 0.9 + i * 0.6) * 5;
    ctx.strokeStyle = stem;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y + 2);
    ctx.quadraticCurveTo(x + sway * 0.3, SURFACE_Y - h * 0.5, x + sway, SURFACE_Y - h);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = head;
      ctx.beginPath();
      ctx.ellipse(x + sway, SURFACE_Y - h + 10, 3.5, 11, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLilyPads(ctx, sky, t) {
  const pad = mixRgb([70, 130, 60], [20, 30, 34], sky.night * 0.6);
  for (let i = 0; i < 7; i += 1) {
    const x = 560 + i * 92 + hash01(i + 820) * 50;
    const y = surfaceAt(x, t) - 1;
    const r = 14 + hash01(i + 821) * 10;
    ctx.fillStyle = css(shade(pad, hash01(i + 822) * 0.2 - 0.1));
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.26, 0, 0.3, Math.PI * 2 - 0.1);
    ctx.lineTo(x, y);
    ctx.fill();
    if (i % 3 === 1) {
      ctx.fillStyle = css(mixRgb([250, 214, 230], [90, 80, 110], sky.night * 0.5));
      ctx.beginPath();
      ctx.ellipse(x + 3, y - 4, 5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe58a';
      ctx.fillRect(x + 2, y - 5, 2, 2);
    }
  }
}

function drawBuoy(ctx, sky, t) {
  const x = 1120;
  const y = surfaceAt(x, t);
  const tilt = Math.sin(t * 1.4) * 0.12;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = css(mixRgb([210, 70, 50], [40, 30, 40], sky.night * 0.5));
  ctx.beginPath();
  ctx.moveTo(-12, 4);
  ctx.lineTo(-7, -26);
  ctx.lineTo(7, -26);
  ctx.lineTo(12, 4);
  ctx.fill();
  ctx.fillStyle = css(mixRgb([240, 236, 220], [60, 60, 70], sky.night * 0.5));
  ctx.fillRect(-9, -14, 18, 6);
  ctx.fillStyle = '#2a2a30';
  ctx.fillRect(-1, -36, 2, 10);
  const blink = Math.sin(t * 2.2) > 0.6 ? 1 : 0.25;
  ctx.fillStyle = `rgba(120,255,160,${blink})`;
  ctx.beginPath();
  ctx.arc(0, -37, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSurfaceRocks(ctx, sky, t) {
  const rock = mixRgb([60, 62, 70], [10, 12, 20], sky.night * 0.6);
  const rocks = [[1060, 40, 34], [1135, 70, 52], [1225, 50, 40]];
  for (const [x, w, h] of rocks) {
    ctx.fillStyle = css(rock);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, SURFACE_Y + 6);
    ctx.lineTo(x - w * 0.3, SURFACE_Y - h * 0.7);
    ctx.lineTo(x - w * 0.05, SURFACE_Y - h);
    ctx.lineTo(x + w * 0.25, SURFACE_Y - h * 0.8);
    ctx.lineTo(x + w / 2, SURFACE_Y + 6);
    ctx.fill();
    ctx.fillStyle = css(shade(rock, 0.18 + sky.warmth * 0.1));
    ctx.beginPath();
    ctx.moveTo(x - w * 0.3, SURFACE_Y - h * 0.7);
    ctx.lineTo(x - w * 0.05, SURFACE_Y - h);
    ctx.lineTo(x - w * 0.12, SURFACE_Y - h * 0.3);
    ctx.fill();
  }
}

/** Props above the surface for the spot (drawn after the surface line, before the boat). */
export function drawSpotProps(ctx, sky, spot, t) {
  if (spot.id === 'reeds') {
    drawLilyPads(ctx, sky, t);
    drawReedBank(ctx, sky, t);
    drawDock(ctx, sky, t);
  } else if (spot.id === 'open') {
    drawBuoy(ctx, sky, t);
  } else {
    drawSurfaceRocks(ctx, sky, t);
  }
}
