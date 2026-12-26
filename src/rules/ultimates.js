// The ultimates: when one is ready, when Auto uses it, and who gets which blow. No drawing. Numbers: data/ultimates.js.
// rules/combat.js runs the fight and does the hits. A new class needs its numbers there, and a line in BLOWS here if none of the ways fits.
// For the screen:
// hero.ult:  { charge, wanted, held, room }. room: what the hero can still earn right now, see most in CHARGE. pause: seconds until the next big moment counts. charge: from 0 to 1. wanted: 0, or a number after a tap that still waits, the smallest goes first.
// game.ulting: null, or the one that goes on, never two at once: { id, hero, at, all, n, x, toX, hits }. at, all: seconds so far and altogether.
//   n: blows so far. x, toX: from where to where the hero, or the next blow, is on the way. The hero itself keeps its place on the road.
//   hits: how many blows each monster has had, by id.
// game.light: null, or { left, all, next, part, by } while the light of the mage heals.
import { CHARGE, ULTIMATE, ULTIMATES } from '../data/ultimates.js';
import { heroStats } from './levels.js';
import { isDown } from './stagger.js';

const NEARLY = 1e-9; // adding up many small steps is never exact

// The ultimate of a class. null: it has none.
export const ultimateOfClass = (cls) => Object.keys(ULTIMATES).find((id) => ULTIMATES[id].cls === cls) ?? null;
// The one a hero has learned. null: none yet.
export function ultimateOf(hero) {
  const id = ultimateOfClass(hero.cls);
  return id && hero.level >= ULTIMATES[id].level ? id : null;
}

// How a hero starts a stage or a raid, and goes on after an ultimate: with an empty bar.
export const restUlt = () => ({ charge: 0, wanted: 0, held: 0, room: CHARGE.most * CHARGE.saved, pause: 0 });

const fill = (hero, amount) => { if (ultimateOf(hero)) hero.ult.charge = Math.min(1, hero.ult.charge + amount * (1 + heroStats(hero).ult)); }; // ult: a line on gear
// The Last Verse of the Chanter, for everybody else.
export const swell = fill;
// For every moment in the fight. anger: from 0 to 1, how badly a hero with rage is hurt.
export function chargeUp(hero, dt, anger = 0) {
  fill(hero, dt / CHARGE.slow);
  hero.ult.pause = Math.max(0, hero.ult.pause - dt);
  hero.ult.room = Math.min(CHARGE.most * CHARGE.saved, hero.ult.room + CHARGE.most * dt);
  if (anger) earn(hero, 'rage', anger * dt);
}
// The hero did something that fills the bar: skill, kill, or a part of the job of the class. times: how often.
export function earn(hero, what, times = 1) {
  const worth = (CHARGE.jobs[hero.cls]?.[what] ?? (what === 'skill' || what === 'kill' ? CHARGE[what] : 0)) * times;
  const amount = Math.min(worth, hero.ult.room);
  hero.ult.room -= amount;
  fill(hero, amount);
}
// A big moment of the whole squad. A knockdown often also stops a wind-up or breaks a shell. All of that together counts once.
const BIG = ['stagger', 'slamstop', 'ringstop', 'shellbreak', 'cooled'];
export const isBig = (event) => BIG.includes(event.type) || (event.type === 'hideout' && !!event.broken);
export function bigMoment(hero) {
  if (hero.ult.pause > 0) return;
  hero.ult.pause = 1;
  fill(hero, CHARGE.big);
}
export const isReady = (hero) => !!ultimateOf(hero) && hero.ult.charge >= 1 - NEARLY;

// near: the monsters in reach. coming: a boss is on its way but not in reach yet. atk: of the hero.
// Whether Auto uses it now. It counts how long it has held a ready one back.
export function goodMoment(hero, near, coming, atk, dt) {
  const { group, worth, almost, hold } = ULTIMATE;
  const boss = near.find((m) => m.boss);
  if (coming && !boss) return false;
  if (!boss && near.length < group) return false;
  if (near.reduce((sum, m) => sum + m.hp, 0) < atk * worth) return false;
  const better = boss && !isDown(boss) && (boss.hiding > 0 || boss.stagger?.fill >= almost);
  if (better && hero.ult.held < hold) {
    hero.ult.held += dt;
    return false;
  }
  return true;
}

