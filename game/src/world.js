// VOID COURIER — the simulation: ship, rocks, pods, darts, waves, scoring.
// Everything here is pure state plus one fixed-step update; rendering lives
// in render.js and never touches these rules.

import {
  FIELD, STEP, SHIP, LIVES, POD, ROCK, DART, POWERUP, WAVE, BEST_KEY,
} from './config.js';
import { makeRng, range, pick, clamp, dist2, angleTo, turnToward } from './random.js';
import { sfx } from './audio.js';

const TAU = Math.PI * 2;

export function createWorld(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 42; i++) {
      stars.push({
        x: rng() * FIELD.width,
        y: rng() * FIELD.height,
        layer,
        size: layer === 0 ? 1 : layer === 1 ? 1.6 : 2.4,
        twinkle: rng() * TAU,
      });
    }
  }
  let best = 0;
  try {
    best = Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    best = 0;
  }
  return {
    rng,
    state: 'title', // title | playing | paused | gameover
    time: 0,
    score: 0,
    best,
    lives: LIVES,
    wave: 0,
    ship: null,
    rocks: [],
    pods: [],
    darts: [],
    bullets: [],
    enemyBullets: [],
    powerups: [],
    particles: [],
    popups: [],
    stars,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    podTimer: 1.2,
    rockSpawnTimer: 0,
    rocksToSpawn: 0,
    dartsToSpawn: 0,
    wavePhase: 'idle', // idle | intro | active | clear
    waveTimer: 0,
    banner: '',
    bannerTimer: 0,
    shake: 0,
    fireTimer: 0,
    stats: { pods: 0, rocks: 0, darts: 0, shots: 0 },
    isNewBest: false,
  };
}

function newShip(world) {
  return {
    x: FIELD.width / 2,
    y: FIELD.height / 2 + 80,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    invuln: 0,
    shield: false,
    rapidTimer: 0,
    magnetTimer: 0,
    thrust: 0,
  };
}

export function startGame(world) {
  world.score = 0;
  world.lives = LIVES;
  world.wave = 0;
  world.rocks = [];
  world.pods = [];
  world.darts = [];
  world.bullets = [];
  world.enemyBullets = [];
  world.powerups = [];
  world.particles = [];
  world.popups = [];
  world.combo = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.podTimer = 1.0;
  world.stats = { pods: 0, rocks: 0, darts: 0, shots: 0 };
  world.isNewBest = false;
  world.ship = newShip(world);
  world.state = 'playing';
  startWave(world, 1);
  sfx.start();
}

function startWave(world, n) {
  world.wave = n;
  world.rocksToSpawn = WAVE.baseRocks + WAVE.rocksPerWave * n;
  world.dartsToSpawn = n >= WAVE.dartStartWave ? WAVE.dartsPerWave + Math.floor((n - WAVE.dartStartWave) / 3) : 0;
  world.wavePhase = 'intro';
  world.waveTimer = 1.2;
  world.banner = `WAVE ${n}`;
  world.bannerTimer = WAVE.bannerTime;
}

function edgePoint(world, margin) {
  const { rng } = world;
  const side = Math.floor(rng() * 4);
  if (side === 0) return { x: range(rng, 0, FIELD.width), y: -margin };
  if (side === 1) return { x: FIELD.width + margin, y: range(rng, 0, FIELD.height) };
  if (side === 2) return { x: range(rng, 0, FIELD.width), y: FIELD.height + margin };
  return { x: -margin, y: range(rng, 0, FIELD.height) };
}

function spawnRock(world, size, x, y) {
  const def = ROCK[size];
  const { rng } = world;
  const a = rng() * TAU;
  const speed = def.speed * range(rng, 0.7, 1.3) * (1 + world.wave * 0.03);
  const verts = [];
  const n = 9;
  for (let i = 0; i < n; i++) verts.push(range(rng, 0.72, 1.15));
  world.rocks.push({
    size, x, y,
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed,
    radius: def.radius,
    points: def.points,
    angle: rng() * TAU,
    spin: range(rng, -ROCK.spin, ROCK.spin),
    verts,
  });
}

