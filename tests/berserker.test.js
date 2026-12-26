// Rage, Blood Thirst, paying with HP, three close-up heroes, joining after 2-3, saves, and how it all looks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeCanvas } from './fake-canvas.js';
import { fakePage } from './fake-page.js';
import { CLASSES } from '../src/data/classes.js';
import { PASSIVES } from '../src/data/passives.js';
import { BAG_SIZE } from '../src/data/gear.js';
import { SKILLS } from '../src/data/skills.js';
import { changeGear, changeLineup, maxHp, newGame, progressOf, rangeIn, spawnFight, step, takeEvents, tapSkill } from '../src/rules/combat.js';
import { isWeaker, noGear, rollDrop, wear } from '../src/rules/gear.js';
import { everyone, shareExp } from '../src/rules/heroes.js';
import { expNeeded, heroStats, rageOf } from '../src/rules/levels.js';
import { freshHero, skillsOf, unlockSkills } from '../src/rules/team.js';
import { sanitise } from '../src/save.js';
import { createBagPage } from '../src/ui/bag-page.js';
import { createFightView } from '../src/ui/fight.js';
import { createHud } from '../src/ui/hud.js';
import { createHeroPage } from '../src/ui/hero-page.js';
import { createHeroesPage } from '../src/ui/heroes-page.js';
import { seeded } from './simulate.js';

const DT = 1 / 60;
const START = ['fighter', 'rogue', 'mage', 'archer'];
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-6, `${what ?? ''} ${a}, not ${b}`);
const copy = (value) => JSON.parse(JSON.stringify(value));
const item = (id, type = 'hat', tier = 1, rank = 'rare') => ({ id, type, tier, rank });
const classes = (list) => list.map((h) => h.cls);
const find = (game, cls) => everyone(game).find((h) => h.cls === cls);
const run = (game, seconds, each = () => {}) => {
  const seen = [];
  for (let t = 0; t < seconds; t += DT) { step(game, DT); seen.push(...takeEvents(game)); each(); }
  return seen;
};
const heroes = (levels) => Object.fromEntries(Object.entries(levels).map(([cls, level]) => {
  const hero = Object.assign(freshHero(cls), { level });
  unlockSkills(hero, 1);
  return [cls, hero];
}));
const squad = (lineup, more = {}) => newGame(sanitise({ stage: 21, cleared: 20, lineup, heroes: heroes({ fighter: 20, mage: 20, archer: 20, rogue: 20, berserker: 20 }), ...more }), seeded(2));
const still = (game, x, more = {}) => ({ ...game.monsters[0], id: 900 + x, x, hp: 1e9, maxHp: 1e9, atk: 0, stunFor: 1e9, ...more });

// One hero with this part of their HP beside tough and harmless monsters. The others are out of the way.
function alone(equipped = [], { part = 1, monsters = 1, cls = 'berserker', hp = 1e9 } = {}) {
  const game = squad([cls, ...START.filter((one) => one !== cls)].slice(0, 4));
  const [hero] = game.heroes;
  hero.equipped = [...equipped, null, null, null, null].slice(0, 4);
  hero.level = 60;
  hero.hp = maxHp(hero) * part;
  hero.strongIn = 1e9; // only what the test asks for
  for (const h of game.heroes.slice(1)) Object.assign(h, { fallen: true, hp: 0, reviveIn: 1e9 });
  spawnFight(game);
  game.waves = [];
  game.monsters = Array.from({ length: monsters }, (_, i) => still(game, hero.x + 40 + i, { hp, maxHp: hp }));
  takeEvents(game);
  return { game, hero };
}
// One step, in which the hero does one thing.
const once = (game) => { step(game, DT); return takeEvents(game); };
const damages = (events) => events.filter((e) => e.type === 'damage' && e.monster);

// ---------- rage ----------

