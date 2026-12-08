// FLOODLIGHT CUP — chain passes to wake the crowd: noise is your extra man.
// A 7v7 floodlit soccer cup: 8 fictional clubs, 3 weathers, stamina and
// pressing, a crowd meter that pays pace and shot power, golden goal and
// penalties. Plain canvas, no library, no network. Keyboard + mouse.

import { W, H, WEATHERS, text, panel, clamp } from './config.js';
import { CLUBS } from './clubs.js';
import { Input } from './input.js';
import { Sound } from './sound.js';
import { createMatch, updateMatch, resumeAfterBreak, matchMinute } from './match-engine.js';
import { drawStadium, drawWeather } from './pitch.js';
import { drawPlayer, drawBall } from './players.js';
import { drawTopBar, drawBottomBar, drawBanner, drawAim, kitChip, FOOTER } from './hud.js';
import { Cup, drawBracket, ROUND_NAMES } from './cup-bracket.js';
import { Shootout } from './penalties.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const sound = new Sound();
const statusEl = document.getElementById('status');

const game = {
  screen: 'title',           // title | bracket | match | pens | end
  cup: null,
  match: null,
  pens: null,
  weather: WEATHERS[0],
  seed: 20261207,
  time: 0,
  frozen: false,             // staged screenshot scenes
  endTitle: '', endSub: '',
  attract: null,
};
game.attract = createMatch(CLUBS[0], CLUBS[1], WEATHERS[0], 42, 'FLOODLIGHT CUP');
game.attract.aiVsAi = true;
game.attract.crowd.noise = 74;
game.attract.crowd.chain = 8;

function say(msg) { if (statusEl) statusEl.textContent = msg; }

function startCup(clubIndex) {
  game.cup = new Cup(clubIndex, game.seed + clubIndex * 131);
  game.weather = WEATHERS[(game.seed + clubIndex) % WEATHERS.length];
  game.screen = 'bracket';
  sound.unlock(); sound.uiClick();
  say(`Floodlight Cup. You are ${CLUBS[clubIndex].name}. ${ROUND_NAMES[0]} against ${game.cup.opponent().name}.`);
}

function kickOff() {
  const tie = game.cup.userTie();
  const home = CLUBS[game.cup.user];
  const away = game.cup.opponent();
  game.match = createMatch(home, away, game.weather, game.seed + game.cup.round * 977, ROUND_NAMES[game.cup.round]);
  game.screen = 'match';
  sound.unlock(); sound.whistle(1);
  game.match.crowd.announce(`${ROUND_NAMES[game.cup.round]} · ${home.short} v ${away.short}`,
    `${game.weather.chip} · chain passes to wake the crowd`);
  say(`Kick off. ${home.name} versus ${away.name}.`);
}

function finishTie(userWon, note) {
  const m = game.match;
  const result = game.cup.completeRound([...m.score], userWon, note);
  game.weather = WEATHERS[(game.seed + game.cup.round * 7 + game.cup.user) % WEATHERS.length];
  if (result === 'champion') {
    game.screen = 'end';
    game.endTitle = 'CHAMPIONS OF THE FLOODLIGHT CUP';
    game.endSub = `${CLUBS[game.cup.user].name} lift the trophy under the lights — the crowd was the extra man all night.`;
    sound.goalRoar();
  } else if (result === 'out') {
    game.screen = 'end';
    game.endTitle = 'OUT OF THE CUP';
    game.endSub = `${CLUBS[game.cup.user].name} fall in the ${ROUND_NAMES[game.cup.round].toLowerCase()}. The crowd applauds them off.`;
  } else {
    game.screen = 'bracket';
  }
  say(game.endTitle || `Through to the ${ROUND_NAMES[game.cup.round]}.`);
}

