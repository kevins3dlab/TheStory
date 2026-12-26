import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { FIGHTS, MAX_STAGE, MONSTERS, STAGE_GROWTH } from '../src/data/monsters.js';
import { SKILLS } from '../src/data/skills.js';
import {
  newGame, step, takeEvents, changeLineup, spawnFight, maxHp, progressOf, REVIVE_TIME, MAX_EVENTS, MAX_DT, WALK, RETURN_SPEED,
} from '../src/rules/combat.js';
import { kindAt } from '../src/rules/stages.js';
import { freshProgress } from '../src/rules/team.js';
import { LINEUPS, enemyInReach, simulate } from './simulate.js';

const DT = 1 / 60;
const run = (game, seconds, each = () => {}) => {
  for (let t = 0; t < seconds; t += DT) {
    step(game, DT);
    each(game);
  }
};
const hero = (game, cls) => game.heroes.find((h) => h.cls === cls);
// Replaces the fight with one harmless, very tough monster at x.
const dummy = (game, x, extra = {}) => {
  spawnFight(game);
  game.waves = [];
  game.monsters = [{ ...game.monsters[0], x, hp: 1e9, maxHp: 1e9, atk: 0, ...extra }];
  return game.monsters[0];
};
// Skills are put away and the strong hit is far off, so only normal attacks are left.
const calm = (game) => { for (const h of game.heroes) Object.assign(h, { equipped: [null, null, null, null], strongIn: 1e9 }); };
// Everybody else is out of the way, so one hero can be watched alone.
const only = (game, cls) => {
  for (const h of game.heroes) if (h.cls !== cls) Object.assign(h, { fallen: true, hp: 0, reviveIn: 1e9 });
  return hero(game, cls);
};

test('each class walks up to its own range, stops there and attacks', () => {
  assert.ok(CLASSES.fighter.range < CLASSES.mage.range && CLASSES.mage.range < CLASSES.archer.range);
  for (const cls of Object.keys(CLASSES)) {
    const game = newGame({ ...freshProgress(), stage: 21, cleared: 25 });
    changeLineup(game, [cls, ...['fighter', 'mage', 'archer', 'rogue'].filter((one) => one !== cls)].slice(0, 4));
    const h = only(game, cls);
    h.strongIn = 1e9; // the hunter's would push the monster away
    const monster = dummy(game, 700, { stunFor: 1e9 });
    let firstHitAt = null;
    run(game, 12, () => {
      if (firstHitAt === null && takeEvents(game).some((e) => e.type === 'attack')) firstHitAt = monster.x - h.x;
    });
    const range = CLASSES[cls].range;
    assert.ok(firstHitAt <= range && firstHitAt > range - 5, `${cls} first attacked from ${firstHitAt}`);
    assert.ok(Math.abs(monster.x - h.x - firstHitAt) < 0.01, `${cls} stopped`);
    assert.ok(monster.hp < monster.maxHp);
  }
});

// A small step, only by a close-up hero, and only while somebody from further ahead in the line-up is up.
const stepsAside = (game, h, before) => ['fighter', 'rogue', 'berserker', 'monk'].includes(h.cls) && before - h.x < 12
  && game.heroes.slice(0, game.heroes.indexOf(h)).some((one) => !one.fallen && ['fighter', 'rogue', 'berserker', 'monk'].includes(one.cls));

test('heroes and camera never go backwards, in every line-up, except to let a friend back in front', () => {
  for (const lineup of LINEUPS) {
    const game = newGame();
    changeLineup(game, lineup);
    game.stage = 6; // hard enough for falls
    let before = null;
    let revives = 0;
    run(game, 240, () => {
      const events = takeEvents(game).map((e) => (e.type === 'revive' ? `revive ${e.hero}` : e.type));
      if (before && !events.includes('restart')) {
        assert.ok(game.camera >= before.camera, 'camera');
        for (const h of game.heroes) {
          if (events.includes(`revive ${h.cls}`)) revives++;
          else if (!stepsAside(game, h, before[h.cls])) assert.ok(h.x >= before[h.cls], `${h.cls} in ${lineup}`);
        }
      }
      before = { camera: game.camera, ...Object.fromEntries(game.heroes.map((h) => [h.cls, h.x])) };
    });
    assert.ok(revives > 0, `${lineup} saw a revive`);
  }
});