test('rage: no extra damage with full HP, 80% more with nothing left, evenly in between, and only for the berserker', () => {
  const hero = { cls: 'berserker', level: 30 };
  for (const [left, power] of [[1, 1], [0.75, 1.2], [0.5, 1.4], [0, 1.8]]) near(rageOf({ ...hero, hp: maxHp(hero) * left }).power, power);
  for (const cls of ['fighter', 'mage', 'archer', 'rogue']) assert.deepEqual(rageOf({ cls, level: 30, hp: 1 }), { anger: 0, power: 1, drain: 0 });
  for (const part of [1, 0.5]) {
    const { game, hero: angry } = alone([], { part });
    assert.equal(damages(once(game))[0].amount, Math.round(heroStats(angry).atk * (part === 1 ? 1 : 1.4)));
  }
});

test('rage and Blood Thirst are plain numbers that any class can have', () => {
  CLASSES.fighter.luck = { rage: 1, drain: 0.1 };
  try {
    const { game, hero } = alone([], { cls: 'fighter', part: 0.5 });
    const { atk } = heroStats(hero);
    const before = hero.hp;
    assert.equal(damages(once(game))[0].amount, Math.round(atk * 1.5));
    near(hero.hp - before, atk * 1.5 * 0.1);
  } finally { delete CLASSES.fighter.luck; }
});

// ---------- Blood Thirst ----------

test('Blood Thirst: 5% of the damage comes back, up to 25% the more HP is missing', () => {
  near(rageOf({ cls: 'berserker', level: 9, hp: 1e9 }).drain, 0.05);
  near(rageOf({ cls: 'berserker', level: 9, hp: 0 }).drain, 0.25);
  const { game, hero } = alone([], { part: 0.9 });
  const before = hero.hp;
  once(game);
  near(hero.hp - before, heroStats(hero).atk * 1.08 * 0.07);
});

test('every monster that is hit counts, but only the HP it still had', () => {
  const healed = (monsters, hp) => {
    const { game, hero } = alone(['wildSwing'], { part: 0.9, monsters, hp });
    hero.attackIn = 9;
    game.monsters.push(still(game, hero.x + 3000)); // or the fight is won, which heals too
    const before = hero.hp;
    once(game);
    return hero.hp - before;
  };
  near(healed(1, 10), 0.7);
  near(healed(5, 10), 3.5, 'five');
  assert.ok(healed(1, 1e9) > 5);
});

test('there is a limit within any second, also with many monsters', () => {
  const { game, hero } = alone(skillsOf('berserker').filter((id) => id !== 'bloodFeast' && id !== 'recklessBlow'), { monsters: 9 });
  const most = maxHp(hero) * 0.035 * PASSIVES.bloodThirst.limit; // his skills make them bleed, and then the limit is higher
  const log = [];
  for (let t = 0; t < 12; t += DT) {
    hero.hp = 1;
    hero.cooldowns = {};
    step(game, DT);
    log.push(hero.hp - 1);
  }
  let seen = 0;
  for (let i = 0; i + 59 < log.length; i++) seen = Math.max(seen, log.slice(i, i + 59).reduce((a, b) => a + b, 0));
  assert.ok(seen <= most + 1e-6 && seen > most * 0.99, `${seen} of ${most}`);
});

test('an area hit that finds nobody any more heals nothing', () => {
  CLASSES.archer.luck = { critChance: 1, critHeal: 1, drain: 0.5 };
  try {
    for (const gone of [false, true]) {
      const { game, hero } = alone(['arrowRain'], { cls: 'archer', part: 0.5 });
      hero.attackIn = 1e9;
      once(game);
      assert.equal(game.shots.length, 1);
      const before = hero.hp;
      if (gone) game.monsters = [still(game, hero.x + 3000)];
      const events = run(game, 2);
      assert.ok(events.some((e) => e.type === 'impact'));
      assert.equal(hero.hp > before, !gone);
    }
  } finally { delete CLASSES.archer.luck; }
});

