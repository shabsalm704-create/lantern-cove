// Procedural fish painter: draws any of the twelve species from its anatomical parameters
// in fish-species.js. Supports full painted illustration (for catches, journal and surfaced
// fights), water-tinted depth rendering, and clean dark silhouettes (underwater shadows and
// undiscovered journal entries).
import { clamp, hash01 } from './rng.js';
import { css, mixRgb, rgb } from './color.js';

/** Spine y-offset for normalized body coordinate u (0 = tail base, 1 = nose). */
function spineY(u, len, phase, art) {
  const waves = art.waves ?? 0.9;
  const swing = art.swing ?? 0.045;
  // Head stays steadier; tail swings wider.
  const amp = len * swing * (1 - u * 0.78);
  return Math.sin(phase - u * Math.PI * 2 * waves) * amp;
}

/** Body half-thickness above and below the spine at u in [0, 1]. */
function bodyProfile(u, len, art) {
  const maxD = len * art.depth;
  let w;
  if (u >= art.peak) {
    const t = clamp((1 - u) / Math.max(0.05, 1 - art.peak), 0, 1);
    // Nose curve shaped by noseE1 and noseE2.
    w = Math.pow(t, art.noseE2) * (1 - (1 - t) * Math.max(0, 1 - 1 / art.noseE1) * 0.35);
    w = Math.pow(Math.sin(t * Math.PI * 0.5), art.noseE2 * 1.15);
  } else {
    const t = clamp(u / Math.max(0.05, art.peak), 0, 1);
    const ped = art.ped ?? 0.25;
    w = ped + (1 - ped) * Math.pow(Math.sin(t * Math.PI * 0.5), 0.78);
  }
  const thickness = maxD * w;
  const topFrac = art.top ?? 0.52;
  return { top: thickness * topFrac, bot: thickness * (1 - topFrac) };
}

/** Build the upper and lower contour points in local coordinates (origin at body center, nose +x). */
function buildBodyPoints(len, phase, art, steps = 26) {
  const upper = [];
  const lower = [];
  for (let i = 0; i <= steps; i += 1) {
    const u = i / steps;
    const x = (u - 0.5) * len;
    const sy = spineY(u, len, phase, art);
    const { top, bot } = bodyProfile(u, len, art);
    upper.push({ u, x, y: sy - top, sy, top, bot });
    lower.push({ u, x, y: sy + bot, sy, top, bot });
  }
  return { upper, lower };
}

function traceBody(ctx, upper, lower) {
  ctx.beginPath();
  ctx.moveTo(upper[0].x, upper[0].y);
  for (let i = 1; i < upper.length; i += 1) ctx.lineTo(upper[i].x, upper[i].y);
  for (let i = lower.length - 1; i >= 0; i -= 1) ctx.lineTo(lower[i].x, lower[i].y);
  ctx.closePath();
}

function pointOnEdge(points, u) {
  const idx = clamp(u, 0, 1) * (points.length - 1);
  const i0 = Math.floor(idx);
  const i1 = Math.min(points.length - 1, i0 + 1);
  const f = idx - i0;
  const a = points[i0];
  const b = points[i1];
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    sy: a.sy + (b.sy - a.sy) * f,
    top: a.top + (b.top - a.top) * f,
    bot: a.bot + (b.bot - a.bot) * f,
  };
}

