// FLOODLIGHT CUP — shared constants: the stage, the pitch, the weathers.
// Chain passes to wake the crowd: noise is your extra man.

export const W = 1280;
export const H = 800;

// The pitch rectangle inside the stadium frame. Goals sit on its short sides.
export const PITCH = { x: 96, y: 158, w: 1088, h: 472 };
export const GOAL = { mouth: 118, depth: 34 }; // mouth height, net depth
export const CENTRE = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };

// A match is two 90-second halves; the clock reads as match minutes 0-90.
export const HALF_SECONDS = 90;
export const GOLDEN_SECONDS = 30;

export const WEATHERS = [
  { id: 'clear', name: 'CLEAR NIGHT', chip: 'CLEAR · TRUE BOUNCE', ballFriction: 0.62, grip: 1.0, sight: 1.0 },
  { id: 'rain', name: 'RAIN', chip: 'RAIN · BALL SKIDS · GRIP −18%', ballFriction: 0.34, grip: 0.82, sight: 0.92 },
  { id: 'fog', name: 'FOG', chip: 'FOG · SHORT SIGHT · KEEPERS LATE', ballFriction: 0.58, grip: 0.95, sight: 0.62 },
];

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const angleTo = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);

// Deterministic seeded random so staged screenshots and cup draws repeat.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const FONT = '"Arial Narrow", Arial, Helvetica, sans-serif';
export function text(ctx, str, x, y, size, color, align = 'left', weight = 800, spacing = 0) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (spacing && 'letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function panel(ctx, x, y, w, h, fill, stroke, radius = 8) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  ctx.restore();
}