// The last stand is left out here: healing by damage alone may not make anybody immortal.
// The Cinder Stag counts as level 60 here: far above the level of a boss its bites are too soft to test anything (step 17).
test('with the best gear at level 60, the berserker still falls on the last stage without the last stand', (t) => {
  const { stand } = CLASSES.berserker;
  delete CLASSES.berserker.stand;
  t.after(() => { CLASSES.berserker.stand = stand; });
  const best = (weapon, id) => ({ weapon: item(id, weapon, 8, 'legendary'), gloves: item(id + 1, 'gloves', 8, 'legendary'), hat: item(id + 2, 'hat', 8, 'legendary'), shoes: item(id + 3, 'shoes', 8, 'legendary') });
  const start = { berserker: freshHero('berserker'), mage: freshHero('mage'), archer: freshHero('archer') };
  Object.entries(start).forEach(([cls, hero], i) => { hero.level = 60; unlockSkills(hero, 1); hero.gear = best({ berserker: 'axe', mage: 'staff', archer: 'bow' }[cls], i * 4 + 1); });
  start.berserker.equipped = ['wildSwing', 'bloodFeast', 'roar', 'recklessBlow']; // the bar it was measured with
  const game = newGame(sanitise({ stage: 30, cleared: 30, repeat: true, lineup: ['berserker', 'mage', 'archer'], heroes: start }), seeded(1));
  for (const h of game.heroes) for (const [slot, one] of Object.entries(h.gear)) if (one) h.gear[slot] = { ...one, lines: [] }; // healing by damage as it is, without the lines for HP and block
  let falls = 0;
  const wobble = seeded(2); // steps differ a little, as on a real screen. Without it one lucky rhythm can repeat for the whole hour
  // 3 hours: 10 runs of one hour had 0 to 4 falls, 1.4 on average, before and after the skills got their big numbers back.
  for (let t = 0; t < 3 * 3600; t += 1 / 20) { for (const m of game.monsters) if (m.boss) m.level = 60; step(game, (0.9 + 0.2 * wobble()) / 20); falls += takeEvents(game).filter((e) => e.type === 'fall' && e.hero === 'berserker').length; }
  assert.ok(falls >= 2 && falls < 60, String(falls));
});

// ---------- Reckless Blow ----------

test('Reckless Blow costs 12% of max HP after the hit, and the price adds no rage to it', () => {
  const { game, hero } = alone(['recklessBlow']);
  hero.attackIn = 9;
  const events = once(game);
  assert.equal(damages(events)[0].amount, Math.round(heroStats(hero).atk * 4));
  near(hero.hp, maxHp(hero) * 0.88);
  assert.deepEqual(events.filter((e) => e.type === 'cost').map((e) => e.amount), [Math.round(maxHp(hero) * 0.12)]);
  assert.ok(!events.some((e) => e.type === 'damage' && e.hero), 'not a hit on the hero');
});

test('by itself Reckless Blow waits above 30% HP, a tap may go lower, and the last HP is never paid', () => {
  const uses = (part, tapped) => {
    const { game, hero } = alone(['recklessBlow'], { part });
    hero.attackIn = 9;
    if (tapped) tapSkill(game, 'berserker', 'recklessBlow');
    const used = once(game).some((e) => e.type === 'skill');
    assert.ok(hero.hp >= 1 && !hero.fallen);
    assert.equal(hero.wanted.length, tapped && !used ? 1 : 0, 'the tap keeps waiting');
    return used;
  };
  assert.deepEqual([uses(0.31, false), uses(0.29, false)], [true, false]);
  assert.deepEqual([uses(0.2, true), uses(0.1215, true), uses(0.12, true), uses(0.05, true)], [true, true, false, false]);
});

test('it cannot be used to get angry without a fight: no monster, no price', () => {
  const { game, hero } = alone(['recklessBlow']);
  game.monsters[0].x = hero.x + 5000;
  tapSkill(game, 'berserker', 'recklessBlow');
  for (let i = 0; i < 60; i++) step(game, DT);
  assert.equal(hero.hp, maxHp(hero));
  game.monsters = [];
  game.chest.here = { id: 5, x: hero.x + 40, hits: 0, dropIn: 0 };
  step(game, DT);
  assert.equal(hero.hp, maxHp(hero), 'not at a chest either');
});

