// The hunter: joining, Burr the badger, the scent, traps, the push, ice for two heroes, and the words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakePage } from './fake-page.js';
import { CLASSES } from '../src/data/classes.js';
import { CHILL, FREEZE } from '../src/data/effects.js';
import { HELPERS, MOST_HELPERS } from '../src/data/helpers.js';
import { MONSTERS } from '../src/data/monsters.js';
import { PASSIVES } from '../src/data/passives.js';
import { SKILLS } from '../src/data/skills.js';
import { changeGear, changeLineup, enterStage, maxHp, newGame, progressOf, restartStage, spawnFight, startRaid, step, takeEvents, tapSkill } from '../src/rules/combat.js';
import { fadeEffects, freeze, noEffects } from '../src/rules/effects.js';
import { noGear, rollDrop, wear } from '../src/rules/gear.js';
import { expNeeded, heroStats } from '../src/rules/levels.js';
import { freshHero, skillsOf, unlockSkills } from '../src/rules/team.js';
import { SAVE_VERSION, sanitise } from '../src/save.js';
import { TABS } from '../src/ui/hero-page.js';
import { createHeroesPage } from '../src/ui/heroes-page.js';
import { seeded } from './simulate.js';

const DT = 1 / 60;
const BURR = HELPERS.badger;
const pack = PASSIVES.huntingTogether;
const of = (events, type) => events.filter((e) => e.type === type);
const copy = (value) => JSON.parse(JSON.stringify(value));
const close = (a, b, what = '') => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${what} ${a} is not ${b}`);
const run = (game, seconds, each = () => {}) => {
  const seen = [];
  for (let t = 0; t < seconds - DT / 2; t += DT) { step(game, DT); seen.push(...takeEvents(game)); each(); }
  return seen;
};
const heroes = (levels) => Object.fromEntries(Object.entries(levels).map(([cls, level]) => {
  const hero = Object.assign(freshHero(cls), { level });
  unlockSkills(hero, 1);
  return [cls, hero];
}));
const everybody = (level) => heroes(Object.fromEntries(Object.keys(CLASSES).map((cls) => [cls, level])));
const burrOf = (game) => game.helpers.find((h) => h.kind === 'badger');
// The hunter only does what a test asks for, in front of harmless monsters of these kinds that stand still. Burr stands there and does not bite.
// friends: the others stand there too, and do nothing.
function alone({ equipped = [], kinds = ['mossling'], at = [100, 130, 160], level = 40, hp = 1e9, friends = false, lineup = ['hunter', 'mage', 'archer', 'fighter'] } = {}) {
  const progress = sanitise({ stage: 16, cleared: 20, lineup, heroes: everybody(level) });
  progress.heroes.hunter.equipped = [...equipped, null, null, null, null].slice(0, 4);
  const game = newGame(progress, () => 0.99);
  const hero = game.heroes.find((h) => h.cls === 'hunter');
  const others = game.heroes.filter((h) => h !== hero);
  Object.assign(hero, { attackIn: 1e9, strongIn: 1e9 });
  for (const h of others) Object.assign(h, friends ? { attackIn: 1e9, strongIn: 1e9, castIn: 1e9 } : { fallen: true, hp: 0, reviveIn: 1e9 });
  spawnFight(game);
  game.waves = [];
  game.monsters = kinds.map((kind, i) => ({ ...game.monsters[0], ...noEffects(), id: 500 + i, kind, boss: !!MONSTERS[kind].boss, touch: MONSTERS[kind].boss ? 50 : 24, x: hero.x + at[i], hp, maxHp: hp, atk: 0, stunFor: 1e9 }));
  const burr = burrOf(game);
  burr.attackIn = 1e9;
  takeEvents(game);
  return { game, hero, others, burr, monsters: game.monsters };
}
// The skills on the bar go off once, and then the hunter only stands there.
function cast(game, hero, seconds = 1) {
  Object.assign(hero, { cooldowns: {}, castIn: 0 });
  const events = run(game, DT);
  hero.castIn = 1e9;
  return [...events, ...run(game, seconds)];
}
// One normal bolt.
function shoot(game, hero, seconds = 0.6) {
  hero.attackIn = 0;
  const events = run(game, DT);
  hero.attackIn = 1e9;
  return [...events, ...run(game, seconds)];
}

// ---------- joining ----------

test('clearing 1-10 brings the hunter once: one level under the weakest, in Rare gear of that area, with a crossbow', () => {
  const game = newGame(sanitise({ stage: 10, cleared: 9, fight: 9, heroes: heroes({ fighter: 18, mage: 16, archer: 17, rogue: 17, witch: 15 }) }), seeded(1));
  const win = () => {
    spawnFight(game);
    game.waves = [];
    game.monsters.length = 1;
    game.monsters[0].hp = 0;
    step(game, DT);
    return of(takeEvents(game), 'join').map((e) => e.hero);
  };
  assert.deepEqual(win(), ['hunter']);
  const hunter = game.bench.find((h) => h.cls === 'hunter');
  assert.deepEqual([hunter.level, hunter.equipped], [15, ['frostTrap', 'powderFlask', 'getThemBurr', null]]);
  assert.deepEqual(Object.values(hunter.gear).filter(Boolean).map((i) => [i.type, i.tier, i.rank]), ['crossbow', 'gloves', 'hat', 'shoes'].map((type) => [type, 3, 'rare']));
  enterStage(game, 10);
  game.fight = 9;
  assert.deepEqual(win(), []);
  assert.deepEqual(Object.keys(CLASSES).slice(-5), ['witch', 'hunter', 'berserker', 'monk', 'chanter'], 'in every list in the order they join');
});

test('an old save past 1-10 gets the hunter right away, once. Before 1-10 the hunter is taken out, and the gear goes to the bag', () => {
  assert.equal(SAVE_VERSION, 30, 'an older page would throw the hunter away');
  const old = { stage: 12, cleared: 11, lineup: ['rogue', 'mage', 'archer'], heroes: heroes({ fighter: 15, mage: 14, archer: 16, rogue: 13, witch: 13 }) };
  const game = newGame(sanitise(copy(old)));
  assert.deepEqual(takeEvents(game), [{ type: 'join', hero: 'hunter' }]);
  assert.deepEqual(takeEvents(newGame(sanitise(copy(progressOf(game))))), []);
  const all = heroes({ fighter: 9, mage: 8, archer: 7, hunter: 30 });
  all.hunter.gear = { ...noGear(), weapon: { id: 5, type: 'crossbow', tier: 8, rank: 'rare' } };
  const clean = sanitise({ stage: 10, cleared: 9, lineup: ['hunter', 'mage', 'archer', 'fighter'], heroes: all });
  assert.deepEqual([clean.heroes.hunter, clean.lineup, clean.bag.map((i) => i.type)], [undefined, ['fighter', 'rogue', 'mage', 'archer'], ['crossbow']]);
});

test('crossbows only drop once the hunter is here', () => {
  const drops = (joined) => { const luck = seeded(4); return Array.from({ length: 3000 }, () => rollDrop(9, true, luck, joined).type).filter((type) => type === 'crossbow').length; };
  const before = ['fighter', 'mage', 'archer', 'rogue', 'witch'];
  assert.equal(drops(before), 0);
  assert.ok(drops([...before, 'hunter']) > 3000 * 0.06);
});

// ---------- Burr ----------

test('Burr is there from the start of every stage, line-up, raid and after a clear, without news, and only with the hunter in the squad', () => {
  const { game, hero } = alone();
  const one = (what) => {
    assert.deepEqual(game.helpers.map((h) => [h.kind, h.owner, h.stays, h.left > 1e9, h.hp === h.maxHp]), [['badger', 'hunter', true, true, true]], what);
    assert.equal(of(takeEvents(game), 'call').length, 0, what);
  };
  one('start');
  restartStage(game);
  one('restart');
  enterStage(game, 3);
  one('another stage');
  changeLineup(game, ['mage', 'hunter', 'archer', 'fighter']);
  one('line-up');
  game.kingdom.levels.bossGate = 1;
  assert.ok(startRaid(game, 'drownedBell', 1));
  one('raid');
  for (const gone of [false, true]) {
    enterStage(game, 3);
    spawnFight(game);
    Object.assign(game, { fight: 9, waves: [], traps: [{ id: 1, x: 0, left: 5, radius: 9, step: 1 }] });
    game.monsters.length = 1;
    game.monsters[0].hp = 0;
    if (gone) game.helpers = [];
    else burrOf(game).hp = 3;
    step(game, DT);
    one(`cleared stage, ${gone ? 'fallen' : 'hurt'} before`);
    assert.deepEqual(game.traps, []);
  }
  close(burrOf(game).maxHp, Math.round(heroStats(hero).maxHp * BURR.hp));
  changeLineup(game, ['mage', 'fighter', 'archer', 'rogue']);
  assert.deepEqual(game.helpers, []);
  assert.ok(!('helpers' in progressOf(game)), 'not saved');
});

test('Burr runs along, bites with a part of the attack, and its time never runs out', () => {
  const { game, hero, burr, monsters: [monster] } = alone();
  burr.attackIn = 0;
  const events = run(game, 30);
  const bites = of(events, 'helperattack');
  assert.ok(bites.length >= 20 && bites.every((e) => e.kind === 'badger' && e.monster === monster.id));
  assert.equal(of(events, 'damage')[0].amount, Math.round(heroStats(hero).atk * BURR.atk));
  assert.deepEqual([burrOf(game), of(events, 'helpergone')], [burr, []]);
});

test('Burr does not count towards the three helpers of the witch and is never sent away for them', () => {
  const { game, others, burr } = alone({ lineup: ['hunter', 'witch', 'mage', 'archer'], friends: true, at: [60] });
  const witch = others.find((h) => h.cls === 'witch');
  witch.equipped = ['callToadlings', null, null, null];
  for (let i = 0; i < 3; i++) {
    Object.assign(witch, { cooldowns: {}, castIn: 0 });
    run(game, 0.1);
  }
  assert.equal(game.helpers.filter((h) => h.kind === 'toadling').length, MOST_HELPERS);
  assert.ok(game.helpers.includes(burr));
});

test('a fallen Burr comes back after 10 seconds of the hunter standing, with full HP', () => {
  const { game, hero, burr } = alone({ friends: true });
  burr.hp = 0;
  assert.deepEqual(of(run(game, DT), 'helpergone'), [{ type: 'helpergone', helper: burr.id, kind: 'badger', x: burr.x, why: 'fell' }]);
  Object.assign(hero, { fallen: true, hp: 0, reviveIn: 1e9 });
  assert.equal(of(run(game, BURR.back + 2), 'call').length, 0, 'not while the hunter is down');
  Object.assign(hero, { fallen: false, hp: 50 });
  assert.equal(of(run(game, BURR.back - 0.1), 'call').length, 0);
  const calls = of(run(game, 0.2), 'call');
  const back = burrOf(game);
  assert.deepEqual(calls, [{ type: 'call', hero: 'hunter', helper: back.id, kind: 'badger', x: hero.x, back: true }]);
  assert.ok(back.id !== burr.id && back.hp === back.maxHp);
});

test('when the hunter falls Burr fights on. When all heroes are down the try is lost, Burr or not', () => {
  const { game, hero, others, burr } = alone({ friends: true });
  burr.attackIn = 0;
  hero.hp = 0;
  const events = run(game, 4);
  assert.deepEqual([of(events, 'fall').length, of(events, 'wipe').length, game.helpers], [1, 0, [burr]]);
  assert.ok(of(events, 'helperattack').length >= 2);
  for (const h of others) h.hp = 0;
  assert.equal(of(run(game, DT), 'wipe').length, 1);
});

test('Burr has full HP after every fight. New gear and new levels keep the part of the HP', () => {
  const { game, hero, monsters: [monster] } = alone({ kinds: ['mossling'] });
  const burr = burrOf(game);
  burr.hp = burr.maxHp / 4;
  const { maxHp: was, atk } = burr;
  game.bag = [{ id: 901, type: 'hat', tier: 6, rank: 'epic' }, { id: 902, type: 'crossbow', tier: 6, rank: 'epic' }];
  for (const { id } of [...game.bag]) changeGear(game, (g) => wear(g, 'hunter', id));
  const fits = () => { close(burr.maxHp, Math.round(maxHp(hero) * BURR.hp)); close(burr.hp / burr.maxHp, 0.25); close(burr.atk, heroStats(hero).atk * BURR.atk); };
  fits();
  assert.ok(burr.maxHp > was && burr.atk > atk);
  hero.exp = expNeeded(hero.level) - 1;
  const { level } = hero;
  Object.assign(game, { waves: [['mossling']], waveIn: 0 }); // the fight goes on
  monster.hp = 0;
  step(game, DT);
  assert.equal(hero.level, level + 1);
  fits();
  assert.ok(game.monsters.length === 1 && burr.hp < burr.maxHp);
  game.monsters[0].hp = 0;
  step(game, DT);
  assert.equal(burr.hp, burr.maxHp);
});

// ---------- the scent ----------

test('a bite leaves a scent. The next bolt does 40% more and uses it up, and it fades by itself', () => {
  const { game, hero, burr, monsters: [monster] } = alone();
  const plain = heroStats(hero).atk;
  const [first] = of(shoot(game, hero), 'damage');
  assert.deepEqual([first.amount, first.scent], [Math.round(plain), undefined]);
  burr.attackIn = 0;
  const events = run(game, DT);
  burr.attackIn = 1e9;
  assert.deepEqual(of(events, 'scent'), [{ type: 'scent', monster: monster.id, x: monster.x }]);
  close(monster.scentFor, pack.time);
  const [second] = of(shoot(game, hero), 'damage');
  assert.deepEqual([second.amount, second.scent, second.crit], [Math.round(plain * (1 + pack.more)), true, false]);
  assert.equal(monster.scentFor, 0);
  assert.equal(of(shoot(game, hero), 'damage')[0].amount, Math.round(plain));
  monster.scentFor = pack.time;
  run(game, pack.time + DT);
  assert.equal(monster.scentFor, 0);
});

test('Heavy Bolt and the first of the Barbed Bolts follow the scent. The flask, bites and other heroes leave it', () => {
  const { game, hero, others, burr, monsters: [monster] } = alone({ equipped: ['barbedBolts'], friends: true });
  const { atk } = heroStats(hero);
  const smell = () => { monster.scentFor = 5; };
  smell();
  assert.deepEqual(of(cast(game, hero), 'damage').map((e) => [e.amount, !!e.scent]), [1.4, 1, 1].map((times, i) => [Math.round(atk * SKILLS.barbedBolts.power * times), i === 0]));
  smell();
  Object.assign(hero, { strongIn: 0, castIn: 0, equipped: [null, null, null, null] });
  const [strong] = of(run(game, 0.6), 'damage');
  assert.deepEqual([strong.skill, strong.scent], ['heavyBolt', true]);
  smell();
  hero.equipped = ['powderFlask', null, null, null];
  assert.equal(of(cast(game, hero), 'damage')[0].scent, undefined);
  burr.attackIn = 0;
  others[0].attackIn = 0;
  const events = run(game, 1);
  assert.ok(of(events, 'damage').length >= 2 && of(events, 'damage').every((e) => !e.scent) && monster.scentFor > 0);
});

// ---------- Get Them, Burr! ----------

test('Burr jumps on the strongest monster in reach, bites hard and leaves a scent there', () => {
  const { game, hero, burr, monsters } = alone({ equipped: ['getThemBurr'], kinds: ['mossling', 'bramblehog', 'puddlekin'], at: [100, 200, SKILLS.getThemBurr.reach + 30] });
  Object.assign(monsters[1], { hp: 5e8, maxHp: 2e9 });
  monsters[2].maxHp = 9e9;
  const from = burr.x;
  const events = cast(game, hero, 0);
  assert.deepEqual(of(events, 'skill').map((e) => [e.skill, e.toX, e.targets]), [['getThemBurr', monsters[1].x, [501]]]);
  assert.deepEqual(of(events, 'leap').map((e) => [e.helper, e.x, e.toX]), [[burr.id, from, monsters[1].x - 40]]);
  const [bite] = of(events, 'damage');
  assert.deepEqual([bite.monster, bite.amount], [501, Math.round(heroStats(hero).atk * SKILLS.getThemBurr.power * (1 - MONSTERS.bramblehog.armor))]);
  assert.deepEqual(of(events, 'scent').map((e) => e.monster), [501]);
  assert.ok(Math.abs(burr.x - (monsters[1].x - 40)) < 0.01 && burr.luresFor > 3.9);
});

test('for 4 seconds monsters that can reach Burr go for it, also with somebody closer. The others do not', () => {
  const { game, hero, burr, monsters: [near, far] } = alone({ kinds: ['mossling', 'mossling'], at: [20, 20] });
  const bite = () => {
    for (const m of [near, far]) Object.assign(m, { atk: 7, attackIn: 0, stunFor: 0 });
    near.x = hero.x + 20;
    far.x = hero.x - 20;
    burr.x = hero.x + 80;
    const x = near.x;
    const events = run(game, DT);
    assert.equal(near.x, x, 'it bites from where it stands');
    return [of(events, 'helperhurt').length, of(events, 'damage').filter((e) => e.hero === 'hunter').length];
  };
  assert.deepEqual(bite(), [0, 2]);
  burr.luresFor = SKILLS.getThemBurr.lures;
  assert.deepEqual(bite(), [1, 1]);
  for (const m of [near, far]) m.stunFor = 1e9;
  run(game, SKILLS.getThemBurr.lures);
  assert.deepEqual([burr.luresFor, bite()], [0, [0, 2]]);
});

test('with Burr away the skill calls it back at once', () => {
  const { game, hero, burr } = alone({ equipped: ['getThemBurr'] });
  hero.castIn = 1e9;
  burr.hp = 0;
  run(game, 1);
  assert.equal(burrOf(game), undefined);
  const events = cast(game, hero, 0);
  assert.deepEqual([of(events, 'skill').length, of(events, 'leap').length, of(events, 'call').map((e) => [e.kind, e.back])], [1, 0, [['badger', true]]]);
  assert.equal(of(run(game, BURR.back + 1), 'call').length, 0, 'and not a second one later');
  assert.equal(game.helpers.length, 1);
});

// ---------- traps ----------

const walks = { stunFor: 0, attackIn: 1e9 };

test('a trap lies between the squad and the closest monster. The first one on it freezes, with everything close by', () => {
  const { game, hero, burr, monsters } = alone({ equipped: ['frostTrap'], kinds: ['mossling', 'mossling', 'mossling'], at: [160, 200, 400] });
  burr.x = hero.x;
  for (const m of monsters.slice(0, 2)) Object.assign(m, walks);
  const [skill] = of(cast(game, hero, 0), 'skill');
  const [trap] = game.traps;
  assert.deepEqual([skill.skill, skill.toX, game.traps.length], ['frostTrap', trap.x, 1]);
  assert.ok(trap.x > hero.x && trap.x < monsters[0].x && trap.radius === SKILLS.frostTrap.radius && trap.left > 9.9);
  const events = run(game, 3);
  assert.deepEqual(of(events, 'snap'), [{ type: 'snap', x: trap.x, radius: trap.radius }]);
  assert.deepEqual([monsters.map((m) => m.freezeRest > 0), game.traps], [[true, true, false], []]);
  // The third one is the bite of Easy Prey.
  assert.deepEqual(of(events, 'damage').slice(0, 2).map((e) => [e.monster, e.amount]), [500, 501].map((id) => [id, Math.round(heroStats(hero).atk * SKILLS.frostTrap.power)]));
});

test('under a boss that already stands there it snaps at once, and only chills it', () => {
  const { game, hero, monsters: [boss] } = alone({ equipped: ['frostTrap'], kinds: ['oldStump'], at: [70] });
  Object.assign(boss, walks);
  assert.equal(of(cast(game, hero, 0.1), 'snap').length, 1);
  assert.ok(boss.chilledFor > CHILL.time - 0.5 && boss.frozenFor === 0 && boss.stunFor <= 0);
});

test('nobody comes: it is gone after 10 seconds. Never two at once, and none without a monster in reach', () => {
  const { game, hero, monsters: [monster] } = alone({ equipped: ['frostTrap'] });
  monster.freezeRest = 1e9; // it has just thawed, so it does not set off the trap
  const lay = (seconds) => { hero.wanted = ['frostTrap']; return of(cast(game, hero, seconds), 'skill').length; };
  assert.deepEqual([lay(8), game.traps.length, lay(1), game.traps.length], [1, 1, 0, 1]);
  hero.wanted = [];
  run(game, 1.1);
  assert.deepEqual(game.traps, []);
  monster.x = hero.x + 900;
  tapSkill(game, 'hunter', 'frostTrap');
  assert.equal(of(cast(game, hero, 0), 'skill').length, 0);
});

test('on Auto ice waits until it does something. A tap does not wait, but a trap is never lost on a monster in ice', () => {
  for (const id of ['frostTrap', 'winterGround']) for (const kind of ['mossling', 'oldStump']) {
    const { game, hero, monsters: [monster] } = alone({ equipped: [id], kinds: [kind], at: [70] });
    freeze(monster);
    const rest = (monster.boss ? CHILL.time : FREEZE.time) + FREEZE.rest;
    for (let t = 0; t < rest - 0.2; t += 0.1) assert.equal(of(cast(game, hero, 0.1 - DT), 'skill').length, 0, `${id} on ${kind}`);
    assert.equal(of([...cast(game, hero, 0.3), ...cast(game, hero, 0)], 'skill').length, 1, id);
  }
  const { game, hero, monsters: [monster] } = alone({ equipped: ['frostTrap'], at: [70] });
  freeze(monster);
  tapSkill(game, 'hunter', 'frostTrap');
  const events = cast(game, hero, 1);
  assert.deepEqual([of(events, 'skill').length, of(events, 'snap').length, game.traps.length], [1, 0, 1]);
  assert.equal(of(run(game, FREEZE.time + FREEZE.rest), 'snap').length, 1);
});

test('a restart and the end of a fight take the trap away', () => {
  for (const [what, end] of Object.entries({
    restart: (game) => restartStage(game),
    won(game) { game.monsters[0].hp = 0; step(game, DT); assert.equal(game.fight, 1); },
  })) {
    const { game, hero } = alone({ equipped: ['frostTrap'] });
    cast(game, hero, 0);
    game.traps = [{ id: 7, x: hero.x - 500, left: 9, radius: 90, step: 22 }];
    end(game);
    assert.deepEqual(game.traps, [], what);
  }
});

test('a trap stops a bell that winds up, also while the boss is still chilled', () => {
  const { game, hero, monsters: [boss] } = alone({ equipped: ['frostTrap'], kinds: ['oldStump'], at: [120] });
  game.raid = { id: 'drownedBell', level: 1, clock: 5, spawned: true, called: 0, won: false, stopped: 0 };
  Object.assign(boss, { kind: 'drownedBell', stunFor: 0, attackIn: 1e9, ringing: { left: 3, all: 3 }, ringIn: 0 });
  freeze(boss);
  const events = cast(game, hero, 0.1);
  assert.deepEqual([of(events, 'snap').length, of(events, 'ringstop').length, boss.ringing], [1, 1, null]);
});

// ---------- the push ----------

test('Heavy Bolt pushes a normal monster back a little, never a boss, and never out of the fight', () => {
  const strong = (kind, at) => {
    const { game, hero, monsters: [monster] } = alone({ kinds: [kind], at: [at] });
    const { x } = monster;
    Object.assign(hero, { strongIn: 0, castIn: 0 });
    const pushes = of(run(game, 1), 'push');
    return { pushes, moved: monster.x - x, monster, x, game, hero };
  };
  const { push } = CLASSES.hunter.strong;
  const { pushes, monster, x, moved } = strong('mossling', 100);
  assert.deepEqual([pushes, moved], [[{ type: 'push', monster: monster.id, x, toX: x + push }], push]);
  assert.deepEqual([strong('oldStump', 100).pushes.length, strong('oldStump', 100).moved], [0, 0]);
  const { game, hero, monster: one } = strong('mossling', 100);
  for (const [away, furthest] of [[1, () => hero.x + 270], [-1, () => game.camera]]) for (let i = 0; i < 30; i++) {
    one.x = away > 0 ? one.x : Math.min(one.x, hero.x - 60);
    Object.assign(hero, { strongIn: 0, castIn: 0 });
    run(game, 0.5);
    assert.ok(away * (furthest() - one.x) >= 0, `${one.x}`);
  }
});

// ---------- ice for two ----------

test('Barbed Bolts do 30% more to a frozen or chilled monster', () => {
  for (const kind of ['mossling', 'oldStump']) {
    const hit = (ice) => {
      const { game, hero, monsters: [monster] } = alone({ equipped: ['barbedBolts'], kinds: [kind] });
      if (ice) freeze(monster);
      return of(cast(game, hero), 'damage').map((e) => e.amount);
    };
    const [cold, warm] = [hit(true), hit(false)];
    assert.equal(warm.length, 3);
    cold.forEach((amount, i) => assert.ok(Math.abs(amount - warm[i] * 1.3) <= 1.3, kind));
  }
});

test('whoever has thawed cannot be frozen or chilled again for a short time, counted from the full time of the ice', () => {
  for (const kind of ['mossling', 'oldStump']) {
    const monster = { kind, boss: !!MONSTERS[kind].boss, stunFor: 0, ...noEffects() };
    const { time, rest } = monster.boss ? CHILL : FREEZE;
    const cold = () => Math.max(monster.frozenFor, monster.chilledFor);
    freeze(monster);
    if (!monster.boss) monster.frozenFor = 0; // burst at once: the daze goes on, so the rest does not start earlier
    fadeEffects(monster, time + rest - 0.1);
    freeze(monster);
    assert.equal(cold(), 0, kind);
    fadeEffects(monster, 0.2);
    freeze(monster);
    assert.equal(cold(), time, kind);
  }
  assert.ok(SKILLS.frostNap.cd > Math.max(FREEZE.time + FREEZE.rest, CHILL.time + CHILL.rest) + 0.5, 'a mage alone never waits');
});

test('Winter Ground freezes a group, and chills a boss for its own, shorter time', () => {
  const { game, hero, monsters: [boss, moss, far] } = alone({ equipped: ['winterGround'], kinds: ['oldStump', 'mossling', 'mossling'], at: [100, 160, 320] });
  const events = cast(game, hero, 0.5);
  assert.deepEqual(of(events, 'damage').map((e) => e.monster), [500, 501, 500], 'and Burr bites the boss, see Easy Prey');
  assert.ok(boss.chilledFor > 2 && boss.chilledFor <= SKILLS.winterGround.chill && moss.frozenFor > 2 && far.frozenFor === 0);
});

test('the Powder Flask bursts the ice of a trap, and on Auto the ice comes first', () => {
  const { game } = alone({ equipped: ['powderFlask', 'frostTrap'], at: [60] });
  const events = run(game, 2);
  assert.deepEqual(of(events, 'skill').map((e) => e.skill), ['frostTrap', 'powderFlask']);
  assert.equal(of(events, 'shatter').length, 1);
});

test('mage and hunter together: normal monsters are not frozen most of the time, and nobody for ever', () => {
  const game = newGame(sanitise({ stage: 16, cleared: 20, repeat: true, lineup: ['fighter', 'rogue', 'mage', 'hunter'], heroes: everybody(32) }), seeded(5));
  game.heroes[2].equipped = ['frostTrap', 'winterGround', 'getThemBurr', 'barbedBolts'];
  let [ice, all, longest] = [0, 0, 0];
  const since = {};
  for (let t = 0; t < 900; t += 1 / 30) {
    step(game, 1 / 30);
    takeEvents(game);
    for (const m of game.monsters.filter((one) => !one.boss)) {
      since[m.id] = m.frozenFor > 0 ? (since[m.id] ?? 0) + 1 / 30 : 0;
      longest = Math.max(longest, since[m.id]);
      if (m.x - game.camera > 700) continue;
      all++;
      if (m.frozenFor > 0) ice++;
    }
  }
  assert.ok(ice > 0 && ice / all < 0.4, `${ice / all}`);
  assert.ok(longest < FREEZE.time * 2 + 0.1, `${longest}`);
});

// ---------- the words ----------

test('the words have the real numbers and fit a phone', (t) => {
  assert.deepEqual(skillsOf('hunter').map((id) => [id, SKILLS[id].level]), [['frostTrap', 1], ['powderFlask', 6], ['getThemBurr', 12], ['netSnare', 16], ['barbedBolts', 20], ['goodBadger', 26], ['winterGround', 30]]);
  const says = (id, ...parts) => { for (const part of parts) assert.ok(SKILLS[id].about.includes(part), `${id}: ${part}`); assert.ok(SKILLS[id].about.length <= 130, id); };
  const part = (n) => `${Math.round(n * 100)}%`;
  says('frostTrap', `up to ${SKILLS.frostTrap.time}s`, `${FREEZE.time}s`, 'chilled');
  says('powderFlask', 'Bursts ice: 100%');
  says('getThemBurr', `for ${SKILLS.getThemBurr.lures}s`);
  says('barbedBolts', 'Three', `${part(SKILLS.barbedBolts.onIce)} more`);
  says('winterGround', `${FREEZE.time}s`, `${part(CHILL.slower)} slower for ${SKILLS.winterGround.chill}s`);
  const words = TABS.passives.html({}, { cls: 'hunter', level: 1, gear: noGear(), hp: 1 });
  assert.match(words, new RegExp(`Hunting Together.*${part(BURR.hp)} of the hunter's HP and ${part(BURR.atk)}.*${pack.time} seconds.*${part(pack.more)} more damage.*${BURR.back} seconds.*Always on`, 's'));
  const { part: el } = fakePage(t);
  const page = createHeroesPage({});
  page.update(newGame(sanitise({ stage: 7, cleared: 6 })));
  assert.match(el('bench').innerHTML, /Clear 1-10 to meet the Hunter/);
});

