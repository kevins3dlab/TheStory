// Boss raids: the rules without a screen, the reward, the save, and the pages with stand-ins for the parts of the browser.
import { GEAR } from '../src/data/gear.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakePage } from './fake-page.js';
import { finish } from './kit.js';
import { familyOf, withLines } from '../src/rules/gear-lines.js';
import { seeded } from './simulate.js';
import { CRACKS, HEX, MARK } from '../src/data/effects.js';
import { BUILDINGS } from '../src/data/kingdom.js';
import { MONSTERS } from '../src/data/monsters.js';
import { HURRY, RAIDS, REWARD, RING, SHELL } from '../src/data/raids.js';
import { changeLineup, enterStage, leaveRaid, maxHp, newGame, progressOf, startRaid, step, takeEvents, tapSkill, choiceLeft, RAID_CHOICE } from '../src/rules/combat.js';
import { armorOf, crack, getsThrough, noEffects, putOnShell } from '../src/rules/effects.js';
import { hurdle, isFree, isLayout, mendLayout, move, onLand, runKingdom, startLayout, startUpgrade } from '../src/rules/kingdom.js';
import { heroStats } from '../src/rules/levels.js';
import { openWound } from '../src/rules/passives.js';
import { addPoison } from '../src/rules/poison.js';
import { freshRaids, hurryOf, rewardOf } from '../src/rules/raid.js';
import { freshProgress } from '../src/rules/team.js';
import { sanitise } from '../src/save.js';
import { createHud } from '../src/ui/hud.js';
import { createNav } from '../src/ui/nav.js';
import { createRaidPanel } from '../src/ui/raid-panel.js';
import { raidFit, tipWords } from '../src/ui/raid-words.js';

const ID = 'drownedBell';
const DT = 1 / 30;
const copy = (value) => JSON.parse(JSON.stringify(value));
const close = (a, b, why) => assert.ok(Math.abs(a - b) < 1e-6, `${why ?? ''} ${a} is not ${b}`);
const of = (events, type) => events.filter((e) => e.type === type);
const hats = (count) => Array.from({ length: count }, (_, i) => ({ id: i + 1, type: 'hat', tier: 1, rank: 'rare' }));

const hero = (level) => ({ level, exp: 0, equipped: [null, null, null, null], manual: [] });
function save({ level = 40, gate = 5, ...more } = {}) {
  const raw = { stage: 15, cleared: 20, fight: 4, began: 77.7, heroes: Object.fromEntries(['fighter', 'mage', 'archer', 'rogue', 'witch', 'berserker'].map((cls) => [cls, hero(level)])), ...more };
  raw.kingdom = { ...freshProgress().kingdom, ...more.kingdom, levels: { hall: 5, lumber: 1, quarry: 1, store: 5, bossGate: gate } };
  return sanitise(raw);
}
function run(game, seconds, each = () => {}) {
  const events = [];
  for (let t = 0; t < seconds - DT / 2; t += DT) {
    each(game);
    step(game, DT);
    events.push(...takeEvents(game));
  }
  return events;
}
// In the raid with the boss beside the squad. Nobody falls and nobody hurts it, unless the test says so.
function inRaid({ level = 1, random = () => 0.99, ...more } = {}) {
  const game = newGame(save(more), random);
  startRaid(game, ID, level);
  run(game, 1);
  const boss = game.monsters.find((m) => m.boss);
  boss.x = game.heroes[0].x + 50;
  Object.assign(boss, { atk: 0, attackIn: 1e9 });
  const quiet = (g) => { for (const h of g.heroes) Object.assign(h, { attackIn: 9, castIn: 9, strongIn: 9 }); };
  return { game, boss, quiet };
}
const toWin = (game) => { game.raid.called = 3; game.monsters.find((m) => m.boss).hp = 0; return run(game, DT); };

// ---------- in and out ----------

test('only open levels, and the stage is put aside without a change', () => {
  const game = newGame(save({ gate: 2 }), seeded(3));
  run(game, 20);
  const before = { ...progressOf(game) };
  for (const bad of [0, 3, 1.5, '1', NaN, undefined]) assert.equal(startRaid(game, ID, bad), false, String(bad));
  assert.equal(startRaid(game, 'constructor', 1), false);
  assert.ok(startRaid(game, ID, 2));
  assert.equal(startRaid(game, ID, 1), false, 'one at a time');
  const events = run(game, 12);
  assert.deepEqual(of(takeEvents(game), 'raidleft'), []);
  assert.ok(game.raid && game.monsters.some((m) => m.kind === 'drownedBell'));
  assert.equal(of(events, 'boss').length + of(events, 'drop').length + of(events, 'levelup').length, 0);
  assert.deepEqual(progressOf(game), before, 'also the chest, the gold and the EXP');
  const loaded = newGame(sanitise(copy(progressOf(game))));
  assert.deepEqual([loaded.raid, loaded.stage, loaded.fight], [null, before.stage, before.fight], 'loading during a raid goes back to the stage');
});

