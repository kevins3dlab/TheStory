// The herons of the Sunken Meadow with fine detail: Marsh Heron and Lady Longleg. The Grey Fisher and the Storm Heron use the same parts, see fine-meadow-storm.js.
// Same rules as in beasts.js: (p, m), looking left, feet at (0, 0).
import { limb, reach } from './pen.js';
import { BONE, GOLD, NIGHT, PETAL, oval, press } from './beast-kit.js';
import { dot, groove, grooves, stitches } from './fine.js';
import { spread } from './fine-parts.js';
import { bone, eye, plumes, quill } from './fine-meadow-parts.js';

const FEATHER = ['#1a2a46', '#345274', '#5a86a8', '#98c6da', '#eafafa'];
const ROSE = ['#4e1240', '#902c6a', '#d05694', '#ff9cc0', '#ffe2ec'];
const COAT = ['#1a1638', '#30285c', '#4a3e86', '#6c5eb0', '#a89ce4'];
export const DOWN = ['#3a4866', '#8a9cba', '#c2d2e2', '#f6f8f4', '#ffffff'];
export const BEAK = ['#5a2a14', '#a8561c', '#e08c2a', '#ffc24e', '#fff0a8'];
export const both = (m) => [Math.max(0, m.arm), Math.max(0, -m.arm)]; // how far it strikes, how far it pulls back

