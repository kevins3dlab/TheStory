// What skills leave behind on a monster: cracks in its armor and the mark. Also what happens to old skill bars.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CRACKS, MARK } from '../src/data/effects.js';
import { MONSTERS } from '../src/data/monsters.js';
import { PASSIVES } from '../src/data/passives.js';
import { SKILLS } from '../src/data/skills.js';
import { maxHp, newGame, progressOf, restartStage, spawnFight, step, takeEvents } from '../src/rules/combat.js';
import { armorOf, crack, fadeEffects, getsThrough, mark, noEffects } from '../src/rules/effects.js';
import { heroStats, rageOf } from '../src/rules/levels.js';
import { skillsOf } from '../src/rules/team.js';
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
  const progress = sanitise({ cleared: 20, stage: 11, heroes: { rogue: { level }, berserker: { level } } });
  progress.lineup = [cls, ...['fighter', 'mage', 'archer'].filter((one) => one !== cls)].slice(0, 3);
  Object.assign(progress.heroes[cls], { level, equipped: [...equipped, null, null, null, null].slice(0, 4) });
  const game = newGame(progress, random);
  const [hero, ...others] = game.heroes;
  for (const h of others) Object.assign(h, { fallen: true, hp: 0, reviveIn: 1e9 });
  Object.assign(hero, { attackIn: 1e9, strongIn: 1e9 });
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
  assert.deepEqual([BOSS, HOG, CRACKS, MARK], [0.25, 0.15, { each: 0.05, most: 5, time: 10 }, { more: 0.2, time: 8 }]);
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
  for (const [cls, id, count] of [['fighter', 'shieldBump', 1], ['rogue', 'weakSpot', 1], ['berserker', 'recklessBlow', 2]]) {
    const { game, hero, monster } = alone(cls, { equipped: [id] });
    const atk = heroStats(hero).atk;
    const events = cast(game, hero, 0);
    assert.equal(of(events, 'damage')[0].amount, Math.round(atk * SKILLS[id].power * (SKILLS[id].crit ? 2 : 1) * (1 - BOSS)), id);
    assert.deepEqual(of(events, 'crack'), [{ type: 'crack', monster: 500, x: monster.x, count }], id);
    const rage = rageOf(hero).power; // the price of Reckless Blow makes the berserker angry
    assert.equal(of(blow(game, hero), 'damage')[0].amount, Math.round(atk * rage * (1 - BOSS + count * CRACKS.each)), id);
  }
  const cracking = Object.keys(SKILLS).filter((id) => SKILLS[id].cracks);
  assert.deepEqual([cracking, Object.keys(SKILLS).filter((id) => SKILLS[id].mark)], [['shieldBump', 'weakSpot', 'recklessBlow'], ['pinningShot']]);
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
  assert.equal(of(events, 'mark').length + of(events, 'crack').length, 0);
  restartStage(game);
  spawnFight(game);
  for (const m of game.monsters) assert.deepEqual([m.cracks, m.cracksFor, m.markedFor], [0, 0, 0]);
});

// ---------- the texts ----------

test('the skill texts have the real numbers and are short enough for a phone', () => {
  const says = (id, ...parts) => { for (const part of parts) assert.ok(SKILLS[id].about.includes(part), `${id}: ${part}`); assert.ok(SKILLS[id].about.length <= 130, id); };
  const each = `${CRACKS.each * 100}%`;
  const most = `up to ${CRACKS.most} cracks`;
  says('shieldBump', `Dazes for ${SKILLS.shieldBump.stun}s`, `${BOSS * 100}% armor`, each, `${CRACKS.time}s`, most);
  says('weakSpot', each, `${CRACKS.time}s`, most);
  says('recklessBlow', `${SKILLS.recklessBlow.cost * 100}% of max HP`, `${CRACKS.each * SKILLS.recklessBlow.cracks * 100}% armor gone`, `${CRACKS.time}s`);
  says('pinningShot', `${SKILLS.pinningShot.stun}s`, `${MARK.more * 100}% more damage`, `${MARK.time}s`);
});

// ---------- old saves: two skills of the archer and two of the mage changed places ----------

const old = (cls, level, equipped, manual = []) => sanitise({ stage: 11, cleared: 10, heroes: { [cls]: { level, equipped, manual } } }).heroes[cls];

test('the skills of every class are in the order in which they are learned', () => {
  for (const cls of ['fighter', 'mage', 'archer', 'rogue', 'berserker']) {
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
  assert.equal(SAVE_VERSION, 10, 'an older page must not save over the new skill levels');
});

test('the Manual mark of a skill that is gone goes with it, and the result reads the same again', () => {
  const hero = old('mage', 15, ['lanternCircle', 'warmGlow', null, null], ['lanternCircle', 'warmGlow']);
  assert.deepEqual([hero.equipped, hero.manual], [['sparkRing', 'warmGlow', null, null], ['warmGlow']]);
  const once = sanitise({ stage: 11, cleared: 10, heroes: { mage: { level: 15, equipped: ['lanternCircle', 'warmGlow', null, null], manual: ['lanternCircle'] } } });
  assert.deepEqual(sanitise(JSON.parse(JSON.stringify(progressOf(newGame(once))))).heroes.mage, once.heroes.mage);
});
