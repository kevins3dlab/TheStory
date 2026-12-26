// Measures the camps: the same army with a careless plan and with a good one, from every side.
// Run with: node tests/siege-measure.js        (or: node tests/siege-measure.js 2  for two levels of heroes more)
// The player's own kingdom, at one level of the Lantern Hall or at all five: node tests/siege-measure.js home 3
// The same army in each camp, only the last four groups are of another kind: node tests/siege-measure.js armies
import { pathToFileURL } from 'node:url';
import { CLASSES } from '../src/data/classes.js';
import { MAIN, finish } from './kit.js';
import { GEAR } from '../src/data/gear.js';
import { BUILDINGS } from '../src/data/kingdom.js';
import { CAMPS, RAID_ITEMS, START_ARMY, WARRIORS } from '../src/data/siege.js';
import { canWear, tierAt } from '../src/rules/gear.js';
import { familyOf, withLines } from '../src/rules/gear-lines.js';
import { WORKING, startLayout } from '../src/rules/kingdom.js';
import { homeCamp } from '../src/rules/siege-reward.js';
import { deploy, groupSize, mayDeploy, newSiege, setAuto, stepSiege, takeSiegeEvents, useItem } from '../src/rules/siege.js';

// How far players are when they have the level of a camp, from tests/simulate.js: the stage their gear comes from, how rare it is, and the levels of
// the Lantern Hall, the Barracks, the Camp and the Training Yard.
const at = (stage, hall, barracks, camp, yard, rank = 'rare') => ({ stage, rank, hall, barracks, camp, yard });
export const TYPICAL = {
  woodcutters: at(6, 1, 1, 1, 1), tollBend: at(13, 2, 1, 1, 1), crowhold: at(21, 3, 2, 2, 2), foxwatch: at(21, 3, 3, 3, 2), twinHollows: at(22, 4, 3, 3, 3),
  longLane: at(25, 4, 4, 4, 3), powderRow: at(28, 4, 4, 4, 4), thornring: at(29, 5, 4, 5, 4), brambleMaze: at(30, 5, 5, 5, 4, 'epic'), foxfireKeep: at(30, 5, 5, 5, 5, 'epic'),
};
export const SQUADS = [['fighter', 'rogue', 'mage', 'archer'], ['fighter', 'mage', 'witch', 'archer'], ['berserker', 'monk', 'mage', 'hunter'], ['rogue', 'hunter', 'witch', 'archer']]
  .map((squad) => squad.filter((cls) => CLASSES[cls]));

