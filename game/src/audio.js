// All sound is synthesised with WebAudio: no audio files, no network.
// Every effect is a short oscillator/noise envelope; a quiet bass pulse loop
// keeps the music going. M toggles mute. Audio starts on the first gesture.

let ctx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

// A slow, moody bass line in A minor; one note every 0.22 s.
const BASS_LINE = [55, 0, 55, 65.41, 0, 55, 49, 55, 55, 0, 55, 65.41, 82.41, 73.42, 65.41, 49];

function ensureCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // Audio is decoration; a failure must never break the game.
  }
}

function noise(dur, vol, lowpass) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t0);
  } catch {
    // Ignore audio failures.
  }
}

export const sfx = {
  unlock() {
    const c = ensureCtx();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  },
  shoot() {
    tone(720, 0.09, 'square', 0.05, 240);
  },
  dartShoot() {
    tone(300, 0.12, 'sawtooth', 0.04, 180);
  },
  pickup(combo) {
    const base = 520 + Math.min(combo, 12) * 28;
    tone(base, 0.1, 'sine', 0.09);
    setTimeout(() => tone(base * 1.5, 0.14, 'sine', 0.09), 55);
  },
  rockHit() {
    noise(0.16, 0.12, 900);
  },
  explosion() {
    noise(0.5, 0.22, 700);
    tone(120, 0.4, 'sine', 0.14, 40);
  },
  hurt() {
    tone(160, 0.35, 'sawtooth', 0.16, 55);
    noise(0.3, 0.16, 500);
  },
  powerup() {
    [660, 830, 990].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.1), i * 60));
  },
  waveClear() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.1), i * 80));
  },
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.11), i * 170));
  },
  start() {
    [262, 392, 523].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.09), i * 70));
  },
};

export function startMusic() {
  if (musicTimer || muted) return;
  const c = ensureCtx();
  if (!c) return;
  musicTimer = setInterval(() => {
    if (muted) return;
    const f = BASS_LINE[musicStep % BASS_LINE.length];
    musicStep++;
    if (f > 0) tone(f, 0.24, 'triangle', 0.045);
  }, 220);
}

export function toggleMute() {
  muted = !muted;
  if (muted && musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  } else if (!muted) {
    startMusic();
  }
  return muted;
}

export function isMuted() {
  return muted;
}
