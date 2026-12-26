// The passives: the rules, learning them, and how they are shown.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakePage } from './fake-page.js';
import { CLASSES } from '../src/data/classes.js';
import { PASSIVES } from '../src/data/passives.js';
import { SKILLS } from '../src/data/skills.js';
import { enterStage, maxHp, newGame, progressOf, restartStage, spawnFight, step, takeEvents, tapSkill } from '../src/rules/combat.js';
import { expNeeded, heroStats } from '../src/rules/levels.js';
import { bleed, hasPassive, openWound, passivesOf } from '../src/rules/passives.js';
import { sanitise } from '../src/save.js';
import { createHeroPage, TABS } from '../src/ui/hero-page.js';
import { createHud } from '../src/ui/hud.js';

const { shieldWall, overflow, piercing, openWounds } = PASSIVES;
const DT = 1 / 60;
const ALWAYS = () => 0;
const NEVER = () => 0.99;
const NO_LUCK = () => assert.fail('no luck needed');
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);
const run = (game, seconds, each = () => {}) => {
  const seen = [];
  for (let t = 0; t < seconds - DT / 2; t += DT) { each(); step(game, DT); seen.push(...takeEvents(game)); }
  return seen;
};
const of = (events, type) => events.filter((e) => e.type === type);
// One hero, tough and harmless monsters, nobody else. at: how far away each monster is.
function alone(cls, { level = 60, equipped = [], random = NEVER, at = [40], friends = false } = {}) {
  const progress = sanitise({ cleared: 20, stage: 11, heroes: { rogue: { level }, berserker: { level } } });
  progress.lineup = [cls, ...['fighter', 'mage', 'archer', 'rogue'].filter((one) => one !== cls)].slice(0, 4);
  Object.assign(progress.heroes[cls], { level, equipped: [...equipped, null, null, null, null].slice(0, 4) });
  const game = newGame(progress, random);
  const [hero, ...others] = game.heroes;
  for (const h of others) Object.assign(h, friends ? { attackIn: 1e9, strongIn: 1e9, castIn: 1e9 } : { fallen: true, hp: 0, reviveIn: 1e9 });
  hero.strongIn = 1e9;
  spawnFight(game);
  game.waves = [];
  game.monsters = at.map((away, i) => ({ ...game.monsters[0], id: 500 + i, x: hero.x + away, hp: 1e9, maxHp: 1e9, atk: 0, stunFor: 1e9 }));
  takeEvents(game);
  return { game, hero, others, monsters: game.monsters };
}
// A monster that bites once, right now, for this much.
function bite(game, hero, atk) {
  Object.assign(game.monsters[0], { x: hero.x, atk, attackIn: 0, stunFor: 0 });
  step(game, DT);
  game.monsters[0].stunFor = 1e9;
  return takeEvents(game);
}
const quiet = (hero) => Object.assign(hero, { attackIn: 1e9, strongIn: 1e9 });

// ---------- learning ----------

test('every class has two passives, only the mage still has one. The first is there from the start for whoever joins late, or comes at level 10, and the second at level 14', () => {
  assert.deepEqual(passivesOf('rogue'), ['openWounds', 'shadowTwin']);
  for (const cls of Object.keys(CLASSES)) for (const id of passivesOf(cls)) {
    assert.equal(passivesOf(cls).length, cls === 'mage' ? 1 : 2);
    const { level } = PASSIVES[id];
    assert.equal(level, ['shadowTwin', 'redHarvest', 'bodyguard', 'steadyEye', 'flowingHands', 'badLuck', 'easyPrey', 'lastNote'].includes(id) ? 14 : ['berserker', 'witch', 'hunter', 'monk', 'chanter'].includes(cls) ? 1 : 10);
    assert.deepEqual([hasPassive({ cls, level: level - 1 }, id), hasPassive({ cls, level }, id)], [false, true]);
  }
  assert.equal(hasPassive({ cls: 'mage', level: 60 }, 'shieldWall'), false);
});

