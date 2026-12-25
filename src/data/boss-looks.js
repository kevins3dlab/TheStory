// How the giant bosses look: which small monster they are (like), how much bigger (size), what they wear, and the colour they are dyed in.
// strong: how much of that colour, from 0 to 1. The bosses of the Lantern Road are drawn by hand in src/ui/hand/beasts.js; Bogmaw and the Cinder Stag have pictures of their own too. The rules are in bosses.js.
const giant = (like, wears, dye, strong = 0.6, size = 2.3) => ({ like, wears, dye, strong, size });
export const BOSS_LOOKS = {
  pinch: giant('mudCrab', 'reeds', '#c8694a', 0),
  ladyLongleg: giant('marshHeron', 'plume', '#c06a9c', 0.55, 1.9),
  slowHilda: giant('bogSnail', 'candles', '#d08a4a', 0.45),
  deepPuddle: giant('puddlekin', 'skull', '#2a4a9a', 0.75, 2.5),
  twoClawTom: giant('mudCrab', 'horns', '#4a7fb0', 0.8, 2.5),
  greyFisher: giant('marshHeron', 'spikes', '#8a8a8a', 0.8, 2.05),
  rainBaron: giant('puddlekin', 'helm', '#8fa6b8', 0.7, 2.5),
  movingHill: giant('bogSnail', 'mushrooms', '#5f9244', 0.45, 2.7),
  stormHeron: giant('marshHeron', 'crown', '#4a4fc0', 0.65, 2.15),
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
