// The chest: the gauge, the wish to open it, the pay-out, saves, the button and the art.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fakeCanvas } from './fake-canvas.js';
import { fakePage } from './fake-page.js';
import { CHEST } from '../src/data/chest.js';
import { BAG_SIZE, RANKS } from '../src/data/gear.js';
import { MAX_STAGE, MONSTERS } from '../src/data/monsters.js';
import { changeGear, changeLineup, enterStage, newGame, progressOf, spawnFight, step, takeEvents, tapSkill } from '../src/rules/combat.js';
import { callChest, chestPercent, chestState, mostExp } from '../src/rules/chest.js';
import { dismantle, takeOff } from '../src/rules/gear.js';
import { expNeeded, monsterExp } from '../src/rules/levels.js';
import { freshProgress } from '../src/rules/team.js';
import { sanitise } from '../src/save.js';
import { createFightView } from '../src/ui/fight.js';
import { createHud } from '../src/ui/hud.js';
import { drawChest, drawOpenChest } from '../src/ui/sprites.js';
import { LINEUPS, seeded, simulate } from './simulate.js';

const DT = 1 / 30;
const EMPTY = { count: 0, exp: 0, stage: null };
const FULL = { count: CHEST.full, exp: 5000, stage: 1 };
const hat = (id) => ({ id, type: 'hat', tier: 1, rank: 'rare' });
const fullBag = () => Array.from({ length: BAG_SIZE }, (_, i) => hat(i + 1));
const start = (more = {}, seed = 1) => newGame(sanitise({ ...freshProgress(), ...more }), seeded(seed));
const reload = (game) => newGame(sanitise(JSON.parse(JSON.stringify(progressOf(game)))), seeded(9));
const allExp = (h) => h.exp + Array.from({ length: h.level - 1 }, (_, i) => expNeeded(i + 1)).reduce((a, b) => a + b, 0);

// Plays until stop(events) says so, and gives back everything that happened.
function play(game, stop, most = 120) {
  const seen = [];
  for (let t = 0; t < most; t += DT) {
    step(game, DT);
    const events = takeEvents(game);
    seen.push(...events);
    if (stop(events)) return seen;
  }
  return assert.fail(`nothing after ${most} seconds`);
}
const has = (type) => (events) => events.some((e) => e.type === type);
// The fight that is going on is won in the next step.
const win = (game) => {
  spawnFight(game);
  game.waves = [];
  game.monsters.length = 1;
  game.monsters[0].hp = 0;
  step(game, DT);
  return takeEvents(game);
};
const wipe = (game) => {
  for (const h of game.heroes) h.hp = -1e9; // too far down for a heal
  step(game, DT);
};
// A squad with the chest right in front of it.
function atChest(more = {}, seed) {
  const game = start({ chest: FULL, ...more }, seed);
  assert.equal(callChest(game), 'ready');
  win(game);
  assert.ok(game.chest.here);
  return game;
}

// ---------- filling ----------

test('every monster fills the gauge with its full EXP, also when heroes lie on the road', () => {
  const game = start();
  Object.assign(game.heroes[1], { fallen: true, hp: 0, reviveIn: 9 });
  game.stage = 3;
  const kinds = play(game, (events) => has('defeat')(events) && game.chest.count >= 6).filter((e) => e.type === 'defeat').map((e) => e.kind);
  assert.equal(game.chest.count, kinds.length);
  assert.equal(game.chest.exp, kinds.reduce((sum, kind) => sum + Math.round(monsterExp(kind, 3)), 0));
  assert.equal(game.chest.stage, null);
});

test('it is full after 260 monsters, never says 100% before that, remembers that stage and collects nothing more', () => {
  const game = start({ stage: 9, cleared: 12, chest: { count: CHEST.full - 2, exp: 100, stage: null } });
  win(game);
  assert.deepEqual([game.chest.count, chestPercent(game), chestState(game)], [CHEST.full - 1, 99, 'filling']);
  win(game);
  const { exp } = game.chest;
  assert.deepEqual([game.chest.stage, chestPercent(game), chestState(game)], [9, 100, 'ready']);
  enterStage(game, 13);
  win(game);
  assert.deepEqual([game.chest.count, game.chest.exp, game.chest.stage], [CHEST.full, exp, 9]);
});

test('monsters of a lost try count, and a wipe, a stage or a line-up never empties the gauge', () => {
  const game = start({ cleared: 5 });
  win(game);
  const before = { ...game.chest };
  wipe(game);
  play(game, has('restart'));
  enterStage(game, 4);
  assert.ok(changeLineup(game, ['archer', 'mage', 'fighter', 'rogue']));
  assert.deepEqual(game.chest, before);
});

