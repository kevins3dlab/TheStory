import test from 'node:test';
import assert from 'node:assert/strict';
import { putInBag } from '../src/rules/gear.js';
import { withLines } from '../src/rules/gear-lines.js';
import { newGame, step, takeEvents } from '../src/rules/combat.js';
import { sanitise } from '../src/save.js';
import { createFindReveal, createFinds, lightAt, LIFE, MOST } from '../src/ui/find-reveal.js';
import { fakePage } from './fake-page.js';

const item = (rank, type = 'hat', tier = 4) => withLines({ id: 7, rank, type, tier }, 'light');
const drop = (rank, type, more) => ({ type: 'drop', item: item(rank, type), left: false, x: 300, ...more });
const TYPES = ['hat', 'shoes', 'gloves', 'sword', 'bow'];
const all = (finds) => { const list = []; for (let one = finds.next(); one; one = finds.next()) list.push(one); return list; };
const types = (list) => list.map((find) => find.item.type);

test('only Unique and Legendary, in the order they were found', () => {
  const finds = createFinds();
  finds.add([drop('rare'), drop('unique', 'shoes'), drop('epic'), { type: 'defeat' }]);
  finds.add([drop('legendary', 'gloves'), drop('unique', 'sword')]);
  const list = all(finds);
  assert.deepEqual(types(list), ['shoes', 'gloves', 'sword']);
  assert.deepEqual(list.map((find) => find.more), [0, 0, 0]);
  assert.equal(finds.next(), null);
});

test('chests and raids count too, and an item that has to wait does not', () => {
  const finds = createFinds();
  finds.add([{ type: 'chestopen', x: 90, exp: 5, item: item('unique', 'shoes') }, { type: 'raidwin', reward: { item: item('legendary', 'bow') } }]);
  finds.add([{ type: 'raidwin', reward: { item: null, kept: true } }, { type: 'raiditem', item: item('unique', 'hat') }]);
  assert.deepEqual(all(finds).map((find) => [find.item.type, find.x]), [['shoes', 90], ['bow', undefined], ['hat', undefined]]);
});

test('the newest few stay, and the last one says how many more there were', () => {
  const finds = createFinds();
  finds.add(TYPES.map((type) => drop('unique', type)));
  const list = all(finds);
  assert.equal(list.length, MOST);
  assert.deepEqual(types(list), TYPES.slice(-MOST));
  assert.deepEqual(list.map((find) => find.more), [0, 0, TYPES.length - MOST]);
  finds.add([drop('unique')]);
  assert.equal(finds.next().more, 0, 'only said once');
});

test('Unique finds never push out a Legendary', () => {
  const finds = createFinds();
  finds.add([drop('legendary', 'bow'), ...TYPES.map((type) => drop('unique', type))]);
  assert.deepEqual(types(all(finds)), ['bow', 'sword', 'bow']);
  finds.add(TYPES.map((type) => drop('legendary', type)));
  assert.deepEqual(types(all(finds)), TYPES.slice(-MOST), 'only another Legendary does');
});

test('an item that did not fit in the bag is not shown, by the real rules', () => {
  const game = newGame(sanitise({ stage: 21, cleared: 21, repeat: true })); // Legendary is found there, and without a first clear, whose item always gets a place
  game.random = () => 0.9999; // the last rank there is: Legendary
  const finds = createFinds();
  const beatBoss = () => {
    for (let i = 0; i < 40000; i++) {
      step(game, 0.05);
      for (const m of game.monsters) if (m.hp > 1) m.hp = 1;
      for (const h of game.heroes) h.hp = Math.max(h.hp, 50);
      const events = takeEvents(game);
      finds.add(events);
      const found = events.find((e) => e.type === 'drop');
      if (found) return found;
    }
    throw new Error('nothing was found');
  };
  const kept = beatBoss();
  assert.equal(kept.item.rank, 'legendary');
  assert.equal(kept.left, false);
  assert.equal(finds.next().item, kept.item);
  while (putInBag(game, item('rare')));
  assert.equal(beatBoss().left, true);
  assert.equal(finds.next(), null);
});

