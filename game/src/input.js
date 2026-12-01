// Keyboard and mouse state, translated into the game's logical coordinates.
// The canvas is scaled to the window; pointer positions are un-scaled back
// into the 1280x720 field before the game ever sees them.

import { FIELD } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    up: false,
    down: false,
    left: false,
    right: false,
    fire: false,
    mouseX: FIELD.width / 2,
    mouseY: FIELD.height / 2 - 120,
    mouseSeen: false,
    // Edge-triggered actions, consumed by the game once each.
    pressed: new Set(),
  };

  function refresh() {
    state.up = keys.has('ArrowUp') || keys.has('KeyW');
    state.down = keys.has('ArrowDown') || keys.has('KeyS');
    state.left = keys.has('ArrowLeft') || keys.has('KeyA');
    state.right = keys.has('ArrowRight') || keys.has('KeyD');
    state.fire = keys.has('Space') || state.mouseDown === true;
  }

  function toField(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * FIELD.width,
      y: ((clientY - r.top) / r.height) * FIELD.height,
    };
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) state.pressed.add(e.code);
    keys.add(e.code);
    refresh();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    refresh();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    state.mouseDown = false;
    refresh();
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = toField(e.clientX, e.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseSeen = true;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toField(e.clientX, e.clientY);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseSeen = true;
    state.mouseDown = true;
    state.pressed.add('Pointer');
    refresh();
  });
  window.addEventListener('pointerup', () => {
    state.mouseDown = false;
    refresh();
  });

  return state;
}

/** Was `code` pressed since the last check? Consumes it. */
export function wasPressed(state, code) {
  if (state.pressed.has(code)) {
    state.pressed.delete(code);
    return true;
  }
  return false;
}

/** Clear all edge-triggered presses (used when changing screens). */
export function clearPressed(state) {
  state.pressed.clear();
}