test('260 monsters are 10 to 15 minutes for a squad on its way', () => {
  const { chestsOpened, hours } = simulate({ minutes: 300, gear: true });
  assert.ok((hours * 60) / chestsOpened >= 9.5 && (hours * 60) / chestsOpened <= 15.1, `${(hours * 60) / chestsOpened} minutes`);
});

// ---------- asking for it ----------

test('it never comes by itself, also not on Auto', () => {
  const game = start({ chest: FULL, auto: true });
  for (let i = 0; i < 25; i++) win(game);
  assert.deepEqual([game.chest.here, chestState(game)], [null, 'ready']);
});

test('the button only does something when the chest is ready, and pressing again changes nothing', () => {
  const filling = start();
  assert.equal(callChest(filling), 'filling');
  assert.equal(filling.chest.called, false);
  const game = start({ chest: FULL });
  assert.deepEqual([callChest(game), callChest(game), callChest(game)], ['ready', 'coming', 'coming']);
  play(game, (events) => {
    if (game.chest.here) assert.equal(game.monsters.length, 0);
    return has('chestdrop')(events);
  });
  assert.equal(callChest(game), 'coming');
  assert.equal(game.fight, 1, 'after the fight that was going on');
  assert.equal(play(game, has('chestopen')).filter((e) => e.type === 'chestopen').length, 1);
});

test('the wish survives a wipe, another stage and another line-up', () => {
  for (const change of [(g) => { wipe(g); play(g, has('restart')); }, (g) => enterStage(g, 2), (g) => changeLineup(g, LINEUPS[5])]) {
    for (const standing of [false, true]) {
      const game = standing ? atChest({ cleared: 3 }) : start({ cleared: 3, chest: FULL });
      callChest(game);
      const before = game.heroes.map(allExp);
      change(game);
      assert.deepEqual([game.chest.here, chestState(game), game.chest.exp], [null, 'coming', FULL.exp]);
      assert.deepEqual(game.heroes.map(allExp).sort(), before.sort(), 'nothing paid');
      win(game);
      assert.ok(game.chest.here, 'it comes after the next fight won');
    }
  }
});

// ---------- breaking it ----------

test('it pays every hero a fifth of the EXP, also a fallen one, gives one item of its own stage, and starts again at 0', () => {
  const game = atChest({ stage: 1, cleared: 20, chest: { count: CHEST.full, exp: 5003, stage: 13 } });
  Object.assign(game.heroes[2], { fallen: true, hp: 0, reviveIn: 99 });
  const before = game.heroes.map(allExp);
  const { gold } = game;
  const events = play(game, has('chestopen'));
  const { exp, item } = events.find((e) => e.type === 'chestopen');
  assert.equal(exp, Math.round(5003 * 0.2));
  assert.deepEqual(game.heroes.map((h, i) => allExp(h) - before[i]), [exp, exp, exp, exp]);
  assert.deepEqual([game.bag, item.tier], [[item], 4]);
  assert.deepEqual([progressOf(game).chest, game.chest.called, game.chest.here], [EMPTY, false, null]);
  assert.deepEqual([game.gold, events.some((e) => e.type === 'defeat' || e.type === 'drop')], [gold, false], 'it is not a monster');
  play(game, () => game.monsters.length > 0, 2);
});

test('the item has the odds of a boss', () => {
  const ranks = Array.from({ length: 600 }, (_, i) => {
    const game = atChest({}, i + 1);
    game.chest.here.hits = CHEST.hits - 1;
    play(game, has('chestopen'));
    return game.bag.at(-1).rank;
  });
  const good = ranks.filter((rank) => rank !== 'rare').length / 6;
  assert.ok(Math.abs(good - (100 - RANKS.rare.bossOdds)) < 7, `${good}% better than Rare`);
});

