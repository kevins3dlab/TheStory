// What the lit lanterns of a weapon look like in a fight: from 5 a soft warm light around the weapon, from 10 also small flames and sparks.
// The light is one finished picture for every pose. It is painted by drawing the hero again as an eraser: everything that is in front of the
// light rubs it out, and so do the weapon itself and the face. So it can lie on top of the hero and never hides anything.
// The flames stand behind the hero. They are the same few small pictures for everybody, set on spots along the weapon.
import { figure } from './body.js';
import { flame, pick, twinkle } from './brushes.js';
import { pen } from './pen.js';
import { SETS } from './poses.js';

export const GLOWS_FROM = 5;
export const BURNS_FROM = 10;
export const litOf = (hero) => hero?.gear?.weapon?.lit ?? 0;

const FIRE = ['#7a2408', '#d8501a', '#ff9428', '#ffd55e', '#fff8d4'];
export const REACH = 16; // how far the light goes around the weapon
export const FLAMES = 3; // drawings of a flame
const TALL = { simple: 1.1, lantern: 1.5 }; // the Lantern weapons are wider, and a flame has to look out behind them
const FACE = [7, -50]; // its middle, inside the head

// Where flames stand on each weapon. The hand is at (0, 0) and the weapon points to the right.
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

export function paintGlow(ctx, cls, look, pose) {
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
    for (const [color, far] of [['rgba(255,120,30,.85)', REACH], ['rgba(255,190,80,.9)', REACH * 0.5]]) {
      ctx.shadowColor = color; ctx.shadowBlur = far * size;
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

export const paintFlame = (ctx, part) => flame(ctx, 0, 3, [15, 18, 13][part], [4.6, 4, 5][part], FIRE, [-2.5, 1.5, 3][part]);
export const paintSpark = (ctx) => twinkle(ctx, 0, 0, 3.2, FIRE[1], FIRE[4]);

// What burns now: [which flame or 'spark', x, y, size]. calm: it stands still.
const SPARKS = 4;
export function fireOf(cls, look, pose, time, calm = false) {
  const { spots } = spotsOf(cls, look, pose), now = calm ? 0 : time;
  if (!spots.length) return [];
  const flames = spots.map(([x, y], i) => [(Math.floor(now * 10) + i * 2) % FLAMES, x, y, (0.85 + pick(i + 1) * 0.35) * TALL[look]]);
  const sparks = Array.from({ length: SPARKS }, (_, i) => {
    const far = (now * 0.9 + 0.15 + i / SPARKS) % 1, [x, y] = spots[(i * 2 + 1) % spots.length];
    return ['spark', x + Math.sin(far * 6 + i * 2) * 4, y - 12 - far * 24, 1 - far * 0.7];
  });
  return [...flames, ...sparks];
}