function spawnRockAtEdge(world, size) {
  const p = edgePoint(world, 60);
  spawnRock(world, size, p.x, p.y);
}

function spawnPod(world, x, y) {
  const { rng } = world;
  world.pods.push({
    x: x ?? range(rng, 60, FIELD.width - 60),
    y: y ?? range(rng, 90, FIELD.height - 60),
    vx: range(rng, -POD.drift, POD.drift),
    vy: range(rng, -POD.drift, POD.drift),
    radius: POD.radius,
    phase: rng() * TAU,
  });
}

function spawnDart(world) {
  const { rng } = world;
  const p = edgePoint(world, 40);
  world.darts.push({
    x: p.x, y: p.y,
    vx: 0, vy: 0,
    angle: rng() * TAU,
    radius: DART.radius,
    fireTimer: range(rng, 1.2, 2.4),
  });
}

function spawnPowerup(world, x, y) {
  world.powerups.push({
    x, y,
    vx: range(world.rng, -20, 20),
    vy: range(world.rng, -20, 20),
    kind: pick(world.rng, POWERUP.kinds),
    radius: POWERUP.radius,
    life: 10,
  });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * TAU;
    const s = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: range(world.rng, 0.35, 0.8),
      maxLife: 0.8,
      size: range(world.rng, 2, 5),
      color,
    });
  }
}

function popup(world, x, y, text, color) {
  world.popups.push({ x, y, text, life: 1.0, color });
}

function addScore(world, base, x, y) {
  const pts = base * world.multiplier;
  world.score += pts;
  if (x !== undefined) popup(world, x, y, `+${pts}`, '#ffe066');
}

function wrap(v, max) {
  if (v < -70) return max + 70;
  if (v > max + 70) return -70;
  return v;
}

function explodeRock(world, rock, index) {
  world.rocks.splice(index, 1);
  world.stats.rocks++;
  burst(world, rock.x, rock.y, '#c9b8a3', rock.size === 'big' ? 22 : 12, 220);
  burst(world, rock.x, rock.y, '#ff9f43', 8, 140);
  addScore(world, rock.points, rock.x, rock.y);
  sfx.rockHit();
  if (rock.size === 'big') {
    spawnRock(world, 'medium', rock.x - 18, rock.y);
    spawnRock(world, 'medium', rock.x + 18, rock.y);
  } else if (rock.size === 'medium') {
    spawnRock(world, 'small', rock.x - 10, rock.y);
    spawnRock(world, 'small', rock.x + 10, rock.y);
  }
  if (world.rng() < POWERUP.dropChance) spawnPowerup(world, rock.x, rock.y);
}

function hurtShip(world) {
  const ship = world.ship;
  if (!ship || ship.invuln > 0) return;
  if (ship.shield) {
    ship.shield = false;
    ship.invuln = 1.2;
    burst(world, ship.x, ship.y, '#4fc3f7', 18, 260);
    popup(world, ship.x, ship.y - 30, 'SHIELD DOWN', '#4fc3f7');
    sfx.hurt();
    return;
  }
  world.lives--;
  world.combo = 0;
  world.multiplier = 1;
  world.comboTimer = 0;
  world.shake = 14;
  burst(world, ship.x, ship.y, '#5cf2c7', 26, 300);
  burst(world, ship.x, ship.y, '#ff5d5d', 14, 200);
  sfx.explosion();
  if (world.lives <= 0) {
    gameOver(world);
  } else {
    ship.invuln = SHIP.invulnerable;
    ship.vx = 0;
    ship.vy = 0;
  }
}

function gameOver(world) {
  world.state = 'gameover';
  world.ship = null; // The wreck is gone; only the explosion particles remain.
  world.isNewBest = world.score > world.best;
  if (world.isNewBest) {
    world.best = world.score;
    try {
      window.localStorage.setItem(BEST_KEY, String(world.best));
    } catch {
      // Best score is a nicety, not a requirement.
    }
  }
  sfx.gameOver();
}