test('it takes 2 to 6 seconds in every line-up, at any level and with any gloves, and stays in front and on the screen', () => {
  for (const lineup of LINEUPS) for (const level of [1, 50]) for (const seed of [1, 2, 3]) {
    const heroes = Object.fromEntries(lineup.map((cls, i) => [cls, { level, gear: level > 1 ? { gloves: { id: i + 1, type: 'gloves', tier: 8, rank: 'legendary' } } : {} }]));
    const game = start({ lineup, heroes, chest: FULL }, seed);
    callChest(game);
    play(game, has('chestdrop'));
    let seconds = 0;
    let hits = 0;
    play(game, (events) => {
      seconds += DT;
      hits += events.filter((e) => e.type === 'chesthit').length;
      const { here } = game.chest;
      if (here) {
        assert.ok(here.x + 32 < game.camera + 460, 'the narrowest phone shows all of it');
        for (const h of game.heroes) assert.ok(here.x - h.x > 50, `${h.cls} is ${here.x - h.x} away`);
      }
      return has('chestopen')(events);
    });
    assert.ok(seconds >= 2 && seconds <= 6, `${lineup} level ${level}: ${seconds}`);
    assert.equal(hits, CHEST.hits);
  }
});

test('one hero alone breaks it too, and heroes who return help', () => {
  for (const lineup of LINEUPS) for (const alone of lineup) for (const reviveIn of [2, 1e9]) {
    const game = start({ lineup, chest: FULL });
    callChest(game);
    win(game);
    for (const h of game.heroes) if (h.cls !== alone) Object.assign(h, { fallen: true, hp: 0, reviveIn });
    let seconds = 0;
    play(game, (events) => { seconds += DT; return has('chestopen')(events); }, 20);
    assert.ok(seconds < 14, `${alone} in ${lineup}: ${seconds}`);
  }
});

test('skills are not wasted on it, and a tapped skill waits for the next fight', () => {
  const game = atChest();
  const { cls, equipped: [id] } = game.heroes[0];
  assert.ok(tapSkill(game, cls, id));
  const events = play(game, has('chestopen'));
  assert.deepEqual([events.some((e) => e.type === 'skill'), game.heroes[0].wanted], [false, [id]]);
});

// ---------- the stage around it ----------

test('the stage clock stands still while the chest is there', () => {
  const game = start({ chest: FULL });
  callChest(game);
  play(game, has('chestdrop'));
  const { clock } = game;
  play(game, has('chestopen'));
  assert.equal(game.clock, clock);
  step(game, DT);
  assert.ok(Math.abs(game.clock - clock - DT) < 1e-9, 'and then it goes on');
});

test('after the last fight the stage is cleared as always, then the chest comes', () => {
  for (const repeat of [false, true]) {
    const results = [false, true].map((called) => {
      const game = start({ stage: 3, fight: 9, began: 70, repeat, chest: FULL });
      if (called) callChest(game);
      const events = win(game);
      const clear = events.find((e) => e.type === 'stageclear');
      assert.equal(!!game.chest.here, called);
      const { chest, ...rest } = progressOf(game);
      if (called) {
        play(game, has('chestopen'));
        assert.deepEqual([game.stage, game.fight, game.clock, game.began], [repeat ? 3 : 4, 0, 0, 0]);
      }
      return { clear, rest };
    });
    assert.deepEqual(results[1], results[0]);
    assert.equal(results[0].clear.newBest, true);
  }
});

// ---------- a full bag ----------

test('a full bag stops it at the button, when it would come and at the last hit, and nothing is ever lost', () => {
  const game = start({ chest: FULL, bag: fullBag() });
  game.random = () => 0.99; // normal monsters drop nothing
  assert.equal(callChest(game), 'bagfull');
  assert.equal(game.chest.called, false);

  dismantle(game, [1]);
  assert.equal(callChest(game), 'ready');
  game.bag.push(hat(99)); // a monster dropped something
  win(game);
  assert.deepEqual([game.chest.here, chestState(game)], [null, 'bagfull']);

  dismantle(game, [99]);
  assert.equal(chestState(game), 'coming', 'the wish is not forgotten');
  win(game);
  assert.ok(game.chest.here);

  game.heroes[0].gear.hat = hat(100);
  assert.ok(changeGear(game, (g) => takeOff(g, game.heroes[0].cls, 'hat')));
  const before = game.heroes.map(allExp);
  const events = play(game, has('chestaway'));
  assert.equal(events.some((e) => e.type === 'chestopen'), false);
  assert.deepEqual([game.heroes.map(allExp), game.bag.length, savedOf(game)], [before, BAG_SIZE, FULL]);
  play(game, () => game.monsters.length > 0, 2); // the squad walks on

  dismantle(game, [100]);
  win(game);
  play(game, has('chestopen'));
  assert.deepEqual([savedOf(game), game.bag.length], [EMPTY, BAG_SIZE]);
});
const savedOf = (game) => progressOf(game).chest;

// ---------- saves ----------

