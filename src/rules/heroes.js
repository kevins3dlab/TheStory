// Which heroes there are: joining, the squad and the bench, and who gets how much EXP. No drawing.
// game.heroes is the squad, in line-up order. game.bench is everybody else who has joined. A hero in neither does not exist yet.
import { CLASSES } from '../data/classes.js';
import { GEAR } from '../data/gear.js';
import { everyone } from './everyone.js';
import { canWear, tierAt } from './gear.js';
import { familyOf, withLines } from './gear-lines.js';
import { expNeeded, gainExp } from './levels.js';
import { learnedPassives } from './passives.js';
import { freshHero, unlockSkills } from './team.js';

export { everyone };

const BENCH_SHARE = 0.5;
const BEHIND = 3; // a squad hero this many levels under the best one there learns twice as fast

export const mayJoin = (cls, cleared) => cleared >= (CLASSES[cls].unlock ?? 0);

// Everybody whose stage is cleared and who is not here yet goes to the bench. Gives back the new ones.
// They come one level under the weakest in the squad. Whoever had to be won by clearing a stage wears Rare gear from that area.
// Whoever is there from the start brings nothing, like the first squad.
export function joinHeroes(game) {
  const here = everyone(game).map((h) => h.cls);
  const fresh = Object.keys(CLASSES).filter((cls) => mayJoin(cls, game.cleared) && !here.includes(cls)).map((cls) => {
    const hero = freshHero(cls);
    hero.level = Math.max(1, Math.min(...game.heroes.map((h) => h.level)) - 1);
    unlockSkills(hero, 1);
    for (const slot of CLASSES[cls].unlock ? ['weapon', 'gloves', 'hat', 'shoes'] : []) {
      const type = Object.keys(GEAR).find((t) => GEAR[t].slot === slot && canWear(cls, { type: t }));
      hero.gear[slot] = withLines({ id: game.nextItem++, type, tier: tierAt(CLASSES[cls].unlock), rank: 'rare' }, familyOf(cls) ?? undefined);
    }
    return hero;
  });
  game.bench.push(...fresh);
  return fresh;
}

// ---------- EXP ----------

const totalExp = (hero) => {
  let sum = hero.exp;
  for (let level = 1; level < hero.level; level++) sum += expNeeded(level);
  return sum;
};

// Gives everybody their part of one reward: a monster or a chest. exp: what a standing hero of the squad gets.
// fallenShare: the part for a hero who lies on the road. Gives back who gained levels: [{ hero, skills, learned }]. learned: the passives.
export function shareExp(game, exp, fallenShare = 1) {
  // Looked up before anybody is paid, so the order of the squad makes no difference.
  const best = game.heroes.reduce((a, b) => (b.level > a.level ? b : a));
  const top = { level: best.level, total: null };
  const ownPart = (hero) => Math.round(exp * (hero.fallen ? fallenShare : 1));
  const parts = game.heroes.map((hero) => {
    const own = ownPart(hero);
    if (hero.level > top.level - BEHIND) return [hero, own];
    // The extra part never carries a hero past the best one. So two heroes cannot pull each other up in turns.
    top.total ??= totalExp(best) + ownPart(best); // where the best one stands after this reward
    return [hero, own + Math.max(0, Math.min(own, top.total - totalExp(hero) - own))];
  });
  // Halves are kept for the next time, so small rewards are not lost and rounding never gives more than half.
  for (const hero of game.bench) {
    const part = Math.round(exp) * BENCH_SHARE + (hero.rest ?? 0);
    hero.rest = part % 1;
    parts.push([hero, Math.floor(part)]);
  }
  return parts.map(([hero, part]) => {
    const before = hero.level;
    return gainExp(hero, part) ? { hero, skills: unlockSkills(hero, before), learned: learnedPassives(hero, before) } : null;
  }).filter(Boolean);
}