test('starting gives raidstart, everybody is rested, and leaving goes back without a false time', () => {
  const game = newGame(save(), seeded(3));
  run(game, 5);
  Object.assign(game.heroes[0], { hp: 0, fallen: true, reviveIn: 5, cooldowns: { shieldBump: 5 } });
  takeEvents(game);
  startRaid(game, ID, 3);
  assert.deepEqual(takeEvents(game), [{ type: 'restart' }, { type: 'raidstart', id: ID, level: 3 }]);
  assert.ok(game.heroes.every((h) => !h.fallen && h.hp === maxHp(h) && !Object.keys(h.cooldowns).length));
  run(game, 3);
  assert.ok(leaveRaid(game));
  assert.deepEqual(takeEvents(game).at(-1), { type: 'raidleft', id: ID, level: 3 });
  assert.deepEqual([game.raid, game.fight, game.clock, game.began, game.monsters.length], [null, 4, null, null, 0]);
  assert.equal(leaveRaid(game), false);
  const first = newGame(save({ fight: 0 }));
  startRaid(first, ID, 1);
  leaveRaid(first);
  assert.deepEqual([first.clock, first.began], [0, 0], 'at the first fight the clock simply starts again');
});

test('a raid in the pause after a wipe: that stage still starts again', () => {
  const game = newGame(save());
  for (const h of game.heroes) h.hp = 0;
  run(game, DT);
  assert.ok(game.wipeIn > 0);
  startRaid(game, ID, 1);
  assert.deepEqual([game.wipeIn, game.fight, game.wipes], [0, 0, 1]);
});

test('a new line-up, a stage from the map: the raid ends cleanly', () => {
  for (const [what, act] of [['lineup', (g) => changeLineup(g, ['mage', 'rogue', 'witch', 'fighter'])], ['enter', (g) => enterStage(g, 2)]]) {
    const { game } = inRaid();
    assert.ok(act(game));
    const events = takeEvents(game);
    assert.deepEqual([game.raid, of(events, 'raidleft').length, events.at(-1).type, game.fight, game.monsters.length], [null, 1, what, 0, 0]);
  }
  const { game } = inRaid();
  assert.equal(enterStage(game, 30), false);
  assert.ok(game.raid, 'a locked stage changes nothing');
});

// ---------- the bell ----------

test('it winds up, rings, hits everybody and puts on the shell', () => {
  const { game, boss, quiet } = inRaid({ lineup: ['fighter', 'mage', 'witch', 'archer'] });
  Object.assign(boss, { atk: 10, level: 0 }); // no difference of levels
  game.helpers.push({ id: 900, kind: 'toadling', owner: 'witch', x: game.heroes[0].x, dir: 1, hp: 500, maxHp: 500, atk: 0, venom: 0, left: 99, attackIn: 99, moving: false });
  const [fighter, mage] = game.heroes;
  Object.assign(fighter, { level: 9, guardFor: 99, guard: 0.5 }); // no Shield Wall yet
  fighter.hp = maxHp(fighter);
  mage.shield = { amount: 4, left: 99 };
  mage.gear.shoes = { id: 1, type: 'shoes', tier: 4, rank: 'rare' };
  boss.hexFor = 99;
  boss.ringIn = 0.01;
  const start = run(game, DT, quiet);
  assert.deepEqual(of(start, 'ringing'), [{ type: 'ringing', monster: boss.id, x: boss.x, time: RING.time }]);
  close(boss.ringing.left, RING.time);
  const events = run(game, RING.time + DT, quiet);
  assert.deepEqual([of(events, 'ring').length, of(events, 'shell').length, of(events, 'ringstop').length, boss.ringing], [1, 1, 0, null]);
  const force = 10 * RING.power * (1 - HEX.less);
  close(maxHp(fighter) - fighter.hp, force * 0.5, 'guard');
  close(maxHp(mage) - mage.hp, force * (1 - heroStats(mage).block) - 4, 'shoes and the shield of light');
  close(500 - game.helpers[0].hp, force, 'helper');
  assert.ok(boss.shell.all === SHELL.time && boss.shell.left > SHELL.time - 1);
  assert.deepEqual([game.raid.rings, game.raid.shells], [1, 1]);
  run(game, SHELL.time + DT, quiet);
  assert.equal(boss.shell, null, 'it falls off by itself');
});

