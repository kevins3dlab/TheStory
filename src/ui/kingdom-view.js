// Where things are in the picture of the kingdom: zooming, dragging, what lies under a finger, and where the names go. Nothing is drawn here.
import { LAND } from '../data/kingdom.js';
import { backToFront, buildingAt, buildingOf } from '../rules/kingdom.js';
import { tallOf } from './hand/town.js';

export const LABEL = 17; // the height of a name
export const SIGN = 24; // the height of the sign above it: an arrow, or the time that is left
// How much of the world is painted, counted in half places from the back corner of the land.
export const WORLD = { side: 33, top: -10, bottom: 36 };
export const CLOSEST = 30; // half the width of a place, at the closest

const between = (low, n, high) => Math.min(high, Math.max(low, n));

// How high the picture is. high: the height of the window, so there is always room beside it to scroll the page with a finger.
export const heightOf = (width, high = Infinity) => Math.round(Math.max(200, Math.min(600, high * 0.7, Math.max(Math.min(300, width * 0.9), width * 0.64))));
export const farthest = (width, height) => Math.max(width / (WORLD.side * 2), height / (WORLD.bottom - WORLD.top));

// A view: the size of the picture, half (half the width of one place), and where the back corner of the land is: middle, top. It never shows the end of the world.
function within({ width, height, half, middle, top }) {
  return {
    width, height, half,
    middle: between(width - WORLD.side * half, middle, WORLD.side * half),
    top: between(height - WORLD.bottom * half, top, -WORLD.top * half),
  };
}
// The view with the point x, y of the land in the middle.
export function viewOf(width, height, { half, x, y }) {
  const h = between(farthest(width, height), half, CLOSEST);
  return within({ width, height, half: h, middle: width / 2 - (x - y) * h, top: height / 2 - ((x + y) / 2) * h });
}
export const startHalf = (width) => between(13, width / 25, 24); // about 12 places fit: a whole small town
export const middleOf = (view) => { const [x, y] = toLand(view, view.width / 2, view.height / 2); return { half: view.half, x, y }; };
export const panned = (view, dx, dy) => within({ ...view, middle: view.middle + dx, top: view.top + dy });
// Closer or farther. What is at px, py stays there.
export function zoomed(view, by, px = view.width / 2, py = view.height / 2) {
  const half = between(farthest(view.width, view.height), view.half * by, CLOSEST), real = half / view.half;
  return within({ ...view, half, middle: px + (view.middle - px) * real, top: py + (view.top - py) * real });
}

export const toScreen = (view, x, y, up = 0) => [view.middle + (x - y) * view.half, view.top + ((x + y) / 2 - up) * view.half];
export function toLand(view, sx, sy) {
  const across = (sx - view.middle) / view.half;
  const down = ((sy - view.top) / view.half) * 2;
  return [(down + across) / 2, (down - across) / 2];
}

// levels: the level of each building, as in a kingdom. Without one it counts as level 1.
export const tallNow = (b, levels) => tallOf(b, levels[b.id] ?? 1);

// The outline of a building: its back corner at the top, then clockwise.
function outline(view, { size }, { x, y }, tall) {
  return [[x, y, tall], [x + size, y, tall], [x + size, y, 0], [x + size, y + size, 0], [x, y + size, 0], [x, y + size, tall]].map((p) => toScreen(view, ...p));
}
const inside = (points, px, py) => points.every(([ax, ay], i) => {
  const [bx, by] = points[(i + 1) % points.length];
  return (bx - ax) * (py - ay) - (by - ay) * (px - ax) >= 0;
});

// The building or piece of wall under a finger, { id, x, y }: what is seen there, so the one in front wins. Or null.
export function thingUnder(view, layout, px, py, levels = {}) {
  const seen = backToFront(layout).reverse().find((one) => inside(outline(view, buildingOf(one.id), one, tallNow(buildingOf(one.id), levels)), px, py));
  if (seen) return seen;
  const [x, y] = toLand(view, px, py).map(Math.floor);
  const id = buildingAt(layout, x, y);
  return id && (id === 'wall' ? { id, x, y } : { id, ...layout[id] });
}

// Which names fit without covering each other. The chosen one always gets its name, if it is in the picture. Walls have none.
// signs: the buildings that also have a sign, which needs room above the name.
export function placeLabels(view, layout, chosen, measure, levels = {}, signs = []) {
  const spotOf = (id) => {
    const { size } = buildingOf(id), { x, y } = layout[id];
    return [size, ...toScreen(view, x + size / 2, y + size / 2, tallNow(buildingOf(id), levels))];
  };
  const seen = (id) => { const [, x, y] = spotOf(id); return x >= 0 && x <= view.width && y >= -LABEL && y <= view.height; };
  // Of the others only those that do something, so the names do not hide the kingdom.
  const others = backToFront(layout).map((one) => one.id).filter((id) => id !== chosen && id !== 'wall' && buildingOf(id).levels && seen(id)).sort((a, b) => signs.includes(b) - signs.includes(a));
  const first = chosen !== 'wall' && seen(chosen) ? [chosen] : [];
  const attempt = (word) => {
    const placed = [];
    for (const id of [...first, ...others]) {
      const words = id === chosen ? buildingOf(id).name : buildingOf(id)[word];
      const w = measure(words) + 10;
      const [size, cx, cy] = spotOf(id);
      const left = between(1, cx - w / 2, view.width - w - 1);
      const spots = [cy - (size / 2) * view.half - LABEL - 1, cy - LABEL / 2, cy + (size / 2) * view.half];
      const above = signs.includes(id) ? SIGN : 0;
      const spot = spots.map((t) => ({ id, words, left, top: between(1 + above, t, view.height - LABEL - 1), w, h: LABEL, above }))
        .find((a) => placed.every((b) => a.left >= b.left + b.w + 2 || b.left >= a.left + a.w + 2 || a.top - a.above >= b.top + b.h + 1 || b.top - b.above >= a.top + a.h + 1));
      if (spot) placed.push(spot);
    }
    return placed;
  };
  const full = attempt('name');
  return full.length === first.length + others.length ? full : attempt('short');
}
