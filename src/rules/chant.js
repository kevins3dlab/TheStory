// The chants of the Chanter and the Rhythm: which one sounds, how strong it is, and which one comes next. No drawing. Numbers: CHANTS and rhythm in data/passives.js.
// rules/combat.js decides when things happen, and rules/siege.js in a raid. Both keep the same on the game, or on the siege:
//   chant: null while no Chanter stands, or { id, old, beats, full }. id: wind, ember or stone. old: null, or { id, left }: the one before, which still
//     goes on after Change of Tune. beats: how many the Rhythm has now, from 0. full: seconds left of a full Rhythm, or 0
//   verse: seconds left of The Last Verse, or 0. voice: the same for Second Voice
import { CHANTS, CHOICE, PASSIVES } from '../data/passives.js';

const ROW = Object.keys(CHANTS);

export const newChant = (id) => ({ id, old: null, beats: 0, full: 0 });
export const noChant = () => ({ chant: null, verse: 0, voice: 0 });

// Every chant that can be heard right now.
export const sounding = ({ chant, verse }) => (!chant ? [] : verse > 0 ? ROW : chant.old ? [chant.id, chant.old.id] : [chant.id]);

// What they do for the squad, as parts: faster attacks, more damage, less damage taken.
export function chantBonus(world) {
  const sum = { faster: 0, more: 0, less: 0 };
  const times = world.chant?.full > 0 ? PASSIVES.rhythm.times : 1;
  for (const id of sounding(world)) for (const what in sum) sum[what] += (CHANTS[id][what] ?? 0) * times;
  return sum;
}

// heroes: those who stand. now: the chant that sounds. Once it is Stone the squad has to be well again before it counts as fine, so it does not flicker.
export function isHurt(heroes, partOf, now) {
  const part = heroes.reduce((sum, hero) => sum + partOf(hero), 0) / heroes.length;
  return part < (now === 'stone' ? CHOICE.fine : CHOICE.hurt);
}
// The best first.
const fitting = (hurt, boss) => (hurt ? ['stone'] : boss ? ['ember', 'wind'] : ['wind', 'ember']);
export const bestChant = (hurt, boss) => fitting(hurt, boss)[0];
// For Change of Tune: the best one that does not sound already. null: the squad is hurt, and Stone sounds. tapped: just the next in the row.
export const nextChant = ({ id }, hurt, boss, tapped) =>
  (tapped ? ROW[(ROW.indexOf(id) + 1) % ROW.length] : fitting(hurt, boss).find((one) => one !== id) ?? null);

// keep: seconds the old one goes on. 0: it is gone at once.
export function changeChant(chant, id, keep = 0) {
  Object.assign(chant, { id, old: keep ? { id: chant.id, left: keep } : null });
}

// One beat. Returns true if that makes the Rhythm full. Not while it is full: then the count waits, or a quick squad would never be without it.
export function addBeat(chant) {
  const { beats, time } = PASSIVES.rhythm;
  if (++chant.beats < beats) return false;
  Object.assign(chant, { beats: 0, full: time });
  return true;
}

const NEARLY = 1e-9; // adding up many small steps is never exact
const less = (left, dt) => (left - dt > NEARLY ? left - dt : 0);
export function fadeChant(world, dt) {
  const { chant } = world;
  world.verse = less(world.verse, dt);
  world.voice = less(world.voice, dt);
  chant.full = less(chant.full, dt);
  if (chant.old && !(chant.old.left = less(chant.old.left, dt))) chant.old = null;
}
