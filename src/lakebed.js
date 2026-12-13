// The lake bed under each spot: sand and pebbles in the shallows, weed beds in open water,
// a rock shelf and a cliff falling into darkness at the drop-off (with a sunken lantern that
// glows after dark). Weeds sway with the time.
import { SURFACE_Y, VIEW } from './config.js';
import { css, mixRgb, shade } from './color.js';
import { hash01 } from './rng.js';
import { bottomY } from './spots.js';
import { waterColors } from './water.js';

function bedColors(sky, spot) {
  const water = waterColors(sky, spot);
  const base = spot.id === 'reeds' ? [150, 128, 84] : spot.id === 'open' ? [104, 104, 86] : [70, 72, 78];
  // Deeper beds sink into the water colour.
  const sink = spot.id === 'reeds' ? 0.45 : spot.id === 'open' ? 0.6 : 0.7;
  const lit = mixRgb(base, water.bottom, sink);
  return { sand: shade(lit, -0.1 + sky.light * 0.08), dark: mixRgb(lit, [5, 8, 12], 0.5), water };
}

function drawWeed(ctx, x, baseY, height, color, t, seed) {
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  const blades = 3 + Math.floor(hash01(seed) * 3);
  for (let b = 0; b < blades; b += 1) {
    const offset = (b - blades / 2) * 5;
    const h = height * (0.6 + hash01(seed + b * 7) * 0.5);
    const sway = Math.sin(t * 0.9 + seed + b) * 10;
    ctx.lineWidth = 3.2 - b * 0.3;
    ctx.beginPath();
    ctx.moveTo(x + offset, baseY + 4);
    ctx.bezierCurveTo(x + offset + sway * 0.3, baseY - h * 0.35, x + offset - sway * 0.6, baseY - h * 0.7, x + offset + sway, baseY - h);
    ctx.stroke();
  }
}

