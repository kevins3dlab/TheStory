// Finely drawn parts that several monsters share: fur, thorns, teeth and the wing of a bat. What a surface is made of: fine.js.
import { BONE } from './beast-kit.js';
import { dot, groove, grooves } from './fine.js';

// Places in rows, each row between the ones above, a little uneven like by hand. turn(x, y): which way it lies there.
export function spread(x1, x2, y1, y2, dx, dy, size = 1, turn = () => 0) {
  const at = [];
  for (let y = y1, row = 0; y <= y2; y += dy, row++) for (let x = x1 + (row % 2) * dx * 0.5, i = 0; x <= x2; x += dx, i++) {
    const a = Math.sin(row * 12.9 + i * 78.2) * 0.5, b = Math.sin(row * 39.3 + i * 11.1) * 0.5;
    at.push([x + a * dx * 0.35, y + b * dy * 0.4, size * (1 + a * 0.24), turn(x, y) + b * 0.24]);
  }
  return at;
}
// Locks of fur that hang down. at: [x, y, size, turn], the upper ones first. bare: two colours only, for small or quiet places.
export function fur(p, at, [, deep, shade, base, light], { bare = false } = {}) {
  for (const [x, y, s = 1, turn = 0] of at) p.at(x, y, turn, () => {
    p.fill('M-3 -2.4 C-3 .6 -2.200 2.400 -1 4 L-.6 2.200 C0 3.400 .8 4.600 2 5.400 C1.700 3 3 .8 3.200 -2.400 Z', bare ? shade : deep);
    p.fill('M-2.800 -3 C-2.800 -.4 -2.100 1.400 -1.200 2.600 L-.5 1 C.1 2.200 .7 3.100 1.500 3.800 C1.300 1.600 2.500 -.2 2.800 -3 Z', bare ? base : shade);
    if (bare) return;
    p.fill('M-2.400 -3.200 C-2.300 -1 -1.800 .2 -1.200 1 L-.3 -.8 C.1 .6 .6 1.200 1 1.700 C1 0 2 -1.200 2.300 -3.200 Z', base);
    p.line('M-1.500 -2.600 L-1.100 -.6 M.7 -2.600 L.9 -.4', light, 0.45);
  }, s);
}
// A thorn that bends a little. l: how long, w: half as wide as its foot.
export function thorn(p, x, y, l, w, a, cols, inside) {
  p.at(x, y, a, () => p.cel(`M${-w} 3 C${-w * 0.8} ${-l * 0.4} ${-w * 0.3} ${-l * 0.75} ${w * 0.45} ${-l} C${w * 0.4} ${-l * 0.6} ${w * 0.8} ${-l * 0.3} ${w} 3 Z`, cols, {
    sh: `M${w * 0.1} 4 C${w * 0.15} ${-l * 0.4} ${w * 0.2} ${-l * 0.75} ${w * 0.45} ${-l - 1} H${w + 2} V4 Z`, deep: `M${w * 0.55} 4 C${w * 0.45} ${-l * 0.4} ${w * 0.4} ${-l * 0.7} ${w * 0.45} ${-l} H${w + 2} V4 Z`,
    hi: `M${-w * 0.7} 1 C${-w * 0.55} ${-l * 0.35} ${-w * 0.2} ${-l * 0.6} ${w * 0.2} ${-l * 0.82} C${-w * 0.1} ${-l * 0.55} ${-w * 0.3} ${-l * 0.3} ${-w * 0.35} 1 Z`,
    inside: () => inside?.(l, w),
  }));
}
// A tooth or tusk from its foot to its tip, bent.
export const fang = (p, x, y, l, w, a = 0, cols = BONE) => p.at(x, y, a, () => p.cel(`M${-w} 0 C${-w * 0.9} ${l * 0.5} ${-w * 0.2} ${l * 0.85} ${w * 0.2} ${l} C${w * 0.5} ${l * 0.7} ${w} ${l * 0.4} ${w} 0 Z`, cols, { w: 0.7, sh: `M${w * 0.15} -1 V${l + 1} H${w + 1} V-1 Z` }));

