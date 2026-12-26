// Two bosses of the Sunken Meadow with fine detail: the Grey Fisher and the Storm Heron. Their parts are those of the herons: fine-meadow-herons.js.
import { BONE, GOLD, WOOD, oval, press } from './beast-kit.js';
import { dot, grooves, shine } from './fine.js';
import { spread } from './fine-parts.js';
import { plumes, quill } from './fine-meadow-parts.js';
import { both, DOWN, head, neckTo, stilt } from './fine-meadow-herons.js';

const ASHEN = ['#20222e', '#444a5a', '#707a88', '#a9b4bc', '#e6eeee'];
const STORM = ['#141040', '#2a287c', '#464ac0', '#7a8cf6', '#d4e0ff'];
const CLOUD = ['#2a3252', '#5a6a90', '#8ea2c2', '#cad8e8', '#ffffff'];
const STRAW = ['#4e3216', '#8c6426', '#c4963c', '#f0cc68', '#fff2b4'];
const SPARK = ['#7a4a10', '#e0a020', '#ffd83c', '#fff27a', '#ffffff'];

// ---------- The Grey Fisher ----------
// Blades of reed in a row, tied together: a cape. at: [x, y, long, turn].
const thatch = (p, at) => { for (const [x, y, l, a] of at) p.at(x, y, a, () => p.cel(`M-2.800 -2 C-3.400 ${l * 0.4} -2.600 ${l * 0.75} -.5 ${l} C2.200 ${l * 0.75} 3.300 ${l * 0.4} 2.800 -2 Z`, STRAW, { w: 0.75, sh: `M.5 -3 L-.3 ${l + 1} H4 V-3 Z`, inside: () => p.line(`M-1.300 0 L-1.100 ${l * 0.7} M.4 1 L0 ${l * 0.8} M1.700 0 L1.300 ${l * 0.6}`, STRAW[1], 0.45) })); };
const ROD = 'M4 8 C-8 -16 -36 -40 -78 -46';
export function greyFisher(p, m) { // has stood in the same place for a hundred years
  const [r, b] = both(m);
  stilt(p, 13, -24, 3); stilt(p, -2, -24, 3);
  const turn = -r * 0.62 + b * 0.1, tip = [20 - 78 * Math.cos(turn) + 46 * Math.sin(turn), -28 - 78 * Math.sin(turn) - 46 * Math.cos(turn)];
  p.at(20, -28, turn, () => { // the rod is behind him, and the line falls in front of the beak
    p.line(ROD, WOOD[0], 4.400); p.line(ROD, WOOD[2], 2.300); p.at(-0.3, -0.5, 0, () => p.line(ROD, WOOD[4], 0.7));
    for (const [x, y, a] of [[-12, -13.500, 0.72], [-24, -23.500, 0.58], [-37, -32, 0.44], [-50, -38.500, 0.3], [-62, -42.800, 0.2]]) p.at(x, y, a, () => { p.line('M0 -2 V2', WOOD[0], 1.500); p.line('M1.300 -1.700 V1.700', WOOD[4], 0.5); }); // the joints of the cane
    p.line(dot(-78, -45, 1.600), GOLD[0], 1.600); p.line(dot(-78, -45, 1.600), GOLD[3], 0.7);
  });
  const drop = Math.min(-7, tip[1] + 34), x = tip[0];
  p.line(`M${x} ${tip[1] + 1.500} V${drop - 11}`, '#eef6f0', 0.9);
  shine(p, x, drop, 17, '232,240,120', 0.6); // a little lantern is his bait
  p.line(`M${x - 3} ${drop - 8} C${x - 3} ${drop - 12.500} ${x + 3} ${drop - 12.500} ${x + 3} ${drop - 8}`, GOLD[0], 1.600);
  p.cel(`M${x} ${drop - 9} L${x + 5} ${drop - 4} V${drop + 3} L${x} ${drop + 7} L${x - 5} ${drop + 3} V${drop - 4} Z`, GOLD, { w: 1, sh: `M${x + 1} ${drop - 10} H${x + 6} V${drop + 8} H${x} Z`, inside() {
    p.fill(`M${x - 3.200} ${drop - 3.500} H${x + 3.200} V${drop + 2.500} H${x - 3.200} Z`, GOLD[0]); p.fill(`M${x - 2.700} ${drop - 3} H${x + 2.700} V${drop + 2} H${x - 2.700} Z`, '#d8f47c'); p.fill(oval(x, drop - 0.3, 1.600, 2), '#ffffff'); p.line(`M${x} ${drop - 3.500} V${drop + 2.500}`, GOLD[1], 0.7); p.line(`M${x - 4} ${drop - 3.500} L${x - 0.5} ${drop - 7.300}`, GOLD[4], 0.7);
  } });
  press(p, { ...m, lean: m.lean * 0.5 }, () => {
    neckTo(p, [-11, -36], [-26, -40], [-19 - r * 15, -51 + r * 11], 11, [7, 6, 6], ASHEN, -r * 0.12 + b * 0.08 + (m.out ? -0.2 : 0), () => {
      p.cel('M-20 -30 C-22 -46 -8 -56 8 -53 C26 -49 36 -34 40 -16 C30 -20 14 -17 2 -18 L0 -16 L-3 -18.500 L-6 -17.500 L-8.500 -20.500 L-12 -20 L-14 -23.500 L-17.500 -24.500 Z', ASHEN, {
        sh: 'M-22 -28 C-4 -20 16 -22 42 -20 V-10 H-22 Z',
        inside() { plumes(p, spread(-6, 12, -40, -20, 5.600, 4, 0.95, () => -0.3), ASHEN); p.fill('M-24 -36 C-12 -32 -7 -26 -6 -14 H-26 Z', DOWN[2]); plumes(p, spread(-20, -7, -34, -21, 5, 4, 1, () => -0.1), DOWN); for (const [a, c] of [[-16, -30], [-12, -26.500], [-13.500, -33], [-9.500, -22.500]]) p.fill(oval(a, c, 0.7, 1.700), ASHEN[1]); },
      });
    }, () => {
      for (const [a, c, k] of [[-5.500, 7, 0.25], [-2.500, 8, 0.08], [0.500, 8, -0.05]]) quill(p, a, c - 3, 11, 1.500, Math.PI + k, DOWN); // an old, thin beard
      head(p, m, { cols: ASHEN, crown: ASHEN, face: ['#3a4058', '#8890a4', '#c0c8d0', '#eceee8', '#ffffff'], long: 1, look: { iris: ['#8a6a14', '#d8b83c', '#fff6b0'], inner: 0.12, outer: -0.3, size: 0.66, pupil: 'round' } });
      if (!m.out) for (const [x1, y1, w, a] of [[-3.200, -3.300, 8.500, -1.340], [0.3, -3.300, 11, 1.260]]) quill(p, x1, y1, w, 1.900, a, DOWN); // eyebrows like feathers
      p.fill('M-13 -8 C-4 -11 8 -11 14 -5 L12 -3 C4 -8 -4 -8 -11 -5 Z', 'rgba(28,24,48,.4)'); // the shadow of the hat
      p.cel('M-19 -7 C-8 -15 -2 -21 3 -28 C8 -21 16 -13 25 -5 L22 -5.200 L20 -6.800 L17 -6.200 L14 -8 L10 -7.700 L6 -9.200 L2 -8.700 L-2 -9.300 L-6 -8.400 L-10 -8.700 L-13 -7.300 L-16 -7.700 Z', STRAW, {
        sh: 'M4 -29 C8 -20 12 -14 14 -4 H28 V-29 Z', deep: 'M13 -20 L28 -4 H20 L10 -16 Z', hi: 'M-9 -11.800 C-4 -15.300 0 -19.300 2 -23.500 L1 -17 L-3 -13 Z',
        inside() {
          const rays = []; for (let k = 0; k < 13; k++) rays.push([3 + (k - 6) * 0.25, -25.500, 3 + (k - 6) * 1.300, -17, 3 + (k - 6) * 3.600, -6 + Math.abs(k - 6) * 0.2, 0.55]);
          grooves(p, rays, STRAW[1], STRAW[4]);
          for (const [y, w] of [[-20.500, 5.500], [-15.500, 10.500], [-11, 16.500]]) p.line(`M${3 - w} ${y + 1.500} Q3 ${y - 1.800} ${3 + w} ${y + 1.500}`, STRAW[0], 0.8);
        },
      });
      p.cel('M0 -25.500 C1 -28.500 2 -30 3 -31 C4 -30 5.300 -28.500 6.500 -25 C4.500 -23.800 2 -23.800 0 -25.500 Z', WOOD, { w: 0.8, sh: 'M3.500 -31 H7 V-23 H3 Z' });
    });
    // His cape: two layers of reeds, and a cord that holds it.
    p.cel('M-15 -44 C-6 -56 14 -58 24 -49 C36 -38 44 -24 46 -10 L42 -13 L38 -13 L28 -14 L20 -14 L10 -16 L2 -18 C-1 -28 -8 -36 -15 -44 Z', STRAW, { sh: 'M12 -58 C28 -44 32 -26 30 -6 H50 V-58 Z', deep: 'M-4 -24 L48 -20 V-6 H-2 Z' });
    thatch(p, [[37, -30, 23, -0.38], [32, -31, 23, -0.27], [26, -31, 23, -0.16], [20, -31, 22, -0.06], [14, -32, 21, 0.03], [8, -33, 19, 0.1], [2, -35, 18, 0.12]]);
    // The wing that holds the rod. It comes out from under the upper reeds.
    const hx = 20 + 3 * Math.cos(turn) - 6 * Math.sin(turn), hy = -28 + 3 * Math.sin(turn) + 6 * Math.cos(turn);
    p.at(20, -28, turn, () => { p.line('M2 5 L9.500 18', WOOD[0], 5); p.line('M2 5 L9.500 18', WOOD[2], 2.900); p.line('M5 8 L7.800 13 M4.200 9.500 L6.500 13.500', BONE[3], 0.9); p.line('M1.500 5.500 L8.500 17.800', WOOD[4], 0.6); });
    p.at(25, -44, Math.atan2(25 - hx, hy + 44), () => {
      p.cel('M-8 0 C-10 8 -9 15 -5 20 C-1 23.500 5 22 8 15 C10 8 9.500 3 8 -1 Z', ASHEN, { sh: 'M1 -2 C5 8 4 16 -2 24 H12 V-2 Z M-10 17 L10 12 V25 H-10 Z', inside: () => plumes(p, spread(-7, 8, 2, 18, 4.900, 3.800, 0.95, (a) => a * -0.02), ASHEN) });
      for (const [a, l, k] of [[4.500, 9, 1.900], [1.500, 10, 1.700], [-1.500, 9, 1.450]]) quill(p, 5, 18 + a * 0.6, l + 2, 2, -k, ASHEN); // its feathers close around the wood
    });
    thatch(p, [[29, -44, 12, -0.7], [24, -47, 12, -0.4], [19, -49, 14, -0.2], [13, -50, 21, -0.12], [7, -50, 20, 0.05], [1, -49.500, 17, 0.18], [-5, -48, 13, 0.25], [-10, -46, 8, 0.2]]);
    p.cel('M-15 -44 C-6 -56 14 -58 25 -48 L23 -44 C14 -52 -2 -51 -12 -41 Z', STRAW, { w: 0.9, sh: 'M8 -57 L28 -48 V-40 H8 Z', inside() { const d = []; for (let k = 0; k < 11; k++) d.push([-13 + k * 3.500, -46 - Math.sin(k / 10 * 3) * 9, -12 + k * 3.400, -44 - Math.sin(k / 10 * 3) * 8, -11 + k * 3.300, -41 - Math.sin(k / 10 * 3) * 8, 0.6]); grooves(p, d, STRAW[1], STRAW[4]); } });
    p.at(-13.500, -43, 0.3, () => { p.cel('M-1 1 L-4 9 L-1.500 8.300 L-.5 10 L1.500 1 Z', WOOD, { w: 0.7 }); p.cel(oval(0, 0, 2.400, 2.200), WOOD, { w: 0.8, sh: 'M.5 -3 H4 V3 H0 Z' }); });
  });
}

