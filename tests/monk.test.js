// The monk: rings, toppling and the shared break after it, the seven skills, Bead Strike, Storm of Fists, joining, saves, and long random runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { TOPPLE } from '../src/data/effects.js';
import { MONSTERS } from '../src/data/monsters.js';
import { PASSIVES } from '../src/data/passives.js';
import { SKILLS } from '../src/data/skills.js';
import { ULTIMATES } from '../src/data/ultimates.js';
import { changeLineup, maxHp, newGame, progressOf, restartStage, spawnFight, startRaid, step, takeEvents, tapSkill, tapUltimate } from '../src/rules/combat.js';
import { daze, freeze, hold, iceTakes, noEffects, topple } from '../src/rules/effects.js';
import { rollDrop } from '../src/rules/gear.js';
import { heroStats } from '../src/rules/levels.js';
import { noStagger } from '../src/rules/stagger.js';
import { SLOTS, freshHero, skillsOf, unlockSkills } from '../src/rules/team.js';
import { noTricks } from '../src/rules/tricks.js';
import { SAVE_VERSION, sanitise } from '../src/save.js';
import { plain } from './plain.js';
import { TABS } from '../src/ui/hero-page.js';
import { seeded } from './simulate.js';

const DT = 1 / 60;
const { offBalance: off } = PASSIVES;
const of = (events, type) => events.filter((e) => e.type === type);
const hits = (events, id) => of(events, 'damage').filter((e) => e.skill === id && e.monster);
const used = (events, id) => of(events, 'skill').filter((e) => e.skill === id).length;
const copy = (value) => JSON.parse(JSON.stringify(value));
const near = (a, b, what = '') => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${what} ${a} is not ${b}`);
const run = (game, seconds, each = () => {}) => {
  const seen = [];
  for (let t = 0; t < seconds - DT / 2; t += DT) { step(game, DT); seen.push(...takeEvents(game)); each(); }
  return seen;
};
const everybody = (level) => Object.fromEntries(Object.keys(CLASSES).map((cls) => {
  const hero = Object.assign(freshHero(cls), { level });
  unlockSkills(hero, 1);
  return [cls, hero];
}));

// The monk in front of harmless monsters that stand still. Nobody does anything by themselves.
// friends: the others stand there too. Without them they lie on the road.
function facing(bar = [], { kinds = ['mossling'], at = [40, 75, 110, 145], friends = false, others = ['fighter', 'mage', 'archer'], hp = 1e9 } = {}) {
  const progress = sanitise({ stage: 10, cleared: 30, lineup: ['monk', ...others], heroes: everybody(40) });
  for (const cls of ['monk', ...others]) progress.heroes[cls].equipped = Array(SLOTS).fill(null);
  progress.heroes.monk.equipped = [...bar, null, null, null, null].slice(0, SLOTS);
  progress.kingdom.levels.bossGate = 1;
  const game = newGame(progress, () => 0.99);
  const [hero, ...rest] = game.heroes;
  Object.assign(hero, { attackIn: 1e9, strongIn: 1e9 });
  for (const h of rest) Object.assign(h, friends ? { attackIn: 1e9, strongIn: 1e9, castIn: 1e9 } : { fallen: true, hp: 0, reviveIn: 1e9 });
  spawnFight(game);
  game.waves = [];
  game.monsters = kinds.map((kind, i) => {
    const boss = !!MONSTERS[kind].boss;
    return { ...game.monsters[0], ...noEffects(), ...noTricks(kind), ...noStagger(boss), id: 500 + i, kind, boss, level: null, touch: boss ? 50 : 24, reach: boss ? 50 : 90, x: hero.x + at[i], hp, maxHp: hp, atk: 0, attackIn: 1e9, stunFor: 0 };
  });
  for (const helper of game.helpers) helper.attackIn = 1e9;
  takeEvents(game);
  const cast = (id, seconds = 0, byHand = true) => {
    Object.assign(hero, { cooldowns: {}, castIn: 0 });
    if (byHand) tapSkill(game, 'monk', id);
    const events = run(game, DT);
    hero.castIn = 1e9;
    return [...events, ...run(game, seconds)];
  };
  return { game, hero, rest, monsters: game.monsters, first: game.monsters[0], cast };
}
const atkOf = (hero) => heroStats(hero).atk;
const BOSS = 'oldStump';
const armorLeft = (m) => 1 - (MONSTERS[m.kind].armor ?? 0);

// ---------- the words ----------

test('seven skills at the levels of everybody, and the words have the real numbers and fit a phone', () => {
  assert.deepEqual(skillsOf('monk').map((id) => [id, SKILLS[id].level]), [['risingFist', 1], ['lowSweep', 6], ['flyingKick', 12], ['echoFist', 16], ['deepBreath', 20], ['counterStance', 26], ['mountainBreaker', 30]]);
  const part = (n) => `${Math.round(n * 100)}%`;
  const says = (id, ...parts) => { for (const one of parts) assert.ok(SKILLS[id].about.includes(one), `${id}: ${one}`); assert.ok(SKILLS[id].about.length <= 125, `${id} ${SKILLS[id].about.length}`); };
  const { risingFist: rise, lowSweep: sweep, flyingKick: kick, echoFist: echo, deepBreath: breath, counterStance: stance, mountainBreaker: breaker } = SKILLS;
  says('risingFist', `${rise.power}x`, `${rise.stun}s`, `${rise.rings} rings`, `${TOPPLE.rings} rings`);
  says('lowSweep', `${sweep.power}x`, `${sweep.rings} ring each`);
  says('flyingKick', `${kick.power}x`, `${kick.dodges}s`);
  says('echoFist', `${echo.power}x`, `${part(echo.ring)} more for each ring`, `counts as ${echo.boss} rings`);
  says('deepBreath', part(breath.amount));
  says('counterStance', `${stance.time}s`, `${stance.power}x`, `${stance.rings} ring`);
  says('mountainBreaker', `${breaker.power}x`, `${breaker.topples} rings or more`);
  const words = TABS.passives.html({}, { cls: 'monk', level: 1, gear: {}, hp: 1 });
  for (const one of [`${TOPPLE.rings} rings`, `${TOPPLE.time} seconds`, `${TOPPLE.rest} seconds`, part(off.heal), part(off.boss), '1.5%', 'Always on']) assert.ok(words.includes(one), one);
});

// ---------- Off Balance ----------

test('punch, punch, kick: every third normal attack puts a ring under a monster, and the event says which one it is', () => {
  const { game, hero, first } = facing();
  hero.attackIn = 0;
  const events = run(game, heroStats(hero).attackEvery * 8.5);
  assert.deepEqual(of(events, 'attack').map((e) => e.combo), [0, 1, 2, 0, 1, 2, 0, 1, 2]);
  assert.deepEqual(of(events, 'offbalance').map(({ monster, rings }) => [monster, rings]), [[first.id, 1], [first.id, 2], [first.id, 3]]);
  const other = newGame(sanitise({}), seeded(1));
  assert.ok(of(run(other, 20), 'attack').every((e) => !('combo' in e)), 'only the monk has a combo');
});

test('5 rings topple a monster: it lies there for its time and does nothing, and the monk gets HP back', () => {
  const { game, hero, first, cast } = facing(['risingFist'], { at: [20] });
  hero.hp = maxHp(hero) / 2;
  first.rings = 3;
  const events = cast('risingFist');
  assert.deepEqual(of(events, 'topple'), [{ type: 'topple', monster: first.id, x: first.x, time: TOPPLE.time }]);
  assert.deepEqual([first.rings, first.toppledFor, first.toppledAll], [0, TOPPLE.time, TOPPLE.time]);
  near(hero.hp, maxHp(hero) * (0.5 + off.heal), 'HP');
  Object.assign(first, { attackIn: 0, atk: 10 });
  assert.equal(of(run(game, TOPPLE.time - 0.1), 'bite').length, 0);
  assert.ok(of(run(game, 0.3), 'bite').length > 0, 'and gets up');
  const crowd = facing(['mountainBreaker'], { kinds: Array(4).fill('mossling') });
  crowd.hero.hp = maxHp(crowd.hero) / 2;
  for (const m of crowd.monsters) m.rings = 4;
  assert.equal(of(crowd.cast('mountainBreaker'), 'topple').length, 4);
  near(crowd.hero.hp, maxHp(crowd.hero) * (0.5 + off.healPerSecond), 'never more than the limit');
});

test('one shared break: after toppling no ring, daze, ice, net or pin takes hold, and it starts after whatever still held it', () => {
  const monster = (boss = false) => ({ kind: boss ? BOSS : 'mossling', boss, stunFor: 0, ...noEffects() });
  const m = monster();
  freeze(m);
  topple(m);
  assert.equal(m.firmFor, 3 + TOPPLE.rest, 'the ice lasts longer than the fall');
  const one = monster();
  topple(one);
  daze(one, 5); freeze(one); hold(one, 5);
  assert.deepEqual([one.stunFor, one.frozenFor, one.heldFor, iceTakes(one)], [0, 0, 0, false]);
  one.firmFor = 0;
  daze(one, 5); freeze(one); hold(one, 5);
  assert.deepEqual([one.stunFor, one.frozenFor > 0, one.heldFor], [5, true, 5]);
  const { first, cast } = facing(['risingFist']);
  first.firmFor = 1;
  assert.deepEqual([of(cast('risingFist'), 'offbalance').length, first.rings, first.stunFor], [0, 0, 0]);

  const hunter = facing([], { friends: true, others: ['hunter', 'mage', 'archer'] });
  const [badger] = hunter.rest;
  badger.equipped[0] = 'goodBadger';
  hunter.first.firmFor = 1;
  Object.assign(badger, { castIn: 0 });
  assert.equal(used(run(hunter.game, DT), 'goodBadger'), 0, 'not by itself');
  tapSkill(hunter.game, 'hunter', 'goodBadger');
  const events = run(hunter.game, 3 * DT);
  assert.deepEqual([used(events, 'goodBadger'), hunter.first.pinnedFor, hunter.game.helpers[0].holds], [1, 0, null]);
});

test('a daze by a friend adds a ring on a normal monster, but only while the monk stands', () => {
  for (const [stands, kind, rings] of [[true, 'mossling', 1], [false, 'mossling', 0], [true, BOSS, 0]]) {
    const { game, hero, rest: [fighter], first } = facing([], { friends: true, kinds: [kind] });
    if (!stands) Object.assign(hero, { fallen: true, hp: 0, reviveIn: 1e9 });
    fighter.equipped[0] = 'shieldBump';
    Object.assign(fighter, { castIn: 0, x: hero.x });
    tapSkill(game, 'fighter', 'shieldBump');
    const events = run(game, DT);
    assert.equal(used(events, 'shieldBump'), 1);
    assert.deepEqual([of(events, 'offbalance').length, first.rings], [rings, rings], `${stands} ${kind}`);
  }
});

test('a boss has no rings and never topples: each fills a part of its bar and gives the monk a little HP, but nothing while it is down', () => {
  const { game, hero, first, cast } = facing(['lowSweep'], { kinds: [BOSS] });
  hero.hp = maxHp(hero) / 2;
  const events = cast('lowSweep');
  assert.deepEqual(of(events, 'offbalance'), [{ type: 'offbalance', monster: first.id, x: first.x, boss: true }]);
  near(first.stagger.fill, off.boss, 'bar');
  near(hero.hp, maxHp(hero) * (0.5 + off.bossHeal), 'HP');
  for (let i = 0; i < 8; i++) cast('lowSweep', 0.2);
  assert.deepEqual([first.rings, first.toppledFor], [0, 0]);
  first.stagger.downFor = 5;
  assert.equal(of(cast('lowSweep'), 'offbalance').length, 0);
  assert.ok(game.monsters.includes(first));
});

// ---------- the skills ----------

test('Bead Strike goes off by itself with a ring at once', () => {
  const { game, hero, first } = facing();
  Object.assign(hero, { strongIn: 0, castIn: 0 });
  const events = run(game, DT);
  assert.deepEqual([of(events, 'strong').map((e) => e.skill), first.rings], [['beadStrike'], CLASSES.monk.strong.rings]);
  assert.equal(hits(events, 'beadStrike')[0].amount, Math.round(atkOf(hero) * CLASSES.monk.strong.power));
});

test('Rising Fist dazes one and gives 2 rings. Low Sweep gives everybody near one', () => {
  const rise = facing(['risingFist'], { kinds: ['mossling', 'mossling'] });
  const events = rise.cast('risingFist');
  assert.equal(hits(events, 'risingFist')[0].amount, Math.round(atkOf(rise.hero) * SKILLS.risingFist.power));
  assert.deepEqual(rise.monsters.map((m) => m.rings), [2, 0]);
  assert.ok(rise.first.stunFor > 0.7);
  const sweep = facing(['lowSweep'], { kinds: Array(3).fill('mossling'), at: [40, 100, 200] });
  assert.equal(hits(sweep.cast('lowSweep'), 'lowSweep').length, 2);
  assert.deepEqual(sweep.monsters.map((m) => m.rings), [1, 1, 0]);
});

test('Flying Kick hits everybody up to the furthest one once and is back at once. Nothing hits the monk meanwhile', () => {
  const { game, hero, monsters, cast } = facing(['flyingKick'], { kinds: Array(4).fill('mossling'), at: [40, 100, 190, 300] });
  const { x } = hero;
  const events = cast('flyingKick');
  assert.deepEqual(of(events, 'flight'), [{ type: 'flight', hero: 'monk', skill: 'flyingKick', x, toX: x + 190 }]);
  assert.deepEqual([hero.x, hits(events, 'flyingKick').map((e) => e.monster), of(events, 'impact').map((e) => e.monster)], [x, [500, 501, 502], [500, 501, 502]]);
  const { hp } = hero;
  Object.assign(monsters[0], { atk: 50, attackIn: 0 });
  const bitten = run(game, 0.3);
  assert.deepEqual([of(bitten, 'bite').length, of(bitten, 'dodge').length, hero.hp], [1, 1, hp]);
  run(game, 0.5);
  monsters[0].attackIn = 0;
  run(game, 0.1);
  assert.ok(hero.hp < hp, 'only for a moment');
});

test('Flying Kick never goes past a boss or off the screen, and by itself waits for a group or a boss', () => {
  const boss = facing(['flyingKick'], { kinds: ['mossling', BOSS, 'mossling'], at: [40, 150, 190] });
  const events = boss.cast('flyingKick');
  assert.deepEqual([of(events, 'flight')[0].toX, hits(events, 'flyingKick').map((e) => e.monster)], [boss.hero.x + 100, [500, 501]]);
  const edge = facing(['flyingKick'], { kinds: ['mossling', 'mossling'], at: [40, 225] });
  edge.hero.x = edge.game.camera + 200;
  edge.monsters.forEach((m, i) => { m.x = edge.hero.x + [40, 225][i]; });
  const [flight] = of(edge.cast('flyingKick'), 'flight');
  assert.ok(flight.toX - edge.game.camera <= 410);
  assert.equal(used(facing(['flyingKick']).cast('flyingKick', 0, false), 'flyingKick'), 0);
  assert.equal(used(facing(['flyingKick'], { kinds: [BOSS] }).cast('flyingKick', 0, false), 'flyingKick'), 1);
});

test('Echo Fist runs on through everybody behind, harder for each ring, and the rings stay', () => {
  const { hero, monsters, cast } = facing(['echoFist'], { kinds: ['mossling', 'mossling', 'mossling', 'mossling'], at: [40, 100, 210, 260] });
  monsters[1].rings = 4;
  const events = cast('echoFist');
  const { power, ring, boss: counts } = SKILLS.echoFist;
  assert.deepEqual(hits(events, 'echoFist').map((e) => [e.monster, e.amount]), [0, 4, 0].map((rings, i) => [500 + i, Math.round(atkOf(hero) * power * (1 + ring * rings))]));
  assert.deepEqual([of(events, 'impact').length, monsters[1].rings], [3, 4]);
  const boss = facing(['echoFist'], { kinds: [BOSS] });
  assert.equal(hits(boss.cast('echoFist'), 'echoFist')[0].amount, Math.round(atkOf(boss.hero) * power * (1 + ring * counts) * armorLeft(boss.first)));
});

test('Deep Breath heals the monk and the most hurt friend, alone only the monk, and nobody at full HP', () => {
  const { game, hero, rest: [fighter, mage, archer], cast } = facing(['deepBreath'], { friends: true });
  assert.equal(used(cast('deepBreath'), 'deepBreath'), 0, 'nobody is hurt');
  hero.wanted = [];
  for (const [h, part] of [[hero, 0.7], [fighter, 0.8], [mage, 0.3]]) h.hp = maxHp(h) * part;
  const [event] = of(cast('deepBreath', 0, false), 'skill');
  assert.deepEqual(event.targets, ['monk', 'mage']);
  const { amount } = SKILLS.deepBreath;
  for (const [h, part] of [[hero, 0.7 + amount], [fighter, 0.8], [mage, 0.3 + amount], [archer, 1]]) near(h.hp, maxHp(h) * part, h.cls);
  mage.hp = maxHp(mage) * 0.7;
  assert.equal(used(cast('deepBreath', 0, false), 'deepBreath'), 0, 'by itself only when somebody is badly hurt');
  const alone = facing(['deepBreath']);
  alone.hero.hp = maxHp(alone.hero) / 2;
  assert.deepEqual(of(alone.cast('deepBreath'), 'skill')[0].targets, ['monk']);
  assert.ok(game.heroes.includes(hero));
});

test('Counter Stance: for its time every hit does nothing and is answered with a blow and a ring', () => {
  const { game, hero, first, cast } = facing(['counterStance'], { at: [20] });
  cast('counterStance');
  assert.deepEqual([hero.counterFor, hero.counterAll], [3, 3]);
  const { hp } = hero;
  Object.assign(first, { atk: 50, attackIn: 0 });
  const events = run(game, 0.2);
  assert.deepEqual(of(events, 'aside'), [{ type: 'aside', hero: 'monk', x: hero.x, from: first.x, monster: first.id }]);
  assert.deepEqual([hero.hp, first.rings, of(events, 'impact').map((e) => e.skill)], [hp, 1, ['counterStance']]);
  assert.equal(hits(events, 'counterStance')[0].amount, Math.round(atkOf(hero) * SKILLS.counterStance.power));
  first.attackIn = 1e9;
  run(game, 3);
  assert.equal(hero.counterFor, 0);
  first.attackIn = 0;
  assert.equal(of(run(game, 0.2), 'aside').length, 0);
  assert.ok(hero.hp < hp);
});

test('a boss that falls to such an answer is cleared like any other, and only once', () => {
  const { game, first, cast } = facing(['counterStance'], { kinds: [BOSS], at: [40] });
  cast('counterStance');
  Object.assign(first, { atk: 50, attackIn: 0, hp: 1 });
  const events = run(game, 0.5);
  assert.deepEqual([of(events, 'defeat').length, game.monsters.includes(first)], [1, false]);
});

test('Mountain Breaker hits a group, and whoever has 3 rings topples at once. A boss does not', () => {
  const { monsters, cast } = facing(['mountainBreaker'], { kinds: ['mossling', 'mossling', 'mossling', BOSS] });
  monsters.forEach((m, i) => { if (!m.boss) m.rings = [2, 3, 4][i]; });
  const events = cast('mountainBreaker');
  assert.equal(hits(events, 'mountainBreaker').length, 4);
  assert.deepEqual([of(events, 'topple').map((e) => e.monster), monsters[0].rings, monsters[3].toppledFor], [[501, 502], 2, 0]);
  assert.ok(monsters[3].stagger.fill >= SKILLS.mountainBreaker.stagger);
});

// ---------- the ultimate ----------

test('Storm of Fists: 12 blows shared by those there and one for all at the end. A single boss gets every one', () => {
  const u = ULTIMATES.stormOfFists;
  const storm = (kinds) => {
    const world = facing([], { kinds });
    world.hero.ult.charge = 1;
    assert.ok(tapUltimate(world.game, 'monk'));
    return { ...world, events: run(world.game, u.time + 0.1, () => { world.hero.castIn = 0; world.hero.attackIn = 1e9; }) };
  };
  const { events, first, hero } = storm([BOSS]);
  assert.deepEqual([of(events, 'ulthit').length, of(events, 'ultend').length], [u.count + 1, 1]);
  const total = (list) => of(list, 'damage').reduce((sum, e) => sum + e.amount, 0);
  const full = atkOf(hero) * (u.count * u.power + u.last.power);
  assert.ok(Math.abs(total(events) - full * armorLeft(first)) <= u.count, 'all of it, but for rounding');
  assert.ok(first.stagger.fill >= u.count * u.stagger + u.last.stagger && first.stagger.fill < 0.4);
  assert.equal(of(events, 'offbalance').length, 0, 'it has its own number for the bar');
  const crowd = storm(['mossling', 'mossling', 'mossling']);
  assert.deepEqual(crowd.monsters.map((m) => of(crowd.events, 'ulthit').filter((e) => e.monster === m.id && !e.last).length), [4, 4, 4]);
  assert.deepEqual([of(crowd.events, 'ulthit').at(-1).last, of(crowd.events, 'topple').length], [true, 3], '4 rings from the blows, the last one topples');
});

// ---------- joining, gear and saves ----------

test('clearing 2-5 brings the monk once, one level under the weakest, with knuckles, and the line-up stays', () => {
  const game = newGame(sanitise({ stage: 15, cleared: 14, fight: 9, heroes: everybody(24) }), seeded(1));
  takeEvents(game);
  const lineup = game.heroes.map((h) => h.cls);
  spawnFight(game);
  Object.assign(game, { waves: [] });
  game.monsters.length = 1;
  game.monsters[0].hp = 0;
  step(game, DT);
  assert.deepEqual(of(takeEvents(game), 'join').map((e) => e.hero), ['monk']);
  const monk = game.bench.find((h) => h.cls === 'monk');
  assert.deepEqual([monk.level, monk.equipped], [23, ['risingFist', 'lowSweep', 'flyingKick', 'echoFist']]);
  assert.deepEqual(Object.values(monk.gear).filter(Boolean).map((i) => [i.type, i.tier, i.rank]), ['fists', 'gloves', 'hat', 'shoes'].map((type) => [type, 4, 'rare']));
  assert.deepEqual(game.heroes.map((h) => h.cls), lineup);
});

test('a save from before the monk keeps everything and gets the monk once if it is past 2-5. Before that the monk is taken out', () => {
  assert.equal(SAVE_VERSION, 31, 'an older page would throw the monk away');
  const { monk, ...others } = everybody(30);
  const raw = { stage: 28, cleared: 27, gold: 5, lineup: ['berserker', 'witch', 'hunter', 'mage'], heroes: others, bag: [{ id: 3, type: 'hat', tier: 2, rank: 'epic' }], nextItem: 40 };
  const clean = sanitise(copy(raw), NaN, 20);
  const game = newGame(clean);
  assert.deepEqual(takeEvents(game), [{ type: 'join', hero: 'monk' }]);
  const after = progressOf(game);
  assert.deepEqual([after.lineup, plain(after.bag), after.gold, after.heroes.monk.level], [raw.lineup, raw.bag, 5, 29]);
  for (const cls of Object.keys(others)) assert.deepEqual([after.heroes[cls].level, after.heroes[cls].equipped], [30, others[cls].equipped]);
  assert.deepEqual(copy(progressOf(newGame(sanitise(copy(after))))), copy(after), 'and reads back the same');
  assert.deepEqual(takeEvents(newGame(sanitise(copy(after)))), []);
  const early = sanitise({ stage: 15, cleared: 14, heroes: { ...others, monk: { ...monk, gear: { weapon: { id: 5, type: 'fists', tier: 8, rank: 'rare' } } } } });
  assert.deepEqual([early.heroes.monk, early.bag.map((i) => i.type)], [undefined, ['fists']]);
});

test('knuckles only drop once the monk is here', () => {
  const drops = (joined) => { const luck = seeded(4); return Array.from({ length: 3000 }, () => rollDrop(25, true, luck, joined).type).filter((type) => type === 'fists').length; };
  const before = Object.keys(CLASSES).filter((cls) => cls !== 'monk');
  assert.equal(drops(before), 0);
  assert.ok(drops([...before, 'monk']) > 3000 * 0.05);
});

// ---------- ends in the middle, and long runs ----------

test('a fall, a new line-up, a restart and a raid leave nothing behind', () => {
  const ends = {
    restart: ({ game }) => restartStage(game),
    lineup: ({ game }) => changeLineup(game, [...game.heroes.map((h) => h.cls)].reverse()),
    raid: ({ game }) => assert.ok(startRaid(game, 'drownedBell', 1)),
  };
  for (const [name, end] of Object.entries(ends)) {
    const one = facing(['counterStance', 'flyingKick'], { at: [20] });
    one.cast('counterStance');
    Object.assign(one.first, { atk: 5, attackIn: 0 });
    step(one.game, DT);
    Object.assign(one.hero, { flyFor: 0.5, combo: 2 });
    assert.equal(one.game.answers.length, 1);
    end(one);
    const { answers } = one.game;
    assert.deepEqual([answers, one.hero.counterFor, one.hero.flyFor, one.hero.combo], [[], 0, 0, 0], name);
    run(one.game, 2);
  }
  const { game, hero } = facing([], { friends: true });
  Object.assign(hero, { hp: 0, counterFor: 2, flyFor: 1 });
  run(game, DT);
  assert.deepEqual([hero.fallen, hero.counterFor, hero.flyFor], [true, 0, 0]);
});

test('long random runs: every skill is used, everybody stays on the screen, ultimates take turns, and nobody is held for ever', () => {
  const seen = new Set();
  const bars = [['risingFist', 'lowSweep', 'counterStance', 'mountainBreaker'], ['flyingKick', 'echoFist', 'deepBreath', 'mountainBreaker']];
  let longest = 0;
  // The first squad has as much daze, ice, net and pin as there is.
  for (const [i, lineup] of [['fighter', 'monk', 'archer', 'hunter'], ['berserker', 'monk', 'mage', 'witch'], ['monk', 'rogue', 'mage', 'hunter']].entries()) for (const stage of [26, 30]) {
    const heroes = everybody(34);
    heroes.monk.equipped = bars[(i + stage / 2) % 2 | 0];
    heroes.archer.equipped = ['pinningShot', 'netArrow', 'longShot', 'arrowRain'];
    heroes.hunter.equipped = ['frostTrap', 'winterGround', 'goodBadger', 'netSnare'];
    const game = newGame(sanitise({ stage, cleared: 30, repeat: true, lineup, heroes }), seeded(i + stage));
    const taps = seeded(i + 50);
    const since = {};
    let last = -99;
    for (let t = 0; t < 600; t += 1 / 30) {
      if (taps() < 0.02) tapSkill(game, 'monk', heroes.monk.equipped[Math.floor(taps() * 4)]);
      step(game, 1 / 30);
      for (const e of takeEvents(game)) {
        if (e.type === 'skill') seen.add(e.skill);
        if (e.type === 'topple') seen.add(e.type);
        if (e.type === 'flight') assert.ok(e.toX - game.camera <= 411 && e.toX >= game.camera, `flight to ${e.toX - game.camera}`);
        if (e.type === 'ultimate' && e.hero === 'monk') { assert.ok(t - last >= 25, `${t - last}`); last = t; seen.add(e.id); }
      }
      assert.ok([...game.heroes, ...game.monsters, ...game.helpers].every((one) => Number.isFinite(one.x) && Number.isFinite(one.hp)));
      for (const h of game.heroes) if (!h.fallen && !h.returning) assert.ok(h.x >= game.camera && h.x - game.camera <= 460, `${h.cls} at ${h.x - game.camera}`);
      for (const m of game.monsters) {
        assert.ok(m.rings >= 0 && m.rings < TOPPLE.rings && (!m.boss || (!m.rings && !m.toppledFor && !m.firmFor)));
        since[m.id] = !m.boss && (m.stunFor > 0 || m.toppledFor > 0 || m.pinnedFor > 0) ? (since[m.id] ?? 0) + 1 / 30 : 0;
        longest = Math.max(longest, since[m.id]);
      }
    }
  }
  assert.ok([...skillsOf('monk'), 'stormOfFists', 'topple'].every((id) => seen.has(id)), [...seen].join());
assert.ok(longest < 9, `held for ${longest}`);
});