// ---------- Blood Feast ----------

const { feast, power } = SKILLS.bloodFeast;

test('Blood Feast: one heavy hit with the rage of the missing HP, then one heal, and the hit still drains', () => {
  const { game, hero } = alone(['bloodFeast'], { part: 0.3 });
  hero.attackIn = 9;
  const top = maxHp(hero);
  const hit = heroStats(hero).atk * power * (1 + 0.8 * 0.7);
  const drained = Math.min(hit * (0.05 + 0.2 * 0.7), top * 0.035);
  const events = once(game);
  assert.deepEqual(damages(events).map((e) => [e.amount, e.skill]), [[Math.round(hit), 'bloodFeast']]);
  assert.deepEqual(events.filter((e) => e.type === 'heal').map((e) => e.amount), [Math.round(drained), Math.round(top * feast)]);
  near(hero.hp, top * (0.3 + feast) + drained);
  near(hero.healed.reduce((sum, one) => sum + one.amount, 0), drained, 'only the drain counts for the limit');
});

test('by itself Blood Feast waits until the berserker is badly hurt, a tap does not, and it never heals past full HP', () => {
  const uses = (part, tapped) => {
    const { game, hero } = alone(['bloodFeast'], { part });
    hero.attackIn = 9;
    if (tapped) tapSkill(game, 'berserker', 'bloodFeast');
    const events = once(game);
    assert.ok(hero.hp <= maxHp(hero));
    if (part === 1) assert.ok(!events.some((e) => e.type === 'heal'), 'nothing to heal, so no number');
    return events.some((e) => e.type === 'skill');
  };
  assert.deepEqual([uses(0.39, false), uses(0.41, false), uses(0.41, true), uses(1, true)], [true, false, true, true]);
});

test('Blood Feast needs a monster in reach: not on an empty road and not at a chest, also when tapped', () => {
  const { game, hero } = alone(['bloodFeast'], { part: 0.2 });
  const quiet = () => { for (let i = 0; i < 30; i++) assert.ok(!once(game).some((e) => e.type === 'skill' || e.type === 'heal')); };
  game.monsters[0].x = hero.x + 5000;
  tapSkill(game, 'berserker', 'bloodFeast');
  quiet();
  game.monsters = [];
  game.chest.here = { id: 5, x: hero.x + 40, hits: -1000, dropIn: 0 };
  quiet();
  assert.deepEqual([hero.wanted, hero.hp], [['bloodFeast'], maxHp(hero) * 0.2]);
});

test('the words of Blood Feast say how much it gives back', () => {
  assert.ok(SKILLS.bloodFeast.about.includes(`${feast * 100}% of max HP`));
});

test('an old save: Hot Soup becomes Blood Feast in the same place, with the same Manual mark, once', () => {
  const old = (equipped, manual) => {
    const all = heroes({ fighter: 20, mage: 20, archer: 20, rogue: 20, berserker: 20 });
    Object.assign(all.berserker, { equipped, manual });
    return sanitise(copy({ stage: 21, cleared: 20, lineup: START, heroes: all }));
  };
  const now = old(['roar', null, 'hotSoup', 'wildSwing'], ['roar', 'hotSoup']);
  assert.deepEqual([now.heroes.berserker.equipped, now.heroes.berserker.manual], [['roar', null, 'bloodFeast', 'wildSwing'], ['bloodFeast', 'roar']]);
  assert.deepEqual(sanitise(copy(now)), now);
  assert.deepEqual(old(['bloodFeast', 'hotSoup', null, null], []).heroes.berserker.equipped, ['bloodFeast', null, null, null], 'never twice');
  assert.deepEqual(old(['bigChop', 'hotSoup', null, null], []).heroes.berserker.equipped, ['wildSwing', 'bloodFeast', null, null], 'also from before the strong hits');
});

