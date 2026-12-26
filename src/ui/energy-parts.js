// The energy count, and what the squad did while the game was closed. Only words and marks, the server decides everything.
import { CLASSES } from '../data/classes.js';
import { ENERGY } from '../data/energy.js';
import { RANKS } from '../data/gear.js';
import { stageName } from '../rules/stages.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };
const number = (n) => Math.round(n).toLocaleString('en');
const many = (n, one, more = `${one}s`) => `${number(n)} ${n === 1 ? one : more}`;

export function timeWords(minutes) {
  const [days, hours, rest] = [Math.floor(minutes / 1440), Math.floor(minutes / 60) % 24, minutes % 60];
  return [days && many(days, 'day'), hours && many(hours, 'hour'), !days && rest && many(rest, 'minute')].filter(Boolean).join(' ');
}

// The lines of the card: [what, words, rank for the color].
export function farmedLines({ from, stage, cleared, gold = 0, levels = [], ranks = {}, found = 0, lost = 0, melted, oil = 0 }) {
  const best = Object.keys(RANKS).reverse().filter((rank) => ranks[rank]);
  return [
    ['Stage', cleared ? `${stageName(from)} to ${stageName(stage)}` : stageName(stage)],
    ['Gold', `+${number(gold)}`],
    ...(oil ? [['Lamp oil', `+${number(oil)}`]] : []),
    ...levels.map(([cls, was, is]) => [CLASSES[cls]?.name ?? '', `Level ${was} to ${is}`]),
    ...best.map((rank) => [`${RANKS[rank].name} finds`, `+${ranks[rank]}`, rank]),
    ...(melted?.count ? [['Dismantled finds', `${number(melted.count)}, +${number(melted.dust)} dust`]] : []),
    ...(lost ? [['Left behind', `${lost} of ${found}, the bag was full`]] : []),
  ];
}

export function awayWords({ minutes, used }) {
  const farmed = used * ENERGY.minutes;
  if (!used) return `You were away for ${timeWords(minutes)}. There was no energy, so the squad had a rest. Every ${ENERGY.play / 60} minutes of playing earn 1.`;
  return `You were away for ${timeWords(minutes)}. ${farmed < minutes ? `The energy was enough for ${timeWords(farmed)}` : 'The squad fought on all the time'} and took ${used} energy.`;
}

export function createEnergyParts() {
  let last = '';
  $('away-ok').onclick = () => { $('away').hidden = true; $('open-fight').focus(); };

  // energy: { count, part } from the server, or null.
  function update(energy) {
    const now = energy ? `${energy.count} ${Math.floor(energy.part / 60)}` : '';
    if (now === last) return;
    last = now;
    $('energy').hidden = !energy;
    if (!energy) return;
    const full = energy.count >= ENERGY.most;
    setText($('energy-count'), String(energy.count));
    setText($('energy-say'), ` energy of ${ENERGY.most}. Opens More.`);
    $('energy').classList.toggle('full', full);
    setText($('energy-now'), `${energy.count} of ${ENERGY.most}`);
    $('energy-fill').style.transform = `scaleX(${full ? 1 : energy.part / ENERGY.play})`;
    setText($('energy-next'), full ? 'Full. That is enough for 8 hours.' : `The next one comes in ${many(Math.max(1, Math.ceil((ENERGY.play - energy.part) / 60)), 'minute')} of playing.`);
  }

  function showAway(report) {
    if (!report) return;
    setText($('away-words'), awayWords(report));
    $('away-list').replaceChildren(...(report.used ? farmedLines(report) : []).map(([what, words, rank]) => {
      const line = document.createElement('li');
      const name = document.createElement('span');
      const value = document.createElement('b');
      name.textContent = what;
      value.textContent = words;
      if (rank) line.className = `rank-${rank}`;
      line.append(name, value);
      return line;
    }));
    $('away').hidden = false;
    $('away-title').focus();
  }

  return { update, showAway, hide() { $('away').hidden = true; } };
}
