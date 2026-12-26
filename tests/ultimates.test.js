// The ultimates: the charge, taking turns, what each of the seven does, and that a single boss gets all of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeCanvas } from './fake-canvas.js';
import { seeded } from './simulate.js';
import { STAGE_BOSSES } from '../src/data/bosses.js';
import { CLASSES } from '../src/data/classes.js';
import { MAX_STAGE } from '../src/data/monsters.js';
import { CHARGE, ULTIMATE, ULTIMATES } from '../src/data/ultimates.js';
import { changeLineup, enterStage, maxHp, newGame, progressOf, startRaid, step, takeEvents, tapUltimate, REVIVE_TIME, WIPE_PAUSE } from '../src/rules/combat.js';
import { heroStats } from '../src/rules/levels.js';
import { freshHero, freshProgress, unlockSkills } from '../src/rules/team.js';
import { bigMoment, chargeUp, earn, restUlt, ultimateOf, ultimateOfClass } from '../src/rules/ultimates.js';
import { sanitise } from '../src/save.js';
import { createFightView } from '../src/ui/fight.js';

const DT = 1 / 30;
const START = ['fighter', 'rogue', 'mage', 'archer'];
const close = (a, b, why = '') => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${why} ${a} is not ${b}`);
const of = (events, type) => events.filter((e) => e.type === type);
const run = (game, seconds, each = () => {}) => {
  const seen = [];
  for (let t = 0; t < seconds - DT / 2; t += DT) { each(game); step(game, DT); seen.push(...takeEvents(game)); }
  return seen;
};
const everybody = (level) => Object.fromEntries(Object.keys(CLASSES).map((cls) => {
  const hero = Object.assign(freshHero(cls), { level });
  unlockSkills(hero, 1);
  return [cls, hero];
}));
const quiet = (game) => { for (const h of [...game.heroes, ...game.helpers]) Object.assign(h, { attackIn: 9, castIn: 0, strongIn: 9 }); };
const find = (game, cls) => game.heroes.find((h) => h.cls === cls);

// Monsters beside the squad that do nothing, on Manual, with nobody's skills on the bar. The first one is the boss. No armor, no luck.
function facing(cls, { monsters = 1, boss = true, level = 40, hp = 1e9, crit = 0.99 } = {}) {
  const lineup = [cls, ...START.filter((one) => one !== cls)].slice(0, 4);
  const game = newGame(sanitise({ stage: 10, cleared: MAX_STAGE, repeat: true, auto: false, lineup, heroes: everybody(level) }), () => crit);
  assert.equal(game.auto, false);
  for (const h of game.heroes) h.equipped = [null, null, null, null];
  game.fight = 9;
  Object.assign(game, { waves: [[STAGE_BOSSES[9]]], waveIn: 0 });
  step(game, DT);
  const first = game.monsters[0];
  const small = { boss: false, kind: 'mossling', stagger: null, level: null, touch: 24 };
  game.monsters = Array.from({ length: monsters }, (_, i) => ({
    ...first, ...(!boss || i ? small : { stagger: { ...first.stagger } }), id: 900 + i, x: game.heroes[0].x + 50 + i * 20, wounds: [], hp, maxHp: hp, atk: 0, attackIn: 1e9, trickIn: 1e9, cracks: i || !boss ? 0 : 5, cracksFor: 1e9,
  }));
  takeEvents(game);
  return { game, hero: game.heroes[0], boss: game.monsters[0] };
}
const ready = (game) => { for (const h of game.heroes) h.ult.charge = 1; };
// Uses the ultimate of the first hero and plays until it is over.
function use(world, more = 0.1) {
  const { game, hero } = world;
  ready(game);
  assert.ok(tapUltimate(game, hero.cls));
  return run(game, ULTIMATES[ultimateOf(hero)].time + more, quiet);
}
const lost = (m) => m.maxHp - m.hp;

// ---------- the numbers and the words ----------

test('every class has exactly one, from level 15, and the words have the real numbers', () => {
  assert.deepEqual(Object.values(ULTIMATES).map((u) => u.cls).sort(), Object.keys(CLASSES).sort());
  for (const [id, u] of Object.entries(ULTIMATES)) {
    assert.deepEqual([u.level, ultimateOfClass(u.cls), ultimateOf({ cls: u.cls, level: 14 }), ultimateOf({ cls: u.cls, level: 15 })], [15, id, null, id]);
    assert.ok(u.about.length > 60 && u.about.length <= 150, `${id}: ${u.about.length}`);
    for (const power of [u.power, u.last?.power].filter(Boolean)) assert.ok(u.about.includes(`${power}x`), `${id}: ${power}`);
  }
  const { skyfallSlam, greatLantern, moonfall, bloodMoon, frogRain, greatBadger } = ULTIMATES;
  const says = (u, ...parts) => { for (const part of parts) assert.ok(u.about.includes(part), part); };
  const part = (n) => `${Math.round(n * 100)}%`;
  says(skyfallSlam, `${skyfallSlam.stun}s daze`, `${skyfallSlam.cracks} cracks`);
  says(greatLantern, `${part(greatLantern.light.part)} of max HP a second for ${greatLantern.light.time}s`);
  says(moonfall, `${moonfall.count} arrows`);
  says(bloodMoon, `${bloodMoon.last.at}s of rage`, `${part(bloodMoon.fury.faster)} faster`, `${part(bloodMoon.fury.rage)} more`);
  says(frogRain, `${frogRain.count} frogs`, `${frogRain.poison} poison`);
  says(greatBadger, `${greatBadger.count} times`, `${part(greatBadger.onIce)} more`);
});

// ---------- the charge ----------

test('just standing in the fight fills it in 80 seconds, and only when it is full can it be used', () => {
  const { game, hero } = facing('fighter');
  assert.equal(hero.ult.charge, 0);
  assert.equal(CHARGE.slow, 80);
  run(game, 40, quiet);
  assert.ok(Math.abs(hero.ult.charge - 0.5) < 0.02, String(hero.ult.charge));
  assert.equal(tapUltimate(game, 'fighter'), false);
  assert.equal(of(run(game, 38, quiet), 'ultimate').length, 0);
  run(game, 2.5, quiet);
  assert.equal(hero.ult.charge, 1);
  assert.equal(of(run(game, 5, quiet), 'ultimate').length, 0, 'on Manual it waits for the tap');
  assert.ok(tapUltimate(game, 'fighter'));
  assert.deepEqual(of(run(game, 0.1, quiet), 'ultimate').map(({ hero: cls, id }) => [cls, id]), [['fighter', 'skyfallSlam']]);
  assert.ok(hero.ult.charge < 0.02);
  assert.equal(tapUltimate(game, 'fighter'), false);
});

test('every class fills it faster with its own job, never faster than the limit, and more damage changes nothing', () => {
  const hero = (cls) => ({ cls, level: 20, ult: restUlt() });
  for (const [cls, jobs] of Object.entries(CHARGE.jobs)) for (const what in jobs) {
    const h = hero(cls);
    earn(h, what);
    assert.ok(Math.abs(h.ult.charge - jobs[what]) < 1e-9, `${cls} ${what}`);
    const other = hero(cls === 'mage' ? 'archer' : 'mage');
    earn(other, what);
    assert.equal(other.ult.charge, 0, 'only for the class whose job it is');
  }
  assert.deepEqual(Object.keys(CHARGE.jobs).sort(), Object.values(ULTIMATES).map((u) => u.cls).sort());
  const h = hero('rogue');
  for (let i = 0; i < 1000; i++) earn(h, 'crit');
  assert.ok(Math.abs(h.ult.charge - CHARGE.most * CHARGE.saved) < 1e-9);
  for (let i = 0; i < 200; i++) { chargeUp(h, 0.05); earn(h, 'crit', 50); }
  assert.ok(Math.abs(h.ult.charge - (CHARGE.most * (CHARGE.saved + 10) + 10 / CHARGE.slow)) < 0.001, String(h.ult.charge));
});

test('a knocked down boss fills the bar of everybody who stands, but not while the own ultimate goes on', () => {
  const { game, hero, boss } = facing('fighter');
  Object.assign(find(game, 'archer'), { fallen: true, hp: 0, reviveIn: 1e9 });
  const mage = find(game, 'mage');
  hero.ult.charge = 1;
  assert.ok(tapUltimate(game, 'fighter'));
  run(game, 0.1, quiet);
  boss.stagger.fill = 1;
  const before = mage.ult.charge;
  assert.equal(of(run(game, 0.1, quiet), 'stagger').length, 1);
  assert.ok(mage.ult.charge >= before + CHARGE.big);
  const once = mage.ult.charge;
  bigMoment(mage);
  assert.equal(mage.ult.charge, once, 'what happens in the same moment counts once');
  assert.deepEqual([restUlt().wanted, restUlt().charge], [0, 0]);
  assert.deepEqual([hero.ult.charge, find(game, 'archer').ult.charge], [0, 0]);
});

test('nothing to fight, a chest, too low a level or lying on the road: no charge', () => {
  const { game, hero } = facing('fighter');
  const mage = find(game, 'mage');
  mage.level = 14;
  Object.assign(find(game, 'archer'), { fallen: true, hp: 0, reviveIn: 1e9 });
  find(game, 'archer').ult.charge = 0.4;
  run(game, 10, quiet);
  assert.ok(hero.ult.charge > 0.12);
  assert.deepEqual([mage.ult.charge, find(game, 'archer').ult.charge], [0, 0.4]);
  mage.ult.charge = 1;
  assert.equal(tapUltimate(game, 'mage'), false);
  const before = hero.ult.charge;
  game.monsters = [];
  Object.assign(game, { spawnIn: 1e9 });
  run(game, 10, quiet);
  game.chest.here = { id: 7, x: hero.x + 40, hits: 0, dropIn: 0 };
  hero.ult.charge = 1;
  assert.ok(tapUltimate(game, 'fighter'));
  assert.equal(of(run(game, 3, quiet), 'ultimate').length, 0, 'not on a chest');
  assert.ok(before < 1 && !game.ulting);
});

test('every fight starts with an empty bar: the next stage, another map, after a wipe, a raid and a new line-up', () => {
  const fresh = () => { const { game } = facing('fighter'); for (const h of game.heroes) h.ult.charge = 0.7; return game; };
  const charges = (game) => game.heroes.map((h) => Number(h.ult.charge.toFixed(2)));
  let game = fresh();
  for (const m of game.monsters) m.hp = 0;
  assert.equal(of(run(game, DT, quiet), 'stageclear').length, 1);
  assert.deepEqual(charges(game), [0, 0, 0, 0]);
  game = fresh();
  assert.ok(enterStage(game, 3));
  assert.deepEqual(charges(game), [0, 0, 0, 0]);
  game = fresh();
  for (const h of game.heroes) h.hp = 0;
  run(game, WIPE_PAUSE + 0.2, quiet);
  assert.deepEqual([game.heroes[0].fallen, ...charges(game)], [false, 0, 0, 0, 0]);
  game = fresh();
  game.kingdom.levels.bossGate = 1;
  assert.ok(startRaid(game, 'drownedBell', 1));
  assert.deepEqual(charges(game), [0, 0, 0, 0]);
  for (const h of game.heroes) h.ult.charge = 0.7;
  assert.ok(changeLineup(game, ['fighter', 'witch', 'mage', 'archer']));
  assert.deepEqual(charges(game), [0, 0, 0, 0]);
});

test('nothing of it is saved: the save is the same with and without a charge, and it starts empty after loading', () => {
  const { game } = facing('fighter');
  const before = JSON.stringify(progressOf(game));
  ready(game);
  game.light = { left: 3, all: 5, next: 1, part: 0.05, by: 'mage' };
  assert.equal(JSON.stringify(progressOf(game)), before);
  const loaded = newGame(sanitise(JSON.parse(before)));
  assert.deepEqual([loaded.heroes.map((h) => h.ult.charge), loaded.ulting, loaded.light], [[0, 0, 0, 0], null, null]);
});

// ---------- one at a time ----------

test('two taps: the second waits politely, the first tap goes first, and a second tap on the same takes it back', () => {
  const { game } = facing('fighter');
  ready(game);
  assert.ok(tapUltimate(game, 'archer') && tapUltimate(game, 'fighter') && tapUltimate(game, 'mage'));
  assert.ok(tapUltimate(game, 'mage'));
  assert.equal(find(game, 'mage').ult.wanted, 0);
  let most = 0;
  let open = 0;
  const seen = run(game, 6, quiet);
  for (const e of seen) { if (e.type === 'ultimate') open++; if (e.type === 'ultend') open--; most = Math.max(most, open); }
  assert.deepEqual([of(seen, 'ultimate').map((e) => e.hero), most, open], [['archer', 'fighter'], 1, 0]);
});

test('a fallen hero cannot use it, forgets the tap and keeps the charge', () => {
  const { game } = facing('fighter');
  const mage = find(game, 'mage');
  ready(game);
  game.ulting = { id: 'moonfall', hero: 'archer', at: 0, all: 3, n: 0, x: 0, toX: 0, hits: {} };
  assert.ok(tapUltimate(game, 'mage'));
  mage.hp = 0;
  run(game, DT, quiet);
  assert.deepEqual([mage.fallen, mage.ult.wanted, mage.ult.charge], [true, 0, 1]);
  assert.equal(tapUltimate(game, 'mage'), false);
  assert.equal(of(run(game, REVIVE_TIME + 0.5, quiet), 'ultimate').length, 0);
  assert.deepEqual([mage.fallen, mage.ult.charge], [false, 1]);
  assert.ok(tapUltimate(game, 'mage'));
});

test('nobody can hurt or stop the hero meanwhile, and the others go on fighting', () => {
  const { game, hero, boss } = facing('rogue');
  ready(game);
  Object.assign(boss, { atk: 1e6, x: hero.x + 10, attackIn: 0.5 });
  tapUltimate(game, 'rogue');
  const seen = run(game, ULTIMATES.thousandShadows.time - 0.1, () => { boss.attackIn = Math.min(boss.attackIn, 0.1); });
  assert.ok(of(seen, 'bite').length > 3);
  assert.deepEqual([hero.hp, hero.fallen], [maxHp(hero), false]);
  assert.ok(of(seen, 'attack').some((e) => e.hero !== 'rogue') && !of(seen, 'attack').some((e) => e.hero === 'rogue'));
  hero.hp = 0;
  run(game, DT, quiet);
  assert.equal(hero.hp, 1);
});

test('a restart, another stage, a new line-up or a raid ends it cleanly', () => {
  const ends = {
    enter: (g) => enterStage(g, 3), lineup: (g) => changeLineup(g, ['witch', 'hunter', 'berserker', 'mage']),
    raid: (g) => { g.kingdom.levels.bossGate = 1; return startRaid(g, 'drownedBell', 1); },
  };
  for (const cls of Object.keys(CLASSES)) for (const [name, end] of Object.entries(ends)) {
    const { game } = facing(cls);
    ready(game);
    tapUltimate(game, cls);
    run(game, 0.5, quiet);
    assert.equal(game.ulting.hero, cls);
    game.light = { left: 3, all: 5, next: 1, part: 0.05, by: 'mage' };
    assert.ok(end(game));
    assert.deepEqual([game.ulting, game.light, of(takeEvents(game), 'ultend').length], [null, null, 1], `${cls} ${name}`);
    assert.equal(of(run(game, 2, quiet), 'ulthit').length, 0);
  }
});

test('the last monster falls in the middle of it: it ends, and the stage is won as always', () => {
  for (const cls of Object.keys(CLASSES).filter((one) => one !== 'berserker')) {
    const { game } = facing(cls, { hp: 1 });
    ready(game);
    tapUltimate(game, cls);
    const seen = run(game, 4, quiet);
    assert.deepEqual([of(seen, 'stageclear').length, of(seen, 'ultend').length, game.ulting], [1, 1, null], cls);
  }
});

// ---------- the Auto button ----------

test('Auto: a boss or 3 monsters, no nearly beaten rest, and it holds it for a boss that comes', () => {
  const goes = (options, change = () => {}) => {
    const world = facing('fighter', options);
    world.game.auto = true;
    world.hero.ult.charge = 1;
    change(world);
    return of(run(world.game, 1, quiet), 'ultimate').length === 1;
  };
  assert.equal(goes(), true, 'a boss');
  assert.equal(goes({ monsters: 3, boss: false }), true, 'three');
  assert.equal(goes({ monsters: 2, boss: false }), false, 'two');
  assert.equal(goes({ monsters: 3, boss: false, hp: 5 }), false, 'nearly beaten');
  assert.equal(goes({ monsters: 3, boss: false }, ({ game }) => { game.waves = [[STAGE_BOSSES[9]]]; game.waveIn = 1e9; }), false, 'a boss comes');
  assert.equal(goes({ monsters: 3, boss: false }, ({ hero }) => { hero.manual = []; hero.level = 14; }), false, 'not learned');
});

test('Auto: with the bar of the boss almost full it waits for the knockdown, but not for long', () => {
  const world = () => { const w = facing('fighter'); w.game.auto = true; w.hero.ult.charge = 1; w.boss.stagger.fill = 0.9; return w; };
  const first = world();
  assert.equal(of(run(first.game, ULTIMATE.hold - 0.5, quiet), 'ultimate').length, 0);
  assert.equal(of(run(first.game, 1, quiet), 'ultimate').length, 1);
  const second = world();
  run(second.game, 1, quiet);
  second.boss.stagger.fill = 1;
  const seen = run(second.game, 0.3, quiet).map((e) => e.type);
  assert.ok(seen.includes('stagger') && seen.indexOf('stagger') < seen.indexOf('ultimate'));
});

// ---------- all of them ----------

test('a single boss gets the full work: no less than any of a crowd gets in total', () => {
  for (const cls of Object.keys(CLASSES)) {
    const alone = facing(cls);
    const events = use(alone);
    const crowd = facing(cls, { monsters: 5 });
    use(crowd);
    const most = Math.max(...crowd.game.monsters.map(lost));
    assert.ok(lost(alone.boss) >= most * 0.999, `${cls}: ${lost(alone.boss)} alone, ${most} in a crowd`);
    assert.ok(crowd.game.monsters.every((m) => lost(m) > 0), `${cls}: everybody gets something`);
    const u = ULTIMATES[ultimateOf(alone.hero)];
    const hits = of(events, 'ulthit');
    assert.equal(hits.length, u.count + (u.last ? 1 : 0), cls);
    assert.ok(hits.every((e) => e.hero === cls && e.monster === alone.boss.id && Number.isFinite(e.x) && Number.isFinite(e.toX) && e.radius >= 0));
    assert.deepEqual(hits.map((e) => e.last), hits.map((_, i) => i === hits.length - 1));
    assert.deepEqual([of(events, 'ultimate').length, of(events, 'ultend').length], [1, 1]);
    assert.ok(of(events, 'damage').some((e) => e.ult === ultimateOf(alone.hero)));
  }
});

test('each fills about a quarter to a third of the stagger bar, whatever else it does, and the trick of the boss stays', () => {
  for (const cls of Object.keys(CLASSES)) {
    const { boss, ...rest } = facing(cls);
    boss.cracks = 0;
    use({ ...rest, boss });
    assert.ok(boss.stagger.fill >= 0.24 && boss.stagger.fill <= 0.35, `${cls}: ${boss.stagger.fill}`);
    assert.equal(boss.downs, 0);
  }
});

// ---------- the seven ----------

test('Skyfall Slam: lands after 0.8 s, dazes, 3 cracks each, and lets the stored damage out', () => {
  const world = facing('fighter', { monsters: 3 });
  const { game, hero } = world;
  for (const m of game.monsters) Object.assign(m, { cracks: 0, stunFor: 0, kind: 'bramblehog' });
  hero.store = { part: 1, most: 1000, left: 8 };
  ready(game);
  tapUltimate(game, 'fighter');
  assert.equal(of(run(game, 0.7, quiet), 'ulthit').length, 0);
  const seen = run(game, 0.2, quiet);
  assert.equal(of(seen, 'ulthit').length, 1);
  assert.ok(game.monsters.every((m) => m.cracks === 3 && m.stunFor > 1.5));
  assert.deepEqual([of(seen, 'shockwave').length, hero.store], [1, null]);
});

test('Thousand Shadows: ten cuts, more on whoever is marked or cracked, each opens a wound, and no shadow repeats them', () => {
  const plain = facing('rogue', { monsters: 2, boss: false });
  const [first, second] = plain.game.monsters;
  second.markedFor = 1e9;
  const hits = of(use(plain), 'ulthit');
  const cuts = (m) => hits.filter((e) => e.monster === m.id && !e.last).length;
  assert.deepEqual([cuts(first) + cuts(second), cuts(second) > cuts(first)], [10, true]);
  assert.equal(hits.filter((e) => e.last).length, 2, 'both light up');
  assert.deepEqual([first.wounds.length, second.wounds.length, plain.hero.echoes.length], [Math.min(5, cuts(first)), Math.min(5, cuts(second)), 0], 'the wounds of the cuts add up');
  const lucky = facing('rogue', { crit: 0 });
  use(lucky);
  assert.equal(lucky.boss.wounds.length, 5);
});

test('Thousand Shadows: the cuts of a monster that fell light up on one that still stands', () => {
  const { game, hero } = facing('rogue', { monsters: 2, boss: false });
  const [first, second] = game.monsters;
  ready(game);
  tapUltimate(game, 'rogue');
  run(game, 1.8, quiet);
  first.hp = 0;
  const seen = run(game, 0.3, quiet);
  const [last] = of(seen, 'damage').filter((e) => e.ult);
  assert.deepEqual([last.monster, last.amount], [second.id, Math.round(heroStats(hero).atk * ULTIMATES.thousandShadows.last.power * 10)]);
});

test('The Great Lantern: bursts ice, then heals the squad, and a restart puts the light out', () => {
  const world = facing('mage', { monsters: 3, boss: false });
  const { game } = world;
  for (const m of game.monsters) Object.assign(m, { frozenFor: 5, freezeRest: 5 });
  for (const h of game.heroes) h.hp = maxHp(h) * 0.5;
  const seen = use(world);
  assert.equal(of(seen, 'shatter').length, 3);
  const { part, time } = ULTIMATES.greatLantern.light;
  assert.ok(game.light.left > 0 && game.light.by === 'mage');
  run(game, time, quiet);
  for (const h of game.heroes) close(h.hp, maxHp(h) * (0.5 + part * time), h.cls);
  assert.equal(game.light, null);
});

test('Moonfall: marks everything, then 14 arrows in about 3 seconds, on marked ones first', () => {
  const { game } = facing('archer', { monsters: 3, boss: false });
  ready(game);
  tapUltimate(game, 'archer');
  assert.equal(of(run(game, 0.1, quiet), 'mark').length, 3);
  game.monsters[0].markedFor = 0;
  const hits = of(run(game, 3.1, quiet), 'ulthit');
  assert.equal(hits.length, 14);
  assert.ok(hits.every((e) => e.monster !== game.monsters[0].id));
});

test('Blood Moon: 8 s of faster and harder hits, 1 HP at the least, and a huge blow at the end', () => {
  const attacks = (tap) => {
    const { game, hero } = facing('berserker');
    ready(game);
    if (tap) tapUltimate(game, 'berserker');
    hero.hp = maxHp(hero) * 0.5;
    const seen = run(game, 7.9, () => { const { attackIn } = hero; quiet(game); Object.assign(hero, { attackIn, hp: maxHp(hero) * 0.5 }); });
    const hits = of(seen, 'damage').filter((e) => e.monster && !e.ult);
    return { count: of(seen, 'attack').filter((e) => e.hero === 'berserker').length, top: Math.max(...hits.map((e) => e.amount)) };
  };
  const [calm, wild] = [attacks(false), attacks(true)];
  assert.ok(wild.count >= calm.count * 1.4, `${calm.count}, ${wild.count}`);
  assert.ok(Math.abs(wild.top / calm.top - (1 + ULTIMATES.bloodMoon.fury.rage / 2)) < 0.03, `${wild.top / calm.top}`);
  const { game, hero, boss } = facing('berserker');
  ready(game);
  tapUltimate(game, 'berserker');
  Object.assign(boss, { atk: 1e6, x: hero.x + 10, attackIn: 0 });
  const seen = run(game, 7.5, () => { boss.attackIn = Math.min(boss.attackIn, 0.2); });
  assert.deepEqual([hero.hp >= 1, hero.fallen, of(seen, 'stand').length], [true, false, 0], 'the last stand is kept for later');
  boss.atk = 0;
  const blow = of(run(game, 1, quiet), 'damage').find((e) => e.ult);
  assert.ok(blow.amount > heroStats(hero).atk * ULTIMATES.bloodMoon.last.power);
});

test('Frog Rain: every frog adds poison, the last one hits all around, and two toadlings stay', () => {
  const world = facing('witch', { monsters: 4, boss: false });
  const seen = use(world);
  const last = of(seen, 'ulthit').at(-1);
  assert.ok(last.last && last.radius > 100);
  assert.ok(world.game.monsters.every((m) => m.poison.stacks >= 3));
  assert.equal(world.game.helpers.filter((h) => h.kind === 'toadling').length, 2);
  const single = facing('witch');
  use(single);
  assert.equal(single.boss.poison.stacks, 10);
});

test('The Great Badger: back and forth, freezes at first, more damage on ice, and Burr is a part of it', () => {
  const world = facing('hunter');
  const { game, boss } = world;
  game.helpers = [];
  world.hero.petIn = 9;
  const seen = use(world, 0);
  assert.equal(of(seen, 'call').length, 1, 'Burr comes back for it');
  const hits = of(seen, 'ulthit');
  assert.ok(hits.every((e, i) => !i || (e.toX - e.x) * (hits[i - 1].toX - hits[i - 1].x) < 0 || i === 1), 'the other way each time');
  assert.ok(boss.chilledFor > 0);
  const amounts = of(seen, 'damage').filter((e) => e.ult).map((e) => e.amount);
  assert.ok(Math.abs(amounts[1] / amounts[0] - 1 - ULTIMATES.greatBadger.onIce) < 0.01);
  const crowd = facing('hunter', { monsters: 3, boss: false });
  ready(crowd.game);
  tapUltimate(crowd.game, 'hunter');
  const [burr] = crowd.game.helpers;
  crowd.game.monsters[0].atk = 1e6;
  run(crowd.game, 0.6, () => { crowd.game.monsters[0].attackIn = 0; });
  assert.ok(crowd.game.monsters.every((m) => m.frozenFor > 0));
  assert.equal(burr.hp, burr.maxHp);
});

// ---------- in the game ----------

test('Auto plays with every squad on stages and in a raid: everybody uses it, one at a time, and never sooner than CHARGE allows', () => {
  for (const [i, lineup] of [START, ['berserker', 'fighter', 'witch', 'hunter'], ['berserker', 'mage', 'hunter', 'archer']].entries()) for (const raid of [false, true]) {
    const progress = Object.assign(freshProgress(), { stage: 20, cleared: 20, repeat: true, lineup, heroes: everybody(30) });
    progress.kingdom.levels.bossGate = 1;
    const game = newGame(sanitise(progress), seeded(i));
    if (raid) assert.ok(startRaid(game, 'drownedBell', 1));
    let going = null;
    let time = 0;
    const at = {};
    for (; time < 300 && (!raid || (game.raid && !game.raid.won)); time += DT) {
      step(game, DT);
      for (const e of takeEvents(game)) {
        if (e.type === 'ultimate') {
          assert.equal(going, null);
          going = e.hero;
          assert.ok(at[e.hero] === undefined || time - at[e.hero] >= 25, `${e.hero} ${time - at[e.hero]}`);
          at[e.hero] = time;
        }
        if (e.type === 'ultend') { assert.equal(e.hero, going); going = null; }
      }
      assert.equal(game.ulting?.hero ?? null, going);
    }
    assert.equal(Object.keys(at).length, 4, `${lineup}, raid ${raid}`);
  }
});

test('the screen draws the fight through all seven, also where it does not know an event yet', () => {
  globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: false }) };
  globalThis.ResizeObserver = class { observe() {} };
  for (const cls of Object.keys(CLASSES)) {
    const { ctx, count } = fakeCanvas();
    const view = createFightView(Object.assign(new EventTarget(), { style: {}, parentElement: { clientWidth: 320 }, getContext: () => ctx }));
    const { game } = facing(cls, { monsters: 3 });
    ready(game);
    tapUltimate(game, cls);
    for (let t = 0; t < 9; t += 0.05) { quiet(game); step(game, 0.05); view.draw(game, takeEvents(game), 0.05); }
    assert.ok(count.drawn > 100 && count.open === 0 && !game.ulting, cls);
  }
});
