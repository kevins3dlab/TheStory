// The kingdom on the screen: placing buildings, and the page with stand-ins for the parts of the browser it needs.
// Collecting, upgrading and saving: kingdom-rules.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakePage } from './fake-page.js';
import { fakeCanvas } from './fake-canvas.js';
import { BUILDINGS, GROUPS, LAND, START_WALLS, WALL } from '../src/data/kingdom.js';
import { hireWorker, WORKING, backToFront, buildWalls, buildingAt, collect, freshKingdom, hasWall, inTheWay, isFree, isLayout, keepOnLand, lineOf, mendLayout, move, moveWalls, onLand, rowOf, runKingdom, startLayout, startUpgrade, takeWalls, wallsAllowed } from '../src/rules/kingdom.js';
import { tallOf } from '../src/ui/hand/town.js';
import { createKingdomPage } from '../src/ui/kingdom-page.js';
import { CLOSEST, WORLD, farthest, heightOf, middleOf, panned, placeLabels, startHalf, thingUnder, toLand, toScreen, viewOf, zoomed } from '../src/ui/kingdom-view.js';

const town = (width, height = heightOf(width)) => viewOf(width, height, { half: startHalf(width), x: 12.2, y: 12.2 });

// Every building on the land, and no place used twice.
function assertSound(layout) {
  const used = new Map(layout.walls.map((at) => [at.join(' '), 'wall']));
  assert.equal(used.size, layout.walls.length);
  for (const at of layout.walls) assert.ok(onLand('wall', ...at));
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
  assert.equal(inTheWay(layout, 'forge', 12, 12), 'hall');
  assert.equal(move(layout, 'forge', 12, 12), layout);
  assert.ok(isFree(layout, 'hall', 11, 11), 'its own place is not in the way');
  assert.ok(!isFree(layout, 'watchtower', -1, 5) && !isFree(layout, 'watchtower', 1, 5) && isFree(layout, 'watchtower', 2, 5) && !isFree(layout, 'hall', 20, 5) && isFree(layout, 'hall', 19, 5) && !isFree(layout, 'watchtower', 2.5, 0));
  assert.deepEqual([keepOnLand('hall', 40, -3), keepOnLand('hall', 1.4, 2.6)], [{ x: 19, y: 2 }, { x: 2, y: 3 }]);
  const after = move(layout, 'watchtower', 21, 21);
  assert.deepEqual([buildingAt(after, 21, 21), buildingAt(after, 15, 15), buildingAt(layout, 15, 15), buildingAt(layout, 13, 13), buildingAt(layout, 14, 14), buildingAt(layout, 16, 16)], ['watchtower', null, 'watchtower', 'hall', null, 'wall']);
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
      const order = backToFront({ ...startLayout(), [a]: at, [b]: { x, y } }).map((one) => one.id);
      assert.ok(order.indexOf(a) < order.indexOf(b), `${b} on ${x} ${y} in front of ${a}`);
    }
  }
});

test('walls: lines, how many there are, taking away and moving a row', () => {
  const layout = startLayout();
  assert.deepEqual(START_WALLS.length, layout.walls.length);
  assert.deepEqual([1, 2, 5].map((hall) => wallsAllowed({ hall })), [60, 70, 100]);
  assert.deepEqual(lineOf([2, 3], [5, 4]), [[2, 3], [3, 3], [4, 3], [5, 3]]);
  assert.deepEqual([lineOf([2, 3], [1, 0]).length, lineOf([2, 3], [2, 3])], [4, [[2, 3]]]);
  const built = buildWalls(layout, lineOf([0, 12], [23, 12]), 60);
  assertSound(built);
  assert.ok(isLayout(built) && !hasWall(built, 12, 12) && hasWall(built, 2, 12) && !hasWall(built, 1, 12), 'the edge stays free');
  assert.equal(buildWalls(layout, lineOf([2, 2], [21, 2]), 12).walls.length, 12, 'only as many as there are');
  assert.equal(buildWalls(layout, [[16, 16], [-1, 4], [12, 12], [2.5, 1]], 60), layout, 'nothing is free there');
  assert.equal(takeWalls(layout, [[0, 0]]), layout);
  assert.equal(takeWalls(layout, [[16, 16], [16, 15]]).walls.length, 7);
  const row = rowOf(layout, 16, 12);
  assert.deepEqual([row.length, rowOf(layout, 16, 16).length, rowOf(layout, 14, 16).length], [6, 6, 4]);
  const moved = moveWalls(layout, row, 1, 0);
  assertSound(moved);
  assert.ok(hasWall(moved, 17, 11) && !hasWall(moved, 16, 16) && moved.walls.length === 9);
  assert.equal(moveWalls(layout, row, -5, 0), layout, 'into the hall');
  assert.equal(moveWalls(layout, row, 6, 0), layout, 'into the edge');
  assert.equal(inTheWay(layout, 'forge', 15, 15), 'watchtower');
  assert.equal(inTheWay(layout, 'forge', 16, 12), 'wall');
});

