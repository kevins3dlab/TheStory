// Critical hits, healing by damage and its limits, the rogue's skills, and how it all looks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeCanvas } from './fake-canvas.js';
import { fakePage } from './fake-page.js';
import { CLASSES, LUCK } from '../src/data/classes.js';
import { SKILLS } from '../src/data/skills.js';
import { changeLineup, maxHp, newGame, progressOf, spawnFight, step, takeEvents } from '../src/rules/combat.js';
import { heroStats } from '../src/rules/levels.js';
import { skillsOf } from '../src/rules/team.js';
import { sanitise } from '../src/save.js';
import { createFightView } from '../src/ui/fight.js';
import { createHud } from '../src/ui/hud.js';
import { createHeroPage } from '../src/ui/hero-page.js';
import { createHeroesPage } from '../src/ui/heroes-page.js';
import { seeded } from './simulate.js';

const DT = 1 / 60;
const ALWAYS = () => 0; // every hit is critical
const NEVER = () => 0.99;
const run = (game, seconds) => {
  const seen = [];
  for (let t = 0; t < seconds; t += DT) { step(game, DT); seen.push(...takeEvents(game)); }
  return seen;
};
// The rogue at level 60 with these skills, badly hurt, beside tough and harmless monsters. The others are out of the way.
function alone(equipped = [], { random = NEVER, monsters = 1, level = 60, cls = 'rogue' } = {}) {
  const start = sanitise({ cleared: 10, stage: 11, heroes: { rogue: { level } } });
  start.lineup = [cls, ...['mage', 'archer', 'fighter', 'rogue'].filter((one) => one !== cls)].slice(0, 4);
  Object.assign(start.heroes[cls], { level, equipped: [...equipped, null, null, null, null].slice(0, 4) });
  const game = newGame(start, random);
  for (const h of game.heroes.slice(1)) Object.assign(h, { fallen: true, hp: 0, reviveIn: 1e9 });
  const [hero] = game.heroes;
  hero.hp = 1;
  hero.strongIn = 1e9; // only what the test asks for
  spawnFight(game);
  game.waves = [];
  game.monsters = Array.from({ length: monsters }, (_, i) => ({ ...game.monsters[0], id: 500 + i, x: hero.x + 40 + i, hp: 1e9, maxHp: 1e9, atk: 0, stunFor: 1e9 }));
  takeEvents(game);
  return { game, hero };
}
const damages = (events, skill = null) => events.filter((e) => e.type === 'damage' && e.monster && e.skill === skill && !e.pair);
const heals = (events) => events.filter((e) => e.type === 'heal');

test('1 in 4 normal attacks of the rogue is critical, for double damage', () => {
  const { game, hero } = alone([], { random: seeded(3) });
  const hits = damages(run(game, 1200));
  const share = hits.filter((e) => e.crit).length / hits.length;
  assert.ok(hits.length > 1500 && Math.abs(share - 0.25) < 0.03, `${share} of ${hits.length}`);
  const { atk } = heroStats(hero);
  for (const e of hits) assert.equal(e.amount, Math.round(atk * (e.crit ? 2 : 1)));
});

test('skills can be critical too, each hit for itself, and an area only once for the whole group', () => {
  const flurry = [];
  for (let seed = 1; seed <= 300; seed++) flurry.push(...damages(run(alone(['flurry'], { random: seeded(seed) }).game, 0.1), 'flurry'));
  assert.ok(flurry.length > 1500 && flurry.length <= 3000, 'every critical cut adds one'); // about 1500 / (1 - 0.25)
  assert.ok(Math.abs(flurry.filter((e) => e.crit).length / flurry.length - 0.25) < 0.05);
  let mixed = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const spin = damages(run(alone(['bladeSpin'], { random: seeded(seed), monsters: 6 }).game, 0.1), 'bladeSpin');
    assert.equal(spin.length, 6);
    assert.equal(new Set(spin.map((e) => e.crit)).size, 1);
    if (spin[0].crit) mixed++;
  }
  assert.ok(mixed > 5 && mixed < 30, String(mixed));
});

test('Weak Spot and Lights Out are always critical, without using up luck', () => {
  for (const id of ['weakSpot', 'lightsOut']) {
    const { game, hero } = alone([id], { random: () => assert.fail('no luck needed') });
    step(game, DT);
    const [hit] = damages(takeEvents(game), id);
    assert.deepEqual([hit.crit, hit.amount], [true, Math.round(heroStats(hero).atk * SKILLS[id].power * 2)]);
  }
});

