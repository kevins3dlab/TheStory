// The bosses of the stages: who waits where, every trick, what is left behind, and what the Map page says about them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakePage } from './fake-page.js';
import { seeded } from './simulate.js';
import { AREA_MONSTERS } from '../src/data/areas.js';
import { BOSSES, STAGE_BOSSES, TRICKS } from '../src/data/bosses.js';
import { CLASSES } from '../src/data/classes.js';
import { FIGHTS, BOSS_LEVELS, MAX_STAGE, MONSTERS } from '../src/data/monsters.js';
import { SKILLS } from '../src/data/skills.js';
import { enterStage, maxHp, newGame, spawnFight, startRaid, step, takeEvents, tapSkill, WIPE_PAUSE } from '../src/rules/combat.js';
import { crack, freeze, getsThrough, hex } from '../src/rules/effects.js';
import { openWound } from '../src/rules/passives.js';
import { addPoison } from '../src/rules/poison.js';
import { kindAt } from '../src/rules/stages.js';
import { freshHero, freshProgress, unlockSkills } from '../src/rules/team.js';
import { sanitise } from '../src/save.js';
import { bossWords, TRICK_WORDS } from '../src/ui/boss-words.js';
import { createMapPage } from '../src/ui/map-page.js';

const DT = 1 / 30;
const close = (a, b, why = '') => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${why} ${a} is not ${b}`);
const of = (events, type) => events.filter((e) => e.type === type);
const stageOf = (id) => STAGE_BOSSES.indexOf(id) + 1;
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
const quiet = (game) => { for (const h of game.heroes) { Object.assign(h, { attackIn: 9, castIn: 9, strongIn: 9 }); h.ult.charge = 0; } };

// The boss of a stage alone beside the squad. It has endless HP and does not bite, and the heroes do nothing, unless a test says so.
function facing(id, { lineup = ['fighter', 'rogue', 'mage', 'archer'], level = 40, hp = 1e6 } = {}) {
  const game = newGame(sanitise({ stage: stageOf(id), cleared: MAX_STAGE, repeat: true, lineup, heroes: everybody(level) }), () => 0.99);
  game.fight = 9;
  Object.assign(game, { waves: [[id]], waveIn: 0 });
  step(game, DT);
  const boss = game.monsters.find((m) => m.boss);
  Object.assign(boss, { x: game.heroes[0].x + 50, hp, maxHp: hp, atk: 0, attackIn: 1e9 });
  takeEvents(game);
  return { game, boss };
}
const cast = (game, cls, skill) => {
  const hero = game.heroes.find((h) => h.cls === cls);
  hero.equipped = [skill, null, null, null];
  hero.cooldowns = {};
  hero.castIn = 0;
  assert.ok(tapSkill(game, cls, skill), skill);
};

// ---------- who waits where ----------

test('30 stages, 30 different bosses, and every one of them comes in the last fight', () => {
  assert.equal(STAGE_BOSSES.length, MAX_STAGE);
  assert.deepEqual([...new Set(STAGE_BOSSES)].sort(), Object.keys(BOSSES).sort());
  assert.equal(new Set(Object.values(BOSSES).map((b) => b.name)).size, MAX_STAGE);
  for (let stage = 1; stage <= MAX_STAGE; stage++) {
    const game = newGame({ ...freshProgress(), stage, cleared: stage - 1 });
    game.fight = 9;
    spawnFight(game);
    const seen = run(game, 8);
    const [news, ...more] = of(seen, 'boss');
    assert.deepEqual([news.kind, more.length, game.monsters.some((m) => m.boss && m.kind === STAGE_BOSSES[stage - 1])], [STAGE_BOSSES[stage - 1], 0, true], String(stage));
  }
});

test('every boss teaches and pays as much as Old Stump, stands as wide, and its trick has numbers and words', () => {
  const { exp, gold, room, speed } = MONSTERS.oldStump;
  for (const [id, b] of Object.entries(BOSSES)) {
    assert.equal(MONSTERS[id], b);
    assert.deepEqual([b.exp, b.gold, b.room, b.speed, b.boss], [exp, gold, room, speed, true], id);
    assert.ok(b.trick === null || (TRICKS[b.trick] && TRICK_WORDS[b.trick]), id);
    assert.equal(b.armor, b.trick === 'armor' && id !== 'oldStump' ? 0.4 : 0.25, id);
    assert.equal(!!b.small, ['calls', 'swarm'].includes(b.trick), id);
  }
});

test('a new small monster has exactly the numbers of the one whose job it takes', () => {
  const [first, ...others] = AREA_MONSTERS;
  for (const area of others) for (const job of Object.keys(first)) {
    const { name, size, ...numbers } = MONSTERS[area[job]];
    const { name: _, size: __, ...before } = MONSTERS[first[job]];
    assert.deepEqual(numbers, before, area[job]);
    assert.ok(name && size > 0);
  }
  assert.deepEqual(FIGHTS[0][0][0].map((job) => [1, 11, 21].map((stage) => kindAt(job, stage))), [['mossling', 'mudCrab', 'ashCub'], ['mossling', 'mudCrab', 'ashCub']]);
});

// ---------- the tricks ----------

test('slam: it winds up, does nothing else, and then hits every hero and helper once', () => {
  const { game, boss } = facing('theOverflow', { lineup: ['fighter', 'witch', 'hunter', 'mage'] });
  const { first, time, every, power } = TRICKS.slam;
  const before = run(game, first - 0.2, quiet);
  assert.equal(of(before, 'windup').length, 0);
  Object.assign(boss, { atk: 10, attackIn: 0 });
  const started = run(game, 0.4, (g) => { quiet(g); if (!boss.slamming) boss.attackIn = 1; });
  assert.deepEqual(of(started, 'windup').map((e) => [e.monster, e.time]), [[boss.id, time]]);
  assert.ok(boss.slamming.left < boss.slamming.all && boss.slamming.all === time);
  boss.attackIn = 0;
  const wound = run(game, time - 0.5, quiet);
  assert.deepEqual([of(wound, 'bite').length, of(wound, 'slam').length], [0, 0], 'busy');
  const landed = run(game, 0.4, (g) => { quiet(g); if (!boss.slamming) boss.attackIn = 1e9; });
  assert.equal(of(landed, 'slam').length, 1);
  // The fighter catches a part of one hit, see Bodyguard, so he is in there twice.
  assert.deepEqual([...new Set(of(landed, 'damage').filter((e) => e.hero).map((e) => e.hero))], ['fighter', 'witch', 'hunter', 'mage']);
  assert.deepEqual(of(landed, 'helperhurt').map((e) => e.amount), [10 * power], 'the badger too');
  assert.equal(boss.slamming, null);
  assert.equal(of(run(game, every - 0.5, quiet), 'windup').length, 0);
  assert.equal(of(run(game, 1, quiet), 'windup').length, 1);
});

test('slam: a daze stops it, and ice does too, also on a boss that cannot be chilled again yet', () => {
  for (const [cls, skill, resting] of [['fighter', 'shieldBump'], ['mage', 'frostNap'], ['mage', 'frostNap', true]]) {
    const { game, boss } = facing('theOverflow');
    boss.trickIn = 0;
    run(game, 0.2, quiet);
    assert.ok(boss.slamming);
    if (resting) Object.assign(boss, { chilledFor: 0, freezeRest: 5 });
    cast(game, cls, skill);
    const seen = run(game, 0.9);
    assert.deepEqual([of(seen, 'slamstop').length, of(seen, 'slam').length, boss.slamming], [1, 0, null], skill);
    assert.ok(boss.stunFor > 0, 'and it is dazed for a moment');
    assert.equal(of(run(game, 4, quiet), 'slam').length, 0);
  }
});

test('slam: on Auto ice does not wait for the end of the last ice, and a trap goes right under the boss', () => {
  for (const [lineup, cls, skill] of [[['fighter', 'rogue', 'mage', 'archer'], 'mage', 'frostNap'], [['fighter', 'rogue', 'mage', 'hunter'], 'hunter', 'frostTrap'], [['fighter', 'rogue', 'mage', 'hunter'], 'hunter', 'winterGround']]) {
    for (const slams of [false, true]) {
      const { game, boss } = facing('theOverflow', { lineup });
      for (const h of game.heroes) Object.assign(h, { equipped: [h.cls === cls ? skill : null, null, null, null], strongIn: 1e9, attackIn: 1e9 });
      Object.assign(boss, { freezeRest: 1e9, trickIn: slams ? 0 : 1e9 }); // ice does nothing to it now
      const seen = run(game, 1.8);
      assert.deepEqual([of(seen, 'skill').length, of(seen, 'slamstop').length, of(seen, 'slam').length], slams ? [1, 1, 0] : [0, 0, 0], skill);
    }
  }
});

test('calls: 2 normal ones at each part of its HP, and they give what others give', () => {
  for (const [id, kind] of [['grandfatherMoss', 'mossling'], ['sootMother', 'cinderBat'], ['deepPuddle', 'puddlekin'], ['theSmoulder', 'ashCub'], ['redSwarm', 'cinderBat']]) {
    const { game, boss } = facing(id);
    assert.equal(of(run(game, 1, quiet), 'calls').length, 0);
    boss.hp = boss.maxHp * 0.6;
    assert.deepEqual(of(run(game, 1, quiet), 'calls').map((e) => [e.monster, e.count]), [[boss.id, 2]], id);
    const small = game.monsters.filter((m) => m !== boss);
    assert.deepEqual(small.map((m) => m.kind), [kind, kind]);
    const { gold, chest: { count } } = game;
    for (const m of small) m.hp = 0;
    run(game, DT, quiet);
    assert.ok(game.gold > gold && game.chest.count !== count, 'gold and a step for the chest');
    boss.hp = boss.maxHp * 0.1;
    assert.equal(of(run(game, 1, quiet), 'calls').length, 1);
    assert.equal(of(run(game, 20, quiet), 'calls').length, 0, 'then nobody is left to call');
  }
});

test('the called ones of a stage are as strong as the others there, and must be beaten too', () => {
  const { game, boss } = facing('theSmoulder');
  boss.hp = boss.maxHp * 0.5;
  run(game, 0.1, quiet);
  const [called] = game.monsters.filter((m) => m !== boss);
  const other = newGame({ ...freshProgress(), stage: 25, cleared: 24, fight: 9 });
  spawnFight(other);
  const twin = other.monsters.find((m) => m.kind === 'ashCub');
  assert.deepEqual([called.maxHp, called.atk], [twin.maxHp, twin.atk]);
  boss.hp = 0;
  assert.equal(of(run(game, DT, quiet), 'stageclear').length, 0, 'the boss is down, but two still stand');
  for (const m of game.monsters) m.hp = 0;
  assert.equal(of(run(game, DT, quiet), 'stageclear').length, 1);
});

test('Bogmaw calls again and again, never more than its limit at once, and not for ever', () => {
  const { game, boss } = facing('bogmaw');
  const { count, most, every, times } = TRICKS.swarm;
  let highest = 0;
  const safe = (g) => { quiet(g); for (const h of g.heroes) h.hp = maxHp(h); highest = Math.max(highest, g.monsters.length - 1); };
  const calls = of(run(game, every * 5, safe), 'calls');
  assert.equal(highest, most);
  assert.equal(calls.reduce((sum, e) => sum + e.count, 0), most, 'full, so nobody else comes');
  assert.ok(game.monsters.every((m) => m === boss || m.kind === 'mudCrab'));
  const more = of(run(game, every * (times + 5), (g) => { safe(g); for (const m of g.monsters) if (m !== boss) m.hp = 0; }), 'calls');
  assert.equal(calls.length + more.length, times);
  assert.ok(more.every((e) => e.count === count));
});

test('nobody gets rich by leaving Bogmaw alone: its small ones give no EXP, gold, drop or step for the chest', () => {
  const { game, boss } = facing('bogmaw');
  game.random = () => 0; // every drop would come
  const wealth = () => [game.gold, game.chest.count, game.bag.length, ...game.heroes.map((h) => [h.level, h.exp].join())].join('|');
  const before = wealth();
  const seen = run(game, 100, (g) => { quiet(g); for (const m of g.monsters) if (m !== boss) m.hp = 0; });
  assert.ok(of(seen, 'defeat').length >= 10);
  assert.deepEqual([wealth(), of(seen, 'drop').length], [before, 0]);
  run(game, TRICKS.swarm.every + 1, quiet);
  boss.hp = 0;
  run(game, DT, quiet);
  assert.notEqual(wealth(), before, 'Bogmaw itself pays');
  assert.ok(game.monsters.length > 0 && game.monsters.every((m) => m.calledBy));
  for (const m of game.monsters) m.hp = 0;
  assert.equal(of(run(game, DT, quiet), 'stageclear').length, 1, 'and the stage ends with the last of them');
});

const bitesIn = (game, seconds) => of(run(game, seconds, quiet), 'bite').length;

test('rage: below half of its HP it attacks faster, and says so once', () => {
  const { game, boss } = facing('bristleKing');
  const { attackEvery } = MONSTERS.bristleKing;
  boss.attackIn = 0;
  const calm = bitesIn(game, attackEvery * 14 - 0.5);
  assert.equal(boss.raging, false);
  boss.hp = boss.maxHp * TRICKS.rage.below;
  boss.attackIn = 0;
  const seen = run(game, attackEvery * 14 - 0.5, quiet);
  assert.deepEqual([of(seen, 'rage').length, boss.raging], [1, true]);
  assert.ok(Math.abs(of(seen, 'bite').length / calm - 1 - TRICKS.rage.faster) < 0.1, `${calm}, ${of(seen, 'bite').length}`);
});

test('mend: once a second, not above full HP, and only up to its limit in one fight', () => {
  const { game, boss } = facing('slowHilda');
  const { perSecond, most } = TRICKS.mend;
  assert.equal(of(run(game, 3, quiet), 'mend').length, 0, 'not hurt');
  boss.hp = boss.maxHp * 0.3;
  const seen = of(run(game, 10, quiet), 'mend');
  assert.ok(seen.length >= 9 && seen.length <= 11);
  assert.ok(seen.every((e) => e.monster === boss.id && e.amount === Math.round(boss.maxHp * perSecond)));
  close(boss.hp, boss.maxHp * (0.3 + seen.length * perSecond));
  run(game, most / perSecond, (g) => { quiet(g); boss.hp = Math.min(boss.hp, boss.maxHp * 0.5); });
  close(boss.mended, boss.maxHp * most);
  boss.hp = boss.maxHp * 0.2;
  assert.equal(of(run(game, 5, quiet), 'mend').length, 0, 'so it can always be beaten');
});

test('mend: bleeding, poison, ice, a daze or 3 cracks stop it, 2 cracks do not', () => {
  const ways = {
    bleeding: [(b) => openWound(b, 1), true], poison: [(b) => addPoison(b, [1]), true], ice: [(b) => freeze(b), true],
    daze: [(b) => { b.stunFor = 3; }, true], '3 cracks': [(b) => crack(b, 3), true], '2 cracks': [(b) => crack(b, 2), false],
  };
  for (const [name, [does, stops]] of Object.entries(ways)) {
    const { game, boss } = facing('rainBaron');
    boss.hp = boss.maxHp / 2;
    does(boss);
    assert.equal(of(run(game, 2.5, quiet), 'mend').length === 0, stops, name);
  }
});

test('hide: it closes its cracks, sits still and takes much less, but poison and bleeding go through', () => {
  const { game, boss } = facing('stoneJaw');
  const { first, every, time, less } = TRICKS.hide;
  crack(boss, 1);
  run(game, 0.1, quiet);
  const [open, past] = [getsThrough({ ...boss, cracks: 0 }, 100), getsThrough({ ...boss, cracks: 0 }, 100, true)];
  boss.trickIn = 0;
  boss.attackIn = 0;
  const seen = run(game, 0.1, quiet);
  assert.deepEqual([of(seen, 'hide').length, boss.cracks], [1, 0]);
  assert.ok(boss.hiding > 0 && boss.hiding <= time);
  close(getsThrough(boss, 100), open * (1 - less));
  close(getsThrough(boss, 100, true), past);
  const inside = run(game, time - 0.3, quiet);
  assert.deepEqual([of(inside, 'bite').length, of(inside, 'hideout').length], [0, 0]);
  assert.deepEqual(of(run(game, 0.4, quiet), 'hideout').map((e) => e.broken), [false]);
  assert.equal(boss.hiding, 0);
  assert.equal(of(run(game, every - 0.5, quiet), 'hide').length, 0);
  assert.equal(of(run(game, 1, quiet), 'hide').length, 1);
  assert.equal(facing('stoneJaw').boss.trickIn > first - 1, true);
});

test('hide: 2 cracks bring it out at once, 1 does not', () => {
  const { game, boss } = facing('pinch', { lineup: ['fighter', 'rogue', 'mage', 'archer'] });
  boss.trickIn = 0;
  run(game, 0.1, quiet);
  cast(game, 'rogue', 'weakSpot');
  assert.equal(of(run(game, 0.2), 'hideout').length, 0);
  assert.ok(boss.hiding > 0 && boss.cracks === 1);
  cast(game, 'fighter', 'shieldBump');
  assert.deepEqual(of(run(game, 0.2), 'hideout').map((e) => e.broken), [true]);
  assert.equal(boss.hiding, 0);
});

test('heat: a step at a time up to its limit, faster with each, and ice or a hex takes it all away', () => {
  const { every, each, most } = TRICKS.heat;
  for (const [cls, skill] of [['mage', 'frostNap'], ['witch', 'heavyHex']]) {
    const { game, boss } = facing('cinderStag', { lineup: ['fighter', 'rogue', 'mage', 'witch'] });
    const steps = of(run(game, every * (most + 2) + 1, quiet), 'heat').map((e) => e.count);
    assert.deepEqual([steps, boss.heat], [[1, 2, 3, 4, 5], most]);
    boss.attackIn = 0;
    const { attackEvery } = MONSTERS.cinderStag;
    const hot = bitesIn(game, attackEvery * 10);
    assert.ok(Math.abs(hot / 10 - 1 - most * each) < 0.15, String(hot));
    cast(game, cls, skill);
    const seen = run(game, 1);
    assert.deepEqual([of(seen, 'cooled').length, boss.heat], [1, 0], skill);
    boss.chilledFor = 0;
    assert.equal(of(run(game, every - 1.5, quiet), 'heat').length, 0, 'and it starts from the beginning');
  }
});

test('heat: ice that does not take hold cools nothing, and a cold boss says nothing', () => {
  const { game, boss } = facing('cinderStag');
  Object.assign(boss, { heat: 3, freezeRest: 60 });
  cast(game, 'mage', 'frostNap');
  assert.equal(of(run(game, 1), 'cooled').length, 0);
  assert.equal(boss.heat, 3);
  Object.assign(boss, { heat: 0, freezeRest: 0 });
  cast(game, 'mage', 'frostNap');
  assert.equal(of(run(game, 1), 'cooled').length, 0);
});

// ---------- all of them ----------

test('a restart, another stage, a wipe or a raid leaves nothing of a trick behind', () => {
  const busy = { slamming: { left: 1, all: 2 }, hiding: 3, raging: true, heat: 4 };
  const clean = { slamming: null, hiding: 0, raging: false, heat: 0, groups: 0, mended: 0 };
  const ends = {
    enter: (g) => enterStage(g, g.stage), other: (g) => enterStage(g, 3),
    wipe: (g) => { for (const h of g.heroes) h.hp = 0; run(g, WIPE_PAUSE + 0.2); },
    raid: (g) => { g.kingdom.levels.bossGate = 1; assert.ok(startRaid(g, 'drownedBell', 1)); },
  };
  for (const id of ['theOverflow', 'bogmaw', 'stoneJaw', 'bristleKing', 'slowHilda', 'cinderStag']) for (const [name, end] of Object.entries(ends)) {
    const { game, boss } = facing(id);
    boss.trickIn = 0;
    run(game, 0.2, quiet);
    Object.assign(boss, busy);
    end(game);
    assert.ok(!game.monsters.some((m) => m === boss || m.calledBy), `${id} ${name}`);
    const seen = run(game, 3, quiet);
    for (const m of game.monsters) for (const [key, value] of Object.entries(clean)) assert.equal(m[key], value, `${id} ${name} ${key}`);
    assert.ok(!seen.some((e) => ['slam', 'windup', 'mend', 'calls', 'hide', 'heat', 'rage'].includes(e.type)), `${id} ${name}`);
  }
});

test('every boss can be beaten, with only a few events of its trick each second, and by a hero alone as well', () => {
  const TYPES = ['windup', 'slam', 'slamstop', 'calls', 'rage', 'mend', 'hide', 'hideout', 'heat', 'cooled'];
  for (const id of STAGE_BOSSES) for (const size of [4, 1]) {
    const stage = stageOf(id);
    const game = newGame(sanitise({ stage, cleared: MAX_STAGE, repeat: true, lineup: ['fighter', 'rogue', 'mage', 'witch'], heroes: everybody(60) }), seeded(stage));
    game.heroes = game.heroes.slice(0, size);
    game.fight = 9;
    let tricks = 0;
    let done = false;
    let time = 0;
    for (; time < 3600 && !done; time += DT) {
      for (const m of game.monsters) m.atk = 0; // whether the fight ends, not whether they live
      step(game, DT);
      for (const e of takeEvents(game)) { if (TYPES.includes(e.type)) tricks++; done ||= e.type === 'stageclear'; }
    }
    assert.ok(done, `${id} with ${size}`);
    assert.ok(tricks <= 2 * time, `${id}: ${tricks} in ${time} s`);
  }
});

// ---------- the Map page ----------

test('the Map page names the boss of the chosen stage and says in one short line what helps', (t) => {
  const { part } = fakePage(t);
  const page = createMapPage({ onEnter() {} });
  page.open(newGame(sanitise({ stage: 6 })));
  const shown = () => ['name', 'trick', 'counter'].map((one) => part(`map-boss-${one}`).textContent);
  assert.deepEqual(shown(), ['The Overflow', 'Winds up and hits everybody.', 'A daze or ice stops it.']);
  const click = new Event('click');
  Object.defineProperties(click, { detail: { value: 1 }, target: { value: { closest: () => ({ dataset: { do: 'choose', value: '9' } }) } } });
  part('map-page').dispatchEvent(click);
  assert.deepEqual(shown(), ['Stone Jaw', 'Hides and takes much less damage.', `${TRICKS.hide.cracks} cracks bring it out.`]);
});

test('the words fit on a phone, and no other numbers are in them than the real ones', () => {
  for (let stage = 1; stage <= MAX_STAGE; stage++) {
    const words = bossWords(stage);
    assert.deepEqual(Object.keys(words), ['name', 'level', 'trick', 'counter']);
    for (const one of Object.values(words)) assert.ok(one.length > 0 && one.length <= 60, one); // at most 2 lines at 320 px
    const { name, trick } = BOSSES[STAGE_BOSSES[stage - 1]];
    assert.equal(words.name, name);
    assert.deepEqual(words.level.match(/\d+/g), [String(BOSS_LEVELS[stage - 1])], name);
    assert.deepEqual(`${words.trick} ${words.counter}`.match(/\d+/g) ?? [], TRICKS[trick]?.cracks ? [String(TRICKS[trick].cracks)] : [], name);
  }
  for (const [skill, does] of [['frostNap', 'freeze'], ['shieldBump', 'stun'], ['heavyHex', 'hex'], ['shieldBump', 'cracks']]) assert.ok(SKILLS[skill][does], 'what helps exists');
});
