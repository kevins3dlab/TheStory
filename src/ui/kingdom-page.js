// The Kingdom page: looking around, choosing and moving buildings, and building walls. The numbers and upgrades beside it: kingdom-panel.js.
// Where things are in the picture: kingdom-view.js. How it is painted: kingdom-paint.js.
import { BUILDINGS, EDGE, GROUPS, LAND, WALL } from '../data/kingdom.js';
import { CAMPS, SIEGE_OPENS } from '../data/siege.js';
import { WORKING, buildWalls, buildingOf, hasWall, inTheWay, isFree, keepOnLand, lineOf, move, moveWalls, readyToUpgrade, rowOf, startLayout, takeWalls, wallsAllowed, worksOf } from '../rules/kingdom.js';
import { isCampOpen } from '../rules/siege-progress.js';
import { stageName } from '../rules/stages.js';
import { createKingdomPanel } from './kingdom-panel.js';
import { createPainter, drawLabels } from './kingdom-paint.js';
import { SIGN, heightOf, middleOf, panned, placeLabels, startHalf, tallNow, thingUnder, toLand, toScreen, viewOf, zoomed } from './kingdom-view.js';
import { builtWords, timeWords } from './kingdom-words.js';
import { createRaidPanel } from './raid-panel.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };

// One step on the land. The land is seen from a corner, so every step goes sideways on the screen.
const STEPS = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] };
const LOOK = { ArrowUp: [0, 60], ArrowRight: [-60, 0], ArrowDown: [0, -60], ArrowLeft: [60, 0] }; // the arrows without a building in the hand
const CLOSER = 1.35; // one press on plus
const STILL = { mouse: 4 }; // a finger or mouse that moved less than this many pixels was a tap
const FINGER = 9;
const CALM = 180; // milliseconds after the last change until everything is painted sharp again
const UNDO = 30; // steps that can be taken back
const same = ([a, b], [x, y]) => a === x && b === y;
const pieces = (n) => `${n} ${n === 1 ? 'piece' : 'pieces'}`;

