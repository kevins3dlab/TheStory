// The player's own defence: levels of towers, cannons and walls, the free edge of the land, and Test my kingdom. How strong it is: defence-balance.test.js.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BUILDINGS, EDGE, LAND, WALL } from '../src/data/kingdom.js';
import { CAMPS, OWN_LEVELS, SHOOTS, SIEGE, TOUGH } from '../src/data/siege.js';
import { newGame, progressOf } from '../src/rules/combat.js';
import { WORKING, buildWalls, freshKingdom, hurdle, isLayout, keepOnLand, mendLayout, move, moveWalls, nextOf, onLand, readyToUpgrade, runKingdom, startLayout, startUpgrade, storeHolds, worksOf } from '../src/rules/kingdom.js';
import { isBlocked } from '../src/rules/siege-path.js';
import { homeCamp, paySiege, startSiege, startTest } from '../src/rules/siege-reward.js';
import { deploy, mayDeploy, newSiege, replay, stepSiege, takeSiegeEvents } from '../src/rules/siege.js';
import { freshProgress } from '../src/rules/team.js';
import { sanitise } from '../src/save.js';
import { CANNONS, RING, TOWERS, careless, play, squadOf } from './siege-measure.js';
import { seeded } from './simulate.js';

const NOW = 1.8e12;
const copy = (value) => JSON.parse(JSON.stringify(value));
const defence = [...TOWERS, ...CANNONS, 'wall'];
const ofId = (id) => [...BUILDINGS, WALL].find((b) => b.id === id);
const all = (level) => Object.fromEntries(WORKING.map((id) => [id, level]));
const game = ({ cleared = 5, layout = startLayout(), levels = {} } = {}) => {
  const made = newGame({ ...freshProgress(), cleared, stage: cleared + 1 }, seeded(1));
  Object.assign(made.kingdom, { layout, levels: { ...made.kingdom.levels, ...levels } });
  return made;
};
const around = (x1, y1, x2, y2) => {
  const out = [];
  for (let x = x1; x <= x2; x++) for (let y = y1; y <= y2; y++) if (x === x1 || x === x2 || y === y1 || y === y2) out.push([x, y]);
  return out;
};
const runOut = (siege) => { while (!siege.over) { stepSiege(siege, 0.5); takeSiegeEvents(siege); } return siege; };
// As strong as it gets, so whatever is left standing could not be reached.
const mighty = (camp, seed = 1) => newSiege({ camp, heroes: squadOf(['fighter', 'mage', 'rogue', 'archer'], 45, 30, 'epic'), army: { militia: 28, slinger: 14, shieldbearer: 2, wallbreaker: 3, level: 5, barracks: 5, yard: 5 }, seed });

// ---------- levels ----------

test('towers, cannons and walls have five levels, and the words say what the rules do', () => {
  const words = (n) => Math.round(n).toLocaleString('en');
  for (const id of defence) {
    const { levels, kind = id, later } = ofId(id);
    assert.deepEqual([levels.length, later], [5, undefined], id);
    levels.forEach(({ does }, i) => {
      const hp = words(TOUGH[kind] * (id === 'wall' ? OWN_LEVELS.wall : OWN_LEVELS.hp)[i]);
      assert.ok(does.includes(` ${hp} HP`), `${id} ${i + 1}: ${hp} HP`);
      if (SHOOTS[kind]) assert.ok(does.includes(` ${words(SHOOTS[kind].atk * OWN_LEVELS.atk[i])} damage`), `${id} ${i + 1}`);
    });
  }
  for (const table of Object.values(OWN_LEVELS)) assert.ok(table.length === 5 && table.every((n, i) => !i || n > table[i - 1]));
});

