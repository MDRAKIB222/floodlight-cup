// The cup run: 8 fictional clubs, quarter-final to final under the lights.
// Other ties are simulated from club ratings; yours is played for real.

import { W, H, text, panel, makeRng } from './config.js';
import { CLUBS } from './clubs.js';
import { kitChip, FOOTER } from './hud.js';

export const ROUND_NAMES = ['QUARTER-FINAL', 'SEMI-FINAL', 'THE FINAL'];

export class Cup {
  constructor(userClubIndex, seed = 99) {
    this.rng = makeRng(seed);
    this.user = userClubIndex;
    // Fixed draw: user meets a rival first, favourites seeded apart.
    const others = CLUBS.map((_, i) => i).filter((i) => i !== userClubIndex);
    for (let i = others.length - 1; i > 0; i--) {
      const j = (this.rng() * (i + 1)) | 0;
      [others[i], others[j]] = [others[j], others[i]];
    }
    this.round = 0;
    this.ties = [
      { home: userClubIndex, away: others[0], score: null, winner: null },
      { home: others[1], away: others[2], score: null, winner: null },
      { home: others[3], away: others[4], score: null, winner: null },
      { home: others[5], away: others[6], score: null, winner: null },
    ];
    this.history = [];
    this.champion = null;
  }

  userTie() { return this.ties.find((t) => t.home === this.user || t.away === this.user); }
  opponent() {
    const t = this.userTie();
    return CLUBS[t.home === this.user ? t.away : t.home];
  }

  simulateTie(tie) {
    const h = CLUBS[tie.home], a = CLUBS[tie.away];
    const edge = (h.rating - a.rating) * 0.09;
    let hs = Math.max(0, Math.round(1.4 + edge + (this.rng() - 0.42) * 2.6));
    let as = Math.max(0, Math.round(1.4 - edge + (this.rng() - 0.42) * 2.6));
    let note = '';
    if (hs === as) {
      if (this.rng() < 0.5) { hs += 1; note = 'golden goal'; }
      else { note = `pens ${3 + ((this.rng() * 3) | 0)}–${2 + ((this.rng() * 2) | 0)}`; if (this.rng() < 0.5) hs += 0, tie.winner = tie.home; else tie.winner = tie.away; }
    }
    tie.score = [hs, as];
    tie.note = note;
    if (tie.winner === null || tie.winner === undefined) tie.winner = hs > as ? tie.home : tie.away;
    return tie;
  }

  // Record the user's result, simulate the rest, advance the bracket.
  completeRound(userScore, userWon, note = '') {
    const tie = this.userTie();
    tie.score = tie.home === this.user ? userScore : [userScore[1], userScore[0]];
    tie.winner = userWon ? this.user : (tie.home === this.user ? tie.away : tie.home);
    tie.note = note;
    for (const t of this.ties) if (t !== tie && !t.score) this.simulateTie(t);
    this.history.push({ round: this.round, ties: this.ties.map((t) => ({ ...t })) });
    if (this.round === 2) {
      this.champion = tie.winner;
      return userWon ? 'champion' : 'out';
    }
    if (!userWon) return 'out';
    const winners = this.ties.map((t) => t.winner);
    this.round += 1;
    this.ties = this.round === 1
      ? [{ home: winners[0], away: winners[1], score: null, winner: null },
         { home: winners[2], away: winners[3], score: null, winner: null }]
      : [{ home: winners[0], away: winners[1], score: null, winner: null }];
    // Keep the user's tie first for the bracket drawing.
    this.ties.sort((a, b) => ((b.home === this.user || b.away === this.user) ? 1 : 0) - ((a.home === this.user || a.away === this.user) ? 1 : 0));
    return 'through';
  }
}

function tieCard(ctx, tie, x, y, w, userIndex, label) {
  panel(ctx, x, y, w, 86, 'rgba(15,23,42,0.92)', '#334155', 10);
  text(ctx, label, x + 14, y + 16, 12, '#94a3b8', 'left', 900, 1.5);
  [tie.home, tie.away].forEach((clubIndex, i) => {
    const club = CLUBS[clubIndex];
    const yy = y + 40 + i * 30;
    kitChip(ctx, club, x + 14, yy - 11, 36, 22);
    const isUser = clubIndex === userIndex;
    text(ctx, club.name + (isUser ? '  ★ YOU' : ''), x + 60, yy, 19, isUser ? '#fde047' : '#f1f5f9', 'left', 900);
    if (tie.score) {
      const won = tie.winner === clubIndex;
      text(ctx, String(tie.score[i]), x + w - 18, yy, 24, won ? '#4ade80' : '#64748b', 'right', 900);
    } else {
      text(ctx, `${club.style} · ${club.rating}`, x + w - 14, yy, 14, '#7dd3fc', 'right', 800);
    }
  });
  if (tie.note) text(ctx, tie.note, x + w / 2, y + 80, 12.5, '#fda4af', 'center', 800);
}