// ---------- ice and a bell that rings ----------

test('by itself, ice stops a bell that rings behind a monster that has just thawed', () => {
  for (const id of ['frostTrap', 'winterGround']) for (const rings of [false, true]) {
    const progress = sanitise({ stage: 20, cleared: 30, lineup: ['hunter', 'fighter', 'archer', 'mage'], heroes: everybody(36), kingdom: { levels: { hall: 5, lumber: 1, quarry: 1, store: 5, bossGate: 5 } } });
    for (const hero of Object.values(progress.heroes)) hero.equipped = [null, null, null, null];
    progress.heroes.hunter.equipped[0] = id;
    const game = newGame(progress, () => 0.99);
    startRaid(game, 'drownedBell', 1);
    while (!game.monsters.length) step(game, DT);
    for (const h of game.heroes) Object.assign(h, { attackIn: 1e9, strongIn: 1e9 });
    burrOf(game).attackIn = 1e9;
    const [bell] = game.monsters;
    Object.assign(bell, { x: game.heroes[0].x + 100, atk: 0, freezeRest: 100, ringing: rings ? { left: 3, all: 3 } : null, ringIn: 1e9 });
    game.monsters.push({ ...bell, id: 9999, kind: 'puddlekin', boss: false, x: bell.x - 15, ringing: null, wounds: [], stunFor: 1e9 });
    takeEvents(game);
    const events = run(game, 1);
    assert.deepEqual([of(events, 'skill').length, of(events, 'ringstop').length], rings ? [1, 1] : [0, 0], id);
  }
});

