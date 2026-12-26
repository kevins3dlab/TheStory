// Lanterns on gear and accessories: prices, the two at once, what comes back, twelve places, and what the cheat check says.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACCESSORIES, GEAR, GEAR_SLOTS } from '../src/data/gear.js';
import { LANTERNS, MINUTES, MINUTE_GOLD, OIL } from '../src/data/kindle.js';
import { heroStats } from '../src/rules/levels.js';
import { newGame, progressOf, step, takeEvents } from '../src/rules/combat.js';
import { betterFor, bonusOf, canWear, compare, dismantle, helpsToKindle, isUnwanted, noGear, putInBag, rollAccessory, rollDrop, rollPrize, weakerItems, wear, wearBest } from '../src/rules/gear.js';
import { packItem, unpackItem, valueOf, withLines } from '../src/rules/gear-lines.js';
import { costBetween, kindle, kindlePrice, lightBack, litOf } from '../src/rules/kindle.js';
import { canPay, itemOf } from '../src/rules/reroll.js';
import { freshProgress } from '../src/rules/team.js';
import { cleanItem, packed, sanitise } from '../src/save.js';
import { judge } from '../server/guard.js';
import { kindleNeed } from '../src/ui/kindle-panel.js';
import { nameOf } from '../src/ui/gear-parts.js';

const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let next = 1;
const make = (type, tier = 3, rank = 'rare', more = {}) => ({ ...withLines({ id: next++, type, tier, rank }, 'heavy'), ...more });
const rich = (...bag) => newGame({ ...freshProgress(), gold: 1e12, oil: 1e6, bag, nextItem: 1e5 }, dice());

test('it never fails, costs what the page says, lights two about one time in ten, and stops at ten', () => {
  let two = 0, all = 0;
  for (let i = 0; i < 3000; i++) {
    const item = make('hat', 1 + (i % 8));
    const game = rich(item);
    while (litOf(itemOf(game, item.id)) < LANTERNS.most) {
      const now = itemOf(game, item.id), price = kindlePrice(now), before = [game.gold, game.oil];
      const lit = kindle(game, item.id);
      assert.ok(lit === 1 || lit === 2);
      assert.deepEqual([before[0] - game.gold, before[1] - game.oil], [price.gold, price.oil]);
      if (litOf(now) < LANTERNS.most - 1) { all++; two += lit === 2 ? 1 : 0; }
    }
    assert.equal(kindle(game, item.id), 0, 'all are lit');
    const cost = costBetween(item, 0, LANTERNS.most);
    assert.deepEqual([1e12 - game.gold, 1e6 - game.oil], [cost.gold, cost.oil], 'the cheat check comes to the same sum');
  }
  assert.ok(Math.abs(two / all - LANTERNS.two) < 0.01, String(two / all));
  assert.deepEqual([MINUTES.length, OIL.next.length, MINUTE_GOLD.length], [10, 10, 8]);
});

test('without the gold or the oil nothing happens', () => {
  const item = make('hat', 1, 'rare', { lit: 5 });
  for (const [gold, oil] of [[0, 100], [1e9, 2]]) {
    const game = Object.assign(rich(item), { gold, oil });
    assert.equal(kindle(game, item.id), 0);
    assert.deepEqual([game.gold, game.oil, litOf(itemOf(game, item.id))], [gold, oil, 5]);
  }
  assert.equal(kindle(rich(), 99), 0);
});

test('ten lanterns make the own number 40% stronger and leave the lines alone, and shoes stop at their limit', () => {
  const plain = make('sword', 4, 'epic'), full = { ...plain, lit: 10 };
  assert.ok(Math.abs(bonusOf(full) / bonusOf(plain) - 1.4) < 1e-9);
  assert.equal(valueOf(full, full.lines[0]), valueOf(plain, plain.lines[0]));
  assert.equal(nameOf(full), 'Epic Iron Sword +10');
  assert.deepEqual([helpsToKindle(make('shoes', 8, 'legendary')), helpsToKindle(make('shoes', 3))], [false, true]);
  assert.match(kindleNeed(rich(), make('shoes', 8, 'legendary')).html, /at its limit/);
});

test('lanterns stay on their item: a new find starts dark, and half comes back from dismantling', () => {
  const old = make('sword', 2, 'rare', { lit: 7 }), fresh = make('sword', 3);
  const game = rich(old, fresh);
  wear(game, 'fighter', old.id);
  wear(game, 'fighter', fresh.id);
  assert.deepEqual([litOf(itemOf(game, fresh.id)), litOf(itemOf(game, old.id))], [0, 7]);
  assert.ok(!weakerItems(game).some(({ id }) => id === old.id), 'never thrown away with the others');
  const paid = costBetween(old, 0, 7), back = lightBack([old]), before = game.oil;
  assert.deepEqual(back, { gold: Math.floor(paid.gold / 2), oil: Math.floor(paid.oil / 2) });
  assert.equal(dismantle(game, [old.id]).oil, back.oil);
  assert.equal(game.oil, before + back.oil);
});