// ---------- three close-up heroes ----------

const ORDERS = [['fighter', 'rogue', 'berserker', 'mage'], ['berserker', 'mage', 'fighter', 'rogue'], ['mage', 'rogue', 'berserker', 'fighter']];

test('three close-up heroes stand behind each other, and all reach monsters and the chest', () => {
  for (const lineup of ORDERS) {
    const game = squad(lineup);
    spawnFight(game);
    game.waves = [];
    game.monsters = [still(game, 700)];
    assert.equal(new Set(run(game, 12).filter((e) => e.type === 'attack').map((e) => e.hero)).size, 4);
    const [a, b, c] = game.heroes.filter((h) => h.cls !== 'mage').map((h) => h.x);
    assert.ok(a - b > 42 && b - c > 42, `${a}, ${b}, ${c}: wider than an HP bar`);
    game.monsters = [];
    game.chest.here = { id: 77, x: a + 150, hits: -1000, dropIn: 0 };
    assert.equal(new Set(run(game, 6).filter((e) => e.type === 'attack').map((e) => e.hero)).size, 4, 'the chest');
  }
});

test('the reach of a close-up hero counts only close-up heroes in front', () => {
  const reach = (lineup) => lineup.map((cls) => rangeIn(lineup.map((one) => ({ cls: one })), { cls }));
  assert.deepEqual(reach(['fighter', 'rogue', 'berserker']), [60, 106, 152]);
  assert.deepEqual(reach(['archer', 'berserker', 'mage']), [230, 60, 140]);
  assert.deepEqual(reach(['rogue', 'mage', 'berserker']), [60, 140, 106]);
  assert.equal(rangeIn([{ cls: 'fighter' }], { cls: 'rogue' }), 60, 'on the bench');
});

test('with the front hero down the next one steps up, and whoever comes back does not stand on the same spot', () => {
  const game = squad(['fighter', 'berserker', 'mage', 'archer']);
  const [fighter, berserker] = game.heroes;
  Object.assign(fighter, { fallen: true, hp: 0, reviveIn: 14 });
  spawnFight(game);
  game.waves = [];
  game.monsters = [still(game, 700)];
  run(game, 13);
  assert.ok(700 - berserker.x <= 60 && 700 - berserker.x > 50, `steps up: ${700 - berserker.x}`);
  const hits = run(game, 8).filter((e) => e.type === 'attack' && e.hero === 'fighter').length;
  assert.ok(!fighter.fallen && hits > 3);
  assert.ok(Math.abs(fighter.x - berserker.x) > 40, `${fighter.x} and ${berserker.x}`);
});

// ---------- joining, EXP and gear ----------

test('clearing 2-3 brings the berserker: one level under the weakest, in Rare gear of that area', () => {
  const game = newGame(sanitise({ stage: 13, cleared: 12, fight: 9, lineup: START, heroes: heroes({ fighter: 22, mage: 20, archer: 23, rogue: 21, witch: 9, hunter: 9 }) }), seeded(1));
  assert.deepEqual(classes(game.bench), ['witch', 'hunter']);
  spawnFight(game);
  game.waves = [];
  game.monsters.length = 1;
  game.monsters[0].hp = 0;
  assert.deepEqual(once(game).filter((e) => e.type === 'join'), [{ type: 'join', hero: 'berserker' }]);
  const one = find(game, 'berserker');
  assert.deepEqual([one.level, one.equipped, Object.values(one.gear).filter(Boolean).map((i) => [i.type, i.tier, i.rank])],
    [19, ['wildSwing', 'bloodFeast', 'roar', 'leap'], [['axe', 4, 'rare'], ['gloves', 4, 'rare'], ['hat', 4, 'rare'], ['shoes', 4, 'rare']]]);
  assert.deepEqual(classes(game.heroes), START);
});