test('reaching level 10 tells it once, also with several levels at a time, and nothing about the bench', () => {
  const progress = sanitise({ cleared: 10, stage: 11, lineup: ['fighter', 'mage', 'archer', 'witch'], heroes: { rogue: { level: 9 }, witch: { level: 9 } } });
  for (const hero of Object.values(progress.heroes)) Object.assign(hero, { level: 9, exp: expNeeded(9) - 1 });
  Object.assign(progress.heroes.mage, { level: 7, exp: expNeeded(7) + expNeeded(8) + expNeeded(9) });
  Object.assign(progress.heroes.archer, { level: 10, exp: expNeeded(10) - 1 });
  progress.heroes.rogue.exp = expNeeded(9) - 1;
  const game = newGame(progress);
  spawnFight(game);
  game.monsters[0].hp = 0;
  step(game, DT);
  const events = takeEvents(game);
  assert.deepEqual([game.bench[0].cls, game.bench[0].level, game.heroes[2].level], ['rogue', 10, 11]);
  assert.deepEqual(of(events, 'passive'), [{ type: 'passive', hero: 'fighter', passive: 'shieldWall' }, { type: 'passive', hero: 'mage', passive: 'overflow' }]);
  assert.deepEqual(of(run(newGame(progressOf(game)), 0.1), 'passive'), [], 'not again after loading');
});

test('nothing new is saved', () => {
  const { game, hero, monsters } = alone('fighter');
  const before = progressOf(game);
  hero.shield = { amount: 5, left: 3 };
  monsters[0].wounds = [{ left: 2, perSecond: 3 }];
  assert.deepEqual(progressOf(game), before);

});

// ---------- Shield Wall ----------

test('Shield Wall: some hits land on the shield, do less damage and give HP back', () => {
  for (const [random, onShield] of [[ALWAYS, true], [NEVER, false]]) {
    const { game, hero } = alone('fighter', { random });
    quiet(hero);
    hero.hp = maxHp(hero) / 2;
    const start = hero.hp;
    const events = bite(game, hero, 100);
    const lost = onShield ? 100 * (1 - shieldWall.block) : 100;
    close(hero.hp, start - lost + (onShield ? (maxHp(hero) - start + lost) * shieldWall.heal : 0));
    assert.deepEqual(of(events, 'damage'), [{ type: 'damage', hero: 'fighter', amount: Math.round(lost), x: hero.x }]);
    assert.deepEqual(of(events, 'block'), onShield ? [{ type: 'block', hero: 'fighter', x: hero.x }] : []);
  }
});

test('Shield Wall heals more the more HP is missing', () => {
  const healed = (part) => {
    const { game, hero } = alone('fighter', { random: ALWAYS });
    quiet(hero);
    hero.hp = maxHp(hero) * part;
    bite(game, hero, 0);
    return (hero.hp - maxHp(hero) * part) / maxHp(hero);
  };
  assert.equal(healed(1), 0);
  close(healed(0.8), 0.2 * shieldWall.heal);
  close(healed(0.6), 0.4 * shieldWall.heal);
});

test('Shield Wall heals no more than its limit within any second, however many bite', () => {
  const { game, hero, monsters } = alone('fighter', { random: ALWAYS, at: Array(8).fill(10) });
  quiet(hero);
  const most = maxHp(hero) * shieldWall.healPerSecond;
  const log = [];
  for (let t = 0; t < 6; t += DT) {
    hero.hp = maxHp(hero) / 10;
    for (const m of monsters) Object.assign(m, { x: hero.x, stunFor: 0, attackIn: 0 });
    step(game, DT);
    log.push(hero.hp - maxHp(hero) / 10);
  }
  const seconds = log.slice(0, -58).map((_, i) => log.slice(i, i + 59).reduce((x, y) => x + y, 0));
  assert.ok(Math.max(...seconds) <= most + 1e-6 && Math.max(...seconds) > most * 0.99);
});

test('a hit on the shield never saves a hero who has no HP left', () => {
  const { game, hero } = alone('fighter', { random: ALWAYS });
  quiet(hero);
  hero.hp = 1;
  const events = bite(game, hero, 1000);
  assert.ok(hero.fallen && !of(events, 'heal').length && of(events, 'block').length === 1);
});

test('on guard every hit lands on the shield, without using up luck, on top of guard and shoes', () => {
  const { game, hero } = alone('fighter', { random: NO_LUCK });
  quiet(hero);
  hero.gear.shoes = { id: 900, type: 'shoes', tier: 8, rank: 'legendary' };
  Object.assign(hero, { guardFor: 4, guard: SKILLS.standFirm.amount });
  const events = bite(game, hero, 1000);
  assert.equal(of(events, 'block').length, 1);
  assert.equal(of(events, 'damage')[0].amount, Math.round(1000 * 0.6 * (1 - SKILLS.standFirm.amount) * (1 - shieldWall.block)));
});

