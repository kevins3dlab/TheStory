// The seven skills of level 16: what each promises, a boss alone, hand against Auto, ends in the middle, and saves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { CHILL, FROG, HEX, HOLD } from '../src/data/effects.js';
import { MONSTERS } from '../src/data/monsters.js';
import { PASSIVES } from '../src/data/passives.js';
import { SKILLS } from '../src/data/skills.js';
import { changeLineup, newGame, progressOf, restartStage, spawnFight, startRaid, step, takeEvents, tapSkill } from '../src/rules/combat.js';
import { forceOf, freeze, hex, noEffects, paceOf, slowDown } from '../src/rules/effects.js';
import { heroStats } from '../src/rules/levels.js';
import { noStagger } from '../src/rules/stagger.js';
import { SLOTS, freshHero, skillsOf, unequip, unlockSkills } from '../src/rules/team.js';
import { noTricks } from '../src/rules/tricks.js';
import { SAVE_VERSION, sanitise } from '../src/save.js';
import { seeded } from './simulate.js';

const DT = 1 / 60;
const NEW = Object.keys(SKILLS).filter((id) => SKILLS[id].level === 16);
const of = (events, type) => events.filter((e) => e.type === type);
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

// One hero with one skill, in front of harmless monsters that stand still. The hero does nothing but that skill.
// friends: the others stand there too, and do nothing.
function facing(id, { kinds = ['mossling'], at = [40, 75, 110, 145], level = 40, friends = false, bar = [id], stage = 10 } = {}) {
  const { cls } = SKILLS[id];
  const others = ['fighter', 'mage', 'archer', 'rogue'].filter((one) => one !== cls).slice(0, 3);
  const progress = sanitise({ stage, cleared: 25, lineup: [cls, ...others], heroes: everybody(level) });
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
    return { ...game.monsters[0], ...noEffects(), ...noTricks(kind), ...noStagger(boss), id: 500 + i, kind, boss, touch: boss ? 50 : 24, reach: boss ? 50 : 90, x: hero.x + at[i], hp: 1e9 + i, maxHp: 1e9 + i, atk: 0, stunFor: 1e9 };
  });
  for (const helper of game.helpers) helper.attackIn = 1e9;
  takeEvents(game);
  const tap = () => tapSkill(game, cls, id);
  // It goes off once, by hand unless said otherwise, and then the hero only stands there.
  const cast = (seconds = 1, byHand = true) => {
    Object.assign(hero, { cooldowns: {}, castIn: 0 });
    if (byHand) tap();
    const events = run(game, DT);
    hero.castIn = 1e9;
    return [...events, ...run(game, seconds)];
  };
  return { game, hero, rest, monsters: game.monsters, first: game.monsters[0], cast, tap };
}
const hits = (events, id) => of(events, 'damage').filter((e) => e.skill === id);
const HOG = MONSTERS.bramblehog.armor;

test('every class has one at level 16, with a cooldown from 9 to 14 seconds and words that fit a phone', () => {
  assert.deepEqual(NEW.map((id) => SKILLS[id].cls).sort(), Object.keys(CLASSES).sort());
  for (const id of NEW) assert.ok(SKILLS[id].cd >= 9 && SKILLS[id].cd <= 14 && SKILLS[id].about.length <= 130, id);
  const says = (id, ...parts) => { for (const part of parts) assert.ok(SKILLS[id].about.includes(part), `${id}: ${part}`); };
  const part = (n) => `${Math.round(n * 100)}%`;
  says('shieldThrow', `hits ${SKILLS.shieldThrow.bounces.count + 1} monsters`, `gets ${SKILLS.shieldThrow.bounces.cracks} cracks`);
  says('iceLantern', `${SKILLS.iceLantern.time}s`, `${part(SKILLS.iceLantern.slow)} slower, a boss ${part(SKILLS.iceLantern.bossSlow)}`);
  says('netArrow', `${SKILLS.netArrow.holds}s`, `A boss is ${part(HOLD.slower)} slower`);
  says('leap', `for ${SKILLS.leap.stun}s`);
  says('smallAndGreen', `for ${SKILLS.smallAndGreen.frog}s`, `${part(FROG.less)} less damage`);
  says('netSnare', `waits for ${SKILLS.netSnare.group} monsters`);
});

