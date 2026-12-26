// The ultimates, drawn by hand. Far bigger than any skill. The ground is y = 0 and up is negative, like everywhere in the fight.
// For each one:
// color, size: its damage number. low: the number is lower, because the hero is up there. night: the colour and the strength of the dark that falls over the world meanwhile.
// place(run, x): where the hero is while it goes on: { x, y, swing, cast, move (one drawing, see hand/poses.js), turn, size, hidden }. x: the place on the road. Without it the hero stays there.
// sky:   behind everybody, while it goes on.    over: before everybody, while it goes on.
// hit:   where a blow lands. e: { x, from, n, last, radius, side }, t: 0 to 1. life: seconds of it, longer for the last blow.
// run: { id, at, all, n, x, toX, next, middle, left, wide }. next: where the next blow will most likely land. left, wide: what the screen shows.
import { drawHelper, glow } from '../sprites.js';
import { blob, burst, clamp, cloud, dart, flame, hoop, out, petal, pick, poly, puff, shard, slit, spike, stroke, swoosh, twinkle } from './brushes.js';
import { lantern, RAMPS } from './skills.js';
import { bubble, drop, MORE_RAMPS } from './skills-more.js';
import { lightFist, MONK_RAMPS } from './skills-monk.js';
import { bell, CHANTER_RAMPS, lightFan, ribbon, sign, TUNES } from './skills-chanter.js';
import { ULTIMATES } from '../../data/ultimates.js';

const { GOLD, STEEL, FIRE, SUN, ICE, VIOLET, LIME, PAPER } = RAMPS;
const { BLOOD, BOG, VENOM, MUD, POND, RIME } = MORE_RAMPS;
const { JADE, SILK } = MONK_RAMPS;
const { SILK: CLOTH, WINE } = CHANTER_RAMPS;
const FLURRY = ['strike', 'cross', 'kick', 'cross', 'strike', 'upper']; // what the monk does in the storm, one drawing for each blow
const MOONLIGHT = ['#1d5a34', '#4fa85a', '#a4e88a', '#e2ffc4', '#ffffff'];
const between = (v, a, b) => clamp((v - a) / (b - a));
const at = (ctx, x, y, size, draw, turn = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size, size); draw(); ctx.restore(); };
const TOP = -270; // just above the screen

// A sword of light, as long as a house. Its point is at (x, y) and looks down.
function skySword(ctx, x, y, s) {
  at(ctx, x, y, s, () => {
    poly(ctx, [[0, 6], [-21, -26], [-17, -150], [17, -150], [21, -26]], GOLD[0]);
    poly(ctx, [[0, 0], [-16, -27], [-13, -148], [0, -148]], GOLD[4]);
    poly(ctx, [[0, 0], [16, -27], [13, -148], [0, -148]], GOLD[3]);
    poly(ctx, [[0, -22], [-4, -34], [-3, -146], [3, -146], [4, -34]], GOLD[2]);
    poly(ctx, [[-46, -170], [-36, -146], [36, -146], [46, -170], [26, -160], [-26, -160]], GOLD[0]);
    poly(ctx, [[-40, -165], [-33, -149], [33, -149], [40, -165], [24, -156], [-24, -156]], GOLD[2]);
    poly(ctx, [[0, -172], [11, -157], [0, -142], [-11, -157]], '#ffffff');
  });
}
const SWORD = 0.86;
const pointOf = (now) => TOP + (8 - TOP) * between(now, 0.6, 0.8) ** 1.6; // where the point of the falling sword is
// The lantern of the mage. (x, y) is its middle.
function greatLantern(ctx, x, y, s, turn) {
  glow(ctx, x, y, 120 * s, 0.95, '255,170,70');
  at(ctx, x, y, s * 4.3, () => {
    lantern(ctx, 0, 0, 1);
    for (const y2 of [-4.5, 0.5]) stroke(ctx, [[-9, y2], [-4.6, y2 + 0.8], [3, y2 + 0.8], [9, y2]], PAPER[1], 0.8);
    poly(ctx, [[-6, -12.6], [6, -12.6], [5, -16], [-5, -16]], GOLD[0]); poly(ctx, [[-4.6, -13.2], [4.6, -13.2], [3.8, -15.2], [-3.800, -15.2]], GOLD[2]);
    poly(ctx, [[-5, 12.6], [5, 12.6], [4, 15.6], [-4, 15.6]], GOLD[0]); poly(ctx, [[-3.7, 13], [3.7, 13], [3, 14.8], [-3, 14.8]], GOLD[2]);
    flame(ctx, 0, 6, 11, 4, [FIRE[2], FIRE[3], SUN[3], SUN[4], '#ffffff']);
  }, turn);
}
// A full moon with spots. cols: line, deep, base, light, white.
function fullMoon(ctx, x, y, r, cols) {
  blob(ctx, x, y, r + 3, r + 3, cols[0]); blob(ctx, x, y, r, r, cols[2]); blob(ctx, x - r * 0.1, y - r * 0.1, r * 0.86, r * 0.86, cols[3]);
  for (const [a, b, s] of [[-0.35, -0.3, 0.2], [0.3, 0.05, 0.26], [-0.2, 0.42, 0.15], [0.32, -0.5, 0.1], [-0.62, 0.12, 0.09]]) blob(ctx, x + a * r, y + b * r, r * s, r * s * 0.86, cols[2]);
}
const GLOOM = ['#160a34', '#2c1660', '#3f2284', '#5b36ac', '#8a62dc'];
const DARK_RED = ['#2c0612', '#6e1020', '#b01e30', '#e04038', '#ff8a5c'];
// When the blow with this number lands.
const timeOf = (id, n) => { const u = ULTIMATES[id]; return n < u.count ? u.first + n * u.every : u.last ? u.last.at : Infinity; };
// What is on its way down: from 0 (at the top) to 1 (lands now), for the next few blows. Calls draw(p, n).
function coming(run, long, draw) {
  for (let n = run.n + 2; n >= run.n; n--) {
    const p = 1 - (timeOf(run.id, n) - run.at) / long;
    if (p > 0 && p <= 1) draw(p, n);
  }
}
const aside = (n) => (pick(n + 3) - 0.5) * 34; // not all on the same spot
const giantAt = (n) => n === ULTIMATES.frogRain.count;