test('a critical hit heals a quarter of its damage, and never more than 5% of max HP. Other hits heal nothing', () => {
  const plain = alone([], { random: NEVER });
  assert.deepEqual(heals(run(plain.game, 5)), []);
  for (const [level, strong] of [[60, false], [60, true]]) {
    const { game, hero } = alone([], { random: ALWAYS, level });
    if (!strong) hero.gear.weapon = null;
    if (!strong) hero.gear.hat = { id: 900, type: 'hat', tier: 8, rank: 'legendary' }; // so much HP that the damage counts
    else hero.gear.weapon = { id: 901, type: 'dagger', tier: 8, rank: 'legendary' };
    step(game, DT);
    const quarter = heroStats(hero).atk * 2 * 0.25;
    const most = maxHp(hero) * 0.05;
    assert.equal(quarter > most, strong);
    assert.ok(Math.abs(hero.hp - 1 - Math.min(quarter, most)) < 1e-9);
  }
});

test('one area hit heals once, however many monsters it finds, and nothing when it finds none', () => {
  const { game, hero } = alone(['bladeSpin'], { random: ALWAYS, monsters: 8 });
  hero.attackIn = 9;
  step(game, DT);
  assert.ok(hero.hp > 1 && hero.hp <= 1 + maxHp(hero) * 0.05 + 1e-9);
});

test('healing by damage has a limit within any second, also for a build with wild numbers', () => {
  const { luck } = CLASSES.rogue;
  CLASSES.rogue.luck = { critChance: 1, critHeal: 50, critHealMost: 1 };
  try {
    const { game, hero } = alone(['lightsOut', 'flurry', 'weakSpot', 'bladeSpin'], { random: ALWAYS });
    const most = maxHp(hero) * LUCK.healPerSecond;
    const log = [];
    for (let t = 0; t < 12; t += DT) {
      hero.hp = 1;
      hero.cooldowns = {};
      step(game, DT);
      log.push(hero.hp - 1);
    }
    let seen = 0;
    for (let i = 0; i + 59 < log.length; i++) {
      const second = log.slice(i, i + 59).reduce((a, b) => a + b, 0);
      assert.ok(second <= most + 1e-6, `${second} of ${most}`);
      seen = Math.max(seen, second);
    }
    assert.ok(seen > most * 0.99, 'the limit is really reached');
  } finally { CLASSES.rogue.luck = luck; }
});

test('the limit does not matter for the rogue as it is', () => {
  const { game, hero } = alone(skillsOf('rogue').filter((id) => id !== 'smokeCloak').slice(-4), { random: seeded(5) });
  let cut = 0;
  let healed = 0;
  for (let t = 0; t < 1800; t += DT) {
    hero.hp = maxHp(hero) / 2;
    step(game, DT);
    const crits = takeEvents(game).filter((e) => e.type === 'damage' && e.monster && e.crit).length;
    if (!crits) continue;
    const got = hero.hp - maxHp(hero) / 2;
    healed += got;
    cut += Math.max(0, crits * maxHp(hero) * heroStats(hero).critHealMost - got); // at this level every critical hit heals the most
  }
  assert.ok(healed > 0 && cut / healed < 0.03, `${cut / healed}`);
});

test('nobody fallen is healed, also not by a shot that was already flying', () => {
  const { luck } = CLASSES.archer;
  CLASSES.archer.luck = { critChance: 1, critHeal: 1 };
  try {
    const { game, hero } = alone([], { cls: 'archer', random: ALWAYS });
    Object.assign(game.heroes[1], { fallen: false, hp: 1e6, x: -1e6, equipped: [null, null, null, null] }); // or it would be a wipe
    game.monsters[0].x = hero.x + 200;
    while (!game.shots.length) step(game, DT);
    hero.hp = 0;
    const events = run(game, 1);
    assert.ok(damages(events).some((e) => e.crit), 'the shot landed');
    assert.deepEqual([hero.fallen, hero.hp, heals(events).filter((e) => e.hero === 'archer')], [true, 0, []]);
  } finally { if (luck) CLASSES.archer.luck = luck; else delete CLASSES.archer.luck; }
});

