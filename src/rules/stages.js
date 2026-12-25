// Stage names, who fights there, which stages are open, and clear times. Inside the game a stage is always a number from 1 to 30.
import { AREAS, AREA_MONSTERS, STAGES_PER_AREA } from '../data/areas.js';
import { STAGE_BOSSES } from '../data/bosses.js';
import { MAX_STAGE } from '../data/monsters.js';

export const MAX_TIME = 24 * 60 * 60; // seconds. A clear time above this is not believed

// Areas and places count from 1, so stage 11 is area 2, place 1.
export const areaOf = (stage) => Math.ceil(stage / STAGES_PER_AREA);
export const placeOf = (stage) => stage - (areaOf(stage) - 1) * STAGES_PER_AREA;
export const stageAt = (area, place) => (area - 1) * STAGES_PER_AREA + place;
export const areaName = (stage) => AREAS[areaOf(stage) - 1];
// Which monster does this job on a stage: small, thick, fast, armored or boss.
export const kindAt = (job, stage) => (job === 'boss' ? STAGE_BOSSES[stage - 1] : AREA_MONSTERS[areaOf(stage) - 1][job]);
// The only way to show a stage: 11 is 2-1.
export const stageName = (stage) => `${areaOf(stage)}-${placeOf(stage)}`;

// Everything cleared can be played again, and so can the first stage after that.
export const isOpen = (cleared, stage) => Number.isInteger(stage) && stage >= 1 && stage <= Math.min(MAX_STAGE, cleared + 1);

// Times are kept in tenths of a second. null means that the time is not known.
export const roundTime = (seconds) => (seconds === null ? null : Math.round(seconds * 10) / 10);
export const isTime = (v) => Number.isFinite(v) && v > 0 && v <= MAX_TIME;

// 92.44 is 1:32.4.
export function timeText(seconds) {
  const tenths = Math.round(seconds * 10);
  return `${Math.floor(tenths / 600)}:${((tenths % 600) / 10).toFixed(1).padStart(4, '0')}`;
}