export const ULTS = {
  // ---------- fighter: up into the sky, and down with a sword as long as a house ----------
  skyfallSlam: {
    color: '#ffc93a', size: 34, low: true, night: ['20,16,44', 0.5], life: 1, shake: 1,
    place({ at: now, toX }, x) {
      const there = toX; // stands on the sword all the way down
      if (now < 0.12) return { x, y: 0, cast: 0.95 };
      if (now < 0.42) return { x: x + (there - x) * 0.4 * between(now, 0.12, 0.42), y: -310 * out(between(now, 0.12, 0.42)), cast: 0.5 };
      if (now < 0.62) return { hidden: true, x: there, y: -310 };
      if (now < 1) return { x: there, y: pointOf(now) - 172 * SWORD, cast: 0.5 };
      const back = between(now, 1, 1.3);
      return { x: there + (x - there) * back, y: (8 - 172 * SWORD) * (1 - back ** 2) - Math.sin(back * Math.PI) * 40, cast: back < 0.8 ? 0.5 : 0 };
    },
    mount(ctx, { at: now, toX }) { if (now > 0.6 && now < 0.8) skySword(ctx, toX, pointOf(now), SWORD); },
    sky(ctx, { at: now, toX }) {
      if (now > 0.4 && now < 0.8) { // where it will land
        const p = between(now, 0.4, 0.8);
        glow(ctx, toX, -10, 90 * p, 0.7, '255,200,90');
        poly(ctx, [[toX - 34 * p, TOP], [toX + 34 * p, TOP], [toX + 52 * p, 4], [toX - 52 * p, 4]], 'rgba(255,222,130,.28)');
        hoop(ctx, toX, 2, 110 - 60 * p, 18 - 9 * p, 3, GOLD);
      }
    },
    over(ctx, { at: now, toX }, { x }) {
      if (now > 0.12 && now < 0.45) { const t = between(now, 0.12, 0.45); hoop(ctx, x, 2, 50 * out(t), 10 * out(t), 5 * (1 - t), GOLD); for (let i = 0; i < 4; i++) slit(ctx, x + (i - 1.5) * 11, -60 - t * 130 - pick(i) * 40, Math.PI / 2, 40 * (1 - t), 3, GOLD); }
      if (now > 0.42 && now < 0.64) twinkle(ctx, toX, -222, 30 * Math.sin(between(now, 0.42, 0.64) * Math.PI), GOLD[1], '#ffffff');
    },
    hit(ctx, e, t) {
      const p = out(clamp(t * 1.9)), gone = 1 - between(t, 0.55, 1);
      glow(ctx, 0, -50, 200, 0.7 * (1 - t), '255,205,100');
      if (t < 0.3) burst(ctx, 0, -50, 150 * (0.6 + t * 1.6), 13, [GOLD[1], GOLD[2], GOLD[4]], 0.1, 0.36, 0.8);
      hoop(ctx, 0, 3, e.radius * p, 24 * p, 11 * (1 - t) + 0.5, GOLD); hoop(ctx, 0, 3, e.radius * 0.7 * p, 16 * p, 6 * (1 - t) + 0.5, STEEL);
      for (const side of [-1, 1]) for (let i = 0; i < 6; i++) { // the road stands up on both sides
        const far = 28 + i * 29, up = clamp((p * e.radius - far + 40) / 40) * gone;
        spike(ctx, side * far, 6, (92 - i * 11) * up, 14 - i, side * (12 + i * 3), i % 2 ? STEEL : GOLD);
      }
      if (t < 0.7) skySword(ctx, 0, 8 + between(t, 0.45, 0.7) * 200, SWORD); // stuck in the ground, then it sinks
      for (let i = 0; i < 12; i++) { const a = -Math.PI * (0.06 + (i / 11) * 0.88), far = (100 + pick(i) * 90) * p; shard(ctx, Math.cos(a) * far, Math.sin(a) * far * 0.95 + t * t * 130, a + t * 6, 13 * gone, 5 * gone, i % 3 ? STEEL : GOLD); }
    },
  },

  // ---------- rogue: everywhere at once, and at the end every cut lights up ----------
  thousandShadows: {
    color: '#d7a4ff', size: 29, night: ['20,6,40', 0.6], life: 0.4, shake: 1,
    place(run, x) {
      const { at: now, n } = run;
      if (now < 0.1) return { x, y: 0, cast: 0.95 };
      if (now > 1.93) return { x, y: 0, cast: 0.6 }; // back, and turned away
      if (now > 1.72) return { x: x + 10, y: 0, cast: 0.95 }; // the short, quiet moment before the end
      return { ...spot(run, n), swing: 0.8 - 0.35 * clamp((now - timeOf(run.id, n - 1)) / 0.16), size: 1.08 };
    },
    sky(ctx, { at: now, middle }) {
      glow(ctx, middle, -50, 190, 0.5 * between(now, 0, 0.3), '150,80,240');
      cloud(ctx, Array.from({ length: 11 }, (_, i) => [middle + (i - 5) * 25 + Math.sin(now * 5 + i) * 6, -3 - pick(i) * 13, (12 + pick(i + 5) * 11) * out(between(now, 0, 0.25)) * (1 - between(now, 1.95, 2.2))]).filter((one) => one[2] > 1), GLOOM);
    },
    over(ctx, { at: now }, { x }) {
      if (now < 0.35) { const t = now / 0.35; for (let i = 0; i < 6; i++) puff(ctx, x + Math.cos(i) * 40 * t, -26 + Math.sin(i * 1.7) * 30 * t, 15 * (1 - t), GLOOM); }
    },
    hit(ctx, e, t) {
      if (!e.last) { // a cut that stays in the air until the end
        const turn = -0.75 + (e.n % 5) * 0.62 + (e.n % 2) * 0.3;
        const y = -34 + (pick(e.n) - 0.5) * 34;
        const fresh = 1 - between(t, 0, 0.35);
        slit(ctx, 0, y, turn, 46 + fresh * 44, 2.2 + fresh * 8, VIOLET);
        if (fresh > 0.3) burst(ctx, 0, y, 30 * fresh, 6, [VIOLET[2], VIOLET[3], '#ffffff'], turn, 0.3, 1);
        return;
      }
      const p = out(t);
      glow(ctx, 0, -40, 160, 0.7 * (1 - t), '190,120,255');
      for (let i = 0; i < 8; i++) slit(ctx, 0, -40, -0.75 + i * 0.39, 150 * (0.7 + p * 0.4), 13 * (1 - t), VIOLET);
      if (t < 0.45) burst(ctx, 0, -40, 90 * (0.7 + t), 12, [VIOLET[2], VIOLET[3], '#ffffff'], 0.2, 0.3, 1);
      hoop(ctx, 0, 2, 150 * p, 18 * p, 7 * (1 - t) + 0.5, VIOLET);
      for (let i = 0; i < 12; i++) shard(ctx, Math.cos(i * 0.52) * 130 * p, -40 + Math.sin(i * 0.52) * 90 * p, i * 0.52, 15 * (1 - t), 5 * (1 - t), VIOLET);
    },
  },

  // ---------- mage: a paper lantern as big as a tower falls down ----------
  greatLantern: {
    color: '#ff9a3c', size: 34, night: ['30,14,34', 0.55], life: 1.1, shake: 1,
    place: ({ at: now }, x) => ({ x, y: -6 * Math.sin(between(now, 0, 1.1) * Math.PI), cast: now < 1.15 ? 0.5 : 0, move: now < 1.15 ? 'float' : undefined }),
    sky(ctx, { at: now, middle }, { x }) {
      glow(ctx, x, -40, 60, 0.7, '255,190,90');
      for (let i = 0; i < 9; i++) { const up = (now * 0.7 + i * 0.23) % 1; at(ctx, middle + (i - 4) * 46, -20 - up * 210, 0.55 * Math.sin(up * Math.PI), () => lantern(ctx, 0, 0, 1)); }
      hoop(ctx, middle, 2, 50 + 50 * between(now, 0.2, 1.1), 14, 3, FIRE);
    },
    over(ctx, { at: now, middle }) {
      if (now >= 1.1) return;
      const p = between(now, 0.12, 1.1) ** 2.2;
      const x = middle - 120 * (1 - p), y = TOP - 60 + (TOP * -1 + 2) * p;
      for (let i = 0; i < 5; i++) at(ctx, x - 14 + i * 7, y - 34, 1, () => flame(ctx, 0, 0, 120 + pick(i + Math.floor(now * 12)) * 60, 25 - Math.abs(i - 2) * 5, FIRE), -0.42);
      greatLantern(ctx, x, y, 1, 0.12 * Math.sin(now * 9));
    },
    hit(ctx, e, t) {
      const p = out(clamp(t * 1.8)), gone = 1 - between(t, 0.5, 1);
      glow(ctx, 0, -50, 210, 0.7 * (1 - t), '255,160,60');
      if (t < 0.32) burst(ctx, 0, -58, 160 * (0.6 + t * 1.5), 14, [FIRE[2], FIRE[3], '#ffffff'], 0.1, 0.42, 0.82);
      hoop(ctx, 0, 3, e.radius * p, 24 * p, 11 * (1 - t) + 0.5, FIRE);
      for (let i = 0; i < 9; i++) { const k = (i - 4) / 4; flame(ctx, k * e.radius * 0.92 * p, 6, (128 - Math.abs(k) * 74) * gone * (0.86 + pick(i + Math.floor(t * 12)) * 0.28), 21 * gone, FIRE, k * 22); }
      for (let i = 0; i < 8; i++) { const a = -Math.PI * (0.1 + (i / 7) * 0.8); at(ctx, Math.cos(a) * 170 * p, -30 + Math.sin(a) * 130 * p + t * t * 30, 0.95 * gone, () => lantern(ctx, 0, 0, 1), a + t * 2); }
      for (let i = 0; i < 6; i++) petal(ctx, Math.cos(i * 1.1) * 120 * p, -60 + Math.sin(i * 1.1) * 80 * p, i + t * 5, 1.8 * gone, FIRE[0], FIRE[3]);
    },
  },

  // ---------- archer: the moon opens, and its arrows find everybody ----------
  moonfall: {
    color: '#b8f27a', size: 28, night: ['8,24,40', 0.55], life: 0.42, shake: 0.25,
    place: ({ at: now }, x) => ({ x, y: 0, cast: now < 2.9 ? 0.5 : 0, move: now < 2.9 ? 'skyShot' : undefined }),
    sky(ctx, { at: now, all, middle }) {
      const open = out(between(now, 0, 0.4)) * (1 - between(now, all - 0.25, all));
      glow(ctx, middle - 10, -196, 170 * open, 0.9, '190,255,170');
      at(ctx, middle - 10, -196, open, () => { fullMoon(ctx, 0, 0, 50, MOONLIGHT); });
      for (let i = 0; i < 6; i++) twinkle(ctx, middle + (i - 2.5) * 62, -214 + pick(i) * 60, (6 + Math.sin(now * 7 + i * 2) * 3) * open, MOONLIGHT[1], '#ffffff');
      if (now < 0.9) hoop(ctx, middle - 10, -196, 60 + now * 90, 60 + now * 90, 4 * (1 - now / 0.9), MOONLIGHT);
    },
    over(ctx, run, { x }) {
      const { at: now, next, middle } = run;
      const shot = (now * 5) % 1; // the arrows of the archer fly up to the moon
      if (now < 2.7) dart(ctx, x + 18 + shot * 90, -56 - shot * 210, -1.16, 24, LIME, 40);
      coming(run, 0.2, (p, n) => { const x1 = next + aside(n); dart(ctx, middle + (x1 - middle) * p, -190 + 160 * p, Math.atan2(160, x1 - middle), 34, LIME, 70); });
    },
    hit(ctx, e, t) {
      const x = aside(e.n), p = out(t);
      glow(ctx, x, -24, 70, 1 - t, '180,255,140');
      if (t < 0.5) { slit(ctx, x, -90, Math.PI / 2, 84 * (1 - t), 7 * (1 - t * 2), LIME); burst(ctx, x, -26, 44 * (0.6 + t), 8, [LIME[2], LIME[3], '#ffffff'], e.n, 0.3, 1); }
      hoop(ctx, x, 2, 50 * p, 8 * p, 4 * (1 - t) + 0.4, LIME);
      for (let i = 0; i < 5; i++) petal(ctx, x + Math.cos(i * 1.3 + e.n) * 46 * p, -26 + Math.sin(i * 1.3 + e.n) * 38 * p, i + t * 4, 1.3 * (1 - t), LIME[0], LIME[3]);
    },
  },

  // ---------- berserker: a red moon, and nobody can stop this ----------
  bloodMoon: {
    color: '#ff5a48', size: 36, night: ['52,2,14', 0.5], life: 0.9, shake: 1,
    place: ({ at: now }, x) => (now > 7.55 && now < 8 ? { x, y: -46 * Math.sin(between(now, 7.55, 8) * Math.PI), cast: 0.95, size: 1.34 } : { x, y: 0, size: 1 + 0.26 * out(between(now, 0, 0.4)) * (1 - between(now, 8.1, 8.3)) }),
    sky(ctx, { at: now, all, left, wide }, { x }) {
      const up = out(between(now, 0, 0.7)) * (1 - between(now, all - 0.25, all));
      const mx = left + wide * 0.56, y = -60 - 116 * up;
      glow(ctx, mx, y, 170 * up, 0.9 + Math.sin(now * 5) * 0.08, '255,60,40');
      at(ctx, mx, y, up, () => fullMoon(ctx, 0, 0, 62, DARK_RED));
      // fire behind the hero, so the face stays free
      glow(ctx, x, -36, 96, 0.85 * up, '255,50,36');
      const k = Math.floor(now * 12);
      for (let i = 0; i < 7; i++) flame(ctx, x + (i - 3) * 13, 4, (62 + pick(i + k) * 44 - Math.abs(i - 3) * 13) * up, 14, BLOOD, (i - 3) * 4);
    },
    over(ctx, { at: now }, { x }) {
      if (now < 0.55) { const t = now / 0.55; hoop(ctx, x, -34, 130 * out(t), 96 * out(t), 9 * (1 - t), BLOOD); hoop(ctx, x, 3, 180 * out(t), 22 * out(t), 6 * (1 - t), BLOOD); }
      for (let i = 0; i < 6; i++) { const up = (now * 0.8 + i * 0.31) % 1; petal(ctx, x + (i - 2.5) * 21, -6 - up * 120, i + now * 3, 1.1 * (1 - up), BLOOD[0], BLOOD[3]); }
    },
    hit(ctx, e, t) {
      const p = out(clamp(t * 2.3)), gone = 1 - between(t, 0.45, 1);
      glow(ctx, 30 * e.side, -50, 190, 0.7 * (1 - t), '255,50,36');
      at(ctx, -34 * e.side, -44, 1, () => { ctx.scale(e.side, 1); swoosh(ctx, 128, -2.3, -2.3 + p * 3.5, 62 * gone, BLOOD, 0.86); });
      if (t < 0.35) burst(ctx, 0, -42, 120 * (0.6 + t * 1.6), 11, [BLOOD[2], BLOOD[3], '#ffffff'], 0.3, 0.34, 0.86);
      hoop(ctx, 0, 3, (e.radius + 40) * p, 22 * p, 10 * (1 - t) + 0.5, BLOOD);
      for (let i = 0; i < 9; i++) spike(ctx, (i - 4) * 33 * p, 6, (72 - Math.abs(i - 4) * 11) * p * gone, 11, (i - 4) * 6, i % 2 ? BLOOD : MUD);
      for (let i = 0; i < 12; i++) { const a = -Math.PI * (0.05 + (i / 11) * 0.9); drop(ctx, Math.cos(a) * 150 * p, -20 + Math.sin(a) * 120 * p + t * t * 110, 8 * gone, a, BLOOD); }
    },
  },

  // ---------- witch: it rains frogs. The last one is the biggest ----------
  frogRain: {
    color: '#b4f25a', size: 28, night: ['16,30,20', 0.5], life: 0.55, shake: 0.3,
    place: ({ at: now }, x) => ({ x, y: 0, cast: now < 2.6 ? 0.5 : 0, move: now < 2.6 ? 'laugh' : undefined }),
    sky(ctx, { at: now, all, middle }) {
      const up = out(between(now, 0, 0.35)) * (1 - between(now, all - 0.3, all));
      glow(ctx, middle, -225, 200 * up, 0.8, '150,235,70');
      if (up > 0.05) cloud(ctx, [[-128, 4, 24], [-92, -6, 32], [-52, 6, 34], [-10, -4, 40], [34, 7, 33], [76, -4, 36], [118, 5, 25], [146, -4, 17]].map(([dx, dy, r]) => [middle + dx + Math.sin(now * 2 + dx) * 4, -240 + dy, r * up]), POND);
      for (let i = 0; i < 9; i++) { const f = (now * 1.9 + i * 0.37) % 1; drop(ctx, middle + (i - 4) * 32, -205 + f * 205, 3.6 * up, Math.PI / 2, VENOM); }
    },
    over(ctx, run) {
      const { next, middle } = run;
      coming(run, 0.3, (p, n) => {
        const giant = giantAt(n), x = giant ? middle : next + aside(n);
        if (giant) { blob(ctx, x, 3, 90 * p, 12 * p, 'rgba(10,20,14,.5)'); }
        frog(ctx, x, (TOP - 60) * (1 - p * p), giant ? 1.9 : 1.25 + pick(n) * 0.35, giant, giant ? 0 : (1 - p) * 2.4 * (n % 2 ? 1 : -1), 1.12);
      });
    },
    hit(ctx, e, t) {
      const p = out(t), big = e.last ? 1 : 0.42, x = e.last ? 0 : aside(e.n), way = e.n % 2 ? 1 : -1;
      glow(ctx, x, -20, 190 * big, 1 - t, '150,235,70');
      if (t < 0.4) burst(ctx, x, -22, 130 * big * (0.6 + t * 1.3), 9, [BOG[2], VENOM[2], VENOM[4]], e.n, 0.4, 0.8);
      hoop(ctx, x, 3, 165 * big * p, 21 * big * p, 9 * big * (1 - t) + 0.5, VENOM);
      for (let i = 0; i < (e.last ? 14 : 6); i++) { const a = -Math.PI * (0.06 + pick(i + e.n) * 0.88), far = 170 * big * p; drop(ctx, x + Math.cos(a) * far, Math.sin(a) * far * 0.8 + t * t * 90 * big, 11 * big * (1 - t * 0.7), a, i % 2 ? VENOM : BOG); }
      if (e.last) { // sits there, flat from the fall, and sinks into the pond
        const flat = 1 - 0.45 * Math.max(0, 1 - t * 5);
        ctx.save(); ctx.globalAlpha *= 1 - between(t, 0.7, 1); ctx.translate(x, between(t, 0.7, 1) * 40); ctx.scale(2 - flat, flat); frog(ctx, 0, 0, 1.9, true, 0, 1); ctx.restore();
        for (let i = 0; i < 6; i++) bubble(ctx, (i - 2.5) * 48, -8 - t * (60 + pick(i) * 60), 11 * (1 - t), VENOM);
      } else frog(ctx, x + way * 95 * t, -Math.sin(t * Math.PI) * 74, 1.35 * (1 - between(t, 0.7, 1)), false, way * t * 1.2, 1); // and hops away
    },
  },

  // ---------- hunter: Burr as big as a house, with the hunter on top ----------
  greatBadger: {
    color: '#9fe4ff', size: 30, night: ['8,22,48', 0.5], life: 0.8, shake: 0.7,
    place(run, x) {
      const { at: now } = run;
      const back = between(now, 2.26, 2.46);
      const b = ride(run, x);
      const up = out(between(now, 0, 0.3)) * (1 - back);
      return { x: b.x + (x - b.x) * back - b.dir * 12 * up, y: b.y - 88 * up, dir: b.dir, cast: 0.5, front: true };
    },
    sky(ctx, run, { x }) {
      const b = ride(run, x);
      glow(ctx, b.x, -60, 150, 0.8, '110,200,255');
      for (let i = 0; i < 10; i++) { const f = (run.at * 0.7 + i * 0.29) % 1; blob(ctx, run.left + ((i * 71 + run.at * 160) % run.wide), -250 + f * 250, 2.6, 2.6, '#eafaff'); }
    },
    // Before the monsters, but behind the hunter, see front above.
    mount(ctx, run, { x }) {
      const { at: now } = run, b = ride(run, x);
      const s = 3.3 * out(between(now, 0, 0.3)) * (1 - between(now, 2.26, 2.46));
      if (s < 0.2) return;
      if (now > 0.4) for (let i = 0; i < 4; i++) { slit(ctx, b.x - b.dir * (110 + i * 24), -20 - i * 22, 0, 58, 5 - i * 0.6, ICE); puff(ctx, b.x - b.dir * (60 + i * 20), -2, 15 - i * 2.4, RIME); }
      ctx.save(); ctx.translate(b.x, b.y + 4); ctx.scale(b.dir * s, s);
      drawHelper(ctx, 'badger', { time: now * 1.8, walking: now > 0.35, swing: 0 });
      ctx.restore();
    },
    over(ctx, { at: now }, { x }) {
      if (now < 0.4) { const t = now / 0.4; hoop(ctx, x, 3, 130 * out(t), 18 * out(t), 8 * (1 - t), ICE); for (let i = 0; i < 8; i++) shard(ctx, x + Math.cos(i * 0.8) * 110 * out(t), -46 + Math.sin(i * 0.8) * 80 * out(t), i * 0.8, 13 * (1 - t), 5 * (1 - t), ICE); }
    },
    hit(ctx, e, t) { // ice stands up where Burr has run
      const way = Math.sign(e.x - e.from) || 1, long = Math.abs(e.x - e.from), gone = 1 - between(t, 0.6, 1);
      ctx.translate(-(e.x - e.from), 0);
      for (let i = 0; i < 11; i++) {
        const far = (i + 0.5) / 11, up = clamp((t * 2.1 - far) * 5) * gone;
        spike(ctx, way * far * long, 6, (30 + pick(i + e.n) * 40) * up, 10, way * 12, i % 3 ? ICE : RIME);
        if (i % 2 && up > 0.1) shard(ctx, way * far * long, -46 - 60 * t * pick(i), i + t * 5, 9 * gone, 3.6 * gone, ICE);
      }
    },
  },

  // ---------- monk: a storm of punches and kicks, and at the end an uppercut as high as the sky ----------
  stormOfFists: {
    color: '#8ff5d4', size: 26, night: ['4,34,44', 0.6], life: 0.45, shake: 0.9,
    place(run, x) { // rushes in, hits with everything, jumps with the last blow, and is back
      const { at: now, middle } = run, side = Math.sign(middle - x) || 1, near = middle - side * 62;
      const go = out(between(now, 0, 0.22)) * (1 - between(now, 2.62, 2.8)), up = Math.sin(between(now, 2.2, 2.66) * Math.PI);
      const move = now < 0.22 ? 'fly' : now < 2.05 ? FLURRY[run.n % FLURRY.length] : now < 2.24 ? 'crouch' : now < 2.62 ? 'upper' : 'idle';
      return { x: x + (near - x) * go, y: -96 * up, dir: side, move, cast: 0.5 };
    },
    sky(ctx, run, { x }) { // the air is torn around the fight
      const { at: now, middle } = run, k = out(between(now, 0.1, 0.4)) * (1 - between(now, 2.6, 2.8)), beat = Math.floor(now * 12);
      glow(ctx, middle, -56, 210 * k, 0.75, '90,240,200');
      if (now < 0.3) for (let i = 0; i < 3; i++) slit(ctx, (x + middle) / 2, -14 - i * 15, 0, Math.abs(middle - x) / 2 + 20, 7 * (1 - now / 0.3), i === 1 ? SUN : JADE);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + pick(beat + i) * 0.3, r = 150 + pick(i * 3 + beat) * 60; slit(ctx, middle + Math.cos(a) * r, -56 + Math.sin(a) * r * 0.8, a, 46 * k, 4.5 * k, i % 4 ? JADE : SUN); }
    },
    over() {},
    hit(ctx, e, t) {
      if (e.last) { // a fist as high as a house shoots up
        const p = out(clamp(t * 1.9)), fade = 1 - between(t, 0.5, 0.92);
        glow(ctx, 0, -90, 230, 0.95 * (1 - t), '120,255,220'); hoop(ctx, 0, 5, 230 * p, 28 * p, 16 * (1 - t) + 0.5, JADE);
        for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 34; slit(ctx, x, -60 - p * 90 - pick(i) * 40, Math.PI / 2, 74 * fade, 8 * fade, i % 2 ? JADE : SUN); }
        for (let i = 0; i < 4; i++) stroke(ctx, [[0, 6], [[-1, -0.5, 0.5, 1][i] * 90 * p, 3 + (i % 2) * 7], [[-1, -0.5, 0.5, 1][i] * 170 * p, 7]], i % 2 ? '#0c1420' : JADE[3], 5 * (1 - t));
        if (t < 0.4) burst(ctx, 0, -40, 90 + p * 90, 14, [JADE[1], JADE[2], SUN[3], '#ffffff'], 0.1, 0.42, 1);
        lightFist(ctx, 0, -20 - p * 130, 4.4 * fade, -Math.PI / 2);
        return;
      }
      // from the side of the monk, high and low. Every fourth one is gold
      const way = e.side || 1, y = -18 - pick(e.n * 5 + 2) * 52, p = out(clamp(t * 3.4)), fade = 1 - between(t, 0.45, 1), lean = (pick(e.n * 3 + 1) - 0.5) * 0.7;
      const x = -way * (96 * (1 - p) + 12);
      slit(ctx, x - way * 46, y, lean * way, 56 * fade, 7 * fade, e.n % 4 ? JADE : SUN);
      lightFist(ctx, x, y, 1.5 * fade, way > 0 ? lean : Math.PI - lean, e.n % 4 === 3 ? SUN : e.n % 2 ? JADE : SILK);
      if (p > 0.5) { burst(ctx, way * 16, y, 42 * fade, 9, [JADE[1], SUN[3], '#ffffff'], e.n, 0.36, 1); hoop(ctx, way * 14, y, 8 + 22 * t, 14 + 44 * t, 5 * fade, JADE); }
    },
  },

  // ---------- chanter: all three signs rise, and wings of golden cloth open. The wings stay as long as the verse lasts, see paintVerse ----------
  lastVerse: {
    color: '#ffe28a', size: 28, night: ['46,14,40', 0.5], life: 0.8, shake: 0.6,
    place({ at: now }, x) { // sings, floating a little, and then goes on fighting with the wings
      if (now >= VERSE) return { x, y: 0 };
      return { x, y: -20 * Math.sin(between(now, 0.2, VERSE) * Math.PI), move: now < 0.2 ? 'gather' : now < 1.2 ? 'sing' : 'cast', cast: 0.5 };
    },
    sky(ctx, { at: now }, { x }) {
      const up = out(between(now, 0.05, 0.5)), k = up * (1 - between(now, VERSE - 0.35, VERSE));
      if (k <= 0.02) return;
      glow(ctx, x, -70, 230 * k, 0.85, '255,206,90');
      for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.04 + (i / 8) * 0.92) + Math.sin(now * 2 + i) * 0.03; slit(ctx, x + Math.cos(a) * 130, -40 + Math.sin(a) * 120, a, 92 * k, (i % 2 ? 6 : 10) * k, i % 2 ? WINE : CLOTH); } // like the ribs of a giant fan
      ['wind', 'stone', 'ember'].forEach((id, i) => { const [dx, dy] = [[-104, -104], [104, -104], [0, -176]][i], s = k * out(between(now, 0.15 + i * 0.12, 0.55 + i * 0.12)); hoop(ctx, x + dx, dy, 34 * s, 34 * s, 3.4, TUNES[id]); sign(ctx, id, x + dx, dy, 2.3 * s); });
      for (let i = 0; i < 4; i++) ribbon(ctx, (u) => { const a = now * 3.2 + i * Math.PI / 2 - u * 2; return [x + Math.cos(a) * (62 + u * 26), 2 - (1 - u) * 118 * k + Math.sin(a) * 15]; }, 8 * k, i % 2 ? WINE : CLOTH, 12);
    },
    over(ctx, { at: now }, { x }) { // waves over the whole squad, low, so nobody is hidden
      for (let i = 0; i < 3; i++) { const t = between(now, 0.25 + i * 0.22, 1.05 + i * 0.22); if (t > 0 && t < 1) hoop(ctx, x, 4, 250 * out(t), 27 * out(t), 9 * (1 - t) + 0.4, Object.values(TUNES)[i]); }
      if (now < VERSE) for (let i = 0; i < 6; i++) { const q = (now * 0.9 + i * 0.37) % 1, side = i % 2 ? 1 : -1; bell(ctx, x + side * (46 + pick(i) * 70), -6 - q * 120, 0.42 * Math.sin(q * Math.PI)); }
    },
    hit(ctx, e, t) { // only if the verse ends with a blow
      const p = out(t), fade = 1 - t;
      glow(ctx, 0, -40, 150, 0.8 * fade, '255,206,90'); hoop(ctx, 0, 4, 150 * p, 20 * p, 10 * fade + 0.5, CLOTH);
      burst(ctx, 0, -34, 60 * (0.5 + p * 0.5) * (1 - t * 0.5), 10, [WINE[1], CLOTH[2], '#ffffff'], 0.2, 0.4, 0.9);
      for (const s of [-1, 1]) lightFan(ctx, s * 70 * p, -40, 1.1 * fade, t * 14 * s, 1.1, s > 0 ? CLOTH : WINE);
    },
  },
};
const VERSE = 1.4; // seconds of the big show. The verse itself lasts longer

