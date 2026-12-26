// The fight of a siege: groups, ways, towers, skills, the end, and that the same commands always give the same result.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLASSES } from '../src/data/classes.js';
import { BUILDINGS, LAND, WALLS } from '../src/data/kingdom.js';
import { CAMPS, HALL_POWER, HERO_SKILLS, RAID_ITEMS, SIEGE, SIEGE_SKILLS, SHOOTS, WARRIORS } from '../src/data/siege.js';
import { SKILLS } from '../src/data/skills.js';
import { isBlocked } from '../src/rules/siege-path.js';
import { siegeSkill, siegeSkillsFor, siegeSkillsOf } from '../src/rules/siege-skills.js';
import { deploy, groupSize, leave, mayDeploy, newSiege, replay, setAuto, stepSiege, takeSiegeEvents, useItem, useSkill, useUltimate } from '../src/rules/siege.js';
import { seeded } from './simulate.js';
import { EIGHT, SIDES, SQUADS, spotAt, squadOf, typical } from './siege-measure.js';

const [first, , ring] = CAMPS;
const hut = { kind: 'store', x: 11, y: 11, level: 1 };
const small = (more = {}) => ({ id: 'test', level: 7, buildings: [hut], walls: [], army: {}, reward: {}, ...more });
const start = ({ camp = small(), squad = [], level = 20, skills = null, army = { militia: 20, slinger: 10, level: 1 }, items = [], seed = 1 } = {}) =>
  newSiege({ camp, heroes: squadOf(squad, level, 11).map((hero) => ({ ...hero, skills })), army, items, seed });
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
    assert.ok(camp.walls.length <= WALLS.first + WALLS.each * (camp.buildings.find(({ kind }) => kind === 'hall').level - 1));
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
  assert.deepEqual(siege.waiting, { militia: 2, slinger: 1, shieldbearer: 0, wallbreaker: 0, heroes: 2 });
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
  assert.deepEqual(siegeSkillsOf({ cls: 'archer', level: 40, equipped: ['moonArrow', 'whistlingArrow', 'longShot', null] }), ['moonArrow', 'longShot'], 'those on the bar');
  const few = siegeSkillsOf({ cls: 'archer', level: 40, equipped: ['whistlingArrow', 'moonArrow', null, null] });
  assert.ok(few[0] === 'moonArrow' && few.length > 2 && new Set(few).size === few.length, 'too few on the bar: the other learned ones too');
});

