// The fight of a siege: groups, ways, towers, skills, the end, and that the same commands always give the same result.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLASSES } from '../src/data/classes.js';
import { BUILDINGS, LAND, WALLS } from '../src/data/kingdom.js';
import { CAMPS, SIEGE, SIEGE_SKILLS } from '../src/data/siege.js';
import { SKILLS } from '../src/data/skills.js';
import { isBlocked } from '../src/rules/siege-path.js';
import { siegeSkill, siegeSkillsOf } from '../src/rules/siege-skills.js';
import { deploy, leave, mayDeploy, newSiege, replay, setAuto, stepSiege, takeSiegeEvents, useSkill, useUltimate } from '../src/rules/siege.js';
import { seeded } from './simulate.js';
import { SIDES, SQUADS, TYPICAL, careless, good, play, spotAt, squadOf } from './siege-measure.js';

const [first, half, ring] = CAMPS;
const hut = { kind: 'store', x: 11, y: 11, level: 1 };
const small = (more = {}) => ({ id: 'test', level: 7, buildings: [hut], walls: [], army: {}, reward: {}, ...more });
const start = ({ camp = small(), squad = [], level = 20, skill = null, army = { militia: 20, slinger: 10, level: 1 }, seed = 1 } = {}) =>
  newSiege({ camp, heroes: squadOf(squad, level, 11).map((hero) => ({ ...hero, skill })), army, seed });
const run = (siege, seconds) => { for (let i = 0; i < seconds * 20 && !siege.over; i++) stepSiege(siege, SIEGE.step); };
const runOut = (siege) => { while (!siege.over) stepSiege(siege, 0.1); return siege; };
const same = (a, b) => assert.equal(JSON.stringify({ ...a, events: [] }), JSON.stringify({ ...b, events: [] }));

test('every camp fits on the land, has one hall, and its groups can only go down outside of the walls', () => {
  for (const camp of CAMPS) {
    const taken = new Set();
    const take = (x, y) => {
      assert.ok(x >= 0 && y >= 0 && x < LAND && y < LAND && !taken.has(`${x},${y}`), `${camp.id}: ${x},${y}`);
      taken.add(`${x},${y}`);
    };
    for (const { kind, x, y } of camp.buildings) {
      const { size } = BUILDINGS.find((one) => one.id === kind);
      for (let i = 0; i < size * size; i++) take(x + (i % size), y + Math.floor(i / size));
    }
    for (const [x, y] of camp.walls) take(x, y);
    assert.equal(camp.buildings.filter(({ kind }) => kind === 'hall').length, 1);
    assert.ok(camp.walls.length <= WALLS.first);
    // From the edge over free land to every place where a group may go down.
    const seen = new Set(['0,0']);
    const list = [[0, 0]];
    for (const [x, y] of list) for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (a < 0 || b < 0 || a >= LAND || b >= LAND || taken.has(`${a},${b}`) || seen.has(`${a},${b}`)) continue;
      seen.add(`${a},${b}`);
      list.push([a, b]);
    }
    const siege = start({ camp });
    for (let x = 0; x < LAND; x++) for (let y = 0; y < LAND; y++) if (mayDeploy(siege, x + 0.5, y + 0.5)) assert.ok(seen.has(`${x},${y}`), `${camp.id}: ${x},${y} is inside`);
    for (const side of SIDES) assert.ok(mayDeploy(siege, ...spotAt(siege, side)), 'there is a place on every side');
  }
});

test('groups: five warriors for each tap, all heroes at once, and only on free land', () => {
  const siege = start({ squad: ['fighter', 'mage'], army: { militia: 7, slinger: 5, level: 1 } });
  assert.deepEqual(siege.waiting, { militia: 2, slinger: 1, heroes: 2 });
  for (const [x, y] of [[12, 12], [9.5, 12], [-1, 3], [3, 25], [NaN, 3], ['3', 3]]) assert.equal(deploy(siege, 'militia', x, y), false);
  assert.equal(deploy(siege, 'dragon', 2, 2), false);
  assert.equal(deploy(siege, 'constructor', 2, 2), false);
  stepSiege(siege, 5);
  assert.deepEqual([siege.tick, siege.left], [0, SIEGE.time], 'time waits for the first group');
  assert.ok(deploy(siege, 'militia', 0, 0) && deploy(siege, 'militia', 24, 24));
  assert.equal(siege.units.length, 7);
  assert.equal(deploy(siege, 'militia', 2, 2), false, 'nobody is left');
  assert.ok(deploy(siege, 'heroes', 2, 12));
  assert.deepEqual(siege.units.slice(7).map((unit) => unit.cls), ['fighter', 'mage']);
  assert.ok(siege.units.every(({ x, y }) => x >= 0 && y >= 0 && x < LAND && y < LAND));
  assert.equal(siege.log.length, 3);
});

