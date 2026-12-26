// Every class gets its moment: the second passives and the better skills (step 33).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { MONSTERS } from '../src/data/monsters.js';
import { addPoison } from '../src/rules/poison.js';
import { lookAt, takesCare } from '../src/rules/moments.js';
import { TOPPLE } from '../src/data/effects.js';
import { getsThrough } from '../src/rules/effects.js';
import { heroStats } from '../src/rules/levels.js';
import { PASSIVE_WORDS } from '../src/ui/info-words.js';
import { PASSIVES } from '../src/data/passives.js';
import { SKILLS } from '../src/data/skills.js';
import { maxHp, newGame, spawnFight, step, takeEvents, tapSkill } from '../src/rules/combat.js';
import { noEffects } from '../src/rules/effects.js';
import { openWound } from '../src/rules/passives.js';
import { freshHero, unlockSkills } from '../src/rules/team.js';
import { sanitise } from '../src/save.js';

const DT = 1 / 60;
const P = PASSIVES;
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

const shoot = (game, hero, seconds = 1) => { hero.attackIn = 0; const seen = run(game, DT); hero.attackIn = 1e9; return [...seen, ...run(game, seconds)]; };
const bite = (monster, atk = 40) => Object.assign(monster, { stunFor: 0, attackIn: 0, atk });

// ---------- fighter ----------

test('Bodyguard: a quarter of every hit on the most hurt friend lands on the fighter, but not when he is badly hurt himself', () => {
  const fall = ({ level = 60, own = 1, other = false } = {}) => {
    const { game, hero, others, monsters: [monster] } = alone('fighter', { level, friends: true });
    const [friend, second] = others;
    hero.hp = maxHp(hero) * own;
    (other ? second : friend).hp *= 0.5;
    for (const h of others) h.x = monster.x - 400;
    Object.assign(friend, { x: monster.x - 5 });
    bite(monster);
    const seen = run(game, DT);
    const lost = (h) => of(seen, 'damage').filter((e) => e.hero === h.cls).reduce((sum, e) => sum + e.amount, 0);
    return { caught: of(seen, 'bodyguard').length, friend: lost(friend), own: lost(hero) };
  };
  const plain = fall({ level: P.bodyguard.level - 1 }), kept = fall();
  assert.deepEqual([plain.caught, plain.own], [0, 0]);
  assert.equal(kept.caught, 1);
  assert.ok(kept.own > 0 && kept.friend > 0);
  assert.equal(fall({ own: 0.25 }).caught, 0);
  assert.equal(fall({ other: true }).caught, 0, 'only for the one who is most hurt');
});

test('During Stand Firm all that the Bodyguard catches goes into the store', () => {
  const { game, hero, others: [friend], monsters: [monster] } = alone('fighter', { equipped: ['standFirm'], friends: true });
  cast(game, hero, 'standFirm');
  friend.hp *= 0.5;
  friend.x = monster.x - 5;
  bite(monster, 100);
  run(game, DT);
  const part = (100 * P.bodyguard.share * (1 - heroStats(hero).block)) / (maxHp(hero) * SKILLS.standFirm.stores);
  assert.ok(Math.abs(hero.store.part - part) < 0.02, `${hero.store.part} is not ${part}`);
});

test('Second Wind heals more for every monster close by, up to four. A boss counts as three', () => {
  const heals = (at, kinds) => {
    const { game, hero } = alone('fighter', { equipped: ['secondWind'], at, kinds });
    hero.hp = maxHp(hero) * 0.1;
    return of(cast(game, hero, 'secondWind'), 'heal')[0].amount / maxHp(hero);
  };
  const { amount, crowd } = SKILLS.secondWind;
  for (const [at, kinds, count] of [[[400], [], 0], [[40], [], 1], [[40, 60, 80, 90, 100, 110], [], 4], [[60], ['oldStump'], 3]]) assert.ok(Math.abs(heals(at, kinds) - amount - count * crowd.each) < 0.01, `${count}`);
});

// ---------- archer ----------