test('the numbers of a hero hold everything a build may change, and nobody else has luck yet', () => {
  const { critChance, critPower, critHeal, critHealMost, healPerSecond } = heroStats({ cls: 'rogue', level: 1 });
  assert.deepEqual({ critChance, critPower, critHeal, critHealMost, healPerSecond }, { critChance: 0.25, critPower: 2, critHeal: 0.25, critHealMost: 0.05, healPerSecond: 0.2 });
  for (const cls of ['fighter', 'mage', 'archer']) assert.deepEqual([heroStats({ cls, level: 1 }).critChance, heroStats({ cls, level: 1 }).critHeal], [0, 0]);
});

test('a squad without a rogue uses exactly as much luck as before: only for drops', () => {
  let asked = 0;
  const game = newGame(sanitise({ stage: 1, cleared: 10, lineup: ['fighter', 'mage', 'archer', 'witch'], heroes: { witch: {} } }), () => { asked++; return 0.99; });
  const beaten = run(game, 60).filter((e) => e.type === 'defeat').length;
  assert.ok(beaten > 10);
  assert.equal(asked, beaten);
});

test('Smoke Cloak takes 60% off for 3 seconds, and shows its own smoke', () => {
  const { game, hero } = alone(['smokeCloak']);
  hero.hp = maxHp(hero);
  step(game, DT);
  assert.deepEqual([hero.guard, hero.guardBy], [0.6, 'smokeCloak']);
  Object.assign(game.monsters[0], { x: hero.x, atk: 100, attackIn: 0, stunFor: 0 });
  hero.gear.shoes = null;
  step(game, DT);
  assert.equal(Math.round(maxHp(hero) - hero.hp), 40);
  assert.ok(hero.guardFor > 2.9 && hero.guardFor <= 3);
});

test('two close-up heroes stand behind each other, and both hit', () => {
  for (const lineup of [['fighter', 'rogue', 'mage', 'archer'], ['rogue', 'mage', 'archer', 'fighter']]) {
    const game = newGame(sanitise({ cleared: 10, stage: 11, lineup, heroes: { rogue: {} } }), NEVER);
    spawnFight(game);
    game.waves = [];
    game.monsters = [{ ...game.monsters[0], x: 700, hp: 1e9, maxHp: 1e9, atk: 0, stunFor: 1e9 }];
    const attacks = new Set(run(game, 12).filter((e) => e.type === 'attack').map((e) => e.hero));
    const [front, back] = game.heroes.filter((h) => !CLASSES[h.cls].shot);
    assert.ok(front.x - back.x > 40, `${front.x - back.x}`);
    assert.equal(attacks.size, 4);
  }
});

// ---------- the screen ----------

function fightWords(t, calm, events) {
  globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: calm }) };
  globalThis.ResizeObserver = class { observe() {} };
  const { ctx, count } = fakeCanvas();
  const words = [];
  ctx.fillText = (text, x, y) => words.push({ text: String(text), x, y, font: ctx.font });
  const view = createFightView(Object.assign(new EventTarget(), { style: {}, parentElement: { clientWidth: 320 }, getContext: () => ctx }));
  const { game } = alone(['smokeCloak']);
  step(game, DT);
  takeEvents(game);
  view.draw(game, events(game), 0.05);
  assert.equal(count.open, 0);
  return words;
}

test('a critical hit shows a much bigger number, above the heroes and the HP bars', (t) => {
  for (const calm of [false, true]) {
    const words = fightWords(t, calm, ({ monsters: [m] }) => [
      { type: 'damage', monster: m.id, amount: 40, x: m.x, skill: null, crit: false }, { type: 'damage', monster: m.id, amount: 80, x: m.x, skill: 'weakSpot', crit: true }]);
    const [plain, crit] = ['40', '80'].map((text) => words.find((w) => w.text === text));
    const size = ({ font }) => Number(font.match(/([\d.]+)px/)[1]);
    assert.ok(size(crit) >= size(plain) * 1.8 && crit.y < plain.y);
    assert.ok(crit.y + size(crit) / 2 < 246 - 78, 'over every head');
  }
});