test('the new towers and the cannon are built from nothing, and the walls get one level for all pieces', () => {
  const state = { gold: 1e9, kingdom: freshKingdom() };
  const fill = () => Object.assign(state.kingdom.stock, { wood: storeHolds(state.kingdom), stone: storeHolds(state.kingdom) });
  assert.deepEqual(defence.map((id) => state.kingdom.levels[id]), [1, 0, 0, 1, 0, 1]);
  fill();
  assert.deepEqual(defence.filter((id) => readyToUpgrade(state).includes(id)), ['watchtower2', 'watchtower3', 'cannon2']);
  assert.deepEqual(hurdle(state, 'wall'), { kind: 'hall', level: 2 });
  state.kingdom.levels.hall = 2;
  for (const id of ['watchtower3', 'wall']) {
    fill();
    const { seconds, stone } = nextOf(state.kingdom, id);
    const level = state.kingdom.levels[id];
    assert.ok(startUpgrade(state, id, NOW));
    assert.equal(state.kingdom.stock.stone, storeHolds(state.kingdom) - stone);
    assert.equal(worksOf(state.kingdom, NOW)[0].left, seconds * 1000);
    assert.deepEqual(runKingdom(state.kingdom, 0.1, NOW + seconds * 1000), [{ type: 'built', building: id, level: level + 1 }]);
  }
  assert.deepEqual([state.kingdom.levels.watchtower3, state.kingdom.levels.wall], [1, 2]);
});

// ---------- the free edge ----------

test('nothing can stand in the edge of the land', () => {
  const layout = startLayout();
  for (const b of [...BUILDINGS, WALL]) {
    const last = LAND - EDGE - b.size;
    assert.ok(onLand(b.id, EDGE, last) && !onLand(b.id, EDGE - 1, 9) && !onLand(b.id, 9, last + 1), b.id);
    assert.deepEqual([keepOnLand(b.id, -9, 99), keepOnLand(b.id, 0, 8)], [{ x: EDGE, y: last }, { x: EDGE, y: 8 }]);
  }
  assert.equal(move(layout, 'forge', 21, 9), layout);
  assert.deepEqual(buildWalls(layout, [[1, 9], [2, 9], [21, 9], [22, 9]], 99).walls.slice(-2), [[2, 9], [21, 9]]);
  const one = { ...layout, walls: [[21, 4]] };
  assert.equal(moveWalls(one, [[21, 4]], 1, 0), one);
  assert.ok(isLayout(layout) && isLayout(RING) && !isLayout({ ...layout, forge: { x: 21, y: 9 } }) && !isLayout({ ...layout, walls: [[1, 9]] }));
});

test('an old town: only what stood in the edge moves, to the closest free place, and walls there go', () => {
  const { watchtower2, watchtower3, cannon2, ...old } = startLayout();
  const mended = mendLayout({ ...old, forge: { x: 22, y: 9 }, walls: [[0, 0], [1, 7], [2, 7], [22, 5], [21, 5]] }, 60);
  assert.deepEqual(mended, { ...startLayout(), forge: { x: 20, y: 9 }, walls: [[2, 7], [21, 5]] });
  assert.deepEqual(mendLayout(copy(mended), 60), mended, 'only once');
  // The closest place is taken: the next one.
  const beside = mendLayout({ ...old, forge: { x: 22, y: 9 }, walls: [[20, 9], [21, 9]] }, 60);
  assert.ok(isLayout(beside) && beside.walls.length === 2 && Math.hypot(beside.forge.x - 22, beside.forge.y - 9) < 3);
  // The Boss Gate came later than the others, but its place counts too.
  assert.deepEqual(mendLayout({ ...old, bossGate: { x: 0, y: 20 } }, 60).bossGate, { x: 2, y: 20 });
  // Everything that still is wrong goes back to the start as before.
  assert.deepEqual(mendLayout({ ...old, forge: { x: 23, y: 9 } }, 60), startLayout(), 'half off the land');
  assert.deepEqual(mendLayout({ ...old, forge: { x: 0, y: 0 }, lodge: { x: 1, y: 1 } }, 60), startLayout(), 'on each other');
});

test('any old town keeps everything that was fine, also full of walls', () => {
  const random = seeded(5);
  const whole = (n) => Math.floor(random() * n);
  for (let round = 0; round < 60; round++) {
    const old = { walls: [] };
    const before = BUILDINGS.filter(({ since = 0 }) => since < 25);
    const taken = new Set();
    for (const { id, size } of before) for (;;) {
      const [x, y] = [whole(LAND - size + 1), whole(LAND - size + 1)];
      const cells = Array.from({ length: size * size }, (_, i) => `${x + (i % size)},${y + Math.floor(i / size)}`);
      if (cells.some((cell) => taken.has(cell))) continue;
      cells.forEach((cell) => taken.add(cell));
      old[id] = { x, y };
      break;
    }
    // Every second place, the worst there can be for a building that needs a new one.
    for (let x = round % 2; x < LAND; x += 2) for (let y = 1; y < LAND; y += 2) if (!taken.has(`${x},${y}`) && old.walls.length < 100) old.walls.push([x, y]);
    const mended = mendLayout(copy(old), 100);
    assert.ok(isLayout(mended), String(round));
    for (const { id } of before) if (onLand(id, old[id].x, old[id].y)) assert.deepEqual(mended[id], old[id], `${round}: ${id}`);
    assert.ok(mended.walls.every((at) => old.walls.some((one) => String(one) === String(at))));
    const lost = old.walls.filter(([x, y]) => onLand('wall', x, y)).length - mended.walls.length;
    assert.ok(lost <= 4 * (before.length + 3), `${lost} walls lost`);
  }
});

