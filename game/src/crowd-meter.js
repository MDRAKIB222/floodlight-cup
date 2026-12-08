// THE HOOK: chain passes to wake the crowd — noise is your extra man.
// Completed passes, tackles won and shots raise the noise; losing the ball
// silences it. A roaring crowd pays pace and shot power, shown on the HUD.

import { clamp } from './config.js';

export class CrowdMeter {
  constructor() { this.reset(); }

  reset() {
    this.noise = 18;        // 0..100
    this.chain = 0;         // current pass chain
    this.bestChain = 0;
    this.banner = '';       // mechanic banner line
    this.bannerSub = '';
    this.bannerT = 0;
    this.confetti = [];
    this.bounce = 0;        // stand bounce energy after a goal
  }

  get roaring() { return this.noise >= 62; }
  get paceBonus() { return this.roaring ? 1.13 : 1.0; }
  get shotBonus() { return this.roaring ? 1.22 : 1.0; }
  get label() {
    if (this.noise >= 88) return 'DEAFENING';
    if (this.noise >= 62) return 'ROARING · +PACE +SHOT';
    if (this.noise >= 40) return 'WARMING UP';
    if (this.noise >= 20) return 'MURMURING';
    return 'SILENT';
  }

  announce(main, sub = '') { this.banner = main; this.bannerSub = sub; this.bannerT = 3.4; }

  passCompleted() {
    this.chain += 1;
    this.bestChain = Math.max(this.bestChain, this.chain);
    this.noise = clamp(this.noise + 2.2 + this.chain * 0.55, 0, 100);
    if (this.chain === 6) this.announce('6-PASS MOVE · THE CROWD WAKES', 'keep shaping it — noise is your extra man');
    if (this.chain === 10) this.announce('10-PASS MOVE · THE CROWD ROARS', '+PACE +SHOT POWER while it lasts');
    if (this.chain === 14) this.announce('14-PASS MOVE · DEAFENING', 'the whole ground is your extra man');
  }

  tackleWon() {
    this.noise = clamp(this.noise + 9, 0, 100);
    this.announce('TACKLE WON · THE CROWD LOVES IT', 'pressing pays — now shape the move');
  }

  shotTaken(onTarget) {
    this.noise = clamp(this.noise + (onTarget ? 8 : 3), 0, 100);
  }

  possessionLost() {
    if (this.chain >= 5) this.announce(`${this.chain}-PASS MOVE ENDS`, 'the noise fades — win it back');
    this.chain = 0;
    this.noise = clamp(this.noise - 16, 0, 100);
  }

  goal(scorerName, clubShort) {
    this.noise = 100;
    this.bounce = 1;
    this.announce(`GOAL · ${scorerName} (${clubShort})`, 'the crowd goes over the top — confetti weather');
    for (let i = 0; i < 260; i++) {
      this.confetti.push({
        x: Math.random() * 1280, y: -20 - Math.random() * 260,
        vx: (Math.random() - 0.5) * 70, vy: 60 + Math.random() * 130,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 9,
        w: 5 + Math.random() * 6, h: 3 + Math.random() * 4,
        color: ['#fde047', '#f97316', '#38bdf8', '#f8fafc', '#4ade80', '#f472b6'][i % 6],
      });
    }
  }

  update(dt) {
    this.noise = clamp(this.noise - dt * 1.15, 0, 100); // noise always fades
    if (this.bannerT > 0) this.bannerT -= dt;
    this.bounce = Math.max(0, this.bounce - dt * 0.22);
    for (const c of this.confetti) {
      c.x += c.vx * dt + Math.sin(c.rot) * 26 * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
    }
    this.confetti = this.confetti.filter((c) => c.y < 830);
  }

  drawConfetti(ctx) {
    for (const c of this.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
  }
}