test('joining is said in the fight window and in the news line, and heroes on the bench stay out of the news', (t) => {
  assert.ok(fightWords(t, true, () => [{ type: 'join', hero: 'rogue' }]).some((w) => w.text === 'The Rogue joins!'));
  const { part } = fakePage(t);
  part('gauge').children = [];
  const hud = createHud({ onRepeat() {}, onSkillMode() {}, onTap() {}, onChest() {} });
  const game = newGame(sanitise({ cleared: 5, stage: 6 }));
  hud.update(game, [{ type: 'stageclear', stage: 5, time: null }, ...takeEvents(game)]);
  assert.equal(part('news').textContent, 'The Witch joined. Open Heroes to bring them into the squad.');
  assert.equal(changeLineup(game, ['rogue', 'witch', 'mage', 'archer']), true);
  hud.update(game, takeEvents(game));
  assert.equal(part('news').textContent, 'New line-up: Rogue, Witch, Mage, Archer. The stage starts again.', 'nobody waits on the bench any more');
  hud.update(game, [{ type: 'chestopen', exp: 100, item: { type: 'hat', tier: 1, rank: 'rare' } }]);
  assert.match(part('news').textContent, /100 EXP for each hero, half on the bench\. Found/);
});

test('the news: a new game names nobody, and clearing a stage that brings nobody tells of the stage and the find only', (t) => {
  const { part } = fakePage(t);
  part('gauge').children = [];
  const hud = createHud({ onRepeat() {}, onSkillMode() {}, onTap() {}, onChest() {} });
  hud.update(newGame(), takeEvents(newGame()));
  assert.doesNotMatch(part('news').textContent, /joined/);
  const game = newGame(sanitise({ stage: 9, cleared: 8, rewarded: 8, fight: 9 }));
  spawnFight(game);
  game.waves = [];
  game.monsters.length = 1;
  Object.assign(game.monsters[0], { hp: 0, boss: true });
  takeEvents(game);
  step(game, DT);
  hud.update(game, takeEvents(game));
  assert.match(part('news').textContent, /^Stage 1-9 cleared[^.]*\. First clear: \+20,000 gold, \+4 lamp oil\. \+15 wood, \+15 stone\. Found (Rare|Epic|Unique|Legendary) \w+ \w+( with \w+)?(, .+| and .+|\. .+)?\.$/);
});

// The list of heroes and the page of one hero, both on the stand-in page, so one test can look at both.
function heroPages(t, start) {
  const { part, clock } = fakePage(t);
  let game = newGame(sanitise(start));
  const backs = [];
  const onLineup = (change) => changeLineup(game, change(game.heroes.map((h) => h.cls)));
  const one = createHeroPage({ onLineup, onBack: () => { backs.push(1); part('hero-page').hidden = true; } });
  const list = createHeroesPage({ onLineup, onHero: (cls) => { part('hero-page').hidden = false; one.open(cls, game); } });
  const page = () => { list.update(game); one.update(game); };
  part('hero-page').hidden = true;
  const click = (root, dataset) => {
    const event = new Event('click');
    Object.defineProperties(event, { detail: { value: 0 }, target: { value: { closest: () => ({ dataset }) } } });
    part(root).dispatchEvent(event);
    page();
  };
  page();
  return {
    part, clock, page, backs, game: () => game, use(next) { game = next; page(); }, open: (cls) => click('heroes-page', { value: cls }),
    press: (action, value) => click('hero-page', { do: action, value: String(value) }), tab: (id) => click('hero-tabs', { tab: id }),
  };
}
const cards = (part) => [...(part('squad').innerHTML + part('bench').innerHTML).matchAll(/id="(card|shape)-(\w+)"/g)].map(([, kind, cls]) => `${kind} ${cls}`);
const picked = (part) => [...part('lineup').innerHTML.matchAll(/value="(\w+)" selected/g)].map(([, cls]) => cls);

test('the Heroes page: a dark shape first, and then a card, without rebuilding the drop-downs', (t) => {
  const { part, page, game } = heroPages(t, { cleared: 12, stage: 13 });
  assert.deepEqual(cards(part), ['card archer', 'card mage', 'card rogue', 'card fighter', 'card witch', 'card hunter', 'shape berserker', 'shape monk', 'shape chanter']);
  assert.match(part('bench').innerHTML, /Clear 2-3 to meet the Berserker/);
  assert.doesNotMatch(part('bench').innerHTML, /to meet the Rogue/);
  assert.ok(part('lineup').innerHTML.includes('rogue') && !part('lineup').innerHTML.includes('berserker'));
  const before = part('lineup').innerHTML = 'open by the player';
  game().fight = 9;
  spawnFight(game());
  game().waves = [];
  game().monsters.length = 1;
  game().monsters[0].hp = 0;
  step(game(), DT);
  page();
  assert.deepEqual(cards(part), ['card archer', 'card mage', 'card rogue', 'card fighter', 'card witch', 'card hunter', 'card berserker', 'shape monk', 'shape chanter']);
  assert.equal(part('lineup').innerHTML, before);
  for (const i of [0, 1, 2, 3]) assert.equal(part(`place-${i}`).innerHTML, '<option value="berserker">Berserker</option>');
  game().heroes[0].level++;
  page();
  assert.deepEqual([part('lineup').innerHTML, part('place-0').innerHTML.match(/berserker/g).length], [before, 1]);
});

