// The skill icons, drawn with the same brushes as the skills and with the real weapons of the heroes.
// Every picture is on a grid of 48 by 48.
import { pen } from './pen.js';
import { WEAPONS } from './heroes-lantern.js';
import { blob, burst, cloud, dart, flame, hoop, jag, lightning, moon, petal, plus, poly, shard, slit, snowflake, spike, stroke, swoosh, twinkle } from './brushes.js';
import { lantern, RAMPS, shieldShape } from './skills.js';
import { bubble, drop, eye, flask, MORE_RAMPS, mushroom } from './skills-more.js';
import { NEW_PICTURES } from './skills-new.js';
import { LATE_PICTURES } from './skills-26.js';
import { MONK_PICTURES } from './skills-monk.js';
import { CHANTER_PICTURES } from './skills-chanter.js';
import { axe, axes } from './berserker.js';
import { crossbow, iceBolt } from './hunter.js';
import { crook } from './witch.js';
import { paintHelper } from './helpers.js';

const { GOLD, STEEL, IRON, BLUE, LEAF, EARTH, FIRE, SUN, VOLT, PAPER, ICE, VIOLET, LIME, PEARL, TEAL, ROPE, MOON, ROSE, CRIMSON, SMOKE, MAGENTA, PEACH, NIGHT } = RAMPS;
const { COLD, BLOOD, BONE, BRASS, RUST, RIME, SOOT, VENOM, BOG, PLUM, MUD, POND } = MORE_RAMPS;
const ALL_WEAPONS = { ...WEAPONS, axe, crossbow, crook };
const put = (ctx, x, y, turn, size, draw) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size, size); draw(); ctx.restore(); };
const weapon = (ctx, name, x, y, turn, size) => put(ctx, x, y, 0, size, () => ALL_WEAPONS[name](pen(ctx, { lw: 1.5 }), 0, 0, turn));
const trail = (ctx, x, y, r, from, to, w, cols, flat) => put(ctx, x, y, 0, 1, () => swoosh(ctx, r, from, to, w, cols, flat));
const rays = (ctx, cols, x = 24, y = 24) => burst(ctx, x, y, 34, 9, cols, 0.2, 0.46, 1);

