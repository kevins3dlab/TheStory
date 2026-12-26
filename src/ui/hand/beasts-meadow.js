// The monsters and bosses of the Sunken Meadow. How a drawing works: see beasts.js.
import { mudCrab, pinch, twoClawTom } from './fine-meadow-crabs.js';
import { ladyLongleg, marshHeron } from './fine-meadow-herons.js';
import { bogSnail, movingHill, slowHilda } from './fine-meadow-snails.js';
import { greyFisher, stormHeron } from './fine-meadow-storm.js';
import { bogmaw, deepPuddle, rainBaron } from './fine-meadow-deep.js';

export const MEADOW = {
  mudCrab: { draw: mudCrab, scale: 0.86 }, marshHeron: { draw: marshHeron, scale: 0.88 }, bogSnail: { draw: bogSnail, scale: 0.94 },
  pinch: { draw: pinch, scale: 1.95 }, ladyLongleg: { draw: ladyLongleg, scale: 1.65 }, slowHilda: { draw: slowHilda, scale: 2 }, deepPuddle: { draw: deepPuddle, scale: 2.3 },
  twoClawTom: { draw: twoClawTom, scale: 2.1 }, greyFisher: { draw: greyFisher, scale: 1.95 }, rainBaron: { draw: rainBaron, scale: 2.2 }, movingHill: { draw: movingHill, scale: 1.95 },
  stormHeron: { draw: stormHeron, scale: 1.85 }, bogmaw: { draw: bogmaw, scale: 2.25 },
};
