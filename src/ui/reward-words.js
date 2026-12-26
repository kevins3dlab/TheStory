// What a stage gives, for the Map page: the first clear, and playing it again. No rules in here.
import { GEAR, GEAR_SLOTS, RANKS, TIERS } from '../data/gear.js';
import { eachClear, firstClear, goodAt } from '../rules/stage-rewards.js';
import { oddsAt, tierAt } from '../rules/gear.js';
import { BEST_RANK } from '../data/stage-rewards.js';
import { stageAt, stageName } from '../rules/stages.js';
import { iconOf } from './gear-parts.js';

const number = (n) => n.toLocaleString('en');
const icon = (cls, d) => `<svg class="${cls}" viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
const COIN = icon('coin', 'M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2zM8 5v6');
const OIL = icon('oil', 'M8 1.500c3 4 4.500 6 4.500 8.500a4.500 4.500 0 0 1-9 0C3.500 7.500 5 5.500 8 1.500z');

// Of weapons the one of the hero in front is shown.
const typeFor = (game, slot) => Object.keys(GEAR).find((type) => GEAR[type].slot === slot && (!GEAR[type].cls || GEAR[type].cls === game.heroes[0].cls));
const nameFor = (slot) => (slot === 'weapon' ? 'Weapons' : Object.values(GEAR).find((one) => one.slot === slot).many);

const STATES = { paid: '\u2713 Collected', ready: 'Gold and oil ready', open: 'Not yet' };
const stateOf = ({ cleared, rewarded }, stage) => (stage <= rewarded ? 'paid' : stage <= cleared ? 'ready' : 'open');

// Where a rank is found for the first time.
const comesAt = (rank) => stageName(stageAt(BEST_RANK.findIndex((best) => ORDER.indexOf(best) >= ORDER.indexOf(rank)) + 1, 1));
const ORDER = Object.keys(RANKS);

export function firstHtml(game, stage) {
  const { gold, oil, slot, tier, odds } = firstClear(stage), ranks = Object.keys(odds), state = stateOf(game, stage);
  return `<h5>First clear <b class="${state}">${STATES[state]}</b></h5>
    <ul><li>${iconOf({ type: typeFor(game, slot), tier, rank: ranks[0] })}<span><strong>${GEAR_SLOTS[slot].name}</strong> <small>${RANKS[ranks[0]].name}${ranks.length > 2 ? ' or better' : ranks[1] ? ` or ${RANKS[ranks[1]].name}` : ''}</small></span></li>
    <li>${COIN}<span>${number(gold)} gold</span></li><li>${OIL}<span>${number(oil)} lamp oil</span></li></ul>`;
}

export function againHtml(game, stage) {
  const tier = tierAt(stage), { gold, exp, oil } = eachClear(stage);
  const kinds = goodAt(stage).map((slot) => `<li>${iconOf({ type: typeFor(game, slot), tier, rank: 'rare' })}<span>${nameFor(slot)}</span></li>`).join('');
  const [usual, boss] = [oddsAt(stage, false), oddsAt(stage, true)];
  const ranks = ORDER.filter((rank) => RANKS[rank].bossOdds).map((rank) => `<tr><th scope="row" class="rank-${rank}">${RANKS[rank].name}</th>${boss[rank] ? `<td>${usual[rank]}%</td><td>${boss[rank]}%</td>` : `<td colspan="2">from ${comesAt(rank)} on</td>`}</tr>`).join('');
  return `<h5>Found more often here</h5><ul class="kinds">${kinds}</ul>
    <table><thead><tr><th scope="col">Tier ${tier}, ${TIERS[tier - 1].name}</th><th scope="col">Monsters</th><th scope="col">Boss</th></tr></thead><tbody>${ranks}</tbody></table>
    <h5>Every clear</h5><p>${number(gold)} gold, ${number(exp)} EXP, ${oil} lamp oil. Each find is worth ${number(TIERS[tier - 1].gold)} gold if you dismantle it.</p>`;
}

export const unpaidWords = ({ gold, oil }, done) => (done ? `You got ${number(gold)} gold and ${number(oil)} lamp oil.` : `${number(gold)} gold and ${number(oil)} lamp oil for stages you cleared before.`);
