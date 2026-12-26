// Energy, the time away, and the fight that goes on without a picture.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import { join } from 'node:path';
import { afterSave, cleanEnergy, farm, spend } from '../server/away.js';
import { createPlayers } from '../server/players.js';
import { ENERGY } from '../src/data/energy.js';
import { playTime } from '../src/frame.js';
import { farmAway } from '../src/rules/away.js';
import { newGame, progressOf } from '../src/rules/combat.js';
import { freshProgress } from '../src/rules/team.js';
import { SAVE_VERSION, sanitise } from '../src/save.js';
import { awayWords, farmedLines, timeWords } from '../src/ui/energy-parts.js';
import { tempFolder } from './helpers.js';

const base = await tempFolder();
after(() => fs.rm(base, { recursive: true, force: true }));
const MINUTE = 60_000;
const strong = (stage) => { // level 60 and nothing on
  const progress = sanitise({ ...freshProgress(), stage, cleared: stage - 1 });
  for (const hero of Object.values(progress.heroes)) hero.level = 60;
  return progress;
};
const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

let count = 0;
async function setup() {
  const world = { time: Date.now(), asked: [] };
  const dir = join(base, String(count++));
  world.players = createPlayers(dir, { now: () => world.time, fair: false, farming: async (progress, minutes) => { world.asked.push(minutes); return { progress: { ...progress, gold: progress.gold + minutes }, report: { gold: minutes } }; } });
  world.id = (await world.players.create('Ann')).id;
  world.file = join(dir, world.id, 'save.json');
  let seq = 0;
  world.save = async (tab = 'tab-aaaaaa', gold = 0) => world.players.write(world.id, { version: SAVE_VERSION, tab, seq: ++seq, baseRevision: (await world.players.load(world.id)).revision, progress: { ...freshProgress(), gold } });
  world.away = async () => world.players.away(world.id, { version: SAVE_VERSION, baseRevision: (await world.players.load(world.id)).revision });
  return world;
}

test('playing earns energy up to the most, and being away earns none', async () => {
  const w = await setup();
  assert.equal((await w.players.load(w.id)).energy.count, ENERGY.start);
  await w.save();
  for (let i = 0; i < 15; i++) { w.time += MINUTE; await w.save(); }
  assert.deepEqual((await w.players.load(w.id)).energy, { count: ENERGY.start + 1, part: 0 });
  let energy = cleanEnergy({ count: ENERGY.most - 1, part: ENERGY.play - 10 });
  energy = afterSave(energy, 60_000, true);
  assert.deepEqual([energy.count, energy.part], [ENERGY.most, 0]);
  assert.equal(afterSave(cleanEnergy({ count: 1, part: 0 }), 10 * 3600_000, true).part, 300, 'a long gap counts as five minutes at most');
  assert.equal(afterSave(cleanEnergy({ count: 1, part: 0 }), 10 * 3600_000, false).part, 0);
});

test('the time away is farmed once, for as long as there is energy, and only in whole half hours', async () => {
  const w = await setup();
  await w.save();
  w.time += 75 * MINUTE;
  assert.equal((await w.players.load(w.id)).waiting, 2);
  const { report, energy, progress } = await w.away();
  assert.deepEqual([w.asked, report.minutes, report.used, energy.count, progress.gold], [[60], 60, 2, ENERGY.start - 2, 60]);
  const again = await w.players.load(w.id);
  assert.deepEqual([again.waiting, again.report.gold], [0, 60], 'if the answer got lost, the page still hears of it');
  w.time += 15 * MINUTE; // together with the 15 minutes that were left
  assert.equal((await w.players.load(w.id)).waiting, 1);
  w.time += 100 * 60 * MINUTE;
  assert.deepEqual([(await w.away()).report.used, (await w.players.load(w.id)).energy.count], [ENERGY.start - 2, 0]);
  w.time += 60 * MINUTE;
  const nothing = await w.away();
  assert.deepEqual([nothing.report, w.asked.length], [{ minutes: 60, used: 0 }, 2], 'no energy, no farming');
  await w.save();
  assert.equal((await w.players.load(w.id)).report, null, 'shown, so forgotten');
});

test('two pages at once cannot get the same time twice', async () => {
  const w = await setup();
  await w.save();
  w.time += 60 * MINUTE;
  const { revision } = await w.players.load(w.id);
  const both = await Promise.allSettled([1, 2].map(() => w.players.away(w.id, { version: SAVE_VERSION, baseRevision: revision })));
  assert.deepEqual([both.map((one) => one.status), both[1].reason.code, w.asked], [['fulfilled', 'rejected'], 'conflict', [60]]);
});

test('a page that first sends what its browser still had does not lose the time away', async () => {
  const w = await setup();
  await w.save('tab-aaaaaa');
  w.time += 60 * MINUTE;
  await w.save('tab-bbbbbb', 5);
  assert.equal((await w.players.load(w.id)).waiting, 2);
  assert.equal((await w.away()).progress.gold, 65);
});