test('the camera moves smoothly, even when the front hero falls', () => {
  const game = newGame();
  game.stage = 4;
  let last = game.camera;
  let falls = 0;
  run(game, 240, () => {
    const events = takeEvents(game);
    falls += events.filter((e) => e.type === 'fall').length;
    if (!events.some((e) => e.type === 'restart')) assert.ok(game.camera - last <= RETURN_SPEED * DT + 0.01);
    last = game.camera;
  });
  assert.ok(falls > 0);
});

test('a monster can walk into a hero, who keeps attacking either side', () => {
  for (const offset of [0, -30, 30]) {
    const game = newGame();
    const h = only(game, 'fighter');
    const monster = dummy(game, h.x + offset, { stunFor: 1e9 });
    const x = h.x;
    run(game, 3);
    assert.ok(monster.hp < monster.maxHp, `hits at offset ${offset}`);
    assert.equal(h.x, x);
    if (offset) assert.equal(h.dir, Math.sign(offset));
  }
});

test('monsters walk left until they touch a hero, then bite', () => {
  const game = newGame();
  const h = only(game, 'archer');
  const monster = dummy(game, h.x + 200, { atk: 1 });
  run(game, 6);
  assert.ok(monster.x - h.x <= monster.reach && monster.x >= h.x);
  assert.ok(h.hp < maxHp(h));
});

test('a monster that got past everyone turns round, so a fight cannot get stuck', () => {
  const game = newGame();
  const h = only(game, 'fighter');
  h.x = 600;
  game.camera = 400;
  const monster = dummy(game, 420);
  run(game, 6);
  assert.ok(monster.hp < monster.maxHp);
  assert.equal(h.x, 600);
});

test('a fallen hero waits 8 seconds, is left alone, then returns from the left with full HP', () => {
  const game = newGame();
  const h = hero(game, 'fighter');
  calm(game); // nobody dazes it first
  const monster = dummy(game, h.x, { atk: 1e9, attackIn: 0 });
  step(game, DT); // one enormous bite
  monster.atk = 1;
  assert.ok(h.fallen);
  assert.equal(h.reviveIn, REVIVE_TIME);
  assert.equal(REVIVE_TIME, 8);
  const fellAt = h.x;
  takeEvents(game);

  run(game, 7.9, () => {
    assert.ok(h.fallen);
    assert.equal(h.x, fellAt);
    assert.equal(h.hp, 0);
    const mine = takeEvents(game).filter((e) => e.hero === 'fighter' && e.type !== 'levelup');
    assert.deepEqual(mine, [], 'no actions, hits or heals while down');
  });
  let revive;
  run(game, 0.2, () => { revive ??= takeEvents(game).find((e) => e.type === 'revive'); });
  assert.ok(revive && !h.fallen);
  assert.ok(revive.x < game.camera, 'starts past the left screen edge');
  assert.equal(h.hp, maxHp(h));
});

test('a revived hero catches up with a walking squad when no monster is near', () => {
  const game = newGame();
  game.camera = 1000;
  game.heroes.forEach((h, i) => { h.x = 1200 - i * 55; });
  Object.assign(hero(game, 'archer'), { fallen: true, hp: 0, reviveIn: 0.01 });
  dummy(game, 1e6, { stunFor: 1e9 });
  run(game, 0.1);
  assert.ok(RETURN_SPEED > WALK && hero(game, 'archer').returning);
  run(game, 5);
  assert.equal(hero(game, 'archer').returning, false);
  assert.ok(Math.abs(hero(game, 'mage').x - hero(game, 'archer').x - 55) < 10);
});