test('closing the page at any moment neither loses the chest nor pays twice', () => {
  for (const fight of [0, 9]) {
    const game = start({ chest: FULL, fight });
    const paid = Math.round(FULL.exp * CHEST.share);
    callChest(game);
    win(game);
    const before = game.heroes.map(allExp);
    let full = 0;
    let done = false;
    while (!done) {
      const again = reload(game);
      full++;
      assert.deepEqual([savedOf(again), again.chest.called, again.chest.here, again.bag.length], [FULL, false, null, game.bag.length]);
      assert.deepEqual(again.heroes.map(allExp), before);
      step(game, DT);
      done = has('chestopen')(takeEvents(game));
    }
    assert.ok(full > 80, 'all the time that it was there');
    const after = reload(game);
    assert.deepEqual([savedOf(after), after.bag.length], [EMPTY, game.bag.length]);
    assert.deepEqual(after.heroes.map(allExp), before.map((exp) => exp + paid));
  }
});

test('while the chest stands there and while it is full, saving finds nothing new', () => {
  const game = atChest();
  const text = JSON.stringify(progressOf(game));
  for (let i = 0; i < 60; i++) step(game, DT);
  assert.ok(game.chest.here);
  assert.equal(JSON.stringify(progressOf(game)), text);
});

test('a real gauge is never changed by the check, from the first monster to the last', () => {
  for (const stage of [1, 20, MAX_STAGE]) {
    const game = start({ stage, cleared: stage - 1 });
    for (let i = 0; i < CHEST.full; i++) {
      win(game);
      assert.deepEqual(sanitise(progressOf(game)).chest, savedOf(game));
    }
    assert.equal(game.chest.count, CHEST.full);
  }
});

test('old and impossible saves', () => {
  const clean = (chest, more = {}) => sanitise({ ...freshProgress(), stage: 6, cleared: 8, chest, ...more }).chest;
  for (const odd of [undefined, null, 5, 'x', [], {}, { count: 'x', exp: 5, stage: 3 }, { count: NaN, exp: NaN }, { count: -5, exp: 100 }, { count: 0, exp: 100, stage: 2 }]) assert.deepEqual(clean(odd), EMPTY);
  assert.deepEqual(clean({ count: 12.7, exp: 40.9, stage: 3 }), { count: 12, exp: 40, stage: null }, 'a stage only belongs to a full gauge');
  const top = 260 * Math.round(monsterExp('oldStump', 9));
  assert.equal(mostExp(260, 9), top);
  assert.deepEqual(clean({ count: 1e300, exp: 1e300, stage: 99 }), { count: 260, exp: top, stage: 9 }, 'not further than the stages that are open');
  assert.deepEqual(clean({ count: 1, exp: 1e9 }), { count: 1, exp: mostExp(1, 9), stage: null });
  assert.deepEqual(clean({ count: 260, exp: -7, stage: 'x' }), { count: 260, exp: 0, stage: 6 }, 'without a good stage, the current one');
  assert.deepEqual(clean({ count: 260, exp: Infinity, stage: 4, extra: 1 }), { count: 260, exp: 0, stage: 4 });
  assert.equal(clean({ count: 260, exp: 5, stage: 30 }, { stage: 30, cleared: 30 }).stage, MAX_STAGE);
  for (const kind of Object.keys(MONSTERS)) assert.ok(monsterExp(kind, MAX_STAGE) <= monsterExp('oldStump', MAX_STAGE));
  const once = sanitise({ chest: { count: 999, exp: 1e99, stage: -3 } });
  assert.deepEqual(sanitise(once), once);
});

// ---------- the button ----------

function setUpHud(t, game) {
  const { part } = fakePage(t);
  part('gauge').children = [];
  const hud = createHud({ onRepeat() {}, onSkillMode() {}, onTap() {}, onChest: () => ({ state: callChest(game), percent: chestPercent(game) }) });
  const show = (events = []) => {
    hud.update(game, events);
    const { attributes, dataset } = part('chest');
    return [part('chest-words').textContent, attributes['aria-disabled'], dataset.state];
  };
  return { part, hud, show, press: () => { part('chest').onclick(); return part('news').textContent; } };
}

