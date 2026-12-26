// The seven skills of level 26: what each promises, a boss alone, hand against Auto, ends in the middle, and saves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { GROUND, PIN } from '../src/data/effects.js';
import { HELPERS } from '../src/data/helpers.js';
import { MONSTERS } from '../src/data/monsters.js';
import { PASSIVES } from '../src/data/passives.js';
import { SKILLS } from '../src/data/skills.js';
import { changeLineup, maxHp, newGame, progressOf, restartStage, spawnFight, startRaid, step, takeEvents, tapSkill, tapUltimate } from '../src/rules/combat.js';
import { freeze, noEffects, paceOf } from '../src/rules/effects.js';
import { heroStats } from '../src/rules/levels.js';
import { noStagger } from '../src/rules/stagger.js';
import { SLOTS, freshHero, skillsOf, unlockSkills } from '../src/rules/team.js';
import { noTricks } from '../src/rules/tricks.js';
import { SAVE_VERSION, sanitise } from '../src/save.js';
import { seeded } from './simulate.js';

const DT = 1 / 60;
const NEW = Object.keys(SKILLS).filter((id) => SKILLS[id].level === 26);
const of = (events, type) => events.filter((e) => e.type === type);
const copy = (value) => JSON.parse(JSON.stringify(value));
const near = (a, b, what = '') => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${what} ${a} is not ${b}`);
const run = (game, seconds, each = () => {}) => {
  const seen = [];
  for (let t = 0; t < seconds - DT / 2; t += DT) { step(game, DT); seen.push(...takeEvents(game)); each(); }
  return seen;
};
const newOf = (cls) => NEW.find((id) => SKILLS[id].cls === cls);
// new: with the new skill on the bar, in the place of the first one.
const everybody = (level, withNew = false) => Object.fromEntries(Object.keys(CLASSES).map((cls) => {
  const hero = Object.assign(freshHero(cls), { level });
  unlockSkills(hero, 1);
  if (withNew) hero.equipped[1] = newOf(cls);
  return [cls, hero];
}));

// One hero with one skill, in front of harmless monsters that stand still. The hero does nothing but that skill.
// friends: the others stand there too, and do nothing.
function facing(id, { kinds = ['mossling'], at = [40, 75, 110, 145], friends = false, bar = [id], hp = 1e9 } = {}) {
  const { cls } = SKILLS[id];
  const others = ['fighter', 'mage', 'archer', 'rogue'].filter((one) => one !== cls).slice(0, 3);
  const progress = sanitise({ stage: 10, cleared: 25, lineup: [cls, ...others], heroes: everybody(40) });
  progress.heroes[cls].equipped = [...bar, null, null, null, null].slice(0, SLOTS);
  progress.kingdom.levels.bossGate = 1;
  const game = newGame(progress, () => 0.99);
  const [hero, ...rest] = game.heroes;
  Object.assign(hero, { attackIn: 1e9, strongIn: 1e9 });
  for (const h of rest) Object.assign(h, friends ? { attackIn: 1e9, strongIn: 1e9, castIn: 1e9 } : { fallen: true, hp: 0, reviveIn: 1e9 });
  spawnFight(game);
  game.waves = [];
  game.monsters = kinds.map((kind, i) => {
    const boss = !!MONSTERS[kind].boss;
    return { ...game.monsters[0], ...noEffects(), ...noTricks(kind), ...noStagger(boss), id: 500 + i, kind, boss, touch: boss ? 50 : 24, reach: boss ? 50 : 90, x: hero.x + at[i], hp: hp + i, maxHp: hp + i, atk: 0, stunFor: 1e9 };
  });
  for (const helper of game.helpers) helper.attackIn = 1e9;
  takeEvents(game);
  const tap = (skill = id) => tapSkill(game, cls, skill);
  const cast = (seconds = 1, byHand = true, skill = id) => {
    Object.assign(hero, { cooldowns: {}, castIn: 0 });
    if (byHand) tap(skill);
    const events = run(game, DT);
    hero.castIn = 1e9;
    return [...events, ...run(game, seconds)];
  };
  return { game, hero, rest, monsters: game.monsters, first: game.monsters[0], cast, tap };
}
const hits = (events, id) => of(events, 'damage').filter((e) => e.skill === id);
const used = (events, id) => of(events, 'skill').filter((e) => e.skill === id).length;

test('every class has one at level 26, with a cooldown from 11 to 18 seconds and words with the real numbers that fit a phone', () => {
  assert.deepEqual(NEW.map((id) => SKILLS[id].cls).sort(), Object.keys(CLASSES).sort());
  for (const id of NEW) assert.ok(SKILLS[id].cd >= 11 && SKILLS[id].cd <= 18 && SKILLS[id].about.length <= 130, `${id} ${SKILLS[id].about.length}`);
  const says = (id, ...parts) => { for (const part of parts) assert.ok(SKILLS[id].about.includes(part), `${id}: ${part}`); };
  const part = (n) => `${Math.round(n * 100)}%`;
  const { lanternBanner: banner, emberRain: ember, whistlingArrow: arrow, bloodOath: oath, goodBadger: badger, swampGround: swamp } = SKILLS;
  says('lanternBanner', `${banner.time}s`, `${part(banner.shelters)} less damage`);
  says('emberRain', `${ember.time}s`, 'twice a second');
  assert.equal(ember.every, 0.5);
  says('whistlingArrow', `${arrow.sticks.time}s`, `${part(arrow.sticks.share)} of all damage`);
  says('bloodOath', `${part(oath.oath.faster)} faster`, `${oath.oath.time}s`, `above ${part(oath.above)}`);
  says('goodBadger', `${badger.pins.time}s`, `${part(PIN.slower)} slower`);
  says('swampGround', `${swamp.time}s`, `${Math.round(swamp.time / swamp.every)} times`, `${part(swamp.slow)} slower, a boss ${part(swamp.bossSlow)}`);
});

test('by hand each goes off for a single small monster, a boss alone is always worth it, and nobody goes off without a target', () => {
  for (const id of NEW) {
    assert.equal(used(facing(id).cast(), id), 1, `${id} by hand`);
    assert.equal(used(facing(id, { hp: 5 }).cast(0), id), 1, `${id} by hand on a weak one`);
    if (SKILLS[id].worth) assert.equal(used(facing(id, { kinds: ['oldStump'], hp: 5 }).cast(0, false), id), 0, `${id} is not wasted by itself`);
    const boss = facing(id, { kinds: ['oldStump'] });
    assert.equal(used(boss.cast(1.5, false), id), 1, `${id} for a boss`);
    if (!['counterStance', 'secondVoice'].includes(id)) assert.ok(boss.first.hp < boss.first.maxHp && boss.first.stagger.fill > 0, `${id} hurts it and fills its bar`);
    const far = facing(id, { at: [600] });
    assert.equal(used(far.cast(0.2), id), 0, `${id} without a target`);
    assert.deepEqual(far.hero.wanted, [id], 'the tap waits');
  }
  for (const id of NEW.filter((one) => SKILLS[one].group)) {
    assert.equal(used(facing(id).cast(0, false), id), 0, `${id} waits for a group`);
    assert.equal(used(facing(id, { kinds: Array(SKILLS[id].group).fill('mossling') }).cast(0, false), id), 1, `${id} for a group`);
  }
});

test('each use fills the bar of the ultimate like any other skill', () => {
  for (const id of NEW) {
    const one = facing(id, { kinds: ['oldStump'] });
    const idle = facing(id, { kinds: ['oldStump'] });
    one.cast(0);
    idle.hero.castIn = 1e9;
    run(idle.game, DT);
    assert.ok(one.hero.ult.charge > idle.hero.ult.charge, id);
  }
});

test('by itself nobody lays a third thing on the ground, by hand it always goes', () => {
  for (const id of ['lanternBanner', 'emberRain', 'swampGround']) for (const byHand of [true, false]) {
    const { game, cast } = facing(id, { kinds: ['oldStump'] });
    game.fields = Array.from({ length: GROUND.most }, (_, i) => ({ id: 900 + i, skill: 'iceLantern', x: 0, radius: 1, left: 9, all: 9, every: 1, next: 1, hit: null }));
    assert.equal(used(cast(0, byHand), id), byHand ? 1 : 0, `${id} ${byHand}`);
  }
});

// ---------- Lantern Banner ----------

test('the banner is rammed in with one hit, stands for its time, and friends near it take less damage', () => {
  const { game, hero, rest, first, cast } = facing('lanternBanner', { kinds: ['oldStump'], friends: true });
  const { radius, time, ram, shelters } = SKILLS.lanternBanner;
  const events = cast(0);
  const [field] = game.fields;
  assert.deepEqual([field.skill, field.radius, field.all], ['lanternBanner', radius, time]);
  const [impact] = of(events, 'impact');
  assert.deepEqual([impact.skill, impact.radius, impact.x], ['lanternBanner', ram.radius, field.x]);
  assert.equal(of(events, 'skill')[0].toX, field.x);
  assert.equal(hits(events, 'lanternBanner')[0].amount, Math.round(heroStats(hero).atk * ram.power * (1 - first.boss * MONSTERS.oldStump.armor)));
  const [friend] = rest;
  hero.hp = maxHp(hero) * 0.2; // too hurt himself to step in, see Bodyguard
  const takes = (guard) => {
    Object.assign(friend, { x: field.x - 30, hp: maxHp(friend), guard, guardFor: guard ? 9 : 0, guardBy: null });
    Object.assign(first, { x: friend.x + 10, stunFor: 0, attackIn: 0, atk: 40 });
    const [hurt] = of(run(game, DT), 'damage').filter((e) => e.hero === friend.cls);
    first.stunFor = 1e9;
    return hurt.amount;
  };
  const full = 40 * (1 - heroStats(friend).block);
  assert.equal(takes(0), Math.round(full * (1 - shelters)));
  assert.equal(takes(0.5), Math.round(full * 0.5), 'with a guard only the stronger counts');
  assert.equal(takes(0.1), Math.round(full * (1 - shelters)));
  const all = run(game, time);
  assert.deepEqual([game.fields, hits(all, 'lanternBanner').length], [[], 0], 'it hits only once');
  assert.equal(takes(0), Math.round(full));
});

test('the banner covers everybody who fights beside the fighter, also the archer', () => {
  const { game, hero, first, cast } = facing('lanternBanner', { kinds: ['oldStump'], at: [55], friends: true });
  const archer = game.heroes.find((h) => h.cls === 'archer');
  archer.x = first.x - CLASSES.archer.range;
  cast(0);
  assert.ok(Math.abs(game.fields[0].x - archer.x) <= game.fields[0].radius && game.fields[0].x >= hero.x);
});

// ---------- Ember Rain ----------

test('Ember Rain hurts everybody on it twice a second and leaves the ice alone', () => {
  const { radius, time, every, power } = SKILLS.emberRain;
  const { game, hero, monsters, cast } = facing('emberRain', { kinds: Array(3).fill('mossling'), at: [60, 100, 60 + radius + 20] });
  freeze(monsters[0]);
  const events = cast(1);
  assert.ok(monsters[0].frozenFor > 0);
  const all = [...events, ...run(game, time)];
  const mine = hits(all, 'emberRain');
  assert.deepEqual([500, 501, 502].map((id) => mine.filter((e) => e.monster === id).length), [time / every, time / every, 0]);
  assert.equal(mine[0].amount, Math.round(heroStats(hero).atk * power));
  assert.deepEqual([of(all, 'impact').length, of(all, 'shatter').length, game.fields], [0, 0, []]);
});

// ---------- Whistling Arrow ----------

test('the arrow goes for the boss first, collects a share of all damage and blows up with it', () => {
  const { game, hero, monsters, cast } = facing('whistlingArrow', { kinds: ['mossling', 'oldStump', 'mossling'], at: [60, 120, 180] });
  const { time, share, most, power, radius } = SKILLS.whistlingArrow.sticks;
  const { atk } = heroStats(hero);
  cast(0.5);
  const boss = monsters[1];
  assert.deepEqual([boss.arrow.all, boss.arrow.part, monsters[0].arrow], [time, 0, null], 'the hit of the arrow itself does not count');
  Object.assign(boss, { poison: { stacks: 1, left: 9, doses: [{ power: atk, perSecond: atk }], due: 0, tickIn: 0.1 } });
  run(game, 0.2);
  assert.ok(boss.arrow.part > 0, 'poison counts too');
  const { part } = boss.arrow;
  near(part, (atk * 0.1 * share) / (atk * most), 'part');
  boss.poison = null;
  const events = run(game, time);
  const [blow] = of(events, 'arrowburst');
  assert.deepEqual([blow.skill, blow.monster, blow.x, blow.radius, blow.part, blow.amount], ['whistlingArrow', 501, boss.x, radius, part, Math.round(atk * power + part * atk * most)]);
  assert.equal(boss.arrow, null);
  const mine = hits(events, 'whistlingArrow');
  assert.deepEqual(mine.map((e) => e.monster), [500, 501, 502]);
  assert.equal(mine[1].amount, Math.round(atk * power * (1 - MONSTERS.oldStump.armor) + part * atk * most));
});

test('it never collects more than its limit, and no arrow collects the blow of another', () => {
  const { game, hero, monsters, cast } = facing('whistlingArrow', { kinds: ['oldStump', 'oldStump'], at: [60, 100] });
  cast(0.5);
  const one = monsters.find((m) => m.arrow);
  const other = monsters.find((m) => m !== one);
  other.arrow = { ...one.arrow, left: 9 };
  one.arrow.part = 1;
  const events = run(game, 3);
  assert.equal(of(events, 'arrowburst').length, 1);
  assert.equal(other.arrow.part, 0);
  one.arrow = { ...other.arrow, left: 2 };
  one.poison = { stacks: 1, left: 9, doses: [{ power: 1, perSecond: 1e7 }], due: 0, tickIn: 0.1 };
  run(game, 0.5);
  assert.equal(one.arrow.part, 1);
  assert.ok(one.arrow.most <= heroStats(hero).atk * SKILLS.whistlingArrow.sticks.most + 1e-9);
});

test('when its monster falls earlier it blows up at once on those nearby, also when the archer is gone', () => {
  const { game, hero, monsters, cast } = facing('whistlingArrow', { kinds: ['mossling', 'bramblehog'], at: [60, 100], friends: true });
  cast(0.5);
  assert.ok(monsters[1].arrow, 'the strongest');
  hero.hp = 0;
  run(game, DT);
  monsters[1].hp = 0;
  const events = run(game, DT);
  assert.deepEqual([of(events, 'arrowburst').length, of(events, 'defeat').length, hits(events, 'whistlingArrow').map((e) => e.monster)], [1, 1, [500]]);
  const weak = facing('whistlingArrow', { kinds: ['bramblehog', 'mossling'], at: [60, 90] });
  Object.assign(weak.first, { hp: 1, maxHp: 1e10 });
  assert.equal(of(weak.cast(1), 'arrowburst').length, 1, 'the arrow itself can fell it');
});

// ---------- Trade Places ----------

test('she runs through the group and is back at once, and the shadow cuts as hard a moment later', () => {
  const { hero, monsters, cast } = facing('tradePlaces', { kinds: Array(3).fill('mossling'), at: [40, 75, 110] });
  const { x } = hero;
  const events = cast(1);
  const [trade] = of(events, 'trade');
  near(trade.toX, x + 110 + SKILLS.tradePlaces.trades);
  assert.deepEqual([hero.x, trade.x], [x, x]);
  const own = hits(events, 'tradePlaces');
  const shadow = of(events, 'damage').filter((e) => e.pair === 'twin');
  assert.deepEqual([own.map((e) => e.monster), shadow.map((e) => e.monster)], [[500, 501, 502], [500, 501, 502]]);
  assert.equal(own[0].amount, shadow[0].amount);
  assert.equal(of(events, 'twin')[0].trade, true);
  assert.ok(monsters.every((m) => !m.wounds.length));
});

test('never past a boss and never off the screen, and both cuts still land in full. With a solid shadow it is not more', () => {
  const boss = facing('tradePlaces', { kinds: ['mossling', 'oldStump'], at: [40, 100] });
  const events = boss.cast(1);
  assert.equal(of(events, 'trade')[0].toX, boss.hero.x + 50);
  assert.equal(of(events, 'damage').filter((e) => e.monster === 501).length, 2);
  const edge = facing('tradePlaces', { kinds: ['mossling', 'mossling'], at: [40, 120] });
  edge.game.camera -= 180;
  const { camera } = edge.game;
  assert.ok(of(edge.cast(0), 'trade')[0].toX - camera <= 410);
  const left = facing('tradePlaces', { at: [-40] });
  assert.ok(of(left.cast(0), 'trade')[0].toX < left.hero.x);
  const solid = facing('tradePlaces', { kinds: ['oldStump'] });
  solid.hero.twinFor = 9;
  const [a, b] = of(solid.cast(1), 'damage');
  assert.equal(a.amount, b.amount);
});

// ---------- Blood Oath ----------

test('Blood Oath starts with a cut, makes only the normal attacks faster, and ends', () => {
  const count = (oath) => {
    const { game, hero, cast } = facing('bloodOath', { kinds: ['oldStump'] });
    if (oath) {
      assert.equal(hits(cast(0), 'bloodOath').length, 1);
      near(hero.oathFor, SKILLS.bloodOath.oath.time);
    }
    Object.assign(hero, { attackIn: 0, castIn: 1e9 });
    const n = of(run(game, SKILLS.bloodOath.oath.time), 'attack').length;
    assert.ok(hero.oathFor < DT);
    return n;
  };
  assert.ok(count(true) / count(false) > 1.3, `${count(true)} and ${count(false)}`);
});

test('others cannot heal the berserker meanwhile, but shields, own hits and the last stand still work', () => {
  const { game, hero, rest, cast } = facing('bloodOath', { kinds: ['oldStump'], friends: true, bar: ['bloodOath', 'bloodFeast'] });
  cast(0);
  const mage = rest.find((h) => h.cls === 'mage');
  const healed = (events, cls = 'berserker') => of(events, 'heal').filter((e) => e.hero === cls).length;
  const help = (id, byHand) => {
    Object.assign(mage, { cooldowns: {}, castIn: 0, equipped: [id, null, null, null] });
    if (byHand) tapSkill(game, 'mage', id);
    const events = run(game, DT);
    mage.castIn = 1e9;
    return events;
  };
  hero.hp = maxHp(hero) * 0.3;
  for (const id of ['warmGlow', 'lanternCircle']) assert.equal(used(help(id, false), id), 0, `${id} is not wasted on the oath`);
  const events = help('lanternCircle', true);
  assert.deepEqual([healed(events), hero.shield.amount > 0], [0, true]);
  rest[0].hp = maxHp(rest[0]) * 0.5;
  assert.equal(healed(help('warmGlow', false), rest[0].cls), 1, 'it goes to somebody it can heal');
  game.light = { left: 2, all: 2, next: DT, part: 0.05, by: 'mage' };
  assert.equal(healed(run(game, DT)), 0, 'nor by the light');
  game.light = null;
  assert.ok(healed(cast(0, true, 'bloodFeast')) > 0, 'the own hit heals');
  Object.assign(hero, { hp: 0, shield: null, standIn: 0 });
  assert.equal(of(run(game, DT), 'stand').length, 1);
  assert.ok(hero.hp > 1 && hero.oathFor > 0);
  hero.oathFor = 0;
  hero.hp = maxHp(hero) * 0.3;
  assert.equal(healed(help('warmGlow', false)), 1, 'afterwards everything heals again');
});

test('by itself only with enough HP, by hand always', () => {
  for (const byHand of [true, false]) {
    const { hero, cast } = facing('bloodOath', { kinds: ['oldStump'] });
    hero.hp = maxHp(hero) * SKILLS.bloodOath.above * 0.9;
    assert.equal(used(cast(0, byHand), 'bloodOath'), byHand ? 1 : 0);
  }
});

// ---------- Swamp ----------

test('the swamp adds a poison with every small hit and slows, never past the limits of both', () => {
  const { time, every, slow, bossSlow } = SKILLS.swampGround;
  const { game, monsters, cast } = facing('swampGround', { kinds: ['mossling', 'oldStump'], at: [60, 100] });
  const events = cast(0.1);
  assert.deepEqual([of(events, 'impact').length, monsters.map((m) => m.poison)], [0, [null, null]]);
  near(paceOf(monsters[0]), 1 - slow);
  near(paceOf(monsters[1]), 1 - bossSlow);
  game.fields.push({ ...game.fields[0], id: 999, skill: 'iceLantern', slow: 0.3, bossSlow: 0.12, hit: null });
  run(game, DT);
  near(paceOf(monsters[0]), 1 - slow, 'only the strongest counts');
  const all = run(game, time);
  assert.equal(hits(all, 'swampGround').filter((e) => e.monster === 500).length, Math.round(time / every));
  assert.equal(monsters[0].poison.stacks, Math.round(time / every));
  for (let i = 0; i < 2; i++) { cast(time); }
  assert.equal(monsters[0].poison.stacks, PASSIVES.slowVenom.most);
});

// ---------- Good Badger ----------

test('Burr holds a normal monster: it can neither walk nor hit, he stays at it and bites', () => {
  const { game, hero, first, cast } = facing('goodBadger', { kinds: ['bramblehog'], at: [150] });
  const { time } = SKILLS.goodBadger.pins;
  const events = cast(0.2);
  const [burr] = game.helpers;
  assert.deepEqual([of(events, 'leap').length, burr.holds, burr.x], [1, 500, first.x - 40]);
  assert.ok(first.pinnedFor > time - 0.3);
  Object.assign(first, { stunFor: 0, attackIn: 0, atk: 1 });
  const { x } = first;
  first.x += 30;
  const held = run(game, time - 0.5);
  assert.deepEqual([of(held, 'bite').length, first.x, burr.x], [0, x + 30, x - 10], 'also when it was pushed');
  assert.ok(of(held, 'helperattack').length >= 3);
  hero.x = x;
  assert.ok(of(run(game, 1), 'bite').length > 0, 'then it hits again');
  assert.deepEqual([burr.holds, first.pinnedFor], [null, 0]);
});

test('a boss only gets slower and its bar fills. Burr comes back first if he is away', () => {
  const { game, hero, first, cast } = facing('goodBadger', { kinds: ['mossling', 'oldStump'], at: [40, 120] });
  const boss = game.monsters[1];
  cast(0.1);
  assert.deepEqual([game.helpers[0].holds, first.pinnedFor, paceOf(boss)], [501, 0, 1 - PIN.slower]);
  assert.ok(boss.stagger.fill >= SKILLS.goodBadger.stagger);
  Object.assign(boss, { stunFor: 0, attackIn: 0, x: hero.x + 60, atk: 1 });
  assert.ok(of(run(game, 1), 'bite').length > 0);
  game.helpers[0].hp = 0;
  run(game, DT);
  assert.deepEqual([game.helpers, boss.pinnedFor], [[], 0], 'nobody is held by a Burr who is gone');
  const events = cast(0);
  assert.deepEqual([of(events, 'call').length, of(events, 'leap').length, game.helpers.length], [1, 0, 1]);
});

test('Get Them, Burr! and The Great Badger still work while he holds one', () => {
  const start = () => {
    const one = facing('goodBadger', { kinds: ['mossling', 'bramblehog'], at: [60, 120], bar: ['goodBadger', 'getThemBurr'] });
    one.cast(0.1);
    return one;
  };
  const other = start();
  other.first.maxHp = 1e10; // now somebody else is the strongest
  assert.equal(used(other.cast(0, false, 'getThemBurr'), 'getThemBurr'), 0, 'by himself he does not let go');
  other.hero.equipped[0] = null;
  assert.equal(used(other.cast(0, true, 'getThemBurr'), 'getThemBurr'), 1);
  assert.deepEqual([other.game.helpers[0].holds, other.monsters[1].pinnedFor, other.game.helpers[0].luresFor > 0], [null, 0, true]);
  const big = start();
  Object.assign(big.hero, { castIn: 0, equipped: [null, null, null, null] });
  big.hero.ult.charge = 1;
  assert.ok(tapUltimate(big.game, 'hunter'));
  const events = run(big.game, 3);
  assert.ok(of(events, 'ulthit').length === 5 && of(events, 'ultend').length === 1);
  assert.deepEqual([big.game.helpers[0].holds, big.monsters[1].pinnedFor, big.game.helpers.length], [null, 0, 1]);
  assert.equal(HELPERS.badger.attackEvery > SKILLS.goodBadger.pins.every, true, 'he bites faster while he holds');
});

// ---------- ends in the middle ----------

test('a death, a wipe, a new line-up, a restart and a raid leave nothing behind', () => {
  const ends = {
    restart: ({ game }) => restartStage(game),
    lineup: ({ game }) => changeLineup(game, [...game.heroes.map((h) => h.cls)].reverse()),
    raid: ({ game }) => assert.ok(startRaid(game, 'drownedBell', 1)),
    wipe: ({ game, hero }) => { hero.hp = 0; hero.standIn = 99; run(game, 2.5); },
    'cleared fight': ({ game }) => { for (const m of game.monsters) m.hp = 0; run(game, 2 * DT); },
  };
  for (const id of NEW) for (const [name, end] of Object.entries(ends)) {
    const one = facing(id, { kinds: ['mossling', 'mossling'], at: [60, 90] });
    one.cast(0.3);
    end(one);
    const { game } = one;
    assert.deepEqual([game.fields, game.monsters.filter((m) => m.arrow || m.pinnedFor), game.helpers.filter((h) => h.holds)], [[], [], []], `${id}, ${name}`);
    if (name !== 'cleared fight') assert.deepEqual([game.shots, game.heroes.filter((h) => h.oathFor || h.echoes.length)], [[], []], `${id}, ${name}`);
    run(game, 3);
  }
  const oath = facing('bloodOath', { friends: true });
  oath.cast(0.1);
  Object.assign(oath.hero, { hp: 0, standIn: 99 });
  run(oath.game, DT);
  assert.deepEqual([oath.hero.fallen, oath.hero.oathFor], [true, 0]);
});

test('long random runs with all of them on the bar: every one is used, everybody stays on the screen, nobody is stuck, no number goes wrong', () => {
  const seen = new Set();
  const lineups = [['fighter', 'berserker', 'mage', 'archer'], ['rogue', 'mage', 'witch', 'hunter'], ['fighter', 'rogue', 'archer', 'hunter'], ['berserker', 'rogue', 'witch', 'archer'], ['fighter', 'monk', 'mage', 'hunter'], ['berserker', 'chanter', 'witch', 'archer']];
  for (const [i, lineup] of lineups.entries()) for (const stage of [27, 30]) {
    const game = newGame(sanitise({ stage, cleared: 30, repeat: true, lineup, heroes: everybody(32, true) }), seeded(i + stage));
    const taps = seeded(i + 50);
    let quiet = 0;
    for (let t = 0; t < 600; t += 1 / 30) {
      if (taps() < 0.02) {
        const { cls } = game.heroes[Math.floor(taps() * 4)];
        tapSkill(game, cls, newOf(cls));
      }
      step(game, 1 / 30);
      quiet += 1 / 30;
      for (const e of takeEvents(game)) {
        if (e.type === 'skill') seen.add(e.skill);
        if (e.type === 'damage' || e.type === 'wipe' || e.type === 'restart') quiet = 0;
        if (e.type === 'trade') assert.ok(e.toX - game.camera <= 411 && e.toX - game.camera >= 0, `trade to ${e.toX - game.camera}`);
      }
      assert.ok(quiet < 25, `${lineup} on stage ${stage}: nothing happens after ${t.toFixed(0)}s`);
      assert.ok([...game.heroes, ...game.monsters, ...game.helpers].every((one) => Number.isFinite(one.x) && Number.isFinite(one.hp)));
      for (const h of game.heroes) if (!h.fallen && !h.returning) assert.ok(h.x >= game.camera && h.x - game.camera <= 460, `${h.cls} at ${h.x - game.camera} on stage ${stage} after ${t.toFixed(0)}s`);
    }
  }
  assert.ok(NEW.every((id) => seen.has(id)), [...seen].join());
});

// ---------- saves ----------

test('a new skill only fills a free place, and older saves get what they have missed once', () => {
  assert.equal(SAVE_VERSION, 29, 'an older page would throw the new skills off the bar');
  for (const cls of Object.keys(CLASSES)) {
    const mine = newOf(cls);
    const older = skillsOf(cls).find((id) => SKILLS[id].level === 16);
    const [a, b, c, d] = skillsOf(cls).filter((id) => id !== mine && id !== older);
    const load = (equipped, level, version) => sanitise({ stage: 21, cleared: 25, heroes: { [cls]: { level, equipped } } }, NaN, version).heroes[cls].equipped;
    for (const version of [18, 19, 20]) assert.deepEqual(load([a, b, c, d], 40, version), [a, b, c, d], 'a full bar');
    assert.deepEqual(load([a, null, b, null], 30, 18), [a, older, b, mine], 'both');
    assert.deepEqual(load([a, null, b, c], 30, 18), [a, older, b, c], 'one free place');
    assert.deepEqual(load([a, null, b, null], 30, 19), [a, mine, b, null], 'only the one it has missed');
    assert.deepEqual(load([a, null, b, null], 30), [a, null, b, null], 'taken off since then: it stays off');
    assert.deepEqual(load([a, null, b, null], 25, 19), [a, null, b, null], 'too young');
  }
});

test('a save with the new skills on the bar reads back the same', () => {
  const heroes = everybody(30, true);
  for (const [cls, hero] of Object.entries(heroes)) hero.manual = [newOf(cls)];
  const saved = progressOf(newGame(sanitise({ stage: 21, cleared: 25, heroes })));
  assert.deepEqual(copy(sanitise(copy(saved)).heroes), copy(Object.fromEntries(Object.entries(saved.heroes).map(([cls, h]) => [cls, { cls, ...h }]))));
  assert.ok(Object.values(saved.heroes).every((h) => h.manual.length === 1 && h.equipped.includes(h.manual[0])));
});