test('a short chill never cuts a longer one', () => {
  const { monsters: [boss] } = alone({ kinds: ['oldStump'] });
  freeze(boss);
  freeze(boss, SKILLS.winterGround.chill);
  assert.deepEqual([boss.chilledFor, boss.freezeRest], [CHILL.time, CHILL.time + CHILL.rest]);
});

test('Heavy Bolt never pushes a monster past a hero', () => {
  const { game, hero, others: [friend], monsters: [monster] } = alone({ friends: true, at: [60] });
  friend.x = hero.x + 80;
  const { x } = monster;
  Object.assign(hero, { strongIn: 0, castIn: 0 });
  assert.equal(of(run(game, 1), 'push').length, 0);
  assert.equal(monster.x, x);
});

// ---------- the hunter and Burr keep each other up ----------

test('a bolt that follows the scent heals the hunter and Burr. One without a scent heals nobody', () => {
  const { heal, petHeal } = PASSIVES.huntingTogether;
  for (const bitten of [false, true]) {
    const { game, hero, burr, monsters: [monster] } = alone();
    hero.hp = maxHp(hero) / 2;
    burr.hp = burr.maxHp / 2;
    if (bitten) monster.scentFor = 5;
    const events = shoot(game, hero);
    close(hero.hp, maxHp(hero) * (0.5 + (bitten ? heal : 0)), 'hunter');
    close(burr.hp, burr.maxHp * (0.5 + (bitten ? petHeal : 0)), 'Burr');
    assert.deepEqual([of(events, 'heal').length, of(events, 'helperheal').length], bitten ? [1, 1] : [0, 0]);
  }
});

test('that healing never goes above full HP, and wakes nobody who is down', () => {
  const full = alone();
  full.monsters[0].scentFor = 5;
  shoot(full.game, full.hero);
  assert.deepEqual([full.hero.hp, full.burr.hp], [maxHp(full.hero), full.burr.maxHp]);
  const { game, hero, burr, monsters: [monster] } = alone({ friends: true });
  monster.scentFor = 5;
  hero.attackIn = 0;
  run(game, DT); // the bolt is on its way
  Object.assign(hero, { fallen: true, hp: 0, reviveIn: 1e9 });
  burr.hp = 0;
  const events = run(game, 0.6);
  assert.equal(of(events, 'damage').length, 1);
  assert.deepEqual([hero.hp, game.helpers.length, of(events, 'heal').length, of(events, 'helperheal').length], [0, 0, 0, 0]);
});
