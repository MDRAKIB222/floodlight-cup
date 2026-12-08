// Penalty shootout: aim with the mouse, click to strike. The keeper reads
// your run-up; corners score, centre is a gift. Five each, then sudden death.

import { W, H, clamp, text, panel, makeRng } from './config.js';
import { drawPlayer, drawBall } from './players.js';
import { Player } from './players.js';
import { FORMATION } from './clubs.js';
import { kitChip, FOOTER } from './hud.js';

const GOAL_BOX = { x: 340, y: 150, w: 600, h: 270 };
const SPOT = { x: 640, y: 612 };

export class Shootout {
  constructor(home, away, seed = 5) {
    this.home = home; this.away = away;
    this.rng = makeRng(seed);
    this.kicks = [[], []];        // true scored, false missed
    this.turn = 0;                 // team kicking
    this.phase = 'aim';            // aim | flight | result | done
    this.phaseT = 0;
    this.aim = { x: 820, y: 230 };
    this.ball = { x: SPOT.x, y: SPOT.y, z: 0, trail: [], spin: 0 };
    this.ballTarget = null;
    this.keeperDive = 0;           // -1 left, 0 stay, 1 right
    this.keeperX = 640;
    this.lastResult = '';
    this.winner = null;
    this.taker = new Player(0, home, FORMATION[6], 'Vane', 9);
    this.keeper = new Player(1, away, FORMATION[0], 'Rook', 1);
  }

  score(team) { return this.kicks[team].filter(Boolean).length; }

  decided() {
    const [a, b] = [this.kicks[0].length, this.kicks[1].length];
    const [sa, sb] = [this.score(0), this.score(1)];
    if (a >= 5 && b >= 5) return a === b && sa !== sb ? (sa > sb ? 0 : 1) : null;
    const remainA = 5 - a, remainB = 5 - b;
    if (sa > sb + remainB) return 0;
    if (sb > sa + remainA) return 1;
    return null;
  }

  strike(tx, ty, sound) {
    const inGoal = tx > GOAL_BOX.x + 8 && tx < GOAL_BOX.x + GOAL_BOX.w - 8 &&
                   ty > GOAL_BOX.y + 8 && ty < GOAL_BOX.y + GOAL_BOX.h - 6;
    // Keeper reads the kick: likelier to follow a central, telegraphed aim.
    const centrality = 1 - Math.min(1, Math.abs(tx - 640) / 300);
    const readChance = this.turn === 0 ? 0.34 + centrality * 0.3 : 0.30;
    const diveSide = tx < 640 - 60 ? -1 : tx > 640 + 60 ? 1 : 0;
    this.keeperDive = this.rng() < readChance ? diveSide : (this.rng() < 0.5 ? -1 : 1);
    const saved = inGoal && this.keeperDive === diveSide && centrality > 0.32 && this.rng() < 0.82;
    this.pending = !inGoal ? 'miss' : saved ? 'saved' : 'goal';
    this.ballTarget = { x: tx, y: ty };
    this.phase = 'flight';
    this.phaseT = 0;
    if (sound) sound.kick(0.8);
  }

  update(dt, input, sound) {
    this.phaseT += dt;
    if (this.phase === 'aim') {
      this.setupFigures();
      if (this.turn === 0) {
        this.aim.x = clamp(input.mouse.x, GOAL_BOX.x - 90, GOAL_BOX.x + GOAL_BOX.w + 90);
        this.aim.y = clamp(input.mouse.y, GOAL_BOX.y - 70, GOAL_BOX.y + GOAL_BOX.h + 40);
        for (const ev of input.drain()) {
          if (ev.type === 'click' || (ev.type === 'key' && ev.key === ' ')) this.strike(this.aim.x, this.aim.y, sound);
        }
      } else {
        input.drain();
        if (this.phaseT > 1.5) {
          const tx = 640 + (this.rng() - 0.5) * 520;
          const ty = GOAL_BOX.y + 40 + this.rng() * 190;
          this.aim = { x: tx, y: ty };
          this.strike(tx, ty, sound);
        }
      }
    } else if (this.phase === 'flight') {
      const t = clamp(this.phaseT / 0.42, 0, 1);
      this.ball.x = SPOT.x + (this.ballTarget.x - SPOT.x) * t;
      this.ball.y = SPOT.y + (this.ballTarget.y - SPOT.y) * t;
      this.ball.z = Math.sin(t * Math.PI) * 26;
      this.ball.spin += dt * 22;
      this.ball.trail.push({ x: this.ball.x, y: this.ball.y, z: this.ball.z });
      if (this.ball.trail.length > 12) this.ball.trail.shift();
      this.keeperX = 640 + this.keeperDive * 190 * t;
      this.keeper.x = this.keeperX;
      this.keeper.dive = this.keeperDive;
      if (t >= 1) {
        const scored = this.pending === 'goal';
        this.kicks[this.turn].push(scored);
        this.lastResult = this.pending === 'goal' ? 'GOAL!' : this.pending === 'saved' ? 'SAVED!' : 'WIDE!';
        if (sound) { if (scored) sound.goalRoar(); else sound.post(); }
        this.phase = 'result';
        this.phaseT = 0;
      }
    } else if (this.phase === 'result') {
      if (this.phaseT > 1.7) {
        const w = this.decided();
        if (w !== null) { this.winner = w; this.phase = 'done'; return 'done'; }
        this.turn = 1 - this.turn;
        this.phase = 'aim';
        this.phaseT = 0;
        this.ball = { x: SPOT.x, y: SPOT.y, z: 0, trail: [], spin: 0 };
        this.keeperDive = 0; this.keeperX = 640;
      }
    }
    return null;
  }

