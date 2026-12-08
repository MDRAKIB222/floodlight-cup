// The ball: weight on passes, rise on shots, skid in the rain.
// Height is a separate z so a struck shot lifts off its shadow.

import { PITCH, GOAL, CENTRE, clamp } from './config.js';

export class Ball {
  constructor() { this.reset(); }

  reset() {
    this.x = CENTRE.x; this.y = CENTRE.y;
    this.vx = 0; this.vy = 0;
    this.z = 0; this.vz = 0;
    this.owner = null;      // player dribbling it, or null when loose
    this.lastTouch = null;  // team index that touched last
    this.spin = 0;
    this.trail = [];
  }

  speed() { return Math.hypot(this.vx, this.vy); }

  kick(angle, power, lift = 0) {
    this.vx = Math.cos(angle) * power;
    this.vy = Math.sin(angle) * power;
    this.vz = lift;
    this.owner = null;
  }

  // Returns 'goal-left' | 'goal-right' | 'out' | null.
  update(dt, weather) {
    if (this.owner) {
      const p = this.owner;
      const ahead = 17;
      this.x = p.x + Math.cos(p.facing) * ahead;
      this.y = p.y + Math.sin(p.facing) * ahead;
      this.vx = p.vx; this.vy = p.vy;
      this.z = 0; this.vz = 0;
    } else {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      const friction = Math.pow(weather.ballFriction, dt);
      this.vx *= friction; this.vy *= friction;
      if (this.speed() < 6) { this.vx = 0; this.vy = 0; }
      this.z += this.vz * dt;
      this.vz -= 900 * dt;
      if (this.z < 0) { this.z = 0; this.vz = Math.abs(this.vz) > 120 ? -this.vz * 0.42 : 0; }
      this.spin += this.speed() * dt * 0.05;
    }
    this.trail.push({ x: this.x, y: this.y, z: this.z });
    if (this.trail.length > 14) this.trail.shift();

    const mouthTop = CENTRE.y - GOAL.mouth / 2;
    const mouthBottom = CENTRE.y + GOAL.mouth / 2;
    const inMouth = this.y > mouthTop && this.y < mouthBottom && this.z < 46;
    if (this.x < PITCH.x - 6 && inMouth) return 'goal-left';
    if (this.x > PITCH.x + PITCH.w + 6 && inMouth) return 'goal-right';
    if (this.x < PITCH.x - 26 || this.x > PITCH.x + PITCH.w + 26 ||
        this.y < PITCH.y - 26 || this.y > PITCH.y + PITCH.h + 26) return 'out';
    // Posts: bounce off the woodwork with a clang the engine can hear.
    for (const px of [PITCH.x, PITCH.x + PITCH.w]) {
      for (const py of [mouthTop, mouthBottom]) {
        const d = Math.hypot(this.x - px, this.y - py);
        if (d < 13 && this.z < 50 && this.speed() > 60) {
          const nx = (this.x - px) / (d || 1), ny = (this.y - py) / (d || 1);
          const dot = this.vx * nx + this.vy * ny;
          this.vx -= 1.7 * dot * nx; this.vy -= 1.7 * dot * ny;
          this.x = px + nx * 14; this.y = py + ny * 14;
          return 'post';
        }
      }
    }
    // Keep a loose ball that trickles into the net area from wandering off.
    this.x = clamp(this.x, PITCH.x - GOAL.depth, PITCH.x + PITCH.w + GOAL.depth);
    return null;
  }
}
