// Measures the pace over days of play, always wearing the best gear found, with several programs at once.
// Run with: npm run pace                 (or: node tests/pace.js 72 3  for 72 game hours and 3 runs of luck per line-up)
// A fourth number stops each run at that level, which is a lot faster. Add the word never for players who never open a chest:
// node tests/pace.js 100 2 0 30  and  node tests/pace.js 100 2 0 30 never
// A third number starts everybody at that level on stage 2-10 with Epic gear of its tier: node tests/pace.js 48 2 45
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CLASSES } from '../src/data/classes.js';
import { GEAR, GEAR_SLOTS } from '../src/data/gear.js';
import { canWear, tierAt } from '../src/rules/gear.js';
import { stageName } from '../src/rules/stages.js';
import { freshProgress, unlockSkills } from '../src/rules/team.js';
import { LINEUPS, simulate } from './simulate.js';

const AT_ONCE = 12;
// The third one is patient: after 3 wipes it repeats a stage 2 back until everybody has a new level, then returns.
// The fourth one looks for the best EXP: see farm in simulate.js.
const PLAYERS = { 'only retries': {}, 'goes back': { back: 2 }, 'trains first': { back: 2, train: true }, farms: { farm: true } };

function strongSquad(level, stage = 20) {
  const progress = Object.assign(freshProgress(), { stage, cleared: stage - 1 });
  for (const [cls, hero] of Object.entries(progress.heroes)) {
    hero.level = level;
    unlockSkills(hero, 1);
    for (const slot of Object.keys(GEAR_SLOTS)) {
      const type = Object.keys(GEAR).find((t) => GEAR[t].slot === slot && canWear(cls, { type: t }));
      hero.gear[slot] = { id: progress.nextItem++, type, tier: tierAt(stage), rank: 'epic' };
    }
  }
  return progress;
}

const [hours = 72, runs = 2, level = 0, until = Infinity] = process.argv.slice(2, 6).map(Number);
const chests = process.argv[6] !== 'never';

if (process.send) {
  process.on('message', ({ player, lineup, seed }) => {
    const { rows, wipes, levelAt, chestsOpened, hours: played } = simulate({
      minutes: hours * 60, lineup, seed, gear: true, uneven: true, dt: 1 / 20, chests, until, ...PLAYERS[player], ...(level && { progress: strongSquad(level) }),
    });
    process.send({ player, lineup, rows, wipes, levelAt, chestsOpened, played });
  });
} else {
  const jobs = Object.keys(PLAYERS).flatMap((player) => LINEUPS.flatMap((lineup) => Array.from({ length: runs }, (_, i) => ({ player, lineup, seed: i + 1 }))));
  const done = [];
  await Promise.all(Array.from({ length: AT_ONCE }, () => new Promise((end) => {
    const worker = fork(fileURLToPath(import.meta.url), process.argv.slice(2));
    const next = () => { if (jobs.length) worker.send(jobs.shift()); else { worker.disconnect(); end(); } };
    worker.on('message', (result) => { done.push(result); next(); });
    next();
  })));

  const spread = (list, digits = 1) => {
    const all = list.filter((n) => n !== undefined).sort((a, b) => a - b);
    return all.length ? [all[0], all[Math.floor(all.length / 2)], all.at(-1)].map((n) => n.toFixed(digits)).join(' / ') : '-';
  };
  console.log(`${hours} hours, ${runs} runs for each line-up. Three numbers are the least, the middle and the most. Chests ${chests ? 'always' : 'never'} opened.`);
  for (const player of Object.keys(PLAYERS)) {
    const mine = done.filter((r) => r.player === player);
    console.log(`\n${player}. Wipes per hour: ${spread(mine.map((r) => r.wipes / r.played))}. Chests per hour: ${spread(mine.map((r) => r.chestsOpened / r.played))}`);
    console.table(LINEUPS.map((lineup) => {
      const same = mine.filter((r) => r.lineup.join() === lineup.join());
      return { 'line-up': lineup.map((cls) => CLASSES[cls].name).join(', '), ...Object.fromEntries([5, 10, 20, 30, 40].map((n) => [`hours to level ${n}`, spread(same.map((r) => r.levelAt[n]), n < 10 ? 2 : 1)])) };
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
