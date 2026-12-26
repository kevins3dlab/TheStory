// What the lit lanterns of a weapon look like in a fight: from 5 a soft warm light around the weapon, from 10 a wide one that breathes,
// with a bright rim and small stars that twinkle on the weapon.
// The light is one finished picture for every pose. It is painted by drawing the hero again as an eraser: everything that is in front of the
// light rubs it out, and so do the weapon itself and the face. So it can lie on top of the hero and never hides anything.
import { figure } from './body.js';
import { pick, twinkle } from './brushes.js';
import { pen } from './pen.js';
import { SETS } from './poses.js';

export const GLOWS_FROM = 5;
export const SHINES_FROM = 10;
export const litOf = (hero) => hero?.gear?.weapon?.lit ?? 0;

export const REACH = { soft: 16, bright: 38 }; // how far the light goes around the weapon
// Every layer of the light: its color, and which part of the reach it has.
const LIGHT = { soft: [['rgba(255,120,30,.85)', 1], ['rgba(255,190,80,.9)', 0.5]], bright: [['rgba(255,120,20,1)', 1], ['rgba(255,150,40,1)', 0.7], ['rgba(255,196,70,1)', 0.45], ['rgba(255,226,130,1)', 0.22], ['rgba(255,252,226,1)', 0.09], ['rgba(255,255,240,1)', 0.05]] };
const FACE = [7, -50]; // its middle, inside the head

// Where stars twinkle on each weapon. The hand is at (0, 0) and the weapon points to the right.
const both = (points) => points.flatMap(([x, y]) => [[x, -y], [x, y]]);
const fanSpots = (long) => (open) => [-0.8, 0, 0.8].map((a) => { const turn = a * (0.09 + open * 1.02); return [Math.cos(turn) * long, Math.sin(turn) * long]; });
const SPOTS = {
  fighter: { simple: [[10, 0], [17, 0], [24, 0], [31, 0], [37, 0]], lantern: [[15, 0], [25, 0], [35, 0], [45, 0], [55, 0]] },
  mage: { simple: [[12, 0], [24, 0], [36, 0], [44, -6], [48, 4]], lantern: [[16, 0], [30, 0], [46, -14], [47, 14], [64, 0]] },
  archer: { simple: [[7, 0], ...both([[4, 15], [-6, 28]])], lantern: [[9, 0], ...both([[11, 17], [-8, 35]])] },
  rogue: { simple: [[9, 0], [17, -1], [25, 0]], lantern: [[10, 0], [20, 0], [30, 0]] },
  berserker: { simple: [[20, 0], [16, 18], [38, 15]], lantern: [[22, -8], [18, 18], [44, 12]] },
  witch: { simple: [[14, 0], [26, 0], [40, -4], [51, -10], [51, 10]], lantern: [[14, 0], [28, 0], [42, 0], [56, 2], [65, 13]] },
  hunter: { simple: [[-20, 0], [0, 0], ...both([[12, 13]]), [14, 0]], lantern: [[-24, 0], [-6, 0], ...both([[17, 15]]), [18, 0]] },
  monk: { simple: [[-3, -4], [3, 0], [6, 3]], lantern: [[-11, -5], [0, -5], [9, 0]] },
  chanter: { simple: fanSpots(31), lantern: fanSpots(35) },
};

// The hero again, but with other hands: weapon(draw, side) gets what the arm holds and gives back what is drawn instead.
function holding(cls, look, weapon) {
  const hero = SETS[look][cls], key = cls === 'monk' ? 'over' : 'weapon'; // the fists are drawn over the hands
  const arm = (side) => (hero[side][key] ? { ...hero[side], [key]: weapon(hero[side][key], side) } : hero[side]);
  return { ...hero, far: arm('far'), near: arm('near') };
}
export const stillPose = (pose) => (pose === 'blink' ? 'idle' : pose); // only the eyes are different

