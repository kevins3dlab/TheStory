// The pages over the fight: opening, closing, the back button, the focus, the marks on the bar, and the fight that goes on behind them.
// The real browser parts are played by stand-ins. In a browser going back takes a moment, so here it also only happens on arrive().
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakePage } from './fake-page.js';
import { playFrame } from '../src/frame.js';
import { changeLineup, newGame, progressOf } from '../src/rules/combat.js';
import { BAG_SIZE } from '../src/data/gear.js';
import { MAX_LEVEL, expNeeded } from '../src/rules/levels.js';
import { sanitise } from '../src/save.js';
import { createHud } from '../src/ui/hud.js';
import { createNav } from '../src/ui/nav.js';
import { PAGES, createPages } from '../src/ui/pages.js';

const SECTIONS = ['fight', 'hero', 'siege', ...PAGES];

function setup(t, { entries = [null], at = entries.length - 1, heroes = ['fighter', 'mage'] } = {}) {
  const { part } = fakePage(t);
  const page = new EventTarget();
  globalThis.addEventListener = page.addEventListener.bind(page);
  document.addEventListener = page.addEventListener.bind(page);
  let gone = 0; // how often the browser left the game
  const browser = {
    waiting: [],
    get state() { return entries[at]; },
    pushState(state) { entries.splice(++at, Infinity, structuredClone(state)); },
    replaceState(state) { entries[at] = structuredClone(state); },
    go(by) { this.waiting.push(by); },
  };
  Object.defineProperty(globalThis, 'history', { value: browser, configurable: true });
  const arrive = () => {
    for (const by of browser.waiting.splice(0)) {
      if (at + by < 0) { gone++; continue; }
      at += by;
      page.dispatchEvent(new Event('popstate'));
    }
    if (browser.waiting.length) arrive();
  };
  const shown = [];
  const pages = createPages({ isHero: (cls) => heroes.includes(cls), onShow: (...what) => shown.push(what) });
  const key = (name, more = {}) => page.dispatchEvent(Object.defineProperties(new Event('keydown'), Object.fromEntries(Object.entries({ key: name, ...more }).map(([of, value]) => [of, { value }]))));
  return {
    part, pages, key, arrive, shown, heroes, left: () => gone, back() { browser.go(-1); arrive(); }, forward() { browser.go(1); arrive(); },
    history: () => entries.slice(0, at + 1).map((e) => (e?.place ?? []).join('/')),
    screen: () => SECTIONS.filter((name) => !part(`${name}-page`).hidden).join(),
    focus: () => document.activeElement?.id,
    // A press on something puts the focus there first.
    press(id, ...place) { part(id).focus(); pages.open(...place); arrive(); },
  };
}

test('opening covers the fight, moves the focus to the title and marks the place on the bar', (t) => {
  const { part, pages, press, screen, focus, shown, history } = setup(t);
  pages.start();
  assert.deepEqual([screen(), focus(), part('strip').hidden], ['fight', 'fight-title', true]);
  press('open-bag', 'bag');
  assert.deepEqual([screen(), focus(), part('strip').hidden, pages.now(), history()], ['bag', 'bag-title', false, 'bag', ['', 'bag']]);
  assert.deepEqual([part('open-bag').attributes['aria-current'], part('open-fight').attributes['aria-current']], ['page', undefined]);
  assert.deepEqual(shown, [['fight', undefined], ['bag', 'bag']]);
  press('open-map', 'map');
  assert.deepEqual([screen(), history()], ['map', ['', 'map']], 'another page takes the place of the first one');
});

test('Fight, Escape and the back button all close a page, stay in the game and give the focus back', (t) => {
  const { pages, press, screen, focus, history, back, key, arrive, left } = setup(t);
  pages.start();
  for (const way of [() => { pages.close(); arrive(); }, () => { key('Escape'); arrive(); }, back]) {
    press('open-more', 'more');
    assert.equal(screen(), 'more');
    way();
    assert.deepEqual([screen(), focus(), history(), left()], ['fight', 'open-more', [''], 0]);
  }
  press('open-more', 'more');
  key('Escape', { defaultPrevented: true });
  key('Escape', { isComposing: true });
  assert.equal(screen(), 'more', 'Escape for something else');
});

test('a hero is one step further: back goes to the list, on the same card and just as far down', (t) => {
  const { pages, press, screen, focus, history, back, forward } = setup(t);
  pages.start();
  press('open-heroes', 'heroes');
  window.scrollY = 340;
  press('card-mage', 'heroes', 'mage');
  assert.deepEqual([screen(), focus(), window.scrollY, history()], ['hero', 'hero-title', 0, ['', 'heroes', 'heroes/mage']]);
  back();
  assert.deepEqual([screen(), focus(), window.scrollY], ['heroes', 'card-mage', 340]);
  forward();
  assert.equal(screen(), 'hero');
  pages.close();
  back(); // the way out that was still coming, and nothing more
  assert.equal(screen(), 'fight');
});

