// Small parts of clothes that several heroes wear.
import { R } from './pen.js';

export const TRIM = ['#5e2c1c', '#a0522a', '#d98a34', '#ffc84e', '#fff2a8']; // gold
export const NIGHT = ['#0c0a1e', '#1a1a36', '#2b2f58', '#475088', '#8c9ccc']; // dark armor
// A lower arm wrapped in strips.
export const strips = (cols, wide = 3.7, step = 2.8) => (p, x, y, t, L) => p.at(x, y, t, () => p.cel(`M0 ${-wide} L${L - 1} ${-wide + 0.3} L${L - 1} ${wide - 0.3} L0 ${wide} Z`, cols, {
  sh: `M-1 .8 L${L} .6 V6 H-1 Z`, inside() { for (let i = 1.5; i < L; i += step) p.line(`M${i} -5.500 L${i + 1.2} 5.500`, cols[1], 0.65); },
}));
// A golden edge.
export const edge = (p, d, w = 1.3, cols = TRIM) => { p.line(d, cols[0], w + 1.7); p.line(d, cols[3], w); };
export const oval = (x, y, rx, ry = rx) => `M${x - rx} ${y} a${rx} ${ry} 0 1 0 ${rx * 2} 0 a${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`;
export const gem = (p, x, y, w, h, cols, line = 0.9) => p.cel(`M${x} ${y - h} L${x + w} ${y} L${x} ${y + h} L${x - w} ${y} Z`, cols, { w: line, sh: `M${x} ${y - h - 1} L${x + w + 1} ${y} L${x} ${y + h + 1} Z`, hi: `M${x - w * 0.5} ${y} L${x} ${y - h * 0.6} V${y + h * 0.2} Z` });
export const GOLD = R.gold;