function update(dt) {
  game.time += dt;
  if (game.frozen) {
    if (game.match) game.match.crowd.update(dt * 0.25);
    input.drain();
    return;
  }
  if (game.screen === 'title') {
    updateMatch(game.attract, dt, null, null);
    if (game.attract.phase === 'fulltime' || game.attract.phase === 'halftime') {
      game.attract = createMatch(CLUBS[(Math.random() * 8) | 0], CLUBS[(Math.random() * 8) | 0], WEATHERS[(Math.random() * 3) | 0], (Math.random() * 9999) | 0, 'FLOODLIGHT CUP');
      game.attract.aiVsAi = true;
      game.attract.crowd.noise = 70;
    }
    for (const ev of input.drain()) {
      if (ev.type === 'click') {
        const i = clubCardAt(ev.x, ev.y);
        if (i !== null) startCup(i);
      } else if (ev.type === 'key' && ev.key >= '1' && ev.key <= '8') startCup(Number(ev.key) - 1);
    }
  } else if (game.screen === 'bracket') {
    for (const ev of input.drain()) {
      if (ev.type === 'click' || (ev.type === 'key' && (ev.key === 'enter' || ev.key === ' '))) kickOff();
    }
  } else if (game.screen === 'match') {
    const m = game.match;
    if (m.phase === 'halftime' || m.phase === 'golden-intro') {
      m.phaseT -= dt;
      m.crowd.update(dt);
      const advance = input.drain().some((e) => e.type === 'click' || (e.type === 'key' && e.key === 'enter'));
      if (m.phaseT <= 0 || advance) { resumeAfterBreak(m); sound.whistle(1); }
    } else if (m.phase === 'fulltime') {
      m.crowd.update(dt);
      const advance = input.drain().some((e) => e.type === 'click' || (e.type === 'key' && e.key === 'enter'));
      if (advance) {
        if (m.winner === null) {
          game.pens = new Shootout(m.home, m.away, game.seed + game.cup.round * 31);
          game.screen = 'pens';
          sound.whistle(1);
          say('Penalties. Aim with the mouse, click to strike.');
        } else {
          finishTie(m.winner === 0, m.golden ? 'golden goal' : '');
        }
      }
    } else {
      updateMatch(m, dt, input, sound);
    }
  } else if (game.screen === 'pens') {
    game.match.crowd.update(dt);
    const done = game.pens.update(dt, input, sound);
    if (done === 'done') {
      const p = game.pens;
      game.match.crowd.announce('SHOOTOUT SETTLED', `${p.home.short} ${p.score(0)}–${p.score(1)} ${p.away.short} on penalties`);
      finishTie(p.winner === 0, `pens ${p.score(0)}–${p.score(1)}`);
    }
  } else if (game.screen === 'end') {
    for (const ev of input.drain()) {
      if (ev.type === 'click' || (ev.type === 'key' && ev.key === 'enter')) game.screen = 'title';
    }
  }
}

function clubCardAt(x, y) {
  for (let i = 0; i < 8; i++) {
    const cx = 56 + (i % 4) * 302, cy = 478 + Math.floor(i / 4) * 118;
    if (x >= cx && x <= cx + 284 && y >= cy && y <= cy + 104) return i;
  }
  return null;
}

function drawMatchScene(ctx, state) {
  drawStadium(ctx, state, game.time);
  drawAim(ctx, state, input, game.time);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    drawPlayer(ctx, p, {
      controlled: !state.aiVsAi && p === state.controlled,
      hasBall: state.ball.owner === p,
      time: game.time,
    });
  }
  drawBall(ctx, state.ball);
  drawWeather(ctx, state.weather, game.time);
  state.crowd.drawConfetti(ctx);
  drawTopBar(ctx, state);
  drawBottomBar(ctx, state);
  drawBanner(ctx, state, game.time);
  if (state.phase === 'goal' && state.lastScorer) {
    text(ctx, 'GOAL!', W / 2, 330, 104, '#fde047', 'center', 900, 4);
    text(ctx, `${state.lastScorer.name.toUpperCase()} · ${matchMinute(state)}' · ${state.home.short} ${state.score[0]}–${state.score[1]} ${state.away.short}`,
      W / 2, 398, 27, '#ffffff', 'center', 900);
  }
}

