// The match engine: 7v7, two 90-second halves, pass / through-ball /
// charged shot / press-and-tackle, stamina, team AI that shapes a move,
// keepers who dive, throw-ins, corners, golden goal. The crowd meter
// (crowd-meter.js) pays pace and shot power for chained passes.

import { PITCH, CENTRE, HALF_SECONDS, GOLDEN_SECONDS, clamp, dist, angleTo, makeRng } from './config.js';
import { FORMATION, SURNAMES } from './clubs.js';
import { Player } from './players.js';
import { Ball } from './ball-physics.js';
import { CrowdMeter } from './crowd-meter.js';

const BASE_SPEED = 238;

export function formationSpot(team, slot) {
  const fx = team === 0 ? slot.x : 1 - slot.x;
  return { x: PITCH.x + fx * PITCH.w, y: PITCH.y + slot.y * PITCH.h };
}

export function createMatch(home, away, weather, seed = 7, roundLabel = 'QUARTER-FINAL') {
  const rng = makeRng(seed);
  const players = [];
  [home, away].forEach((club, team) => {
    FORMATION.forEach((slot, i) => {
      const name = SURNAMES[(seed + team * 7 + i * 3) % SURNAMES.length];
      const p = new Player(team, club, slot, name, [1, 3, 2, 8, 11, 7, 9][i]);
      const spot = formationSpot(team, slot);
      p.x = spot.x; p.y = spot.y; p.homeX = spot.x; p.homeY = spot.y;
      players.push(p);
    });
  });
  const state = {
    home, away, weather, players, rng, roundLabel,
    ball: new Ball(),
    crowd: new CrowdMeter(),
    score: [0, 0],
    half: 1, clock: 0, phase: 'play', phaseT: 0,
    controlled: players[6],           // home striker
    shotCharge: -1,                   // -1 idle, 0..1 charging
    passTarget: null, passFrom: null,
    stats: { poss: [0, 0], shots: [0, 0], onTarget: [0, 0], passes: [0, 0], passOk: [0, 0], tackles: [0, 0], chance: [0, 0] },
    scorers: [],
    lastScorer: null,
    kickoffTeam: 0,
    golden: false,
    winner: null,
    aiVsAi: false,
    tackleCooldown: 0,
    aiDecisionT: 0,
    restartLabel: '',
  };
  kickoff(state, 0);
  return state;
}

export function matchMinute(state) {
  if (state.golden) return 90;
  const frac = clamp(state.clock / HALF_SECONDS, 0, 1);
  return state.half === 1 ? Math.floor(frac * 45) : 45 + Math.floor(frac * 45);
}

function kickoff(state, team) {
  for (const p of state.players) {
    const spot = formationSpot(p.team, p.slot);
    p.x = spot.x; p.y = spot.y; p.vx = 0; p.vy = 0;
    p.stamina = Math.min(1, p.stamina + 0.35);
  }
  state.ball.reset();
  const striker = state.players[team * 7 + 6];
  striker.x = CENTRE.x + (team === 0 ? -24 : 24);
  striker.y = CENTRE.y;
  state.ball.owner = striker;
  state.ball.lastTouch = team;
  state.passTarget = null;
  if (team === 0 && !state.aiVsAi) state.controlled = striker;
}

function teamPlayers(state, team) { return state.players.filter((p) => p.team === team); }
function goalX(team) { return team === 0 ? PITCH.x + PITCH.w : PITCH.x; } // goal a team attacks
function ownGoalX(team) { return team === 0 ? PITCH.x : PITCH.x + PITCH.w; }

function giveBall(state, player) {
  const prevTeam = state.ball.lastTouch;
  state.ball.owner = player;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0;
  state.ball.lastTouch = player.team;
  if (state.passTarget === player && state.passFrom && state.passFrom.team === player.team) {
    state.stats.passOk[player.team] += 1;
    if (player.team === 0) state.crowd.passCompleted();
  } else if (prevTeam !== null && prevTeam !== player.team && player.team === 1) {
    state.crowd.possessionLost();
  }
  state.passTarget = null; state.passFrom = null;
  if (player.team === 0 && !player.isKeeper && !state.aiVsAi) state.controlled = player;
}