// Where a shadow of the rogue stands for the cut with this number: from all sides, also from above.
const SIDES = [[-34, 0], [36, -6], [-20, -52], [30, -40], [-42, -18], [24, 0]];
function spot({ cuts, middle }, n) {
  const [dx, dy] = SIDES[n % SIDES.length];
  const x = (cuts?.[n - 1] ?? middle) + dx;
  return { x, y: dy, dir: dx < 0 ? 1 : -1 };
}
// The last places, for the shadows that stay behind for a moment. The newest first.
export const echoes = (run) => (run.id === 'thousandShadows' && run.at > 0.1 && run.at < 1.8 ? [1, 2, 3, 4].filter((i) => run.n - i > 0).map((i) => ({ ...spot(run, run.n - i), alpha: 0.75 - i * 0.14 })) : []);

// Burr runs from where the last blow began to where it ends, in a big leap.
function ride({ at: now, from, to, n, id }, x) {
  if (from == null) return { x, y: 0, dir: 1 };
  const p = between(now, timeOf(id, n - 1), timeOf(id, n - 1) + 0.42);
  const soft = p * p * (3 - 2 * p);
  return { x: from + (to - from) * soft, y: -Math.abs(Math.sin(p * Math.PI * 2)) * 16, dir: Math.sign(to - from) || 1 };
}

function frog(ctx, x, y, s, giant, turn, tall) {
  if (s < 0.1) return;
  ctx.save(); ctx.translate(x, y - (turn ? 14 * s : 0)); ctx.rotate(turn); ctx.scale(s, s * tall); ctx.translate(0, turn ? 14 : 0);
  drawHelper(ctx, giant ? 'croaker' : 'toadling', { time: 0, swing: giant ? 0 : 0.6 });
  ctx.restore();
}

// The warm light that goes on healing the squad after the lantern: small lights that rise at every hero. part: how much time is left, 1 to 0.
export function drawKindLight(ctx, part, time) {
  const strong = Math.min(1, part * 4);
  glow(ctx, 0, -24, 62, 0.5 * strong, '255,200,110');
  for (let i = 0; i < 3; i++) { const up = (time * 0.5 + i / 3) % 1; at(ctx, Math.sin(i * 2.4 + time) * 24, -6 - up * 74, 0.42 * Math.sin(up * Math.PI) * strong, () => lantern(ctx, 0, 0, 1)); }
}