export function squadOf(classes, level, stage, rank = 'rare') {
  const tier = tierAt(stage);
  let id = 1000;
  return classes.map((cls, n) => ({
    cls, level, // with the first two skills it has learned. Every item has its bonus lines
    gear: finish(cls, Object.fromEntries(MAIN.map((slot, i) => [slot, withLines({ id: n * 4 + i + 1, type: Object.keys(GEAR).find((t) => GEAR[t].slot === slot && canWear(cls, { type: t })), tier, rank }, familyOf(cls) ?? undefined)])), stage, () => id++),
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

// ---------- the army ----------

const KINDS = Object.keys(WARRIORS);
const allOf = (groups) => Object.values(groups).reduce((sum, n) => sum + n, 0);
export const mostGroups = (camp) => BUILDINGS.find(({ id }) => id === 'camp').levels[camp - 1].groups;
// What somebody brings who has not chosen anything.
export const usual = (most) => ({ ...START_ARMY, militia: START_ARMY.militia + most - allOf(START_ARMY) });
// The usual army, but the last four groups are of this kind. So the kinds can be compared.
export const fourOf = (kind, most) => { const groups = usual(most - 4); return { ...groups, [kind]: (groups[kind] ?? 0) + 4 }; };
// For newSiege. levels: from TYPICAL.
export const armyOf = (groups, { hall, barracks, yard }) => ({ ...Object.fromEntries(KINDS.map((kind) => [kind, (groups[kind] ?? 0) * groupSize(kind, barracks)])), level: hall, barracks, yard });
// Everything that newSiege needs for this camp, for a player as far as TYPICAL says. more: levels of the heroes on top.
export function typical(camp, squad, { groups = usual(mostGroups(TYPICAL[camp.id].camp)), more = 0 } = {}) {
  const { stage, rank } = TYPICAL[camp.id];
  const before = CAMPS.slice(0, CAMPS.indexOf(camp)).map(({ id }) => id);
  return { camp, heroes: squadOf(squad, camp.level + more, stage, rank), army: armyOf(groups, TYPICAL[camp.id]), items: Object.keys(RAID_ITEMS).filter((item) => before.includes(RAID_ITEMS[item].camp)), groups };
}

// ---------- the player's own kingdom ----------

// Who attacks, for each level of the Lantern Hall. hero: the level of the heroes. The army buildings are as good as the hall.
export const HOME = [at(6, 1, 1, 1, 1), at(13, 2, 2, 2, 2), at(21, 3, 3, 3, 3), at(28, 4, 4, 4, 4), at(30, 5, 5, 5, 5, 'epic')].map((one, i) => ({ ...one, hero: [7, 12, 20, 32, 45][i], items: i ? Object.keys(RAID_ITEMS).slice(0, i > 1 ? 2 : 1) : [] }));
// A sensible ring: everything close together, towers and cannons near the middle, one closed wall of 48 pieces around it.
const line = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
export const RING = {
  hall: { x: 11, y: 11 }, store: { x: 7, y: 7 }, lumber: { x: 10, y: 7 }, quarry: { x: 13, y: 7 }, forge: { x: 16, y: 7 }, barracks: { x: 7, y: 11 }, yard: { x: 16, y: 11 },
  lodge: { x: 7, y: 16 }, camp: { x: 10, y: 16 }, bossGate: { x: 13, y: 16 }, cannon: { x: 9, y: 9 }, cannon2: { x: 14, y: 14 }, watchtower: { x: 14, y: 10 }, watchtower2: { x: 10, y: 14 }, watchtower3: { x: 16, y: 16 },
  walls: [...line(6, 18).flatMap((n) => [[n, 6], [n, 18]]), ...line(7, 17).flatMap((n) => [[6, n], [18, n]])],
};
export const TOWERS = ['watchtower', 'watchtower2', 'watchtower3'];
export const CANNONS = ['cannon', 'cannon2'];
// hall: its level. level: of everything else. some: other levels for some of them, such as { wall: 3 }.
export const homeOf = (layout, hall, level = hall, some = {}) => homeCamp({ kingdom: { layout, levels: { ...Object.fromEntries(WORKING.map((id) => [id, Math.max(level, BUILDINGS.find((b) => b.id === id)?.start ?? 1)])), hall, ...some } } });
// All fights against it: four squads, eight sides, with the army of a player at this level of the hall. plan: careless, oneplace or good.
export function attacks(camp, hall, plan, sides = EIGHT) {
  const { hero, stage, rank, items, ...levels } = HOME[hall - 1];
  const groups = usual(mostGroups(levels.camp));
  return SQUADS.flatMap((squad) => sides.map((side) => play({ camp, heroes: squadOf(squad, hero, stage, rank), army: armyOf(groups, levels), items, plan: plan(side, groups) })));
}

// ---------- plans ----------

// Everybody at one place at the same moment, and nobody uses a skill or throws anything.
export const careless = (side, groups = START_ARMY) => ({ auto: false, sends: [['heroes', side, 0], ...KINDS.flatMap((kind) => Array(groups[kind] ?? 0).fill([kind, side, 0]))] });
export const onePlace = (side, groups) => ({ ...careless(side, groups), auto: true }); // the same, but with skills
// Shieldbearers and militia keep the towers busy from three places, then the others come behind the middle, and the rest of the militia later.
// Skills on Auto. items: whatever there is gets thrown at a good moment.
export function good(side, groups = START_ARMY) {
  const next = (i, wide) => side + [0, -wide, wide][i % 3];
  const many = (kind) => Array.from({ length: groups[kind] ?? 0 }, (_, i) => i);
  const sends = [
    ...many('shieldbearer').map((i) => ['shieldbearer', next(i, 0.05), 0]),
    ...many('militia').map((i) => ['militia', next(i, 0.07), i < 3 ? 0 : 12]),
    ...many('wallbreaker').map((i) => ['wallbreaker', next(i, 0.02), 1.5 + (i > 2 ? 10 : 0)]),
    ['heroes', side, 2], ...many('slinger').map((i) => ['slinger', side + (i % 2 ? 0.04 : -0.04), 3]),
  ];
  sends.sort((a, b) => a[2] - b[2]);
  const first = sends[0][2]; // time stands still until somebody is there
  return { auto: true, items: true, sends: sends.map(([what, at, time]) => [what, at, time - first]) };
}
// The horn when most heroes are hitting something, the lantern where a hero is badly hurt.
function throwItems(siege) {
  const heroes = siege.units.filter((unit) => unit.cls && !unit.down);
  const hurt = heroes.find((unit) => unit.hp < unit.maxHp * 0.5);
  if (siege.items.lantern && hurt) useItem(siege, 'lantern', hurt.x, hurt.y);
  const busy = heroes.filter((unit) => unit.act === 'attack');
  if (siege.items.horn && siege.time > 8 && busy.length >= 3) useItem(siege, 'horn', busy[0].x, busy[0].y);
}

export function play({ camp, heroes, army, items = [], seed = 1, plan }) {
  const siege = newSiege({ camp, heroes, army, items, seed });
  setAuto(siege, plan.auto);
  const sends = [...plan.sends];
  while (!siege.over) {
    while (sends.length && sends[0][2] <= siege.time) {
      const [what, side] = sends.shift();
      if (!deploy(siege, what, ...spotAt(siege, side))) throw new Error(`${camp.id}: no place for ${what} at ${side}`);
    }
    stepSiege(siege, 0.05);
    if (plan.items) throwItems(siege);
    takeSiegeEvents(siege);
  }
  return siege;
}

const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
export const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
export const SIDES = Array.from({ length: 16 }, (_, i) => i / 16);
export const EIGHT = SIDES.filter((_, i) => i % 2 === 0);
// One number for how well it went: lanterns, how much has fallen, and up to 1 for a quick end.
export const scoreOf = (siege) => siege.over.lanterns + siege.over.share + (siege.over.why === 'all' ? siege.left / 180 : 0);

const isMain = import.meta.url === pathToFileURL(process.argv[1] ?? '').href;
if (isMain && process.argv[2] === 'home') {
  const halls = process.argv[3] ? [Number(process.argv[3])] : [1, 2, 3, 4, 5];
  const about = (list) => `${mean(list.map((one) => one.over.lanterns)).toFixed(2)}, ${Math.round(100 * mean(list.map((one) => one.over.share)))}%, ${Math.round(mean(list.map((one) => one.time)))} s`;
  const rows = halls.flatMap((hall) => {
    const under = hall - 1; // at the first level: the ruins are not built yet
    const all = (ids, level) => Object.fromEntries(ids.map((id) => [id, level]));
    const kinds = hall > 1 ? { 'ring, only towers better': all(TOWERS, hall), 'ring, only cannons better': all(CANNONS, hall), 'ring, only walls better': { wall: hall } } : { 'ring, only towers built': all(TOWERS, 1), 'ring, only cannons built': all(CANNONS, 1) };
    const camps = {
      'start places': homeOf(startLayout(), hall), ring: homeOf(RING, hall), 'ring, one level lower': homeOf(RING, hall, under),
      ...Object.fromEntries(Object.entries(kinds).map(([name, some]) => [name, homeOf(RING, hall, under, some)])),
    };
    return Object.entries(camps).map(([name, camp]) => ({ hall, name, ...Object.fromEntries(Object.entries({ careless, 'one place, skills': onePlace, good }).map(([title, plan]) => [title, about(attacks(camp, hall, plan))])) }));
  });
  console.table(rows);
  console.log('lanterns, how much has fallen, seconds');
} else if (isMain && process.argv[2] === 'armies') {
  const only = process.argv.slice(3); // names of camps, or all of them
  console.table(CAMPS.filter(({ id }) => !only.length || only.includes(id)).map((camp) => {
    const { barracks, camp: holds } = TYPICAL[camp.id];
    const open = BUILDINGS.find(({ id }) => id === 'barracks').levels[barracks - 1].kinds;
    const scores = open.map((kind) => {
      const groups = fourOf(kind, mostGroups(holds));
      const all = SQUADS.flatMap((squad) => SIDES.map((side) => play({ ...typical(camp, squad, { groups }), plan: good(side, groups) })));
      return { kind, score: mean(all.map(scoreOf)), lanterns: mean(all.map((one) => one.over.lanterns)) };
    });
    return { camp: camp.id, ...Object.fromEntries(scores.map(({ kind, score, lanterns }) => [kind, `${score.toFixed(2)} (${lanterns.toFixed(2)})`])), best: scores.reduce((a, b) => (b.score > a.score ? b : a)).kind };
  }));
} else if (isMain) {
  const more = Number(process.argv[2]) || 0;
  let [time, steps] = [0, 0];
  const plans = { careless, 'one place, skills': onePlace, good };
  const only = process.argv.slice(3);
  const rows = CAMPS.filter(({ id }) => !only.length || only.includes(id)).flatMap((camp) => Object.entries(plans).map(([name, plan]) => {
    const began = performance.now();
    const bySquad = SQUADS.map((squad) => { const setup = typical(camp, squad, { more }); return EIGHT.map((side) => play({ ...setup, plan: plan(side, setup.groups) })); });
    const all = bySquad.flat();
    time += performance.now() - began;
    steps += all.reduce((sum, one) => sum + one.tick, 0);
    return {
      camp: camp.id, plan: name, average: mean(all.map((one) => one.over.lanterns)).toFixed(2),
      'by squad': bySquad.map((list) => mean(list.map((one) => one.over.lanterns)).toFixed(1)).join(' '),
      'by side': EIGHT.map((_, i) => mean(bySquad.map((list) => list[i].over.lanterns)).toFixed(1)).join(' '),
      share: middle(all.map((one) => one.share)).toFixed(2), seconds: [Math.min, (...n) => middle(n), Math.max].map((of) => Math.round(of(...all.map((one) => one.time)))).join(' / '),
      ends: Object.entries(Object.groupBy(all, (one) => one.over.why)).map(([why, ones]) => `${why} ${ones.length}`).join(', '),
    };
  }));
  console.table(rows);
  console.log(`${(time / steps).toFixed(3)} ms for each step of 1/20 s`);
}