function passBall(state, from, target, through = false, sound = null) {
  const lead = through ? 0.55 : 0.22;
  const tx = target.x + target.vx * lead + (through ? (from.team === 0 ? 90 : -90) : 0);
  const ty = clamp(target.y + target.vy * lead, PITCH.y + 24, PITCH.y + PITCH.h - 24);
  const d = dist(from.x, from.y, tx, ty);
  const power = clamp(280 + d * 1.18, 320, 660);
  state.ball.x = from.x; state.ball.y = from.y;
  state.ball.kick(angleTo(from.x, from.y, tx, ty), power, through ? 60 : 0);
  state.ball.lastTouch = from.team;
  state.passTarget = target; state.passFrom = from;
  state.stats.passes[from.team] += 1;
  from.facing = angleTo(from.x, from.y, tx, ty);
  if (sound) sound.kick(0.35);
  if (target.team === 0 && !state.aiVsAi) state.controlled = target;
}

function shootBall(state, from, angle, charge, sound = null) {
  const bonus = from.team === 0 ? state.crowd.shotBonus : 1;
  const power = (470 + charge * 430) * bonus;
  state.ball.x = from.x; state.ball.y = from.y;
  state.ball.kick(angle, power, 90 + charge * 300);
  state.ball.lastTouch = from.team;
  state.passTarget = null; state.passFrom = null;
  state.stats.shots[from.team] += 1;
  const gx = goalX(from.team);
  const d = dist(from.x, from.y, gx, CENTRE.y);
  const chance = clamp(1.15 - d / 520, 0.04, 0.92);
  state.stats.chance[from.team] += chance;
  const onLine = Math.abs(Math.tan(angle)) < 2.4 && ((from.team === 0 && Math.cos(angle) > 0.55) || (from.team === 1 && Math.cos(angle) < -0.55));
  if (onLine) state.stats.onTarget[from.team] += 1;
  if (from.team === 0) {
    state.crowd.shotTaken(onLine);
    state.crowd.announce(
      charge > 0.75 ? 'STRUCK WITH THE CROWD BEHIND IT' : 'SHOT AWAY',
      `chance quality ${chance.toFixed(2)} · ${Math.round(d / 11)} yards · noise ${Math.round(state.crowd.noise)}`);
  }
  from.facing = angle;
  if (sound) sound.kick(0.55 + charge * 0.45);
}

// --- AI -----------------------------------------------------------------

function shapeTarget(state, p) {
  // Team shape slides toward the ball; the side in possession pushes up.
  const ball = state.ball;
  const hasBall = ball.owner && ball.owner.team === p.team;
  const slide = (ball.x - CENTRE.x) * (p.isKeeper ? 0.04 : 0.30);
  const push = hasBall ? (p.team === 0 ? 74 : -74) : (p.team === 0 ? -36 : 36);
  let x = p.homeX + slide + (p.isKeeper ? 0 : push * (0.35 + p.slot.x));
  let y = p.homeY + (ball.y - CENTRE.y) * (p.isKeeper ? 0.10 : 0.20);
  if (p.isKeeper) {
    x = ownGoalX(p.team) + (p.team === 0 ? 30 : -30) + (ball.x - CENTRE.x) * 0.05;
    y = CENTRE.y + clamp((ball.y - CENTRE.y) * 0.42, -86, 86);
  }
  return { x: clamp(x, PITCH.x - 20, PITCH.x + PITCH.w + 20), y: clamp(y, PITCH.y + 16, PITCH.y + PITCH.h - 16) };
}