test('by hand each goes off for a single small monster, a boss alone is always worth it, and nobody goes off without a target', () => {
  for (const id of NEW) {
    const one = facing(id);
    assert.equal(of(one.cast(), 'skill').length, 1, `${id} by hand`);
    assert.equal(of(facing(id).cast(1, false), 'skill').length, SKILLS[id].group ? 0 : 1, `${id} on Auto`);
    const boss = facing(id, { kinds: ['oldStump'] });
    const events = boss.cast(1.5, false);
    assert.equal(of(events, 'skill').length, 1, `${id} for a boss`);
    assert.ok(boss.first.hp < boss.first.maxHp && boss.first.stagger.fill > 0, `${id} hurts it and fills its bar`);
    const far = facing(id, { at: [600] });
    assert.equal(of(far.cast(0.2), 'skill').length, 0, `${id} without a target`);
    assert.deepEqual(far.hero.wanted, [id], 'the tap waits');
  }
});

test('each use fills the bar of the ultimate like any other skill', () => {
  for (const id of NEW) {
    const { hero, cast, tap, game } = facing(id, { kinds: ['oldStump'] });
    const before = hero.ult.charge;
    const idle = facing(id, { kinds: ['oldStump'] });
    idle.hero.castIn = 1e9;
    run(idle.game, DT);
    tap();
    cast(0, false);
    assert.ok(game.heroes[0].ult.charge - before > idle.hero.ult.charge, id);
  }
});

// ---------- Shield Throw ----------

test('Shield Throw hits three different monsters, or fewer ones again until there were three hits, with at most 2 cracks each', () => {
  const thrown = (kinds) => {
    const one = facing('shieldThrow', { kinds });
    const events = one.cast(2);
    return { ...one, events, who: hits(events, 'shieldThrow').map((e) => e.monster), cracks: one.monsters.map((m) => m.cracks) };
  };
  assert.deepEqual(thrown(Array(4).fill('bramblehog')).who, [500, 501, 502]);
  assert.deepEqual(thrown(Array(4).fill('bramblehog')).cracks, [1, 1, 1, 0]);
  assert.deepEqual(thrown(['bramblehog', 'bramblehog']).who, [500, 501, 500]);
  const { who, cracks, events, hero, first } = thrown(['oldStump']);
  assert.deepEqual([who, cracks], [[500, 500, 500], [2]]);
  const { x } = first;
  assert.deepEqual(of(events, 'bounce'), [1, 2].map((n) => ({ type: 'bounce', hero: 'fighter', skill: 'shieldThrow', n, monster: 500, x, toX: x })));
  assert.equal(hits(events, 'shieldThrow')[0].amount, Math.round(heroStats(hero).atk * SKILLS.shieldThrow.power * (1 - MONSTERS.oldStump.armor)));
});

test('it does not bounce to somebody far away, and a shield in the air still finishes when the fighter falls', () => {
  const { cast, monsters } = facing('shieldThrow', { kinds: ['mossling', 'mossling'], at: [40, 60 + SKILLS.shieldThrow.bounces.reach] });
  assert.deepEqual(hits(cast(2), 'shieldThrow').map((e) => e.monster), [500, 500, 500]);
  assert.equal(monsters[1].hp, monsters[1].maxHp);
  const one = facing('shieldThrow', { kinds: ['oldStump'], friends: true });
  const before = one.cast(0.15);
  assert.ok(one.game.shots.length === 1);
  one.hero.hp = 0;
  const after = run(one.game, 2);
  assert.ok(of(after, 'fall').length === 1);
  assert.equal(hits([...before, ...after], 'shieldThrow').length, 3);
});

// ---------- Ice Lantern ----------