function drawStatsCard(ctx, state) {
  const possTotal = state.stats.poss[0] + state.stats.poss[1] || 1;
  const poss = Math.round((state.stats.poss[0] / possTotal) * 100);
  const passPct = state.stats.passes[0] ? Math.round((state.stats.passOk[0] / state.stats.passes[0]) * 100) : 0;
  panel(ctx, 340, 196, 600, 392, 'rgba(7,11,22,0.94)', '#fde047', 14);
  const title = state.phase === 'halftime' ? 'HALF-TIME'
    : state.phase === 'golden-intro' ? 'GOLDEN GOAL'
    : state.winner === null ? 'FULL-TIME · LEVEL — PENALTIES' : 'FULL-TIME';
  text(ctx, title, W / 2, 238, 40, '#fde047', 'center', 900, 2);
  kitChip(ctx, state.home, 430, 268, 52, 32);
  text(ctx, `${state.home.short}  ${state.score[0]}–${state.score[1]}  ${state.away.short}`, W / 2, 286, 38, '#ffffff', 'center', 900);
  kitChip(ctx, state.away, 798, 268, 52, 32);
  const rows = [
    ['POSSESSION', `${poss}%`, `${100 - poss}%`],
    ['SHOTS (ON TARGET)', `${state.stats.shots[0]} (${state.stats.onTarget[0]})`, `${state.stats.shots[1]} (${state.stats.onTarget[1]})`],
    ['PASS ACCURACY', `${passPct}% · ${state.stats.passOk[0]}/${state.stats.passes[0]}`, '—'],
    ['BEST PASS CHAIN', `${state.crowd.bestChain} passes`, '—'],
    ['TACKLES WON', `${state.stats.tackles[0]}`, `${state.stats.tackles[1]}`],
    ['CHANCE QUALITY', state.stats.chance[0].toFixed(2), state.stats.chance[1].toFixed(2)],
  ];
  rows.forEach(([label, a, b], i) => {
    const y = 340 + i * 34;
    text(ctx, label, W / 2, y, 15, '#94a3b8', 'center', 900, 1.5);
    text(ctx, a, 520, y, 20, '#4ade80', 'right', 900);
    text(ctx, b, 760, y, 20, '#fca5a5', 'left', 900);
  });
  const scorers = state.scorers.map((s) => `${s.name} ${s.minute}'${s.golden ? ' (golden)' : ''}`).join(' · ');
  if (scorers) text(ctx, scorers, W / 2, 552, 16, '#e2e8f0', 'center', 800);
  text(ctx, 'ENTER / CLICK — CONTINUE', W / 2, 578, 17, '#7dd3fc', 'center', 900);
}

