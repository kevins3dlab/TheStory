// The skill icons of the four starters, drawn with the same brushes as the skills and with the real weapons of the heroes.
// Every picture is on a grid of 48 by 48.
import { pen } from './pen.js';
import { WEAPONS } from './heroes-lantern.js';
import { blob, burst, cloud, dart, flame, hoop, jag, lightning, moon, petal, plus, poly, shard, slit, snowflake, spike, stroke, swoosh, twinkle } from './brushes.js';
import { lantern, RAMPS, shieldShape } from './skills.js';

const { GOLD, STEEL, IRON, BLUE, LEAF, EARTH, FIRE, SUN, VOLT, PAPER, ICE, VIOLET, LIME, PEARL, TEAL, ROPE, MOON, ROSE, CRIMSON, SMOKE, MAGENTA, PEACH, NIGHT } = RAMPS;
const put = (ctx, x, y, turn, size, draw) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size, size); draw(); ctx.restore(); };
const weapon = (ctx, name, x, y, turn, size) => put(ctx, x, y, 0, size, () => WEAPONS[name](pen(ctx, { lw: 1.5 }), 0, 0, turn));
const trail = (ctx, x, y, r, from, to, w, cols, flat) => put(ctx, x, y, 0, 1, () => swoosh(ctx, r, from, to, w, cols, flat));
const rays = (ctx, cols, x = 24, y = 24) => burst(ctx, x, y, 34, 9, cols, 0.2, 0.46, 1);

const PICTURES = {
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
};

// The background: deep in the colour of the skill, with one flat beam of light.
export function paintHandIcon(ctx, shape) {
  const [cols, draw] = PICTURES[shape];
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