test('Ice Lantern hangs for its time, slows only who is near, hurts every second, and freezes nobody', () => {
  const { time, radius, slow, power } = SKILLS.iceLantern;
  const { game, hero, monsters, cast } = facing('iceLantern', { kinds: ['mossling', 'mossling', 'mossling'], at: [60, 100, 60 + radius + 20] });
  const events = cast(0.5);
  const [field] = game.fields;
  assert.deepEqual([field.skill, field.x, field.radius, field.all], ['iceLantern', monsters[0].x, radius, time]);
  assert.deepEqual(monsters.map(paceOf), [1 - slow, 1 - slow, 1]);
  const all = [...events, ...run(game, time)];
  assert.deepEqual(game.fields, []);
  const mine = hits(all, 'iceLantern');
  assert.deepEqual([500, 501, 502].map((id) => mine.filter((e) => e.monster === id).length), [time, time, 0]);
  assert.equal(mine[0].amount, Math.round(heroStats(hero).atk * power));
  assert.deepEqual([of(all, 'impact').length, monsters.some((m) => m.frozenFor || m.freezeRest)], [0, false]);
  assert.deepEqual(monsters.map(paceOf), [1, 1, 1], 'gone with the lantern');
});

test('it leaves the chill of Frost Nap alone, and only the strongest slow counts', () => {
  const { game, first, cast } = facing('iceLantern', { kinds: ['oldStump'], at: [60] });
  cast(0.2);
  near(paceOf(first), 1 - SKILLS.iceLantern.bossSlow);
  freeze(first);
  assert.ok(first.chilledFor === CHILL.time, 'it can still be chilled');
  run(game, 1);
  near(paceOf(first), 1 - CHILL.slower);
  near(first.chilledFor, CHILL.time - 1);
  Object.assign(first, { chilledFor: 0, heldFor: 1 });
  near(paceOf(first), 1 - Math.max(HOLD.slower, SKILLS.iceLantern.bossSlow));
  const m = { ...noEffects() };
  slowDown(m, 0.3);
  slowDown(m, 0.1);
  near(paceOf(m), 0.7);
});

// ---------- Net Arrow ----------

test('a net holds normal monsters: they cannot walk, but hit whoever is in reach', () => {
  const { game, hero, monsters, cast } = facing('netArrow', { kinds: ['mossling', 'mossling'], at: [150, 200] });
  cast(0.5);
  assert.ok(monsters.every((m) => m.heldFor > 1.9 && m.heldFor <= SKILLS.netArrow.holds));
  for (const m of monsters) Object.assign(m, { stunFor: 0, attackIn: 0, atk: 1 });
  const at = monsters.map((m) => m.x);
  run(game, 1);
  assert.deepEqual(monsters.map((m) => m.x), at);
  hero.x = monsters[0].x - monsters[0].touch - 10; // in reach, but further than it would walk up to
  assert.ok(of(run(game, DT), 'bite').some((e) => e.monster === 500));
  hero.x = at[0] - 150;
  run(game, SKILLS.netArrow.holds);
  assert.ok(monsters[0].x < at[0], 'and then it walks again');
});

test('a boss is never held, only slower for that time', () => {
  const walked = (held) => {
    const { game, first } = facing('netArrow', { kinds: ['oldStump'], at: [250] });
    Object.assign(first, { stunFor: 0, heldFor: held });
    game.heroes[0].castIn = 1e9;
    const { x } = first;
    run(game, 1);
    return x - first.x;
  };
  near(walked(5), walked(0) * (1 - HOLD.slower));
});

// ---------- Fan of Knives ----------

test('each hit of the fan opens one wound without being critical, only with Open Wounds, and the shadow opens none', () => {
  const { monsters, cast, hero } = facing('fanOfKnives', { kinds: Array(4).fill('mossling') });
  const events = cast(0.5);
  assert.deepEqual(monsters.map((m) => m.wounds.length), [1, 1, 1, 0]);
  assert.ok(hits(events, 'fanOfKnives').every((e) => !e.crit));
  near(monsters[0].wounds[0].perSecond, heroStats(hero).atk * SKILLS.fanOfKnives.power * PASSIVES.openWounds.perSecond);
  assert.ok(of(events, 'twin').length === 1, 'the shadow repeats it');
  const young = facing('fanOfKnives', { level: 16 });
  young.hero.level = PASSIVES.openWounds.level - 1;
  young.cast(0.5);
  assert.deepEqual(young.first.wounds, []);
});

// ---------- Leap ----------

