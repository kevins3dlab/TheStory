// Strong hits: a part of the automatic attacks, and never on the skill bar. Also what happens to old saves that had them there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { CHANTS } from '../src/data/passives.js';
import { SKILLS } from '../src/data/skills.js';
import { heroStats } from '../src/rules/levels.js';
import { newGame, progressOf, spawnFight, step, takeEvents, tapSkill } from '../src/rules/combat.js';
import { SLOTS, freshHero, setManual, skillsOf } from '../src/rules/team.js';
import { sanitise } from '../src/save.js';

const DT = 1 / 60;
const ALL = Object.keys(CLASSES);
const run = (game, seconds) => {
  const seen = [];
  for (let t = 0; t < seconds; t += DT) { step(game, DT); seen.push(...takeEvents(game)); }
  return seen;
};
// One hero without skills in front of a tough and harmless monster. The others are out of the way.
function alone(cls, equipped = []) {
  const start = sanitise({ stage: 21, cleared: 25, heroes: Object.fromEntries(ALL.map((one) => [one, { level: 30 }])) });
  start.lineup = [cls, ...ALL.filter((one) => one !== cls)].slice(0, 4);
  start.heroes[cls].equipped = [...equipped, null, null, null, null].slice(0, SLOTS);
  const game = newGame(start, () => 0.99);
  for (const h of game.heroes.slice(1)) Object.assign(h, { fallen: true, hp: 0, reviveIn: 1e9 });
  spawnFight(game);
  game.waves = [];
  game.monsters = [{ ...game.monsters[0], x: game.heroes[0].x + 40, hp: 1e9, maxHp: 1e9, atk: 0, stunFor: 1e9 }];
  game.helpers = []; // no bites, so no scent that makes a bolt stronger
  takeEvents(game);
  return { game, hero: game.heroes[0] };
}

test('every class has one: by itself, on its own timer, with its own numbers, on Auto and on Manual', () => {
  for (const cls of ALL) for (const auto of [true, false]) {
    const { strong } = CLASSES[cls];
    const { game, hero } = alone(cls);
    game.auto = auto;
    const seen = run(game, strong.cd * 5 - 0.5);
    assert.equal(seen.filter((e) => e.type === 'strong').length, 5, `${cls}, ${auto ? 'Auto' : 'Manual'}`);
    assert.ok(!seen.some((e) => e.type === 'skill'));
    const hits = seen.filter((e) => e.type === 'damage' && e.skill === strong.id);
    assert.equal(hits.length, 5 * (strong.hits ?? 1), cls);
    // The arrows get stronger one after the other, see Steady Eye.
    for (const e of hits) assert.ok(cls === 'archer' ? e.amount >= Math.round(heroStats(hero).atk * strong.power) : e.amount === Math.round(heroStats(hero).atk * strong.power), cls);
    // The normal attacks go on in between, only a little later after a strong hit.
    const usual = ((strong.cd * 5) / CLASSES[cls].attackEvery) * (cls === 'chanter' ? 1 + CHANTS.wind.faster : 1); // the own chant
    const attacks = seen.filter((e) => e.type === 'attack').length;
    assert.ok(attacks > usual * 0.7 && attacks <= usual + 1, `${cls}: ${attacks} of ${usual}`);
  }
});

test('the numbers are the ones these hits had as skills, so nobody got weaker or stronger by the change. The monk and the Chanter came later', () => {
  const numbers = Object.values(CLASSES).map(({ strong: { id, cd, power, hits = 1 } }) => [id, cd, power, hits]);
  assert.deepEqual(numbers, [['heavySwing', 4, 2, 1], ['emberToss', 5, 2.2, 1], ['twinArrows', 4, 1.1, 2], ['quickCuts', 4, 0.9, 2], ['thornSpit', 5, 2, 1], ['heavyBolt', 5, 2, 1], ['bigChop', 5, 2.4, 1], ['beadStrike', 4, 1.8, 1], ['fanSnap', 4, 0.9, 2]]);
});

