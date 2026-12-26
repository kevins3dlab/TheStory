// Energy, and farming while the game is closed. The server keeps the energy next to the progress and never takes it from the page.
import { Worker } from 'node:worker_threads';
import { ENERGY } from '../src/data/energy.js';

const HALF_HOUR = ENERGY.minutes * 60_000;
const BREAK = 5 * 60_000; // milliseconds: a page that is open saves far more often than this
const PATIENCE = 45_000;
const within = (v, most, other) => (Number.isFinite(v) ? Math.min(Math.max(v, 0), most) : other);

// count: the energy. part: seconds played towards the next one. owed: milliseconds away that were not farmed yet.
// report: what the last time away gave, until the page has saved once and so must have shown it.
export function cleanEnergy(raw) {
  const from = typeof raw === 'object' && raw !== null ? raw : {};
  return {
    count: Math.floor(within(from.count, ENERGY.most, ENERGY.start)), part: within(from.part, ENERGY.play, 0),
    owed: within(from.owed, 365 * 48 * HALF_HOUR, 0), report: typeof from.report === 'object' ? from.report : null,
  };
}

// A page saved. gap: milliseconds since the save before. same: by the same page, so it was open all the time.
export function afterSave(energy, gap, same) {
  const next = { ...energy, report: null };
  if (!same) next.owed += Math.max(0, gap);
  else {
    next.part += within(gap, BREAK, 0) / 1000;
    while (next.part >= ENERGY.play) { next.part -= ENERGY.play; next.count++; }
    if (next.count >= ENERGY.most) Object.assign(next, { count: ENERGY.most, part: 0 });
  }
  return next;
}

// Whole half hours that nobody was there.
export const halvesAway = (energy, gap) => Math.floor((energy.owed + Math.max(0, gap)) / HALF_HOUR);

// The energy after that time away. What is left of a half hour stays for the next time.
export function spend(energy, gap) {
  const halves = halvesAway(energy, gap);
  const used = Math.min(halves, energy.count);
  return { halves, used, energy: { ...energy, count: energy.count - used, owed: (energy.owed + Math.max(0, gap)) % HALF_HOUR, report: null } };
}

// The fights take this computer a few seconds, so they run beside the server and one after the other.
let line = Promise.resolve();
export function farm(progress, minutes) {
  const turn = line.then(() => new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./away-worker.js', import.meta.url), { workerData: { progress, minutes } });
    const timer = setTimeout(() => { reject(new Error('farming took too long')); worker.terminate(); }, PATIENCE);
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', () => { clearTimeout(timer); reject(new Error('farming ended early')); }); // after a message this does nothing
  }));
  line = turn.catch(() => {});
  return turn;
}