test('an old save far enough gets everybody at once, one time, with a number of its own for every item', () => {
  const old = { stage: 24, cleared: 23, lineup: ['fighter', 'mage', 'archer'], heroes: heroes({ fighter: 25, mage: 24, archer: 26 }), bag: [item(3)], nextItem: 4 };
  const game = newGame(sanitise(copy(old)));
  assert.deepEqual(takeEvents(game).filter((e) => e.type === 'join').map((e) => e.hero), ['witch', 'hunter', 'berserker', 'monk', 'chanter']);
  assert.deepEqual([classes(game.heroes), find(game, 'rogue').level, game.bench.map((h) => h.level)], [START, 23, [22, 22, 22, 22, 22]]);
  const ids = [...game.bag, ...everyone(game).flatMap((h) => Object.values(h.gear))].filter(Boolean).map((i) => i.id);
  assert.deepEqual([ids.length, new Set(ids).size], [21, 21]);
  assert.deepEqual(find(game, 'rogue').gear, noGear(), 'whoever had to be earned brings gear, the rogue does not');
  const again = newGame(sanitise(copy(progressOf(game))));
  assert.deepEqual([takeEvents(again), progressOf(again)], [[], progressOf(game)]);
});

test('a berserker without 2-3 cleared is taken out and the gear goes to the bag', () => {
  const all = heroes({ fighter: 9, mage: 8, archer: 7, rogue: 9, witch: 9, hunter: 9, berserker: 50 });
  all.berserker.gear = { ...noGear(), weapon: item(5, 'axe', 8), hat: item(6) };
  const clean = sanitise({ stage: 13, cleared: 12, lineup: ['berserker', 'rogue', 'mage', 'witch'], heroes: all, nextItem: 9 });
  assert.deepEqual([Object.keys(clean.heroes), clean.lineup, clean.bag.map((i) => i.id)], [[...START, 'witch', 'hunter'], START, [5, 6]]);
  assert.deepEqual(classes(newGame(clean).bench), ['witch', 'hunter']);
  const allowed = sanitise({ stage: 13, cleared: 13, lineup: ['berserker', 'rogue', 'mage', 'witch'], heroes: all });
  assert.deepEqual([allowed.lineup, allowed.heroes.berserker.gear.weapon.id], [['berserker', 'rogue', 'mage', 'witch'], 5]);
});

test('axes drop only with a berserker, and nobody else sees any other drop before that', () => {
  const drops = (joined) => { const luck = seeded(4); return Array.from({ length: 3000 }, () => rollDrop(10, true, luck, joined).type); }; // 10 is not good for weapons
  assert.ok(!drops(START).includes('axe') && !drops([...START, 'witch']).includes('axe'));
  const share = drops([...START, 'berserker']).filter((type) => type === 'axe').length / 3000;
  assert.ok(share > 0.05 && share < 0.09, String(share));
});

test('an axe is only weaker gear when the berserker on the bench wears a better one', () => {
  const game = squad(START, { bag: [item(50, 'axe', 3)], nextItem: 51 });
  assert.equal(isWeaker(game, game.bag[0]), false);
  find(game, 'berserker').gear.weapon = item(60, 'axe', 4);
  assert.equal(isWeaker(game, game.bag[0]), true);
  assert.equal(changeGear(game, (g) => wear(g, 'fighter', 50)), false);
});

test('the double EXP never carries a hero past the best one, also when the best one has fallen', () => {
  for (const [fallen, share] of [['fighter', 0.5], ['mage', 0.5], [null, 0.5]]) {
    const game = squad(START);
    find(game, 'fighter').level = 12;
    find(game, 'mage').level = 9;
    if (fallen) find(game, fallen).fallen = true;
    const total = (h) => h.exp + Array.from({ length: h.level - 1 }, (_, i) => expNeeded(i + 1)).reduce((a, b) => a + b, 0);
    find(game, 'archer').level = find(game, 'rogue').level = 1;
    const gap = total(find(game, 'fighter')) - total(find(game, 'mage'));
    shareExp(game, Math.round(gap * 1.5), share);
    assert.ok(total(find(game, 'mage')) <= total(find(game, 'fighter')), `${fallen} fell`);
  }
});

