// The HUD: scorebug and clock always on, the crowd meter with its chain,
// stamina, possession and shots, a formation mini-map, the mechanic banner
// and the content-count footer. Dense on purpose — systems you can read.

import { W, H, PITCH, CENTRE, clamp, text, panel } from './config.js';
import { matchMinute } from './match-engine.js';

export const FOOTER = '8 CLUBS · 3 WEATHERS · 7v7 CUP · GOLDEN GOAL + PENALTIES · CROWD METER · STAMINA + PRESSING';

function kitChip(ctx, club, x, y, w = 34, h = 22) {
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.clip();
  ctx.fillStyle = club.kit.shirt; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = club.kit.trim;
  if (club.kit.pattern === 'stripes') { ctx.fillRect(x + 6, y, 6, h); ctx.fillRect(x + 20, y, 6, h); }
  else if (club.kit.pattern === 'hoops') { ctx.fillRect(x, y + 5, w, 5); ctx.fillRect(x, y + 14, w, 5); }
  else if (club.kit.pattern === 'halves') ctx.fillRect(x + w / 2, y, w / 2, h);
  else if (club.kit.pattern === 'sash') {
    ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(-0.6); ctx.fillRect(-w, -4, w * 2, 8); ctx.restore();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.stroke();
}
export { kitChip };

export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(7,11,22,0.94)';
  ctx.fillRect(0, 0, W, 62);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(0, 62, W, 3);
  // Scorebug
  panel(ctx, 12, 8, 392, 46, '#0f172a', '#334155');
  kitChip(ctx, state.home, 20, 22);
  text(ctx, state.home.short, 62, 32, 24, '#ffffff', 'left', 900);
  text(ctx, `${state.score[0]}–${state.score[1]}`, 132, 32, 30, '#fde047', 'left', 900);
  kitChip(ctx, state.away, 196, 22);
  text(ctx, state.away.short, 238, 32, 24, '#ffffff', 'left', 900);
  const clock = state.golden ? 'GOLDEN GOAL' : `${matchMinute(state)}' ${state.half === 1 ? '1ST' : '2ND'}`;
  text(ctx, clock, 392, 32, 22, '#7dd3fc', 'right', 900);
  text(ctx, state.roundLabel, 62, 15.5, 10.5, '#94a3b8', 'left', 800, 1);

  // Crowd meter — the hook, centre stage
  const mx = 424, mw = 430;
  panel(ctx, mx, 8, mw, 46, '#0f172a', state.crowd.roaring ? '#fde047' : '#334155');
  text(ctx, 'CROWD METER', mx + 12, 20, 13, '#fde047', 'left', 900, 1);
  text(ctx, state.crowd.label, mx + mw - 12, 20, 13, state.crowd.roaring ? '#fde047' : '#cbd5e1', 'right', 900);
  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.roundRect(mx + 12, 30, mw - 24, 15, 7); ctx.fill();
  const frac = state.crowd.noise / 100;
  const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  grad.addColorStop(0, '#38bdf8'); grad.addColorStop(0.62, '#facc15'); grad.addColorStop(1, '#f97316');
  ctx.fillStyle = grad;
  if (frac > 0.01) { ctx.beginPath(); ctx.roundRect(mx + 12, 30, (mw - 24) * frac, 15, 7); ctx.fill(); }
  // Roaring threshold tick
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(mx + 12 + (mw - 24) * 0.62 - 1, 27, 2.5, 21);
  const numX = mx + 12 + (mw - 24) * clamp(frac, 0.06, 0.93);
  ctx.fillStyle = 'rgba(7,11,22,0.85)';
  ctx.beginPath(); ctx.roundRect(numX - 15, 30.5, 30, 14, 7); ctx.fill();
  text(ctx, `${Math.round(state.crowd.noise)}`, numX, 38, 12.5, '#ffffff', 'center', 900);
  if (state.crowd.chain >= 2) {
    text(ctx, `${state.crowd.chain}-PASS CHAIN`, mx + 196, 20, 13.5, '#4ade80', 'center', 900);
  }

  // Weather + match stats
  const possTotal = state.stats.poss[0] + state.stats.poss[1] || 1;
  const poss = Math.round((state.stats.poss[0] / possTotal) * 100);
  panel(ctx, 874, 8, 394, 46, '#0f172a', '#334155');
  text(ctx, state.weather.chip, 886, 20, 14.5, '#7dd3fc', 'left', 900);
  text(ctx, `POSS ${poss}% · SHOTS ${state.stats.shots[0]}–${state.stats.shots[1]} · PASS ${state.stats.passOk[0]}/${state.stats.passes[0]}`, 886, 42, 15, '#e2e8f0', 'left', 800);
}