  setupFigures() {
    const kickingClub = this.turn === 0 ? this.home : this.away;
    const keepingClub = this.turn === 0 ? this.away : this.home;
    this.taker.club = kickingClub; this.taker.team = this.turn;
    this.taker.x = SPOT.x - 46; this.taker.y = SPOT.y + 26; this.taker.facing = -Math.PI / 2;
    this.keeper.club = keepingClub; this.keeper.team = 1 - this.turn;
    this.keeper.x = this.keeperX; this.keeper.y = GOAL_BOX.y + GOAL_BOX.h - 6;
    this.keeper.dive = this.keeperDive;
  }

  draw(ctx, crowd, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#070b16'); grad.addColorStop(0.3, '#0b1e3a'); grad.addColorStop(0.32, '#1d7a3a'); grad.addColorStop(1, '#166534');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    // Stands behind the goal, bouncing
    for (let row = 0; row < 4; row++) {
      for (let x = 16; x < W - 8; x += 14) {
        const y = 86 + row * 14 - Math.abs(Math.sin(time * 4 + x * 0.11 + row)) * (2 + crowd.bounce * 6);
        ctx.fillStyle = ['#f2c79b', '#e5e7eb', '#93c5fd', '#fca5a5', '#fde68a'][(x + row * 7) % 5];
        ctx.beginPath(); ctx.arc(x, y, 3.6, 0, 6.29); ctx.fill();
        ctx.fillRect(x - 3.6, y + 2.8, 7.2, 5);
      }
    }
    ctx.fillStyle = 'rgba(7,11,22,0.85)';
    ctx.fillRect(330, 8, 620, 40);
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2; ctx.strokeRect(330, 8, 620, 40);
    text(ctx, 'PENALTIES · GOLDEN GOAL COULD NOT SPLIT THEM', 640, 29, 21, '#fde047', 'center', 900, 0.5);
    // Hoardings down both sides
    const boards = [['NOISE COLA', '#dc2626'], ['FLOODLIGHT CUP', '#7c2d12'], ['ROAR INSURANCE', '#6d28d9'], ['EXTRA MAN ENERGY', '#b45309']];
    boards.forEach(([label, color], i) => {
      ctx.fillStyle = color;
      ctx.fillRect(8, 470 + i * 62, 150, 52);
      ctx.fillRect(W - 158, 470 + i * 62, 150, 52);
      text(ctx, label, 83, 496 + i * 62, 14, '#ffffff', 'center', 900);
      text(ctx, label, W - 83, 496 + i * 62, 14, '#ffffff', 'center', 900);
    });
    // Pitch stripes + box lines
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(i * 128, 430, 128, 370);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
    ctx.strokeRect(190, 430, 900, 300);
    ctx.beginPath(); ctx.ellipse(640, 612, 96, 34, 0, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(SPOT.x, SPOT.y, 5, 0, 6.29); ctx.fill();
    // The goal: net, posts, bar
    ctx.fillStyle = '#12263f';
    ctx.fillRect(GOAL_BOX.x, GOAL_BOX.y, GOAL_BOX.w, GOAL_BOX.h);
    ctx.fillStyle = 'rgba(226,232,240,0.13)';
    ctx.fillRect(GOAL_BOX.x, GOAL_BOX.y, GOAL_BOX.w, GOAL_BOX.h);
    ctx.strokeStyle = 'rgba(226,232,240,0.45)'; ctx.lineWidth = 1;
    for (let x = GOAL_BOX.x + 25; x < GOAL_BOX.x + GOAL_BOX.w; x += 25) {
      ctx.beginPath(); ctx.moveTo(x, GOAL_BOX.y); ctx.lineTo(x, GOAL_BOX.y + GOAL_BOX.h); ctx.stroke();
    }
    for (let y = GOAL_BOX.y + 25; y < GOAL_BOX.y + GOAL_BOX.h; y += 25) {
      ctx.beginPath(); ctx.moveTo(GOAL_BOX.x, y); ctx.lineTo(GOAL_BOX.x + GOAL_BOX.w, y); ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(GOAL_BOX.x - 5, GOAL_BOX.y - 5, 10, GOAL_BOX.h + 10);
    ctx.fillRect(GOAL_BOX.x + GOAL_BOX.w - 5, GOAL_BOX.y - 5, 10, GOAL_BOX.h + 10);
    ctx.fillRect(GOAL_BOX.x - 5, GOAL_BOX.y - 7, GOAL_BOX.w + 10, 10);
    // Figures + ball
    this.setupFigures();
    // Team-mates and opponents wait on the edge of the box, arms linked.
    for (let i = 0; i < 6; i++) {
      const team = i < 3 ? 0 : 1;
      const waiter = new Player(team, team ? this.away : this.home, FORMATION[1 + (i % 6)], 'Wait', 2 + i);
      waiter.x = (team === 0 ? 292 : 876) + (i % 3) * 52;
      waiter.y = 452;
      waiter.celebrate = 0;
      ctx.save(); ctx.translate(waiter.x, waiter.y); ctx.scale(1.25, 1.25); ctx.translate(-waiter.x, -waiter.y);
      drawPlayer(ctx, waiter, { time });
      ctx.restore();
    }
    ctx.save(); ctx.translate(this.keeper.x, this.keeper.y); ctx.scale(1.8, 1.8); ctx.translate(-this.keeper.x, -this.keeper.y);
    drawPlayer(ctx, this.keeper, { time });
    ctx.restore();
    ctx.save(); ctx.translate(this.taker.x, this.taker.y); ctx.scale(1.55, 1.55); ctx.translate(-this.taker.x, -this.taker.y);
    drawPlayer(ctx, this.taker, { controlled: this.turn === 0, time });
    ctx.restore();
    drawBall(ctx, this.ball);
    // Aim reticle
    if (this.phase === 'aim' && this.turn === 0) {
      ctx.strokeStyle = 'rgba(253,224,71,0.75)'; ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.moveTo(SPOT.x, SPOT.y - 8); ctx.lineTo(this.aim.x, this.aim.y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(this.aim.x, this.aim.y, 17 + Math.sin(time * 6) * 2.5, 0, 6.29); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(this.aim.x - 26, this.aim.y); ctx.lineTo(this.aim.x - 8, this.aim.y);
      ctx.moveTo(this.aim.x + 8, this.aim.y); ctx.lineTo(this.aim.x + 26, this.aim.y);
      ctx.moveTo(this.aim.x, this.aim.y - 26); ctx.lineTo(this.aim.x, this.aim.y - 8);
      ctx.moveTo(this.aim.x, this.aim.y + 8); ctx.lineTo(this.aim.x, this.aim.y + 26);
      ctx.stroke();
      text(ctx, 'AIM WITH THE MOUSE · CLICK TO STRIKE · CORNERS SCORE', 640, 700, 19, '#fde047', 'center', 900);
    } else if (this.phase === 'aim') {
      text(ctx, `${this.away.name} TO KICK — YOUR KEEPER READS HIM…`, 640, 700, 19, '#e2e8f0', 'center', 900);
    }
    if (this.phase === 'result' || this.phase === 'done') {
      text(ctx, this.lastResult, 640, 300, 76, this.lastResult === 'GOAL!' ? '#4ade80' : '#f87171', 'center', 900, 2);
    }
    // Shootout score pips
    panel(ctx, 24, 150, 280, 150, 'rgba(15,23,42,0.92)', '#334155', 10);
    [this.home, this.away].forEach((club, team) => {
      const y = 196 + team * 58;
      kitChip(ctx, club, 40, y - 12, 38, 24);
      text(ctx, club.short, 88, y, 22, '#ffffff', 'left', 900);
      for (let i = 0; i < Math.max(5, this.kicks[team].length); i++) {
        const k = this.kicks[team][i];
        ctx.fillStyle = k === undefined ? '#334155' : k ? '#4ade80' : '#f87171';
        ctx.beginPath(); ctx.arc(150 + i * 27, y, 10, 0, 6.29); ctx.fill();
        if (k !== undefined) text(ctx, k ? '✓' : '✗', 150 + i * 27, y + 1, 14, '#0f172a', 'center', 900);
      }
    });
    text(ctx, `SHOOTOUT · ${this.score(0)}–${this.score(1)}`, 40, 172, 15, '#fde047', 'left', 900, 1);
    text(ctx, this.phase === 'done' ? `${(this.winner === 0 ? this.home : this.away).name} WIN IT`
      : this.turn === 0 ? 'YOUR KICK — PICK A CORNER' : `${this.away.short} TO KICK`,
      40, 284, 14.5, '#4ade80', 'left', 900);
    panel(ctx, 976, 150, 280, 150, 'rgba(15,23,42,0.92)', '#fde047', 10);
    text(ctx, 'CROWD METER', 996, 172, 13, '#fde047', 'left', 900, 2);
    text(ctx, `${Math.round(crowd.noise)} · ${crowd.roaring ? 'ROARING' : crowd.label}`, 996, 202, 20, '#ffffff', 'left', 900);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.roundRect(996, 222, 240, 16, 8); ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.roundRect(996, 222, 240 * (crowd.noise / 100), 16, 8); ctx.fill();
    text(ctx, 'Every kick a cup final,', 996, 256, 15, '#cbd5e1', 'left', 700);
    text(ctx, 'the whole ground watching.', 996, 278, 15, '#cbd5e1', 'left', 700);
    text(ctx, FOOTER, W / 2, 762, 16, '#e2e8f0', 'center', 900, 1.5);
  }
}
