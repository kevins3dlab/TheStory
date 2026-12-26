// What defends the kingdom: watchtowers, Ember Cannons and walls, painted by hand. v is the level. tall: how high it reaches.
import { dot, grooves } from './fine.js';
import { n } from './fine-town-stuff.js';
import { BARK, BLUE, BRASS, IRON, PURPLE, RED, ROCK, SLATE, STEEL, STONE, STRAW, U, WOOD } from './town-kit.js';

const BARREL = [IRON, IRON, ['#1c1a34', '#34365a', '#4c5078', '#7078a0', '#aeb6d8'], ['#182248', '#2c4078', '#4460a0', '#6c8ccc', '#b8d0f8'], ['#24123a', '#46246a', '#683a96', '#9462c4', '#d0aaf0']];

export const GUARDS = {
  watchtower: {
    tall: (v) => (v ? 2.9 + v * 0.15 : 1),
    draw(p, v) {
      if (!v) { // a stump with stones around it
        p.round(0.5, 0.5, 0.38, 0, 0.2, SLATE, { tex: 'stone' }); p.round(0.5, 0.5, 0.27, 0.18, 0.56, STONE, { tex: 'stone' });
        p.on(0.5, 0.5, 0.56, () => { p.fill(dot(0, 0, 5, 2.4), '#2a2440'); p.cel('M-7.600 0 L-7 -5 L-4 -4 L-2.500 -1.500 Z', STONE, { w: 0.8 }); p.cel('M3 -1 L5 -3 L7.600 0 Z', STONE, { w: 0.7 }); });
        p.post([0.2, 0.96, 0], [0.62, 0.64, 0.42], BARK, 1.8);
        p.rock(0.2, 0.86, 0.5, ROCK); p.rock(0.84, 0.8, 0.42, ROCK); p.ivy('left', 0.74, 0.4, 0.5, 5); p.tuft(0.62, 0.98, 0.6);
        return;
      }
      const high = 1.7 + v * 0.15, wide = v >= 4 ? 0.31 : 0.27, roof = v >= 5 ? PURPLE : v >= 3 ? BLUE : RED, body = v >= 4 ? SLATE : STONE, metal = v >= 5 ? BRASS : v >= 3 ? STEEL : BARK;
      p.round(0.5, 0.5, 0.38, 0, 0.26, SLATE, { tex: 'stone' });
      if (v === 1) { // stones below, and only wood above
        p.round(0.5, 0.5, wide, 0.25, 0.86, body, { tex: 'stone' });
        const [a, b] = [0.27, 0.73];
        p.post([a, a, 0.8], [a, a, high], BARK, 1.8);
        for (const [s, e] of [[[a, b], [b, b]], [[b, b], [b, a]]]) { p.post([...s, 0.9], [...e, high - 0.1], WOOD, 1.2); p.post([...e, 0.9], [...s, high - 0.1], WOOD, 1.2); p.post([...s, 0.88], [...e, 0.88], BARK, 1.8); }
        for (const [x, y] of [[a, b], [b, a], [b, b]]) p.post([x, y, 0.8], [x, y, high], WOOD, 2.2);
        p.ladder([0.42, 0.98, 0.1], [0.42, 0.86, high], 11);
      } else {
        const ring = high * 0.72;
        p.round(0.5, 0.5, wide, 0.25, high, body, { tex: 'stone' });
        p.hoop(0.5, 0.5, wide + 0.01, ring, 1.8, metal); if (v >= 4) p.hoop(0.5, 0.5, wide + 0.01, 0.52, 1.8, metal);
        p.on(0.64, 0.8, 0.3, () => { p.cel('M-3.200 0 V-6 Q0 -10 3.200 -6 V1 Z', BARK, { w: 1.3, inside: () => p.line('M-1 -9 V1 M1.200 -9 V1 M-3 -5 H4 M-3 -1.500 H4', p.tone(BARK)[1], 0.6) }); });
        for (const [x, y, z] of v >= 3 ? [[0.73, 0.71, 0.98], [0.73, 0.71, ring + 0.24]] : [[0.73, 0.71, 1.02]]) p.on(x, y, z, () => { const d = 'M-2 5 V-2 Q0 -5.500 2 -2 V5 Z', k = p.tone(STONE); p.line(d, k[0], 3.4); p.line(d, k[4], 2); p.fill(d, p.later ? '#4a6070' : '#ffdc8a'); p.line('M0 -4 V5 M-2 1 H2', k[0], 0.6); }, 0.8);
        if (v >= 3) p.on(0.55, 0.83, ring - 0.1, () => p.cel('M-3 0 H3 V10 L0 8 L-3 10 Z', v >= 5 ? PURPLE : RED, { w: 0.8, sh: 'M.8 -1 H4 V11 H.8 Z', inside: () => p.fill('M-1.300 3 H1.300 L1.600 5.500 L0 7 L-1.600 5.500 Z', p.tone(BRASS)[3]) }));
      }
      for (const [x, y] of [[0.2, 0.8], [0.8, 0.8], [0.8, 0.2]]) p.post([0.5 + (x - 0.5) * 0.7, 0.5 + (y - 0.5) * 0.7, high - 0.26], [x, y, high], BARK, 1.3); // it stands out on beams
      p.round(0.5, 0.5, 0.43, high - 0.02, high + 0.06, v >= 4 ? STONE : BARK);
      p.round(0.5, 0.5, 0.42, high + 0.05, high + 0.22, v >= 4 ? STONE : WOOD, v >= 4 ? { tex: 'stone', green: 0 } : {});
      const [cx, cy] = p.P(0.5, 0.5, high + 0.05), [rx, ry] = [0.42 * U * 1.41, 0.42 * U * 0.707];
      if (v < 4) { let d = ''; for (let a = -1.4; a < 1.5; a += 0.28) d += `M${n(cx + rx * Math.sin(a))} ${n(cy + ry * Math.cos(a))} v-3.400`; p.line(d, p.tone(WOOD)[1], 0.7); } // planks
      else for (let i = 0; i < 6; i++) { const a = -1.3 + i * 0.52; p.at(cx + rx * Math.sin(a), cy + ry * Math.cos(a) - 3.4, 0, () => p.cel('M-1.900 0 V-3.400 H1.900 V0 Z', v >= 5 ? PURPLE : STONE, { w: 0.8, sh: a > 0.1 ? 'M-3 -5 H3 V1 H-3 Z' : 'M.8 -4 H3 V1 H.8 Z' })); }
      for (const [x, y] of [[0.16, 0.5], [0.5, 0.16]]) p.post([x, y, high + 0.2], [x, y, high + 0.6], BARK, 1.6);
      p.lantern(0.5, 0.5, high + 0.43, 0.13 + v * 0.02);
      p.post([0.72, 0.72, high + 0.17], [0.72, 0.72, high + 0.57], BARK, 1.6);
      p.cone(0.5, 0.5, 0.5, high + 0.53, 0.66, roof, { trim: v >= 3 ? metal : null });
      if (v >= 5) p.flag(0.5, 0.5, high + 1.12, 0.3, RED); else p.ball(0.5, 0.5, high + 1.2, v >= 3 ? 1.9 : 1.4, v >= 3 ? BRASS : BARK);
      if (v < 3) p.tuft(0.2, 0.96, 0.6); if (v >= 2) p.ivy('left', 0.78, 0.36, 0.72, 5);
    },
  },
  cannon: {
    tall: (v) => (v ? 1.45 + v * 0.05 : 0.7),
    draw(p, v) {
      const low = v >= 4 ? STONE : SLATE;
      if (!v) { // only the round floor is left
        p.round(1, 1, 0.84, 0, 0.16, SLATE, { tex: 'stone', top: STONE }); rings(p, 0.16, STONE);
        p.on(1.3, 1.28, 0.16, () => { p.cel(dot(0, -1, 7, 3.6), WOOD, { w: 1.1, inside: () => p.line('M-7 -1 H7 M0 -5 V3 M-5 -3.500 L5 1.500 M5 -3.500 L-5 1.500', p.tone(BARK)[1], 1) }); p.fill(dot(0, -1, 1.6, 0.9), p.tone(IRON)[1]); }); // an old wheel
        p.rock(0.6, 1.3, 0.7, ROCK); p.rock(1.4, 0.8, 0.55, ROCK); p.logs(0.75, 0.9, 1, 0.8); p.bush(1.55, 1.5, 0.45); p.tuft(0.9, 1.6, 0.7);
        return;
      }
      p.round(1, 1, 0.84, 0, 0.3, low, { tex: 'stone', top: v >= 4 ? SLATE : STONE }); rings(p, 0.3, v >= 4 ? SLATE : STONE);
      if (v >= 2) { const [cx, cy] = p.P(1, 1, 0.3), [rx, ry] = [0.84 * U * 1.41, 0.84 * U * 0.707], m = p.tone(v >= 4 ? BRASS : IRON), d = `M${n(cx - rx)} ${cy + 1.4} a${rx} ${ry} 0 0 0 ${n(rx * 2)} 0`; p.line(d, m[0], 3); p.line(d, m[3], 1.7); let nails = ''; for (let a = -1.4; a < 1.5; a += 0.28) nails += `M${n(cx + rx * Math.sin(a))} ${n(cy + 1.2 + ry * Math.cos(a))} h.1`; p.line(nails, m[4], 0.9); }
      if (v >= 3) p.round(1, 1, 0.66, 0.29, 0.36, v >= 4 ? BRASS : STEEL);
      p.round(1, 1, 0.54, 0.3, 0.46, v >= 4 ? STEEL : WOOD);
      if (v >= 4) p.on(1, 1, 0.46, () => { p.fill(dot(0, 0, 13.5, 6.6), p.tone(SLATE)[2]); p.line(`${dot(0, 0, 13.5, 6.6)} ${dot(0, 0, 9, 4.4)}`, p.tone(SLATE)[0], 0.7); });
      if (v < 4) p.on(1, 1, 0.46, () => p.line('M-13 -2 H11 M-15 1.500 H15 M-11 4.500 H11 M-6 -5 H9', p.tone(WOOD)[1], 0.6));
      p.on(0.95, 0.95, 0.46, () => gun(p, v));
      if (v < 3) for (const [x, y] of [[0.3, 1.16], [0.38, 1.4], [0.6, 1.62]].slice(v - 1)) p.sack(x, y, 0.55); // sandbags
      if (v >= 4) for (const [x, y] of [[1.0, 1.74], [1.56, 1.5]]) { p.box(x - 0.1, y - 0.1, x + 0.1, y + 0.1, 0.1, 0.5, STONE); p.box(x - 0.13, y - 0.13, x + 0.13, y + 0.13, 0.5, 0.56, v >= 5 ? PURPLE : SLATE); }
      for (const [x, y, z] of [[0.42, 1.7, 0.12], [0.68, 1.84, 0.12], [0.58, 1.78, 0.32], [0.9, 1.92, 0.12], [0.8, 1.88, 0.32]].slice(0, 2 + v)) p.ball(x, y, z, 2.7, v >= 5 ? RED : SLATE); // more to fire with every level
      p.on(1.42, 1.62, 0, () => { p.cel('M-4 -6 H4 L3 1 C1 2 -1 2 -3 1 Z', WOOD, { w: 0.9, sh: 'M1 -7 H5 V3 H1 Z', inside: () => p.line('M-4 -3.500 H4', p.tone(IRON)[1], 1) }); p.fill(dot(0, -6, 3.6, 1.2), '#8cc8e8'); p.line('M-4 -6 C-4 -11 4 -11 4 -6', p.tone(IRON)[0], 0.8); }, 0.7); // a bucket of water
      if (v >= 3) { p.post([1.76, 1.5, 0], [1.76, 1.5, 0.5], v >= 5 ? BRASS : WOOD, 2); p.lantern(1.76, 1.5, 0.62, 0.14); }
      if (v >= 5) p.flag(1.7, 0.42, 0.1, 0.95, PURPLE, 0.8);
    },
  },
  wall: {
    tall: (v) => 1.05 + v * 0.05,
    // joins: on which sides more wall stands: at the back left, back right, front right and front left.
    draw(p, v, joins = []) {
      const [bl, br, fr, fl] = joins;
      const body = v >= 4 ? SLATE : STONE, up = 0.57 + v * 0.05, metal = v >= 5 ? BRASS : v >= 3 ? STEEL : WOOD, cap = v >= 5 ? PURPLE : v >= 4 ? STONE : v >= 3 ? SLATE : STONE;
      const tooth = (x0, y0, x1, y1) => { p.box(x0, y0, x1, y1, up, up + 0.14, body); p.box(x0 - 0.02, y0 - 0.02, x1 + 0.02, y1 + 0.02, up + 0.14, up + 0.2, cap); };
      const stakes = (along, from, to, side) => { for (let t = from + 0.06; t < to; t += 0.125) { const [x, y] = along === 'x' ? [t, side] : [side, t]; stake(p, x, y, 0.2, up + 0.1 + ((t * 8) % 2 < 1 ? 0.05 : 0)); } };
      const run = (along, from, to) => { // a straight piece, from here to there along x or y
        const turn = (a, b, c, d) => (along === 'x' ? [a, b, c, d] : [b, a, d, c]);
        const open = from <= 0.01 && to >= 0.99 ? along : null;
        if (v === 1) { // earth and stones, and a fence of sharp logs in them
          p.box(...turn(from, 0.27, to, 0.73), 0, 0.26, STONE, { tex: 'stone', open, top: ['#4a3a34', '#6a5444', '#8a7058', '#a88c6c', '#c8ac88'] });
          stakes(along, from, to, 0.5);
          const [a, b] = along === 'x' ? [[from, 0.56, 0.42], [to, 0.56, 0.42]] : [[0.56, from, 0.42], [0.56, to, 0.42]];
          p.rope(a, b, 0, 1.1);
          return;
        }
        p.box(...turn(from, 0.22, to, 0.78), 0, 0.14, SLATE, { tex: 'stone', open });
        p.box(...turn(from, 0.25, to, 0.75), 0.14, up, body, { tex: 'stone', open, top: v >= 4 ? SLATE : STONE });
        p.box(...turn(from, 0.235, to, 0.765), up - 0.15, up - 0.07, metal, { open, top: body });
        const face = along === 'x' ? ['left', 0.765, 1] : ['right', 0.765, -1];
        p[face[0]](face[1], () => { let d = ''; for (let t = from + 0.125; t < to; t += 0.25) d += `M${n(t * U * face[2])} ${n(-(up - 0.115) * U)} h.1`; p.line(d, p.tone(metal)[v === 2 ? 0 : 4], 0.9); });
        for (let t = from; t < to - 0.05; t += 0.5) if (to - from > 0.5) { tooth(...turn(t + 0.09, 0.25, t + 0.37, 0.37)); }
        for (let t = from; t < to - 0.05; t += 0.5) if (to - from > 0.5) { tooth(...turn(t + 0.09, 0.63, t + 0.37, 0.75)); }
        if (open) p[face[0]](along === 'x' ? 0.75 : 0.75, () => { // slits to shoot through, or a shield
          const m = 0.5 * U * face[2], y = -(up * 0.5 + 0.02) * U;
          if (v >= 4) { p.cel(`M${m - 2.4} ${n(y - 3)} H${m + 2.4} V${n(y + 0.5)} L${m} ${n(y + 3.6)} L${m - 2.4} ${n(y + 0.5)} Z`, v >= 5 ? PURPLE : RED, { w: 0.8, sh: `M${m + 0.4} ${n(y - 4)} h4 v8 h-4 Z` }); p.fill(`M${m - 0.9} ${n(y - 1.6)} h1.800 l.3 2 l-1.200 1 l-1.200 -1 Z`, p.tone(BRASS)[3]); } else { p.line(`M${m} ${n(y - 2)} v4`, p.tone(STONE)[4], 2.6); p.line(`M${m} ${n(y - 2)} v4`, p.tone(STONE)[0], 1.2); }
        });
      };
      if (bl && fr && !br && !fl) return run('x', 0, 1); // straight on
      if (br && fl && !bl && !fr) return run('y', 0, 1);
      if (bl) run('x', 0, 0.2);
      if (br) run('y', 0, 0.2);
      const top = up + 0.2; // a corner or an end: a small tower
      if (v === 1) {
        p.box(0.16, 0.16, 0.84, 0.84, 0, 0.34, STONE, { tex: 'stone' });
        for (const [x, y] of [[0.3, 0.3], [0.5, 0.26], [0.26, 0.5], [0.7, 0.3], [0.3, 0.7], [0.74, 0.5], [0.5, 0.74], [0.7, 0.7]]) stake(p, x, y, 0.28, top + 0.06, 1.35);
        p.on(0.72, 0.72, 0.6, () => { const d = 'M-9.500 -5 Q0 4 9.500 -5'; p.line(d, p.tone(STRAW)[0], 2.6); p.line(d, p.tone(STRAW)[3], 1.5); });
      } else {
        p.box(0.1, 0.1, 0.9, 0.9, 0, 0.16, SLATE, { tex: 'stone' });
        p.box(0.14, 0.14, 0.86, 0.86, 0.16, top, body, { tex: 'stone' });
        p.box(0.08, 0.08, 0.92, 0.92, top, top + 0.09, metal, { top: STONE });
        const m = 0.5 * U, y = -(top * 0.55) * U;
        for (const [side, k] of [['left', 1], ['right', -1]]) p[side](0.86, () => { const a = m * k; if (v >= 4) { p.cel(`M${a - 2.6} ${n(-top * U + 1)} H${a + 2.6} V${n(y + 2)} L${a} ${n(y + 4.4)} L${a - 2.6} ${n(y + 2)} Z`, v >= 5 ? PURPLE : RED, { w: 0.8, sh: k > 0 ? `M${a + 0.8} -30 h4 v40 h-4 Z` : `M${a - 5} -30 h10 v40 h-10 Z` }); p.fill(`M${a - 1.1} ${n(y - 2)} h2.200 l.4 2.400 l-1.500 1.300 l-1.500 -1.300 Z`, p.tone(BRASS)[3]); } else { p.line(`M${a} ${n(y - 2)} v5 M${a - 1.4} ${n(y)} h2.800`, p.tone(body)[4], 2.8); p.line(`M${a} ${n(y - 2)} v5 M${a - 1.4} ${n(y)} h2.800`, p.tone(STONE)[0], 1.2); } });
        const corner = (x, c) => { p.box(x - 0.12, c - 0.12, x + 0.12, c + 0.12, top + 0.09, top + 0.24, body); p.box(x - 0.14, c - 0.14, x + 0.14, c + 0.14, top + 0.24, top + 0.3, cap); };
        corner(0.22, 0.22); corner(0.78, 0.22); corner(0.22, 0.78);
        if (v >= 3) p.lantern(0.5, 0.5, top + 0.24, 0.12 + (v >= 5 ? 0.03 : 0));
        corner(0.78, 0.78);
      }
      if (fr) run('x', 0.86, 1);
      if (fl) run('y', 0.86, 1);
    },
  },
};

