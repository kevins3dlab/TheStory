// What the stages give: the first clear is paid once, also from old saves, away and with a full bag, some kinds come more often, and the cheat check knows it all.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judge } from '../server/guard.js';
import { CLASSES } from '../src/data/classes.js';
import { GEAR, GEAR_SLOTS, RANKS } from '../src/data/gear.js';
import { MINUTE_GOLD, OIL } from '../src/data/kindle.js';
import { MAX_STAGE } from '../src/data/monsters.js';
import { FAVOURED, STAGE_REWARDS } from '../src/data/stage-rewards.js';
import { farmAway } from '../src/rules/away.js';
import { newGame, progressOf, step, takeEvents } from '../src/rules/combat.js';
import { openChest } from '../src/rules/chest.js';
import { CHEST } from '../src/data/chest.js';
import { bestRank, canWear, oddsAt, rollAccessory, rollDrop, slotOf, tierAt } from '../src/rules/gear.js';
import { withLines } from '../src/rules/gear-lines.js';
import { collectRewards, eachClear, firstClear, firstItem, goodAt, goodsBetween, waiting } from '../src/rules/stage-rewards.js';
import { freshProgress } from '../src/rules/team.js';
import { packed, sanitise } from '../src/save.js';
import { createHud } from '../src/ui/hud.js';
import { createMapPage } from '../src/ui/map-page.js';
import { fakePage } from './fake-page.js';
import { seeded } from './simulate.js';

const STAGES = Array.from({ length: MAX_STAGE }, (_, i) => i + 1);
const ALL = Object.keys(CLASSES);
const strong = (more) => {
  const progress = sanitise({ ...freshProgress(), nextItem: 1000, ...more });
  for (const hero of Object.values(progress.heroes)) hero.level = 60;
  return progress;
};
// Plays until so many stages are won, and gives back their events and the finds.
function win(game, times = 1) {
  const clears = [], drops = [];
  for (let i = 0; i < 40000 && clears.length < times; i++) {
    step(game, 0.05);
    for (const e of takeEvents(game)) { if (e.type === 'stageclear') clears.push(e); if (e.type === 'drop') drops.push(e); }
  }
  return { clears, drops };
}

test('every stage is good for something, and the stages of one tier cover everything', () => {
  assert.equal(STAGE_REWARDS.length, MAX_STAGE);
  const places = Object.keys(GEAR_SLOTS).filter((slot) => !GEAR_SLOTS[slot].like).sort();
  for (const tier of new Set(STAGES.map(tierAt))) {
    assert.deepEqual(STAGES.filter((stage) => tierAt(stage) === tier).flatMap((stage) => STAGE_REWARDS[stage - 1].good).sort(), places, `tier ${tier}`);
  }
  for (const stage of STAGES) {
    const { gold, oil, slot, odds } = firstClear(stage), place = (stage - 1) % 10 + 1;
    assert.ok(goodAt(stage).includes(slot), `the item of stage ${stage} fits it`);
    assert.deepEqual([gold / MINUTE_GOLD[tierAt(stage) - 1], oil], place === 10 ? [30, 10] : place === 5 ? [15, 5] : [10, 3]);
    assert.deepEqual(Object.keys(odds), stage < 5 ? ['rare'] : ['rare', 'epic', 'unique', 'legendary'].slice(place === 10 ? 1 : 0, 1 + Math.ceil(stage / 10)));
    assert.ok(eachClear(stage).gold > 0 && eachClear(stage).exp > 0);
  }
  assert.deepEqual(goodAt(1), ['weapon'], 'no charms where there are none yet');
});

test('nobody has to go back for a kind of item: every four stages in a row have all of them', () => {
  for (let from = 1; from + 3 <= MAX_STAGE; from++) {
    const kinds = new Set([0, 1, 2, 3].flatMap((n) => STAGE_REWARDS[from + n - 1].good));
    assert.equal(kinds.size, Object.keys(GEAR_SLOTS).filter((slot) => !GEAR_SLOTS[slot].like).length, `from ${from}`);
  }
});