test('when all four are down at once the stage restarts with everyone alive', () => {
  const game = newGame(undefined, () => 0.99); // the rogue never dodges
  game.stage = 3;
  game.fight = 6;
  game.gold = 50;
  run(game, 1);
  const monster = dummy(game, 0);
  calm(game);
  game.monsters = game.heroes.map((h) => ({ ...monster, x: h.x, atk: 1e9, attackIn: 0 }));
  step(game, DT);
  assert.ok(game.heroes.every((h) => h.fallen), 'all fell in one tick');
  run(game, 3);
  assert.equal(game.stage, 3);
  assert.equal(game.fight, 0);
  assert.equal(game.gold, 50);
  assert.ok(game.heroes.every((h) => !h.fallen && h.hp === maxHp(h)));
  assert.ok(takeEvents(game).some((e) => e.type === 'restart'));
});

test('repeat replays the stage after the boss, otherwise the next one starts', () => {
  for (const [repeat, stage, expected] of [[true, 2, 2], [false, 2, 3], [false, MAX_STAGE, MAX_STAGE]]) {
    const game = newGame();
    Object.assign(game, { repeat, stage, fight: 9 });
    spawnFight(game);
    let bossSeen = false;
    // Beat every monster as it comes. The stage may only end after the last wave, with the boss beaten.
    for (let i = 0; i < 1000 && (game.waves.length || game.monsters.length); i++) {
      assert.equal(game.stage, stage);
      assert.equal(game.fight, 9);
      bossSeen ||= game.monsters.some((m) => m.boss);
      for (const m of game.monsters) m.hp = 0;
      step(game, DT);
    }
    assert.ok(bossSeen);
    assert.ok(takeEvents(game).some((e) => e.type === 'stageclear'));
    assert.equal(game.stage, expected);
    assert.equal(game.fight, 0);
  }
});

// ---------- a fresh start after a stage ----------

// The last monster of a stage falls in the next step. The mage lies on the road, the archer is hurt, and everything is recovering.
function lastBlow(more = {}) {
  const game = newGame({ ...freshProgress(), lineup: ['fighter', 'mage', 'archer', 'rogue'], stage: 3, cleared: 2, fight: 9, ...more });
  game.camera = 1000;
  const [fighter, mage, archer] = game.heroes;
  game.heroes.forEach((h, i) => Object.assign(h, { x: 1200 - i * 55, strongIn: 3, cooldowns: { [h.equipped[0]]: 5 }, guardFor: 2, guard: 0.5, guardBy: 'standFirm', healed: [{ left: 1, amount: 3 }], wanted: [h.equipped[0]] }));
  Object.assign(mage, { fallen: true, hp: 0, reviveIn: 5 });
  archer.hp = 5;
  dummy(game, 1250, { hp: 0, maxHp: 10 });
  takeEvents(game);
  return { game, fighter, mage, archer };
}

test('winning a stage is a fresh start: all stand, full HP, everything ready, with Repeat on and off', () => {
  for (const repeat of [true, false]) {
    const { game } = lastBlow({ repeat });
    step(game, DT);
    const events = takeEvents(game);
    assert.equal(game.stage, repeat ? 3 : 4);
    for (const h of game.heroes) {
      assert.deepEqual([h.fallen, h.hp, h.reviveIn, h.strongIn, h.cooldowns, h.guardFor, h.guardBy, h.healed, h.wanted], [false, maxHp(h), 0, 0, {}, 0, null, [], []], h.cls);
    }
    assert.deepEqual(events.filter((e) => e.type === 'revive').map((e) => e.hero), ['mage'], 'only who was down');
    assert.ok(!events.some((e) => e.type === 'heal' || e.type === 'restart'), 'no shower of numbers and no black screen');
  }
});