test('nobody else blocks, and below level 10 no luck is used up', () => {
  for (const [cls, level] of [['fighter', 9], ['mage', 60], ['archer', 60], ['rogue', 60], ['berserker', 60]]) {
    const { game, hero } = alone(cls, { level, random: cls === 'rogue' ? () => 0.99 : NO_LUCK }); // the rogue needs luck to dodge
    quiet(hero);
    hero.guardFor = 0;
    const events = bite(game, hero, 1);
    assert.deepEqual([of(events, 'damage').length, of(events, 'block').length], [1, 0], cls);
  }
});

// ---------- Overflow ----------

test('Overflow: a part of every heal and everything above full HP becomes a shield, up to the limit', () => {
  const { game, hero } = alone('mage', { equipped: ['warmGlow'] });
  quiet(hero);
  const top = maxHp(hero);
  hero.hp = top * 0.6;
  let events = run(game, DT);
  const small = SKILLS.warmGlow.amount * overflow.gift * top;
  close(hero.hp, top * 0.8);
  close(hero.shield.amount, small);
  assert.deepEqual(of(events, 'shield'), [{ type: 'shield', hero: 'mage', amount: Math.round(small), x: hero.x }]);

  Object.assign(hero, { hp: top, cooldowns: {}, castIn: 0, shield: null });
  assert.equal(of(run(game, 1), 'skill').length, 0, 'by itself nothing goes off at full HP');
  tapSkill(game, 'mage', 'warmGlow');
  events = run(game, DT);
  assert.equal(of(events, 'skill').length, 1);
  assert.equal(of(events, 'heal').length, 0);
  close(hero.shield.amount, top * overflow.most);
});

test('Overflow works on everybody, but only for skills of the mage and from level 10', () => {
  const { game, hero, others } = alone('mage', { equipped: ['lanternCircle'], friends: true });
  quiet(hero);
  tapSkill(game, 'mage', 'lanternCircle');
  run(game, DT);
  for (const h of [hero, ...others]) close(h.shield.amount, maxHp(h) * overflow.most);
  const young = alone('mage', { equipped: ['warmGlow'], level: 9 });
  quiet(young.hero);
  young.hero.hp *= 0.5;
  run(young.game, 0.1);
  const wind = alone('fighter', { equipped: ['secondWind'] });
  quiet(wind.hero);
  wind.hero.hp *= 0.3;
  assert.equal(of(run(wind.game, 0.1), 'skill').length, 1);
  assert.deepEqual([young.hero.shield, wind.hero.shield], [null, null]);
});

test('the shield takes damage first, says how much, and fades after its time. New healing starts the time again', () => {
  const { game, hero } = alone('berserker');
  quiet(hero);
  const start = hero.hp;
  hero.shield = { amount: 30, left: overflow.time };
  let [hit] = of(bite(game, hero, 20), 'damage');
  assert.deepEqual([hit.amount, hit.held, hero.hp], [0, 20, start]);
  close(hero.shield.amount, 10);
  [hit] = of(bite(game, hero, 25), 'damage');
  assert.deepEqual([hit.amount, hit.held, hero.shield], [15, 10, null]);
  [hit] = of(bite(game, hero, 20), 'damage');
  assert.deepEqual([hit.amount, 'held' in hit], [20, false]);

  const mage = alone('mage', { equipped: ['warmGlow'] });
  quiet(mage.hero);
  const tap = () => { Object.assign(mage.hero, { cooldowns: {}, castIn: 0 }); tapSkill(mage.game, 'mage', 'warmGlow'); };
  tap();
  run(mage.game, overflow.time - 1);
  assert.ok(mage.hero.shield.left < 1.1);
  tap();
  run(mage.game, 2);
  assert.ok(mage.hero.shield, 'refreshed');
  run(mage.game, overflow.time);
  assert.equal(mage.hero.shield, null);
});

