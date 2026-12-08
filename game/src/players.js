// Players: little upright figures in readable kits — stripes, sash, hoops,
// halves — with run cycles, stamina and a shadow that grounds them.

import { clamp, PITCH } from './config.js';

export class Player {
  constructor(team, club, slot, name, number) {
    this.team = team;           // 0 home (attacks right), 1 away (attacks left)
    this.club = club;
    this.slot = slot;           // FORMATION entry
    this.name = name;
    this.number = number;
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0;
    this.facing = team === 0 ? 0 : Math.PI;
    this.stamina = 1;           // 0..1, sprinting drains it
    this.runPhase = Math.random() * 6.28;
    this.celebrate = 0;         // seconds of arms-up celebration left
    this.stumble = 0;           // seconds after a missed tackle
    this.dive = 0;              // keeper dive pose, -1..1
    this.homeX = 0; this.homeY = 0;
  }

  get isKeeper() { return this.slot.role === 'GK'; }
  speedNow() { return Math.hypot(this.vx, this.vy); }

  moveToward(tx, ty, maxSpeed, dt, grip = 1) {
    const dx = tx - this.x, dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    const accel = 1500 * grip;
    if (d > 4) {
      const want = Math.min(maxSpeed, d * 4);
      this.vx += (dx / d) * accel * dt;
      this.vy += (dy / d) * accel * dt;
      const sp = this.speedNow();
      if (sp > want) { this.vx *= want / sp; this.vy *= want / sp; }
      this.facing = Math.atan2(dy, dx);
    } else {
      this.vx *= Math.pow(0.001, dt); this.vy *= Math.pow(0.001, dt);
    }
    this.integrate(dt);
  }

  integrate(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.x = clamp(this.x, PITCH.x - 40, PITCH.x + PITCH.w + 40);
    this.y = clamp(this.y, PITCH.y - 30, PITCH.y + PITCH.h + 30);
    this.runPhase += this.speedNow() * dt * 0.055;
    if (this.celebrate > 0) this.celebrate -= dt;
    if (this.stumble > 0) this.stumble -= dt;
    this.dive *= Math.pow(0.02, dt);
  }
}