test('heroes can go in one by one, each at a place of their own, and all at once in a wide row', () => {
  const squad = ['fighter', 'rogue', 'mage', 'hunter'];
  const siege = start({ squad });
  assert.ok(deploy(siege, 'mage', 2, 2));
  assert.deepEqual([siege.waiting.heroes, siege.units.length, siege.units[0].x, siege.units[0].y], [3, 1, 2, 2]);
  assert.equal(deploy(siege, 'mage', 2, 2), false, 'only once');
  assert.equal(deploy(siege, 'witch', 2, 2), false, 'not in this squad');
  assert.equal(deploy(siege, 'rogue', 12, 12), false, 'not into the camp');
  assert.ok(deploy(siege, 'heroes', 2, 12));
  assert.equal(siege.waiting.heroes, 0);
  const row = siege.units.filter((unit) => unit.cls);
  assert.deepEqual(row.map((unit) => unit.cls).sort(), [...squad].sort());
  for (const a of row) for (const b of row) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 1.8, `${a.cls} and ${b.cls}`);
  assert.equal(deploy(siege, 'heroes', 2, 12), false);
  stepSiege(siege, 3);
  assert.deepEqual(replay({ camp: small(), heroes: siege.squad, army: siege.army, seed: 1, log: siege.log }).log.slice(0, 2), siege.log.slice(0, 2));
});

test('a stronger Lantern Hall makes stronger warriors', () => {
  const hp = (level) => { const siege = start({ army: { militia: 5, slinger: 0, level } }); deploy(siege, 'militia', 2, 2); return siege.units[0].maxHp; };
  for (let level = 2; level <= 5; level++) assert.ok(hp(level) > hp(level - 1));
});

test('everybody walks around a short wall and breaks through a long one', () => {
  const wall = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => [8, from + i]);
  const fallen = (walls) => {
    const siege = start({ camp: small({ walls }), army: { militia: 5, slinger: 0, level: 3 } });
    deploy(siege, 'militia', 3, 12);
    return runOut(siege);
  };
  const around = fallen(wall(11, 13));
  assert.deepEqual([around.over.why, around.walls.filter((one) => one.fallen).length], ['all', 0]);
  const through = fallen(wall(0, 23));
  assert.equal(through.over.why, 'all');
  assert.ok(through.walls.some((one) => one.fallen));
});

test('slingers and heroes with a bow stand back, close-up fighters go to the wall of the building', () => {
  const siege = start({ squad: ['fighter', 'archer'], camp: small({ buildings: [{ ...hut, kind: 'hall', level: 5 }] }) });
  deploy(siege, 'heroes', 3, 12);
  deploy(siege, 'slinger', 3, 9);
  deploy(siege, 'militia', 3, 15);
  run(siege, 12);
  const far = (unit) => Math.max(11 - unit.x, unit.x - 14, 11 - unit.y, unit.y - 14);
  for (const unit of siege.units) {
    assert.equal(unit.act, 'attack');
    if (unit.kind === 'slinger' || unit.cls === 'archer') assert.ok(far(unit) > 1.5);
    else assert.ok(far(unit) <= SIEGE.reach);
  }
});

test('militia goes for the closest building, heroes rather for a tower', () => {
  const siege = start({ squad: ['fighter'], camp: small({ buildings: [hut, { kind: 'watchtower', x: 11, y: 15, level: 1 }] }) });
  deploy(siege, 'militia', 5, 11.5);
  deploy(siege, 'heroes', 5, 11.5);
  run(siege, 0.1);
  assert.deepEqual([siege.units.find((unit) => unit.kind).target, siege.units.find((unit) => unit.cls).target], ['b0', 'b1']);
});