// The wing of a bat: skin over long fingers. up: how far it is raised, flip: -1 for the other side.
// cols: the arm, skin: colours of the skin, inside(edge): more on the skin, edge: points along its rim.
export function fineWing(p, x, y, up, flip, cols, skin, s = 1, inside = null) {
  const wx = 33, wy = -20 - up * 1.5;
  const edge = [[31, 7 - up * 0.3], [21.5, 9 - up * 0.2], [12, 10], [1, 7]];
  p.at(x, y, 0, () => {
    const rim = `C28 ${1 - up * 0.3} 25 0 ${edge[1].join(' ')} C19 3 15 3 12 10 C9 6 5 5 1 7`;
    p.cel(`M0 -1 C8 ${-12 - up} 18 ${-20 - up * 1.3} ${wx} ${wy + 1} C36 ${-10 - up} 35 ${-2 - up * 0.6} ${edge[0].join(' ')} ${rim} Z`, skin, {
      sh: `M0 1 C12 ${-7 - up} 21 ${-11 - up} 33 ${-10 - up * 1.35} L33 ${wy - 3} C18 ${-22 - up * 1.3} 8 ${-14 - up} 0 -4 Z M22.500 ${8 - up * 0.2} C26 ${-6 - up * 0.7} 30 ${-13 - up} 33 ${wy} L25 ${-10 - up} C21 ${-4 - up * 0.5} 19 2 19 5 Z M12.500 10 C16 ${-3 - up * 0.5} 24 ${-13 - up} 33 ${wy} L20 ${-12 - up} C14 ${-5 - up * 0.5} 10 2 9 7 Z`,
      deep: `M0 0 C12 ${-10 - up} 21 ${-15 - up} 33 ${-15 - up * 1.4} L33 ${wy - 3} C18 ${-22 - up * 1.3} 8 ${-14 - up} 0 -4 Z`,
      inside() {
        inside?.(edge, [wx, wy]);
        // Fine veins between the fingers, and the fingers: each has a lit side.
        p.line(`M29 ${-7 - up} L31.500 ${-4 - up * 0.7} M28 ${-3 - up * 0.7} L30.500 ${0 - up * 0.5} M21 ${-3 - up * 0.5} L23 ${1 - up * 0.4} M12 ${-3 - up * 0.5} L14.500 1 M10 ${-1 - up * 0.4} L7.500 3 M18 ${-6 - up * 0.7} L17.500 -1`, skin[1], 0.5);
        grooves(p, [[wx, wy, 25, -9 - up, edge[1][0], edge[1][1], 0.9], [wx, wy, 17, -10 - up, edge[2][0], edge[2][1], 0.9], [wx, wy, 35, -8 - up, edge[0][0] + 0.8, edge[0][1], 0.8]], skin[0], skin[4]);
        p.line(`M${edge[0].join(' ')} ${rim}`, skin[4], 0.9);
      },
    });
    p.cel(`M-3 5 C5 ${-13 - up} 17 ${-23 - up * 1.3} ${wx} ${wy - 2} C35 ${wy - 1.5} 35.500 ${wy + 2} 33.500 ${wy + 2.5} C24 ${-16 - up * 1.3} 11 ${-6 - up} 4 8 Z`, cols, {
      sh: `M0 7 C9 ${-9 - up} 20 ${-18 - up * 1.3} 36 ${wy + 0.5} V${wy + 5} C24 ${-13 - up * 1.3} 11 ${-3 - up} 4 11 Z`,
      hi: `M5 ${-9 - up} C12 ${-17 - up} 18 ${-20 - up * 1.2} 25 ${-20.7 - up * 1.3} L24.500 ${-19.5 - up * 1.3} C17 ${-17.5 - up * 1.2} 12 ${-14 - up} 6.500 ${-7 - up} Z`,
      inside() { for (const [t, u] of [[10, 0.45], [15, 0.72], [21, 0.95], [27, 1.15]]) groove(p, [t, -9 - t * 0.35 - up * u, t + 0.5, -7 - t * 0.35 - up * u, t + 2.5, -5.5 - t * 0.35 - up * u, 0.5], cols[1]); },
    });
    p.at(wx + 0.5, wy, 0.35 - up * 0.012, () => p.cel('M-1.800 1 C-2 -3 0 -6.500 4 -8 C2.500 -5 3 -2 1.800 1.500 Z', BONE, { w: 0.8, sh: 'M.5 2 C.5 -2 1.500 -5 4 -8 L5 2 Z' }));
    p.fill(dot(wx + 0.3, wy + 0.2, 1.9), cols[2]); p.fill(dot(wx - 0.2, wy - 0.3, 1), cols[3]);
  }, flip * s, s);
}