const PICTURES = {
  ...NEW_PICTURES, ...LATE_PICTURES, ...MONK_PICTURES, ...CHANTER_PICTURES,
  chop: [GOLD, (c) => { trail(c, 18, 28, 25, -2.7, 0.7, 15, GOLD); weapon(c, 'sword', 14, 17, 0.8, 0.5); }],
  shield: [BLUE, (c) => { rays(c, [BLUE[2], BLUE[3], '#ffffff'], 30, 22); shieldShape(c, 19, 25, 0.62, BLUE); burst(c, 39, 12, 7, 5, [SUN[0], SUN[2], SUN[4]], 0.2, 0.45, 1); burst(c, 40, 33, 5, 5, [SUN[0], SUN[2], SUN[4]], 1, 0.45, 1); }],
  bulwark: [IRON, (c) => { shieldShape(c, 11, 22, 0.44, IRON); shieldShape(c, 37, 22, 0.44, IRON); shieldShape(c, 24, 26, 0.64, IRON); twinkle(c, 35, 9, 8, IRON[1], '#ffffff'); }],
  sweep: [GOLD, (c) => { weapon(c, 'sword', 14, 14, 0.42, 0.46); trail(c, 23, 22, 23, 3, -0.2, 14, GOLD, 0.75); }],
  wind: [LEAF, (c) => { trail(c, 24, 36, 20, 0.4, 5.6, 9, LEAF, 0.36); plus(c, 24, 20, 12, LEAF[0], '#ffffff'); trail(c, 24, 28, 21, 5.8, 9.2, 10, LEAF, 0.4); petal(c, 8, 12, 0.8, 1.2, LEAF[0], LEAF[3]); petal(c, 41, 10, 2, 1, LEAF[0], LEAF[2]); }],
  quake: [EARTH, (c) => { burst(c, 24, 38, 26, 9, [FIRE[1], FIRE[2], FIRE[3]], 0.2, 0.5, 0.9); spike(c, 9, 44, 24, 6, -5, EARTH); spike(c, 39, 44, 26, 6, 5, EARTH); spike(c, 17, 46, 17, 5, -2, EARTH); spike(c, 32, 46, 16, 5, 2, EARTH); weapon(c, 'sword', 24, 12, Math.PI / 2, 0.46); }],
  ember: [FIRE, (c) => { put(c, 33, 33, -2.36, 1, () => { flame(c, 0, 4, 0.1, 0.1, FIRE); }); put(c, 33, 31, -0.785, 1, () => flame(c, 0, 9, 46, 13, FIRE, -4)); petal(c, 9, 27, 1, 1, FIRE[0], FIRE[3]); petal(c, 30, 8, 2, 0.9, FIRE[0], FIRE[3]); }],
  glow: [SUN, (c) => { rays(c, [SUN[1], SUN[2], SUN[3]]); blob(c, 24, 24, 14, 14, SUN[0]); blob(c, 24, 24, 12.5, 12.5, SUN[3]); plus(c, 24, 24, 8, SUN[1], '#ffffff'); }],
  sparks: [VOLT, (c) => { burst(c, 24, 25, 19, 7, [VOLT[1], VOLT[2], VOLT[3]], 0.3, 0.42, 1); for (const [a, b, d, e, s] of [[4, 16, 21, 5, 2], [27, 5, 44, 18, 5], [44, 30, 30, 44, 8], [19, 44, 4, 31, 3]]) lightning(c, jag(a, b, d, e, 5, s, 3), VOLT, 3); poly(c, [[29, 8], [14, 27], [23, 27], [18, 42], [35, 21], [26, 21]], VOLT[0]); poly(c, [[27, 13], [17.5, 25.300], [25, 25.300], [21, 36], [31.500, 22.700], [23.500, 22.700]], '#ffffff'); }],
  lanterns: [PAPER, (c) => { hoop(c, 24, 40, 19, 4.5, 2, PAPER); lantern(c, 9, 18, 0.62); lantern(c, 39, 18, 0.62); lantern(c, 24, 21, 1.1); }],
  frost: [ICE, (c) => { snowflake(c, 24, 20, 17, 0.52, ICE[0], '#ffffff', 2.8); for (const [x, h, l] of [[6, 14, -2], [15, 11, -1], [33, 11, 1], [42, 15, 2]]) spike(c, x, 47, h, 4.500, l, ICE); }],
  star: [VIOLET, (c) => { poly(c, [[2, 1], [38, 19], [19, 37]], VIOLET[1]); poly(c, [[5, 4], [35, 21], [21, 34]], VIOLET[2]); poly(c, [[10, 9], [32, 24], [25, 31]], '#ffffff'); burst(c, 31, 31, 16, 5, [VIOLET[0], SUN[2], SUN[3], SUN[4]], -1.3, 0.52, 1); }],
  twin: [LEAF, (c) => { dart(c, 37, 8, -0.785, 27, LEAF, 8); dart(c, 43, 24, -0.785, 27, LEAF, 8); }],
  lance: [PEARL, (c) => { weapon(c, 'bow', 13, 24, 0, 0.5); poly(c, [[4, 24], [34, 18], [34, 30]], PEARL[2]); poly(c, [[8, 24], [34, 21], [34, 27]], '#ffffff'); hoop(c, 27, 24, 3, 9, 1.600, PEARL); shard(c, 37, 24, 0, 8, 6.500, PEARL); }],
  rain: [TEAL, (c) => { hoop(c, 24, 41, 19, 4, 2, TEAL); for (const [x, y] of [[11, 31], [38, 32], [25, 41]]) dart(c, x, y, 1.45, 19, TEAL, 12); }],
  pin: [ROPE, (c) => { const rope = (p) => { stroke(c, p, PEARL[0], 5.500); stroke(c, p, PEARL[2], 3); stroke(c, p, PEARL[3], 1); }; hoop(c, 24, 28, 14, 6, 2.6, PEARL); rope([[6, 42], [18, 27], [33, 17]]); rope([[42, 42], [30, 27], [15, 17]]); for (const x of [6, 42]) { poly(c, [[x - 5, 33], [x + 5, 33], [x, 47]], ROPE[0]); poly(c, [[x - 3.300, 34.300], [x + 3.300, 34.300], [x, 44]], ROPE[2]); } dart(c, 24, 36, Math.PI / 2, 28, ROPE); }],
  fireflies: [LIME, (c) => { [[-1.350, 33], [-1, 38], [-0.65, 38], [-0.300, 33]].forEach(([a, l]) => { const x = 7 + Math.cos(a) * l, y = 42 + Math.sin(a) * l; stroke(c, [[7, 42], [x, y]], LIME[1], 2.400); burst(c, x, y, 8, 4, [LIME[0], LIME[3], '#ffffff'], a, 0.42, 1); }); blob(c, 8, 41, 5, 5, LIME[0]); blob(c, 8, 41, 3.600, 3.600, LIME[3]); }],
  moon: [MOON, (c) => { moon(c, 24, 24, 18, 0, MOON); dart(c, 42, 24, 0, 30, MOON); twinkle(c, 10, 9, 6, MOON[0], '#ffffff'); twinkle(c, 14, 40, 5, MOON[0], '#ffffff'); }],
  cuts: [ROSE, (c) => { slit(c, 24, 24, 0.785, 23, 4.500, ROSE); weapon(c, 'dagger', 12, 38, -0.785, 0.62); petal(c, 38, 34, 0.5, 1.1, ROSE[0], ROSE[3]); petal(c, 11, 24, 1.4, 1, ROSE[0], ROSE[2]); }],
  mark: [CRIMSON, (c) => { hoop(c, 27, 21, 14, 14, 2.600, CRIMSON); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; shard(c, 27 + Math.cos(a) * 15, 21 + Math.sin(a) * 15, a + Math.PI, 6, 2.600, CRIMSON); } burst(c, 27, 21, 11, 8, [SUN[1], SUN[2], '#ffffff'], 0.3, 0.3, 1); weapon(c, 'dagger', 9, 39, -0.785, 0.5); }],
  smoke: [SMOKE, (c) => { cloud(c, [[10, 34, 9], [38, 34, 9], [12, 20, 7], [37, 19, 7]], SMOKE); put(c, 24, 22, 0, 1, () => { poly(c, [[-15, -18], [-7, -10], [7, -10], [15, -18], [14, 3], [0, 17], [-14, 3]], '#5c3a4e'); poly(c, [[-13, -14], [-6.5, -8], [6.500, -8], [13, -14], [12, 2], [0, 14.500], [-12, 2]], '#fff4e0'); poly(c, [[-11.500, -10.500], [-8, -7], [-11, -4]], ROSE[2]); poly(c, [[11.500, -10.500], [8, -7], [11, -4]], ROSE[2]); poly(c, [[0, -7], [2.500, -3], [0, 1], [-2.500, -3]], ROSE[2]); poly(c, [[-9, -1], [-2.500, 3], [-7, 3.500]], NIGHT[0]); poly(c, [[9, -1], [2.500, 3], [7, 3.500]], NIGHT[0]); }); cloud(c, [[8, 43, 7], [19, 44, 8], [31, 44, 8], [41, 43, 7]], SMOKE); }],
  spin: [MAGENTA, (c) => { trail(c, 24, 24, 21, 3.300, 6.100, 11, MAGENTA); trail(c, 24, 24, 21, 0.160, 2.960, 11, MAGENTA); weapon(c, 'dagger', 15, 27, -0.5, 0.42); }],
  flurry: [PEACH, (c) => { for (const [y, l] of [[8, 19], [16, 15], [33, 15], [41, 19]]) slit(c, 9, y, 0, l, 2, PEACH); weapon(c, 'dagger', 14, 17, -0.300, 0.62); weapon(c, 'dagger', 14, 32, 0.300, 0.62); }],
  dark: [NIGHT, (c) => { burst(c, 24, 24, 27, 12, [NIGHT[2], NIGHT[1]], 0.2, 0.72, 1); blob(c, 24, 24, 16, 16, NIGHT[0]); slit(c, 24, 24, -0.9, 25, 5, NIGHT); twinkle(c, 15, 17, 4, NIGHT[1], NIGHT[3]); twinkle(c, 34, 32, 4, NIGHT[1], NIGHT[3]); petal(c, 13, 34, 1, 0.9, NIGHT[0], ROSE[2]); }],

  // berserker
  cleave: [COLD, (c) => { trail(c, 16, 30, 28, -2.5, 0.4, 16, COLD); weapon(c, 'axe', 8, 30, -0.75, 0.42); weapon(c, 'axe', 14, 43, -0.75, 0.46); }],
  swing: [COLD, (c) => { trail(c, 22, 24, 23, 2.9, -0.5, 17, COLD, 0.8); weapon(c, 'axe', 25, 26, 0.35, 0.42); weapon(c, 'axe', 21, 28, -2.6, 0.42); trail(c, 24, 22, 26, 1.9, -0.1, 5, COLD, 0.8); }],
  feast: [BLOOD, (c) => { rays(c, [BLOOD[1], BLOOD[2]]); put(c, 24, 25, 0, 0.42, () => axes(pen(c, { lw: 1.5 }))); drop(c, 12, 14, 5.500, 2.4, BLOOD); drop(c, 25, 9, 3.500, 2.6, BLOOD); plus(c, 24, 39, 7, LEAF[0], '#a8ffa0'); }],
  roar: [BONE, (c) => { for (const [r, w] of [[23, 4], [16, 3.500]]) hoop(c, 24, 24, r, r * 0.94, w, BONE); poly(c, [[13, 14], [20, 11], [24, 13], [28, 11], [35, 14], [37, 26], [32, 36], [24, 39], [16, 36], [11, 26]], BLOOD[0]); poly(c, [[15.500, 16], [32.500, 16], [34, 26], [30, 33.500], [24, 36], [18, 33.500], [14, 26]], BLOOD[1]); blob(c, 24, 31, 6.500, 4.500, '#ff7a88'); for (const [x, s] of [[17, 1], [31, 1]]) poly(c, [[x - 3.500, 15], [x + 3.500, 15], [x, 26 * s]], '#ffffff'); for (const x of [19, 29]) poly(c, [[x - 2.500, 35], [x + 2.500, 35], [x, 27]], '#ffffff'); }],
  reckless: [BLOOD, (c) => { burst(c, 24, 38, 27, 10, [BLOOD[1], BLOOD[2], BLOOD[3]], 0.2, 0.45, 0.9); stroke(c, [[4, 45], [14, 41], [24, 44], [33, 40], [45, 45]], BLOOD[0], 5); stroke(c, [[4, 45], [14, 41], [24, 44], [33, 40], [45, 45]], BLOOD[4], 1.600); weapon(c, 'axe', 9, 6, 1.1, 0.46); weapon(c, 'axe', 22, 4, 1.1, 0.5); }],
  storm: [BLOOD, (c) => { trail(c, 24, 14, 23, 0.2, 3.1, 13, BLOOD, 0.4); weapon(c, 'axe', 26, 22, 0.1, 0.4); weapon(c, 'axe', 21, 24, 3.24, 0.4); trail(c, 24, 25, 18, 0.1, 2.9, 12, BLOOD, 0.4); trail(c, 24, 35, 13, 0.1, 2.9, 10, BLOOD, 0.4); }],
  // hunter
  bolt: [STEEL, (c) => { rays(c, [STEEL[1], STEEL[2]], 34, 14); weapon(c, 'crossbow', 19, 29, -0.785, 0.5); put(c, 27, 21, 0, 0.62, () => iceBolt(pen(c, { lw: 1.5 }), 0, 0, -0.785)); }],
  trap: [ICE, (c) => { hoop(c, 24, 39, 19, 6, 3, ICE); for (const s of [-1, 1]) { poly(c, [[24, 38], [24 + s * 9, 38], [24 + s * 21, 20], [24 + s * 17, 6], [24 + s * 13, 13], [24 + s * 12, 7], [24 + s * 9, 16], [24 + s * 13, 24]], STEEL[0]); poly(c, [[24, 36], [24 + s * 8, 36], [24 + s * 18.500, 20], [24 + s * 16.500, 10.500], [24 + s * 13.500, 17], [24 + s * 11.500, 12], [24 + s * 10.800, 17], [24 + s * 15, 24]], STEEL[s < 0 ? 3 : 2]); } snowflake(c, 24, 25, 9, 0.52, ICE[0], '#ffffff', 2.200); }],
  powder: [FIRE, (c) => { burst(c, 24, 25, 27, 11, [FIRE[1], FIRE[2], FIRE[3]], 0.2, 0.55, 1); cloud(c, [[8, 41, 7], [40, 41, 7], [24, 45, 8]], SOOT); put(c, 22, 28, 0.3, 1.050, () => { blob(c, 0, 0, 13, 13, '#22121a'); blob(c, 0, 0, 11, 11, '#6e3c26'); blob(c, -2, -2, 8.500, 8.500, '#a8683c'); blob(c, -4.500, -4.500, 3, 2.500, '#ffe0ac'); stroke(c, [[-10, 2], [10, 2]], BRASS[0], 5.500); stroke(c, [[-9.500, 2], [9.500, 2]], BRASS[2], 3); stroke(c, [[0, -11], [5, -17]], '#22121a', 4.500); stroke(c, [[0, -11], [5, -17]], '#f0dcb0', 2.200); burst(c, 6, -19, 9, 6, [FIRE[1], FIRE[3], '#ffffff'], 0.4, 0.42, 1); }); }],
  sic: [BRASS, (c) => { trail(c, 16, 24, 27, -0.8, 0.8, 9, BRASS); put(c, 2, 47, 0, 1.080, () => paintHelper(c, 'badger', 'strike')); }],
  barbs: [RUST, (c) => { for (const [x, y] of [[25, 12], [34, 24], [43, 36]]) put(c, x - 5, y, -0.420, 0.72, () => { poly(c, [[-42, 0], [-8, -5], [-8, 5]], RUST[2]); stroke(c, [[-22, 0], [8, 0]], RUST[0], 7); stroke(c, [[-21, 0], [8, 0]], '#dca468', 3.500); poly(c, [[24, 0], [0, -12], [6, 0], [0, 12]], RUST[0]); poly(c, [[20, 0], [4, -8], [9, 0]], '#ffffff'); poly(c, [[20, 0], [4, 8], [9, 0]], STEEL[2]); for (const s of [-1, 1]) poly(c, [[1, 0], [-11, s * 9], [-6, 0]], RUST[0]); }); }],
  winter: [RIME, (c) => { for (const [x, h, w, l] of [[12, 30, 7, -5], [36, 32, 7, 5], [24, 41, 9, 0]]) spike(c, x, 46, h, w, l, RIME); for (const [x, h, l] of [[5, 12, -2], [18, 13, -1], [31, 12, 1], [43, 14, 2]]) spike(c, x, 48, h, 5, l, RIME); twinkle(c, 9, 9, 6, RIME[0], '#ffffff'); twinkle(c, 41, 8, 5, RIME[0], '#ffffff'); }],
  // witch
  thorn: [VENOM, (c) => { burst(c, 15, 34, 20, 8, [VENOM[1], VENOM[2]], 0.2, 0.42, 1); put(c, 24, 25, -0.785, 0.86, () => { poly(c, [[30, 0], [8, -9], [-26, -7], [-18, 0], [-26, 7], [8, 9]], VENOM[0]); poly(c, [[26, 0], [6, -6], [-20, -4.500], [-14, 0]], VENOM[3]); poly(c, [[26, 0], [6, 6], [-20, 4.500], [-14, 0]], VENOM[1]); poly(c, [[29, 0], [10, -7], [15, 0]], PLUM[3]); poly(c, [[29, 0], [10, 7], [15, 0]], PLUM[2]); for (const s of [-1, 1]) poly(c, [[-1, s * 5], [-14, s * 15], [-11, s * 5]], VENOM[2]); }); drop(c, 38, 30, 3.500, 0.8, VENOM); drop(c, 12, 12, 3, 3.8, VENOM); }],
  toads: [VENOM, (c) => { mushroom(c, 8, 25, 0.8); mushroom(c, 40, 22, 0.9); put(c, 22, 45, 0, 0.95, () => paintHelper(c, 'toadling', 'idle')); }],
  brew: [VENOM, (c) => { rays(c, [VENOM[1], VENOM[2]], 24, 28); put(c, 24, 28, 0.25, 1.35, () => flask(c, 0, '#c8f0e4', VENOM)); bubble(c, 9, 12, 4, VENOM); bubble(c, 40, 10, 5, VENOM); bubble(c, 42, 39, 3.500, VENOM); }],
  hex: [PLUM, (c) => { rays(c, [PLUM[1], PLUM[2]], 24, 20); eye(c, 24, 20, 19, 1, PLUM); for (const [x, y] of [[13, 38], [24, 41], [35, 38]]) slit(c, x, y, Math.PI / 2, 6.500, 3, PLUM); }],
  boil: [BOG, (c) => { weapon(c, 'crook', 8, 47, -1.200, 0.5); bubble(c, 33, 31, 12, BOG); bubble(c, 17, 37, 8.500, BOG); bubble(c, 13, 17, 5, VENOM); bubble(c, 40, 11, 5, VENOM); }],
  croak: [POND, (c) => { hoop(c, 24, 42, 22, 5, 3, POND); put(c, 23, 46, 0, 0.520, () => paintHelper(c, 'croaker', 'strike')); drop(c, 6, 10, 3, 4, MUD); drop(c, 43, 9, 3, 5.400, MUD); }],
};