function updateShip(world, input, dt) {
  const ship = world.ship;
  if (!ship) return;
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (ax !== 0 || ay !== 0) {
    const len = Math.hypot(ax, ay);
    ship.vx += (ax / len) * SHIP.accel * dt;
    ship.vy += (ay / len) * SHIP.accel * dt;
    ship.thrust = 1;
  } else {
    ship.thrust = Math.max(0, ship.thrust - dt * 4);
  }
  const damp = Math.exp(-SHIP.damping * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft walls: bounce the ship back into the field.
  if (ship.x < 24) { ship.x = 24; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > FIELD.width - 24) { ship.x = FIELD.width - 24; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 64) { ship.y = 64; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > FIELD.height - 24) { ship.y = FIELD.height - 24; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Aim at the mouse once it has moved; otherwise face the direction of travel.
  if (input.mouseSeen) {
    ship.angle = angleTo(ship.x, ship.y, input.mouseX, input.mouseY);
  } else if (speed > 40) {
    ship.angle = turnToward(ship.angle, Math.atan2(ship.vy, ship.vx), 8 * dt);
  }

  if (ship.invuln > 0) ship.invuln -= dt;
  if (ship.rapidTimer > 0) ship.rapidTimer -= dt;
  if (ship.magnetTimer > 0) ship.magnetTimer -= dt;

  // Engine trail.
  if (ship.thrust > 0.3 && world.rng() < 0.6) {
    const bx = ship.x - Math.cos(ship.angle) * 18;
    const by = ship.y - Math.sin(ship.angle) * 18;
    world.particles.push({
      x: bx, y: by,
      vx: -ship.vx * 0.15 + range(world.rng, -12, 12),
      vy: -ship.vy * 0.15 + range(world.rng, -12, 12),
      life: 0.35, maxLife: 0.35, size: 3, color: '#5cf2c7',
    });
  }

  // Fire.
  world.fireTimer -= dt;
  const interval = ship.rapidTimer > 0 ? SHIP.rapidFireInterval : SHIP.fireInterval;
  if (input.fire && world.fireTimer <= 0) {
    world.fireTimer = interval;
    const nx = Math.cos(ship.angle);
    const ny = Math.sin(ship.angle);
    world.bullets.push({
      x: ship.x + nx * 22,
      y: ship.y + ny * 22,
      vx: nx * SHIP.bulletSpeed + ship.vx * 0.4,
      vy: ny * SHIP.bulletSpeed + ship.vy * 0.4,
      life: 0.9,
    });
    world.stats.shots++;
    sfx.shoot();
  }
}

function updateWaves(world, dt) {
  if (world.wavePhase === 'intro') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) world.wavePhase = 'active';
    return;
  }
  if (world.wavePhase === 'clear') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) startWave(world, world.wave + 1);
    return;
  }
  // Active: trickle rocks and darts in from the edges.
  if (world.rocksToSpawn > 0) {
    world.rockSpawnTimer -= dt;
    if (world.rockSpawnTimer <= 0) {
      world.rockSpawnTimer = Math.max(0.35, 0.85 - world.wave * 0.04);
      const size = pick(world.rng, ['big', 'big', 'medium', 'medium', 'small']);
      spawnRockAtEdge(world, size);
      world.rocksToSpawn--;
    }
  }
  if (world.dartsToSpawn > 0 && world.rocks.length > 0) {
    world.dartsToSpawn--;
    spawnDart(world);
  }
  if (world.rocksToSpawn === 0 && world.rocks.length === 0 && world.darts.length === 0) {
    const bonus = WAVE.clearBonus * world.wave;
    world.score += bonus;
    popup(world, FIELD.width / 2, FIELD.height / 2 - 40, `WAVE BONUS +${bonus}`, '#5cf2c7');
    world.banner = `WAVE ${world.wave} CLEAR`;
    world.bannerTimer = WAVE.bannerTime;
    world.wavePhase = 'clear';
    world.waveTimer = 2.0;
    sfx.waveClear();
  }
}

