// Plays the game without a screen and prints how the first 12 stages went.
// Run with: npm run simulate        (or: node tests/simulate.js 60  for 60 game minutes)
import { pathToFileURL } from 'node:url';
import { newGame, step, takeEvents, maxHp } from '../src/rules/combat.js';
import { freshProgress } from '../src/rules/team.js';

export function simulate({ minutes = 30, lineup, dt = 1 / 30 } = {}) {
  const progress = freshProgress();
  if (lineup) progress.lineup = lineup;
  const game = newGame(progress);
  const rows = [];
  const newRow = () => ({ stage: game.stage, seconds: 0, falls: 0, revives: 0, wipes: 0, lowestHp: 100, levels: '' });
  let row = newRow();
  for (let t = 0; t < minutes * 60; t += dt) {
    step(game, dt);
    row.seconds += dt;
    for (const h of game.heroes) row.lowestHp = Math.min(row.lowestHp, Math.round((h.hp / maxHp(h)) * 100));
    for (const e of takeEvents(game)) {
      if (e.type === 'fall') row.falls++;
      if (e.type === 'revive') row.revives++;
      if (e.type === 'wipe') row.wipes++;
      if (e.type === 'stageclear') {
        rows.push({ ...row, seconds: Math.round(row.seconds), levels: game.heroes.map((h) => h.level).join('/') });
        row = newRow();
      }
    }
  }
  return { game, rows, unfinished: row };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const lineup of [['fighter', 'mage', 'archer'], ['archer', 'mage', 'fighter']]) {
    const { rows, unfinished } = simulate({ minutes: Number(process.argv[2]) || 30, lineup });
    console.log(lineup.join(', '));
    console.table(rows.slice(0, 12));
    console.log(`Still on stage ${unfinished.stage}: ${unfinished.wipes} wipes so far\n`);
  }
}
