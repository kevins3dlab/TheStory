// The witch: joining, poison, Boil Over, Heavy Hex, her helpers, saves, and that squads without her play as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fakePage } from './fake-page.js';
import { CLASSES } from '../src/data/classes.js';
import { HEX, MARK } from '../src/data/effects.js';
import { HELPERS, MOST_HELPERS } from '../src/data/helpers.js';
import { MONSTERS } from '../src/data/monsters.js';
import { PASSIVES } from '../src/data/passives.js';
import { SKILLS } from '../src/data/skills.js';
import { enterStage, maxHp, newGame, progressOf, rangeIn, restartStage, spawnFight, step, takeEvents, tapSkill } from '../src/rules/combat.js';
import { freeze, mark, noEffects } from '../src/rules/effects.js';
import { noGear, rollDrop } from '../src/rules/gear.js';
import { everyone } from '../src/rules/heroes.js';
import { heroStats, monsterExp } from '../src/rules/levels.js';
import { addPoison, jumping, poisonWorks } from '../src/rules/poison.js';
import { freshHero, skillsOf, unlockSkills } from '../src/rules/team.js';
import { SAVE_VERSION, sanitise } from '../src/save.js';
import { TABS } from '../src/ui/hero-page.js';
import { createHeroesPage } from '../src/ui/heroes-page.js';
import { seeded } from './simulate.js';

