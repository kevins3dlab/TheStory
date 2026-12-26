// Paints the picture of the kingdom. Zooming and dragging have to be smooth on a phone, so the land and every building are painted once
// and kept as pictures. A new frame only puts them in their places.
import { EDGE, LAND } from '../data/kingdom.js';
import { backToFront, buildingOf, hasWall } from '../rules/kingdom.js';
import { drawLand } from './hand/land.js';
import { drawBuilding, tallOf } from './hand/town.js';
import { CLOSEST, WORLD, toScreen } from './kingdom-view.js';

const LAND_DOTS = 6e6; // the picture of the land is never bigger, for the memory of phones
const ROOM = 0.9; // around a building, for its shadow and flags

// ---------- on the ground ----------

function shape(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}
function fill(ctx, points, color) {
  shape(ctx, points);
  ctx.fillStyle = color;
  ctx.fill();
}
const square = (view, x, y, size, by = 0) => [[x + by, y + by], [x + size - by, y + by], [x + size - by, y + size - by], [x + by, y + size - by]].map((p) => toScreen(view, ...p));

// Light on the ground around what is chosen.
function drawChosen(ctx, view, size, { x, y }) {
  fill(ctx, square(view, x, y, size, -0.1), 'rgba(255, 236, 150, .75)');
  for (const [color, wide] of [['#6a3414', 5.5], ['#fff6b8', 3]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    ctx.stroke();
  }
}

// Only where something can stand. The edge stays free for those who come.
function drawGrid(ctx, view) {
  ctx.beginPath();
  const last = LAND - EDGE;
  for (let i = EDGE; i <= last; i++) for (const [a, b] of [[[i, EDGE], [i, last]], [[EDGE, i], [last, i]]]) { ctx.moveTo(...toScreen(view, ...a)); ctx.lineTo(...toScreen(view, ...b)); }
  ctx.strokeStyle = 'rgba(24, 70, 50, .5)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

// A place something would go to. good: a full green line and a tick. Not good: a broken red line and a cross.
function drawFootprint(ctx, view, size, { x, y }, good) {
  const spot = square(view, x, y, size);
  fill(ctx, spot, good ? 'rgba(127, 214, 122, .5)' : 'rgba(228, 99, 79, .55)');
  const [cx, cy] = toScreen(view, x + size / 2, y + size / 2);
  const r = Math.max(3, view.half * 0.4 * Math.sqrt(size));
  ctx.lineCap = 'round';
  for (const [color, wide] of [['#15202c', 5], [good ? '#c9ffc5' : '#ffd2c9', 2.5]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    shape(ctx, spot);
    ctx.setLineDash(good ? [] : [6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    if (good) { ctx.moveTo(cx - r, cy); ctx.lineTo(cx - r * 0.3, cy + r * 0.6); ctx.lineTo(cx + r, cy - r * 0.6); }
    else { ctx.moveTo(cx - r, cy - r * 0.7); ctx.lineTo(cx + r, cy + r * 0.7); ctx.moveTo(cx + r, cy - r * 0.7); ctx.lineTo(cx - r, cy + r * 0.7); }
    ctx.stroke();
  }
}

export function drawLabels(ctx, labels, chosen) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const { id, words, left, top, w, h } of labels) {
    ctx.beginPath(); ctx.roundRect(left, top, w, h, 5);
    ctx.fillStyle = id === chosen ? '#f2b84b' : 'rgba(16, 25, 36, .88)';
    ctx.fill();
    ctx.fillStyle = id === chosen ? '#1d2b3a' : '#f3ead7';
    ctx.fillText(words, left + w / 2, top + h / 2 + 0.5);
  }
}

// ---------- the kept pictures ----------

// The whole land on a canvas of its own. layout: see drawLand in hand/land.js.
export function paintLand(land, layout, dots) {
  const { side, top, bottom } = WORLD;
  const half = Math.min(CLOSEST * dots, Math.sqrt(LAND_DOTS / (side * 2 * (bottom - top))));
  const [width, height] = [Math.round(side * 2 * half), Math.round((bottom - top) * half)];
  Object.assign(land, { width, height });
  drawLand(land.getContext('2d'), { half, width, height, at: (x, y, up = 0) => [(side + x - y) * half, ((x + y) / 2 - up - top) * half] }, layout);
}
export function putLand(ctx, land, { half, middle, top }) {
  ctx.drawImage(land, middle - WORLD.side * half, top + WORLD.top * half, WORLD.side * 2 * half, (WORLD.bottom - WORLD.top) * half);
}

const joinsOf = (layout, { x, y }) => [[-1, 0], [0, -1], [1, 0], [0, 1]].map(([a, b]) => hasWall(layout, x + a, y + b)); // back left, back right, front right, front left

// onLost(): the browser threw a picture away and has given it back empty, so everything has to be painted again.
export function createPainter(canvas, onLost) {
  const ctx = canvas.getContext('2d');
  const land = document.createElement('canvas');
  let landLooks = '';
  let kept = new Map(); // the pictures of buildings and walls, by what they look like
  let sharp = 0; // the size they were painted for
  const lost = () => { landLooks = ''; kept = new Map(); onLost(); };
  for (const one of [canvas, land]) one.addEventListener('contextrestored', lost);


  function pictureOf(b, state) {
    const looks = JSON.stringify([b.id, state]);
    let picture = kept.get(looks);
    if (!picture) {
      const wide = b.size + ROOM, high = tallOf(b, state.level) + ROOM; // from its back corner, in half places
      const el = document.createElement('canvas');
      Object.assign(el, { width: Math.ceil(wide * 2 * sharp), height: Math.ceil((high + wide) * sharp) });
      el.addEventListener('contextrestored', lost);
      drawBuilding(el.getContext('2d'), { half: sharp, at: (x, y, up = 0) => [(wide + x - y) * sharp, (high + (x + y) / 2 - up) * sharp] }, b, { x: 0, y: 0 }, state);
      kept.set(looks, picture = { el, wide, high, w: el.width / sharp, h: el.height / sharp });
    }
    return picture;
  }

  // view: see kingdom-view.js. calm: nothing is being zoomed or changed right now, so there is time to paint everything sharp again.
  // works: a list of { id, part }. grid: something is being placed, so the places are seen, and the buildings let them through.
  // leaving(one): this one is being moved. chosen: places with light around them, [{ x, y, size }].
  // spots: places something would go to, [{ x, y, size, good }].
  function paint({ view, dots, kingdom: { layout, levels }, works, calm, grid, leaving, chosen, spots }) {
    const size = { width: Math.round(view.width * dots), height: Math.round(view.height * dots) };
    if (canvas.width !== size.width || canvas.height !== size.height) Object.assign(canvas, size);
    ctx.setTransform(dots, 0, 0, dots, 0, 0);
    ctx.lineJoin = 'round';
    const wanted = `${dots} ${JSON.stringify(layout)}`;
    if (landLooks !== wanted && (calm || !landLooks)) { paintLand(land, layout, dots); landLooks = wanted; }
    if (sharp !== view.half * dots && (calm || !sharp)) { kept = new Map(); sharp = view.half * dots; }
    if (kept.size > 150) kept = new Map(); // the steps of a long scaffold

    const { half } = view;
    putLand(ctx, land, view);
    if (grid) drawGrid(ctx, view);
    for (const one of chosen) drawChosen(ctx, view, one.size, one);
    for (const one of backToFront(layout)) {
      const b = buildingOf(one.id);
      const [x, y] = toScreen(view, one.x, one.y);
      if (x < -(b.size + 1) * half || x > view.width + (b.size + 1) * half || y > view.height + 6 * half || y < -(b.size + 1) * half) continue;
      const work = works.find(({ id }) => id === one.id);
      const picture = pictureOf(b, b.wall ? { level: levels.wall ?? 1, joins: joinsOf(layout, one) } : { level: levels[one.id] ?? 1, later: !!b.later, work: work ? Math.floor(work.part * 50) / 50 : null });
      ctx.globalAlpha = leaving(one) ? 0.35 : grid && !b.wall ? 0.7 : 1;
      const snap = (n) => Math.round(n * dots) / dots; // on whole dots, so it stays sharp
      ctx.drawImage(picture.el, snap(x - picture.wide * half), snap(y - picture.high * half), picture.w * half, picture.h * half);
    }
    ctx.globalAlpha = 1;
    for (const one of spots) drawFootprint(ctx, view, one.size, one, one.good);
  }

  const forget = () => { landLooks = ''; sharp = 0; kept = new Map(); land.width = land.height = 1; };
  const isFresh = (view, dots, layout) => sharp === view.half * dots && landLooks === `${dots} ${JSON.stringify(layout)}`;
  return { ctx, paint, forget, isFresh };
}