test('the best rank goes up with every area: for monsters, bosses, accessories, first clears, chests and away', () => {
  const order = Object.keys(RANKS), best = (items) => order[Math.max(...items.filter(Boolean).map(({ rank }) => order.indexOf(rank)))];
  for (const [stages, rank] of [[[4, 9, 10], 'epic'], [[11, 14, 20], 'unique'], [[21, 25, 30], 'legendary']]) for (const stage of stages) {
    const luck = seeded(stage), many = (roll, n = 3000) => best(Array.from({ length: n }, roll));
    assert.equal(bestRank(stage), rank);
    assert.equal(many(() => rollDrop(stage, false, luck), 60000), rank, `monsters of ${stage}`);
    assert.equal(many(() => rollDrop(stage, true, luck)), rank, `bosses of ${stage}`);
    if (stage >= 5) assert.equal(many(() => rollAccessory(stage, luck)), rank, `accessories of ${stage}`);
    if (stage >= 5) assert.equal(many(() => firstItem(stage, luck, ALL)), rank, `first clear of ${stage}`);
    assert.equal(many(() => openChest({ ...newGame(), random: luck, bag: [], chest: { count: CHEST.full, exp: 0, stage, called: true, here: null } }).item, 400), rank, `chests of ${stage}`);
    for (const boss of [false, true]) assert.ok(Math.abs(Object.values(oddsAt(stage, boss)).reduce((a, b) => a + b) - 100) < 1e-9, 'all the odds are still there');
  }
  assert.equal(bestRank(95), 'legendary', 'areas that come later');
  const { progress } = farmAway({ ...strong({ stage: 9, cleared: 9 }), repeat: true }, 480, seeded(1));
  assert.equal(best(progress.bag), 'epic');
});

test('better items from before stay as they are, and the cheat check takes them', () => {
  const start = strong({ stage: 5, cleared: 5, rewarded: 5, bag: [withLines({ id: 1, type: 'ring', tier: 2, rank: 'legendary' })] });
  const after = sanitise(JSON.parse(JSON.stringify(packed(start))));
  assert.equal(after.bag[0].rank, 'legendary');
  assert.equal(judge(start, after, null, T, T).problem, null);
  after.bag.push(withLines({ id: after.nextItem++, type: 'charm', tier: 2, rank: 'legendary' })); // found just before the update
  assert.equal(judge(start, after, null, T, T).problem, null);
});

test('the item of a first clear is of the kind that is shown, and somebody in the squad can wear it', () => {
  const luck = seeded(3);
  for (const squad of [['fighter', 'rogue', 'mage', 'archer'], ['witch', 'chanter', 'mage', 'monk']]) for (const stage of STAGES) for (let i = 0; i < 20; i++) {
    const item = firstItem(stage, luck, squad), { slot, tier, odds } = firstClear(stage);
    assert.deepEqual([slotOf(item), item.tier, item.rank in odds], [slot, tier, true]);
    assert.ok(squad.some((cls) => canWear(cls, item)), `${stage}: ${JSON.stringify(item)}`);
  }
});

test('the favourite kinds weigh three times as much, and there are not more finds or better ranks', () => {
  const count = (roll) => { const seen = {}; for (let i = 0; i < 30000; i++) { const item = roll(); if (item) { seen[item.type] = (seen[item.type] ?? 0) + 1; seen[item.rank] = (seen[item.rank] ?? 0) + 1; } } return seen; };
  const luck = seeded(8), boss = (stage) => count(() => rollDrop(stage, true, luck, ALL, ALL));
  const [weapons, gloves] = [boss(9), boss(10)];
  assert.ok(Math.abs(weapons.sword / weapons.gloves - FAVOURED / 2) < 0.15, `${weapons.sword} and ${weapons.gloves}`);
  assert.ok(Math.abs(gloves.gloves / gloves.hat - FAVOURED) < 0.3, `${gloves.gloves} and ${gloves.hat}`);
  for (const rank of Object.keys(RANKS)) assert.ok(Math.abs(((weapons[rank] ?? 0) - (gloves[rank] ?? 0)) / 30000) < 0.015, rank);
  const extra = count(() => rollAccessory(10, luck));
  assert.ok(Math.abs(extra.ring / extra.belt - 6) < 1 && Math.abs(extra.earrings / extra.belt - 3) < 0.6, JSON.stringify(extra));
  assert.ok(!count(() => rollDrop(9, true, luck, ['mage'], ['mage'])).sword, 'only weapons of those who are here');
});

test('a first clear pays gold, oil and the item once, and playing it again gives the usual oil only', () => {
  const game = newGame(strong({ stage: 5, cleared: 4, rewarded: 4, repeat: true }), seeded(2));
  const { clears: [first, again], drops } = win(game, 2), { gold, oil } = firstClear(5);
  assert.deepEqual([first.gold, first.oil, first.waits, again.gold, again.oil, again.waits], [gold, oil + OIL.boss, false, 0, OIL.boss, false]);
  assert.deepEqual([game.rewarded, game.cleared, game.oil], [5, 5, oil + 2 * OIL.boss]);
  assert.ok(game.gold >= gold && drops.some(({ item }) => item.type === 'charm'));
  assert.deepEqual(collectRewards(game), { gold: 0, oil: 0 });
});