function drawRock(ctx, x, y, r, color, highlight) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.3, r * 0.8, 0, Math.PI, 0);
  ctx.lineTo(x + r * 1.3, y + 6);
  ctx.lineTo(x - r * 1.3, y + 6);
  ctx.fill();
  ctx.fillStyle = highlight;
  ctx.beginPath();
  ctx.ellipse(x - r * 0.35, y - r * 0.45, r * 0.55, r * 0.22, -0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawSunkenLantern(ctx, x, y, sky, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.35);
  ctx.fillStyle = '#2b2a2a';
  ctx.fillRect(-9, -22, 18, 4);
  ctx.fillRect(-7, -2, 14, 4);
  ctx.strokeStyle = '#2b2a2a';
  ctx.lineWidth = 2;
  ctx.strokeRect(-7, -18, 14, 16);
  ctx.beginPath();
  ctx.arc(0, -25, 5, Math.PI, 0);
  ctx.stroke();
  const glow = 0.25 + sky.night * 0.75 * (0.85 + 0.15 * Math.sin(t * 2.3));
  ctx.fillStyle = `rgba(255,190,90,${(glow * 0.9).toFixed(3)})`;
  ctx.fillRect(-5, -16, 10, 12);
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(x, y - 10, 2, x, y - 10, 90);
  halo.addColorStop(0, `rgba(255,180,80,${(0.35 * glow).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - 90, y - 100, 180, 180);
  ctx.restore();
}

/** The bed and its plants for this spot. */
export function drawLakebed(ctx, sky, spot, t) {
  const colors = bedColors(sky, spot);
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let x = 0; x <= VIEW.width; x += 10) ctx.lineTo(x, bottomY(spot, x));
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  const fill = ctx.createLinearGradient(0, 560, 0, VIEW.height);
  fill.addColorStop(0, css(colors.sand));
  fill.addColorStop(1, css(colors.dark));
  ctx.fillStyle = fill;
  ctx.fill();

  const weedColor = css(mixRgb([60, 110, 50], colors.water.bottom, spot.id === 'deep' ? 0.55 : 0.35));
  const weedDark = css(mixRgb([40, 80, 40], colors.water.bottom, 0.55));
  const rockColor = css(mixRgb(colors.sand, [30, 32, 36], 0.45));
  const rockLight = css(shade(colors.sand, 0.12), 0.5);

  if (spot.id === 'deep') {
    // The cliff face: dark strata down the drop-off, the abyss fading to black beyond it.
    const abyss = ctx.createLinearGradient(0, 560, 0, VIEW.height);
    abyss.addColorStop(0, css(colors.water.bottom, 0));
    abyss.addColorStop(1, 'rgba(0,0,6,0.65)');
    ctx.fillStyle = abyss;
    ctx.fillRect(640, 540, VIEW.width - 640, VIEW.height - 540);
    ctx.strokeStyle = css(shade(colors.dark, -0.3), 0.6);
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const x0 = 615 + i * 12;
      ctx.beginPath();
      ctx.moveTo(x0, bottomY(spot, x0));
      ctx.lineTo(x0 + 40 + i * 10, VIEW.height);
      ctx.stroke();
    }
    for (let i = 0; i < 9; i += 1) {
      const x = 30 + i * 66 + hash01(i + 500) * 30;
      drawRock(ctx, x, bottomY(spot, x) + 2, 8 + hash01(i + 501) * 14, rockColor, rockLight);
    }
    for (let i = 0; i < 7; i += 1) {
      const x = 60 + i * 80 + hash01(i + 510) * 40;
      drawWeed(ctx, x, bottomY(spot, x), 90 + hash01(i + 511) * 80, i % 2 ? weedColor : weedDark, t, i * 13);
    }
    drawSunkenLantern(ctx, 470, bottomY(spot, 470) - 2, sky, t);
  } else if (spot.id === 'open') {
    for (let i = 0; i < 16; i += 1) {
      const x = hash01(i + 600) * VIEW.width;
      drawWeed(ctx, x, bottomY(spot, x), 40 + hash01(i + 601) * 70, i % 3 ? weedColor : weedDark, t, i * 17);
    }
    for (let i = 0; i < 8; i += 1) {
      const x = hash01(i + 620) * VIEW.width;
      drawRock(ctx, x, bottomY(spot, x) + 3, 6 + hash01(i + 621) * 10, rockColor, rockLight);
    }
    // A sunken log, half buried.
    ctx.save();
    ctx.translate(880, bottomY(spot, 880) - 6);
    ctx.rotate(-0.08);
    ctx.fillStyle = css(mixRgb([70, 50, 34], colors.water.bottom, 0.5));
    ctx.fillRect(-90, -9, 180, 18);
    ctx.fillStyle = css(mixRgb([110, 84, 56], colors.water.bottom, 0.5));
    ctx.beginPath();
    ctx.ellipse(90, 0, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    for (let i = 0; i < 40; i += 1) {
      const x = hash01(i + 700) * VIEW.width;
      ctx.fillStyle = css(shade(colors.sand, hash01(i + 701) * 0.25 - 0.15));
      ctx.beginPath();
      ctx.ellipse(x, bottomY(spot, x) + 4 + hash01(i + 702) * 10, 3 + hash01(i + 703) * 4, 2 + hash01(i + 704) * 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 22; i += 1) {
      const x = hash01(i + 720) * VIEW.width;
      drawWeed(ctx, x, bottomY(spot, x), 50 + hash01(i + 721) * 90, i % 2 ? weedColor : weedDark, t, i * 19);
    }
    // Reed stems rise from the bed to the surface along the right-hand bank.
    ctx.strokeStyle = css(mixRgb([70, 96, 48], colors.water.top, 0.35));
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i += 1) {
      const x = 1150 + i * 9 + hash01(i + 740) * 6;
      ctx.beginPath();
      ctx.moveTo(x, bottomY(spot, x) + 4);
      ctx.lineTo(x + Math.sin(t * 0.6 + i) * 2, SURFACE_Y);
      ctx.stroke();
    }
  }
}
