// Boot and main loop of Lantern Cove: wires input, audio, fixed-timestep simulation,
// modal/HUD click routing, keyboard shortcuts, and deterministic ?shot=<name>&seed=<n> frames.
import { STEP } from './config.js';
import { createRng } from './rng.js';
import { createView } from './view.js';
import { createInput } from './input.js';
import { sfx, startAudio, toggleMute } from './audio.js';
import { createGame, payBoatDebt, rowToSpot, showToast, startNewVoyage, startNextDay, updateGame } from './fishing.js';
import { handleShopClick } from './shop.js';
import { renderScene } from './scene.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');
const view = createView(canvas);
const game = createGame(createRng(seed));

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function closeCatchCard() {
  const caught = game.lastCatch;
  if (caught?.species?.legendary) {
    game.winReason = 'koi';
    game.screen = 'win';
    sfx.win();
    announce('Victory! You landed the legendary Lantern Koi.');
    return;
  }
  game.screen = 'play';
  sfx.click();
}

let returnScreen = 'play';

function togglePanel(panel) {
  if (game.screen === panel) {
    game.screen = returnScreen;
    sfx.click();
    return;
  }
  if (game.screen === 'play' || game.screen === 'report') {
    if (game.screen === 'play' && (game.cast.mode === 'fighting' || game.cast.mode === 'landing')) return;
    returnScreen = game.screen;
    game.screen = panel;
    sfx.click();
  }
}

function hitTest(hitboxes, pt) {
  for (let i = hitboxes.length - 1; i >= 0; i -= 1) {
    const h = hitboxes[i];
    if (pt.x >= h.x && pt.x <= h.x + h.w && pt.y >= h.y && pt.y <= h.y + h.h) return h.id;
  }
  return null;
}

function dispatchAction(actionId) {
  if (actionId === 'title:start' || actionId === 'end:restart') {
    startNewVoyage(game);
    sfx.click();
    announce('Day 1 at Reed Shallows. Hold click or Space to cast.');
    return;
  }
  if (actionId === 'catch:close') {
    closeCatchCard();
    return;
  }
  if (actionId === 'panel:close') {
    game.screen = returnScreen;
    sfx.click();
    return;
  }
  if (actionId === 'open:shop') {
    togglePanel('shop');
    return;
  }
  if (actionId === 'open:journal') {
    togglePanel('journal');
    return;
  }
  if (actionId === 'toggle:mute') {
    const m = toggleMute();
    showToast(game, m ? 'Sound muted [M]' : 'Sound on [M]', 1.6);
    return;
  }
  if (actionId === 'end:day') {
    if (game.screen === 'play' && game.cast.mode !== 'fighting' && game.cast.mode !== 'landing') {
      game.screen = 'report';
      sfx.dayEnd();
    }
    return;
  }
  if (actionId === 'report:next') {
    startNextDay(game);
    sfx.click();
    return;
  }
  if (actionId === 'shop:paydebt') {
    if (payBoatDebt(game)) {
      announce("Victory! Grandmother's boat debt is paid in full.");
    } else {
      sfx.click();
    }
    return;
  }
  if (actionId.startsWith('spot:')) {
    const idx = Number.parseInt(actionId.slice(5), 10);
    if (game.screen === 'shop' || game.screen === 'journal') game.screen = 'play';
    if (game.screen === 'play') rowToSpot(game, idx);
    return;
  }
  if (actionId.startsWith('shop:')) {
    const [, kind, id] = actionId.split(':');
    handleShopClick(game, kind, id);
  }
}

function handleInputs(input, hitboxes) {
  let uiConsumed = false;

  // Clicks on UI hitboxes take priority over casting.
  for (const pt of input.clicks) {
    const hit = hitTest(hitboxes, pt);
    if (hit) {
      dispatchAction(hit);
      uiConsumed = true;
    } else if (game.screen === 'title') {
      dispatchAction('title:start');
      uiConsumed = true;
    } else if (game.screen === 'catch') {
      closeCatchCard();
      uiConsumed = true;
    }
  }

  // Keyboard shortcuts.
  for (const code of input.keys) {
    if (code === 'KeyM') {
      dispatchAction('toggle:mute');
    } else if (code === 'KeyS') {
      if (game.screen === 'play' || game.screen === 'shop' || game.screen === 'report') togglePanel('shop');
    } else if (code === 'KeyJ') {
      if (game.screen === 'play' || game.screen === 'journal' || game.screen === 'report') togglePanel('journal');
    } else if (code === 'Escape') {
      if (game.screen === 'shop' || game.screen === 'journal') {
        game.screen = returnScreen;
        sfx.click();
      } else if (game.screen === 'catch') {
        closeCatchCard();
      }
    } else if (code === 'Digit1' && game.screen === 'play') {
      rowToSpot(game, 0);
    } else if (code === 'Digit2' && game.screen === 'play') {
      rowToSpot(game, 1);
    } else if (code === 'Digit3' && game.screen === 'play') {
      rowToSpot(game, 2);
    } else if (code === 'Enter') {
      if (game.screen === 'title' || game.screen === 'win' || game.screen === 'lose') dispatchAction('title:start');
      else if (game.screen === 'catch') closeCatchCard();
      else if (game.screen === 'report') startNextDay(game);
    }
  }

  // Space confirms on non-play screens.
  if (input.pressed && !uiConsumed && game.screen !== 'play') {
    if (game.screen === 'title' || game.screen === 'win' || game.screen === 'lose') dispatchAction('title:start');
    else if (game.screen === 'catch') closeCatchCard();
    else if (game.screen === 'report') startNextDay(game);
    uiConsumed = true;
  }

  return uiConsumed;
}

function runShot(name) {
  stageShot(name, game);
  const paintOnce = () => renderScene(ctx, view, game);
  window.addEventListener('resize', paintOnce);
  paintOnce();
  let painted = 0;
  function paint() {
    paintOnce();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, view);
  input.onFirstGesture = () => startAudio();

  let hitboxes = renderScene(ctx, view, game);
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const uiConsumed = handleInputs(input, hitboxes);
    const simInput = uiConsumed
      ? { x: input.x, y: input.y, held: false, pressed: false, released: false, clicks: [], keys: [] }
      : input;

    while (accumulator >= STEP) {
      updateGame(game, STEP, simInput);
      // Clear edge flags after the first simulation tick of the frame.
      simInput.pressed = false;
      simInput.released = false;
      accumulator -= STEP;
    }

    hitboxes = renderScene(ctx, view, game);
    input.endFrame();
  }

  announce('Lantern Cove. Click or press Space to cast off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
