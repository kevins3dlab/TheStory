// What skills leave behind on a monster: cracks in its armor, the mark and ice. Also what happens to old skill bars.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHILL, CRACKS, FREEZE, MARK, SHATTER } from '../src/data/effects.js';
import { CLASSES } from '../src/data/classes.js';
import { MONSTERS } from '../src/data/monsters.js';
import { PASSIVES } from '../src/data/passives.js';
import { SKILLS } from '../src/data/skills.js';
import { maxHp, newGame, progressOf, restartStage, spawnFight, step, takeEvents, tapSkill } from '../src/rules/combat.js';
import { armorOf, crack, fadeEffects, freeze, getsThrough, mark, noEffects, paceOf } from '../src/rules/effects.js';
import { heroStats, rageOf } from '../src/rules/levels.js';
import { freshHero, freshProgress, skillsOf } from '../src/rules/team.js';
import { SAVE_VERSION, sanitise } from '../src/save.js';

const DT = 1 / 60;
const BOSS = MONSTERS.oldStump.armor;
const HOG = MONSTERS.bramblehog.armor;
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${a} is not ${b}`);
const of = (events, type) => events.filter((e) => e.type === type);
const run = (game, seconds) => {
  const seen = [];
  for (let t = 0; t < seconds - DT / 2; t += DT) { step(game, DT); seen.push(...takeEvents(game)); }
  return seen;
};
// One hero who only does what a test asks for, in front of harmless monsters of these kinds.
function alone(cls, { equipped = [], kinds = ['oldStump'], at = [40, 100], level = 60, random = () => 0.99 } = {}) {
  const progress = sanitise({ cleared: 20, stage: 11, heroes: { rogue: { level }, berserker: { level }, hunter: { level } } });
  progress.lineup = [cls, ...['fighter', 'mage', 'archer', 'rogue'].filter((one) => one !== cls)].slice(0, 4);
  Object.assign(progress.heroes[cls], { level, equipped: [...equipped, null, null, null, null].slice(0, 4) });
  const game = newGame(progress, random);
  const [hero, ...others] = game.heroes;
  for (const h of others) Object.assign(h, { fallen: true, hp: 0, reviveIn: 1e9 });
  Object.assign(hero, { attackIn: 1e9, strongIn: 1e9 });
  game.helpers = []; // the pet of the hunter has its own tests
  spawnFight(game);
  game.waves = [];
  game.monsters = kinds.map((kind, i) => ({ ...game.monsters[0], id: 500 + i, kind, boss: !!MONSTERS[kind].boss, x: hero.x + at[i], hp: 1e12, maxHp: 1e12, atk: 0, stunFor: 1e9 }));
  takeEvents(game);
  return { game, hero, monsters: game.monsters, monster: game.monsters[0] };
}
// Uses the skill on the bar once, right now, and nothing after it.
function cast(game, hero, seconds = 1) {
  Object.assign(hero, { cooldowns: {}, castIn: 0 });
  const events = run(game, DT);
  hero.castIn = 1e9;
  return [...events, ...run(game, seconds)];
}
// One normal attack, close up.
function blow(game, hero) {
  hero.attackIn = 0;
  const events = run(game, DT);
  hero.attackIn = 1e9;
  return events;
}

// ---------- the rules on their own ----------

test('armor, cracks and mark together, as planned', () => {
  const boss = (cracks, markedFor) => getsThrough({ kind: 'oldStump', cracks, cracksFor: 1, markedFor }, 100);
  [[0, 0, 75], [0, 1, 90], [2, 0, 85], [5, 0, 100], [5, 1, 120], [9, 0, 100]].forEach(([cracks, marked, left]) => close(boss(cracks, marked), left));
  assert.deepEqual([BOSS, HOG, CRACKS, MARK], [0.25, 0.15, { each: 0.05, most: 5, time: 10 }, { more: 0.2, time: 8, least: 2 }]);
  close(armorOf({ kind: 'bramblehog', cracks: 5 }), 0); // never below zero
  for (const kind of ['mossling', 'puddlekin', 'cinderBat']) assert.equal(getsThrough({ kind, ...noEffects() }, 100), 100, kind);
});

test('cracks add up to a limit, every new one starts the time again, and they all go at once', () => {
  const monster = { kind: 'oldStump', ...noEffects() };
  assert.equal(crack(monster, 1), true);
  fadeEffects(monster, CRACKS.time - 1);
  assert.equal(monster.cracks, 1);
  crack(monster, 2);
  assert.deepEqual([monster.cracks, monster.cracksFor], [3, CRACKS.time]);
  crack(monster, 2);
  fadeEffects(monster, 4);
  assert.equal(crack(monster, 2), true, 'also when there are no more');
  assert.deepEqual([monster.cracks, monster.cracksFor], [CRACKS.most, CRACKS.time]);
  fadeEffects(monster, CRACKS.time);
  assert.deepEqual([monster.cracks, monster.cracksFor], [0, 0]);
});

test('without armor there is nothing to crack, and a second mark only starts the time again', () => {
  const monster = { kind: 'mossling', ...noEffects() };
  assert.equal(crack(monster, 2), false);
  assert.deepEqual(monster, { kind: 'mossling', ...noEffects() });
  mark(monster);
  fadeEffects(monster, 5);
  mark(monster);
  assert.equal(monster.markedFor, MARK.time);
  close(getsThrough(monster, 100), 100 * (1 + MARK.more));
  fadeEffects(monster, MARK.time);
  assert.deepEqual([monster.markedFor, getsThrough(monster, 100)], [0, 100]);
});

// ---------- in a fight ----------

test('Shield Bump, Weak Spot and Reckless Blow crack armor, and only from the next hit on', () => {
  for (const [cls, id, count] of [['fighter', 'shieldBump', 2], ['rogue', 'weakSpot', 1], ['berserker', 'recklessBlow', 2]]) {
    const { game, hero, monster } = alone(cls, { equipped: [id] });
    const atk = heroStats(hero).atk;
    const events = cast(game, hero, 0);
    assert.equal(of(events, 'damage')[0].amount, Math.round(atk * SKILLS[id].power * (SKILLS[id].crit ? 2 : 1) * (1 - BOSS)), id);
    assert.deepEqual(of(events, 'crack'), [{ type: 'crack', monster: 500, x: monster.x, count }], id);
    const rage = rageOf(hero).power; // the price of Reckless Blow makes the berserker angry
    assert.equal(of(blow(game, hero), 'damage')[0].amount, Math.round(atk * rage * (1 - BOSS + count * CRACKS.each)), id);
  }
  const cracking = Object.keys(SKILLS).filter((id) => SKILLS[id].cracks);
  assert.deepEqual([cracking, Object.keys(SKILLS).filter((id) => SKILLS[id].mark)], [['shieldBump', 'shieldThrow', 'weakSpot', 'recklessBlow'], ['pinningShot']]);
});

test('a crack is told also at the limit, but never for a monster without armor or one that this hit defeats', () => {
  const full = alone('berserker', { equipped: ['recklessBlow'] });
  Object.assign(full.monster, { cracks: 4, cracksFor: 1 });
  assert.equal(of(cast(full.game, full.hero, 0), 'crack')[0].count, 5);
  assert.equal(of(cast(full.game, full.hero, 0), 'crack')[0].count, 5);
  assert.ok(full.monster.cracksFor > CRACKS.time - 0.1);
  const soft = alone('fighter', { equipped: ['shieldBump'], kinds: ['mossling'] });
  assert.deepEqual([of(cast(soft.game, soft.hero, 0), 'crack'), soft.monster.cracks, soft.monster.cracksFor], [[], 0, 0]);
  const last = alone('fighter', { equipped: ['shieldBump'] });
  last.monster.hp = 1;
  const events = cast(last.game, last.hero, 0);
  assert.deepEqual([of(events, 'defeat').length, of(events, 'crack').length], [1, 0]);
});

test('Pinning Shot dazes and marks any monster, for everybody, but not one that it defeats', () => {
  const { game, hero, monster } = alone('archer', { equipped: ['pinningShot'], kinds: ['mossling'] });
  monster.stunFor = 0;
  const atk = heroStats(hero).atk;
  Object.assign(hero, { cooldowns: {}, castIn: 0 });
  const events = [];
  while (!of(events, 'mark').length) { step(game, DT); events.push(...takeEvents(game)); assert.ok(events.length < 50); }
  hero.castIn = 1e9;
  assert.equal(of(events, 'damage')[0].amount, Math.round(atk * SKILLS.pinningShot.power), 'the hit itself has no extra');
  assert.deepEqual(of(events, 'mark'), [{ type: 'mark', monster: 500, x: monster.x }]);
  assert.ok(monster.stunFor > 1 && monster.markedFor === MARK.time);
  Object.assign(hero, { fallen: true, hp: 0, reviveIn: 1e9 });
  const fighter = game.heroes[1];
  Object.assign(fighter, { fallen: false, hp: maxHp(fighter), x: monster.x - 30, castIn: 1e9, strongIn: 1e9 });
  const [hit] = of(blow(game, fighter), 'damage');
  assert.equal(hit.amount, Math.round(heroStats(fighter).atk * (1 + MARK.more)));
  run(game, MARK.time);
  assert.equal(monster.markedFor, 0);

  const last = alone('archer', { equipped: ['pinningShot'] });
  last.monster.hp = 1;
  const end = cast(last.game, last.hero);
  assert.deepEqual([of(end, 'defeat').length, of(end, 'mark').length], [1, 0]);
});

test('a group: every monster meets the hit with its own armor, cracks and mark', () => {
  const { game, hero, monsters: [hog, moss] } = alone('fighter', { equipped: ['wideSweep'], kinds: ['bramblehog', 'mossling'], at: [40, 60] });
  Object.assign(hog, { cracks: 1, cracksFor: 5 });
  moss.markedFor = 5;
  const damage = heroStats(hero).atk * SKILLS.wideSweep.power;
  assert.deepEqual(of(cast(game, hero, 0), 'damage').map((e) => e.amount), [Math.round(damage * (1 - HOG + CRACKS.each)), Math.round(damage * (1 + MARK.more))]);
});

test('an arrow that flies on meets the armor of the next monster, and marks only the first', () => {
  const { game, hero, monsters } = alone('archer', { equipped: ['pinningShot'], kinds: ['mossling', 'bramblehog'], at: [100, 160] });
  const events = cast(game, hero, 1.5);
  const damage = heroStats(hero).atk * SKILLS.pinningShot.power;
  assert.deepEqual(of(events, 'damage').map((e) => [e.monster, e.amount]), [[500, Math.round(damage)], [501, Math.round(damage * PASSIVES.piercing.share * (1 - HOG))]]);
  assert.deepEqual([of(events, 'mark').map((e) => e.monster), monsters[1].markedFor], [[500], 0]);
});

test('wounds are a part of what got through, and marks and cracks do not count again while it bleeds', () => {
  const { perSecond, time } = PASSIVES.openWounds;
  const { game, hero, monster } = alone('rogue', { equipped: ['weakSpot'] });
  const through = heroStats(hero).atk * SKILLS.weakSpot.power * 2 * (1 - BOSS);
  cast(game, hero, 0);
  hero.echoes = []; // without the shadow, which hits a moment later
  close(monster.wounds[0].perSecond, through * perSecond);
  mark(monster);
  const before = monster.hp;
  assert.ok(of(run(game, time + 0.5), 'damage').every((e) => e.bleed));
  assert.ok(Math.abs(before - monster.hp - through * perSecond * time) < 0.01);
});

test('Blood Thirst and critical hits heal by the damage that got through', () => {
  const healed = (cls, armored, random) => {
    const { game, hero } = alone(cls, { kinds: [armored ? 'oldStump' : 'mossling'], level: 1, random });
    hero.hp = maxHp(hero) * 0.9;
    const before = hero.hp;
    blow(game, hero);
    return hero.hp - before;
  };
  for (const [cls, random] of [['berserker', () => 0.99], ['rogue', () => 0]]) {
    assert.ok(healed(cls, false, random) > 0, cls);
    close(healed(cls, true, random), healed(cls, false, random) * (1 - BOSS));
  }
});

test('the chest has no armor and takes no effects, and new monsters start without any', () => {
  const { game, hero } = alone('archer', { equipped: ['pinningShot'] });
  game.monsters = [];
  game.chest.here = { id: 900, x: hero.x + 100, hits: 0, dropIn: 0 };
  hero.attackIn = 0;
  const events = run(game, 2);
  assert.ok(of(events, 'chesthit').length > 0);
  assert.equal(of(events, 'mark').length + of(events, 'crack').length + of(events, 'shatter').length, 0);
  restartStage(game);
  spawnFight(game);
  for (const m of game.monsters) assert.deepEqual([m.cracks, m.cracksFor, m.markedFor, m.frozenFor, m.chilledFor], [0, 0, 0, 0, 0]);
});

// ---------- ice ----------

// Everybody who can burst ice with one blow, and how hard that hit is before armor and mark.
const bursters = [['mage', 'sparkRing'], ['mage', 'fallingStar'], ['archer', 'longShot'], ['rogue', 'weakSpot'], ['berserker', 'recklessBlow'], ['hunter', 'powderFlask']];
const power = (hero, id) => heroStats(hero).atk * SKILLS[id].power * (SKILLS[id].crit ? 2 : 1);
const bursts = (events) => of(events, 'damage').filter((e) => e.burst).map(({ dealt, ...e }) => e);

test('Frost Nap freezes normal monsters and only slows a boss, and never bursts its own ice', () => {
  const { game, hero, monsters: [moss, boss] } = alone('mage', { equipped: ['frostNap'], kinds: ['mossling', 'oldStump'], at: [40, 60] });
  for (const m of [moss, boss]) m.stunFor = 0;
  const events = cast(game, hero, 0.4);
  assert.ok(moss.frozenFor > FREEZE.time - 0.5 && moss.stunFor > FREEZE.time - 0.5 && moss.chilledFor === 0);
  assert.ok(boss.chilledFor > CHILL.time - 0.5 && boss.stunFor <= 0 && boss.frozenFor === 0);
  tapSkill(game, 'mage', 'frostNap'); // by itself it waits until the ice is gone
  const again = cast(game, hero, 0.4);
  assert.equal(of([...events, ...again], 'shatter').length, 0);
  assert.ok(moss.frozenFor > FREEZE.time - 0.5, 'freezing again renews the ice');
  run(game, FREEZE.time);
  assert.deepEqual([moss.frozenFor, moss.stunFor <= 0], [0, true]);
  assert.deepEqual([FREEZE, CHILL, SHATTER], [{ time: 3, rest: 3 }, { slower: 0.4, time: 8, rest: 3 }, { share: 1, boss: 1, reach: 80 }]);
});

test('a chilled boss walks and attacks slower, for its time only', () => {
  const walked = (chilledFor) => {
    const { game, monster } = alone('mage', { at: [200] });
    Object.assign(monster, { stunFor: 0, chilledFor, attackIn: 1 });
    const { x } = monster;
    game.heroes[0].castIn = 1e9;
    run(game, 0.5);
    return [x - monster.x, 1 - monster.attackIn];
  };
  const [plain, slow] = [walked(0), walked(5)];
  plain.forEach((amount, i) => close(slow[i], amount * (1 - CHILL.slower)));
  const monster = { kind: 'oldStump', boss: true, ...noEffects() };
  freeze(monster);
  fadeEffects(monster, CHILL.time - 0.1);
  assert.ok(paceOf(monster) < 1);
  fadeEffects(monster, 0.1);
  assert.equal(paceOf(monster), 1);
});

test('six skills burst ice: the whole hit again for everything close by, once, and the daze stays', () => {
  assert.deepEqual(Object.keys(SKILLS).filter((id) => SKILLS[id].shatters).sort(), bursters.map(([, id]) => id).sort());
  assert.deepEqual(Object.keys(SKILLS).filter((id) => SKILLS[id].freeze), ['frostNap', 'frostTrap', 'winterGround']);
  for (const [cls, id] of bursters) {
    // The third one is out of reach of the ice, and the skill hits nobody but the first or everybody around it.
    const { game, hero, monsters } = alone(cls, { equipped: [id], kinds: ['mossling', 'mossling', 'mossling'], at: [40, 40 + SHATTER.reach, 41 + 2 * SHATTER.reach], level: 9 });
    monsters[0].frozenFor = 1e6;
    const events = cast(game, hero, 1.2);
    const burst = Math.round(power(hero, id) * SHATTER.share);
    assert.deepEqual(of(events, 'shatter'), [{ type: 'shatter', monster: 500, x: monsters[0].x, radius: SHATTER.reach }], id);
    assert.deepEqual(bursts(events), [0, 1].map((i) => ({ type: 'damage', monster: 500 + i, amount: burst, x: monsters[i].x, burst: true })), id);
    assert.ok(monsters[0].frozenFor === 0 && monsters[0].stunFor > 1, id);
    assert.equal(of(cast(game, hero, 1.2), 'shatter').length, 0, `${id}: every ice bursts once`);
  }
});

test('other hits leave the ice whole, and so does an arrow that flies on', () => {
  const { game, hero, monster } = alone('fighter', { equipped: ['wideSweep'], kinds: ['mossling'] });
  monster.frozenFor = 1e6;
  assert.equal(of([...blow(game, hero), ...cast(game, hero, 0)], 'shatter').length, 0);
  const arrow = alone('archer', { equipped: ['longShot'], kinds: ['mossling', 'mossling'], at: [100, 220] });
  arrow.monsters[1].frozenFor = 1e6;
  const events = cast(arrow.game, arrow.hero, 1.5);
  assert.deepEqual([of(events, 'damage').length, of(events, 'shatter').length, arrow.monsters[1].frozenFor > 1], [2, 0, true]);
});

test('several blocks of ice burst together, but each monster is hurt by it once, and a burst breaks no other ice', () => {
  const { game, hero, monsters } = alone('mage', { equipped: ['sparkRing'], kinds: ['mossling', 'mossling', 'mossling'], at: [40, 70, 145] });
  for (const m of monsters) m.frozenFor = 1e6;
  const events = cast(game, hero, 0.5);
  assert.deepEqual(of(events, 'shatter').map((e) => e.monster), [500, 501]);
  assert.deepEqual(bursts(events).map((e) => e.monster), [500, 501, 502]);
  assert.ok(monsters[2].frozenFor > 1, 'only hurt by the burst');
});

test('a chilled boss takes one burst for each chill, and it hurts nobody else', () => {
  const { game, hero, monsters: [boss, moss] } = alone('rogue', { equipped: ['weakSpot'], kinds: ['oldStump', 'mossling'], at: [40, 60] });
  freeze(boss);
  const events = cast(game, hero, 0);
  assert.deepEqual(of(events, 'shatter').map((e) => [e.monster, e.radius]), [[500, SHATTER.reach]]);
  assert.deepEqual(bursts(events).map((e) => [e.monster, e.amount]), [[500, Math.round(power(hero, 'weakSpot') * SHATTER.boss * (1 - BOSS))]], 'the crack of the same hit does not count yet');
  assert.deepEqual([moss.hp, boss.chilledFor > 1], [1e12, true], 'it stays slow');
  assert.equal(of(cast(game, hero, 0), 'shatter').length, 0);
  freeze(boss);
  assert.equal(of(cast(game, hero, 0), 'shatter').length, 1);
});

test('a boss next to bursting ice is hurt once, and keeps the burst of its own chill for later', () => {
  const { game, hero, monsters: [moss, boss] } = alone('mage', { equipped: ['sparkRing'], kinds: ['mossling', 'oldStump'], at: [40, 60] });
  moss.frozenFor = 1e6;
  freeze(boss);
  const events = cast(game, hero, 0.5);
  assert.deepEqual([of(events, 'shatter').length, bursts(events).map((e) => e.monster)], [1, [500, 501]]);
  assert.deepEqual(of(cast(game, hero, 0.5), 'shatter').map((e) => e.monster), [501]);
});

test('ice also bursts when the hit defeats its monster, and every target has its own armor and mark', () => {
  const { game, hero, monsters: [moss, hog, bat] } = alone('rogue', { equipped: ['weakSpot'], kinds: ['mossling', 'bramblehog', 'cinderBat'], at: [40, 60, 80] });
  Object.assign(moss, { hp: 1, frozenFor: 2 });
  mark(bat);
  const events = cast(game, hero, 0);
  const burst = power(hero, 'weakSpot') * SHATTER.share;
  assert.equal(of(events, 'defeat').length, 1);
  assert.deepEqual(bursts(events).map((e) => [e.monster, e.amount]), [[501, Math.round(burst * (1 - HOG))], [502, Math.round(burst * (1 + MARK.more))]]);
  assert.deepEqual([hog, bat].map((m) => [m.wounds.length, m.cracks]), [[0, 0], [0, 0]], 'a burst leaves nothing behind');
});

test('a burst heals nobody, and a monster that falls to it is cleared and paid like any other', () => {
  const healed = (frozenFor) => {
    const { game, hero, monsters } = alone('berserker', { equipped: ['recklessBlow'], kinds: ['mossling', 'mossling'], at: [40, 60], level: 20 });
    hero.hp = maxHp(hero) * 0.5;
    monsters[0].hp = monsters[1].hp = 1000;
    monsters[0].frozenFor = frozenFor;
    return of(cast(game, hero, 0), 'heal');
  };
  assert.deepEqual(healed(2), healed(0));
  const { game, hero, monsters } = alone('archer', { equipped: ['longShot'], kinds: ['mossling', 'mossling'], at: [40, 60], level: 9 });
  monsters[0].frozenFor = 1e6;
  monsters[1].hp = 1;
  const { gold } = game;
  assert.deepEqual(of(cast(game, hero), 'defeat').map((e) => e.monster), [501]);
  assert.ok(game.gold > gold);
});

test('on Auto the mage freezes first and bursts the ice alone, wherever the skills are on the bar. Taps keep their order', () => {
  for (const equipped of [['sparkRing', 'frostNap'], ['frostNap', 'sparkRing']]) {
    const { game, monster } = alone('mage', { equipped, kinds: ['mossling'] });
    monster.stunFor = 0;
    const events = run(game, 2);
    assert.deepEqual(of(events, 'skill').map((e) => e.skill), ['frostNap', 'sparkRing']);
    assert.equal(of(events, 'shatter').length, 1);
  }
  const { game } = alone('mage', { equipped: ['frostNap', 'sparkRing'], kinds: ['mossling'] });
  game.auto = false;
  tapSkill(game, 'mage', 'sparkRing');
  tapSkill(game, 'mage', 'frostNap');
  assert.deepEqual(of(run(game, 2), 'skill').map((e) => e.skill), ['sparkRing', 'frostNap']);
});

// ---------- the texts ----------

test('the skill texts have the real numbers and are short enough for a phone', () => {
  const says = (id, ...parts) => { for (const part of parts) assert.ok(SKILLS[id].about.includes(part), `${id}: ${part}`); assert.ok(SKILLS[id].about.length <= 130, id); };
  const each = `${CRACKS.each * 100}%`;
  const most = `up to ${CRACKS.most} cracks`;
  says('shieldBump', `Dazes for ${SKILLS.shieldBump.stun}s`, `${BOSS * 100}% armor`, each, `${CRACKS.time}s`, most);
  says('shieldBump', `makes ${SKILLS.shieldBump.cracks} cracks`);
  const ice = `${SHATTER.share * 100}% of the hit`;
  says('frostNap', `Freezes a group for ${FREEZE.time}s`, `${CHILL.slower * 100}% slower for ${CHILL.time}s`);
  says('sparkRing', ice, 'chilled boss takes it too');
  assert.equal(SHATTER.boss, SHATTER.share, 'the text says a boss takes the same');
  for (const [, id] of bursters) says(id, 'Bursts ice', ice);
  says('weakSpot', each, `${CRACKS.time}s`, most);
  says('recklessBlow', `${SKILLS.recklessBlow.cost * 100}% of max HP`, `${CRACKS.each * SKILLS.recklessBlow.cracks * 100}% armor gone`, `${CRACKS.time}s`);
  says('pinningShot', `${SKILLS.pinningShot.stun}s`, `${MARK.more * 100}% more damage`, `${MARK.time}s`);
});

// ---------- old saves: two skills of the archer and two of the mage changed places ----------

const old = (cls, level, equipped, manual = []) => sanitise({ stage: 11, cleared: 10, heroes: { [cls]: { level, equipped, manual } } }).heroes[cls];

test('the skills of every class are in the order in which they are learned', () => {
  for (const cls of Object.keys(CLASSES)) {
    const levels = skillsOf(cls).map((id) => SKILLS[id].level);
    assert.deepEqual(levels, [...levels].sort((a, b) => a - b), cls);
  }
  assert.deepEqual(['pinningShot', 'arrowRain', 'frostNap', 'lanternCircle'].map((id) => SKILLS[id].level), [8, 14, 12, 20]);
});

test('an old bar with a skill that is learned later now: another one takes its place, everything else stays', () => {
  assert.deepEqual(old('archer', 10, ['arrowRain', 'longShot', null, null]).equipped, ['pinningShot', 'longShot', null, null]);
  assert.deepEqual(old('mage', 15, ['warmGlow', 'lanternCircle', null, 'sparkRing']).equipped, ['warmGlow', 'frostNap', null, 'sparkRing']);
  assert.deepEqual(old('archer', 14, ['arrowRain', 'longShot', 'pinningShot', null]).equipped, ['arrowRain', 'longShot', 'pinningShot', null], 'nothing changes');
  assert.deepEqual(old('archer', 7, ['longShot', 'arrowRain', null, null]).equipped, ['longShot', null, null, null], 'nothing left to put there');
  assert.equal(SAVE_VERSION, 31, 'an older page must not save over the new skill levels, or throw the hunter away');
});

test('the Manual mark of a skill that is gone goes with it, and the result reads the same again', () => {
  const hero = old('mage', 15, ['lanternCircle', 'warmGlow', null, null], ['lanternCircle', 'warmGlow']);
  assert.deepEqual([hero.equipped, hero.manual], [['sparkRing', 'warmGlow', null, null], ['warmGlow']]);
  const once = sanitise({ stage: 11, cleared: 10, heroes: { mage: { level: 15, equipped: ['lanternCircle', 'warmGlow', null, null], manual: ['lanternCircle'] } } });
  assert.deepEqual(sanitise(JSON.parse(JSON.stringify(progressOf(newGame(once))))).heroes.mage, once.heroes.mage);
});

// ---------- dodging ----------

test('a dodged hit does nothing, and only the rogue dodges', () => {
  assert.deepEqual(Object.keys(CLASSES).filter((cls) => CLASSES[cls].dodge), ['rogue']);
  for (const cls of Object.keys(CLASSES)) {
    const game = newGame({ ...freshProgress(), lineup: [cls, ...['fighter', 'mage', 'archer', 'rogue'].filter((c) => c !== cls)].slice(0, 4), cleared: 20, heroes: Object.fromEntries(Object.keys(CLASSES).map((c) => [c, freshHero(c)])) }, () => 0);
    let dodged = 0;
    for (let i = 0; i < 900; i++) {
      step(game, 1 / 30);
      const events = takeEvents(game);
      dodged += events.filter((e) => e.type === 'dodge' && e.hero === cls).length;
      if (CLASSES[cls].dodge) assert.ok(!events.some((e) => e.type === 'damage' && e.hero === cls), cls);
    }
    if (!CLASSES[cls].dodge) assert.equal(dodged, 0, cls);
  }
});
