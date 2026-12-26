// The damage meter: everything that monsters lose is counted once, for the right hero, and the panel shows it without moving anything under a finger.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakePage } from './fake-page.js';
import { seeded } from './simulate.js';
import { CLASSES } from '../src/data/classes.js';
import { SKILLS } from '../src/data/skills.js';
import { ULTIMATES } from '../src/data/ultimates.js';
import { newGame, startRaid, step, takeEvents } from '../src/rules/combat.js';
import { KEPT, allDamage, heroRows, measureAnew, newMeter, skillRows, take, tick } from '../src/rules/meter.js';
import { sanitise } from '../src/save.js';
import { createMeterPanel, short, sourceOf } from '../src/ui/meter-panel.js';

const ALL = Object.keys(CLASSES);
const DT = 1 / 20;
const close = (a, b, what = '') => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), `${what} ${a} is not ${b}`);
// skills: the first of the skills of each class that are on the bar.
const squad = (lineup, { stage = 14, skills = 3, level = 26 } = {}) => newGame(sanitise({
  stage, cleared: 20, repeat: true, lineup, kingdom: { levels: { hall: 10, bossGate: 5 } },
  heroes: Object.fromEntries(ALL.map((cls) => [cls, { level, exp: 0, equipped: Object.keys(SKILLS).filter((id) => SKILLS[id].cls === cls).slice(skills, skills + 4), manual: [], gear: {} }])),
}), seeded(5));

// Plays on with a meter, and looks at the HP of every monster itself. Monsters come with full HP, and one that has fallen can still be asked.
function play(game, seconds, over = () => false) {
  const meter = newMeter();
  const hp = new Map();
  const seen = { lost: 0, events: [], meter };
  for (let t = 0; t < seconds && !over(meter); t += DT) {
    step(game, DT);
    const events = takeEvents(game);
    tick(meter, DT, game.monsters.length > 0);
    take(meter, events, game);
    seen.events.push(...events);
    for (const m of game.monsters) if (!hp.has(m)) hp.set(m, m.maxHp);
    for (const [m, before] of hp) {
      const now = Math.max(0, m.hp);
      seen.lost += before - now;
      if (game.monsters.includes(m)) hp.set(m, now); else hp.delete(m);
    }
  }
  return seen;
}
const parts = (events) => events.flatMap((e) => e.dealt ?? []);
const total = (list) => list.reduce((sum, { took }) => sum + took, 0);
const hit = (by, took, more = {}, from = 'attack') => ({ type: 'damage', monster: 1, dealt: [{ by, from, took }], ...more });
const STAGE = { stage: 3, raid: null };

test('all that monsters lose is counted once, for every class and every skill, and every source has a name', () => {
  const sources = {};
  for (const cls of ALL) for (const skills of [0, 3]) {
    const friends = ALL.filter((one) => one !== cls);
    const { lost, events } = play(squad([cls, ...[0, 3, 5].map((i) => friends[(i + skills) % friends.length])], { skills }), 150);
    assert.ok(lost > 1000, cls);
    close(total(parts(events)), lost, cls);
    for (const { by, from, took } of parts(events)) {
      assert.ok(ALL.includes(by) && took >= 0, `${by} ${from}`);
      (sources[by] ??= new Set()).add(from);
    }
  }
  for (const cls of ALL) {
    assert.ok(sources[cls].has('attack') && sources[cls].has(CLASSES[cls].strong.id), cls);
    for (const from of sources[cls]) assert.ok(sourceOf(cls, from)[0].length > 2, from);
    const owner = (from) => SKILLS[from]?.cls ?? ULTIMATES[from]?.cls;
    for (const from of sources[cls]) if (from !== 'secondVoice') assert.ok([undefined, cls].includes(owner(from)), `${from} is no skill of the ${cls}`);
    assert.ok(Object.keys(ULTIMATES).some((id) => ULTIMATES[id].cls === cls && sources[cls].has(id)), `the ultimate of the ${cls}`);
  }
  for (const [cls, list] of Object.entries({ rogue: ['bleed', 'shadowTwin'], berserker: ['redHarvest', 'bleed'], witch: ['poison', 'boilOver', 'toadling'], hunter: ['badger', 'easyPrey'], archer: ['piercing', 'whistlingArrow'], mage: ['overflow'], chanter: ['bellOfEchoes', 'lastNote'] })) {
    for (const from of list) assert.ok(sources[cls].has(from), `${cls}: ${from} in ${[...sources[cls]]}`);
  }
});