function aiCarrier(state, p, dt, sound) {
  const gx = goalX(p.team);
  const dGoal = dist(p.x, p.y, gx, CENTRE.y);
  const style = p.club.style;
  const nearestOpp = Math.min(...teamPlayers(state, 1 - p.team).map((o) => dist(p.x, p.y, o.x, o.y)));
  p.decideT = (p.decideT || 0) - dt;
  if (p.decideT <= 0) {
    p.decideT = 0.55 + state.rng() * 0.5;
    const shootRange = style === 'DIRECT' ? 330 : 272;
    if (dGoal < shootRange && state.rng() < 0.42) {
      const aimY = CENTRE.y + (state.rng() - 0.5) * 128;
      shootBall(state, p, angleTo(p.x, p.y, gx, aimY), 0.45 + state.rng() * 0.5, sound);
      return;
    }
    const pressured = nearestOpp < (style === 'POSSESSION' ? 128 : 96);
    if (pressured || state.rng() < (style === 'POSSESSION' ? 0.42 : 0.24)) {
      const mates = teamPlayers(state, p.team).filter((m) => m !== p && !m.isKeeper);
      mates.sort((a, b) => {
        const score = (m) => (p.team === 0 ? m.x : -m.x) - dist(p.x, p.y, m.x, m.y) * 0.35 + state.rng() * 130;
        return score(b) - score(a);
      });
      passBall(state, p, mates[0], style === 'COUNTER' && state.rng() < 0.4, sound);
      return;
    }
  }
  // Dribble: toward goal, veering away from the nearest opponent.
  let tx = gx, ty = CENTRE.y + clamp((p.y - CENTRE.y) * 0.4, -120, 120);
  const opp = teamPlayers(state, 1 - p.team).sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y))[0];
  if (opp && dist(p.x, p.y, opp.x, opp.y) < 110) ty += p.y < opp.y ? -120 : 120;
  const pace = BASE_SPEED * p.slot.pace * (0.72 + p.stamina * 0.28) * (p.team === 0 && !state.aiVsAi ? state.crowd.paceBonus : 1);
  p.moveToward(tx, clamp(ty, PITCH.y + 30, PITCH.y + PITCH.h - 30), pace * 0.92, dt, state.weather.grip);
  p.stamina = clamp(p.stamina - dt * 0.012, 0.25, 1);
}

function aiPlayer(state, p, dt, sound) {
  const ball = state.ball;
  const pace = BASE_SPEED * p.slot.pace * (0.7 + p.stamina * 0.3) * (p.team === 0 && !state.aiVsAi ? state.crowd.paceBonus : 1);
  if (ball.owner === p) { aiCarrier(state, p, dt, sound); return; }

  // Keeper: claim loose balls in the box, dive at shots.
  if (p.isKeeper) {
    const shotComing = !ball.owner && ball.lastTouch !== p.team && ball.speed() > 380 &&
      Math.sign(ball.vx) === (p.team === 0 ? -1 : 1) && dist(p.x, p.y, ball.x, ball.y) < 330;
    if (shotComing) {
      const t = Math.abs((p.x - ball.x) / (ball.vx || 1));
      const interceptY = ball.y + ball.vy * t;
      p.dive = clamp((interceptY - p.y) / 60, -1, 1);
      p.moveToward(p.x, clamp(interceptY, CENTRE.y - 88, CENTRE.y + 88), pace * 1.5, dt, 1);
    } else {
      const s = shapeTarget(state, p);
      p.moveToward(s.x, s.y, pace, dt, 1);
    }
    return;
  }

  const mates = teamPlayers(state, p.team);
  const myDist = dist(p.x, p.y, ball.x, ball.y);
  const closestMate = Math.min(...mates.filter((m) => !m.isKeeper && m !== state.controlled).map((m) => dist(m.x, m.y, ball.x, ball.y)));

  if (!ball.owner) {
    // Chase a loose ball if closest, or run to receive our pass.
    if (state.passTarget === p || (myDist <= closestMate + 6 && (state.aiVsAi || p !== state.controlled))) {
      const lead = clamp(myDist / 700, 0, 0.5);
      p.moveToward(ball.x + ball.vx * lead, ball.y + ball.vy * lead, pace * 1.04, dt, state.weather.grip);
      p.stamina = clamp(p.stamina - dt * 0.03, 0.2, 1);
      return;
    }
  } else if (ball.owner.team !== p.team) {
    // Defend: nearest presses, second contains, rest hold shape goal-side.
    const carrier = ball.owner;
    const ranked = mates.filter((m) => !m.isKeeper).sort((a, b) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b.x, b.y, carrier.x, carrier.y));
    const pressCount = p.club.style === 'PRESSING' ? 2 : 1;
    if (ranked.indexOf(p) < pressCount && (state.aiVsAi || p.team === 1)) {
      p.moveToward(carrier.x, carrier.y, pace * 1.05, dt, state.weather.grip);
      p.stamina = clamp(p.stamina - dt * 0.045, 0.15, 1);
      // AI tackle attempt
      if (myDist < 32 && state.rng() < dt * (p.club.style === 'PRESSING' ? 1.5 : 0.95)) {
        if (state.rng() < 0.16) {
          // Foul: free kick, crowd wakes.
          state.crowd.announce('FOUL · FREE KICK', `${p.name} arrives late — the crowd wants a card`);
          state.crowd.noise = clamp(state.crowd.noise + 7, 0, 100);
          if (sound) sound.whistle(1);
          giveBall(state, carrier);
          carrier.x = clamp(carrier.x, PITCH.x + 30, PITCH.x + PITCH.w - 30);
        } else {
          state.stats.tackles[p.team] += 1;
          if (sound) sound.tackle();
          giveBall(state, p);
        }
      }
      return;
    }
  } else {
    // Attacking support run: stretch wide or offer the layoff.
    const s = shapeTarget(state, p);
    const run = p.slot.role === 'ST' ? (p.team === 0 ? 130 : -130) : 0;
    p.moveToward(s.x + run, s.y, pace * 0.94, dt, state.weather.grip);
    p.stamina = clamp(p.stamina + dt * 0.02, 0, 1);
    return;
  }
  const s = shapeTarget(state, p);
  p.moveToward(s.x, s.y, pace * 0.9, dt, state.weather.grip);
  p.stamina = clamp(p.stamina + dt * 0.025, 0, 1);
}

