// The part of the Kingdom page with words and numbers: what there is, what waits, and the upgrade of the chosen building.
import { GOODS, WORKING, buildingOf, hurdle, nextOf, readyToUpgrade, storeHolds, workOf } from '../rules/kingdom.js';
import { amount, doesWords, goodsWords, nameOf, namesOf, timeWords, whyWords } from './kingdom-words.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };

const NOTHING = 'Nothing is waiting at the camps yet.';

// What collect in rules/kingdom.js gave back, in words.
function cameWords({ came, stays }) {
  const [some, rest] = [goodsWords(came), goodsWords(stays)];
  return [some && `Came in: ${some}.`, rest && `No room for ${rest}, which stays at the camps.`].filter(Boolean).join(' ') || NOTHING;
}

// The one line that says what to do next.
function nextWords(game, work) {
  if (work) return `Now working on: ${nameOf(work.id)}, ${timeWords(work.left)} left. It goes on while you are away.`;
  const ready = readyToUpgrade(game);
  const now = ready.filter((id) => !hurdle(game, id));
  if (now.length) return `You can upgrade: ${namesOf(now)}.`;
  if (ready.length) return `Collect first, then you can upgrade: ${namesOf(ready)}.`;
  // The one that needs the least more wood and stone.
  const { kingdom } = game;
  const short = WORKING.map((id) => ({ id, why: hurdle(game, id) })).filter(({ why }) => why.kind === 'short');
  if (!short.length) return 'Every building has its highest level.';
  const missing = ({ why }) => (why.missing.wood ?? 0) + (why.missing.stone ?? 0);
  const { id, why } = short.reduce((a, b) => (missing(b) < missing(a) ? b : a));
  return `Next: ${nameOf(id)}, level ${kingdom.levels[id] + 1}. ${whyWords(why)}`;
}

// now(): the clock of the server. onCollect() gives back what came in, onUpgrade(id) whether it has started.
// say: the line beside the chosen building. News about the whole kingdom has its own line at the top.
export function createKingdomPanel({ now, onCollect, onUpgrade, say }) {
  let chosen = 'hall';
  let costs = '';
  let worked = null; // the building that was in work a moment ago
  // big: worth a look, so black on yellow.
  const tell = (words, big = false) => { setText($('kingdom-news'), words); $('kingdom-news').classList.toggle('look', big); };
  const collectNow = () => tell(cameWords(onCollect()));

  $('kingdom-collect').onclick = collectNow;
  $('kingdom-upgrade').onclick = () => {
    if (!onUpgrade(chosen)) return;
    $('kingdom-name').focus({ preventScroll: true }); // the button is switched off now and cannot keep the focus
    say(`The work on the ${nameOf(chosen)} has started.`);
  };

  function showStock({ kingdom, gold }) {
    const most = storeHolds(kingdom);
    for (const good of Object.keys(GOODS)) setText($(`kingdom-${good}`), `${amount(kingdom.stock[good])}/${amount(most)}`);
    setText($('kingdom-gold'), amount(gold));
    setText($('kingdom-collect'), `Collect ${goodsWords(Object.fromEntries(Object.keys(GOODS).map((good) => [good, Math.floor(kingdom.camps[good])]))) || '(nothing yet)'}`);
    const full = Object.keys(GOODS).filter((good) => kingdom.stock[good] >= most);
    const more = full.some((good) => kingdom.camps[good] >= 1);
    setText($('kingdom-full'), full.length ? `Storehouse full of ${full.join(' and ')}.${more ? ' More of it waits at the camps.' : ''}` : '');
    if ($('kingdom-news').textContent === NOTHING && Object.values(kingdom.camps).some((n) => n >= 1)) tell('');
  }

  // A tick or a cross in front of each, so it is not only a colour.
  function showCosts({ kingdom, gold }, next) {
    const html = Object.entries({ ...kingdom.stock, gold }).map(([what, have]) => {
      const enough = have >= next[what];
      return `<li class="${enough ? 'enough' : 'warning'}">${enough ? '&#10003;' : '&#10007;'} ${what[0].toUpperCase()}${what.slice(1)} ${amount(have)}/${amount(next[what])}${enough ? '' : ' (not enough)'}</li>`;
    }).join('');
    if (html !== costs) $('kingdom-costs').innerHTML = costs = html;
  }

  function showUpgrade(game, work, ready) {
    const { kingdom } = game;
    const level = kingdom.levels[chosen]; // undefined: comes later. 0: not built yet
    const later = level === undefined;
    const next = nextOf(kingdom, chosen);
    const busy = work?.id === chosen;
    setText($('kingdom-level'), later ? 'Later' : level ? `Level ${level} of ${buildingOf(chosen).levels.length}` : 'Not built yet');
    $('kingdom-level').classList.toggle('later', !level);
    $('kingdom-now').hidden = !level;
    $('kingdom-gives').hidden = $('kingdom-price').hidden = !next;
    $('kingdom-upgrade').hidden = !next || busy;
    $('kingdom-work').hidden = !busy;
    if (level) setText($('kingdom-now'), `Now: ${doesWords(chosen, level)}.`);
    if (busy) {
      setText($('kingdom-left'), `Level ${level + 1} is ready in ${timeWords(work.left)}.`);
      $('kingdom-part').style.transform = `scaleX(${Math.round(work.part * 100) / 100})`;
    }
    const why = hurdle(game, chosen);
    setText($('kingdom-why'), busy || later || !why ? '' : ready.includes(chosen) ? 'Collect first. Enough is waiting at the camps.' : whyWords(why, work));
    $('kingdom-upgrade').disabled = !!why;
    if (!next) return;
    setText($('kingdom-gives'), `${level ? 'Next' : 'Then'}: ${doesWords(chosen, level + 1)}.`);
    $('kingdom-price').hidden = busy; // it is paid
    showCosts(game, next);
    setText($('kingdom-time'), `Takes ${timeWords(next.seconds * 1000)}.`);
    setText($('kingdom-upgrade'), level ? `Upgrade to level ${level + 1}` : 'Build');
  }

  // Called on every frame while the page is open. Only what has changed is touched.
  function show(game, id) {
    chosen = id;
    const work = workOf(game.kingdom, now());
    showStock(game);
    setText($('kingdom-next'), nextWords(game, work));
    const ready = readyToUpgrade(game);
    showUpgrade(game, work, ready);
    if (worked && !work) say(''); // "has started" is old news now
    worked = work?.id ?? null;
    for (const one of WORKING) setText($(`kingdom-tag-${one}`), `${game.kingdom.levels[one] ? `Level ${game.kingdom.levels[one]}` : 'Not built'}${work?.id === one ? ', in work' : ready.includes(one) ? ', ready ▲' : ''}`);
  }

  return { show, tell, collectNow };
}