test('after a stage the squad walks on without a jump, and whoever was down comes from the left and catches up', () => {
  const { game, fighter, mage, archer } = lastBlow();
  let before = { camera: game.camera, fighter: fighter.x, archer: archer.x };
  step(game, DT);
  assert.ok(mage.returning && mage.x < game.camera);
  const look = () => {
    const now = { camera: game.camera, fighter: fighter.x, archer: archer.x };
    for (const key in now) assert.ok(now[key] >= before[key] && now[key] - before[key] < WALK * 1.6 * DT + 0.5, `${key}: ${before[key]} to ${now[key]}`);
    before = now;
  };
  look();
  run(game, 1.5, look);
  run(game, 60, () => { game.monsters = []; game.waves = []; game.spawnIn = 9; });
  assert.ok(!mage.returning && fighter.x > mage.x && mage.x > archer.x);
});

test('an ordinary fight is no fresh start: a little HP back, and whoever is down stays down', () => {
  const { game, mage, archer } = lastBlow({ fight: 4 });
  step(game, DT);
  assert.ok(mage.fallen && Math.abs(archer.hp - 5 - maxHp(archer) * 0.08) < 1e-6);
  assert.ok(archer.cooldowns[archer.equipped[0]] > 0 && archer.strongIn > 0);
});

test('a boss that falls just before the last hero would is a win, not a wipe', () => {
  const { game, fighter, archer } = lastBlow();
  Object.assign(archer, { fallen: true, hp: 0, reviveIn: 5 });
  fighter.hp = 1;
  Object.assign(game.monsters[0], { x: fighter.x + 10, atk: 1e6, attackIn: 0 });
  step(game, DT);
  const types = takeEvents(game).map((e) => e.type);
  assert.ok(types.includes('stageclear') && !types.includes('wipe') && !types.includes('fall'));
  assert.deepEqual([game.heroes.some((h) => h.fallen), game.wipes, game.wipeIn], [false, 0, 0]);
});

test('shots still in the air after the last blow end quietly, and hurt nothing', () => {
  const { game, archer } = lastBlow();
  const hit = { skill: 'longShot', damage: 50, radius: 0, stun: 0, crit: false, by: 'archer', drain: 0, heal: 0 };
  game.shots = [0, 0.3].map((wait, i) => ({ id: 500 + i, owner: 'archer', kind: 'arrow', speed: 620, x: archer.x, fromX: archer.x, aimX: 1250, targetId: game.monsters[0].id, wait, hit: { ...hit } }));
  run(game, 0.9);
  assert.deepEqual([game.shots.length, takeEvents(game).filter((e) => ['damage', 'impact'].includes(e.type))], [0, []]);
});

test('a chest after the last fight lands in front of the standing heroes, and everybody comes to it', () => {
  const { game, fighter } = lastBlow({ chest: { count: 260, exp: 100, stage: 2 } });
  game.chest.called = true;
  step(game, DT);
  const { here } = game.chest;
  assert.ok(here.x > fighter.x && here.x < fighter.x + 400);
  const events = [];
  for (let t = 0; t < 12; t += DT) { step(game, DT); events.push(...takeEvents(game)); }
  assert.ok(events.some((e) => e.type === 'chestopen'));
  assert.ok(events.some((e) => e.type === 'attack' && e.hero === 'mage'), 'the one who was down helps, or fights on');
});

test('changing the line-up restarts the stage; bad line-ups are refused', () => {
  const game = newGame();
  game.stage = 2;
  game.fight = 5;
  run(game, 6);
  assert.equal(changeLineup(game, ['mage', 'mage', 'archer', 'fighter']), false);
  assert.equal(game.heroes[0].cls, 'fighter');
  assert.equal(changeLineup(game, ['archer', 'fighter', 'mage', 'rogue']), true);
  assert.deepEqual(game.heroes.map((h) => h.cls), ['archer', 'fighter', 'mage', 'rogue']);
  assert.equal(game.fight, 0);
  assert.equal(game.stage, 2);
  assert.ok(game.heroes[0].x > game.heroes[1].x && game.heroes[1].x > game.heroes[2].x && game.heroes[2].x > game.heroes[3].x);
});