test('lanterns and oil survive the save, odd numbers do not, and an older save gets a gift', () => {
  const item = make('ring', 3, 'epic', { lit: 6 });
  assert.deepEqual(unpackItem(packItem(item)), item);
  const signed = { ...item, turns: [3, 0, 3], sig: '0123456789abcdef' };
  assert.deepEqual(unpackItem(packItem(signed)), signed);
  const game = rich(item);
  assert.deepEqual(sanitise(JSON.parse(JSON.stringify(packed(progressOf(game))))), sanitise(progressOf(game)));
  for (const [lit, is] of [[99, 10], [-3, 0], ['5', 0], [2.7, 2], [null, 0]]) assert.equal(litOf(cleanItem({ ...item, lit })), is, String(lit));
  assert.deepEqual([sanitise({}, NaN, 29).oil, sanitise({}).oil], [OIL.gift, 0]);
});

test('twelve places: two different rings, and wear best fills both with the best two', () => {
  assert.equal(Object.keys(GEAR_SLOTS).length, 12);
  const rings = [make('ring', 1), make('ring', 5), make('ring', 3), make('ring', 6)];
  const game = rich(...rings);
  assert.deepEqual(betterFor(game, 'mage').map(({ id }) => id).sort(), [rings[1].id, rings[3].id].sort());
  assert.equal(wearBest(game, 'mage'), 2);
  const { gear } = game.heroes.find(({ cls }) => cls === 'mage');
  assert.deepEqual([gear.ring.id, gear.ring2.id].sort(), [rings[1].id, rings[3].id].sort());
  assert.equal(wearBest(game, 'mage'), 0);
  const better = make('ring', 7);
  putInBag(game, better);
  wear(game, 'mage', game.bag.at(-1).id);
  assert.deepEqual([gear.ring, gear.ring2].map(({ tier }) => tier).sort(), [6, 7], 'the weaker one made room');
  assert.equal(new Set([gear.ring.id, gear.ring2.id]).size, 2);
  // The filter keeps two of the same ring for one hero, but not a third.
  const wants = rich();
  wants.filter = { upTo: 'epic', keep: true };
  const same = () => { const { id, ...ring } = make('ring', 2); return { ...ring, lines: [{ id: 'atk', roll: 1 }], glow: [] }; };
  for (const is of [false, false, true]) { const ring = same(); assert.equal(isUnwanted(wants, ring), is); if (!is) putInBag(wants, ring); }
});

test('accessories: from stage bosses and boss raids only, everybody can wear them, and their lines are weaker', () => {
  const luck = dice(5);
  assert.equal(rollAccessory(ACCESSORIES.from - 1, luck, undefined, undefined, true), null);
  for (let i = 0; i < 50; i++) assert.ok(rollAccessory(ACCESSORIES.from, luck, undefined, undefined, true), 'always with a first clear');
  const seen = {};
  for (let i = 0; i < 20000; i++) { const item = rollAccessory(12, luck); if (item) seen[item.type] = (seen[item.type] ?? 0) + 1; }
  assert.equal(Object.keys(seen).length, 7);
  assert.ok(Math.abs(Object.values(seen).reduce((a, b) => a + b) / 20000 - ACCESSORIES.chance) < 0.015);
  assert.ok(Math.abs(seen.ring / seen.belt - 2) < 0.25);
  assert.ok(GEAR[rollPrize(3, { epic: 1 }, luck).type].accessory);
  assert.ok(!('family' in rollPrize(3, { epic: 1 }, luck)));
  const line = { id: 'atk', roll: 1 };
  assert.equal(valueOf(make('ring', 3), line), valueOf(make('hat', 3), line) * ACCESSORIES.lines);
  const full = Object.fromEntries(Object.keys(GEAR_SLOTS).filter((slot) => GEAR_SLOTS[slot].each < 0.06 && !['gloves', 'shoes'].includes(slot)).map((slot) => [slot, { ...make(slot === 'face' ? 'mask' : slot === 'ring2' ? 'ring' : slot, 4), lines: [], glow: [] }]));
  const [bare, dressed] = [noGear(), { ...noGear(), ...full }].map((gear) => heroStats({ cls: 'rogue', level: 20, gear }));
  assert.ok(dressed.atk > bare.atk && dressed.maxHp > bare.maxHp && dressed.attackEvery < bare.attackEvery);
});

