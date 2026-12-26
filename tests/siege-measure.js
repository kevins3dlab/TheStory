// Measures the camps: the same army with a careless plan and with a good one, from every side.
// Run with: node tests/siege-measure.js        (or: node tests/siege-measure.js 2  for two levels of heroes more)
import { pathToFileURL } from 'node:url';
import { CLASSES } from '../src/data/classes.js';
import { GEAR, GEAR_SLOTS } from '../src/data/gear.js';
import { CAMPS } from '../src/data/siege.js';
import { canWear, tierAt } from '../src/rules/gear.js';
import { deploy, mayDeploy, newSiege, setAuto, stepSiege, takeSiegeEvents } from '../src/rules/siege.js';

// How far players are when they have the level of a camp, from tests/simulate.js: the stage their gear comes from, and the Lantern Hall.
export const TYPICAL = { woodcutters: { stage: 6, hall: 1 }, tollBend: { stage: 13, hall: 2 }, crowhold: { stage: 21, hall: 3 } };
export const SQUADS = [['fighter', 'rogue', 'mage', 'archer'], ['fighter', 'mage', 'witch', 'archer'], ['berserker', 'monk', 'mage', 'hunter'], ['rogue', 'hunter', 'witch', 'archer']]
  .map((squad) => squad.filter((cls) => CLASSES[cls]));

export function squadOf(classes, level, stage) {
  const tier = tierAt(stage);
  return classes.map((cls) => ({
    cls, level, skill: null, // the first one it has learned
    gear: Object.fromEntries(Object.keys(GEAR_SLOTS).map((slot, i) => [slot, { id: i + 1, type: Object.keys(GEAR).find((t) => GEAR[t].slot === slot && canWear(cls, { type: t })), tier, rank: 'rare' }])),
  }));
}

// The closest place to the camp in this direction. side: from 0 to 1, once around.
export function spotAt(siege, side) {
  const [dx, dy] = [Math.cos(side * 2 * Math.PI), Math.sin(side * 2 * Math.PI)];
  let spot = null;
  for (let far = 17; far > 2; far -= 0.25) {
    const [x, y] = [12 + dx * far, 12 + dy * far];
    if (x < 0 || y < 0 || x > 24 || y > 24) continue;
    if (!mayDeploy(siege, x, y)) break;
    spot = [x, y];
  }
  return spot ?? [dx < 0 ? 0 : 24, dy < 0 ? 0 : 24].map((n, i) => (Math.abs(i ? dy : dx) < 0.3 ? 12 : n));
}

// Everybody at one place at the same moment, and nobody uses a skill.
export const careless = (side) => ({ auto: false, sends: [['heroes', side, 0], ...Array(4).fill(['militia', side, 0]), ...Array(2).fill(['slinger', side, 0])] });
// The militia keeps the towers busy from three places, then the others come behind the middle. Skills on Auto.
export const good = (side) => ({ auto: true, sends: [['militia', side, 0], ['militia', side - 0.07, 0], ['militia', side + 0.07, 0], ['heroes', side, 2], ['slinger', side - 0.04, 3], ['slinger', side + 0.04, 3], ['militia', side, 12]] });

export function play({ camp, heroes, army, seed = 1, plan }) {
  const siege = newSiege({ camp, heroes, army, seed });
  setAuto(siege, plan.auto);
  const sends = [...plan.sends];
  while (!siege.over) {
    while (sends.length && sends[0][2] <= siege.time) {
      const [what, side] = sends.shift();
      if (!deploy(siege, what, ...spotAt(siege, side))) throw new Error(`no place at ${side}`);
    }
    stepSiege(siege, 0.05);
    takeSiegeEvents(siege);
  }
  return siege;
}

const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
export const SIDES = Array.from({ length: 16 }, (_, i) => i / 16);

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const more = Number(process.argv[2]) || 0;
  let [time, steps] = [0, 0];
  const rows = CAMPS.flatMap((camp) => SQUADS.flatMap((squad) => Object.entries({ careless, 'one place, skills': (side) => ({ ...careless(side), auto: true }), 'good, no skills': (side) => ({ ...good(side), auto: false }), good }).map(([name, plan]) => {
    const { stage, hall } = TYPICAL[camp.id];
    const began = performance.now();
    const all = SIDES.map((side) => play({ camp, heroes: squadOf(squad, camp.level + more, stage), army: { ...camp.army, level: hall }, plan: plan(side) }));
    time += performance.now() - began;
    steps += all.reduce((sum, one) => sum + one.tick, 0);
    return {
      camp: camp.id, squad: squad.map((cls) => cls.slice(0, 3)).join(' '), plan: name,
      'lanterns by side': all.map((one) => one.over.lanterns).join(''), average: (all.reduce((sum, one) => sum + one.over.lanterns, 0) / all.length).toFixed(1),
      share: middle(all.map((one) => one.share)).toFixed(2), seconds: [Math.min, (...n) => middle(n), Math.max].map((of) => Math.round(of(...all.map((one) => one.time)))).join(' / '),
      ends: Object.entries(Object.groupBy(all, (one) => one.over.why)).map(([why, ones]) => `${why} ${ones.length}`).join(', '),
    };
  })));
  console.table(rows);
  console.log(`${(time / steps).toFixed(3)} ms for each step of 1/20 s`);
}