test('the mage heals hurt friends, and never past full HP', () => {
  const game = newGame();
  dummy(game, 1e6, { stunFor: 1e9 });
  const h = hero(game, 'fighter');
  h.hp = maxHp(h) * 0.5;
  run(game, 0.1);
  assert.ok(takeEvents(game).some((e) => e.type === 'heal' && e.hero === 'fighter'));
  h.hp = maxHp(h) * 0.69;
  run(game, 30);
  assert.ok(h.hp > maxHp(h) * 0.7 && h.hp <= maxHp(h));
});

test('guard halves damage', () => {
  const bite = (guardFor) => {
    const game = newGame();
    const h = only(game, 'fighter');
    calm(game);
    Object.assign(h, { guardFor, guard: 0.5 });
    dummy(game, h.x, { atk: 20, attackIn: 0 });
    step(game, DT);
    return maxHp(h) - h.hp;
  };
  assert.equal(bite(0), 20);
  assert.equal(bite(4), 10);
});

test('taking a skill off mid-fight stops it being used', () => {
  const game = newGame();
  dummy(game, 300);
  hero(game, 'archer').equipped = [null, null, null, null];
  run(game, 10);
  assert.ok(!takeEvents(game).some((e) => e.type === 'skill' && e.hero === 'archer'));
});

test('big, bad and zero time steps are safe', () => {
  const a = newGame();
  const b = newGame();
  step(a, 1000);
  step(b, MAX_DT);
  assert.deepEqual(a, b);
  for (const dt of [NaN, -5, 0, undefined]) step(a, dt);
  assert.deepEqual(a, b);
});

test('events do not pile up when nobody reads them', () => {
  const game = newGame();
  run(game, 300);
  assert.ok(game.events.length <= MAX_EVENTS);
});

test('progress survives a round trip', () => {
  const game = newGame();
  run(game, 60);
  assert.deepEqual(progressOf(newGame(progressOf(game))), progressOf(game));
});

test('balance: stage 1 is comfortable, and the squad falls and revives within five stages', () => {
  for (const lineup of LINEUPS) {
    const { rows } = simulate({ minutes: 20, lineup });
    assert.equal(rows[0].falls, 0, `${lineup} stage 1 falls`);
    // The rogue has little HP. In 4th place, behind two shooters and the fighter, one hit more lands on the rogue.
    assert.ok(rows[0].lowestHp >= (lineup === LINEUPS[3] ? 20 : 30), `${lineup} stage 1 lowest HP ${rows[0].lowestHp}%`);
    const early = rows.slice(0, 5);
    assert.ok(early.some((r) => r.revives > 0), `${lineup} revives early`);
    assert.ok(rows.length >= 4, `${lineup} gets to the first wall`);
  }
});

// ---------- crowds and waves ----------

test('a fight comes in waves, and the next one arrives before the last is beaten', () => {
  const game = newGame();
  const plan = FIGHTS[0][5];
  game.fight = 5;
  spawnFight(game);
  assert.equal(game.monsters.length, plan[0].length);
  assert.ok(game.monsters.every((m) => m.x > game.camera + 760), 'they start outside the widest screen');
  game.monsters.forEach((m) => { m.hp = 1e9; });
  let mostAtOnce = 0;
  run(game, 8, () => { mostAtOnce = Math.max(mostAtOnce, game.monsters.length); });
  assert.equal(mostAtOnce, plan.flat().length);
  assert.equal(game.fight, 5);
});

test('a fight is only won when every wave is beaten', () => {
  const game = newGame();
  spawnFight(game);
  const waves = game.waves.length;
  assert.ok(waves > 0);
  game.monsters.forEach((m) => { m.hp = 0; });
  step(game, DT);
  assert.deepEqual([game.fight, game.monsters.length, game.waves.length], [0, 0, waves]);
  run(game, 2);
  assert.ok(game.monsters.length > 0, 'the next wave comes even if nobody is left');
});

test('fights have 4 to 8 monsters, and the boss brings helpers', () => {
  for (const plan of FIGHTS) for (const fight of plan) {
    const size = fight.flat().length;
    assert.ok(size >= 4 && size <= 8 && fight.length >= 2, String(size));
  }
});

