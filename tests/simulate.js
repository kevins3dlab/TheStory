// Plays the game without a screen, once without gear and with many different runs of luck wearing the best gear found.
// Run with: npm run simulate            (or: node tests/simulate.js 10 50  for 10 game hours and 50 runs)
// A third number adds a player who goes back that many stages after every 3 wipes in a row: node tests/simulate.js 10 20 2
import { pathToFileURL } from 'node:url';
import { CLASSES } from '../src/data/classes.js';
import { changeGear, changeLineup, enterStage, newGame, progressOf, step, takeEvents, maxHp } from '../src/rules/combat.js';
import { callChest } from '../src/rules/chest.js';
import { dismantle, helpsToKindle, isWeaker, wearBest } from '../src/rules/gear.js';
import { canKindle, kindle, kindlePrice } from '../src/rules/kindle.js';
import { sanitise } from '../src/save.js';
import { everyone } from '../src/rules/heroes.js';
import { MAX_LEVEL, expNeeded } from '../src/rules/levels.js';
import { MAX_STAGE } from '../src/data/monsters.js';
import { freshProgress } from '../src/rules/team.js';

export const LINEUPS = [
  ['fighter', 'rogue', 'mage', 'archer'], ['rogue', 'fighter', 'archer', 'mage'], ['mage', 'fighter', 'rogue', 'archer'],
  ['mage', 'archer', 'fighter', 'rogue'], ['archer', 'fighter', 'mage', 'rogue'], ['archer', 'mage', 'rogue', 'fighter'],
];

// Is there something to shoot at: a monster within archer range of a standing hero?
export const enemyInReach = (game) => game.heroes.some((h) => !h.fallen
  && game.monsters.some((m) => Math.abs(m.x - h.x) <= CLASSES.archer.range));

// Luck that is the same every time for the same seed.
export function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

// A player who gives everybody the best item found, the squad first, and clears the bag when it is full.
function useGear(game) {
  for (const { cls } of everyone(game)) changeGear(game, (g) => wearBest(g, cls));
  // Lanterns on what the squad wears, the cheapest first, as long as there is gold for ten more like it. Saving some is what most people do.
  for (;;) {
    const next = game.heroes.flatMap(({ gear }) => Object.values(gear)).filter((item) => item && helpsToKindle(item) && canKindle(game, item) && kindlePrice(item).gold * 10 <= game.gold)
      .sort((a, b) => kindlePrice(a).gold - kindlePrice(b).gold)[0];
    if (!next || !changeGear(game, (g) => kindle(g, next.id))) break;
  }
  if (game.bag.length > 35) dismantle(game, game.bag.filter((item) => isWeaker(game, item)).map((item) => item.id)); // also with a special line, as if asked
}

// EXP an hour for the squad on one stage with Repeat on: a trial copy of the game plays it for some minutes.
const PROBE = 8 * 60;
const allExp = (game) => game.heroes.reduce((sum, h) => sum + h.exp + Array.from({ length: h.level - 1 }, (_, i) => expNeeded(i + 1)).reduce((a, b) => a + b, 0), 0);
function expPerHour(game, stage, dt) {
  const copy = newGame(progressOf(game), seeded(stage));
  copy.repeat = true;
  enterStage(copy, stage);
  const before = allExp(copy);
  for (let t = 0; t < PROBE; t += dt) { step(copy, dt); copy.events.length = 0; }
  return ((allExp(copy) - before) / PROBE) * 3600;
}

// The best of the 5 highest cleared stages for EXP. null: nothing is cleared yet.
function bestFarm(game, dt) {
  const stages = Array.from({ length: Math.min(5, game.cleared) }, (_, i) => game.cleared - i);
  const rates = stages.map((stage) => expPerHour(game, stage, dt));
  return stages[rates.indexOf(Math.max(...rates))] ?? null;
}

