// Every character is drawn here: small but powerful. Our own art, drawn in code, no image files.
// All sprites have their feet at (0, 0). Heroes face right, monsters face left.
//
// How it works: heroes, helpers and monsters are drawn by hand (see hand/): every pose is one finished picture.
// Only the Drowned Bell is still a paper puppet: each part is painted once on a small canvas of its own.
// A frame then only moves those pictures, so it draws fast.
import { blob, burst, dart, poly } from './hand/brushes.js';
import { drawSpark, paintChestBox, paintChestLid } from './hand/props.js';
import { lifeOf, liven } from './hand/life.js';
import { BEASTS, BEAST_POSES, beastPoseAt, isBeast, paintBeast } from './hand/beasts.js';
import { HELPER_POSES, helperPoseAt, HELPERS, paintHelper } from './hand/helpers.js';
import { paintPose, paintTrail, POSES, poseAt, SETS, TRAILS, trailAt } from './hand/poses.js';

// ---------- Colours ----------
const CREAM = '#fff6e0';
const OUTLINE = '#15141f';
const GLOW = { amber: '255,184,72', violet: '176,120,255', cyan: '84,228,240', ember: '255,120,50', ice: '120,200,255', venom: '150,235,70' };

const channel = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
export const mix = (a, b, t) => `#${[0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
const shadeOf = (c) => mix(c, '#1c1040', 0.42); // shadows lean to violet, like the night
const lightOf = (c) => mix(c, '#fff0c4', 0.42); // light leans to lantern yellow
const lineOf = (c) => mix(c, '#150d24', 0.76); // outlines are a dark version of the colour, not black

// The same number in always gives the same "random" number out.
const pick = (n) => { const v = Math.sin(n * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };

// ---------- Painting a part ----------
// way: the side the light comes from. 1 for heroes (they face right), -1 for monsters.
function brush(ctx, way) {
  ctx.lineJoin = ctx.lineCap = 'round';
  const shape = (d) => (typeof d === 'string' ? new Path2D(d) : d);
  // Colours the strip inside the shape that is left bare when the shape is moved by (dx, dy).
  function strip(p, dx, dy, color, alpha = 1) {
    const rest = new Path2D();
    rest.rect(-300, -300, 600, 600);
    rest.addPath(p, new DOMMatrix([1, 0, 0, 1, dx * way, dy]));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fill(rest, 'evenodd');
    ctx.globalAlpha = 1;
  }
  const b = {
    ctx,
    fill(d, color, alpha = 1) { ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.fill(shape(d)); ctx.globalAlpha = 1; },
    line(d, color, width = 1, alpha = 1) { ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(shape(d)); ctx.globalAlpha = 1; },
    oval(x, y, rx, ry, color, alpha = 1, turn = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, turn, 0, 7); b.fill(p, color, alpha); },
    // Down from one colour to another.
    fade(y1, y2, ...colors) {
      const g = ctx.createLinearGradient(0, y1, 0, y2);
      colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
      return g;
    },
    shine(x, y, r, rgb, strength = 0.8) { glow(ctx, x, y, r, strength, rgb); },
    // The heart of the look: base colour, a hard shadow low at the back, light high in front,
    // a thin lantern-lit rim at the back, then a dark outline. inside() adds details that stay within the shape.
    solid(d, color, { sh = 3, li = 1.1, rim = 1, rimColor = '#ffd27a', lw = 1.3, shade = shadeOf(color), light = lightOf(color), line = lineOf(color), paint, inside } = {}) {
      const p = shape(d);
      ctx.save();
      ctx.clip(p);
      b.fill(p, paint ?? color);
      if (sh) strip(p, sh, -sh * 0.9, shade);
      if (li) strip(p, -li, li * 1.1, light);
      inside?.();
      if (rim) strip(p, rim, rim * 0.55, rimColor, 0.3); // quiet: a bright edge on every part looks like a sticker
      ctx.restore();
      if (lw) b.line(p, line, way < 0 ? lw * 1.15 : lw);
    },
    // Lets what is painted so far fade away around the place where a limb grows out of the body. The body behind it shows through,
    // so there is no line at the joint. The body has to be another part, and the joint has to lie well inside it.
    melt(x, y, gone, whole) {
      const g = ctx.createRadialGradient(x, y, gone, x, y, whole);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = g; ctx.fillRect(x - whole, y - whole, whole * 2, whole * 2); ctx.restore();
    },
    clip(d, draw) { ctx.save(); ctx.clip(shape(d)); draw(); ctx.restore(); },
    at(x, y, turn, draw) { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); draw(); ctx.restore(); },
  };
  return b;
}

// ---------- Keeping painted parts ----------
const parts = {}; // name: { paint, way, room }. room: how far it may reach to the sides (110 if not given)
function addPart(name, part) {
  if (name in parts) throw new Error(`Two parts are called ${name}`);
  parts[name] = part;
}
const boxes = {}; // name: the space the part needs
const pictures = new Map(); // name and sharpness: the finished picture

const lights = new Map(); // colour: the picture of a soft light

const blank = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// When the graphics card resets (sleep, driver update), the browser empties every canvas and later says "restored".
// Then all kept pictures are thrown away, and painted again when they are next needed.
export function forgetPictures() {
  pictures.clear();
  lights.clear();
  for (const name in boxes) delete boxes[name];
}
// Every boss needs large pictures of its own. When they need too much memory, all go, so a phone never runs out of it. Called between two stages.
const MOST_DOTS = 14e6; // every dot needs 4 bytes, so about 56 MB
export function tidyPictures() {
  const old = [...pictures.values()];
  if (old.reduce((sum, { width, height }) => sum + width * height, 0) <= MOST_DOTS) return;
  pictures.clear();
  for (const canvas of old) canvas.width = canvas.height = 0; // some phones only give the memory back this way
}
// Pictures that were already thrown away have no say any more, so one reset means painting everything only once.
function keep(map, key, canvas) {
  map.set(key, canvas);
  canvas.addEventListener('contextrestored', () => { if (map.get(key) === canvas) forgetPictures(); });
}

// Paints the part small and looks which pixels were used.
function measure(name) {
  const half = parts[name].room ?? 110;
  const canvas = blank(half, half * 1.5);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(0.5, 0, 0, 0.5, half / 2, half);
  parts[name].paint(brush(ctx, parts[name].way));
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let [l, t, r, b] = [width, height, 0, 0];
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 3) continue;
    const x = ((i - 3) / 4) % width;
    const y = Math.floor((i - 3) / 4 / width);
    l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
  }
  return { x: l * 2 - half - 3, y: t * 2 - half * 2 - 3, w: (r - l) * 2 + 8, h: (b - t) * 2 + 8 };
}

// The outline of a part: its shape in one dark colour, a little bigger all around. Soft lights do not count as shape.
const RIM = 1.05;
function outline(name, sharp) {
  const key = `${name} ${sharp} outline`;
  const made = pictures.get(key);
  if (made) return made;
  const box = (boxes[name] ??= measure(name));
  const [w, h] = [Math.ceil(box.w * sharp), Math.ceil(box.h * sharp)];
  const shape = blank(w, h);
  const s = shape.getContext('2d');
  s.setTransform(sharp, 0, 0, sharp, -box.x * sharp, -box.y * sharp);
  parts[name].paint({ ...brush(s, parts[name].way), shine() {} });
  const canvas = blank(w, h);
  const ctx = canvas.getContext('2d');
  for (let i = 0; i < 12; i++) ctx.drawImage(shape, Math.cos(i * Math.PI / 6) * RIM * sharp, Math.sin(i * Math.PI / 6) * RIM * sharp);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(0, 0, w, h);
  shape.width = shape.height = 0;
  keep(pictures, key, canvas);
  return canvas;
}

function picture(name, sharp, white) {
  const key = `${name} ${sharp}${white ? ' white' : ''}`;
  const made = pictures.get(key);
  if (made) return made;
  const box = (boxes[name] ??= measure(name));
  const canvas = blank(Math.ceil(box.w * sharp), Math.ceil(box.h * sharp));
  const ctx = canvas.getContext('2d');
  if (white) {
    ctx.drawImage(picture(name, sharp), 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = CREAM;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    ctx.setTransform(sharp, 0, 0, sharp, -box.x * sharp, -box.y * sharp);
    parts[name].paint(brush(ctx, parts[name].way));
  }
  keep(pictures, key, canvas);
  return canvas;
}

// Pictures have more dots than the screen needs, so turning them keeps them sharp. The steps are coarse,
// so a small stretch in a pose does not mean painting everything again.
function sharpness(ctx) {
  const m = ctx.getTransform();
  const scale = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d), 0.6);
  const step = 2 ** (Math.ceil(Math.log2(scale / 1.12) * 2) / 2);
  return Math.min(step * 1.7, Math.max(step * 1.2, 4));
}

// One character for one frame. put() draws a part, at() moves and turns whatever is drawn inside it.
function puppet(ctx, flash = 0, sharp = sharpness(ctx)) {
  return {
    sharp,
    put(name) {
      const art = picture(name, sharp);
      const { x, y } = boxes[name];
      ctx.drawImage(art, x, y, art.width / sharp, art.height / sharp);
      if (flash <= 0.02) return;
      const before = ctx.globalAlpha;
      ctx.globalAlpha = before * Math.min(1, flash);
      ctx.drawImage(picture(name, sharp, true), x, y, art.width / sharp, art.height / sharp);
      ctx.globalAlpha = before;
    },
    at(x, y, turn, draw, sx = 1, sy = 1, lean = 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      if (lean) ctx.transform(1, 0, lean, 1, 0, 0);
      ctx.scale(sx, sy);
      draw();
      ctx.restore();
    },
  };
}

// Draws a character as one solid body and not as a pile of cut-outs: first the outlines of all parts, then all parts on top.
// So the strong line only goes around the whole character. draw(brush, ctx) is called twice and has to do the same both times.
const nothing = new Proxy(() => nothing, { get: (_, name) => (name === Symbol.toPrimitive ? () => 1 : nothing), set: () => true });
let layer = null; // one canvas for everybody who is see-through
function whole(ctx, flash, draw) {
  if (ctx.globalAlpha < 0.99) { // painted solid on a canvas of its own first, so the outline does not show through
    const { width, height } = ctx.canvas;
    layer ??= blank(width, height);
    if (layer.width !== width || layer.height !== height) Object.assign(layer, { width, height });
    const own = layer.getContext('2d');
    own.setTransform(1, 0, 0, 1, 0, 0);
    own.clearRect(0, 0, width, height);
    own.setTransform(ctx.getTransform());
    own.globalAlpha = 1;
    whole(own, flash, draw);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
    return;
  }
  const { sharp: full, at } = puppet(ctx);
  const sharp = full > 3 ? full / 2 : full;
  const line = (name) => {
    if (/flame/.test(name)) return;
    const art = outline(name, sharp);
    ctx.drawImage(art, boxes[name].x, boxes[name].y, art.width / sharp, art.height / sharp);
  };
  draw({ put: line, at }, nothing);
  draw(puppet(ctx, flash), ctx);
}

// A soft light. The picture of each colour is made once and stretched.
export function glow(ctx, x, y, r, strength = 0.5, rgb = '242,184,75') {
  let light = lights.get(rgb);
  if (!light) {
    light = blank(128, 128);
    const c = light.getContext('2d');
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${rgb},1)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    keep(lights, rgb, light);
  }
  const before = ctx.globalAlpha;
  ctx.globalAlpha = before * Math.max(0, Math.min(1, strength));
  ctx.drawImage(light, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = before;
}

const beast = (name, paint) => { addPart(name, { paint: (b) => paint(soft(b)), way: -1 }); };

// ---------- The look of everybody ----------
// Cute at first sight, cool when you look closer: thin dark lines, worn material, and soft light from the front above.
const INK = '#141a26';
// The space a shape takes up, read from its path. Close enough to lay the light over it.
function spaceOf(d) {
  if (typeof d !== 'string') return [-10, -34, 20, -18];
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  const see = (x, y) => { if (x !== null) { box[0] = Math.min(box[0], x); box[2] = Math.max(box[2], x); } if (y !== null) { box[1] = Math.min(box[1], y); box[3] = Math.max(box[3], y); } };
  for (const [, kind, rest] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
    const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (kind === 'H') see(n[0], null);
    else if (kind === 'V') see(null, n[0]);
    else if ('MLQ'.includes(kind)) for (let i = 0; i + 1 < n.length; i += 2) see(n[i], n[i + 1]);
  }
  return box;
}
// deep: how dark the back gets, glint: how bright the front gets.
// The light comes from the left, where the heroes are.
const soft = (b) => ({
  ...b,
  solid(d, color, o = {}) {
    const { deep = 0.42, glint = 0.28, vol, inside, sh = 3, li = 1.1, rim = 1, lw = 1.3 } = o;
    const [x1, y1, x2, y2] = spaceOf(d);
    b.solid(d, color, {
      ...o, sh: sh * 0.38, li: li && 0.5, rim: rim && 0.6, rimColor: o.rimColor ?? '#e0b880', lw: lw && Math.min(0.62, lw * 0.5), line: mix(color, INK, 0.72), // thin and coloured: the strong line goes around the whole character
      inside() {
        const g = b.ctx.createLinearGradient(...(vol ?? [x1 + (x2 - x1) * 0.12, y1, x2 - (x2 - x1) * 0.2, y2]));
        g.addColorStop(0, `rgba(255,250,235,${glint})`); g.addColorStop(0.42, 'rgba(120,130,150,0)'); g.addColorStop(1, `rgba(14,10,34,${deep})`);
        b.ctx.fillStyle = g; b.ctx.fillRect(-300, -300, 600, 600);
        inside?.();
      },
    });
  },
});

// ---------- Moving the heroes ----------
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const between = (a, b, t) => a + (b - a) * t;

// The heroes drawn by hand: every drawing of a hero is one finished picture. They do not turn, so they need fewer dots.
const HAND_SIZE = 0.8; // their size next to the others
for (const [look, heroes] of Object.entries(SETS)) for (const cls of Object.keys(heroes)) for (const pose of POSES) {
  addPart(`${cls} ${look} ${pose}`, { paint: (b) => paintPose(b.ctx, cls, look, pose), way: 1, room: 130 });
}
for (const cls of Object.keys(TRAILS)) for (const part of [1, 2]) addPart(`${cls} trail ${part}`, { paint: (b) => paintTrail(b.ctx, cls, part), way: 1 });
function handHero(ctx, cls, look, pose, flash, trail = 0, sharp = sharpness(ctx)) {
  ctx.save();
  ctx.scale(HAND_SIZE, HAND_SIZE);
  const k = puppet(ctx, flash, sharp * 0.6);
  k.put(`${cls} ${look} ${pose}`);
  if (trail) puppet(ctx, 0, k.sharp).put(`${cls} trail ${trail}`);
  ctx.restore();
}

// swing (normal attack) and cast (skill): 1 just started, 0 finished. look: what they wear, from looks.js.
// calm: for people who asked for less motion.
export function drawHero(ctx, cls, { time = 0, walking = false, swing = 0, cast = 0, flash = 0, look = 'simple', calm = false }) {
  const sharp = sharpness(ctx); // before it is stretched, or one picture would be painted in several sizes
  ctx.save();
  liven(ctx, lifeOf({ time, swing, flash, walking, calm }), 1);
  handHero(ctx, cls, look, poseAt({ time, walking, swing, cast }), flash, trailAt(cls, swing), sharp);
  ctx.restore();
}

// ---------- Fallen heroes ----------
// Knocked back in a small arc, then sitting there.
export function drawFallen(ctx, cls, since, time, look = 'simple') {
  const p = Math.min(1, since / 0.3);
  ctx.save();
  ctx.translate(-p * 6, -Math.sin(p * Math.PI) * 13);
  if (p < 1) ctx.rotate(-p * 0.35);
  handHero(ctx, cls, look, 'fallen', p < 1 ? 0.3 : 0);
  ctx.restore();
}

// ---------- Monster helpers ----------
// A burning eye under a slanted lid. s: size, out: which way its outer corner points.
function evilEye(b, x, y, s, out, { color = '#ffc53a', core = '#fff3b0', rgb = GLOW.amber, dark = '#1d1420', dazed = false } = {}) {
  if (dazed) {
    b.oval(x, y, s * 1.1, s, dark);
    b.line(`M${x - s * 0.6} ${y - s * 0.5} L${x + s * 0.6} ${y + s * 0.5} M${x + s * 0.6} ${y - s * 0.5} L${x - s * 0.6} ${y + s * 0.5}`, color, s * 0.3);
    return;
  }
  const lid = `M${x + out * s * 1.15} ${y - s * 0.75} L${x - out * s} ${y + s * 0.1} Q${x - out * s * 0.8} ${y + s * 0.95} ${x} ${y + s * 0.95} Q${x + out * s * 1.2} ${y + s * 0.8} ${x + out * s * 1.15} ${y - s * 0.75} Z`;
  b.line(lid, dark, s * 0.55);
  b.shine(x, y, s * 2.4, rgb, 0.6);
  b.clip(lid, () => {
    b.fill(lid, color);
    b.oval(x, y + s * 0.6, s * 1.1, s * 0.55, core, 0.8);
    b.oval(x - s * 0.15, y + s * 0.2, s * 0.24, s * 0.75, dark);
    b.oval(x - s * 0.5, y - s * 0.02, s * 0.2, s * 0.2, '#ffffff');
  });
}
const faces = (name, paint) => { beast(name, (b) => paint(b, false)); beast(`${name} dazed`, (b) => paint(b, true)); };

// ---------- The chest ----------
addPart('chest box', { paint: (b) => paintChestBox(b.ctx), way: -1 });
addPart('chest lid', { paint: (b) => paintChestLid(b.ctx), way: -1 });

// worn: how far it is broken, 0 to 1. Light comes through the seam, more with every hit.
export function drawChest(ctx, { worn = 0, flash = 0, time = 0 }) {
  const k = puppet(ctx, flash);
  glow(ctx, 0, -22, 40 + worn * 14, 0.35 + worn * 0.45 + Math.sin(time * 5) * 0.05, GLOW.amber);
  k.put('chest box');
  const gap = 1.5 + worn * 3;
  ctx.fillStyle = '#fff0b0';
  ctx.fillRect(-25, -25 - gap, 50, gap + 1);
  k.at(0, -25 - gap, 0, () => k.put('chest lid'));
  glow(ctx, 0, -26, 20 + worn * 14, worn * 0.7, GLOW.amber);
}

// t: 0 to 1. The lid flies away from the squad, light comes out, and everything fades.
// calm is for people who asked for less motion: the chest stands open and only fades.
export function drawOpenChest(ctx, t, calm = false) {
  const p = calm ? 0.3 : 1 - (1 - t) ** 3;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, (1 - t) * 2.5);
  const k = puppet(ctx);
  glow(ctx, 0, -28, 62, 0.9 * (1 - t), GLOW.amber);
  const light = ctx.createLinearGradient(0, -25, 0, -25 - p * 95);
  light.addColorStop(0, 'rgba(255,226,150,.6)');
  light.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.moveTo(-23, -25); ctx.lineTo(-23 - p * 14, -25 - p * 95); ctx.lineTo(23 + p * 14, -25 - p * 95); ctx.lineTo(23, -25); ctx.fill();
  if (calm) k.at(24, -30, 1.1, () => k.put('chest lid'));
  else k.at(p * 60, -28 - Math.sin(p * 2.6) * 62, p * 3.4, () => k.put('chest lid'));
  k.put('chest box');
  if (!calm) {
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI * (0.15 + 0.7 * pick(i));
      const far = p * (40 + 50 * pick(i + 20));
      drawSpark(ctx, Math.cos(a) * far, -26 + Math.sin(a) * far + t * t * 26, 7 * (1 - t) + 1, i % 3 ? '#f0a030' : '#ffd65a');
    }
  }
  ctx.restore();
}

// ---------- The Drowned Bell: old bronze from a sunken tower, and something that lives inside ----------
// The middle of the rim is at (0, 0), so it swings when it is turned around its crown.
const BRONZE = '#8a7440';
const GREENISH = '#4fa08c';
const DEEP = '#10243a';
const BELL = 'M-27 -104 Q-22 -116 0 -117 Q22 -116 27 -104 Q35 -80 39 -56 Q44 -28 63 -9 Q66 -3 61 1 Q0 17 -61 1 Q-66 -3 -63 -9 Q-44 -28 -39 -56 Q-35 -80 -27 -104 Z';
const drowned = { rimColor: '#bff8ec', light: '#e8d58c', line: '#141a26' };
beast('bell', (b) => {
  b.solid('M-13 -112 Q-17 -133 0 -135 Q17 -133 13 -112 L7 -112 Q9 -126 0 -127 Q-9 -126 -7 -112 Z', BRONZE, { ...drowned, sh: 3, li: 1.4 });
  b.solid(BELL, BRONZE, {
    ...drowned, sh: 11, li: 3, rim: 1.6, lw: 1.9, shade: '#4c4238', paint: b.fade(-118, 12, '#b39a52', '#8a7440', '#5d6a4e'),
    inside: () => {
      // Green runs down where the water stood
      for (const [x, y, w, h] of [[-22, -112, 9, 52], [-4, -116, 7, 34], [13, -112, 11, 62], [29, -84, 7, 44], [-38, -62, 8, 40]]) b.fill(`M${x - w} ${y} Q${x} ${y - 8} ${x + w} ${y} Q${x + w * 0.6} ${y + h * 0.6} ${x} ${y + h} Q${x - w * 0.5} ${y + h * 0.5} ${x - w} ${y} Z`, GREENISH, 0.62);
      for (const [y, x] of [[-97, 34], [-91, 36], [-21, 52]]) b.line(`M${-x} ${y} Q0 ${y + 13} ${x} ${y}`, '#40392f', 2.2);
      b.line('M-55 -14 Q0 6 55 -14', '#d9c06d', 1.6, 0.8);
      // Old signs: a lantern between waves
      b.line('M-7 -72 H7 L9 -52 Q0 -46 -9 -52 Z M0 -72 V-79 M-4 -79 H4', '#3d3830', 2.6);
      b.line('M-34 -56 q5 -6 10 0 t10 0 M15 -56 q5 -6 10 0 t10 0', '#3d3830', 2.2);
      b.fill('M-5 -68 H4 L5 -55 Q0 -52 -6 -55 Z', '#7be0d6', 0.45);
      b.fill('M-30 -100 Q-27 -108 -17 -110 Q-27 -80 -33 -58 Q-37 -64 -30 -100 Z', '#fff3c0', 0.34);
    },
  });
  for (const [x, y, r] of [[36, -21, 5], [44, -12, 6], [31, -11, 3.6], [-49, -10, 4.5], [22, -103, 4]]) { b.solid(new Path2D(`M${x - r} ${y + r * 0.6} L${x - r * 0.5} ${y - r * 0.8} H${x + r * 0.5} L${x + r} ${y + r * 0.6} Z`), '#c9c4b0', { sh: 1.3, li: 0.6, rim: 0, lw: 1 }); b.oval(x, y - r * 0.7, r * 0.4, r * 0.25, DEEP); }
  b.solid('M8 -115 Q20 -122 28 -106 Q36 -92 32 -76 Q38 -60 31 -46 Q28 -60 25 -74 Q28 -92 18 -104 Q13 -108 8 -115 Z', '#3f7a4c', { sh: 2.4, li: 1, rim: 0.6, lw: 1.2, inside: () => b.line('M14 -114 Q30 -98 28 -74 L31 -52', '#285838', 1.2) });
});
// Plates of stone and shells that grow over the bronze. It breaks open again.
beast('bell shell', (b) => {
  const plate = (d, c = '#7f8fa0') => b.solid(d, c, { sh: 5, li: 2.2, rim: 1.2, lw: 1.9, rimColor: '#d6fff6', light: '#dbe8ee', shade: '#48546e', line: '#111a2a' });
  plate('M-32 -102 L-22 -122 L-2 -126 L2 -92 L-20 -82 L-40 -84 Z');
  plate('M0 -126 L22 -121 L33 -100 L41 -80 L18 -78 L0 -92 Z', '#74849a');
  plate('M-43 -84 L-20 -84 L-4 -90 L-6 -52 L-28 -40 L-51 -46 Z', '#73839a');
  plate('M-6 -92 L20 -80 L42 -80 L52 -46 L24 -40 L-8 -50 Z', '#8797a8');
  plate('M-52 -48 L-28 -42 L-14 -50 L-12 -4 L-38 4 L-72 -6 Z');
  plate('M-16 -50 L22 -42 L52 -48 L73 -7 L42 4 L10 8 L-14 0 Z', '#74849a');
  for (const [x, y] of [[-22, -104], [18, -103], [-29, -62], [18, -62], [-40, -21], [28, -20]]) b.solid(`M${x - 7} ${y + 5} L${x} ${y - 11} L${x + 7} ${y + 5} Z`, '#cfd9dd', { sh: 2, li: 1, rim: 0, lw: 1.4, line: '#111a2a' });
});
// Broken open: a wide crack, and the cold light behind it.
beast('bell open', (b) => {
  const crack = 'M-2 -116 L6 -96 L-5 -82 L9 -62 L-3 -44 L12 -24 L2 6 L-7 7 L1 -22 L-14 -42 L-3 -62 L-16 -80 L-5 -96 L-11 -115 Z';
  b.shine(0, -56, 62, GLOW.cyan, 0.9);
  b.solid(crack, '#8ff6ee', { sh: 0, li: 0, rim: 0, lw: 2.4, line: '#141a26' });
  b.line('M-4 -94 L3 -81 L-1 -62 L4 -43 L0 -24', '#ffffff', 2.4);
  b.line('M5 -82 L20 -88 M-9 -60 L-24 -52 M8 -44 L23 -36', '#141a26', 2);
});
// What looks out through a hole it has torn into the bronze.
faces('bell eyes', (b, dazed) => {
  b.solid('M-41 -3 L-37 -17 L-43 -25 L-30 -30 L-25 -41 L-12 -35 L0 -44 L9 -35 L24 -40 L28 -28 L41 -23 L35 -13 L40 -2 L24 -5 L14 3 L2 -3 L-11 4 L-22 -4 Z', DEEP, { sh: 0, li: 2.2, rim: 0, lw: 2.6, light: '#050b14', line: '#2b261f' });
  const look = { dazed, color: '#5df0e6', core: '#f0ffff', rgb: GLOW.cyan, dark: '#06101c' };
  evilEye(b, -17, -19, 9, -1, look);
  evilEye(b, 12, -19, 9.6, 1, look);
});
beast('bell body', (b) => {
  b.solid('M-49 -6 Q-46 -40 0 -42 Q46 -40 49 -6 Q41 6 26 3 Q12 10 0 5 Q-14 10 -27 3 Q-41 7 -49 -6 Z', DEEP, { sh: 5, li: 1.6, rim: 1, rimColor: '#6fe6e0', light: '#2f6f86', shade: '#081423', line: '#050b14' });
  for (const [x, y, r] of [[-33, -14, 3], [33, -12, 3.4], [25, -20, 2], [-40, -5, 1.8]]) b.oval(x, y, r, r * 0.7, '#54e4dc', 0.55);
});
beast('bell arm', (b) => { // reaches out from under the rim, one stream of cold water down to the claws
  b.solid('M13 -14 L-9 -14 Q-25 -2 -28 12 L-31 23 L-43 33 L-34.500 33.500 L-37 43 L-28.500 37 L-24.500 46 L-20.500 37 L-13 43 L-14.500 34 L-8 33 L-17 23 Q-12 8 14 8 Z', '#26596c', {
    ...drowned, sh: 3, li: 1.6, light: '#6cc4c4', shade: '#12304a', lw: 1.5, paint: b.fade(-12, 44, '#12304a', '#26596c', '#3a8894'),
    inside: () => { b.line('M4 -10 Q-15 0 -20 14 L-23 26 M-3 -10 Q-20 0 -25 16 M-24 27 L-25 40 M-29 26 L-32 36 M-18 27 L-18 36', '#8ce0d8', 0.7, 0.55); b.line('M10 -2 Q-6 2 -13 16', '#0b1f33', 1, 0.7); },
  });
  b.line('M-14 0 L-19 -4 M-22 9 L-28 7', '#7de8dc', 1.2);
});

// ringing: 0 to 1, how far it is with winding up. shell: stone plates. open: broken open.
function moveBell({ k, ctx, time, reach, dazed, d, ringing = 0, shell = false, open = false }) {
  const slow = dazed ? 0 : Math.sin(time * 1.6);
  const lift = -24 - ringing * 20 - (dazed ? -9 : slow * 2);
  const sway = ringing ? Math.sin(time * (5 + ringing * 5)) * (0.06 + ringing * 0.2) : slow * 0.025 + (dazed ? 0.09 : 0) - reach * 0.12;
  if (ringing) glow(ctx, 0, lift - 40, 80 + ringing * 60, 0.35 + ringing * 0.6, GLOW.cyan);
  k.at(0, lift + 13, 0, () => k.put('bell body'));
  k.at(40, lift + 2, -0.1 - reach * 0.2, () => k.put('bell arm'), -0.9, 0.86 + (lift + 24) * -0.018);
  k.at(-40, lift + 2 - reach * 6, reach * 1.1, () => k.put('bell arm'), 1 + reach * 0.45, 0.92 + (lift + 24) * -0.018 + reach * 0.3);
  k.at(0, lift - 112, sway, () => k.at(0, 112, 0, () => {
    k.put('bell');
    if (open) k.put('bell open');
    if (shell) k.put('bell shell');
    k.at(-7 - reach * 4, -5, 0, () => k.put(`bell eyes${d}`));
  }));
  if (dazed) return;
  ctx.fillStyle = '#8fe8f0';
  for (let i = 0; i < 4; i++) { // water drips from the rim
    const t = (time * 0.9 + i * 0.27) % 1;
    ctx.beginPath(); ctx.ellipse([-50, -21, 27, 52][i], lift + 4 + t * t * -lift, 1.8, 3.4 * (1 - t * 0.4), 0, 0, 7); ctx.fill();
  }
}

// The hand-drawn ones: every pose is one finished picture.
for (const kind of Object.keys(BEASTS)) for (const pose of Object.keys(BEAST_POSES)) addPart(`hand ${kind} ${pose}`, { paint: (b) => paintBeast(b.ctx, kind, pose), way: -1, room: BEASTS[kind].scale > 1.2 ? 180 : 110 });

// dazed: dizzy eyes and a limp body. Give it the same time every frame and it stands still.
export function drawMonster(ctx, kind, { time = 0, swing = 0, flash = 0, dazed = false, calm = false, ...state }) {
  // An attack: pull back a little, strike with the whole body, ease back.
  const p = 1 - swing;
  const reach = swing > 0 ? between(-0.32 * smooth(0, 0.14, p), 1, smooth(0.14, 0.32, p)) * (1 - smooth(0.46, 1, p)) : 0;
  if (isBeast(kind)) {
    const { scale, flies } = BEASTS[kind];
    const big = scale > 1.2;
    const sharp = sharpness(ctx) * (big ? 0.45 : 0.6); // before it is stretched
    const beat = (big ? 0.6 : 1) * (flies ? 2.6 : 1);
    ctx.save();
    ctx.translate(-reach * (big ? 14 : 11), flies && !dazed ? Math.round(Math.sin(time * 3) * 3) * (big ? 1.6 : 1) : 0);
    liven(ctx, lifeOf({ time, swing, flash, weight: big ? 1.4 : 1, calm: calm || dazed }), -1);
    puppet(ctx, flash, sharp).put(`hand ${kind} ${beastPoseAt({ time: time * beat, swing, dazed })}`);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(-reach * 11, 0);
  whole(ctx, flash, (k, own) => moveBell({ k, ctx: own, time, reach, dazed, d: dazed ? ' dazed' : '', ...state }));
  ctx.restore();
}

// ---------- Helpers ----------
// Burr and the toads. They fight for the heroes, so they face right.
for (const kind of Object.keys(HELPERS)) for (const pose of Object.keys(HELPER_POSES)) addPart(`helper ${kind} ${pose}`, { paint: (b) => paintHelper(b.ctx, kind, pose), way: 1 });
export function drawHelper(ctx, kind, { time = 0, walking = false, swing = 0, flash = 0 }) {
  const reach = swing > 0 ? Math.sin(Math.min(1, (1 - swing) * 1.6) * Math.PI) : 0; // a short jump forward
  ctx.save();
  ctx.translate(reach * (kind === 'croaker' ? 10 : 7), -reach * 3);
  puppet(ctx, flash, sharpness(ctx) * (kind === 'croaker' ? 0.5 : 0.6)).put(`helper ${kind} ${helperPoseAt({ time, walking, swing })}`);
  ctx.restore();
}

// ---------- Normal attacks that fly ----------
const SHOTS = { bolt: ['#22335c', '#4d74ac', '#8dbbe8', '#d3ecff', '#ffffff'], spore: ['#20480c', '#4a9a14', '#8edc28', '#d8ff66', '#ffffff'], arrow: ['#1c4a10', '#4a9420', '#86d63a', '#d6fb7e', '#ffffff'], star: ['#2a1168', '#5e30b8', '#9a62f4', '#d6b8ff', '#ffffff'] };
export function drawShot(ctx, shot, time) {
  if (shot.kind === 'arrow') {
    glow(ctx, 4, 0, 16, 0.5, '205,255,70');
    dart(ctx, 14, 0, 0, 26, SHOTS.arrow, 26);
  } else if (shot.kind === 'bolt') {
    glow(ctx, 0, 0, 18, 0.5, GLOW.ice);
    dart(ctx, 15, 0, 0, 20, SHOTS.bolt, 22);
  } else if (shot.kind === 'spore') {
    const k = Math.floor(time * 14) % 2;
    for (const [x, y, size] of [[-13, 2, 4], [-22, -3, 3], [-30, 2, 2]]) { blob(ctx, x, k ? y : -y, size + 1.2, size + 1.2, SHOTS.spore[0]); blob(ctx, x, k ? y : -y, size, size, SHOTS.spore[2]); }
    glow(ctx, 0, 0, 22, 0.7, GLOW.venom);
    burst(ctx, 0, 0, 13, 8, [SHOTS.spore[0], SHOTS.spore[2]], k * 0.4, 0.6, 1);
    blob(ctx, 0, 0, 6.5, 6.5, SHOTS.spore[3]); blob(ctx, 1.5, -1.8, 2.6, 2.4, '#ffffff');
  } else { // the mage: a splinter of moonlight
    const k = Math.floor(time * 14) % 2;
    glow(ctx, 0, 0, 24, 0.8, GLOW.violet);
    poly(ctx, [[-32 - k * 6, 0], [-4, -8.5], [-4, 8.5]], SHOTS.star[1]);
    poly(ctx, [[-23, 0], [-4, -5.5], [-4, 5.5]], SHOTS.star[2]);
    burst(ctx, 0, 0, 13, 4, [SHOTS.star[0], SHOTS.star[3], SHOTS.star[4]], k * 0.4, 0.5, 1);
  }
}