test('a crowd spreads out in a row, and only the front few bite', () => {
  const game = newGame();
  const h = only(game, 'fighter');
  const start = dummy(game, h.x + 300, { atk: 0.001 });
  game.monsters = Array.from({ length: 8 }, (_, i) => ({ ...start, id: 100 + i, x: h.x + 600 + i * 3 }));
  h.equipped = [null, null, null, null];
  run(game, 25);
  takeEvents(game);
  const places = game.monsters.map((m) => m.x).sort((a, b) => a - b);
  for (let i = 1; i < 8; i++) assert.ok(places[i] - places[i - 1] >= MONSTERS[start.kind].room - 0.01, `gap ${places[i] - places[i - 1]}`);
  const biters = new Set();
  run(game, 5, () => { for (const e of takeEvents(game)) if (e.type === 'bite') biters.add(e.monster); });
  assert.ok(biters.size >= 2 && biters.size <= 3, `${biters.size} bite`);
});

test('in real fights, monsters near the squad never share a spot', () => {
  const game = newGame();
  game.stage = 4;
  run(game, 240, () => {
    const near = game.monsters.filter((m) => !m.boss && m.x < game.camera + 600).sort((a, b) => a.x - b.x);
    for (let i = 1; i < near.length; i++) if (near[i].dir === near[i - 1].dir) assert.ok(near[i].x - near[i - 1].x > 20, `${near[i].x - near[i - 1].x}`);
  });
});

test('a fight never gets stuck, in any line-up and on easy or hard stages', () => {
  for (const lineup of LINEUPS) {
    for (const stage of [1, 6, 17]) {
      const game = newGame({ ...progressOf(newGame()), lineup, stage });
      let quiet = 0;
      run(game, 150, () => {
        quiet = takeEvents(game).some((e) => e.type === 'damage' || e.type === 'restart') ? 0 : quiet + DT;
        assert.ok(quiet < 15, `${lineup} on stage ${game.stage}, fight ${game.fight}`);
      });
    }
  }
});

test('there is an enemy in reach at least 80% of the time, and a stage takes about 90 seconds', () => {
  for (const lineup of LINEUPS) {
    const { rows } = simulate({ minutes: 15, lineup });
    const sum = (key) => rows.reduce((total, r) => total + r[key], 0);
    assert.ok(rows.reduce((total, r) => total + r.inReach * r.seconds, 0) / sum('seconds') >= 80, `${lineup} overall`);
    for (const r of rows.slice(0, 6)) {
      assert.ok(r.inReach >= 78, `${lineup} stage ${r.stage}: ${r.inReach}%`);
      // Four heroes get to stage 5 and 6 in this time. Those took up to 135 seconds with three heroes too. Nobody has gear here, so the HP for glow lines makes them longer than in the game.
      assert.ok(r.clearTime >= 60 && r.clearTime <= (r.stage < 5 ? 125 : 170), `${lineup} stage ${r.stage}: ${r.clearTime}s`);
    }
  }
});

test('EXP and gold per stage stay within 15% of what they were with fewer, bigger monsters', () => {
  // Monsters per kind and stage before step 1e, and what each gave.
  const before = [
    { mossling: 7, puddlekin: 3, cinderBat: 4, bramblehog: 2, oldStump: 1 },
    { mossling: 4, puddlekin: 5, cinderBat: 4, bramblehog: 5, oldStump: 1 },
  ];
  const gave = {
    exp: { mossling: 9, puddlekin: 10, cinderBat: 10, bramblehog: 14, oldStump: 90 },
    gold: { mossling: 5, puddlekin: 6, cinderBat: 6, bramblehog: 8, oldStump: 80 },
  };
  for (let stage = 1; stage <= MAX_STAGE; stage++) {
    const grow = 1 + (stage - 1) * STAGE_GROWTH.reward;
    const plan = (stage - 1) % 2;
    for (const key of ['exp', 'gold']) {
      const old = Object.entries(before[plan]).reduce((sum, [kind, n]) => sum + n * Math.round(gave[key][kind] * grow), 0);
      const now = FIGHTS[plan].flat(2).reduce((sum, job) => sum + Math.round(MONSTERS[kindAt(job, stage)][key] * grow), 0);
      assert.ok(Math.abs(now / old - 1) <= 0.15, `stage ${stage} ${key}: ${old} before, ${now} now`);
    }
  }
});