for (const [id, { cls, cd }] of Object.entries(SKILLS)) {
  const skill = siegeSkill(id); // those that hit nothing themselves are in chanter.test.js
  if (skill && !['tune', 'encore', 'bell', 'voice'].includes(skill.kind)) test(`${id} does what its kind says`, () => {
    const siege = start({ squad: [cls], level: 40, skills: [id], camp: small({ buildings: [{ ...hut, kind: 'hall', level: 5 }] }) });
    setAuto(siege, false);
    deploy(siege, 'heroes', 5, 12);
    const hero = siege.units.find((unit) => unit.cls);
    assert.deepEqual({ ...hero.skills[0], all: cd }, { id, left: 0, all: cd });
    assert.ok(hero.skills[0].all <= cd && hero.skills[0].all > cd * 0.7, 'the lines of the gear can make it ready sooner');
    assert.notEqual(hero.skills[1]?.id, id);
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
    else if (skill.kind === 'guard') assert.ok(guarded >= skill.amount && guarded < skill.amount * 1.5, 'more with healing lines');
    else if (skill.kind === 'helpers') assert.equal(siege.units.length, units + skill.count);
    else assert.ok(siege.buildings[0].hp < hp);
    assert.ok(Math.abs(hero.skills[0].left - (hero.skills[0].all - 1)) < 1e-6);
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

test('two skills: which ones come along, and on Auto never both at once', () => {
  const all = siegeSkillsOf({ cls: 'rogue', level: 40 }), hero = { cls: 'rogue', level: 40 };
  assert.deepEqual(siegeSkillsFor(hero), all.slice(0, 2));
  assert.deepEqual(siegeSkillsFor(hero, [all[2]]), [all[2], all[0]], 'the empty place is filled');
  assert.deepEqual(siegeSkillsFor(hero, [all[3], all[3], 'nothing', all[1], all[0]]), [all[3], all[1]]);
  assert.equal(siegeSkillsFor({ cls: 'rogue', level: 1 }, 'x').length, 1);
  const siege = start({ squad: ['monk'], level: 40, camp: small({ buildings: [{ ...hut, kind: 'hall', level: 5 }] }) });
  deploy(siege, 'heroes', 5, 12);
  const times = [];
  while (siege.time < 25) { run(siege, 0.05); for (const e of takeSiegeEvents(siege)) if (e.type === 'skill') times.push([siege.time, e.id]); }
  assert.equal(new Set(times.map(([, id]) => id)).size, 2, 'both are used');
  times.slice(1).forEach(([time], i) => assert.ok(time - times[i][0] >= HERO_SKILLS.pause - 1e-6));
});

// ---------- the same every time ----------

// Every camp, with all four kinds and both items.
const everyKind = { militia: 2, slinger: 2, shieldbearer: 1, wallbreaker: 2 };
// Any commands at any moment, also impossible ones. watch(siege) after every step.
function playWild(camp, seed, watch = () => {}) {
  const luck = seeded(seed);
  const squad = Object.keys(CLASSES).sort(() => luck() - 0.5).slice(0, 4);
  const wish = typical(camp, squad, { groups: everyKind });
  const heroes = wish.heroes.map((hero) => ({ ...hero, skills: siegeSkillsOf(hero).sort(() => luck() - 0.5).slice(0, 2) }));
  const setup = { camp, heroes, army: wish.army, items: Object.keys(RAID_ITEMS), seed };
  let siege = newSiege(setup);
  const what = Object.keys(siege.waiting);
  const any = (list) => list[Math.floor(luck() * list.length)];
  while (!siege.over) {
    if (luck() < 0.1) deploy(siege, any(what), luck() * 24, luck() * 24);
    if (luck() < 0.08) useSkill(siege, any(squad), any([0, 1, 2]));
    if (luck() < 0.05) useUltimate(siege, any(squad));
    if (luck() < 0.02) useItem(siege, any(['lantern', 'horn', 'toString']), luck() * 26 - 1, luck() * 26 - 1);
    if (luck() < 0.01) setAuto(siege, luck() < 0.5);
    if (luck() < 0.01) siege = JSON.parse(JSON.stringify(siege));
    if (luck() < 0.00005) leave(siege);
    stepSiege(siege, luck() * 0.12);
    watch(siege);
  }
  return { siege, setup };
}

test('any commands: no odd numbers, nobody inside a building or a wall, and it always ends', () => {
  for (const camp of CAMPS) for (let seed = 1; seed <= 10; seed++) {
    let log = 0;
    const { siege } = playWild(camp, seed, (now) => {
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
  for (const camp of CAMPS) for (let seed = 30; seed <= 35; seed++) {
    const { siege, setup } = playWild(camp, seed);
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
  const setup = { camp: first, heroes: [], army: { militia: 20, slinger: 10, level: 1 }, seed: 1 };
  for (const log of [null, 'x', [null, 5, {}, { tick: 'a' }, { tick: 1e9, do: 'leave' }, { tick: 3, do: 'deploy', what: 'militia', x: 1, y: 1 }]]) assert.equal(replay({ ...setup, log }).units.length, 0);
  const siege = replay({ ...setup, log: [{ tick: 0, do: 'deploy', what: '__proto__', x: 1, y: 1 }, { tick: 0, do: 'deploy', what: 'militia', x: 1, y: 1 }, { tick: 0, do: 'deploy', what: 'militia', x: 12, y: 12 }, { tick: 9, do: 'skill', cls: 'nobody' }, { tick: 5, do: 'leave' }] });
  assert.equal(siege.log.length, 1);
  assert.ok(siege.over);
  const hero = { ...setup, heroes: squadOf(['monk'], 40, 11), log: [{ tick: 0, do: 'deploy', what: 'heroes', x: 1, y: 1 }, ...['length', '0', -1, 7, null, { toString: 1 }].map((n) => ({ tick: 160, do: 'skill', cls: 'monk', n }))] };
  assert.equal(replay(hero).log.length, 1);
  const odd = [['heroes'], ['militia'], { toString: 1, valueOf: 1 }, 5, null].flatMap((what) => [{ tick: 0, do: 'deploy', what, x: 1, y: 1 }, { tick: 5, do: 'item', item: what, x: 1, y: 1 }]);
  const one = { tick: 0, do: 'deploy', what: 'militia', x: 1, y: 1 };
  assert.equal(replay({ ...setup, items: ['lantern'], log: [one, ...odd] }).log.length, 1);
});

// ---------- balance and speed ----------

test('a step is quick, also with the biggest army of 74 fighters and a whole ring of walls', () => {
  const siege = start({ camp: ring, squad: ['berserker', 'monk', 'mage', 'hunter'], army: { militia: 56, slinger: 14, level: 5, barracks: 5 } });
  for (const [what, x, y] of [['heroes', 12, 1], ...Array(8).fill(['militia', 1, 12]), ['slinger', 12, 22.5], ['slinger', 22.5, 12]]) assert.ok(deploy(siege, what, x, y));
  const began = performance.now();
  runOut(siege);
  assert.ok((performance.now() - began) / siege.tick < 1, `${(performance.now() - began) / siege.tick} ms`);
});

// ---------- all four kinds and the items ----------

const only = (kind, groups, more = {}) => ({ [kind]: groups * groupSize(kind), level: 3, ...more });
const tower = { kind: 'watchtower', x: 16, y: 11, level: 1 };
const line = (x) => Array.from({ length: LAND }, (_, y) => [x, y]);

test('a group has the size of its kind, and the Barracks and the Training Yard make it better', () => {
  for (const kind of Object.keys(WARRIORS)) {
    const siege = start({ army: only(kind, 2) });
    assert.equal(siege.waiting[kind], 2);
    assert.ok(deploy(siege, kind, 3, 12));
    assert.equal(siege.units.length, WARRIORS[kind].group);
    assert.equal(siege.units[0].maxHp, WARRIORS[kind].hp * HALL_POWER[2]);
    const better = start({ army: { [kind]: groupSize(kind, 5), level: 3, barracks: 5, yard: 5 } });
    deploy(better, kind, 3, 12);
    assert.equal(better.units.length, WARRIORS[kind].group + (WARRIORS[kind].grows ? 2 : 0));
    assert.ok(Math.abs(better.units[0].atk / siege.units[0].atk - 1.6) < 1e-9);
  }
});

test('shieldbearers go for the tower first, and towers shoot at them before the others', () => {
  const siege = start({ camp: small({ buildings: [hut, tower] }), army: { militia: 5, shieldbearer: 2, level: 5 } });
  deploy(siege, 'shieldbearer', 6, 12);
  deploy(siege, 'militia', 13.5, 7);
  run(siege, 0.1);
  assert.deepEqual([siege.units[0].target, siege.units[2].target], ['b1', 'b0']);
  const shots = [];
  while (!siege.buildings[1].fallen && !siege.over) { stepSiege(siege, 0.05); shots.push(...takeSiegeEvents(siege).filter((e) => e.type === 'shot' && e.by === 'watchtower').map((e) => siege.units.find((u) => u.id === e.to).kind)); }
  assert.equal(shots[0], 'militia', 'nobody else is close enough yet');
  const change = shots.indexOf('shieldbearer');
  assert.ok(change > 0 && shots.slice(change, change + 3).every((kind) => kind === 'shieldbearer'), shots.join());
});

test('a wallbreaker opens the wall in the way with one blow and is gone', () => {
  const siege = start({ camp: small({ walls: line(8) }), army: only('wallbreaker', 1) });
  deploy(siege, 'wallbreaker', 3, 12);
  const events = [];
  for (let i = 0; i < 200 && !siege.over; i++) { stepSiege(siege, 0.05); events.push(...takeSiegeEvents(siege)); }
  const blows = events.filter((e) => e.type === 'wallbreak');
  assert.equal(blows.length, 3);
  for (const { x, y, by } of blows) assert.ok(Number.isFinite(x) && Number.isFinite(y) && siege.units.find((unit) => unit.id === by).down);
  assert.ok(siege.walls.filter((one) => one.fallen).length >= 1);
  assert.equal(events.filter((e) => e.type === 'fall' && e.leaves).length, 3);
  assert.equal(siege.over.why, 'nobody');
  assert.ok(events.find((e) => e.type === 'crumble').id.startsWith('w'));
});

test('a wallbreaker makes a gap even if the way around is short, and without a wall it goes for the closest building', () => {
  const around = start({ camp: small({ walls: Array.from({ length: 5 }, (_, i) => [8, 10 + i]) }), army: only('wallbreaker', 1) });
  deploy(around, 'wallbreaker', 3, 12);
  runOut(around);
  assert.ok(around.walls.some((one) => one.fallen));
  const open = start({ camp: small({ buildings: [hut, tower] }), army: only('wallbreaker', 1) });
  deploy(open, 'wallbreaker', 3, 12);
  runOut(open);
  assert.ok(open.buildings[0].hp < open.buildings[0].maxHp);
  assert.equal(open.buildings[1].hp, open.buildings[1].maxHp);
});

test('items: once each, only when somebody is there, on any place of the land', () => {
  const siege = start({ items: ['lantern'] });
  assert.deepEqual(siege.items, { lantern: 1, horn: 0 });
  assert.equal(useItem(siege, 'lantern', 12, 12), false, 'the fight has not begun');
  deploy(siege, 'militia', 3, 12);
  for (const [item, x, y] of [['horn', 5, 5], ['toString', 5, 5], [undefined, 5, 5], ['lantern', -1, 5], ['lantern', 5, 25], ['lantern', NaN, 5], ['lantern', '5', 5]]) assert.equal(useItem(siege, item, x, y), false);
  takeSiegeEvents(siege);
  assert.ok(useItem(siege, 'lantern', 12, 12), 'also on a building');
  const { radius, time } = RAID_ITEMS.lantern;
  assert.deepEqual(takeSiegeEvents(siege), [{ type: 'item', item: 'lantern', x: 12, y: 12, radius }]);
  assert.deepEqual([siege.zones.length, siege.zones[0].left, siege.zones[0].all], [1, time, time]);
  assert.equal(useItem(siege, 'lantern', 12, 12), false);
  assert.deepEqual(siege.log.at(-1), { tick: 0, do: 'item', item: 'lantern', x: 12, y: 12 });
  run(siege, time - 0.1);
  assert.equal(siege.zones.length, 1);
  run(siege, 0.2);
  assert.equal(siege.zones.length, 0);
  leave(siege);
  assert.equal(useItem(siege, 'lantern', 12, 12), false);
});

test('the lantern heals who stands in its light and nobody else, and never too much', () => {
  const siege = start({ army: { militia: 10, level: 1 }, items: ['lantern'] });
  deploy(siege, 'militia', 3, 3);
  deploy(siege, 'militia', 3, 21);
  for (const unit of siege.units) Object.assign(unit, { hp: 10, speed: 0 });
  siege.units[0].hp = siege.units[0].maxHp - 1;
  useItem(siege, 'lantern', 3, 3);
  takeSiegeEvents(siege);
  run(siege, 0.05);
  const heals = takeSiegeEvents(siege).filter((e) => e.type === 'zoneheal');
  assert.deepEqual(heals.map((e) => e.at), siege.units.slice(0, 5).map((unit) => unit.id));
  run(siege, 9);
  const { time, every, heal } = RAID_ITEMS.lantern;
  const [full, healed, other] = [siege.units[0], siege.units[1], siege.units[5]];
  assert.equal(full.hp, full.maxHp);
  assert.ok(Math.abs(healed.hp - 10 - (time / every) * heal * healed.maxHp) < 1e-6);
  assert.equal(other.hp, 10);
});

test('the horn makes everybody near it walk and hit faster', () => {
  const result = (horn) => {
    const siege = start({ army: { militia: 1, level: 1 }, items: ['horn'], camp: small({ buildings: [{ ...hut, kind: 'hall', level: 5 }] }) });
    deploy(siege, 'militia', 3, 12);
    if (horn) useItem(siege, 'horn', 5, 12);
    run(siege, 1);
    const walked = siege.units[0].x - 3;
    Object.assign(siege.units[0], { x: 10.5, y: 12, cd: 0 });
    siege.zones.forEach((zone) => { zone.x = 10; });
    run(siege, 6);
    return [walked, siege.buildings[0].maxHp - siege.buildings[0].hp];
  };
  const [slow, fast] = [result(false), result(true)];
  assert.ok(Math.abs(fast[0] / slow[0] - 1 - RAID_ITEMS.horn.faster) < 0.05, `${fast[0]} ${slow[0]}`);
  assert.ok(fast[1] > slow[1] * 1.2);
});

test('nobody gets stuck: every kind alone, from every side of every camp, always walks, fights or is gone', () => {
  for (const camp of CAMPS) for (const kind of Object.keys(WARRIORS)) for (const side of EIGHT) {
    const siege = newSiege({ camp, heroes: [], army: { [kind]: groupSize(kind), level: 5, yard: 5 }, seed: 1 });
    for (const one of siege.buildings) if (SHOOTS[one.kind]) one.still = 1e6; // nobody shoots
    deploy(siege, kind, ...spotAt(siege, side));
    let [last, quiet] = ['', 0];
    while (!siege.over) {
      stepSiege(siege, 1);
      const now = JSON.stringify([siege.units.map((unit) => [Math.round(unit.x), Math.round(unit.y), unit.down]), siege.buildings.map((one) => one.hp), siege.walls.map((one) => one.hp)]);
      quiet = now === last ? quiet + 1 : 0;
      last = now;
      assert.ok(quiet < 5, `${camp.id}: ${kind} from ${side} stands still at ${siege.time}`);
    }
  }
});