test('a save of version 24 loses nothing, and a tampered one is repaired', () => {
  const state = { ...freshProgress(), cleared: 9, stage: 10, gold: 777 };
  const { watchtower2, watchtower3, cannon2, ...layout } = startLayout();
  const levels = { hall: 4, lumber: 3, quarry: 3, store: 4, bossGate: 2, barracks: 3, yard: 2, camp: 4 };
  const { workers, works, ...older } = state.kingdom;
  const saved = { ...state, kingdom: { ...older, layout, levels, stock: { wood: 5000, stone: 11 }, work: { id: 'yard', until: NOW + 5000 } } };
  const now = sanitise(copy(saved), NOW, 24);
  Object.assign(now, { heroes: saved.heroes, nextItem: saved.nextItem, oil: 0 }); // the gifts of version 30, see kindle.test.js
  const { work, ...rest } = saved.kingdom;
  assert.deepEqual(now, { ...saved, kingdom: { ...rest, workers: 1, works: [work], layout: startLayout(), levels: { ...levels, watchtower: 1, watchtower2: 0, watchtower3: 0, cannon: 1, cannon2: 0, wall: 1 } } });
  assert.deepEqual(sanitise(copy(now), NOW), now);
  const odd = sanitise({ ...saved, kingdom: { ...saved.kingdom, levels: { ...levels, wall: 'x', watchtower: 0, watchtower2: -3, watchtower3: 2.7, cannon: null, cannon2: {} }, work: { id: 'wall', until: 1e300 } } }, NOW).kingdom;
  assert.deepEqual(defence.map((id) => odd.levels[id]), [1, 0, 2, 1, 0, 1]);
  assert.deepEqual(odd.works, [{ id: 'wall', until: NOW + WALL.levels[1].seconds * 1000 }]);
  const high = sanitise({ ...saved, kingdom: { ...saved.kingdom, levels: { ...levels, wall: 99 } } }, NOW).kingdom.levels;
  assert.deepEqual([high.wall, high.hall], [5, 5], 'no level above the hall, as for every building');
});

// ---------- Test my kingdom ----------

test('the kingdom as a camp: what is built, where it stands, each with its own level', () => {
  const state = game({ levels: { hall: 4, store: 3, watchtower: 2, watchtower2: 1, cannon: 3, wall: 2 } });
  const camp = homeCamp(state);
  const by = Object.fromEntries(camp.buildings.map((one) => [one.from, one]));
  assert.deepEqual([camp.id, camp.wallLevel, camp.walls.length], ['home', 2, 9]);
  assert.ok(!by.watchtower3 && !by.cannon2 && !by.bossGate, 'ruins are not there');
  assert.deepEqual(by.watchtower2, { kind: 'watchtower', ...startLayout().watchtower2, level: 1, from: 'watchtower2' });
  assert.deepEqual([by.hall.level, by.store.level, by.forge.level, by.lodge.level], [4, 3, 1, 1]);
  const siege = startTest(state);
  assert.deepEqual([siege.camp, siege.wallLevel, siege.walls[0].hp], ['home', 2, Math.round(TOUGH.wall * OWN_LEVELS.wall[1])]);
  assert.deepEqual(siege.buildings.map(({ id, from, hp, kind, level }) => [id, from, hp, level, kind]), camp.buildings.map(({ kind, level, from }, i) => [`b${i}`, from, Math.round((TOUGH[kind] ?? TOUGH.other) * OWN_LEVELS.hp[level - 1]), level, kind]));
  assert.deepEqual(CAMPS.map((one) => newSiege({ camp: one, heroes: [], army: {}, seed: 1 }).wallLevel), CAMPS.map((one) => one.buildings.find(({ kind }) => kind === 'hall').level), 'the walls of a camp are as good as its hall');
});

