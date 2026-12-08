// Staged screenshot scenes behind ?shot=cover|goal|cup|pens. Each one puts
// the real game into a fixed, readable state — a shot rising past a diving
// keeper, the goal moment, the cup bracket, the shootout — and renders it
// with the same code a player sees, so the frame is honest and repeatable.

function place(state, team, slotIndex, x, y, facing) {
  const p = state.players[team * 7 + slotIndex];
  p.x = x; p.y = y; p.vx = 0; p.vy = 0;
  if (facing !== undefined) p.facing = facing;
  return p;
}

function stageAttack(state) {
  // Home (red stripes) attacking the right goal, away (blue sash) defending.
  place(state, 0, 0, 152, 394, 0);                    // GK
  place(state, 0, 1, 470, 300, 0.2);                  // LB
  place(state, 0, 2, 486, 500, -0.2);                 // RB
  place(state, 0, 3, 742, 428, 0);                    // CM
  place(state, 0, 4, 884, 296, 0.35);                 // LM
  place(state, 0, 5, 920, 528, -0.35);                // RM
  const striker = place(state, 0, 6, 1014, 408, -0.25); // ST, just struck it
  place(state, 1, 0, 1148, 362, Math.PI);             // GK diving
  place(state, 1, 1, 1082, 296, 2.7);                 // LB beaten
  place(state, 1, 2, 1096, 498, -2.7);                // RB
  place(state, 1, 3, 956, 322, 0.5);                  // CM chasing
  place(state, 1, 4, 812, 300, 0.4);                  // LM
  place(state, 1, 5, 836, 566, -0.4);                 // RM
  place(state, 1, 6, 618, 470, Math.PI);              // ST waiting
  state.players[7].dive = -1;
  state.controlled = striker;
  striker.stamina = 0.72;
  return striker;
}

function seedStats(state, score, shots, onTarget, passes, passOk) {
  state.score = score;
  state.stats.poss = [1860, 1340];
  state.stats.shots = shots;
  state.stats.onTarget = onTarget;
  state.stats.passes = passes;
  state.stats.passOk = passOk;
  state.stats.tackles = [7, 5];
  state.stats.chance = [1.84, 0.97];
}

export function stageShot(name, game, deps) {
  const { createMatch, Cup, Shootout, CLUBS, WEATHERS, ROUND_NAMES } = deps;
  game.frozen = true;
  game.time = 12.5;

  if (name === 'cup') {
    const cup = new Cup(0, 20261207);
    cup.history = [{
      round: 0,
      ties: [
        { home: 0, away: 2, score: [3, 1], winner: 0, note: '' },
        { home: 3, away: 5, score: [2, 2], winner: 3, note: 'pens 4–2' },
        { home: 7, away: 4, score: [2, 0], winner: 7, note: '' },
        { home: 1, away: 6, score: [1, 0], winner: 1, note: 'golden goal' },
      ],
    }];
    cup.round = 1;
    cup.ties = [
      { home: 0, away: 7, score: null, winner: null },
      { home: 3, away: 1, score: null, winner: null },
    ];
    game.cup = cup;
    game.weather = WEATHERS[1]; // rain tonight
    game.screen = 'bracket';
    return;
  }

  if (name === 'pens') {
    game.match = createMatch(CLUBS[0], CLUBS[7], WEATHERS[0], 777, ROUND_NAMES[2]);
    game.match.score = [2, 2];
    game.match.crowd.noise = 88;
    game.match.crowd.bounce = 0.7;
    game.pens = new Shootout(CLUBS[0], CLUBS[7], 5);
    game.pens.kicks = [[true, true, false, true], [true, false, true]];
    game.pens.turn = 0;
    game.pens.phase = 'aim';
    game.pens.aim = { x: 852, y: 222 };
    game.screen = 'pens';
    return;
  }

  // cover + goal share the same attack; cover is the strike, goal the roar.
  const isGoal = name === 'goal';
  const state = createMatch(CLUBS[0], CLUBS[7], WEATHERS[1], 4242,
    isGoal ? ROUND_NAMES[1] : ROUND_NAMES[1]);
  const striker = stageAttack(state);
  state.half = 2;
  state.clock = 66; // 78th minute
  state.crowd.chain = 12;
  state.crowd.bestChain = 12;
  state.scorers = [
    { team: 0, name: striker.name, minute: 23, golden: false },
    { team: 1, name: state.players[13].name, minute: 55, golden: false },
    { team: 0, name: state.players[4].name, minute: 61, golden: false },
  ];

  if (isGoal) {
    seedStats(state, [3, 1], [10, 6], [6, 3], [52, 39], [45, 29]);
    state.clock = 68; // 79'
    striker.x = 1112; striker.y = 516; striker.celebrate = 3;
    place(state, 0, 4, 1030, 470, 0.6).celebrate = 2.6;
    place(state, 0, 5, 1058, 566, -0.5).celebrate = 2.6;
    place(state, 0, 3, 940, 452, 0.3).celebrate = 2.2;
    state.players[7].x = 1152; state.players[7].y = 402; state.players[7].dive = 0.4;
    state.ball.owner = null;
    state.ball.x = 1206; state.ball.y = 376; state.ball.z = 12;
    state.ball.vx = 60; state.ball.vy = 10;
    state.ball.trail = [];
    state.lastScorer = striker;
    state.scorers.push({ team: 0, name: striker.name, minute: 79, golden: false });
    state.phase = 'goal';
    state.phaseT = 3.2;
    state.crowd.goal(striker.name.toUpperCase(), CLUBS[0].short);
    // Spread the confetti through the air instead of above the frame.
    state.crowd.confetti.forEach((c, i) => { c.y = 90 + ((i * 53) % 560); });
  } else {
    seedStats(state, [2, 1], [9, 6], [5, 3], [48, 37], [41, 27]);
    state.ball.owner = null;
    state.ball.x = 1094; state.ball.y = 350; state.ball.z = 42;
    state.ball.vx = 760; state.ball.vy = -120; state.ball.vz = 160;
    state.ball.lastTouch = 0;
    state.ball.trail = [];
    for (let i = 0; i < 12; i++) {
      state.ball.trail.push({ x: 1094 - (12 - i) * 15, y: 350 + (12 - i) * 4.2, z: 42 - (12 - i) * 3.2 });
    }
    state.crowd.noise = 93;
    state.crowd.bounce = 0.55;
    state.crowd.announce('12-PASS MOVE · THE CROWD ROARS', '+PACE +SHOT POWER · noise is your extra man');
    state.crowd.bannerT = 3.4;
    // A first taste of confetti from the stands.
    for (let i = 0; i < 34; i++) {
      state.crowd.confetti.push({
        x: (i * 181) % 1280, y: 110 + ((i * 97) % 430),
        vx: 0, vy: 40, rot: i * 0.7, vr: 1, w: 9, h: 6,
        color: ['#fde047', '#f97316', '#38bdf8', '#f8fafc'][i % 4],
      });
    }
  }
  game.match = state;
  game.screen = 'match';
}