test('a tower hits one attacker, the cannon a whole group, and a dazed tower none', () => {
  const hurtBy = (kind, still = 0) => {
    const siege = start({ camp: small({ buildings: [{ kind, x: 11, y: 11, level: 1 }] }), army: { militia: 5, slinger: 0, level: 5 } });
    deploy(siege, 'militia', 7, 12);
    siege.buildings[0].still = still;
    run(siege, 0.65);
    return siege.units.filter((unit) => unit.hp < unit.maxHp).length;
  };
  assert.equal(hurtBy('watchtower'), 1);
  assert.ok(hurtBy('cannon') >= 3);
  assert.equal(hurtBy('watchtower', 2), 0);
});

test('buildings crack twice and crumble, and there is a lantern for half, for the hall and for everything', () => {
  const siege = start({ camp: small({ buildings: [{ kind: 'hall', x: 11, y: 11, level: 1 }, { ...hut, x: 5 }, { ...hut, x: 5, y: 5 }] }) });
  deploy(siege, 'militia', 2, 8);
  deploy(siege, 'militia', 2, 8);
  const events = [];
  while (!siege.over) { stepSiege(siege, 0.05); events.push(...takeSiegeEvents(siege)); }
  for (const { id } of siege.buildings) assert.deepEqual(events.filter((e) => e.id === id && ['crack', 'crumble'].includes(e.type)).map((e) => e.type), ['crack', 'crack', 'crumble']);
  assert.deepEqual(events.filter((e) => e.type === 'lantern').map((e) => e.n), [1, 2, 3]);
  assert.deepEqual(siege.over, { why: 'all', lanterns: 3, share: 1 });
  assert.equal(events.at(-1).type, 'over');
});

test('it ends when nobody is left, when the time is over, or when the player leaves', () => {
  const alone = start({ camp: ring, army: { militia: 5, slinger: 0, level: 1 } });
  deploy(alone, 'militia', 12, 1);
  assert.equal(runOut(alone).over.why, 'nobody');
  const waits = start({ camp: ring, army: { militia: 10, slinger: 0, level: 1 } });
  deploy(waits, 'militia', 12, 1);
  assert.deepEqual([runOut(waits).over.why, waits.tick], ['time', SIEGE.time / SIEGE.step], 'one group is still waiting');
  const gone = start();
  assert.ok(leave(gone));
  assert.equal(gone.over.why, 'left');
  assert.ok(!leave(gone) && !deploy(gone, 'militia', 2, 2) && !setAuto(gone, false));
});

test('every skill has a siege version or a reason why not, and every class has one from level 1', () => {
  assert.deepEqual(Object.keys(SIEGE_SKILLS).sort(), Object.keys(SKILLS).sort());
  for (const [id, { later, why }] of Object.entries(SIEGE_SKILLS)) assert.equal(!!later, !!why, id);
  for (const cls of Object.keys(CLASSES)) assert.ok(siegeSkillsOf({ cls, level: 1 }).length, cls);
  assert.deepEqual(siegeSkillsOf({ cls: 'archer', level: 40, equipped: ['whistlingArrow', 'moonArrow', null, null] }), ['moonArrow']);
});

for (const [id, { cls, cd }] of Object.entries(SKILLS)) {
  const skill = siegeSkill(id);
  if (skill) test(`${id} does what its kind says`, () => {
    const siege = start({ squad: [cls], level: 40, skill: id, camp: small({ buildings: [{ ...hut, kind: 'hall', level: 5 }] }) });
    setAuto(siege, false);
    deploy(siege, 'heroes', 5, 12);
    const hero = siege.units.find((unit) => unit.cls);
    assert.deepEqual(hero.skill, { id, left: 0, all: cd });
    if (!['heal', 'guard'].includes(skill.kind)) assert.equal(useSkill(siege, cls), false, 'nothing is in reach yet');
    run(siege, 8);
    if (skill.kind === 'heal') assert.equal(useSkill(siege, cls), false, 'nobody is hurt');
    hero.hp = hero.maxHp / 2;
    const [hp, units] = [siege.buildings[0].hp, siege.units.length];
    hero.cd = 1e6; // so only the skill hits
    for (const unit of siege.units) if (unit.owner) unit.cd = 1e6;
    siege.due = [];
    assert.ok(useSkill(siege, cls));
    assert.equal(useSkill(siege, cls), false, 'it cools down');
    const guarded = hero.guard?.amount;
    run(siege, 1);
    if (skill.kind === 'heal') assert.ok(hero.hp > hero.maxHp / 2);
    else if (skill.kind === 'guard') assert.equal(guarded, skill.amount);
    else if (skill.kind === 'helpers') assert.equal(siege.units.length, units + skill.count);
    else assert.ok(siege.buildings[0].hp < hp);
    assert.ok(Math.abs(hero.skill.left - (cd - 1)) < 1e-6);
  });
}

