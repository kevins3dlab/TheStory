// Every character is drawn here: small but powerful. Our own art, drawn in code, no image files.
// All sprites have their feet at (0, 0). Heroes face right, monsters face left.
//
// How it works: every character is a paper puppet. Each part (a head, an arm, a sword) is painted once,
// with all its shading, on a small canvas of its own. A frame then only moves and turns those pictures.
// That allows rich shading and still draws fast.

// The monsters of the later areas are in monster-sprites.js and use the tools from here.
import { BOSS_LOOKS } from '../data/boss-looks.js';

// ---------- Colours ----------
const CREAM = '#fff6e0';
const OUTLINE = '#15141f';
export const GLOW = { amber: '255,184,72', violet: '176,120,255', cyan: '84,228,240', ember: '255,120,50', ice: '120,200,255', rose: '255,110,160', venom: '150,235,70' };

const channel = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
export const mix = (a, b, t) => `#${[0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
const shadeOf = (c) => mix(c, '#1c1040', 0.42); // shadows lean to violet, like the night
const lightOf = (c) => mix(c, '#fff0c4', 0.42); // light leans to lantern yellow
export const lineOf = (c) => mix(c, '#150d24', 0.76); // outlines are a dark version of the colour, not black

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
    // The same for the lower edge of a part: it fades away between y1 and y2.
    meltDown(y1, y2) {
      const g = ctx.createLinearGradient(0, y1, 0, y2);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = g; ctx.fillRect(-300, y1, 600, 600); ctx.restore();
    },
    clip(d, draw) { ctx.save(); ctx.clip(shape(d)); draw(); ctx.restore(); },
    at(x, y, turn, draw) { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); draw(); ctx.restore(); },
  };
  return b;
}

// ---------- Keeping painted parts ----------
const parts = {}; // name: { paint, way }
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
// Every boss needs large pictures of its own. When too many are kept, all go, so a phone never runs out of memory. Called between two stages.
const MOST_PICTURES = 500;
export function tidyPictures() {
  if (pictures.size <= MOST_PICTURES) return;
  const old = [...pictures.values()];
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
  const half = 110;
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

// dye: { dye, strong }, a colour laid over the finished picture. Light and shadow stay.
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

function picture(name, sharp, white, dye) {
  const key = `${name} ${sharp}${white ? ' white' : ''}${dye ? ` ${dye.dye} ${dye.strong}` : ''}`;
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
  } else if (dye) {
    const plain = picture(name, sharp);
    ctx.drawImage(plain, 0, 0);
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = dye.strong;
    ctx.fillStyle = dye.dye;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(plain, 0, 0);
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
function puppet(ctx, flash = 0, dye = null) {
  const sharp = sharpness(ctx);
  return {
    sharp,
    put(name) {
      const art = picture(name, sharp, false, dye);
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
// So the strong line only goes around the whole character. draw(brushes, ctx) is called twice and has to do the same both times.
const nothing = new Proxy(() => nothing, { get: (_, name) => (name === Symbol.toPrimitive ? () => 1 : nothing), set: () => true });
// Items stand out: a weapon, a shield, a big hat or what a boss wears on its head has a strong line of its own, also in front of the body.
const ITEMS = /^(sword|shield|staff|bow|dagger|axe|crossbow|mage hat|witch hat|wear (?!flames).+)$/;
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
  draw(() => ({ put: line, at }), nothing);
  draw((dye) => {
    const k = puppet(ctx, flash, dye);
    return { at, put(name) { if (ITEMS.test(name)) line(name); k.put(name); } };
  }, ctx);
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

export const beast = (name, paint) => { parts[name] = { paint: (b) => paint(soft(b, -1)), way: -1 }; };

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
// way: the side the light comes from. 1 for heroes, -1 for monsters.
const soft = (b, way = 1) => ({
  ...b,
  solid(d, color, o = {}) {
    const { deep = 0.42, glint = 0.28, vol, inside, sh = 3, li = 1.1, rim = 1, lw = 1.3 } = o;
    const [x1, y1, x2, y2] = spaceOf(d);
    b.solid(d, color, {
      ...o, sh: sh * 0.38, li: li && 0.5, rim: rim && 0.6, rimColor: o.rimColor ?? '#e0b880', lw: lw && Math.min(0.62, lw * 0.5), line: mix(color, INK, 0.72), // thin and coloured: the strong line goes around the whole character
      inside() {
        const g = b.ctx.createLinearGradient(...(vol ?? (way > 0 ? [x2 - (x2 - x1) * 0.12, y1, x1 + (x2 - x1) * 0.2, y2] : [x1 + (x2 - x1) * 0.12, y1, x2 - (x2 - x1) * 0.2, y2])));
        g.addColorStop(0, `rgba(255,250,235,${glint})`); g.addColorStop(0.42, 'rgba(120,130,150,0)'); g.addColorStop(1, `rgba(14,10,34,${deep})`);
        b.ctx.fillStyle = g; b.ctx.fillRect(-300, -300, 600, 600);
        inside?.();
      },
    });
  },
});
const seam = (b, d, w = 0.55) => b.line(d, '#1b2230', w, 0.85);
const edge = (b, d, w = 0.4) => b.line(d, '#c3d0dd', w, 0.65);
const rivet = (b, x, y) => { b.oval(x, y, 0.6, 0.6, '#1b2230'); b.oval(x + 0.15, y - 0.15, 0.35, 0.35, '#c9d5e0'); };
const hero = (name, paint) => { parts[name] = { paint: (b) => paint(soft(b)), way: 1 }; };

// ---------- Hero faces ----------
// Heads have their neck at (0, 0). mood: ready, blink, shout or sad.
const MOODS = ['ready', 'blink', 'shout', 'sad'];
const EYES = [{ x: 1.6, w: 4.5, out: -1 }, { x: 13.3, w: 3.4, out: 1 }]; // near eye, far eye
// What makes each face its own. open and low: how far the lids go up and down. tip and root: height of the outer and inner corner.
// iris: its size. lid: how far the lid hangs over the eye.
const LOOKS = {
  mage: { open: 8.6, low: 6.2, tip: 0.2, root: 0.2, lash: 1.3, iris: 3.1, lid: 1.5 }, // calm: big and half closed
  archer: { open: 7, low: 5.4, tip: -2.2, root: 1, lash: 1.4, iris: 2.6, lid: 0.8 }, // sly: slanted like a cat
  rogue: { open: 9, low: 6, tip: -1.4, root: 0.5, lash: 1.45, iris: 2.9, lid: 0.8 }, // wide awake, up to something
  berserker: { open: 5.8, low: 4.8, tip: -1.4, root: 1.2, lash: 1.5, iris: 2.1, lid: 1 }, // glaring: small irises under a hard lid
  hunter: { open: 5, low: 4.8, tip: 0.2, root: 0.3, lash: 1.4, iris: 2.3, lid: 1.2 }, // patient: narrow and level, used to snow light
  witch: { open: 7.4, low: 5.6, tip: -1.8, root: 0.9, lash: 1.6, iris: 2.8, lid: 1.8 }, // knowing: heavy lids, slanted outwards
};
const SAD = { open: 7.4, low: 6, tip: 1.2, root: -1, lash: 1.2, iris: 2.8, lid: 1 };
const LASH = '#1c1220';

function eye(b, { x, w, out }, iris, mood, look, skin) {
  const y = -8.8;
  const [ox, ix] = [x + out * w, x - out * w];
  if (mood === 'blink') { b.line(`M${ox} ${y} Q${x} ${y + 3} ${ix} ${y + 0.8}`, LASH, 1.1); return; }
  const { open, low, tip, root, lash, iris: r, lid } = mood === 'sad' ? SAD : look;
  const lidLine = `M${ox} ${y + tip} Q${x + out * 0.4} ${y - open} ${ix} ${y + root}`;
  const white = `${lidLine} Q${x} ${y + low} ${ox} ${y + tip} Z`;
  const size = r * (w / 4.5) ** 0.5;
  b.clip(white, () => {
    b.fill(white, '#f4ece2');
    b.oval(x + 0.7, y - 0.6, size, size * 1.35, iris[0]);
    b.oval(x + 0.7, y + 0.8, size * 0.8, size * 0.85, iris[1]);
    b.oval(x + 0.7, y - 0.7, size * 0.45, size * 0.72, '#140d16');
    b.line(lidLine, mix(skin, '#40202c', 0.6), lid * 2, 0.75); // shadow of the lid
    b.oval(x + 1.7, y - 2.1 + lid * 0.4, 0.95, 0.95, '#ffffff');
    b.oval(x - 0.4, y + 1, 0.45, 0.45, '#ffffff', 0.7);
  });
  b.line(lidLine, LASH, lash);
  b.line(`M${ox - out * 0.6} ${y + tip - 0.3} L${ox + out * 0.9} ${y + tip - 0.9}`, LASH, lash * 0.8);
}

const LIP = '#6e2a35';
const open = (b, d, inside) => b.solid(d, '#4a1524', { sh: 0, li: 0, rim: 0, glint: 0, deep: 0.3, lw: 1, line: '#3a1018', inside });
const MOUTHS = {
  mage(b, mood) {
    if (mood === 'shout') b.oval(8.8, 1, 1.5, 1.8, '#4a1524'); // softly speaking the spell
    else { b.line('M6.600 0.700 Q8.800 2 10.900 0.500', '#8a3350', 1); b.line('M7.900 2.700 H9.700', '#8a3350', 0.6, 0.5); }
  },
  archer(b, mood) { // a crooked grin, wider when it gets exciting
    if (mood === 'shout') b.solid('M3.600 -0.600 Q8 0.200 13.400 -2.200 Q12.600 3.600 7.600 3.500 Q4.400 3 3.600 -0.600 Z', '#f6ece0', { sh: 0, li: 0, rim: 0, glint: 0, deep: 0.15, lw: 1, line: LIP, inside: () => b.line('M4 1.400 Q8.500 2 13 0', LIP, 0.4, 0.6) });
    else { b.line('M4.800 1 Q9 2 13 -1.300', LIP, 1.15); b.line('M12.600 -2.200 Q13.900 -1.800 13.800 -0.700', LIP, 0.7); }
  },
  rogue(b, mood) { // a small smirk with one pointed tooth
    if (mood === 'shout') open(b, 'M4.600 -0.800 Q8.500 0.400 12.800 -1.300 Q12.200 3.800 8.200 3.700 Q5 3.300 4.600 -0.800 Z', () => b.fill('M6 3.700 Q8.200 1.600 11 3.200 L10 5 H6 Z', '#c4506a'));
    else b.line('M5.400 0.900 Q8.600 2.200 12.700 -0.900', LIP, 1.15);
    b.fill(mood === 'shout' ? 'M9.700 -0.300 L12 -0.800 L11.200 1.900 Z' : 'M9.700 1.200 L11.700 -0.100 L11.300 2.300 Z', '#fff6ec');
  },
  hunter(b, mood) { // hardly seen in the beard
    if (mood === 'shout') open(b, 'M5 -0.700 Q8.600 -1.800 12.600 -1 Q12 2.900 8.600 3 Q5.600 2.800 5 -0.700 Z', () => b.fill('M5 -1.800 H13 V0.200 H5 Z', '#efe3d3'));
    else b.line('M5.600 0.900 L11.800 0.500', '#4a2433', 1.2);
  },
  witch(b, mood) { // dark lips, one corner up
    if (mood === 'shout') open(b, 'M5.200 -0.500 Q9 -1.500 12.400 -1.100 Q12.200 3.200 8.800 3.300 Q5.800 3.200 5.200 -0.500 Z', () => b.fill('M5 -1.800 H13 V0.300 H5 Z', '#efe3d3'));
    else { b.fill('M5.400 0.800 Q8 0 9 0.500 Q11 -0.500 13 -1 Q11.400 2.600 8.800 2.700 Q6.600 2.300 5.400 0.800 Z', '#7a2a5c'); b.line('M5.400 0.800 Q9 1.700 13 -1.100', '#3a1030', 0.7); }
    b.oval(4, 2.900, 0.500, 0.500, '#4a2038'); // a beauty spot
  },
  berserker(b, mood) { // a roar, or a grim mouth with one tooth sticking up
    if (mood === 'shout') open(b, 'M3.200 -1.400 Q8 -2.800 13.800 -2 Q14.400 4 9 4.800 Q3.800 4.600 3.200 -1.400 Z', () => b.fill('M3 -3 H15 V0 Q8.500 -0.800 3 0.600 Z M5.300 5 L6.400 2 L8 5 Z M10 5 L11.500 2 L13 4 Z', '#f1e6d6'));
    else { b.line('M4.600 2 Q8.700 -0.200 13 1.200', LIP, 1.3); b.fill('M6.200 1.700 L7.500 -1.300 L8.900 0.900 Z', '#f1e6d6'); }
  },
};

// jaw: broad for the two old fighters, slim for the others
function face(b, { cls, skin, iris, mood, flick, broad }) {
  const dark = mix(skin, '#5a2030', 0.55);
  b.solid(broad
    ? 'M-13 -20 Q-14 -8 -10 -1 L-4.500 4.800 Q2 7.800 8 7.600 Q12.600 7.200 14.600 3.600 L17.600 -4 Q19 -14 18 -22 Q3 -34 -13 -20 Z'
    : 'M-13 -20 Q-14.500 -8 -9 -2 Q-3 3.800 4.500 5.700 Q8.600 6.700 11.200 4.300 Q16.300 0 17.600 -7 Q19 -14 18 -22 Q3 -34 -13 -20 Z', skin, {
    vol: [18, -16, -8, 6], deep: 0.34, glint: 0.16, rim: 0, sh: 0, li: 0,
    inside() {
      b.fill('M-15 -34 H20 V-15 Q4 -18 -15 -12.500 Z', dark, 0.55); // shade of hair or hat
      b.fill('M-14 -14 L-6 -8 L-3.500 0 L3 6 L-10 7 Z', dark, 0.3); // the back of the cheek
      b.oval(-1.500, -3.400, 3.200, 1.700, '#e0605a', broad ? 0.12 : 0.24); b.oval(15.500, -3.600, 2.200, 1.500, '#e0605a', broad ? 0.12 : 0.24);
      if (broad) b.line('M-4.800 -5 Q-2.800 -2 -2.600 1.500', dark, 0.7, 0.5);
    },
  });
  EYES.forEach((e) => eye(b, e, iris, mood, LOOKS[cls], skin));
  if (flick && mood !== 'sad') b.line('M-2.700 -9.700 L-4.700 -11 M-2.500 -8.800 L-4.600 -9.200', LASH, 0.8);
  b.line(broad ? 'M10 -6.600 Q12.600 -3.600 11.400 -2.900 Q10.400 -2.400 9.300 -2.900' : 'M10.300 -4.700 Q11.300 -3.500 9.900 -3.100', dark, 0.9, 0.9);
  if (mood === 'sad') b.line('M6 2 Q8.300 0 11 1.500', LIP, 1.1);
  else MOUTHS[cls](b, mood);
}

// Painted after the hair, so they always show.
function brows(b, cls, color, mood) {
  if (mood === 'sad') return b.line('M-3 -14.500 L4.500 -17.200 M10.500 -17.200 L16.500 -14.800', color, 1.6);
  if (cls === 'mage') return b.line('M-3.200 -15.600 Q0.500 -18.200 4.800 -16.400 M10.800 -16.400 Q14 -18 17 -15.600', color, 1.2); // high and at ease
  if (cls === 'berserker') return b.line('M-4.600 -15.800 Q0 -14.800 5.600 -11 M10.200 -11 Q14 -14.400 17.800 -15.200', color, 2.9); // steep and heavy
  if (cls === 'hunter') return b.line('M-4.400 -13.400 Q0 -14.600 4.800 -12.300 M10.400 -12.300 Q14 -14.400 17.200 -13.400', color, 2.500); // bushy and level
  if (cls === 'witch') return b.line('M-4.200 -16.200 Q0.500 -16 5 -12.600 M10.400 -12.900 Q13.600 -16.600 17.800 -16.400', color, 1.7); // sharp and suspicious
  if (cls === 'rogue') return b.line('M-3.800 -15 Q0.500 -15.800 4.800 -13.600 M10.400 -14.200 Q14 -17.600 17.400 -16.600', color, 1.6); // one flat, one raised
  return b.line('M-3.800 -16.600 Q1 -15.600 5 -12.200 M10.200 -15 Q13 -19.200 17.600 -17.600', color, 1.8); // one down, one up
}

// ---------- Fighter ----------
const GOLD = '#d79a3e';
const RED = '#c23a3c';
{
const M='#7c91ab', D='#44546e', L='#b3c4d6', BR=GOLD, CL='#a3263a', LEA='#43302b';
const plate=(name,paint)=>hero(name,(b)=>paint({...b, solid:(d,color,o={})=>b.solid(d,color,{sh:0,rimColor:'#d9b27c',line:INK,vol:[9,-16,-9,8],glint:0.3,...o})}));
for (const mood of MOODS) plate('fighter '+mood,(b)=>{
  const shout=mood==='shout', sad=mood==='sad', blink=mood==='blink';
  b.solid('M-12 -19 L-30 -28 L-25 -19 L-13 -12 Z',D,{vol:[-10,-28,-28,-12]}); b.solid('M-12 -12 L-27 -15 L-21 -8 L-12 -5 Z',D,{vol:[-10,-15,-26,-5]});
  // mail around the neck
  b.solid('M-13 -6 L-15 6 Q-4 12 9 9 L13 0 Z','#3b4553',{vol:[10,-4,-12,10],inside(){ for(let y=-3;y<11;y+=1.9) b.line('M-16 '+y+' q1.200 1.300 2.400 0 t2.400 0 t2.400 0 t2.400 0 t2.400 0 t2.400 0 t2.400 0 t2.400 0 t2.400 0 t2.400 0 t2.400 0 t2.400 0','#79879a',0.45,0.75); }});
  // face
  b.solid('M-7 -21 L-7 -8 Q-5 0 3 5.500 Q7 7.500 11 5.500 Q16 0 17 -8 L17.500 -21 Z','#efb98f',{vol:[17,-14,-6,4],deep:0.42,glint:0.18,rim:0,inside(){
    b.fill('M-8 -22 H18 V-14.500 Q12 -16.500 9.500 -13 Q5 -16.500 -8 -13.500 Z','#5b2d2b',0.5); // shade of the helmet
    b.fill('M-8 -10 L-3.500 -6 L-1 1 L5 7 L-8 7 Z','#6e3a33',0.4); // cheek
    b.fill('M-1 3 Q6 6.500 13 3 L11 7 L6 8 L1 6 Z','#4a2c2a',0.35); // stubble
    b.line('M10.400 -5.200 Q11.500 -3.900 10 -3.500','#8a4c3c',1,0.9); // nose
    
    b.line('M-1.800 -8.500 L-3.200 -1.500','#f0bfa0',0.7,0.8); b.line('M-1.300 -8.300 L-2.700 -1.300','#8d463c',0.5,0.8); // old scar
  }});
  // eyes: narrow, with a heavy lid
  for (const [x,w,o] of [[1.6,4.7,-1],[13.4,3.5,1]]) {
    if (blink) { b.line('M'+(x-w)+' -9.300 Q'+x+' -8.300 '+(x+w)+' -9.500',INK,0.8); continue; }
    const open=shout?4.6:sad?4.4:4.3;
    const eyeD='M'+(x-w)+' '+(-9.4+(o<0?-0.500:0.200))+' Q'+(x-0.3)+' '+(-9.6-open)+' '+(x+w)+' '+(-9.2+(o<0?0.300:-0.700))+' Q'+(x+0.2)+' '+(-8+open*0.62)+' '+(x-w)+' '+(-9.4+(o<0?-0.500:0.200))+' Z';
    b.fill(eyeD,'#efe6dc'); b.clip(eyeD,()=>{ b.oval(x+0.8,-9.2,2.6,3.3,'#8f4a14'); b.oval(x+0.8,-8,2.1,2,'#ffb03a'); b.oval(x+0.8,-9.4,1.25,1.9,'#160d10'); b.oval(x+1.7,-10.8,0.85,0.85,'#fff'); b.fill('M'+(x-5)+' -15 H'+(x+5)+' V-12.300 H'+(x-5)+' Z','#5b2d2b',0.35); });
    b.line('M'+(x-w-0.3)+' '+(-9.6+(o<0?-0.500:0.200))+' Q'+(x-0.3)+' '+(-9.9-open)+' '+(x+w+0.2)+' '+(-9.3+(o<0?0.300:-0.700)),INK,1.25);
  }
  const by=sad?[-13.2,-14.8,-14.6,-13]:[-16.200,-11.600,-11.600,-15.700];
  b.line('M-2.600 '+by[0]+' Q2 '+(by[0]-0.8)+' 6 '+by[1],'#3a1d16',2.8); b.line('M10.800 '+by[2]+' Q13.500 '+(by[3]-0.6)+' 16.400 '+by[3],'#3a1d16',2.5);
  if (shout) { b.solid('M3.600 2.800 Q4.300 -1.200 8.500 -1.600 Q12.300 -1.200 12.800 2.200 Q8.500 1.600 3.600 2.800 Z','#f3e9da',{lw:1,rim:0,li:0,vol:[8,-2,8,4],deep:0.2,line:'#3a1216',inside(){ seam(b,'M5.800 -2 V3 M8.200 -2 V3 M10.500 -2 V3',0.5); }}); }
  else b.line(sad?'M5 2.200 Q8.500 0 12 1.600':'M4.600 1.500 Q8.500 -0.300 12.200 0.800','#5e2424',1.2);
  // helmet: low, close to the head, with a guard for nose and cheeks
  b.solid('M-13 3 Q-19 -6 -18.500 -17 Q-15.500 -32.500 2 -34.500 Q19.500 -34 21.500 -18.500 L21 -9 L17.500 1.500 L14.500 4 L15.300 -6 L18 -16.500 L11 -18 L10 -14 L8.800 -11.500 L7.600 -14 L6.600 -18 L-5.800 -16.500 L-5.500 -5 L0.500 4.500 L-1.500 8 Q-8 7.500 -13 3 Z',M,{
    vol:[17,-32,-14,2],deep:0.62,glint:0.5,rim:0.9,
    inside(){
      b.fill('M12 -34 Q18.500 -29.500 19.500 -20.500 L17.800 -20.700 Q16.500 -28.500 10 -34 Z','#e9f1f8',0.75);
      b.fill('M-9 -29 Q-4 -32.500 1 -33 L0 -31.500 Q-5 -31 -8.500 -27.500 Z','#c9d6e2',0.35);
      seam(b,'M-18.500 -18.500 Q-6 -21.500 7 -19.500 Q15 -21 21.500 -18.500',0.8); edge(b,'M-18 -17.700 Q-6 -20.600 7 -18.600 Q15 -20 21 -17.700');
      seam(b,'M-17 -7 L-6 -6.500 M-14.500 -0.500 L-3 0.500'); edge(b,'M-16.500 -6.400 L-6 -5.900');
      seam(b,'M-3 -29 L1.500 -26',0.5); edge(b,'M-3 -28.500 L1.500 -25.500'); seam(b,'M-14 -13 L-10.500 -10.500',0.5);
      for (const [x,y] of [[-15.5,-16],[-9.5,-17.6],[-2.5,-18],[13,-18],[18.6,-16.6],[-11.500,-3.800],[-8,3]]) rivet(b,x,y);
    }});
  b.line('M-1 7 L1 4.300 L-5 -5 L-5.300 -16 L6.600 -17.500 L7.700 -13.800 L8.800 -11.700 L10 -13.800 L11 -17.500 L17.600 -16',BR,1.1);
  // ridge from the brow to the back, holds the plume
  b.solid('M9.500 -41 L13 -33 L11.200 -20 L8.900 -14.500 L6.600 -20 L5 -31.500 L-4 -34.500 L2 -38 Z',BR,{vol:[12,-34,2,-14],deep:0.55,glint:0.35,inside(){ seam(b,'M9 -35 V-15'); }});
});
plate('plume',(b)=>{
  b.solid('M8 4 Q6 -6 -4 -8.500 Q-17 -11 -30 -4 Q-38 1 -41 10 Q-34 4.500 -28 4 Q-34 8 -35 14 Q-27 7.500 -19 7 Q-22 9.500 -22 13 Q-14 7 -5 6.500 Z','#e06a26',{vol:[4,-9,-20,14],deep:0.55,glint:0.25,rim:0.5,inside(){
    for (const d of ['M5 1 Q-6 -6 -22 -3.500 Q-32 -1 -38 7','M4 2 Q-8 -3 -22 0 Q-30 2 -34 11','M3 3 Q-8 0 -17 4 L-22 9','M0 -5 Q-14 -9 -27 -4']) { b.line(d,'#9a3414',0.7,0.8); b.line(d,'#ffc06a',0.35,0.5); } }});
});
plate('fighter cape',(b)=>{
  b.solid('M-6 -3 L8 -3 Q10 12 9 25 L5.500 23 L3 29 L-1 25 L-5 31 L-9 26 L-14 30 L-16 24 L-23 25 Q-13 12 -6 -3 Z',CL,{vol:[8,-4,-18,26],deep:0.68,glint:0.1,inside(){
    b.fill('M1 0 Q0 14 -3 32 L1 30 Q4 14 4.500 0 Z M-4 2 Q-8 16 -14 30 L-10 29 Q-4 16 -1 2 Z','#2a0914',0.7); b.line('M-1.500 0 Q-4 14 -8 27 M6 0 Q7.500 12 6 24','#a34552',0.5,0.55); }});
});
plate('fighter leg',(b)=>{ b.ctx.scale(1.16,0.75);
  b.solid('M-4 -3 L4.500 -3 L4 9 L-3.300 9 Z','#2b2b38',{vol:[5,-3,-4,9]});
  b.solid('M-4.500 -2 Q0 -3.500 5 -2 L4.400 6 L-3.700 6 Z',M,{vol:[4,-3,-5,6],glint:0.4,inside(){ seam(b,'M-4.500 2.300 L5 2.300'); edge(b,'M-4 2.900 L5 2.900'); }}); // thigh
  b.solid('M-3.600 9 L4 9 L3.700 17 L-3 17 Z',M,{vol:[4,8,-4,17],glint:0.5,inside(){ b.fill('M1.800 9 L3 9 L2.700 17 L1.900 17 Z','#dfe9f2',0.55); seam(b,'M-4 14 L4 14',0.5); }}); // shin
  b.solid('M-3.300 15.500 L3.800 15.500 L4.300 17.300 L9 18.400 L9.500 20 L-3.700 20 Z',D,{vol:[8,15,-3,20],inside(){ seam(b,'M4 17 L3.500 20 M6.300 17.700 L6 20',0.5); }});
  b.solid('M-4 7.500 L0.600 5 L5.600 7.200 L4.200 11 L0.500 12.300 L-3.300 11 Z',L,{vol:[5,5,-4,12],deep:0.6,inside(){ seam(b,'M0.700 5 V12',0.5); }}); // knee
});
plate('fighter body',(b)=>{
  b.solid('M-1.500 -1 L6.500 -1 L7.500 11 L4 9 L2 12.500 L-1.500 9.500 Z',CL,{vol:[6,-1,-3,12],deep:0.55,inside(){ b.line('M1 0 L0.500 10 M4 0 L4.500 9','#2a0914',0.6,0.7); }});
  b.solid('M-9 -2 L-0.500 -1 L-1.500 8 L-10.500 5.500 Z',M,{vol:[0,-2,-10,8],inside(){ seam(b,'M-10 1.700 L-0.500 3.200'); edge(b,'M-10 2.300 L-0.500 3.800'); }});
  b.solid('M6 -1 L10 -2 L11.500 5.500 L6.800 7.500 Z',M,{vol:[11,-2,5,7],inside(){ seam(b,'M6 3 L11 1.700'); }});
  b.solid('M-9 -17 Q1 -20 10.500 -17 L12 -9 L9.500 0.500 Q1 2.300 -8.500 0.500 L-10.500 -9 Z',M,{vol:[11,-19,-9,1],deep:0.65,glint:0.55,inside(){
    b.fill('M-11 -6.500 Q-2 -3 4 -6 Q8 -3.500 13 -7 V3 H-11 Z','#232c3b',0.55);
    seam(b,'M-10.500 -6.500 Q-2 -3 4 -6 Q8 -3.500 12 -7',0.8); edge(b,'M-10.200 -5.800 Q-2 -2.300 4 -5.300 Q8 -2.800 11.500 -6.300');
    seam(b,'M-10 -3 Q1 0 11 -3.300'); edge(b,'M-10 -2.400 Q1 0.600 11 -2.700');
    seam(b,'M4.200 -18 L4 -6'); b.fill('M4.600 -17 L7.500 -15 L6.500 -9 L4.500 -7 Z','#eaf2f9',0.42);
    seam(b,'M-6 -12.500 L-2 -10',0.5); edge(b,'M-6 -12 L-2 -9.500'); }});
  b.solid('M-7 -19.500 L9 -19.500 L8 -15 L1.500 -13.500 L-6 -15 Z',D,{vol:[8,-20,-6,-13],inside(){ edge(b,'M-6 -16 L1.500 -14.300 L8 -16'); }});
  b.line('M-8 -17 Q-3 -9 9 -1','#2b1c1a',2.300); b.line('M-7.500 -17.200 Q-2.500 -9.500 9.300 -1.700','#7a5a44',0.4,0.8); // sword belt across the chest
  b.solid('M-9 -2.200 H10.300 V1 Q1 2.700 -9 1 Z',LEA,{vol:[8,-2,-8,2],inside(){ b.line('M-9 -1.500 H10','#8b6a52',0.35,0.7); }});
  b.solid('M1.600 -3 H6.800 V2 H1.600 Z',BR,{vol:[7,-3,2,2]}); b.fill('M3 -1.700 H5.400 V0.700 H3 Z','#2b1c1a');
});
plate('fighter upper',(b)=>{
  b.solid('M-3 -2 L3 -2 L2.800 5 L-2.800 5 Z','#3b4553',{vol:[3,-2,-3,5],inside(){ for(let y=-1;y<5;y+=1.3) b.line('M-3.500 '+y+' q0.900 0.900 1.800 0 t1.800 0 t1.800 0 t1.800 0','#79879a',0.35,0.7); }});
  b.solid('M-3.400 1 L3.400 1 L3.200 9.500 Q0 11.500 -3.200 9.500 Z',M,{vol:[4,1,-4,10],inside(){ seam(b,'M-4 5.500 L4 5.500',0.5); }});
});
plate('fighter fore',(b)=>{ // elbow at (0, 0), fist round the handle at (0, 9)
  b.solid('M-3.300 -2 Q0 -3.500 3.300 -2 L4 5 L-4 5 Z',M,{vol:[4,-2,-4,6],glint:0.45,inside(){ b.line('M-4.500 4.200 H4.500',BR,1.3); seam(b,'M-4 1 L4 1.200',0.45); }});
  b.solid('M-3.600 5.200 L3.600 5.200 L4 10 Q0 13 -4 10 Z',D,{vol:[4,5,-4,12],inside(){ seam(b,'M-4 8.300 H4 M-1.300 8.500 V12 M1.300 8.500 V12',0.5); }});
});
plate('fighter shoulder',(b)=>{
  b.solid('M-7.500 6.500 L-8.700 2 L5 3.300 L3.600 8.700 Z',M,{vol:[5,2,-8,8],deep:0.65,inside(){ edge(b,'M-7.500 5.700 L3.700 7.800',0.45); }});
  b.solid('M-8.800 3.700 L-9.700 -1 L6.500 0.500 L5 5.700 Z',M,{vol:[6,-1,-9,5],deep:0.62,inside(){ edge(b,'M-8.700 3 L5 4.900',0.45); rivet(b,-6.700,1.600); rivet(b,3.500,2.600); }});
  b.solid('M-10 0.500 L-16 -9.500 L-6 -8.800 Q5.500 -10.500 8.500 1.500 L-1 2.800 Z',M,{vol:[5,-9,-9,3],deep:0.62,glint:0.55,inside(){
    b.line('M-9.700 0.100 L-1 1.900 L8 0.600',BR,1); seam(b,'M-8.500 -3.600 Q-0.500 -6.500 6.300 -2.600'); edge(b,'M-8.300 -3 Q-0.500 -5.900 6.200 -2');
    b.fill('M1 -8 Q5 -6.500 6 -3.500 L4.800 -3.900 Q3.500 -6.500 0.500 -7.500 Z','#eaf2f9',0.6); seam(b,'M-4.500 -6.800 L-2 -4.900',0.45); }});
});
plate('sword',(b)=>{
  b.solid('M-2.900 -6 L-3.300 -34 L0 -44 L3.300 -34 L2.900 -6 Z','#8796a8',{vol:[4,-44,-4,-6],deep:0.35,glint:0.3,rim:0.4,inside(){
    b.fill('M0 -46 L5 -34 L4 -5 L0 -5 Z','#4c5b6e',0.8); b.fill('M-4 -34 L0 -44 L0 -39 L-2.300 -33 L-2 -6 L-3.300 -6 Z','#f2f7fb',0.75);
    b.line('M0 -7 V-32','#4a2712',2); b.line('M0 -8 V-31','#e8963a',0.9); seam(b,'M3.500 -25 L2 -24.500 M-3.500 -17 L-2.200 -16.600',0.5); }});
  b.solid('M-9.500 -8.500 L-3 -7.500 L3 -7.500 L9.500 -8.500 L9 -5.500 L2.500 -4 L-2.500 -4 L-9 -5.500 Z',BR,{vol:[8,-9,-8,-3],deep:0.6});
  b.solid('M-1.400 -4 H1.400 V5 H-1.400 Z',LEA,{vol:[1,-4,-1,5],inside(){ for(let y=-3;y<5;y+=1.5) b.line('M-2 '+(y+0.7)+' L2 '+y,'#1d1210',0.45); }});
  b.solid('M0 4.500 a2.200 2.200 0 1 0 0.010 0 Z',BR,{vol:[2,4,-2,9]});
});
plate('shield',(b)=>{
  b.solid('M0.500 -18 Q6 -14.500 11.500 -14.800 Q12.500 6 1 19 Q-10.500 6 -10 -14.800 Q-5 -14.500 0.500 -18 Z',M,{vol:[11,-17,-9,16],deep:0.6,glint:0.5,inside(){ seam(b,'M8.500 -13 L10 -9',0.5); }});
  b.solid('M0.600 -14.800 Q5 -12 9 -12 Q9.600 4.600 0.900 14.600 Q-7.700 4.600 -7.500 -12 Q-4 -12 0.600 -14.800 Z','#9c2636',{vol:[9,-14,-7,13],deep:0.6,glint:0.16,rim:0,inside(){
    b.fill('M0.700 -16 L10 -14 V3 L0.700 16 Z','#2a0914',0.25); seam(b,'M-6 -7 L-3 -3 M5 5 L3.500 8.500',0.55); b.line('M-6 -6.500 L-3 -2.500','#b9707a',0.3,0.7); }});
  // the lantern, in worn brass
  b.line('M-1.800 -6.300 Q0.800 -10.500 3.400 -6.300',BR,0.9);
  b.solid('M-3.200 -6 H4.800 L5.600 2.500 L3.300 5.500 H-1.700 L-4 2.500 Z',BR,{vol:[5,-6,-4,5],deep:0.5});
  b.fill('M-1.700 -4 H3.300 L3.800 2 L2.400 3.700 H-0.800 L-2.200 2 Z','#2a1410'); b.shine(0.8,0,6,GLOW.amber,0.75); b.fill('M0.800 -3 Q2.900 0.200 0.800 2.700 Q-1.300 0.200 0.800 -3 Z','#ffe2a0');
  for (const [x,y] of [[-8.6,-12.8],[10.1,-12.8],[0.8,16.6],[-7.6,1.5],[9.3,1.5]]) rivet(b,x,y);
});

}

// ---------- Mage ----------
const VIOLET = '#5f46a6';
const HAIR = '#efe0f0';

const mageHead = (b, mood, hat = true) => {
  b.solid('M-9 -26 Q-23 -18 -20 -4 L-25 3 L-17 1.500 L-18 9 L-10 4 L-6 8 L-2 0 Z', HAIR, { sh: 4, li: 0, rim: 1.2, shade: '#a68fce', inside: () => b.line('M-12 -20 Q-18 -10 -17 -1 M-9 -16 Q-13 -6 -12 3 M-15 -14 Q-20 -6 -21 1', '#8f7ab8', 0.7) });
  face(b, { cls: 'mage', skin: '#f6c8a8', iris: ['#5a2aa8', '#c98bff'], mood, flick: true });
  // Fringe and side locks
  b.solid('M-14 -25 Q-17 -12 -11 1 Q-9 3 -7 7 Q-6 -1 -6.500 -8 Q-6 -13 -4 -16 L-1 -12.500 L1.500 -17 L6.500 -12.800 L9 -17.500 L12.500 -14.200 L15 -18 Q18 -13 17.500 -7 Q21.500 -14 20 -25 Z', HAIR, {
    sh: 1.8, li: 0, rim: 0, shade: '#b9a2dc', lw: 1.1,
    inside: () => { b.line('M-11 -19 Q-12.500 -9 -9 0 M-8.500 -19 Q-9.500 -9 -7.500 -1 M2 -22 L1.500 -18 M10 -22 L9.500 -18 M18.500 -20 Q19.500 -14 18 -10', '#a08bc4', 0.6); if (hat) b.fill('M-16 -28 H22 V-19.500 Q3 -15.500 -16 -19 Z', '#3d2a70', 0.75); }, // shadow of the hat
  });
  brows(b, 'mage', '#6d4a9c', mood);
};
for (const mood of MOODS) hero(`mage ${mood}`, (b) => mageHead(b, mood));

const star = (x, y, r) => `M${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2; const s = i % 2 ? r * 0.45 : r; return `${(x + Math.cos(a) * s).toFixed(2)} ${(y + Math.sin(a) * s).toFixed(2)}`; }).join(' L')} Z`;

// Brim centre at (0, 0)
hero('mage hat', (b) => {
  b.solid('M-30 5 Q-18 -7 2 -7.500 Q19 -7 27 -1 Q20 4.500 4 5.500 Q-14 6 -30 5 Z', VIOLET, { sh: 2.6, li: 1.2, rim: 1.1, inside: () => { b.fill('M-32 6 Q2 2 28 -2 L28 8 H-32 Z', '#281858', 0.75); b.line('M-27 3.800 Q-14 -4.500 3 -5.500 Q17 -5.800 25 -0.800', '#a48ae6', 0.45, 0.6); } });
  b.solid('M-16 -3 Q-12 -17 -13.500 -27 Q-14.500 -33 -21 -34 Q-10 -39 -1 -31 Q9 -20 17.500 -3.500 Q3 2 -16 -3 Z', VIOLET, {
    sh: 4.5, li: 1.6, rim: 1.3,
    inside: () => { b.line('M-13 -18 Q-5 -17 1 -21 M-12 -12.500 Q-6 -11.500 -2 -13 M-11 -30 Q-6 -27 1 -28 M9 -17 Q6 -14 2 -13.500', '#261650', 0.9, 0.9); b.line('M-13 -17 Q-5 -16 1 -20 M-12 -11.600 Q-6 -10.600 -2 -12.100 M-11 -29 Q-6 -26 1 -27', '#a48ae6', 0.4, 0.55); b.line('M4 -28 Q11 -19 15.500 -8', '#c5b0ff', 0.7, 0.45); b.fill('M-18 -9.500 Q2 -4 18 -10 V2 H-18 Z', '#33205f'); b.line('M-16 -9 Q2 -4 16 -9.500', GOLD, 1.3); },
  });
  b.shine(3, -5.5, 9, GLOW.violet, 0.8);
  b.solid('M3 -11 L7.500 -5.500 L3 0 L-1.500 -5.500 Z', GOLD, { sh: 1.2, rim: 0, lw: 1.1 });
  b.solid('M3 -8.500 L5.300 -5.500 L3 -2.500 L0.700 -5.500 Z', '#c79bff', { sh: 0, rim: 0, lw: 0, light: '#ffffff' });
});
// The bent tip hangs from (0, 0)
hero('mage hat tip', (b) => {
  b.solid('M6 -5 Q-6 -8 -13 0 Q-16 4 -15 9 Q-9 3 -2 4.500 Q4 5 7 2 Z', VIOLET, { sh: 2.2, li: 1.1, rim: 1 });
  b.line('M-14.500 8 V11.500', GOLD, 1);
  b.shine(-14.5, 15, 8, GLOW.amber, 0.7);
  b.solid(star(-14.5, 15, 4.4), '#ffd45e', { sh: 1, rim: 0, lw: 0.9 });
});


// Held at (0, 0)
hero('staff', (b) => {
  b.solid('M-1.700 15 L-1.900 -20 Q-3.500 -27 -1.500 -31 L2 -30 Q0.800 -26 2 -20 L1.600 15 L0 18 Z', '#8a5a3c', { sh: 1.2, li: 0.6, rim: 0.7, lw: 1.1 });
  b.line('M-1.700 -6 L1.700 -8 M-1.700 -3 L1.700 -5 M-1.700 4 L1.700 2', GOLD, 1.2);
  b.solid('M-2.500 -29 Q-11 -34 -9 -44 Q-7 -50 0 -52 Q-4.500 -46 -4 -41 Q-3 -35 2 -33 Q8.500 -34 10 -41 Q10.500 -45 8.500 -49 Q15.500 -44 13.500 -36.500 Q11 -29.500 2 -28.500 Z', GOLD, { sh: 2, li: 0.9, rim: 0.8, lw: 1.2 });
});
hero('staff light', (b) => {
  b.shine(0, 0, 15, GLOW.violet, 0.9);
  b.solid('M0 -7.500 L4.800 -2.500 L3.800 4 L0 7 L-3.800 4 L-4.800 -2.500 Z', '#b685ff', { sh: 0, li: 1.2, rim: 0, lw: 1, light: '#ffffff', line: '#46208a', inside: () => { b.fill('M0 -8 L0 8 L-6 4 V-4 Z', '#8a55ea'); b.fill('M0 -4.500 L2 0 L0 4.500 L-2 0 Z', '#fff3d0'); } });
});

// ---------- Archer ----------
const GREEN = '#3f9a62';
const LEATHER = '#8d5733';

for (const mood of MOODS) hero(`archer ${mood}`, (b) => {
  // The hood from behind: close to the head, with a soft tip that hangs back and folds that run towards it
  b.solid('M-9 4 Q-19 -2 -19.500 -14 Q-20 -20 -25 -22 L-33 -21 Q-29 -31 -17 -33.500 Q-8 -41 4 -40.500 Q19 -39.500 23.500 -26 Q26 -9 15 4 Z', GREEN, {
    sh: 4.5, li: 1.6, rim: 1.4, rimColor: '#ffe39a',
    inside: () => b.line('M-15 -29 Q-22 -27.500 -28 -23.500 M-13 -33 Q-19 -24 -17 -13 M-17.500 -9 Q-14 -2 -7 2.500', '#123f30', 0.8),
  });
  b.fill('M-8 2 Q-15 -7 -13 -19 Q-8 -29 5 -29 Q17 -29 21.500 -18 Q23 -4 13 4 Z', '#143329'); // inside of the hood
  face(b, { cls: 'archer', skin: '#f2c096', iris: ['#0b6f7c', '#63f0e2'], mood });
  if (mood !== 'sad') b.line('M-4.500 -4.600 L-3.300 -4.300 M-2.800 -2.900 L-1.600 -2.600 M-1.500 -5 L-0.300 -4.700', '#c4774f', 1.1); // freckles
  // Fringe, swept to the front, and a loose lock before the ear
  b.solid('M-13 -10 Q-14.500 -26 2 -29 Q19 -28 20.500 -13 L17.800 -8 Q18 -13 15 -16.500 Q15 -13.500 13 -12.500 Q12.500 -17 9 -19.500 Q8.500 -14 3 -11.500 Q4.500 -15.500 2.500 -18.500 Q-0.500 -13.500 -6 -12 Q-5.500 -5 -9 2.500 Q-13.500 -3 -13 -10 Z', '#d2692e', {
    sh: 1.5, li: 0.9, rim: 0, lw: 1.1, light: '#f5a55a', shade: '#93391f',
    inside: () => { b.line('M-10.500 -14 Q-9.500 -6 -9.500 -1 M-3 -21 Q-4 -17 -7 -14.500 M6 -23 Q6.500 -18 5 -14.500 M13 -22 Q16 -19 17.500 -14', '#7a2c18', 0.6); b.line('M-11.500 -11 Q-11 -5 -10 0 M10 -20 Q12 -17 13.500 -14.500 M-1 -22 Q-2 -18 -4 -15.500', '#ffc27a', 0.4, 0.8); b.fill('M-16 -32 H23 V-22 Q4 -25 -10 -17 L-16 -12 Z', '#5e2420', 0.55); },
  });
  brows(b, 'archer', '#6a2414', mood);
  // Front edge of the hood: broad over the head, thin along the cheeks, with a point above the brows
  b.solid('M-7 4.500 Q-18 -5 -16 -20 Q-11 -34 4 -35.500 Q14 -36 20 -29 Q25.500 -21 24 -11 Q22 0 14.500 4.500 Q20.500 -4 20.800 -13 Q20 -21.500 15 -24.500 L10.800 -19.500 Q6.500 -26.500 -1.500 -25.500 Q-11 -23 -12.300 -12.500 Q-12.500 -3 -7 4.500 Z', mix(GREEN, '#d8f0a0', 0.22), {
    sh: 1.4, li: 1.2, rim: 0.9, lw: 1.2, inside: () => b.line('M-3 -34 Q-6 -30 -5.500 -25.500 M17.500 -31 Q15.500 -28 16 -24.500', '#1c4d38', 0.7),
  });
  b.line('M-8.500 0.500 Q-13.300 -6 -12.900 -13 Q-11.300 -24 -1.500 -26.700 Q6.500 -27.500 10.600 -21.500 L14.700 -26 Q20.400 -23.500 21.500 -14', GOLD, 1.3);
  b.solid('M10.800 -30 Q15 -26 10.800 -19 Q6.800 -26 10.800 -30 Z', '#7ff0d8', { sh: 0.9, li: 0.7, rim: 0, lw: 1, shade: '#23958f', light: '#e4fff8', inside: () => b.line('M10.800 -29 V-21', '#1b6a66', 0.7) }); // a leaf of glass
});

hero('scarf', (b) => { // flows back from (0, 0)
  b.solid('M4 -3 Q-6 -5 -13 -1 Q-20 3 -28 -1 L-25 4 L-30 7 Q-20 10 -12 5 Q-5 2 4 4 Z', '#23b5b0', { sh: 2.2, li: 1, rim: 0, light: '#a6fff0', shade: '#146a80', inside: () => b.line('M2 1 Q-6 -2 -12 2 Q-18 6 -25 4', '#146a80', 0.9) });
});
hero('archer cape', (b) => {
  b.solid('M-5 -1 L6 -1 Q4 8 4 14 L-1 21 L-4 15 L-15 21 L-13 13 Q-10 6 -5 -1 Z', '#2c6e50', { sh: 3, li: 0.8, rim: 1.4, rimColor: '#ffe39a', inside: () => b.fill('M1 0 Q-2 9 -4 20 L-1 20 Q2 9 4 0 Z M-3 1 Q-7 9 -11 20 L-8 20 Q-4 9 0 1 Z', '#153f3c', 0.8) });
});
hero('quiver', (b) => {
  for (const [x, y] of [[-3, -18], [0.5, -21], [4, -17.5]]) { b.line(`M${x} -8 V${y + 5}`, '#ead9b8', 1.3); b.solid(`M${x} ${y} L${x + 2.4} ${y + 3} V${y + 8} L${x} ${y + 6.5} L${x - 2.4} ${y + 8} V${y + 3} Z`, '#3fd8d2', { sh: 0.8, li: 0.6, rim: 0, lw: 0.9 }); }
  b.solid('M-5.500 -11 L6 -11 L4.500 10 L-4 10 Z', LEATHER, { sh: 2.6, li: 1, rim: 1, inside: () => { b.fill('M-7 -12 H8 V-8 H-7 Z', GOLD); b.fill('M-7 4 H8 V6.500 H-7 Z', '#5a3020'); } });
});
hero('bow', (b) => { // grip at (0, 0), string side at the back
  b.shine(3, 0, 20, GLOW.cyan, 0.35);
  for (const s of [-1, 1]) {
    b.solid(`M0 ${s * 2} Q9 ${s * 9} 3 ${s * 19} Q1 ${s * 23} -5 ${s * 27} Q-4 ${s * 21} -2.500 ${s * 18} Q1 ${s * 9} -3 ${s * 2} Z`, '#b56a35', { sh: 1.4, li: 1, rim: 0.7 });
    b.solid(`M4.200 ${s * 6} L10.500 ${s * 11} L4 ${s * 15.5} Z`, GOLD, { sh: 1, rim: 0, lw: 1 });
    b.line(`M2.300 ${s * 6} Q4 ${s * 12} 0 ${s * 19}`, '#7dfbee', 1.3);
  }
  b.solid('M-3.200 -4.500 H3.400 V4.500 H-3.200 Z', '#50301f', { sh: 1, rim: 0, lw: 1 });
  b.oval(2.6, 0, 1.4, 1.4, '#c9fff6');
});
hero('arrow', (b) => {
  b.line('M-22 0 H6', '#4a2a1c', 2.8); b.line('M-22 0 H6', '#f0dfbd', 1.5);
  b.solid('M5 -4 L14 0 L5 4 L7 0 Z', '#d9f6f4', { sh: 0, rim: 0, lw: 1, line: '#1b5a66' });
  b.solid('M-16 0 L-20 -4 H-26 L-22.500 0 L-26 4 H-20 Z', '#3fd8d2', { sh: 0, rim: 0, lw: 0.9 });
});

// ---------- Rogue ----------
// Spiky rose hair, a paper fox mask pushed up on the head, a dark suit with pale wraps, and two short blades.
const ROSE = '#dd5480';
const SUIT = '#4a4f68';
const PAPER = '#efe2ca';
const DEEP_ROSE = '#8a2450';

for (const mood of MOODS) hero(`rogue ${mood}`, (b) => {
  b.solid('M-4 -30 L-19 -33 L-15 -26 L-29 -23 L-19 -17 L-31 -9 L-19 -8.500 L-26 1 L-14 -2 L-13 5 L-3 0 L4 -20 Z', ROSE, { sh: 4, li: 1.6, rim: 1.1, shade: DEEP_ROSE, light: '#ffb7cc', inside: () => b.line('M-7 -26 L-20 -21.500 M-8 -17 L-23 -11 M-7 -8 L-19 -2.500 M-9 -22 L-24 -21.500 M-9 -13 L-24 -9 M-9 -4 L-20 0 M-8 0 L-14 4', DEEP_ROSE, 0.7) }); // hair at the back
  face(b, { cls: 'rogue', skin: '#f7cba6', iris: ['#a35a00', '#ffd84a'], mood, flick: true });
  b.solid('M-14 -18 Q-15 -31 2 -33 Q19 -33 20 -17 L21.500 -9 L16.500 -14.500 L15 -9.500 L11.500 -16.500 L8 -11.500 L4 -17.500 L-2 -10.500 L-3.500 -16 L-7.500 -9 L-8 0 L-12.500 -5 Z', ROSE, {
    sh: 2, li: 1, rim: 0, lw: 1.1, shade: DEEP_ROSE, light: '#ffb7cc',
    inside: () => { b.fill('M-16 -34 H22 V-25 Q4 -20 -15 -20 Z', DEEP_ROSE, 0.75); b.line('M-10.500 -19 Q-11 -11 -10 -4 M-1 -21 Q-1.500 -17 -2.500 -14 M7 -22 Q8 -18 8 -15 M14 -22 Q15.500 -18 15.500 -13 M-12.500 -18 Q-13 -11 -12 -6 M3 -22 L3.500 -18 M17.500 -20 Q18.500 -16 19.500 -12', DEEP_ROSE, 0.65); b.line('M-9 -19 Q-9.500 -13 -8.800 -8 M9.500 -21 Q11 -18 10.500 -15.500', '#ffc2d2', 0.45, 0.8); },
  });
  brows(b, 'rogue', '#7d1f49', mood);
  // The mask, tipped back. Its ears make the outline of the rogue.
  b.at(-2, -27.5, -0.3, () => {
    b.line('M-14 1 L-19 5 M13 0 L19 4', DEEP_ROSE, 2);
    b.solid('M-15 -3 L-18 -23 L-7 -13.500 Q0 -15.500 7 -13.500 L18 -23 L15 -3 Q10 4 3 6 L0 9.500 L-3 6 Q-10 4 -15 -3 Z', PAPER, {
      sh: 3.4, li: 1.2, rim: 1.1, shade: '#c9a9a4', light: '#ffffff',
      inside: () => {
        b.fill('M-15.500 -10 L-16.300 -19 L-10 -13 Z M15.500 -10 L16.300 -19 L10 -13 Z', ROSE);
        b.fill('M0 -13 L2.500 -7 L0 -1.500 L-2.500 -7 Z', '#d63a62');
        b.line('M-13 1 L-7 2.300 M-12 3.200 L-6.500 3.800 M13 1 L7 2.300 M12 3.200 L6.500 3.800', '#b52d50', 0.9); b.fill('M-10 -11.500 Q-6 -10 -3.500 -6.500 Q-7 -8.500 -11.500 -8 Z M10 -11.500 Q6 -10 3.500 -6.500 Q7 -8.500 11.500 -8 Z', '#b52d50'); b.line('M7 -14 L8.500 -11 L6.500 -9.500 M-14.500 -6 L-12.500 -4.500', '#7d675c', 0.45); b.line('M0 -1 V5', '#a98890', 0.5);
      },
    });
    b.fill('M-12 -7 Q-7 -7.500 -3.200 -2.300 Q-8.500 -2 -12 -7 Z M12 -7 Q7 -7.500 3.200 -2.300 Q8.500 -2 12 -7 Z', '#1f1426'); b.line('M-9.500 -5.500 L-6 -3.800 M9.500 -5.500 L6 -3.800', '#ffcf5a', 0.7); // narrow eyes
    b.oval(0, 6.6, 1.6, 1.3, '#33223c');
  });
});

hero('rogue ribbons', (b) => { // the ribbons of the mask, back from (0, 0)
  b.solid('M3 -2 Q-7 -6 -14 -2 Q-20 1 -28 -4 L-26 1 L-31 2 Q-20 7 -12 2.500 Q-5 0 3 2 Z', '#d63a62', { sh: 1.8, li: 0.9, rim: 0, shade: '#7d1f49', light: '#ff9db8' });
  b.solid('M3 -1 Q-4 3 -9 8 Q-14 12 -22 11 L-18 15 L-22 18 Q-11 17 -5 10 Q-1 5 4 3 Z', '#d63a62', { sh: 1.6, li: 0.8, rim: 0, shade: '#7d1f49', light: '#ff9db8' });
});
hero('rogue cape', (b) => { // two long tails
  b.solid('M-5 -1 L7 -1 Q7 7 11 15 L4 14 L2 20 L-2.500 11 L-10 24 L-12 17 L-21 21 Q-12 9 -5 -1 Z', DEEP_ROSE, { sh: 3, li: 0.8, rim: 1.3, inside: () => b.fill('M1 0 Q-3 9 -9 21 L-6 19 Q0 10 4 0 Z M-3 1 Q-9 10 -18 19 L-14 17 Q-6 10 0 1 Z', '#5a1440', 0.8) });
});
hero('dagger', (b) => { // held at (0, 0), blade up, edge to the front
  b.shine(1, -13, 14, GLOW.rose, 0.45);
  b.solid('M-3 -4 L-3.600 -14 Q-3 -22 3.500 -27.500 Q6.500 -17 3.400 -4 Z', '#d5dcec', { sh: 0, li: 0, rim: 0.9, inside: () => { b.fill('M1 -30 Q8 -18 4 -3 L0.600 -3 Q3 -16 1 -30 Z', '#ffffff', 0.9); b.fill('M-4 -3 V-13 L-1 -3 Z', '#8b93b4'); } });
  b.solid('M-6 -5.500 L6 -5.500 L5 -2 L-5 -2 Z', ROSE, { sh: 1.2, rim: 0.4, lw: 1, shade: DEEP_ROSE });
  b.solid('M-1.700 -2.500 H1.700 V5 H-1.700 Z', '#33223c', { sh: 0.6, rim: 0, lw: 1 });
  b.oval(0, 6.4, 2, 2, '#ffd27a');
});

// ---------- Berserker ----------
// Broad and wild: a storm-grey mane, a pale fur over the shoulders, war paint, worn leather, and an axe as big as they are.
const MANE = '#7d7690';
const DEEP_MANE = '#3a3355';
const FUR = '#cdbb9f';
const HIDE = '#7a4b34';
const IRON = '#87909c';
const PAINT = '#7fd0f2';
const TAN = '#d99a6c';

for (const mood of MOODS) hero(`berserker ${mood}`, (b) => {
  const mane = { shade: DEEP_MANE, light: '#c9c2dc' };
  b.solid('M4 -36 Q-12 -43 -22 -32 Q-30 -27 -27.500 -17 Q-35 -12 -32 -2 L-26 -6 Q-30 5 -24 14 L-18.500 6 Q-18 13 -11.500 17 L-9 8 L-2 10 L2 -4 L14 -30 Z', MANE, { ...mane, sh: 5, li: 1.8, rim: 1.4 });
  b.line('M-16 -28 Q-24 -24 -23 -15 M-19 -18 Q-27 -11 -26 -6 M-17 -8 Q-23 -1 -20 6 M-13 -2 Q-15 5 -12 11 M-12 -31 Q-21 -29 -24.500 -21 M-21 -24 Q-30 -17 -30 -7 M-20 -4 Q-26 2 -24 9', DEEP_MANE, 0.9, 0.85); b.line('M-14 -30 Q-22 -26 -21.500 -17 M-18 -15 Q-25 -9 -24.500 -4 M-15 -5 Q-20 1 -18 7', '#b9b0d0', 0.4, 0.7);
  face(b, { cls: 'berserker', skin: TAN, iris: ['#1d4f8a', '#9fe4ff'], mood });
  b.line('M-7 -4.600 L-0.500 -2.400 M-7.600 -1.200 L-2 0.600', PAINT, 1.9); // war paint on the cheek
  b.line('M12.800 -5.200 L17.300 -6.600', PAINT, 1.7);
  b.solid('M-15 -12 Q-20 -28 -8 -35 Q-3 -43 8 -42.500 L4.500 -38.500 Q14 -43 22 -37 L16 -35 Q24 -31 23 -18 L20 -8 L17 -17.500 L13.500 -20 L10.500 -15.500 L6.500 -21 L2 -15.500 L-1.500 -20 L-6 -12 L-8.500 -1.500 L-13 -6 Z', MANE, {
    ...mane, sh: 2.4, li: 1.4, rim: 0, lw: 1.2,
    inside: () => {
      b.fill('M-2 -44 Q-9 -34 -8 -24 L-1 -24 Q0 -34 8 -43 Z', '#ece4ea', 0.9); // a white streak
      b.fill('M-17 -24 Q4 -30 24 -25 L24 -21 Q4 -25 -17 -18 Z', DEEP_MANE, 0.6);
      b.line('M4 -26 Q5 -33 11 -38 M12 -27 Q14 -33 18 -35 M-12 -24 Q-13 -30 -8 -34 M8 -26 Q9 -32 14 -36 M17 -26 Q18 -30 21 -32 M-12 -17 Q-12.500 -11 -10.500 -5', DEEP_MANE, 0.75, 0.85); b.line('M-6 -28 Q-6 -35 -1 -40 M-3.500 -28 Q-3 -35 3 -40', '#9f97b4', 0.5, 0.8);
    },
  });
  b.line('M-15.500 -20.500 Q3 -27 21 -21.500', lineOf(HIDE), 4.6); b.line('M-15.500 -20.500 Q3 -27 21 -21.500', '#94603f', 2.8); // a strap keeps it out of the eyes
  b.solid('M6 -28 L10.500 -24.500 L8.500 -19.500 L4 -19.500 L2 -24.500 Z', IRON, { sh: 1.4, li: 0.8, rim: 0, lw: 1 });
  brows(b, 'berserker', '#2f2945', mood);
  // One braid in front of the ear, with a bone ring
  b.solid('M-13 -7 L-7.500 -5 L-8.500 1 L-7 4 L-9.500 8 L-9 13 L-12.500 9.500 L-14.500 4 L-12.500 0 Z', MANE, { ...mane, sh: 1.6, li: 0.8, rim: 0.6, lw: 1.1, inside: () => b.line('M-14 0.500 L-7 -1.500 M-14 5 L-6 3', DEEP_MANE, 1.1) });
  b.solid('M-13.500 6 L-7.500 5 L-7.500 8 L-13 9 Z', '#f0e2c4', { sh: 0.8, li: 0, rim: 0, lw: 0.9 });
});

hero('berserker cape', (b) => { // the rest of the fur, torn at the end
  b.solid('M-9 -3 L8 -3 Q8 7 10 15 L4 13 L3 20 L-3 15 L-7 23 L-11 16 L-19 21 L-18 13 L-26 13 Q-16 7 -9 -3 Z', '#8d7560', { sh: 4, li: 1.2, rim: 1.3, inside: () => b.line('M-4 3 L-9 13 M1 5 L-1 14 M-10 6 L-17 13', '#59443e', 1.5) });
});
hero('berserker fur', (b) => { // over both shoulders, wider than the head
  b.solid('M-22 -1 L-27 -6 L-21 -8 L-22 -14 L-14 -12 Q1 -17 15 -12 L22 -14 L22 -8 L28 -5 L23 -1 L25 5 L18 3 L16 8 L11 3 L6 7 L2 3 L-3 7 L-8 3 L-13 8 L-16 3 L-24 6 Z', FUR, {
    sh: 3.6, li: 1.5, rim: 1.3, shade: '#8e7670', light: '#f6ead0',
    inside: () => { b.line('M-18 -6 L-20.500 1 M-15 -7 L-16 0 M-13 -4 L-14 4 M-9 -8 L-10.500 -1 M17 -6 L19.500 1 M14.500 -7 L16 -1 M12 -4 L13.500 4 M8 -8 L9.500 -2 M-6 -3 L-7 4 M-2 -8 V-2 M3 -7 L3 0 M6 -2 L6 4 M-23 -4 L-24.500 0 M23 -5 L24.500 -1', '#7d655c', 0.7); b.line('M-17 -8 L-19 -3 M-11 -8 L-12 -2 M-4 -9 L-5 -4 M5 -9 L6 -4 M12 -8 L13.500 -3 M19 -7 L21 -3', '#fff6e2', 0.45, 0.8); },
  });
});
hero('berserker shoulder', (b) => { // the fur over the near shoulder, on top of the arm
  b.solid('M-9 5 L-14 3 L-10.500 0 L-14.500 -5 L-8.500 -5.500 L-8 -10.500 L-3 -8 L2 -11 L4 -6.500 L10 -6 L7 -2 L9.500 3 L4 2 L2.500 7.500 L-1.500 4 L-5 8.500 Z', FUR, {
    sh: 3, li: 1.4, rim: 1.2, shade: '#8e7670', light: '#f6ead0', inside: () => { b.line('M-8 -3 L-9.500 3 M-5 -6 L-6 -1 M-3 0 L-3.500 5 M-1 -7 L-1.500 -2 M1.500 -1 L1.500 4 M4 -4 L5 0 M7 -4 L6 -1 M-11 -3 L-11.500 0', '#7d655c', 0.7); b.line('M-7 -7 L-8 -3 M0 -8 V-4 M5 -5.500 L6 -3', '#fff6e2', 0.45, 0.8); },
  });
});
hero('axe', (b) => { // held at (0, 0), blade up, edge to the front
  b.shine(8, -39, 20, GLOW.ice, 0.35);
  b.solid('M-2.200 16 L-2.400 -46 L2.400 -46 L2.200 16 Z', '#71492f', { sh: 1.4, li: 0.7, rim: 0.7, lw: 1.2 });
  b.line('M-2 -4 L2 -7 M-2 1 L2 -2 M-2 6 L2 3 M-2 11 L2 8', '#c9a06c', 1.5);
  b.solid('M-2 -44 L-11 -40 L-13.500 -34 L-9 -34.500 L-2 -31 Z', IRON, { sh: 1.8, li: 1, rim: 0.9 }); // spike at the back
  b.solid('M1 -47 L9 -48 Q15 -52 19 -57 Q27 -39 18 -20 Q14 -25 8 -28 L1 -29 Z', IRON, {
    sh: 3.4, li: 0, rim: 0, light: '#dbe6f0',
    inside: () => {
      b.fill('M19 -59 Q12 -50 13.500 -38 Q14 -27 19 -18 L30 -18 V-59 Z', '#c9d8e6'); // the ground edge
      b.fill('M20 -60 Q17 -49 18.500 -38 Q18.500 -27 19 -16 L30 -18 V-59 Z', '#ffffff', 0.75);
      b.line('M4 -44 L8 -40 M5 -33 L9 -35', '#565d70', 1.2);
      b.oval(6, -30, 3.2, 1.8, '#8a5a48', 0.7); // rust
    },
  });
  b.fill('M24.600 -45 L20.200 -43.200 L24.800 -41.400 Z', '#1d2338'); // a notch
  b.solid('M-4 -46 H4.500 V-30 H-4 Z', '#5d6474', { sh: 1.6, li: 0.9, rim: 0.5, lw: 1.1 });
  b.line('M0.200 -43 V-33', PAINT, 1.4);
  b.solid('M-3 14 H3 L2 19 H-2 Z', IRON, { sh: 0.9, rim: 0, lw: 1 });
});

// ---------- Witch ----------
// Bent and wild where the mage is tall and tidy: a crooked mossy hat with glowing mushrooms, dark tangled hair,
// a torn dress and a bubbling flask on the belt.
const MOSSY = '#46663a';
const PLUM = '#6d3a78';
const TANGLE = '#43305c';
const VENOM = '#b4f25a';
const PALE = '#ecd2bd';

// A mushroom that stands on (0, 0).
const mushroom = (b, x, y, size, turn) => b.at(x, y, turn, () => {
  b.ctx.scale(size, size);
  b.shine(0, -6, 11, GLOW.venom, 0.75);
  b.solid('M-1.500 1 L-1.200 -4 H1.200 L1.700 1 Z', '#efe6c8', { sh: 0.7, li: 0, rim: 0, lw: 0.9 });
  b.solid('M-5 -3.500 Q-4.500 -10.500 0.300 -10.500 Q5 -10 5 -3.500 Q0 -2 -5 -3.500 Z', VENOM, { sh: 1.500, li: 1, rim: 0, lw: 1, shade: '#4f9a3c', light: '#f7ffd0', inside: () => { b.oval(-1.500, -7.500, 1, 0.900, '#fbffe0'); b.oval(2, -5.500, 0.800, 0.700, '#fbffe0'); } });
});

const witchHead = (b, mood, hat = true) => {
  b.solid('M-8 -27 Q-23 -24 -21 -12 L-28 -7 L-21 -5 L-29 4 L-19 2 L-23 11 L-13 6 L-11 12 L-5 4 L-1 0 Z', TANGLE, { sh: 4, li: 0, rim: 1.3, rimColor: '#c9f07a', shade: '#261a3c', inside: () => b.line('M-12 -22 L-19 -9 L-23 0 M-10 -14 L-17 -2 M-9 -6 L-15 5 M-7 0 L-11 8', '#7c5fa0', 0.55, 0.7) });
  face(b, { cls: 'witch', skin: PALE, iris: ['#2f6d1e', '#c6f55a'], mood, flick: true });
  if (mood !== 'sad') b.line('M-4 -3.500 L-1 -2.700 M-3.300 -1.800 L-0.600 -1.200', '#7d9a4a', 1.100); // two strokes of paint
  b.solid('M-14 -26 Q-19 -12 -13 -2 L-15 4 L-9 1 L-7.500 8 Q-5 -1 -7 -8 Q-6.500 -13 -4.500 -15 L-3 -10.500 L1 -17.500 L4 -15 L8.500 -19 L11 -14.500 L15 -19 Q19 -12 17.800 -5 L21 1 Q23.500 -13 20 -26 Z', TANGLE, {
    sh: 1.800, li: 1, rim: 0, lw: 1.100, shade: '#261a3c', light: '#7c5fa0',
    inside: () => { b.line('M-11 -18 Q-13 -8 -10 0 M17 -20 Q20 -12 19.500 -5', '#8fbf4e', 1.300); if (hat) b.fill('M-16 -29 H23 V-19 Q3 -15 -16 -18 Z', '#1c1430', 0.600); },
  });
  brows(b, 'witch', '#2a1b3c', mood);
};
for (const mood of MOODS) hero(`witch ${mood}`, (b) => witchHead(b, mood));
hero('witch bare', (b) => {
  witchHead(b, 'sad', false);
  const crown = 'M-15.500 -15 L-20 -23 L-14.500 -26 L-15 -34 L-7 -33 L-3 -40 L3 -35 L11 -38 L12.500 -32 L20 -30 L18 -25 L21 -16';
  b.solid(`${crown} Q15 -22 9 -20.500 Q2 -22 -5 -19 Q-11 -18 -15.500 -15 Z`, TANGLE, { sh: 0, li: 1.400, rim: 1.200, light: '#7c5fa0', lw: 0, glint: 0.1, deep: 0.1 });
  b.line(crown, lineOf(TANGLE), 1.300);
});

// Brim centre at (0, 0). The brim hangs at the back, the crown kinks twice.
hero('witch hat', (b) => {
  b.solid('M-35 9 Q-31 0 -20 -4 Q0 -10 20 -7 Q30 -5 35 -9 Q33 0 26 3 L22.500 1.500 L18 5 Q0 8 -16 6.500 L-20 10.500 L-24 7.500 Q-30 7 -35 9 Z', MOSSY, { sh: 2.600, li: 1.200, rim: 1.300, rimColor: '#ffe39a', inside: () => b.fill('M-37 11 Q-20 1 2 2 Q20 2 36 -7 L34 9 H-37 Z', '#141f13', 0.750) });
  b.solid('M-17 -3 Q-15 -13 -18 -20 L-10 -27 Q-13 -33 -9 -38 Q0 -41 5 -34 L9 -24 L13.500 -19 Q15 -11 18 -4.500 Q2 1.500 -17 -3 Z', MOSSY, {
    sh: 4.500, li: 1.600, rim: 1.400, rimColor: '#ffe39a',
    inside: () => {
      b.line('M-17 -20 Q-6 -16 2 -20 M-10 -27 Q-2 -23.500 5 -26 M13 -19 Q8 -16 5 -16 M-14 -14 Q-9 -12 -6 -13 M-9 -33 Q-4 -31 2 -33', '#17240f', 0.950, 0.900); b.line('M-17 -19 Q-6 -15 2 -19 M-10 -26 Q-2 -22.500 5 -25', '#9cc27a', 0.4, 0.6); b.line('M6 -30 L9 -22 L13 -16 L15.500 -8', '#cfe8a0', 0.6, 0.45);
      b.solid('M-6 -20 L3 -21.500 L4 -14 L-4.500 -13 Z', PLUM, { sh: 1, li: 0, rim: 0, lw: 0.900 }); // a patch
      b.line('M-7 -18 L-4.500 -18 M-0.500 -22.500 V-20 M2.500 -17.500 H5 M-1 -14.500 V-12', '#d9c489', 1);
      b.fill('M-20 -10 Q0 -4.500 20 -11 V3 H-20 Z', '#3a1f4c'); b.line('M-17 -9.500 Q0 -4.500 17 -10.500', '#a673c0', 1.300);
    },
  });
  mushroom(b, 12.500, -5.500, 1.150, 0.150);
  mushroom(b, 20, -5, 0.800, 0.450);
  mushroom(b, -22, -1.500, 0.900, -0.350);
});
// The end of the hat hangs from (0, 0), crooked, with a small bell of glass.
hero('witch hat tip', (b) => {
  b.solid('M-7 3 Q-6 -8 4 -9 Q13 -10 16 -3 L22 2 L19.500 9 Q16.500 3.500 11.500 2.500 L6 5 Q0 7 -7 3 Z', MOSSY, { sh: 2.200, li: 1.200, rim: 1.100, rimColor: '#ffe39a', inside: () => b.line('M4 -8 Q3 -2 6 4 M13 -7 Q11 -3 12 2', '#22301f', 1.200, 0.900) });
  b.line('M19.600 7.500 V12', '#d9c489', 1);
  b.shine(19.600, 15.500, 9, GLOW.venom, 0.800);
  b.solid('M19.600 10.500 Q24 14 22.800 18 Q19.600 20.500 16.400 18 Q15.200 14 19.600 10.500 Z', VENOM, { sh: 1.200, li: 0.800, rim: 0, lw: 1, shade: '#4f9a3c', light: '#ffffff' });
});

hero('witch cape', (b) => { // a shawl of leaves and rags
  b.solid('M-6 -1 L7 -1 Q6 7 9 13 L4 12 L4 20 L-1 15 L-5 23 L-8 16 L-15 21 L-14 14 L-21 15 Q-11 8 -6 -1 Z', '#34502f', { sh: 3.500, li: 0.900, rim: 1.300, rimColor: '#ffe39a', inside: () => b.line('M0 1 Q-2 9 -5 18 M4 1 Q3 8 4 14 M-3 1 Q-8 10 -14 15', '#1c2d1c', 1.300) });
});
// Held at (0, 0). A branch that grew the way it wanted, with roots around a light.
hero('branch', (b) => {
  b.solid('M-1.500 17 L-2.500 6 L0 -4 L-3.500 -15 L-0.500 -24 Q-8 -27 -9.500 -35 L-6 -32.500 Q-7 -42 1 -47 L-1.500 -41 Q-2 -34 2.500 -29 Q7.500 -31 8 -38 L6 -43.500 Q13 -40 12 -32.500 L16.500 -34 Q13 -25 3.500 -22.500 L1 -15 L3.800 -4 L1.200 6 L2 17 L0 20 Z', '#6b4a3a', { sh: 1.500, li: 0.800, rim: 0.900, lw: 1.200, inside: () => b.line('M0 14 L-0.800 6 L1.800 -4 L-1.200 -15 L1.500 -23', '#3b2630', 0.900) });
  b.solid('M2 -9 Q8 -13 10 -9 Q8 -5 2 -6.500 Z', '#7fae4a', { sh: 1, li: 0.600, rim: 0, lw: 0.900 }); // a leaf
  b.line('M-3 1.500 L2.800 -0.500 M-3 4.500 L2.500 2.500', '#a673c0', 1.500);
});
hero('branch light', (b) => {
  b.shine(0, 0, 16, GLOW.venom, 0.900);
  b.solid('M0 -6 Q6 -5.500 6 0 Q6 5.500 0 6 Q-6 5.500 -6 0 Q-6 -5.500 0 -6 Z', VENOM, { sh: 1.800, li: 1, rim: 0, lw: 1, shade: '#5aa83a', light: '#ffffff', line: '#2a4a1c', inside: () => { b.oval(1, 0.500, 2.300, 2.500, '#fbffd8'); b.oval(-2.800, 2.500, 1, 1, '#e8ffb0'); } });
});

// ---------- Hunter ----------
// Weathered and patient: a trapper's hat of rust-red fur with brass snow goggles, a grey beard, a thick fur collar on a slate coat,
// and a belt full of traps and flasks. The crossbow is as long as the hunter is tall.
const SLATE = '#4d6a8a';
const RUST = '#b5633a';
const DEEP_RUST = '#6e3126';
const BRASS = '#d9a44a';
const FROSTY = '#9aa3b2'; // the beard
const DEEP_FROSTY = '#565c76';
const RIME = '#bfeaff';

for (const mood of MOODS) hero(`hunter ${mood}`, (b) => {
  const fur = { shade: DEEP_RUST, light: '#e8a672' };
  b.solid('M-9 -18 Q-21 -16 -20 -4 L-24 2 L-18 3 L-19 9 L-13 6 L-9 9 L-6 2 L-4 -12 Z', RUST, { ...fur, sh: 3.400, li: 1.300, rim: 1.300, inside: () => b.line('M-15 -11 L-17 -3 M-11 -7 L-13 3 M-18 -8 L-20 0 M-13 -13 L-15 -5 M-9 -5 L-9.500 4', DEEP_RUST, 0.700) }); // ear flap
  face(b, { cls: 'hunter', skin: '#e0ab80', iris: ['#2c5a86', '#a8e2ff'], mood });
  // The beard leaves the mouth free
  b.solid('M-9.500 -12 L-6.500 -11 Q-5 -4 1 -3.200 Q4 -5.400 8.600 -4 Q12.600 -5.400 15 -3.600 Q18 -5 18.600 -10 L20 -5 Q20 2 16.500 5 L15.500 9 L11.500 7.500 L8.500 11.500 L5 8 L0.500 10 L-1 6.500 L-6 6 Q-10.500 -2 -9.500 -12 Z M4 -2.400 Q8.600 -3.600 13.400 -2.600 Q12.800 2.300 8.600 2.300 Q4.800 2.200 4 -2.400 Z', FROSTY, {
    sh: 2.200, li: 1, rim: 0, lw: 1, shade: DEEP_FROSTY, light: '#dfe6ee', inside: () => b.line('M-5 -3 L-2 4 M1 0 L2.500 6.500 M8.600 4.500 V8.500 M14.500 0.500 L13 5.500 M-7.500 -6 L-6 2 M-1.500 -1 L0.500 6 M5.500 3.500 L5.500 7 M11.500 3.500 L11 7 M17.500 -4 L16.500 3', DEEP_FROSTY, 0.6),
  });
  if (mood !== 'blink') { b.clip('M4 -2.400 Q8.600 -3.600 13.400 -2.600 Q12.800 2.300 8.600 2.300 Q4.800 2.200 4 -2.400 Z', () => { b.fill('M0 -6 H18 V5 H0 Z', mix('#e0ab80', '#8c3a62', 0.300)); if (mood === 'sad') b.line('M5.500 0.600 Q8.400 -1.600 11.500 0.200', '#4a2433', 1.500); else MOUTHS.hunter(b, mood); }); }
  b.solid('M2.200 -0.600 Q4.500 -4.600 8.700 -2.700 Q12.500 -4.600 15.300 -1 Q12.500 0.600 8.800 -0.800 Q5 1.200 2.200 -0.600 Z', mix(FROSTY, '#ffffff', 0.12), { sh: 0.8, rim: 0, lw: 0.8, inside: () => b.line('M4 -1 L6.500 -2.200 M13.500 -1.200 L11 -2.300', DEEP_FROSTY, 0.5) }); // moustache
  brows(b, 'hunter', '#5d6076', mood);
  if (mood !== 'sad') b.line('M14.500 -17 L18 -4.500', '#b06a58', 1.300, 0.850); // an old scar over the far eye
  // The hat: a slate crown with a wide, shaggy brim
  b.solid('M-15 -19 Q-18 -38 2 -40 Q22 -39 21.500 -19 Z', SLATE, { sh: 4, li: 1.400, rim: 1.400, inside: () => b.line('M2 -41 V-28 M-8 -38 Q-11 -31 -10 -24 M13 -37 Q16 -31 15 -24', '#1a2742', 0.800) });
  b.solid('M-17 -14 L-21 -18 L-18 -21 L-21.500 -26 L-15.500 -26.500 L-14 -31 L-8 -28.500 L-3 -32.500 L1.500 -29 L8 -32.500 L11.500 -28.500 L18 -30.500 L18.500 -26 L25 -25 L22.500 -20 L25.500 -16 L20 -13.500 Q14 -17.500 8 -17.500 Q-3 -18 -9 -13.500 Z', RUST, {
    ...fur, sh: 3, li: 1.500, rim: 1.300, inside: () => b.line('M-14 -22 L-16 -18 M-7 -25 L-8.500 -20 M15 -24 L16.500 -19 M20 -22 L20.500 -18 M-11 -24 L-12.500 -18 M-3 -28 L-4 -23 M2.500 -21 V-18 M8 -21 V-18 M12 -21 L13 -17 M-17 -20 L-18 -17', DEEP_RUST, 0.700),
  });
  // Snow goggles, pushed up
  b.line('M-15.500 -23 Q3 -29 22 -23', '#3a2630', 3.200);
  for (const [x, r] of [[1.500, 5.600], [13.800, 5]]) {
    b.solid(new Path2D(`M${x - r} -26 a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 Z`), BRASS, { sh: 1.500, li: 0.900, rim: 0, lw: 1.100 });
    b.oval(x, -26, r * 0.660, r * 0.660, '#1f4a70'); b.oval(x + 0.400, -25.200, r * 0.500, r * 0.480, '#5fb8ea'); b.line(`M${x - 1.600} -27 L${x + 0.900} -28.600`, '#ffffff', 1.300);
  }
});

hero('hunter cape', (b) => { // the split end of the long coat
  b.solid('M-7 -1 L7 -1 Q8 8 9 17 L3.500 15 L2 21 L-3 17 L-8 23 L-11 16.500 L-19 19 Q-13 8 -7 -1 Z', '#3a4f70', { sh: 3.600, li: 0.900, rim: 1.300, inside: () => { b.line('M1 1 Q0 9 -2 17 M-3 1 Q-7 9 -10 16', '#22304e', 1.400); b.fill('M-20 17 L-11 13.500 L-8 20 L-3 14 L2 18 L3.500 12 L10 14 V26 H-22 Z', RUST, 0.900); } });
});
hero('hunter collar', (b) => { // thick fur around the neck
  b.solid('M-13 -1 L-17.500 -4 L-13.500 -7 L-14 -11.500 L-7 -10.500 Q1 -13 9 -10.500 L16 -11.500 L15 -7 L19 -3.500 L14 -1 L14.500 4 L9 2.500 L6 6 L2.500 2.500 L-2 6 L-5 2.500 L-10.500 4.500 Z', RUST, {
    sh: 2.900, li: 1.300, rim: 1.200, shade: DEEP_RUST, light: '#e8a672', inside: () => b.line('M-10 -5 L-11.500 0 M-4 -4 L-5 1 M3 -4 L3 1 M10 -5 L11.500 0', DEEP_RUST, 1.300),
  });
});
// Points to the front, the trigger hand at (0, 0). The string is drawn by the pose, because it moves.
hero('crossbow', (b) => {
  b.shine(22, 0, 17, GLOW.ice, 0.400);
  for (const s of [-1, 1]) {
    b.solid(`M19 ${s * 1.500} Q26 ${s * 8} 19.500 ${s * 16} Q16.500 ${s * 20} 10.500 ${s * 22.500} L10 ${s * 19.500} Q14.500 ${s * 17} 16.500 ${s * 13} Q19.500 ${s * 7.500} 15.500 ${s * 2.500} Z`, '#8a99ae', { sh: 1.500, li: 1.100, rim: 0.800 });
    b.line(`M20.500 ${s * 6} L17.500 ${s * 7} M19.600 ${s * 11} L16.600 ${s * 11.200}`, BRASS, 1.700);
  }
  b.solid('M-17 -2.500 Q-19.500 4 -15 8.500 L-10 6.500 Q-7 3.200 -2 3 L20 2.800 L24.500 0 L20 -2.600 L-4 -3 Z', '#7d4c32', { sh: 1.900, li: 1, rim: 0.900, lw: 1.200, inside: () => b.line('M-14 2 Q-9 0.500 -3 0.600 M4 1 H17', '#4a2a24', 1) });
  b.solid('M12 -4.200 H20.500 V4.200 H12 Z', BRASS, { sh: 1.500, li: 0.900, rim: 0.400, lw: 1.100 });
  b.solid('M-3 -5.500 H2.500 V-2.300 H-3 Z', BRASS, { sh: 1, li: 0.600, rim: 0, lw: 1 }); // the nut
  b.line('M-1 3 Q0 7 3.500 6.500', '#4a2a24', 1.700);
  b.oval(16.300, 0, 1.900, 1.900, RIME);
});
hero('bolt', (b) => { // short and heavy, its head at the front
  b.line('M-13 0 H6', '#33222a', 4.200); b.line('M-13 0 H6', '#c79a6a', 2.400);
  b.solid('M4 -4.800 L15 0 L4 4.800 L6.500 0 Z', '#d3e4f2', { sh: 0, rim: 0, lw: 1.200, line: '#223a5c', inside: () => b.fill('M2 0 H16 V6 H2 Z', '#8aa4c4') });
  b.solid('M-9 0 L-12 -4.600 H-17.500 L-14.500 0 L-17.500 4.600 H-12 Z', RUST, { sh: 0, li: 0.700, rim: 0, lw: 1 });
});

// ---------- Bodies, legs and arms of the heroes ----------
// Bodies stand with the hips at (0, 0). Legs: hips at (0, 0), sole at (0, 15). Arms: both parts are 9 long, from (0, 0) down.
const fold = (b, d, color, w = 0.7, alpha = 0.65) => b.line(d, color, w, alpha);
const buckle = (b, x, y, w = 4.6, h = 4.4, color = GOLD) => { b.solid(`M${x - w / 2} ${y - h / 2} H${x + w / 2} V${y + h / 2} H${x - w / 2} Z`, color, { sh: 1, rim: 0, deep: 0.5 }); b.fill(`M${x - w / 2 + 1.2} ${y - h / 2 + 1.2} H${x + w / 2 - 1.2} V${y + h / 2 - 1.2} H${x - w / 2 + 1.2} Z`, '#2b1c1a'); };
const trousers = (b, color, w = 1) => b.solid(`M${-3.7 * w} -3 L${4.2 * w} -3 L${3.8 * w} 8 L${-3.4 * w} 8 Z`, color, { li: 0, rim: 0, deep: 0.5 });
const BOOT = 'M-3.700 5 L4.200 5 L3.900 11 Q9.200 11.300 9.900 15 L-4.300 15 Z';
const sole = (b, color) => { b.fill('M-7 13.700 H14 V17 H-7 Z', color); b.line('M4 11.200 Q4.300 13 3.600 13.600', color, 0.6, 0.8); };
const UPPER = 'M-3.200 -2.500 L3.400 -2.500 L3.300 9 Q0 11.500 -3.200 9 Z';
const FORE = 'M-3.100 -2 Q0 -3.500 3.200 -2 L3.400 6.500 L-3.400 6.500 Z';
const HAND = 'M-3 6 L3.200 6 L3.600 9.500 Q3 12.200 0 12.200 Q-3.200 12.200 -3.300 9.500 Z';
const fist = (b, color) => b.solid(HAND, color, { sh: 1, rim: 0, inside: () => b.line('M-1.100 9 V12 M1.100 9 V12', mix(color, INK, 0.6), 0.5, 0.7) });

// Mage: a long coat with a stole, brass scales on the shoulders
hero('mage leg', (b) => {
  trousers(b, '#2f2352');
  b.solid(BOOT, '#4a3478', { inside: () => { sole(b, '#1d1238'); b.line('M-4 9.500 L4.500 9', '#2a1c50', 0.7); } });
  b.solid('M-4.500 3.500 L0.500 5 L5 3.500 L4.600 7 L0.500 8.600 L-4.200 7 Z', '#6a4bb5', { inside: () => b.line('M-4.500 6.300 L0.500 7.800 L5 6.300', GOLD, 0.8) });
});
hero('mage body', (b) => {
  b.solid('M-7 -8 L9 -8 L10.500 6 L6 4.500 L2.500 8 L-2.500 5 L-7 6.500 Z', '#2d2054', { rim: 0, inside: () => fold(b, 'M-1 0 L-2.500 6 M4 0 L6 5', '#120b2c') }); // dress under the coat
  b.solid('M-7.500 -16.500 L1.500 -17.500 L-0.500 -3 L-3.500 11 L-8.500 8.500 L-15.500 10.500 Q-12 -2 -7.500 -16.500 Z', VIOLET, { deep: 0.6, inside: () => { fold(b, 'M-5 -8 Q-8 2 -11.500 9 M-3 -3 Q-5 4 -7 8', '#2b1a5c', 0.9); fold(b, 'M-4.300 -8 Q-7 2 -10.500 9', '#a48ae6', 0.4); b.line('M-15.500 8 L-8.500 6.200 L-3.500 8.500', GOLD, 0.7, 0.9); } });
  b.solid('M9 -16.500 L3 -17.500 L4.500 -3 L9.500 10 L13 7 L17.500 8 Q14 -4 9 -16.500 Z', VIOLET, { rim: 0, inside: () => { fold(b, 'M8 -5 Q10 2 13 7', '#2b1a5c', 0.8); b.line('M9 7.500 L13 4.700 L17.500 5.600', GOLD, 0.7, 0.9); } });
  b.solid('M0 -17 L2.200 -17 L1 -3 L-2 9.500 L-5 8.500 L-1.800 -4 Z', '#e9dcc4', { sh: 1, rim: 0, lw: 0.9, deep: 0.5, inside: () => { b.line('M-4.500 6 L-1 7', '#8a5cc8', 1); b.oval(-2.600, 3, 0.700, 0.700, '#8a5cc8'); } }); // the stole, with signs on it
  b.solid('M2.600 -17 L4.800 -17 L6 -4 L10.500 7.500 L7.700 9 L3.500 -3 Z', '#e9dcc4', { sh: 1, rim: 0, lw: 0.9, deep: 0.3, inside: () => { b.line('M7 6.500 L10.500 5', '#8a5cc8', 1); b.oval(6.600, 2, 0.700, 0.700, '#8a5cc8'); } });
  b.solid('M-7.800 -4.800 Q2 -2.800 11 -4.800 L11.500 -1.800 Q2 0.200 -8.600 -1.800 Z', '#5d3a2a', { sh: 1, rim: 0, inside: () => b.line('M-8 -4 Q2 -2 11 -4', '#a57a52', 0.35, 0.8) });
  b.solid('M2.300 -6 L5 -3 L2.300 0 L-0.400 -3 Z', '#b685ff', { sh: 0.8, rim: 0, lw: 1, glint: 0.7 });
  b.solid('M-10.500 -10.500 Q-9 -18.500 1 -18.500 Q11 -18.500 12.500 -10.500 L7 -12 L2.400 -7.500 L-3 -11.500 Z', '#5b3fa3', { inside: () => { b.line('M-10.500 -11.800 L-3 -13 L2.400 -9.200 L7 -13.300 L12.500 -11.800', GOLD, 0.8); b.fill('M-12 -20 H14 V-16 Q2 -13 -12 -16 Z', '#1d1238', 0.6); } });
});
hero('mage upper', (b) => {
  b.solid('M-3.300 -2.500 L3.500 -2.500 L4 9 Q0 11.500 -4 9 Z', VIOLET, { inside: () => fold(b, 'M-2 4 L1 8 M1.500 2 L2.500 7', '#2b1a5c') });
  b.solid('M-5.500 2.500 Q-6 -4.500 0 -5 Q5.500 -4.500 5 2.500 L2.500 0.900 L0 3.500 L-2.700 1 Z', '#c99343', { deep: 0.55, inside: () => { seam(b, 'M-5 -0.500 L-2.700 -2 L0 0.200 L2.500 -2 L5 -0.500'); } });
});
hero('mage fore', (b) => {
  fist(b, '#efbf9c');
  b.solid('M-3.600 -2 Q0 -3.500 3.700 -2 L6 6.500 L3 9 L0 7.800 L-3 9.400 L-6.300 6.500 Z', VIOLET, { deep: 0.55, inside: () => { b.line('M-6.500 5 L-3 7.700 L0 6.200 L3 7.400 L6.200 5', GOLD, 0.9); fold(b, 'M-1 0 L-3 5 M2 0 L3.500 5', '#2b1a5c'); } });
  b.melt(0, -2.5, 0.8, 4); // the sleeve goes on over the elbow
});

// Archer: layered leather over a green tunic
hero('archer leg', (b) => {
  trousers(b, '#3a463f');
  b.solid(BOOT, '#7d4d2f', { inside: () => { sole(b, '#33201a'); b.line('M-4 9.800 L4 9.200', '#4a2a1c', 0.6); } });
  b.solid('M-4.300 2.500 L4.800 2 L4.300 9 L-3.900 9 Z', '#94603a', { inside: () => { b.line('M0 3 L2.500 4.500 L0 6 L2.500 7.500 M2.500 3 L0 4.500 L2.500 6 L0 7.500', '#e0c48e', 0.45, 0.9); b.line('M-5 3.300 L5 2.800', '#4a2a1c', 0.6); } });
});
hero('archer body', (b) => {
  b.solid('M-8 -4 L10 -4 L13 6.500 L8 5 L4.500 9.500 L0 5.500 L-5 9.500 L-7 5.500 L-12 6.500 Z', '#2b6e4b', { deep: 0.6, inside: () => { fold(b, 'M-3 0 L-5.500 7 M3 0 L4 7 M7.500 0 L10 5', '#0f3326', 0.9); b.line('M-12 5 L-7 4 L-5 7.700 L0 4 L4.500 7.700 L8 3.600 L13 5', '#d8b45c', 0.5, 0.7); } });
  b.solid('M-7.500 -16.500 Q1 -19 9.500 -16.500 L11 -7 L9.800 0 Q1 2 -8.500 0 L-10 -7 Z', LEATHER, { deep: 0.6, inside: () => { b.fill('M-12 -20 H14 V-14.500 Q1 -10 -12 -14.500 Z', '#2c1518', 0.5); seam(b, 'M4 -15 V-2 M-10 -8 Q0 -5.500 4 -7 Q8 -6 11 -8'); edge(b, 'M-9.500 -7.300 Q0 -4.800 4 -6.300 Q8 -5.300 11 -7.300', 0.35); for (const y of [-12, -9.500, -4.500]) b.line(`M2.500 ${y} L5.500 ${y + 1.2}`, '#e0c48e', 0.5); } });
  b.solid('M-9 -3 Q1 -0.800 10.500 -3 V0.200 Q1 2.500 -9 0.200 Z', '#3f2619', { sh: 0, rim: 0, inside: () => b.line('M-9 -2.200 Q1 0 10.500 -2.200', '#a57a52', 0.35, 0.8) });
  buckle(b, 4, -1);
  b.solid('M-7.500 -1 H-2.500 V4.500 Q-5 6 -7.500 4.500 Z', '#6e4128', { sh: 1, rim: 0, inside: () => b.line('M-8 1.500 H-2', '#3f2619', 0.6) }); // a pouch
  b.line('M-7.500 -13 L8.500 -4', '#2c1a14', 2.500); b.line('M-7.500 -13 L8.500 -4', '#b9793f', 1.4); b.line('M-7.300 -13.400 L8.700 -4.400', '#e6b878', 0.35);
  b.solid('M-8.500 -15 Q0 -20 10 -16 Q11 -12 6 -10.500 Q-2 -9 -8 -11.500 Z', '#1fa09c', { rim: 0, inside: () => fold(b, 'M-6 -14 Q1 -11 8 -13.500 M-5 -12 Q1 -10.300 6 -12', '#0d4a5c') }); // scarf
});
hero('archer upper', (b) => {
  b.solid(UPPER, GREEN, { inside: () => fold(b, 'M-2 5 L1 8.500 M2 3 L1 6', '#0f3326') });
  b.solid('M-4.800 3 Q-5 -4 0.500 -4.300 Q5 -4 4.800 3 L0 4.500 Z', LEATHER, { deep: 0.55, inside: () => { seam(b, 'M-5 0 Q0 1.500 5 0'); edge(b, 'M-5 0.600 Q0 2.100 5 0.600'); rivet(b, 0.300, -1.800); } });
});
hero('archer fore', (b) => {
  fist(b, '#5b3a28');
  b.solid(FORE, '#94603a', { deep: 0.5, inside: () => { b.line('M-1.500 -1 L1.500 1 L-1.500 3 L1.500 5 M1.500 -1 L-1.500 1 L1.500 3 L-1.500 5', '#e0c48e', 0.45); b.line('M-4 5.500 H4', GOLD, 1); } });
});

// Rogue: a dark suit in panels, pale wraps, a red sash
hero('rogue leg', (b) => {
  trousers(b, '#30344a');
  b.solid(BOOT, SUIT, { inside: () => { sole(b, '#191b2b'); b.line('M4.500 12 L9.500 13', '#8a90ac', 0.5, 0.7); } });
  b.solid('M-3.700 3.500 L4.100 3.300 L3.900 10 L-3.600 10 Z', PAPER, { li: 0, deep: 0.5, inside: () => b.line('M-5 6 L6 4.600 M-5 8.200 L6 6.800 M-5 10 L6 8.900', '#8d7078', 0.55) });
});
hero('rogue body', (b) => {
  b.solid('M-7.500 -4 L9 -4 L11.500 5 L5 3.500 L1.500 7.500 L-3 3.500 L-10 6 Z', '#33374e', { deep: 0.6, inside: () => { fold(b, 'M-3 0 L-5 4 M4 0 L6 4', '#12131f', 0.8); } });
  b.solid('M-7 -16.500 Q1 -19 9 -16.500 L10 -7 L8.800 0 Q1 2 -7.500 0 L-9 -7 Z', SUIT, {
    deep: 0.62, glint: 0.32,
    inside: () => { b.fill('M-12 -20 H14 V-14.500 Q1 -10.500 -12 -14.500 Z', '#141626', 0.6); seam(b, 'M-9 -7.500 Q1 -4 10 -7.500 M-4 -5.500 L-3 0'); edge(b, 'M-9 -6.900 Q1 -3.400 10 -6.900'); b.line('M8 -14 L-6 -5 M10 -9.500 L-3 -2', '#141626', 2.300); b.line('M8 -14 L-6 -5 M10 -9.500 L-3 -2', PAPER, 1.200); },
  });
  b.solid('M-8.500 -4 Q1 -1.800 10 -4 V0.600 Q1 3 -8.500 0.600 Z', '#b52d50', { sh: 1, rim: 0, inside: () => fold(b, 'M-8 -2.600 Q1 -0.300 10 -2.600 M-8 -0.900 Q1 1.300 10 -0.900', '#5a1440') }); // sash
  b.solid('M-6 -1.500 L-1.500 0 L-5 11 L-7.500 8 L-11.500 10 Z', '#b52d50', { sh: 1, rim: 0, deep: 0.55, inside: () => fold(b, 'M-4.500 1 L-7.500 8', '#5a1440') });
  b.solid('M-5.800 -2.800 L-2.300 -2.600 L-2.500 0.700 L-5.600 0.500 Z', '#d6486c', { sh: 0.6, rim: 0 });
  for (const x of [3.5, 6]) b.solid(`M${x - 0.8} -1.500 L${x} -5.500 L${x + 0.8} -1.500 L${x} 2.500 Z`, '#c9d2e4', { sh: 0.5, rim: 0, lw: 0.8 }); // small throwing blades
  b.solid('M-8 -15 Q0 -20.500 10 -16 L8 -11.500 L3.500 -8 Q-2 -9.500 -8.500 -11.500 Z', '#b52d50', { rim: 0, inside: () => fold(b, 'M-6 -13.500 Q1 -11 7.500 -13.500 M-3 -11.300 Q1 -9.500 5 -10.500', '#5a1440') }); // cloth at the neck
});
hero('rogue upper', (b) => {
  b.solid(UPPER, SUIT, { inside: () => { seam(b, 'M-4 4.500 L4 4'); b.line('M-4 7.500 L4 6.800', PAPER, 0.9); } });
  b.solid('M-4.500 2.500 Q-5 -4 0.300 -4.200 Q4.800 -4 4.500 2.500 L0 1 Z', '#2b2e44', { deep: 0.5, glint: 0.4, inside: () => edge(b, 'M-4 0.600 L0 -0.700 L4 0.600', 0.5) });
});
hero('rogue fore', (b) => {
  fist(b, '#33374e');
  b.solid(FORE, PAPER, { li: 0, deep: 0.5, inside: () => b.line('M-4 1 L4 -0.300 M-4 3.200 L4 1.900 M-4 5.400 L4 4.100', '#8d7078', 0.55) });
  b.solid('M0.500 -1.500 L4.200 -2.500 L4.600 4.500 L1 5 Z', '#7e879f', { sh: 0.6, rim: 0, lw: 0.9, glint: 0.5 }); // a guard on the outside
});

// Berserker: skin, scars, straps and iron
const scar = (b, d) => { b.line(d, '#8d4a3a', 0.9, 0.8); b.line(d, '#f0c09a', 0.3, 0.8); };
hero('berserker leg', (b) => {
  trousers(b, '#453d52', 1.25);
  b.solid('M-4.800 6 L5.200 6 L5 11 Q10.500 11.300 11.500 15 L-5.400 15 Z', HIDE, { deep: 0.55, inside: () => { sole(b, '#2b1a1c'); b.line('M-5 8.500 L5 11 M-5 11 L5 8.500', '#c59a66', 0.7); } });
  b.solid('M7 11.700 L12 13.200 L12 15 L7 15 Z', IRON, { sh: 0.6, rim: 0, lw: 0.9 });
  b.solid('M-6.600 3.500 L-2 2 L1 3 L6 2 L7 7 L4.300 10 L2.300 7.600 L0 10.600 L-2.300 7.600 L-4.800 10 Z', FUR, { deep: 0.5, inside: () => b.line('M-4 4.500 L-4.500 7.500 M-0.500 4.500 V8 M3.500 4 L4 7.500', '#7d675c', 0.7) });
});
hero('berserker body', (b) => {
  b.solid('M-12 -5 L14 -5 L17 6.500 L11.500 5 L9 9.500 L4 6 L-1 10.500 L-5.500 6 L-10.500 9.500 L-11.500 5 L-16 6.500 Z', '#43547a', { deep: 0.65, inside: () => { fold(b, 'M-8 0 L-10.500 7 M-1 0 V8 M6 0 L8.500 7', '#1a2040', 1); b.line('M-16 4 L-11.500 2.800 M4 3.500 L9 7 L11.500 2.700 L17 4.300', '#8d9cc0', 0.4, 0.6); } }); // torn skirt
  b.solid('M-13 -17 Q1 -21 15 -17 L15.500 -8 L12.500 0 Q1 2.500 -11.500 0 L-14.500 -8 Z', TAN, {
    deep: 0.6, glint: 0.25,
    inside: () => {
      b.fill('M-16 -21 H18 V-14 Q1 -9 -16 -14 Z', '#4a2028', 0.45);
      b.fill('M-14 -8.500 Q-6 -4.500 2 -7.500 Q9 -4.500 16 -8.500 V-6 Q9 -3.500 2 -6 Q-6 -3 -14 -6 Z', '#6e3a33', 0.45); // under the chest
      fold(b, 'M2 -13 V-1 M-5 -4.500 Q-1.500 -3.300 1.500 -4.500 M2.500 -4.500 Q6 -3.300 9.500 -4.500', '#6e3a33', 0.9);
      scar(b, 'M8 -13 L12.500 -8.500'); scar(b, 'M-9 -5 L-5 -2');
      b.line('M12 -16 L-10 -2', '#23140f', 4.600); b.line('M12 -16 L-10 -2', '#7d4d33', 3.200); b.line('M12.300 -17 L-10.500 -2.800', '#c59a66', 0.4);
      b.line('M-12.500 -12.500 L-6 -15.500 M-13 -10 L-8 -12.300', PAINT, 1.300);
    },
  });
  b.solid('M2 -13 L7 -9.500 L3.500 -5.500 L-1.500 -8.500 Z', IRON, { sh: 1, rim: 0, glint: 0.5, inside: () => seam(b, 'M2 -11 L3.500 -7.500 M0.500 -9 L5 -9.500') });
  b.solid('M-13.500 -4.300 Q1 -1.800 14.500 -4.300 V1.500 Q1 4 -13.500 1.500 Z', HIDE, { rim: 0, deep: 0.6, inside: () => { b.line('M-13 -3 Q1 -0.500 14 -3 M-13 0.300 Q1 2.800 14 0.300', '#c59a66', 0.35, 0.8); for (const x of [-10, -6.500, -3, 11]) rivet(b, x, -0.500); } });
  b.solid('M-0.500 -5 H8.500 L7.500 4 L4 5.500 L0.500 4 Z', IRON, { deep: 0.6, rim: 0, glint: 0.55, inside: () => { b.line('M4 -3 V3 M4 -1 L6 -2.500 M4 1 L2 -0.500', PAINT, 0.8); } });
});
hero('berserker upper', (b) => {
  b.solid('M-4 -3 Q0 -5 4.300 -3 Q5.600 2 4.200 9 Q0 11.500 -3.900 9 Q-5.200 3 -4 -3 Z', TAN, { deep: 0.5, inside: () => { fold(b, 'M1.500 0 Q3 4 1 7.500', '#7c4137', 0.8); b.line('M-6 5 L6 3.500 M-6 7 L6 5.500', PAINT, 1.100); } });
});
hero('berserker fore', (b) => {
  fist(b, TAN);
  b.solid('M-3.700 -2 Q0 -3.700 3.900 -2 L4.200 6.800 L-4 6.800 Z', HIDE, { deep: 0.5, inside: () => b.line('M-5 0 L5 1.500 M-5 1.500 L5 0', '#c59a66', 0.7) });
  b.solid('M-4.300 2 L4.500 2 L4.600 6 L-4.400 6 Z', IRON, { glint: 0.5, deep: 0.55, inside: () => { rivet(b, -2.300, 4); rivet(b, 2.500, 4); edge(b, 'M-4 2.900 H4', 0.35); } });
});

// Witch: rags in layers, a bubbling flask
hero('witch leg', (b) => {
  b.solid('M-3.500 -3 L4 -3 L3.700 8 L-3.300 8 Z', '#352642', { rim: 0, li: 0, inside: () => b.fill('M-5 -1 H6 V1 H-5 Z M-5 3 H6 V5 H-5 Z', '#76904a', 0.85) }); // striped stockings
  b.solid('M-4 6.500 L4.300 6 L4.300 11 Q9.500 11 12 7 Q13.500 12 10 15 L-4.500 15 Z', '#45303e', { deep: 0.55, inside: () => { sole(b, '#1c101a'); b.line('M-4 8 L4.500 7.500', '#8c6a4c', 0.9); } });
});
hero('witch body', (b) => {
  b.solid('M-8 -8 L10 -8 L16.500 5.500 L12 5 L12.500 11 L6.500 7 L3 12 L-0.500 7 L-5 11.500 L-7 6.500 L-13.500 9 L-11.500 2 Z', '#2a203e', { deep: 0.6, inside: () => { fold(b, 'M-5 -1 L-9 6 M1 0 V8 M6 -1 L9 6 M9 -3 L14 4', '#0f0a1c', 0.9); fold(b, 'M-4.300 -1 L-8 6 M6.700 -1 L9.800 6', '#6d5a92', 0.4); } });
  b.solid('M-7.500 -16.500 Q1 -19 9.500 -16.500 L10.500 -8 L13 1.500 L7.500 0.500 L5 5 L0.500 0.500 L-5 4 L-7 0 L-11.500 2 L-9 -8 Z', PLUM, { deep: 0.6, inside: () => { b.fill('M3 -18 L7 -18 L5 -5 L1 -5 Z', '#1d1229'); b.line('M2.500 -14.500 L6.500 -13 M2.200 -11 L6 -9.500 M6.500 -15.500 L2.500 -11.500 M6 -12 L2 -8', '#d9c489', 0.6); fold(b, 'M-6 -8 Q-7 -3 -9 1 M8.500 -8 Q9 -3 11 1', '#2f1238', 0.8); } });
  b.solid('M-9 -5.500 Q1 -3 11 -5.500 L11.500 -2.300 Q1 0.200 -9.500 -2.300 Z', '#553623', { sh: 0.9, rim: 0, inside: () => b.line('M-9 -4.700 Q1 -2.200 11 -4.700', '#a57a52', 0.35, 0.8) });
  b.solid('M-6.500 -3 Q-3.500 -5 -1.700 -3 L-2.200 0.500 L-3 1.600 H-5 L-6 0.500 Z', '#e6dcc4', { sh: 0.8, rim: 0, lw: 0.9 }); b.oval(-5, -1.600, 0.750, 0.850, '#1d1229'); b.oval(-3, -1.600, 0.700, 0.800, '#1d1229'); // a small skull on the belt
  b.shine(9, 2.500, 10, GLOW.venom, 0.700); // the flask
  b.solid('M7.300 -5 H10.700 V-1.500 Q15 0.500 14 5 Q12 8.500 9 8.500 Q6 8.500 4 5 Q3 0.500 7.300 -1.500 Z', '#c4dcca', { sh: 0, rim: 0, line: '#1d3424', glint: 0.6, inside: () => { b.fill('M2 2.500 Q6 0.800 9 2.500 Q12 4 16 2 V10 H2 Z', '#7fc83a'); b.oval(7, 5, 1, 1, '#efffc0'); b.oval(10.500, 6, 0.700, 0.700, '#efffc0'); b.line('M5.500 2 Q5 4.500 6.500 6.500', '#ffffff', 0.7, 0.7); } });
  b.solid('M7 -6.500 H11 V-4 H7 Z', '#8a5c38', { sh: 0.600, rim: 0, lw: 0.900 });
  b.solid('M-10 -11 Q-9 -18.500 1 -18.500 Q11 -18.500 12.500 -11.500 L9.500 -12.500 L7 -9 L3.500 -12 L0 -8.500 L-3.500 -12 L-7 -9 Z', MOSSY, { inside: () => { b.fill('M-12 -20 H14 V-16 Q1 -13.500 -12 -16 Z', '#131f13', 0.6); fold(b, 'M-7 -14 V-10 M0 -13.500 V-9.500 M7 -14 V-10', '#1c2d1c'); } });
});
hero('witch upper', (b) => b.solid(UPPER, PLUM, { deep: 0.5, inside: () => { fold(b, 'M-2 4 L1 8 M2 2 L1 6', '#2f1238'); b.solid('M-2.500 2 L1 1.500 L1.500 5 L-2 5.500 Z', MOSSY, { sh: 0.6, rim: 0, lw: 0.700 }); } }));
hero('witch fore', (b) => {
  b.solid('M-2.600 5 L2.800 5 L3.400 9 L4 12.800 L2 11 L1 13.800 L-0.700 11.300 L-2.200 13.300 L-3 9 Z', PALE, { sh: 1, rim: 0, inside: () => b.fill('M-4 5 H4 V8 H-4 Z', '#b9a878') }); // long nails
  b.solid('M-3.500 -2 Q0 -3.500 3.600 -2 L6 6 L3.300 5.600 L2 9 L-0.700 6.300 L-3.500 9.500 L-6 5.500 Z', PLUM, { deep: 0.55, inside: () => fold(b, 'M-1 0 L-3 5.500 M2 0 L3 5', '#2f1238') });
  b.melt(0, -2.5, 0.8, 4);
});

// Hunter: a heavy coat, straps, traps
hero('hunter leg', (b) => {
  trousers(b, '#40363f', 1.1);
  b.solid('M-4.300 6 L4.800 6 L4.600 11 Q10 11.300 11 15 L-5 15 Z', '#65432f', { deep: 0.55, inside: () => { sole(b, '#261820'); b.line('M-5 11 L5 10.600', BRASS, 0.9); } });
  b.solid('M-5.800 4 L-2 3 L1 4 L5 3 L6.300 7.200 L4 9.800 L1.500 8 L-1 10.200 L-3.500 8 L-5.400 9.800 Z', RUST, { deep: 0.5, inside: () => b.line('M-3.500 4.800 L-4 8 M0 5 V8 M3.500 4.500 L4 7.500', DEEP_RUST, 0.7) });
});
hero('hunter body', (b) => {
  b.solid('M-9.500 -4 L12 -4 L15 7.500 L8 6 L5.500 9 L1.500 6 L-5 9.500 L-13.500 7.500 Z', '#385071', { deep: 0.6, inside: () => { fold(b, 'M-5 0 L-8 7 M2 1 V6 M8 0 L11 6', '#141f38', 0.9); b.line('M-13.500 6 L-5 8 L1.500 4.500 L5.500 7.500 L8 4.500 L15 6', RUST, 0.9, 0.8); } }); // coat
  b.solid('M-9 -16.500 Q1 -19.500 11.500 -16.500 L13 -7 L11.500 0 Q1 2.500 -10 0 L-12 -7 Z', SLATE, {
    deep: 0.6, inside: () => { b.fill('M-14 -20 H16 V-13 Q1 -8 -14 -13 Z', '#101a30', 0.55); seam(b, 'M5 -13 V-2 M-7 -6 H-1 V-2'); edge(b, 'M5.700 -13 V-2', 0.35); for (const y of [-9, -5.500]) b.oval(7.200, y, 0.9, 0.9, BRASS); },
  });
  b.line('M-9.500 -13 L9 -1.500', '#22140f', 3.700); b.line('M-9.500 -13 L9 -1.500', '#7d5238', 2.400); b.line('M-9.200 -13.800 L9.300 -2.300', '#c79a6a', 0.35);
  for (const t of [0.2, 0.42, 0.64]) b.at(-9.5 + 18.5 * t, -13 + 11.5 * t, 0.55, () => b.solid('M-1 -2.300 L0 -3.600 L1 -2.300 V2 H-1 Z', '#b9c6d6', { sh: 0.4, rim: 0, lw: 0.8 })); // bolts on the strap
  b.solid('M-11.500 -3.500 Q1 -1 13 -3.500 V1.200 Q1 3.800 -11.500 1.200 Z', '#5d3c2a', { rim: 0, deep: 0.55, inside: () => b.line('M-11 -2.500 Q1 0 13 -2.500', '#c79a6a', 0.35, 0.8) });
  buckle(b, 3.300, -0.800, 5.500, 5, BRASS);
  b.shine(11, 4, 8, GLOW.ice, 0.700); // on the belt: a cold flask and the teeth of a trap
  b.solid('M9 -1 H13 V1.500 Q16 3.500 15 7 Q13.500 9 11 9 Q8.500 9 7 7 Q6 3.500 9 1.500 Z', '#7cc4ea', { sh: 1, rim: 0, line: '#14283f', glint: 0.7, deep: 0.5 });
  b.solid('M-13 1 A5.500 5.500 0 1 0 -2.500 3 L-4.500 3.400 L-5.500 1 L-7 4 L-8.800 0.800 L-10 3.600 Z', '#7a8394', { sh: 1, rim: 0, vol: [-3, 1, -13, 9], deep: 0.55, inside: () => rivet(b, -8, 6) });
});
hero('hunter upper', (b) => b.solid('M-3.600 -2.500 L3.800 -2.500 L3.900 9 Q0 11.500 -3.700 9 Z', SLATE, { deep: 0.5, inside: () => { fold(b, 'M-2 4 L1 8 M2.500 2 L1.500 6', '#141f38'); b.solid('M-4 1 L4 0.500 L4 3 L-4 3.500 Z', '#7d5238', { sh: 0.4, rim: 0, lw: 0.7 }); } }));
hero('hunter fore', (b) => {
  fist(b, '#65432f');
  b.solid('M-3.500 -2 Q0 -3.500 3.700 -2 L3.900 5 L-3.800 5 Z', SLATE, { deep: 0.5 });
  b.melt(0, -2.5, 0.8, 4);
  b.solid('M-4.700 3 L-1.500 2.200 L1.500 3 L4.900 2.200 L4.500 6.800 L1.800 5.800 L-1.500 7.300 L-4.500 6.300 Z', RUST, { deep: 0.45, inside: () => b.line('M-2.500 3.500 V6 M1.500 3.500 V5.500', DEEP_RUST, 0.6) });
});

// ---------- Moving the heroes ----------
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const between = (a, b, t) => a + (b - a) * t;
const mixed = (a, b, t) => a.map((v, i) => between(v, b[i], t));

const HIP = -14; // the hips, where the upper body turns
const LEG = 15;

// swing (normal attack) and cast (skill): 1 just started, 0 finished.
export function drawHero(ctx, cls, { time = 0, walking = false, swing = 0, cast = 0, flash = 0, sad = false }) {
  whole(ctx, flash, (brushes, ctx) => {
  const k = brushes();
  const step = walking ? Math.sin(time * 11) : 0;
  const breath = Math.sin(time * 2.6);
  const bob = walking ? Math.abs(Math.cos(time * 11)) * 2.4 : breath * 0.5 + 0.5;
  const wind = Math.sin(time * 2.1) * 0.5 + Math.sin(time * 3.7) * 0.25 + (walking ? 0.9 + Math.sin(time * 11) * 0.3 : 0);
  const p = 1 - swing;
  const hit = swing > 0 ? smooth(0, 0.18, p) * (1 - smooth(0.45, 1, p)) : 0; // snap out, ease back
  const c = 1 - cast;
  const power = cast > 0 ? smooth(0, 0.25, c) * (1 - smooth(0.7, 1, c)) : 0; // weapon raised for a skill
  const mood = sad ? 'sad' : hit > 0.25 || power > 0.25 || flash > 0.3 ? 'shout' : time % 3.7 < 0.13 ? 'blink' : 'ready';
  const lunge = { fighter: hit * 7, rogue: hit * 9, berserker: hit * 6 + power * 2, mage: hit * 2.5, witch: hit * 3.5 }[cls] ?? -hit * 2;
  const stance = { fighter: hit * 3, rogue: 1.5 + hit * 4, berserker: 2 + hit * 4 + power * 2, archer: 1 + hit * 1.5 + power * 3, hunter: 1.5 + hit * 2, mage: hit * 2.5 + power, witch: hit * 3 }[cls];
  const s = { k, ctx, time, p, hit, power, wind, step, breath, mood, swing };

  k.at(lunge, -bob, 0, () => HEROES[cls].behind(s));
  // The legs hang from the hips, so they always go with the body. In a lunge the back foot is dragged along on its toes.
  const leg = (hip, foot, turn, lift) => {
    const way = Math.max(-0.42, Math.min(0.42, Math.asin(Math.max(-1, Math.min(1, (hip - foot) / LEG))))) + turn;
    const top = -LEG - bob * 0.6;
    k.at(lunge + hip, top - lift, way, () => k.put(`${cls} leg`), 1, -top / LEG);
  };
  const drag = Math.max(0, lunge) * 0.45; // how far the back foot stays behind
  leg(-4.2, -4.8 - stance * 0.7 - drag, -step * 0.45, Math.max(0, -step) * 2.5);
  leg(5, 5.6 + stance, step * 0.45, Math.max(0, step) * 2.5);
  k.at(lunge, HIP - bob, 0, () => HEROES[cls].front(s)); // (0, 0) is now the middle of the hips
  });
}

// An arm of two parts from the shoulder to the hand. The parts keep their length, the elbow bends down and back.
function limb(k, cls, shoulder, hand, long = 9) {
  const [dx, dy] = [hand[0] - shoulder[0], hand[1] - shoulder[1]];
  const reach = Math.max(1, Math.hypot(dx, dy));
  const far = Math.max(1, reach / (long * 2 - 0.05)); // only when something is a little too far away
  const l = long * far;
  const off = Math.sqrt(Math.max(0, l * l - (reach * reach) / 4));
  const [nx, ny] = [-dy / reach, dx / reach];
  const side = nx * -0.6 + ny * 0.8 >= 0 ? 1 : -1;
  const elbow = [(shoulder[0] + hand[0]) / 2 + nx * off * side, (shoulder[1] + hand[1]) / 2 + ny * off * side];
  const way = (a, b) => Math.atan2(-(b[0] - a[0]), b[1] - a[1]);
  const size = long / 9;
  return {
    upper: () => k.at(...shoulder, way(shoulder, elbow), () => k.put(`${cls} upper`), size, size * far),
    fore: () => k.at(...elbow, way(elbow, hand), () => k.put(`${cls} fore`), size, size * far),
    both() { this.upper(); this.fore(); },
  };
}
// Where the shoulders are when the upper body turns. turn: -1 drawn back, 0 at rest, 1 the near side all the way in front.
const nearShoulder = (turn, x = -8) => [x + Math.max(0, turn) * 8 + Math.min(0, turn) * 1.5, -12.3 + Math.max(0, turn) * 1.3];
const farShoulder = (turn, x = 8.5) => [x - Math.max(0, turn) * 5 - Math.min(0, turn) * 2, -11.6 - Math.max(0, turn) * 0.4];

const HEROES = {
  fighter: {
    behind({ k, wind, hit }) { k.at(-1 + hit * 3, -29, 0.12 + wind * 0.08 + hit * 0.12, () => k.put('fighter cape'), 1, 0.88, -wind * 0.1); },
    front({ k, ctx, p, power, wind, breath, mood, swing, step }) {
      // The sword rests on the shoulder, whips over and comes back. The whole upper body goes with it.
      let arm = 0.5 - step * 0.3, blade = -0.5 + breath * 0.02, reach = 14, turn = 0;
      if (swing > 0) {
        const lift = smooth(0, 0.1, p), cut = smooth(0.12, 0.34, p), back = smooth(0.56, 1, p);
        arm = back > 0 ? between(-1.02, 0.5, back) : between(between(1.9, 2.75, lift), 2 * Math.PI - 1.02, cut); // over the head, then back below
        blade = back > 0 ? between(1.62, -0.5, back) : between(-0.75, 1.62, cut);
        reach = back > 0 ? between(17.2, 14, back) : between(15, 17.2, cut);
        turn = (cut * 2 - 1) * lift * (1 - back);
      }
      arm = between(arm, 2.7, power); blade = between(blade, -0.25, power); reach = between(reach, 16.5, power); turn = between(turn, -0.4, power);
      const [fore, aft] = [Math.max(0, turn), Math.min(0, turn)];
      const lean = fore * 0.16 + aft * 0.08;
      k.at(0, 0, lean, () => {
        const shoulder = [-8.5 + fore * 8.5 + aft * 1.5, -12.5 + fore * 1.5];
        const hand = [shoulder[0] - Math.sin(arm) * reach, shoulder[1] + Math.cos(arm) * reach];
        const near = limb(k, 'fighter', shoulder, hand, 9.45);
        const sword = () => k.at(...hand, blade - lean, () => k.put('sword'), 0.98, 0.98);
        const inFront = swing > 0 || power > 0.2;
        if (!inFront) sword();
        k.at(0.5 + fore * 1.5, 0, 0, () => k.put('fighter body'), 1.08 - Math.abs(turn) * 0.05, 0.83 + breath * 0.01);
        k.at(14.5 - fore * 6 - aft * 1.5 + power * 2, -2.5 - power * 2 + breath * 0.4, -0.08 - turn * 0.18, () => k.put('shield'), 0.82, 0.82); // the shield side goes back when the sword comes forward
        k.at(3 + turn * 1.5, -16.8, -lean * 0.6 + breath * 0.008, () => {
          k.at(0, -33.5, wind * 0.07 - turn * 0.08, () => k.put('plume'), 0.9, 0.9, wind * 0.1);
          k.put(`fighter ${mood}`);
        }, 0.94, 0.94);
        if (swing > 0) k.at(0, 0, -lean, () => slash(ctx, 6, -6, 41, p - 0.06));
        near.upper(); if (inFront) sword(); near.fore();
        k.at(shoulder[0] - 0.3, shoulder[1] - 0.3, -0.1 - fore * 0.12 - aft * 0.25 - power * 0.2, () => k.put('fighter shoulder'), 0.98, 0.98);
        if (power) glow(ctx, hand[0] - 8, hand[1] - 26, 28, power * 0.6, GLOW.amber);
      });
    },
  },
  berserker: {
    behind({ k, wind, hit }) { k.at(-3 + hit * 3, -26, 0.1 + wind * 0.07 + hit * 0.1, () => k.put('berserker cape'), 1.05, 1, -wind * 0.09); },
    front({ k, ctx, p, power, wind, breath, mood, swing, step }) {
      // The axe rests on the shoulder. It goes high, comes down with the whole body behind it, stays in the ground for a moment, and is heaved back up.
      const rest = [9, 0 - step * 0.6, -1 + breath * 0.02 + step * 0.03];
      let at = rest, turn = 0, down = 0;
      if (swing > 0) {
        const lift = smooth(0, 0.08, p), back = smooth(0.52, 1, p);
        down = smooth(0.08, 0.28, p);
        at = mixed(mixed([3, -20, -0.9], [-2, -27, -1.15], lift), [21, -5, 1.62], down);
        const arc = Math.sin(down * Math.PI);
        at = [at[0] + arc * 7, at[1] - arc * 7, at[2]]; // around the head, not through it
        at = mixed(at, rest, back);
        turn = between(-lift, 1, down) * (1 - back);
        down *= 1 - back;
      }
      at = mixed(at, [-3, -27, -0.45], power); turn = between(turn, -0.5, power);
      const [fore, aft] = [Math.max(0, turn), Math.min(0, turn)];
      const lean = fore * 0.24 + aft * 0.1;
      k.at(0, fore * 1.5, lean, () => {
        const [x, y] = at, tilt = at[2] - lean;
        const grip = (d) => [x - Math.sin(tilt) * d, y + Math.cos(tilt) * d]; // a place on the handle, d below the middle of the grip
        const near = limb(k, 'berserker', nearShoulder(turn, -11), grip(5), 10.5);
        const far = limb(k, 'berserker', farShoulder(turn, 12), grip(-5), 10.5);
        const high = swing > 0 && at[1] < -14 || power > 0.3;
        if (!high) far.both();
        k.at(0.5 + fore, 0, 0, () => k.put('berserker body'), 1.1 - Math.abs(turn) * 0.05, 1 + breath * 0.014);
        k.at(0.5 + fore * 2, -14, wind * 0.015 - turn * 0.05, () => k.put('berserker fur'), 1.08, 1.02 + breath * 0.02);
        k.at(4 + turn * 1.5, -18.5 + breath * 0.3, -lean * 0.55 + breath * 0.008, () => k.put(`berserker ${mood}`), 0.9, 0.9);
        if (swing > 0) k.at(0, 0, -lean, () => slash(ctx, 8, -9, 54, p - 0.03, ['150,205,245', '240,250,255']));
        if (high) far.upper();
        near.upper();
        k.at(x, y, tilt, () => k.put('axe'));
        if (high) far.fore();
        near.fore();
        const sh = nearShoulder(turn, -11);
        k.at(sh[0], sh[1] - 0.5, -turn * 0.1 - power * 0.3, () => k.put('berserker shoulder'), 0.95, 0.95);
        if (power) glow(ctx, x + Math.sin(tilt + 0.3) * 42, y - Math.cos(tilt + 0.3) * 42, 32, power * 0.6, GLOW.ice);
      });
      if (down > 0.8) k.at(0, -HIP, 0, () => dust(ctx, 62, down, p));
    },
  },
  rogue: {
    behind({ k, wind, hit }) { k.at(-1 + hit * 2, -26, 0.16 + wind * 0.12 + hit * 0.25, () => k.put('rogue cape'), 1, 1, -wind * 0.14 - hit * 0.15); },
    front({ k, ctx, p, power, wind, breath, mood, swing, step }) {
      // Low, one blade in front and one behind. The front one cuts down, then the body whirls round and the other one follows upwards.
      let front = [18, -3 + step, 0.75 + breath * 0.03], rear = [-16, -3 - step, -2.3 + breath * 0.03], turn = 0;
      if (swing > 0) {
        const first = smooth(0, 0.18, p), second = smooth(0.24, 0.44, p), back = smooth(0.62, 1, p);
        const f = mixed([13, -24, -0.2], [23, 0, 2.05], first), arc = Math.sin(first * Math.PI) * 5;
        front = mixed(mixed([f[0] + arc, f[1], f[2]], [10, 1, 1.5], second), front, back);
        const r = mixed([-17, -2, -2.5], [21, -15, 0.75], second), low = Math.sin(second * Math.PI) * 9;
        rear = mixed([r[0], r[1] + low, between(-2.5, 0.75, second)], rear, back);
        turn = between(between(-0.3, -0.7, first), 1, second) * (1 - back);
      }
      front = mixed(front, [25, -13, 1.35], power); rear = mixed(rear, [-14, -25, -0.6], power); turn = between(turn, -0.7, power);
      const [fore, aft] = [Math.max(0, turn), Math.min(0, turn)];
      const lean = 0.1 + fore * 0.16 - aft * 0.08 - power * 0.12;
      k.at(0, Math.abs(turn) * 1.2, lean, () => {
        const near = limb(k, 'rogue', nearShoulder(turn, -7), rear, 9);
        const far = limb(k, 'rogue', farShoulder(turn, 7.5), front, 9);
        const blade = ([x, y, t]) => k.at(x, y, t - lean, () => k.put('dagger'), 0.95, 0.95);
        const strike = rear[0] > 0;
        if (!strike) { blade(rear); near.both(); }
        far.upper();
        if (strike) { blade(front); far.fore(); }
        k.at(-6, -35, wind * 0.12 - turn * 0.1, () => k.put('rogue ribbons'), 0.85, 0.85, wind * 0.15);
        k.at(0.5 + turn, 0, 0, () => k.put('rogue body'), 1 - Math.abs(turn) * 0.06, 0.86 + breath * 0.012);
        k.at(3 + turn * 1.5, -15.8, -lean * 0.6 + breath * 0.008, () => k.put(`rogue ${mood}`), 0.92, 0.92);
        if (swing > 0) k.at(0, 0, -lean, () => {
          slash(ctx, 8, -6, 36, p + 0.1, ['255,96,150', '255,232,240']);
          k.at(8, -8, 0, () => slash(ctx, 0, 0, 32, p - 0.2, ['214,60,150', '255,220,240']), 1, -1);
        });
        if (strike) { near.upper(); blade(rear); near.fore(); } else { blade(front); far.fore(); }
        if (power) { glow(ctx, front[0] + 14, front[1] - 3, 22, power * 0.7, GLOW.rose); glow(ctx, rear[0] - 8, rear[1] - 12, 22, power * 0.7, GLOW.rose); }
      });
    },
  },
  mage: {
    behind() {},
    front({ k, ctx, p, hit, power, wind, breath, mood, time, step, swing }) {
      // Attack: the staff is drawn in and thrust out, and the free hand throws the spell after it. Skill: both hands up.
      let staff = [22, -1 + breath * 0.4, 0.13 - step * 0.05], palm = [-11 - step * 3, 2.5], turn = 0, spark = 0;
      if (swing > 0) {
        const back = smooth(0.5, 1, p), out = smooth(0.05, 0.22, p), open = smooth(0.1, 0.3, p);
        staff = mixed(mixed([15, -5, -0.3], [24, -7, 0.62], out), staff, back);
        palm = mixed(mixed([-12, -8], [13, -5], open), palm, back);
        turn = between(-0.7, 0.45, out) * (1 - back);
        spark = open * (1 - back);
      }
      staff = mixed(staff, [22, -12, 0.12], power); palm = mixed(palm, [-18, -26], power); turn = between(turn, -0.25, power);
      const lean = turn * 0.2 - power * 0.05;
      k.at(0, 0, lean, () => {
        const near = limb(k, 'mage', nearShoulder(turn, -7.5), palm, 9);
        const far = limb(k, 'mage', farShoulder(turn, 8), staff, 9);
        const cast = palm[0] > 0;
        if (!cast) near.both();
        far.upper();
        if (power) k.at(palm[0] - 3, palm[1] - 9 + Math.sin(time * 9), time * 2, () => { glow(ctx, 0, 0, 20, power, GLOW.violet); k.put('staff light'); }, 0.8 * power, 0.8 * power);
        k.at(0.5 + turn, 0, 0, () => k.put('mage body'), 1.04 - Math.abs(turn) * 0.05, 0.92 + breath * 0.012, wind * 0.05 - turn * 0.1);
        k.at(3 + turn * 1.4, -16, -lean * 0.7 - power * 0.06 + breath * 0.01, () => {
          k.put(`mage ${mood}`);
          k.at(-14, -54, wind * 0.16 - turn * 0.18, () => k.put('mage hat tip'));
          k.at(1, -22, 0, () => k.put('mage hat'));
        }, 0.9, 0.9);
        k.at(staff[0], staff[1], staff[2] - lean, () => {
          glow(ctx, 2, -41, 20 + (hit + power) * 16, 0.45 + 0.35 * Math.max(hit, power) + Math.sin(time * 5) * 0.06, GLOW.violet);
          k.put('staff');
          k.at(2.2, -41.5 + Math.sin(time * 3) * 0.8, 0, () => k.put('staff light'));
        });
        far.fore();
        if (cast) { near.both(); glow(ctx, palm[0] + 5, palm[1] - 1, 12 + spark * 6, spark * 0.9, GLOW.violet); }
      });
    },
  },
  witch: {
    behind({ k, wind, hit }) { k.at(-2 + hit * 2, -26, 0.14 + wind * 0.1 + hit * 0.15, () => k.put('witch cape'), 1, 1, -wind * 0.13); },
    front({ k, ctx, p, hit, power, wind, breath, mood, time, step, swing }) {
      // Bent over the branch. Attack: the branch goes back over the shoulder and whips down, and a spore flies off. Skill: both arms up, the light boils over.
      let branch = [21, -0.5 + breath * 0.4, 0.2 - step * 0.05], claw = [-13 - step * 3, 1], turn = 0;
      if (swing > 0) {
        const back = smooth(0.52, 1, p), out = smooth(0.08, 0.26, p);
        branch = mixed(mixed([11, -17, -0.75], [23, -4, 0.95], out), branch, back);
        branch[0] += Math.sin(out * Math.PI) * 4 * (1 - back);
        claw = mixed(mixed([4, -4], [-17, -13], out), claw, back); // the free hand swings the other way
        turn = between(-0.8, 0.7, out) * (1 - back);
      }
      branch = mixed(branch, [20, -14, 0.25], power); claw = mixed(claw, [-19, -24], power); turn = between(turn, -0.3, power);
      const lean = 0.09 + turn * 0.17 - power * 0.12;
      k.at(0, Math.max(0, turn) * 1.5, lean, () => {
        const near = limb(k, 'witch', nearShoulder(Math.min(0, turn), -7.5), claw, 9);
        const far = limb(k, 'witch', farShoulder(Math.min(0.3, turn), 8), branch, 9);
        near.both();
        far.upper();
        if (power) for (let i = 0; i < 3; i++) { // drops rise from the open hand
          const up = (time * 1.3 + i / 3) % 1;
          glow(ctx, claw[0] - 2 + Math.sin(time * 6 + i * 2) * 4, claw[1] - 3 - up * 26, 9 * (1 - up) + 3, power * (1 - up), GLOW.venom);
        }
        k.at(0.5 + turn, 0, 0, () => k.put('witch body'), 1.02 - Math.abs(turn) * 0.05, 0.92 + breath * 0.012, wind * 0.04 - turn * 0.08);
        k.at(4 + turn * 1.6, -15.2, -lean * 0.55 + breath * 0.01, () => {
          k.put(`witch ${mood}`);
          k.at(-3, -57, -2.5 + wind * 0.12 - turn * 0.2, () => k.put('witch hat tip'), 0.95, -0.95);
          k.at(1, -22, -0.06, () => k.put('witch hat'));
        }, 0.88, 0.88);
        k.at(branch[0], branch[1], branch[2] - lean, () => {
          glow(ctx, 2, -37, 21 + (hit + power) * 16, 0.45 + 0.35 * Math.max(hit, power) + Math.sin(time * 4) * 0.08, GLOW.venom);
          k.at(2.5, -37 + Math.sin(time * 2.6) * 0.8, 0, () => k.put('branch light'), 1 + power * 0.25, 1 + power * 0.25);
          k.put('branch');
        });
        far.fore();
      });
    },
  },
  archer: {
    behind({ k, wind }) {
      k.at(-1, -26, 0.1 + wind * 0.09, () => k.put('archer cape'), 1, 1, -wind * 0.12);
      k.at(-9, -25, -0.42, () => k.put('quiver'));
    },
    front({ k, ctx, p, hit, power, wind, breath, mood, swing, step }) {
      // Attack: the string snaps, the hand flies back, takes the next arrow from the quiver and lays it on. Skill: leaning back, three glowing arrows aimed at the sky.
      const loose = swing > 0 ? smooth(0.04, 0.12, p) : 0;
      const draw = Math.max(swing > 0 ? 1 - loose : 0, power);
      const next = swing > 0 ? smooth(0.62, 0.86, p) * (1 - smooth(0.9, 1, p)) : 0; // the new arrow comes over the shoulder
      const shake = swing > 0 && p > 0.08 && p < 0.55 ? Math.sin(p * 90) * 1.6 * (0.55 - p) : 0;
      const turn = swing > 0 ? between(-0.9, -0.2, smooth(0.1, 0.4, p)) * (1 - smooth(0.6, 1, p)) : 0;
      const lean = -power * 0.2 - draw * 0.04 + (loose ? hit * 0.05 : 0);
      const bow = mixed([22 + hit * 3, -3 + breath * 0.4 - step * 0.6, 0.14 - hit * 0.14], [23, -13, -0.62], power);
      if (swing > 0) bow[1] = between(-7, bow[1], smooth(0.5, 1, p));
      k.at(0, 0, lean, () => {
        const pull = draw * 13;
        const bowTurn = bow[2] - lean;
        const onString = (d) => [bow[0] - Math.cos(bowTurn) * d, bow[1] - Math.sin(bowTurn) * d];
        const rest = [-10 - step * 3, 2.5];
        let hand = draw > 0.05 ? onString(4 + pull) : rest;
        if (swing > 0 && loose > 0) { // back from the string, over the shoulder to the quiver, forward again
          const fling = [-17, -12], reach = [-15, -25];
          hand = mixed(mixed(mixed(onString(17), fling, smooth(0.05, 0.18, p)), reach, smooth(0.26, 0.5, p)), mixed([9, -8], rest, smooth(0.88, 1, p)), smooth(0.6, 0.86, p));
        }
        const near = limb(k, 'archer', nearShoulder(turn, -7), hand, 9);
        const far = limb(k, 'archer', farShoulder(turn, 7.5), bow, 9);
        k.at(-7, -12, wind * 0.13 - hit * 0.1, () => k.put('scarf'), 1, 1, wind * 0.15);
        const behind = hand[1] < -14 && !power; // the hand is at the quiver
        if (behind) near.both();
        far.upper();
        k.at(0.5, 0, 0, () => k.put('archer body'), 1.03 - Math.abs(turn) * 0.05, 0.9 + breath * 0.012);
        k.at(3 - power * 2, -16, -lean * 0.4 - power * 0.12 + breath * 0.008, () => k.put(`archer ${mood}`), 0.88, 0.88);
        k.at(bow[0], bow[1], bowTurn, () => {
          if (hit || power) glow(ctx, 4 + power * 14, 0, 24 + power * 6, Math.max(hit * 0.4, power * 0.7), GLOW.cyan);
          ctx.strokeStyle = '#c9fff6'; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(-5, -26.5); ctx.lineTo(-4 - pull / 0.88 + shake, 0); ctx.lineTo(-5, 26.5); ctx.stroke();
          if (draw > 0.1) for (const fan of power > 0.3 ? [-0.24, 0.24, 0] : [0]) k.at(8 - pull + power * 8, 0, fan, () => k.put('arrow'));
          k.put('bow');
        }, 0.88, 0.88);
        far.fore();
        if (next > 0.05) k.at(hand[0] + 14, hand[1] + 1, 0.1 - (1 - next) * 0.9, () => k.put('arrow'), 0.88, 0.88);
        if (!behind) near.both();
      });
    },
  },
  hunter: {
    behind({ k, wind, hit }) { k.at(-1 - hit, -26, 0.08 + wind * 0.07 - hit * 0.06, () => k.put('hunter cape'), 1.05, 1, -wind * 0.09); },
    front({ k, ctx, p, hit, power, wind, breath, mood, swing, step }) {
      // Attack: a heavy, level shot that kicks the whole body back. Then the near hand grabs the string and pulls it home. Skill: one hand high, the other holds the bow.
      const shot = swing > 0 ? smooth(0, 0.08, p) * (1 - smooth(0.66, 0.92, p)) : 0; // the string is loose
      const kick = swing > 0 ? smooth(0, 0.08, p) * (1 - smooth(0.14, 0.5, p)) : 0;
      const crank = swing > 0 ? smooth(0.42, 0.6, p) * (1 - smooth(0.92, 1, p)) : 0;
      const turn = -kick * 0.8 - power * 0.4 + crank * 0.35;
      const lean = 0.03 - kick * 0.2 - power * 0.1 + crank * 0.08;
      k.at(0, 0, lean, () => {
        const x = 11 - kick * 7 - power * 2, y = -2 + breath * 0.4 - step * 0.6 + power * 2 + crank * 2;
        const tilt = -0.05 - kick * 0.16 + power * 0.28 + step * 0.02 + crank * 0.16 - lean;
        const stock = (d, up = 0) => [x + Math.cos(tilt) * d + Math.sin(tilt) * up, y + Math.sin(tilt) * d - Math.cos(tilt) * up];
        const string = between(-1, 11, shot);
        const grab = mixed(stock(-3), stock(string, 2), crank);
        const palm = mixed(grab, [-16, -26], power);
        const near = limb(k, 'hunter', nearShoulder(turn, -9), palm, 9.6);
        const far = limb(k, 'hunter', farShoulder(turn, 10), stock(11), 9.6);
        far.both(); // the far hand carries the front
        k.at(0.5, 0, 0, () => k.put('hunter body'), 1.04 - Math.abs(turn) * 0.04, 0.94 + breath * 0.012, wind * 0.02);
        k.at(1 + turn, -11, wind * 0.015, () => k.put('hunter collar'), 1, 0.92 + breath * 0.02);
        k.at(3 + turn * 2, -17 + breath * 0.2, -lean * 0.5 + breath * 0.008 + crank * 0.08, () => k.put(`hunter ${mood}`), 0.88, 0.88);
        k.at(x, y, tilt, () => {
          if (hit || power) glow(ctx, 22, 0, 22 + power * 8, Math.max(kick * 0.9, power * 0.6), GLOW.ice);
          k.put('crossbow');
          ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(10.5, -21.5); ctx.lineTo(string, -3.5); ctx.lineTo(10.5, 21.5); ctx.stroke();
          if (shot < 0.3) k.at(12, -3.8, 0, () => k.put('bolt'), 0.9, 0.9);
        });
        if (power) glow(ctx, palm[0] - 1, palm[1] - 4, 16 + power * 6, power * 0.9, GLOW.ice);
        near.both();
      });
    },
  },
};

// The trail of the blade. colors: the wide part and the bright edge.
function slash(ctx, x, y, r, p, [wide, edge] = ['255,170,60', '255,240,190']) {
  const end = between(-2.2, 0.75, smooth(0.02, 0.34, p));
  const start = between(-2.2, 0.6, smooth(0.16, 0.6, p));
  if (end - start < 0.05) return;
  const fade = 1 - smooth(0.3, 0.5, p);
  for (const [thick, color] of [[15, `rgba(${wide},${0.5 * fade})`], [7, `rgba(${edge},${0.9 * fade})`]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, start, end);
    for (let i = 10; i >= 0; i--) { const a = between(start, end, i / 10); const d = r - thick * Math.sin((i / 10) ** 1.8 * Math.PI); // thin at both ends
      ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
    ctx.fill();
  }
}

// Where something heavy hits the ground.
function dust(ctx, x, strength, p) {
  const before = ctx.globalAlpha;
  ctx.globalAlpha = before * strength * 0.6 * (1 - smooth(0.4, 0.8, p));
  ctx.fillStyle = '#cbb9a0';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + (i - 2) * (4 + p * 12), -1 - (i % 2) * p * 12, 2.4 + (i % 3) * 1.1, 0, 7); ctx.fill(); }
  ctx.globalAlpha = before;
}

// ---------- Fallen heroes ----------
// Sitting slumped on the ground, teary, with their things dropped beside them.
hero('tear', (b) => { b.solid('M0 -4 Q3.200 0.500 0 3 Q-3.200 0.500 0 -4 Z', '#8fdcff', { sh: 0, li: 0.8, rim: 0, lw: 0.7, light: '#ffffff' }); });
hero('mage bare', (b) => {
  mageHead(b, 'sad', false);
  const crown = 'M-15.500 -16 Q-19 -35 -1 -36.500 Q-3 -40 -8 -40 Q1 -43 6 -36.500 Q22 -35 20.500 -16';
  b.solid(`${crown} Q15 -22 9 -21 Q2 -22 -5 -20 Q-11 -18 -15.500 -16 Z`, HAIR, { sh: 0, li: 1.4, rim: 1.2, light: '#ffffff', lw: 0, glint: 0.1, deep: 0.1 });
  b.line(crown, lineOf(HAIR), 1.3);
  b.line('M3 -34 Q-6 -30 -8 -19 M4 -34 Q1 -28 1 -20 M7 -33 Q13 -29 13 -20', '#a68fce', 1.1);
});

export function drawFallen(ctx, cls, since, time) {
  const t = Math.min(1, since / 0.45);
  if (t < 0.55) { // knocked back
    ctx.save();
    ctx.translate(-t * 8, -Math.sin((t / 0.55) * Math.PI) * 13);
    ctx.rotate(-t * 0.9);
    drawHero(ctx, cls, { sad: true, time: 0 });
    ctx.restore();
    return;
  }
  whole(ctx, 0, (brushes, ctx) => {
  const k = brushes();
  const land = t < 1 ? Math.sin(((t - 0.55) / 0.45) * Math.PI) * 0.16 : 0;
  const sob = Math.sin(time * 5) * 0.4 + Math.sin(time * 1.7) * 0.6;
  if (cls === 'fighter') k.at(-25, -3, -1.42, () => k.put('sword'), 0.9, 0.9);
  if (cls === 'mage') {
    k.at(-24, -5, -0.3, () => { k.at(-15, -32, 0.1, () => k.put('mage hat tip')); k.put('mage hat'); }, 0.7, 0.7);
    k.at(4, -1, 1.5, () => { k.put('staff'); k.at(2.2, -41.5, 0, () => k.put('staff light')); }, 0.8, 0.8);
  }
  if (cls === 'witch') {
    k.at(-25, -5, -0.25, () => { k.at(-3, -35, -2.5, () => k.put('witch hat tip'), 0.95, -0.95); k.put('witch hat'); }, 0.7, 0.7);
    k.at(4, -1, 1.5, () => { k.at(2.5, -37, 0, () => k.put('branch light')); k.put('branch'); }, 0.85, 0.85);
  }
  if (cls === 'rogue') { k.at(33, -3, 1.4, () => k.put('dagger')); k.at(-27, -2, -1.75, () => k.put('dagger')); }
  if (cls === 'hunter') k.at(30, -5, 0.08, () => k.put('crossbow'), 0.85, 0.6);
  if (cls === 'berserker') k.at(-19, -4, -1.5, () => k.put('axe'), 0.9, 0.9);
  if (cls === 'archer') { k.at(29, -4, 1.45, () => k.put('bow'), 0.85, 0.85); k.at(-24, -2, 0.1, () => k.put('arrow')); }
  k.at(0, 0, 0, () => {
    if (cls !== 'mage') k.at(-5, -18, 0.42, () => k.put(`${cls} cape`), 0.92, 0.78);
    k.at(-5, -4.5, -1.15, () => k.put(`${cls} leg`), 0.95, 0.75);
    k.at(-3, -4, -0.1, () => k.put(`${cls} body`), 1, 0.92 + sob * 0.01);
    k.at(11, -4.5, -1.3, () => k.put(`${cls} leg`), 1, 0.95);
    if (cls === 'berserker') k.at(-2, -13.5, 0, () => k.put('berserker fur'), 0.95, 0.9);
    if (cls === 'hunter') k.at(-1, -13, 0, () => k.put('hunter collar'), 0.95, 0.85);
    k.at(1, -18 + sob * 0.35, 0.2 + sob * 0.012, () => {
      if (cls === 'fighter') k.at(-3, -31, -0.55, () => k.put('plume'), 0.9, 0.8);
      if (cls === 'rogue') k.at(-11, -22, -0.75, () => k.put('rogue ribbons'), 0.85, 0.75);
      k.put(cls === 'mage' || cls === 'witch' ? `${cls} bare` : `${cls} sad`);
      for (let i = 0; i < 2; i++) { // tears roll down and drop
        const age = (time * 0.55 + i * 0.5) % 1;
        ctx.globalAlpha = Math.min(1, (1 - age) * 3, age * 6);
        k.at(i ? 14.5 : 0.5, -4.5 + age * age * 16, -0.2, () => k.put('tear'), 0.9, 0.9);
        ctx.globalAlpha = 1;
      }
    });
    limb(k, cls, [-9, -14.5], [-15, -1.5], 7.6).both();
    if (cls === 'berserker') k.at(-12, -15, 0, () => k.put('berserker shoulder'), 0.9, 0.85);
    if (cls === 'fighter') k.at(33, -7, 0.95, () => k.put('shield'), 0.85, 0.72);
  }, 1 + land, 1 - land);
  });
}

// ---------- Monster helpers ----------
// An oval with pointed tufts all around: moss or fur.
export function shag(cx, cy, rx, ry, count, length, seed) {
  const at = (a, r) => [cx + Math.cos(a) * (rx + r), cy + Math.sin(a) * (ry + r)];
  const n = (v) => v.toFixed(2);
  let d = `M${n(cx + rx)} ${n(cy)}`;
  for (let i = 1; i <= count; i++) {
    const a = (i / count) * Math.PI * 2;
    const mid = a - Math.PI / count;
    const long = length * (0.65 + pick(seed + i) * 0.7);
    const [x, y] = at(a, 0);
    const [mx, my] = at(mid, long * 0.45);
    const [tx, ty] = at(mid, long);
    d += ` Q${n(mx)} ${n(my)} ${n(tx)} ${n(ty + 0.4 * long)} Q${n(mx)} ${n(my)} ${n(x)} ${n(y)}`;
  }
  return `${d} Z`;
}
// A burning eye under a slanted lid. s: size, out: which way its outer corner points.
export function evilEye(b, x, y, s, out, { color = '#ffc53a', core = '#fff3b0', rgb = GLOW.amber, dark = '#1d1420', dazed = false } = {}) {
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
// Each tooth or claw: x, y and its length. A length below zero points down.
export const teeth = (b, points, size, color = '#fff3d6') => points.forEach(([x, y, up = 1]) => b.solid(`M${x - size * 0.5} ${y} L${x} ${y - size * 1.5 * up} L${x + size * 0.5} ${y} Z`, color, { sh: 0.6, li: 0, rim: 0, lw: 0.8, line: '#4a3040' }));
// Moss over an edge. Each clump: x and how far it hangs below y. Round at the bottom, uneven on purpose.
export function hanging(clumps, y, mound = false) {
  const n = (v) => v.toFixed(1);
  const first = clumps[0][0] - 5;
  let d = `M${first} ${y}`;
  clumps.forEach(([x, drop], i) => {
    const right = i + 1 < clumps.length ? (x + clumps[i + 1][0]) / 2 : x + 5;
    const left = i ? (x + clumps[i - 1][0]) / 2 : first;
    const gap = y + Math.min(drop, clumps[i + 1]?.[1] ?? 0) * 0.35;
    d += ` C${n(left - 0.5)} ${n(y + drop * 0.8)} ${n(x - 3)} ${n(y + drop)} ${n(x)} ${n(y + drop)} C${n(x + 3.5)} ${n(y + drop)} ${n(right + 0.5)} ${n(y + drop * 0.7)} ${n(right)} ${n(gap)}`;
  });
  const last = clumps.at(-1)[0] + 5;
  return `${d} ${mound ? `Q${last + 3} ${y - 7} ${last - 8} ${y - 8} Q${last - 14} ${y - 15} ${last - 25} ${y - 10} Q${last - 35} ${y - 19} ${last - 47} ${y - 11} Q${last - 58} ${y - 17} ${first + 8} ${y - 8} Q${first - 2} ${y - 8} ${first} ${y}` : ''} Z`;
}
export const faces = (name, paint) => { beast(name, (b) => paint(b, false)); beast(`${name} dazed`, (b) => paint(b, true)); };

// ---------- Mossling: a mossy boulder that lures you with a little light ----------
const MOSS = '#6fae45';
const STONE = '#948576';
beast('moss foot', (b) => {
  b.solid('M-7.500 0 Q-8 -7 0 -7.500 Q7 -7 6.500 0 Z', '#7b6d62', { sh: 2.2, rim: 0.8 });
  teeth(b, [[-5, 0.6], [-0.5, 0.8]], 3.2, '#e9dcc0');
});
beast('moss hand', (b) => { // the shoulder is at (0, 0), a mossy arm with a stone fist to the left
  b.solid('M8 -9 Q-3 -10 -9 -4 L-13 -5 L-12 -1 L-16 2 L-11 4 L-12 8 L-6 7 Q2 9 8 7 Z', '#5b9440', { sh: 2, rim: 0, lw: 1.1, deep: 0.3, glint: 0.1, inside: () => b.line('M-6 -4 q1 2.500 2 0.500 M-1 -5 q1 2.500 2 0.500 M-7 2 q1 2.500 2 0.500 M-2 1 q1 2.500 2 0.500', '#2f5f2a', 0.7) });
  b.melt(8, -1, 4, 12);
  b.solid('M-20 3 L-17 -1.500 L-11 -1 L-8 3 L-10 9 L-17 9.500 L-21 7 Z', STONE, { sh: 2, li: 1, rim: 0, inside: () => b.line('M-17 1 L-15 4 L-17 7 M-12 1 L-11 4', '#3a2f3a', 0.6) });
});
// A stalk that bends forward over the brow, with a glowing seed at the end. Its root is at (0, 0).
beast('moss stalk', (b) => {
  const stalk = 'M0 2 Q3 -11 -7 -12 Q-13 -12.500 -15 -8';
  b.line(stalk, lineOf(MOSS), 4.6); b.line(stalk, '#8cc84e', 2.4);
  b.solid('M0 -4 Q6 -13 15 -10 Q12 -2 0 -4 Z', '#a6dc5c', { sh: 1.8, li: 1, rim: 0 }); // leaf
});
beast('moss light', (b) => {
  b.shine(0, 4, 13, GLOW.amber, 0.9);
  b.solid('M0 -1 Q5.500 2.500 4 6.500 Q2.500 9.500 0 9.500 Q-2.500 9.500 -4 6.500 Q-5.500 2.500 0 -1 Z', '#ffc648', { sh: 1.4, li: 0, rim: 0, lw: 1.1 });
  b.oval(-1, 5, 1.7, 2.3, '#fffbe0');
});
beast('moss light out', (b) => b.solid('M0 -1 Q5.500 2.500 4 6.500 Q2.500 9.500 0 9.500 Q-2.500 9.500 -4 6.500 Q-5.500 2.500 0 -1 Z', '#75705c', { sh: 1.4, li: 0, rim: 0, lw: 1.1 }));
faces('mossling', (b, dazed) => {
  // A big stone jaw with an underbite, wider than the head
  b.solid('M-22 -12 L-17 -18 L12 -18 L20.500 -12 L19 -4 L12 -0.500 L-13 -0.500 L-21 -4 Z', STONE, { sh: 3.4, li: 1.2, rim: 0, inside: () => { b.line('M13 -10 L10 -6 L12 -2 M-17 -4 L-14 -6 M-20 -11 L-17 -8 L-18 -5 M5 -4 L7 -2 M16 -14 L14 -11', '#3a2f3a', 0.7); b.line('M13.700 -9.500 L10.800 -5.800 M-19.300 -10.500 L-16.300 -7.600 M-10 -2.500 L-4 -2', '#d8cbb8', 0.4, 0.7); b.fill('M12 -2 Q16 -6 21 -5 V1 H12 Z', '#5d7f3a', 0.7); } });
  b.solid('M-18 -24 H14 V-10 Q-3 -7.500 -18 -10 Z', '#4a4048', { sh: 0, li: 0, rim: 0, lw: 0 }); // deep shade under the moss
  b.fill('M-18.500 -11.500 Q-4 -9 13 -11.500 L11 -7 Q-3 -5 -16.500 -7 Z', '#24121f');
  teeth(b, [[-15, -6.8, 1.25], [-8.5, -6, 0.7], [-2.500, -5.8, 0.7], [3.5, -6, 0.7], [9.5, -6.8, 1.25]], 4.6);
  evilEye(b, -12, -17, 4.4, -1, { dazed });
  evilEye(b, 3, -17, 5, 1, { dazed });
  // The moss is one heavy coat: long at the back, short over the brow
  b.solid('M-21.500 -19 Q-23 -37 -1 -38 Q23 -38 23.500 -13 Q24 -5 20.500 -2 Q19 -6 17 -7 Q17 -11 13.500 -12.500 Q14 -18 11.500 -20.500 Q7 -23.500 3 -21 Q-0.500 -17 -4 -16.500 Q-7 -18 -10 -21.500 Q-15 -24.500 -21.500 -19 Z', MOSS, {
    sh: 5.5, li: 1.8, rim: 1,
    inside: () => { // a few big tufts, no scribble
      for (const [x, y] of [[-12, -30], [-1, -32], [10, -30], [4, -25.5], [17, -21], [15.5, -14]]) b.line(`M${x - 3} ${y} Q${x - 1.500} ${y + 3.500} ${x} ${y + 0.800} Q${x + 1.500} ${y + 3.500} ${x + 3} ${y}`, '#2f5f2a', 0.9);
      for (let i = 0; i < 26; i++) { const x = -19 + pick(i) * 40, y = -36 + pick(i + 40) * 26; b.line(`M${x} ${y} q${pick(i + 9) - 0.5} 1.500 ${pick(i + 3) * 2 - 1} 3`, i % 3 ? '#3f7433' : '#b5dc72', 0.5, 0.75); } // single strands
    },
  });
  b.solid('M9 -36 L13 -44.500 L18 -38 L22.500 -39.500 L22 -28 L14 -29 Z', STONE, { sh: 2.4, li: 1.2, rim: 0, inside: () => { b.line('M13 -43 L15 -37 L12 -32 M18 -37 L20 -31', '#3a2f3a', 0.7); b.line('M13.800 -42 L15.700 -37', '#d8cbb8', 0.4, 0.7); } }); // stones on its back
});

// ---------- Puddlekin: a small wave with a lily pad for a helmet ----------
const WATER = '#3fa6bd';
const wet = { rimColor: '#e6fffb', light: '#c9fbf6', shade: '#1f5f8a', line: '#0e3148' };
beast('water fist', (b) => { // a wave that comes out of the body at (18, 0)
  b.solid('M22 9 Q8 8 2 7.500 Q-1 7 -4 6 L-10 11 L-8.500 4 L-15 5 L-10 -1 L-14 -6 L-6 -5.500 Q4 -10 22 -9 Z', '#45aabf', { ...wet, sh: 2.4, li: 1.4, deep: 0.3, glint: 0.1, inside: () => b.line('M20 -3 Q8 -5 -3 -1 M20 3 Q8 2 -4 3', '#c9fbf6', 0.5, 0.6) });
  b.oval(-2, -3.5, 3, 1.1, '#ffffff', 0.7, -0.15);
  b.melt(20, 0, 5, 16);
});
beast('water foot', (b) => {
  b.solid('M-27 0 L-23 -5 L-21 -2.500 L-16 -9 L-12 -3 L12 -3 L17 -9 L20 -3 L24 -6 L27 0 Q0 5 -27 0 Z', '#5cc0cf', { ...wet, sh: 2 });
});
faces('puddlekin', (b, dazed) => {
  b.solid('M-20 0 Q-25 -12 -20 -24 Q-14 -38 1 -39 Q17 -39 21 -24 Q25 -11 20 0 Q0 4 -20 0 Z', WATER, {
    ...wet, sh: 5, li: 2, rim: 1.6, paint: b.fade(-40, 2, '#6fd4d8', '#3aa0bb', '#23679a'),
    inside: () => {
      b.oval(3, -8, 15, 9, '#1b5583', 0.45);
      b.line('M9 -7 L17 -10 M11 -9.500 L12 -5 M14 -11 L15 -6 M17 -10 L20 -13 M17 -10 L20 -7', '#bdeef0', 1, 0.65); // a swallowed fish
      for (const [x, y, r] of [[13, -20, 2.2], [16, -26, 1.3], [-16, -8, 1.5], [9, -16, 1]]) b.line(`M${x + r} ${y} a${r} ${r} 0 1 0 0 0.010`, '#d8fff8', 0.8);
      b.fill('M-18 -13 Q-20 -25 -13 -31 Q-15 -22 -14 -13 Z', '#ffffff', 0.45); b.line('M-19 -5 Q-10 -2 -2 -4 T17 -4 M-16 -1 Q-6 1 4 -1 T18 -1', '#a8f0ee', 0.5, 0.6); b.line('M18 -24 Q21 -14 18 -4', '#8fe4ea', 0.7, 0.6); b.fill('M-20 0 Q-16 -6 -10 -1 Q-4 -5 2 0 Q10 -5 18 0 V4 H-20 Z', '#123f66', 0.35);
    },
  });
  const look = { dazed, color: '#fff08a', core: '#ffffff', dark: '#0e2c44' };
  evilEye(b, -11.5, -18.5, 4.3, -1, look);
  evilEye(b, 3.5, -18.5, 4.7, 1, look);
  b.solid('M-15 -11 Q-4 -7.500 8 -11.500 Q6 -2.500 -4 -2.500 Q-13 -3 -15 -11 Z', '#0d2a47', { sh: 0, li: 0, rim: 0, lw: 1 });
  teeth(b, [[-12, -9.5, -1], [-8, -8.8, -1], [-3.5, -8.4, -1], [1, -8.8, -1], [5, -9.8, -1]], 3, '#e6fffb');
  teeth(b, [[-9.5, -3.6], [-1, -3], [3, -4]], 2.6, '#e6fffb');
  // Lily pad, pulled down over the brow
  b.solid('M-25 -25 Q-22 -38 2 -42 Q24 -42 25 -31 Q24 -26 14 -25 L9 -31 L6 -24 Q-10 -20 -25 -25 Z', '#5f9f3f', {
    sh: 3.4, li: 1.6, rim: 1.1,
    inside: () => { b.line('M6 -34 L-22 -27 M6 -34 L-12 -38 M6 -34 L23 -31 M6 -34 L-5 -24 M6 -34 L8 -41 M-8 -30.500 L-13 -26 M-10 -29.800 L-17 -30.500', '#2f6a2f', 0.7); b.line('M-21 -28.500 Q-8 -40 4 -40.500', '#c8ec8a', 0.45, 0.7); b.fill('M16 -36 L20 -34 L17 -32 Z M-18 -27 L-15 -25 L-19 -24.500 Z', '#7a5a34', 0.8); b.oval(-9, -35, 5, 1.6, '#e2f7a0', 0.7, -0.25); },
  });
});
beast('water lily', (b) => {
  b.solid('M-7 -3 Q-6 -10 0 -13 Q6 -10 7 -3 Q0 2 -7 -3 Z', '#d8558c', { sh: 2, li: 1, rim: 0.7 });
  b.solid('M-10 -4 Q-9 -8 -6 -9 Q-3 -5 0 1 Q-7 1 -10 -4 Z M10 -4 Q9 -8 6 -9 Q3 -5 0 1 Q7 1 10 -4 Z', '#f585ad', { sh: 1.4, li: 0.9, rim: 0.6, lw: 1.1 });
});

// ---------- Cinder Bat: coal fur, burning from the inside ----------
const COAL = '#6f4a98';
beast('bat wing', (b) => { // the root is at (0, 0), the wing points left
  b.solid('M2 -5 Q-12 -20 -24 -19 L-37 -12 Q-31 -8 -32 0 Q-26 -3 -22 5 Q-17 -1 -12 8 Q-7 2 1 6 Z', '#7a3f86', {
    sh: 3, li: 0, rim: 0, paint: b.fade(-18, 8, '#5a2f7c', '#a4467a', '#f0793c'),
    inside: () => { b.line('M-24 -19 Q-28 -9 -32 0 M-24 -19 Q-22 -6 -22 5 M-24 -19 Q-14 -8 -12 8', '#33184e', 1.1); b.line('M-29 -12 L-26 -5 M-19 -10 L-17 -2 M-11 -9 L-8 1 M-25 -9 L-24 -1', '#ffb04a', 0.45, 0.6); },
  });
  b.line('M-32 0 Q-26 -3 -22 5 Q-17 -1 -12 8 Q-7 2 1 6', '#ffb04a', 1.3);
  b.line('M2 -3 Q-12 -19 -24 -19 L-36 -12', '#22112f', 4.4); b.line('M2 -3 Q-12 -19 -24 -19 L-36 -12', '#8a5cae', 2.4);
  b.solid('M-26 -18 L-28 -27 L-21 -20 Z', '#f0dcc0', { sh: 1, li: 0, rim: 0, lw: 1 });
});
faces('cinderBat', (b, dazed) => {
  b.shine(0, 2, 26, GLOW.ember, 0.35);
  for (const s of [-1, 1]) b.solid(`M${s * 3} -9 Q${s * 5} -20 ${s * 15} -29 Q${s * 20} -16 ${s * 13} -4 Z`, COAL, { sh: 2.6, li: 1.2, rim: 1, inside: () => b.fill(`M${s * 7} -10 Q${s * 8} -18 ${s * 14} -24 Q${s * 16} -14 ${s * 11} -6 Z`, '#ff8a3c') });
  b.solid(shag(0, 0, 14, 12.5, 15, 4.5, 9), COAL, {
    sh: 5, li: 1.4, rim: 1.2,
    inside: () => { b.fill('M-16 -2 Q-2 10 13 -2 Q8 14 -2 13 Q-13 13 -16 -2 Z', '#9a6cc0', 0.8); for (let i = 0; i < 34; i++) { const x = -14 + pick(i) * 28, y = -12 + pick(i + 50) * 24; b.line(`M${x} ${y} l${x * 0.08} 2.400`, i % 3 ? '#3c2358' : '#b48ad8', 0.5, 0.8); } }, // lighter muzzle, single hairs
  });
  const look = { dazed, color: '#ff8a2a', core: '#ffe680', rgb: GLOW.ember };
  evilEye(b, -8.5, -1.5, 4.7, -1, look);
  evilEye(b, 5, -1.5, 5, 1, look);
  b.solid('M-17 -8 Q-9 -8.500 -2 -1.500 Q5 -8.500 14 -9 Q6 -15 -2 -9.500 Q-9 -15 -17 -8 Z', '#3c2358', { sh: 0, rim: 0, li: 0.8, lw: 0.9 }); // brow
  b.fill('M-10 5 Q-2 3.500 6 5 Q4 12 -2 12 Q-8 12 -10 5 Z', '#2b0f24');
  teeth(b, [[-6.5, 5, -1.2], [2.5, 5, -1.2]], 4.4);
  b.oval(-2, 2.6, 1.7, 1.1, '#22112f');
});
beast('bat foot', (b) => { b.line('M0 0 V4 M0 4 L-3 7 M0 4 L0 8 M0 4 L3 7', '#22112f', 2.6); b.line('M0 0 V4 M0 4 L-3 7 M0 4 L0 8 M0 4 L3 7', '#f0b070', 1.1); });

// ---------- Bramblehog: a boar with a thicket on its back ----------
const thorn = (b, x, y, turn, long, color, tip) => b.at(x, y, turn, () => {
  b.solid(`M-4.500 2 Q-2.500 ${-long * 0.5} 2.500 ${-long} Q3.500 ${-long * 0.45} 4.500 2 Z`, color, { sh: 1.8, li: tip ? 1 : 0, rim: 0, inside: () => { if (!tip) return; b.fill(`M-2 ${-long * 0.78} L6 ${-long * 0.68} V${-long - 2} H-2 Z`, tip); b.line(`M0.500 0 Q0.500 ${-long * 0.5} 2.200 ${-long}`, '#2a4522', 0.6, 0.8); } });
});
beast('hog thorns', (b) => {
  b.solid('M-13 -24 Q-10 -36 6 -36 Q24 -34 28 -18 Q30 -8 24 -4 L10 -6 Z', '#33502f', { sh: 3, li: 0, rim: 1 });
  for (const [x, y, a, l] of [[-9, -29, -0.35, 17], [0, -32, -0.05, 21], [10, -32, 0.3, 22], [19, -27, 0.65, 21], [24, -19, 1.05, 18], [25, -11, 1.45, 13]]) thorn(b, x, y, a, l, '#3f5c34'); // dark, so the front ones and the face come first
});
beast('hog thorns front', (b) => {
  for (const [x, y, a, l] of [[-7, -25, -0.2, 13], [2, -27, 0.1, 16], [11, -25, 0.45, 17], [18, -19, 0.8, 16], [19, -11, 1.2, 13]]) thorn(b, x, y, a, l, '#688d42', '#d9d79a');
  for (const [x, y] of [[-3, -31], [15, -29]]) { b.solid(`M${x - 3.2} ${y} a3.200 3.200 0 1 0 6.400 0 a3.200 3.200 0 1 0 -6.400 0 Z`, '#e03a48', { sh: 1.4, li: 0, rim: 0, lw: 1 }); b.oval(x - 1.1, y - 1.1, 0.9, 0.8, '#ffffff'); }
});
beast('hog leg', (b) => {
  b.solid('M-6 -5 Q0 -12 6.500 -5 Q5 1 3.500 3 L4.500 7 L-6.500 7 L-4 3 Q-5 0 -6 -5 Z', '#bb7845', { sh: 2.4, li: 0, rim: 0, lw: 0 });
  b.line('M-6 -5 Q-5 0 -4 3 L-6.500 7 L4.500 7 L3.500 3 Q5 1 6.500 -5', lineOf('#bb7845'), 1.1);
  b.melt(0, -9, 3, 10);
  teeth(b, [[-4.5, 7.6], [0, 7.6]], 3.4, '#eadcc0');
});
faces('bramblehog', (b, dazed) => {
  b.solid('M20 -6 Q22 -26 4 -29 Q-16 -33 -24 -23 L-32 -17 Q-35 -10 -30 -6 Q-22 -2 0 -2 Q17 -2 20 -6 Z', '#cc8850', {
    sh: 5, li: 1.4, rim: 0,
    inside: () => { for (let i = 0; i < 46; i++) { const x = -26 + pick(i) * 46, y = -28 + pick(i + 60) * 24; b.line(`M${x} ${y} l3 1.300`, i % 4 ? '#8a4f30' : '#f0c088', 0.55, 0.75); } b.line('M-6 -14 l4 3 M-4 -15.500 l4 3', '#7c3f34', 0.8); b.fill('M-14 -2 Q0 -9 16 -2 V4 H-14 Z', '#e8bd84', 0.6); b.fill('M-36 -18 Q-22 -17 -17 -10 Q-15 -4 -20 0 H-36 Z', '#e8b27c', 0.9); },
  });
  b.solid('M-9 -27 L-6 -38 L1 -27 Q-2 -22 -9 -27 Z', '#a8663c', { sh: 1.8, li: 1, rim: 0.8, inside: () => b.fill('M-6 -26 L-5 -33 L-1 -26 Z', '#d98a72') });
  b.solid('M-28 -18 Q-35 -18 -35 -11.500 Q-34 -6.500 -29 -7 Q-25 -11 -28 -18 Z', '#d9776a', { sh: 1.4, li: 0.9, rim: 0, lw: 1.2 });
  b.oval(-31.8, -13.6, 0.9, 1.5, '#4a1c24'); b.oval(-30.8, -10, 0.8, 1.2, '#4a1c24');
  b.line('M-29 -6.500 Q-20 -3.500 -11 -8', '#3c1c1e', 1.5);
  b.solid('M-24 -6 Q-28 -10 -27.500 -18 Q-22 -13 -19 -6.500 Z', '#f3e3bf', { sh: 1.4, li: 0, rim: 0, lw: 1.1, inside: () => b.line('M-24.500 -8 L-22 -9 M-25.500 -10.500 L-23.300 -11.500', '#8e7a5e', 0.5) }); // tusk
  b.solid('M-15 -6.500 Q-18 -9 -18 -14 Q-13.500 -11 -12 -7.500 Z', '#fff0cf', { sh: 1, li: 0, rim: 0, lw: 1 });
  const look = { dazed, color: '#ffd23e' };
  evilEye(b, -23, -20.5, 3.4, -1, look);
  evilEye(b, -10.5, -19.5, 4.5, 1, look);
  b.solid('M-28 -25.500 L-17 -20 L-4 -26 Q-9 -31.500 -17 -28 Q-24 -30 -28 -25.500 Z', '#5a2c2c', { sh: 0, li: 0.8, rim: 0, lw: 0.9 }); // heavy brow
});

// ---------- Old Stump ----------
const BARK = '#8a5e40';
const PLATE = '#a5734c';
beast('stump roots', (b) => {
  const roots = ['M20 -20 Q46 -14 58 -6 Q70 -6 80 3 L64 1 L68 6 L50 2 L38 5 L10 4 Z', 'M-20 -20 Q-44 -16 -54 -7 Q-68 -7 -80 3 L-64 1 L-69 6 L-50 2 L-40 6 L-10 4 Z', 'M-22 -14 Q-28 -2 -40 5 L-22 3 L-16 7 L-6 2 L6 7 L14 3 L34 6 Q24 -4 20 -14 Z'];
  roots.forEach((d) => b.solid(d, BARK, { sh: 3.5, li: 1.4, rim: 1.2, glint: 0.1 }));
  b.line('M30 -12 Q46 -8 56 0 M-28 -12 Q-44 -8 -54 0 M-12 -8 Q-14 -2 -20 2 M10 -8 Q12 -2 18 2', '#3c2430', 1.4);
});
beast('stump crown', (b) => { // broken branches, behind the trunk
  for (const d of ['M-34 -88 Q-44 -104 -42 -116 L-50 -122 L-39 -122 L-36 -132 L-31 -118 Q-28 -106 -18 -92 Z', 'M-14 -92 Q-17 -112 -10 -124 L-13 -134 L-5 -128 L2 -137 L1 -124 Q4 -110 8 -94 Z', 'M14 -92 Q22 -106 22 -118 L30 -131 L31 -119 L42 -124 L35 -113 Q36 -100 36 -86 Z']) b.solid(d, '#6b4634', { sh: 3, li: 1.4, rim: 1.4 });
  b.line('M-37 -104 L-33 -96 M-6 -118 L-4 -104 M27 -112 L27 -98', '#3c2430', 1.4);
  for (const [x, y, a] of [[-47, -121, -0.5], [1, -133, 0.5], [40, -123, 0.8]]) b.at(x, y, a, () => b.solid('M0 2 Q-5 -4 0 -11 Q5 -4 0 2 Z', '#d8742e', { sh: 1.2, li: 0.8, rim: 0, lw: 1 }));
});
faces('oldStump', (b, dazed) => {
  b.solid('M-48 0 Q-38 -24 -41 -54 L-45 -84 L-40 -98 L-22 -101 L-6 -98 L10 -100 L20 -95 L25 -106 L30 -97 L35 -110 L43 -93 L42 -60 Q38 -26 50 0 Q0 8 -48 0 Z', BARK, {
    sh: 11, li: 2.4, rim: 2,
    inside: () => {
      b.fill('M18 -100 Q34 -60 20 0 H60 V-110 Z', '#4a2c38', 0.45);
      b.line('M-38 -48 Q-31 -24 -37 -4 M-30 -20 Q-27 -10 -30 0 M12 -20 Q9 -8 14 2 M24 -92 Q30 -60 24 -28 Q22 -14 28 0 M34 -84 Q38 -56 33 -30 M-22 -14 Q-18 -6 -20 2', '#2f1a24', 1.4); b.line('M-41 -70 Q-36 -52 -40 -32 M-34 -56 Q-28 -40 -32 -28 M20 -90 Q25 -74 21 -58 M29 -88 Q34 -62 29 -34 M39 -80 Q41 -60 37 -44 M-26 -10 Q-23 -4 -25 2 M4 -12 Q2 -4 6 2 M18 -14 Q17 -6 21 1 M-10 -12 Q-8 -4 -11 2', '#4a2c30', 0.7); b.line('M36 -58 q3 -4 5 0 q-2 4 -5 0 M-41 -14 q3 -4 6 0 q-3 4 -6 0', '#2f1a24', 0.9);
      b.line('M-36 -47 Q-29 -24 -35 -4 M26 -91 Q32 -60 26 -28 M36 -83 Q40 -56 35 -30', '#c08c5c', 1.1, 0.8);
    },
  });
  b.meltDown(-14, -1); // the trunk runs out into the roots
  for (const d of ['M-46 -58 L-38 -52 L-37 -34 L-44 -24 L-45 -40 Z', 'M26 -58 L41 -66 L42 -46 L37 -34 L30 -40 Z', 'M18 -28 L34 -30 L40 -12 L30 -4 L20 -12 Z', 'M-34 -18 L-20 -22 L-14 -8 L-22 2 L-36 -2 Z']) b.solid(d, PLATE, { sh: 3, li: 1.4, rim: 1.2, inside: () => b.line('M-44 -54 L-41 -30 M-40 -50 L-39 -36 M30 -56 L33 -42 M36 -60 L38 -42 M22 -24 L25 -10 M31 -26 L33 -10 M-28 -18 L-29 -4 M-22 -18 L-21 -4', '#5c3636', 0.7) });
  // Hollow eyes under one heavy brow
  for (const [x, out, w] of [[-23, -1, 12], [11, 1, 13]]) {
    b.solid(`M${x + out * w} -76 L${x - out * w} -66 Q${x - out * w * 0.8} -53 ${x} -53 Q${x + out * w * 1.1} -55 ${x + out * w} -76 Z`, '#1a0d18', { sh: 0, li: 0, rim: 0, lw: 2.4 });
    if (dazed) { b.line(`M${x - 5} -67 L${x + 5} -58 M${x + 5} -67 L${x - 5} -58`, '#d8742e', 2.4); continue; }
    b.shine(x, -63, 17, GLOW.ember, 0.95);
    b.fill(`M${x + out * 7} -70 L${x - out * 7} -64 Q${x - out * 4} -57 ${x} -57 Q${x + out * 7} -58 ${x + out * 7} -70 Z`, '#ffab2e');
    b.oval(x, -61.5, 3.4, 3.2, '#fff6c4');
  }
  b.solid('M-44 -82 L-30 -86 L-6 -70 L20 -88 L38 -84 L36 -76 L22 -74 L-1 -59 L-11 -59 L-28 -72 L-43 -73 Z', PLATE, { sh: 4, li: 1.8, rim: 0, inside: () => { b.line('M-36 -80 L-12 -65 M30 -80 L4 -65 M-38 -76 L-24 -71 M34 -77 L20 -75 M-20 -78 L-8 -68', '#4a2a2e', 0.8); b.line('M-35 -79 L-11.500 -64 M29.500 -79 L4 -64', '#dba873', 0.45, 0.7); } });
  b.solid('M-9 -60 L-1 -60 L2 -46 L-6 -42 L-13 -47 Z', PLATE, { sh: 3, li: 1.2, rim: 0 }); // nose
  // Splintered mouth with a fire far inside
  b.solid('M-34 -44 L-24 -40 L-15 -43 L-5 -38 L6 -42 L15 -38 L27 -44 Q25 -20 10 -15 L0 -18 L-10 -14 Q-32 -20 -34 -44 Z', '#1a0d18', { sh: 0, li: 0, rim: 0, lw: 2.2, inside: () => b.shine(-4, -22, 22, GLOW.ember, dazed ? 0.3 : 0.9) });
  teeth(b, [[-28, -41, -1], [-19, -41.5, -0.8], [-9, -40, -1.1], [2, -40.5, -0.8], [11, -40, -1.1], [21, -41.5, -0.9]], 7, '#d9b98a');
  teeth(b, [[-23, -22, 0.9], [-13, -16, 1.1], [5, -17, 1], [16, -21, 1]], 6.5, '#d9b98a');
  // Moss that has grown over the top and hangs down in clumps. The broken wood on the right stays bare.
  b.solid(hanging([[-47, 24], [-40, 34], [-33, 13], [-25, 19], [-17, 9], [-8, 17], [1, 8], [9, 14], [17, 9]], -92), '#3f6c34', { sh: 3, li: 0, rim: 0 });
  b.solid(hanging([[-45, 13], [-37, 19], [-29, 5], [-20, 10], [-11, 3], [-2, 9], [7, 3], [15, 7], [22, 4]], -94, true), '#6a9a42', {
    sh: 4, li: 1.8, rim: 1.4,
    inside: () => { for (const [x, y] of [[-36, -94], [-24, -98], [-10, -99], [3, -98], [14, -96], [-38, -83], [-20, -90], [-2, -90]]) b.line(`M${x - 4} ${y} Q${x - 2} ${y + 4.500} ${x} ${y + 1} Q${x + 2} ${y + 4.500} ${x + 4} ${y}`, '#416f35', 1.5); },
  });
  b.solid('M38 -32 V-39 H45 V-32 Z', '#f0dcb8', { sh: 1.4, rim: 0, lw: 1.1 }); // mushroom
  b.solid('M31 -37 Q41 -53 53 -37 Q42 -33 31 -37 Z', RED, { sh: 2.6, li: 1.4, rim: 1 });
});
beast('stump arm', (b) => { // the shoulder is at (0, 0) and grows out of the trunk, the clawed hand hangs to the left
  b.solid('M8 -13 Q-10 -19 -26 -13 Q-43 -6 -48 8 L-59 20 L-53 38 L-48 23 L-44 21 L-46 42 L-38 23 L-35 21 L-32 38 L-28 20 L-19 26 Q-19 14 -25 8 Q-20 3 -12 5 Q-2 8 6 15 Q15 1 8 -13 Z', BARK, {
    sh: 4, li: 1.8, rim: 1.4, deep: 0.3, glint: 0.14,
    inside: () => {
      b.line('M2 -9 Q-14 -12 -27 -4 Q-37 2 -41 12 L-44 20 M3 -2 Q-8 -5 -20 -1 Q-31 5 -33 18 M3 6 Q-4 1 -13 1 M-44 6 L-52 19 M-29 8 L-27 17', '#3a2029', 1.3);
      b.line('M2 -8 Q-14 -11 -26.500 -3 M3 -1 Q-8 -4 -19 0 M-22 -10 Q-34 -4 -39 5', '#c08c5c', 0.6, 0.7);
      b.line('M-12 -12 q4 -4 7 0 q-3 4 -7 0', '#3a2029', 0.9);
    },
  });
  b.fill('M-55.500 28 L-53 38 L-50.500 28 Z M-46.500 32 L-46 42 L-42.500 31 Z M-34 30 L-32 38 L-30 29 Z', '#f0dcb0');
  b.melt(9, 0, 4, 15);
});

// ---------- The chest ----------
const PLANK = '#7d4a3a';
beast('chest box', (b) => {
  b.solid('M-27 -25 H27 L25 0 H-25 Z', PLANK, { sh: 6, li: 1.6, rim: 1.2, inside: () => b.line('M-26 -17 H26 M-26 -8 H26', '#432433', 1.4) });
  for (const x of [-22, 15]) b.solid(`M${x} -25 h7 v25 h-7 Z`, GOLD, { sh: 2, li: 1, rim: 0, lw: 1 });
  // The lock is a small lantern
  b.shine(0, -13, 15, GLOW.amber, 0.9);
  b.solid('M-6 -20 Q0 -26 6 -20 L7 -7 Q0 -3 -7 -7 Z', '#ffcf5c', { sh: 1.6, li: 1, rim: 0, inside: () => b.oval(0, -12, 3, 4.5, '#fff6c4') });
  b.solid('M-7 -21 H7 V-18 H-7 Z M-7 -8 H7 V-5 H-7 Z', GOLD, { sh: 0.8, li: 0.6, rim: 0, lw: 1 });
});
beast('chest lid', (b) => { // the middle of its lower edge is at (0, 0)
  b.solid('M-29 0 V-6 Q-27 -19 0 -20 Q27 -19 29 -6 V0 Z', PLANK, { sh: 5, li: 1.8, rim: 1.4, inside: () => b.line('M-28 -8 Q0 -14 28 -8', '#432433', 1.4) });
  for (const x of [-22, 15]) b.solid(`M${x} 0 V-16 Q${x + 3.5} -20 ${x + 7} -${x < 0 ? 18 : 16} V0 Z`, GOLD, { sh: 2, li: 1, rim: 0, lw: 1 });
});

// worn: how far it is broken, 0 to 1. Light comes through the seam, more with every hit.
export function drawChest(ctx, { worn = 0, flash = 0, time = 0 }) {
  whole(ctx, flash, (brushes, ctx) => {
  const k = brushes();
  glow(ctx, 0, -22, 40 + worn * 14, 0.35 + worn * 0.45 + Math.sin(time * 5) * 0.05, GLOW.amber);
  k.put('chest box');
  const gap = 1.5 + worn * 3;
  ctx.fillStyle = '#fff0b0';
  ctx.fillRect(-25, -25 - gap, 50, gap + 1);
  k.at(0, -25 - gap, 0, () => k.put('chest lid'));
  glow(ctx, 0, -26, 20 + worn * 14, worn * 0.7, GLOW.amber);
  });
}

// t: 0 to 1. The lid flies away from the squad, light comes out, and everything fades.
// calm is for people who asked for less motion: the chest stands open and only fades.
export function drawOpenChest(ctx, t, calm = false) {
  const p = calm ? 0.3 : 1 - (1 - t) ** 3;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, (1 - t) * 2.5);
  whole(ctx, 0, (brushes, ctx) => {
  const k = brushes();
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
      ctx.fillStyle = i % 3 ? '#ffd98a' : CREAM;
      ctx.beginPath(); ctx.arc(Math.cos(a) * far, -26 + Math.sin(a) * far + t * t * 26, 3 * (1 - t) + 0.6, 0, 7); ctx.fill();
    }
  }
  });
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

// ---------- Moving the monsters ----------
export const MONSTER_MOVES = {
  mossling({ k, time, reach, dazed, d, wear }) {
    const hop = dazed ? 0 : Math.sin(time * 7);
    const squash = hop * 0.03 - reach * 0.06;
    k.at(-8 - hop * 1.5, -Math.max(0, hop) * 2, 0, () => k.put('moss foot'));
    k.at(10 + hop * 1.5, -Math.max(0, -hop) * 2, 0, () => k.put('moss foot'));
    k.at(-14 - reach * 6, -11 - reach * 3, hop * 0.12 + reach * 0.45, () => k.put('moss hand'), 0.95 + reach * 0.5, 0.95 + reach * 0.35);
    k.at(13, -15, 0.3 + hop * 0.15, () => k.put('moss hand'), -0.85, 0.85);
    k.at(0, -1, -reach * 0.16 + (dazed ? 0.06 : 0), () => {
      k.put(`mossling${d}`);
      wear(-4, -34, -0.06, 0.95);
      k.at(3, -36, (dazed ? -0.35 : Math.sin(time * 3) * 0.07) - reach * 0.25, () => {
        k.put('moss stalk');
        k.at(-15, -8, dazed ? 0.35 : Math.sin(time * 3 + 1) * 0.2, () => k.put(dazed ? 'moss light out' : 'moss light'), 0.9, 0.9);
      }, 0.9, 0.9);
    }, 1 - squash, 1 + squash);
  },
  puddlekin({ k, time, reach, dazed, d, wear }) {
    const wave = dazed ? 0 : Math.sin(time * 6);
    k.at(0, 0, 0, () => k.put('water foot'), 0.92 + wave * 0.04, 1 + wave * 0.12);
    k.at(-20 - reach * 14, -7 - wave * 0.6 - reach * 6, -0.15 + reach * 0.45, () => k.put('water fist'), 0.75 + reach * 0.65, 0.75 + reach * 0.45);
    k.at(19, -11 + wave, 0, () => k.put('water fist'), -0.68, 0.75);
    k.at(0, -1, -reach * 0.14 + (dazed ? 0.07 : 0), () => {
      k.put(`puddlekin${d}`);
      k.at(12, -40, 0.25 + wave * 0.06, () => k.put('water lily'), 0.85, 0.85);
      wear(-3, -38, -0.1, 0.95);
    }, 1 - wave * 0.035 + reach * 0.05, 1 + wave * 0.035 - reach * 0.05);
  },
  cinderBat({ k, ctx, time, reach, dazed, d, wear }) {
    const flap = dazed ? 0.75 : Math.sin(time * 14);
    const y = -36 + (dazed ? 3 : Math.sin(time * 4) * 4);
    k.at(0, y, -reach * 0.35, () => {
      for (const s of [1, -1]) k.at(-s * 8, -3, s * (-0.2 - flap * 0.42 + reach * 0.3), () => k.put('bat wing'), s * 0.76, 0.72 + Math.abs(flap) * 0.3);
      k.at(-5, 11, 0.2, () => k.put('bat foot'));
      k.at(5, 11, -0.2, () => k.put('bat foot'));
      k.put(`cinderBat${d}`);
      wear(-1, -10, 0, 0.72);
    });
    if (dazed) return;
    const before = ctx.globalAlpha;
    for (let i = 0; i < 3; i++) { // sparks
      const age = (time * 0.8 + i / 3) % 1;
      ctx.globalAlpha = before * (1 - age);
      ctx.fillStyle = i ? '#ffb04a' : '#ff7a3a';
      ctx.fillRect(4 + i * 5 + Math.sin(time * 5 + i) * 2, y + 6 + age * 16, 2, 2);
    }
    ctx.globalAlpha = before;
  },
  bramblehog({ k, time, reach, dazed, d, wear }) {
    const step = dazed ? 0 : Math.sin(time * 8);
    const leg = (x, s) => k.at(x + s * step * 2, -7 - Math.max(0, s * step) * 2, s * step * 0.25, () => k.put('hog leg'));
    leg(-9, -1); leg(16, 1);
    k.at(0, Math.abs(step) * -0.8, -reach * 0.13 + (dazed ? -0.05 : 0), () => {
      const bristle = 1 + reach * 0.14 + Math.sin(time * 3) * 0.012;
      k.at(0, 0, 0, () => k.put('hog thorns'), bristle, bristle);
      k.put(`bramblehog${d}`);
      k.at(0, 0, 0, () => k.put('hog thorns front'), bristle, bristle);
      wear(-15, -27, -0.12, 0.62);
    });
    leg(-15, 1); leg(9, -1);
  },
  // ringing: 0 to 1, how far it is with winding up. shell: stone plates. open: broken open.
  drownedBell({ k, ctx, time, reach, dazed, d, ringing = 0, shell = false, open = false }) {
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
  },
  oldStump({ k, time, reach, dazed, d }) {
    const slow = dazed ? 0 : Math.sin(time * 1.8);
    k.put('stump roots');
    k.at(0, -2, slow * 0.02 - reach * 0.1 + (dazed ? 0.05 : 0), () => {
      k.at(0, 0, 0, () => k.put('stump crown'), 1, 0.88, slow * 0.012);
      k.put(`oldStump${d}`);
      k.at(41, -58, -0.1 + slow * 0.05 + reach * 0.2, () => k.put('stump arm'), -0.85, 0.85);
      k.at(-41, -56, 0.05 + slow * 0.06 + (dazed ? -0.25 : 0) + reach * 1.1, () => k.put('stump arm'), 1 + reach * 0.12, 1 + reach * 0.12);
    }, 1, 1 + slow * 0.008);
  },
};

// dazed: dizzy eyes and a limp body. Give it the same time every frame and it stands still.
export function drawMonster(ctx, kind, { time = 0, swing = 0, flash = 0, dazed = false, ...state }) {
  // An attack: pull back a little, strike with the whole body, ease back.
  const p = 1 - swing;
  const reach = swing > 0 ? between(-0.32 * smooth(0, 0.14, p), 1, smooth(0.14, 0.32, p)) * (1 - smooth(0.46, 1, p)) : 0;
  const look = BOSS_LOOKS[kind];
  ctx.save();
  if (look) ctx.scale(look.size, look.size);
  ctx.translate(-reach * (kind === 'oldStump' || look ? 6 : 11), 0);
  whole(ctx, flash, (brushes, ctx) => {
  const plain = brushes();
  MONSTER_MOVES[look?.like ?? kind]({
    k: look?.strong ? brushes(look) : plain, ctx, time: look ? time * 0.45 : time, reach, dazed, d: dazed ? ' dazed' : '',
    wear: (x, y, turn, size) => look && plain.at(x, y, turn, () => plain.put(`wear ${look.wears}`), size, size),
    ...state,
  });
  });
  ctx.restore();
}

// ---------- Helpers ----------
// Toads of the witch. They fight for the heroes, so they face right. Old Croaker is the same toad, much older and much bigger.
const TOAD = '#6f9a45';
const BELLY = '#e6dca4';
const OLD_TOAD = '#4f7560';

function toadBody(b, color, old) {
  b.solid('M-23 -6 Q-27 -20 -15 -28 Q-4 -34 8 -31 Q20 -29 23 -18 Q25 -8 19 -3 Q0 2 -23 -6 Z', color, {
    sh: 4, li: 1.500, rim: 1.400, rimColor: '#ffe39a',
    inside: () => {
      b.fill('M3 -14 Q14 -17 26 -13 L24 2 H-4 Q-5 -9 3 -14 Z', BELLY);
      b.fill('M-4 -3 Q8 1 24 -5 L22 3 H-6 Z', mix(BELLY, '#6a5a3a', 0.450));
      for (const [x, y, r] of [[-17, -14, 2.200], [-12, -9, 1.500], [-7, -15, 1.800], [-19, -8, 1.400]]) { b.oval(x, y, r, r, mix(color, '#d8f08a', 0.450)); b.oval(x + 0.400, y + 0.700, r * 0.600, r * 0.500, shadeOf(color), 0.600); }
    },
  });
  if (old) { // moss and scars
    b.solid('M-24 -17 Q-22 -31 -9 -33 L-4 -30 L-7 -26 L-11 -28 L-13 -22 L-17 -25 L-19 -16 Z', '#88a83e', { sh: 1.500, li: 0.800, rim: 0, lw: 1 });
    b.line('M-3 -20 L4 -24 M-1 -23.500 L1.500 -20', '#d5e3b0', 1.200);
  }
}
function toadHead(b, color, old, open) {
  b.line(open ? 'M1 -15 Q12 -17 24 -15.500' : 'M0 -15.500 Q11 -11 24 -16', lineOf(color), 1.900);
  if (open) b.solid('M1.500 -15.500 Q12 -18.500 24 -15.500 Q23 -6 13 -5.500 Q3 -6.500 1.500 -15.500 Z', '#5a1c34', { sh: 0, li: 0, rim: 0, lw: 1.300, line: lineOf(color), inside: () => b.oval(13, -6.500, 6, 2.800, '#f08a96') });
  if (old) b.fill(open ? 'M4 -16.500 L6 -11.500 L8 -17 Z M18 -17 L20 -11.800 L21.800 -16.300 Z' : 'M4 -14 L5.500 -18 L7.500 -13.400 Z M18 -14 L20 -18.500 L21.500 -15 Z', '#fff6e0');
  for (const [x, y, r] of [[3, -29, 5.800], [17, -28.500, 5]]) {
    b.solid(new Path2D(`M${x - r} ${y} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 Z`), color, { sh: 1.500, li: 0.900, rim: 0, lw: 1.200 });
    b.oval(x + 1, y + 0.500, r * 0.720, r * 0.720, '#ffd34a');
    b.oval(x + 1.700, y + 0.600, r * 0.480, r * 0.260, '#1c1026');
    b.oval(x + 2.400, y - 1.100, 0.900, 0.900, '#ffffff');
    b.line(`M${x - r + 0.300} ${y - r * 0.500} L${x + r} ${y - r * (x < 10 ? 0.050 : 0.550)}`, lineOf(color), old ? 3 : 2.200); // a grim lid
  }
}
for (const [name, color, old] of [['toadling', TOAD, false], ['croaker', OLD_TOAD, true]]) {
  for (const open of [false, true]) hero(`${name}${open ? ' open' : ''}`, (b) => {
    for (const [x, y, size, turn] of old ? [[-18, -26, 1.150, -0.500], [-10, -30, 1.500, -0.200], [-3, -31, 0.900, 0.150]] : [[-16, -25, 0.950, -0.450], [-8.500, -29, 1.200, -0.150]]) mushroom(b, x, y, size, turn);
    toadBody(b, color, old);
    toadHead(b, color, old, open);
  });
  hero(`${name} thigh`, (b) => b.solid('M-9 -12 Q-1 -17 5 -10 Q8 -4 3 -1.500 L9 -1.500 Q11 0.500 8.500 1.500 H-6 Q-12 -4 -9 -12 Z', mix(color, '#2c3a2c', 0.150), { sh: 2.200, li: 1.100, rim: 1 }));
  hero(`${name} foot`, (b) => b.solid('M-3 -9 L3 -9 L3.500 -2 L9 -1 Q9.500 1.200 7 1.500 H-3 Q-4.500 -3 -3 -9 Z', mix(color, '#2c3a2c', 0.100), { sh: 1.500, li: 0.800, rim: 0 }));
}

// Burr, the frost badger of the hunter: low, wide and grumpy, with ice crystals on its back.
const COAT = '#6d7488';
const NIGHT_FUR = '#2c2f42';
const SNOW = '#f1ece2';
const crystal = (b, x, y, size, turn) => b.at(x, y, turn, () => {
  b.ctx.scale(size, size);
  b.shine(0, -8, 12, GLOW.ice, 0.600);
  b.solid('M-4 2 L-4.500 -9 L0 -17 L4.500 -10 L4 2 Z', '#8fdcff', { sh: 0, li: 0.900, rim: 0, lw: 1.100, light: '#ffffff', line: '#1d4468', inside: () => { b.fill('M-6 3 V-10 L0 -18 L-0.500 3 Z', '#4a9fd6'); b.fill('M-0.500 -13 L1.800 -9.500 L1.500 -3 L-0.300 -4 Z', '#f0fbff'); } });
});
hero('badger body', (b) => {
  for (const [x, y, size, turn] of [[-17, -22, 0.850, -0.550], [-1, -26.500, 0.950, 0.120], [-9, -26, 1.250, -0.180]]) crystal(b, x, y, size, turn);
  b.solid('M-25 -10 L-31 -12 L-28 -16 L-32 -20 L-25 -21 Q-20 -28 -8 -28 Q8 -29 17 -22 L20 -8 Q17 -3 12 -5 L8 -1 L4 -5 L-1 -1 L-5 -5 L-10 -1 L-14 -5 L-19 -2 L-21 -7 Z', COAT, {
    sh: 4.500, li: 1.500, rim: 1.400, rimColor: '#ffe39a', shade: '#3a3f58', light: '#a9b2c4',
    inside: () => { b.line('M-19 -18 L-22 -12 M-12 -21 L-14 -14 M-4 -21 L-5 -14 M4 -21 L4 -15 M-14 -11 L-16 -7 M-5 -11 L-6 -7 M5 -11 L5 -7', '#3a3f58', 1.500); b.fill('M-24 -27 Q-8 -32 14 -26 L12 -23.500 Q-8 -28 -22 -22 Z', '#cfe9f8', 0.800); }, // frost along the back
  });
});
for (const open of [false, true]) hero(`badger head${open ? ' open' : ''}`, (b) => { // the neck at (0, 0)
  b.solid('M-6 -13 Q-9 -20 -4 -21 Q1 -20 1 -14 Z', NIGHT_FUR, { sh: 1.200, li: 0.800, rim: 0.900, inside: () => b.oval(-3.300, -16.500, 1.500, 2.200, '#b07a86') }); // ear
  if (open) b.solid('M6 1 L21 0 Q20 7 12 7.500 Q6 7 6 1 Z', '#5a1c34', { sh: 0, li: 0, rim: 0, lw: 1.200, inside: () => { b.oval(13, 6, 5, 2.200, '#f08a96'); b.fill('M9 8 L10.500 3 L12.500 8 Z M16 7 L17.500 2.500 L19 6 Z', '#ffffff'); } });
  b.solid('M-9 -7 L-12 -2 L-8 -1 L-9 5 L-3 3 L1 7 L5 3 Q14 4.500 22 1 Q26 -1.500 24.500 -5 Q19 -9 13 -12 Q6 -18 -3 -15.500 Q-9 -13 -9 -7 Z', SNOW, {
    sh: 2.800, li: 1, rim: 1.100, shade: '#a9a4b4',
    inside: () => { b.fill('M-11 -12 Q2 -14 9 -7.500 Q15 -4.500 24 -4 L23 -1.500 Q13 -0.500 7 -3 Q0 -4.500 -6 1 L-12 -1 Z', NIGHT_FUR); }, // the stripe through the eye
  });
  if (open) b.fill('M12 2.200 L13.600 6.500 L15.200 2 Z M19 1.500 L20.300 5 L21.600 0.800 Z', '#ffffff');
  else b.line('M10 1.800 Q15 0.200 21 0.800', '#4a3a4c', 1.300);
  b.oval(24, -4.800, 2.500, 2, '#1c1726'); b.oval(24.300, -5.500, 0.900, 0.600, '#8f93a8');
  b.oval(8.500, -6.600, 3, 2.700, '#e8f8ff'); b.oval(9.200, -6.200, 2.100, 2, '#4ab4ee'); b.oval(9.600, -6.100, 0.900, 1.400, '#101626'); b.oval(10.300, -7, 0.600, 0.600, '#ffffff');
  b.line('M4.500 -10.500 L12.500 -7.600', '#ffffff', 2.300); // a frown of white fur
  b.line('M4.700 -9.300 L12.300 -6.700', '#101626', 1);
});
hero('badger leg', (b) => b.solid('M-5 -9 L5 -9 L5.500 -2 L9 -1 L8.500 1.800 H-5 Q-7 -3 -5 -9 Z', NIGHT_FUR, { sh: 1.700, li: 0.900, rim: 0.700, inside: () => {}, }));
hero('badger claws', (b) => b.solid('M-0.500 -1 L4 1.200 L-0.500 1.800 Z M-5 -0.500 L-0.500 1.700 L-5 2 Z', '#e8eef6', { sh: 0, li: 0, rim: 0, lw: 0.900 }));
hero('badger tail', (b) => b.solid('M3 -4 Q-4 -10 -11 -8 L-8 -5 L-13 -3 L-8 -1 L-10 3 Q-2 4 3 1 Z', COAT, { sh: 1.800, li: 0.900, rim: 1, shade: '#3a3f58' }));

function drawBadger(k, { time, walking, swing }) {
  const trot = walking ? Math.sin(time * 13) : 0;
  const bite = Math.sin(swing * Math.PI);
  const breath = Math.sin(time * 2.8);
  const bob = walking ? Math.abs(Math.cos(time * 13)) * 2 : breath * 0.4;
  k.at(bite * 11, 0, 0, () => {
  const leg = (x, turn, lift, size = 1) => k.at(x, -1 - lift, turn, () => { k.at(8, 0, 0, () => k.put('badger claws')); k.put('badger leg'); }, size, size);
  leg(-13, trot * 0.35, Math.max(0, trot) * 2, 0.92);
  leg(11 + bite * 4, -trot * 0.35 - bite * 0.3, Math.max(0, -trot) * 2 + bite * 4, 0.92);
  k.at(-26, -15 - bob, -breath * 0.1 - bite * 0.4, () => k.put('badger tail'));
  k.at(0, -2 - bob, -bite * 0.1, () => k.put('badger body'), 1, 1 + breath * 0.012);
  k.at(17 + bite * 4, -14 - bob - bite * 2, -bite * 0.16 + breath * 0.02, () => k.put(bite > 0.25 ? 'badger head open' : 'badger head'));
  leg(-19, -trot * 0.35, Math.max(0, -trot) * 2);
  leg(6 + bite * 5, trot * 0.35 - bite * 0.35, Math.max(0, trot) * 2 + bite * 3);
  }, 0.8, 0.86);
}

// Helpers hop, Burr trots. swing: 1 just attacked, 0 finished.
export function drawHelper(ctx, kind, { time = 0, walking = false, swing = 0, flash = 0 }) {
  whole(ctx, flash, (brushes) => drawHelperParts(brushes(), kind, { time, walking, swing }));
}
function drawHelperParts(k, kind, { time, walking, swing }) {
  if (kind === 'badger') return drawBadger(k, { time, walking, swing });
  const size = kind === 'croaker' ? 1.6 : 0.82;
  const beat = kind === 'croaker' ? 5.5 : 9;
  const hop = walking ? Math.abs(Math.sin(time * beat)) : 0;
  const leap = Math.sin(swing * Math.PI);
  const air = hop * 5 + leap * 7;
  const breath = Math.sin(time * 3) * 0.02;
  const squash = walking || leap ? (air / 12) * 0.1 : breath;
  k.at(leap * 9, 0, 0, () => {
  k.at(-13, -air * 0.4, -air * 0.035, () => k.put(`${kind} thigh`), 1, 1 + air * 0.02);
  k.at(9, -air * 0.8, -air * 0.03, () => k.put(`${kind} foot`), 0.95, 0.95);
  k.at(0, -air, -leap * 0.18 - hop * 0.05, () => k.put(leap > 0.25 ? `${kind} open` : kind), 1 - squash, 1 + squash);
  k.at(15, -air * 0.9, -air * 0.04, () => k.put(`${kind} foot`));
  }, size, size);
}

// ---------- Normal attacks that fly ----------
export function drawShot(ctx, shot, time) {
  if (shot.kind === 'arrow') {
    glow(ctx, 4, 0, 14, 0.5, GLOW.cyan);
    ctx.fillStyle = 'rgba(132,240,236,.35)';
    ctx.beginPath(); ctx.moveTo(-44, 0); ctx.lineTo(-16, -2); ctx.lineTo(-16, 2); ctx.fill();
    whole(ctx, 0, (brushes) => brushes().put('arrow'));
  } else if (shot.kind === 'bolt') {
    ctx.fillStyle = 'rgba(214,232,246,.5)';
    ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(-12, -2.6); ctx.lineTo(-12, 2.6); ctx.fill();
    whole(ctx, 0, (brushes) => brushes().put('bolt'));
  } else if (shot.kind === 'spore') {
    const r = 5 + Math.sin(time * 24) * 0.8;
    for (const [x, y, size] of [[-12, 2, 2.6], [-19, -2, 1.9], [-26, 1.5, 1.2]]) { ctx.fillStyle = 'rgba(150,235,70,.6)'; ctx.beginPath(); ctx.arc(x, y + Math.sin(time * 20 + x) * 1.5, size, 0, 7); ctx.fill(); }
    glow(ctx, 0, 0, r * 3.4, 0.8, GLOW.venom);
    ctx.fillStyle = '#7cc43c';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#f4ffc8';
    ctx.beginPath(); ctx.arc(1.2, -1.2, r * 0.5, 0, 7); ctx.fill();
  } else {
    const r = 6 + Math.sin(time * 30) * 0.7;
    glow(ctx, 0, 0, r * 3.4, 0.8, GLOW.violet);
    ctx.fillStyle = 'rgba(186,130,255,.6)';
    ctx.beginPath(); ctx.moveTo(-24, 0); ctx.quadraticCurveTo(-8, -r, 0, -r); ctx.lineTo(0, r); ctx.quadraticCurveTo(-8, r, -24, 0); ctx.fill();
    ctx.fillStyle = '#d9b4ff';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.fillStyle = CREAM;
    ctx.beginPath(); ctx.arc(1, -1, r * 0.55, 0, 7); ctx.fill();
  }
}