test('a save from before has the starting energy, and nonsense is made safe', async () => {
  const w = await setup();
  const raw = JSON.parse(await fs.readFile(w.file, 'utf8'));
  delete raw.energy;
  await fs.writeFile(w.file, JSON.stringify(raw));
  assert.equal((await w.players.load(w.id)).energy.count, ENERGY.start);
  assert.deepEqual(cleanEnergy({ count: 1e9, part: -4, owed: 'x', report: 3 }), { count: ENERGY.most, part: 0, owed: 0, report: null });
  assert.equal(spend(cleanEnergy({ count: 3 }), -5000).halves, 0, 'a clock that was set back');
});

test('a strong squad moves on while away and beats bosses, but not with Repeat on', () => {
  const { progress, report } = farmAway(strong(5), 60, dice());
  assert.ok(progress.cleared > 5 && report.cleared === progress.cleared - 4, `${report.cleared} stages`);
  assert.ok(report.gold > 0 && progress.gold === report.gold);
  const stays = farmAway({ ...strong(5), repeat: true }, 60, dice());
  assert.deepEqual([stays.progress.stage, stays.progress.repeat, stays.progress.cleared], [5, true, 5]);
  assert.deepEqual(sanitise(progress), sanitise(sanitise(progress)));
});

test('a weak squad does not get past a boss that is too strong, farms before it, and keeps its settings', () => {
  const weak = sanitise({ ...freshProgress(), stage: 12, cleared: 11, auto: false });
  const { progress, report } = farmAway(weak, 30, dice());
  assert.deepEqual([progress.cleared, progress.stage, progress.repeat, progress.auto, report.cleared], [11, 12, false, false, 0]);
});

test('with a full bag the better finds stay, and nothing the player had is touched', () => {
  const old = sanitise(progressOf(newGame({ ...strong(20), repeat: true, cleared: 25 })));
  const first = farmAway(old, 480, dice()).progress;
  const mine = first.bag.slice(0, 30).map((item) => ({ ...item }));
  const { progress, report } = farmAway({ ...first, bag: mine }, 480, dice(11));
  assert.deepEqual(progress.bag.slice(0, 30).map(({ id }) => id), mine.map(({ id }) => id));
  assert.ok(report.lost > 0 && !report.ranks.rare, JSON.stringify(report));
  assert.equal(new Set(progress.bag.map(({ id }) => id)).size, progress.bag.length);
});

test('the server plays it beside itself', async () => {
  const [one, two] = await Promise.all([farm(strong(3), 30), farm(strong(3), 30)]);
  assert.ok(one.progress.gold > 0 && two.progress.gold > 0);
  await assert.rejects(farm(null, 30));
  assert.ok((await farm(strong(3), 30)).report.gold > 0, 'after an error the next one still gets its turn');
});

test('time nobody sees is played in small steps, and only the end is drawn', () => {
  const game = newGame(strong(3), dice());
  const nothing = { update() {} };
  let drawn = 0;
  let steps = 0;
  const parts = () => ({ open: 'fight', now: 0, pages: [{ update(_, __, dt) { steps++; assert.ok(dt <= 0.1); } }], hud: nothing, nav: nothing, view: { draw() { drawn++; } } });
  const events = playTime(game, 60, parts);
  assert.ok(events.length > 0 && steps >= 599);
  assert.equal(drawn, 1);
  playTime(game, 60, () => ({ ...parts(), seen: false }));
  assert.equal(drawn, 1);
});

test('the words of the card', () => {
  assert.deepEqual([30, 60, 90, 480, 3000].map(timeWords), ['30 minutes', '1 hour', '1 hour 30 minutes', '8 hours', '2 days 2 hours']);
  assert.match(awayWords({ minutes: 60, used: 0 }), /no energy/);
  assert.match(awayWords({ minutes: 600, used: 4 }), /10 hours.*enough for 2 hours.*took 4 energy/);
  assert.match(awayWords({ minutes: 60, used: 2 }), /all the time/);
  assert.deepEqual(farmedLines({ from: 11, stage: 13, cleared: 2, gold: 1234, levels: [['mage', 3, 5]], ranks: { epic: 2, legendary: 1 }, found: 9, lost: 4 }),
    [['Stage', '2-1 to 2-3'], ['Gold', '+1,234'], ['Mage', 'Level 3 to 5'], ['Legendary finds', '+1', 'legendary'], ['Epic finds', '+2', 'epic'], ['Left behind', '4 of 9, the bag was full']]);
});

test('a squad that is far too weak goes back until it can win something', () => {
  const lost = sanitise({ ...freshProgress(), stage: 9, cleared: 8 });
  const { report } = farmAway(lost, 480, dice());
  assert.ok(report.gold > 0 && report.stage >= 9, JSON.stringify(report));
});