test('somebody new starts in Common gear without lines, which never drops and cannot be rerolled', () => {
  const start = sanitise(undefined);
  for (const [cls, { gear }] of Object.entries(start.heroes)) {
    const worn = Object.values(gear).filter(Boolean);
    assert.deepEqual(worn.map(({ rank, tier, lines, glow }) => [rank, tier, lines.length, glow.length]), Array(4).fill(['common', 1, 0, 0]), cls);
    assert.ok(worn.every((item) => canWear(cls, item)));
  }
  assert.deepEqual(sanitise(JSON.parse(JSON.stringify(packed(start)))), start);
  assert.equal(judge(sanitise(undefined), start, null, 0, 1000).problem, null);
  const luck = dice(3), item = start.heroes.mage.gear.hat;
  for (let i = 0; i < 5000; i++) assert.notEqual(rollDrop(1, i % 2 === 0, luck)?.rank, 'common');
  assert.equal(canPay({ gold: 1e9, dust: 1e9 }, item, 'glow'), 0);
  assert.ok(compare(start.heroes.mage, make('hat', 1)) > 0, 'the first Rare find is better');
});

test('from before accessories: whoever got far has some, and nobody else', () => {
  const at = (cleared, version) => Object.values(sanitise({ ...freshProgress(), cleared, stage: cleared + 1 }, NaN, version).heroes.mage.gear).filter(Boolean).map(({ type }) => type);
  assert.deepEqual([at(3, 29), at(8, 29), at(14, 29).length, at(25, 29).length, at(25, 30)], [[], ['ring'], 3, 5, []]);
});

test('clearing a stage gives lamp oil, and the cheat check wants every lantern paid', () => {
  const start = sanitise({ ...freshProgress(), stage: 6, cleared: 6, repeat: true, gold: 5e6, oil: 50, bag: [make('sword', 2), make('hat', 2, 'rare', { lit: 4 })], nextItem: 1e5 });
  for (const hero of Object.values(start.heroes)) hero.level = 40;
  const T = Date.UTC(2026, 0, 1), game = newGame(structuredClone(start), dice());
  let won = 0;
  for (let i = 0; i < 6000; i++) { step(game, 0.1); won += takeEvents(game).filter(({ type }) => type === 'stageclear').length; }
  assert.ok(won > 2);
  assert.equal(game.oil, 50 + won);
  const [sword, hat] = start.bag.map(({ id }) => id);
  while (kindle(game, sword)) if (litOf(itemOf(game, sword)) > 6) break;
  dismantle(game, [hat]);
  const judged = (change = () => {}, budget = null) => { const p = structuredClone(progressOf(game)); change(p); return judge(start, sanitise(p), budget, T, T + 600_000).problem; };
  assert.equal(judged(), null);
  const spent = { at: T + 600_000, exp: 900, gold: 0, stages: 9, finds: 99, legends: 9, wins: 9, lanterns: 9, goods: 9000, dust: 99, oil: 0 };
  assert.match(judged((p) => { p.oil += 2000; }), /oil/);
  const free = (p) => { Object.assign(p, structuredClone(start)); p.bag[0].lit = 10; };
  assert.match(judged(free, spent), /oil.*gold/);
  assert.match(judged((p) => { Object.assign(p, structuredClone(start)); delete p.bag[1].lit; }), /lantern went out/);
});

test('the first clear of a stage gives one accessory, also with a full bag, and only once', () => {
  const start = sanitise({ ...freshProgress(), stage: 5, cleared: 4, fight: 9, repeat: true, nextItem: 1e4 });
  for (const hero of Object.values(start.heroes)) hero.level = 40;
  for (let id = 1; id <= 40; id++) start.bag.push(make('hat', 1, 'rare', { id }));
  const game = newGame(start, dice(2)), gifts = [];
  for (let i = 0; i < 6000 && game.cleared < 5; i++) {
    step(game, 0.1);
    for (const event of takeEvents(game)) if (event.type === 'drop' && GEAR[event.item.type].accessory) gifts.push(event.left);
  }
  assert.deepEqual([game.cleared, gifts, game.bag.length], [5, [false], 41]);
  assert.equal(sanitise(JSON.parse(JSON.stringify(progressOf(game)))).bag.length, 41, 'loading keeps it');
  assert.equal(putInBag(game, make('hat', 1)), null, 'but nothing else fits');
});

test('the first save after the update passes the cheat check, also with finds from while the server was away', () => {
  const old = JSON.parse(JSON.stringify({ ...freshProgress(), stage: 25, cleared: 24, gold: 1000, nextItem: 100 })), T = Date.UTC(2026, 0, 1);
  for (const hero of Object.values(old.heroes)) hero.level = 30;
  const server = sanitise(structuredClone(old), NaN, 29);
  for (const finds of [0, 1, 3, 30]) {
    const mine = structuredClone(old);
    for (let i = 0; i < finds; i++) mine.bag.push(make('hat', 5, 'rare', { id: mine.nextItem++ }));
    const after = sanitise(mine, NaN, 29);
    assert.equal(judge(server, after, null, T, T + 180_000, 29).problem, null, `${finds} finds`);
    after.cleared = 30;
    assert.match(judge(server, after, null, T, T + 1000, 29).problem, /stages/);
  }
});
