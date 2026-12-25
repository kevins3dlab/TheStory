// The kingdom on the screen: placing buildings, and the page with stand-ins for the parts of the browser it needs.
// Collecting, upgrading and saving: kingdom-rules.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakePage } from './fake-page.js';
import { fakeCanvas } from './fake-canvas.js';
import { BUILDINGS, GROUPS, LAND } from '../src/data/kingdom.js';
import { WORKING, backToFront, buildingAt, collect, freshKingdom, inTheWay, isFree, keepOnLand, move, onLand, runKingdom, startLayout, startUpgrade } from '../src/rules/kingdom.js';
import { tallOf } from '../src/ui/kingdom-art.js';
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
    assert.ok(GROUPS[b.group] && b.short && b.about.length > 20, b.id);
    assert.notEqual(!!b.levels, !!b.later, `${b.id} works or comes later`);
    assert.equal(/\bwill\b/i.test(b.about), !!b.later, b.id);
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
      const roof = toScreen(view, x + b.size / 2, y + b.size / 2, tallOf(b));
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
  const game = { gold: 0, kingdom: freshKingdom() };
  const clock = { now: 1e12 };
  const page = createKingdomPage({
    now: () => clock.now,
    onLayout(layout) { game.kingdom.layout = layout; },
    onCollect: () => collect(game.kingdom),
    onUpgrade: (id) => startUpgrade(game, id, clock.now),
  });
  page.open(game);
  const send = (to, type, more) => {
    const event = Object.defineProperties(new Event(type, { cancelable: true }), Object.fromEntries(Object.entries(more).map(([key, value]) => [key, { value }])));
    part(to).dispatchEvent(event);
    page.update(game);
    return event;
  };
  const view = viewOf(340);
  const tap = (x, y, up = 0) => { const [offsetX, offsetY] = toScreen(view, x, y, up); send('kingdom-view', 'click', { offsetX, offsetY }); };
  const hover = (x, y) => { const [offsetX, offsetY] = toScreen(view, x, y); send('kingdom-view', 'pointermove', { offsetX, offsetY, pointerType: 'mouse' }); };
  const pick = (id) => send('kingdom-list', 'click', { target: { closest: () => ({ dataset: { id } }) } });
  const key = (name, more = {}) => send('kingdom-page', 'keydown', { key: name, ...more });
  const text = (id) => part(`kingdom-${id}`).textContent;
  // Time goes by: seconds of play.
  const play = (seconds) => { clock.now += seconds * 1000; page.update(game, runKingdom(game.kingdom, seconds, clock.now)); };
  return { part, page, game, clock, count, tap, hover, pick, key, text, play, layout: () => game.kingdom.layout };
}

test('a tap on a block says what it will do, and a tap on a free place moves it', (t) => {
  const { part, layout, tap, text } = setup(t);
  tap(9.5, 9.5, 2.5);
  assert.deepEqual([text('name'), text('group')], ['Watchtower', 'Defense']);
  assert.match(text('about'), /arrows/);
  assert.equal(part('kingdom-pick-watchtower').attributes['aria-pressed'], 'true');
  part('kingdom-move').onclick();
  assert.deepEqual([part('kingdom-move').hidden, part('kingdom-moving').hidden], [true, false]);
  tap(6.5, 6.5);
  assert.match(text('say'), /Lantern Hall is here/);
  assert.deepEqual([layout().watchtower, part('kingdom-moving').hidden], [{ x: 9, y: 9 }, false], 'still moving');
  tap(-1, 5);
  assert.match(text('say'), /not on the land/);
  tap(11.5, 0.5);
  assert.deepEqual([layout().watchtower, part('kingdom-moving').hidden, text('say')], [{ x: 11, y: 0 }, true, 'Watchtower now stands on row 1, column 12.']);
  part('kingdom-back').onclick();
  assert.deepEqual(layout(), startLayout());
});

test('moving with the keyboard: arrows, Put here, and Escape that keeps the page open', (t) => {
  const { part, layout, pick, key, text } = setup(t);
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
  assert.deepEqual(layout().forge, { x: 10, y: 1 });
  assert.ok(key('Escape').defaultPrevented);
  assert.deepEqual([part('kingdom-moving').hidden, document.activeElement], [true, part('kingdom-move')]);
  assert.ok(!key('Escape').defaultPrevented, 'now it closes the page');
  part('kingdom-move').onclick();
  part('kingdom-ArrowUp').onclick();
  part('kingdom-put').onclick();
  assert.deepEqual(layout().forge, { x: 10, y: 0 });
});

test('the mouse shows the place first, and nothing is drawn while nothing changes', (t) => {
  const { part, page, game, layout, count, hover, text } = setup(t);
  hover(1, 1);
  part('kingdom-move').onclick();
  hover(1.5, 1.5);
  assert.match(text('say'), /^Not free, Storehouse is here: row 1, column 1/);
  assert.deepEqual(layout(), startLayout());
  const before = count.drawn;
  for (let i = 0; i < 50; i++) page.update(game);
  assert.equal(count.drawn, before);
  part('kingdom-view').clientWidth = 500;
  page.update(game);
  assert.ok(count.drawn > before, 'another width');
  assert.equal(count.open, 0);
  page.open(game);
  assert.equal(part('kingdom-moving').hidden, true, 'a new visit does not start in the middle of a move');
});

