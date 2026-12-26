// Pieces of page about gear that the bag, the page of a hero and the news line share.
// Every word comes from the data files. From an item only its numbers and known keys are used, never text.
import { CLASSES } from '../data/classes.js';
import { ACCESSORIES, GEAR, GEAR_SLOTS, RANKS, TIERS } from '../data/gear.js';
import { FAMILIES, LINES, SPECIALS } from '../data/gear-lines.js';
import { LANTERNS } from '../data/kindle.js';
import { litOf } from '../rules/kindle.js';
import { bonusOf, slotOf } from '../rules/gear.js';
import { stageName } from '../rules/stages.js';
import { isSpecial, lineSums, specialOf, squadSums, valueOf } from '../rules/gear-lines.js';
import { drawGearIcon, keepDrawn } from './skill-icons.js';

export const shortName = (item) => `${TIERS[item.tier - 1].name} ${GEAR[item.type].name}${item.lit ? ` +${Number(item.lit)}` : ''}`;
export const nameOf = (item) => `${RANKS[item.rank].name} ${shortName(item)}`;
export const percent = (part) => `${Math.round(part * 100)}%`;
// From rules/gear.js, compare: how much better in %, below 0 for worse. Never 0 if there is a difference.
export const howMuch = (more) => Math.sign(more) * Math.max(more ? 0.1 : 0, Math.abs(Math.round((Math.exp(more) - 1) * 1000) / 10));
export const exact = (part) => `${Math.round(part * 1000) / 10}%`; // 3.5%

// What an item does, such as "+24% HP".
export function effectOf(item) {
  const { stat, about } = GEAR_SLOTS[slotOf(item)];
  return `${stat === 'block' ? '' : '+'}${percent(bonusOf(item))} ${about}`;
}

const LANTERN = '<svg viewBox="0 0 20 26"><path class="ring" d="M7 6a3 3 0 0 1 6 0"/><path class="cap" d="M4.500 9.500 7 6h6l2.500 3.500z"/><path class="glass" d="M5 9.500h10l1 10H4z"/><path class="fire" d="M10 11c3 3 2.600 7 0 7s-3-4 0-7z"/><path class="cap" d="M3.500 19.500h13v3h-13z"/></svg>';
// The row of lanterns of an item. fresh: how many were lit just now.
export const lanternRow = (item, fresh = 0) => `<span class="lanterns"><span class="unseen">${litOf(item)} of ${LANTERNS.most} lanterns are lit</span>${Array.from({ length: LANTERNS.most }, (_, i) => `<i aria-hidden="true" class="${i < litOf(item) ? 'lit' : ''}${i < litOf(item) && i >= litOf(item) - fresh ? ' fresh' : ''}">${LANTERN}</i>`).join('')}</span>`;

// ---------- bonus lines ----------

// Who can wear a piece of armor: "Heavy". '' for weapons, which say it by themselves.
export const familyName = ({ family }) => (family ? FAMILIES[family].name : '');
export const wearersOf = (family) => Object.values(CLASSES).filter((one) => one.family === family).map((one) => one.name);

export const PIPS = 5;
export const pipsOf = (roll) => Math.min(PIPS, 1 + Math.floor(roll * PIPS));
// How good a roll is: up to 5 small marks, and words for a screen reader.
const quality = (roll) => `<i class="pips" aria-hidden="true">${'●'.repeat(pipsOf(roll))}<s>${'●'.repeat(PIPS - pipsOf(roll))}</s></i><span class="unseen">, roll ${pipsOf(roll)} of ${PIPS}</span>`;

const plus = (id, value) => `${id === 'block' ? '' : '+'}${exact(value)}`;
// One line in words: { name, value, mark, tone }. mark: the rank of a glow line, or how good the roll is. tone: a class for its colour.
export function lineWords(item, line) {
  const value = valueOf(item, line);
  return { name: (LINES[line.id] ?? SPECIALS[line.id]).name, value: isSpecial(line) ? exact(value) : plus(line.id, value), mark: line.rank ? RANKS[line.rank].name : `tier ${pipsOf(line.roll)} of 5`, tone: line.rank ? `glow rank-${line.rank}` : '' };
}
// Every line of an item, for its card: first the glow lines in the colour of their rank, a special one with a sentence, then the bonus stats.
export const lineList = (item) => [...(item.glow ?? []).map((line) => {
  const { name, value, mark, tone } = lineWords(item, line);
  if (!isSpecial(line)) return `<li class="${tone}"><span>${name} <small>${mark}</small></span> <b>${value}</b></li>`;
  return `<li class="${tone} special"><span>★ ${name} <small>${mark}</small></span><p>${SPECIALS[line.id].about.replace('#', value)}</p></li>`;
}), ...(item.lines ?? []).map((line) => `<li><span>${LINES[line.id].name}</span> <b>${plus(line.id, valueOf(item, line))}${quality(line.roll)}</b></li>`)].join('');
// The same in a few words for one row: the glow lines first, and a special one before the others, so it is never cut off.
export function linesInShort(item) {
  const glow = [...(item.glow ?? [])].sort((a, b) => isSpecial(b) - isSpecial(a)).map((line) => `<b class="rank-${line.rank}">${isSpecial(line) ? `★ ${SPECIALS[line.id].name}` : LINES[line.id].short}</b>`);
  return `<small class="lines">${[...glow, ...(item.lines ?? []).map((line) => LINES[line.id].short)].join(' · ')}</small>`;
}

