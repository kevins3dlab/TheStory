// What the squad does while the game is closed: the same fights with the same rules, only fewer of them. Nothing here is a guess,
// so it gets past a boss exactly when it is strong enough. The server runs this, see server/away.js.
import { ENERGY } from '../data/energy.js';
import { RANKS } from '../data/gear.js';
import { MAX_DT, enterStage, newGame, progressOf, step, takeEvents } from './combat.js';
import { putInBag } from './gear.js';
import { everyone } from './heroes.js';

const LOST = 2; // times in a row, then the squad goes back a stage
const PRACTICE = 600; // seconds of farming there before it tries again
const order = Object.keys(RANKS);
const rankOf = (item) => order.indexOf(item.rank);

// minutes: how long nobody was there, as far as the energy goes. Gives back { progress, report }.
export function farmAway(progress, minutes, random = Math.random) {
  const game = newGame(progress, random);
  takeEvents(game);
  const { repeat, auto, stage: home } = game;
  const before = { gold: game.gold, oil: game.oil, cleared: game.cleared, next: game.nextItem, levels: levelsOf(game) };
  game.auto = true;
  const left = [];
  let found = 0;
  const melted = { count: 0, dust: 0 };
  let back = 0; // seconds of farming until the squad returns to the stage that was too hard
  let hard = home;
  for (let time = minutes * 60 * ENERGY.speed; time > 0; time -= MAX_DT) {
    step(game, MAX_DT);
    for (const event of takeEvents(game)) {
      if (event.type === 'drop') {
        found++;
        if (event.left) left.push(event.item);
      }
      if (event.type === 'melt') { melted.count++; melted.dust += event.dust; }
    }
    if (back > 0 && game.wipes < LOST) {
      back -= MAX_DT;
      if (back <= 0) { game.repeat = repeat; enterStage(game, hard); }
    } else if (game.wipes >= LOST && game.stage > 1) {
      if (back <= 0) hard = game.stage; // lost there too: one more stage back
      back = PRACTICE;
      enterStage(game, game.stage - 1);
      game.repeat = true;
    }
  }
  if (back > 0) enterStage(game, hard);
  Object.assign(game, { repeat, auto });
  const lost = keepTheBest(game, left, before.next);
  const ranks = {};
  for (const { id, rank } of game.bag) if (id >= before.next) ranks[rank] = (ranks[rank] ?? 0) + 1;
  const now = levelsOf(game);
  return {
    progress: progressOf(game),
    report: {
      gold: game.gold - before.gold, oil: game.oil - before.oil, from: home, stage: game.stage, cleared: game.cleared - before.cleared, found, lost, ranks, melted,
      levels: Object.entries(now).filter(([cls, level]) => level > (before.levels[cls] ?? level)).map(([cls, level]) => [cls, before.levels[cls], level]),
    },
  };
}

const levelsOf = (game) => Object.fromEntries(everyone(game).map(({ cls, level }) => [cls, level]));

// With a full bag, a better find takes the place of a worse one from the same time away. What the player had before is never touched.
// Gives back how many were left behind.
function keepTheBest(game, left, next) {
  for (const item of [...left].sort((a, b) => rankOf(b) - rankOf(a))) {
    const worst = game.bag.filter(({ id }) => id >= next).sort((a, b) => rankOf(a) - rankOf(b))[0];
    if (!worst || rankOf(worst) >= rankOf(item)) break;
    game.bag = game.bag.filter((one) => one !== worst);
    putInBag(game, item, true);
  }
  return left.length;
}
