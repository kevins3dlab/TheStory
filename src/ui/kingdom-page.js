// The Kingdom page, a preview: look at the buildings and move them around. Nothing is saved or sent, a reload puts everything back.
import { BUILDINGS, GROUPS, LAND } from '../data/kingdom.js';
import { backToFront, buildingAt, buildingOf, inTheWay, isFree, keepOnLand, move, startLayout } from '../rules/kingdom.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };

// One step on the land. The land is seen from a corner, so every step goes sideways on the screen.
const STEPS = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] };
const TALLEST = Math.max(...BUILDINGS.map((b) => b.tall));
const EDGE = 6;
const LABEL = 17; // the height of a name

// ---------- where things are on the screen ----------

// The land in a picture of this width. half: half the width of one place. Height is half of that again, so 2:1.
export function viewOf(width) {
  const half = (width - EDGE * 2) / (LAND * 2);
  const top = Math.ceil(TALLEST * half + LABEL + 4); // room for the tallest block on the place at the very back
  return { width, half, top, middle: width / 2, height: Math.ceil(top + LAND * half + half * 0.7 + 4) };
}
export const toScreen = (view, x, y, up = 0) => [view.middle + (x - y) * view.half, view.top + ((x + y) / 2 - up) * view.half];
export function toLand(view, sx, sy) {
  const across = (sx - view.middle) / view.half;
  const down = ((sy - view.top) / view.half) * 2;
  return [(down + across) / 2, (down - across) / 2];
}

// The outline of a block: its back corner at the top, then clockwise.
function outline(view, { size, tall }, { x, y }) {
  return [[x, y, tall], [x + size, y, tall], [x + size, y, 0], [x + size, y + size, 0], [x, y + size, 0], [x, y + size, tall]].map((p) => toScreen(view, ...p));
}
const inside = (points, px, py) => points.every(([ax, ay], i) => {
  const [bx, by] = points[(i + 1) % points.length];
  return (bx - ax) * (py - ay) - (by - ay) * (px - ax) >= 0;
});

// The building under a finger: what is seen there, so the one in front wins.
export function buildingUnder(view, layout, px, py) {
  const seen = backToFront(layout).reverse().find((id) => inside(outline(view, buildingOf(id), layout[id]), px, py));
  return seen ?? buildingAt(layout, ...toLand(view, px, py).map(Math.floor));
}

// Which names fit without covering each other. The chosen one always gets its name.
export function placeLabels(view, layout, chosen, measure) {
  const others = backToFront(layout).filter((id) => id !== chosen && !buildingOf(id).wall);
  const attempt = (word) => {
    const placed = [];
    for (const id of [chosen, ...others]) {
      const { size, tall } = buildingOf(id);
      const { x, y } = layout[id];
      const words = id === chosen ? buildingOf(id).name : buildingOf(id)[word];
      const w = measure(words) + 10;
      const [cx, cy] = toScreen(view, x + size / 2, y + size / 2, tall);
      const left = Math.min(view.width - w - 1, Math.max(1, cx - w / 2));
      const spots = [cy - (size / 2) * view.half - LABEL - 1, cy - LABEL / 2, cy + (size / 2) * view.half];
      const spot = spots.map((t) => ({ id, words, left, top: Math.min(view.height - LABEL - 1, Math.max(1, t)), w, h: LABEL }))
        .find((a) => placed.every((b) => a.left >= b.left + b.w + 2 || b.left >= a.left + a.w + 2 || a.top >= b.top + b.h + 1 || b.top >= a.top + a.h + 1));
      if (spot) placed.push(spot);
    }
    return placed;
  };
  const full = attempt('name');
  return full.length > others.length ? full : attempt('short');
}

// ---------- drawing ----------

// Makes a colour darker (below 1) or lighter (above 1).
function shade(color, by) {
  const parts = [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(color.slice(i, i + 2), 16) * by)));
  return `rgb(${parts.join()})`;
}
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
const square = (view, x, y, size, up = 0, by = 0) => [[x + by, y + by], [x + size - by, y + by], [x + size - by, y + size - by], [x + by, y + size - by]].map(([a, b]) => toScreen(view, a, b, up));

