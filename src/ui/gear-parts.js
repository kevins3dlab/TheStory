// Pieces of page about gear that the bag, the Characters page and the news line share.
// Every word comes from the data files. From an item only its numbers and known keys are used, never text.
import { CLASSES } from '../data/classes.js';
import { GEAR, GEAR_SLOTS, RANKS, TIERS } from '../data/gear.js';
import { bonusOf, slotOf } from '../rules/gear.js';
import { drawGearIcon } from './gear-icons.js';
import { keepDrawn } from './skill-icons.js';

export const nameOf = (item) => `${RANKS[item.rank].name} ${TIERS[item.tier - 1].name} ${GEAR[item.type].name}`;
export const percent = (part) => `${Math.round(part * 100)}%`;

// What an item does, such as "+24% HP".
export function effectOf(item) {
  const { stat, about } = GEAR_SLOTS[slotOf(item)];
  return `${stat === 'block' ? '' : '+'}${percent(bonusOf(item))} ${about}`;
}

// The icon with a border for the rank and the tier number in the corner.
export const iconOf = (item) =>
  `<span class="gear-icon rank-${item.rank}"><canvas data-gear="${item.type}" aria-hidden="true"></canvas><b><span class="unseen">Tier </span>${Number(item.tier)}</b></span>`;

export function drawGearIcons(root) {
  for (const canvas of root.querySelectorAll('canvas[data-gear]')) keepDrawn(canvas, (c) => drawGearIcon(c, c.dataset.gear));
}

// The four slots of one hero, each with a button to take the item off. page keeps the ids apart.
export const wornGear = (hero, page, full) => `<ul class="worn" aria-label="Worn by the ${CLASSES[hero.cls].name}">${Object.entries(GEAR_SLOTS).map(([slot, { name }]) => {
  const item = hero.gear[slot];
  if (!item) return `<li class="slot empty">${name}: empty</li>`;
  return `<li class="slot">${iconOf(item)}<span class="words"><strong>${nameOf(item)}</strong><small>${effectOf(item)}</small></span>
    <button type="button" id="${page}-off-${slot}" data-do="takeOff" data-value="${slot}" aria-label="Take off ${nameOf(item)}"${full ? ' disabled title="The bag is full"' : ''}>Take off</button></li>`;
}).join('')}</ul>`;

// The words for a few drops at once.
export function found(drops) {
  const kept = drops.filter((e) => !e.left).map((e) => nameOf(e.item));
  const left = drops.filter((e) => e.left).map((e) => nameOf(e.item));
  const list = (names) => (names.length > 2 ? `${names.length} items` : names.join(' and '));
  return [kept.length && `Found ${list(kept)}.`, left.length && `Bag full! Left behind: ${list(left)}.`].filter(Boolean).join(' ');
}
