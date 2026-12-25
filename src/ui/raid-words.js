// The words for a boss raid, shared by the Kingdom page, the Fight page and the news. No rules and no numbers of our own in here.
import { CLASSES } from '../data/classes.js';
import { TIERS } from '../data/gear.js';
import { RAIDS } from '../data/raids.js';
import { rewardOf } from '../rules/raid.js';
import { timeText } from '../rules/stages.js';
import { nameOf as itemName } from './gear-parts.js';
import { goodsWords, timeWords } from './kingdom-words.js';

export const raidTitle = (id, level) => `${RAIDS[id].name}, level ${level}`;
export const FAR = 5; // so many levels under the ones a raid is made for is far too low

// What a win gives right now, and when it gives more.
export function givesWords(raids, id, level) {
  const { full, wood, stone, gold } = rewardOf(raids, id, level);
  const { tier } = RAIDS[id].levels[level - 1];
  if (full) return `A win gives ${goodsWords({ wood, stone, gold })}, and one item: tier ${tier}, ${TIERS[tier - 1].name}, Epic or better.`;
  return `A win gives ${goodsWords({ wood, stone, gold })} now. The full reward gives a lot more, and one item.`;
}
// bagFull: there is no room for an item right now.
export function readyWords({ wait, owed }, bagFull) {
  if (owed) return 'The item of your last win is waiting: make room in the bag. The next full reward comes after that.';
  if (wait > 0) return `Full reward in ${timeWords(wait * 1000)} of play.`;
  return `The full reward is ready.${bagFull ? ' But the bag is full: the item has to wait until you make room.' : ''}`;
}

export const tooLow = (heroes, id, level) => heroes.filter((h) => h.level <= RAIDS[id].levels[level - 1].heroes - FAR);
export function squadWords(heroes, id, level) {
  const low = tooLow(heroes, id, level).length;
  return `Your squad: ${heroes.map((h) => `${CLASSES[h.cls].name} ${h.level}`).join(', ')}.${low ? ' Far too low for this level.' : ''}`;
}

// What came home, after a win.
export function gainedWords({ full, wood, stone, gold, waits, left, item, kept }) {
  return [
    `You got ${goodsWords({ wood, stone, gold })}${item ? `, and ${itemName(item)}` : ''}.`,
    left ? `Storehouse and camps are full: ${left.toLocaleString('en')} left behind.` : waits ? 'Storehouse full: the rest waits at the camps.' : '',
    kept ? 'The bag is full: the item waits until you make room.' : '',
    full ? '' : 'The full reward was not ready yet.',
  ].filter(Boolean).join(' ');
}
export const wonWords = ({ time, newBest }) => `Won in ${timeText(time)}${newBest ? ', a new best time' : ''}!`;
export const lostWords = ({ part }) => `Lost. The bell had ${Math.max(1, Math.ceil(part * 100))}% of its HP left.`;

// After a loss: the one thing that would have helped the most.
const times = (n) => (n === 1 ? 'once' : `${n} times`);
export function tipWords({ level, part = 0, rings, stopped, shells, broken }, heroes, id) {
  if (tooLow(heroes, id, level).length) return `This level is made for heroes around level ${RAIDS[id].levels[level - 1].heroes}. Come back stronger, or try a lower level.`;
  if (rings && rings >= stopped) return `It rang ${times(rings)}. A daze or ice stops it. Keep such a skill on Manual for that moment.`;
  if (shells > broken) return `Its shell stayed whole ${times(shells - broken)}. Cracks break it, poison and bleeding go through.`;
  if (part > 0.4) return 'It was still too strong. Better gear, more levels or a healer will help.';
  return 'You were close. Better gear or a healer may be enough.';
}
