// VOID COURIER — tuning, palette and field constants in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step, seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 16,
  accel: 2400,
  maxSpeed: 460,
  damping: 2.6,
  fireInterval: 0.16,
  rapidFireInterval: 0.07,
  bulletSpeed: 780,
  invulnerable: 2.0,
};

export const LIVES = 3;

/** Cargo pods: the courier's pay. Chained pickups raise the combo multiplier. */
export const POD = {
  radius: 15,
  points: 25,
  drift: 26,
  spawnInterval: 2.4,
  maxOnField: 5,
  comboWindow: 4.0,
  comboPerTier: 4,
  maxMultiplier: 5,
};

/** Asteroids come in three sizes; big ones split when shot. */
export const ROCK = {
  small: { radius: 16, points: 10, speed: 150, hp: 1 },
  medium: { radius: 30, points: 20, speed: 105, hp: 1 },
  big: { radius: 52, points: 40, speed: 68, hp: 1 },
  spin: 1.6,
};

/** Dart drones appear from wave 3: slow homing ships worth 50 points. */
export const DART = {
  radius: 14,
  points: 50,
  speed: 120,
  turn: 2.4,
  fireInterval: 2.6,
  bulletSpeed: 260,
};

/** Power-ups dropped by destroyed rocks (12% chance). */
export const POWERUP = {
  radius: 14,
  dropChance: 0.12,
  duration: 8.0,
  kinds: ['shield', 'rapid', 'magnet'],
};

/** Wave N fields 4 + 2N rocks; a wave ends when every rock is gone. */
export const WAVE = {
  baseRocks: 4,
  rocksPerWave: 2,
  clearBonus: 100,
  bannerTime: 2.0,
  dartStartWave: 3,
  dartsPerWave: 1,
};

export const PALETTE = {
  space: '#070a18',
  nebulaA: '#131a3a',
  nebulaB: '#2a1145',
  star: '#dfe8ff',
  ship: '#5cf2c7',
  shipDark: '#1d8f74',
  bullet: '#ffe066',
  pod: '#ffb020',
  podCore: '#fff3c4',
  rock: '#9a8f80',
  rockDark: '#5d554b',
  dart: '#ff5d7a',
  dartBullet: '#ff8ba0',
  shield: '#4fc3f7',
  rapid: '#ff9f43',
  magnet: '#c77dff',
  text: '#eef3ff',
  muted: '#8b96b8',
  danger: '#ff5d5d',
  panel: 'rgba(10, 14, 32, 0.72)',
};

export const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

/** Best score between visits (this browser only). */
export const BEST_KEY = 'void-courier.best';