test('a daze or ice stops the ringing. Anything else, or ice from before, does not', () => {
  for (const [cls, skill, stops] of [['fighter', 'shieldBump', true], ['mage', 'frostNap', true], ['archer', 'pinningShot', true], ['mage', 'sparkRing', false], ['fighter', 'wideSweep', false]]) {
    const { game, boss, quiet } = inRaid({ auto: false });
    const h = game.heroes.find((one) => one.cls === cls);
    h.equipped = [skill, null, null, null];
    boss.chilledFor = 2;
    boss.ringIn = 0.01;
    run(game, 0.2, quiet);
    assert.ok(boss.ringing, 'chilled before');
    tapSkill(game, cls, skill);
    const events = run(game, 1, (g) => { quiet(g); h.castIn = 0; });
    assert.equal(of(events, 'ringstop').length, stops ? 1 : 0, skill);
    assert.equal(boss.ringing === null, stops, skill);
    if (!stops) continue;
    assert.ok(boss.stunFor > 0 && boss.frozenFor === 0);
    assert.deepEqual([game.raid.stopped, game.raid.rings, boss.shell], [1, 0, null]);
    assert.ok(of(run(game, RING.time + RING.daze, quiet), 'ring').length === 0);
  }
});

test('the shell: cracks count more, enough of them break it, and then it lies open', () => {
  const boss = { kind: 'drownedBell', boss: true, ...noEffects() };
  const { armor } = MONSTERS.drownedBell;
  crack(boss, 2);
  putOnShell(boss);
  assert.equal(boss.cracks, 0, 'old cracks are closed');
  close(armorOf(boss), armor + SHELL.armor);
  crack(boss, 1);
  close(armorOf(boss), armor + SHELL.armor - CRACKS.each * SHELL.crackTimes);
  close(armorOf(boss, true), armor - CRACKS.each, 'under the shell');

  const { game, boss: bell, quiet } = inRaid({ auto: false, lineup: ['fighter', 'berserker', 'mage', 'archer'] });
  putOnShell(bell);
  const events = [];
  for (const [cls, skill] of [['fighter', 'shieldBump'], ['berserker', 'recklessBlow']]) {
    const h = game.heroes.find((one) => one.cls === cls);
    h.equipped = [skill, null, null, null];
    tapSkill(game, cls, skill);
    events.push(...run(game, DT * 2, (g) => { quiet(g); h.castIn = 0; }));
  }
  assert.deepEqual([of(events, 'crack').length, of(events, 'shellbreak').length, bell.shell, game.raid.broken], [2, 1, null, 1]);
  assert.ok(bell.openFor > SHELL.open - 0.2);
  close(getsThrough(bell, 100), 100 * (1 + SHELL.more) * (1 - armor + 4 * CRACKS.each));
  run(game, SHELL.open, quiet);
  assert.equal(bell.openFor, 0);
});

test('poison and bleeding go right through the shell, also what is added while it is on', () => {
  const boss = { kind: 'drownedBell', boss: true, wounds: [], ...noEffects() };
  const free = 1 - MONSTERS.drownedBell.armor;
  putOnShell(boss);
  addPoison(boss, [10]);
  close(boss.poison.doses[0].perSecond, 10 * free);
  boss.markedFor = 5;
  addPoison(boss, [10]);
  close(boss.poison.doses[0].perSecond, 10 * free * (1 + MARK.more));

  const wound = (shell) => {
    const { game, boss: bell, quiet } = inRaid({ auto: false, lineup: ['rogue', 'mage', 'fighter', 'archer'] });
    if (shell) putOnShell(bell);
    const rogue = game.heroes[0];
    rogue.equipped = ['lightsOut', null, null, null];
    tapSkill(game, 'rogue', 'lightsOut');
    const hp = bell.hp;
    run(game, DT, (g) => { quiet(g); rogue.castIn = 0; });
    return { hit: hp - bell.hp, bleeds: bell.wounds[0].perSecond };
  };
  const [bare, shelled] = [wound(false), wound(true)];
  close(bare.bleeds, shelled.bleeds);
  assert.ok(shelled.hit < bare.hit * 0.5);
  assert.equal(typeof openWound, 'function');
});

