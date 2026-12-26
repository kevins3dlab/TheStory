// The berserker makes groups bleed, bleeding monsters feed him, and Red Harvest lets them burst (step 32).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { MONSTERS } from '../src/data/monsters.js';
import { PASSIVES } from '../src/data/passives.js';
import { SKILLS } from '../src/data/skills.js';
import { maxHp, newGame, spawnFight, step, takeEvents, tapSkill } from '../src/rules/combat.js';
import { noEffects } from '../src/rules/effects.js';
import { heroStats } from '../src/rules/levels.js';
import { openWound } from '../src/rules/passives.js';
import { freshHero, unlockSkills } from '../src/rules/team.js';
import { sanitise } from '../src/save.js';
import { infoOf } from '../src/ui/info-words.js';

const DT = 1 / 60;
const { redHarvest, openWounds, bloodThirst } = PASSIVES;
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
const harvests = (events) => of(events, 'harvest');

test('Wild Swing and Red Storm make everybody they hit bleed, for a part of the hit in total', () => {
  for (const id of ['wildSwing', 'redStorm']) {
    const { game, hero, monsters } = alone('berserker', { equipped: [id], at: [40, 60, 400] });
    const events = cast(game, hero, id);
    assert.deepEqual(monsters.map((m) => m.wounds.length), [1, 1, 0], id);
    const hit = of(events, 'damage')[0].amount;
    const again = monsters[0].wounds[0].perSecond * openWounds.time;
    assert.ok(Math.abs(again / hit - SKILLS[id].cuts) < 0.02, `${id}: ${again} of ${hit}`);
  }
  const { game, hero, monsters } = alone('berserker', { equipped: ['roar'] });
  cast(game, hero, 'roar');
  assert.equal(monsters[0].wounds.length, 0, 'not every skill');
});

test('a deeper wound of the rogue stays, and gets its time again', () => {
  const { game, hero, monsters: [m] } = alone('berserker', { equipped: ['wildSwing'] });
  for (let i = 0; i < openWounds.wounds; i++) openWound(m, 1e7);
  for (const w of m.wounds) w.left = 1;
  cast(game, hero, 'wildSwing');
  assert.equal(m.wounds.length, openWounds.wounds);
  assert.ok(m.wounds.every((w) => w.perSecond === 1e7 * openWounds.perSecond && w.left > openWounds.time - 0.1));
});

test('bleeding monsters feed him more, also past the usual limit', () => {
  const healed = (bleeding, power) => {
    const { game, hero, monsters: [m] } = alone('berserker');
    hero.hp = maxHp(hero) * (power ? 0.5 : 0.95); // a hit in a rage without gear gives too much already
    if (!power) hero.gear = {};
    hero.gear.weapon = power ? { type: 'axe', tier: 8, rank: 'legendary' } : null;
    if (bleeding) openWound(m, 1e-3);
    const before = hero.hp;
    hero.attackIn = 0;
    run(game, DT);
    return (hero.hp - before) / maxHp(hero);
  };
  near(healed(true, false) / healed(false, false), bloodThirst.feeds);
  near(healed(true, true) / healed(false, true), bloodThirst.limit);
  near(healed(true, true), heroStats({ cls: 'berserker', level: 60 }).healPerSecond * bloodThirst.limit);
});

test('Red Harvest: a bleeding monster that falls bursts, and one sets off the next', () => {
  const { game, monsters } = alone('berserker', { at: [40, 100, 160, 700] });
  for (const m of monsters) m.hp = 1;
  openWound(monsters[0], 1000);
  monsters[0].hp = 0;
  const events = run(game, 0.2);
  assert.equal(harvests(events).length, 3, 'the last one is too far away');
  assert.equal(game.monsters.length, 1);
  assert.equal(monsters[3].wounds.length, 0);
});

test('the burst leaves half of the deepest wound, and nothing happens without a wound, without the passive, or while he lies on the road', () => {
  const fall = (more, change = () => {}) => {
    const { game, hero, monsters } = alone('berserker', { at: [40, 90], ...more });
    openWound(monsters[0], 1000);
    openWound(monsters[0], 400);
    change({ hero, monsters });
    monsters[0].hp = 0;
    return [harvests(run(game, 3 * DT)).length, monsters[1].wounds.length];
  };
  assert.deepEqual(fall({}), [1, 1]);
  assert.deepEqual(fall({ level: redHarvest.level - 1 }), [0, 0]);
  assert.deepEqual(fall({}, ({ monsters }) => { monsters[0].wounds = []; }), [0, 0]);
  assert.deepEqual(fall({}, ({ hero }) => Object.assign(hero, { fallen: true, hp: 0, reviveIn: 1e9 })), [0, 0]);
  const { game, monsters } = alone('berserker', { at: [40, 90] });
  openWound(monsters[0], 1000);
  monsters[0].hp = 0;
  run(game, 3 * DT);
  near(monsters[1].wounds[0].perSecond, 1000 * openWounds.perSecond * redHarvest.spread);
});

test('a bleeding boss bursts once for each tenth of its HP, and healing it does not give the tenth twice', () => {
  const { game, monsters: [boss] } = alone('berserker', { kinds: ['oldStump'], friends: true });
  assert.ok(boss.boss);
  openWound(boss, 1e-3);
  const after = (part) => { boss.hp = boss.maxHp * part; return harvests(run(game, 2 * DT)).length; };
  assert.deepEqual([after(1), after(0.95), after(0.89), after(0.885), after(0.95), after(0.88), after(0.79), after(0.42)], [0, 0, 1, 0, 0, 0, 1, 1]);
});

test('whoever falls to a burst does not hit back, and the last drop of a wound also counts', () => {
  const { game, hero, monsters } = alone('berserker', { at: [40, 60] });
  openWound(monsters[0], 1000);
  monsters[0].hp = 0;
  Object.assign(monsters[1], { hp: 1, atk: 100, attackIn: DT * 1.5, stunFor: 0, touch: 200, reach: 200 });
  const before = hero.hp;
  assert.equal(harvests(run(game, 5 * DT)).length, 2);
  assert.ok(hero.hp >= before && !game.monsters.length);
  const { game: other, monsters: [m] } = alone('berserker');
  openWound(m, 100);
  m.hp = 100 * openWounds.perSecond * (openWounds.time - 0.5);
  assert.equal(harvests(run(other, openWounds.time + 1)).length, 1);
});

test('the cards say it with the real numbers', () => {
  const { game } = alone('berserker');
  assert.ok(infoOf(game, 'skill berserker wildSwing').rows.some(([what, much]) => what === 'Bleeding' && much.startsWith(`${SKILLS.wildSwing.cuts * 100}%`)));
  assert.match(infoOf(game, 'passive berserker redHarvest').about, /bursts each time it has lost another 10%/);
});
