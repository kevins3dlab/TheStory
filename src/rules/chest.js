// Chest rules: filling the gauge, asking for the chest, and what is in it. rules/combat.js decides when it stands on the road.
// Saved: count (monsters so far), exp (what those monsters gave a standing hero) and stage (where the gauge became full, null until then).
// Not saved: called (the player pressed the button) and here (the chest on the road, or null).
import { CHEST } from '../data/chest.js';
import { MONSTERS } from '../data/monsters.js';
import { bagFull, joinedOf, putInBag, rollDrop, squadOf } from './gear.js';
import { monsterExp } from './levels.js';

export const emptyChest = () => ({ count: 0, exp: 0, stage: null });
export const savedChest = ({ count, exp, stage }) => ({ count, exp, stage });

const isFull = (chest) => chest.count >= CHEST.full;

// The most EXP this many monsters can give, on any stage up to this one.
const best = (stage) => Math.max(...Object.keys(MONSTERS).map((kind) => Math.round(monsterExp(kind, stage))));
export const mostExp = (count, stage) => count * best(stage);

// Every monster counts, until the gauge is full.
export function fillChest(game, exp) {
  const { chest } = game;
  if (isFull(chest)) return;
  chest.count++;
  chest.exp += exp;
  if (isFull(chest)) chest.stage = game.stage;
}

// What the button shows: 'filling', 'bagfull', 'coming' or 'ready'.
export function chestState(game) {
  if (!isFull(game.chest)) return 'filling';
  if (bagFull(game)) return 'bagfull';
  return game.chest.called ? 'coming' : 'ready';
}

// Rounded down, so it never says 100 before the chest is ready.
export const chestPercent = (game) => Math.floor((game.chest.count / CHEST.full) * 100);

// The player presses the button. Only 'ready' changes anything. Gives back the state from before the press.
export function callChest(game) {
  const state = chestState(game);
  if (state === 'ready') game.chest.called = true;
  return state;
}

// Takes everything out and starts a new gauge, all at once. Gives back { exp, item }.
// With a full bag it changes nothing but sends the chest away, and gives back null. The gauge stays full and the wish
// stays, so it comes again after the first fight won with room in the bag.
export function openChest(game) {
  const { exp, stage } = game.chest;
  game.chest.here = null;
  if (bagFull(game)) return null;
  const item = putInBag(game, rollDrop(stage, true, game.random, joinedOf(game), squadOf(game)));
  game.chest = { ...emptyChest(), called: false, here: null };
  return { exp: Math.round(exp * CHEST.share), item };
}