test('stages 1-1 to 1-4 give a Rare piece of gear, also with a full bag', () => {
  const bag = Array.from({ length: 40 }, (_, i) => withLines({ id: i + 1, type: 'hat', tier: 1, rank: 'rare' }, 'heavy'));
  const game = newGame(strong({ bag }), seeded(5)), slots = [];
  const { clears, drops } = win(game, 4);
  for (const { item, left } of drops) if (!left) slots.push([slotOf(item), item.rank]);
  assert.deepEqual([clears.length, game.rewarded, slots], [4, 4, [['weapon', 'rare'], ['gloves', 'rare'], ['hat', 'rare'], ['shoes', 'rare']]]);
  assert.equal(sanitise(JSON.parse(JSON.stringify(packed(progressOf(game))))).bag.length, 44, 'loading keeps them');
});

test('an old save collects everything once, and until then a new first clear waits with the others', () => {
  const old = strong({ stage: 13, cleared: 12, rewarded: 12 });
  const loaded = sanitise(JSON.parse(JSON.stringify(old)), NaN, 30);
  assert.equal(loaded.rewarded, 0, 'whatever an older save says');
  const game = newGame(loaded, seeded(4));
  const { clears: [clear] } = win(game);
  assert.deepEqual([clear.gold, clear.oil, clear.waits, game.rewarded, game.cleared], [0, OIL.boss, true, 0, 13]);
  const before = [game.gold, game.oil, game.nextItem], wanted = goodsBetween(0, 13);
  assert.deepEqual(waiting(game), wanted);
  assert.deepEqual(collectRewards(game), wanted);
  assert.deepEqual([game.gold - before[0], game.oil - before[1], game.nextItem - before[2], game.rewarded], [wanted.gold, wanted.oil, 0, 13], 'no items');
  assert.deepEqual(collectRewards(game), { gold: 0, oil: 0 });
  assert.equal(win(game).clears[0].gold, firstClear(14).gold, 'from now on they pay by themselves');
  for (const [rewarded, is] of [[99, 12], [-1, 0], ['7', 0], [undefined, 0], [7.9, 7]]) assert.equal(sanitise({ ...old, rewarded }).rewarded, is, String(rewarded));
  assert.equal(sanitise(undefined).rewarded, 0);
});

test('farming away pays first clears too', () => {
  const { progress, report } = farmAway(strong({ stage: 5, cleared: 4, rewarded: 4 }), 60, seeded(6));
  assert.ok(progress.cleared > 5);
  assert.equal(progress.rewarded, progress.cleared);
  assert.ok(report.gold >= goodsBetween(4, progress.cleared).gold && report.oil >= goodsBetween(4, progress.cleared).oil);
});

const T = Date.UTC(2026, 0, 1);
const empty = { at: T, exp: 9000, gold: 0, stages: 9, finds: 0, legends: 0, wins: 9, lanterns: 9, goods: 9000, dust: 99, oil: 0 };
const paid = (progress) => { const after = structuredClone(progress); collectRewards(after); return after; };

test('the cheat check: collecting is fine also with empty budgets, and so is the first save after the update', () => {
  const server = sanitise(strong({ stage: 30, cleared: 29 }), NaN, 30);
  assert.equal(judge(server, sanitise(paid(server)), empty, T, T, 30).problem, null);
  // The page went on while the server was away: one more clear with its item, and then the button.
  const next = structuredClone(server);
  Object.assign(next, { cleared: 30, nextItem: next.nextItem + 1 });
  next.bag.push(withLines({ id: server.nextItem, type: 'necklace', tier: 8, rank: 'legendary' }));
  for (const version of [29, 30]) {
    const after = sanitise(paid(next));
    assert.equal(judge(server, after, { ...empty, oil: 1 }, T, T, version).problem, null, `from ${version}`);
  }
});

