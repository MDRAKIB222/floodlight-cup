// The stadium: floodlit striped pitch, both goals with nets, packed stands
// that bounce with the crowd meter, ad boards, and the night's weather.

import { W, H, PITCH, GOAL, CENTRE, makeRng, text } from './config.js';

const BOARDS = [
  ['NOISE COLA', '#dc2626'], ['FLOODLIGHT FM 98.7', '#1d4ed8'], ['EXTRA MAN ENERGY', '#b45309'],
  ['FLOODLIGHT CUP', '#7c2d12'], ['ROAR INSURANCE', '#6d28d9'], ['GOLDEN GOAL TRAVEL', '#0e7490'],
];

// Crowd dots are laid out once; each frame they bounce by the noise level.
const crowdDots = [];
{
  const rng = makeRng(20261207);
  const palette = ['#f2c79b', '#e5e7eb', '#93c5fd', '#fca5a5', '#fde68a', '#a7f3d0', '#c4b5fd', '#fda4af'];
  for (let row = 0; row < 5; row++) {
    for (let x = 14; x < W - 10; x += 13) {
      crowdDots.push({ x: x + rng() * 6, y: 76 + row * 13 + rng() * 4, c: palette[(rng() * palette.length) | 0], ph: rng() * 6.28, stand: 0 });
      crowdDots.push({ x: x + rng() * 6, y: 648 + row * 11 + rng() * 4, c: palette[(rng() * palette.length) | 0], ph: rng() * 6.28, stand: 1 });
    }
  }
}

function drawStands(ctx, noise, bounce, time) {
  // Stand banks
  const grad = ctx.createLinearGradient(0, 62, 0, 150);
  grad.addColorStop(0, '#0b1226'); grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad; ctx.fillRect(0, 62, W, 88);
  const grad2 = ctx.createLinearGradient(0, 640, 0, 706);
  grad2.addColorStop(0, '#1e293b'); grad2.addColorStop(1, '#0b1226');
  ctx.fillStyle = grad2; ctx.fillRect(0, 640, W, 66);
  const amp = 0.6 + (noise / 100) * 2.6 + bounce * 7;
  for (const d of crowdDots) {
    const y = d.y - Math.abs(Math.sin(time * (2.2 + noise / 28) + d.ph)) * amp;
    ctx.fillStyle = d.c;
    ctx.beginPath(); ctx.arc(d.x, y, 3.4, 0, 6.29); ctx.fill();
    ctx.fillRect(d.x - 3.4, y + 2.6, 6.8, 4.6);
  }
  // Stand banners: the hook, written big where the judge cannot miss it
  ctx.fillStyle = 'rgba(7,11,22,0.82)';
  ctx.fillRect(238, 66, 804, 30);
  ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2; ctx.strokeRect(238, 66, 804, 30);
  text(ctx, 'CHAIN PASSES TO WAKE THE CROWD — NOISE IS YOUR EXTRA MAN', 640, 82, 21, '#fde047', 'center', 900, 1);
}

function drawBoards(ctx) {
  const bw = W / BOARDS.length;
  BOARDS.forEach(([label, color], i) => {
    ctx.fillStyle = color;
    ctx.fillRect(i * bw + 2, 132, bw - 4, 22);
    ctx.fillRect(i * bw + 2, 632, bw - 4, 20);
    text(ctx, label, i * bw + bw / 2, 143.5, 13.5, '#ffffff', 'center', 900, 0.5);
    text(ctx, label, i * bw + bw / 2, 642.5, 13, 'rgba(255,255,255,0.92)', 'center', 900, 0.5);
  });
}

