// VOID COURIER — all canvas drawing. The renderer reads the world and never
// changes it, so a screenshot is always a true picture of the simulation.

import { FIELD, LIVES, PALETTE, FONT } from './config.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStars(ctx, world) {
  for (const s of world.stars) {
    const a = 0.35 + 0.4 * Math.abs(Math.sin(s.twinkle));
    ctx.globalAlpha = a * (0.5 + s.layer * 0.25);
    ctx.fillStyle = PALETTE.star;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawNebula(ctx, world) {
  const t = world.time * 0.05;
  const g1 = ctx.createRadialGradient(
    FIELD.width * (0.22 + 0.05 * Math.sin(t)), FIELD.height * 0.28, 40,
    FIELD.width * 0.22, FIELD.height * 0.28, 420,
  );
  g1.addColorStop(0, 'rgba(42, 17, 69, 0.55)');
  g1.addColorStop(1, 'rgba(42, 17, 69, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const g2 = ctx.createRadialGradient(
    FIELD.width * 0.82, FIELD.height * 0.75, 30,
    FIELD.width * 0.82, FIELD.height * 0.75, 380,
  );
  g2.addColorStop(0, 'rgba(19, 26, 58, 0.6)');
  g2.addColorStop(1, 'rgba(19, 26, 58, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawShip(ctx, ship, world) {
  if (!ship) return;
  const blink = ship.invuln > 0 && Math.floor(world.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.globalAlpha = blink ? 0.35 : 1;
  // Engine flame.
  if (ship.thrust > 0.3) {
    const f = 10 + Math.random() * 8;
    ctx.fillStyle = '#ffb020';
    ctx.beginPath();
    ctx.moveTo(-14, 5);
    ctx.lineTo(-14 - f, 0);
    ctx.lineTo(-14, -5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a swept courier dart with a cargo hold.
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-12, 12);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, -12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.shipDark;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-7, 6);
  ctx.lineTo(-7, -6);
  ctx.closePath();
  ctx.fill();
  // Cockpit.
  ctx.fillStyle = '#e8fff6';
  ctx.beginPath();
  ctx.arc(8, 0, 3.4, 0, TAU);
  ctx.fill();
  ctx.restore();
  // Shield ring.
  if (ship.shield) {
    ctx.save();
    ctx.strokeStyle = PALETTE.shield;
    ctx.globalAlpha = 0.65 + 0.25 * Math.sin(world.time * 5);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 26, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}

function drawRock(ctx, r) {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.angle);
  ctx.beginPath();
  const n = r.verts.length;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const rad = r.radius * r.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = PALETTE.rock;
  ctx.fill();
  ctx.strokeStyle = PALETTE.rockDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Craters.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.arc(-r.radius * 0.3, -r.radius * 0.15, r.radius * 0.22, 0, TAU);
  ctx.arc(r.radius * 0.35, r.radius * 0.3, r.radius * 0.16, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawPod(ctx, p) {
  const bob = Math.sin(p.phase) * 2;
  const pulse = 0.75 + 0.25 * Math.sin(p.phase * 1.6);
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.rotate(Math.sin(p.phase * 0.7) * 0.2);
  ctx.globalAlpha = 0.35 * pulse;
  ctx.fillStyle = PALETTE.pod;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius + 7, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Hex crate.
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + Math.PI / 6;
    const x = Math.cos(a) * p.radius;
    const y = Math.sin(a) * p.radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = PALETTE.pod;
  ctx.fill();
  ctx.strokeStyle = '#7a4d00';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.podCore;
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawDart(ctx, d) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.rotate(d.angle);
  ctx.fillStyle = PALETTE.dart;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd7de';
  ctx.beginPath();
  ctx.arc(4, 0, 3, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawPowerup(ctx, p, world) {
  const colors = { shield: PALETTE.shield, rapid: PALETTE.rapid, magnet: PALETTE.magnet };
  const letters = { shield: 'S', rapid: 'R', magnet: 'M' };
  const fade = p.life < 3 ? 0.4 + 0.6 * Math.abs(Math.sin(world.time * 6)) : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = colors[p.kind];
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#0a0e20';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letters[p.kind], p.x, p.y + 0.5);
  ctx.restore();
}

function drawHud(ctx, world) {
  // Top bar.
  ctx.fillStyle = 'rgba(5, 8, 20, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, 64);
  ctx.strokeStyle = 'rgba(139, 150, 184, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 64.5);
  ctx.lineTo(FIELD.width, 64.5);
  ctx.stroke();

  // Lives (hull) top-left, as little ships.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('HULL', 18, 20);
  for (let i = 0; i < LIVES; i++) {
    const x = 78 + i * 30;
    const y = 20;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = i < world.lives ? PALETTE.ship : 'rgba(139,150,184,0.3)';
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-8, 7);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, -7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText(`BEST ${Math.max(world.best, world.score)}`, 18, 40);

  // Score top-center.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 30px ${FONT}`;
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 24);
  // Combo meter under the score: label, then a draining timer bar.
  if (world.combo > 0) {
    const w = 120;
    const frac = world.comboTimer / 4;
    ctx.fillStyle = PALETTE.pod;
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(`COMBO x${world.multiplier}  (${world.combo})`, FIELD.width / 2, 44);
    ctx.fillStyle = 'rgba(255, 176, 32, 0.25)';
    rr(ctx, FIELD.width / 2 - w / 2, 54, w, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = PALETTE.pod;
    rr(ctx, FIELD.width / 2 - w / 2, 54, w * frac, 5, 2.5);
    ctx.fill();
  }

  // Wave top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText(`WAVE ${Math.max(1, world.wave)}`, FIELD.width - 18, 20);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 13px ${FONT}`;
  const left = world.rocks.length + world.rocksToSpawn + world.darts.length + world.dartsToSpawn;
  ctx.fillText(world.wavePhase === 'clear' ? 'SECTOR CLEAR' : `ROCKS LEFT ${left}`, FIELD.width - 18, 40);

  // Active power-up timers, bottom-left.
  const ship = world.ship;
  let py = FIELD.height - 24;
  ctx.textAlign = 'left';
  ctx.font = `700 14px ${FONT}`;
  if (ship) {
    if (ship.shield) {
      ctx.fillStyle = PALETTE.shield;
      ctx.fillText('◈ SHIELD', 18, py);
      py -= 22;
    }
    if (ship.rapidTimer > 0) {
      ctx.fillStyle = PALETTE.rapid;
      ctx.fillText(`≫ RAPID ${Math.ceil(ship.rapidTimer)}s`, 18, py);
      py -= 22;
    }
    if (ship.magnetTimer > 0) {
      ctx.fillStyle = PALETTE.magnet;
      ctx.fillText(`◎ MAGNET ${Math.ceil(ship.magnetTimer)}s`, 18, py);
    }
  }
  // Mute hint, bottom-right.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('M mute · P pause', FIELD.width - 18, FIELD.height - 16);
}

function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0 || !world.banner) return;
  const a = Math.min(1, world.bannerTimer);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 44px ${FONT}`;
  ctx.shadowColor = '#5cf2c7';
  ctx.shadowBlur = 24;
  ctx.fillText(world.banner, FIELD.width / 2, FIELD.height / 2 - 90);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 20, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.ship;
  ctx.font = `800 72px ${FONT}`;
  ctx.shadowColor = '#5cf2c7';
  ctx.shadowBlur = 30;
  ctx.fillText('VOID COURIER', FIELD.width / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 22px ${FONT}`;
  ctx.fillText('Run the cargo. Dodge the rocks. Chain the pickups.', FIELD.width / 2, 258);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 17px ${FONT}`;
  ctx.fillText('WASD / arrows — fly      Mouse — aim      Click / Space — fire', FIELD.width / 2, 330);
  ctx.fillText('Grab glowing pods to score — chained grabs raise your combo multiplier.', FIELD.width / 2, 360);
  ctx.fillText('Blast rocks apart, watch for dart drones from wave 3. Three hulls. No refunds.', FIELD.width / 2, 390);
  ctx.fillStyle = PALETTE.pod;
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', FIELD.width / 2, 470);
  if (world.best > 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText(`BEST RUN  ${world.best}`, FIELD.width / 2, 520);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 8, 20, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 52px ${FONT}`;
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 20);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 18px ${FONT}`;
  ctx.fillText('Press P or Esc to resume', FIELD.width / 2, FIELD.height / 2 + 36);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 20, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = `800 64px ${FONT}`;
  ctx.shadowColor = '#ff5d5d';
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', FIELD.width / 2, 200);
  ctx.shadowBlur = 0;
  if (world.isNewBest) {
    ctx.fillStyle = PALETTE.pod;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText('★ NEW BEST SCORE ★', FIELD.width / 2, 258);
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText(`FINAL SCORE  ${world.score}`, FIELD.width / 2, 320);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 19px ${FONT}`;
  ctx.fillText(
    `Reached wave ${Math.max(1, world.wave)}  ·  ${world.stats.pods} pods delivered  ·  ${world.stats.rocks} rocks blasted  ·  ${world.stats.darts} drones down`,
    FIELD.width / 2, 378,
  );
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `400 17px ${FONT}`;
  ctx.fillText(`Best score ${world.best}  ·  Accuracy ${world.stats.shots > 0 ? Math.round((world.stats.rocks + world.stats.darts) / world.stats.shots * 100) : 0}% of shots found a target`, FIELD.width / 2, 414);
  ctx.fillStyle = PALETTE.ship;
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText('PRESS ENTER TO FLY AGAIN', FIELD.width / 2, 490);
}

export function render(ctx, world) {
  ctx.save();
  ctx.fillStyle = PALETTE.space;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (world.shake > 0) {
    ctx.translate(
      (Math.random() - 0.5) * world.shake,
      (Math.random() - 0.5) * world.shake,
    );
  }
  drawNebula(ctx, world);
  drawStars(ctx, world);

  for (const p of world.pods) drawPod(ctx, p);
  for (const p of world.powerups) drawPowerup(ctx, p, world);
  for (const r of world.rocks) drawRock(ctx, r);
  for (const d of world.darts) drawDart(ctx, d);
  if (world.ship && world.state !== 'title') drawShip(ctx, world.ship, world);

  // Bullets.
  ctx.fillStyle = PALETTE.bullet;
  for (const b of world.bullets) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.fillRect(-7, -2, 14, 4);
    ctx.restore();
  }
  ctx.fillStyle = PALETTE.dartBullet;
  for (const b of world.enemyBullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4, 0, TAU);
    ctx.fill();
  }

  // Particles.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  // Floating score popups.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 16px ${FONT}`;
  for (const p of world.popups) {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;

  if (world.state !== 'title') drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'paused') drawPaused(ctx);
  if (world.state === 'gameover') drawGameOver(ctx, world);
  ctx.restore();
}
