// The kingdom preview: the rules for placing buildings, and the page with stand-ins for the parts of the browser it needs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakePage } from './fake-page.js';
import { fakeCanvas } from './fake-canvas.js';
import { BUILDINGS, GROUPS, LAND } from '../src/data/kingdom.js';
import { backToFront, buildingAt, inTheWay, isFree, keepOnLand, move, onLand, startLayout } from '../src/rules/kingdom.js';
import { buildingUnder, createKingdomPage, placeLabels, toLand, toScreen, viewOf } from '../src/ui/kingdom-page.js';

// Every building on the land, and no place used twice.
function assertSound(layout) {
  const used = new Map();
  for (const { id, size } of BUILDINGS) {
    const { x, y } = layout[id];
    assert.ok(onLand(id, x, y), `${id} on the land`);
    for (let i = x; i < x + size; i++) for (let j = y; j < y + size; j++) {
      assert.ok(!used.has(`${i} ${j}`), `${id} on ${used.get(`${i} ${j}`)}`);
      used.set(`${i} ${j}`, id);
    }
  }
}

test('the start is sound, and every building has its texts', () => {
  assertSound(startLayout());
  assert.equal(new Set(BUILDINGS.map((b) => b.id)).size, BUILDINGS.length);
  assert.equal(new Set(BUILDINGS.map((b) => b.name)).size, BUILDINGS.length);
  for (const b of BUILDINGS) {
    assert.ok(GROUPS[b.group] && b.short && b.about.length > 20 && b.tall > 0, b.id);
    assert.ok([1, 2, 3].includes(b.size), b.id);
  }
});

test('whatever is tried, nothing lands on another building or off the land', () => {
  let layout = startLayout();
  let moved = 0;
  let seed = 7;
  const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let i = 0; i < 5000; i++) {
    const { id } = BUILDINGS[random(BUILDINGS.length)];
    const [x, y] = [random(LAND + 4) - 2, random(LAND + 4) - 2];
    const free = isFree(layout, id, x, y);
    const next = move(layout, id, x, y);
    assert.equal(next !== layout, free);
    if (free) moved++;
    layout = next;
    if (free) assertSound(layout);
  }
  assert.ok(moved > 500, `${moved} moves`);
});

test('places: taken, free, on its own old place, off the land', () => {
  const layout = startLayout();
  assert.equal(inTheWay(layout, 'forge', 6, 6), 'hall');
  assert.equal(move(layout, 'forge', 6, 6), layout);
  assert.ok(isFree(layout, 'hall', 5, 5), 'its own place is not in the way');
  assert.ok(!isFree(layout, 'watchtower', -1, 0) && !isFree(layout, 'hall', 10, 0) && !isFree(layout, 'gate', 2.5, 0));
  assert.deepEqual([keepOnLand('hall', 20, -3), keepOnLand('hall', 1.4, 2.6)], [{ x: 9, y: 0 }, { x: 1, y: 3 }]);
  const after = move(layout, 'watchtower', 11, 11);
  assert.deepEqual([buildingAt(after, 11, 11), buildingAt(after, 9, 9), buildingAt(layout, 9, 9), buildingAt(layout, 7, 7), buildingAt(layout, 8, 8)], ['watchtower', null, 'watchtower', 'hall', null]);
});

test('drawn from back to front: what stands in front of a block comes after it', () => {
  // Every pair of sizes in every place where the second one is in front of the first.
  const [one, two, three] = ['watchtower', 'forge', 'hall'];
  const size = { watchtower: 1, forge: 2, hall: 3 };
  for (const a of [one, two, three]) for (const b of [one, two, three]) {
    if (a === b) continue;
    for (let x = 0; x <= LAND - size[b]; x++) for (let y = 0; y <= LAND - size[b]; y++) {
      const at = { x: 4, y: 4 };
      const beside = x >= at.x + size[a] || y >= at.y + size[a]; // in front on one side
      const covers = x + size[b] > at.x && y + size[b] > at.y; // and not behind on the other
      if (!beside || !covers) continue;
      const order = backToFront({ ...startLayout(), [a]: at, [b]: { x, y } });
      assert.ok(order.indexOf(a) < order.indexOf(b), `${b} on ${x} ${y} in front of ${a}`);
    }
  }
});

test('the picture: a place goes to the screen and back, a finger finds the block that is seen', () => {
  const layout = startLayout();
  for (const width of [280, 700]) {
    const view = viewOf(width);
    for (const [x, y] of [[0, 0], [3.5, 9.25], [12, 12]]) {
      const back = toLand(view, ...toScreen(view, x, y));
      assert.ok(Math.abs(back[0] - x) < 1e-9 && Math.abs(back[1] - y) < 1e-9);
    }
    for (const b of BUILDINGS.filter((one) => !one.wall)) { // the gate hides the roof of one wall piece
      const { x, y } = layout[b.id];
      const roof = toScreen(view, x + b.size / 2, y + b.size / 2, b.tall);
      assert.equal(buildingUnder(view, layout, ...roof), b.id);
      assert.ok(roof[1] > 0);
    }
    assert.equal(buildingUnder(view, layout, 1, 1), null);
  }
});