// ---------- The Storm Heron ----------
const bolt = (p, d) => { p.line(d, 'rgba(255,216,60,.22)', 4.500); p.line(d, SPARK[1], 2); p.line(d, SPARK[3], 1); };
const stormWing = (p, x, y, turn, flip) => p.at(x, y, turn, () => { // long feathers that end like lightning
  for (const [l, w, a] of [[43, 4.600, 1.760], [49, 5, 1.560], [53, 5.200, 1.360], [53, 5.200, 1.160], [50, 5, 0.960], [44, 4.600, 0.760]]) quill(p, 3, 3, l, w, a, STORM, (len, wide) => p.fill(`M${-wide * 1.200} ${-len * 0.74} L0 ${-len * 0.68} L${wide * 1.200} ${-len * 0.76} V${-len - 1} H${-wide * 1.200} Z`, 'rgba(24,20,92,.5)'));
  p.cel('M-3 8 C1 -4 12 -13 21 -24 L23 -18 L27.500 -19 L27 -13 L31.500 -12 L29.500 -7 L33 -4 L29 -1 L31 3.500 L26 5 C18 12 6 15 -3 8 Z', STORM, {
    sh: 'M-4 8 C10 7 22 2 34 -6 V14 H-4 Z', hi: 'M4 -3 C9 -9 15 -14 20 -20.500 L20.500 -16 C16 -10 11 -5 6 -1 Z',
    inside() { plumes(p, spread(4, 30, -16, 8, 5.600, 4.600, 1, () => -1.900).filter(([a, c]) => a - c * 0.6 > 3), STORM); },
  });
  bolt(p, 'M30 -26 L28.500 -19 L33 -20 L28 -11 M46 -10 L40 -7.500 L43 -4.500 L35 0');
}, flip, 1);
export function stormHeron(p, m) { // stands on its own thunder
  const [r, b] = both(m);
  const lift = 0.05 + b * 0.4 - r * 0.45 + m.sq * 0.03;
  stormWing(p, 9, -44, -lift, 1); stormWing(p, -5, -44, lift, -1);
  shine(p, 0, -22, 24, '255,232,130', 0.45);
  stilt(p, 7, -30, 2.6); stilt(p, -3, -30, 2.6);
  for (const [l, a] of [[25, 2.150], [27, 2.350], [24, 2.580]]) quill(p, 13, -31, l, 4, a, STORM);
  press(p, { ...m, lean: m.lean * 0.6 }, () => {
    neckTo(p, [-3, -46], [-22, -54], [-9 - r * 20 + b * 6, -66 + r * 13], 13.5, [7, 5, 5], DOWN, -r * 0.2 + b * 0.12 + (m.out ? -0.25 : 0), () => {
      p.cel('M-14 -34 C-17 -49 -4 -56 7 -53 C19 -50 23 -38 18 -29 L14.500 -28 L12.500 -24 L8.500 -25.500 L5 -21.500 L1.500 -24 L-2 -21.500 L-5 -25 L-9 -24.500 L-10.500 -28.500 Z', STORM, {
        sh: 'M6 -55 C16 -44 14 -30 4 -22 H26 V-55 Z', deep: 'M14 -52 C21 -42 19 -30 12 -22 H26 V-52 Z',
        inside() {
          plumes(p, spread(2, 20, -48, -26, 5.400, 4, 0.95, (x) => -0.1 - x * 0.012), STORM);
          p.fill('M-18 -46 C-6 -44 3 -34 1 -18 H-18 Z', DOWN[2]); plumes(p, spread(-14, 0, -42, -25, 4.800, 3.800, 0.95, () => -0.05), DOWN);
        },
      });
    }, () => {
      shine(p, 14, -14, 18, '255,226,90', 0.45);
      p.cel('M0 -9 L9 -25 L10 -16 L22 -25 L17 -13 L31 -13 L18 -5 L24 0 L8 1 Z', SPARK, { sh: 'M4 -6 L32 -14 V2 H6 Z', hi: 'M4 -10 L8 -18 L8 -10 Z', inside() { grooves(p, [[3, -7, 7, -13, 9, -22, 0.6], [6, -6, 13, -13, 20, -23, 0.7], [8, -4, 17, -8, 29, -12.500, 0.7], [8, -2, 14, -3, 22, -0.500, 0.5]], SPARK[1], '#ffffff'); } }); // a crest of lightning
      head(p, m, { cols: STORM, crown: STORM, brow: ['#0c0a30', '#17144c', '#24216c', '#3a38a0', '#8c98f8'], long: 0.92, look: { white: '#fff8d0', iris: ['#c07c10', '#ffc830', '#fffcc0'], inner: -0.05, outer: -0.8, size: 0.72, pupil: 'slit' } });
    }, STORM[2], [0.46, 0.33, 0.2]);
  });
  p.cel('M-38 0 C-47 -3 -44 -13 -35 -12 C-33 -21 -19 -22 -16 -14 C-10 -22 6 -22 9 -13 C15 -21 29 -19 30 -11 C41 -14 47 -3 37 0 C14 4 -15 4 -38 0 Z', CLOUD, {
    sh: 'M-46 -4 C-30 -8 -20 -5 -10 -8 C2 -4 14 -9 26 -6 C34 -9 40 -8 46 -8 V5 H-46 Z', deep: 'M-44 -1 C-20 -4 20 -3 46 -4 V5 H-44 Z', hi: 'M-31 -13.500 C-28 -17.500 -23 -17.500 -20 -14.500 L-26 -12 Z M-8 -14.500 C-4 -18.500 2 -17.500 5 -14.500 L-2 -12 Z',
    inside() {
      p.line('M-37 -4 C-41 -5 -40 -10 -36 -9 C-33 -8.500 -34 -5.500 -36 -6 M-26 -8 C-22 -13 -15 -11 -16 -6 C-17 -3 -21 -4 -20 -6.500 M-3 -7 C-1 -13 8 -13 8 -7 C8 -3.500 3 -3.500 3.500 -6.500 M20 -8 C23 -13 30 -11 29 -6.500 C28 -4 24.500 -5 25.500 -7 M35 -4 C38 -7 41 -4 39 -2', CLOUD[1], 0.9);
      p.line('M-36.500 -4.800 C-40 -6 -39 -9 -36.500 -8.200 M-25 -8.300 C-21.500 -12 -16.500 -10.500 -17 -6.500 M-2 -7.500 C0 -12 7 -12 7 -7.500', CLOUD[4], 0.6);
    },
  });
  for (const d of ['M-22 -9 L-29 -1 H-24 L-28 4 L-15 -4 H-20 L-15 -10 Z', 'M20 -10 L14 -3 H18 L15 2 L27 -5 H22 L27 -11 Z']) p.cel(d, SPARK, { w: 1, sh: 'M-22 -3 L-14 -8 V5 H-30 Z M20 -4 L28 -9 V5 H13 Z' });
  p.line('M-22.500 -7 L-26 -2.500 M19.500 -8 L16.500 -4.500', '#ffffff', 0.7);
}