// What several of the same special line do together. The other ones say it in the words of one item.
const TOTAL = {
  bleed: (sum) => `Every critical hit opens a wound that does ${exact(sum)} of it again.`,
  breaker: (sum) => (sum < 1 ? null : `Every strong hit makes ${sum < 2 ? `one more crack, and a second one ${exact(sum - 1)} of the time,` : 'two more cracks'} in the armor of an armored target.`),
};
// Everything the lines of a hero add up to, with the limits, and what the squad gets together.
export function lineTotals(game, hero) {
  const sums = lineSums(hero.gear);
  const limit = (most, value) => (value >= most - 1e-9 ? ` <small>(limit)</small>` : '');
  const fights = game.heroes.includes(hero);
  const rows = Object.entries(LINES).filter(([id]) => sums[id] > 0).map(([id, { name, most = Infinity, squad }]) =>
    `<li><span>${name}</span> <b>${plus(id, sums[id])}${squad ? '' : limit(most, sums[id])}</b></li>`);
  const special = Object.entries(SPECIALS).filter(([id]) => sums[id] > 0).map(([id, { name, about, most }]) =>
    `<li class="special"><span>★ ${name}</span> <b>${exact(sums[id])}${limit(most, sums[id])}</b><p>${TOTAL[id]?.(sums[id]) ?? about.replace('#', exact(sums[id]))}</p></li>`);
  if (!rows.length && !special.length) return '';
  const inRaids = Object.entries({ ...LINES, ...SPECIALS }).filter(([id, { raids }]) => raids && sums[id] > 0).map(([, { name, raids }]) => `${name}: ${raids}`);
  const all = squadSums(game.heroes);
  const together = Object.entries(all).filter(([, value]) => value > 0).map(([id, value]) => `${LINES[id].name} +${exact(value)}${value >= LINES[id].most ? ' (limit)' : ''}`);
  return `<h3>All lines together</h3><ul class="totals">${rows.join('')}${special.join('')}</ul>
    ${together.length ? `<p class="hint">The whole squad together: ${together.join(', ')}. Up to +${percent(LINES.exp.most)} each.${fights ? '' : ' Heroes on the bench do not count.'}</p>` : ''}
    ${inRaids.length ? `<p class="hint">In raids on camps: ${inRaids.join('. ')}.</p>` : ''}`;
}

// The icon with a border for the rank and the tier number in the corner.
export const iconOf = (item) =>
  `<span class="gear-icon rank-${item.rank}${litOf(item) === LANTERNS.most ? ' shines' : ''}"><canvas data-gear="${item.type}" aria-hidden="true"></canvas><b><span class="unseen">Tier ${Number(item.tier)}</span><span aria-hidden="true">T${Number(item.tier)}</span></b>${item.lit ? `<em aria-hidden="true">+${Number(item.lit)}</em>` : ''}</span>`;

export function drawGearIcons(root) {
  for (const canvas of root.querySelectorAll('canvas[data-gear]')) keepDrawn(canvas, (c) => drawGearIcon(c, c.dataset.gear));
}

// Every place of one hero as a small tile, and below them the open one with its buttons. open: that slot. page keeps the ids apart.
export function wornGear(hero, page, full, open) {
  const tiles = Object.entries(GEAR_SLOTS).map(([slot, { name }]) => {
    const item = hero.gear[slot];
    return `<li><button type="button" id="${page}-slot-${slot}" class="tile${item ? '' : ' empty'}" data-do="slot" data-value="${slot}" aria-pressed="${slot === open}"${item ? ` data-info="item ${hero.cls} ${Number(item.id)}"` : ''} aria-label="${name}: ${item ? nameOf(item) : 'empty'}">${item ? iconOf(item) : '<span class="gear-icon none"></span>'}<small aria-hidden="true">${name === 'Second ring' ? 'Ring' : name}</small></button></li>`;
  }).join('');
  const item = hero.gear[open], { name } = GEAR_SLOTS[open];
  const one = !item ? `<span class="words"><strong>${name}: empty</strong><small>${GEAR_SLOTS[open].stat === 'block' ? 'Gives' : 'Gives more'} ${GEAR_SLOTS[open].about}. ${page !== 'bag' ? 'Put gear on in the Bag.' : Object.values(GEAR).find(({ slot }) => slot === (GEAR_SLOTS[open].like ?? open)).accessory ? `The first clear of every stage from ${stageName(ACCESSORIES.from)} on gives an accessory. Its boss may leave more, and so do boss raids.` : 'Monsters and bosses drop it.'}</small></span>`
    : `${iconOf(item)}<span class="words"><strong>${nameOf(item)}</strong><small>${effectOf(item)}</small>${linesInShort(item)}</span>
    <span class="actions"><button type="button" id="${page}-reroll" data-do="reroll" data-value="${Number(item.id)}" aria-label="Improve ${nameOf(item)}">Improve</button><button type="button" id="${page}-off" data-do="takeOff" data-value="${open}" aria-label="Take off ${nameOf(item)}"${full ? ' disabled' : ''}>Take off</button></span>`;
  return `<ul class="worn" aria-label="Worn by the ${CLASSES[hero.cls].name}">${tiles}</ul><div class="slot${item ? '' : ' empty'}">${one}</div>`;
}

// The words for a few drops at once.
export function found(drops) {
  const name = ({ item }) => `${nameOf(item)}${specialOf(item) ? ` with ${SPECIALS[specialOf(item).id].name}` : ''}`;
  const kept = drops.filter((e) => !e.left).map(name);
  const left = drops.filter((e) => e.left).map(name);
  const list = (names) => (names.length > 2 ? `${names.length} items` : names.join(' and '));
  return [kept.length && `Found ${list(kept)}.`, left.length && `Bag full! Left behind: ${list(left)}.`].filter(Boolean).join(' ');
}
