// Mouse and keyboard, gathered by events and read once a frame: where the pointer is on the
// stage, whether the "reel" button (left mouse or Space) is held, and the presses since last frame.

export function createInput(canvas, view) {
  const input = {
    x: 640,
    y: 360,
    held: false, // left mouse or Space is down
    pressed: false, // went down since the last frame
    released: false, // came up since the last frame
    clicks: [], // stage points clicked since the last frame
    keys: [], // key codes pressed since the last frame
    onFirstGesture: null,
  };
  let mouseHeld = false;
  let spaceHeld = false;

  function gesture() {
    if (input.onFirstGesture) {
      const callback = input.onFirstGesture;
      input.onFirstGesture = null;
      callback();
    }
  }

  function syncHeld() {
    const next = mouseHeld || spaceHeld;
    if (next && !input.held) input.pressed = true;
    if (!next && input.held) input.released = true;
    input.held = next;
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = view.toStage(event.clientX, event.clientY);
    input.x = point.x;
    input.y = point.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    gesture();
    const point = view.toStage(event.clientX, event.clientY);
    input.x = point.x;
    input.y = point.y;
    input.clicks.push(point);
    mouseHeld = true;
    syncHeld();
    canvas.setPointerCapture?.(event.pointerId);
  });
  const up = (event) => {
    if (event.button !== 0) return;
    mouseHeld = false;
    syncHeld();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    gesture();
    if (event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) {
        spaceHeld = true;
        syncHeld();
      }
      return;
    }
    if (!event.repeat) input.keys.push(event.code);
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') {
      spaceHeld = false;
      syncHeld();
    }
  });
  window.addEventListener('blur', () => {
    mouseHeld = false;
    spaceHeld = false;
    syncHeld();
  });

  /** Forget this frame's edges once everything has read them. */
  input.endFrame = () => {
    input.pressed = false;
    input.released = false;
    input.clicks.length = 0;
    input.keys.length = 0;
  };

  return input;
}