// now(): the clock of the server. What the player does goes to the game through the others: onLayout(layout) keeps the places,
// onCollect and onUpgrade are explained in kingdom-panel.js, onRaid(id, level) starts a boss raid,
// onSiege() opens the raids on camps, and onTest() the test of this kingdom.
export function createKingdomPage({ now, onLayout, onCollect, onUpgrade, onHire, onRaid, onSiege, onTest, isSiegeWaiting = () => false }) {
  const root = $('kingdom-page');
  const canvas = $('kingdom-view');
  const painter = createPainter(canvas, () => { drawn = ''; });
  const { ctx } = painter;
  let game = null;
  let chosen = 'hall'; // the id of a building, or 'wall'
  let picked = []; // the pieces of wall that are chosen. The first one is where the finger was. None: the wall as a whole, from the list
  let weak = null; // where the wall broke first in a test, shown at the next visit
  let held = false; // it was chosen by a tap on the picture, so it can be dragged right away
  let mode = ''; // 'move': the chosen one is being moved. 'walls': walls are being built
  let ghost = null; // the place that is looked at, { x, y }
  let taking = false; // while building walls: take them away instead
  let line = null; // while a finger draws a wall: its places
  let drag = null; // what one finger does: { kind: 'look', 'thing' or 'line', from, last, moved, grab }
  let steps = []; // the layouts before the last changes
  let view = null;
  let labels = [];
  let drawn = ''; // what was drawn last. Empty: draw again
  let shown = null; // the second that the sign shows
  let changed = -Infinity; // when something was zoomed or placed

  // What can be used now comes first. The rest is folded away.
  const pick = ({ id, name, levels }) => `<li><button type="button" id="kingdom-pick-${id}" data-id="${id}">${name}${levels ? ` <small id="kingdom-tag-${id}"></small>` : ''}</button></li>`;
  const later = BUILDINGS.filter((b) => !b.levels);
  $('kingdom-list').innerHTML = `<h3 id="kingdom-yours">Your buildings</h3><ul aria-labelledby="kingdom-yours">${[...BUILDINGS.filter((b) => b.levels), WALL].map(pick).join('')}</ul>
    <details id="kingdom-later"><summary>For later (${later.length})</summary><ul>${later.map(pick).join('')}</ul></details>`;
  $('kingdom-signs').innerHTML = WORKING.map((id) => `<b id="kingdom-sign-${id}" hidden></b>`).join('');

  const say = (words) => setText($('kingdom-say'), words);
  const panel = createKingdomPanel({ now, onCollect, onUpgrade, onHire, say });
  const raids = createRaidPanel({ onStart: onRaid });
  $('kingdom-siege').onclick = onSiege;
  $('kingdom-test').onclick = onTest;
  const layoutNow = () => game.kingdom.layout;
  const most = () => wallsAllowed(game.kingdom.levels);
  const wallsLeft = () => Math.max(0, most() - layoutNow().walls.length);
  const placeWords = ({ x, y }) => `row ${y + 1}, column ${x + 1}`;
  const chosenAt = () => (chosen === 'wall' ? { x: picked[0][0], y: picked[0][1] } : layoutNow()[chosen]);
  const chosenName = () => (picked.length > 1 ? `The row of ${picked.length}` : buildingOf(chosen).name);

  function show() {
    const b = buildingOf(chosen);
    const [moving, walls] = [mode === 'move', mode === 'walls'];
    setText($('kingdom-name'), walls ? 'Build walls' : picked.length > 1 ? `Wall, a row of ${picked.length}` : b.name);
    setText($('kingdom-group'), GROUPS[b.group].name);
    $('kingdom-spot').className = `spot ${b.group}`;
    setText($('kingdom-about'), walls ? 'Drag over the land to draw a wall. Tap a wall to take it back. Two fingers move the picture, with a mouse the right button does.' : b.about);
    $('kingdom-move').hidden = !!mode || (chosen === 'wall' && !picked.length);
    $('kingdom-moving').hidden = !mode;
    $('kingdom-upgrading').hidden = !!mode;
    $('kingdom-row').hidden = !!mode || chosen !== 'wall' || !picked.length || rowOf(layoutNow(), ...picked[0]).length <= picked.length;
    $('kingdom-take').hidden = !!mode || chosen !== 'wall' || !picked.length;
    $('kingdom-taking').hidden = !walls;
    showPick();
    $('kingdom-taking').setAttribute('aria-pressed', taking);
    $('kingdom-walls').setAttribute('aria-pressed', walls);
    setText($('kingdom-walls'), `Walls: ${wallsLeft()} left`);
    setText($('kingdom-put'), !walls ? 'Put here' : taking ? 'Take away here' : 'Build here');
    setText($('kingdom-cancel'), walls ? 'Done' : 'Cancel');
    $('kingdom-moving').setAttribute('aria-label', walls ? 'Build walls' : `Move: ${b.name}`);
    $('kingdom-undo').hidden = !steps.length;
    $('kingdom-kind').hidden = walls;
    for (const { id } of [...BUILDINGS, WALL]) $(`kingdom-pick-${id}`).setAttribute('aria-pressed', !walls && id === chosen);
    panel.show(game, chosen);
    raids.show(game, chosen, moving || walls);
    drawn = '';
  }

  // On a wall, the wall tool can hand it over to be moved. So this works without a mouse too.
  function showPick() { $('kingdom-this').hidden = mode !== 'walls' || !ghost || !hasWall(layoutNow(), ghost.x, ghost.y); }

  // Every change of the places goes through here, so it can be taken back.
  function change(layout) {
    steps = [...steps.slice(1 - UNDO), layoutNow()];
    onLayout(layout);
    changed = performance.now();
  }
  function undo() {
    if (!steps.length) return;
    onLayout(steps.pop());
    changed = performance.now();
    const walls = mode === 'walls';
    stop();
    if (walls) mode = 'walls';
    if (chosen === 'wall' && picked.length) {
      picked = picked.filter((at) => hasWall(layoutNow(), ...at));
      if (!picked.length) chosen = 'hall';
    }
    show();
    if (!steps.length) $('kingdom-walls').focus({ preventScroll: true }); // the button is gone now
    say('Taken back.');
  }

  function choose(id, at) {
    stop();
    [held, chosen, picked] = [false, id, id === 'wall' && at ? [at] : []];
    show();
    say(`${buildingOf(id).name} chosen.`);
  }

  // ---------- moving ----------

  // The nearest place where all of it is on the land.
  function keep(x, y) {
    if (chosen !== 'wall') return keepOnLand(chosen, x, y);
    const [[px, py]] = picked;
    const fit = (n, own, i) => { const all = picked.map((at) => at[i] - own); return Math.min(LAND - EDGE - 1 - Math.max(...all), Math.max(EDGE - Math.min(...all), Math.round(n))); };
    return { x: fit(x, px, 0), y: fit(y, py, 1) };
  }
  const shifted = ({ x, y }) => picked.map(([a, b]) => [a + x - picked[0][0], b + y - picked[0][1]]);
  // What is in the way there: an id, or null.
  function blocker(place) {
    if (chosen !== 'wall') return inTheWay(layoutNow(), chosen, place.x, place.y);
    const rest = takeWalls(layoutNow(), picked);
    return shifted(place).map(([x, y]) => inTheWay(rest, 'wall', x, y)).find(Boolean) ?? null;
  }

  function look(x, y) {
    const next = mode === 'walls' ? keepOnLand('wall', x, y) : keep(x, y);
    if (ghost && next.x === ghost.x && next.y === ghost.y) return;
    ghost = next;
    showPick();
    if (mode === 'walls') return say(`${hasWall(layoutNow(), ghost.x, ghost.y) ? 'A wall' : inTheWay(layoutNow(), 'wall', ghost.x, ghost.y) ? `Not free, ${buildingOf(inTheWay(layoutNow(), 'wall', ghost.x, ghost.y)).name} is here` : 'Free'}: ${placeWords(ghost)}.`);
    const other = blocker(ghost);
    say(`${other ? `Not free, ${buildingOf(other).name} is here` : 'Free'}: ${placeWords(ghost)}.`);
  }

  // Also ends what a finger is doing, so nothing moves after it was cancelled.
  function stop() { [mode, ghost, line, drag] = ['', null, null, null]; }
  function endMove(words) {
    const byButton = !!mode;
    stop();
    show();
    if (byButton) $('kingdom-move').focus({ preventScroll: true });
    say(words);
  }

  // Gives back whether it could stand there.
  function put() {
    const { x, y } = ghost, other = blocker(ghost), from = chosenAt();
    if (other) {
      say(`${buildingOf(other).name} is here. Choose a free place.`);
      return false;
    }
    if (x !== from.x || y !== from.y) {
      if (chosen === 'wall') {
        const next = shifted(ghost);
        change(moveWalls(layoutNow(), picked, x - from.x, y - from.y));
        picked = next;
      } else change(move(layoutNow(), chosen, x, y));
    }
    endMove(`${chosenName()} now stands on ${placeWords({ x, y })}.`);
    return true;
  }

  // ---------- walls ----------

  function startWalls() {
    if (mode === 'walls') return finish();
    stop();
    mode = 'walls';
    [chosen, picked, taking, held] = [chosen === 'wall' ? 'hall' : chosen, [], false, false];
    show();
    say(`${pieces(wallsLeft())} left.`);
  }
  // Builds or takes away on these places, and says what happened.
  function work(places, away) {
    const before = layoutNow();
    const next = away ? takeWalls(before, places) : buildWalls(before, places, most());
    const by = Math.abs(next.walls.length - before.walls.length);
    if (next !== before) change(next);
    show();
    if (by) return say(`${pieces(by)} ${away ? 'taken back' : 'built'}, ${wallsLeft()} left.`);
    if (away) return say('There is no wall here.');
    if (!wallsLeft()) return say('No pieces left. The next level of the Lantern Hall gives more.');
    const other = inTheWay(before, 'wall', ...places[0]);
    say(other ? `${buildingOf(other).name} is here. Choose a free place.` : 'The edge of the land stays free.');
  }
  const workAt = ({ x, y }) => work([[x, y]], taking || hasWall(layoutNow(), x, y));

  function finish() {
    if (mode !== 'walls') return endMove(`${chosenName()} stays where it was.`);
    stop();
    show();
    $('kingdom-walls').focus({ preventScroll: true });
    say('The walls are saved.');
  }

  // ---------- fingers, mouse and wheel ----------

  const fingers = new Map(); // where each one is, by its pointerId
  let pinching = false;

  const placeAt = ([px, py]) => { const at = toLand(view, px, py); return at.every((n) => n >= 0 && n < LAND) ? at : null; };
  // The piece of wall that is seen there, or else the place on the ground. A wall is about one place high, so the finger is taken to be on its middle.
  function cellAt(at) {
    const [x, y] = toLand(view, at[0], at[1] + view.half * 0.55).map(Math.floor);
    if (hasWall(layoutNow(), x, y)) return { x, y };
    const place = placeAt(at);
    return place && { x: Math.floor(place[0]), y: Math.floor(place[1]) };
  }
  // With the building in the middle of it.
  const centred = ([x, y]) => { const { size } = buildingOf(chosen); return [x - size / 2, y - size / 2]; };
  const zoom = (by, ...at) => { const before = view.half; view = zoomed(view, by, ...at); if (view.half !== before) changed = performance.now(); return view.half !== before; };

  // On the chosen one, or on the place it would go to.
  function onChosen(at) {
    if (ghost) {
      const land = toLand(view, ...at).map(Math.floor), { size } = buildingOf(chosen);
      if (chosen === 'wall' ? shifted(ghost).some((one) => same(one, land)) : land[0] >= ghost.x && land[0] < ghost.x + size && land[1] >= ghost.y && land[1] < ghost.y + size) return true;
    }
    const under = thingUnder(view, layoutNow(), ...at, game.kingdom.levels);
    return under?.id === chosen && (chosen !== 'wall' || picked.some((one) => same(one, [under.x, under.y])));
  }

  function tap(at) {
    const place = mode === 'walls' ? cellAt(at) : placeAt(at);
    if (mode && !place) return say('That is not on the land.');
    if (mode === 'walls') {
      ghost = null;
      return workAt(place);
    }
    if (mode) {
      look(...centred(place));
      return put();
    }
    const [px, py] = at;
    const label = labels.find((l) => px >= l.left && px <= l.left + l.w && py >= l.top && py <= l.top + l.h);
    const thing = label ?? thingUnder(view, layoutNow(), px, py, game.kingdom.levels);
    held = false;
    if (!thing) return;
    choose(thing.id, [thing.x, thing.y]);
    held = true;
  }

  function letGo() { // nothing happens
    if (drag?.kind === 'thing' && !mode) ghost = null;
    [drag, line, drawn] = [null, null, ''];
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (!view || !game) return;
    const at = [event.offsetX, event.offsetY];
    try { canvas.setPointerCapture?.(event.pointerId); } catch { /* it is gone already */ }
    fingers.set(event.pointerId, at);
    if (fingers.size > 1) { letGo(); pinching = true; return; }
    drag = { kind: 'look', from: at, last: at, moved: false, still: event.button > 0 };
    if (event.button > 0) return;
    if (mode === 'walls') { if (cellAt(at)) drag.kind = 'line'; } else if ((mode || held) && onChosen(at)) {
      const [x, y] = toLand(view, ...at), from = ghost ?? chosenAt();
      Object.assign(drag, { kind: 'thing', grab: [x - from.x, y - from.y] });
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!view || !game || root.hidden) return;
    const at = [event.offsetX, event.offsetY];
    if (!fingers.has(event.pointerId)) { // a mouse without a button: it shows the place first
      if (!mode || event.pointerType !== 'mouse') return;
      const place = mode === 'walls' ? cellAt(at) : placeAt(at);
      if (place) look(...(mode === 'walls' ? [place.x, place.y] : centred(place)));
      return;
    }
    const before = [...fingers.values()].slice(0, 2);
    fingers.set(event.pointerId, at);
    if (pinching) {
      if (fingers.size < 2) return;
      const after = [...fingers.values()].slice(0, 2);
      const far = ([a, b]) => Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1]));
      const mid = ([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const [m, n] = [mid(before), mid(after)];
      view = panned(view, n[0] - m[0], n[1] - m[1]);
      zoom(far(after) / far(before), ...n);
      return;
    }
    if (!drag) return;
    if (!drag.moved && Math.hypot(at[0] - drag.from[0], at[1] - drag.from[1]) < (STILL[event.pointerType] ?? FINGER)) return;
    if (!drag.moved && drag.kind !== 'look') ghost ??= mode === 'walls' ? null : { ...chosenAt() };
    drag.moved = true;
    if (drag.kind === 'look') view = panned(view, at[0] - drag.last[0], at[1] - drag.last[1]);
    else if (drag.kind === 'thing') { const [x, y] = toLand(view, ...at); look(x - drag.grab[0], y - drag.grab[1]); } else {
      const first = drag.first ??= cellAt(drag.from), last = keepOnLand('wall', ...toLand(view, ...at).map((n) => n - 0.5));
      ghost = null;
      line = lineOf([first.x, first.y], [last.x, last.y]);
      drawn = '';
    }
    drag.last = at;
  });

  canvas.addEventListener('pointerup', (event) => {
    if (!fingers.delete(event.pointerId) || root.hidden) return; // the page may have been closed in the middle of it
    if (pinching) { pinching = fingers.size > 0; return; } // the last finger of a pinch does nothing more
    if (!drag) return;
    const { kind, moved, still } = drag;
    const drawnLine = line;
    [drag, line] = [null, null];
    if (!moved) { if (!still) tap([event.offsetX, event.offsetY]); return; }
    if (kind === 'line') return work(drawnLine, taking);
    if (kind !== 'thing') return;
    if (mode) { put(); return; } // not free: it is still being moved
    if (!put()) {
      const other = blocker(ghost);
      endMove(`${buildingOf(other).name} is there, so ${picked.length > 1 ? 'the row' : buildingOf(chosen).name} stays where it was.`);
    }
  });
  canvas.addEventListener('pointercancel', (event) => {
    if (!fingers.delete(event.pointerId)) return;
    letGo();
    pinching = fingers.size > 0;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault()); // the right button drags the picture
  canvas.addEventListener('wheel', (event) => {
    if (!view) return;
    const by = Math.exp(-Math.max(-60, Math.min(60, event.deltaY * (event.deltaMode ? 20 : 1))) * 0.004);
    if (zoom(by, event.offsetX, event.offsetY)) event.preventDefault(); // at the end of the zoom, the wheel scrolls the page again
  }, { passive: false });

  // ---------- buttons and keys ----------

  const lookAt = (id) => { if (!view) return; const [wx, wy] = picked[0] ?? layoutNow().walls[0] ?? []; const { x, y } = id === 'wall' ? { x: wx, y: wy } : layoutNow()[id], { size } = buildingOf(id); if (x === undefined) return; view = viewOf(view.width, view.height, { half: view.half, x: x + size / 2, y: y + size / 2 }); };
  $('kingdom-closer').onclick = () => view && zoom(CLOSER);
  $('kingdom-farther').onclick = () => view && zoom(1 / CLOSER);
  $('kingdom-home').onclick = () => lookAt('hall');
  $('kingdom-undo').onclick = undo;
  $('kingdom-walls').onclick = startWalls;
  $('kingdom-taking').onclick = () => { taking = !taking; show(); say(taking ? 'Drag over walls to take them back.' : `${pieces(wallsLeft())} left.`); };
  $('kingdom-row').onclick = () => {
    const row = rowOf(layoutNow(), ...picked[0]);
    stop();
    picked = [picked[0], ...row.filter((at) => !same(at, picked[0]))];
    held = true;
    show();
    $('kingdom-name').focus({ preventScroll: true });
    say(`${pieces(picked.length)} chosen. Drag them, or press Move.`);
  };
  $('kingdom-this').onclick = () => {
    choose('wall', [ghost.x, ghost.y]);
    held = true;
    $('kingdom-name').focus({ preventScroll: true });
  };
  $('kingdom-take').onclick = () => {
    const places = picked;
    stop();
    [chosen, picked, held] = ['hall', [], false];
    work(places, true);
    $('kingdom-name').focus({ preventScroll: true });
  };

  $('kingdom-list').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-id]');
    if (!button) return;
    choose(button.dataset.id);
    lookAt(chosen);
    // The picture and the Move button are above the list, so go there.
    $('kingdom-name').focus({ preventScroll: true });
    $('kingdom-land').scrollIntoView({ block: 'start' });
  });

  $('kingdom-move').onclick = () => {
    stop();
    [mode, ghost] = ['move', { ...chosenAt() }];
    show();
    $('kingdom-put').focus({ preventScroll: true });
    say('Drag it, or tap a free place. Or use the arrows, then Put here.');
  };
  function step([x, y]) {
    if (ghost) look(ghost.x + x, ghost.y + y);
    else { const [a, b] = toLand(view, view.width / 2, view.height / 2); look(Math.floor(a), Math.floor(b)); } // walls: the first step only shows the place
    const [sx, sy] = toScreen(view, ghost.x + 0.5, ghost.y + 0.5); // never out of the picture
    const [w, h] = [view.width * 0.12, view.height * 0.15];
    view = panned(view, Math.max(0, w - sx) + Math.min(0, view.width - w - sx), Math.max(0, h - sy) + Math.min(0, view.height - h - sy));
  }
  for (const key of Object.keys(STEPS)) $(`kingdom-${key}`).onclick = () => step(STEPS[key]);
  $('kingdom-put').onclick = () => { if (mode === 'move') put(); else if (ghost) workAt(ghost); else step([0, 0]); };
  $('kingdom-cancel').onclick = finish;
  $('kingdom-back').onclick = () => {
    change(startLayout());
    stop();
    [chosen, picked] = [chosen === 'wall' ? 'hall' : chosen, []];
    show();
    say('Everything is back in its first place. Undo takes this back.');
  };

  root.tabIndex = -1; // a tap on the picture or on plain text leaves the keys on this page, see below
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.repeat) return event.preventDefault(); // held a little long, on Move or on Put here
    if (event.altKey || event.ctrlKey || event.metaKey || !view) return;
    if (event.key === 'Escape' && !mode && ghost) { // a building in the middle of a drag
      event.preventDefault();
      return finish();
    }
    if (!mode) {
      if (document.activeElement !== canvas) return;
      if (LOOK[event.key]) view = panned(view, ...LOOK[event.key]);
      else if (event.key === '+' || event.key === '=') zoom(CLOSER);
      else if (event.key === '-') zoom(1 / CLOSER);
      else return;
      event.preventDefault();
    } else if (STEPS[event.key]) {
      event.preventDefault(); // no scrolling
      step(STEPS[event.key]);
    } else if (event.key === 'Escape') {
      event.preventDefault(); // stops the move, and the page stays open
      finish();
    }
  });

  // ---------- the picture ----------

  // The signs lie over the picture, so they can move without drawing it again.
  // A building whose name does not fit still gets its sign, right above the roof.
  function showSigns(works, signs) {
    for (const id of WORKING) {
      const el = $(`kingdom-sign-${id}`);
      el.hidden = !signs.includes(id);
      if (el.hidden) continue;
      const label = labels.find((l) => l.id === id);
      const { layout } = game.kingdom, [wx, wy] = layout.walls[0] ?? [];
      const { x, y } = id === 'wall' ? { x: wx, y: wy } : layout[id];
      if (x === undefined) { el.hidden = true; continue; } // no piece of wall stands
      const middle = buildingOf(id).size / 2;
      const [cx, cy] = label ? [label.left + label.w / 2, label.top] : toScreen(view, x + middle, y + middle, tallNow(buildingOf(id), game.kingdom.levels));
      const busy = works.find((work) => work.id === id);
      el.className = busy ? 'busy' : 'ready';
      setText(el, busy ? timeWords(busy.left) : '▲');
      Object.assign(el.style, { left: `${cx}px`, top: `${cy - SIGN}px` });
    }
  }

  // The places something would go to, for the painter.
  function spotsNow() {
    const layout = layoutNow();
    if (line) {
      if (taking) return line.filter((at) => hasWall(layout, ...at)).map(([x, y]) => ({ x, y, size: 1, good: false }));
      const next = buildWalls(layout, line, most()).walls.slice(layout.walls.length);
      return line.filter((at) => !hasWall(layout, ...at)).map((at) => ({ x: at[0], y: at[1], size: 1, good: next.some((one) => same(one, at)) }));
    }
    if (!ghost) return [];
    if (mode === 'walls') return [{ ...ghost, size: 1, good: !taking && isFree(layout, 'wall', ghost.x, ghost.y) && wallsLeft() > 0 }];
    if (chosen !== 'wall') return [{ ...ghost, size: buildingOf(chosen).size, good: !blocker(ghost) }];
    const rest = takeWalls(layout, picked);
    return shifted(ghost).map(([x, y]) => ({ x, y, size: 1, good: !inTheWay(rest, 'wall', x, y) }));
  }

  function draw(dots, calm, works, signs) {
    const { layout, levels } = game.kingdom;
    const grid = !!mode || !!ghost;
    const own = chosen === 'wall' ? picked.map(([x, y]) => ({ x, y, size: 1 })) : [{ ...layout[chosen], size: buildingOf(chosen).size }];
    painter.paint({
      view, dots, kingdom: game.kingdom, works, calm, grid,
      leaving: (one) => !!ghost && mode !== 'walls' && one.id === chosen && (chosen !== 'wall' || picked.some((at) => same(at, [one.x, one.y]))), // it has not left yet
      chosen: grid ? [] : own,
      spots: spotsNow(),
    });
    labels = []; // names would hide the free places
    if (grid) return showSigns(works, []);
    ctx.font = `bold ${view.width < 420 ? 12 : 13}px "Trebuchet MS", "Segoe UI", sans-serif`;
    labels = placeLabels(view, layout, chosen, (words) => ctx.measureText(words).width, levels, signs);
    drawLabels(ctx, labels, chosen);
    showSigns(works, signs);
  }

  // Called on every frame. It only draws when something changed: the scaffold grows in 50 steps. The time on the sign goes on every second.
  function update(current, events = []) {
    game = current;
    if (root.hidden) return;
    panel.show(game, chosen);
    raids.show(game, chosen, !!mode);
    const open = isCampOpen(game, CAMPS[0].id);
    if ($('kingdom-siege').disabled === open) $('kingdom-siege').disabled = !open;
    setText($('kingdom-siege'), !open ? `Raid a camp: opens after stage ${stageName(SIEGE_OPENS.stage)}` : isSiegeWaiting() ? 'Back to the fight' : 'Raid a camp');
    $('kingdom-test').hidden = !open;
    if ($('kingdom-test').disabled !== isSiegeWaiting()) $('kingdom-test').disabled = isSiegeWaiting();
    const built = events.filter((e) => e.type === 'built');
    if (built.length) { panel.tell(built.map(builtWords).join(' '), true); setText($('kingdom-walls'), `Walls: ${wallsLeft()} left`); }
    const width = canvas.clientWidth, height = heightOf(width, window.innerHeight);
    if (!width) return;
    if (view?.width !== width || view.height !== height) {
      const { hall } = layoutNow();
      view = viewOf(width, height, view ? middleOf(view) : { half: startHalf(width), x: hall.x + 1.2, y: hall.y + 1.2 });
      canvas.style.height = `${height}px`;
      changed = -Infinity;
    }
    const dots = Math.min(3, window.devicePixelRatio || 1);
    const works = worksOf(game.kingdom, now());
    const signs = [...works.map(({ id }) => id), ...readyToUpgrade(game)];
    const calm = !fingers.size && performance.now() - changed > CALM;
    const sharp = calm && !painter.isFresh(view, dots, layoutNow()); // it is time to paint it sharp again
    const looks = [view.width, view.height, view.half, view.middle, view.top, dots, signs, JSON.stringify(ghost), ...Object.values(game.kingdom.levels), ...works.map(({ id, part }) => `${id} ${Math.floor(part * 50)}`)].join(' ');
    const second = works.map(({ left }) => Math.ceil(left / 1000)).join();
    if (looks !== drawn || sharp) draw(dots, calm, works, signs);
    else if (second !== shown) showSigns(works, mode || ghost ? [] : signs);
    [drawn, shown] = [looks, second];
  }

  // Every visit starts with nothing being moved, and brings in what waits at the camps.
  function open(current) {
    game = current;
    stop();
    letGo();
    fingers.clear();
    [picked, held, pinching, steps] = [[], false, false, []];
    if (chosen === 'wall') chosen = 'hall';
    panel.collectNow();
    // Start with something that can be done. Whoever comes back to the Boss Gate wants the raid.
    const ready = readyToUpgrade(game);
    if (ready.length && !ready.includes(chosen) && !(chosen === 'bossGate' && game.kingdom.levels.bossGate)) chosen = ready[0];
    show();
    say('Tap a building to see what it does. Drag to look around.');
    update(game);
    if (weak && hasWall(layoutNow(), ...weak)) {
      choose('wall', weak);
      lookAt('wall');
      say('The wall broke here first.');
    }
    weak = null;
  }

  // Another player, or a new start: nothing of the last one stays.
  function reset() {
    stop();
    [chosen, picked, held, steps, view, drawn] = ['hall', [], false, [], null, ''];
    weak = null;
    raids.reset();
  }

  return { update, open, reset, mark(at) { weak = at; } };
}