for (const cls of Object.keys(CLASSES)) test(`the ultimate of the ${cls}: from level 15, when it is full, on buildings`, () => {
  const make = (level) => {
    const siege = start({ squad: [cls], level, camp: small({ buildings: [{ ...hut, kind: 'hall', level: 5 }, { ...hut, x: 11, y: 14 }] }) });
    setAuto(siege, false);
    deploy(siege, 'heroes', 5, 13);
    return siege;
  };
  assert.equal(make(14).units.find((unit) => unit.cls).ult.open, false);
  const siege = make(20);
  const hero = siege.units.find((unit) => unit.cls);
  hero.maxHp = hero.hp = 1e6;
  run(siege, 8);
  assert.equal(useUltimate(siege, cls), false, 'not full yet');
  hero.ult.charge = 1;
  takeSiegeEvents(siege);
  assert.ok(useUltimate(siege, cls));
  assert.equal(hero.ult.charge, 0);
  run(siege, 9);
  const events = takeSiegeEvents(siege);
  assert.equal(events.filter((e) => e.type === 'ultimate').length, 1);
  assert.equal(events.filter((e) => e.type === 'ulthit' && e.last).length, 1);
  assert.ok(siege.buildings[0].hp < siege.buildings[0].maxHp);
});

test('heroes attack with their real numbers', () => {
  const total = (level) => {
    const siege = start({ squad: ['fighter'], level, camp: small({ buildings: [{ ...hut, level: 5 }] }) });
    setAuto(siege, false);
    deploy(siege, 'heroes', 8, 12);
    run(siege, 1.5);
    return takeSiegeEvents(siege).find((e) => e.type === 'hit').amount;
  };
  assert.ok(total(20) > total(10));
});

// ---------- the same every time ----------

const plays = [[first, 7, 6, 1], [half, 12, 13, 2], [ring, 18, 21, 3]];
// Any commands at any moment, also impossible ones. watch(siege) after every step.
function playWild(camp, level, stage, hall, seed, watch = () => {}) {
  const luck = seeded(seed);
  const squad = Object.keys(CLASSES).sort(() => luck() - 0.5).slice(0, 4);
  const heroes = squadOf(squad, level, stage).map((hero) => ({ ...hero, skill: siegeSkillsOf(hero)[Math.floor(luck() * siegeSkillsOf(hero).length)] }));
  const setup = { camp, heroes, army: { ...camp.army, level: hall }, seed };
  let siege = newSiege(setup);
  const what = Object.keys(siege.waiting);
  const any = (list) => list[Math.floor(luck() * list.length)];
  while (!siege.over) {
    if (luck() < 0.1) deploy(siege, any(what), luck() * 24, luck() * 24);
    if (luck() < 0.05) useSkill(siege, any(squad));
    if (luck() < 0.05) useUltimate(siege, any(squad));
    if (luck() < 0.01) setAuto(siege, luck() < 0.5);
    if (luck() < 0.01) siege = JSON.parse(JSON.stringify(siege));
    if (luck() < 0.00005) leave(siege);
    stepSiege(siege, luck() * 0.12);
    watch(siege);
  }
  return { siege, setup };
}

test('any commands: no odd numbers, nobody inside a building or a wall, and it always ends', () => {
  for (const [camp, ...more] of plays) for (let seed = 1; seed <= 25; seed++) {
    let log = 0;
    const { siege } = playWild(camp, ...more, seed, (now) => {
      for (const unit of now.units) {
        assert.ok([unit.x, unit.y, unit.hp, unit.maxHp, unit.face, unit.cd].every(Number.isFinite), `${camp.id} ${seed}`);
        assert.ok(unit.hp <= unit.maxHp + 1e-6 && unit.hp >= 0);
        if (!unit.down) assert.ok(!isBlocked(now, unit.x, unit.y), `${camp.id} ${seed}: ${unit.id} stands in something`);
      }
      for (const one of [...now.buildings, ...now.walls]) assert.ok(Number.isFinite(one.hp) && one.hp >= 0 && one.fallen === (one.hp === 0));
      log = now.log.length;
    });
    assert.ok(siege.time <= SIEGE.time + 1e-6 && siege.share >= 0 && siege.share <= 1 && siege.over.lanterns === siege.lanterns);
    assert.equal(siege.log.length, log);
    assert.ok(!/null,"y"|NaN/.test(JSON.stringify(siege)));
  }
});