// A log with a point, in the ground at x, y.
function stake(p, x, y, z0, z1, s = 1) {
  const [a, g] = p.P(x, y, z0), t = p.P(x, y, z1)[1], w = 1.55 * s, r = p.tone((x * 16 + y * 8) % 3 < 1.4 ? WOOD : BARK);
  const d = `M${n(a - w)} ${g} V${n(t + 3.4)} L${a} ${t} L${n(a + w)} ${n(t + 3.4)} V${n(g + 0.6)} Z`;
  p.line(d, r[0], 1.3); p.fill(d, r[3]);
  p.fill(`M${n(a + w * 0.2)} ${g} V${n(t + 1)} L${n(a + w)} ${n(t + 3.4)} V${g} Z`, r[2]); p.fill(`M${n(a - w)} ${n(t + 3.4)} L${a} ${t} L${n(a + w * 0.3)} ${n(t + 3.8)} Z`, p.tone(STRAW)[3]); p.line(`M${n(a - w * 0.5)} ${n(t + 5)} V${n(g - 1)}`, r[4], 0.45);
}
// Slabs in rings on a round floor of the cannon.
function rings(p, z, ramp) { p.on(1, 1, z, () => { const c = p.tone(ramp)[2]; p.line(`${dot(0, 0, 18.5, 9.2)}`, c, 0.7); let d = ''; for (let i = 0; i < 16; i++) { const a = i * 0.3927 + 0.1; d += `M${n(Math.cos(a) * 18.5)} ${n(Math.sin(a) * 9.2)} L${n(Math.cos(a) * 23)} ${n(Math.sin(a) * 11.5)}`; } p.line(d, c, 0.7); }); }