test('a fall, a restart, another stage and a cleared stage end the shield', () => {
  const lit = () => { const one = alone('fighter'); quiet(one.hero); one.hero.shield = { amount: 5, left: 5 }; return one; };
  const fall = lit();
  bite(fall.game, fall.hero, 1e6);
  assert.ok(fall.hero.fallen);
  const again = lit();
  restartStage(again.game);
  const other = lit();
  enterStage(other.game, 3);
  const won = lit();
  won.game.fight = 9;
  won.monsters[0].hp = 0;
  assert.equal(of(run(won.game, DT), 'stageclear').length, 1);
  for (const { hero } of [fall, again, other, won]) assert.equal(hero.shield, null);
});

// ---------- Piercing ----------

const shoot = (game, hero) => { hero.attackIn = 0; step(game, DT); hero.attackIn = 1e9; return [...takeEvents(game), ...run(game, 1.5)]; };

test('Piercing: an arrow flies on to the next monster behind, once, for a part of the damage', () => {
  const { game, hero } = alone('archer', { at: [100, 160, 200] });
  let flown = null;
  hero.attackIn = 0;
  step(game, DT);
  hero.attackIn = 1e9;
  const events = [...takeEvents(game), ...run(game, 1.5, () => { flown ??= game.shots.find((s) => s.pierced) ?? null; })];
  const { atk } = heroStats(hero);
  assert.deepEqual(of(events, 'damage').map((e) => [e.monster, e.amount]), [[500, Math.round(atk)], [501, Math.round(atk * piercing.share)]]);
  assert.deepEqual([flown.owner, flown.kind, flown.targetId], ['archer', 'arrow', 501]);
});

test('it also flies on from a monster that falls, but not too far, not backwards and not below level 10', () => {
  const hits = (options, change = () => {}) => {
    const { game, hero, monsters } = alone('archer', options);
    change(monsters, hero);
    return of(shoot(game, hero), 'damage').map((e) => e.monster);
  };
  assert.deepEqual(hits({ at: [100, 160] }, ([first]) => { first.hp = 1; }), [500, 501]);
  assert.deepEqual(hits({ at: [60, 60 + piercing.reach + 10] }), [500]);
  assert.deepEqual(hits({ at: [60, -80] }), [500]);
  assert.deepEqual(hits({ at: [100, 160], level: 9 }), [500]);
});

test('a pierced hit does not daze, rain does not fly on, and orbs of the mage do not either', () => {
  const cast = (cls, id, still = 0) => {
    const { game, hero, monsters } = alone(cls, { equipped: id ? [id] : [], at: [100, 230] });
    for (const m of monsters) m.stunFor = still;
    hero.attackIn = id ? 1e9 : 0;
    if (!id) { step(game, DT); hero.attackIn = 1e9; }
    let dazed = false;
    const events = run(game, 1.2, () => { dazed ||= monsters[1].stunFor > 0; });
    return { hits: [...new Set(of(events, 'damage').map((e) => e.monster))], dazed };
  };
  assert.deepEqual(cast('archer', 'pinningShot'), { hits: [500, 501], dazed: false });
  assert.deepEqual(cast('archer', 'arrowRain', 9).hits, [500], 'it goes on falling, so nobody may walk into it');
  assert.deepEqual(cast('mage', null), { hits: [500], dazed: false });
});

test('an arrow at a chest does not fly on', () => {
  const { game, hero } = alone('archer');
  game.monsters = [];
  game.chest.here = { id: 900, x: hero.x + 100, hits: 0, dropIn: 0 };
  assert.equal(of(shoot(game, hero), 'chesthit').length, 1);
  assert.equal(game.shots.length, 0);
});

// ---------- Open Wounds ----------

test('Open Wounds: a critical hit bleeds for its part of the damage, about once a second, and heals nobody', () => {
  const { game, hero, monsters: [monster] } = alone('rogue', { equipped: ['weakSpot'] });
  quiet(hero);
  const [hit] = of(run(game, DT), 'damage');
  hero.castIn = 1e9;
  hero.echoes = []; // without the shadow, which hits a moment later
  hero.hp = maxHp(hero) / 2;
  assert.equal(monster.wounds.length, 1);
  const before = monster.hp;
  const events = run(game, openWounds.time + 0.5);
  const ticks = of(events, 'damage');
  assert.ok(ticks.length >= openWounds.time && ticks.length <= openWounds.time + 1 && ticks.every((e) => e.bleed && e.monster === 500 && !e.crit), JSON.stringify(ticks));
  const exact = heroStats(hero).atk * SKILLS.weakSpot.power * 2;
  assert.equal(hit.amount, Math.round(exact));
  assert.ok(Math.abs(before - monster.hp - exact * openWounds.perSecond * openWounds.time) < 1e-3);
  assert.deepEqual([monster.wounds.length, of(events, 'heal').length], [0, 0]);
});

