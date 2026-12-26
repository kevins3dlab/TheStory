// Tapped skills, Auto and Manual, and the squad button.
import { noGear } from '../src/rules/gear.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS } from '../src/data/skills.js';
import { changeLineup, enterStage, maxHp, newGame, progressOf, spawnFight, step, takeEvents, tapSkill } from '../src/rules/combat.js';
import { startLayout } from '../src/rules/kingdom.js';
import { equip, freshProgress, setManual, skillsOf, unequip } from '../src/rules/team.js';
import { CLASSES } from '../src/data/classes.js';
import { sanitise } from '../src/save.js';
import { withLines } from '../src/rules/gear-lines.js';

const DT = 1 / 60;
const reload = (game) => newGame(sanitise(JSON.parse(JSON.stringify(progressOf(game)))));
const run = (game, seconds) => {
  const seen = [];
  for (let t = 0; t < seconds; t += DT) { step(game, DT); seen.push(...takeEvents(game)); }
  return seen;
};
const used = (events) => events.filter((e) => e.type === 'skill').map((e) => e.skill);
// One hero at level 60 with these skills, and one harmless monster this far away. The others are out of the way.
function alone(cls, equipped, { away = 40, manual = [] } = {}) {
  const progress = freshProgress();
  Object.assign(progress.heroes[cls], { level: 60, equipped: [...equipped, null, null, null, null].slice(0, 4), manual });
  const game = newGame(progress, () => 0.99);
  for (const h of game.heroes) if (h.cls !== cls) Object.assign(h, { fallen: true, hp: 0, reviveIn: 1e9 });
  const hero = game.heroes.find((h) => h.cls === cls);
  spawnFight(game);
  game.waves = [];
  game.monsters = [{ ...game.monsters[0], x: hero.x + away, hp: 1e9, maxHp: 1e9, atk: 0, stunFor: 1e9 }];
  return { game, hero, monster: game.monsters[0], tap: (id) => tapSkill(game, cls, id) };
}

test('a Manual skill never goes off by itself, and once for each tap', () => {
  const { game, hero, tap } = alone('fighter', ['shieldBump', 'wideSweep'], { manual: ['shieldBump'] });
  const before = used(run(game, 20));
  assert.ok(before.includes('wideSweep') && !before.includes('shieldBump'));
  hero.cooldowns = {};
  assert.equal(tap('shieldBump'), true);
  const after = used(run(game, 20));
  assert.equal(after[0], 'shieldBump');
  assert.equal(after.filter((id) => id === 'shieldBump').length, 1);
  assert.deepEqual(hero.wanted, []);
});

test('squad on Manual: no skill goes off without a tap, but normal attacks go on. Back on Auto, only the kept ones wait', () => {
  const { game, hero, monster, tap } = alone('fighter', ['shieldBump', 'wideSweep'], { manual: ['shieldBump'] });
  game.auto = false;
  assert.deepEqual(used(run(game, 10)), []);
  assert.ok(monster.hp < monster.maxHp, 'normal attacks have their own timer');
  tap('wideSweep');
  assert.deepEqual(used(run(game, 10)), ['wideSweep']);
  game.auto = true;
  const after = used(run(game, 10));
  assert.ok(after.includes('wideSweep') && !after.includes('shieldBump'));
  assert.deepEqual(hero.manual, ['shieldBump']);
});

test('a tapped skill waits for a target in range and for its cooldown; a second tap takes it back', () => {
  const far = alone('fighter', ['shieldBump'], { away: 400, manual: ['shieldBump'] });
  far.tap('shieldBump');
  assert.deepEqual([used(run(far.game, 1)), far.hero.wanted], [[], ['shieldBump']]);
  assert.deepEqual(used(run(far.game, 5)), ['shieldBump'], 'as soon as the fighter is close enough');

  const { game, hero, tap } = alone('fighter', ['shieldBump'], { manual: ['shieldBump'] });
  hero.cooldowns.shieldBump = 2;
  tap('shieldBump');
  assert.deepEqual(used(run(game, 1.9)), []);
  assert.deepEqual(used(run(game, 0.2)), ['shieldBump']);
  tap('shieldBump');
  tap('shieldBump');
  assert.deepEqual([hero.wanted, used(run(game, 8))], [[], []]);
});

test('taps go before automatic skills, in the order of the taps', () => {
  const { game, hero, tap } = alone('fighter', ['shieldBump', 'secondWind', 'wideSweep', 'groundShaker']);
  tap('groundShaker');
  tap('wideSweep');
  assert.deepEqual(hero.wanted, ['groundShaker', 'wideSweep']);
  assert.deepEqual(used(run(game, 2.6)), ['groundShaker', 'wideSweep', 'shieldBump']);
  // The first one is still recovering, so it does not hold up the others.
  Object.assign(hero, { castIn: 0, cooldowns: { groundShaker: 9 } });
  tap('groundShaker');
  tap('wideSweep');
  assert.equal(used(run(game, 0.1))[0], 'wideSweep');
  assert.deepEqual(hero.wanted, ['groundShaker']);
});

