// The areas of the map, in order. Names only. The numbers of the monsters are in monsters.js.
export const AREAS = ['Lantern Road', 'Sunken Meadow', 'Ember Wood'];
export const STAGES_PER_AREA = 10; // the last one is the boss stage
// Who does which job in the fights of each area.
export const AREA_MONSTERS = [
  { small: 'mossling', thick: 'puddlekin', fast: 'cinderBat', armored: 'bramblehog' },
  { small: 'mudCrab', thick: 'puddlekin', fast: 'marshHeron', armored: 'bogSnail' },
  { small: 'ashCub', thick: 'tarling', fast: 'cinderBat', armored: 'coalBeetle' },
];