test('the first upgrade: what is missing, collecting, the work, and the news when it is ready', (t) => {
  const { part, game, count, text, play } = setup(t);
  assert.deepEqual([text('level'), text('upgrade'), part('kingdom-upgrade').disabled, text('why')], ['Level 1 of 5', 'Upgrade to level 2', true, 'Needs 30 more wood, 30 more stone and 200 more gold.']);
  assert.match(text('next'), /^Next: Lantern Hall, level 2/);
  assert.match(part('kingdom-costs').innerHTML, /✗|&#10007;.*Wood 0\/30 \(not enough\)/);
  game.gold = 1000;
  play(200);
  assert.deepEqual([text('collect'), text('next'), text('tag-hall')], ['Collect 33 wood and 33 stone', 'Collect first, then you can upgrade: Lantern Hall.', 'Level 1, ready ▲']);
  assert.deepEqual([part('kingdom-upgrade').disabled, text('why')], [true, 'Collect first. Enough is waiting at the camps.']);
  part('kingdom-collect').onclick();
  assert.equal(text('news'), 'Came in: 33 wood and 33 stone.');
  play(0);
  assert.deepEqual([text('wood'), part('kingdom-upgrade').disabled, text('why')], ['33/200', false, '']);
  part('kingdom-upgrade').onclick();
  play(0);
  assert.equal(document.activeElement, part('kingdom-name'), 'the button cannot keep the focus');
  assert.deepEqual([game.gold, text('wood'), part('kingdom-work').hidden, part('kingdom-price').hidden, text('left')], [800, '3/200', false, true, 'Level 2 is ready in 30 s.']);
  const before = count.drawn;
  play(0);
  assert.equal(count.drawn, before);
  play(1);
  assert.ok(count.drawn > before, 'once a second while something is being built');
  part('kingdom-upgrade').onclick();
  assert.equal(game.gold, 800, 'nothing is paid twice');
  play(29);
  assert.deepEqual([text('level'), part('kingdom-work').hidden, text('news')], ['Level 2 of 5', true, 'Lantern Hall is now level 2: the other buildings can go up to level 2.']);
});

test('the reasons are exact, and a building of later has none', (t) => {
  const { part, game, pick, text, play } = setup(t);
  Object.assign(game, { gold: 1e6 });
  pick('store');
  assert.equal(text('why'), 'Needs Lantern Hall level 2.');
  game.kingdom.levels.hall = 2;
  pick('hall');
  assert.equal(text('why'), 'Needs Storehouse level 2, to hold that much.');
  Object.assign(game.kingdom.stock, { wood: 200, stone: 200 });
  play(0);
  assert.match(text('full'), /^Storehouse full of wood and stone/);
  play(60);
  part('kingdom-collect').onclick();
  assert.equal(text('news'), 'No room for 10 wood and 10 stone, which stays at the camps.');
  pick('quarry');
  part('kingdom-upgrade').onclick();
  pick('store');
  assert.equal(text('why'), 'The Stone Quarry is being upgraded: 30 s left.');
  pick('forge');
  assert.deepEqual([text('level'), part('kingdom-upgrade').hidden, part('kingdom-now').hidden, part('kingdom-price').hidden, text('why')], ['Later', true, true, true, '']);
});

test('opening the page collects by itself, and the layout is the one of the game', (t) => {
  const { page, game, text } = setup(t);
  runKingdom(game.kingdom, 60, 0);
  game.kingdom.layout = move(game.kingdom.layout, 'watchtower', 11, 11);
  page.open(game);
  assert.deepEqual([text('news'), game.kingdom.stock], ['Came in: 10 wood and 10 stone.', { wood: 10, stone: 10 }]);
  assert.deepEqual(game.kingdom.layout.watchtower, { x: 11, y: 11 });
});

test('a sign shows what can be upgraded and how long the work still takes, and the page opens on it', (t) => {
  const { part, page, game, play, text } = setup(t);
  const signs = () => WORKING.filter((id) => !part(`kingdom-sign-${id}`).hidden);
  assert.deepEqual(signs(), []);
  Object.assign(game, { gold: 1e6 });
  Object.assign(game.kingdom.stock, { wood: 200, stone: 200 });
  play(0);
  assert.deepEqual(signs(), ['hall', 'bossGate']);
  assert.equal(part('kingdom-sign-hall').textContent, '▲');
  part('kingdom-upgrade').onclick();
  play(10);
  assert.deepEqual([signs(), part('kingdom-sign-hall').textContent, part('kingdom-sign-hall').className], [['hall'], '20 s', 'busy']);
  play(20);
  Object.assign(game.kingdom.stock, { wood: 200, stone: 200 });
  page.open(game);
  assert.ok(signs().length >= 3 && !signs().includes('hall'), 'the hall now needs more than fits');
  assert.equal(part('kingdom-name').textContent, BUILDINGS.find((b) => b.id === signs()[0] || b.id === 'lumber').name);
  part('kingdom-move').onclick();
  play(0);
  assert.deepEqual(signs(), [], 'nothing hides the free places');
  assert.equal(text('say').length > 0, true);
});

test('all walls share one button, and every press shows the next one', (t) => {
  const { part, pick, text } = setup(t);
  assert.doesNotMatch(part('kingdom-list').innerHTML, /kingdom-pick-wall\d/);
  const seen = Array.from({ length: 9 }, () => { pick('walls'); return text('name'); });
  assert.deepEqual([seen[0], seen[7], seen[8]], ['Wall 1', 'Wall 8', 'Wall 1']);
  assert.deepEqual([part('kingdom-pick-walls').attributes['aria-pressed'], text('tag-walls')], ['true', '1 of 8']);
});