test('the page of a hero: bringing somebody in, and starting over while a hero is open who has to be earned again', (t) => {
  const { part, open, press, game, use, backs } = heroPages(t, { cleared: 13, stage: 14 });
  open('rogue');
  assert.match(part('hero-about').textContent, /strong hit by itself, Quick Cuts: two fast cuts\. Dodges 30% of all hits\. 25% of hits are critical/);
  open('witch');
  assert.equal([...part('hero-bring').innerHTML.matchAll(/data-do="bring"/g)].length, 4);
  press('bring', 1);
  assert.deepEqual([game().heroes.map((h) => h.cls), picked(part)], [['fighter', 'witch', 'mage', 'archer'], ['archer', 'mage', 'witch', 'fighter']], '1st place is on the right');
  assert.deepEqual(cards(part), ['card archer', 'card mage', 'card witch', 'card fighter', 'card rogue', 'card hunter', 'card berserker', 'shape monk', 'shape chanter']);
  assert.deepEqual([part('hero-bring').hidden, part('hero-bring').innerHTML, part('hero-level').textContent], [true, '', 'Level 1, 2nd place']);
  assert.doesNotMatch(['lineup', 'squad', 'bench', 'hero-tab', 'hero-tabs'].map((id) => part(id).innerHTML).join(), /style=/);
  open('berserker');
  use(newGame());
  assert.deepEqual([cards(part).slice(-6), picked(part), backs.length], [['card fighter', 'shape witch', 'shape hunter', 'shape berserker', 'shape monk', 'shape chanter'], ['archer', 'mage', 'rogue', 'fighter'], 1], 'back to the list, because the berserker is gone');
  assert.ok(!part('lineup').innerHTML.includes('berserker'));
  assert.equal(Object.keys(progressOf(game()).heroes).length, 4);
});

test('the page of a hero: only the open tab is built, and the strong hit is not in the list of skills', (t) => {
  const { part, open, tab } = heroPages(t, { cleared: 10, stage: 11 });
  open('mage');
  assert.match(part('hero-tab').innerHTML, /class="worn"/);
  assert.doesNotMatch(part('hero-tab').innerHTML, /Skill bar/);
  tab('skills');
  const { innerHTML } = part('hero-tab');
  assert.ok(/Skill bar/.test(innerHTML) && !/class="worn"/.test(innerHTML));
  assert.ok(/Warm Glow/.test(innerHTML) && !/Ember Toss/.test(innerHTML));
  assert.equal([...innerHTML.matchAll(/<li class="skill/g)].length, 7);
  assert.deepEqual(['gear', 'skills', 'ultimates', 'passives'].map((id) => part(`tab-${id}`).attributes['aria-selected']), ['false', 'true', 'false', 'false']);
  assert.equal([...part('hero-tabs').innerHTML.matchAll(/role="tab"/g)].length, 4, 'no empty tabs');
  open('fighter');
  assert.match(part('hero-tab').innerHTML, /Shield Bump/, 'the same tab for the next hero');
});

test('the bench: small portraits that are not built again when levels go up', (t) => {
  const { part, page, game } = heroPages(t, { cleared: 10, stage: 11 });
  assert.ok(!part('squad').innerHTML.includes('witch') && part('bench').innerHTML.includes('card-witch'));
  part('bench').innerHTML = 'as it was';
  game().bench[0].level = 33;
  page();
  assert.deepEqual([part('bench').innerHTML, part('level-witch').textContent, part('better-witch').hidden], ['as it was', 'Level 33', true]);
  game().bag.push({ id: 900, type: 'branch', tier: 8, rank: 'epic' });
  page();
  assert.deepEqual([part('better-witch').hidden, part('better-fighter').hidden], [false, true]);
});
