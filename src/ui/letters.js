// Words and numbers over a fight: with a dark edge, so they can be read on everything. Used by the stages and by the sieges.
export const NUMBERS = '"Arial Black", "Trebuchet MS", "Segoe UI", sans-serif';
export const CRIT = { size: 30, color: '#ffc62e', edge: '#5c1c0c' }; // big and golden, see critical()

const mixed = new Map(); // a colour: a lighter one, itself, and a darker one
function tones(color) {
  if (mixed.has(color)) return mixed.get(color);
  const rgb = color[0] === '#' ? [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) : color.match(/\d+/g).map(Number);
  const to = (other, far) => `rgb(${rgb.map((v, i) => Math.round(v + (other[i] - v) * far)).join(',')})`;
  const pale = Math.min(...rgb) / 255; // pale colours get a darker foot, so the shape of the digits stays clear
  const all = [to([255, 255, 235], 0.5), color, to([200, 60, 50], 0.3 + pale * 0.15)];
  mixed.set(color, all);
  return all;
}

export function label(ctx, words, x, y, size, color, outline = true, edge = '#16202b') {
  ctx.font = `bold ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (outline) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = edge;
    ctx.strokeText(words, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(words, x, y);
}

// A number of the fight: a dark edge and three steps of colour from light to dark. Critical hits also have a thin white edge.
export function number(ctx, words, x, y, size, color, edge = '#2a1238') {
  ctx.font = `900 ${size}px ${NUMBERS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = edge; ctx.lineWidth = size * 0.36; ctx.strokeText(words, x, y + size * 0.05);
  if (edge === CRIT.edge) { ctx.strokeStyle = '#fff6cf'; ctx.lineWidth = size * 0.1; ctx.strokeText(words, x, y); }
  const steps = ctx.createLinearGradient(0, y - size * 0.4, 0, y + size * 0.4);
  const [light, base, deep] = tones(color);
  for (const [at, tone] of [[0, light], [0.3, light], [0.301, base], [0.74, base], [0.741, deep], [1, deep]]) steps.addColorStop(at, tone);
  ctx.fillStyle = steps;
  ctx.fillText(words, x, y);
}

// A critical hit bursts in: a golden star flares up behind it, and the number comes in far too big and springs back.
// age: seconds since it appeared. calm: for people who want less motion.
export function critical(ctx, words, x, y, size, age, calm = false) {
  const flare = calm ? 1 : age / 0.26;
  if (flare < 1) {
    const [out, wide] = [size * (0.9 + 1.5 * Math.sqrt(flare)), String(words).length * size * 0.2];
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * (1 - flare);
    ctx.beginPath();
    for (let i = 0; i < 20; i++) {
      const turn = (i / 20) * Math.PI * 2 + 0.16;
      const far = i % 2 ? size * 0.5 : out * (i % 4 ? 0.72 : 1);
      ctx.lineTo(x + Math.cos(turn) * (far + wide), y + Math.sin(turn) * far * 0.8);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffe98f';
    ctx.strokeStyle = '#e8792b';
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = alpha;
  }
  const t = Math.min(1, age / 0.24);
  const spring = calm ? 1 : 1 + 0.85 * (1 - t) ** 2 - 0.16 * Math.sin(t * Math.PI) * t;
  number(ctx, words, x, y, size * spring, CRIT.color, CRIT.edge);
}