test('without Overflow a tapped heal is used for a small wound, but not at full HP', () => {
  for (const [cls, id] of [['mage', 'warmGlow'], ['mage', 'lanternCircle'], ['fighter', 'secondWind']]) {
    const { game, hero, tap } = alone(cls, [id]);
    hero.level = 9;
    hero.hp = maxHp(hero);
    tap(id);
    assert.deepEqual([used(run(game, 2)), hero.wanted], [[], [id]], `${id} waits at full HP`);
    hero.hp = maxHp(hero) - 0.4; // still full on the screen
    assert.deepEqual(used(run(game, 0.5)), []);
    hero.hp = maxHp(hero) - 5;
    assert.deepEqual(used(run(game, 0.1)), [id]);
    assert.equal(hero.hp, maxHp(hero));
    Object.assign(hero, { hp: maxHp(hero) - 5, castIn: 0, cooldowns: {} });
    assert.deepEqual(used(run(game, 1)), [], `${id} without a tap still waits for a bad wound`);
  }
});

test('a tapped guard is not wasted: it waits until there is somebody to guard against', () => {
  const { game, hero, monster, tap } = alone('fighter', ['standFirm'], { away: 5000, manual: ['standFirm'] });
  tap('standFirm');
  assert.deepEqual(used(run(game, 2)), []);
  monster.x = hero.x + 40;
  assert.deepEqual(used(run(game, 0.1)), ['standFirm']);
  assert.ok(hero.guardFor > 3.8);
});

test('taps are forgotten on a fall, a restart, another stage, a new line-up and when the skill is taken off', () => {
  const ways = {
    fall({ game, hero }) { hero.hp = 0; Object.assign(game.heroes[3], { fallen: false, hp: 1e6 }); step(game, DT); assert.ok(hero.fallen); },
    wipe({ game, hero }) { hero.hp = 0; run(game, 2.5); assert.ok(!hero.fallen); },
    enter({ game }) { enterStage(game, 1); },
    lineup({ game }) { changeLineup(game, ['archer', 'mage', 'fighter', 'rogue']); },
    'taken off': ({ hero }) => { unequip(hero, 0); equip(hero, 'shieldBump'); },
    'next stage': ({ game }) => { game.fight = 9; game.monsters[0].hp = 0; step(game, DT); assert.equal(game.stage, 2); },
  };
  for (const [name, way] of Object.entries(ways)) {
    const one = alone('fighter', ['shieldBump'], { away: 500, manual: ['shieldBump'] });
    one.tap('shieldBump');
    way(one);
    assert.deepEqual(one.hero.wanted, [], name);
  }
});

test('only an equipped skill of a standing hero can be tapped', () => {
  const { game, hero, tap } = alone('fighter', ['shieldBump']);
  for (const id of ['wideSweep', 'warmGlow', null, undefined, '__proto__']) assert.equal(tap(id), false, String(id));
  assert.equal(tapSkill(game, 'dragon', 'shieldBump'), false);
  assert.equal(tapSkill(game, 'mage', 'warmGlow'), false, 'fallen');
  assert.deepEqual(hero.wanted, []);
});

test('Auto or Manual stays with the skill through taking off, swapping places and reloading', () => {
  const { game, hero } = alone('fighter', ['shieldBump', 'secondWind', 'wideSweep', 'standFirm']);
  setManual(hero, 'wideSweep', true);
  setManual(hero, 'shieldBump', true);
  assert.equal(setManual(hero, 'warmGlow', true), false);
  unequip(hero, 0);
  unequip(hero, 2);
  equip(hero, 'wideSweep');
  equip(hero, 'groundShaker');
  assert.deepEqual([hero.equipped, hero.manual], [['wideSweep', 'secondWind', 'groundShaker', 'standFirm'], ['shieldBump', 'wideSweep']]);
  const again = reload(game).heroes[0];
  assert.deepEqual([again.equipped, again.manual], [hero.equipped, hero.manual]);
  setManual(hero, 'wideSweep', false);
  assert.deepEqual(hero.manual, ['shieldBump']);
});

test('a version 4 save with all auto on keeps a squad that does everything', () => {
  const v4 = (autoAll) => sanitise({ autoAll, heroes: { fighter: { level: 9, manual: ['shieldBump'] } } });
  assert.deepEqual([v4(true).auto, v4(true).heroes.fighter.manual], [true, []]);
  assert.deepEqual(v4(false).heroes.fighter.manual, ['shieldBump']);
  assert.deepEqual(sanitise({ ...v4(false), auto: true, autoAll: true }).heroes.fighter.manual, ['shieldBump'], 'only when the save is that old');
});