// Per stage. at: when it was cleared, in hours. drops: items found, wiped tries included. seconds: all time spent, tries that ended in a wipe included. clearTime: only the try that worked.
// back: after every 3 wipes in a row, go back this many stages and play on from there. 0: only ever retry.
// With back, a row still ends when its stage is cleared for the first time, so its seconds and drops hold the replays too.
// train: after going back, repeat that stage until everybody has a new level, then return to the stage that was too hard.
// farm: Repeat on for the best of the 5 highest cleared stages, and one try at the next stage for every new level.
// chests: open every chest as soon as it is full. false: never open one.
// until: stop when the whole squad has this level. untilCleared: stop when this stage is cleared.
// bring: { lineup, level }. Changes to this line-up as soon as all of them have joined and the squad has this level.
// Then brought tells when, at which levels, and after how many more hours the newcomer was within 1 level of the best in the squad.
// uneven: steps differ a little in length, as on a real screen. Without it every try with the same squad goes exactly the same.
// fell: how often each hero fell.
// levelAt: the hours after which the whole squad had each level.
// inReach: % of the time with an enemy in reach. monsters and most: beaten in that last try, and at once on the field.
export function simulate({ minutes = 30, lineup, dt = 1 / 30, gear = false, seed = 1, back = 0, train = false, farm = false, chests = true, until = Infinity, untilCleared = Infinity, bring = null, uneven = false, progress = gear ? sanitise(undefined) : freshProgress() } = {}) {
  if (lineup) progress.lineup = lineup;
  const game = newGame(progress, seeded(seed));
  const rows = [];
  const newRow = () => ({ stage: game.stage, seconds: 0, clearTime: 0, inReach: 0, monsters: 0, most: 0, falls: 0, revives: 0, wipes: 0, drops: 0, lowestHp: 100, levels: '', gold: game.gold });
  const finish = (r) => ({
    ...r, seconds: Math.round(r.seconds), clearTime: Math.round(r.clearTime), inReach: Math.round((r.inReach / r.seconds) * 100),
    gold: game.gold - r.gold, levels: game.heroes.map((h) => h.level).join('/'),
  });
  const lowest = () => Math.min(...game.heroes.map((h) => h.level));
  let row = newRow();
  const wobble = seeded(seed + 1000);
  const levelAt = {};
  const fell = {};
  let wipes = 0;
  let trainUntil = 0;
  let tryAfter = 1; // the farmer tries the next stage above this level
  let trying = true;
  let chestsOpened = 0;
  let brought = null;
  let topLevelAt = null; // hours until everybody is level 60
  const frame = dt;
  const goFarm = () => {
    trying = false;
    const stage = bestFarm(game, frame);
    if (stage === null) return;
    game.repeat = true;
    enterStage(game, stage);
  };
  let t = 0;
  for (; t < minutes * 60 && lowest() < until && game.cleared < untilCleared; t += dt) {
    if (bring && !brought && lowest() >= (bring.level ?? 1) && bring.lineup.every((cls) => everyone(game).some((h) => h.cls === cls))) {
      const newcomer = game.bench.find((h) => bring.lineup.includes(h.cls));
      brought = { newcomer: newcomer.cls, at: t / 3600, squad: game.heroes.map((h) => h.level).join('/'), level: newcomer.level, caughtUpAfter: null };
      changeLineup(game, bring.lineup);
    }
    if (brought && brought.caughtUpAfter === null) {
      const { level } = game.heroes.find((h) => h.cls === brought.newcomer);
      if (level >= Math.max(...game.heroes.map((h) => h.level)) - 1) brought.caughtUpAfter = t / 3600 - brought.at;
    }
    if (chests) callChest(game);
    if (uneven) dt = frame * (0.9 + 0.2 * wobble());
    step(game, dt);
    row.seconds += dt;
    if (!game.chest.here) row.clearTime += dt; // the stage clock stands still too
    if (enemyInReach(game)) row.inReach += dt;
    row.most = Math.max(row.most, game.monsters.length);
    // HP only goes down together with an event, so quiet steps can be skipped.
    if (game.events.length) for (const h of game.heroes) row.lowestHp = Math.min(row.lowestHp, Math.round((h.hp / maxHp(h)) * 100));
    for (const e of takeEvents(game)) {
      if (e.type === 'defeat') row.monsters++;
      if (e.type === 'drop') {
        row.drops++;
        if (gear) useGear(game);
      }
      if (e.type === 'chestopen') {
        chestsOpened++;
        if (gear) useGear(game);
      }
      if (e.type === 'fall') {
        row.falls++;
        fell[e.hero] = (fell[e.hero] ?? 0) + 1;
      }
      if (e.type === 'revive') row.revives++;
      if (e.type === 'wipe') {
        row.wipes++;
        wipes++;
        if (back && e.wipes % 3 === 0) {
          enterStage(game, Math.max(1, e.stage - back));
          if (train) {
            game.repeat = true;
            trainUntil = lowest() + 1;
          }
        }
      }
      if (e.type === 'levelup') levelAt[lowest()] ??= t / 3600;
      if (trainUntil && lowest() >= trainUntil) {
        trainUntil = 0;
        game.repeat = false;
        enterStage(game, Math.min(MAX_STAGE, game.cleared + 1));
      }
      if (e.type === 'levelup' && game.heroes.every((h) => h.level === MAX_LEVEL)) topLevelAt ??= t / 3600;
      if (e.type === 'restart') Object.assign(row, { clearTime: 0, monsters: 0 });
      if (e.type === 'stageclear' && e.stage < row.stage) Object.assign(row, { clearTime: 0, monsters: 0 }); // a replay
      else if (e.type === 'stageclear') {
        rows.push({ at: t / 3600, ...finish(row) });
        row = newRow();
      }
      if (farm && trying && (e.type === 'wipe' || e.type === 'stageclear')) goFarm();
      else if (farm && !trying && e.type === 'stageclear' && lowest() > tryAfter) {
        tryAfter = lowest();
        trying = true;
        game.repeat = false;
        enterStage(game, Math.min(MAX_STAGE, game.cleared + 1));
      }
    }
  }
  return { game, rows, unfinished: finish(row), topLevelAt, levelAt, fell, wipes, chestsOpened, brought, hours: t / 3600 };
}