test('from a hero straight to another page, or to the fight: one step back is always the fight', (t) => {
  const { pages, press, screen, history, back, arrive, left } = setup(t);
  pages.start();
  press('open-heroes', 'heroes');
  press('card-mage', 'heroes', 'mage');
  press('open-map', 'map');
  assert.deepEqual([screen(), history()], ['map', ['', 'map']]);
  back();
  assert.deepEqual([screen(), left()], ['fight', 0]);
  // Faster than the browser.
  pages.open('heroes'); pages.open('heroes', 'mage'); pages.open('bag'); pages.close(); pages.open('more');
  arrive();
  assert.deepEqual([screen(), history()], ['more', ['', 'more']]);
});

test('after a reload the same page is open again, and back still stays in the game', (t) => {
  const { pages, screen, back, left, history } = setup(t, { entries: [null, { place: ['heroes'] }, { place: ['heroes', 'mage'] }] });
  pages.start();
  assert.equal(screen(), 'hero');
  back();
  back();
  assert.deepEqual([screen(), left(), history()], ['fight', 0, ['']]);
});

test('odd entries, and a hero who is not here any more, end somewhere sensible', (t) => {
  for (const [place, name] of [[['dragon'], 'fight'], ['bag', 'fight'], [[1, 2], 'fight'], [['heroes', 'rogue'], 'heroes'], [['heroes', {}], 'heroes'], [['bag', 'mage'], 'bag']]) {
    const { pages, screen, arrive } = setup(t, { entries: [null, { place }] });
    pages.start();
    arrive();
    assert.equal(screen(), name, JSON.stringify(place));
  }
});

test('nothing opens while nobody is logged in, and the next one starts at the fight', (t) => {
  const { pages, press, screen, arrive, history, forward } = setup(t);
  pages.open('bag');
  assert.deepEqual(history(), ['']);
  pages.start();
  press('open-more', 'more');
  pages.stop();
  arrive();
  assert.deepEqual([screen(), history()], ['fight', ['']]);
  forward();
  assert.equal(screen(), 'fight');
  pages.start();
  arrive();
  assert.deepEqual([screen(), history()], ['fight', ['']], 'also after pressing Forward on the log in page');
});

// ---------- the plates under the fight ----------

test('the plates stand like the squad in the fight: 1st place on the right', (t) => {
  const { part } = fakePage(t);
  part('gauge').children = [];
  const hud = createHud({});
  const names = () => part('plates').children.map((plate) => plate.innerHTML.match(/<strong[^>]*>(\w+)/)[1]);
  const game = newGame();
  hud.update(game, []);
  assert.deepEqual(names(), ['Archer', 'Mage', 'Rogue', 'Fighter']);
  changeLineup(game, ['mage', 'archer', 'fighter', 'rogue']);
  hud.update(game, []);
  assert.deepEqual(names(), ['Rogue', 'Fighter', 'Archer', 'Mage']);
});

test('the EXP bar on a plate: in step with the hero, only touched when it changed, and a short glow for a level', (t) => {
  const { part, clock } = fakePage(t);
  part('gauge').children = [];
  const hud = createHud({});
  const game = newGame();
  const [hero] = game.heroes;
  hud.update(game, []);
  const plate = part('plates').children[3];
  const [bar, fill, words] = ['.exp', '.exp i', '.exp-say'].map((what) => plate.querySelector(what));
  let writes = 0;
  fill.style = new Proxy({}, { set(o, name, value) { writes++; o[name] = value; return true; } });
  for (let i = 0; i < 100; i++) hud.update(game, []);
  assert.equal(writes, 0);
  hero.exp = expNeeded(1) / 2;
  hud.update(game, []);
  assert.deepEqual([fill.style.transform, words.textContent, writes], ['scaleX(0.5)', `EXP ${hero.exp}/${expNeeded(1)}`, 1]);
  Object.assign(hero, { level: MAX_LEVEL, exp: 0 });
  hud.update(game, [{ type: 'levelup', hero: hero.cls, level: MAX_LEVEL }]);
  assert.deepEqual([fill.style.transform, words.textContent, bar.marks.has('up')], ['scaleX(1)', 'Top level', true]);
  assert.ok(!part('plates').children[0].querySelector('.exp').marks.has('up'), 'nobody else');
  clock.now += 2000;
  hud.update(game, []);
  assert.ok(!bar.marks.has('up'));
});

// ---------- the fight behind a page ----------

