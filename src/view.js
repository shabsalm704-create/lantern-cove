// Fits the 1280x720 stage to the window (letterboxed, sharp on high-DPI screens) and converts
// window coordinates back to stage coordinates for the mouse.
import { VIEW } from './config.js';

export function createView(canvas, onResize = null) {
  const view = { scale: 1, x: 0, y: 0, ratio: 1 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    view.ratio = ratio;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
    if (onResize) onResize();
  }

  /** Window (CSS pixel) point to stage point. */
  view.toStage = (clientX, clientY) => ({
    x: (clientX * view.ratio - view.x) / view.scale,
    y: (clientY * view.ratio - view.y) / view.scale,
  });

  /** Clear the letterbox and set the transform so drawing happens in stage pixels. */
  view.begin = (ctx) => {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) resize();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#07080d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    ctx.beginPath();
    ctx.rect(0, 0, VIEW.width, VIEW.height);
    ctx.clip();
  };

  /** Restore the transform and clip pushed by view.begin(). */
  view.end = (ctx) => {
    ctx.restore();
  };

  window.addEventListener('resize', resize);
  resize();
  return view;
}