test('it cannot be tapped or put on Manual, and is on nobody\'s bar', () => {
  for (const cls of ALL) {
    const { game, hero } = alone(cls);
    const { id } = CLASSES[cls].strong;
    assert.ok(!Object.hasOwn(SKILLS, id) && !skillsOf(cls).includes(id));
    assert.deepEqual([tapSkill(game, cls, id), setManual(hero, id, true), hero.wanted, hero.manual], [false, false, [], []]);
    assert.ok(freshHero(cls).equipped[0], `${cls} has a skill from level 1`);
  }
});

test('it never goes off together with a skill, and a chest gets normal blows only', () => {
  const { game, hero } = alone('fighter', ['shieldBump', 'wideSweep', 'groundShaker']);
  for (let t = 0; t < 60; t += DT) {
    step(game, DT);
    assert.ok(takeEvents(game).filter((e) => ['skill', 'strong'].includes(e.type)).length <= 1);
  }
  game.chest.here = { id: 7, x: hero.x + 40, hits: 0, dropIn: 0 };
  game.monsters = [];
  hero.strongIn = 0;
  const seen = [];
  while (game.chest.here) { step(game, DT); seen.push(...takeEvents(game)); if (seen.length > 5000) break; }
  assert.ok(seen.some((e) => e.type === 'chesthit') && !seen.some((e) => e.type === 'strong'));
});

// ---------- old saves ----------

const old = (cls, level, equipped, manual = []) => sanitise({ stage: 21, cleared: 25, heroes: { [cls]: { level, equipped, manual } } }).heroes[cls];

test('an old bar: the strong hit goes, the next free skill takes its place, and the others keep place and mark', () => {
  const { equipped, manual } = old('fighter', 40, ['shieldBump', 'heavySwing', 'wideSweep', 'standFirm'], ['heavySwing', 'wideSweep', 'secondWind']);
  assert.deepEqual([equipped, manual], [['shieldBump', 'shieldThrow', 'wideSweep', 'standFirm'], ['wideSweep', 'secondWind']]);
  for (const cls of ALL) {
    const { id } = CLASSES[cls].strong;
    const [a, b, c, d, e] = skillsOf(cls);
    assert.deepEqual(old(cls, 60, [id, a, b, c]).equipped, [d, a, b, c], cls);
    assert.deepEqual(old(cls, 60, [e, d, id, null]).equipped, [e, d, a, null], `${cls}: a place the player left free stays free`);
    assert.deepEqual(old(cls, 1, [id, null, null, null]).equipped, [a, null, null, null], `${cls}, level 1`);
  }
});

test('an old bar with nothing left to put there keeps a free place, which the next new skill takes', () => {
  assert.deepEqual(old('mage', 3, ['emberToss', 'warmGlow', null, null]).equipped, [null, 'warmGlow', null, null]);
  assert.deepEqual(old('rogue', 12, ['quickCuts', 'weakSpot', 'smokeCloak', 'bladeSpin']).equipped, [null, 'weakSpot', 'smokeCloak', 'bladeSpin']);
});

test('changing over happens once: the result reads the same again, and a foreign strong hit is just thrown out', () => {
  const start = { stage: 21, cleared: 25, heroes: Object.fromEntries(ALL.map((cls) => [cls, { level: 25, equipped: [CLASSES[cls].strong.id, ...skillsOf(cls).slice(0, 3)], manual: [CLASSES[cls].strong.id, skillsOf(cls)[1]] }])) };
  const once = sanitise(start);
  assert.deepEqual(sanitise(JSON.parse(JSON.stringify(once))), once);
  assert.deepEqual(sanitise(JSON.parse(JSON.stringify(progressOf(newGame(once))))).heroes, once.heroes);
  for (const cls of ALL) assert.deepEqual(once.heroes[cls].manual, [skillsOf(cls)[1]]);
  assert.deepEqual(old('fighter', 60, ['emberToss', 'shieldBump', null, null]).equipped, [null, 'shieldBump', null, null]);
});