test('normal, strong and area hits open wounds when critical, and only then, and only from level 10', () => {
  const wounds = (options, change = () => {}) => {
    const { game, hero, monsters } = alone('rogue', { ...options, at: [30, 35] });
    change(hero);
    step(game, DT);
    return monsters.map((m) => m.wounds.length);
  };
  assert.deepEqual(wounds({ random: ALWAYS }), [1, 0]);
  assert.deepEqual(wounds({ random: ALWAYS }, (h) => { h.strongIn = 0; }), [2, 0]);
  assert.deepEqual(wounds({ random: ALWAYS, equipped: ['bladeSpin'] }, quiet), [1, 1]);
  assert.deepEqual(wounds({ random: NEVER }), [0, 0]);
  assert.deepEqual(wounds({ random: ALWAYS, level: 9 }), [0, 0]);
});

test('at most 5 wounds: a stronger one takes the place of the weakest, a weak one only starts the time again for all', () => {
  const { game, hero, monsters: [monster] } = alone('rogue', { equipped: ['weakSpot'] });
  quiet(hero);
  monster.wounds = [900, 800, 700, 600, 1].map((perSecond) => ({ left: 4, perSecond }));
  Object.assign(monster, { bled: 0, bleedIn: 1 });
  run(game, DT);
  assert.equal(monster.wounds.length, openWounds.wounds);
  assert.ok(!monster.wounds.some((w) => w.perSecond === 1));
  Object.assign(hero, { cooldowns: {}, castIn: 0 });
  monster.wounds = Array.from({ length: 5 }, () => ({ left: 4, perSecond: 1e5 }));
  run(game, DT);
  assert.ok(monster.wounds.every((w) => w.perSecond === 1e5 && w.left > openWounds.time - 0.1));
});

test('every new wound starts the time again for all, and without a new one they end together', () => {
  const monster = { wounds: [] };
  openWound(monster, 100);
  bleed(monster, openWounds.time - 1);
  openWound(monster, 50);
  assert.deepEqual(monster.wounds, [100, 50].map((damage) => ({ perSecond: damage * openWounds.perSecond, left: openWounds.time })));
  bleed(monster, openWounds.time - 1);
  assert.equal(monster.wounds.length, 2);
  bleed(monster, 1);
  assert.equal(monster.wounds.length, 0);
});

test('a monster that falls to bleeding gives everything and wins the fight, also when the rogue is down', () => {
  const { game, hero, monsters: [monster] } = alone('rogue', { friends: true });
  Object.assign(hero, { fallen: true, hp: 0, reviveIn: 1e9 });
  Object.assign(monster, { hp: 1, bled: 0, bleedIn: DT / 2, wounds: [{ left: 1, perSecond: 100 }] });
  const { gold, fight } = game;
  const { count } = game.chest;
  const exp = game.heroes[1].exp;
  const events = run(game, DT);
  assert.ok(of(events, 'damage')[0].bleed && of(events, 'defeat').length === 1);
  assert.ok(game.gold > gold && game.chest.count === count + 1 && game.heroes[1].exp > exp);
  assert.deepEqual([game.fight, game.monsters.length], [fight + 1, 0]);
});

test('a boss that bleeds to death ends the stage as always, and a new start has no wounds', () => {
  const { game, hero } = alone('rogue');
  quiet(hero);
  game.fight = 9;
  Object.assign(game.monsters[0], { boss: true, hp: 1, bled: 5, bleedIn: DT / 2, wounds: [{ left: 1, perSecond: 100 }] });
  const events = run(game, DT);
  assert.deepEqual([of(events, 'stageclear').length, of(events, 'drop').length], [1, 1]);
  run(game, 1);
  assert.ok(game.monsters.length && game.monsters.every((m) => m.wounds.length === 0));
});

// ---------- the page ----------