test('helpers come at 75, 50 and 25%, once each, and the boss alone decides the fight', () => {
  const { game, boss, quiet } = inRaid();
  const { at, count } = RAIDS[ID].helpers;
  const many = () => game.monsters.length - 1;
  run(game, 1, quiet);
  assert.equal(many(), 0);
  boss.hp = boss.maxHp * at[0];
  run(game, 1, quiet);
  assert.equal(many(), count[0]);
  boss.hp = boss.maxHp * 0.1;
  run(game, 1, quiet);
  assert.equal(many(), count[0] + count[1] + count[2]);
  const gold = game.gold;
  for (const m of game.monsters) if (!m.boss) m.hp = 0;
  const events = run(game, 0.1, quiet);
  assert.deepEqual([many(), game.gold, game.chest.count, of(events, 'drop').length, !!game.raid.won], [0, gold, 0, 0, false]);
  boss.hp = boss.maxHp;
  run(game, 1, quiet);
  assert.equal(many(), 0, 'not again');
});

test('it gets faster slowly, and the time to stop it stays the same', () => {
  assert.equal(hurryOf({ clock: HURRY.after }), 1);
  close(hurryOf({ clock: HURRY.after + 120 }), 1 + 2 * HURRY.perMinute);
  const { game, boss, quiet } = inRaid();
  game.raid.clock = HURRY.after + 3600;
  boss.ringIn = 0.01;
  run(game, DT, quiet);
  assert.equal(of(run(game, RING.time - 0.1, quiet), 'ring').length, 0);
  assert.equal(of(run(game, 0.2, quiet), 'ring').length, 1);
});

test('on ice it is only slower, and never frozen', () => {
  const { game, boss, quiet } = inRaid({ auto: false });
  const mage = game.heroes.find((h) => h.cls === 'mage');
  mage.equipped = ['frostNap', null, null, null];
  boss.ringIn = 1e6;
  tapSkill(game, 'mage', 'frostNap');
  run(game, 1, (g) => { quiet(g); mage.castIn = 0; });
  assert.ok(boss.chilledFor > 0);
  assert.deepEqual([boss.frozenFor, boss.stunFor], [0, 0]);
});

// ---------- the end and the reward ----------

test('a win: the full reward with an item, then back to the fight the squad was in', () => {
  const { game } = inRaid({ level: 3, random: seeded(1), kingdom: { stock: { wood: 0, stone: 0 } } });
  const { wood, stone, gold, tier } = RAIDS[ID].levels[2];
  const before = copy(progressOf(game));
  game.monsters.push({ ...game.monsters[0], id: 700, kind: 'puddlekin', boss: false });
  const events = toWin(game);
  const [won] = of(events, 'raidwin');
  assert.deepEqual([won.level, won.newBest, won.time > 0, of(events, 'defeat').length, game.monsters.length], [3, true, true, 2, 0]);
  const { item, ...reward } = won.reward;
  assert.deepEqual(reward, { full: true, oil: 5, wood, stone, gold, waits: 0, left: 0, kept: false });
  assert.ok(item.tier === tier && item.rank !== 'rare' && game.bag.at(-1) === item);
  assert.ok(GEAR[item.type].accessory && game.oil === before.oil + 5, 'always an accessory, and lamp oil');
  assert.deepEqual([game.kingdom.stock, game.gold], [{ wood, stone }, gold]);
  assert.deepEqual([game.raids[ID].wins, game.raids[ID].best], [{ 3: 1 }, { 3: won.time }]);
  const after = progressOf(game);
  for (const same of ['stage', 'fight', 'cleared', 'best', 'chest', 'heroes', 'lineup']) assert.deepEqual(after[same], before[same], same);
  const spots = game.heroes.map((h) => h.x);
  run(game, RAID_CHOICE - 1);
  assert.ok(game.raid, 'the squad waits for the player');
  assert.deepEqual(game.heroes.map((h) => h.x), spots, 'and stands still');
  const later = run(game, 1.1);
  assert.deepEqual([game.raid, game.fight, game.stage, game.wipes, game.began], [null, 4, 15, 0, null]);
  assert.equal(of(later, 'raidleft').length, 0);
});

