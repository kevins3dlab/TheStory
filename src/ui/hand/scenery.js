// What the painted backgrounds share. Each is made of layers, and far layers move slower than near ones.
// A layer is painted once as a strip that fits onto its own end, and then only moved.
import { dot } from './fine.js';
import { pen } from './pen.js';

export const LOOP = 960; // how long a strip is
export const HEIGHT = 300;
export const G = 246; // where the ground begins

// The same start always gives the same "random" numbers, so a tree looks the same every time.
export const random = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

// Near the end of the strip a thing is painted at both ends, so nobody sees where it begins again.
export function around(x, wide, paint) {
  for (const by of [-LOOP, 0, LOOP]) if (x + by > -wide && x + by < LOOP + wide) paint(x + by);
}

export const n = (v) => Math.round(v * 10) / 10; // short numbers for paths

export function across(p, colors, from, to) { // a soft change from top to bottom
  const g = p.ctx.createLinearGradient(0, from, 0, to);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  p.fill(`M0 0 H${LOOP} V${HEIGHT} H0 Z`, g);
}
export const over = (p, paint) => { p.ctx.globalCompositeOperation = 'source-atop'; paint(); p.ctx.globalCompositeOperation = 'source-over'; }; // only where something is painted already

// a closed shape through points, with soft corners
export function round(points) {
  const mid = (i) => { const [a, b] = [points[i % points.length], points[(i + 1) % points.length]]; return `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`; };
  return `M${mid(0)} ${points.map((_, i) => { const c = points[(i + 1) % points.length]; return `Q${n(c[0])} ${n(c[1])} ${mid(i + 1)}`; }).join(' ')} Z`;
}

// cols: the shadow below, the body, the light
export function cloud(p, x, y, s, seed, cols = ['#cfe9e2', '#e8f6ea', '#fbfdf0'], flat = s) {
  const q = random(seed);
  const puffs = Array.from({ length: 7 }, (_, i) => [(i - 3) * 11 + q() * 5, -4 - (3 - Math.abs(i - 3)) * 3.4 - q() * 4, 9 + (3 - Math.abs(i - 3)) * 2 + q() * 3]);
  p.at(x, y, 0, () => {
    for (const [a, b, r] of puffs) p.fill(dot(a, b + 2, r, r * 0.8), cols[0]);
    p.fill('M-44 2 C-20 9 24 9 46 1 C30 -6 -30 -6 -44 2 Z', cols[0]);
    for (const [a, b, r] of puffs) p.fill(dot(a - 1, b, r * 0.88, r * 0.68), cols[1]);
    for (const [a, b, r] of puffs) p.fill(dot(a - 2.5, b - r * 0.2, r * 0.6, r * 0.42), cols[2]);
  }, s, flat);
}

// layers: name -> [paint, top, speed, detail]. top: where a strip begins, so no memory is spent on air. detail: less for what is soft and far away.
export function scenery(layers) {
  let strips = {};
  let sharp = 0; // how fine the strips are
  let wanted = 0; // how fine they should be, and since when
  let since = 0;
  function forget() {
    for (const old of Object.values(strips)) old.width = old.height = 0; // some phones only give the memory back this way
    strips = {};
  }
  function strip(name, scale) {
    if (wanted !== scale) [wanted, since] = [scale, performance.now()];
    // While somebody pulls at the window, the old strips are stretched. They are painted again when it stays the same.
    if (sharp !== wanted && (!strips[name] || performance.now() - since > 300)) {
      forget();
      sharp = wanted;
    }
    if (strips[name]) return strips[name];
    const [paint, top, , fine = 1] = layers[name];
    const detail = sharp * fine;
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(LOOP * detail), height: Math.ceil((HEIGHT - top) * detail) });
    const ctx = canvas.getContext('2d');
    ctx.setTransform(canvas.width / LOOP, 0, 0, detail, 0, -top * detail);
    paint(pen(ctx));
    canvas.addEventListener('contextrestored', () => { if (strips[name] === canvas) delete strips[name]; });
    return (strips[name] = canvas);
  }
  function lay(ctx, name, width, camera) {
    const m = ctx.getTransform();
    const picture = strip(name, Math.min(2.5, Math.max(1, Math.ceil(m.a * 4) / 4)));
    const [, top, speed] = layers[name];
    const by = Math.round(((camera * speed) % LOOP) * m.a) / m.a; // whole dots, so nothing trembles
    for (let x = -by; x < width; x += LOOP) if (x + LOOP > 0) ctx.drawImage(picture, x, top, LOOP + 0.5, HEIGHT - top);
  }
  return { lay, forget };
}