// --- User control --------------------------------------------------------

function userPlayer(state, input, dt, sound) {
  const p = state.controlled;
  const ball = state.ball;
  const move = input.moveVector();
  const sprint = input.sprinting() && p.stamina > 0.04;
  const pace = BASE_SPEED * p.slot.pace * (sprint ? 1.34 : 1) * (0.72 + p.stamina * 0.28) * state.crowd.paceBonus;
  if (move.active) {
    p.moveToward(p.x + move.x * 200, p.y + move.y * 200, pace, dt, state.weather.grip);
    if (sprint) p.stamina = clamp(p.stamina - dt * 0.16, 0, 1);
  } else {
    p.vx *= Math.pow(0.001, dt); p.vy *= Math.pow(0.001, dt);
    p.integrate(dt);
    p.stamina = clamp(p.stamina + dt * 0.05, 0, 1);
  }
  if (!sprint && move.active) p.stamina = clamp(p.stamina + dt * 0.012, 0, 1);
  const aim = angleTo(p.x, p.y, input.mouse.x, input.mouse.y);
  if (ball.owner === p) p.facing = move.active ? Math.atan2(move.y, move.x) : aim;

  for (const ev of input.drain()) {
    if (ev.type === 'click' || (ev.type === 'key' && ev.key === 'j')) {
      if (ball.owner === p) {
        // Pass to the teammate best aligned with the mouse aim.
        const mates = teamPlayers(state, 0).filter((m) => m !== p && !m.isKeeper);
        mates.sort((a, b) => {
          const da = Math.abs(((angleTo(p.x, p.y, a.x, a.y) - aim + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          const db = Math.abs(((angleTo(p.x, p.y, b.x, b.y) - aim + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          return da + dist(p.x, p.y, a.x, a.y) / 2600 - (db + dist(p.x, p.y, b.x, b.y) / 2600);
        });
        passBall(state, p, mates[0], false, sound);
      }
    } else if (ev.type === 'key' && ev.key === 'q') {
      if (ball.owner === p) {
        const mates = teamPlayers(state, 0).filter((m) => m !== p && !m.isKeeper);
        mates.sort((a, b) => (b.x - a.x) + Math.abs(a.y - p.y) * -0.4);
        passBall(state, p, mates[0], true, sound);
        state.crowd.announce('THROUGH BALL', 'into the space the press just vacated');
      }
    } else if (ev.type === 'rightdown' || (ev.type === 'key' && ev.key === 'k')) {
      if (ball.owner === p && state.shotCharge < 0) state.shotCharge = 0;
    } else if (ev.type === 'rightup' || (ev.type === 'key' && ev.key === 'k-up')) {
      if (state.shotCharge >= 0 && ball.owner === p) shootBall(state, p, aim, state.shotCharge, sound);
      state.shotCharge = -1;
    } else if (ev.type === 'key' && ev.key === ' ') {
      // Press / tackle: lunge at the carrier.
      if (ball.owner && ball.owner.team === 1 && state.tackleCooldown <= 0) {
        state.tackleCooldown = 0.85;
        const carrier = ball.owner;
        p.vx += Math.cos(angleTo(p.x, p.y, carrier.x, carrier.y)) * 330;
        p.vy += Math.sin(angleTo(p.x, p.y, carrier.x, carrier.y)) * 330;
        if (dist(p.x, p.y, carrier.x, carrier.y) < 62) {
          state.stats.tackles[0] += 1;
          if (sound) sound.tackle();
          state.crowd.tackleWon();
          giveBall(state, p);
        } else {
          p.stumble = 0.55;
          state.crowd.announce('PRESS BEATEN', 'he slips the tackle — recover goal-side');
        }
      } else if (!ball.owner && dist(p.x, p.y, ball.x, ball.y) < 70) {
        giveBall(state, p);
      }
    } else if (ev.type === 'key' && (ev.key === 'e' || ev.key === 'tab')) {
      const mates = teamPlayers(state, 0).filter((m) => !m.isKeeper);
      mates.sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
      state.controlled = mates[0] === p && mates[1] ? mates[1] : mates[0];
      if (sound) sound.uiClick();
    }
  }
  if (state.shotCharge >= 0) {
    state.shotCharge = clamp(state.shotCharge + dt * 1.5, 0, 1);
    if (!input.mouse.rightDown && !input.keys.has('k')) {
      if (ball.owner === p) shootBall(state, p, aim, state.shotCharge, sound);
      state.shotCharge = -1;
    }
  }
}

// --- Restarts, goals, clock ----------------------------------------------

function restart(state, kind, team, x, y, sound) {
  state.restartLabel = kind;
  state.crowd.announce(kind, team === 0 ? `${state.home.short} ball — shape the move, wake the crowd` : `${state.away.short} ball — press and win it back`);
  if (sound) sound.whistle(1);
  const taker = teamPlayers(state, team).filter((p) => !p.isKeeper)
    .sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y))[0];
  taker.x = clamp(x, PITCH.x + 14, PITCH.x + PITCH.w - 14);
  taker.y = clamp(y, PITCH.y + 14, PITCH.y + PITCH.h - 14);
  state.ball.x = taker.x; state.ball.y = taker.y;
  giveBall(state, taker);
}

function onGoal(state, scoringTeam, sound) {
  state.score[scoringTeam] += 1;
  const scorer = state.ball.lastTouch === scoringTeam
    ? teamPlayers(state, scoringTeam).sort((a, b) => dist(a.x, a.y, state.ball.x, state.ball.y) - dist(b.x, b.y, state.ball.x, state.ball.y))[0]
    : teamPlayers(state, scoringTeam)[6];
  state.lastScorer = scorer;
  state.scorers.push({ team: scoringTeam, name: scorer.name, minute: matchMinute(state), golden: state.golden });
  scorer.celebrate = 3.2;
  for (const p of teamPlayers(state, scoringTeam)) if (p !== scorer) p.celebrate = 2.4;
  state.crowd.goal(scorer.name.toUpperCase(), scorer.club.short);
  if (sound) { sound.goalRoar(); sound.whistle(1); }
  state.phase = 'goal';
  state.phaseT = 3.4;
  state.ball.owner = null;
}

export function updateMatch(state, dt, input, sound) {
  state.crowd.update(dt);
  if (state.tackleCooldown > 0) state.tackleCooldown -= dt;

  if (state.phase === 'goal') {
    state.phaseT -= dt;
    for (const p of state.players) p.integrate(dt);
    state.ball.update(dt, state.weather);
    if (state.phaseT <= 0) {
      if (state.golden || (state.half === 2 && state.clock >= HALF_SECONDS)) return finishMatch(state, sound);
      state.phase = 'play';
      kickoff(state, 1 - (state.lastScorer ? state.lastScorer.team : 0));
    }
    return null;
  }
  if (state.phase !== 'play') return null;

  state.clock += dt;
  const limit = state.golden ? GOLDEN_SECONDS : HALF_SECONDS;
  if (state.clock >= limit) {
    if (state.golden) return finishMatch(state, sound); // still level: penalties
    if (state.half === 1) {
      state.half = 2; state.clock = 0;
      state.phase = 'halftime'; state.phaseT = 4.5;
      state.crowd.announce('HALF-TIME', `${state.home.short} ${state.score[0]}–${state.score[1]} ${state.away.short} · teams turn around`);
      if (sound) sound.whistle(2);
      return null;
    }
    if (state.score[0] === state.score[1]) {
      state.golden = true; state.clock = 0;
      state.phase = 'golden-intro'; state.phaseT = 3.2;
      state.crowd.announce('GOLDEN GOAL', 'next goal wins the tie — or penalties');
      if (sound) sound.whistle(2);
      return null;
    }
    return finishMatch(state, sound);
  }

  // Possession clock
  if (state.ball.owner) state.stats.poss[state.ball.owner.team] += dt;

  for (const p of state.players) {
    if (!state.aiVsAi && p === state.controlled) continue;
    aiPlayer(state, p, dt, sound);
  }
  if (!state.aiVsAi && input) userPlayer(state, input, dt, sound);
  else if (input) input.drain();

  // Ball touches: control a loose ball, intercept, keeper saves.
  const ball = state.ball;
  if (!ball.owner) {
    for (const p of state.players) {
      const d = dist(p.x, p.y, ball.x, ball.y);
      const reach = p.isKeeper ? 46 : state.passTarget === p ? 36 : 24;
      if (d < reach && ball.z < 52) {
        if (p.isKeeper && ball.speed() > 360 && ball.lastTouch !== p.team) {
          // Parry: punch it wide, crowd gasps.
          const away = angleTo(CENTRE.x, CENTRE.y, ball.x, ball.y) + (state.rng() - 0.5) * 1.2;
          ball.kick(away, 460, 140);
          ball.lastTouch = p.team;
          p.dive = clamp((ball.y - p.y) / 40, -1, 1);
          state.crowd.announce('SAVED · WHAT A STOP', `${p.name} keeps it out — the crowd is on its feet`);
          state.crowd.noise = clamp(state.crowd.noise + 10, 0, 100);
          if (sound) sound.kick(0.7);
          break;
        }
        const stealingPass = state.passTarget && state.passFrom && p.team === state.passFrom.team && state.passTarget !== p;
        if (!stealingPass && (ball.speed() < 560 || state.passTarget === p)) { giveBall(state, p); break; }
        if (stealingPass) continue;
        // Too hot to control: deflects off the player.
        ball.vx *= 0.35; ball.vy *= 0.35;
        ball.lastTouch = p.team;
        break;
      }
    }
  }

  let event = null;
  for (let sub = 0; sub < 3 && !event; sub++) event = ball.update(dt / 3, state.weather);
  if (event === 'goal-left' || event === 'goal-right') {
    onGoal(state, event === 'goal-right' ? 0 : 1, sound);
  } else if (event === 'post') {
    state.crowd.announce('OFF THE POST', 'the whole ground heard that one');
    state.crowd.noise = clamp(state.crowd.noise + 6, 0, 100);
    if (sound) sound.post();
  } else if (event === 'out') {
    const last = ball.lastTouch ?? 0;
    if (ball.y < PITCH.y - 20 || ball.y > PITCH.y + PITCH.h + 20) {
      restart(state, 'THROW-IN', 1 - last, clamp(ball.x, PITCH.x + 40, PITCH.x + PITCH.w - 40),
        ball.y < CENTRE.y ? PITCH.y + 26 : PITCH.y + PITCH.h - 26, sound);
    } else {
      const attackingRight = ball.x > CENTRE.x;
      const attackingTeam = attackingRight ? 0 : 1;
      if (last === attackingTeam) {
        restart(state, 'GOAL KICK', 1 - attackingTeam, ownGoalX(1 - attackingTeam) + (attackingTeam === 0 ? -90 : 90), CENTRE.y, sound);
      } else {
        restart(state, 'CORNER', attackingTeam, attackingRight ? PITCH.x + PITCH.w - 30 : PITCH.x + 30,
          ball.y < CENTRE.y ? PITCH.y + 30 : PITCH.y + PITCH.h - 30, sound);
        state.crowd.noise = clamp(state.crowd.noise + 5, 0, 100);
      }
    }
  }
  if (sound) sound.setCrowd(state.crowd.noise / 100);
  return null;
}

function finishMatch(state, sound) {
  state.phase = 'fulltime';
  state.winner = state.score[0] > state.score[1] ? 0 : state.score[1] > state.score[0] ? 1 : null;
  if (sound) sound.whistle(3);
  return 'fulltime';
}

export function resumeAfterBreak(state) {
  // Called by the shell when a half-time / golden-goal card has shown.
  state.phase = 'play';
  kickoff(state, state.half === 2 && !state.golden ? 1 : 0);
}