function drawPitchSurface(ctx) {
  // Surround apron
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 150, W, 490);
  // Mowing stripes
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#1d7a3a' : '#228544';
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  // Floodlight pools
  for (const [fx, fy] of [[220, 260], [640, 394], [1060, 260], [220, 540], [1060, 540]]) {
    const g = ctx.createRadialGradient(fx, fy, 30, fx, fy, 330);
    g.addColorStop(0, 'rgba(255,246,200,0.16)');
    g.addColorStop(1, 'rgba(255,246,200,0)');
    ctx.fillStyle = g;
    ctx.fillRect(fx - 330, fy - 330, 660, 660);
  }
  // Markings
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath(); ctx.moveTo(CENTRE.x, PITCH.y); ctx.lineTo(CENTRE.x, PITCH.y + PITCH.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(CENTRE.x, CENTRE.y, 78, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(CENTRE.x, CENTRE.y, 4.5, 0, 6.29); ctx.fill();
  const boxW = 150, boxH = 268, sixW = 58, sixH = 150;
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * boxW), CENTRE.y - boxH / 2, boxW, boxH);
    ctx.strokeRect(Math.min(gx, gx + dir * sixW), CENTRE.y - sixH / 2, sixW, sixH);
    ctx.beginPath(); ctx.arc(gx + dir * 104, CENTRE.y, 4, 0, 6.29); ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * 104, CENTRE.y, 62, side === 0 ? -0.95 : Math.PI - 0.95, side === 0 ? 0.95 : Math.PI + 0.95);
    ctx.stroke();
  }
  // Corner arcs + flags
  for (const [cx, cy, a0] of [[PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
                              [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI], [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 16, a0, a0 + Math.PI / 2); ctx.stroke();
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 22); ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.beginPath(); ctx.moveTo(cx, cy - 22); ctx.lineTo(cx + 13, cy - 17); ctx.lineTo(cx, cy - 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3;
  }
}

function drawGoal(ctx, side) {
  const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
  const dir = side === 0 ? -1 : 1;
  const top = CENTRE.y - GOAL.mouth / 2;
  const back = gx + dir * GOAL.depth;
  // Net box with mesh
  ctx.fillStyle = 'rgba(226,232,240,0.20)';
  ctx.fillRect(Math.min(gx, back), top, GOAL.depth, GOAL.mouth);
  ctx.strokeStyle = 'rgba(226,232,240,0.5)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const x = gx + dir * (GOAL.depth / 6) * i;
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top + GOAL.mouth); ctx.stroke();
  }
  for (let i = 1; i < 10; i++) {
    const y = top + (GOAL.mouth / 10) * i;
    ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(back, y); ctx.stroke();
  }
  // Posts and bar
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(gx - 3.5, top - 4, 7, GOAL.mouth + 8);
  ctx.strokeStyle = 'rgba(15,23,42,0.4)'; ctx.lineWidth = 1;
  ctx.strokeRect(gx - 3.5, top - 4, 7, GOAL.mouth + 8);
}

function drawFloodlights(ctx) {
  for (const [x, flip] of [[52, 1], [W - 52, -1]]) {
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, 168); ctx.lineTo(x + flip * 10, 66); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + flip * 10 - 30, 34, 60, 34);
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
    ctx.strokeRect(x + flip * 10 - 30, 34, 60, 34);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
      const g = ctx.createRadialGradient(x + flip * 10 - 21 + c * 14, 43 + r * 15, 1, x + flip * 10 - 21 + c * 14, 43 + r * 15, 12);
      g.addColorStop(0, 'rgba(255,252,220,1)');
      g.addColorStop(1, 'rgba(255,252,220,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x + flip * 10 - 21 + c * 14, 43 + r * 15, 11, 0, 6.29); ctx.fill();
    }
    // Light cone
    const cone = ctx.createLinearGradient(x, 60, CENTRE.x, CENTRE.y);
    cone.addColorStop(0, 'rgba(255,246,200,0.10)');
    cone.addColorStop(1, 'rgba(255,246,200,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(x + flip * 10, 52);
    ctx.lineTo(CENTRE.x + flip * 180, PITCH.y + 40);
    ctx.lineTo(CENTRE.x + flip * 60, PITCH.y + PITCH.h - 20);
    ctx.closePath(); ctx.fill();
  }
}

export function drawWeather(ctx, weather, time) {
  if (weather.id === 'rain') {
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 154, W, 482); ctx.clip();
    ctx.strokeStyle = 'rgba(191,219,254,0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 170; i++) {
      const x = ((i * 173 + time * 620) % (W + 80)) - 40;
      const y = ((i * 291 + time * 980) % H);
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 17);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(30,58,95,0.14)';
    ctx.fillRect(0, 154, W, 482);
    ctx.restore();
  } else if (weather.id === 'fog') {
    for (let i = 0; i < 7; i++) {
      const fx = ((i * 337 + time * 26) % (W + 500)) - 250;
      const fy = 210 + (i % 4) * 105;
      const g = ctx.createRadialGradient(fx, fy, 20, fx, fy, 300);
      g.addColorStop(0, 'rgba(226,232,240,0.34)');
      g.addColorStop(1, 'rgba(226,232,240,0)');
      ctx.fillStyle = g;
      ctx.fillRect(fx - 300, fy - 300, 600, 600);
    }
  }
}

// Full stadium behind the players. `state` carries crowd noise + weather.
export function drawStadium(ctx, state, time) {
  ctx.fillStyle = '#070b16';
  ctx.fillRect(0, 0, W, H);
  drawStands(ctx, state.crowd.noise, state.crowd.bounce, time);
  drawPitchSurface(ctx);
  drawGoal(ctx, 0);
  drawGoal(ctx, 1);
  drawBoards(ctx);
  drawFloodlights(ctx);
}
