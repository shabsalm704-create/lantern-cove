// Visual juice: water splash droplets, underwater bubbles, foam sprays, night fireflies,
// golden-hour motes, and crisp world-space callouts ("!", "+58g", "SNAP!", "SLACK!").
import { COLORS, FONT_UI, HUD_H, SURFACE_Y, VIEW } from './config.js';
import { hash01, clamp } from './rng.js';

export function createParticles() {
  return { drops: [], bubbles: [], popups: [] };
}

/** Burst of water droplets arcing up from (x, y) and falling back under gravity. */
export function spawnSplash(particles, x, y, strength = 0.6, rng = Math.random) {
  const count = Math.round(10 + strength * 24);
  for (let i = 0; i < count; i += 1) {
    const spread = (rng() - 0.5) * 2;
    const speed = 70 + rng() * (130 + strength * 190);
    const angle = -Math.PI * 0.5 + spread * 0.92;
    particles.drops.push({
      x: x + (rng() - 0.5) * (8 + strength * 20),
      y: y - rng() * 4,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 1.8 + rng() * (2.2 + strength * 2.4),
      age: 0,
      life: 0.45 + rng() * 0.45,
      foam: rng() < 0.35,
    });
  }
}

/** Underwater bubbles rising from a hooked fish or sinking lure. */
export function spawnBubbles(particles, x, y, count = 4, rng = Math.random) {
  for (let i = 0; i < count; i += 1) {
    particles.bubbles.push({
      x: x + (rng() - 0.5) * 24,
      y: y + (rng() - 0.5) * 14,
      vy: -(24 + rng() * 42),
      r: 1.6 + rng() * 3.2,
      wobble: rng() * Math.PI * 2,
      age: 0,
      life: 0.9 + rng() * 1.1,
    });
  }
}

/** Floating world-space text badge ("!", "+58g", "SNAP!", "TOO EARLY"). */
export function spawnPopup(particles, x, y, text, color = COLORS.gold, size = 22, life = 1.25) {
  particles.popups.push({ x, y, text, color, size, age: 0, life });
}

export function updateParticles(particles, dt) {
  for (let i = particles.drops.length - 1; i >= 0; i -= 1) {
    const p = particles.drops[i];
    p.age += dt;
    p.vy += 460 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.age >= p.life || p.y > SURFACE_Y + 26) particles.drops.splice(i, 1);
  }
  for (let i = particles.bubbles.length - 1; i >= 0; i -= 1) {
    const b = particles.bubbles[i];
    b.age += dt;
    b.y += b.vy * dt;
    b.x += Math.sin(b.age * 5 + b.wobble) * 14 * dt;
    if (b.age >= b.life || b.y < SURFACE_Y + 4) particles.bubbles.splice(i, 1);
  }
  for (let i = particles.popups.length - 1; i >= 0; i -= 1) {
    const f = particles.popups[i];
    f.age += dt;
    f.y -= 28 * dt;
    if (f.age >= f.life) particles.popups.splice(i, 1);
  }
}

/** Underwater bubbles drawn before the surface line. */
export function drawBubbles(ctx, particles) {
  ctx.save();
  for (const b of particles.bubbles) {
    const alpha = clamp(1 - b.age / b.life, 0, 1) * 0.55;
    ctx.strokeStyle = `rgba(225, 248, 255, ${alpha.toFixed(3)})`;
    ctx.fillStyle = `rgba(225, 248, 255, ${(alpha * 0.25).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Above-water splash droplets and ambient fireflies / golden motes. */
export function drawParticles(ctx, particles, sky, t) {
  // Splash droplets.
  ctx.save();
  for (const p of particles.drops) {
    const k = clamp(1 - p.age / p.life, 0, 1);
    ctx.fillStyle = p.foam
      ? `rgba(255, 252, 242, ${(k * 0.92).toFixed(3)})`
      : `rgba(218, 242, 252, ${(k * 0.82).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (0.55 + k * 0.45), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Fireflies at dusk/night, drifting warmly above the reeds and water.
  const fireflyVis = clamp((sky.night - 0.12) * 1.4, 0, 1);
  if (fireflyVis > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i += 1) {
      const bx = hash01(i * 11 + 3) * VIEW.width;
      const by = HUD_H + 80 + hash01(i * 11 + 5) * (SURFACE_Y - HUD_H - 95);
      const x = bx + Math.sin(t * (0.5 + hash01(i) * 0.7) + i) * 36;
      const y = by + Math.cos(t * (0.6 + hash01(i + 2) * 0.6) + i * 2) * 16;
      const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * (1.8 + hash01(i + 9) * 2.4) + i * 3), 2);
      const a = fireflyVis * pulse;
      const r = 8 + hash01(i + 7) * 6;
      const g = ctx.createRadialGradient(x, y, 0.5, x, y, r);
      g.addColorStop(0, `rgba(255, 236, 130, ${(a * 0.9).toFixed(3)})`);
      g.addColorStop(0.4, `rgba(245, 198, 72, ${(a * 0.35).toFixed(3)})`);
      g.addColorStop(1, 'rgba(245, 198, 72, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (sky.warmth > 0.25) {
    // Golden-hour drifting pollen / sun motes.
    ctx.save();
    for (let i = 0; i < 18; i += 1) {
      const x = ((hash01(i * 17 + 1) * VIEW.width + t * 8) % VIEW.width);
      const y = HUD_H + 50 + hash01(i * 17 + 2) * (SURFACE_Y - HUD_H - 60) + Math.sin(t + i) * 6;
      const a = (sky.warmth - 0.25) * 0.55 * (0.5 + 0.5 * Math.sin(t * 2 + i));
      ctx.fillStyle = `rgba(255, 232, 170, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/** Floating popups drawn above everything in the world. */
export function drawPopups(ctx, particles) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of particles.popups) {
    const k = clamp(1 - f.age / f.life, 0, 1);
    const scale = f.age < 0.14 ? 0.65 + (f.age / 0.14) * 0.45 : 1;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = clamp(k * 1.8, 0, 1);
    ctx.font = `800 ${f.size}px ${FONT_UI}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(14, 16, 26, 0.85)';
    ctx.strokeText(f.text, 0, 0);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}