test('odd settings in a save are cleaned, and the order never makes a difference', () => {
  const clean = (manual, level = 60) => sanitise({ heroes: { fighter: { level, manual } } }).heroes.fighter.manual;
  assert.deepEqual(clean(['wideSweep', 'shieldBump', 'shieldBump', 'warmGlow', '__proto__', 7, null, {}]), ['shieldBump', 'wideSweep']);
  assert.deepEqual(clean(['shieldBump', 'groundShaker'], 5), ['shieldBump'], 'locked');
  for (const odd of [undefined, null, 'shieldBump', 5, {}]) assert.deepEqual(clean(odd), []);
  for (const odd of [undefined, 1, 'true', null]) assert.equal(sanitise({ auto: odd }).auto, true);
});

test('a tap or a running fight is not something new to save', () => {
  const { game, tap } = alone('fighter', ['shieldBump'], { manual: ['shieldBump'], away: 500 });
  const before = JSON.stringify(sanitise(progressOf(game)));
  tap('shieldBump');
  run(game, 1);
  assert.equal(JSON.stringify(sanitise(progressOf(game))), before);
});

// Every value here differs from a new game. If a field is added to a save, this fails until it is added here and in progressOf.
test('no saved field gets lost between the game and the save', () => {
  const item = (id, type, cls = 'witch') => withLines({ id, type, tier: 2, rank: 'epic' }, CLASSES[cls].family);
  const hero = (cls, weapon, id) => ({
    cls, level: 40, exp: 1234 + id, equipped: skillsOf(cls).slice(1, 5), manual: skillsOf(cls).slice(1, 3),
    gear: { ...noGear(), weapon: item(id, weapon), gloves: item(id + 1, 'gloves', cls), hat: item(id + 2, 'hat', cls), shoes: item(id + 3, 'shoes', cls) },
  });
  const full = {
    stage: 7, fight: 3, gold: 99, dust: 7, oil: 4, repeat: true, bag: [item(50, 'hat')], nextItem: 60, filter: { upTo: 'epic', keep: false }, cleared: 20, rewarded: 12, best: { 3: 61.5 }, began: 42.5, auto: false, chest: { count: 260, exp: 900, stage: 5 },
    kingdom: { sieges: { best: { woodcutters: 2 }, again: 1, wait: 120, army: { militia: 5, slinger: 1, shieldbearer: 1, wallbreaker: 1 } }, stock: { wood: 5, stone: 6 }, camps: { wood: 7, stone: 8 }, levels: { hall: 3, lumber: 2, quarry: 2, store: 2, bossGate: 2, barracks: 3, yard: 2, camp: 3, watchtower: 2, watchtower2: 1, watchtower3: 3, cannon: 2, cannon2: 1, wall: 3 }, workers: 2, works: [{ id: 'store', until: 1e12 }, { id: 'yard', until: 2e12 }], layout: { ...startLayout(), watchtower: { x: 21, y: 21 } } },
    raids: { drownedBell: { wait: 120, owed: 2, best: { 1: 99.5 }, wins: { 1: 4 } } },
    lineup: ['archer', 'mage', 'fighter', 'rogue'], heroes: { fighter: hero('fighter', 'sword', 1), mage: hero('mage', 'staff', 5), archer: hero('archer', 'bow', 9), rogue: hero('rogue', 'dagger', 13), witch: hero('witch', 'branch', 21), hunter: hero('hunter', 'crossbow', 25), berserker: hero('berserker', 'axe', 17), monk: hero('monk', 'fists', 29), chanter: hero('chanter', 'fans', 33) },
  };
  const compare = (value, fresh, path) => {
    assert.deepEqual(Object.keys(value).sort(), Object.keys(fresh).sort(), path);
    for (const key of Object.keys(fresh)) {
      if (path === 'save' && key === 'heroes') for (const cls of Object.keys(fresh.heroes)) compare(value.heroes[cls], fresh.heroes[cls], cls);
      else if (key !== 'cls') assert.notDeepEqual(value[key], fresh[key], `${path}.${key} is still as in a new game`);
    }
  };
  compare(full, freshProgress(), 'save');
  const saved = structuredClone(full);
  for (const one of Object.values(saved.heroes)) delete one.cls; // the save knows it from the name in front
  assert.deepEqual(progressOf(newGame(full)), saved);
  assert.deepEqual(sanitise(JSON.parse(JSON.stringify(full))), full);
  assert.ok(Object.values(full.heroes).flatMap((h) => h.equipped).every((id) => SKILLS[id]));
});