function open(t) {
  const { clock, part } = fakePage(t);
  Object.assign(globalThis.window, { devicePixelRatio: 1 });
  document.hidden = false;
  t.after(() => { delete document.hidden; });
  part('raid-result').hidden = true;
  part('find').clientWidth = 390;
  Object.assign(part('find').querySelector('.find-card'), { offsetWidth: 232, offsetHeight: 117 });
  const reveal = createFindReveal();
  const run = (ms, seen = true, events = []) => { for (let at = 0; at < ms; at += 50) { clock.now += 50; reveal.update(at ? [] : events, seen); } };
  const card = () => (part('find').hidden ? '' : part('find-say').textContent);
  return { clock, part, reveal, run, card };
}

test('the card: its words and lines, one after another, and then it is gone', (t) => {
  const { part, run, card } = open(t);
  run(50, true, [drop('rare')]);
  assert.equal(card(), '');
  run(50, true, [drop('unique', 'shoes'), drop('legendary', 'bow')]);
  assert.equal(card(), 'Unique find: Iron Shoes.');
  assert.equal(part('find').innerHTML.match(/<li /g).length, 3);
  assert.match(part('find').innerHTML, /gear-icon rank-unique/);
  assert.doesNotMatch(part('find').innerHTML, /style=/);
  run(LIFE.unique);
  assert.equal(card(), 'Legendary find: Iron Bow.');
  run(LIFE.legendary);
  assert.equal(card(), '');
  assert.equal(part('find').innerHTML, '');
});

test('held while another page is open, the tab is hidden or the panel after a raid is there', (t) => {
  const { part, run, card } = open(t);
  run(9000, false, TYPES.map((type) => drop('unique', type)));
  assert.equal(card(), '');
  document.hidden = true;
  run(9000);
  assert.equal(card(), '');
  document.hidden = false;
  part('raid-result').hidden = false;
  run(9000);
  assert.equal(card(), '');
  part('raid-result').hidden = true;
  run(50);
  assert.equal(card(), 'Unique find: Iron Gloves.');
  run(LIFE.unique * 2);
  assert.equal(card(), 'Unique find: Iron Bow, and 2 more.');
});

test('a card that was hardly seen comes again, one that was read does not', (t) => {
  const { run, card } = open(t);
  run(300, true, [drop('unique', 'shoes'), drop('unique', 'hat')]);
  run(100, false);
  assert.equal(card(), '');
  run(2000);
  assert.equal(card(), 'Unique find: Iron Shoes.');
  run(100, false);
  run(50);
  assert.equal(card(), 'Unique find: Iron Hat.');
});

test('a tab that slept without any frames goes on where it was', (t) => {
  const { clock, run, card } = open(t);
  run(300, true, [drop('unique', 'shoes')]);
  clock.now += 60000;
  run(500);
  assert.equal(card(), 'Unique find: Iron Shoes.');
});

test('another game starts: the card and everything that waits are forgotten', (t) => {
  const { reveal, run, card } = open(t);
  run(300, true, TYPES.map((type) => drop('legendary', type)));
  assert.notEqual(card(), '');
  reveal.reset();
  assert.equal(card(), '');
  run(500);
  assert.equal(card(), '');
});

test('the light stands where the monster fell, however far the squad has walked', () => {
  const find = { x: 5400, from: 5000 }; // 400 from the left edge when it fell
  assert.equal(lightAt(find, 5000, 760), 400);
  assert.equal(lightAt(find, 5150, 760), 250, 'it stays on its spot while the squad walks on');
  assert.equal(lightAt(find, 5900, 760), 24, 'never off the picture');
  assert.equal(lightAt(find, 0, 760), 400, 'a new stage begins at the start of the road');
  assert.equal(lightAt({ from: 5000 }, 5000, 760), 380, 'from a raid: the middle');
  const finds = createFinds();
  finds.add([drop('unique', 'hat', { x: 5400 })], 5000);
  const { more, ...first } = finds.next();
  finds.back({ ...first, more });
  assert.equal(finds.next().from, 5000);
});