// The ultimates: one for each class, see data/ultimates.js.
const ULT_PICTURES = {
  stormOfFists: MONK_PICTURES.stormOfFists,
  lastVerse: CHANTER_PICTURES.lastVerse,
  skyfallSlam: [GOLD, (c) => { rays(c, [GOLD[1], GOLD[2], GOLD[3]], 24, 40); for (const s of [-1, 1]) { spike(c, 24 + s * 13, 46, 18, 5, s * 5, STEEL); spike(c, 24 + s * 20, 47, 11, 4, s * 5, GOLD); } poly(c, [[24, 45], [15, 32], [17, 10], [31, 10], [33, 32]], GOLD[0]); poly(c, [[24, 42], [17.5, 31], [19, 10], [24, 10]], '#ffffff'); poly(c, [[24, 42], [30.5, 31], [29, 10], [24, 10]], GOLD[3]); poly(c, [[7, 3], [12, 12], [36, 12], [41, 3], [32, 7], [16, 7]], GOLD[0]); poly(c, [[10, 5.5], [13, 10], [35, 10], [38, 5.5], [32, 8.5], [16, 8.5]], GOLD[2]); }],
  thousandShadows: [VIOLET, (c) => { rays(c, [VIOLET[1], VIOLET[2]]); for (let i = 0; i < 6; i++) slit(c, 24, 24, -0.75 + i * 0.52, 24, 3.6, VIOLET); burst(c, 24, 24, 12, 8, [VIOLET[2], VIOLET[4], '#ffffff'], 0.2, 0.34, 1); weapon(c, 'dagger', 12, 38, -0.785, 0.62); }],
  greatLantern: [FIRE, (c) => { for (const [x, h] of [[14, 24], [24, 32], [34, 24]]) put(c, x, 20, 0.35, 1, () => flame(c, 0, 0, h, 8, FIRE)); burst(c, 24, 28, 25, 10, [FIRE[1], FIRE[2], FIRE[3]], 0.2, 0.6, 1); put(c, 24, 28, 0.12, 1.25, () => lantern(c, 0, 0, 1)); }],
  moonfall: [LIME, (c) => { blob(c, 31, 16, 15, 15, '#1d5a34'); blob(c, 31, 16, 13.5, 13.5, '#a4e88a'); blob(c, 29.5, 14.5, 11.5, 11.5, '#e2ffc4'); blob(c, 34, 18, 3, 2.6, '#a4e88a'); blob(c, 27, 10, 2, 1.8, '#a4e88a'); for (const [x, y] of [[8, 33], [19, 43], [36, 45]]) put(c, x, y, 2, 0.72, () => dart(c, 0, 0, 0, 20, LIME, 14)); }],
  bloodMoon: [CRIMSON, (c) => { blob(c, 24, 21, 20, 20, '#2c0612'); blob(c, 24, 21, 18.5, 18.5, '#b01e30'); blob(c, 22.5, 19.5, 16, 16, '#e04038'); blob(c, 31, 12, 3, 2.6, '#b01e30'); for (const [x, h] of [[7, 14], [17, 19], [31, 19], [41, 14]]) flame(c, x, 48, h, 6, BLOOD); put(c, 24, 26, 0, 0.44, () => axes(pen(c, { lw: 1.5 }))); }],
  frogRain: [VENOM, (c) => { cloud(c, [[8, 6, 9], [22, 4, 11], [37, 6, 10]], POND); for (const [x, y] of [[6, 26], [43, 25], [40, 42]]) drop(c, x, y, 3, Math.PI / 2, VENOM); put(c, 21, 43, -0.12, 0.92, () => paintHelper(c, 'toadling', 'strike')); }],
  greatBadger: [ICE, (c) => { rays(c, [ICE[1], ICE[2]]); for (const [x, h, l] of [[5, 26, -3], [43, 28, 3]]) spike(c, x, 48, h, 6, l, ICE); put(c, 13, 47, 0, 0.98, () => paintHelper(c, 'badger', 'idle')); snowflake(c, 9, 10, 6, 0.4, ICE[0], '#ffffff', 1.8); }],
};

// The background: deep in the colour of the skill, with one flat beam of light.
export const paintUltIcon = (ctx, id) => paintHandIcon(ctx, id, ULT_PICTURES);
export function paintHandIcon(ctx, shape, from = PICTURES) {
  const [cols, draw] = from[shape];
  ctx.save();
  ctx.scale(0.5, 0.5);
  ctx.fillStyle = cols[0]; ctx.fillRect(0, 0, 48, 48);
  ctx.globalAlpha = 0.45; poly(ctx, [[0, 0], [48, 0], [48, 14], [0, 40]], cols[1]);
  ctx.globalAlpha = 0.35; ctx.fillStyle = '#0c0f1e'; ctx.fillRect(0, 0, 48, 48);
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.rect(0, 0, 48, 48); ctx.clip();
  draw(ctx);
  ctx.restore();
}
export const HAND_ICONS = Object.fromEntries(Object.keys(PICTURES).map((shape) => [shape, (p) => paintHandIcon(p.ctx, shape)]));
