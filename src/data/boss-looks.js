// How the giant bosses look: which small monster they are (like), how much bigger (size), what they wear, and the colour they are dyed in.
// strong: how much of that colour, from 0 to 1. Only for the Ember Wood: the bosses of the Lantern Road and the Sunken Meadow are drawn by hand in src/ui/hand, and the Cinder Stag has a picture of its own. The rules are in bosses.js.
const giant = (like, wears, dye, strong = 0.6, size = 2.3) => ({ like, wears, dye, strong, size });
export const BOSS_LOOKS = {
  ashNose: giant('ashCub', 'horns', '#6b6577', 0),
  blackBubble: giant('tarling', 'candles', '#4a8a5a', 0.6),
  furnaceWing: giant('cinderBat', 'flames', '#d0432a', 0.7),
  anvil: giant('coalBeetle', 'helm', '#6f86a8', 0.6, 2.4),
  theSmoulder: giant('ashCub', 'skull', '#b0583a', 0.6, 2.5),
  burningPitch: giant('tarling', 'flames', '#a83a3a', 0.6, 2.5),
  redSwarm: giant('cinderBat', 'crown', '#b02a5a', 0.75, 2.4),
  ironShell: giant('coalBeetle', 'spikes', '#9a8a5a', 0.65, 2.6),
  nineEmbers: giant('ashCub', 'flames', '#e8d8c0', 0.5, 2.6),
};