test('the fight goes on just the same behind a page, and is not drawn', (t) => {
  const { part } = fakePage(t);
  part('gauge').children = [];
  const luck = () => 0.4;
  const play = (open) => {
    const game = newGame(sanitise({ stage: 3 }), luck);
    let drawn = 0;
    const parts = { open, view: { draw() { drawn++; } }, hud: createHud({}), nav: createNav({}), pages: [] };
    for (let i = 0; i < 60 * 60; i++) playFrame(game, 1 / 60, parts);
    return { drawn, progress: progressOf(game), camera: game.camera };
  };
  const seen = play('fight');
  const hidden = play('bag');
  assert.deepEqual([seen.drawn, hidden.drawn], [3600, 0]);
  assert.ok(seen.progress.fight > 1 && seen.progress.gold > 0);
  assert.deepEqual([hidden.progress, hidden.camera], [seen.progress, seen.camera]);
});

test('the strip shows the stage and the HP of the squad, in words too', (t) => {
  const { part } = fakePage(t);
  const nav = createNav({});
  const game = newGame(sanitise({ stage: 12 }));
  game.heroes[1].hp = 0;
  game.heroes[1].fallen = true;
  nav.update(game, [], 'map');
  const [, , rogue, fighter] = part('strip-squad').children; // 1st place on the right, as in the fight
  assert.deepEqual([part('strip-stage').textContent, fighter.querySelector('.unseen').textContent, rogue.querySelector('.unseen').textContent], ['Stage 2-2', '100% HP', 'fallen']);
  assert.ok(rogue.marks.has('down') && !fighter.marks.has('down'));
});

test('marks on the bar: a new hero until the list is opened, better gear, and a full bag', (t) => {
  const { part } = fakePage(t);
  const nav = createNav({});
  const game = newGame(sanitise({ stage: 11, cleared: 10 }));
  const marks = () => ['heroes', 'bag'].map((name) => (part(`mark-${name}`).hidden ? '' : part(`why-${name}`).textContent));
  nav.update(game, [{ type: 'join', hero: 'rogue' }], 'fight');
  nav.update(game, [], 'bag');
  assert.deepEqual(marks(), ['New: Rogue.', '']);
  nav.update(game, [], 'heroes');
  nav.update(game, [], 'fight');
  assert.deepEqual(marks(), ['', '']);
  game.bag = Array.from({ length: BAG_SIZE }, (_, i) => ({ id: 100 + i, type: 'hat', tier: 1, rank: 'rare' }));
  nav.update(game, [], 'fight');
  assert.deepEqual([marks(), part('bag-count').textContent], [['Better gear in the bag.', 'Full: new finds are left behind.'], '40/40']);
  game.kingdom.levels.store = 5;
  nav.update(game, [], 'fight');
  assert.deepEqual([marks()[1], part('bag-count').textContent], ['', '40/80']);
});

test('the mark for the kingdom: an upgrade can start, also with what waits at the camps, or one has just finished', (t) => {
  const { part } = fakePage(t);
  const nav = createNav({});
  const game = newGame();
  const mark = (events = [], open = 'fight') => { nav.update(game, events, open); return part('mark-kingdom').hidden ? '' : part('why-kingdom').textContent; };
  assert.equal(mark(), '');
  game.gold = 200;
  Object.assign(game.kingdom, { stock: { wood: 10, stone: 30 }, camps: { wood: 20.5, stone: 0 } });
  assert.equal(mark(), 'You can upgrade: Lantern Hall.');
  game.gold = 0;
  assert.equal(mark([{ type: 'built', building: 'store', level: 2 }]), 'Storehouse is now level 2: 50 places in the bag.');
  assert.notEqual(mark(), '', 'until it was looked at');
  assert.equal(mark([], 'kingdom'), '');
  assert.equal(mark(), '');
});

test('from hero to hero: focus and scrolling stay, and one step back is the list', (t) => {
  const { pages, press, back, screen, focus, history } = setup(t);
  pages.start();
  press('open-heroes', 'heroes');
  press('card-mage', 'heroes', 'mage');
  window.scrollY = 200;
  press('switch-fighter', 'heroes', 'fighter');
  assert.deepEqual([screen(), focus(), window.scrollY, history()], ['hero', 'switch-fighter', 200, ['', 'heroes', 'heroes/fighter']]);
  back();
  assert.deepEqual([screen(), focus()], ['heroes', 'card-mage']);
});

test('the raids on camps are a page on top of the kingdom, and only then the stage waits', (t) => {
  const { pages, press, screen, part, back } = setup(t);
  pages.start();
  press('open-kingdom', 'kingdom');
  press('kingdom-siege', 'kingdom', 'siege');
  assert.deepEqual([screen(), pages.now(), part('strip').hidden], ['siege', 'siege', true]);
  back();
  assert.deepEqual([screen(), part('strip').hidden], ['kingdom', false]);
});