function drawLand(ctx, view, layout) {
  const { half } = view;
  const [left, front, right] = [[0, LAND], [LAND, LAND], [LAND, 0]];
  const under = half * 0.7;
  const side = (a, b) => [toScreen(view, ...a), toScreen(view, ...b), toScreen(view, ...b).map((n, i) => n + i * under), toScreen(view, ...a).map((n, i) => n + i * under)];
  fill(ctx, side(left, front), '#16283a');
  fill(ctx, side(front, right), '#101d2a');
  const [, topY] = toScreen(view, 0, 0);
  const night = ctx.createLinearGradient(0, topY, 0, topY + LAND * half);
  night.addColorStop(0, '#22405a');
  night.addColorStop(1, '#2b4d63');
  fill(ctx, square(view, 0, 0, LAND), night);

  // Warm light around the Lantern Hall, flat on the land.
  const { x, y } = layout.hall;
  ctx.save();
  shape(ctx, square(view, 0, 0, LAND));
  ctx.clip();
  ctx.translate(...toScreen(view, x + 1.5, y + 1.5));
  ctx.scale(1, 0.5);
  const glow = ctx.createRadialGradient(0, 0, half, 0, 0, half * 8);
  glow.addColorStop(0, 'rgba(255, 196, 92, .6)');
  glow.addColorStop(1, 'rgba(255, 196, 92, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, half * 8, 0, 7); ctx.fill();
  ctx.restore();

  ctx.beginPath();
  for (let i = 0; i <= LAND; i++) {
    for (const [a, b] of [[[i, 0], [i, LAND]], [[0, i], [LAND, i]]]) {
      ctx.moveTo(...toScreen(view, ...a));
      ctx.lineTo(...toScreen(view, ...b));
    }
  }
  ctx.strokeStyle = 'rgba(185, 215, 235, .16)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawBlock(ctx, view, b, { x, y }) {
  const { size, tall } = b;
  const { half } = view;
  const color = b.wall ? '#8b8f9c' : GROUPS[b.group].color;
  const near = b.wall ? 0 : 0.1; // a small gap, so neighbours stay apart. Wall pieces join up
  const [, right, front, left] = square(view, x, y, size, 0, near);
  const roof = square(view, x, y, size, tall, near);
  const up = tall * half;

  // A soft shadow on the land, away from the light.
  for (const [by, dark] of [[0.42, 0.12], [0.24, 0.16]]) {
    fill(ctx, [[x + near, y + size], [x + size, y + near], [x + size + by, y + near + by], [x + size + by, y + size + by], [x + near + by, y + size + by]].map((p) => toScreen(view, ...p)), `rgba(6, 12, 20, ${dark})`);
  }
  fill(ctx, [roof[3], roof[2], front, left], shade(color, 0.74));
  fill(ctx, [roof[2], roof[1], right, front], shade(color, 0.52));
  fill(ctx, roof, shade(color, 1.08));
  if (!b.wall) {
    // The roof lies a little deeper than its edge.
    fill(ctx, square(view, x, y, size, tall, near + size * 0.09), shade(color, 0.9));
  }
  shape(ctx, roof);
  ctx.strokeStyle = shade(color, 1.35);
  ctx.lineWidth = 1;
  ctx.stroke();

  // Openings on the two sides that are seen. t: along the side from 0 to 1, from and to: how high.
  const opening = (from, to, t, wide, low, high, light) => {
    const at = (s, h) => [from[0] + (to[0] - from[0]) * s, from[1] + (to[1] - from[1]) * s - h * up];
    fill(ctx, [at(t - wide / 2, high), at(t + wide / 2, high), at(t + wide / 2, low), at(t - wide / 2, low)], light);
  };
  if (b.id === 'gate') {
    opening(front, right, 0.5, 0.5, 0, 0.68, '#1a1410');
    opening(left, front, 0.5, 0.5, 0, 0.68, '#1a1410');
  } else if (tall >= 1.1) {
    const windows = size === 1 ? [0.5] : size === 2 ? [0.3, 0.7] : [0.2, 0.5, 0.8];
    const wide = size === 1 ? 0.26 : 0.36 / size;
    const [low, high] = size === 1 ? [0.66, 0.84] : [0.4, 0.7];
    for (const t of windows) {
      opening(left, front, t, wide, low, high, '#ffdc8a');
      opening(front, right, t, wide, low, high, '#e8ad4c');
    }
  }
  if (b.id === 'hall') drawLantern(ctx, view, x + size / 2, y + size / 2, tall);
}

function drawLantern(ctx, view, x, y, tall) {
  const { half } = view;
  const [cx, cy] = toScreen(view, x, y, tall);
  const glow = ctx.createRadialGradient(cx, cy - half * 0.5, 0, cx, cy - half * 0.5, half * 2.4);
  glow.addColorStop(0, 'rgba(255, 226, 150, .85)');
  glow.addColorStop(1, 'rgba(255, 200, 100, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy - half * 0.5, half * 2.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a2a18';
  ctx.beginPath(); ctx.roundRect(cx - half * 0.5, cy - half * 1.1, half, half * 1.3, half * 0.25); ctx.fill();
  ctx.fillStyle = '#fff0bd';
  ctx.beginPath(); ctx.roundRect(cx - half * 0.32, cy - half * 0.85, half * 0.64, half * 0.8, half * 0.15); ctx.fill();
}

// Where the building would go. Free: a full green line and a tick. Not free: a broken red line and a cross.
function drawFootprint(ctx, view, { size }, { x, y }, free) {
  const { half } = view;
  const spot = square(view, x, y, size);
  fill(ctx, spot, free ? 'rgba(127, 214, 122, .5)' : 'rgba(228, 99, 79, .55)');
  const [cx, cy] = toScreen(view, x + size / 2, y + size / 2);
  const r = Math.max(4, half * 0.4 * Math.sqrt(size));
  const sign = () => {
    ctx.beginPath();
    if (free) { ctx.moveTo(cx - r, cy); ctx.lineTo(cx - r * 0.3, cy + r * 0.6); ctx.lineTo(cx + r, cy - r * 0.6); }
    else { ctx.moveTo(cx - r, cy - r * 0.7); ctx.lineTo(cx + r, cy + r * 0.7); ctx.moveTo(cx + r, cy - r * 0.7); ctx.lineTo(cx - r, cy + r * 0.7); }
    ctx.stroke();
  };
  ctx.lineCap = 'round';
  for (const [color, wide] of [['#15202c', 5], [free ? '#c9ffc5' : '#ffd2c9', 2.5]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    shape(ctx, spot);
    ctx.setLineDash(free ? [] : [6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    sign();
  }
}

function drawLabels(ctx, labels, chosen) {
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

// ---------- the page ----------

export function createKingdomPage() {
  const root = $('kingdom-page');
  const canvas = $('kingdom-view');
  const ctx = canvas.getContext('2d');
  let layout = startLayout();
  let chosen = 'hall';
  let ghost = null; // while moving: the place that is looked at, { x, y }
  let view = null;
  let labels = [];
  let drawn = ''; // the size that was drawn last. Empty: draw again

  $('kingdom-list').innerHTML = Object.entries(GROUPS).map(([group, { name }]) => `<div class="group"><h3 id="kingdom-group-${group}"><i class="spot ${group}"></i>${name}</h3><ul aria-labelledby="kingdom-group-${group}">${BUILDINGS.filter((b) => b.group === group).map((b) => `<li><button type="button" id="kingdom-pick-${b.id}" data-id="${b.id}">${b.name}</button></li>`).join('')}</ul></div>`).join('');

  const say = (words) => setText($('kingdom-say'), words);
  const placeWords = ({ x, y }) => `row ${y + 1}, column ${x + 1}`;

  function show() {
    const b = buildingOf(chosen);
    setText($('kingdom-name'), b.name);
    setText($('kingdom-group'), GROUPS[b.group].name);
    $('kingdom-spot').className = `spot ${b.group}`;
    setText($('kingdom-about'), b.about);
    $('kingdom-move').hidden = !!ghost;
    $('kingdom-moving').hidden = !ghost;
    for (const { id } of BUILDINGS) $(`kingdom-pick-${id}`).setAttribute('aria-pressed', id === chosen);
    drawn = '';
  }

  function choose(id) {
    ghost = null;
    chosen = id;
    show();
    say(`${buildingOf(id).name} chosen. Press Move to give it another place.`);
  }

  function look(x, y) {
    ghost = keepOnLand(chosen, x, y);
    drawn = '';
    const other = inTheWay(layout, chosen, ghost.x, ghost.y);
    say(`${other ? `Not free, ${buildingOf(other).name} is here` : 'Free'}: ${placeWords(ghost)}.`);
  }

  function endMove(words) {
    ghost = null;
    show();
    $('kingdom-move').focus({ preventScroll: true });
    say(words);
  }

  function put() {
    if (!isFree(layout, chosen, ghost.x, ghost.y)) return say(`${buildingOf(inTheWay(layout, chosen, ghost.x, ghost.y)).name} is here. Choose a free place.`);
    layout = move(layout, chosen, ghost.x, ghost.y);
    endMove(`${buildingOf(chosen).name} now stands on ${placeWords(ghost)}.`);
  }

  // The place under a finger or the mouse, with the building in the middle of it. Null: not on the land.
  function placeUnder(event) {
    const [x, y] = toLand(view, event.offsetX, event.offsetY);
    if (x < 0 || y < 0 || x >= LAND || y >= LAND) return null;
    const { size } = buildingOf(chosen);
    return [x - size / 2, y - size / 2];
  }

  canvas.addEventListener('click', (event) => {
    if (!view) return;
    const { offsetX: px, offsetY: py } = event;
    if (ghost) {
      const place = placeUnder(event);
      if (!place) return say('That is not on the land.');
      look(...place);
      return put();
    }
    const label = labels.find((l) => px >= l.left && px <= l.left + l.w && py >= l.top && py <= l.top + l.h);
    const id = label?.id ?? buildingUnder(view, layout, px, py);
    if (id) choose(id);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!ghost || !view || event.pointerType !== 'mouse') return;
    const place = placeUnder(event);
    if (!place) return;
    const next = keepOnLand(chosen, ...place);
    if (next.x !== ghost.x || next.y !== ghost.y) look(...place);
  });

  $('kingdom-list').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-id]');
    if (!button) return;
    choose(button.dataset.id);
    // The picture and the Move button are above the list, so go there.
    $('kingdom-name').focus({ preventScroll: true });
    $('kingdom-land').scrollIntoView({ block: 'start' });
  });

  $('kingdom-move').onclick = () => {
    ghost = { ...layout[chosen] };
    show();
    $('kingdom-put').focus({ preventScroll: true });
    say('Tap a free place. Or use the arrows, then Put here.');
  };
  const step = ([x, y]) => look(ghost.x + x, ghost.y + y);
  for (const key of Object.keys(STEPS)) $(`kingdom-${key}`).onclick = () => step(STEPS[key]);
  $('kingdom-put').onclick = put;
  $('kingdom-cancel').onclick = () => endMove(`${buildingOf(chosen).name} stays where it was.`);
  $('kingdom-back').onclick = () => {
    layout = startLayout();
    ghost = null;
    show();
    say('Everything is back in its place.');
  };

  root.tabIndex = -1; // a tap on the picture or on plain text leaves the keys on this page, see below
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.repeat) return event.preventDefault(); // held a little long, on Move or on Put here
    if (!ghost) return;
    if (STEPS[event.key] && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault(); // no scrolling
      step(STEPS[event.key]);
    } else if (event.key === 'Escape') {
      event.preventDefault(); // stops the move, and the page stays open
      $('kingdom-cancel').onclick();
    }
  });

  function draw(width, dots) {
    view = viewOf(width);
    canvas.width = Math.round(width * dots);
    canvas.height = Math.round(view.height * dots);
    ctx.setTransform(dots, 0, 0, dots, 0, 0);
    ctx.font = `bold ${width < 420 ? 12 : 13}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.lineJoin = 'round';
    drawLand(ctx, view, layout);
    for (const id of backToFront(layout)) {
      if (ghost && id === chosen) ctx.globalAlpha = 0.4; // it has not left yet
      const b = buildingOf(id);
      drawBlock(ctx, view, ghost ? { ...b, tall: Math.min(b.tall, 0.35) } : b, layout[id]); // low while moving, so no free place is hidden
      ctx.globalAlpha = 1;
    }
    if (ghost) {
      drawFootprint(ctx, view, buildingOf(chosen), ghost, isFree(layout, chosen, ghost.x, ghost.y));
      labels = []; // names would hide the free places
      return;
    }
    shape(ctx, outline(view, buildingOf(chosen), layout[chosen]));
    for (const [color, wide] of [['#15202c', 6], ['#fff3c9', 3]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.stroke();
    }
    labels = placeLabels(view, layout, chosen, (words) => ctx.measureText(words).width);
    drawLabels(ctx, labels, chosen);
  }

  // Called on every frame. It only draws when something changed, such as the size of the window.
  function update() {
    if (root.hidden || !canvas.clientWidth) return;
    const dots = Math.min(3, window.devicePixelRatio || 1);
    const size = `${canvas.clientWidth} ${dots}`;
    if (size === drawn) return;
    drawn = size;
    draw(canvas.clientWidth, dots);
  }

  // Every visit starts with nothing being moved. The layout stays until a reload.
  function open() {
    ghost = null;
    show();
    say('Tap a building to see what it will do.');
    update();
  }

  // Another player, or a new start: nothing of the last one stays.
  function reset() {
    layout = startLayout();
    chosen = 'hall';
    ghost = null;
    show();
  }

  return { update, open, reset, layout: () => layout };
}
