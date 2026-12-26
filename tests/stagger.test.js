// The stagger bar: what fills it, what a knockdown does to every trick and to the raid boss, and that a strong squad grows out of a boss.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from './simulate.js';
import { STAGE_BOSSES, TRICKS } from '../src/data/bosses.js';
import { CLASSES } from '../src/data/classes.js';
import { MAIN, finish } from './kit.js';
import { GEAR } from '../src/data/gear.js';
import { BOSS_ATK, BOSS_LEVELS, LEVEL_GAP, MAX_STAGE, MONSTERS } from '../src/data/monsters.js';
import { SKILLS } from '../src/data/skills.js';
import { STAGGER } from '../src/data/stagger.js';
import { changeLineup, enterStage, newGame, progressOf, startRaid, step, takeEvents, tapSkill, WIPE_PAUSE } from '../src/rules/combat.js';
import { crack, getsThrough } from '../src/rules/effects.js';
import { canWear, tierAt, worthOf } from '../src/rules/gear.js';
import { familyOf, withLines } from '../src/rules/gear-lines.js';
import { openWound } from '../src/rules/passives.js';
import { addPoison } from '../src/rules/poison.js';
import { noStagger } from '../src/rules/stagger.js';
import { freshHero, freshProgress, unlockSkills } from '../src/rules/team.js';
import { sanitise } from '../src/save.js';