// ---------- the screen ----------

function frame(calm, part, events = () => []) {
  globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: calm }) };
  globalThis.ResizeObserver = class { observe() {} };
  const { ctx, count } = fakeCanvas();
  const words = [];
  ctx.fillText = (text) => words.push(String(text));
  const view = createFightView(Object.assign(new EventTarget(), { style: {}, parentElement: { clientWidth: 320 }, getContext: () => ctx }));
  const { game } = alone([], { part });
  const counts = [];
  view.draw(game, events(game), 0.05);
  for (let i = 0; i < 3; i++) { const before = count.drawn; view.draw(game, [], 0.05); counts.push(count.drawn - before); }
  assert.equal(count.open, 0);
  return { words, drawn: counts.at(-1) };
}

test('rage lights up the hero and the bar, with less motion without the sparks', () => {
  const [calm, angry, quiet] = [frame(false, 1), frame(false, 0.3), frame(true, 0.3)];
  assert.ok(angry.drawn > quiet.drawn && quiet.drawn > frame(true, 1).drawn, `${calm.drawn}, ${angry.drawn}, ${quiet.drawn}`);
});

test('the bar over a hero is only there below half', () => {
  const drawn = (part) => frame(true, 0.5, ({ heroes }) => { for (const h of heroes) h.hp = maxHp(h) * part; return []; }).drawn;
  assert.ok(drawn(0.49) > drawn(0.51) + 1, 'the plates under the fight show the rest');
});

test('the price of Reckless Blow is shown, and two who join at once share the words', () => {
  assert.ok(frame(true, 0.5, ({ heroes: [h] }) => [{ type: 'cost', hero: 'berserker', amount: 77, x: h.x }]).words.includes('-77 HP'));
  const { words } = frame(true, 1, () => [{ type: 'join', hero: 'rogue' }, { type: 'join', hero: 'berserker' }]);
  assert.ok(words.includes('Rogue and Berserker join!'));
  const four = frame(true, 1, () => ['witch', 'hunter', 'berserker', 'monk'].map((hero) => ({ type: 'join', hero }))).words;
  assert.ok(four.includes('4 new heroes join!') && four.includes('Witch, Hunter, Berserker and Monk'), 'everybody is named, in words that fit a phone');
});

test('the page: the news about two, and the light around the HP bar', (t) => {
  const { part } = fakePage(t);
  part('gauge').children = [];
  const hud = createHud({ onRepeat() {}, onSkillMode() {}, onTap() {}, onChest() {} });
  const game = squad(['berserker', 'fighter', 'mage', 'archer']);
  const set = [];
  hud.update(game, [{ type: 'join', hero: 'rogue' }, { type: 'join', hero: 'berserker' }]);
  assert.equal(part('news').textContent, 'The Rogue and the Berserker joined. Open Heroes to bring them into the squad.');
  hud.update(game, ['witch', 'hunter', 'berserker', 'monk'].map((hero) => ({ type: 'join', hero })));
  assert.equal(part('news').textContent, 'The Witch, Hunter, Berserker and Monk joined. Open Heroes to meet them.', 'two lines on a phone');
  const meters = part('plates').children.map((plate) => plate.querySelector('.meter'));
  meters.forEach((meter, i) => { meter.style.setProperty = (name, value) => set.push([i, name, value]); });
  for (const h of game.heroes) h.hp = maxHp(h) / 2;
  hud.update(game, []);
  hud.update(game, []);
  assert.deepEqual(set, [[3, '--rage', 0.5]], 'once, and only for the berserker');
  Object.assign(game.heroes[0], { fallen: true, hp: 0, reviveIn: 5 });
  hud.update(game, []);
  assert.deepEqual(set.at(-1), [3, '--rage', 0], 'no light around the bar of a fallen hero');
});

