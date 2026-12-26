// The parts and small things of the kingdom: windows, doors, lanterns, flags, barrels, logs, plants and animals.
// p: the tools of town-kit.js, U: half a place, C: its colours. Sides and places: see there.
import { dot, groove, pits } from './fine.js';
import { mix, n } from './fine-town-stuff.js';

const LIGHT = { glass: '#ffdc8a', paper: '#ffc650', core: '#fff6d0', shine: '255,205,110' }; // only for buildings that work
const LEAF = 'M-1 0 C-.5 -.62 .35 -.6 1 0 C.35 .5 -.5 .52 -1 0 Z';

export function parts(p, U, { STONE, SLATE, WOOD, BARK, BRASS, STRAW, MOSS, IRON, RED }) {
  const { tone, dim, later, q } = p;
  const across = (side, from, to) => (side === 'left' ? [from * U, to * U] : [-to * U, -from * U]);
  const arched = (a, b, t, g, k = 0.42) => { const w = b - a; return `M${n(a)} ${n(g)} V${n(t + w * k)} Q${n(a)} ${n(t)} ${n(a + w / 2)} ${n(t)} Q${n(b)} ${n(t)} ${n(b)} ${n(t + w * k)} V${n(g)} Z`; };
  const it = {
    // side: 'left' or 'right'. from, to: along that side, in places. stone: a frame of stones. shutters, flowers: colours or nothing.
    window(side, place, from, to, z0, z1, { arch = true, stone = false, shutters = null, flowers = null } = {}) {
      p[side](place, () => {
        const [a, b] = across(side, from, to), [t, g] = [-z1 * U, -z0 * U], w = b - a, lit = side === 'left';
        const d = arch ? arched(a, b, t, g) : `M${n(a)} ${n(g)} V${n(t)} H${n(b)} V${n(g)} Z`;
        const own = (r) => (lit ? tone(r) : dim(tone(r))), f = own(stone ? STONE : BARK);
        if (shutters) for (const [x, k] of [[a - w * 0.48 - 0.6, 0], [b + 0.6, 1]]) { const c = own(shutters), e = x + w * 0.48; p.line(`M${n(x)} ${n(t + 1.4)} H${n(e)} V${n(g)} H${n(x)} Z`, c[0], 1.3); p.fill(`M${n(x)} ${n(t + 1.4)} H${n(e)} V${n(g)} H${n(x)} Z`, c[3]); p.line(`M${n(x + 0.5)} ${n(t + (g - t) * 0.35)} H${n(e - 0.5)} M${n(x + 0.5)} ${n(t + (g - t) * 0.58)} H${n(e - 0.5)} M${n(x + 0.5)} ${n(t + (g - t) * 0.8)} H${n(e - 0.5)}`, c[k ? 1 : 2], 0.6); }
        p.line(d, f[0], 3); p.line(d, f[stone ? 4 : 3], 1.8); p.at(-0.35, -0.35, 0, () => p.line(d, f[4], 0.4));
        p.fill(d, later ? '#4a6070' : LIGHT.glass);
        if (!later) { // brighter where the lamp stands
          p.fill(`M${n(a)} ${n(g)} V${n(g - (g - t) * 0.42)} L${n(b)} ${n(g - (g - t) * 0.22)} V${n(g)} Z`, lit ? '#ffb851' : '#f09a3c');
          p.fill(dot(n(a + w * 0.36), n(t + (g - t) * 0.45), n(w * 0.2), n((g - t) * 0.17)), LIGHT.core);
        } else p.line(`M${n(a + w * 0.2)} ${n(t + (g - t) * 0.6)} l${n(w * 0.4)} ${n(-(g - t) * 0.3)}`, '#7c93a0', 0.7);
        p.line(`M${n(a + w / 2)} ${n(t)} V${n(g)} M${n(a)} ${n((t + g) / 2)} H${n(b)}`, f[1], 0.75);
        p.line(`M${n(a - 1.4)} ${n(g + 0.8)} H${n(b + 1.4)}`, f[0], 2.4); p.line(`M${n(a - 1.4)} ${n(g + 0.6)} H${n(b + 1.4)}`, f[4], 1.1);
        if (flowers) { // a box in front of it
          for (let x = a - 0.6, i = 0; x < b + 1; x += 1.3, i++) { p.fill(dot(n(x), n(g + 0.1 - (i % 2) * 0.8), 1.1, 0.95), tone(MOSS)[1 + (i % 3)]); }
          p.line(`M${n(a - 1)} ${n(g + 1.8)} H${n(b + 1)}`, f[0], 2.4); p.line(`M${n(a - 1)} ${n(g + 1.7)} H${n(b + 1)}`, own(WOOD)[3], 1.4);
          for (let x = a, i = 0; x < b + 0.6; x += 1.9, i++) p.fill(dot(n(x), n(g - 0.7 + (i % 2) * 0.9), 0.75), tone(flowers)[3 + (i % 2)]);
        }
      });
    },
    // With a frame of stones, iron bands and a ring. wide: two wings.
    door(side, place, from, to, z, z0 = 0, { wide = false, ramp = WOOD } = {}) {
      p[side](place, () => {
        const [a, b] = across(side, from, to), [t, g] = [-z * U, -z0 * U], w = b - a, h = g - t, lit = side === 'left';
        const d = arched(a, b, t, g, wide ? 0.3 : 0.45), s = lit ? tone(STONE) : dim(tone(STONE)), f = tone(BARK), iron = tone(IRON);
        p.line(d, s[0], 5); p.line(d, s[4], 3.4);
        const many = Math.round((h + w * 0.5) / 2.6);
        let joints = ''; // between the stones of the frame
        for (let i = 1; i < many * 0.62; i++) for (const [x, dir] of [[a, -1], [b, 1]]) joints += `M${n(x)} ${n(g - i * 2.6)} h${dir * 1.7}`;
        p.line(`${joints} M${n(a + w * 0.5)} ${n(t)} v-1.6 M${n(a + w * 0.25)} ${n(t + w * 0.08)} l-.9 -1.5 M${n(a + w * 0.75)} ${n(t + w * 0.08)} l.9 -1.5`, s[2], 0.6);
        p.cel(d, lit ? ramp : dim(ramp), { w: 0.7, inside() {
          let boards = '', grain = '';
          for (let x = a + 2.4; x < b - 0.6; x += 2.5) { boards += `M${n(x)} ${n(t)} V${n(g)}`; grain += `M${n(x - 1.2)} ${n(t + h * (0.3 + q() * 0.3))} v${n(h * 0.2)}`; }
          p.fill(`M${n(a)} ${n(t)} H${n(b)} v${n(h * 0.16)} H${n(a)} Z`, 'rgba(26,12,50,.32)');
          p.line(boards, tone(ramp)[1], 0.65); p.line(grain, tone(ramp)[2], 0.45);
          const bands = `M${n(a)} ${n(t + h * 0.42)} H${n(b)} M${n(a)} ${n(t + h * 0.82)} H${n(b)}`;
          p.line(bands, iron[0], 1.7); p.line(bands, iron[3], 0.8);
          if (wide) { p.line(`M${n(a + w / 2)} ${n(t)} V${n(g)}`, f[0], 1); p.line(`M${n(a + 0.6)} ${n(g)} L${n(a + w / 2 - 0.4)} ${n(t + h * 0.45)} M${n(b - 0.6)} ${n(g)} L${n(a + w / 2 + 0.4)} ${n(t + h * 0.45)}`, tone(ramp)[4], 1.1); }
        } });
        for (const x of wide ? [a + w / 2 - 1.5, a + w / 2 + 1.5] : [b - 1.9]) p.line(dot(n(x), n(t + h * 0.62), 0.6), tone(BRASS)[3], 0.65);
      });
    },
    shine(x, y, z, radius, strength = 0.7, rgb = LIGHT.shine) {
      if (later) return;
      const [cx, cy] = p.P(x, y, z), r = radius * U;
      const light = p.ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      light.addColorStop(0, `rgba(${rgb},${strength})`); light.addColorStop(1, `rgba(${rgb},0)`);
      p.ctx.fillStyle = light;
      p.ctx.beginPath(); p.ctx.arc(cx, cy, r, 0, 7); p.ctx.fill();
    },
    // A paper lantern that hangs with its middle at this place.
    lantern(x, y, z, size = 0.2, light = 0.36) {
      p.shine(x, y, z, size * 4, light);
      p.on(x, y, z, () => {
        const ribs = later ? '#5a7080' : '#d0602c';
        p.cel('M-6 -5 C-9 -2 -9 4 -6 7 H6 C9 4 9 -2 6 -5 Z', later ? ['#3c5060', '#5a7080', '#6c828e', '#8ca0a8', '#a8b8bc'] : ['#6a2418', '#d0602c', '#f08c34', LIGHT.paper, LIGHT.core], { w: 1.1, sh: 'M2 -7 C5 -2 5 4 2 9 H11 V-7 Z', inside() {
          if (!later) p.fill('M-4 1 a3 4.200 0 1 0 6 0 a3 4.200 0 1 0 -6 0 Z', LIGHT.core);
          p.line('M-8 -2 Q0 -.5 8 -2 M-9 1.300 Q0 3 9 1.300 M-8 4.500 Q0 6.300 8 4.500', ribs, 0.6); p.line('M-3 -5 C-5 -2 -5 4 -3 7 M3 -5 C5 -2 5 4 3 7', ribs, 0.4);
        } });
        p.cel('M-5 -5 L-3.500 -8.500 H3.500 L5 -5 Z M-4 7 H4 L3 9.500 H-3 Z', BRASS, { w: 0.9, sh: 'M1 -9 H6 V10 H1 Z' });
        p.line('M0 9.500 V13', tone(RED)[2], 1.3);
      }, size * 2.3);
    },
    lanterns(count, from, to, size = 0.12, hang = 3) {
      const [a, b] = [p.P(...from), p.P(...to)];
      p.line(`M${a.join(' ')} Q${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2 + hang)} ${b.join(' ')}`, tone(BARK)[0], 0.9);
      for (let i = 0; i < count; i++) { const t = count === 1 ? 0.5 : i / (count - 1); p.lantern(...from.map((v, k) => v + (to[k] - v) * t - (k === 2 ? 0.1 + (hang / 25) * (1 - (2 * t - 1) ** 2) : 0)), size, 0.28); }
    },

    // ---------- wood, ropes and cloth ----------
    post(from, to, ramp = BARK, wide = 2.2) {
      const r = tone(ramp), [a, b] = [p.P(...from), p.P(...to)], d = p.way([a, b]), far = Math.hypot(b[0] - a[0], b[1] - a[1]);
      p.line(d, r[0], wide + 1.5); p.line(d, r[3], wide); p.at(wide * 0.26, 0, 0, () => p.line(d, r[2], wide * 0.4)); p.at(-wide * 0.28, 0, 0, () => p.line(d, r[4], wide * 0.24));
      if (wide > 2 && far > 12) { const on = (t) => `${n(a[0] + (b[0] - a[0]) * t)} ${n(a[1] + (b[1] - a[1]) * t)}`; p.line(`M${on(0.2)} L${on(0.34)} M${on(0.55)} L${on(0.76)}`, r[1], 0.45); }
    },
    rope(from, to, hang = 0, w = 0.9) { const [a, b] = [p.P(...from), p.P(...to)], d = `M${a.join(' ')} Q${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2 + hang)} ${b.join(' ')}`; p.line(d, tone(STRAW)[0], w + 0.9); p.line(d, tone(STRAW)[3], w); },
    flag(x, y, z, h, ramp, s = 1) { // with the lantern of the squad on it
      p.post([x, y, z], [x, y, z + h], BARK, 1.5);
      p.on(x, y, z + h, () => {
        p.cel('M0 0 C6 -3 9 3 17 0 L13.500 5 L17 11 C9 13 6 7 0 10 Z', ramp, { w: 0.9, sh: 'M0 7 C6 4 10 11 17 7 V14 H0 Z M8 -1 C10 3 10 8 8 12 L11 12 C12.500 8 12 4 11 0 Z', hi: 'M1 .8 C5 -1 7 1 9 1.400 L9 2.300 C6 2.300 4 .5 1 2 Z' });
        p.fill('M4.500 2.500 L7.200 3.500 L6.600 7.200 L5 8 L3.400 6.600 L3 3.600 Z', tone(BRASS)[3]);
        p.cel(dot(0, -0.8, 1.7), BRASS, { w: 0.6 });
      }, s);
    },
    // A long cloth on a wall, with a sign. mid: its middle along the side. z1, z0: top and bottom.
    banner(side, place, mid, z1, z0, wide, ramp, sign = BRASS) {
      p[side](place, () => {
        const m = (side === 'left' ? mid : -mid) * U, w = (wide * U) / 2, [t, g] = [-z1 * U, -z0 * U];
        const r = side === 'left' ? ramp : [ramp[0], ramp[1], ramp[2], mix(ramp[3], ramp[2], 0.45), ramp[3]];
        p.line(`M${n(m - w - 1)} ${n(t)} H${n(m + w + 1)}`, tone(BARK)[0], 2); p.line(`M${n(m - w - 1)} ${n(t)} H${n(m + w + 1)}`, tone(BRASS)[3], 0.9);
        p.cel(`M${n(m - w)} ${n(t + 0.4)} H${n(m + w)} V${n(g)} L${n(m)} ${n(g + w * 0.8)} L${n(m - w)} ${n(g)} Z`, r, { w: 0.8, sh: `M${n(m + w * 0.35)} ${n(t)} H${n(m + w + 1)} V${n(g + 4)} H${n(m + w * 0.2)} Z`, inside() {
          p.line(`M${n(m - w + 0.8)} ${n(t)} V${n(g - 0.4)} L${n(m)} ${n(g + w * 0.8 - 1.2)} L${n(m + w - 0.8)} ${n(g - 0.4)} V${n(t)}`, tone(sign)[3], 0.6);
          const y = t + (g - t) * 0.46, s = w * 0.42;
          p.fill(`M${n(m - s * 0.8)} ${n(y - s)} H${n(m + s * 0.8)} L${n(m + s * 1.1)} ${n(y + s)} L${n(m)} ${n(y + s * 1.8)} L${n(m - s * 1.1)} ${n(y + s)} Z`, tone(sign)[3]); p.fill(dot(n(m), n(y + s * 0.3), n(s * 0.4)), tone(sign)[4]);
        } });
      });
    },
    ladder(from, to, steps = 6) { // leans, one side a little to the right of the other
      const by = (v) => [v[0] + 0.13, v[1] - 0.13, v[2]];
      for (let i = 1; i < steps; i++) { const at = from.map((v, k) => v + ((to[k] - v) * i) / steps); p.line(p.way([p.P(...at), p.P(...by(at))]), tone(BARK)[0], 1.7); p.line(p.way([p.P(...at), p.P(...by(at))]), tone(WOOD)[4], 0.8); }
      p.post(from, to, WOOD, 1.1); p.post(by(from), by(to), WOOD, 1.1);
    },
    logs(x, y, rows, long) { // a pile, its cut ends to the right
      const [b, s] = [tone(BARK), tone(STRAW)];
      for (let r = 0; r < rows; r++) for (let i = 0; i < rows - r; i++) {
        const py = y + (i + r / 2) * 0.27, z = 0.14 + r * 0.22, w = i % 2 ? tone(WOOD) : b, [a, e] = [p.P(x, py, z), p.P(x + long, py, z)], d = p.way([a, e]);
        p.line(d, b[0], 6); p.line(d, w[2], 4.6); p.at(0, -0.8, 0, () => p.line(d, w[3], 2.8)); p.at(0, -1.7, 0, () => p.line(d, w[4], 0.7));
        let bark = '';
        for (let t = 0.08; t < 0.86; t += 0.13) { const o = (q() - 0.4) * 2.6; bark += `M${n(a[0] + (e[0] - a[0]) * t)} ${n(a[1] + (e[1] - a[1]) * t + o)} l3 1.500`; }
        p.line(bark, w[1], 0.55);
        p.on(x + long, py, z, () => { p.cel(dot(0, 0, 2.9), STRAW, { w: 0.8, sh: 'M.5 -4 C2 -1 1.500 2 -1 4 H4 V-4 Z' }); p.line(`${dot(0, 0, 1.9)} ${dot(-0.2, 0, 0.9)} M0 0 L1.500 -1.800`, s[1], 0.45); });
      }
    },

    // ---------- things that stand around ----------
    ball(x, y, z, r, ramp) { p.on(x, y, z, () => p.cel(dot(0, 0, r), ramp, { w: 0.8, sh: `M${r * 0.1} ${-r} C${r * 0.8} 0 ${r * 0.4} ${r * 0.8} ${-r * 0.5} ${r} H${r * 1.2} V${-r} Z`, hi: dot(-r * 0.35, -r * 0.4, r * 0.28) })); },
    rock(x, y, s, ramp = STONE) { p.on(x, y, 0, () => p.cel('M-9 2 L-8 -5 L-3 -10 L4 -9 L9 -3 L9 2 C4 5 -4 5 -9 2 Z', ramp, { w: 1, sh: 'M1 -11 L4 -4 L2 6 H11 V-8 Z', deep: 'M7 -7 L6 0 L7 6 H11 V-7 Z', hi: 'M-6.500 -4 L-3 -8.500 L2.500 -7.500 L-1.500 -5 Z', inside() { const r = tone(ramp); groove(p, [-4, 3, -3.500, -1, -1, -3, 0.8], r[1], r[4]); pits(p, [[-6, -1, 0.8], [2, 1.500, 0.8]], r[1], r[4]); p.mossy(-8, 0, 3.500, 2, 0.6); } }), s); },
    barrel(x, y, s = 1, z = 0) {
      p.on(x, y, z, () => p.cel('M-5 1 C-7 -4 -7 -8 -5 -12 C-2 -14 2 -14 5 -12 C7 -8 7 -4 5 1 C2 3 -2 3 -5 1 Z', WOOD, { w: 1, sh: 'M1 -14 C4 -8 4 -3 1 4 H9 V-14 Z', deep: 'M4.500 -14 C6.500 -8 6 -3 4 4 H9 V-14 Z', inside() {
        const [w, k] = [tone(WOOD), tone(IRON)];
        p.line('M-3 -12 C-4 -8 -4 -3 -3 3 M0 -11 V3 M3 -12 C4 -8 4 -3 3 3', w[1], 0.55); p.line('M-5 -10 C-6 -6 -5.500 -3 -5 0', w[4], 0.6);
        p.fill(dot(0, -12, 5, 1.7), w[4]); p.line('M-3 -12.800 V-11 M0 -13.500 V-10.500 M3 -12.800 V-11', w[2], 0.4);
        const bands = 'M-8 -8.800 C-2 -6.300 2 -6.300 8 -8.800 M-8 -2.500 C-2 0 2 0 8 -2.500'; p.line(bands, k[0], 1.9); p.line(bands, k[3], 0.9);
      } }), s);
    },
    crate(x, y, s, z = 0) {
      p.box(x, y, x + s, y + s, z, z + s * 0.85, WOOD, { tex: 'plank' });
      for (const [side, at, a] of [['left', y + s, x * U], ['right', x + s, -(y + s) * U]]) p[side](at, () => {
        const w = side === 'left' ? tone(WOOD) : dim(tone(WOOD)), [e, t, g] = [n(a + s * U), n(-(z + s * 0.85) * U), n(-z * U)], d = `M${n(a + 0.8)} ${t + 0.8} H${e - 0.8} V${g - 0.8} H${n(a + 0.8)} Z M${n(a + 0.8)} ${g - 0.8} L${e - 0.8} ${t + 0.8}`;
        p.line(d, w[1], 1.7); p.line(d, w[4], 0.9);
      });
    },
    sack(x, y, s = 1, z = 0) { p.on(x, y, z, () => p.cel('M-5 1 C-7 -3 -5 -7 -2 -8.500 L-3 -11 L0 -10 L3 -11 L2 -8.500 C5 -7 7 -3 5 1 C2 3 -2 3 -5 1 Z', STRAW, { w: 1, sh: 'M1 -9 C4 -5 3 -1 0 3 H8 V-11 H2 Z', hi: 'M-4.500 -3 C-4 -6 -2.500 -7 -1 -7.500 L-2.500 -3 Z', inside: () => p.line('M-2.500 -8.600 Q0 -7.500 2.500 -8.600', tone(RED)[2], 1.1) }), s); },
    bush(x, y, s, ramp = MOSS, berries = null) { // a heart of shadow, and bunches of leaves on it
      const r = tone(ramp);
      p.on(x, y, 0, () => p.cel('M-10 2 C-14 -3 -10 -9 -6 -8 C-5 -14 4 -15 6 -9 C11 -10 14 -3 10 2 C4 4 -4 4 -10 2 Z', ramp, { w: 0.9, sh: 'M-12 -1 C-4 2 4 0 8 -8 H15 V5 H-12 Z', inside() {
        let [d1, d2, d3] = ['', '', ''];
        for (let i = 0; i < 26; i++) { const [a, b, l] = [-10 + q() * 20, -12 + q() * 14, q()]; const d = `M${n(a - 1.7)} ${n(b)} Q${n(a)} ${n(b - 1.9)} ${n(a + 1.7)} ${n(b)} Q${n(a)} ${n(b + 1.4)} ${n(a - 1.7)} ${n(b)} Z`; if (b + a * 0.6 + l * 5 > 1) d1 += d; else if (b + a * 0.5 + l * 5 > -5) d2 += d; else d3 += d; }
        p.fill(d1, r[1]); p.fill(d2, r[2]); p.fill(d3, r[4]);
        if (berries) p.fill([[-5, -3], [1, -7], [5, -4], [-1, -1], [-7, -6]].map(([a, b]) => dot(a, b, 1.2)).join(' '), tone(berries)[3]);
      } }), s);
    },
    tuft(x, y, s = 1) { p.on(x, y, 0, () => p.fill('M-4 0 L-5.500 -5 L-2.400 -2 L-1.600 -7.500 L.6 -2.200 L3.600 -5.500 L3 0 Z', tone(MOSS)[2]), s); },
    ivy(side, place, from, z, long) { // climbs up a wall
      p[side](place, () => {
        const m = tone(MOSS), a = (side === 'left' ? from : -from) * U, sway = (i) => n(a + Math.sin(i * 0.9) * 1.6);
        p.line(Array.from({ length: long }, (_, i) => `${i ? 'L' : 'M'}${sway(i)} ${n(-z * U + i * 2.4)}`).join(' '), m[0], 0.8);
        for (let i = 0; i < long * 2; i++) p.at(sway(i / 2) + (i % 2 ? 1.5 : -1.5) + q(), -z * U + i * 1.2, i % 2 ? 0.5 : 2.6, () => { p.fill(LEAF, m[0]); p.at(-0.05, -0.1, 0, () => p.fill(LEAF, m[2 + (i % 5 < 2) + (i % 7 === 0)]), 0.82); }, 2.1);
      });
    },
    pot(x, y, s, flowers = RED) { p.on(x, y, 0, () => { p.fill(`${dot(-2, -7, 2.6)} ${dot(2, -7.5, 2.6)} ${dot(0, -9.5, 2.6)}`, tone(MOSS)[1]); p.fill(`${dot(-2.4, -7.6, 1.8)} ${dot(1.6, -8.4, 1.8)}`, tone(MOSS)[3]); p.fill(`${dot(-3, -8.5, 1.1)} ${dot(0.4, -11, 1.1)} ${dot(3, -8, 1.1)}`, tone(flowers)[3]); p.cel('M-4 -5 H4 L3 1 C1 2 -1 2 -3 1 Z', RED, { w: 0.8, sh: 'M1 -6 H5 V3 H1 Z' }); }, s); },
    chimney(x, y, s, z0, z1, ramp = STONE) { p.box(x, y, x + s, y + s, z0, z1, ramp, { tex: 'stone', green: 0 }); p.box(x - 0.04, y - 0.04, x + s + 0.04, y + s + 0.04, z1, z1 + 0.09, SLATE); p.flat(z1 + 0.09, () => p.fill(`M${n((x + 0.05) * U)} ${n((y + 0.05) * U)} h${n((s - 0.1) * U)} v${n((s - 0.1) * U)} h${n((0.1 - s) * U)} Z`, '#1d1630')); },
    // A small window that looks out of a roof. (x, y, z): the middle of its foot. Its roof runs back into the big one.
    dormer(side, x, y, z, s, ramp) {
      p[side](side === 'left' ? y : x, () => p.at((side === 'left' ? x : -y) * U, -z * U, 0, () => {
        const lit = side === 'left', [w, k] = lit ? [5, 1] : [5, -1], l = 7; // back into the roof
        const top = k > 0 ? `M0 -11 L${w + 1.6} -5 L${w + 1.6 + l} ${-5 - l} L${l} ${-11 - l * 0.8} Z` : `M0 -11 L${-w - 1.6} -5 L${-w - 1.6 - l} ${-5 - l} L${-l} ${-11 - l * 0.8} Z`;
        p.cel(top, lit ? dim(ramp) : ramp, { w: 0.9 });
        p.cel(`M${-w} 0 V-6 L0 -10.500 L${w} -6 V0 Z`, lit ? tone(WOOD) : dim(tone(WOOD)), { w: 0.9 });
        p.line('M-6.600 -4.600 L0 -11 L6.600 -4.600', tone(BARK)[0], 2.6); p.line('M-6.600 -4.600 L0 -11 L6.600 -4.600', tone(ramp)[4], 1.2);
        p.line('M-2.400 -.8 V-4.500 Q0 -7.500 2.400 -4.500 V-.8 Z', tone(BARK)[0], 1.3); p.fill('M-2.400 -.8 V-4.500 Q0 -7.500 2.400 -4.500 V-.8 Z', later ? '#4a6070' : LIGHT.glass); p.line('M0 -6 V-.8 M-2.400 -3.200 H2.400', tone(BARK)[1], 0.6);
      }, s));
    },

    // ---------- signs of life ----------
    cat(x, y, z, s = 0.5) { p.on(x, y, z, () => { // asleep, or nearly
      const fur = ['#3a2030', '#a85a2c', '#d8823c', '#f4ac5c', '#ffdca0'];
      p.cel('M-7 0 C-10 -6 -5 -9 1 -8 C2 -12 3 -12 4 -10 L7 -10 C8.500 -12 9.500 -11 9.500 -8 C10.500 -5 9 -3 7 -2 L7 0 Z', fur, { w: 1.2, sh: 'M-9 -2 C-2 -1 4 -3 8 -6 V2 H-9 Z', inside: () => p.line('M-5 -8 L-4 -5 M-2 -9 L-1 -5.500 M1 -8 L1.500 -6', tone(fur)[1], 1) });
      p.line('M-6 -.5 C-11 1 -12 -4 -9.500 -6', fur[0], 2.8); p.line('M-6 -.5 C-11 1 -12 -4 -9.500 -6', tone(fur)[2], 1.5); p.line('M4.300 -7 h1.200 M7.300 -7 h1.200', fur[0], 0.8);
    }, s); },
    hen(x, y, s = 0.5, ramp = ['#4a3038', '#a08078', '#dcc8b8', '#fff4e4', '#ffffff'], flip = 1) { p.on(x, y, 0, () => p.at(0, 0, 0, () => { p.line('M-1 -2 V1 M2 -2 V1', '#c8782c', 1); p.cel('M-8 -10 C-5 -7 -2 -8 1 -8 C2 -13 5 -14 7 -12 C8 -10 6 -8 6 -5 C5 -1 -3 0 -6 -4 Z', ramp, { w: 1.1, sh: 'M-8 -5 C-2 -3 3 -4 6 -8 V1 H-8 Z', inside: () => p.line('M-3 -5.500 Q0 -3 2 -5.500', tone(ramp)[1], 0.9) }); p.fill('M4 -13.500 l1 -2.500 l1.200 1.500 l1.500 -1 l-.3 2.500 Z', '#e0483c'); p.fill('M7.600 -11.500 l2.600 1 l-2.800 .8 Z', '#ffb43a'); p.fill(dot(5.8, -11.2, 0.55), '#2a1830'); }, flip, 1), s); },
    bird(x, y, z, s = 0.4) { p.on(x, y, z, () => { p.cel('M-8 -4 L-3 -6 C-2 -10 4 -11 5 -7 C6 -2 1 0 -3 -2 Z', SLATE, { w: 1.2, sh: 'M-6 -2 C0 -3 3 -4 6 -8 V1 H-6 Z' }); p.fill('M5 -7.500 l3 1 l-3 1 Z', '#ffb43a'); p.fill(dot(3, -7.8, 0.6), '#1c1430'); }, s); },
  };
  return it;
}