const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const hours = Number(process.argv[2]) || 6;
  const runs = Number(process.argv[3]) || 20;
  const back = Number(process.argv[4]) || 0;
  for (const lineup of LINEUPS) {
    const plain = simulate({ minutes: hours * 60, lineup });
    const lucky = Array.from({ length: runs }, (_, i) => simulate({ minutes: hours * 60, lineup, gear: true, seed: i + 1 }));
    const returning = back ? lucky.map((_, i) => simulate({ minutes: hours * 60, lineup, gear: true, seed: i + 1, back })) : [];
    console.log(`\n${lineup.join(', ')}. After ${hours} hours without gear: stage ${plain.unfinished.stage}, levels ${plain.unfinished.levels}`);
    // One line per stage. With gear, the middle run counts, and the slowest one is shown too.
    console.table(Array.from({ length: MAX_STAGE }, (_, i) => {
      const old = plain.rows[i];
      const all = lucky.map((run) => run.rows[i]).filter(Boolean);
      if (!all.length) return null;
      const again = returning.map((run) => run.rows[i]).filter(Boolean);
      return {
        stage: i + 1, 'no gear: wipes': old?.wipes ?? '-', 'no gear: hours': old?.at.toFixed(1) ?? '-',
        cleared: `${all.length}/${runs}`, wipes: middle(all.map((r) => r.wipes)), 'most wipes': Math.max(...all.map((r) => r.wipes)),
        minutes: Math.round(middle(all.map((r) => r.seconds)) / 60), 'most minutes': Math.round(Math.max(...all.map((r) => r.seconds)) / 60),
        drops: middle(all.map((r) => r.drops)), levels: all[0].levels, hours: middle(all.map((r) => r.at)).toFixed(1),
        ...(again.length && {
          'back: cleared': `${again.length}/${runs}`, 'back: minutes': Math.round(middle(again.map((r) => r.seconds)) / 60),
          'back: most minutes': Math.round(Math.max(...again.map((r) => r.seconds)) / 60), 'back: hours': middle(again.map((r) => r.at)).toFixed(1),
        }),
      };
    }).filter(Boolean));
  }
}