test('Leap lands in the middle of the group, hurts and dazes it, and tells from where to where', () => {
  const { hero, monsters, cast } = facing('leap', { kinds: ['mossling', 'mossling', 'mossling'], at: [120, 160, 190] });
  for (const m of monsters) m.stunFor = 0;
  const { x } = hero;
  const events = cast(0);
  const [jump] = of(events, 'heroleap');
  assert.deepEqual(jump, { type: 'heroleap', hero: 'berserker', skill: 'leap', x: jump.x, toX: x + 155 });
  assert.ok(jump.x - x < 5, 'from where it stood');
  assert.equal(hero.x, x + 155);
  assert.ok(monsters.every((m) => m.stunFor > 0.9 && m.hp < m.maxHp));
});

test('never past a boss, never back, never off the screen, and the camera waits for those behind', () => {
  const boss = facing('leap', { kinds: ['oldStump', 'mossling'], at: [150, 200] });
  const { x } = boss.hero;
  boss.cast(0);
  assert.equal(boss.hero.x, x + 100);
  const close = facing('leap', { kinds: ['oldStump'], at: [30] });
  close.cast(0);
  assert.equal(close.hero.x, x);
  assert.ok(close.first.hp < close.first.maxHp);
  const behind = facing('leap', { kinds: ['mossling', 'mossling'], at: [-60, -40] });
  behind.cast(0);
  assert.equal(behind.hero.x, x);
  const edge = facing('leap', { kinds: ['mossling', 'mossling'], at: [170, 210] });
  edge.game.camera -= 80; // the hero stands further to the right than usual
  const { camera } = edge.game;
  edge.cast(0);
  assert.equal(edge.hero.x - camera, 410);

  const { game, hero, rest, cast } = facing('leap', { kinds: ['mossling', 'mossling'], at: [150, 190], friends: true });
  cast(0);
  let ahead = 0;
  run(game, 6, () => {
    if (hero.leapt) ahead++;
    assert.ok(hero.x - game.camera < 460 && rest.every((h) => h.x > game.camera), 'everybody can be seen');
  });
  assert.ok(ahead > 0);
  restartStage(game);
  assert.equal(hero.leapt, false);
});

// ---------- Small and Green ----------

test('the strongest normal monster is a frog: it hops slowly, cannot attack and still takes damage, also with a boss beside it', () => {
  const { game, hero, monsters, cast } = facing('smallAndGreen', { kinds: ['oldStump', 'mossling', 'bramblehog'], at: [60, 90, 130] });
  const events = cast(0.5);
  const [boss, moss, hog] = monsters;
  assert.deepEqual(of(events, 'frog').map((e) => [e.monster, e.time]), [[502, SKILLS.smallAndGreen.frog]]);
  assert.deepEqual([boss.frogFor, boss.weakFor, moss.frogFor], [0, 0, 0]);
  assert.equal(hits(events, 'smallAndGreen')[0].amount, Math.round(heroStats(hero).atk * SKILLS.smallAndGreen.power * (1 - HOG)));
  assert.equal(hog.poison.stacks, 1);
  Object.assign(hog, { stunFor: 0, attackIn: 0, atk: 1, x: hero.x + 200 });
  monsters.splice(0, 2);
  const { x } = hog;
  assert.equal(of(run(game, 1), 'bite').length, 0);
  near(x - hog.x, MONSTERS.bramblehog.speed * FROG.pace);
  hog.x = hero.x + 20;
  const later = run(game, SKILLS.smallAndGreen.frog);
  assert.ok(hog.frogFor === 0 && of(later, 'bite').length > 0, 'then it bites again');
});

test('a boss is weakened instead, and the stronger of this and a hex counts. It also cools a boss down', () => {
  const { game, first, cast } = facing('smallAndGreen', { kinds: ['cinderStag'] });
  first.heat = 3;
  const events = cast(0.5);
  assert.deepEqual([first.frogFor, first.weakFor > 3, first.heat], [0, true, 0]);
  assert.deepEqual([of(events, 'weaken').length, of(events, 'cooled').length], [1, 1]);
  near(forceOf(first), 1 - FROG.less);
  hex(first);
  near(forceOf(first), 1 - Math.max(FROG.less, HEX.less));
  run(game, SKILLS.smallAndGreen.frog);
  near(forceOf(first), 1 - HEX.less);
});

// ---------- Net Snare ----------