test('a loss tells what happened, counts no wipe, and the squad goes back', () => {
  const { game, boss } = inRaid();
  game.wipes = 2;
  boss.hp = boss.maxHp / 4;
  Object.assign(game.raid, { rings: 6, stopped: 1, shells: 6, broken: 2 });
  for (const h of game.heroes) h.hp = 0;
  const events = run(game, DT);
  const { part } = of(events, 'raidlost')[0];
  assert.ok(Math.abs(part - 0.25) < 0.01);
  assert.deepEqual(of(events, 'raidlost'), [{ type: 'raidlost', id: ID, level: 1, part, rings: 6, stopped: 1, shells: 6, broken: 2 }]);
  assert.equal(of(events, 'wipe').length, 0);
  run(game, RAID_CHOICE - 1);
  assert.ok(game.raid && Math.abs(choiceLeft(game) - 1) < 0.1, 'the squad waits for the player');
  const back = run(game, 1.1);
  assert.equal(of(back, 'raidleft').length, 0, 'or the panel with Again would go away');
  assert.deepEqual([game.raid, game.wipes, game.fight], [null, 2, 4]);
  assert.ok(game.heroes.every((h) => !h.fallen));
  const again = inRaid();
  for (const h of again.game.heroes) h.hp = 0;
  run(again.game, DT);
  assert.ok(startRaid(again.game, ID, 1), 'again, without waiting for the end of the pause');
});

test('the full reward comes back after an hour of play, and a win before that gives a small part', () => {
  const { game } = inRaid();
  toWin(game);
  const mine = game.raids[ID];
  assert.equal(mine.wait, REWARD.every);
  assert.ok(startRaid(game, ID, 1));
  run(game, 1);
  game.monsters.find((m) => m.boss).atk = 0;
  run(game, 59, (g) => { for (const h of g.heroes) h.hp = maxHp(h); });
  close(mine.wait, REWARD.every - 60, 'also during a raid');
  const bag = game.bag.length;
  const [{ reward }] = of(toWin(game), 'raidwin');
  const { wood, gold } = RAIDS[ID].levels[0];
  assert.deepEqual([reward.full, reward.wood, reward.gold, reward.item, game.bag.length], [false, Math.round(wood * REWARD.small), Math.round(gold * REWARD.small), null, bag]);
  assert.ok(mine.wait > REWARD.every - 70, 'the small part does not start the hour again');
  mine.wait = 0;
  assert.ok(rewardOf(game.raids, ID, 1).full);
});

test('with a full bag the item waits, is saved, and comes when there is room', () => {
  const { game } = inRaid({ level: 2, bag: hats(80), nextItem: 81 });
  const [{ reward }] = of(toWin(game), 'raidwin');
  assert.deepEqual([reward.full, reward.kept, reward.item, game.bag.length], [true, true, null, 80]);
  const loaded = newGame(sanitise(copy(progressOf(game))), seeded(4));
  assert.equal(loaded.raids[ID].owed, 2);
  loaded.raids[ID].wait = 0;
  assert.equal(rewardOf(loaded.raids, ID, 1).full, false, 'one after the other');
  assert.equal(of(run(loaded, 1), 'raiditem').length, 0);
  loaded.bag.pop();
  const [event] = of(run(loaded, DT), 'raiditem');
  assert.deepEqual([event.level, event.item.tier, loaded.bag.length, loaded.bag.at(-1), loaded.raids[ID].owed], [2, RAIDS[ID].levels[1].tier, 80, event.item, 0]);
  assert.ok(rewardOf(loaded.raids, ID, 1).full);
});

test('every level is harder and gives more, and items fit', () => {
  const { levels, building } = RAIDS[ID];
  assert.equal(levels.length, BUILDINGS.find((b) => b.id === building).levels.length);
  for (let i = 1; i < levels.length; i++) for (const key of ['heroes', 'hp', 'atk', 'wood', 'stone', 'gold']) assert.ok(levels[i][key] > levels[i - 1][key], key);
  for (const { odds, tier } of levels) assert.ok(!('rare' in odds) && tier <= 8);
});