export function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(7,11,22,0.94)';
  ctx.fillRect(0, 706, W, 94);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(0, 706, W, 3);
  const p = state.controlled;
  // Controlled player + stamina
  panel(ctx, 12, 716, 330, 52, '#0f172a', '#334155');
  kitChip(ctx, state.home, 20, 731, 30, 20);
  text(ctx, `${p.number} ${p.name.toUpperCase()} · ${p.slot.role}`, 58, 732, 17, '#ffffff', 'left', 900);
  text(ctx, 'STAMINA', 58, 754, 11, '#94a3b8', 'left', 800, 1);
  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.roundRect(122, 747, 200, 12, 6); ctx.fill();
  ctx.fillStyle = p.stamina > 0.35 ? '#4ade80' : '#f87171';
  if (p.stamina > 0.01) { ctx.beginPath(); ctx.roundRect(122, 747, 200 * p.stamina, 12, 6); ctx.fill(); }

  // Controls line
  text(ctx, 'WASD move · mouse aim · CLICK pass · Q through · hold RIGHT shoot',
    362, 726, 16, '#e2e8f0', 'left', 800);
  text(ctx, 'SHIFT sprint · SPACE press/tackle · E switch — chained passes wake the crowd',
    362, 750, 15.5, '#fde047', 'left', 800);

  // Formation mini-map
  const mm = { x: 1072, y: 714, w: 196, h: 56 };
  panel(ctx, mm.x - 6, mm.y - 4, mm.w + 12, mm.h + 12, '#0f172a', '#334155');
  ctx.fillStyle = '#166534';
  ctx.fillRect(mm.x, mm.y, mm.w, mm.h);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.4;
  ctx.strokeRect(mm.x, mm.y, mm.w, mm.h);
  ctx.beginPath(); ctx.moveTo(mm.x + mm.w / 2, mm.y); ctx.lineTo(mm.x + mm.w / 2, mm.y + mm.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(mm.x + mm.w / 2, mm.y + mm.h / 2, 10, 0, 6.29); ctx.stroke();
  for (const pl of state.players) {
    const x = mm.x + ((pl.x - PITCH.x) / PITCH.w) * mm.w;
    const y = mm.y + ((pl.y - PITCH.y) / PITCH.h) * mm.h;
    ctx.fillStyle = pl === p ? '#fde047' : pl.team === 0 ? state.home.kit.shirt : state.away.kit.shirt;
    ctx.beginPath(); ctx.arc(clamp(x, mm.x + 3, mm.x + mm.w - 3), clamp(y, mm.y + 3, mm.y + mm.h - 3), pl === p ? 4 : 3.2, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.8; ctx.stroke();
  }
  const bx = mm.x + ((state.ball.x - PITCH.x) / PITCH.w) * mm.w;
  const by = mm.y + ((state.ball.y - PITCH.y) / PITCH.h) * mm.h;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(clamp(bx, mm.x + 2, mm.x + mm.w - 2), clamp(by, mm.y + 2, mm.y + mm.h - 2), 2.6, 0, 6.29); ctx.fill();

  // Content-count footer
  text(ctx, FOOTER, W / 2, 786, 15, '#94a3b8', 'center', 900, 1.5);
}

export function drawBanner(ctx, state, time) {
  const crowd = state.crowd;
  if (crowd.bannerT <= 0 || !crowd.banner || state.phase === 'goal') return;
  const a = clamp(crowd.bannerT / 0.5, 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  const w = Math.max(500, crowd.banner.length * 19.5 + 76);
  panel(ctx, CENTRE.x - w / 2, 162, w, crowd.bannerSub ? 64 : 46, 'rgba(7,11,22,0.88)', '#fde047', 10);
  text(ctx, crowd.banner, CENTRE.x, crowd.bannerSub ? 184 : 185, 28, '#fde047', 'center', 900, 0.5);
  if (crowd.bannerSub) text(ctx, crowd.bannerSub, CENTRE.x, 210, 16, '#e2e8f0', 'center', 800);
  ctx.restore();
}

// Aim arrow, pass-option rings and the shot-charge arc around the carrier.
export function drawAim(ctx, state, input, time) {
  const p = state.controlled;
  if (state.aiVsAi || state.ball.owner !== p) return;
  for (const m of state.players) {
    if (m.team !== 0 || m === p || m.isKeeper) continue;
    ctx.strokeStyle = `rgba(253,224,71,${0.45 + Math.sin(time * 5) * 0.2})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(m.x, m.y + 3, 16, 6.5, 0, 0, 6.29); ctx.stroke();
  }
  const aim = Math.atan2(input.mouse.y - p.y, input.mouse.x - p.x);
  const len = 64 + (state.shotCharge > 0 ? state.shotCharge * 90 : 0);
  ctx.strokeStyle = state.shotCharge > 0 ? '#f97316' : 'rgba(255,255,255,0.9)';
  ctx.lineWidth = state.shotCharge > 0 ? 5 : 3;
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(aim) * 22, p.y - 14 + Math.sin(aim) * 22);
  ctx.lineTo(p.x + Math.cos(aim) * len, p.y - 14 + Math.sin(aim) * len);
  ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle;
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(aim) * (len + 12), p.y - 14 + Math.sin(aim) * (len + 12));
  ctx.lineTo(p.x + Math.cos(aim + 2.6) * 12 + Math.cos(aim) * len, p.y - 14 + Math.sin(aim + 2.6) * 12 + Math.sin(aim) * len);
  ctx.lineTo(p.x + Math.cos(aim - 2.6) * 12 + Math.cos(aim) * len, p.y - 14 + Math.sin(aim - 2.6) * 12 + Math.sin(aim) * len);
  ctx.closePath(); ctx.fill();
  if (state.shotCharge > 0) {
    ctx.strokeStyle = '#f97316'; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 16, 34, -Math.PI / 2, -Math.PI / 2 + state.shotCharge * Math.PI * 2);
    ctx.stroke();
    text(ctx, 'SHOT POWER', p.x, p.y - 62, 13, '#fdba74', 'center', 900, 1);
  }
}