test('a tick of bleeding is shared by those whose wounds are open', () => {
  const { lost, events } = play(squad(['fighter', 'berserker', 'rogue', 'mage'], { skills: 0 }), 200);
  const shared = events.filter((e) => e.bleed && e.dealt.length === 2);
  assert.ok(shared.length > 0);
  for (const e of shared) {
    assert.deepEqual(e.dealt.map(({ by }) => by).sort(), ['berserker', 'rogue']);
    assert.ok(total(e.dealt) <= e.amount + 0.5 && e.dealt.every(({ took }) => took > 0));
  }
  close(total(parts(events)), lost);
});

test('an echo counts for whoever did the critical hit', () => {
  const { events } = play(squad(['fighter', 'rogue', 'archer', 'chanter']), 200);
  const echoes = events.filter((e) => e.echo).flatMap((e) => e.dealt);
  assert.ok(echoes.length > 0 && echoes.every(({ from }) => from === 'secondVoice'));
  assert.ok(new Set(echoes.map(({ by }) => by)).size > 1);
});

test('a raid is one boss fight, with everything the bell and its helpers lost', () => {
  const game = squad(['fighter', 'rogue', 'witch', 'hunter']);
  game.kingdom.levels.bossGate = 1;
  assert.ok(startRaid(game, 'drownedBell', 1));
  const { lost, meter } = play(game, 600, ({ bosses }) => bosses.length > 0);
  const [fight] = meter.bosses;
  assert.deepEqual([fight.kind, fight.place, meter.boss], ['drownedBell', { raid: { id: 'drownedBell', level: 1 } }, null]);
  assert.ok(['won', 'lost'].includes(fight.result) && fight.time > 5);
  assert.ok(lost > 1000);
  close(allDamage(fight), lost);
  close(allDamage(meter.run), lost);
});

test('only what a monster had left counts, and rows and shares are sorted', () => {
  const game = squad(['fighter', 'rogue', 'mage', 'archer'], { stage: 1 });
  const { events, meter } = play(game, 5);
  assert.ok(events.some((e) => e.dealt && total(e.dealt) < e.amount - 1), 'some hits were bigger than what was left');
  const rows = heroRows(meter.run);
  assert.deepEqual(rows.map((r) => r.damage), rows.map((r) => r.damage).sort((a, b) => b - a));
  close(rows.reduce((sum, r) => sum + r.share, 0), 1);
  for (const { cls, damage, perSecond } of rows) {
    close(perSecond, damage / meter.run.time);
    close(skillRows(meter.run, cls).reduce((sum, r) => sum + r.damage, 0), damage);
  }
});

test('hits and critical hits are counted, and measuring anew forgets this run but not the bosses', () => {
  const meter = newMeter();
  take(meter, [{ type: 'boss', kind: 'oldStump' }, hit('rogue', 10, { crit: true }), hit('rogue', 5), hit('rogue', 7, {}, 'bleed')], STAGE);
  take(meter, [{ type: 'defeat', monster: 1, kind: 'oldStump' }], STAGE);
  assert.deepEqual(skillRows(meter.run, 'rogue').map(({ id, damage, hits, crits }) => [id, damage, hits, crits]), [['attack', 15, 2, 1], ['bleed', 7, 1, 0]]);
  measureAnew(meter);
  assert.deepEqual([allDamage(meter.run), meter.run.time, meter.bosses.length, allDamage(meter.bosses[0])], [0, 0, 1, 22]);
});

test('a run stays to look at until the first blow of the next one, whose time began with its monsters', () => {
  const meter = newMeter();
  tick(meter, 2, true);
  tick(meter, 5, false);
  take(meter, [hit('mage', 10), { type: 'stageclear' }], STAGE);
  tick(meter, 1, true);
  take(meter, [], STAGE);
  assert.deepEqual([allDamage(meter.run), meter.run.time], [10, 2]);
  take(meter, [hit('mage', 3)], { stage: 4, raid: null });
  assert.deepEqual([allDamage(meter.run), meter.run.time, meter.run.place], [3, 1, { stage: 4 }]);
  take(meter, [{ type: 'restart' }, hit('mage', 4)], STAGE);
  assert.equal(allDamage(meter.run), 4);
});

test('the last five boss fights stay, won or lost. One that the squad has left does not', () => {
  const meter = newMeter();
  for (let i = 0; i < 8; i++) {
    take(meter, [{ type: 'boss', kind: 'oldStump' }], STAGE);
    tick(meter, i, true);
    take(meter, [hit('mage', i), i % 2 ? { type: 'wipe' } : { type: 'defeat', kind: 'oldStump' }, { type: 'restart' }], STAGE);
  }
  take(meter, [{ type: 'boss', kind: 'oldStump' }, hit('mage', 9), { type: 'restart' }], STAGE);
  assert.equal(meter.bosses.length, KEPT);
  assert.deepEqual(meter.bosses.map(({ time, result }) => [time, result]), [[7, 'lost'], [6, 'won'], [5, 'lost'], [4, 'won'], [3, 'lost']]);
  assert.equal(meter.boss, null);
});