test('played well, three different teams win without a fall. Without any answer it is a wall', () => {
  const gear = (weapon) => Object.fromEntries([['weapon', weapon], ['gloves', 'gloves'], ['hat', 'hat'], ['shoes', 'shoes']].map(([slot, type]) => [slot, { type, tier: 5, rank: 'epic' }]));
  const weapons = { fighter: 'sword', mage: 'staff', archer: 'bow', rogue: 'dagger', witch: 'branch', berserker: 'axe' };
  const play = (bars) => {
    let id = 1;
    const heroes = Object.fromEntries(Object.keys(weapons).map((cls) => {
      const worn = gear(weapons[cls]);
      for (const slot of Object.keys(worn)) worn[slot] = withLines({ id: id++, ...worn[slot] }, familyOf(cls) ?? undefined);
      finish(cls, worn, 18, () => id++);
      return [cls, { level: 20, equipped: [...bars[cls] ?? [], null, null, null, null].slice(0, 4), manual: [], gear: worn }];
    }));
    const game = newGame(save({ heroes, lineup: Object.keys(bars) }), seeded(2));
    const stops = ['shieldBump', 'frostNap', 'pinningShot', 'roar'];
    for (const h of game.heroes) h.manual = h.equipped.filter((s) => stops.includes(s));
    startRaid(game, ID, 1);
    let falls = 0;
    for (let t = 0; t < 600; t += DT) {
      const boss = game.monsters.find((m) => m.boss);
      if (boss?.ringing && !game.heroes.some((h) => h.wanted.length)) {
        const h = game.heroes.find((one) => !one.fallen && one.manual.some((s) => !one.cooldowns[s]));
        if (h) tapSkill(game, h.cls, h.manual.find((s) => !h.cooldowns[s]));
      }
      step(game, DT);
      for (const e of takeEvents(game)) {
        if (e.type === 'fall') falls++;
        if (e.type === 'raidwin') return falls;
        if (e.type === 'raidlost') return 'lost';
      }
    }
    return 'too long';
  };
  const mage = ['warmGlow', 'frostNap', 'lanternCircle', 'sparkRing'];
  const fighter = ['shieldBump', 'standFirm', 'secondWind', 'wideSweep'];
  const rogue = ['weakSpot', 'smokeCloak', 'flurry', 'bladeSpin'];
  const archer = ['pinningShot', 'longShot', 'arrowRain'];
  const witch = ['callToadlings', 'bubblingBrew', 'boilOver', 'heavyHex'];
  assert.equal(play({ fighter, mage, archer, witch }), 0);
  assert.ok(play({ fighter, rogue, mage, archer }) <= 2, 'the starting squad wins too, but the fragile rogue may fall');
  assert.equal(play({ berserker: ['bloodFeast', 'roar', 'recklessBlow', 'wildSwing'], witch, mage, archer }), 0);
  assert.equal(play({ fighter, rogue, witch, mage }), 0);
  assert.equal(play({ fighter: ['standFirm', 'wideSweep'], berserker: ['wildSwing'], rogue: ['bladeSpin'], archer: ['longShot', 'arrowRain'] }), 'lost');
});

test('the bell hits heroes below its level harder, and those above it softer', () => {
  const lost = (level) => {
    const { game, boss, quiet } = inRaid({ lineup: ['mage', 'archer', 'rogue', 'fighter'] });
    boss.atk = 1;
    boss.ringIn = 0.01;
    const [mage] = game.heroes;
    mage.level = level;
    mage.hp = maxHp(mage);
    run(game, RING.time + 2 * DT, quiet);
    return maxHp(mage) - mage.hp;
  };
  const made = RAIDS[ID].levels[0].heroes;
  const [below, even, above] = [made - 3, made, made + 3].map(lost);
  assert.ok(below > even * 1.5 && above < even * 0.7, `${below} ${even} ${above}`);
});

// ---------- the save and the building ----------

test('raids survive saving. Odd values are repaired one by one', () => {
  const raids = { [ID]: { wait: 1234, owed: 2, best: { 1: 92.3, 4: 100 }, wins: { 1: 3, 2: 1, 4: 2 } } };
  const clean = (value, gate = 5) => save({ raids: value, gate }).raids[ID];
  assert.deepEqual(clean(raids), raids[ID]);
  assert.deepEqual(clean(raids, 2), { wait: 1234, owed: 2, best: { 1: 92.3 }, wins: { 1: 3, 2: 1 } }, 'only levels that are open');
  assert.deepEqual(clean(raids, 0), { wait: 1234, owed: 0, best: {}, wins: {} });
  for (const odd of [undefined, null, 5, [], 'x', { [ID]: 7 }, { [ID]: { wait: 'a', owed: {}, best: 3, wins: null } }]) assert.deepEqual(clean(odd), freshRaids()[ID]);
  const silly = clean({ [ID]: { wait: 1e9, owed: 99, best: { 1: -4, 2: 50, 9: 1 }, wins: { 1: 1e12, 2: -1, 3: '3', 9: 9 } } });
  assert.deepEqual(silly, { wait: REWARD.every, owed: 5, best: {}, wins: { 1: 1e6 } });
  const game = newGame(save({ raids }));
  game.bag = hats(80);
  const first = progressOf(game).raids;
  run(game, 1);
  assert.deepEqual(progressOf(game).raids, first, 'waiting does not make every autosave new');
  assert.equal(first[ID].wait, 1240, 'and loading never brings the reward closer');
});

