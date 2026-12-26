// Measures the pace over days of play, always wearing the best gear found, with several programs at once.
// Run with: npm run pace                 (or: node tests/pace.js 72 3  for 72 game hours and 3 runs of luck per line-up)
// A fourth number stops each run at that level, which is a lot faster. Add the word never for players who never open a chest:
// node tests/pace.js 100 2 0 30  and  node tests/pace.js 100 2 0 30 never
// After that, the name of one kind of player measures only that one: node tests/pace.js 100 3 0 30 always farms
// A third number starts everybody at that level on stage 2-10 with Epic gear of its tier: node tests/pace.js 48 2 45
// More tables, with a number of runs:
// node tests/pace.js orders 3   every order of every squad, from level 15 on 2-1 with Rare gear: hours until 2-9 is cleared
// node tests/pace.js witch 3    squads that bring the witch in, up to level 30
// node tests/pace.js berserker 3   the same for the berserker
// node tests/pace.js falls 3    who falls how often in 1st place, with the mage, the archer and the witch behind them
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CLASSES, SQUAD } from '../src/data/classes.js';
import { MAIN } from './kit.js';
import { GEAR } from '../src/data/gear.js';
import { canWear, tierAt } from '../src/rules/gear.js';
import { mayJoin } from '../src/rules/heroes.js';
import { stageName } from '../src/rules/stages.js';
import { freshHero, freshProgress, unlockSkills } from '../src/rules/team.js';
import { LINEUPS, simulate } from './simulate.js';

const AT_ONCE = Number(process.env.WORKERS) || 12;
// The third one is patient: after 3 wipes it repeats a stage 2 back until everybody has a new level, then returns.
// The fourth one looks for the best EXP: see farm in simulate.js.
const PLAYERS = { 'only retries': {}, 'goes back': { back: 2 }, 'trains first': { back: 2, train: true }, farms: { farm: true } };

// with: heroes who are there although their stage is not cleared yet.
function strongSquad(level, stage = 20, rank = 'epic', { tier = tierAt(stage), with: guests = [] } = {}) {
  const progress = Object.assign(freshProgress(), { stage, cleared: stage - 1 });
  for (const cls of Object.keys(CLASSES)) if (mayJoin(cls, progress.cleared) || guests.includes(cls)) progress.heroes[cls] ??= freshHero(cls);
  for (const [cls, hero] of Object.entries(progress.heroes)) {
    hero.level = level;
    unlockSkills(hero, 1);
    for (const slot of MAIN) {
      const type = Object.keys(GEAR).find((t) => GEAR[t].slot === slot && canWear(cls, { type: t }));
      hero.gear[slot] = { id: progress.nextItem++, type, tier, rank };
    }
  }
  return progress;
}

const word = ['orders', 'witch', 'berserker', 'falls'].find((one) => one === process.argv[2]);
const [hours = 72, runs = 2, level = 0, until = Infinity] = word ? [150, Number(process.argv[3]) || 3] : process.argv.slice(2, 6).map(Number);
const chests = process.argv[6] !== 'never';
const players = process.argv[7] ? [process.argv[7]] : Object.keys(PLAYERS);
const nameOf = (lineup) => lineup.map((cls) => CLASSES[cls].name).join(', ');

// Every worker plays the jobs it gets, one after the other. A job: options for simulate, and anything to recognise it by.
async function playAll(jobs) {
  const done = [];
  await Promise.all(Array.from({ length: AT_ONCE }, () => new Promise((end) => {
    const worker = fork(fileURLToPath(import.meta.url), process.argv.slice(2));
    const next = () => { if (jobs.length) worker.send(jobs.shift()); else { worker.disconnect(); end(); } };
    worker.on('message', (result) => { done.push(result); next(); });
    next();
  })));
  return done;
}
const eachSeed = (job) => Array.from({ length: runs }, (_, i) => ({ ...job, options: { ...job.options, seed: i + 1 } }));

