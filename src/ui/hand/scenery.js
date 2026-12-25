// What the painted backgrounds share. Each is made of layers, and far layers move slower than near ones.
// A layer is painted once as a strip that fits onto its own end, and then only moved.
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

// A cloud of leaves: many small dabs from dark to light. The light comes from the upper left.
export function leaves(p, mid, y, r, cols, seed, many = 1) {
  around(mid, r * 1.5, (x) => {
    const q = random(seed);
    cols.forEach((color, i) => {
      const wide = r * (1 - i * 0.17);
      const cx = x - r * 0.13 * i;
      const cy = y - r * 0.15 * i;
      if (i === 0) p.fill(`M${cx - wide * 0.95} ${cy} a${wide * 0.95} ${wide * 0.74} 0 1 0 ${wide * 1.9} 0 a${wide * 0.95} ${wide * 0.74} 0 1 0 ${-wide * 1.9} 0 Z`, color);
      for (let j = 0; j < r * (1.5 - i * 0.2) * many; j++) {
        const a = q() * 6.283;
        const d = Math.sqrt(q()) * wide * (i ? 1 : 1.05);
        const s = (i ? 3.4 : 5) * (0.7 + q() * 0.6) * Math.min(1.3, r / 26);
        p.at(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.78, a * 0.4 + 0.6 + q() * 0.7, () => p.fill(`M${-s} 0 Q${-s * 0.2} ${-s * 0.8} ${s} 0 Q${-s * 0.2} ${s * 0.8} ${-s} 0 Z`, color));
      }
    });
  });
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
