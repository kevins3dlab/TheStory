// The Kingdom page: the picture of the land, choosing and moving buildings. The numbers and upgrades beside it: kingdom-panel.js.
import { BUILDINGS, GROUPS, LAND } from '../data/kingdom.js';
import { WORKING, backToFront, buildingAt, buildingOf, inTheWay, isFree, keepOnLand, move, readyToUpgrade, startLayout, workOf } from '../rules/kingdom.js';
import { drawLand } from './hand/land.js';
import { drawBuilding, tallOf } from './hand/town.js';
import { createKingdomPanel } from './kingdom-panel.js';
import { builtWords, timeWords } from './kingdom-words.js';
import { createRaidPanel } from './raid-panel.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };

// One step on the land. The land is seen from a corner, so every step goes sideways on the screen.
const STEPS = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] };
const TALLEST = Math.max(...BUILDINGS.flatMap((b) => (b.levels ?? [null]).map((_, i) => tallOf(b, i + 1))));
const EDGE = 6;
const LABEL = 17; // the height of a name
const SIGN = 24; // the height of the sign above it: an arrow, or the time that is left
const WALLS = BUILDINGS.filter((b) => b.wall).map((b) => b.id);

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

// levels: the level of each building, as in a kingdom. Without one it counts as level 1.
const tallNow = (b, levels) => tallOf(b, levels[b.id] ?? 1);

// The outline of a building: its back corner at the top, then clockwise.
function outline(view, { size }, { x, y }, tall) {
  return [[x, y, tall], [x + size, y, tall], [x + size, y, 0], [x + size, y + size, 0], [x, y + size, 0], [x, y + size, tall]].map((p) => toScreen(view, ...p));
}
const inside = (points, px, py) => points.every(([ax, ay], i) => {
  const [bx, by] = points[(i + 1) % points.length];
  return (bx - ax) * (py - ay) - (by - ay) * (px - ax) >= 0;
});

// The building under a finger: what is seen there, so the one in front wins.
export function buildingUnder(view, layout, px, py, levels = {}) {
  const seen = backToFront(layout).reverse().find((id) => inside(outline(view, buildingOf(id), layout[id], tallNow(buildingOf(id), levels)), px, py));
  return seen ?? buildingAt(layout, ...toLand(view, px, py).map(Math.floor));
}

// Which names fit without covering each other. The chosen one always gets its name.
// signs: the buildings that also have a sign, which needs room above the name.
export function placeLabels(view, layout, chosen, measure, levels = {}, signs = []) {
  const others = backToFront(layout).filter((id) => id !== chosen && buildingOf(id).levels).sort((a, b) => signs.includes(b) - signs.includes(a)); // only those that do something, so the names do not hide the kingdom
  const attempt = (word) => {
    const placed = [];
    for (const id of [chosen, ...others]) {
      const { size } = buildingOf(id);
      const { x, y } = layout[id];
      const words = id === chosen ? buildingOf(id).name : buildingOf(id)[word];
      const w = measure(words) + 10;
      const [cx, cy] = toScreen(view, x + size / 2, y + size / 2, tallNow(buildingOf(id), levels));
      const left = Math.min(view.width - w - 1, Math.max(1, cx - w / 2));
      const spots = [cy - (size / 2) * view.half - LABEL - 1, cy - LABEL / 2, cy + (size / 2) * view.half];
      const above = signs.includes(id) ? SIGN : 0;
      const spot = spots.map((t) => ({ id, words, left, top: Math.min(view.height - LABEL - 1, Math.max(1 + above, t)), w, h: LABEL, above }))
        .find((a) => placed.every((b) => a.left >= b.left + b.w + 2 || b.left >= a.left + a.w + 2 || a.top - a.above >= b.top + b.h + 1 || b.top - b.above >= a.top + a.h + 1));
      if (spot) placed.push(spot);
    }
    return placed;
  };
  const full = attempt('name');
  return full.length > others.length ? full : attempt('short');
}

// ---------- drawing ----------