if (process.send) {
  process.on('message', ({ options, ...job }) => {
    const { rows, wipes, levelAt, fell, chestsOpened, brought, hours: played } = simulate({ gear: true, uneven: true, dt: 1 / 20, chests, minutes: hours * 60, ...options });
    process.send({ ...job, rows, wipes, levelAt, fell, chestsOpened, brought, played });
  });
} else if (word === 'orders') {
  const all = Object.keys(CLASSES);
  const longer = (orders) => orders.flatMap((order) => all.filter((cls) => !order.includes(cls)).map((cls) => [...order, cls]));
  const orders = Array.from({ length: SQUAD }).reduce(longer, [[]]);
  const done = await playAll(orders.flatMap((lineup) => eachSeed({ lineup, options: { lineup, back: 2, untilCleared: 19, progress: strongSquad(15, 11, 'rare', { with: lineup }) } })));
  const table = orders.map((lineup) => {
    const all = done.filter((r) => r.lineup.join() === lineup.join()).map((r) => (r.rows.some((row) => row.stage === 19) ? r.played : Infinity)).sort((a, b) => a - b);
    return { squad: nameOf([...lineup].sort()), order: nameOf(lineup), least: all[0], middle: all[Math.floor(runs / 2)], most: all.at(-1) };
  });
  console.log(`Hours until 2-9 is cleared, ${runs} runs for each order. Infinity: not in ${hours} hours.`);
  console.table(table.sort((a, b) => a.squad.localeCompare(b.squad) || a.middle - b.middle)
    .map((r) => ({ ...r, least: r.least.toFixed(1), middle: r.middle.toFixed(1), most: r.most.toFixed(1) })));
} else if (word === 'falls') {
  const spots = [
    { what: '1-8, level 15, Rare', squad: [15, 8, 'rare'] }, { what: '2-1, level 15, Rare', squad: [15, 11, 'rare'] },
    { what: '2-5, level 23, Epic', squad: [23, 15, 'epic'] }, { what: '3-1, level 28, Epic', squad: [28, 21, 'epic'] },
    { what: '3-5, level 40, Epic', squad: [40, 25, 'epic'] }, { what: '3-10, level 60, best gear', squad: [60, 30, 'legendary', { tier: 8 }] },
  ];
  const fronts = ['fighter', 'rogue', 'berserker'];
  const jobs = spots.flatMap(({ what, squad: [level, stage, rank, more] }) => fronts.flatMap((front) => eachSeed({ what, front, options: {
    lineup: [front, 'mage', 'archer', 'witch'], minutes: 180, gear: false, chests: false, progress: { ...strongSquad(level, stage, rank, { ...more, with: [...fronts, 'witch'] }), repeat: true },
  } })));
  const done = await playAll(jobs);
  const perHour = (r, cls) => (r.fell[cls] ?? 0) / r.played;
  const mean = (list) => (list.reduce((a, b) => a + b, 0) / list.length).toFixed(1);
  console.log(`Falls per hour in 1st place, then all falls of the squad / wipes per hour. 3 hours on one stage with Repeat on, ${runs} runs.`);
  console.table(spots.map(({ what }) => ({ where: what, ...Object.fromEntries(fronts.flatMap((front) => {
    const mine = done.filter((r) => r.what === what && r.front === front);
    return [[CLASSES[front].name, mean(mine.map((r) => perHour(r, front)))], [`${front}: squad / wipes`, `${mean(mine.map((r) => Object.keys(r.fell).reduce((sum, cls) => sum + perHour(r, cls), 0)))} / ${mean(mine.map((r) => r.wipes / r.played))}`]];
  })) })));
} else if (word) {
  const plans = word === 'berserker' ? [
    { lineup: ['berserker', 'rogue', 'mage', 'archer'] }, { lineup: ['archer', 'mage', 'fighter', 'berserker'] },
  ] : [
    { lineup: ['fighter', 'rogue', 'mage', 'witch'] }, { lineup: ['fighter', 'rogue', 'witch', 'archer'] }, { lineup: ['rogue', 'mage', 'witch', 'archer'] },
    { lineup: ['fighter', 'rogue', 'mage', 'witch'], level: 20 }, { lineup: ['fighter', 'rogue', 'mage', 'witch'], level: 25 },
  ];
  const done = await playAll(plans.flatMap((bring, i) => eachSeed({ i, options: { lineup: LINEUPS[0], back: 2, until: 30, bring } })));
  console.log(`Starts as ${nameOf(LINEUPS[0])}. Every run is one row.`);
  console.table(done.sort((a, b) => a.i - b.i).map(({ i, brought, levelAt, played }) => ({
    'new line-up': nameOf(plans[i].lineup), 'in at hour': brought?.at.toFixed(1), 'squad then': brought?.squad, 'newcomer then': brought?.level,
    'hours to catch up': brought?.caughtUpAfter?.toFixed(1) ?? '-', 'hours to level 30': levelAt[30]?.toFixed(1) ?? `not in ${played.toFixed(0)}`,
  })));
} else {
  const done = await playAll(players.flatMap((player) => LINEUPS.flatMap((lineup) => eachSeed({ player, lineup, options: { lineup, until, ...PLAYERS[player], ...(level && { progress: strongSquad(level) }) } }))));

  const spread = (list, digits = 1) => {
    const all = list.filter((n) => n !== undefined).sort((a, b) => a - b);
    return all.length ? [all[0], all[Math.floor(all.length / 2)], all.at(-1)].map((n) => n.toFixed(digits)).join(' / ') : '-';
  };
  console.log(`${hours} hours, ${runs} runs for each line-up. Three numbers are the least, the middle and the most. Chests ${chests ? 'always' : 'never'} opened.`);
  for (const player of players) {
    const mine = done.filter((r) => r.player === player);
    console.log(`\n${player}. Wipes per hour: ${spread(mine.map((r) => r.wipes / r.played))}. Chests per hour: ${spread(mine.map((r) => r.chestsOpened / r.played))}`);
    console.table(LINEUPS.map((lineup) => {
      const same = mine.filter((r) => r.lineup.join() === lineup.join());
      return { 'line-up': nameOf(lineup), ...Object.fromEntries([5, 10, 20, 30, 40].map((n) => [`hours to level ${n}`, spread(same.map((r) => r.levelAt[n]), n < 10 ? 2 : 1)])) };
    }));
    if (until === Infinity) console.table(Array.from({ length: 30 }, (_, i) => {
      const all = mine.map((r) => r.rows.find((row) => row.stage === i + 1)).filter(Boolean);
      return all.length && {
        stage: stageName(i + 1), cleared: `${all.length}/${mine.length}`, 'after hours': spread(all.map((r) => r.at), 2), 'minutes on it': spread(all.map((r) => r.seconds / 60), 0),
        wipes: spread(all.map((r) => r.wipes), 0), 'clear time': spread(all.map((r) => r.clearTime), 0),
      };
    }).filter(Boolean));
  }
}
