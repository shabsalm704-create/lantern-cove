// The float (bobber) and the bait/lure dangling beneath it: bobs with the surface swell,
// twitches on a nibble, plunges on a real bite, and emits a subtle warm bead glow at night
// so the player can always read it against dark water.
import { clamp } from './rng.js';

/** Draw the bobber at (x, y); `submerge` 0..1 pushes it below the waterline; `bite` highlights it. */
export function drawBobber(ctx, x, y, sky, t, options = {}) {
  const { submerge = 0, tilt = 0, bite = false, bait = null, hookY = null } = options;

  // Underwater leader + bait/lure beneath the bobber.
  if (hookY !== null && bait) {
    ctx.save();
    ctx.strokeStyle = 'rgba(235, 240, 232, 0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    const sway = Math.sin(t * 2.4) * 5;
    ctx.quadraticCurveTo(x + sway, (y + hookY) * 0.5, x + sway * 0.6, hookY);
    ctx.stroke();

    const bx = x + sway * 0.6;
    const by = hookY;
    // Glow bead for the deep jig or gentle glint for spinner.
    if (bait.id === 'jig') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(bx, by, 1, bx, by, 18);
      glow.addColorStop(0, 'rgba(110, 245, 220, 0.65)');
      glow.addColorStop(1, 'rgba(110, 245, 220, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bx, by, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = bait.color;
    ctx.beginPath();
    if (bait.id === 'spinner') {
      ctx.ellipse(bx, by, 7, 3.2, Math.sin(t * 9) * 0.4, 0, Math.PI * 2);
    } else if (bait.id === 'worm') {
      ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
      ctx.arc(bx - 3, by + 3, 2.8, 0, Math.PI * 2);
    } else {
      ctx.ellipse(bx, by, 4.5, 3.2, 0, 0, Math.PI * 2);
    }
    ctx.fill();
    // Tiny steel hook curve.
    ctx.strokeStyle = 'rgba(220, 230, 238, 0.8)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bx, by + 3.5, 3.2, 0, Math.PI * 0.9);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  // Night-time luminescent tip so the float stays crisp in moonlit water.
  if (sky.night > 0.2 || bite) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = bite ? 28 : 16;
    const halo = ctx.createRadialGradient(0, -4, 1, 0, -4, r);
    halo.addColorStop(0, bite ? 'rgba(255, 220, 110, 0.72)' : `rgba(255, 195, 110, ${(0.35 * sky.night).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(255, 195, 110, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -4, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Antenna stem.
  ctx.strokeStyle = '#f6eed8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(0, 10);
  ctx.stroke();

  // Upper crimson cap & lower cream belly of the float.
  ctx.globalAlpha = clamp(1 - submerge * 0.35, 0.45, 1);
  ctx.fillStyle = bite ? '#ff593b' : '#d84534';
  ctx.beginPath();
  ctx.arc(0, -2, 6.2, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f6ecd4';
  ctx.beginPath();
  ctx.arc(0, -2, 6.2, 0, Math.PI);
  ctx.closePath();
  ctx.fill();

  // Specular highlight & crisp outline.
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(-2, -4.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(28, 16, 10, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, -2, 6.2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}
