// The monsters and bosses of the Ember Wood: who draws them, and how big. The drawings are in the files fine-ember-*.js. How a drawing works: see beasts.js.
import { ashCub, ashNose, nineEmbers } from './fine-ember-fox.js';
import { anvil, coalBeetle, furnaceWing, ironShell } from './fine-ember-iron.js';
import { redSwarm, theSmoulder } from './fine-ember-smoke.js';
import { cinderStag } from './fine-ember-stag.js';
import { blackBubble, burningPitch, tarling } from './fine-ember-tar.js';

export const EMBERS = {
  ashCub: { draw: ashCub, scale: 0.86 }, tarling: { draw: tarling, scale: 0.92 }, coalBeetle: { draw: coalBeetle, scale: 0.9 },
  ashNose: { draw: ashNose, scale: 1.9 }, blackBubble: { draw: blackBubble, scale: 2.1 }, furnaceWing: { draw: furnaceWing, scale: 2.05, flies: true }, anvil: { draw: anvil, scale: 1.9 },
  theSmoulder: { draw: theSmoulder, scale: 1.9 }, burningPitch: { draw: burningPitch, scale: 1.8 }, redSwarm: { draw: redSwarm, scale: 1.8, flies: true }, ironShell: { draw: ironShell, scale: 1.85 },
  nineEmbers: { draw: nineEmbers, scale: 1.95 }, cinderStag: { draw: cinderStag, scale: 1.4 },
};
