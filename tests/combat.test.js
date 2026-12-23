import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES } from '../src/data/classes.js';
import { MAX_STAGE } from '../src/data/monsters.js';
import {
  newGame, step, takeEvents, changeLineup, spawnFight, maxHp, progressOf, REVIVE_TIME, MAX_EVENTS, MAX_DT, WALK, RETURN_SPEED,
} from '../src/rules/combat.js';
import { simulate } from './simulate.js';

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
  game.monsters = [{ ...game.monsters[0], x, hp: 1e9, maxHp: 1e9, atk: 0, ...extra }];
  return game.monsters[0];
};
// Everybody else is out of the way, so one hero can be watched alone.
const only = (game, cls) => {
  for (const h of game.heroes) if (h.cls !== cls) Object.assign(h, { fallen: true, hp: 0, reviveIn: 1e9 });
  return hero(game, cls);
};
const LINEUPS = [
  ['fighter', 'mage', 'archer'], ['fighter', 'archer', 'mage'], ['mage', 'fighter', 'archer'],
  ['mage', 'archer', 'fighter'], ['archer', 'fighter', 'mage'], ['archer', 'mage', 'fighter'],
];

test('each class walks up to its own range, stops there and attacks', () => {
  assert.ok(CLASSES.fighter.range < CLASSES.mage.range && CLASSES.mage.range < CLASSES.archer.range);
  for (const cls of Object.keys(CLASSES)) {
    const game = newGame();
    const h = only(game, cls);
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

test('heroes and camera never go backwards, in every line-up', () => {
  for (const lineup of LINEUPS) {
    const game = newGame();
    changeLineup(game, lineup);
    game.stage = 4; // hard enough for falls
    let before = null;
    let revives = 0;
    run(game, 240, () => {
      const events = takeEvents(game).map((e) => (e.type === 'revive' ? `revive ${e.hero}` : e.type));
      if (before && !events.includes('restart')) {
        assert.ok(game.camera >= before.camera, 'camera');
        for (const h of game.heroes) {
          if (events.includes(`revive ${h.cls}`)) revives++;
          else assert.ok(h.x >= before[h.cls], `${h.cls} in ${lineup}`);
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

test('when all three are down at once the stage restarts with everyone alive', () => {
  const game = newGame();
  game.stage = 3;
  game.fight = 6;
  game.gold = 50;
  run(game, 1);
  const monster = dummy(game, 0);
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
    assert.ok(game.monsters[0].boss);
    game.monsters[0].hp = 0;
    step(game, DT);
    assert.equal(game.stage, expected);
    assert.equal(game.fight, 0);
  }
});

test('changing the line-up restarts the stage; bad line-ups are refused', () => {
  const game = newGame();
  game.stage = 2;
  game.fight = 5;
  run(game, 6);
  assert.equal(changeLineup(game, ['mage', 'mage', 'archer']), false);
  assert.equal(game.heroes[0].cls, 'fighter');
  assert.equal(changeLineup(game, ['archer', 'fighter', 'mage']), true);
  assert.deepEqual(game.heroes.map((h) => h.cls), ['archer', 'fighter', 'mage']);
  assert.equal(game.fight, 0);
  assert.equal(game.stage, 2);
  assert.ok(game.heroes[0].x > game.heroes[1].x && game.heroes[1].x > game.heroes[2].x);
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
    assert.ok(rows[0].lowestHp >= 30, `${lineup} stage 1 lowest HP ${rows[0].lowestHp}%`);
    const early = rows.slice(0, 5);
    assert.ok(early.some((r) => r.revives > 0), `${lineup} revives early`);
    assert.ok(rows.length >= 6, `${lineup} is not stuck`);
  }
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