test('the cheat check: made up rewards are refused', () => {
  const before = sanitise(strong({ stage: 21, cleared: 20, rewarded: 12 }));
  const says = (change, budget = empty) => { const after = structuredClone(before); change(after); return judge(before, after, budget, T, T).problem; };
  assert.equal(says((p) => collectRewards(p)), null);
  assert.match(says((p) => { collectRewards(p); p.gold += 1e6; }), /gold/);
  assert.match(says((p) => { collectRewards(p); p.oil += 1; }), /oil/);
  assert.match(says((p) => { p.gold += goodsBetween(12, 20).gold; }), /gold/, 'taken without saying so');
  assert.match(says((p) => { p.rewarded = 5; }), /taken back/);
  assert.match(says((p) => { p.rewarded = 25; }), /nobody won/);
  const item = (type, tier) => (p) => { p.cleared = 21; p.bag.push(withLines({ id: p.nextItem++, type, tier, rank: 'legendary' })); };
  assert.equal(says(item('charm', 6)), null);
  assert.match(says(item('belt', 6)), /legends/, 'another kind than that stage gives');
  assert.match(says(item('charm', 7)), /too good/);
});

test('an honest squad that clears stage after stage is never refused', () => {
  const start = strong({ stage: 1 }), game = newGame(structuredClone(start), seeded(9));
  let before = start, budget = null, now = T;
  for (let i = 1; i <= 20 * 60 * 40; i++) {
    step(game, 0.05);
    takeEvents(game);
    if (i % 400) continue;
    now += 20_000;
    const after = sanitise(progressOf(game), now), answer = judge(before, after, budget, now - 20_000, now);
    assert.equal(answer.problem, null, `after ${i / 1200} minutes`);
    [before, budget] = [after, answer.budget];
  }
  assert.ok(game.rewarded >= 8 && game.rewarded === game.cleared, `${game.rewarded}`);
});

test('the news line says the reward, or that it waits', (t) => {
  const { part } = fakePage(t);
  part('gauge').children = [];
  const hud = createHud({ onRepeat() {} }), game = newGame();
  const says = (event) => { hud.update(game, [{ type: 'stageclear', stage: 5, time: null, ...event }]); return part('news').textContent; };
  assert.equal(says({ gold: 15000, oil: 6 }), 'Stage 1-5 cleared. First clear: +15,000 gold, +6 lamp oil.');
  assert.equal(says({ gold: 0, oil: 1, waits: true }), 'Stage 1-5 cleared. +1 lamp oil. Its reward waits on the Map.');
});

test('the map shows the rewards of every stage, and the button collects once and stays where it is', (t) => {
  const { part } = fakePage(t);
  const game = newGame(strong({ stage: 6, cleared: 5, rewarded: 0 }));
  let paidTimes = 0;
  const page = createMapPage({ onEnter() {}, onCollect: () => { paidTimes++; return collectRewards(game); } });
  page.open(game);
  const press = (action, value) => {
    const event = new Event('click');
    Object.defineProperties(event, { detail: { value: 0 }, target: { value: { closest: () => ({ dataset: { do: action, value: String(value) } }) } } });
    part('map-page').dispatchEvent(event);
  };
  const sum = goodsBetween(0, 5);
  assert.deepEqual([part('map-unpaid').hidden, part('map-collect').textContent, part('map-unpaid-words').textContent], [false, 'Collect rewards', `${sum.gold.toLocaleString('en')} gold and ${sum.oil} lamp oil for stages you cleared before.`]);
  assert.match(part('map-first').innerHTML, /Not yet.*Ring.*Rare or Epic/s);
  press('choose', 5);
  assert.match(part('map-first').innerHTML, /Gold and oil ready/);
  press('collect');
  press('collect');
  assert.deepEqual([paidTimes, part('map-unpaid').hidden, part('map-collect').attributes['aria-disabled'], part('map-collect').disabled], [1, false, 'true', false], 'it keeps its place and the focus');
  assert.match(part('map-first').innerHTML, /Collected.*15,000 gold.*5 lamp oil/s);
  press('choose', 10);
  assert.match(part('map-first').innerHTML, /Ring<\/strong> <small>Epic<\/small>/);
  assert.match(part('map-again').innerHTML, /78%.*50%.*22%.*50%.*Unique<\/th><td colspan="2">from 2-1 on.*from 3-1 on/s);
  press('area', 3);
  press('choose', 10);
  assert.match(part('map-first').innerHTML, /Not yet.*Necklace.*Epic or better.*54,000,000 gold/s, 'also when it is locked');
  assert.match(part('map-again').innerHTML, /Hats.*Capes.*Tier 8, Dawn.*78%.*50%/s);
  assert.doesNotMatch(part('map-first').innerHTML + part('map-again').innerHTML, /style=/);
  page.open(game);
  assert.equal(part('map-unpaid').hidden, true);
});
