// What the gear buttons do: change the game by the rules, save at once, and pass on what the rules answered.
import { changeGear } from './rules/combat.js';
import { dismantle, takeOff, wear, wearBest } from './rules/gear.js';

// getGame() is the running game. save() stores it.
export function createGearActions(getGame, save) {
  const change = (rule) => (...choice) => {
    const result = changeGear(getGame(), (game) => rule(game, ...choice));
    save();
    return result;
  };
  return { onWear: change(wear), onTakeOff: change(takeOff), onWearBest: change(wearBest), onDismantle: change(dismantle) };
}