test('Steady Eye: each arrow on the same monster hits harder, the fifth opens the eye, and then comes the careful shot', () => {
  const { game, hero, monsters: [first] } = alone('archer', { at: [100, 160, 220] });
  const hits = [];
  for (let i = 0; i < 6; i++) {
    const seen = shoot(game, hero);
    hits.push(of(seen, 'damage').filter((e) => e.monster === first.id)[0]);
    assert.equal(of(seen, 'careful').length, i === 5 ? 1 : 0, `arrow ${i + 1}`);
    if (i === 5) assert.deepEqual(of(seen, 'damage').map((e) => [e.monster, e.crit]), [[500, true], [501, true], [502, true]], 'through everybody behind');
  }
  const { atk } = heroStats(hero);
  hits.slice(0, 5).forEach((e, i) => assert.ok(Math.abs(e.amount - atk * (1 + i * P.steadyEye.each)) <= 1, `${i}: ${e.amount}`));
  assert.ok(hits[5].amount > atk * (1 + P.steadyEye.steps * P.steadyEye.each) * 1.4);
  assert.equal(hero.eye.steps, 1, 'and it starts again');
});

test('an arrow that lands after the archer fell does not open the eye', () => {
  const { game, hero } = alone('archer', { at: [200], friends: true });
  hero.attackIn = 0;
  run(game, DT);
  Object.assign(hero, { hp: 0, attackIn: 1e9 });
  assert.ok(of(run(game, 1), 'damage').length);
  assert.equal(hero.eye, null);
});

test('Another monster starts again, but the eye goes along with a mark that jumps on. None of it before level 14', () => {
  const hero = { eye: null };
  for (let i = 0; i < 9; i++) lookAt(hero, 1);
  assert.deepEqual([hero.eye.steps, takesCare(hero, 2), lookAt(hero, 2)], [5, false, 1]);
  for (const marked of [true, false]) {
    const { game, hero: archer, monsters: [one, two] } = alone('archer', { at: [100, 160] });
    for (let i = 0; i < 3; i++) shoot(game, archer);
    if (marked) one.markedFor = 5;
    one.hp = 0;
    run(game, DT);
    assert.equal(archer.eye.on, marked ? two.id : one.id);
    assert.equal(archer.eye.steps, 3);
  }
  const { game, hero: young } = alone('archer', { level: P.steadyEye.level - 1 });
  shoot(game, young);
  assert.equal(young.eye, null);
});

test('Arrow Rain keeps falling where it lands and walks to the marked monster', () => {
  const { game, hero, monsters } = alone('archer', { equipped: ['arrowRain'], at: [100, 300] });
  const { time, every, power } = SKILLS.arrowRain.rains;
  cast(game, hero, 'arrowRain', 1);
  assert.equal(game.fields.filter((f) => f.kind === 'rain').length, 1);
  monsters[1].markedFor = 9;
  const seen = run(game, time + 0.5);
  const hits = of(seen, 'damage').filter((e) => e.skill === 'arrowRain');
  assert.ok(hits.some((e) => e.monster === 501), 'it has followed the mark');
  assert.ok(hits.length >= Math.round(time / every) - 1);
  assert.equal(hits[0].amount, Math.round(heroStats(hero).atk * power));
  assert.equal(game.fields.length, 0);
});

test('Moon Arrow flies through everybody and comes back for half of it. It adds no beat of its own', () => {
  const { game, hero } = alone('archer', { equipped: ['moonArrow'], at: [80, 150, 200], kinds: ['oldStump'] });
  const hits = of(cast(game, hero, 'moonArrow', 1.5), 'damage');
  assert.deepEqual(hits.map((e) => e.monster), [500, 501, 502, 500, 501, 502]);
  assert.ok(Math.abs(hits[4].amount * 2 - hits[1].amount) <= 1);
  const { game: song, hero: archer } = alone('archer', { equipped: ['moonArrow'], friends: true });
  const chanter = song.heroes.find((h) => h.cls === 'chanter');
  if (chanter) { cast(song, archer, 'moonArrow', 1.5); assert.equal(song.chant.beats, 1); }
});

// ---------- rogue ----------

test('Blade Spin goes on for 3 seconds, and nothing else happens meanwhile', () => {
  const { game, hero } = alone('rogue', { equipped: ['bladeSpin'], at: [40, 70], level: 13 });
  const { turns } = SKILLS.bladeSpin;
  assert.ok(Math.abs(turns.most * turns.every - 3) < 0.1);
  const seen = cast(game, hero, 'bladeSpin');
  assert.equal(hero.storm.turns, turns.most);
  hero.castIn = hero.attackIn = turns.most * turns.every;
  seen.push(...run(game, 3.2));
  assert.equal(of(seen, 'damage').filter((e) => e.skill === 'bladeSpin').length, 2 * (1 + turns.most));
  assert.equal(hero.storm, null);
});

