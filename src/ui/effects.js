// Shows the skill effects. The drawings are in hand/skills.js, hand/skills-more.js, hand/skills-new.js and hand/skills-26.js. Colours and timing come from data/skill-visuals.js.
// Each shape can have these parts, all drawn with the ground at y = 0 and up being negative:
//   cast  - at the hero, when the skill is used       castUnder - the same, but behind everybody
//   shot  - what flies                                hit, hitUnder - where it lands
//   aura  - around the hero for as long as the skill lasts
// d: ctx, t (0 to 1, how far along), color, accent, dir (1 is right), far (distance to the target), radius, time, n (shot number)
// Every part draws a fixed, small number of shapes, so a crowd of effects stays quick to draw.
import { SKILL_VISUALS } from '../data/skill-visuals.js';
import { STARTER_SHAPES } from './hand/skills.js';
import { MORE_SHAPES } from './hand/skills-more.js';
import { NEW_SHAPES } from './hand/skills-new.js';
import { CASTS } from './hand/skills-casts.js';
import { LATE_SHAPES } from './hand/skills-26.js';
import { MONK_SHAPES } from './hand/skills-monk.js';
import { CHANTER_SHAPES } from './hand/skills-chanter.js';

export const SHAPES = { ...STARTER_SHAPES, ...MORE_SHAPES, ...NEW_SHAPES, ...LATE_SHAPES, ...MONK_SHAPES, ...CHANTER_SHAPES }; // the four starters, the heroes who join later, the skills at level 16 and 26, the monk and the Chanter
for (const [shape, parts] of Object.entries(CASTS)) SHAPES[shape] = { ...SHAPES[shape], ...parts }; // what is seen at the hero for skills that had nothing there

export const visualOf = (id) => SKILL_VISUALS[id];
export const partOf = (id, part) => SHAPES[SKILL_VISUALS[id].shape][part];
export const fromSky = (id) => !!SHAPES[SKILL_VISUALS[id].shape].sky;

// Draws one part at the current position. calm is for people who asked for less motion: the shape stands still and fades,
// and a shot flies without spinning or wobbling.
export function drawPart(ctx, id, part, d, calm = false) {
  const draw = partOf(id, part);
  if (!draw) return;
  const { color, accent } = SKILL_VISUALS[id];
  const fades = part !== 'shot' && part !== 'aura';
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  if (fades) ctx.globalAlpha = Math.min(1, (1 - d.t) * 5) * (calm ? 0.65 : 1); // solid, gone only at the very end
  if (d.dir === -1) ctx.scale(-1, 1);
  const still = calm ? { t: fades ? 0.45 : 0, time: 0 } : {};
  draw({ ctx, color, accent, n: 0, dir: 1, far: 0, radius: 0, time: 0, ...d, ...still });
  ctx.restore();
}