function drawTitle(ctx) {
  drawStadium(ctx, game.attract, game.time);
  for (const p of [...game.attract.players].sort((a, b) => a.y - b.y)) {
    drawPlayer(ctx, p, { hasBall: game.attract.ball.owner === p, time: game.time });
  }
  drawBall(ctx, game.attract.ball);
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(7,11,22,0.78)');
  shade.addColorStop(0.55, 'rgba(7,11,22,0.62)');
  shade.addColorStop(1, 'rgba(7,11,22,0.88)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'FLOODLIGHT CUP', W / 2, 132, 92, '#fde047', 'center', 900, 4);
  text(ctx, 'CHAIN PASSES TO WAKE THE CROWD — NOISE IS YOUR EXTRA MAN', W / 2, 196, 26, '#ffffff', 'center', 900, 1);
  text(ctx, '7v7 under the lights · stamina and pressing · a roaring crowd pays pace and shot power', W / 2, 232, 20, '#cbd5e1', 'center', 800);
  text(ctx, 'PICK YOUR CLUB — CLICK OR KEYS 1–8', W / 2, 452, 20, '#7dd3fc', 'center', 900, 2);
  CLUBS.forEach((club, i) => {
    const cx = 56 + (i % 4) * 302, cy = 478 + Math.floor(i / 4) * 118;
    const hover = clubCardAt(input.mouse.x, input.mouse.y) === i;
    panel(ctx, cx, cy, 284, 104, hover ? 'rgba(30,41,59,0.97)' : 'rgba(15,23,42,0.94)', hover ? '#fde047' : '#334155', 12);
    kitChip(ctx, club, cx + 16, cy + 16, 56, 36);
    text(ctx, `${i + 1}`, cx + 262, cy + 24, 18, '#64748b', 'right', 900);
    text(ctx, club.name, cx + 84, cy + 30, 20, '#ffffff', 'left', 900);
    text(ctx, `${club.town} · ${club.style} · ${club.rating}`, cx + 16, cy + 68, 15, '#7dd3fc', 'left', 800);
    text(ctx, club.motto, cx + 16, cy + 90, 13.5, '#94a3b8', 'left', 700);
  });
  text(ctx, FOOTER, W / 2, 742, 16, '#cbd5e1', 'center', 900, 1.5);
  text(ctx, 'WASD move · mouse aim · CLICK pass · Q through · hold RIGHT shoot · SHIFT sprint · SPACE press/tackle · E switch', W / 2, 768, 15, '#94a3b8', 'center', 800);
}

function drawEnd(ctx) {
  drawMatchScene(ctx, game.match || game.attract);
  ctx.fillStyle = 'rgba(7,11,22,0.62)';
  ctx.fillRect(0, 62, W, 644);
  const champ = game.cup && game.cup.champion === game.cup.user;
  if (champ) {
    // Trophy: cup, handles, stem, base — drawn, not copied.
    ctx.save();
    ctx.translate(W / 2, 300);
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(-58, -86); ctx.lineTo(58, -86); ctx.lineTo(44, 6); ctx.quadraticCurveTo(0, 34, -44, 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.arc(-66, -58, 26, Math.PI * 0.4, Math.PI * 1.45); ctx.stroke();
    ctx.beginPath(); ctx.arc(66, -58, 26, -Math.PI * 0.45, Math.PI * 0.6); ctx.stroke();
    ctx.fillRect(-9, 26, 18, 34);
    ctx.fillRect(-44, 60, 88, 16);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.moveTo(-58, -86); ctx.lineTo(-30, -86); ctx.lineTo(-38, 2); ctx.quadraticCurveTo(-48, -30, -58, -86); ctx.fill();
    text(ctx, '★', 0, -38, 44, '#92400e', 'center', 900);
    ctx.restore();
  }
  text(ctx, game.endTitle, W / 2, champ ? 452 : 330, 46, '#fde047', 'center', 900, 2);
  text(ctx, game.endSub, W / 2, champ ? 500 : 386, 20, '#e2e8f0', 'center', 800);
  if (game.cup) {
    let y = champ ? 544 : 440;
    for (const past of game.cup.history) {
      const tie = past.ties.find((t) => t.home === game.cup.user || t.away === game.cup.user);
      if (tie && tie.score) {
        text(ctx, `${ROUND_NAMES[past.round]}: ${CLUBS[tie.home].short} ${tie.score[0]}–${tie.score[1]} ${CLUBS[tie.away].short}${tie.note ? ' (' + tie.note + ')' : ''}`,
          W / 2, y, 19, tie.winner === game.cup.user ? '#4ade80' : '#fca5a5', 'center', 900);
        y += 30;
      }
    }
  }
  text(ctx, 'ENTER / CLICK — NEW CUP RUN', W / 2, 672, 18, '#7dd3fc', 'center', 900);
  text(ctx, FOOTER, W / 2, 762, 16, '#cbd5e1', 'center', 900, 1.5);
}

function draw() {
  if (game.screen === 'title') drawTitle(ctx);
  else if (game.screen === 'bracket') drawBracket(ctx, game.cup, game.weather, game.time);
  else if (game.screen === 'match') {
    drawMatchScene(ctx, game.match);
    if (['halftime', 'golden-intro', 'fulltime'].includes(game.match.phase)) drawStatsCard(ctx, game.match);
  } else if (game.screen === 'pens') {
    game.pens.draw(ctx, game.match.crowd, game.time);
    game.match.crowd.drawConfetti(ctx);
  } else if (game.screen === 'end') drawEnd(ctx);
}

// Staged screenshot scenes (?shot=cover|goal|cup|pens) render the real game
// in a fixed, readable state — see shots.js.
const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) stageShot(shotName, game, { createMatch, Cup, Shootout, CLUBS, WEATHERS, ROUND_NAMES });

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