test('the tabs for ultimates and passives: real numbers, and when they are learned', () => {
  const words = (cls, level, tab = 'passives') => TABS[tab].html(null, { cls, level, gear: {} }).replace(/<[^>]*>/g, ' ');
  assert.match(words('fighter', 9), /Shield Wall.*Learned at level 10\./s);
  assert.match(words('fighter', 14, 'ultimates'), /Skyfall Slam.*Learned at level 15\./s);
  assert.match(words('fighter', 15, 'ultimates'), /Fills up while you fight.*Faster for the fighter: taking hits/s);
  for (const tab of ['ultimates', 'passives']) assert.doesNotMatch(words('fighter', 15, tab), /Learned at/);
  assert.doesNotMatch(words('fighter', 15), /Skyfall Slam/, 'each in its own tab');
  assert.match(words('fighter', 10), new RegExp(`${shieldWall.chance * 100}% of all hits land on the shield.*${shieldWall.heal * 100}% of the missing HP back`, 's'));
  assert.match(words('mage', 10), new RegExp(`up to ${overflow.most * 100}% of max HP and fades after ${overflow.time} seconds`));
  assert.match(words('archer', 10), new RegExp(`${piercing.share * 100}% of the damage`));
  assert.match(words('rogue', 10), new RegExp(`${openWounds.perSecond * 100}% of that damage again every second, for ${openWounds.time} seconds. Up to ${openWounds.wounds} wounds`));
  assert.match(words('berserker', 1), /5% of all damage comes back as HP, and up to 25% when badly hurt, but never more than 3\.5% of max HP in a second\..*Always on/s);
});

test('the four tabs work with the arrow keys, Home and End', (t) => {
  const { part } = fakePage(t);
  const page = createHeroPage({});
  const game = newGame();
  page.open('mage', game);
  const key = (name) => part('hero-tabs').dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { key: name }));
  const now = () => ['gear', 'skills', 'ultimates', 'passives'].filter((id) => part(`tab-${id}`).attributes['aria-selected'] === 'true').join();
  const seen = [now()];
  for (const name of ['End', 'ArrowRight', 'ArrowLeft', 'ArrowLeft', 'Home']) { key(name); seen.push(now(), document.activeElement.id); }
  assert.deepEqual(seen, ['gear', 'passives', 'tab-passives', 'gear', 'tab-gear', 'passives', 'tab-passives', 'ultimates', 'tab-ultimates', 'gear', 'tab-gear']);
});

test('the news: everybody who learns a passive in the same moment is in one line', (t) => {
  const { part } = fakePage(t);
  part('gauge').children = [];
  const hud = createHud({});
  const learned = (...ids) => ids.map((passive) => ({ type: 'passive', hero: PASSIVES[passive].cls, passive }));
  hud.update(newGame(), learned('shieldWall'));
  assert.equal(part('news').textContent, 'New passive: Shield Wall. See Heroes.');
  hud.update(newGame(), learned('shieldWall', 'overflow', 'piercing'));
  assert.equal(part('news').textContent, 'New passives: Shield Wall, Overflow, Piercing. See Heroes.');
});

test('the plate: a pale piece for the shield and a still icon once learned, only touched when they change', (t) => {
  const { part } = fakePage(t);
  part('gauge').children = [];
  const hud = createHud({});
  const game = newGame();
  const [hero] = game.heroes;
  hud.update(game, []);
  const plate = part('plates').children[3];
  const [light, icon] = ['.meter b', '.passive'].map((what) => plate.querySelector(what));
  assert.deepEqual([light.style.transform, icon.hidden], ['scaleX(0)', true]);
  let writes = 0;
  light.style = new Proxy({}, { set(o, name, value) { writes++; o[name] = value; return true; } });
  for (let i = 0; i < 50; i++) hud.update(game, []);
  assert.equal(writes, 0);
  hero.hp = maxHp(hero) / 2;
  hero.shield = { amount: maxHp(hero) * 0.1, left: 6 };
  for (let i = 0; i < 50; i++) hud.update(game, []);
  assert.deepEqual([light.style.transform, writes], ['translateX(50%) scaleX(0.1)', 1], 'right after the HP');
  hero.hp = maxHp(hero);
  hud.update(game, []);
  assert.equal(light.style.transform, 'translateX(90%) scaleX(0.1)', 'over the end of a full bar');
  let shown = 0;
  Object.defineProperty(icon, 'hidden', { set() { shown++; } });
  hero.level = 10;
  for (let i = 0; i < 50; i++) hud.update(game, []);
  assert.deepEqual([shown, icon.querySelector('.unseen').textContent], [1, 'Passive: Shield Wall']);
});
