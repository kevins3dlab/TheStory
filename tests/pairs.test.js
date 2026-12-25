// What works together for each hero (step 14, part 1): the shock wave, the bursting shield, marks and hexes that jump, the pull, the storm, the shadow and the toadlings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeCanvas } from './fake-canvas.js';
import { fakePage } from './fake-page.js';
import { CLASSES } from '../src/data/classes.js';
import { HEX, MARK } from '../src/data/effects.js';
import { HELPERS } from '../src/data/helpers.js';
import { MONSTERS } from '../src/data/monsters.js';
import { PASSIVES } from '../src/data/passives.js';
import { SKILLS } from '../src/data/skills.js';
import { maxHp, newGame, progressOf, restartStage, REVIVE_TIME, spawnFight, startRaid, step, takeEvents, tapSkill } from '../src/rules/combat.js';
import { getsThrough, noEffects } from '../src/rules/effects.js';
import { expNeeded, heroStats } from '../src/rules/levels.js';
import { freshHero, freshProgress, unlockSkills } from '../src/rules/team.js';
import { sanitise } from '../src/save.js';
import { createFightView } from '../src/ui/fight.js';
import { TABS } from '../src/ui/hero-page.js';
import { createHud } from '../src/ui/hud.js';

const DT = 1 / 60;
const { overflow, shadowTwin, openWounds } = PASSIVES;
const { standFirm, wideSweep, roar, redStorm, smokeCloak } = SKILLS;
const near = (a, b, why = '') => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${why} ${a} is not ${b}`);
const of = (events, type) => events.filter((e) => e.type === type);
const run = (game, seconds, each = () => {}) => {
  const seen = [];
  for (let t = 0; t < seconds - DT / 2; t += DT) { step(game, DT); seen.push(...takeEvents(game)); each(); }
  return seen;
};
const heroesAt = (level) => Object.fromEntries(Object.keys(CLASSES).map((cls) => {
  const hero = Object.assign(freshHero(cls), { level });
  unlockSkills(hero, 1);
  return [cls, hero];
}));
const quiet = (hero) => Object.assign(hero, { attackIn: 1e9, strongIn: 1e9, castIn: 1e9 });
const monsterAt = (game, id, x, kind = 'mossling', more = {}) => ({
  ...game.monsters[0], ...noEffects(), id, kind, boss: !!MONSTERS[kind].boss, x, hp: 1e9, maxHp: 1e9, atk: 0, stunFor: 1e9, wounds: [], ...more,
});
// One hero in front who only does what a test asks for, and harmless monsters. The others stand there and do nothing, or lie on the road.
function alone(cls, { equipped = [], at = [40], kinds = [], level = 60, friends = false, random = () => 0.99 } = {}) {
  const lineup = [cls, ...Object.keys(CLASSES).filter((one) => one !== cls)].slice(0, 4);
  const progress = sanitise({ stage: 11, cleared: 20, lineup, heroes: heroesAt(level) });
  progress.heroes[cls].equipped = [...equipped, null, null, null, null].slice(0, 4);
  const game = newGame(progress, random);
  const [hero, ...others] = game.heroes;
  for (const h of game.heroes) quiet(h);
  if (!friends) for (const h of others) Object.assign(h, { fallen: true, hp: 0, reviveIn: 1e9 });
  game.helpers = [];
  spawnFight(game);
  game.waves = [];
  game.monsters = at.map((away, i) => monsterAt(game, 500 + i, hero.x + away, kinds[i]));
  takeEvents(game);
  return { game, hero, others, monsters: game.monsters };
}
// Taps one skill, which goes off in the first step, and then nothing else does.
function cast(game, hero, id, seconds = DT) {
  Object.assign(hero, { cooldowns: {}, castIn: 0 });
  if (!hero.wanted.includes(id)) assert.ok(tapSkill(game, hero.cls, id), id);
  const events = run(game, DT);
  hero.castIn = hero.attackIn = 1e9;
  return [...events, ...run(game, seconds - DT)];
}
const blow = (game, hero) => { hero.attackIn = 0; const events = run(game, DT); hero.attackIn = 1e9; return events; };
const bite = (game, hero, atk) => {
  Object.assign(game.monsters[0], { x: hero.x + 10, atk, attackIn: 0, stunFor: 0 });
  const events = run(game, DT);
  Object.assign(game.monsters[0], { stunFor: 1e9, atk: 0 });
  return events;
};
const paired = (events, pair) => of(events, 'damage').filter((e) => e.pair === pair);

// ---------- fighter ----------

test('Stand Firm stores what it keeps away, and Wide Sweep lets it out around the fighter, once', () => {
  const { game, hero } = alone('fighter', { equipped: ['standFirm', 'wideSweep'], at: [40, 140, 160] });
  bite(game, hero, 100);
  assert.equal(hero.store, null, 'only on guard');
  cast(game, hero, 'standFirm');
  bite(game, hero, 100);
  const most = maxHp(hero) * standFirm.stores;
  near(hero.store.part, 100 * standFirm.amount / most);
  const events = cast(game, hero, 'wideSweep');
  const wave = 100 * standFirm.amount * standFirm.back;
  assert.deepEqual(of(events, 'shockwave'), [{ type: 'shockwave', hero: 'fighter', x: hero.x, radius: wideSweep.wave, part: 100 * standFirm.amount / most, amount: Math.round(wave) }]);
  assert.deepEqual(paired(events, 'shockwave').map((e) => [e.monster, e.amount]), [[500, Math.round(wave)], [501, Math.round(wave)]], 'also behind the sweep, but not too far');
  assert.equal(hero.store, null);
  assert.equal(of(cast(game, hero, 'wideSweep'), 'shockwave').length, 0);
});

test('the store has a limit, fades unused, and is gone after a fall and a restart. Ground Shaker lets it out too', () => {
  const full = () => {
    const one = alone('fighter', { equipped: ['standFirm', 'groundShaker'] });
    cast(one.game, one.hero, 'standFirm');
    one.hero.hp = 1e9;
    bite(one.game, one.hero, 1e6);
    assert.equal(one.hero.store.part, 1);
    one.hero.hp = maxHp(one.hero);
    return one;
  };
  const shaker = full();
  assert.equal(of(cast(shaker.game, shaker.hero, 'groundShaker'), 'shockwave')[0].amount, Math.round(maxHp(shaker.hero) * standFirm.stores * standFirm.back));
  const wait = full();
  run(wait.game, standFirm.keeps - 0.1);
  assert.ok(wait.hero.store);
  run(wait.game, 0.2);
  assert.equal(wait.hero.store, null);
  const fall = full();
  fall.hero.guardFor = 0;
  bite(fall.game, fall.hero, 1e7);
  assert.ok(fall.hero.fallen && fall.hero.store === null);
  const again = full();
  restartStage(again.game);
  assert.equal(again.hero.store, null);
});

test('on Auto the sweep waits until Stand Firm is over, a tap does not, and Smoke Cloak stores nothing', () => {
  const { game, hero } = alone('fighter', { equipped: ['standFirm', 'wideSweep'] });
  Object.assign(hero, { castIn: 0 });
  const events = run(game, standFirm.time + 1);
  const order = of(events, 'skill').map((e) => e.skill);
  assert.deepEqual(order, ['standFirm', 'wideSweep']);
  const tapped = alone('fighter', { equipped: ['standFirm', 'wideSweep'] });
  cast(tapped.game, tapped.hero, 'standFirm');
  assert.equal(of(cast(tapped.game, tapped.hero, 'wideSweep'), 'skill')[0].skill, 'wideSweep');
  const rogue = alone('rogue', { equipped: ['smokeCloak'] });
  cast(rogue.game, rogue.hero, 'smokeCloak');
  bite(rogue.game, rogue.hero, 50);
  assert.equal(rogue.hero.store, null);
});

// ---------- mage ----------

test('a shield of light bursts when it is used up and when it fades, close to its wearer', () => {
  for (const used of [true, false]) {
    const { game, hero, others: [friend] } = alone('mage', { equipped: ['warmGlow'], friends: true, at: [300] });
    friend.hp = maxHp(friend) / 2;
    cast(game, hero, 'warmGlow');
    assert.ok(friend.shield.burst > 0);
    const [first] = game.monsters;
    first.x = friend.x + overflow.burstReach - 5;
    game.monsters.push(monsterAt(game, 501, friend.x + overflow.burstReach + 5));
    const damage = heroStats(hero).atk * overflow.burst;
    let events;
    if (used) {
      Object.assign(first, { x: friend.x, atk: maxHp(friend) * 0.4, attackIn: 0, stunFor: 0 });
      events = run(game, DT * 2);
    } else events = run(game, overflow.time + 0.1, () => game.monsters.forEach((m, i) => { m.x = friend.x + overflow.burstReach + (i ? 5 : -5); })); // they walk on meanwhile
    assert.equal(friend.shield, null);
    const [burst, ...more] = of(events, 'shieldburst');
    assert.deepEqual([burst, more], [{ type: 'shieldburst', hero: friend.cls, x: burst.x, radius: overflow.burstReach }, []]);
    assert.ok(Math.abs(burst.x - friend.x) < 20);
    assert.deepEqual(paired(events, 'shieldburst').map((e) => [e.monster, e.amount]), [[500, Math.round(damage)]]);
  }
});

test('two mages: one shield is one burst, with the stronger light, and two wearers burst on their own', () => {
  const { game, hero, others: [friend, second] } = alone('mage', { equipped: ['lanternCircle'], friends: true });
  Object.assign(second, { cls: 'mage', level: 20, equipped: ['lanternCircle', null, null, null] }); // cannot happen today, but nothing should count double
  Object.assign(hero, { castIn: 0, cooldowns: {} });
  Object.assign(second, { castIn: 0, cooldowns: {} });
  for (const h of game.heroes) h.hp = maxHp(h) * 0.5;
  run(game, DT);
  for (const h of game.heroes) near(h.shield.burst, heroStats(hero).atk * overflow.burst);
  for (const h of game.heroes) if (h !== friend && h !== hero) h.shield = null;
  quiet(hero);
  quiet(second);
  hero.x = friend.x;
  game.monsters[0].x = friend.x;
  const events = run(game, overflow.time + 0.1);
  assert.deepEqual([of(events, 'shieldburst').length, paired(events, 'shieldburst').length], [2, 2]);
});

test('a monster that falls to a burst is paid like any other, and a shield nobody gave does not burst', () => {
  const { game, hero, monsters: [monster] } = alone('fighter');
  const { gold } = game;
  monster.hp = 1;
  hero.shield = { amount: 5, left: DT / 2, burst: 10 };
  const events = run(game, DT);
  assert.deepEqual([of(events, 'shieldburst').length, of(events, 'defeat').length], [1, 1]);
  assert.ok(game.gold > gold);
  hero.shield = { amount: 5, left: DT / 2 };
  assert.equal(of(run(game, DT * 2), 'shieldburst').length, 0);
});

// ---------- archer and witch: what jumps ----------

test('mark and hex jump to the nearest monster that still stands, with the time that was left but at least a little', () => {
  for (const [type, time, least] of [['markjump', 'markedFor', MARK.least], ['hexjump', 'hexFor', HEX.least]]) {
    for (const left of [5, 0.5]) {
      const { game, monsters: [first, close, far] } = alone('archer', { at: [100, 160, 400] });
      Object.assign(first, { hp: 0, [time]: left });
      const events = run(game, DT);
      assert.deepEqual(of(events, type), [{ type, monster: close.id, from: first.x, to: close.x }], type);
      near(close[time], Math.max(left - DT, least));
      assert.equal(far[time], 0);
    }
  }
});

test('a jump never shortens a mark, reaches a boss, skips whoever falls in the same moment, and ends with nobody left', () => {
  const { game, monsters: [a, b, boss] } = alone('archer', { at: [100, 120, 300], kinds: ['mossling', 'mossling', 'oldStump'] });
  Object.assign(a, { hp: 0, markedFor: 4 });
  b.hp = 0;
  boss.markedFor = 7;
  assert.deepEqual(of(run(game, DT), 'markjump').map((e) => e.monster), [boss.id]);
  near(boss.markedFor, 7 - DT);
  Object.assign(boss, { hp: 0, hexFor: 3 });
  const events = run(game, DT);
  assert.deepEqual([of(events, 'defeat').length, of(events, 'markjump').length, of(events, 'hexjump').length], [1, 0, 0]);
});

test('Firefly Volley flies to a marked monster further back, and turns when the mark jumps', () => {
  const { game, hero, monsters: [front, , back] } = alone('archer', { equipped: ['fireflyVolley'], at: [80, 130, 180], level: 9 });
  hero.level = 60;
  hero.equipped = ['fireflyVolley', null, null, null];
  assert.equal(of(cast(game, hero, 'fireflyVolley', 1.5), 'damage').find((e) => e.skill === 'fireflyVolley').monster, front.id, 'without a mark the closest');
  back.markedFor = 9;
  assert.ok(of(cast(game, hero, 'fireflyVolley', 0.7), 'damage').filter((e) => e.skill === 'fireflyVolley').every((e) => e.monster === back.id));
  const turn = alone('archer', { equipped: ['fireflyVolley'], at: [80, 200] });
  cast(turn.game, turn.hero, 'fireflyVolley');
  assert.ok(turn.game.shots.length && turn.game.shots.every((s) => s.targetId === 500));
  turn.monsters[1].markedFor = 9;
  run(turn.game, DT);
  assert.ok(turn.game.shots.every((s) => s.targetId === 501));
});

// ---------- berserker ----------

test('Roar pulls normal monsters closer, never past a hero, not onto one spot, and never a boss', () => {
  const { game, hero, others: [front], monsters } = alone('berserker', { equipped: ['roar'], friends: true, at: [60, 100, 130, 150, 400], kinds: ['mossling', 'mossling', 'oldStump', 'mossling', 'mossling'] });
  front.x = hero.x + 30; // a friend stands in front of him
  const before = monsters.map((m) => m.x);
  const events = cast(game, hero, 'roar');
  const [a, b, boss, c, far] = monsters;
  assert.deepEqual([boss.x, far.x], [before[2], before[4]]);
  assert.ok(a.x >= front.x && a.x < before[0]);
  assert.ok(b.x > a.x && c.x > b.x && c.x >= before[3] - roar.pull);
  assert.ok(b.x - a.x >= MONSTERS.mossling.room - 1e-9);
  assert.deepEqual(of(events, 'pull').map((e) => [e.hero, e.monster, e.x, e.toX]), [[500, a], [501, b], [503, c]].map(([id, m], i) => ['berserker', id, before[[0, 1, 3][i]], m.x]));
});

test('Red Storm goes on longer the more HP is missing, up to its limit, and he does nothing else meanwhile', () => {
  const turns = (part) => {
    const { game, hero } = alone('berserker', { equipped: ['redStorm'] });
    hero.hp = maxHp(hero) * part;
    Object.assign(hero, { castIn: 0 });
    tapSkill(game, 'berserker', 'redStorm');
    const events = run(game, DT);
    const { storm } = hero;
    const busy = storm ? hero.castIn >= storm.left - 1e-9 && hero.attackIn >= storm.left - 1e-9 : true;
    if (!storm) hero.attackIn = 1e9;
    hero.strongIn = 1e9;
    events.push(...run(game, redStorm.turns.most * redStorm.turns.every + 0.1));
    return { hits: of(events, 'damage').filter((e) => e.skill === 'redStorm').length, busy, over: hero.storm };
  };
  assert.deepEqual(turns(1), { hits: 1, busy: true, over: null });
  assert.deepEqual([turns(0.5).hits, turns(0.01).hits, turns(0.01).busy], [1 + redStorm.turns.most / 2, 1 + redStorm.turns.most, true]);
});

test('a fall ends the storm, and so does a chest', () => {
  for (const chest of [false, true]) {
    const { game, hero, monsters } = alone('berserker', { equipped: ['redStorm'] });
    hero.hp = 1;
    cast(game, hero, 'redStorm');
    assert.ok(hero.storm);
    if (chest) { game.monsters = []; game.chest.here = { id: 900, x: hero.x + 30, hits: 0, dropIn: 0 }; }
    else Object.assign(hero, { hp: 0, standFor: 0, standIn: 99 });
    run(game, DT * 2);
    assert.equal(hero.storm, null);
    if (chest) assert.equal(game.chest.here.hits, 0);
    else assert.ok(hero.fallen && monsters[0].hp > 0);
  }
});

// ---------- rogue ----------

test('Shadow Twin repeats every hit a moment later for a part, and opens no wounds, heals nobody and never repeats itself', () => {
  const { game, hero, monsters: [monster] } = alone('rogue', { random: () => 0 }); // every hit is critical
  hero.hp = maxHp(hero) / 2;
  const [hit] = of(blow(game, hero), 'damage');
  assert.deepEqual([hit.crit, monster.wounds.length], [true, 1]);
  const { hp } = hero;
  const events = run(game, shadowTwin.after * 3 + 0.1);
  const damage = heroStats(hero).atk * 2;
  assert.deepEqual(paired(events, 'twin').map((e) => [e.monster, e.amount, e.crit]), [[500, Math.round(damage * shadowTwin.share), false]]);
  assert.deepEqual(of(events, 'twin'), [{ type: 'twin', hero: 'rogue', x: hero.x, toX: monster.x, radius: 0, hits: 1, solid: false }]);
  assert.deepEqual([monster.wounds.length, hero.hp], [1, hp]);
});

test('the shadow repeats a spin on the whole group, but not from level 13, and not at a chest', () => {
  const { game, hero } = alone('rogue', { equipped: ['bladeSpin'], at: [30, 50] });
  assert.deepEqual(paired(cast(game, hero, 'bladeSpin', 0.5), 'twin').map((e) => e.monster), [500, 501]);
  const young = alone('rogue', { level: shadowTwin.level - 1 });
  blow(young.game, young.hero);
  assert.equal(of(run(young.game, 0.5), 'twin').length, 0);
  const chest = alone('rogue', { equipped: ['smokeCloak'] });
  cast(chest.game, chest.hero, 'smokeCloak');
  chest.game.monsters = [];
  chest.game.chest.here = { id: 900, x: chest.hero.x + 30, hits: 0, dropIn: 0 };
  assert.equal(of([...blow(chest.game, chest.hero), ...run(chest.game, 0.5)], 'chesthit').length, 1);
  assert.equal(chest.hero.ambush, smokeCloak.ambush, 'still ready for the next monster');
});

test('Smoke Cloak: the shadow is solid for its time, and the first hit is critical with two wounds, without luck', () => {
  const { game, hero, monsters: [monster] } = alone('rogue', { equipped: ['smokeCloak'], random: () => 0.99 });
  cast(game, hero, 'smokeCloak');
  assert.ok(hero.twinFor > smokeCloak.solid - 0.1);
  const [first] = of(blow(game, hero), 'damage');
  assert.deepEqual([first.crit, monster.wounds.length, hero.ambush], [true, smokeCloak.ambush, 0]);
  near(monster.wounds[0].perSecond, heroStats(hero).atk * 2 * openWounds.perSecond);
  const events = run(game, shadowTwin.after + 0.05);
  assert.equal(paired(events, 'twin')[0].amount, Math.round(heroStats(hero).atk * 2 * shadowTwin.solidShare));
  assert.equal(of(events, 'twin')[0].solid, true);
  assert.equal(of(blow(game, hero), 'damage').find((e) => !e.pair && !e.bleed).crit, false, 'only the first');
  run(game, smokeCloak.solid);
  blow(game, hero);
  assert.equal(of(run(game, 0.5), 'twin')[0].solid, false);
});

test('when the rogue falls the shadow goes too, and whoever gets up starts without any of it', () => {
  const { game, hero } = alone('rogue', { equipped: ['smokeCloak'], friends: true });
  cast(game, hero, 'smokeCloak');
  blow(game, hero);
  hero.ambush = 2;
  hero.hp = 0;
  const events = run(game, REVIVE_TIME + 0.2);
  assert.deepEqual([of(events, 'fall').length, of(events, 'twin').length, of(events, 'revive').length], [1, 0, 1]);
  assert.deepEqual([hero.store, hero.storm, hero.twinFor, hero.ambush, hero.echoes], [null, null, 0, 0, []]);
});

test('learning Shadow Twin is told, and page and plate show both passives of the rogue', (t) => {
  const progress = sanitise({ cleared: 10, stage: 11, heroes: heroesAt(13) });
  progress.heroes.rogue.exp = expNeeded(13) - 1;
  const game = newGame(progress);
  spawnFight(game);
  game.monsters[0].hp = 0;
  assert.deepEqual(of(run(game, DT), 'passive'), [{ type: 'passive', hero: 'rogue', passive: 'shadowTwin' }]);
  const words = (level) => TABS.passives.html(null, { cls: 'rogue', level, gear: {} }).replace(/<[^>]*>/g, ' ');
  assert.match(words(13), /Open Wounds.*Always on.*Shadow Twin.*20% of the damage.*4 seconds.*65%.*Learned at level 14/s);
  assert.notDeepEqual(TABS.passives.key(null, { cls: 'rogue', level: 13 }), TABS.passives.key(null, { cls: 'rogue', level: 14 }));
  const { part } = fakePage(t);
  part('gauge').children = [];
  createHud({}).update(game, []);
  const place = game.heroes.length - 1 - game.heroes.findIndex((h) => h.cls === 'rogue');
  assert.equal(part('plates').children[place].querySelector('.passive').querySelector('.unseen').textContent, 'Passives: Open Wounds, Shadow Twin');
});

// ---------- witch ----------

test('toadlings leave poison on everything close by when their time is over and when they fall. Old Croaker does not', () => {
  const { bursts } = HELPERS.toadling;
  for (const why of ['time', 'fell']) {
    const { game, hero, monsters: [monster, far] } = alone('witch', { equipped: ['callToadlings'], at: [100, 500] });
    cast(game, hero, 'callToadlings');
    const [toad, other] = game.helpers;
    game.helpers = [toad];
    assert.ok(other);
    Object.assign(toad, { x: monster.x - 10, attackIn: 1e9, ...(why === 'time' ? { left: DT / 2 } : { hp: 0 }) });
    const events = run(game, DT);
    assert.deepEqual(of(events, 'helpergone').map((e) => e.why), [why]);
    assert.deepEqual(of(events, 'toadburst').map((e) => [e.helper, e.radius]), [[toad.id, bursts.reach]]);
    assert.deepEqual([monster.poison.stacks, far.poison], [bursts.poison, null]);
    near(monster.poison.doses[0].power, toad.venom);
  }
  const big = alone('witch', { equipped: ['oldCroaker'] });
  cast(big.game, big.hero, 'oldCroaker');
  big.game.helpers[0].left = 0;
  assert.equal(of(run(big.game, DT), 'toadburst').length, 0);
});

// ---------- everybody ----------

test('in a raid: the bell takes a shock wave through its armor, stays where it is, and nothing jumps when it falls', () => {
  const progress = freshProgress();
  progress.kingdom.levels.bossGate = 1;
  const game = newGame(sanitise({ ...progress, stage: 11, cleared: 20, lineup: ['fighter', 'berserker', 'mage', 'archer'], heroes: heroesAt(60) }), () => 0.99);
  assert.ok(startRaid(game, 'drownedBell', 1));
  run(game, 1);
  const [fighter, berserker] = game.heroes;
  for (const h of game.heroes) { quiet(h); h.equipped = [null, null, null, null]; }
  const bell = game.monsters.find((m) => m.boss);
  Object.assign(bell, { x: fighter.x + 50, atk: 0, attackIn: 1e9, stunFor: 1e9, hp: 1e9, maxHp: 1e9 });
  fighter.equipped[0] = 'wideSweep';
  fighter.store = { part: 0.5, most: 200, left: 5 };
  const [hit] = paired(cast(game, fighter, 'wideSweep'), 'shockwave');
  assert.equal(hit.amount, Math.round(getsThrough(bell, 100)));
  berserker.equipped[0] = 'roar';
  const { x } = bell;
  assert.equal(of(cast(game, berserker, 'roar'), 'pull').length, 0);
  assert.equal(bell.x, x);
  game.monsters.push(monsterAt(game, 900, x + 40));
  Object.assign(bell, { hp: 0, markedFor: 5, hexFor: 5 });
  const events = run(game, DT);
  assert.deepEqual([of(events, 'raidwin').length, of(events, 'markjump').length, of(events, 'hexjump').length], [1, 0, 0]);
});

test('nothing of it is saved, and the screen draws a fight with all of it', () => {
  const { game, hero } = alone('fighter');
  const before = progressOf(game);
  Object.assign(hero, { store: { part: 1, most: 9, left: 5 }, twinFor: 3, ambush: 2 });
  assert.deepEqual(progressOf(game), before);
  globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: false }) };
  globalThis.ResizeObserver = class { observe() {} };
  const { ctx } = fakeCanvas();
  const seen = new Set();
  for (const lineup of [['fighter', 'rogue', 'mage', 'archer'], ['fighter', 'berserker', 'witch', 'mage']]) {
    const fight = newGame(sanitise({ stage: 15, cleared: 20, repeat: true, lineup, heroes: heroesAt(22) }), () => 0.5);
    const view = createFightView(Object.assign(new EventTarget(), { style: {}, parentElement: { clientWidth: 320 }, getContext: () => ctx }));
    for (let i = 0; i < 30 * 150; i++) {
      step(fight, 1 / 30);
      const events = takeEvents(fight);
      for (const e of events) seen.add(e.type);
      if (i % 3 === 0 || events.length) view.draw(fight, events, 1 / 30);
    }
  }
  for (const type of ['shockwave', 'shieldburst', 'markjump', 'pull', 'twin', 'toadburst', 'hexjump']) assert.ok(seen.has(type), `${type} happens on Auto`);
});

test('the words have the real numbers and fit a phone', () => {
  const part = (n) => `${Math.round(n * 100)}%`;
  const says = (id, ...parts) => { for (const one of parts) assert.ok(SKILLS[id].about.includes(one), `${id}: ${one}`); assert.ok(SKILLS[id].about.length <= 130, `${id}: ${SKILLS[id].about.length}`); };
  says('standFirm', `${standFirm.time}s`, `${standFirm.keeps}s`, `${part(standFirm.stores)} of max HP`, 'Wide Sweep or Ground Shaker', 'doubled');
  assert.equal(standFirm.back, 2);
  says('wideSweep', 'Stand Firm');
  says('groundShaker', 'Stand Firm');
  says('pinningShot', 'jumps');
  says('fireflyVolley', 'marked');
  says('roar', `${roar.stun}s`, 'boss');
  says('redStorm', `${redStorm.turns.most} more turns`, `${redStorm.turns.power}x`);
  says('smokeCloak', `${part(smokeCloak.amount)} less`, `${smokeCloak.time}s`, `${smokeCloak.ambush} wounds`, `${smokeCloak.solid}s`);
  says('callToadlings', `${HELPERS.toadling.bursts.poison} poison`);
  says('heavyHex', 'jumps');
});

test('a storm that is cut short leaves the berserker free at once', () => {
  const game = newGame({ ...freshProgress(), stage: 25, cleared: 25, heroes: heroesAt(35), lineup: ['berserker', 'rogue', 'mage', 'fighter'] });
  const hero = game.heroes[0];
  Object.assign(hero, { storm: { skill: 'redStorm', turns: 4, next: 1, left: 1.4, all: 1.4, x: 0 }, castIn: 1.4, attackIn: 1.4 });
  game.chest.here = { x: hero.x + 60, hits: 0, dropIn: 0 };
  step(game, DT);
  assert.equal(hero.storm, null);
  assert.ok(hero.castIn <= 0.6 && hero.attackIn < 1);
});