test('names never cover each other and stay in the picture, and the chosen one always has its name', () => {
  for (const width of [280, 340, 700]) for (const { id, name } of BUILDINGS) {
    const view = viewOf(width);
    const labels = placeLabels(view, startLayout(), id, (words) => words.length * 7);
    assert.equal(labels[0].words, name);
    labels.forEach((a, i) => {
      assert.ok(a.left >= 0 && a.left + a.w <= view.width && a.top >= 0 && a.top + a.h <= view.height);
      for (const b of labels.slice(i + 1)) assert.ok(a.left >= b.left + b.w || b.left >= a.left + a.w || a.top >= b.top + b.h || b.top >= a.top + a.h, `${a.words} and ${b.words}`);
    });
  }
});

function setup(t) {
  const { part } = fakePage(t);
  const canvas = part('kingdom-view');
  const { ctx, count } = fakeCanvas();
  ctx.measureText = (words) => ({ width: words.length * 7 });
  Object.assign(canvas, { clientWidth: 340, getContext: () => ctx });
  part('kingdom-land').scrollIntoView = () => {};
  const page = createKingdomPage();
  page.open();
  const send = (to, type, more) => {
    const event = Object.defineProperties(new Event(type, { cancelable: true }), Object.fromEntries(Object.entries(more).map(([key, value]) => [key, { value }])));
    part(to).dispatchEvent(event);
    page.update();
    return event;
  };
  const view = viewOf(340);
  const tap = (x, y, up = 0) => { const [offsetX, offsetY] = toScreen(view, x, y, up); send('kingdom-view', 'click', { offsetX, offsetY }); };
  const hover = (x, y) => { const [offsetX, offsetY] = toScreen(view, x, y); send('kingdom-view', 'pointermove', { offsetX, offsetY, pointerType: 'mouse' }); };
  const pick = (id) => send('kingdom-list', 'click', { target: { closest: () => ({ dataset: { id } }) } });
  const key = (name, more = {}) => send('kingdom-page', 'keydown', { key: name, ...more });
  const text = (id) => part(`kingdom-${id}`).textContent;
  return { part, page, count, tap, hover, pick, key, text };
}

test('a tap on a block says what it will do, and a tap on a free place moves it', (t) => {
  const { part, page, tap, text } = setup(t);
  tap(9.5, 9.5, 3);
  assert.deepEqual([text('name'), text('group')], ['Watchtower', 'Defense']);
  assert.match(text('about'), /arrows/);
  assert.equal(part('kingdom-pick-watchtower').attributes['aria-pressed'], 'true');
  part('kingdom-move').onclick();
  assert.deepEqual([part('kingdom-move').hidden, part('kingdom-moving').hidden], [true, false]);
  tap(6.5, 6.5);
  assert.match(text('say'), /Lantern Hall is here/);
  assert.deepEqual([page.layout().watchtower, part('kingdom-moving').hidden], [{ x: 9, y: 9 }, false], 'still moving');
  tap(-1, 5);
  assert.match(text('say'), /not on the land/);
  tap(11.5, 0.5);
  assert.deepEqual([page.layout().watchtower, part('kingdom-moving').hidden, text('say')], [{ x: 11, y: 0 }, true, 'Watchtower now stands on row 1, column 12.']);
  part('kingdom-back').onclick();
  assert.deepEqual(page.layout(), startLayout());
});

test('moving with the keyboard: arrows, Put here, and Escape that keeps the page open', (t) => {
  const { part, page, pick, key, text } = setup(t);
  assert.ok(!key('ArrowUp').defaultPrevented, 'not moving: the arrows scroll the page');
  pick('forge');
  assert.equal(document.activeElement, part('kingdom-name'));
  part('kingdom-move').onclick();
  assert.equal(document.activeElement, part('kingdom-put'));
  assert.ok(key('Enter', { repeat: true }).defaultPrevented);
  for (let i = 0; i < 5; i++) assert.ok(key('ArrowUp').defaultPrevented);
  assert.equal(text('say'), 'Free: row 1, column 11.');
  for (let i = 0; i < 4; i++) key('ArrowDown');
  assert.match(text('say'), /^Not free, Wall 1 is here/);
  part('kingdom-put').onclick();
  assert.deepEqual(page.layout().forge, { x: 10, y: 1 });
  assert.ok(key('Escape').defaultPrevented);
  assert.deepEqual([part('kingdom-moving').hidden, document.activeElement], [true, part('kingdom-move')]);
  assert.ok(!key('Escape').defaultPrevented, 'now it closes the page');
  part('kingdom-move').onclick();
  part('kingdom-ArrowUp').onclick();
  part('kingdom-put').onclick();
  assert.deepEqual(page.layout().forge, { x: 10, y: 0 });
});

test('the mouse shows the place first, and nothing is drawn while nothing changes', (t) => {
  const { part, page, count, hover, text } = setup(t);
  hover(1, 1);
  part('kingdom-move').onclick();
  hover(1.5, 1.5);
  assert.match(text('say'), /^Not free, Storehouse is here: row 1, column 1/);
  assert.deepEqual(page.layout(), startLayout());
  const before = count.drawn;
  for (let i = 0; i < 50; i++) page.update();
  assert.equal(count.drawn, before);
  part('kingdom-view').clientWidth = 500;
  page.update();
  assert.ok(count.drawn > before, 'another width');
  assert.equal(count.open, 0);
  page.open();
  assert.equal(part('kingdom-moving').hidden, true, 'a new visit does not start in the middle of a move');
});