function updatePods(world, dt) {
  world.podTimer -= dt;
  if (world.podTimer <= 0 && world.pods.length < POD.maxOnField) {
    world.podTimer = POD.spawnInterval * range(world.rng, 0.8, 1.2);
    spawnPod(world);
  }
  const ship = world.ship;
  for (let i = world.pods.length - 1; i >= 0; i--) {
    const p = world.pods[i];
    p.phase += dt * 3;
    if (ship && ship.magnetTimer > 0) {
      const d2 = dist2(p.x, p.y, ship.x, ship.y);
      if (d2 < 260 * 260) {
        const a = angleTo(p.x, p.y, ship.x, ship.y);
        p.vx += Math.cos(a) * 900 * dt;
        p.vy += Math.sin(a) * 900 * dt;
      }
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.x < 20 || p.x > FIELD.width - 20) p.vx *= -1;
    if (p.y < 70 || p.y > FIELD.height - 20) p.vy *= -1;
    p.x = clamp(p.x, 16, FIELD.width - 16);
    p.y = clamp(p.y, 66, FIELD.height - 16);
    if (ship && ship.invuln <= 0 && dist2(p.x, p.y, ship.x, ship.y) < (p.radius + SHIP.radius) ** 2) {
      world.pods.splice(i, 1);
      world.combo++;
      world.comboTimer = POD.comboWindow;
      world.multiplier = Math.min(POD.maxMultiplier, 1 + Math.floor(world.combo / POD.comboPerTier));
      world.stats.pods++;
      burst(world, p.x, p.y, '#ffb020', 10, 160);
      addScore(world, POD.points, p.x, p.y - 10);
      sfx.pickup(world.combo);
    }
  }
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.combo = 0;
      world.multiplier = 1;
    }
  }
}

function updateRocks(world, dt) {
  for (let i = world.rocks.length - 1; i >= 0; i--) {
    const r = world.rocks[i];
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    r.x = wrap(r.x, FIELD.width);
    r.y = wrap(r.y, FIELD.height);
    r.angle += r.spin * dt;
  }
}

function updateDarts(world, dt) {
  const ship = world.ship;
  for (let i = world.darts.length - 1; i >= 0; i--) {
    const d = world.darts[i];
    if (ship) {
      const want = angleTo(d.x, d.y, ship.x, ship.y);
      d.angle = turnToward(d.angle, want, DART.turn * dt);
      d.vx = Math.cos(d.angle) * DART.speed;
      d.vy = Math.sin(d.angle) * DART.speed;
      d.fireTimer -= dt;
      const d2 = dist2(d.x, d.y, ship.x, ship.y);
      if (d.fireTimer <= 0 && d2 < 420 * 420) {
        d.fireTimer = DART.fireInterval;
        const a = angleTo(d.x, d.y, ship.x, ship.y);
        world.enemyBullets.push({
          x: d.x + Math.cos(a) * 18,
          y: d.y + Math.sin(a) * 18,
          vx: Math.cos(a) * DART.bulletSpeed,
          vy: Math.sin(a) * DART.bulletSpeed,
          life: 2.2,
        });
        sfx.dartShoot();
      }
    }
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.x = wrap(d.x, FIELD.width);
    d.y = wrap(d.y, FIELD.height);
  }
}