export function paintGlow(ctx, cls, look, pose, kind = 'soft') {
  let head = null;
  const lit = (draw) => (p, ...at) => {
    const { width = 1, height = 1 } = ctx.canvas, m = ctx.getTransform(), size = Math.hypot(m.a, m.b);
    const own = Object.assign(document.createElement('canvas'), { width, height }); // the weapon alone, only for its shadow
    const alone = own.getContext('2d');
    alone.setTransform(m);
    draw(pen(alone), ...at);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowOffsetX = width; // the weapon itself lies outside, only its light falls into the picture
    for (const [color, part] of LIGHT[kind]) {
      ctx.shadowColor = color; ctx.shadowBlur = part * REACH[kind] * size;
      ctx.drawImage(own, -width, 0);
    }
    ctx.restore();
    own.width = own.height = 0;
    draw(p, ...at);
  };
  const hero = holding(cls, look, lit);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  figure(ctx, { ...hero, head(p, ...how) { head = ctx.getTransform(); hero.head(p, ...how); } }, stillPose(pose));
  ctx.setTransform(head); // the hand in front may hold its weapon near the face
  ctx.translate(...FACE); ctx.scale(1, 0.85);
  const soft = ctx.createRadialGradient(0, 0, 22, 0, 0, 30);
  soft.addColorStop(0, '#000000'); soft.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = soft;
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.fill();
  ctx.restore();
}

// A canvas that draws nothing and only knows where it is.
function follower() {
  let m = [1, 0, 0, 1, 0, 0];
  const before = [], nothing = () => {};
  const by = (a, b, c, d, e, f) => { const [A, B, C, D, E, F] = m; m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]; };
  const own = {
    save: () => before.push(m), restore: () => { m = before.pop(); },
    translate: (x, y) => by(1, 0, 0, 1, x, y), scale: (x, y) => by(x, 0, 0, y, 0, 0),
    rotate: (a) => by(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0),
    spot: (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]],
  };
  return new Proxy(own, { get: (target, name) => target[name] ?? nothing, set: () => true });
}

const known = new Map();
// The spots on the weapon in one pose, and the middle of the face. An empty hand has no spots.
export function spotsOf(cls, look, pose) {
  const key = `${cls} ${look} ${stillPose(pose)}`;
  if (known.has(key)) return known.get(key);
  const ctx = follower(), spots = [], list = SPOTS[cls][look];
  let face = null;
  const hero = holding(cls, look, (_, side) => (p, x, y, turn, pull) => {
    const open = pull?.[side === 'far' ? 0 : 1] ?? 1;
    if (open < 0) return; // the fan flies
    p.at(x, y, turn, () => spots.push(...(typeof list === 'function' ? list(open) : list).map((one) => ctx.spot(...one))));
  });
  figure(ctx, { ...hero, back: null, torso() {}, head() { face = ctx.spot(...FACE); } }, stillPose(pose));
  known.set(key, { spots, face });
  return known.get(key);
}

export const paintStar = (ctx) => twinkle(ctx, 0, 0, 9, '#ffb63c', '#fffdf0');

// The stars that twinkle now: [x, y, size]. Each one lights up and goes out in its place, then comes again at another spot. calm: they stand still.
const STARS = 6;
const CLEAR = 30; // so far from the middle of the face
export function starsOf(cls, look, pose, time, calm = false) {
  const { spots, face } = spotsOf(cls, look, pose), now = calm ? 0.2 : time;
  const free = spots.filter(([x, y]) => Math.hypot(x - face[0], y - face[1]) > CLEAR);
  if (!free.length) return [];
  return Array.from({ length: STARS }, (_, i) => {
    const at = now * 0.8 + i / STARS, round = Math.floor(at), [x, y] = free[(round * 2 + i) % free.length];
    return [x + (pick(round * 7 + i + 1) - 0.5) * 10, y + (pick(round * 5 + i + 3) - 0.5) * 10, Math.sin((at - round) * Math.PI) * (0.7 + pick(i + round) * 0.5)];
  });
}