const DT = 1 / 30;
const close = (a, b, why = '') => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${why} ${a} is not ${b}`);
const of = (events, type) => events.filter((e) => e.type === type);
const run = (game, seconds, each = () => {}) => {
  const seen = [];
  for (let t = 0; t < seconds - DT / 2; t += DT) { each(game); step(game, DT); seen.push(...takeEvents(game)); }
  return seen;
};
const quiet = (game) => { for (const h of game.heroes) { Object.assign(h, { attackIn: 9, castIn: 9, strongIn: 9 }); h.ult.charge = 0; } for (const h of game.helpers) h.attackIn = 9; };
const everybody = (level) => Object.fromEntries(Object.keys(CLASSES).map((cls) => {
  const hero = Object.assign(freshHero(cls), { level });
  unlockSkills(hero, 1);
  return [cls, hero];
}));

// A boss alone beside the squad. It has endless HP and does not bite, and nobody is critical.
function facing(id, { lineup = ['fighter', 'rogue', 'mage', 'archer'], hp = 1e9, level = 40 } = {}) {
  const game = newGame(sanitise({ stage: STAGE_BOSSES.indexOf(id) + 1, cleared: MAX_STAGE, repeat: true, lineup, heroes: everybody(level) }), () => 0.99);
  game.fight = 9;
  Object.assign(game, { waves: [[id]], waveIn: 0 });
  step(game, DT);
  const boss = game.monsters.find((m) => m.boss);
  Object.assign(boss, { x: game.heroes[0].x + 50, hp, maxHp: hp, atk: 0, attackIn: 1e9, trickIn: 1e9 });
  takeEvents(game);
  return { game, boss };
}
function inRaid() {
  const progress = freshProgress();
  progress.kingdom.levels.bossGate = 1;
  const game = newGame(sanitise({ ...progress, heroes: everybody(40), cleared: 20, stage: 15 }), () => 0.99);
  assert.ok(startRaid(game, 'drownedBell', 1));
  run(game, 1);
  const boss = game.monsters.find((m) => m.boss);
  Object.assign(boss, { x: game.heroes[0].x + 50, atk: 0, attackIn: 1e9 });
  return { game, boss };
}
// Only this skill goes off: nobody has another one on the bar.
const still = (game) => { for (const h of game.heroes) h.strongIn = h.attackIn = 9; };
const cast = (game, cls, skill) => {
  for (const h of game.heroes) h.equipped = [null, null, null, null];
  const hero = game.heroes.find((h) => h.cls === cls);
  Object.assign(hero, { equipped: [skill, null, null, null], cooldowns: {}, castIn: 0, strongIn: 9, attackIn: 9 });
  assert.ok(tapSkill(game, cls, skill), skill);
};
// The next step finds the bar full.
const down = (game, boss) => { boss.stagger.fill = 1; return run(game, DT, quiet); };

// ---------- the bar ----------

test('every boss has the bar, the Drowned Bell too, and no small monster has it', () => {
  assert.deepEqual(facing('oldStump').boss.stagger, { fill: 0, downFor: 0, downAll: 0 });
  assert.deepEqual(inRaid().boss.stagger, { fill: 0, downFor: 0, downAll: 0 });
  const game = newGame(freshProgress());
  run(game, 2);
  assert.ok(game.monsters.length && game.monsters.every((m) => m.stagger === null));
});

test('damage fills it by its part of the max HP, bleeding, poison and helpers too', () => {
  const ways = {
    hit: (g) => cast(g, 'archer', 'longShot'), bleeding: (g, b) => openWound(b, 5000), poison: (g, b) => addPoison(b, [500]),
    helpers: (g) => { for (const h of g.helpers) h.attackIn = 0; }, boil: (g, b) => { addPoison(b, Array(8).fill(500)); cast(g, 'witch', 'boilOver'); },
  };
  for (const [name, does] of Object.entries(ways)) {
    const { game, boss } = facing('oldStump', { hp: 1e7, lineup: ['witch', 'hunter', 'archer', 'mage'] });
    for (const h of game.heroes) h.equipped = [null, null, null, null];
    does(game, boss);
    run(game, 1.5, still);
    assert.ok(boss.hp < boss.maxHp, name);
    close(boss.stagger.fill, ((boss.maxHp - boss.hp) / boss.maxHp) * STAGGER.damage, name);
  }
});

test('a daze, ice, new cracks and a strong hit each add their fixed part', () => {
  const cases = [
    ['archer', 'pinningShot', STAGGER.daze], ['mage', 'frostNap', STAGGER.ice], ['rogue', 'weakSpot', STAGGER.crack],
    ['fighter', 'shieldBump', STAGGER.daze + SKILLS.shieldBump.cracks * STAGGER.crack], ['archer', 'longShot', 0],
  ];
  for (const [cls, skill, amount] of cases) {
    const { game, boss } = facing('oldStump');
    cast(game, cls, skill);
    run(game, 1, still);
    assert.ok(Math.abs(boss.stagger.fill - amount) < 1e-3, `${skill}: ${boss.stagger.fill}`);
  }
  for (const cls of ['fighter', 'archer']) { // one blow, and two
    const { game, boss } = facing('oldStump');
    run(game, 1, (g) => { for (const h of g.heroes) Object.assign(h, { attackIn: 9, castIn: h.cls === cls ? 0 : 9, equipped: [null, null, null, null], strongIn: h.cls === cls ? h.strongIn : 9 }); });
    assert.ok(Math.abs(boss.stagger.fill - STAGGER.strong) < 1e-3, `${cls}: ${boss.stagger.fill}`);
  }
});

test('no more cracks than possible count, and ice that does not take hold adds nothing', () => {
  const { game, boss } = facing('oldStump');
  crack(boss, 5);
  boss.freezeRest = 60;
  cast(game, 'rogue', 'weakSpot');
  cast(game, 'mage', 'frostNap');
  run(game, 1, still);
  assert.ok(boss.stagger.fill < 1e-3, String(boss.stagger.fill));
});

test('a skill can have its own number for the bar, shared between its blows', () => {
  SKILLS.fireflyVolley.stagger = 0.3;
  try {
    const { game, boss } = facing('oldStump');
    cast(game, 'archer', 'fireflyVolley');
    run(game, 1.5, still);
    assert.ok(Math.abs(boss.stagger.fill - 0.3) < 1e-3, String(boss.stagger.fill));
  } finally { delete SKILLS.fireflyVolley.stagger; }
});

// ---------- down ----------

test('full: down for its time, it does nothing, and then the bar starts again and needs more', () => {
  const { game, boss } = facing('oldStump');
  boss.attackIn = 0;
  const { x } = boss;
  const start = down(game, boss);
  assert.deepEqual(of(start, 'stagger'), [{ type: 'stagger', monster: boss.id, x, time: STAGGER.time }]);
  assert.deepEqual([boss.stagger.fill, boss.stagger.downFor, boss.stagger.downAll], [0, STAGGER.time, STAGGER.time]);
  const lying = run(game, STAGGER.time - 0.2, quiet);
  assert.deepEqual([of(lying, 'bite').length, of(lying, 'staggerend').length, boss.x], [0, 0, x]);
  const after = run(game, 0.4, quiet);
  assert.deepEqual(of(after, 'staggerend'), [{ type: 'staggerend', monster: boss.id, x }]);
  assert.equal(of(after, 'bite').length, 1);
  assert.equal(boss.stagger.downFor, 0);
  cast(game, 'mage', 'frostNap');
  run(game, 1, still);
  assert.ok(Math.abs(boss.stagger.fill - STAGGER.ice / STAGGER.grows) < 1e-3, String(boss.stagger.fill));
});

test('while it is down it takes more damage, nothing fills the bar, and a daze does not make it longer', () => {
  const { game, boss } = facing('oldStump');
  const before = getsThrough(boss, 100);
  down(game, boss);
  close(getsThrough(boss, 100), before * (1 + STAGGER.more));
  boss.openFor = 1;
  close(getsThrough(boss, 100), before * (1 + STAGGER.more), 'an open shell does not come on top');
  boss.openFor = 0;
  run(game, STAGGER.time - 1, quiet);
  cast(game, 'fighter', 'shieldBump');
  const seen = run(game, 0.9);
  assert.equal(boss.stagger.fill, 0);
  assert.ok(boss.stunFor > 0, 'the daze itself still goes on');
  assert.equal(of([...seen, ...run(game, 0.2, quiet)], 'staggerend').length, 1);
});

test('hits in the same moment as the one that fills it get no extra damage, and a beaten boss never goes down', () => {
  const amounts = [0, 0.9999].map((fill) => {
    const { game, boss } = facing('oldStump');
    boss.stagger.fill = fill;
    for (const h of game.heroes) Object.assign(h, { attackIn: ['fighter', 'rogue'].includes(h.cls) ? 0 : 9, castIn: 9, strongIn: 9 });
    boss.maxHp = 1e4; // so one hit is enough
    step(game, DT);
    const seen = takeEvents(game);
    assert.equal(of(seen, 'stagger').length, fill ? 1 : 0);
    return of(seen, 'damage').map((e) => e.amount);
  });
  assert.ok(amounts[0].length >= 2);
  assert.deepEqual(amounts[0], amounts[1]);
  const { game, boss } = facing('oldStump');
  Object.assign(boss, { hp: 1, maxHp: 1 });
  game.heroes[0].attackIn = 0;
  const seen = run(game, 0.5);
  assert.deepEqual([of(seen, 'defeat').length, of(seen, 'stagger').length], [1, 0]);
});

test('a boss that falls while it is down is cleared and paid like any other', () => {
  const { game, boss } = facing('oldStump');
  down(game, boss);
  boss.hp = 0;
  const seen = run(game, DT, quiet);
  assert.deepEqual([of(seen, 'defeat').length, of(seen, 'stageclear').length, of(seen, 'staggerend').length], [1, 1, 0]);
});

// ---------- what it does to the tricks ----------

test('a wind-up stops, and the next one comes a full pause after it is up', () => {
  const { game, boss } = facing('theOverflow');
  boss.trickIn = 0;
  run(game, 0.2, quiet);
  assert.ok(boss.slamming);
  const seen = [...down(game, boss), ...run(game, STAGGER.time + TRICKS.slam.every - 0.5, quiet)];
  assert.deepEqual([of(seen, 'slamstop').length, of(seen, 'slam').length, of(seen, 'windup').length], [1, 0, 0]);
  assert.equal(of(run(game, 1, quiet), 'windup').length, 1);
});

test('a shell opens, and the Cinder Stag cools off completely', () => {
  const shut = facing('stoneJaw');
  shut.boss.trickIn = 0;
  run(shut.game, 0.1, quiet);
  assert.ok(shut.boss.hiding > 0);
  assert.deepEqual(of(down(shut.game, shut.boss), 'hideout').map((e) => e.broken), [true]);
  assert.equal(shut.boss.hiding, 0);
  const hot = facing('cinderStag');
  hot.boss.heat = 4;
  assert.equal(of(down(hot.game, hot.boss), 'cooled').length, 1);
  assert.equal(hot.boss.heat, 0);
  hot.boss.trickIn = TRICKS.heat.every;
  assert.equal(of(run(hot.game, STAGGER.time + 1, quiet), 'heat').length, 0);
});

test('mending waits, and rage neither starts nor ends while it is down', () => {
  const { game, boss } = facing('slowHilda');
  boss.hp = boss.maxHp / 2;
  assert.equal(of([...down(game, boss), ...run(game, STAGGER.time - 0.2, quiet)], 'mend').length, 0);
  assert.ok(of(run(game, 3, quiet), 'mend').length >= 2);
  const mad = facing('bristleKing');
  down(mad.game, mad.boss);
  mad.boss.hp = mad.boss.maxHp / 4;
  assert.equal(of(run(mad.game, STAGGER.time - 0.2, quiet), 'rage').length, 0);
  assert.equal(of(run(mad.game, 0.4, quiet), 'rage').length, 1);
  down(mad.game, mad.boss);
  assert.equal(mad.boss.raging, true);
});

test('calls at a part of its HP still come while it is down, but Bogmaw has to wait', () => {
  const one = facing('grandfatherMoss');
  down(one.game, one.boss);
  one.boss.hp = one.boss.maxHp * 0.5;
  assert.equal(of(run(one.game, 1, quiet), 'calls').length, 1);
  const { game, boss } = facing('bogmaw');
  boss.trickIn = 1;
  down(game, boss);
  assert.equal(of(run(game, STAGGER.time - 0.2, quiet), 'calls').length, 0);
  assert.equal(of(run(game, 1.5, quiet), 'calls').length, 1);
});

test('raid: a knockdown stops the ringing and breaks the shell', () => {
  const { game, boss } = inRaid();
  boss.ringIn = 0;
  run(game, 0.2, quiet);
  assert.ok(boss.ringing);
  const seen = [...down(game, boss), ...run(game, STAGGER.time, quiet)];
  assert.deepEqual([of(seen, 'ringstop').length, of(seen, 'ring').length, game.raid.stopped, boss.ringing], [1, 0, 0, null], 'stopped only counts skills');
  Object.assign(boss, { shell: { left: 9, all: 9 }, ringIn: 99 });
  assert.equal(of(down(game, boss), 'shellbreak').length, 1);
  assert.deepEqual([boss.shell, game.raid.broken], [null, 1]);
  assert.ok(boss.openFor > 0);
});

test('a restart, a new line-up, another stage or a wipe leaves nothing of it, and it is not saved', () => {
  const ends = {
    enter: (g) => enterStage(g, g.stage), lineup: (g) => changeLineup(g, ['rogue', 'fighter', 'mage', 'archer']),
    raid: (g) => { g.kingdom.levels.bossGate = 1; assert.ok(startRaid(g, 'drownedBell', 1)); },
    wipe: (g) => { for (const h of g.heroes) h.hp = 0; run(g, WIPE_PAUSE + 0.2); },
  };
  for (const [name, end] of Object.entries(ends)) {
    const { game, boss } = facing('oldStump');
    down(game, boss);
    assert.ok(!JSON.stringify(progressOf(game)).includes('stagger'));
    end(game);
    const seen = run(game, 2, quiet);
    assert.ok(!game.monsters.includes(boss) && of(seen, 'staggerend').length === 0, name);
    for (const m of game.monsters) assert.deepEqual({ stagger: m.stagger, downs: m.downs }, noStagger(m.boss), name);
  }
});

test('a chest has no bar and does not mind', () => {
  const { game, boss } = facing('oldStump');
  boss.hp = 0;
  run(game, DT, quiet);
  game.monsters = [];
  game.chest.here = { id: 7, x: game.heroes[0].x + 40, hits: 0, dropIn: 0 };
  for (const h of game.heroes) h.attackIn = 0;
  assert.ok(of(run(game, 1), 'chesthit').length > 0);
});

// ---------- the goals ----------

// The better one of two finds, because nobody wears the first one that drops.
const geared = (cls, item, nextId) => {
  const [a, b] = [nextId(), nextId()].map((id) => withLines({ id, ...item }, familyOf(cls) ?? undefined));
  return worthOf(b, cls) > worthOf(a, cls) ? b : a;
};

// The last fight of a stage, with gear of that stage, or of another one. Gives back { won, falls, downs, first, lying, time }.
function bossFight(stage, level, lineup, seed, rank = 'epic', gearOf = stage) {
  const progress = Object.assign(freshProgress(), { stage, cleared: MAX_STAGE, repeat: true, lineup, heroes: everybody(level) });
  for (const [cls, hero] of Object.entries(progress.heroes)) for (const slot of MAIN) {
    const type = Object.keys(GEAR).find((t) => GEAR[t].slot === slot && canWear(cls, { type: t }));
    hero.gear[slot] = geared(cls, { type, tier: tierAt(gearOf), rank }, () => progress.nextItem++);
  }
  for (const [cls, hero] of Object.entries(progress.heroes)) finish(cls, hero.gear, gearOf, () => progress.nextItem++);
  const game = newGame(progress, seeded(seed));
  game.fight = 9;
  const result = { won: false, falls: 0, downs: 0, first: Infinity, lying: 0, time: 0 };
  for (let t = 0; t < 400; t += DT) {
    step(game, DT);
    const boss = game.monsters.find((m) => m.boss);
    if (boss) { result.time += DT; if (boss.stagger.downFor > 0) result.lying += DT; }
    for (const e of takeEvents(game)) {
      if (e.type === 'fall') result.falls++;
      if (e.type === 'stagger') { result.downs++; result.first = Math.min(result.first, result.time); }
      if (e.type === 'stageclear') return { ...result, won: true };
      if (e.type === 'wipe') return result;
    }
  }
  return result;
}
const SEEDS = [1, 2, 3, 4, 5, 6];

test('a squad that has farmed beats the boss, and nobody falls', () => {
  // 6 levels above the boss.
  const strong = { 10: 15, 20: 23, 30: 33 };
  for (const [stage, level] of Object.entries(strong)) for (const lineup of [['fighter', 'rogue', 'mage', 'archer'], ['fighter', 'mage', 'witch', 'hunter'], ['berserker', 'mage', 'witch', 'archer']]) {
    const fights = SEEDS.map((seed) => bossFight(Number(stage), level, lineup, seed));
    assert.ok(fights.every((f) => f.won), `${lineup} on ${stage}`);
    assert.ok(fights.filter((f) => !f.falls).length >= 4, `${lineup} on ${stage}: ${fights.map((f) => f.falls)}`);
  }
});

test('a new boss is a struggle: somebody falls, and not every try is won', () => {
  let lost = 0;
  for (const [stage, level] of [[10, 9], [20, 17], [30, 27]]) {
    const fights = SEEDS.map((seed) => bossFight(stage, level, ['fighter', 'rogue', 'mage', 'archer'], seed, 'rare'));
    assert.ok(fights.every((f) => f.falls > 0), `stage ${stage}`);
    lost += fights.filter((f) => !f.won).length;
  }
  assert.ok(lost > 0);
});

test('no boss is clearly easier than the one before it', () => {
  // The levels of the bosses only go up, and every boss from stage 5 on is as hard as its level says: at that level, with gear of the stage before,
  // all 35 squads without the monk together win about half of their tries. The 35 with the monk, who comes after 2-5, are about as good.
  // Every squad tries twice: with one try each, luck alone moves a stage by 8 points up or down.
  assert.ok(BOSS_ATK.length === MAX_STAGE && BOSS_LEVELS.length === MAX_STAGE);
  assert.ok(BOSS_LEVELS.every((level, i) => !i || level >= BOSS_LEVELS[i - 1]));
  const four = (line, from) => (line.length === 4 ? [line] : from.flatMap((cls, i) => four([...line, cls], from.slice(i + 1))));
  const squads = four([], ['fighter', 'berserker', 'rogue', 'mage', 'witch', 'hunter', 'archer']);
  const withMonk = four([], ['fighter', 'berserker', 'monk', 'rogue', 'mage', 'witch', 'hunter', 'archer']).filter((line) => line.includes('monk'));
  assert.deepEqual([squads.length, withMonk.length], [35, 35]);
  for (let stage = 5; stage <= MAX_STAGE; stage++) for (const [who, all] of [['', squads], ...(stage > CLASSES.monk.unlock ? [['with the monk ', withMonk]] : [])]) {
    const tries = [0, 35].flatMap((more) => all.map((lineup, i) => bossFight(stage, BOSS_LEVELS[stage - 1], lineup, i + 1 + more, stage <= 20 ? 'rare' : 'epic', stage - 1).won));
    const won = tries.filter(Boolean).length / tries.length;
    assert.ok(won >= 0.25 && won <= 0.8, `stage ${stage} ${who}: ${Math.round(won * 100)}% won`);
  }
});

test('a boss hits softer above its level and harder below it, up to a limit, and small monsters do not care', () => {
  const bite = (level, small = false) => {
    const { game, boss } = facing('oldStump', { level });
    const bitten = game.heroes[0];
    Object.assign(boss, { x: bitten.x + 20, atk: 100, attackIn: 0 });
    if (small) Object.assign(boss, { level: null });
    quiet(game);
    for (const h of game.heroes) h.gear = {};
    const [hit] = of(run(game, DT), 'damage');
    return hit.amount;
  };
  const at = BOSS_LEVELS[9];
  const even = bite(at);
  for (const [level, by] of [[at + 1, 1], [at + 6, 6], [at + 30, LEVEL_GAP.above], [at - 1, -1], [1, -LEVEL_GAP.below]]) {
    assert.ok(Math.abs(bite(level) - even * LEVEL_GAP.each ** by) <= 1, `level ${level}: ${bite(level)}, not ${even}`);
  }
  assert.equal(bite(at + 6, true), even, 'without a level');
  const game = newGame(sanitise({ stage: 30, cleared: MAX_STAGE, repeat: true, heroes: everybody(40) }), seeded(1));
  for (let i = 0; i < 300 && !game.monsters.length; i++) step(game, DT);
  assert.ok(game.monsters.length && game.monsters.every((m) => MONSTERS[m.kind].boss || m.level === null));
});

test('every kind of squad knocks a boss down, and it is not down for ever', () => {
  for (const lineup of [['fighter', 'berserker', 'rogue', 'archer'], ['fighter', 'rogue', 'mage', 'archer'], ['fighter', 'mage', 'witch', 'hunter']]) {
    const { won, downs, first, lying, time } = bossFight(30, 30, lineup, 1);
    assert.ok(won && downs >= 2 && downs <= 6 && first <= 25, `${lineup}: ${downs}, first after ${first}`);
    assert.ok(lying / time < 0.35, `${lineup}: ${lying} of ${time}`);
  }
});