test('the button: every state, and a reason for every press that does nothing', (t) => {
  const game = start({ chest: { count: 259, exp: 9, stage: null } });
  const { part, show, press } = setUpHud(t, game);
  assert.deepEqual(show(), ['Chest 99%', 'true', 'filling']);
  assert.equal(part('chest-fill').style.transform, 'scaleX(0.99)');
  assert.match(press(), /99% full/);
  win(game);
  assert.deepEqual(show(), ['Open chest', 'false', 'ready']);
  game.bag = fullBag();
  assert.deepEqual(show(), ['Bag full', 'true', 'bagfull']);
  assert.match(press(), /the bag is full/);
  game.bag = [];
  show();
  press();
  assert.deepEqual(show(), ['Chest is coming', 'true', 'coming']);
  assert.equal(part('chest-fill').style.transform, 'scaleX(0)', 'empty at once');
  assert.match(press(), /already on its way/);
  assert.equal(part('chest').disabled, false, 'the keyboard can always reach it');
  win(game);
  const events = play(game, has('chestopen'));
  assert.deepEqual(show(events), ['Chest 0%', 'true', 'filling']);
  const { exp, item } = events.find((e) => e.type === 'chestopen');
  assert.match(part('news').textContent, new RegExp(`Chest: ${exp} EXP for each hero\\. Found (Rare|Epic|Unique|Legendary) Twig`));
  assert.equal(game.bag.at(-1), item);
});

test('a screen reader hears it once, when the chest becomes ready', (t) => {
  const game = start();
  const { part, hud, show } = setUpHud(t, game);
  show();
  const said = [];
  const name = part('chest').attributes['aria-label'];
  let text = '';
  Object.defineProperty(part('chest-say'), 'textContent', { get: () => text, set(words) { text = words; said.push(words); } });
  for (let i = 0; i < CHEST.full - 1; i++) { win(game); show(); }
  assert.deepEqual([said, part('chest').attributes['aria-label']], [[], name], 'the name has no number in it');
  win(game);
  for (let i = 0; i < 50; i++) show();
  assert.deepEqual(said, ['The chest is ready.']);
  game.bag = fullBag();
  show();
  game.bag = [];
  show();
  callChest(game);
  show();
  assert.deepEqual(said.slice(1), ['The chest is full, but so is the bag.', 'The chest is ready.', '']);
  hud.reset();
  assert.equal(text, '', 'nothing lingers for the next player');
});

test('the page has the button, without inline styles, and always one width and 44 px', async () => {
  const [html, css] = await Promise.all(['../index.html', '../style.css'].map((f) => readFile(new URL(f, import.meta.url), 'utf8')));
  const button = html.match(/<button id="chest"[^]*?<\/button>/)[0];
  assert.match(button, /type="button" aria-disabled="true"/);
  assert.doesNotMatch(button, /style=| disabled/);
  assert.match(html, /<span id="chest-say" class="unseen" role="status">/);
  assert.match(css, /#chest \{[^}]*width: 9\.5rem/);
  assert.match(css, /--touch: 44px/);
  assert.match(css, /button, select, input \{[^}]*min-height: var\(--touch\)/);
});

// ---------- the art ----------

test('the chest draws in every state, whole, falling, hit and open, also with less motion', () => {
  const draws = (draw) => {
    const { ctx, count } = fakeCanvas();
    draw(ctx);
    assert.ok(count.drawn > 0 && count.drawn < 60);
    assert.equal(count.open, 0);
    return count.turns;
  };
  for (const v of [0, 0.3, 0.7, 1]) {
    draws((ctx) => drawChest(ctx, { worn: v, flash: v, time: v }));
    for (const calm of [false, true]) draws((ctx) => drawOpenChest(ctx, v, calm));
  }
  const turns = (calm) => [0.1, 0.8].map((v) => draws((ctx) => drawOpenChest(ctx, v, calm)));
  assert.deepEqual(turns(true)[0], turns(true)[1], 'less motion: the lid stands still');
  assert.notDeepEqual(turns(false)[0], turns(false)[1]);
});

test('the fight window shows it from falling to open, and the EXP once', () => {
  for (const calm of [false, true]) {
    globalThis.window = { devicePixelRatio: 1, matchMedia: () => ({ matches: calm }) };
    globalThis.ResizeObserver = class { observe() {} };
    const { ctx, count } = fakeCanvas();
    const words = [];
    ctx.fillText = (text) => words.push(text);
    const view = createFightView(Object.assign(new EventTarget(), { style: {}, parentElement: { clientWidth: 320 }, getContext: () => ctx }));
    const game = atChest();
    for (let open = 0; open < 40; open += game.chest.here ? 0 : 1) {
      step(game, DT);
      view.draw(game, takeEvents(game), DT);
      assert.equal(count.open, 0);
    }
    assert.ok(words.includes('+1,000 EXP each') && !words.includes('+1,000 EXP'));
  }
});
