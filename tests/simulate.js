// Plays the game without a screen, once without gear and with many different runs of luck wearing the best gear found.
// Run with: npm run simulate            (or: node tests/simulate.js 10 50  for 10 game hours and 50 runs)
import { pathToFileURL } from 'node:url';
import { CLASSES } from '../src/data/classes.js';
import { changeGear, newGame, step, takeEvents, maxHp } from '../src/rules/combat.js';
import { dismantle, weakerItems, wearBest } from '../src/rules/gear.js';
import { MAX_LEVEL } from '../src/rules/levels.js';
import { MAX_STAGE } from '../src/data/monsters.js';
import { freshProgress } from '../src/rules/team.js';

export const LINEUPS = [
  ['fighter', 'mage', 'archer'], ['fighter', 'archer', 'mage'], ['mage', 'fighter', 'archer'],
  ['mage', 'archer', 'fighter'], ['archer', 'fighter', 'mage'], ['archer', 'mage', 'fighter'],
];

// Is there something to shoot at: a monster within archer range of a standing hero?
export const enemyInReach = (game) => game.heroes.some((h) => !h.fallen
  && game.monsters.some((m) => Math.abs(m.x - h.x) <= CLASSES.archer.range));

// Luck that is the same every time for the same seed.
export function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

// A player who always wears the best item found, and clears the bag when it is full.
function useGear(game) {
  for (const { cls } of game.heroes) changeGear(game, (g) => wearBest(g, cls));
  if (game.bag.length > 35) dismantle(game, weakerItems(game).map((item) => item.id));
}

// Per stage. at: when it was cleared, in hours. drops: items found, wiped tries included. seconds: all time spent, tries that ended in a wipe included. clearTime: only the try that worked.
// inReach: % of the time with an enemy in reach. monsters and most: beaten in that last try, and at once on the field.
export function simulate({ minutes = 30, lineup, dt = 1 / 30, gear = false, seed = 1, progress = freshProgress() } = {}) {
  if (lineup) progress.lineup = lineup;
  const game = newGame(progress, seeded(seed));
  const rows = [];
  const newRow = () => ({ stage: game.stage, seconds: 0, clearTime: 0, inReach: 0, monsters: 0, most: 0, falls: 0, revives: 0, wipes: 0, drops: 0, lowestHp: 100, levels: '', gold: game.gold });
  const finish = (r) => ({
    ...r, seconds: Math.round(r.seconds), clearTime: Math.round(r.clearTime), inReach: Math.round((r.inReach / r.seconds) * 100),
    gold: game.gold - r.gold, levels: game.heroes.map((h) => h.level).join('/'),
  });
  let row = newRow();
  let topLevelAt = null; // hours until everybody is level 60
  for (let t = 0; t < minutes * 60; t += dt) {
    step(game, dt);
    row.seconds += dt;
    row.clearTime += dt;
    if (enemyInReach(game)) row.inReach += dt;
    row.most = Math.max(row.most, game.monsters.length);
    for (const h of game.heroes) row.lowestHp = Math.min(row.lowestHp, Math.round((h.hp / maxHp(h)) * 100));
    for (const e of takeEvents(game)) {
      if (e.type === 'defeat') row.monsters++;
      if (e.type === 'drop') {
        row.drops++;
        if (gear) useGear(game);
      }
      if (e.type === 'fall') row.falls++;
      if (e.type === 'revive') row.revives++;
      if (e.type === 'wipe') row.wipes++;
      if (e.type === 'levelup' && game.heroes.every((h) => h.level === MAX_LEVEL)) topLevelAt ??= t / 3600;
      if (e.type === 'restart') Object.assign(row, { clearTime: 0, monsters: 0 });
      if (e.type === 'stageclear') {
        rows.push({ at: t / 3600, ...finish(row) });
        row = newRow();
      }
    }
  }
  return { game, rows, unfinished: finish(row), topLevelAt };
}

const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const hours = Number(process.argv[2]) || 6;
  const runs = Number(process.argv[3]) || 20;
  for (const lineup of LINEUPS) {
    const plain = simulate({ minutes: hours * 60, lineup });
    const lucky = Array.from({ length: runs }, (_, i) => simulate({ minutes: hours * 60, lineup, gear: true, seed: i + 1 }));
    console.log(`\n${lineup.join(', ')}. After ${hours} hours without gear: stage ${plain.unfinished.stage}, levels ${plain.unfinished.levels}`);
    // One line per stage. With gear, the middle run counts, and the slowest one is shown too.
    console.table(Array.from({ length: MAX_STAGE }, (_, i) => {
      const old = plain.rows[i];
      const all = lucky.map((run) => run.rows[i]).filter(Boolean);
      if (!all.length) return null;
      return {
        stage: i + 1, 'no gear: wipes': old?.wipes ?? '-', 'no gear: hours': old?.at.toFixed(1) ?? '-',
        cleared: `${all.length}/${runs}`, wipes: middle(all.map((r) => r.wipes)), 'most wipes': Math.max(...all.map((r) => r.wipes)),
        minutes: Math.round(middle(all.map((r) => r.seconds)) / 60), 'most minutes': Math.round(Math.max(...all.map((r) => r.seconds)) / 60),
        drops: middle(all.map((r) => r.drops)), levels: all[0].levels, hours: middle(all.map((r) => r.at)).toFixed(1),
      };
    }).filter(Boolean));
  }
}