export function drawBracket(ctx, cup, weather, time) {
  // Night stadium backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#070b16'); grad.addColorStop(0.55, '#0b1e3a'); grad.addColorStop(1, '#14532d');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  for (const fx of [90, W - 90]) {
    const g = ctx.createRadialGradient(fx, 70, 8, fx, 70, 260);
    g.addColorStop(0, 'rgba(255,246,200,0.5)'); g.addColorStop(1, 'rgba(255,246,200,0)');
    ctx.fillStyle = g; ctx.fillRect(fx - 260, 0, 520, 340);
  }
  text(ctx, 'FLOODLIGHT CUP', W / 2, 52, 54, '#fde047', 'center', 900, 3);
  text(ctx, 'chain passes to wake the crowd — noise is your extra man', W / 2, 92, 20, '#e2e8f0', 'center', 800);
  text(ctx, `${ROUND_NAMES[cup.round]} · TONIGHT: ${weather.chip}`, W / 2, 122, 17, '#7dd3fc', 'center', 900, 1);

  // Past rounds, small, on the left; tonight's ties big in the middle.
  let y = 148;
  if (cup.history.length) panel(ctx, 28, 140, 330, 150, 'rgba(15,23,42,0.88)', '#334155', 12);
  for (const past of cup.history) {
    text(ctx, ROUND_NAMES[past.round] + ' — RESULTS', 40, y + 8, 13, '#94a3b8', 'left', 900, 1.5);
    y += 22;
    for (const tie of past.ties) {
      const h = CLUBS[tie.home], a = CLUBS[tie.away];
      text(ctx, `${h.short} ${tie.score[0]}–${tie.score[1]} ${a.short}${tie.note ? ' (' + tie.note + ')' : ''}`,
        40, y + 8, 16, tie.winner === cup.user ? '#4ade80' : '#cbd5e1', 'left', 800);
      y += 24;
    }
    y += 12;
  }
  if (!cup.history.length) {
    text(ctx, 'THE DRAW', 40, 156, 13, '#94a3b8', 'left', 900, 1.5);
    CLUBS.forEach((club, i) => {
      kitChip(ctx, club, 40, 172 + i * 34, 34, 21);
      text(ctx, `${club.name} · ${club.town}`, 84, 183 + i * 34, 15.5, i === cup.user ? '#fde047' : '#e2e8f0', 'left', 800);
    });
  }

  const tx = 430, tw = 520;
  cup.ties.forEach((tie, i) => {
    const isUser = tie.home === cup.user || tie.away === cup.user;
    tieCard(ctx, tie, tx, 148 + i * 104, tw, cup.user,
      isUser ? `${ROUND_NAMES[cup.round]} · YOUR TIE` : `${ROUND_NAMES[cup.round]} · TIE ${i + 1}`);
  });

  // Next-opponent scout card
  const opp = cup.opponent();
  const sx = 982;
  panel(ctx, sx, 148, 262, 400, 'rgba(15,23,42,0.94)', '#fde047', 12);
  text(ctx, 'SCOUT REPORT', sx + 131, 172, 15, '#fde047', 'center', 900, 2);
  ctx.save();
  ctx.translate(sx + 131, 216);
  ctx.fillStyle = opp.kit.shirt;
  ctx.beginPath();
  ctx.moveTo(-26, -26); ctx.lineTo(-44, -12); ctx.lineTo(-34, 4); ctx.lineTo(-26, -2);
  ctx.lineTo(-26, 28); ctx.lineTo(26, 28); ctx.lineTo(26, -2); ctx.lineTo(34, 4);
  ctx.lineTo(44, -12); ctx.lineTo(26, -26); ctx.quadraticCurveTo(0, -14, -26, -26);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = opp.kit.trim;
  if (opp.kit.pattern === 'stripes') { ctx.fillRect(-16, -22, 8, 50); ctx.fillRect(6, -22, 8, 50); }
  else if (opp.kit.pattern === 'sash') { ctx.save(); ctx.rotate(-0.6); ctx.fillRect(-40, -5, 80, 10); ctx.restore(); }
  else if (opp.kit.pattern === 'hoops') { ctx.fillRect(-26, -10, 52, 8); ctx.fillRect(-26, 8, 52, 8); }
  else if (opp.kit.pattern === 'halves') ctx.fillRect(0, -26, 26, 54);
  text(ctx, opp.short, 0, 6, 17, opp.kit.shirt === '#f8fafc' ? '#111827' : '#ffffff', 'center', 900);
  ctx.restore();
  text(ctx, opp.name, sx + 131, 262, 21, '#ffffff', 'center', 900);
  text(ctx, `${opp.town} · rated ${opp.rating}`, sx + 131, 288, 15, '#94a3b8', 'center', 800);
  text(ctx, `STYLE: ${opp.style}`, sx + 131, 320, 19, '#7dd3fc', 'center', 900);
  const scout = {
    PRESSING: 'They hunt in pairs.\nPass early, pass often —\nthe chain is the escape.',
    POSSESSION: 'They keep the ball.\nPress on the bad touch,\nthen make the crowd roar.',
    COUNTER: 'Three passes and gone.\nKeep a spare man back\nand tackle the first runner.',
    DIRECT: 'Long ball, loud crowd.\nWin the second ball and\nshoot before they set.',
  }[opp.style];
  scout.split('\n').forEach((line, i) => text(ctx, line, sx + 131, 356 + i * 24, 16, '#e2e8f0', 'center', 700));
  text(ctx, `"${opp.motto}"`, sx + 131, 478, 14.5, '#fda4af', 'center', 700);
  text(ctx, 'ENTER / CLICK — KICK OFF', sx + 131, 518, 17, '#4ade80', 'center', 900);


  // Bottom band: the road, all eight clubs, and how the noise pays.
  panel(ctx, 40, 470, 560, 262, 'rgba(15,23,42,0.92)', '#334155', 12);
  text(ctx, 'ALL EIGHT CLUBS', 64, 496, 15, '#fde047', 'left', 900, 2);
  CLUBS.forEach((club, i) => {
    const cx = 64 + (i % 2) * 282, cy = 524 + Math.floor(i / 2) * 50;
    kitChip(ctx, club, cx, cy - 13, 42, 26);
    text(ctx, club.name, cx + 52, cy - 6, 16.5, i === cup.user ? '#fde047' : '#f1f5f9', 'left', 900);
    text(ctx, `${club.town} · ${club.style} · ${club.rating}`, cx + 52, cy + 13, 13, '#94a3b8', 'left', 800);
  });

  panel(ctx, 624, 470, 326, 262, 'rgba(15,23,42,0.92)', '#334155', 12);
  text(ctx, 'HOW THE NOISE PAYS', 648, 496, 15, '#fde047', 'left', 900, 2);
  const pays = [
    ['Completed pass', '+noise, chain grows'],
    ['6 / 10 / 14-pass move', 'wakes · roars · deafening'],
    ['Tackle won', '+9 noise'],
    ['Shot on target', '+8 noise'],
    ['Lose the ball', 'chain dies, −16 noise'],
    ['ROARING (62+)', '+PACE +SHOT'],
  ];
  pays.forEach(([a, b], i) => {
    const y = 530 + i * 34;
    text(ctx, a, 648, y, 15, i === 5 ? '#4ade80' : '#e2e8f0', 'left', 900);
    text(ctx, b, 926, y, 14, '#7dd3fc', 'right', 800);
  });

  panel(ctx, 974, 566, 266, 166, 'rgba(15,23,42,0.92)', '#334155', 12);
  text(ctx, 'THE ROAD', 998, 590, 15, '#fde047', 'left', 900, 2);
  ROUND_NAMES.forEach((name, i) => {
    const y = 624 + i * 36;
    const done = i < cup.round, now = i === cup.round;
    ctx.fillStyle = done ? '#4ade80' : now ? '#fde047' : '#334155';
    ctx.beginPath(); ctx.arc(1012, y, 9, 0, 6.29); ctx.fill();
    text(ctx, done ? '✓' : String(i + 1), 1012, y + 1, 12, '#0f172a', 'center', 900);
    text(ctx, name, 1032, y, 16, now ? '#fde047' : '#e2e8f0', 'left', 900);
    if (i < 2) { ctx.strokeStyle = '#475569'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(1012, y + 10); ctx.lineTo(1012, y + 26); ctx.stroke(); }
  });

  text(ctx, FOOTER, W / 2, 762, 16, '#cbd5e1', 'center', 900, 1.5);
  text(ctx, 'WASD move · CLICK pass · Q through · hold RIGHT shoot · SHIFT sprint · SPACE press · E switch', W / 2, 788, 15, '#94a3b8', 'center', 800);
}
