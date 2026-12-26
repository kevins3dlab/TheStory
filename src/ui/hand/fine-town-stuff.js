// What the kingdom is built of, close up: stones with chips and moss, planks and beams with grain, logs, shingles.
// Pieces of one colour are drawn as one path, so all this detail costs little time.
import { tufts } from './fine.js';

const channel = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
export const mix = (a, b, t) => `#${[0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
export const n = (v) => Math.round(v * 100) / 100;

// Collects paths by their colour.
export function piles(p) {
  let all = new Map();
  return {
    add(color, d) { all.set(color, (all.get(color) ?? '') + d); },
    fill() { for (const [color, d] of all) p.fill(d, color); all = new Map(); },
    line(w) { for (const [color, d] of all) p.line(d, color, w); all = new Map(); },
  };
}
const tonesOf = (r) => [mix(r[3], r[2], 0.62), mix(r[3], r[2], 0.3), r[3], mix(r[3], r[4], 0.3), mix(r[3], r[4], 0.6)];

// p: the tools of town-kit.js. q: the "random" numbers of this building. colours: { bark, moss, brick }, as ramps that fit.
export function stuff(p, q, { bark, moss, brick, dim }) {
  const mossy = (a0, a1, b1, many, s = 0.5) => { if (many) tufts(p, Array.from({ length: many }, () => [n(a0 + q() * (a1 - a0)), n(b1 - q() * q() * 5), s + q() * 0.25, (q() - 0.5) * 0.4]), moss); };

  // Flat walls: a runs to the right and b down. r: the colours of this side.
  const WALLS = {
    stone(a0, a1, b0, b1, r, { quoin = true, green = 1 } = {}) {
      const rows = Math.max(1, Math.round((b1 - b0) / 4)), h = (b1 - b0) / rows, tones = tonesOf(r), here = piles(p);
      p.fill(`M${a0} ${b0} H${a1} V${b1} H${a0} Z`, mix(r[2], r[1], 0.55));
      let lit = '', low = '', chips = '';
      const one = (x0, x1, y0, y1, tone) => {
        const [j, k] = [q() * 0.5, q() * 0.5];
        here.add(tone, `M${n(x0 + 0.9)} ${n(y0)} L${n(x1 - 0.7)} ${n(y0 + j * 0.4)} L${n(x1)} ${n(y0 + 0.9)} L${n(x1 - k * 0.5)} ${n(y1 - 0.6)} L${n(x1 - 0.9)} ${n(y1)} L${n(x0 + 0.5)} ${n(y1 - k * 0.3)} L${n(x0)} ${n(y1 - 0.9)} L${n(x0 + j * 0.4)} ${n(y0 + 0.8)} Z`);
        lit += `M${n(x0 + 0.9)} ${n(y0 + 0.5)} H${n(x1 - 1.4)}`; low += `M${n(x0 + 1)} ${n(y1 - 0.4)} H${n(x1 - 0.9)}`;
        if (q() < 0.16) chips += `M${n(x0 + 1.5)} ${n(y0 + 1)} l${n(0.8 + j)} 1 l-.4 ${n(0.7 + k)}`;
      };
      for (let row = 0; row < rows; row++) {
        const y = b1 - (row + 1) * h, wide = quoin ? (row % 2 ? 5.4 : 3.4) : 0;
        for (let a = a0 + wide - (quoin ? 0 : row % 2 ? 3 : 0); a < a1 - wide - 0.6;) {
          let w = 4.6 + q() * 4.4;
          if (a1 - wide - a - w < 2.6) w = a1 - wide - a;
          one(a + 0.32, a + w - 0.32, y + 0.32, y + h - 0.32, tones[Math.floor(q() * 5)]);
          a += w;
        }
        if (quoin) for (const x of [a0, a1 - wide]) one(x + 0.2, x + wide - 0.2, y + 0.25, y + h - 0.25, mix(r[3], r[4], 0.72)); // light stones hold the corners
      }
      here.fill();
      p.line(low, r[2], 0.55); p.line(lit, r[4], 0.45); if (chips) p.line(chips, r[1], 0.5);
      if (green) mossy(a0 + 2, a1 - 2, b1, Math.round((a1 - a0) / 13 * green));
    },
    plank(a0, a1, b0, b1, r, { green = 0 } = {}) {
      const tones = tonesOf(r), here = piles(p);
      let gaps = '', grain = '', lit = '', nails = '';
      for (let a = a0; a < a1 - 0.4;) {
        const w = Math.min(a1 - a, 3 + q() * 1.8);
        here.add(tones[Math.floor(q() * 5)], `M${n(a)} ${n(b0)} H${n(a + w)} V${n(b1)} H${n(a)} Z`);
        gaps += `M${n(a)} ${n(b0)} L${n(a + q() * 0.3)} ${n(b1)}`; lit += `M${n(a + 0.7)} ${n(b0 + 0.6)} V${n(b1 - 1)}`;
        const y = b0 + (b1 - b0) * (0.1 + q() * 0.5), l = (b1 - b0) * (0.2 + q() * 0.3);
        grain += `M${n(a + w * 0.55)} ${n(y)} q${n(q() - 0.5)} ${n(l / 2)} 0 ${n(l)}`;
        if (q() < 0.25) grain += `M${n(a + w * 0.4)} ${n(y - 1.6)} a.7 1 0 1 0 1.4 0 a.7 1 0 1 0 -1.4 0`;
        nails += `M${n(a + w * 0.5)} ${n(b0 + 1.6)} v.1 M${n(a + w * 0.5)} ${n(b1 - 1.8)} v.1`;
        a += w;
      }
      here.fill();
      p.line(lit, r[4], 0.35); p.line(grain, r[2], 0.5); p.line(gaps, r[1], 0.7); p.line(nails, r[0], 0.7);
      if (green) mossy(a0 + 1, a1 - 1, b1, Math.round((a1 - a0) / 12 * green), 0.42);
    },
    beam(a0, a1, b0, b1, r, { shaded = false, brace = true } = {}) { // plaster between dark beams
      let spots = '', light = '';
      for (let i = 0; i < (a1 - a0) / 9; i++) { const [a, b, w] = [a0 + q() * (a1 - a0), b0 + q() * (b1 - b0), 2 + q() * 4]; const d = `M${n(a)} ${n(b)} q${n(w / 2)} -1.6 ${n(w)} 0 q-1 2 ${n(-w)} 0 Z`; if (i % 2) light += d; else spots += d; }
      p.fill(spots, mix(r[3], r[2], 0.45)); p.fill(light, r[4]);
      const at = a0 + (a1 - a0) * (0.3 + q() * 0.4); // here the plaster came off, and the bricks look out
      const k = shaded ? dim(brick) : brick;
      p.fill(`M${n(at - 3.4)} ${n(b1 - 3)} l1 -3.4 l3 -1 l3 1.6 l.4 3 Z`, k[2]); p.fill(`M${n(at - 2)} ${n(b1 - 5.6)} h2 v1 h-2 Z M${n(at + 0.6)} ${n(b1 - 5.6)} h2 v1 h-2 Z M${n(at - 3)} ${n(b1 - 4.1)} h2.4 v1 h-2.4 Z M${n(at)} ${n(b1 - 4.1)} h2.6 v1 h-2.6 Z`, k[3]);
      const w = shaded ? dim(bark) : bark;
      const posts = Math.max(1, Math.round((a1 - a0) / 15));
      let d = `M${a0} ${n(b0 + 1.2)} H${a1} M${a0} ${n(b1 - 1.2)} H${a1}`;
      for (let i = 0; i <= posts; i++) { const a = n(a0 + 1 + ((a1 - a0 - 2) * i) / posts); d += `M${a} ${b0} V${b1}`; }
      if (brace) { const l = Math.min((a1 - a0) * 0.18, (b1 - b0) * 0.6); d += `M${n(a0 + 1)} ${n(b1 - l - 1)} L${n(a0 + l + 1)} ${n(b1 - 1)} M${n(a1 - 1)} ${n(b1 - l - 1)} L${n(a1 - l - 1)} ${n(b1 - 1)}`; }
      p.line(d, w[0], 2.9); p.line(d, w[3], 1.9); p.at(-0.3, -0.35, 0, () => p.line(d, w[4], 0.4)); p.at(0.35, 0.3, 0, () => p.line(d, w[2], 0.45));
      let pegs = '';
      for (let i = 0; i <= posts; i++) { const a = n(a0 + 1 + ((a1 - a0 - 2) * i) / posts); pegs += `M${a} ${n(b0 + 1.2)} v.1 M${a} ${n(b1 - 1.2)} v.1`; }
      p.line(pegs, w[0], 0.9);
    },
    logs(a0, a1, b0, b1, r) {
      const rows = Math.max(1, Math.round((b1 - b0) / 4.2)), h = (b1 - b0) / rows;
      let light = '', low = '', gaps = '', grain = '';
      for (let i = 0; i < rows; i++) {
        const y = b0 + i * h;
        light += `M${a0} ${n(y + h * 0.16)} H${a1} V${n(y + h * 0.4)} H${a0} Z`; low += `M${a0} ${n(y + h * 0.66)} H${a1} V${n(y + h)} H${a0} Z`; gaps += `M${a0} ${n(y + h)} H${a1}`;
        for (let a = a0 + q() * 8; a < a1; a += 7 + q() * 9) grain += `M${n(a)} ${n(y + h * (0.35 + q() * 0.3))} q2 ${n(q() - 0.5)} ${n(3 + q() * 4)} 0`;
      }
      p.fill(light, mix(r[3], r[4], 0.6)); p.fill(low, r[2]); p.line(grain, r[1], 0.45); p.line(gaps, r[0], 0.8);
    },
  };

  // Rows of shingles on a roof that lies flat: its lower edge is y = 0, its middle x = 0. wood: straight pieces, else round tiles. worn: how many are old and mossy.
  function shingles(wide, high, r, { wood = false, worn = 0 } = {}) {
    const rows = Math.max(2, Math.round(high / 3.5)), h = high / rows, w = wood ? 3.5 : 4.1, tones = tonesOf(r), here = piles(p), far = wide / 2 + 7;
    let lit = '', splits = '';
    for (let i = 0; i < rows; i++) {
      const y = -i * h;
      let edge = '';
      for (let x = -far - (i % 2) * w * 0.5; x < far;) {
        const c = q(), l = wood ? w * (0.75 + q() * 0.5) : w, by = wood ? q() * 0.9 : 0;
        const foot = wood ? `L${n(x + 0.1)} ${n(y - 0.5 + by)} L${n(x + l - 0.1)} ${n(y - 0.3 + by * 0.7)}` : `V${n(y - 1.5)} Q${n(x + l / 2)} ${n(y + 1.5)} ${n(x + l)} ${n(y - 1.5)}`;
        here.add(c < worn * 0.35 ? mix(r[2], r[1], 0.6) : tones[Math.floor(((c * 7.3) % 1) * 5)], `M${n(x)} ${n(y - h - 1)} ${foot} V${n(y - h - 1)} Z`);
        edge += wood ? `M${n(x)} ${n(y - h)} L${n(x + 0.1)} ${n(y - 0.5 + by)} L${n(x + l - 0.1)} ${n(y - 0.3 + by * 0.7)} ` : `M${n(x)} ${n(y - h * 0.9)} V${n(y - 1.5)} Q${n(x + l / 2)} ${n(y + 1.5)} ${n(x + l)} ${n(y - 1.5)} `;
        if (c > 0.45) lit += wood ? `M${n(x + 0.8)} ${n(y - 1 + by)} H${n(x + l - 0.9)}` : `M${n(x + 0.9)} ${n(y - 1.5)} Q${n(x + l / 2)} ${n(y + 0.3)} ${n(x + l * 0.7)} ${n(y - 0.9)}`;
        else if (wood && c > 0.25) splits += `M${n(x + l * 0.5)} ${n(y - 1)} v-1.4`;
        x += l;
      }
      here.fill();
      p.line(edge, r[1], 0.62);
    }
    p.line(lit, r[4], 0.42); if (splits) p.line(splits, r[1], 0.4);
    if (worn) for (let i = 0; i < wide * worn / 7; i++) { // moss, thicker towards the lower edge
      const x = (q() - 0.5) * wide * 0.94, y = -q() * q() * high * 0.8;
      tufts(p, [[-2.4, -0.6, 0.8], [2.2, -0.9, 0.7], [0, 0.2, 1], [4.4, 0, 0.6]].slice(0, 2 + Math.floor(q() * 3)).map(([a, b, s]) => [n(x + a), n(y + b), s * 0.62]), moss);
    }
    const light = p.ctx.createLinearGradient(0, 0, 0, -high); // the sun lies on the upper part
    light.addColorStop(0, 'rgba(26,10,52,.2)'); light.addColorStop(0.4, 'rgba(26,10,52,0)'); light.addColorStop(1, 'rgba(255,240,190,.2)');
    p.fill(`M${n(-far)} 2 H${n(far)} V${n(-high)} H${n(-far)} Z`, light);
  }

  // Stones around a tower. (cx, low): the middle of its foot. The light comes from the left, so the tone goes with the turn.
  function around(cx, low, high, rx, ry, r, { green = 1 } = {}) {
    const rows = Math.max(1, Math.round((low - high) / 4)), h = (low - high) / rows, many = Math.max(4, Math.round(rx * 0.62)), here = piles(p);
    const at = (a, y) => `${n(cx + rx * Math.sin(a))} ${n(y + ry * Math.cos(a))}`;
    const tones = [r[4], mix(r[3], r[4], 0.45), r[3], mix(r[3], r[2], 0.5), r[2], mix(r[2], r[1], 0.6)];
    let lit = '';
    for (let row = 0; row < rows; row++) for (let i = -1; i < many; i++) {
      const [a, b] = [i, i + 1].map((k) => Math.max(-1.57, Math.min(1.57, -1.57 + ((k + (row % 2) * 0.5) / many) * 3.14)));
      if (b - a < 0.05) continue;
      const y = low - row * h, e = 0.03, mid = (a + b) / 2;
      here.add(tones[Math.max(0, Math.min(5, Math.round(2.1 + mid * 1.75 + Math.abs(mid + 0.6) * 0.3 + (q() - 0.5) * 1.7)))], `M${at(a + e, y - 0.35)} L${at(b - e, y - 0.35)} L${at(b - e, y - h + 0.35)} L${at(a + e, y - h + 0.35)} Z`);
      if (mid < 0.7) lit += `M${at(a + e * 2, y - h + 0.75)} L${at(b - e * 3, y - h + 0.75)}`;
    }
    here.fill();
    p.line(lit, r[4], 0.42);
    if (green) mossy(cx - rx * 0.8, cx + rx * 0.5, low + ry * 0.8, Math.round((rx / 5) * green), 0.45);
  }

  // Tiles around a pointed roof. at(s): [half its width, height] from the lower edge, s = 0, to the point, s = 1.
  function pointed(cx, rx, ry, at, tall, r) {
    const rows = Math.max(3, Math.round(tall / 3.6)), here = piles(p), tones = [r[4], mix(r[3], r[4], 0.4), r[3], mix(r[3], r[2], 0.55), r[2], mix(r[2], r[1], 0.7)];
    for (let i = 0; i < rows; i++) {
      const [[w0, y0], [w1, y1]] = [at(i / rows), at((i + 1) / rows)], many = Math.max(3, Math.round(w0 * 0.62));
      const on = (a, w, y) => `${n(cx + w * Math.sin(a))} ${n(y + (ry / rx) * w * Math.cos(a))}`;
      let edge = '';
      for (let k = -1; k < many; k++) {
        const [a, b] = [k, k + 1].map((one) => Math.max(-1.6, Math.min(1.6, -1.6 + ((one + (i % 2) * 0.5) / many) * 3.2)));
        if (b - a < 0.05) continue;
        const mid = (a + b) / 2, foot = `M${on(a, w0, y0)} Q${on(mid, w0 * 1.02, y0 + 1.7)} ${on(b, w0, y0)}`;
        here.add(tones[Math.max(0, Math.min(5, Math.round(1.9 + mid * 2 + Math.abs(mid + 0.6) * 0.4 + (q() - 0.5) * 1.5)))], `${foot} L${on(b, w1, y1 - 1)} L${on(a, w1, y1 - 1)} Z`);
        edge += foot;
      }
      here.fill();
      p.line(edge, r[1], 0.55);
    }
  }
  return { WALLS, shingles, around, pointed, mossy };
}