test('an old town moves to the middle of the bigger land, with its walls', () => {
  const small = (wall9) => {
    const { walls, ...places } = startLayout();
    const old = Object.fromEntries(Object.entries(places).map(([id, { x, y }]) => [id, { x: x - 6, y: y - 6 }]));
    walls.forEach(([x, y], i) => { old[i === 8 ? wall9 : `wall${i + 1}`] = { x: x - 6, y: y - 6 }; });
    return old;
  };
  for (const last of ['wall9', 'gate']) {
    const mended = mendLayout({ ...small(last), forge: { x: 10, y: 0 }, wall3: { x: 0, y: 11 } }, 60);
    assertSound(mended);
    assert.deepEqual([mended.forge, mended.hall, mended.walls.length, hasWall(mended, 6, 17)], [{ x: 16, y: 6 }, { x: 11, y: 11 }, 9, true], last);
    assert.deepEqual(mendLayout(mended, 60), mended, 'only once');
  }
});

test('walls from a save that cannot be right are left out, and the town stays', () => {
  const good = move(startLayout(), 'forge', 2, 2);
  const walls = [[5, 5], [5, 5], [12, 12], [-1, 0], [24, 0], [1, 5], [22, 5], [1.5, 2], ['3', 3], null, 7, [], {}, [6, 5]];
  assert.deepEqual(mendLayout({ ...good, walls }, 60), { ...good, walls: [[5, 5], [6, 5]] });
  assert.deepEqual(mendLayout({ ...good, walls: lineOf([2, 20], [21, 20]) }, 10).walls.length, 10);
  assert.deepEqual(mendLayout({ ...good, walls: [] }, 60).walls, []);
});

test('the picture: a place goes to the screen and back, a finger finds the block that is seen', () => {
  const layout = startLayout();
  for (const width of [280, 700]) {
    const view = town(width);
    for (const [x, y] of [[0, 0], [3.5, 9.25], [24, 24]]) {
      const back = toLand(view, ...toScreen(view, x, y));
      assert.ok(Math.abs(back[0] - x) < 1e-9 && Math.abs(back[1] - y) < 1e-9);
    }
    for (const b of BUILDINGS) {
      const { x, y } = layout[b.id];
      const roof = toScreen(view, x + b.size / 2, y + b.size / 2, tallOf(b));
      assert.equal(thingUnder(view, layout, ...roof).id, b.id);
    }
    assert.deepEqual(thingUnder(view, layout, ...toScreen(view, 16.5, 16.5, tallOf(WALL))), { id: 'wall', x: 16, y: 16 });
    assert.equal(thingUnder(view, layout, ...toScreen(view, 3, 3)), null);
  }
});

test('zooming keeps what is under the finger, and nobody sees the end of the world', () => {
  let seed = 11;
  const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (const [width, height] of [[280, 252], [900, 576], [540, 224]]) {
    let view = town(width, height);
    const [x, y] = toLand(view, 100, 120);
    const [px, py] = toScreen(zoomed(view, 1.2, 100, 120), x, y);
    assert.ok(Math.abs(px - 100) < 1e-6 && Math.abs(py - 120) < 1e-6);
    for (let i = 0; i < 600; i++) {
      view = random(2) ? panned(view, random(900) - 450, random(900) - 450) : zoomed(view, 0.5 + random(150) / 100, random(width), random(height));
      assert.ok(view.half >= farthest(width, height) - 1e-9 && view.half <= CLOSEST);
      assert.ok(view.middle - WORLD.side * view.half <= 1e-6 && view.middle + WORLD.side * view.half >= width - 1e-6);
      assert.ok(view.top + WORLD.top * view.half <= 1e-6 && view.top + WORLD.bottom * view.half >= height - 1e-6);
    }
    const far = viewOf(width, height, { half: 0, x: 12, y: 12 });
    for (const [a, b] of [[0, 24], [24, 0]]) { const [sx] = toScreen(far, a, b); assert.ok(sx >= -1 && sx <= width + 1, 'the whole land can be seen'); }
    const { x: mx, y: my } = middleOf(viewOf(width, height, { half: 20, x: 12, y: 13 }));
    assert.ok(Math.abs(mx - 12) < 1e-6 && Math.abs(my - 13) < 1e-6);
  }
});

