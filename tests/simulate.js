// Plays the game without a screen and prints how the first 12 stages went.
// Run with: npm run simulate        (or: node tests/simulate.js 60  for 60 game minutes)
import { pathToFileURL } from 'node:url';
import { CLASSES } from '../src/data/classes.js';
import { newGame, step, takeEvents, maxHp } from '../src/rules/combat.js';
import { freshProgress } from '../src/rules/team.js';

export const LINEUPS = [
  ['fighter', 'mage', 'archer'], ['fighter', 'archer', 'mage'], ['mage', 'fighter', 'archer'],
  ['mage', 'archer', 'fighter'], ['archer', 'fighter', 'mage'], ['archer', 'mage', 'fighter'],
];

// Is there something to shoot at: a monster within archer range of a standing hero?
export const enemyInReach = (game) => game.heroes.some((h) => !h.fallen
  && game.monsters.some((m) => Math.abs(m.x - h.x) <= CLASSES.archer.range));

// Per stage. seconds: all time spent, tries that ended in a wipe included. clearTime: only the try that worked.
// inReach: % of the time with an enemy in reach. monsters and most: beaten in that last try, and at once on the field.
export function simulate({ minutes = 30, lineup, dt = 1 / 30 } = {}) {
  const progress = freshProgress();
  if (lineup) progress.lineup = lineup;
  const game = newGame(progress);
  const rows = [];
  const newRow = () => ({ stage: game.stage, seconds: 0, clearTime: 0, inReach: 0, monsters: 0, most: 0, falls: 0, revives: 0, wipes: 0, lowestHp: 100, levels: '', gold: game.gold });
  const finish = (r) => ({
    ...r, seconds: Math.round(r.seconds), clearTime: Math.round(r.clearTime), inReach: Math.round((r.inReach / r.seconds) * 100),
    gold: game.gold - r.gold, levels: game.heroes.map((h) => h.level).join('/'),
  });
  let row = newRow();
  for (let t = 0; t < minutes * 60; t += dt) {
    step(game, dt);
    row.seconds += dt;
    row.clearTime += dt;
    if (enemyInReach(game)) row.inReach += dt;
    row.most = Math.max(row.most, game.monsters.length);
    for (const h of game.heroes) row.lowestHp = Math.min(row.lowestHp, Math.round((h.hp / maxHp(h)) * 100));
    for (const e of takeEvents(game)) {
      if (e.type === 'defeat') row.monsters++;
      if (e.type === 'fall') row.falls++;
      if (e.type === 'revive') row.revives++;
      if (e.type === 'wipe') row.wipes++;
      if (e.type === 'restart') Object.assign(row, { clearTime: 0, monsters: 0 });
      if (e.type === 'stageclear') {
        rows.push(finish(row));
        row = newRow();
      }
    }
  }
  return { game, rows, unfinished: finish(row) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const lineup of LINEUPS) {
    const { rows, unfinished } = simulate({ minutes: Number(process.argv[2]) || 30, lineup });
    console.log(lineup.join(', '));
    console.table(rows.slice(0, 12));
    console.log(`Still on stage ${unfinished.stage}: ${unfinished.wipes} wipes so far\n`);
  }
}