test('short numbers', () => assert.deepEqual([0, 1234.4, 9999.4, 9999.6, 12345, 999949, 999951, 4561234].map(short), ['0', '1,234', '9,999', '10.0k', '12.3k', '999.9k', '1.00M', '4.56M']));

function panel(t) {
  const { clock, part } = fakePage(t);
  const doc = {};
  document.addEventListener = (type, does) => { doc[type] = does; };
  const kept = {};
  globalThis.localStorage = { getItem: (key) => kept[key] ?? null, setItem(key, value) { kept[key] = value; } };
  t.after(() => { delete globalThis.localStorage; delete document.addEventListener; });
  const meter = createMeterPanel();
  const game = { heroes: ['fighter', 'rogue'].map((cls) => ({ cls })), cleared: 0, monsters: [{}], ...STAGE };
  const update = (events, seen = true) => { clock.now += 600; meter.update(game, events, 1, seen); };
  const press = (id) => part(id).onclick({ detail: 1 });
  const point = () => part('meter').dispatchEvent(new Event('pointerdown'));
  return { clock, part, kept, update, press, point, up: () => doc.pointerup() };
}

test('the panel: closed at first, remembered, and it counts while nobody looks', (t) => {
  const { part, kept, update, press } = panel(t);
  assert.deepEqual([part('meter').hidden, part('meter-tab').attributes['aria-expanded']], [true, 'false']);
  update([hit('fighter', 30)], false);
  press('meter-tab');
  assert.deepEqual([part('meter').hidden, Object.values(kept)], [false, ['1']]);
  update([hit('rogue', 90)]);
  const top = [0, 1].sort((a, b) => part(`meter-place-${a}`).style.order - part(`meter-place-${b}`).style.order);
  assert.deepEqual(top.map((i) => [part(`meter-name-${i}`).textContent, part(`meter-dps-${i}`).textContent, part(`meter-share-${i}`).textContent]), [['Rogue', '45', '75%'], ['Fighter', '15', '25%']]);
  press(`meter-hero-${top[0]}`);
  assert.deepEqual([part('meter-skills').hidden, part('meter-heroes').hidden, part('meter-what-0').textContent, document.activeElement.id], [false, true, 'Normal attacks', 'meter-back']);
  press('meter-back');
  assert.deepEqual([part('meter-heroes').hidden, document.activeElement.id], [false, `meter-hero-${top[0]}`]);
});

test('rows wait while something is pressed, and a press right after they moved means who was there', (t) => {
  const { clock, part, update, press, point, up } = panel(t);
  press('meter-tab');
  update([hit('rogue', 50), hit('fighter', 20)]); // the rogue on top
  const [rogue, fighter] = ['Rogue', 'Fighter'].map((name) => [0, 1].find((i) => part(`meter-name-${i}`).textContent === name));
  const order = () => [part(`meter-place-${rogue}`), part(`meter-place-${fighter}`)].map((el) => el.style.order);
  assert.deepEqual(order(), [0, 1]);
  point();
  update([hit('fighter', 100)]);
  assert.deepEqual(order(), [0, 1], 'nothing moves under a finger');
  up();
  update([]);
  assert.deepEqual(order(), [1, 0]);
  clock.now += 100;
  point();
  press(`meter-hero-${fighter}`); // on top now, where the rogue was a moment ago
  assert.match(part('meter-back').textContent, /Rogue/);
  up();
  press('meter-back');
  clock.now += 1000;
  point();
  press(`meter-hero-${fighter}`);
  assert.match(part('meter-back').textContent, /Fighter/);
});

test('the result of a boss stays to read while the next boss fights', (t) => {
  const { part, update, press } = panel(t);
  press('meter-tab');
  update([{ type: 'boss', kind: 'oldStump' }, hit('rogue', 90)]);
  press('meter-last');
  assert.equal(part('meter-share-0').textContent, '100%', 'the first boss is seen live');
  update([{ type: 'defeat', kind: 'oldStump' }]);
  press('meter-hero-0');
  const read = () => [part('meter-back').textContent, part('meter-did-0').textContent];
  const before = read();
  update([{ type: 'boss', kind: 'oldStump' }]);
  update([hit('fighter', 10)]);
  assert.deepEqual(read(), before);
});

test('it also works where nothing can be remembered', (t) => {
  const { part, press } = panel(t);
  globalThis.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  createMeterPanel();
  press('meter-tab');
  assert.equal(part('meter').hidden, false);
});