test('names never cover each other and stay in the picture, and the chosen one always has its name', () => {
  for (const width of [280, 340, 700]) for (const { id, name } of BUILDINGS) {
    const view = viewOf(width, heightOf(width), { half: startHalf(width), x: startLayout()[id].x, y: startLayout()[id].y });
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
  window.innerHeight = 900;
  const page = createKingdomPage({
    now: () => clock.now,
    onLayout(layout) { game.kingdom.layout = layout; },
    onCollect: () => collect(game.kingdom),
    onUpgrade: (id) => startUpgrade(game, id, clock.now),
    onHire: () => hireWorker(game),
  });
  page.open(game);
  const send = (to, type, more) => {
    const event = Object.defineProperties(new Event(type, { cancelable: true }), Object.fromEntries(Object.entries(more).map(([key, value]) => [key, { value }])));
    part(to).dispatchEvent(event);
    page.update(game);
    return event;
  };
  // The hall is in the middle when the page opens. look.view follows what the test does to the picture.
  const view = viewOf(340, heightOf(340, 900), { half: startHalf(340), x: 12.2, y: 12.2 });
  const at = (x, y, up = 0) => { const [offsetX, offsetY] = toScreen(view, x, y, up); return { offsetX, offsetY }; };
  const finger = (type, where, pointerId = 1, more = {}) => send('kingdom-view', `pointer${type}`, { pointerId, pointerType: 'touch', button: 0, ...where, ...more });
  const tap = (x, y, up = 0) => { finger('down', at(x, y, up)); finger('up', at(x, y, up)); };
  // up: how high on the building the finger is
  const drag = (from, to, up = 0) => {
    finger('down', at(...from, up));
    for (const part of [0.3, 0.7, 1]) finger('move', at(from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part, up));
    finger('up', at(...to, up));
  };
  const hover = (x, y) => finger('move', at(x, y), 9, { pointerType: 'mouse' });
  const pick = (id) => send('kingdom-list', 'click', { target: { closest: () => ({ dataset: { id } }) } });
  const key = (name, more = {}) => send('kingdom-page', 'keydown', { key: name, ...more });
  const text = (id) => part(`kingdom-${id}`).textContent;
  // Time goes by: seconds of play.
  const play = (seconds) => { clock.now += seconds * 1000; page.update(game, runKingdom(game.kingdom, seconds, clock.now)); };
  return { part, page, game, clock, count, at, finger, tap, drag, hover, pick, key, text, play, layout: () => game.kingdom.layout };
}

test('a tap on a block says what it will do, and a tap on a free place moves it', (t) => {
  const { part, layout, tap, text } = setup(t);
  tap(15.5, 15.5, 2.5);
  assert.deepEqual([text('name'), text('group')], ['Watchtower', 'Defense']);
  assert.match(text('about'), /arrows/);
  assert.equal(part('kingdom-pick-watchtower').attributes['aria-pressed'], 'true');
  part('kingdom-move').onclick();
  assert.deepEqual([part('kingdom-move').hidden, part('kingdom-moving').hidden], [true, false]);
  tap(12.5, 12.5);
  assert.match(text('say'), /Lantern Hall is here/);
  assert.deepEqual([layout().watchtower, part('kingdom-moving').hidden], [{ x: 15, y: 15 }, false], 'still moving');
  tap(-1, 10);
  assert.match(text('say'), /not on the land/);
  tap(17.5, 6.5);
  assert.deepEqual([layout().watchtower, part('kingdom-moving').hidden, text('say')], [{ x: 17, y: 6 }, true, 'Watchtower now stands on row 7, column 18.']);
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
  assert.equal(text('say'), 'Free: row 3, column 17.');
  for (let i = 0; i < 8; i++) key('ArrowDown');
  assert.match(text('say'), /^Not free, Wall is here/);
  part('kingdom-put').onclick();
  assert.deepEqual(layout().forge, { x: 16, y: 7 });
  assert.ok(key('Escape').defaultPrevented);
  assert.deepEqual([part('kingdom-moving').hidden, document.activeElement], [true, part('kingdom-move')]);
  assert.ok(!key('Escape').defaultPrevented, 'now it closes the page');
  part('kingdom-move').onclick();
  part('kingdom-ArrowUp').onclick();
  part('kingdom-put').onclick();
  assert.deepEqual(layout().forge, { x: 16, y: 6 });
});

test('the mouse shows the place first, and nothing is drawn while nothing changes', (t) => {
  const { part, page, game, layout, count, hover, text } = setup(t);
  hover(7, 7);
  part('kingdom-move').onclick();
  hover(7.5, 7.5);
  assert.match(text('say'), /^Not free, Storehouse is here: row 7, column 7/);
  assert.deepEqual(layout(), startLayout());
  page.update(game);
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
  assert.ok(count.drawn > before, 'the scaffold grows');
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
  game.kingdom.layout = move(game.kingdom.layout, 'watchtower', 21, 21);
  page.open(game);
  assert.deepEqual([text('news'), game.kingdom.stock], ['Came in: 10 wood and 10 stone.', { wood: 10, stone: 10 }]);
  assert.deepEqual(game.kingdom.layout.watchtower, { x: 21, y: 21 });
});

test('a sign shows what can be upgraded and how long the work still takes, and the page opens on it', (t) => {
  const { part, page, game, play, text } = setup(t);
  const signs = () => WORKING.filter((id) => !part(`kingdom-sign-${id}`).hidden);
  assert.deepEqual(signs(), []);
  Object.assign(game, { gold: 1e6 });
  Object.assign(game.kingdom.stock, { wood: 200, stone: 200 });
  play(0);
  assert.deepEqual(signs(), ['hall', 'bossGate', 'watchtower2', 'watchtower3', 'cannon2']);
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

test('workers: the page says how many are free, hires one, and shows two upgrades at once', (t) => {
  const { part, page, game, play, text } = setup(t);
  assert.deepEqual([text('free'), part('kingdom-hire').hidden, text('hire-why')], ['Your worker is free.', true, 'A second worker can be hired with Lantern Hall level 3.']);
  Object.assign(game.kingdom.levels, { hall: 3, store: 3 });
  Object.assign(game.kingdom.stock, { wood: 2000, stone: 2000 });
  game.gold = 24_000;
  play(0);
  assert.deepEqual([part('kingdom-hire').hidden, part('kingdom-hire').disabled, text('hire'), text('hire-why')], [false, true, 'Hire a second worker: 25,000 gold', 'Needs 1,000 more gold.']);
  game.gold = 1e6;
  play(0);
  part('kingdom-hire').onclick();
  play(0);
  assert.match(text('news'), /^A second worker has moved in/);
  assert.deepEqual([game.kingdom.workers, game.gold, text('free'), part('kingdom-hire').hidden], [2, 975_000, '2 of 2 workers are free.', true]);
  page.open(game);
  part('kingdom-upgrade').onclick();
  play(0);
  assert.equal(text('free'), '1 of 2 workers is free.');
  page.open(game);
  part('kingdom-upgrade').onclick();
  play(0);
  assert.equal(text('free'), 'Both workers are busy.');
  assert.equal(WORKING.filter((id) => part(`kingdom-sign-${id}`).className === 'busy' && !part(`kingdom-sign-${id}`).hidden).length, 2);
});

test('with one worker free, the page only says everything is done when it is', (t) => {
  const { game, play, text } = setup(t);
  const all = (level) => { for (const id of WORKING) game.kingdom.levels[id] = level; };
  Object.assign(game.kingdom, { workers: 2, works: [{ id: 'hall', until: 1e12 + 60_000 }] });
  all(3);
  play(0);
  assert.match(text('next'), /away\. The other buildings wait for the Lantern Hall\.$/);
  all(5);
  Object.assign(game.kingdom.levels, { yard: 4 });
  game.kingdom.works = [{ id: 'yard', until: 1e12 + 60_000 }];
  play(0);
  assert.match(text('next'), /away\.$/);
  all(5);
  game.kingdom.works = [];
  play(0);
  assert.equal(text('next'), 'Every building has its highest level.');
});

test('dragging: the land goes along with the finger, and a chosen building can be dragged to its new place', (t) => {
  const { layout, tap, drag, at, finger, part, text } = setup(t);
  tap(15.5, 15.5, 2.5);
  drag([15.5, 15.5], [18.5, 13.5], 2.5);
  assert.deepEqual([layout().watchtower, text('say'), part('kingdom-moving').hidden], [{ x: 18, y: 13 }, 'Watchtower now stands on row 14, column 19.', true]);
  drag([18.5, 13.5], [12.5, 12.5], 2.5);
  assert.deepEqual([layout().watchtower, text('say')], [{ x: 18, y: 13 }, 'Lantern Hall is there, so Watchtower stays where it was.']);
  finger('down', at(18.5, 13.5, 2)); finger('move', at(17.5, 18.5)); finger('cancel', at(17.5, 18.5));
  assert.deepEqual(layout().watchtower, { x: 18, y: 13 }, 'a stopped finger moves nothing');
  part('kingdom-undo').onclick();
  assert.deepEqual([layout(), part('kingdom-undo').hidden], [startLayout(), true]);
  drag([8.5, 13], [10.5, 13]); // the Boss Gate, which was not chosen
  assert.deepEqual(layout(), startLayout(), 'only the picture moved');
  tap(15.5, 15.5, 2.5);
  assert.notEqual(text('name'), 'Watchtower', 'it is not there any more');
});

test('building walls: a line, a tap, taking away, undo, and never too many', (t) => {
  const { layout, game, part, tap, drag, finger, at, text } = setup(t);
  assert.equal(text('walls'), 'Walls: 51 left');
  part('kingdom-walls').onclick();
  assert.deepEqual([part('kingdom-moving').hidden, part('kingdom-taking').hidden, text('cancel')], [false, false, 'Done']);
  drag([12.5, 18.5], [17.5, 18.7]);
  assert.deepEqual([layout().walls.length, text('say'), text('walls')], [15, '6 pieces built, 45 left.', 'Walls: 45 left']);
  tap(14.5, 18.5);
  assert.deepEqual([layout().walls.length, text('say')], [14, '1 piece taken back, 46 left.']);
  tap(14.5, 18.5);
  assert.equal(layout().walls.length, 15);
  tap(12.5, 12.5);
  assert.match(text('say'), /Lantern Hall is here/);
  finger('down', at(12.5, 19.5)); finger('move', at(15.5, 19.5)); finger('down', at(16.5, 20.5), 2); finger('up', at(15.5, 19.5)); finger('up', at(16.5, 20.5), 2);
  assert.equal(layout().walls.length, 15, 'a second finger turns the line into a zoom');
  part('kingdom-taking').onclick();
  drag([12.5, 18.5], [17.5, 18.5]);
  assert.deepEqual([layout().walls.length, text('say')], [9, '6 pieces taken back, 51 left.']);
  part('kingdom-undo').onclick();
  assert.equal(layout().walls.length, 15);
  part('kingdom-taking').onclick();
  game.kingdom.layout = buildWalls(layout(), Array.from({ length: 200 }, (_, i) => [2 + (i % 20), 2 + Math.floor(i / 20)]), 58);
  drag([12.5, 19.5], [17.5, 19.5]);
  assert.deepEqual([layout().walls.length, text('say')], [60, '2 pieces built, 0 left.']);
  tap(12.5, 20.5);
  assert.match(text('say'), /^No pieces left/);
  part('kingdom-cancel').onclick();
  assert.deepEqual([part('kingdom-moving').hidden, part('kingdom-taking').hidden], [true, true]);
});

test('walls with the keyboard only', (t) => {
  const { layout, part, key, text } = setup(t);
  part('kingdom-walls').onclick();
  key('ArrowUp');
  assert.match(text('say'), /Lantern Hall is here/);
  for (let i = 0; i < 6; i++) key('ArrowDown');
  assert.match(text('say'), /^Free/);
  part('kingdom-put').onclick();
  assert.equal(layout().walls.length, 10);
  assert.ok(key('Escape').defaultPrevented);
  assert.equal(part('kingdom-moving').hidden, true);
});

test('a wall that is tapped: move it, its whole row, or take it away', (t) => {
  const { layout, part, tap, drag, text } = setup(t);
  tap(16.5, 13.5, 0.6);
  assert.deepEqual([text('name'), part('kingdom-row').hidden, part('kingdom-take').hidden], ['Wall', false, false]);
  part('kingdom-row').onclick();
  assert.deepEqual([text('name'), part('kingdom-row').hidden], ['Wall, a row of 6', true]);
  drag([16.5, 13.5], [17.5, 13.5]);
  assert.ok(hasWall(layout(), 17, 11) && hasWall(layout(), 17, 16) && !hasWall(layout(), 16, 13));
  assert.match(text('say'), /^The row of 6 now stands on/);
  drag([17.5, 13.5], [13.5, 13.5]);
  assert.match(text('say'), /is there, so the row stays where it was/);
  part('kingdom-take').onclick();
  assert.deepEqual([layout().walls.length, text('name'), part('kingdom-take').hidden], [3, 'Lantern Hall', true]);
});

test('a drag that is stopped moves nothing afterwards, and Escape does not close the page then', (t) => {
  const { layout, part, tap, finger, at, key, text } = setup(t);
  const begin = () => { finger('down', at(15.5, 15.5, 2.5)); finger('move', at(16.5, 17.5, 2.5)); };
  const end = () => { finger('move', at(17.5, 18.5, 2.5)); finger('up', at(17.5, 18.5, 2.5)); };
  tap(15.5, 15.5, 2.5);
  begin();
  assert.ok(key('Escape').defaultPrevented);
  assert.match(text('say'), /stays where it was/);
  end();
  assert.deepEqual(layout(), startLayout());
  tap(15.5, 15.5, 2.5);
  part('kingdom-move').onclick();
  begin();
  key('Escape');
  end();
  assert.deepEqual(layout(), startLayout());
  for (const press of ['kingdom-walls', 'kingdom-back', 'kingdom-undo', 'kingdom-move']) {
    if (press !== 'kingdom-undo') { tap(15.5, 15.5, 2.5); begin(); }
    part(press).onclick();
    end();
    assert.deepEqual(layout(), startLayout(), press);
    key('Escape');
  }
  tap(15.5, 15.5, 2.5);
  begin();
  part('kingdom-page').hidden = true;
  end();
  assert.deepEqual(layout(), startLayout(), 'the page was closed in the middle');
});

test('the wall tool: the top of a wall is that wall, and it can be chosen with keys alone', (t) => {
  const { layout, part, tap, key, text } = setup(t);
  part('kingdom-walls').onclick();
  for (const [i, up] of [0, 0.4, 0.8, 1].entries()) {
    tap(16.5, 13.5, up + 0.02);
    assert.deepEqual([layout().walls.length, text('say')], [8, '1 piece taken back, 52 left.'], `${up}`);
    part('kingdom-undo').onclick();
    assert.equal(layout().walls.length, 9, `${i}`);
  }
  key('ArrowUp');
  assert.equal(part('kingdom-this').hidden, true);
  for (let i = 0; i < 4; i++) key('ArrowDown');
  for (let i = 0; i < 2; i++) key('ArrowRight');
  assert.match(text('say'), /^A wall/);
  part('kingdom-this').onclick();
  assert.deepEqual([text('name'), part('kingdom-row').hidden, part('kingdom-this').hidden], ['Wall', false, true]);
});

test('a damaged town never breaks the game', () => {
  let deep = [];
  for (let i = 0; i < 20000; i++) deep = [deep];
  for (const x of [{ toString: 1, valueOf: 1 }, deep, 'a', null, NaN]) assert.deepEqual(mendLayout({ hall: { x, y: 5 } }, 60), startLayout());
  const { walls, ...places } = startLayout();
  for (const odd of [undefined, 7, {}]) assert.deepEqual(mendLayout({ ...places, walls: odd }, 60), { ...places, walls: [] }, 'nothing moves');
  assert.deepEqual(mendLayout(places, 60), { ...places, walls: [] });
});

test('the wall as a whole from the list, and the place where it broke in a test', (t) => {
  const { part, page, game, pick, text } = setup(t);
  pick('wall');
  assert.deepEqual([text('name'), part('kingdom-move').hidden, part('kingdom-take').hidden, part('kingdom-row').hidden], ['Wall', true, true, true]);
  assert.match(text('now'), /every piece/);
  page.mark([16, 14]);
  page.open(game);
  assert.deepEqual([text('name'), text('say'), part('kingdom-move').hidden], ['Wall', 'The wall broke here first.', false]);
  page.open(game);
  assert.doesNotMatch(text('say'), /broke/);
  game.kingdom.layout.walls = [];
  pick('wall');
  assert.equal(text('name'), 'Wall');
  page.mark([16, 14]); // it was taken away since then
  page.open(game);
  assert.doesNotMatch(text('say'), /broke/);
});