export const newRun = (hero, id, target) => ({ id, hero: hero.cls, at: 0, all: ULTIMATES[id].time, n: 0, x: hero.x, toX: target.x, hits: {} });

// While it goes on, nothing can hurt the hero, or the pet that is a part of it. In a fury the hero can be hurt, but cannot fall.
export const inUltimate = (game, hero) => game.ulting?.hero === hero.cls;
export const isUntouchable = (game, { cls, owner, stays }) => {
  if (!game.ulting) return false;
  const { fury, rides } = ULTIMATES[game.ulting.id];
  return cls ? !fury && game.ulting.hero === cls : !!rides && stays && game.ulting.hero === owner;
};
export const furyOf = (game, hero) => (inUltimate(game, hero) ? ULTIMATES[game.ulting.id].fury ?? null : null);

// ---------- the blows ----------

// Everybody in turn, so nobody is left out and a single one gets all. often: how many times as often one is chosen. The closest first.
function inTurn(run, near, often = () => 1) {
  const had = (m) => (run.hits[m.id] ?? 0) / often(m);
  return near.reduce((a, b) => (had(b) < had(a) ? b : a));
}
const suffers = (m) => m.markedFor > 0 || m.cracks > 0;
const middleOf = (near) => near.find((m) => m.boss) ?? near[0];

// What else than a blow in turn, or around the front monster, an ultimate does. (run, its numbers, near, last) gives back a list of
// { target, power, radius, ..., x: the middle of the radius, toX: where it is drawn }. near: monsters in reach, the closest first, never empty.
const BLOWS = {
  // Marked and cracked monsters are cut more often. At the end each cut lights up on whoever has it. Those of the fallen go to the first who still stands.
  thousandShadows(run, u, near, last) {
    if (!last) return [{ ...u, target: inTurn(run, near, (m) => (suffers(m) ? u.more : 1)) }];
    const cuts = near.map((m) => run.hits[m.id] ?? 0);
    cuts[0] += Object.values(run.hits).reduce((a, b) => a + b, 0) - cuts.reduce((a, b) => a + b, 0);
    return near.map((target, i) => ({ ...u.last, target, power: u.last.power * cuts[i] })).filter((blow) => blow.power > 0);
  },
  greatLantern: (run, u, near) => [{ ...u, target: middleOf(near) }],
  // Marked ones first.
  moonfall(run, u, near) {
    const marked = near.filter((m) => m.markedFor > 0);
    return [{ ...u, target: inTurn(run, marked.length ? marked : near) }];
  },
  bloodMoon: (run, u, near) => [{ ...u.last, target: near[0] }],
  stormOfFists: (run, u, near, last) => [last ? { ...u.last, target: middleOf(near) } : { ...u, target: inTurn(run, near) }],
  frogRain: (run, u, near, last) => [last ? { ...u.last, target: middleOf(near) } : { ...u, target: inTurn(run, near) }],
  // From one side to the other and back. The first run brings the ice, the others hurt more on it.
  greatBadger(run, u, near) {
    const xs = near.map((m) => m.x);
    const toX = run.n % 2 ? Math.min(...xs) - u.past : Math.max(...xs) + u.past;
    return [{ ...u, target: near[0], toX, freeze: u.freeze && run.n === 0 }];
  },
};
const around = (run, u, near) => [{ ...u, target: near[0] }];

// Time goes by. Gives back which blow is due now: null, or { n, last }. Ask again until it is null.
export function blowDue(run) {
  const { first, every, count, last } = ULTIMATES[run.id];
  const { n } = run;
  if (n >= count + (last ? 1 : 0)) return null;
  const at = n < count ? first + n * every : last.at;
  if (run.at < at - NEARLY) return null;
  run.n++;
  return { n, last: run.n === count + (last ? 1 : 0), end: n >= count };
}

export function blowsOf(run, { n, end }, near) {
  return (BLOWS[run.id] ?? around)({ ...run, n }, ULTIMATES[run.id], near, end);
}
export const counts = (run, { id }) => { run.hits[id] = (run.hits[id] ?? 0) + 1; };
export const isOver = (run) => run.at >= run.all - NEARLY;