function drawTail(ctx, upper, lower, len, phase, art, color, silhouette) {
  if (art.tail === 'eel') return;
  const baseTop = upper[0];
  const baseBot = lower[0];
  const baseX = baseTop.x;
  const midY = (baseTop.y + baseBot.y) * 0.5;
  const tailLen = len * (art.tailLen ?? 0.2);
  const tailH = len * (art.tailH ?? 0.2);
  const wag = spineY(-0.18, len, phase, art) - baseTop.sy;
  const tipX = baseX - tailLen;

  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  if (art.tail === 'fork') {
    ctx.moveTo(baseX + 2, baseTop.y);
    ctx.quadraticCurveTo(baseX - tailLen * 0.45, midY - tailH * 0.72 + wag * 0.5, tipX, midY - tailH + wag);
    ctx.quadraticCurveTo(baseX - tailLen * 0.62, midY + wag * 0.65, baseX - tailLen * 0.46, midY + wag * 0.55);
    ctx.quadraticCurveTo(baseX - tailLen * 0.62, midY + wag * 0.65, tipX, midY + tailH + wag);
    ctx.quadraticCurveTo(baseX - tailLen * 0.45, midY + tailH * 0.72 + wag * 0.5, baseX + 2, baseBot.y);
  } else if (art.tail === 'square') {
    ctx.moveTo(baseX + 2, baseTop.y);
    ctx.lineTo(tipX, midY - tailH * 0.92 + wag);
    ctx.quadraticCurveTo(tipX + tailLen * 0.14, midY + wag * 0.85, tipX, midY + tailH * 0.92 + wag);
    ctx.lineTo(baseX + 2, baseBot.y);
  } else if (art.tail === 'round') {
    ctx.moveTo(baseX + 2, baseTop.y);
    ctx.bezierCurveTo(tipX - tailLen * 0.15, midY - tailH + wag, tipX - tailLen * 0.15, midY + tailH + wag, baseX + 2, baseBot.y);
  } else if (art.tail === 'shark') {
    // Heterocercal sturgeon tail: long upper lobe, shorter lower lobe.
    ctx.moveTo(baseX + 2, baseTop.y);
    ctx.quadraticCurveTo(baseX - tailLen * 0.55, midY - tailH * 0.75 + wag * 0.5, tipX - tailLen * 0.25, midY - tailH * 1.15 + wag);
    ctx.quadraticCurveTo(baseX - tailLen * 0.55, midY - tailH * 0.1 + wag * 0.6, baseX - tailLen * 0.4, midY + tailH * 0.12 + wag * 0.5);
    ctx.lineTo(baseX - tailLen * 0.78, midY + tailH * 0.68 + wag * 0.8);
    ctx.quadraticCurveTo(baseX - tailLen * 0.3, midY + tailH * 0.35 + wag * 0.3, baseX + 2, baseBot.y);
  } else if (art.tail === 'flowing') {
    // Veil tail for Lantern Koi: graceful rippling ribbons.
    const ripple = Math.sin(phase * 1.4) * len * 0.03;
    ctx.moveTo(baseX + 2, baseTop.y);
    ctx.bezierCurveTo(baseX - tailLen * 0.45, midY - tailH * 1.15 + wag, tipX - tailLen * 0.15, midY - tailH * 0.9 + wag + ripple, tipX, midY - tailH * 0.55 + wag + ripple);
    ctx.quadraticCurveTo(baseX - tailLen * 0.68, midY + wag * 0.7, tipX, midY + tailH * 0.55 + wag - ripple);
    ctx.bezierCurveTo(tipX - tailLen * 0.15, midY + tailH * 0.9 + wag - ripple, baseX - tailLen * 0.45, midY + tailH * 1.15 + wag, baseX + 2, baseBot.y);
  }
  ctx.closePath();
  ctx.fill();

  if (!silhouette) {
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = Math.max(0.7, len * 0.008);
    for (let r = -2; r <= 2; r += 1) {
      ctx.beginPath();
      ctx.moveTo(baseX - 1, midY + r * 1.2);
      ctx.lineTo(tipX + tailLen * 0.15, midY + r * tailH * 0.36 + wag * 0.85);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawBackFins(ctx, upper, lower, len, phase, art, finColor, silhouette) {
  const fins = art.fins ?? {};
  ctx.save();
  ctx.fillStyle = finColor;

  if (fins.ribbon) {
    // Continuous dorsal & anal ribbon for Gloom Eel.
    ctx.beginPath();
    const start = pointOnEdge(upper, 0.72);
    ctx.moveTo(start.x, start.y);
    for (let u = 0.7; u >= 0; u -= 0.07) {
      const p = pointOnEdge(upper, u);
      ctx.lineTo(p.x, p.y - len * 0.032);
    }
    const tailTip = pointOnEdge(upper, 0);
    ctx.lineTo(tailTip.x - len * 0.06, tailTip.sy);
    for (let u = 0; u <= 0.6; u += 0.07) {
      const p = pointOnEdge(lower, u);
      ctx.lineTo(p.x, p.y + len * 0.028);
    }
    ctx.lineTo(pointOnEdge(lower, 0.6).x, pointOnEdge(lower, 0.6).y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (fins.dorsal) {
    for (const [u0, u1, hFrac, spiny] of fins.dorsal) {
      const p0 = pointOnEdge(upper, u0);
      const p1 = pointOnEdge(upper, u1);
      const pm = pointOnEdge(upper, (u0 + u1) * 0.5);
      const h = len * hFrac;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y + 1);
      if (spiny) {
        const spikes = 6;
        for (let s = 0; s <= spikes; s += 1) {
          const t = s / spikes;
          const u = u1 + (u0 - u1) * t;
          const p = pointOnEdge(upper, u);
          const arch = Math.sin(t * Math.PI) * 0.45 + 0.55;
          ctx.lineTo(p.x - len * 0.025, p.y - h * arch);
          if (s < spikes) {
            const pMid = pointOnEdge(upper, u + (u0 - u1) / (spikes * 2));
            ctx.lineTo(pMid.x - len * 0.018, pMid.y - h * arch * 0.76);
          }
        }
      } else {
        ctx.quadraticCurveTo(p1.x - len * 0.04, p1.y - h * 1.15, pm.x - len * 0.05, pm.y - h);
        ctx.quadraticCurveTo(p0.x - len * 0.05, p0.y - h * 0.72, p0.x, p0.y + 1);
      }
      ctx.lineTo(p0.x, p0.y + 1);
      ctx.closePath();
      ctx.fill();

      if (!silhouette) {
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = Math.max(0.6, len * 0.007);
        for (let r = 1; r <= 4; r += 1) {
          const p = pointOnEdge(upper, u0 + (u1 - u0) * (r / 5));
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - len * 0.035, p.y - h * 0.78);
          ctx.stroke();
        }
      }
    }
  }

  if (fins.adipose) {
    const p = pointOnEdge(upper, fins.adipose);
    const r = len * 0.042;
    ctx.beginPath();
    ctx.moveTo(p.x + r, p.y + 1);
    ctx.quadraticCurveTo(p.x - r * 0.2, p.y - r * 1.15, p.x - r * 1.2, p.y + 1);
    ctx.closePath();
    ctx.fill();
  }

  if (fins.anal) {
    for (const [u0, u1, hFrac] of fins.anal) {
      const p0 = pointOnEdge(lower, u0);
      const p1 = pointOnEdge(lower, u1);
      const h = len * hFrac;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y - 1);
      ctx.quadraticCurveTo((p0.x + p1.x) * 0.5 - len * 0.04, p1.y + h * 1.15, p0.x - len * 0.03, p0.y + h * 0.55);
      ctx.lineTo(p0.x, p0.y - 1);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (fins.pelvic) {
    const p = pointOnEdge(lower, fins.pelvic);
    const h = len * 0.11;
    ctx.beginPath();
    ctx.moveTo(p.x + len * 0.03, p.y - 1);
    ctx.quadraticCurveTo(p.x - len * 0.03, p.y + h * 1.15, p.x - len * 0.1, p.y + h * 0.68);
    ctx.lineTo(p.x - len * 0.02, p.y - 1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawPattern(ctx, upper, lower, len, phase, art) {
  const c = art.colors;
  const p = art.pattern;
  ctx.save();
  if (p === 'stripes') {
    const count = art.stripes ?? 6;
    ctx.fillStyle = c.pattern;
    ctx.globalAlpha = 0.62;
    for (let i = 0; i < count; i += 1) {
      const u = 0.18 + (i / (count - 1)) * 0.58;
      const top = pointOnEdge(upper, u);
      const bot = pointOnEdge(lower, u);
      const w = len * 0.034;
      ctx.beginPath();
      ctx.moveTo(top.x - w, top.y - 2);
      ctx.lineTo(top.x + w, top.y - 2);
      ctx.lineTo(top.x + w * 0.35, top.sy + (bot.y - top.sy) * 0.45);
      ctx.lineTo(top.x - w * 0.65, top.sy + (bot.y - top.sy) * 0.35);
      ctx.closePath();
      ctx.fill();
    }
  } else if (p === 'spots') {
    // Freckled Trout: rose lateral band + crisp black freckles.
    if (c.band) {
      ctx.strokeStyle = c.band;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = len * art.depth * 0.32;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 3; i < upper.length - 4; i += 1) {
        const pt = upper[i];
        if (i === 3) ctx.moveTo(pt.x, pt.sy);
        else ctx.lineTo(pt.x, pt.sy);
      }
      ctx.stroke();
    }
    ctx.fillStyle = c.pattern;
    ctx.globalAlpha = 0.72;
    for (let i = 0; i < 40; i += 1) {
      const u = 0.08 + hash01(i * 19 + 3) * 0.76;
      const pt = pointOnEdge(upper, u);
      const frac = hash01(i * 19 + 7);
      // Scatter organic trout freckles across the dorsal back and upper flank.
      const y = pt.y + (pt.sy - pt.y) * (0.14 + frac * 0.92);
      ctx.beginPath();
      ctx.arc(pt.x, y, Math.max(0.9, len * (0.0075 + hash01(i * 19 + 11) * 0.0065)), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'bars') {
    // Marsh Pike: pale cream oval bean-spots in rows along olive sides.
    ctx.fillStyle = c.pattern;
    ctx.globalAlpha = 0.56;
    for (let i = 0; i < 24; i += 1) {
      const u = 0.1 + ((i * 29) % 68) / 100;
      const pt = pointOnEdge(upper, u);
      const row = (i % 3) - 1;
      const y = pt.sy + row * pt.top * 0.42;
      ctx.beginPath();
      ctx.ellipse(pt.x, y, len * 0.022, len * 0.009, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'streak') {
    ctx.strokeStyle = c.pattern;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = Math.max(1.5, len * 0.032);
    ctx.beginPath();
    for (let i = 2; i < upper.length - 3; i += 1) {
      const pt = upper[i];
      if (i === 2) ctx.moveTo(pt.x, pt.sy - pt.top * 0.15);
      else ctx.lineTo(pt.x, pt.sy - pt.top * 0.15);
    }
    ctx.stroke();
  } else if (p === 'scales' || p === 'bigscales') {
    const step = p === 'bigscales' ? 0.075 : 0.055;
    const rad = len * (p === 'bigscales' ? 0.036 : 0.024);
    ctx.strokeStyle = c.pattern;
    ctx.globalAlpha = p === 'bigscales' ? 0.45 : 0.28;
    ctx.lineWidth = Math.max(0.7, len * 0.007);
    for (let row = -2; row <= 2; row += 1) {
      for (let u = 0.12; u < 0.78; u += step) {
        const pt = pointOnEdge(upper, u + (row % 2 ? step * 0.5 : 0));
        const y = pt.sy + row * rad * 1.05;
        ctx.beginPath();
        ctx.arc(pt.x, y, rad, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
      }
    }
  } else if (p === 'mottled') {
    ctx.fillStyle = c.pattern;
    ctx.globalAlpha = 0.32;
    for (let i = 0; i < 16; i += 1) {
      const u = 0.12 + ((i * 41) % 70) / 100;
      const pt = pointOnEdge(upper, u);
      const y = pt.sy + (((i * 23) % 100) / 100 - 0.5) * pt.top * 1.1;
      ctx.beginPath();
      ctx.ellipse(pt.x, y, len * 0.045, len * 0.024, (i % 5) * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'plates') {
    // Sturgeon bony scutes along dorsal ridge and lateral line.
    ctx.fillStyle = c.pattern;
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 9; i += 1) {
      const u = 0.16 + i * 0.072;
      const pt = pointOnEdge(upper, u);
      const s = len * 0.022;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.sy - s * 0.6);
      ctx.lineTo(pt.x + s, pt.sy);
      ctx.lineTo(pt.x, pt.sy + s * 0.6);
      ctx.lineTo(pt.x - s, pt.sy);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(pt.x - s * 0.7, pt.y + s * 0.5);
      ctx.lineTo(pt.x, pt.y - s * 0.2);
      ctx.lineTo(pt.x + s * 0.7, pt.y + s * 0.5);
      ctx.closePath();
      ctx.fill();
    }
  } else if (p === 'koi') {
    // Lantern Koi: vivid vermilion & molten gold calico patches.
    const patches = [
      [0.74, -0.22, 0.11, 0.1, c.pattern],
      [0.54, -0.1, 0.14, 0.12, c.pattern],
      [0.34, -0.18, 0.1, 0.08, c.accent],
      [0.62, 0.08, 0.08, 0.07, c.accent],
      [0.2, -0.05, 0.09, 0.07, c.pattern],
      [0.84, -0.16, 0.06, 0.055, c.pattern],
    ];
    for (const [u, yOff, rx, ry, col] of patches) {
      const pt = pointOnEdge(upper, u);
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.sy + len * yOff * 0.6, len * rx, len * ry, -0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p === 'shine' || p === 'velvet') {
    ctx.fillStyle = p === 'shine' ? 'rgba(255,255,255,0.28)' : 'rgba(20,30,10,0.18)';
    ctx.beginPath();
    const a = pointOnEdge(upper, 0.2);
    const b = pointOnEdge(upper, 0.76);
    ctx.ellipse((a.x + b.x) * 0.5, a.sy - len * art.depth * 0.14, len * 0.3, len * art.depth * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Paint a fish centered at (x, y), length `len` pixels, facing `dir` (+1 right, -1 left),
 * rotated by `angle` radians. Options:
 *   phase: swim phase (radians)
 *   silhouette: CSS color string to draw as a flat silhouette (shadows or journal mystery)
 *   tintColor: [r, g, b] water color to blend toward
 *   tintAmount: 0..1 how strongly submerged/tinted the fish appears
 *   alpha: overall opacity
 */
export function drawFish(ctx, species, x, y, len, options = {}) {
  const {
    dir = 1,
    angle = 0,
    phase = 0,
    silhouette = null,
    tintColor = null,
    tintAmount = 0,
    alpha = 1,
  } = options;
  const art = species.art;
  const { upper, lower } = buildBodyPoints(len, phase, art);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (dir < 0) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;

  // Legendary Lantern Koi emits a warm lantern aura even underwater.
  if (art.glow && !silhouette) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(0, 0, len * 0.1, 0, 0, len * 0.9);
    halo.addColorStop(0, 'rgba(255, 200, 90, 0.45)');
    halo.addColorStop(0.5, 'rgba(255, 140, 40, 0.16)');
    halo.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, len * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const blend = (hex, extraAlpha = 1) => {
    if (silhouette) return silhouette;
    const base = rgb(hex);
    const mixed = tintColor && tintAmount > 0 ? mixRgb(base, tintColor, tintAmount) : base;
    return css(mixed, extraAlpha);
  };

  // Back fins & tail behind the body.
  const finColor = silhouette ? silhouette : blend(art.colors.fin, 0.84);
  drawTail(ctx, upper, lower, len, phase, art, finColor, Boolean(silhouette));
  drawBackFins(ctx, upper, lower, len, phase, art, finColor, Boolean(silhouette));

  // Main body fill.
  traceBody(ctx, upper, lower);
  if (silhouette) {
    ctx.fillStyle = silhouette;
    ctx.fill();
    ctx.restore();
    return;
  }

  const bodyHalfH = len * art.depth * 0.6;
  const bodyGrad = ctx.createLinearGradient(0, -bodyHalfH, 0, bodyHalfH);
  bodyGrad.addColorStop(0, blend(art.colors.back));
  bodyGrad.addColorStop(0.48, blend(art.colors.side));
  bodyGrad.addColorStop(1, blend(art.colors.belly));
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Clip patterns and highlight inside the body silhouette.
  ctx.save();
  traceBody(ctx, upper, lower);
  ctx.clip();
  drawPattern(ctx, upper, lower, len, phase, art);
  // Soft top specular ridge so the fish reads as round and wet.
  const sheen = ctx.createLinearGradient(0, -bodyHalfH, 0, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(0.55, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-len * 0.6, -bodyHalfH, len * 1.2, bodyHalfH);
  // Subtle lower rim shadow.
  const under = ctx.createLinearGradient(0, bodyHalfH * 0.2, 0, bodyHalfH);
  under.addColorStop(0, 'rgba(0,0,0,0)');
  under.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = under;
  ctx.fillRect(-len * 0.6, 0, len * 1.2, bodyHalfH);
  ctx.restore();

  // Crisp subtle outline so fish pop cleanly even when shrunk.
  traceBody(ctx, upper, lower);
  ctx.strokeStyle = blend(art.colors.back, 0.55);
  ctx.lineWidth = Math.max(0.8, len * 0.011);
  ctx.stroke();

  // Gill plate curve.
  const gill = pointOnEdge(upper, (art.eyeU ?? 0.86) - 0.11);
  ctx.strokeStyle = 'rgba(15,15,18,0.34)';
  ctx.lineWidth = Math.max(0.9, len * 0.012);
  ctx.beginPath();
  ctx.arc(gill.x + len * 0.03, gill.sy + gill.bot * 0.08, Math.max(2, (gill.top + gill.bot) * 0.36), Math.PI * 0.68, Math.PI * 1.32);
  ctx.stroke();

  // Pectoral fin overlapping the side.
  if (art.fins?.pectoral) {
    const pec = pointOnEdge(lower, (art.eyeU ?? 0.86) - 0.14);
    const pLen = len * art.fins.pectoral;
    const flutter = Math.sin(phase * 1.6) * 0.16;
    ctx.save();
    ctx.translate(pec.x, pec.sy + pec.bot * 0.34);
    ctx.rotate(0.45 + flutter);
    ctx.fillStyle = blend(art.colors.fin, 0.8);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-pLen * 0.55, pLen * 0.42, -pLen, pLen * 0.18);
    ctx.quadraticCurveTo(-pLen * 0.45, -pLen * 0.22, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  // Mouth & barbels (whiskers for catfish, carp, koi, sturgeon, tench).
  const nose = upper[upper.length - 1];
  ctx.strokeStyle = 'rgba(20,14,10,0.55)';
  ctx.lineWidth = Math.max(0.9, len * 0.012);
  ctx.beginPath();
  if (art.mouth === 'long') {
    ctx.moveTo(nose.x - len * 0.005, nose.sy + len * 0.008);
    ctx.lineTo(nose.x - len * 0.15, nose.sy + len * 0.025);
  } else if (art.mouth === 'under') {
    ctx.moveTo(nose.x - len * 0.08, nose.sy + nose.bot * 0.8 + len * 0.02);
    ctx.lineTo(nose.x - len * 0.14, nose.sy + nose.bot * 0.8 + len * 0.015);
  } else {
    ctx.moveTo(nose.x - len * 0.005, nose.sy + len * 0.012);
    ctx.lineTo(nose.x - len * 0.055, nose.sy + len * 0.025);
  }
  ctx.stroke();

  if (art.barbels) {
    const count = art.barbels;
    ctx.strokeStyle = blend(art.colors.back, 0.85);
    ctx.lineWidth = Math.max(0.8, len * 0.01);
    for (let b = 0; b < count; b += 1) {
      const side = b % 2 === 0 ? 1 : -1;
      const length = len * (count >= 6 ? 0.14 - Math.floor(b / 2) * 0.03 : 0.065);
      const bx = nose.x - len * (art.mouth === 'under' ? 0.06 + b * 0.01 : 0.025);
      const by = nose.sy + len * 0.018;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + length * 0.35, by + length * (0.65 + side * 0.2), bx - length * 0.25, by + length * 1.05);
      ctx.stroke();
    }
  }

  // Eye with iris, pupil and bright catchlight.
  const eyePt = pointOnEdge(upper, art.eyeU ?? 0.86);
  const eyeR = Math.max(1.8, len * (art.eye ?? 0.045));
  const eyeY = eyePt.sy - eyePt.top * 0.22;
  ctx.fillStyle = blend(art.colors.eye);
  ctx.beginPath();
  ctx.arc(eyePt.x, eyeY, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0e1014';
  ctx.beginPath();
  ctx.arc(eyePt.x + eyeR * 0.16, eyeY, eyeR * 0.56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath();
  ctx.arc(eyePt.x + eyeR * 0.3, eyeY - eyeR * 0.28, eyeR * 0.26, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