test('played again from its commands, the result is the same, also when it was copied in the middle', () => {
  for (const [camp, ...more] of plays) for (let seed = 30; seed <= 40; seed++) {
    const { siege, setup } = playWild(camp, ...more, seed);
    const again = replay(JSON.parse(JSON.stringify({ ...setup, log: siege.log })));
    same({ ...again, rest: 0 }, { ...siege, rest: 0 });
  }
});

test('the length of a frame changes nothing', () => {
  const by = (dt) => {
    const siege = start({ camp: first, squad: SQUADS[0], level: 7 });
    for (const what of ['militia', 'heroes', 'slinger', 'militia']) deploy(siege, what, 12, 1);
    while (!siege.over) stepSiege(siege, dt);
    return { ...siege, rest: 0 };
  };
  same(by(0.05), by(0.016));
  same(by(0.05), by(1.7));
});

test('a log from outside can be anything', () => {
  const setup = { camp: first, heroes: [], army: first.army, seed: 1 };
  for (const log of [null, 'x', [null, 5, {}, { tick: 'a' }, { tick: 1e9, do: 'leave' }, { tick: 3, do: 'deploy', what: 'militia', x: 1, y: 1 }]]) assert.equal(replay({ ...setup, log }).units.length, 0);
  const siege = replay({ ...setup, log: [{ tick: 0, do: 'deploy', what: '__proto__', x: 1, y: 1 }, { tick: 0, do: 'deploy', what: 'militia', x: 1, y: 1 }, { tick: 0, do: 'deploy', what: 'militia', x: 12, y: 12 }, { tick: 9, do: 'skill', cls: 'nobody' }, { tick: 5, do: 'leave' }] });
  assert.equal(siege.log.length, 1);
  assert.ok(siege.over);
});

// ---------- balance and speed ----------

test('at its level each camp is hard with a careless plan and good to win with a good one, and the side matters', () => {
  for (const camp of CAMPS) {
    const { stage, hall } = TYPICAL[camp.id];
    const all = (plan) => SQUADS.flatMap((squad) => SIDES.filter((_, i) => i % 2 === 0).map((side) => play({ camp, heroes: squadOf(squad, camp.level, stage), army: { ...camp.army, level: hall }, plan: plan(side) })));
    const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
    const lanterns = (list) => mean(list.map((one) => one.over.lanterns));
    const [bad, best] = [all(careless), all(good)];
    assert.ok(lanterns(bad) < 1.9, `${camp.id} careless: ${lanterns(bad)}`);
    assert.ok(lanterns(best) > 2.3, `${camp.id} good: ${lanterns(best)}`);
    const seconds = mean(best.map((one) => one.time));
    assert.ok(seconds > 60 && seconds < 150, `${camp.id}: ${seconds} s`);
    const bySide = SIDES.filter((_, i) => i % 2 === 0).map((_, i) => lanterns(bad.filter((_, n) => n % 8 === i)));
    assert.ok(Math.max(...bySide) - Math.min(...bySide) >= 1.5, `${camp.id}: ${bySide}`);
  }
});

test('a step is quick, also with 40 fighters and a whole ring of walls', () => {
  const siege = start({ camp: ring, squad: ['berserker', 'monk', 'mage', 'hunter'], army: { militia: 25, slinger: 10, level: 5 } });
  for (const [what, x, y] of [['heroes', 12, 1], ...Array(5).fill(['militia', 1, 12]), ['slinger', 12, 22.5], ['slinger', 22.5, 12]]) assert.ok(deploy(siege, what, x, y));
  const began = performance.now();
  runOut(siege);
  assert.ok((performance.now() - began) / siege.tick < 1, `${(performance.now() - began) / siege.tick} ms`);
});