// A long leg with rings of horn, a thick knee and a foot with four toes.
export function stilt(p, x, top, w = 2.4, cols = BEAK) {
  const knee = [x + 4, top * 0.5], foot = [x, -1.800], h = w * 0.62;
  for (const [tx, ty] of [[x + 5.500, -0.4], [x - 7.500, -0.2], [x - 4, 0.6]]) {
    bone(p, foot, [tx, ty], h * 0.9, h * 0.6, cols);
    const way = Math.sign(tx - x); p.fill(`M${tx - way * 0.2} ${ty - 0.9} L${tx + way * 2.400} ${ty + 0.8} L${tx - way * 0.4} ${ty + 0.8} Z`, cols[0]);
  }
  const horn = (l) => { let d = ''; for (let k = 2; k < l; k += 2.100) d += `M${k} ${-w} q.8 ${w} 0 ${w * 2} `; p.line(d, cols[1], 0.5); };
  bone(p, knee, foot, h, h * 0.9, cols, horn);
  bone(p, [x, top], knee, h * 1.350, h, cols, horn);
  p.cel(oval(knee[0], knee[1], w * 0.95, w * 1.050), cols, { w: 0.8, sh: `M${knee[0] + 0.3} ${knee[1] - w * 1.200} H${knee[0] + w * 1.200} V${knee[1] + w * 1.200} H${knee[0] - w * 0.4} Z`, inside: () => p.line(`M${knee[0] - w * 0.5} ${knee[1] - w * 0.4} l${w * 0.5} -.5 M${knee[0] - w * 0.6} ${knee[1] + w * 0.4} q${w * 0.5} .6 ${w} 0`, cols[4], 0.5) });
}
// A neck of two bones and the head at its end. body() is drawn over its lower end, and small feathers go over the place where they meet.
export function neckTo(p, from, bend, to, l, w, cols, turn, body, head, flecks = cols[1], join = [0.34, 0.2, 0.06]) {
  const [elbow, end] = reach(from, bend, to, l, l);
  const { d, back } = limb(from, elbow, end, w);
  const at = (t) => [(1 - t) ** 2 * from[0] + 2 * t * (1 - t) * elbow[0] + t * t * end[0], (1 - t) ** 2 * from[1] + 2 * t * (1 - t) * elbow[1] + t * t * end[1]];
  const way = (t) => Math.atan2(at(t + 0.05)[1] - at(t)[1], at(t + 0.05)[0] - at(t)[0]);
  p.cel(d, cols, { sh: back, inside() {
    for (let i = 0; i < 8; i++) p.at(...at(0.12 + i * 0.105), way(0.12 + i * 0.105), () => { const y = [1.500, -1.300, 0.4][i % 3] * w[1] * 0.4; p.fill(`M3 ${y} C1 ${y - 1.200} -1.500 ${y - 0.8} -3 ${y} C-1.500 ${y + 0.9} 1 ${y + 0.8} 3 ${y} Z`, i % 3 ? cols[2] : flecks); }); // dark dashes down the throat
  } });
  body();
  for (const t of join) p.at(...at(t), way(t) + Math.PI / 2, () => plumes(p, [[-w[0] * 0.36, 0, 0.72, 0.1], [w[0] * 0.36, 0, 0.72, -0.1], [0, 0.8, 0.85, 0]], cols, { bare: true }));
  p.at(...end, turn, head);
}
// The head. crown: colours of the feathers on top, crest: of the long ones behind, brow: of two dark, sharp feathers over its eyes.
export function head(p, m, { cols, crown = cols, face = DOWN, crest, brow, long = 1, look }) {
  if (crest) for (const [y, l, w, a] of [[-7, 25, 2.600, 1.420], [-9, 28, 3, 1.250], [-10.500, 23, 2.700, 1.020]]) quill(p, 5, y, l, w, a, crest);
  const L = long;
  p.at(-7, 3, m.open ? -0.35 : 0, () => p.cel(`M0 -3 L${-23 * L} 1.500 C${-14 * L} 4.500 -6 5.500 1 5 Z`, BEAK, { w: 0.95, sh: `M${-24 * L} 1.300 L2 2 V7 H${-24 * L} Z`, inside() { p.line(`M-2 3 L${-15 * L} 2.400`, BEAK[1], 0.6); p.fill(`M-1 -4 L${-20 * L} 1 L-1 .6 Z`, '#a8384c'); } }));
  p.cel(`M-5 -6.500 C${-13 * L} -5.500 ${-23 * L} -1 ${-32 * L} 3.700 C${-23 * L} 4.300 -13 4.200 -5 4 Z`, BEAK, {
    w: 0.95, sh: `M${-33 * L} 3.600 C${-20 * L} 1 -12 0 -4 0 V6 H${-33 * L} Z`, deep: `M${-29 * L} 3.800 C${-18 * L} 2.600 -10 2.400 -4 2.500 V6 H${-30 * L} Z`, hi: `M-9 -4.400 C${-14 * L} -3.600 ${-20 * L} -1.200 ${-25 * L} 1 C${-19 * L} -.7 ${-14 * L} -2.200 -9 -2.900 Z`,
    inside() { p.fill(`M${-33 * L} 5 L${-28.500 * L} .5 L${-26.500 * L} 5 Z`, BEAK[1]); groove(p, [-10.500, -1.700, -14, -2.300, -17 * L, -0.8, 0.8], BEAK[0], BEAK[4]); grooves(p, [[-7, -5, -9, -3, -8, 1, 0.5]], BEAK[1]); },
  });
  p.cel('M-10 1.500 L-11.300 -1.500 L-9.300 -3.500 C-9 -9 -3 -12.700 3 -12 C11 -11 14 -3 11 4 L8.500 5 L7 8 L4 6.800 L1 8.700 L-2 6.900 L-5.500 7.600 L-7 4.800 L-10.300 4.500 Z', face, {
    sh: 'M5 -13 C9 -5 7 3 0 9 H15 V-13 Z M-12 4 C-4 6 4 5 12 0 V10 H-12 Z',
    inside() {
      p.fill('M-12 -5 L-8 -7.500 L-5 -5.500 L-1 -8 L3 -5.500 L7 -5 L10 -1.500 L16 0 V-14 H-12 Z', crown[1]); p.fill('M-12 -6.500 L-8 -9 L-5 -7 L-1 -9.500 L3 -7 L7 -6.500 L10 -3.500 L16 -2 V-14 H-12 Z', crown[3]);
      grooves(p, [[-4, -12, -5, -10, -6, -8, 0.5], [1, -12, 0, -10.500, 0, -8.500, 0.5], [5, -11, 5, -9.500, 6, -7.500, 0.5], [8.500, -8, 9, -6, 11, -4, 0.5]], crown[2], crown[4]);
      plumes(p, [[4, 3.500, 0.62, 0.3], [8, 1.500, 0.62, 0.5], [0, 5, 0.6, 0.1]], face, { bare: true });
    },
  });
  eye(p, -6, -1.200, 3.100, 4, m, { way: 1, rim: cols[0], lid: crown, inner: 0, outer: -0.6, ...look });
  eye(p, 3.300, -1.200, 4.100, 4.700, m, { way: -1, rim: cols[0], lid: crown, inner: 0, outer: -0.6, ...look });
  if (brow && !m.out) for (const d of ['M-1.800 -2.200 L-10.800 -5.200 L-10.300 -8.600 L-2 -5.400 Z', 'M-1.800 -2.200 L9 -6.200 L17 -8.200 L11.500 -10.500 L7 -9.800 L-1.500 -5.500 Z']) p.cel(d, brow, { w: 0.6, sh: 'M-12 -4.500 L-2 -3 L17 -8 V0 H-12 Z', inside: () => p.line('M-10 -7.300 L-2.300 -4.300 M-.8 -4.300 L7 -8.300 L13 -8.800', brow[4], 0.5) });
}
// A folded wing: long feathers behind, small ones in rows over them. turn raises it. The shoulder stays where it is.
export function wing(p, turn, cols, x = -7, y = -44, tips = null) {
  p.at(x, y, turn, () => {
    for (const [a, b, l, w, t] of [[9, 9, 19, 3.200, 2.060], [9, 7, 25, 3.400, 1.980], [10, 5, 30, 3.500, 1.930], [11, 3, 30, 3.300, 1.830]]) quill(p, a, b, l, w, t, tips ?? cols);
    p.cel('M-3 -2 C5 -7.500 16 -3.500 26 6.500 L22 7 L23 11 L18.500 10.500 L18 14.500 L13.500 13 L11 16.500 L7 14.300 C0 13 -6 6 -3 -2 Z', cols, {
      sh: 'M-4 6 C8 6 18 7 28 8 V18 H0 Z', hi: 'M1 -2.600 C7 -4.600 13 -1.500 17 1 L11 0 C8 -1.600 5 -1.600 2 -.6 Z',
      inside() { plumes(p, spread(1, 22, 4, 11, 5, 3.600, 0.9, (a) => -0.75 - a * 0.012), cols); plumes(p, [[2, 0.5, 0.8, -0.6], [7, 0.5, 0.8, -0.8], [12, 2.300, 0.8, -0.9]], cols, { bare: true }); },
    });
  });
}