test('Net Snare pulls a group to its middle, each with its own room', () => {
  const { monsters, cast } = facing('netSnare', { kinds: Array(3).fill('mossling'), at: [60, 120, 170] });
  const x = monsters[0].x + 55;
  const events = cast(1);
  assert.deepEqual(of(events, 'gather').map((e) => [e.toX, e.trap]), [[x, false]]);
  const places = monsters.map((m) => m.x).sort((a, b) => a - b);
  assert.ok(places.at(-1) - places[0] < 110 && places.every((p, i) => !i || p - places[i - 1] >= 33.9), places.join());
  assert.ok(monsters.every((m) => m.hp < m.maxHp));
});

test('with a trap on the road it pulls onto that, and the trap closes. On Auto a trap is reason enough for one monster', () => {
  const { game, hero, monsters, cast } = facing('netSnare', { kinds: ['mossling', 'mossling'], at: [130, 170], bar: ['frostTrap', 'netSnare'] });
  const trap = { id: 9, x: hero.x + 80, left: 9, radius: 90, step: 22, hit: { skill: 'frostTrap', damage: 1, radius: 90, stun: 0, freezes: true, by: 'hunter' } };
  game.traps = [{ ...trap }];
  const events = cast(1);
  assert.deepEqual(of(events, 'gather').map((e) => [e.toX, e.trap]), [[trap.x, true]]);
  assert.equal(of(events, 'snap').length, 1);
  assert.ok(monsters.every((m) => m.freezeRest > 0));
  const alone = facing('netSnare', { at: [130] });
  alone.game.traps = [{ ...trap }];
  assert.equal(of(alone.cast(1, false), 'snap').length, 1);
});

test('a boss stands firm but takes the hit, and nobody is pulled past a hero', () => {
  const { hero, monsters, cast } = facing('netSnare', { kinds: ['oldStump', 'mossling', 'mossling'], at: [100, 60, 150] });
  const { x } = monsters[0];
  cast(1);
  assert.ok(monsters[0].x === x && monsters[0].hp < monsters[0].maxHp && monsters[0].stagger.fill > 0);
  assert.ok(monsters.every((m) => m.x > hero.x));
});

// ---------- ends in the middle ----------

test('a death, a wipe, a new line-up, a restart and a raid leave no lantern, frog, net or shield behind', () => {
  const ends = {
    restart: ({ game }) => restartStage(game),
    lineup: ({ game }) => changeLineup(game, [...game.heroes.map((h) => h.cls)].reverse()),
    raid: ({ game }) => assert.ok(startRaid(game, 'drownedBell', 1)),
    wipe: ({ game, hero }) => { hero.hp = 0; hero.standIn = 99; run(game, 2.5); },
    'cleared fight': ({ game }) => { for (const m of game.monsters) m.hp = 0; run(game, DT); },
  };
  for (const id of NEW) for (const [name, end] of Object.entries(ends)) {
    const one = facing(id, { kinds: ['mossling', 'mossling'], at: [60, 90] });
    one.cast(0.2);
    end(one);
    const { game } = one;
    assert.deepEqual([game.fields, game.monsters.filter((m) => m.frogFor || m.heldFor || m.slowFor)], [[], []], `${id}, ${name}`);
    if (name !== 'cleared fight') assert.deepEqual([game.shots, game.heroes.some((h) => h.leapt)], [[], false], `${id}, ${name}`);
    run(game, 3);
  }
});

test('when a frog falls, the next one is no frog. The lantern works on when the mage falls', () => {
  const { game, monsters, cast } = facing('smallAndGreen', { kinds: ['mossling', 'bramblehog'], at: [60, 90] });
  cast(0.4);
  assert.ok(monsters[1].frogFor > 0);
  monsters[1].hp = 0;
  run(game, 0.2);
  assert.deepEqual(game.monsters.map((m) => m.frogFor), [0]);
  const lantern = facing('iceLantern', { kinds: ['oldStump'], friends: true });
  lantern.cast(0.5);
  lantern.hero.hp = 0;
  const after = run(lantern.game, 3);
  assert.ok(of(after, 'fall').length === 1 && hits(after, 'iceLantern').length === 3);
});

