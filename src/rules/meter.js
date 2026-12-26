// The damage meter: who did how much, and with what. It only listens to the events of a fight, so it can never change one.
// Nothing of it is saved. A measurement: { place, time, heroes }. place: { stage } or { raid: { id, level } }. time: seconds of fighting, which is
// all the time with a monster on the road. heroes: for each class { damage, from: { what: { damage, hits, crits } } }, see dealt in rules/combat.js.
// A boss fight also has { id, kind, result }. result: null while it goes on, then 'won' or 'lost'.
import { MONSTERS } from '../data/monsters.js';
import { RAIDS } from '../data/raids.js';

export const KEPT = 5; // boss fights that stay to compare

const measure = (place) => ({ place, time: 0, heroes: {} });
// run: this run through the stage, or this raid. over: it has ended, but stays to look at until the next blow. waited: fighting time since then.
// boss: the boss fight that goes on, or null. bosses: the last ones, the newest first.
export const newMeter = () => ({ run: measure(null), over: false, waited: 0, boss: null, bosses: [], nextId: 1 });

// Measures this run anew from now on. The boss fights stay.
export const measureAnew = (meter) => Object.assign(meter, { run: measure(meter.run.place), over: false, waited: 0 });

// One step of the game. fighting: a monster is on the road.
export function tick(meter, dt, fighting) {
  if (meter.boss) meter.boss.time += dt;
  if (!fighting) return;
  if (meter.over) meter.waited += dt;
  else meter.run.time += dt;
}

function count({ heroes }, { by, from, took }, crit) {
  const hero = (heroes[by] ??= { damage: 0, from: {} });
  const row = (hero.from[from] ??= { damage: 0, hits: 0, crits: 0 });
  hero.damage += took;
  row.damage += took;
  row.hits++;
  if (crit) row.crits++;
}

const bossArrives = (meter, kind, place) => { meter.boss ??= { ...measure(place), id: meter.nextId++, kind, result: null }; };
function bossEnds(meter, result) {
  if (!meter.boss) return;
  meter.bosses = [{ ...meter.boss, result }, ...meter.bosses].slice(0, KEPT);
  meter.boss = null;
}

// The events of one step, after its tick. game: only to know which stage or raid this is.
export function take(meter, events, { stage, raid }) {
  for (const e of events) {
    if (e.dealt) {
      if (meter.over) Object.assign(meter, { run: { ...measure(null), time: meter.waited }, over: false, waited: 0 });
      meter.run.place = raid ? { raid: { id: raid.id, level: raid.level } } : { stage };
      for (const part of e.dealt) {
        count(meter.run, part, e.crit);
        if (meter.boss) count(meter.boss, part, e.crit);
      }
    } else if (e.type === 'boss') bossArrives(meter, e.kind, { stage });
    else if (e.type === 'raidstart') bossArrives(meter, RAIDS[e.id].boss, { raid: { id: e.id, level: e.level } });
    else if (e.type === 'defeat' && MONSTERS[e.kind].boss) bossEnds(meter, 'won');
    else if (e.type === 'wipe' || e.type === 'raidlost') bossEnds(meter, 'lost');
    else if (e.type === 'stageclear') meter.over = true;
    else if (e.type === 'restart') Object.assign(meter, { over: true, waited: 0, boss: null }); // a boss that the squad has left is no result
  }
}

// ---------- to show ----------

const strongestFirst = (rows) => rows.sort((a, b) => b.damage - a.damage);
const part = (some, all) => (all > 0 ? some / all : 0);
export const allDamage = ({ heroes }) => Object.values(heroes).reduce((sum, hero) => sum + hero.damage, 0);
export const perSecond = (damage, { time }) => part(damage, time);

// squad: classes that get a row even before their first hit. share: of the damage of everybody. bar: compared with the strongest.
export function heroRows(measured, squad = []) {
  const all = allDamage(measured);
  const rows = strongestFirst([...new Set([...squad, ...Object.keys(measured.heroes)])].map((cls) => ({ cls, damage: measured.heroes[cls]?.damage ?? 0 })));
  return rows.map((row) => ({ ...row, perSecond: perSecond(row.damage, measured), share: part(row.damage, all), bar: part(row.damage, rows[0].damage) }));
}

// Of one hero. share: of the damage of this hero.
export function skillRows({ heroes }, cls) {
  const { damage = 0, from = {} } = heroes[cls] ?? {};
  const rows = strongestFirst(Object.entries(from).map(([id, row]) => ({ id, ...row })));
  return rows.map((row) => ({ ...row, share: part(row.damage, damage), bar: part(row.damage, rows[0].damage) }));
}