export function marshHeron(p, m) { // far too thin, far too patient
  const [r, b] = both(m);
  stilt(p, 9, -28); stilt(p, -1, -28);
  press(p, { ...m, lean: m.lean * 0.5 }, () => {
    neckTo(p, [-10, -39], [-26, -48], [-15 - r * 23 + b * 9, -59 + r * 13], 13.5, [5.5, 4, 4], DOWN, -r * 0.2 + b * 0.12 + (m.out ? -0.25 : 0), () => {
      for (const [x, y, l, a] of [[17, -27, 21, 1.980], [16, -30, 23, 1.880]]) quill(p, x, y, l, 3.400, a, NIGHT); // the tail
      for (const x of [0, 10]) p.cel(`M${x - 5} -29 C${x - 4} -24 ${x - 2.500} -21 ${x - 0.5} -18 C${x + 2} -21 ${x + 4.500} -24 ${x + 5} -29 Z`, FEATHER, { sh: `M${x} -30 H${x + 6} V-17 H${x - 0.5} Z`, inside: () => plumes(p, [[x - 2, -26, 0.6], [x + 2, -25.500, 0.6]], FEATHER, { bare: true }) }); // feathers down to the legs
      p.cel('M-17 -36 C-18 -48 -3 -52 10 -46 C20 -41.500 27 -34 32 -26 C24 -27 16 -23.500 9 -23 L6 -21.500 L3 -23.500 L-1 -21.800 L-4 -24.500 L-8 -23.500 L-10 -26.500 L-13.500 -27 C-16 -30 -17 -33 -17 -36 Z', FEATHER, {
        sh: 'M-18 -32 C-4 -26 14 -28 38 -24 V-18 H-18 Z',
        inside() { plumes(p, spread(-2, 26, -38, -25, 5.600, 4, 0.95, () => -0.5), FEATHER); p.fill('M-20 -40 C-10 -37 -6 -30 -5 -20 H-22 Z', DOWN[2]); plumes(p, spread(-16, -6, -36, -26, 4.600, 3.600, 0.85, () => -0.15), DOWN); },
      });
    }, () => head(p, m, { cols: FEATHER, crown: FEATHER, crest: NIGHT, brow: ['#0e1238', '#141c4c', '#1c2660', '#304494', '#6c8cdc'], long: 0.86, look: { iris: ['#b03020', '#f08038', '#ffe08a'], size: 0.7, inner: -0.1, outer: -0.9 } }), NIGHT[2]);
    wing(p, -r * 0.9 - b * 0.2 + m.sq * 0.03, FEATHER, -7, -44, ['#1a2a46', '#28406a', '#3f6690', '#6a9cc0', '#c4e4f0']);
  });
}