test('Flurry: every critical cut adds one, up to five more', () => {
  const cuts = (luck) => { const { game, hero } = alone('rogue', { equipped: ['flurry'], level: 13, random: () => luck }); const seen = cast(game, hero, 'flurry'); return [of(seen, 'damage').length, of(seen, 'morecuts').map((e) => e.more)]; };
  SKILLS.flurry.level = 1;
  try { assert.deepEqual([cuts(0.99), cuts(0)], [[5, []], [10, [5]]]); } finally { SKILLS.flurry.level = 20; }
});

test('Lights Out is ready again at once if it beats its monster, three times in a row at most', () => {
  const { game, hero, monsters } = alone('rogue', { equipped: ['lightsOut'], at: [30, 34, 38, 42, 46, 50] });
  for (const m of monsters) m.hp = 1;
  const ready = [];
  for (let i = 0; i < 4; i++) {
    Object.assign(hero, { castIn: 0, wanted: ['lightsOut'] });
    const seen = run(game, DT);
    assert.equal(of(seen, 'skill').length, 1);
    ready.push([hero.cooldowns.lightsOut === 0, of(seen, 'spree').length]);
    hero.castIn = 1e9;
  }
  assert.deepEqual(ready, [[true, 1], [true, 1], [true, 1], [false, 0]]);
  const { game: other, hero: her } = alone('rogue', { equipped: ['lightsOut'], at: [30] });
  cast(other, her, 'lightsOut');
  assert.ok(her.cooldowns.lightsOut > 10, 'not if it still stands');
});

// ---------- monk ----------

test('Flowing Hands: a skill that differs from the last one is stronger, up to three steps. The same one starts again', () => {
  const { game, hero, monsters: [monster] } = alone('monk', { equipped: ['risingFist', 'lowSweep', 'echoFist'] });
  const steps = ['risingFist', 'lowSweep', 'risingFist', 'lowSweep', 'risingFist', 'risingFist'].map((id) => { Object.assign(monster, { rings: 0, toppledFor: 0 }); const seen = cast(game, hero, id, 0.4); return [hero.flow.steps, of(seen, 'damage')[0].amount / (heroStats(hero).atk * SKILLS[id].power)]; });
  assert.deepEqual(steps.map(([n]) => n), [0, 1, 2, 3, 3, 0]);
  for (const [n, times] of steps) assert.ok(Math.abs(times - 1 - n * P.flowingHands.each) < 0.03, `${n}: ${times}`);
});

test('A toppled monster takes a fifth more from everybody', () => {
  const { monsters: [monster] } = alone('monk');
  const before = getsThrough(monster, 100);
  monster.toppledFor = 1;
  near(getsThrough(monster, 100), before * (1 + TOPPLE.more));
});

// ---------- witch ----------

test('Bad Luck: a monster with 5 poisons sometimes misses and stumbles, and throws one on the monster beside it', () => {
  const attack = ({ stacks = 5, luck = 0, kinds, at = [20, 60], level = 60 } = {}) => {
    const { game, monsters } = alone('witch', { at, kinds, level, random: () => luck });
    addPoison(monsters[0], Array(stacks).fill(3));
    bite(monsters[0]);
    const seen = run(game, DT);
    return { missed: of(seen, 'badluck').length, hurt: of(seen, 'damage').filter((e) => e.hero).length, beside: monsters[1]?.poison?.stacks ?? 0, own: monsters[0].poison.stacks, dazed: monsters[0].stunFor > 0 };
  };
  assert.deepEqual(attack(), { missed: 1, hurt: 0, beside: 1, own: 5, dazed: true });
  for (const no of [{ stacks: 4 }, { luck: 0.9 }, { level: P.badLuck.level - 1 }]) assert.deepEqual([attack(no).missed, attack(no).hurt], [0, 1]);
  const boss = { kinds: ['oldStump'], at: [20] };
  assert.deepEqual(attack(boss), { missed: 1, hurt: 0, beside: 0, own: 6, dazed: false });
  assert.equal(attack({ ...boss, luck: 0.2 }).missed, 0, 'a boss misses less often');
});

// ---------- hunter ----------

