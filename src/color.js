// Colour maths for the painted scene: hex to RGB, blending, and CSS strings with alpha.

const parsed = new Map();

/** '#rrggbb' to [r, g, b] (cached). */
export function rgb(hex) {
  let value = parsed.get(hex);
  if (!value) {
    const n = Number.parseInt(hex.slice(1), 16);
    value = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    parsed.set(hex, value);
  }
  return value;
}

/** Blend two [r, g, b] colours. */
export function mixRgb(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** [r, g, b] (and alpha) to a CSS colour string. */
export function css(color, alpha = 1) {
  const r = Math.round(color[0]);
  const g = Math.round(color[1]);
  const b = Math.round(color[2]);
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

/** Blend two hex colours straight to CSS. */
export function mixHex(a, b, t, alpha = 1) {
  return css(mixRgb(rgb(a), rgb(b), t), alpha);
}

/** Lighten (amount > 0) toward white or darken (amount < 0) toward black. */
export function shade(color, amount) {
  return amount >= 0 ? mixRgb(color, [255, 255, 255], amount) : mixRgb(color, [0, 0, 0], -amount);
}