export function ladyLongleg(p, m) { // very fine, very vain, very fast
  const [r, b] = both(m);
  stilt(p, 9, -40, 2.6, ROSE); stilt(p, -2, -40, 2.6, ROSE);
  press(p, { ...m, lean: m.lean * 0.5 }, () => p.at(0, -12, 0, () => {
    for (const a of [1.75, 1.35, 0.95, 0.55, 0.15]) quill(p, 16, -36, 39, 7.200, a - b * 0.12 + r * 0.1, ROSE, () => { // a tail like a fan, every feather with an eye on it
      p.fill('M-8 -19 L0 -23 L8 -19 V-40 H-8 Z', 'rgba(255,214,90,.16)');
      for (const [ry, rx, y, c] of [[7, 5.600, -29, ROSE[1]], [6.100, 4.800, -29.200, GOLD[2]], [5.300, 4, -29.400, GOLD[3]], [4, 3, -28.800, '#1c1c62'], [3, 2.200, -28.300, '#3450c0'], [1.700, 1.300, -28, '#7ce0f0']]) p.fill(oval(0, y, rx, ry), c);
      p.line('M-3 -32 C-2 -34 0 -34.500 1.500 -34', GOLD[4], 0.7); p.fill(dot(-0.8, -29, 0.5), '#ffffff');
    });
    neckTo(p, [-10, -39], [-28, -50], [-15 - r * 23 + b * 9, -62 + r * 15], 15, [5.5, 4, 4], ROSE, -r * 0.2 + b * 0.12 + (m.out ? -0.25 : 0), () => {
      for (const x of [-1, 10]) p.cel(`M${x - 5.500} -28 C${x - 4} -23 ${x - 2.500} -20 ${x - 0.3} -17 C${x + 2} -20 ${x + 4.500} -23 ${x + 5.500} -28 Z`, ROSE, { sh: `M${x} -30 H${x + 6} V-16 H${x - 0.5} Z`, inside: () => plumes(p, [[x - 2, -25, 0.65], [x + 2.300, -24.500, 0.65]], ROSE, { bare: true }) });
      p.cel('M-17 -36 C-18 -49 -3 -53 9 -47 C20 -42 26 -34 28 -27 L23 -26.500 L20 -24 L16 -25 L12 -22 L8 -24 L4 -21.500 L0 -23.500 L-4 -22.500 L-7 -25 L-11 -25.500 C-15 -28 -17 -32 -17 -36 Z', ROSE, {
        sh: 'M-18 -32 C-4 -26 14 -27 30 -32 V-18 H-18 Z', hi: 'M-6 -46 C-1 -49 5 -47 9 -45 L3 -45 L-3 -43 Z',
        inside() { plumes(p, spread(-14, 25, -38, -25, 5.600, 4, 0.95, (x) => -0.2 - x * 0.012), ROSE); },
      });
    }, () => {
      p.at(3, -10, 0.12, () => { quill(p, 9, -5, 23, 4, 1.100, PETAL); quill(p, 9, -6, 27, 5, 0.560, BONE); }); // the hat stands behind the head
      head(p, m, { cols: ROSE, crown: ROSE, long: 0.84, look: { iris: ['#5a1e96', '#a858e4', '#f0c0ff'], inner: -0.2, outer: -0.35, size: 0.78, lid: ['', '', '#a85cc8', '#e0a4f0', ''] } });
      p.fill('M-13 -7.500 C-6 -11 10 -11 15 -6 C10 -7.500 -5 -7.500 -13 -7.500 Z', 'rgba(60,14,60,.5)'); // the shadow of the brim
      p.cel('M-16 -9 C-8 -15 14 -15 21 -7 C12 -9.800 -4 -9.800 -16 -9 Z', COAT, { sh: 'M-16 -9 L22 -9 V-6 H-16 Z M8 -14 L22 -9 V-6 H6 Z', inside() { p.line('M-13 -9.900 C-4 -13.500 10 -13.500 18 -8.500', COAT[4], 0.6); stitches(p, -9, -10.300, 14, -10.600, 7, COAT[0], 1.500); } });
      p.cel('M-8 -11 C-8.500 -18 -6.500 -21.500 -2 -22.500 C1 -21 4 -21 7 -22.300 C12 -20.500 14 -16 14 -10 C8 -12 0 -12 -8 -11 Z', COAT, { sh: 'M5 -23 H16 V-9 H4 Z', deep: 'M10 -22 H16 V-9 H10 Z', hi: 'M-6 -16.500 C-5.500 -19.500 -4 -21 -2 -21.300 L-3.500 -17 Z', inside() {
        groove(p, [2, -22, 3, -20, 2.500, -17, 0.8], COAT[0], COAT[4]);
        p.fill('M-10 -14.500 C0 -17 8 -16 16 -13 V-9.500 C8 -13 0 -13 -10 -11 Z', GOLD[1]); p.fill('M-10 -14.500 C0 -17 8 -16 16 -13 V-10.800 C8 -14 0 -14 -10 -12 Z', GOLD[3]); p.line('M-9 -13.800 C0 -16.200 8 -15.300 15 -12.500', GOLD[4], 0.5);
      } });
      p.cel('M9 -16.500 L12.500 -13 L9 -9 L5.800 -13 Z', ['#1a1638', '#1f64a4', '#3696d6', '#7cd8f6', '#ffffff'], { w: 0.8, sh: 'M9 -17 L13 -13 L9 -8 Z', hi: 'M7.200 -13.200 L8.800 -15.200 L8.800 -13 Z' });
      if (!m.out) { p.line('M-9.300 -4.200 L-12.300 -6.500 M-9.600 -2.300 L-13 -3.500 M7.800 -4 L11.300 -6.300 M8.200 -2 L12 -3.200', ROSE[0], 1.100); p.fill(oval(6.300, 4.600, 2.400, 1.200), 'rgba(255,120,170,.55)'); }
    }, ROSE[1]);
    for (const k of [0, 1]) for (let i = 0; i < 6 - k; i++) { // two rows of pearls
      const x = -18 + k * 1.500 + i * 3.200, y = -40.500 + k * 3.600 - Math.abs(i - 2.500 + k * 0.5) * 1.100, s = 1.900;
      p.fill(dot(x, y, s + 0.7), ROSE[0]); p.fill(dot(x, y, s), BONE[2]); p.fill(dot(x - 0.3, y - 0.3, s * 0.72), '#fffaf0'); p.fill(dot(x - 0.6, y - 0.6, s * 0.3), '#ffffff'); p.line(`M${x + 0.3} ${y + s * 0.75} q.8 -.2 1 -1`, '#f0a8c4', 0.5);
    }
    wing(p, -r * 0.9 - b * 0.25 + m.sq * 0.03, ROSE, -5, -45, ['#4e1240', '#7c2058', '#b83c80', '#e86ca4', '#ffc0d8']);
   
  }));
}
