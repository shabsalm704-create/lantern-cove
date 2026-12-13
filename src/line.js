// The fishing line from the rod tip to the float or hooked fish: hangs in a natural
// quadratic sag when resting or slack, sweeps behind a cast, and pulls razor-taut with
// high-frequency vibration and a warm-to-red tension glow during a fight.
import { clamp } from './rng.js';
import { css, mixRgb, rgb } from './color.js';

/**
 * Draw the fishing line from (x0, y0) to (x1, y1).
 * `tension` in [0, 1.2]: 0 = loose sag, 1 = redline taut vibration.
 * `snapThreshold` sets where the line turns amber and crimson.
 */
export function drawLine(ctx, x0, y0, x1, y1, lineGear, t, options = {}) {
  const { tension = 0, snapThreshold = 0.85, fighting = false, slack = false } = options;
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const taut = clamp(tension, 0, 1.2);

  // Base color shifts from the equipped line's natural tint toward amber and danger red.
  const baseRgb = rgb(lineGear.color);
  let strokeRgb = baseRgb;
  if (fighting) {
    const warn = clamp((taut - 0.52) / Math.max(0.1, snapThreshold - 0.52), 0, 1);
    const red = clamp((taut - snapThreshold + 0.08) / 0.16, 0, 1);
    strokeRgb = mixRgb(baseRgb, [255, 196, 86], warn);
    strokeRgb = mixRgb(strokeRgb, [245, 76, 62], red);
  }

  ctx.save();
  ctx.lineCap = 'round';

  // Subtle glow behind taut fighting line so it pops unmistakably in motion and screenshots.
  if (fighting && taut > 0.35) {
    ctx.strokeStyle = css(strokeRgb, 0.25 + clamp(taut - 0.5, 0, 0.6) * 0.45);
    ctx.lineWidth = lineGear.width + 3.2;
    traceLine(ctx, x0, y0, x1, y1, dist, taut, fighting, slack, t);
    ctx.stroke();
  }

  ctx.strokeStyle = css(strokeRgb, fighting ? 0.96 : 0.84);
  ctx.lineWidth = lineGear.width + (fighting ? taut * 0.6 : 0);
  traceLine(ctx, x0, y0, x1, y1, dist, taut, fighting, slack, t);
  ctx.stroke();
  ctx.restore();
}

function traceLine(ctx, x0, y0, x1, y1, dist, taut, fighting, slack, t) {
  const midX = (x0 + x1) * 0.5;
  const midY = (y0 + y1) * 0.5;

  if (!fighting || slack) {
    // Natural catenary sag when resting on the float or when line goes slack.
    const sag = clamp(dist * (slack ? 0.16 : 0.085) * (1 - taut * 0.75), 6, 84);
    const sway = Math.sin(t * 1.9) * (slack ? 6 : 2);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(midX + sway, midY + sag, x1, y1);
    return;
  }

  // Under load: nearly straight with subtle downward curve + humming vibration along perpendicular.
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.max(1, dist);
  const nx = -dy / len;
  const ny = dx / len;
  const sag = Math.max(0, (1 - taut) * 14);
  const vibAmp = taut > 0.55 ? (taut - 0.55) * 5.2 : 0;

  ctx.beginPath();
  ctx.moveTo(x0, y0);
  const segs = 14;
  for (let i = 1; i <= segs; i += 1) {
    const f = i / segs;
    const env = Math.sin(f * Math.PI);
    const vib = Math.sin(t * 72 + f * 18) * vibAmp * env;
    const px = x0 + dx * f + nx * vib;
    const py = y0 + dy * f + sag * env + ny * vib;
    ctx.lineTo(px, py);
  }
}