test('a layout without a Boss Gate keeps every building, and the Boss Gate finds a free place', () => {
  const { bossGate, ...old } = move(move(startLayout(), 'forge', 12, 9), 'watchtower', 21, 21);
  assert.deepEqual(mendLayout(old), { ...old, bossGate });
  const taken = { ...old, watchtower: { x: bossGate.x, y: bossGate.y } };
  for (const gate of [undefined, null, 5, { x: 99, y: 0 }, { x: 5, y: 5 }, { x: 0.5, y: 2 }]) {
    const mended = mendLayout(gate === undefined ? taken : { ...taken, bossGate: gate });
    assert.ok(isLayout(mended));
    const { bossGate: at, ...others } = mended;
    assert.deepEqual(others, taken, JSON.stringify(gate));
    assert.ok(isFree(mended, 'bossGate', at.x, at.y));
  }
  const saved = save({ kingdom: { layout: old } });
  assert.deepEqual(saved.kingdom.layout, { ...old, bossGate });
  assert.deepEqual(mendLayout({ ...old, forge: old.hall }), startLayout(), 'anything else that is wrong still goes back');
});

test('no free place at all: the walls in the way go, and everything else stays', () => {
  const { bossGate, ...full } = startLayout();
  // Wall on every second place both ways leaves no 2 x 2 anywhere.
  const walls = [];
  for (let x = 1; x < 24; x += 2) for (let y = 1; y < 24; y += 2) if (isFree({ ...full, bossGate: { x: -24, y: -24 } }, 'wall', x, y)) walls.push([x, y]);
  const mended = mendLayout({ ...full, walls: [...full.walls, ...walls] });
  assert.ok(isLayout(mended));
  const { bossGate: _, walls: left, ...others } = mended;
  const { walls: __, cannon2: cannon, watchtower2: second, watchtower3: third, ...before } = full;
  for (const id of Object.keys(before)) assert.deepEqual(others[id], before[id], `${id} stays`);
  const allowed = [...full.walls, ...walls].filter(([x, y]) => onLand('wall', x, y));
  assert.ok(left.length < allowed.length && left.length >= allowed.length - 4, `${left.length} of ${allowed.length} walls`);
});

test('the Boss Gate is built from nothing, and its level opens as many levels of the raid', () => {
  const state = { gold: 1e6, kingdom: freshProgress().kingdom };
  Object.assign(state.kingdom.stock, { wood: 200, stone: 200 });
  assert.equal(hurdle(state, 'bossGate'), null, 'with the very first hall');
  assert.ok(startUpgrade(state, 'bossGate', 1000));
  assert.deepEqual(state.kingdom.stock, { wood: 100, stone: 100 });
  assert.deepEqual(runKingdom(state.kingdom, 0.1, 61_000), [{ type: 'built', building: 'bossGate', level: 1 }]);
  assert.deepEqual(hurdle(state, 'bossGate'), { kind: 'hall', level: 2 });
});

// ---------- the pages ----------

test('the block on the Kingdom page', (t) => {
  const { part } = fakePage(t);
  const started = [];
  const panel = createRaidPanel({ onStart: (...what) => started.push(what) });
  const game = newGame(save({ gate: 2, level: 18, raids: { [ID]: { wait: 1400, owed: 0, best: { 2: 131.4 }, wins: { 2: 3 } } } }));
  const text = (id) => part(`raid-${id}`).textContent;
  panel.show(game, 'hall', false);
  assert.equal(part('raid').hidden, true);
  panel.show(game, 'bossGate', false);
  assert.deepEqual([part('raid').hidden, text('best'), text('ready')], [false, 'Best time 2:11.4. Won 3 times.', 'Full reward in 24 min of play.']);
  assert.equal(text('squad'), 'Your squad: Fighter 18, Rogue 18, Mage 18, Archer 18.');
  assert.deepEqual([text('fit'), [...part('raid-fit').marks]], ['Far too low for this level', ['far']]);
  const fit = (...levels) => raidFit(levels.map((level) => ({ level })), ID, 2).kind;
  assert.deepEqual([fit(25, 30), fit(30, 24), fit(30, 20), fit(30, 19)], ['ok', 'low', 'low', 'far'], 'the lowest hero counts');
  assert.deepEqual([part('raid-start').disabled, part('raid-lock-2').hidden, part('raid-lock-3').hidden], [false, true, false]);
  assert.equal(part('raid-level-3').attributes['aria-label'], 'Level 3, opens with Boss Gate level 3');
  assert.equal(part('raid-ready').marks.has('look'), false, 'still waiting');
  part('raid-start').onclick();
  assert.deepEqual(started, [[ID, 2]]);
  const pick = Object.defineProperty(new Event('click'), 'target', { value: { closest: () => ({ dataset: { level: '3' } }) } });
  part('raid-levels').dispatchEvent(pick);
  panel.show(game, 'bossGate', false);
  assert.deepEqual([part('raid-start').disabled, text('for')], [true, 'Level 3 opens with Boss Gate level 3.']);
  game.raids[ID].wait = 0;
  game.bag = hats(80);
  panel.show(game, 'bossGate', false);
  assert.match(text('ready'), /ready\. But the bag is full/);
  assert.ok(part('raid-ready').marks.has('look'), 'black on yellow');
  panel.show(game, 'bossGate', true);
  assert.equal(part('raid').hidden, true, 'not while something is moved');
  game.kingdom.levels.bossGate = 0;
  panel.show(game, 'bossGate', false);
  assert.equal(part('raid').hidden, true, 'not built yet');
});