// Draw one player as a floodlit figure ~38px tall. `controlled` adds the
// selection ring; `hasBall` a small marker so possession reads at speed.
export function drawPlayer(ctx, p, opts = {}) {
  const { controlled = false, hasBall = false, time = 0 } = opts;
  const kit = p.club.kit;
  const run = Math.min(1, p.speedNow() / 220);
  const bob = Math.abs(Math.sin(p.runPhase)) * 2.4 * run;
  const lean = clamp(p.vx * 0.00045, -0.16, 0.16);
  ctx.save();
  ctx.translate(p.x, p.y);
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(3, 4, 15, 5.5, 0, 0, 6.29); ctx.fill();
  if (controlled) {
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 3, 21, 8.5, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(-6, -52); ctx.lineTo(6, -52); ctx.lineTo(0, -43); ctx.closePath(); ctx.fill();
  }
  if (hasBall) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 3, 17, 7, 0, 0, 6.29); ctx.stroke();
  }
  ctx.rotate(lean + (p.stumble > 0 ? Math.sin(time * 30) * 0.14 : 0));
  ctx.translate(0, -bob);
  const legSwing = Math.sin(p.runPhase) * 8 * run;
  const celebrate = p.celebrate > 0;
  // Legs (socks) and boots
  ctx.strokeStyle = kit.socks; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -12); ctx.lineTo(-4 + legSwing, -1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -12); ctx.lineTo(4 - legSwing, -1); ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.fillRect(-7 + legSwing, -3, 7, 3.4);
  ctx.fillRect(1 - legSwing, -3, 7, 3.4);
  // Shorts
  ctx.fillStyle = kit.shorts;
  ctx.beginPath(); ctx.roundRect(-8.5, -19, 17, 9, 2); ctx.fill();
  // Arms: up in celebration, pumping when running, spread for a keeper dive
  ctx.strokeStyle = kit.shirt; ctx.lineWidth = 5;
  const armSwing = Math.sin(p.runPhase) * 6 * run;
  ctx.beginPath();
  if (celebrate) { ctx.moveTo(-8, -30); ctx.lineTo(-15, -44); }
  else if (Math.abs(p.dive) > 0.25) { ctx.moveTo(-8, -30); ctx.lineTo(-18, -34 + p.dive * 6); }
  else { ctx.moveTo(-8, -30); ctx.lineTo(-12, -19 + armSwing); }
  ctx.stroke();
  ctx.beginPath();
  if (celebrate) { ctx.moveTo(8, -30); ctx.lineTo(15, -44); }
  else if (Math.abs(p.dive) > 0.25) { ctx.moveTo(8, -30); ctx.lineTo(18, -34 - p.dive * 6); }
  else { ctx.moveTo(8, -30); ctx.lineTo(12, -19 - armSwing); }
  ctx.stroke();
  // Torso with the kit pattern clipped inside
  ctx.save();
  ctx.beginPath(); ctx.roundRect(-9.5, -36, 19, 19, 4); ctx.clip();
  ctx.fillStyle = kit.shirt; ctx.fillRect(-10, -37, 20, 21);
  ctx.fillStyle = kit.trim;
  if (kit.pattern === 'stripes') { ctx.fillRect(-7, -37, 4, 21); ctx.fillRect(1, -37, 4, 21); }
  else if (kit.pattern === 'hoops') { ctx.fillRect(-10, -32, 20, 4); ctx.fillRect(-10, -24, 20, 4); }
  else if (kit.pattern === 'halves') { ctx.fillRect(0, -37, 10, 21); }
  else if (kit.pattern === 'sash') {
    ctx.save(); ctx.translate(0, -26); ctx.rotate(-0.7); ctx.fillRect(-14, -3, 28, 6); ctx.restore();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(-9.5, -36, 19, 19, 4); ctx.stroke();
  // Number
  ctx.fillStyle = kit.pattern === 'plain' || kit.pattern === 'sash' ? kit.trim : '#ffffff';
  if (kit.shirt === '#f8fafc') ctx.fillStyle = '#111827';
  ctx.font = '800 10px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), 0, -26.5);
  // Head with hair
  ctx.fillStyle = ['#f2c79b', '#c68642', '#8d5524', '#ffdbac'][p.number % 4];
  ctx.beginPath(); ctx.arc(0, -42, 6.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = ['#1f2937', '#111827', '#78350f', '#374151'][(p.number + p.team) % 4];
  ctx.beginPath(); ctx.arc(0, -44.5, 6.2, Math.PI, 6.29); ctx.fill();
  ctx.restore();
}

export function drawBall(ctx, ball) {
  // Trail first so the ball reads at speed
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    const a = (i / ball.trail.length) * 0.28;
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(t.x, t.y - t.z * 0.55, 4 + (i / ball.trail.length) * 4, 0, 6.29); ctx.fill();
  }
  // Shadow shrinks as the shot rises
  const lift = Math.min(1, ball.z / 90);
  ctx.fillStyle = `rgba(0,0,0,${0.4 - lift * 0.22})`;
  ctx.beginPath(); ctx.ellipse(ball.x + 3, ball.y + 4, 10 - lift * 3.5, 4 - lift * 1.4, 0, 0, 6.29); ctx.fill();
  const r = 11 + lift * 4;
  const by = ball.y - ball.z * 0.55;
  ctx.save();
  ctx.translate(ball.x, by);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(15,23,42,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#111827';
  for (let i = 0; i < 5; i++) {
    const a = ball.spin + (i / 5) * 6.283;
    ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.24, 0, 6.29); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, 6.29); ctx.fill();
  ctx.restore();
}