test('half an hour of fights with all of them on the bar: every one is used, and no number goes wrong', () => {
  const used = new Set();
  for (const lineup of [['fighter', 'berserker', 'mage', 'archer'], ['rogue', 'mage', 'witch', 'hunter'], ['fighter', 'monk', 'mage', 'archer'], ['fighter', 'rogue', 'chanter', 'mage']]) {
    const game = newGame(sanitise({ stage: 19, cleared: 25, repeat: true, lineup, heroes: everybody(19) }), seeded(5));
    // Encore gives the mage a second Ice Lantern while the first one still stands.
    for (let t = 0; t < 900; t += 1 / 20) {
      step(game, 1 / 20);
      for (const e of takeEvents(game)) if (e.type === 'skill') used.add(e.skill);
      assert.ok([...game.heroes, ...game.monsters].every((one) => Number.isFinite(one.x) && Number.isFinite(one.hp)));
      assert.ok(game.fields.filter((f) => f.kind !== 'bell').length <= (lineup.includes('chanter') ? 2 : 1) && game.traps.length <= 1);
      assert.ok(game.heroes.every((h) => h.fallen || h.x - game.camera < 460), 'on the screen');
    }
  }
  assert.ok(NEW.every((id) => used.has(id)), [...used].join());
});

// ---------- saves ----------

test('a new skill only fills a free place: a full bar stays, and an old save above level 16 gets it once', () => {
  assert.equal(SAVE_VERSION, 26, 'an older page would throw the new skills off the bar');
  for (const cls of Object.keys(CLASSES)) {
    const mine = NEW.find((id) => SKILLS[id].cls === cls);
    const before = skillsOf(cls).filter((id) => id !== mine);
    const load = (equipped, level, version) => sanitise({ stage: 21, cleared: 25, heroes: { [cls]: { level, equipped } } }, NaN, version).heroes[cls].equipped;
    assert.deepEqual(load(before.slice(0, 4), 40, 18), before.slice(0, 4), 'a full bar');
    assert.deepEqual(load([before[1], null, before[0], before[2]], 17, 18), [before[1], mine, before[0], before[2]]);
    assert.deepEqual(load([before[1], null, before[0], before[2]], 17), [before[1], null, before[0], before[2]], 'taken off since then: it stays off');
    assert.deepEqual(load([before[0], null, null, null], 15, 18), [before[0], null, null, null], 'too young');
    const hero = Object.assign(freshHero(cls), { level: 15 });
    unlockSkills(hero, 1);
    hero.level = 16;
    assert.deepEqual(unlockSkills(hero, 15), [mine]);
    assert.ok(hero.equipped.includes(mine));
    unequip(hero, hero.equipped.indexOf(mine));
  }
});

test('a save with the new skills on the bar reads back the same', () => {
  const heroes = everybody(30);
  for (const [cls, hero] of Object.entries(heroes)) hero.manual = [NEW.find((id) => SKILLS[id].cls === cls)];
  const saved = progressOf(newGame(sanitise({ stage: 21, cleared: 25, heroes })));
  assert.deepEqual(copy(sanitise(copy(saved)).heroes), copy(Object.fromEntries(Object.entries(saved.heroes).map(([cls, h]) => [cls, { cls, ...h }]))));
  assert.ok(Object.values(saved.heroes).every((h) => h.manual.length === 1 && h.equipped.includes(h.manual[0])));
});

test('after a leap nobody who shoots from behind is left off the screen, however long the fight goes on', () => {
  for (const [stage, seed] of [[27, 1], [27, 2], [22, 3], [18, 4]]) {
    const heroes = Object.fromEntries(['fighter', 'berserker', 'archer', 'witch', 'mage', 'rogue', 'hunter'].map((cls) => {
      const hero = Object.assign(freshHero(cls), { level: 30 });
      unlockSkills(hero, 1);
      if (cls === 'berserker') hero.equipped = ['leap', 'roar', 'bloodFeast', 'recklessBlow'];
      return [cls, hero];
    }));
    const game = newGame(sanitise({ stage, cleared: 30, repeat: true, heroes, lineup: ['fighter', 'berserker', 'archer', 'witch'] }), seeded(seed));
    let leaps = 0;
    for (let i = 0; i < 180 * 30; i++) {
      step(game, 1 / 30);
      leaps += takeEvents(game).filter((e) => e.type === 'heroleap').length;
      for (const h of game.heroes) if (!h.fallen && !h.returning) assert.ok(h.x > game.camera, `${h.cls} on stage ${stage} after ${(i / 30).toFixed(0)}s`);
    }
    assert.ok(leaps > 2);
  }
});