test('a test opens with the raids, brings the same army, and never changes the kingdom or pays', () => {
  assert.equal(startTest(game({ cleared: 4 })), null);
  const state = game({ levels: { hall: 2 } });
  state.kingdom.sieges.best = { woodcutters: 2, tollBend: 1 };
  const before = JSON.stringify(progressOf(state));
  const [siege, raid] = [startTest(state, { mage: ['warmGlow'] }), startSiege(state, CAMPS[0].id, { mage: ['warmGlow'] })];
  for (const what of ['squad', 'army', 'items', 'waiting']) assert.deepEqual(siege[what], raid[what], what);
  for (const what of ['militia', 'heroes', 'militia', 'slinger']) assert.ok(deploy(siege, what, 1, 12));
  runOut(siege);
  assert.ok(siege.falls > 0);
  assert.equal(paySiege(state, siege), null);
  assert.equal(paySiege(state, Object.assign(startTest(state), { over: { why: 'all', lanterns: 3, share: 1 } })), null);
  homeCamp(state).walls[0][0] = 99;
  homeCamp(state).levels.hp[0] = 99;
  assert.equal(JSON.stringify(progressOf(state)), before);
  assert.ok(OWN_LEVELS.hp[0] < 99);
});

test('played again from its commands a test gives the same result, also from a copy', () => {
  for (const [i, layout] of [startLayout(), RING].entries()) {
    const setup = { camp: homeCamp(game({ layout, levels: all(2) })), heroes: squadOf(['fighter', 'mage', 'witch', 'archer'], 14, 13), army: { militia: 25, slinger: 10, level: 2, barracks: 2, yard: 2 }, items: ['lantern'], seed: i };
    const siege = play({ ...setup, plan: careless(i / 8, { militia: 5, slinger: 2 }) });
    const again = replay(copy({ ...setup, log: siege.log }));
    assert.deepEqual({ ...copy(again), events: [], rest: 0 }, { ...copy(siege), events: [], rest: 0 });
    assert.ok(again.firsts.building);
  }
});

test('what fell first: the first piece of wall and the first building, with the place and the time', () => {
  const siege = mighty(homeCamp(game({ layout: RING, levels: all(1) })));
  assert.deepEqual(siege.firsts, { wall: null, building: null });
  for (const what of ['heroes', 'militia', 'militia']) assert.ok(deploy(siege, what, 1, 12));
  const fallen = [];
  while (!siege.over) {
    stepSiege(siege, SIEGE.step);
    for (const e of takeSiegeEvents(siege)) if (e.type === 'crumble') fallen.push({ id: e.id, x: e.x, y: e.y, time: siege.time });
  }
  const [wall, building] = ['w', 'b'].map((letter) => fallen.find(({ id }) => id[0] === letter));
  const { from, kind } = siege.buildings.find(({ id }) => id === building.id);
  assert.deepEqual(siege.firsts, { wall: { x: wall.x, y: wall.y, time: wall.time }, building: { ...building, kind, from } });
  assert.ok(wall.time > 0 && building.time > 0);
  const camp = play({ camp: CAMPS[0], heroes: squadOf(['fighter', 'mage'], 30, 21), army: { level: 3 }, plan: { auto: true, sends: [['heroes', 0, 0]] } });
  assert.ok(camp.firsts.building.kind && !('from' in camp.firsts.building) && camp.firsts.wall === null, 'also in a camp, which has no such id');
});

test('every tower and every cannon shoots, and a ruin does not', () => {
  const camp = homeCamp(game({ levels: { ...all(1), watchtower3: 0 } }));
  for (const from of ['watchtower', 'watchtower2', 'cannon', 'cannon2']) {
    const alone = { ...camp, walls: [], buildings: camp.buildings.filter((one) => one.from === from || one.kind === 'hall') };
    const siege = newSiege({ camp: alone, heroes: [], army: { militia: 50, level: 5, barracks: 1 }, seed: 1 });
    for (let i = 0; i < 6; i++) deploy(siege, 'militia', 12, i % 2 ? 1 : 23);
    const by = new Set();
    while (!siege.over) { stepSiege(siege, 0.5); for (const e of takeSiegeEvents(siege)) if (e.type === 'shot') by.add(siege.buildings.find(({ id }) => id === e.from)?.from); }
    assert.deepEqual([...by], [from]);
  }
  assert.ok(!camp.buildings.some(({ from }) => from === 'watchtower3'));
});