test('the pages of heroes: the dark shape, the numbers, and the reach of whoever stands further back', (t) => {
  const { part } = fakePage(t);
  let game = newGame(sanitise({ stage: 11, cleared: 10 }));
  const onLineup = (change) => changeLineup(game, change(classes(game.heroes)));
  const list = createHeroesPage({ onLineup });
  const one = createHeroPage({ onLineup, onBack() {} });
  const choose = (cls) => {
    list.update(game);
    one.open(cls, game);
    return part('hero-about').textContent;
  };
  list.update(game);
  assert.match(part('bench').innerHTML, /Clear 2-3 to meet the Berserker/);
  game = squad(['fighter', 'rogue', 'berserker', 'mage']);
  assert.match(choose('berserker'), /range 152\..*up to 80% more damage/);
  assert.doesNotMatch(part('hero-about').textContent, /Blood Thirst/, 'that is on the Passives tab');
  assert.match(choose('rogue'), /range 106\./);
  assert.match(choose('fighter'), /range 60\./);
  changeLineup(game, ['berserker', 'rogue', 'mage', 'archer']);
  assert.match(choose('berserker'), /range 60\./);
  assert.equal([...part('lineup').innerHTML.matchAll(/<option value="berserker"/g)].length, 4);
});

test('the bag page notices when somebody on the bench changes gear', (t) => {
  const { part } = fakePage(t);
  const game = squad(START, { bag: [item(50, 'axe', 3)], nextItem: 51 });
  const page = createBagPage({});
  page.update(game);
  assert.match(part('bag-top').innerHTML, /id="bag-weaker"[^>]* disabled/);
  find(game, 'berserker').gear.weapon = item(60, 'axe', 4);
  page.update(game);
  assert.doesNotMatch(part('bag-top').innerHTML, /id="bag-weaker"[^>]* disabled/);
  assert.ok(game.bag.length < BAG_SIZE);
});

test('the fighter is the tank: clearly more HP than anybody else at every level', () => {
  const hpAt = (cls, level) => CLASSES[cls].hp + CLASSES[cls].hpUp * (level - 1);
  for (const cls of Object.keys(CLASSES).filter((one) => one !== 'fighter')) for (let level = 1; level <= 60; level++) {
    assert.ok(hpAt('fighter', level) > hpAt(cls, level) * 1.08, `${cls} at level ${level}`);
  }
});

test('Roar dazes everything nearby and nothing far away', () => {
  const { game, hero } = alone(['roar'], { monsters: 3 });
  for (const m of game.monsters) m.stunFor = 0;
  game.monsters[2].x = hero.x + 100 + 200;
  run(game, 0.8);
  assert.deepEqual(game.monsters.map((m) => m.stunFor > 0), [true, true, false]);
});

test('every berserker skill is in the plan, and the biggest one fits beside the others of level 30', () => {
  assert.deepEqual(skillsOf('berserker').map((id) => SKILLS[id].level), [1, 8, 12, 16, 20, 26, 30]);
  assert.ok(SKILLS.redStorm.power >= SKILLS.groundShaker.power && SKILLS.redStorm.power <= SKILLS.fallingStar.power);
});

test('the last stand: the last hit does not count, then nothing can for a while, then it works again only later', () => {
  const { stand } = CLASSES.berserker;
  const { game, hero } = alone([], { part: 1 });
  game.monsters = [still(game, hero.x + 3000)];
  const hurt = () => { hero.hp = -5; return once(game); };
  assert.deepEqual(hurt().filter((e) => ['stand', 'fall'].includes(e.type)).map((e) => e.type), ['stand']);
  near(hero.hp, maxHp(hero) * stand.heal);
  hurt();
  assert.deepEqual([hero.hp, hero.fallen], [1, false], 'nothing beats this hero now');
  run(game, stand.time + 0.1);
  assert.ok(hurt().some((e) => e.type === 'fall'), 'only once every while');
  const fresh = alone([], { cls: 'fighter' });
  fresh.hero.hp = 0;
  assert.ok(once(fresh.game).some((e) => e.type === 'fall'), 'nobody else has it');
});
