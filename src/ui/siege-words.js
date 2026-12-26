// The words for the raids on camps, shared by their page and the kingdom. No rules in here.
import { CLASSES } from '../data/classes.js';
import { CAMPS, SIEGE_AGAIN, SIEGE_OPENS } from '../data/siege.js';
import { campOf } from '../rules/siege-progress.js';
import { stageName } from '../rules/stages.js';
import { goodsWords, nameOf, timeWords } from './kingdom-words.js';

const MANY = { militia: 'Militia', slinger: 'Slingers', shieldbearer: 'Shieldbearers', wallbreaker: 'Wallbreakers' };

// What opens a kind of warrior.
export const ARMY_HURDLE = { militia: '', slinger: '', shieldbearer: 'Opens with level 2 of the Barracks.', wallbreaker: 'Opens with level 3 of the Barracks.' };
export const armyWords = (all, most) => `${all} of ${most} groups.${all < most ? ` There is room for ${most - all} more.` : ''} A better Camp holds more, the Training Yard and the Lantern Hall make them stronger.`;

// The things to throw. tap: what to do. used: said afterwards.
export const ITEMS = {
  lantern: { name: 'Healing Lantern', about: 'Heals everybody in its light. Once in each raid.', hurdle: `Won with the first lantern of ${campOf('tollBend').name}.`, tap: 'tap the ground, anywhere you like.', used: 'The lantern shines. Everybody in its light is healed.' },
  horn: { name: 'War Horn', about: 'Everybody near it is faster and hits more often. Once in each raid.', hurdle: `Won with the first lantern of ${campOf('crowhold').name}.`, tap: 'tap the ground, anywhere you like.', used: 'The horn sounds. Forward!' },
};

// 180 is 3:00.
export const clockWords = (left) => { const s = Math.ceil(left); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function hurdleWords({ cleared }, id) {
  if (cleared < SIEGE_OPENS.stage) return `Opens after stage ${stageName(SIEGE_OPENS.stage)}.`;
  return `Opens with the first lantern of ${CAMPS[CAMPS.findIndex((camp) => camp.id === id) - 1].name}.`;
}

// What there is to win here now.
export function giftWords({ kingdom: { sieges } }, id) {
  const { reward } = campOf(id), best = sieges.best[id] ?? 0;
  if (best < 3) return `Each new lantern brings ${goodsWords(reward)}. One for half of the camp, one for its Lantern Hall, one for everything.`;
  const small = Object.fromEntries(Object.entries(reward).map(([what, n]) => [what, Math.round(n * SIEGE_AGAIN.small)]));
  const left = Math.max(0, SIEGE_AGAIN.times - sieges.again);
  return `You have all three lanterns. Winning again brings ${goodsWords(small)} for each one, ${left ? `${left} more ${left === 1 ? 'time' : 'times'} this hour` : `again in ${timeWords(sieges.wait * 1000)} of play`}.`;
}

export function groupWords(what, waiting) {
  const { heroes, ...groups } = waiting;
  const left = Object.values(groups).reduce((sum, n) => sum + n, 0);
  const still = [left && `${left} ${left === 1 ? 'group' : 'groups'}`, heroes && `${heroes} ${heroes === 1 ? 'hero' : 'heroes'}`].filter(Boolean).join(' and ');
  return `${what === 'heroes' ? 'The squad goes in' : CLASSES[what] ? `${CLASSES[what].name} goes in` : `${MANY[what]} go in`}. ${still ? `${still} left.` : 'Everybody is in the fight.'}`;
}

export const endWords = ({ why, lanterns }) => ({
  all: 'The whole camp has fallen!',
  nobody: lanterns ? 'Your army has fallen, but not for nothing.' : 'Your army has fallen.',
  time: lanterns ? 'Time is up. Well fought!' : 'Time is up.',
  left: 'You called your army back.',
})[why];

// After a test of the own kingdom. Nothing is won, so it says what to look at. kind: a building that fell.
export const testWords = ({ over, buildings }) => {
  if (over.why === 'left' && !over.lanterns) return 'You called your army back.';
  if (over.why === 'all') return 'Your whole kingdom would have fallen.';
  if (buildings.some((one) => one.kind === 'hall' && one.fallen)) return 'They would have taken your Lantern Hall.';
  return over.lanterns ? 'Half of your kingdom would have fallen, but the Lantern Hall stands.' : 'Your defence held!';
};
export function weakWords({ firsts: { wall, building }, walls }) {
  const first = building && `First to fall: the ${nameOf(building.from)}, after ${clockWords(building.time)}.`;
  const hole = wall ? `The wall broke for the first time after ${clockWords(wall.time)}. On the way back you see where.` : walls.length ? 'Nobody broke through the wall.' : 'There is no wall in the way. Walls lead attackers past your towers.';
  return ['Nothing is broken for real.', first, hole].filter(Boolean).join(' ');
}

// paid: see paySiege in rules/siege-reward.js. opens: the name of a camp that is open now.
export function gotWords({ lanterns, fresh, wood, stone, gold, waits, left }, opens) {
  const goods = goodsWords({ wood, stone, gold });
  const words = [];
  if (goods) words.push(`${fresh ? `${fresh === 1 ? 'A new lantern' : `${fresh} new lanterns`}: ` : ''}+${goods}.`);
  else words.push(lanterns ? 'No reward this time. The small rewards of this hour are used up.' : 'No lantern yet. Try another side, with the Militia first to keep the towers busy.');
  if (left) words.push('The storehouse is full, so some of it was left behind.');
  else if (waits) words.push('Some of it waits at the camps of your kingdom.');
  if (opens) words.push(`${opens} is open now!`);
  return words.join(' ');
}