test('Easy Prey: Burr leaps on whatever somebody has stopped, leaves his scent, and then needs a moment', () => {
  const setup = (level = 60) => {
    const made = alone('hunter', { at: [100, 140], level });
    made.game.helpers = [];
    made.hero.petIn = DT / 2;
    run(made.game, DT);
    const [burr] = made.game.helpers;
    assert.equal(burr.kind, 'badger');
    burr.attackIn = 1e9;
    return { ...made, burr };
  };
  const { game, hero, burr, monsters: [first, second] } = setup();
  game.prey.push(second.id);
  const seen = run(game, DT);
  assert.deepEqual(of(seen, 'prey').map((e) => e.monster), [second.id]);
  assert.equal(of(seen, 'damage')[0].amount, Math.round(heroStats(hero).atk * P.easyPrey.power));
  assert.ok(second.scentFor > 0 && burr.attackIn > 1e8, 'his own bites go on as before');
  game.prey.push(first.id);
  assert.equal(of(run(game, DT), 'prey').length, 0, 'not again at once');
  run(game, P.easyPrey.wait);
  game.prey.push(first.id);
  assert.equal(of(run(game, DT), 'prey').length, 1);
  const young = setup(P.easyPrey.level - 1);
  young.game.prey.push(second.id);
  assert.equal(of(run(young.game, DT), 'prey').length, 0);
});

test('A daze, a net and a topple by anybody are easy prey', () => {
  for (const [cls, id] of [['fighter', 'shieldBump'], ['archer', 'netArrow'], ['berserker', 'roar'], ['monk', 'risingFist']]) {
    const { game, hero, others } = alone(cls, { equipped: [id], friends: true, at: [60, 90] });
    if (!others.some((h) => h.cls === 'hunter')) Object.assign(others[0], { cls: 'hunter', fallen: false, level: 60, gear: {} });
    const hunter = others.find((h) => h.cls === 'hunter');
    quiet(hunter);
    hunter.petIn = DT / 2;
    run(game, DT);
    assert.equal(of(cast(game, hero, id, 1.2), 'prey').length, 1, id);
  }
});

test('Get Them, Burr! makes the wounds of a bleeding monster deeper, each of them once', () => {
  const { game, hero, monsters: [monster] } = alone('hunter', { equipped: ['getThemBurr'], at: [80] });
  hero.petIn = DT / 2;
  run(game, DT);
  openWound(monster, 1000);
  const { perSecond } = monster.wounds[0];
  for (let i = 0; i < 2; i++) {
    assert.equal(of(cast(game, hero, 'getThemBurr'), 'deepen').length, 1);
    near(monster.wounds[0].perSecond, perSecond * (1 + SKILLS.getThemBurr.deepens));
  }
});

// ---------- Chanter ----------

test('Last Note: when the full Rhythm ends one note hits everybody ahead, harder for each different hero who sang', () => {
  const sing = (singers, level = 60) => {
    const { game, hero, monsters } = alone('chanter', { at: [60, 200], level, friends: true });
    run(game, DT);
    game.chant.by = new Set(singers);
    game.chant.beats = P.rhythm.beats - 1;
    hero.equipped[0] = 'fanWave';
    const seen = [...cast(game, hero, 'fanWave'), ...run(game, P.rhythm.time + 0.2)];
    const notes = of(seen, 'damage').filter((e) => e.pair === 'lastnote');
    return { choir: of(seen, 'lastnote').map((e) => e.choir), monsters: notes.map((e) => e.monster), amount: notes[0]?.amount, atk: heroStats(hero).atk, all: monsters.length };
  };
  const one = sing([]), four = sing(['fighter', 'rogue', 'mage']);
  assert.deepEqual([one.choir, four.choir, four.monsters], [[1], [4], [500, 501]]);
  assert.ok(four.amount > one.amount * 1.8);
  assert.deepEqual(sing([], P.lastNote.level - 1).choir, []);
});

// ---------- all of them ----------

test('the words of every new passive have its real numbers', () => {
  for (const [id, words] of Object.entries({ bodyguard: '25%', steadyEye: '8%', flowingHands: '60%', badLuck: '30%', easyPrey: '120%', lastNote: '450%' })) assert.ok(PASSIVE_WORDS[id](P[id]).includes(words), `${id}: ${PASSIVE_WORDS[id](P[id])}`);
});

test('nothing of it is saved, and it is gone after a fall', () => {
  const { game, hero } = alone('archer');
  shoot(game, hero);
  assert.ok(hero.eye);
  hero.hp = 0;
  run(game, DT);
  assert.equal(hero.eye, null);
});