// The Ember Cannon looks to the front left. (0, 0) is the middle of the floor under it.
function gun(p, v) {
  const metal = BARREL[v - 1], band = v >= 3 ? BRASS : v === 2 ? STEEL : ['#2a2030', '#5a4a50', '#7c6c6c', '#a4948c', '#d8c8b8'];
  p.cel('M10 -2 L17 -16 L21 -14 L17 0 Z', BARK, { w: 1, inside: () => p.line('M13 -4 L18 -14', p.tone(BARK)[4], 0.6) });
  p.at(1, -13, -0.36, () => {
    p.cel(dot(21, 0, 3), band, { w: 0.9 });
    p.cel('M-26 -7 C-18 -9 -4 -11 8 -11 C17 -11 20 -5 20 0 C20 6 16 11 8 11 C-4 11 -18 9 -26 7 Z', metal, { w: 1, sh: 'M-28 2 C-8 5 8 5 22 0 V13 H-28 Z', deep: 'M-28 5 C-8 8.500 8 8.500 20 5 V13 H-28 Z', hi: 'M-22 -5 C-8 -8 0 -8 8 -8 L6 -6 C-4 -6 -14 -5 -22 -4 Z', inside() {
      const r = p.tone(metal);
      grooves(p, [[-19, -1, -14, -1.5, -11, -1, 0.5], [-1, 3, 2, 3.4, 5, 3, 0.5], [13, -5, 15, -3, 16, 0, 0.6]], r[1], r[4]);
      if (v >= 4) for (const x of [-18.5, -14, -1.5, 2.500]) { p.line(`M${x} -5 C${x + 1.5} -2 ${x + 1.5} 2 ${x} 5`, '#8a2a1c', 2); if (!p.later) p.line(`M${x} -4.600 C${x + 1.5} -2 ${x + 1.5} 2 ${x} 4.600`, '#ff9a3c', 1); } // the ember shines through
    } });
    for (const [x, h] of [[-27, 8.5], [-9, 10.6], [6, 12]]) p.cel(`M${x} ${-h} C${x + 1.2} ${-h * 0.4} ${x + 1.2} ${h * 0.4} ${x} ${h} H${x + 5} C${x + 6.2} ${h * 0.4} ${x + 6.2} ${-h * 0.4} ${x + 5} ${-h} Z`, band, { w: 0.9, sh: `M${x - 1} 2 h9 V${h + 1} h-9 Z`, hi: `M${x} ${-h * 0.8} h5 v2 h-5 Z`, inside: () => { for (const y of [-h * 0.45, 0.4, h * 0.5]) { p.fill(dot(x + 3.2, y, 0.95), p.tone(band)[1]); p.fill(dot(x + 3, y - 0.2, 0.55), p.tone(band)[4]); } } });
    p.fill('M-29 0 a2.600 6.400 0 1 0 5.200 0 a2.600 6.400 0 1 0 -5.200 0 Z', '#141226'); if (!p.later) { p.fill('M-28 1 a1.600 4 0 1 0 3.200 0 a1.600 4 0 1 0 -3.200 0 Z', '#ff8a3a'); p.fill('M-27.500 1.600 a1 2.400 0 1 0 2 0 a1 2.400 0 1 0 -2 0 Z', '#ffe08a'); }
    if (v >= 5) p.line('M-20 -4.500 C-17 -7 -15 -3 -12 -6.500 M-1.500 -7 C1 -9.500 2.500 -5.500 4.500 -8.500 M14 -7 C16 -6 17 -3 17.500 0', p.tone(BRASS)[3], 1); // gold set into it
    p.line('M14 -10 C16 -14 13 -15 15 -18', p.tone(STRAW)[1], 1.1); if (!p.later) p.fill(dot(15, -18.5, 1.3), '#ffb43a');
  });
  p.cel(dot(5, -11, 8), WOOD, { w: 1.1, sh: 'M6 -21 C10 -12 8 -5 4 -2 H15 V-21 Z', inside() {
    p.line(dot(5, -11, 6), p.tone(BARK)[1], 0.7); p.fill([[3.2, -13.4, 0], [7.4, -13.4, 1], [3.2, -8.8, 2], [7.4, -8.8, 3]].map(([x, y]) => dot(x, y, 1.500)).join(' '), p.tone(BARK)[0]);
    p.line('M5 -17 V-5 M-1 -11 H11', p.tone(WOOD)[4], 0.6);
  } });
  p.line(dot(5, -11, 7.6), p.tone(v >= 3 ? band : IRON)[2], 1); p.cel(dot(5, -11, 2.1), band, { w: 0.7, hi: dot(4.4, -11.7, 0.7) });
}