const DT = 1 / 60;
const venom = PASSIVES.slowVenom;
const close = (a, b, what = '') => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${what} ${a} is not ${b}`);
const of = (events, type) => events.filter((e) => e.type === type);
const copy = (value) => JSON.parse(JSON.stringify(value));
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
// The witch only does what a test asks for, in front of harmless monsters of these kinds. friends: the others stand there too, and do nothing.
function alone({ equipped = [], kinds = ['mossling'], at = [100, 130, 160], level = 40, hp = 1e9, friends = false, random = () => 0.99 } = {}) {
  const progress = sanitise({ stage: 11, cleared: 20, lineup: ['witch', 'mage', 'archer', 'fighter'], heroes: heroes({ fighter: level, mage: level, archer: level, witch: level }) });
  progress.heroes.witch.equipped = [...equipped, null, null, null, null].slice(0, 4);
  const game = newGame(progress, random);
  const [hero, ...others] = game.heroes;
  Object.assign(hero, { attackIn: 1e9, strongIn: 1e9 });
  for (const h of others) Object.assign(h, friends ? { attackIn: 1e9, strongIn: 1e9, castIn: 1e9 } : { fallen: true, hp: 0, reviveIn: 1e9 });
  spawnFight(game);
  game.waves = [];
  game.monsters = kinds.map((kind, i) => ({ ...game.monsters[0], ...noEffects(), id: 500 + i, kind, boss: !!MONSTERS[kind].boss, x: hero.x + at[i], hp, maxHp: hp, atk: 0, stunFor: 1e9 }));
  takeEvents(game);
  return { game, hero, others, monsters: game.monsters };
}
// The skills on the bar go off once, and then the witch only stands there.
function cast(game, hero, seconds = 1) {
  Object.assign(hero, { cooldowns: {}, castIn: 0 });
  const events = run(game, DT);
  hero.castIn = 1e9;
  return [...events, ...run(game, seconds)];
}
const poison = (monster, count, power = 10) => addPoison(monster, Array(count).fill(power));

// ---------- joining ----------

test('clearing 1-5 brings the witch once: one level under the weakest, in Rare gear of that area, with a branch', () => {
  const game = newGame(sanitise({ stage: 5, cleared: 4, fight: 9, heroes: heroes({ fighter: 14, mage: 12, archer: 13, rogue: 13 }) }), seeded(1));
  const win = () => {
    spawnFight(game);
    game.waves = [];
    game.monsters.length = 1;
    game.monsters[0].hp = 0;
    step(game, DT);
    return of(takeEvents(game), 'join').map((e) => e.hero);
  };
  assert.deepEqual(win(), ['witch']);
  const witch = game.bench.find((h) => h.cls === 'witch');
  assert.deepEqual([witch.level, witch.equipped], [11, ['callToadlings', 'bubblingBrew', null, null]]);
  assert.deepEqual(Object.values(witch.gear).filter(Boolean).map((i) => [i.type, i.tier, i.rank]), [['branch', 2, 'rare'], ['gloves', 2, 'rare'], ['hat', 2, 'rare'], ['shoes', 2, 'rare']]);
  enterStage(game, 5);
  game.fight = 9;
  assert.deepEqual(win(), []);
});

test('an old save that has cleared 1-5 gets her at the next start, and nobody loses anything', () => {
  assert.equal(SAVE_VERSION, 31);
  const old = { stage: 9, cleared: 8, gold: 9, lineup: ['rogue', 'mage', 'archer'], heroes: heroes({ fighter: 15, mage: 14, archer: 16, rogue: 13 }), bag: [{ id: 3, type: 'hat', tier: 2, rank: 'epic' }], nextItem: 4 };
  const game = newGame(sanitise(copy(old)));
  assert.deepEqual(takeEvents(game), [{ type: 'join', hero: 'witch' }]);
  const { heroes: { witch, ...rest }, nextItem, ...now } = progressOf(game);
  const { heroes: before, nextItem: was, ...same } = sanitise(copy(old));
  assert.deepEqual([now, nextItem, witch.level], [same, was + 4, 12]);
  for (const cls of Object.keys(rest)) assert.deepEqual({ cls, ...rest[cls] }, before[cls]);
  assert.deepEqual(takeEvents(newGame(sanitise(copy(progressOf(game))))), []);
});

test('before 1-5 she is taken out of a save, and her gear goes to the bag', () => {
  const all = heroes({ fighter: 9, mage: 8, archer: 7, witch: 30 });
  all.witch.gear = { ...noGear(), weapon: { id: 5, type: 'branch', tier: 8, rank: 'rare' } };
  const clean = sanitise({ stage: 5, cleared: 4, lineup: ['witch', 'mage', 'archer', 'fighter'], heroes: all });
  assert.deepEqual([clean.heroes.witch, clean.lineup, clean.bag.map((i) => i.type)], [undefined, ['fighter', 'rogue', 'mage', 'archer'], ['branch']]);
});

test('branches only drop once she is here', () => {
  const drops = (joined) => { const luck = seeded(4); return Array.from({ length: 3000 }, () => rollDrop(9, true, luck, joined).type).filter((type) => type === 'branch').length; };
  const start = ['fighter', 'mage', 'archer', 'rogue'];
  assert.equal(drops(start), 0);
  assert.ok(drops([...start, 'witch']) > 3000 * 0.07);
});

// ---------- poison ----------

test('every hit adds one poison, the flask two, only on what it hits, and the event says how many there are', () => {
  const { game, hero, monsters: [a, b, far] } = alone({ kinds: ['mossling', 'mossling', 'mossling'], at: [100, 130, 700], equipped: ['bubblingBrew'] });
  hero.castIn = 1e9;
  hero.attackIn = 0;
  let events = run(game, 0.5);
  assert.deepEqual([a.poison.stacks, b.poison, of(events, 'poison')], [1, null, [{ type: 'poison', monster: a.id, x: a.x, stacks: 1 }]]);
  hero.attackIn = 1e9;
  hero.strongIn = 0;
  hero.castIn = 0;
  hero.equipped = [null, null, null, null];
  run(game, 0.5);
  assert.equal(a.poison.stacks, 2, 'the strong hit too');
  hero.equipped = ['bubblingBrew', null, null, null];
  cast(game, hero);
  assert.deepEqual([a.poison.stacks, b.poison.stacks, far.poison], [4, 2, null]);
});

test('poison does its part of her attack every second, up to 10, and all of it for its full time', () => {
  const [monster] = alone().monsters;
  poison(monster, 4);
  let lost = 0;
  for (let t = 0; t < venom.time + 1; t += DT) lost += poisonWorks(monster, DT);
  close(lost, 4 * 10 * venom.time);
  assert.equal(monster.poison, null);
  poison(monster, 30);
  assert.deepEqual([monster.poison.stacks, venom.most], [10, 10]);
  const { game, hero, monsters: [one] } = alone();
  hero.attackIn = 0;
  run(game, 0.5);
  close(one.poison.doses[0].perSecond, heroStats(hero).atk * venom.perSecond);
});

test('every new poison starts the time again for all, also when there is no room for it', () => {
  const [monster] = alone().monsters;
  for (const count of [1, 9, 1]) {
    poison(monster, count);
    for (let t = 0; t < 6; t += DT) poisonWorks(monster, DT);
    assert.ok(Math.abs(monster.poison.left - (venom.time - 6)) <= DT * 1.01, String(monster.poison.left));
    assert.ok(monster.poison.stacks > 0);
  }
  assert.equal(monster.poison.stacks, 10);
});

test('with too much poison the weakest goes', () => {
  const [monster] = alone().monsters;
  poison(monster, 10, 5);
  poison(monster, 1, 8);
  poison(monster, 1, 1);
  assert.deepEqual(monster.poison.doses.map((dose) => dose.power), [8, ...Array(9).fill(5)]);
});

test('armor and mark count when the poison is added and not again later, like bleeding', () => {
  const [boss] = alone({ kinds: ['oldStump'] }).monsters;
  mark(boss);
  poison(boss, 1);
  boss.markedFor = 0;
  close(boss.poison.doses[0].perSecond, 10 * (1 + MARK.more) * (1 - MONSTERS.oldStump.armor));
});

test('it works 50% faster on a frozen monster and on a chilled boss', () => {
  const lost = (kind, ice) => {
    const [monster] = alone({ kinds: [kind] }).monsters;
    poison(monster, 5);
    if (ice) freeze(monster);
    let sum = 0;
    for (let t = 0; t < 1.5; t += DT) sum += poisonWorks(monster, DT);
    return sum;
  };
  for (const kind of ['mossling', 'oldStump']) close(lost(kind, true), lost(kind, false) * 1.5, kind);
});

test('half of the poison, rounded down, jumps to the two closest in reach. One poison does not jump', () => {
  const jump = (count) => {
    const { game, monsters } = alone({ kinds: Array(5).fill('mossling'), at: [100, 130, 60, 190, 100 + venom.reach + 60] });
    const x = monsters[0].x;
    poison(monsters[0], count);
    monsters[0].hp = 0;
    const events = run(game, DT);
    assert.deepEqual(of(events, 'spread').map((e) => [e.x, e.to]), count > 1 ? [[x, x + 30], [x, x - 40]] : []);
    return monsters.slice(1).map((m) => m.poison?.stacks ?? 0);
  };
  assert.deepEqual([jump(7), jump(1)], [[3, 3, 0, 0], [0, 0, 0, 0]]);
  const { game, monsters } = alone({ kinds: ['mossling', 'mossling'], at: [100, 100 + venom.reach + 5] });
  poison(monsters[0], 10);
  monsters[0].hp = 0;
  assert.equal(of(run(game, DT), 'spread').length, 0, 'too far away');
});

test('poison that defeats a whole group jumps once for each monster that falls and comes to an end', () => {
  const { game, monsters } = alone({ kinds: Array(8).fill('mossling'), at: [100, 105, 110, 115, 120, 125, 130, 135], hp: 1 });
  poison(monsters[0], 10);
  monsters[0].hp = 0.001;
  for (let i = 0; i < 30 * 60 && game.fight === 0; i++) {
    const before = game.monsters.length;
    step(game, DT);
    const events = takeEvents(game);
    assert.ok(of(events, 'spread').length <= 2 * of(events, 'defeat').length && of(events, 'defeat').length <= before);
  }
  assert.ok(jumping({ poison: { stacks: 10, doses: Array(10).fill({ power: 1 }) } }).length < 10, 'always less than before');
});

test('a monster that falls to poison pays like any other, also when the witch is down, and nobody is healed', () => {
  const { game, hero, others, monsters: [monster] } = alone({ friends: true, hp: 1 });
  Object.assign(hero, { fallen: true, hp: 0, reviveIn: 1e9 });
  others[0].hp = 50;
  poison(monster, 3);
  const gold = game.gold;
  const before = others[0].exp;
  let hp = 0;
  const events = [];
  while (!events.some((e) => e.type === 'defeat')) { hp = others[0].hp; step(game, DT); events.push(...takeEvents(game)); }
  assert.deepEqual([of(events, 'poisontick').length, of(events, 'defeat').length, hp], [1, 1, 50]);
  assert.ok(game.gold > gold && game.fight === 1);
  assert.equal(others[0].exp - before, Math.round(monsterExp('mossling', 11)));
});

// ---------- Boil Over and Heavy Hex ----------

test('Boil Over: all poison goes off at once, half stays with its time, and the strongest stays', () => {
  const { game, hero, monsters: [monster] } = alone({ equipped: ['boilOver'] });
  poison(monster, 6, 10);
  poison(monster, 1, 20);
  monster.poison.left = 5;
  const [boil] = of(cast(game, hero, 0), 'boil');
  const amount = 80 * SKILLS.boilOver.seconds;
  assert.deepEqual(boil, { type: 'boil', monster: monster.id, x: monster.x, stacks: 7, amount, dealt: [{ by: 'witch', from: 'boilOver', took: amount }] });
  assert.deepEqual(monster.poison.doses.map((dose) => dose.power), [20, 10, 10]);
  assert.equal(monster.poison.stacks, 3);
  assert.ok(monster.poison.left < 5);
});

test('by itself Boil Over waits for enough poison, a tap takes less, but never none', () => {
  const boils = (count, tap) => {
    const { game, hero, monsters: [monster] } = alone({ equipped: ['boilOver'] });
    poison(monster, count);
    if (tap) tapSkill(game, 'witch', 'boilOver');
    return of(cast(game, hero, 0), 'boil').length;
  };
  const { from } = SKILLS.boilOver;
  assert.deepEqual([boils(from - 1), boils(from), boils(1, true), boils(0, true)], [0, 1, 1, 0]);
});

test('a monster that falls to Boil Over still passes on half of what is left', () => {
  const { game, hero, monsters } = alone({ equipped: ['boilOver'], kinds: ['mossling', 'mossling'], at: [100, 130] });
  poison(monsters[0], 10);
  monsters[0].hp = 1;
  const events = cast(game, hero, 0);
  assert.deepEqual([of(events, 'defeat').length, monsters[1].poison.stacks], [1, 2]);
});

test('Heavy Hex: 25% less damage for 6 seconds, by a boss too, to heroes and helpers, and never more than that', () => {
  for (const kind of ['mossling', 'oldStump']) {
    const { game, hero, monsters: [monster] } = alone({ equipped: ['heavyHex'], kinds: [kind] });
    const events = [...cast(game, hero, 0.5), ...cast(game, hero, 0.5)];
    assert.deepEqual(of(events, 'hex').map((e) => [e.monster, e.x]), [[monster.id, monster.x], [monster.id, monster.x]]);
    assert.ok(monster.hexFor <= HEX.time && monster.hexFor > HEX.time - 1);
    const bite = () => {
      const before = hero.hp = maxHp(hero);
      Object.assign(monster, { x: hero.x, atk: 40, attackIn: 0, stunFor: 0 });
      step(game, DT);
      monster.stunFor = 1e9;
      return before - hero.hp;
    };
    close(bite(), 30, kind);
    run(game, HEX.time);
    close(bite(), 40, `${kind} later`);
  }
});

// ---------- helpers ----------

test('Call Toadlings: two of them, with parts of her HP and attack, gear included', () => {
  const { game, hero, monsters: [monster] } = alone({ equipped: ['callToadlings'] });
  const plain = heroStats(hero);
  hero.gear.hat = { id: 1, type: 'hat', tier: 8, rank: 'epic' };
  hero.gear.weapon = { id: 2, type: 'branch', tier: 8, rank: 'epic' };
  const calls = of(cast(game, hero, 0), 'call');
  assert.deepEqual(calls.map(({ x, ...e }) => e), game.helpers.map(({ id }) => ({ type: 'call', hero: 'witch', skill: 'callToadlings', helper: id, kind: 'toadling' })));
  assert.equal(calls.length, 2);
  const [one] = game.helpers;
  const now = heroStats(hero);
  assert.ok(now.maxHp > plain.maxHp && now.atk > plain.atk);
  assert.deepEqual([one.maxHp, one.hp, one.owner], [Math.round(now.maxHp * HELPERS.toadling.hp), one.maxHp, 'witch']);
  const events = run(game, 3);
  const [first] = of(events, 'helperattack');
  assert.deepEqual([first.monster, first.kind], [monster.id, 'toadling']);
  assert.equal(of(events, 'damage')[0].amount, Math.round(now.atk * HELPERS.toadling.atk));
  assert.ok(monster.poison.stacks === of(events, 'helperattack').length && monster.poison.stacks > 1, 'each hit adds one poison');
  close(monster.poison.doses[0].power, now.atk * venom.perSecond, 'as strong as her own');
});

test('Old Croaker jumps on the group, hits all of it at once and stays in front of it', () => {
  const { game, hero, monsters } = alone({ equipped: ['oldCroaker'], kinds: ['mossling', 'mossling'], at: [140, 200] });
  const events = cast(game, hero, 0);
  const hits = of(events, 'damage');
  assert.deepEqual(hits.map((e) => [e.monster, e.amount, e.skill]), monsters.map((m) => [m.id, Math.round(heroStats(hero).atk * SKILLS.oldCroaker.power), 'oldCroaker']));
  assert.deepEqual(monsters.map((m) => m.poison.stacks), [1, 1]);
  const [toad] = game.helpers;
  assert.ok(toad.kind === 'croaker' && toad.x > hero.x && toad.x < monsters[0].x);
  assert.equal(toad.maxHp, Math.round(maxHp(hero) * HELPERS.croaker.hp));
});

test('no helpers without a monster in reach, also not for a tap', () => {
  const { game, hero } = alone({ equipped: ['callToadlings'], at: [900] });
  tapSkill(game, 'witch', 'callToadlings');
  assert.equal(of(cast(game, hero, 0), 'call').length, 0);
  assert.deepEqual(hero.wanted, ['callToadlings']);
});

test('at most three at once: a new call sends the oldest away', () => {
  const { game, hero } = alone({ equipped: ['callToadlings'] });
  cast(game, hero, 0.5);
  const [oldest, second] = game.helpers.map((h) => h.id);
  const gone = of(cast(game, hero, 0), 'helpergone');
  assert.equal(game.helpers.length, MOST_HELPERS);
  assert.deepEqual([gone.map((e) => [e.helper, e.why]), game.helpers[0].id], [[[oldest, 'time']], second]);
});

test('monsters attack whoever is closest, a helper falls, and its time runs out', () => {
  const { game, hero, monsters: [monster] } = alone({ equipped: ['callToadlings'], at: [120] });
  cast(game, hero, 2);
  const [first, second] = game.helpers;
  Object.assign(monster, { x: first.x + 10, atk: 7, attackIn: 0, stunFor: 0 });
  const hp = hero.hp;
  const nearest = game.helpers.reduce((a, b) => (Math.abs(b.x - monster.x) < Math.abs(a.x - monster.x) ? b : a));
  const [hurt] = of(run(game, DT), 'helperhurt');
  assert.deepEqual([hurt.helper, hurt.amount, nearest.maxHp - nearest.hp, hero.hp], [nearest.id, 7, 7, hp]);
  Object.assign(monster, { atk: 1e6, attackIn: 0 });
  const gone = of(run(game, DT), 'helpergone');
  assert.deepEqual(gone, [{ type: 'helpergone', helper: nearest.id, kind: 'toadling', x: nearest.x, why: 'fell' }]);
  monster.stunFor = 1e9;
  const other = first === nearest ? second : first;
  const last = of(run(game, HELPERS.toadling.time), 'helpergone');
  assert.deepEqual([last.map((e) => [e.helper, e.why]), game.helpers], [[[other.id, 'time']], []]);
});

test('helpers walk with the squad, and are no heroes for places, camera, healing and EXP', () => {
  const walk = (withHelpers) => {
    const { game, hero } = alone({ equipped: ['callToadlings', 'warmGlow'], friends: true });
    if (withHelpers) cast(game, hero, 0);
    else run(game, DT);
    hero.castIn = 1e9;
    for (const helper of game.helpers) helper.hp = 5;
    Object.assign(game.monsters[0], { x: hero.x + 5000, stunFor: 1e9 });
    game.heroes[1].castIn = 0;
    game.heroes[1].equipped = ['warmGlow', null, null, null];
    tapSkill(game, 'mage', 'warmGlow');
    let moved = 0;
    const events = run(game, 4, () => { moved += game.helpers.filter((h) => h.moving).length; });
    return { game, moved, events };
  };
  const [plain, helped] = [walk(false), walk(true)];
  assert.deepEqual(helped.game.heroes.map((h) => h.x), plain.game.heroes.map((h) => h.x));
  assert.equal(helped.game.camera, plain.game.camera);
  const front = Math.max(...helped.game.heroes.map((h) => h.x));
  assert.ok(helped.moved > 0 && helped.game.helpers.every((h) => h.x > front && h.x < front + 100), 'in front, but not far');
  assert.deepEqual(helped.game.helpers.map((h) => h.hp), [5, 5], 'nobody heals them');
  assert.equal(rangeIn([{ cls: 'witch' }], { cls: 'witch' }), CLASSES.witch.range);
  assert.deepEqual(Object.keys(progressOf(helped.game)).sort(), Object.keys(progressOf(plain.game)).sort(), 'and they are not saved');
});

test('when the witch falls they finish their time. When all heroes are down the try is lost', () => {
  const { game, hero, others } = alone({ equipped: ['callToadlings'], friends: true });
  cast(game, hero, 0);
  hero.hp = 0;
  const events = run(game, 5);
  assert.deepEqual([of(events, 'fall').length, of(events, 'wipe').length, game.helpers.length], [1, 0, 2]);
  assert.ok(of(events, 'helperattack').length > 3);
  for (const h of others) h.hp = 0;
  assert.equal(of(run(game, DT), 'wipe').length, 1);
  run(game, 2);
  assert.deepEqual(game.helpers, [], 'the new try starts without them');
});

test('a restart, another stage and a cleared stage end them', () => {
  for (const [what, end] of Object.entries({
    restart: (game) => restartStage(game),
    enter: (game) => enterStage(game, 3),
    clear(game) { game.fight = 9; game.monsters[0].hp = 0; step(game, DT); },
  })) {
    const { game, hero } = alone({ equipped: ['callToadlings'] });
    cast(game, hero, 0);
    assert.equal(game.helpers.length, 2);
    end(game);
    assert.deepEqual(game.helpers, [], what);
  }
});

test('helpers leave a chest alone', () => {
  const { game, hero } = alone({ equipped: ['callToadlings'] });
  cast(game, hero, 0);
  game.monsters = [];
  game.chest.here = { id: 7, x: hero.x + 40, hits: 0, dropIn: 0 };
  assert.equal(of(run(game, 3), 'chesthit').length, 0);
});

// The Cinder Stag counts as level 60 here: far above the level of a boss its bites are too soft to test anything (step 17).
test('with the best gear at level 60 her helpers alone do not carry her through the last stage', () => {
  const all = heroes({ fighter: 60, mage: 60, archer: 60, witch: 60 });
  all.witch.gear = Object.fromEntries([['weapon', 'branch'], ['gloves', 'gloves'], ['hat', 'hat'], ['shoes', 'shoes']].map(([slot, type], i) => [slot, { id: i + 1, type, tier: 8, rank: 'legendary' }]));
  all.witch.equipped = ['callToadlings', 'oldCroaker', 'heavyHex', 'bubblingBrew'];
  const game = newGame(sanitise({ stage: 30, cleared: 30, repeat: true, lineup: ['witch', 'mage', 'archer', 'fighter'], heroes: all }), seeded(3));
  for (const [slot, one] of Object.entries(game.heroes[0].gear)) if (one) game.heroes[0].gear[slot] = { ...one, lines: [] }; // only the skills are looked at here, not how lucky the bonus lines are
  let falls = 0;
  for (let t = 0; t < 1200; t += 1 / 20) {
    for (const h of game.heroes.slice(1)) Object.assign(h, { fallen: true, hp: 0, reviveIn: 99 });
    for (const m of game.monsters) if (m.boss) m.level = 60;
    step(game, 1 / 20);
    falls += of(takeEvents(game), 'fall').length;
  }
  assert.ok(falls >= 1, String(falls));
});

// ---------- the texts ----------

test('the words have the real numbers and fit a phone', (t) => {
  assert.deepEqual(skillsOf('witch').map((id) => SKILLS[id].level), [1, 6, 12, 16, 20, 26, 30]);
  const says = (id, ...parts) => { for (const part of parts) assert.ok(SKILLS[id].about.includes(part), `${id}: ${part}`); assert.ok(SKILLS[id].about.length <= 130, id); };
  const part = (n) => `${Math.round(n * 100)}%`;
  says('callToadlings', `${HELPERS.toadling.time}s`, `${part(HELPERS.toadling.hp)} of her HP`, `${part(HELPERS.toadling.atk)} of her attack`);
  says('bubblingBrew', `${SKILLS.bubblingBrew.poison} poison each`);
  says('heavyHex', `${part(HEX.less)} less damage for ${HEX.time}s`);
  says('boilOver', `${SKILLS.boilOver.seconds}s of it`, 'Half', `${SKILLS.boilOver.from} poison or more`);
  says('oldCroaker', `${HELPERS.croaker.time}s`, `${part(HELPERS.croaker.hp)} of her HP`);
  assert.equal(SKILLS.boilOver.stays, 0.5);
  assert.equal(venom.spread, 0.5, 'the tab says half');
  const words = TABS.passives.html({}, { cls: 'witch', level: 1, gear: noGear(), hp: 1 });
  assert.match(words, /Slow Venom.*10% of her attack every second\. Up to 10 add up, for 10 seconds.*the 2 closest ones.*50% faster.*Always on/s);
  const { part: el } = fakePage(t);
  const page = createHeroesPage({});
  page.update(newGame(sanitise({ stage: 3, cleared: 2 })));
  assert.match(el('bench').innerHTML, /Clear 1-5 to meet the Witch/);
});

// ---------- squads without her ----------

// Every event of 15 minutes on 1-10, in short. First made with the game as it was before the witch existed,
// and made again, for 1-10, with the game as it was before every stage had its own boss. 1-10 kept its monsters and its boss.
// Only what drops may differ, because branches are now among the finds. If other numbers of the game are changed on purpose, make new ones.
// The boss event says since then which boss it is, and an attack where it goes, so both are left out.
// Made once more for four heroes. With three heroes and without the factor FOUR, the old numbers still came out.
// The two with the archer in 2nd place were made again when heroes who get up no longer stop off the screen.
// And once more for what works together (step 14, part 1). With the new parts off and the old numbers of the skills, the old ones still came out.
// All made again for the stagger bar and the new numbers of step 17. With a bar that never fills and the numbers from before, the old ones still came out.
// And when the skills of step 14 got their big numbers back. With the smaller ones, the old ones still came out.
// And for the ultimates (step 23). Without them, the old ones still came out.
// And when their bar began to fill by fighting instead of in 50 seconds.
// And for the skills of level 16 (step 14, part 2), which are on the bar of everybody here. With the bars from before, the old ones still came out.
// Three with the berserker once more, when the camera learned to keep whoever stands furthest back in view after a leap. Without Leap nothing changed.
// And when every stage began to start with an empty bar of the ultimate. With a bar that stays, the old ones still came out.
// All of them once more when a find got bonus lines: it takes one more number from the luck. Without that number the old ones still came out.
// Made again for step 33: second passives, better skills, bosses and monsters with more HP.
const BEFORE = {
  'fighter,rogue,mage,archer': '19e06a8cf0e80cc8', 'fighter,berserker,rogue,mage': '29ece56606d8e596', 'berserker,rogue,mage,archer': '3c66f54aa7caf5bd',
  'fighter,archer,rogue,berserker': '92167188074f7a14', 'mage,archer,fighter,berserker': '5a6ccbfeaf176387',
};
// The fingerprints are from step 36, when monsters got more HP and bosses began to leave accessories, which asks the luck once more. With the HP from before they were still those of the witch's own step.
test('squads without the witch play exactly as before: same luck, same fights', () => {
  for (const [line, was] of Object.entries(BEFORE)) {
    const game = newGame(sanitise({ stage: 10, cleared: 20, repeat: true, lineup: line.split(','), heroes: heroes({ fighter: 20, mage: 20, archer: 20, rogue: 20, berserker: 20 }) }), seeded(7));
    assert.ok(everyone(game).some((h) => h.cls === 'witch'), 'she waits on the bench');
    const seen = [];
    for (let i = 0; i < 30 * 60 * 15; i++) {
      step(game, 1 / 30);
      for (const { item, dealt, ...e } of takeEvents(game)) { // without dealt: who did it changes nothing in a fight
        if (e.type === 'attack') delete e.toX;
        if (e.type === 'stageclear') { delete e.gold; delete e.waits; } // from step 39 on. The rest is still the same
        if (e.type !== 'join') seen.push(e.type === 'boss' ? '{"type":"boss"}' : JSON.stringify(e, (key, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)));
      }
    }
    assert.equal(createHash('sha256').update(seen.join()).digest('hex').slice(0, 16), was, line);
  }
});

test('every bite of a helper gives the witch a little HP back, but not when she is down', () => {
  for (const down of [false, true]) {
    const { game, hero } = alone({ equipped: ['callToadlings'], friends: true });
    cast(game, hero, 0);
    hero.hp = maxHp(hero) / 2;
    if (down) Object.assign(hero, { fallen: true, hp: 0, reviveIn: 1e9 });
    const before = hero.hp;
    const bites = of(run(game, 3), 'helperattack').length;
    assert.ok(bites > 2);
    close(hero.hp - before, down ? 0 : bites * maxHp(hero) * PASSIVES.slowVenom.sip);
  }
});