test('the Fight page: title, the way out, the result and its two buttons', (t) => {
  const { part } = fakePage(t);
  part('gauge').children = [];
  const calls = [];
  const hud = createHud({ onLeave: () => calls.push('leave'), onAgain: (...what) => calls.push(what), onBack: () => calls.push('back') });
  const nav = createNav({});
  hud.reset();
  const { game } = inRaid({ level: 2 });
  hud.update(game, [{ type: 'raidstart', id: ID, level: 2 }]);
  nav.update(game, [], 'bag');
  assert.deepEqual([part('stage').textContent, part('raid-leave').hidden, part('repeat').hidden, part('gauge').hidden, part('raid-result').hidden, part('strip-stage').textContent], ['The Drowned Bell, level 2', false, true, true, true, 'Raid, level 2']);
  assert.equal(part('news').textContent, 'The raid begins: The Drowned Bell, level 2.');
  part('raid-leave').onclick();
  assert.equal(document.activeElement, part('fight-title'));
  const lost = { type: 'raidlost', id: ID, level: 2, part: 0.401, rings: 6, stopped: 1, shells: 6, broken: 0 };
  hud.update(game, [lost], false);
  assert.deepEqual([part('raid-result').hidden, part('raid-result-how').textContent], [false, 'Lost. The bell had 41% of its HP left.']);
  assert.match(part('raid-result-more').textContent, /^It rang 6 times\. A daze or ice stops it/);
  assert.match(part('news').textContent, /^Lost\..*It rang 6 times/);
  part('raid-again').onclick();
  assert.equal(part('raid-result').hidden, true);
  hud.update(game, [{ type: 'raidwin', id: ID, level: 2, time: 131.4, newBest: true, reward: { full: true, wood: 500, stone: 500, gold: 40000, waits: 0, left: 20, item: null, kept: true } }]);
  assert.equal(part('raid-result-more').textContent, 'You got 500 wood, 500 stone and 40,000 gold. Storehouse and camps are full: 20 left behind. The bag is full: the item waits until you make room.');
  game.raid.won = true;
  for (const [endIn, words] of [[10, 'Back to the stage (10)'], [6.2, 'Back to the stage (7)'], [0.01, 'Back to the stage (1)']]) {
    game.raid.endIn = endIn;
    hud.update(game, []);
    assert.deepEqual([part('raid-back').textContent, part('raid-back').attributes['aria-label']], [words, 'Back to the stage']);
  }
  part('raid-back').onclick();
  assert.deepEqual(calls, ['leave', [ID, 2], 'back']);
  leaveRaid(game);
  part('raid-result').hidden = false;
  hud.update(game, []);
  assert.equal(part('raid-back').textContent, 'Close', 'too late to choose, but the panel can still be read');
  assert.deepEqual([part('stage').textContent, part('raid-leave').hidden, part('repeat').hidden, part('gauge').hidden], ['Stage 2-5', true, false, false]);
});

test('the one line after a loss names what was missing', () => {
  const squad = [{ level: 20 }, { level: 21 }];
  const tip = (more, heroes = squad) => tipWords({ level: 1, rings: 0, stopped: 0, shells: 0, broken: 0, ...more }, heroes, ID);
  assert.match(tip({}, [{ level: 12 }]), /around level 20/);
  assert.match(tip({ rings: 1, shells: 1 }), /^It rang once/);
  assert.match(tip({ rings: 1, stopped: 3, shells: 1 }), /shell stayed whole once/);
  assert.match(tip({ rings: 1, stopped: 3, shells: 1, broken: 1 }), /close/);
});