test('skill events say which skill, from where and at whom', () => {
  const game = newGame();
  const h = only(game, 'archer');
  const monster = dummy(game, h.x + 150, { stunFor: 1e9 });
  const seen = [];
  run(game, 1, () => seen.push(...takeEvents(game)));
  const skill = seen.find((e) => e.type === 'skill');
  assert.deepEqual(skill, { type: 'skill', hero: 'archer', skill: 'longShot', x: h.x, toX: monster.x, targets: [monster.id] });
  assert.equal(seen.filter((e) => e.type === 'impact' && e.skill === 'longShot' && e.monster === monster.id).length, 1);
  assert.ok(seen.some((e) => e.type === 'damage' && e.skill === 'longShot'));
});

test('an archer who falls mid-volley lets go of no more arrows', () => {
  const progress = progressOf(newGame());
  Object.assign(progress.heroes.archer, { level: 22, equipped: ['fireflyVolley', null, null, null] });
  const game = newGame(progress);
  const h = only(game, 'archer');
  const monster = dummy(game, h.x + 100, { stunFor: 1e9 });
  for (let i = 0; i < 60 && !game.shots.some((s) => s.wait > 0); i++) step(game, DT);
  assert.ok(game.shots.some((s) => s.wait > 0), 'the volley has started');
  // Somebody else must be standing, or this would be a full wipe.
  Object.assign(hero(game, 'fighter'), { fallen: false, hp: 1e6, x: -1e6 });
  h.hp = 0;
  step(game, DT);
  assert.ok(h.fallen && monster.hp > 0);
  assert.ok(!game.shots.some((s) => s.owner === 'archer' && s.wait > 0));
});

test('an arrow whose target is beaten flies on to the next monster, or ends quietly', () => {
  for (const neighbour of [true, false]) {
    const game = newGame();
    const archer = only(game, 'archer');
    archer.equipped = ['longShot', null, null, null];
    const first = dummy(game, archer.x + 200, { stunFor: 1e9 });
    const second = { ...first, id: game.nextId++, x: first.x + 40 };
    game.monsters.push(second);
    while (!game.shots.length) step(game, DT);
    takeEvents(game);
    game.monsters = neighbour ? [second] : [];
    game.spawnIn = 1e9;
    archer.attackIn = archer.castIn = 1e9;
    run(game, 1);
    assert.equal(game.shots.length, 0);
    assert.equal(second.hp < second.maxHp, neighbour);
    assert.equal(takeEvents(game).some((e) => e.type === 'impact'), neighbour);
  }
});

test('a close-up hero who gets up again takes the place in front, and the others go on hitting', () => {
  const game = newGame();
  changeLineup(game, ['fighter', 'rogue', 'mage', 'archer']);
  const [fighter, rogue] = game.heroes;
  const calm = () => { for (const m of game.monsters) Object.assign(m, { hp: 1e6, maxHp: 1e6 }); for (const h of game.heroes) if (!h.fallen) h.hp = maxHp(h); };
  run(game, 15, calm);
  Object.assign(fighter, { fallen: true, hp: 0, reviveIn: 8 });
  run(game, 8, calm);
  assert.ok(rogue.x > fighter.x || fighter.returning);
  takeEvents(game);
  run(game, 8, calm);
  assert.ok(!fighter.fallen && fighter.x > rogue.x + 30, `fighter ${fighter.x}, rogue ${rogue.x}`);
  const hits = takeEvents(game).filter((e) => e.type === 'attack').map((e) => e.hero);
  assert.ok(hits.includes('fighter') && hits.includes('rogue'));
});
