// VOID COURIER — bootstrap: canvas setup, fixed-step loop, screen flow, and
// the ?shot= staging mode that renders real scenes for screenshots/.

import { FIELD, STEP } from './config.js';
import { createWorld, startGame, update, stepScripted } from './world.js';
import { render } from './render.js';
import { createInput, wasPressed, clearPressed } from './input.js';
import { sfx, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed')) || (Date.now() % 2147483647);

const world = createWorld(shot ? seed : Date.now() % 2147483647);
const input = createInput(canvas);

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
}
window.addEventListener('resize', resize);
resize();

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function startFromTitle() {
  sfx.unlock();
  startGame(world);
  sfx.start();
  announce(`Wave 1. Score 0. Hull ${world.lives}.`);
  clearPressed(input);
}

// ---- screenshot staging: real renders of the game's own code ----
// ?shot=start shows the title screen. ?shot=play starts a game and runs six
// scripted seconds of it (ship flies, fires, pods and rocks in play) before
// the first painted frame. ?shot=end stages a finished run's game-over
// screen. All three use the seeded RNG, so the pictures are reproducible.
function stageShot() {
  if (shot === 'play') {
    // A lively mid-wave scene, built from the game's own entities and then
    // run forward a short while so bullets fly and particles drift.
    startGame(world);
    const rng = world.rng;
    const rockVerts = () => Array.from({ length: 9 }, () => 0.72 + rng() * 0.43);
    const stageRock = (size, x, y, vx, vy, radius, points) => {
      world.rocks.push({ size, x, y, vx, vy, radius, points, angle: rng() * 6.28, spin: 0.8, verts: rockVerts() });
    };
    world.rocks = [];
    world.pods = [];
    world.darts = [];
    world.bullets = [];
    stageRock('big', 430, 250, 24, 18, 52, 40);
    stageRock('medium', 770, 215, -20, 26, 30, 20);
    stageRock('medium', 920, 430, -30, -14, 30, 20);
    stageRock('small', 520, 540, 40, -22, 16, 10);
    stageRock('small', 830, 580, -36, -18, 16, 10);
    world.pods.push(
      { x: 700, y: 330, vx: 10, vy: -8, radius: 15, phase: 0.5 },
      { x: 560, y: 300, vx: -8, vy: 10, radius: 15, phase: 2.1 },
      { x: 890, y: 300, vx: 6, vy: 12, radius: 15, phase: 4.0 },
    );
    world.darts.push({ x: 1010, y: 170, vx: -40, vy: 30, angle: 2.6, radius: 14, fireTimer: 1.4 });
    world.powerups.push({ x: 470, y: 170, vx: 8, vy: 6, kind: 'shield', radius: 14, life: 9 });
    world.score = 480;
    world.wave = 2;
    world.combo = 4;
    world.comboTimer = 3.2;
    world.multiplier = 2;
    world.ship.x = 620;
    world.ship.y = 440;
    world.ship.vx = 90;
    world.ship.vy = -50;
    world.ship.invuln = 0;
    input.mouseSeen = true;
    input.mouseX = 770;
    input.mouseY = 215;
    const scripted = { ...input, fire: true };
    stepScripted(world, scripted, 90);
    // Banner set after the run so it is still on screen for the shot.
    world.banner = 'WAVE 2';
    world.bannerTimer = 1.2;
    input.fire = true;
  } else if (shot === 'end') {
    startGame(world);
    stepScripted(world, { ...input, fire: false }, 240);
    world.score = 2840;
    world.wave = 4;
    world.stats = { pods: 23, rocks: 41, darts: 3, shots: 210 };
    world.best = 2840;
    world.isNewBest = true;
    world.lives = 0;
    world.ship = null; // The wreck is gone on the game-over screen.
    world.state = 'gameover';
  }
}

if (shot) {
  stageShot();
  render(ctx, world);
} else {
  // ---- live game loop ----
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    // Screen flow on edge-triggered keys / clicks.
    if (world.state === 'title') {
      if (wasPressed(input, 'Enter') || wasPressed(input, 'Space') || wasPressed(input, 'Pointer')) {
        startFromTitle();
      }
    } else if (world.state === 'playing') {
      if (wasPressed(input, 'KeyP') || wasPressed(input, 'Escape')) {
        world.state = 'paused';
        announce('Paused.');
        clearPressed(input);
      }
    } else if (world.state === 'paused') {
      if (wasPressed(input, 'KeyP') || wasPressed(input, 'Escape') || wasPressed(input, 'Enter')) {
        world.state = 'playing';
        announce('Resumed.');
        clearPressed(input);
      }
    } else if (world.state === 'gameover') {
      if (wasPressed(input, 'Enter') || wasPressed(input, 'Space') || wasPressed(input, 'Pointer')) {
        startFromTitle();
      }
    }
    if (wasPressed(input, 'KeyM')) {
      const m = toggleMute();
      announce(m ? 'Sound muted.' : 'Sound on.');
    }
    if (world.state === 'playing') {
      acc += elapsed;
      while (acc >= STEP) {
        update(world, input, STEP);
        acc -= STEP;
        if (world.state !== 'playing') break;
      }
    }
    render(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