// On which sides of a wall the wall goes on: back left, back right, front right, front left.
function joinsOf(layout, id) {
  const { x, y } = layout[id];
  return [[-1, 0], [0, -1], [1, 0], [0, 1]].map(([a, b]) => { const next = buildingAt(layout, x + a, y + b); return !!next && (buildingOf(next).wall || next === 'gate'); });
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

// Light on the ground around the building that is chosen.
function drawChosen(ctx, view, { size }, { x, y }) {
  const spot = square(view, x, y, size, 0, -0.1);
  fill(ctx, spot, 'rgba(255, 236, 150, .75)');
  ctx.lineJoin = 'round';
  for (const [color, wide] of [['#6a3414', 5.5], ['#fff6b8', 3]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    ctx.stroke();
  }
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

// now(): the clock of the server. What the player does goes to the game through the others: onLayout(layout) keeps the places,
// onCollect and onUpgrade are explained in kingdom-panel.js, and onRaid(id, level) starts a boss raid.
export function createKingdomPage({ now, onLayout, onCollect, onUpgrade, onRaid }) {
  const root = $('kingdom-page');
  const canvas = $('kingdom-view');
  const ctx = canvas.getContext('2d');
  let game = null;
  let chosen = 'hall';
  let ghost = null; // while moving: the place that is looked at, { x, y }
  let view = null;
  let labels = [];
  let drawn = ''; // what was drawn last: the size, the levels and the work. Empty: draw again
  const ground = document.createElement('canvas'); // the painted land without buildings
  ground.addEventListener('contextrestored', () => { landLooks = drawn = ''; });
  let landLooks = '';
  let shown = null; // the second that the sign shows

  // What can be used now comes first. The rest is folded away, and all walls share one button, because there will be many of them.
  const pick = ({ id, name, levels }) => `<li><button type="button" id="kingdom-pick-${id}" data-id="${id}">${name}${levels ? ` <small id="kingdom-tag-${id}"></small>` : ''}</button></li>`;
  const later = BUILDINGS.filter((b) => !b.levels && !b.wall);
  $('kingdom-list').innerHTML = `<h3 id="kingdom-yours">Your buildings</h3><ul aria-labelledby="kingdom-yours">${BUILDINGS.filter((b) => b.levels).map(pick).join('')}</ul>
    <details id="kingdom-later"><summary>For later (${later.length + 1})</summary><ul>${later.map(pick).join('')}<li><button type="button" id="kingdom-pick-walls" data-id="walls">Walls (${WALLS.length}) <small id="kingdom-tag-walls"></small></button></li></ul></details>`;
  $('kingdom-signs').innerHTML = WORKING.map((id) => `<b id="kingdom-sign-${id}" hidden></b>`).join('');

  const say = (words) => setText($('kingdom-say'), words);
  const panel = createKingdomPanel({ now, onCollect, onUpgrade, say });
  const raids = createRaidPanel({ onStart: onRaid });
  const layoutNow = () => game.kingdom.layout;
  const placeWords = ({ x, y }) => `row ${y + 1}, column ${x + 1}`;

  function show() {
    const b = buildingOf(chosen);
    setText($('kingdom-name'), b.name);
    setText($('kingdom-group'), GROUPS[b.group].name);
    $('kingdom-spot').className = `spot ${b.group}`;
    setText($('kingdom-about'), b.about);
    $('kingdom-move').hidden = !!ghost;
    $('kingdom-moving').hidden = !ghost;
    $('kingdom-upgrading').hidden = !!ghost;
    for (const { id, wall } of BUILDINGS) if (!wall) $(`kingdom-pick-${id}`).setAttribute('aria-pressed', id === chosen);
    $('kingdom-pick-walls').setAttribute('aria-pressed', !!b.wall);
    setText($('kingdom-tag-walls'), b.wall ? `${WALLS.indexOf(b.id) + 1} of ${WALLS.length}` : '');
    panel.show(game, chosen);
    raids.show(game, chosen, !!ghost);
    drawn = '';
  }

  function choose(id) {
    ghost = null;
    chosen = id;
    show();
    say(`${buildingOf(id).name} chosen.`);
  }

  function look(x, y) {
    ghost = keepOnLand(chosen, x, y);
    drawn = '';
    const other = inTheWay(layoutNow(), chosen, ghost.x, ghost.y);
    say(`${other ? `Not free, ${buildingOf(other).name} is here` : 'Free'}: ${placeWords(ghost)}.`);
  }

  function endMove(words) {
    ghost = null;
    show();
    $('kingdom-move').focus({ preventScroll: true });
    say(words);
  }

  function put() {
    if (!isFree(layoutNow(), chosen, ghost.x, ghost.y)) return say(`${buildingOf(inTheWay(layoutNow(), chosen, ghost.x, ghost.y)).name} is here. Choose a free place.`);
    onLayout(move(layoutNow(), chosen, ghost.x, ghost.y));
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
    const id = label?.id ?? buildingUnder(view, layoutNow(), px, py, game.kingdom.levels);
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
    const { id } = button.dataset;
    choose(id === 'walls' ? WALLS[(WALLS.indexOf(chosen) + 1) % WALLS.length] : id); // every press shows the next wall
    // The picture and the Move button are above the list, so go there.
    $('kingdom-name').focus({ preventScroll: true });
    $('kingdom-land').scrollIntoView({ block: 'start' });
  });

  $('kingdom-move').onclick = () => {
    ghost = { ...layoutNow()[chosen] };
    show();
    $('kingdom-put').focus({ preventScroll: true });
    say('Tap a free place. Or use the arrows, then Put here.');
  };
  const step = ([x, y]) => look(ghost.x + x, ghost.y + y);
  for (const key of Object.keys(STEPS)) $(`kingdom-${key}`).onclick = () => step(STEPS[key]);
  $('kingdom-put').onclick = put;
  $('kingdom-cancel').onclick = () => endMove(`${buildingOf(chosen).name} stays where it was.`);
  $('kingdom-back').onclick = () => {
    onLayout(startLayout());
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

  // The signs lie over the picture, so they can move without drawing it again.
  // A building whose name does not fit still gets its sign, right above the roof.
  function showSigns(work, signs) {
    for (const id of WORKING) {
      const el = $(`kingdom-sign-${id}`);
      el.hidden = !signs.includes(id);
      if (el.hidden) continue;
      const label = labels.find((l) => l.id === id);
      const { x, y } = game.kingdom.layout[id];
      const middle = buildingOf(id).size / 2;
      const [cx, cy] = label ? [label.left + label.w / 2, label.top] : toScreen(view, x + middle, y + middle, tallNow(buildingOf(id), game.kingdom.levels));
      const busy = work?.id === id;
      el.className = busy ? 'busy' : 'ready';
      setText(el, busy ? timeWords(work.left) : '▲');
      Object.assign(el.style, { left: `${cx}px`, top: `${Math.max(1, cy - SIGN)}px` });
    }
  }

  function draw(width, dots, work, signs) {
    const { layout, levels } = game.kingdom;
    view = viewOf(width);
    const land = { half: view.half, at: (...place) => toScreen(view, ...place) };
    canvas.width = Math.round(width * dots);
    canvas.height = Math.round(view.height * dots);
    ctx.setTransform(dots, 0, 0, dots, 0, 0);
    ctx.font = `bold ${width < 420 ? 12 : 13}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.lineJoin = 'round';
    const wanted = `${canvas.width} ${!!ghost} ${JSON.stringify(layout)}`;
    if (landLooks !== wanted) { // the land takes the longest and changes the least, so its picture is kept
      Object.assign(ground, { width: canvas.width, height: canvas.height });
      const paper = ground.getContext('2d');
      paper.setTransform(dots, 0, 0, dots, 0, 0);
      drawLand(paper, { ...land, width, height: view.height }, layout, !!ghost);
      landLooks = wanted;
    }
    ctx.drawImage(ground, 0, 0, width, view.height);
    for (const id of backToFront(layout)) {
      if (ghost && id === chosen) ctx.globalAlpha = 0.4; // it has not left yet
      const b = buildingOf(id);
      if (!ghost && id === chosen) drawChosen(ctx, view, b, layout[id]);
      drawBuilding(ctx, land, b, layout[id], {
        level: levels[id] ?? 1, later: !!b.later, low: !!ghost, work: work?.id === id ? work.part : null, joins: b.wall ? joinsOf(layout, id) : undefined,
      }); // low while moving, so no free place is hidden
      ctx.globalAlpha = 1;
    }
    if (ghost) {
      drawFootprint(ctx, view, buildingOf(chosen), ghost, isFree(layout, chosen, ghost.x, ghost.y));
      labels = []; // names would hide the free places
      return showSigns(work, []);
    }
    labels = placeLabels(view, layout, chosen, (words) => ctx.measureText(words).width, levels, signs);
    drawLabels(ctx, labels, chosen);
    showSigns(work, signs);
  }

  // Called on every frame. It only draws when something changed: the scaffold grows in 50 steps. The time on the sign goes on every second.
  function update(current, events = []) {
    game = current;
    if (root.hidden) return;
    panel.show(game, chosen);
    raids.show(game, chosen, !!ghost);
    for (const e of events) if (e.type === 'built') panel.tell(builtWords(e));
    if (!canvas.clientWidth) return;
    const dots = Math.min(3, window.devicePixelRatio || 1);
    const work = workOf(game.kingdom, now());
    const signs = work ? [work.id] : readyToUpgrade(game);
    const looks = [canvas.clientWidth, dots, signs, ...Object.values(game.kingdom.levels), work && `${work.id} ${Math.floor(work.part * 50)}`].join(' ');
    const second = work && Math.ceil(work.left / 1000);
    if (looks !== drawn) draw(canvas.clientWidth, dots, work, signs);
    else if (second !== shown) showSigns(work, ghost ? [] : signs);
    [drawn, shown] = [looks, second];
  }

  // Every visit starts with nothing being moved, and brings in what waits at the camps.
  function open(current) {
    game = current;
    ghost = null;
    panel.collectNow();
    // Start with something that can be done. Whoever comes back to the Boss Gate wants the raid.
    const ready = readyToUpgrade(game);
    if (ready.length && !ready.includes(chosen) && !(chosen === 'bossGate' && game.kingdom.levels.bossGate)) chosen = ready[0];
    show();
    say('Tap a building to see what it does.');
    update(game);
  }

  // Another player, or a new start: nothing of the last one stays.
  function reset() {
    chosen = 'hall';
    ghost = null;
    drawn = '';
    raids.reset();
  }

  return { update, open, reset };
}