function updateBullets(world, dt) {
  for (let i = world.bullets.length - 1; i >= 0; i--) {
    const b = world.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) {
      world.bullets.splice(i, 1);
      continue;
    }
    let consumed = false;
    for (let j = world.rocks.length - 1; j >= 0; j--) {
      const r = world.rocks[j];
      if (dist2(b.x, b.y, r.x, r.y) < (r.radius + 5) ** 2) {
        explodeRock(world, r, j);
        consumed = true;
        break;
      }
    }
    if (!consumed) {
      for (let j = world.darts.length - 1; j >= 0; j--) {
        const d = world.darts[j];
        if (dist2(b.x, b.y, d.x, d.y) < (d.radius + 5) ** 2) {
          world.darts.splice(j, 1);
          world.stats.darts++;
          burst(world, d.x, d.y, '#ff5d7a', 20, 260);
          addScore(world, DART.points, d.x, d.y);
          sfx.explosion();
          consumed = true;
          break;
        }
      }
    }
    if (consumed) world.bullets.splice(i, 1);
  }
  for (let i = world.enemyBullets.length - 1; i >= 0; i--) {
    const b = world.enemyBullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) {
      world.enemyBullets.splice(i, 1);
    }
  }
}

function updatePowerups(world, dt) {
  const ship = world.ship;
  for (let i = world.powerups.length - 1; i >= 0; i--) {
    const p = world.powerups[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = wrap(p.x, FIELD.width);
    p.y = wrap(p.y, FIELD.height);
    if (ship && dist2(p.x, p.y, ship.x, ship.y) < (p.radius + SHIP.radius) ** 2) {
      world.powerups.splice(i, 1);
      if (p.kind === 'shield') {
        ship.shield = true;
        popup(world, ship.x, ship.y - 30, 'SHIELD UP', '#4fc3f7');
      } else if (p.kind === 'rapid') {
        ship.rapidTimer = POWERUP.duration;
        popup(world, ship.x, ship.y - 30, 'RAPID FIRE', '#ff9f43');
      } else {
        ship.magnetTimer = POWERUP.duration;
        popup(world, ship.x, ship.y - 30, 'POD MAGNET', '#c77dff');
      }
      burst(world, p.x, p.y, '#ffffff', 10, 140);
      sfx.powerup();
    } else if (p.life <= 0) {
      world.powerups.splice(i, 1);
    }
  }
}

function updateCollisions(world) {
  const ship = world.ship;
  if (!ship || ship.invuln > 0) return;
  for (const r of world.rocks) {
    if (dist2(r.x, r.y, ship.x, ship.y) < (r.radius + SHIP.radius - 6) ** 2) {
      hurtShip(world);
      return;
    }
  }
  for (const d of world.darts) {
    if (dist2(d.x, d.y, ship.x, ship.y) < (d.radius + SHIP.radius - 4) ** 2) {
      hurtShip(world);
      return;
    }
  }
  for (let i = world.enemyBullets.length - 1; i >= 0; i--) {
    const b = world.enemyBullets[i];
    if (dist2(b.x, b.y, ship.x, ship.y) < (SHIP.radius - 2) ** 2) {
      world.enemyBullets.splice(i, 1);
      hurtShip(world);
      return;
    }
  }
}

function updateFx(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-2 * dt);
    p.vy *= Math.exp(-2 * dt);
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.popups.length - 1; i >= 0; i--) {
    const p = world.popups[i];
    p.life -= dt;
    p.y -= 34 * dt;
    if (p.life <= 0) world.popups.splice(i, 1);
  }
  for (const s of world.stars) {
    s.y += (0.4 + s.layer * 0.7) * dt * 8;
    s.twinkle += dt * 2;
    if (s.y > FIELD.height + 2) {
      s.y = -2;
      s.x = world.rng() * FIELD.width;
    }
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
}

/** One fixed simulation step. The main loop calls this at 60 Hz. */
export function update(world, input, dt) {
  if (world.state !== 'playing') return;
  world.time += dt;
  updateShip(world, input, dt);
  if (world.state !== 'playing') return; // game over during the ship step
  updateWaves(world, dt);
  updatePods(world, dt);
  updateRocks(world, dt);
  updateDarts(world, dt);
  updateBullets(world, dt);
  updatePowerups(world, dt);
  updateCollisions(world);
  updateFx(world, dt);
}

/** Advance the world `n` fixed steps with a scripted input (screenshot staging). */
export function stepScripted(world, input, n) {
  for (let i = 0; i < n; i++) update(world, input, STEP);
}

export { STEP };
