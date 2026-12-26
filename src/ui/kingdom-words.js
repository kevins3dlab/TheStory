// The words for the kingdom, shared by its page, the news and the bar. No rules and no numbers of our own in here.
import { BAG_SIZE } from '../data/gear.js';
import { RAIDS } from '../data/raids.js';
import { buildingOf } from '../rules/kingdom.js';

export const amount = (n) => Math.floor(n).toLocaleString('en');
export const listed = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words.join(''));
export const nameOf = (id) => buildingOf(id).name;
export const namesOf = (ids) => listed(ids.map(nameOf));
// { wood: 120, stone: 0 } is "120 wood". Empty when there is nothing.
export const goodsWords = (goods) => listed(Object.entries(goods).filter(([, n]) => n > 0).map(([what, n]) => `${amount(n)} ${what}`));

// Rounded up, so it never says 0 while there is something left. 200000 is 4 min.
export function timeWords(ms) {
  const seconds = Math.max(1, Math.ceil(ms / 1000));
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.ceil(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`;
}

// What a building does at this level, in one line.
export function doesWords(id, level) {
  const { perMinute, holds, moreBag, does } = buildingOf(id).levels[level - 1];
  if (does) return does;
  if (id === 'hall') return `the other buildings can go up to level ${level}`;
  const raid = Object.values(RAIDS).find((one) => one.building === id);
  if (raid) return `${raid.name} can be fought up to level ${level}`;
  if (id === 'store') return `${BAG_SIZE + moreBag} places in the bag, and room for ${amount(holds)} wood and ${amount(holds)} stone`;
  return `${perMinute} ${buildingOf(id).makes} a minute, and up to ${amount(holds)} can wait here`;
}

// The news when an upgrade is ready.
export const builtWords = ({ building, level }) => `${nameOf(building)} is now level ${level}: ${doesWords(building, level).split(', and')[0]}.`;

// The news when the boss of a cleared stage leaves something.
export const bundleWords = ({ wood, stone, waits, left }) => `+${amount(wood)} wood, +${amount(stone)} stone.${left ? ` Storehouse and camps are full: ${amount(left)} left behind.` : waits ? ' Storehouse full: the rest waits at the camps.' : ''}`;

const COUNT = ['', 'first', 'second', 'third'];
export const freeWords = (workers, free) => (workers === 1 ? `Your worker is ${free ? 'free' : 'busy'}.` : free ? `${free} of ${workers} workers ${free === 1 ? 'is' : 'are'} free.` : `${workers === 2 ? 'Both' : `All ${workers}`} workers are busy.`);
export const hireWords = (workers, gold) => `Hire a ${COUNT[workers + 1]} worker: ${amount(gold)} gold`;
export const hiredWords = (workers) => `A ${COUNT[workers]} worker has moved in. Now ${workers} buildings can be upgraded at the same time.`;
export const opensWords = (workers, level) => `A ${COUNT[workers + 1]} worker can be hired with ${nameOf('hall')} level ${level}.`;

// Why a building cannot be upgraded, see hurdle in rules/kingdom.js. works: [{ id, left }], the upgrades that are going on, the first to be ready first.
export function whyWords({ kind, level, missing }, works = []) {
  if (kind === 'top') return 'This is the highest level.';
  if (kind === 'busy') return works.length > 1 ? `All workers are busy. The ${nameOf(works[0].id)} is ready first: ${timeWords(works[0].left)} left.` : `The ${nameOf(works[0].id)} is being upgraded: ${timeWords(works[0].left)} left.`;
  if (kind === 'hall') return `Needs ${nameOf('hall')} level ${level}.`;
  if (kind === 'store') return `Needs ${nameOf('store')} level ${level}, to hold that much.`;
  return `Needs ${listed(Object.entries(missing).map(([what, n]) => `${amount(Math.ceil(n))} more ${what}`))}.`;
}