// ---------- any layout ----------

// Buildings anywhere, and walls of one sort.
function anyLayout(random, sort) {
  let layout = { ...startLayout(), walls: [] };
  const whole = (n) => Math.floor(random() * n);
  for (let i = 0; i < 300; i++) layout = move(layout, BUILDINGS[whole(BUILDINGS.length)].id, whole(LAND), whole(LAND));
  if (sort === 'close') layout = buildWalls(layout, BUILDINGS.flatMap(({ id, size }) => around(layout[id].x - 1, layout[id].y - 1, layout[id].x + size, layout[id].y + size)), 100);
  if (sort === 'ring') layout = buildWalls(layout, around(EDGE, EDGE, LAND - EDGE - 1, LAND - EDGE - 1), 100);
  if (sort === 'double') layout = buildWalls(layout, [...around(5, 5, 18, 18), ...around(6, 6, 17, 17)], 100);
  if (sort === 'wild') layout = buildWalls(layout, Array.from({ length: 200 }, () => [whole(LAND), whole(LAND)]), 100);
  return layout;
}

test('any layout: there is a place to go in on every side, everything can be reached, and nobody gets stuck', () => {
  const random = seeded(3);
  for (const sort of ['none', 'close', 'ring', 'double', 'wild']) for (let round = 0; round < 6; round++) {
    const layout = anyLayout(random, sort);
    assert.ok(isLayout(layout));
    const name = `${sort} ${round}`;
    const siege = mighty(homeCamp(game({ layout, levels: all(1) })), round);
    const places = [[1, 1], [12, 0.5], [23, 1], [23.5, 12], [23, 23], [12, 23.5], [1, 23], [0.5, 12]];
    for (const [x, y] of places) assert.ok(mayDeploy(siege, x, y), `${name}: ${x} ${y}`);
    ['heroes', 'militia', 'militia', 'slinger', 'shieldbearer', 'wallbreaker', 'slinger', 'militia'].forEach((what, i) => assert.ok(deploy(siege, what, ...places[(i + round) % 8]), `${name}: ${what}`));
    while (!siege.over) {
      stepSiege(siege, 0.5);
      takeSiegeEvents(siege);
      for (const unit of siege.units) if (!unit.down) assert.ok(!isBlocked(siege, unit.x, unit.y), `${name}: ${unit.id} stands in something`);
    }
    assert.equal(siege.over.why, 'all', `${name}: ${siege.buildings.filter((one) => !one.fallen).map((one) => one.from)} left`);
  }
});

test('a building with walls close against every side can be reached, also by those who hit from close up', () => {
  const camp = { id: 'x', buildings: [{ kind: 'hall', x: 11, y: 11, level: 1 }], walls: [...around(10, 10, 14, 14), ...around(9, 9, 15, 15)] };
  const siege = newSiege({ camp, heroes: [], army: { militia: 10, level: 5 }, seed: 1 });
  deploy(siege, 'militia', 1, 12); deploy(siege, 'militia', 12, 1);
  assert.equal(runOut(siege).over.why, 'all');
});

test('nobody goes down inside of a closed ring, or starts in a building or behind a wall', () => {
  const ring = { ...startLayout(), walls: around(3, 3, 20, 20) };
  const open = { ...ring, walls: ring.walls.slice(1).filter(([x, y]) => x !== 3 || y < 9 || y > 12) };
  const [closed, gap] = [ring, open].map((layout) => mighty(homeCamp({ kingdom: { ...freshKingdom(), layout: { ...layout, forge: { x: 14, y: 6 } } } })));
  assert.equal(mayDeploy(closed, 18, 12), false);
  assert.equal(mayDeploy(gap, 18, 12), true, 'through a gap one can walk in');
  for (const [x, y] of [[1, 12], [1, 1], [12, 1], [23, 5]]) {
    const siege = mighty(homeCamp(game({ layout: ring })));
    for (const what of ['heroes', 'militia', 'slinger']) assert.ok(deploy(siege, what, x, y));
    for (const unit of siege.units) assert.ok(!isBlocked(siege, unit.x, unit.y) && Math.min(unit.x, unit.y, LAND - unit.x, LAND - unit.y) <= 3, `${unit.id} from ${x} ${y}`);
  }
});
