// Skills and ultimates in a siege. No drawing. What each one does here is in data/siege.js, its numbers are in skills.js and ultimates.js.
// Nothing hits at once: a skill puts its blows in siege.due, and rules/siege.js lets them land in their step.
import { CLASSES } from '../data/classes.js';
import { CRACKS, FREEZE, HEX, MARK } from '../data/effects.js';
import { SPECIALS } from '../data/gear-lines.js';
import { HELPERS } from '../data/helpers.js';
import { HERO_SKILLS, SIEGE, SIEGE_CHANT, SIEGE_SKILLS, SIEGE_ULTIMATES } from '../data/siege.js';
import { SKILLS } from '../data/skills.js';
import { ULTIMATE, ULTIMATES } from '../data/ultimates.js';
import { random } from './siege.js';
import { addBeat, chantBonus, isHurt, nextChant, changeChant, sounding } from './chant.js';
import { farFrom } from './siege-path.js';
import { canUse, skillsOf } from './team.js';
import { ultimateOf } from './ultimates.js';

const places = (units) => units / SIEGE.place;
const BETWEEN = 0.15; // seconds between the hits of one skill
const POISON = { count: 5, every: 2, power: 0.2 }; // one poison: as much as Slow Venom does in 10 seconds
const LONG = 1.5; // everybody can use a skill this far away

// What a skill does in a siege, or null if it does not fit yet.
export function siegeSkill(id) {
  const here = Object.hasOwn(SIEGE_SKILLS, id) ? SIEGE_SKILLS[id] : null;
  return here && !here.later ? { ...SKILLS[id], ...here } : null;
}
// The skills a hero can choose from: those on the bar. If they do not fill the places, also everything else that was learned. hero may have no bar.
export function siegeSkillsOf(hero) {
  const fits = (id) => id && canUse(hero, id) && siegeSkill(id);
  const bar = (hero.equipped ?? []).filter(fits);
  return bar.length >= HERO_SKILLS.most ? bar : [...new Set([...bar, ...skillsOf(hero.cls).filter(fits)])];
}
// The skills that come along: those of wish that fit, each once, and the first others that fit in the places left.
export function siegeSkillsFor(hero, wish) {
  const fit = siegeSkillsOf(hero);
  const first = Array.isArray(wish) ? wish.filter((id) => fit.includes(id)) : [];
  return [...new Set([...first, ...fit])].slice(0, HERO_SKILLS.most);
}

const standing = (siege) => siege.buildings.filter((one) => !one.fallen);
const heroesOf = (siege) => siege.units.filter((unit) => unit.cls && !unit.down);
const byNeed = (a, b) => a.hp / a.maxHp - b.hp / b.maxHp;
const middleOf = ({ x, y, size = 1 }) => [x + size / 2, y + size / 2];

// What the hero is at right now if it is close enough, otherwise the closest building.
function aimAt(siege, hero, reach) {
  const now = [...siege.buildings, ...siege.walls].find((one) => one.id === hero.hits && !one.fallen);
  if (now && farFrom(now, hero.x, hero.y) <= reach) return now;
  const near = standing(siege).map((one) => ({ one, far: farFrom(one, hero.x, hero.y) })).filter(({ far }) => far <= reach);
  return near.length ? near.reduce((a, b) => (b.far < a.far ? b : a)).one : null;
}

// What a hit leaves behind on a building.
const marksOf = (skill) => ({
  still: skill.stun ?? skill.holds ?? skill.frog ?? skill.pins?.time ?? (skill.freeze ? FREEZE.time : 0),
  more: skill.mark ? { part: MARK.more, left: MARK.time } : skill.cracks ? { part: skill.cracks * CRACKS.each, left: CRACKS.time } : null,
  less: skill.hex ? { part: HEX.less, left: HEX.time } : null,
  slow: skill.slow ? { part: skill.slow, left: 1.5 } : null, // the next hit of the field starts it again
  cuts: skill.cuts ?? 0,
});

function addBlow(siege, hero, after, blow) {
  siege.due.push({ in: after, by: hero.id, learned: true, from: { x: hero.x, y: hero.y }, ...blow });
}
function addPoison(siege, hero, after, count, blow) {
  for (let i = 1; count && i <= POISON.count; i++) addBlow(siege, hero, after + i * POISON.every, { to: blow.to, x: blow.x, y: blow.y, radius: blow.radius, power: count * POISON.power });
}

function callHelpers(siege, hero, helper, count) {
  const { hp, atk, attackEvery, time, stays } = HELPERS[helper];
  for (let i = 0; i < count; i++) {
    siege.units.push({
      id: `u${siege.units.length}`, kind: helper, owner: hero.id, x: hero.x, y: hero.y, hp: hero.maxHp * hp, maxHp: hero.maxHp * hp, atk: hero.atk * atk,
      every: attackEvery, range: SIEGE.reach, speed: 2, face: hero.face, act: 'idle', cd: 0, down: false, target: null, hits: null, ...(stays ? {} : { leaves: time }),
    });
  }
}
export function bringPet(siege, hero) {
  const { pet } = CLASSES[hero.cls];
  if (!pet) return null;
  const old = siege.units.find((unit) => unit.owner === hero.id && unit.kind === pet);
  if (!old) callHelpers(siege, hero, pet, 1);
  else if (old.down) Object.assign(old, { x: hero.x, y: hero.y, hp: old.maxHp, down: false, target: null, hits: null });
  return old;
}

// Why Auto would wait: nobody needs it, or nothing is being attacked.
function isWorth(siege, hero, skill) {
  const part = hero.hp / hero.maxHp;
  if (skill.kind === 'heal') return (skill.self ? part : Math.min(...heroesOf(siege).map((h) => h.hp / h.maxHp))) < skill.below;
  if (skill.kind === 'guard') return part < 0.75;
  if (skill.feast && part >= skill.below) return false;
  return hero.act === 'attack' && part > (skill.above ?? 0);
}

// ---------- the Chanter: siege.chant, verse and voice are in chant.js ----------

export const chanterOf = (siege) => heroesOf(siege).find((unit) => unit.cls === 'chanter');
export const squadIsHurt = (siege) => isHurt(heroesOf(siege), (h) => h.hp / h.maxHp, siege.chant?.id);
export const atHall = (siege, hero) => siege.buildings.some((one) => one.id === hero.target && one.kind === 'hall');
const NOTHING = { faster: 0, more: 0, less: 0 };
// What the chants do for one fighter right now: all of it for a hero, a part for a warrior close by, nothing for helpers.
export function chantFor(siege, unit) {
  if (!siege.chant || unit.owner) return NOTHING;
  const all = chantBonus(siege);
  if (unit.cls) return all;
  const chanter = chanterOf(siege);
  if (!chanter || !isNear(unit, chanter, SIEGE_CHANT.near)) return NOTHING;
  return Object.fromEntries(Object.entries(all).map(([what, part]) => [what, part * SIEGE_CHANT.warriors]));
}
export function sing(siege, id, emit, keep = 0) {
  changeChant(siege.chant, id, keep);
  const { x, y } = chanterOf(siege);
  emit({ type: 'chant', id, x, y });
}
export function beatIn(siege, emit) {
  const chanter = chanterOf(siege); // may have fallen in this very step, while the fans were still in the air
  if (!chanter || !siege.chant || siege.chant.full > 0) return;
  const { x, y } = chanter;
  const beats = siege.chant.beats + 1;
  const full = addBeat(siege.chant);
  emit({ type: 'beat', beats, x, y });
  if (full) emit({ type: 'rhythm', x, y });
}

// The friend's skill with the longest wait. null: none, or on Auto none that is worth it.
function longestWait(siege, hero, least) {
  const waits = heroesOf(siege).filter((h) => h !== hero).flatMap((friend) => friend.skills.map((one) => ({ friend, one })));
  const longest = waits.reduce((a, b) => (a && a.one.left >= b.one.left ? a : b), null);
  return longest && longest.one.left > 0 && longest.one.left >= least ? longest : null;
}

// Skills that hit nothing themselves. Returns false if there is nothing to do.
function helps(siege, hero, skill, target, emit, auto) {
  if (skill.kind === 'tune') {
    const next = siege.chant && nextChant(siege.chant, squadIsHurt(siege), atHall(siege, hero), !auto);
    if (!next) return false;
    sing(siege, next, emit, skill.old);
  } else if (skill.kind === 'encore') {
    const longest = longestWait(siege, hero, auto ? skill.least : 0);
    if (!longest) return false;
    const { friend, one } = longest;
    one.left = 0;
    emit({ type: 'encore', from: hero.cls, to: friend.cls, skill: one.id, x: hero.x, y: hero.y, toX: friend.x, toY: friend.y });
  } else if (skill.kind === 'voice') siege.voice = skill.time;
  else {
    const [x, y] = middleOf(target);
    siege.bell = { to: target.id, by: hero.id, x, y, radius: places(skill.radius), power: skill.power * (1 + hero.stronger), left: skill.time, all: skill.time };
  }
  return true;
}

// Fan Wave and Dance of Silk: what the chants add. The friend in front is the hero closest to the target.
function withChants(siege, hero, skill, target) {
  if (skill.fullHits && siege.chant?.full > 0) return { ...skill, hits: skill.fullHits };
  if (!skill.chants) return skill;
  const { shelters, time, ...more } = Object.assign({}, ...sounding(siege).map((id) => skill.chants[id]));
  if (shelters) {
    const friends = heroesOf(siege).filter((h) => h !== hero);
    const far = (h) => farFrom(target, h.x, h.y);
    guard(friends.length ? friends.reduce((a, b) => (far(b) < far(a) ? b : a)) : hero, shieldOf(hero, { amount: shelters }), time);
  }
  return { ...skill, ...more };
}

// A ring only hurts: no luck, no beat and no echo.
function ringBell(siege, hero) {
  const { to, by, x, y, radius, power } = siege.bell;
  addBlow(siege, hero, 0, { to, by, x, y, radius, power, plain: true });
}

// Uses one skill of a hero, one of hero.skills. Returns false if it is not possible right now, and with auto also if it is not worth it.
export function castSkill(siege, hero, one, emit, auto = false) {
  if (!one) return false;
  const { id, left } = one;
  const skill = siegeSkill(id);
  if (!skill || left > 0 || hero.down || (auto && !isWorth(siege, hero, skill))) return false;
  const radius = places(skill.radius ?? 0);
  const before = siege.due.length;
  let [toX, toY] = [hero.x, hero.y];
  if (skill.kind === 'heal') {
    const hurt = heroesOf(siege).filter((h) => h.hp < h.maxHp).sort(byNeed);
    if (skill.self ? hero.hp >= hero.maxHp : !hurt.length) return false;
    const others = hurt.filter((h) => h !== hero);
    const who = skill.self ? [hero] : skill.both ? [hero, ...others.slice(0, 1)] : hurt.slice(0, 1);
    [toX, toY] = [who[0].x, who[0].y];
    siege.due.push({ in: 0, mend: skill.amount * (1 + hero.healing), who: skill.all ? null : who.map((h) => h.id) });
  } else if (skill.kind === 'guard') {
    guard(hero, shieldOf(hero, skill), skill.time, id);
    hero.sure ||= !!skill.ambush;
    if (skill.power) addBlow(siege, hero, 0, { x: hero.x, y: hero.y, radius, power: skill.power }); // Counter Stance answers whatever is close
  } else {
    const target = aimAt(siege, hero, Math.max(hero.range, places(skill.far ?? 0), LONG));
    if (!target || (skill.cost && hero.hp <= hero.maxHp * skill.cost)) return false;
    [toX, toY] = middleOf(target);
    if (['tune', 'encore', 'bell', 'voice'].includes(skill.kind)) {
      if (!helps(siege, hero, skill, target, emit, auto)) return false;
    } else hit(siege, hero, withChants(siege, hero, skill, target), target, radius);
  }
  if (skill.cost) hero.hp -= hero.maxHp * skill.cost;
  if (skill.feast) siege.due.push({ in: 0, mend: skill.feast * (1 + hero.healing), who: [hero.id] });
  if (skill.oath) hero.hot = { left: skill.oath.time, faster: skill.oath.faster, rage: 0, noFall: false };
  if (skill.pet) {
    const pet = bringPet(siege, hero);
    if (pet && skill.lures) pet.lures = skill.lures;
  }
  if (skill.friends) for (const unit of siege.units) if (!unit.down && isNear(unit, hero, places(skill.friends))) guard(unit, shieldOf(hero, skill), skill.time);
  const own = siege.due.slice(before); // without the bell, which no Echo rings again
  if (siege.bell && skill.kind !== 'bell') ringBell(siege, hero);
  beatIn(siege, emit);
  specials(siege, hero, id, own);
  one.left = one.all;
  hero.pause = HERO_SKILLS.pause;
  hero.ult.charge = hero.ult.open ? Math.min(1, hero.ult.charge + SIEGE_ULTIMATES.skill * (1 + hero.fills)) : 0;
  emit({ type: 'skill', cls: hero.cls, id, x: hero.x, y: hero.y, toX, toY, radius });
  return true;
}

// A shield takes a part of every hit here. Healing lines make that part bigger, but never everything.
const shieldOf = (hero, { amount }) => Math.max(amount, Math.min(0.9, amount * (1 + hero.healing)));

// The special lines that work with skills. blows: what the skill has just put on its way.
function specials(siege, hero, id, blows) {
  const first = blows.find((blow) => !blow.mend);
  if (hero.breaker > 0 && first) { // there are no strong hits here
    const cracks = Math.floor(hero.breaker) + (random(siege) < hero.breaker % 1 ? 1 : 0);
    if (cracks) first.more = { part: (first.more?.part ?? 0) + cracks * CRACKS.each, left: CRACKS.time };
  }
  const { kinds, after } = SPECIALS.echo;
  if (hero.echo > 0 && kinds.includes(SKILLS[id].kind) && random(siege) < hero.echo) siege.due.push(...blows.map((blow) => ({ ...blow, in: blow.in + after })));
}

const isNear = (a, b, reach) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= reach * reach;
// id: the skill it came from. Without it: an ultimate or a friend.
const guard = (unit, amount, left, id) => { if (!unit.guard || unit.guard.amount <= amount) unit.guard = { amount, left, id }; };

function hit(siege, hero, skill, target, radius) {
  const [x, y] = middleOf(target);
  const blow = { to: target.id, x, y, radius: 0, power: skill.power, crit: !!skill.crit, ...marksOf(skill) };
  if (skill.kind === 'helpers') {
    callHelpers(siege, hero, skill.helper, skill.count);
    if (skill.power) addBlow(siege, hero, 0.3, { ...blow, radius });
    return;
  }
  if (skill.kind === 'line') { // on past the target, as far as the skill goes
    const [dx, dy] = [x - hero.x, y - hero.y];
    const long = Math.sqrt(dx * dx + dy * dy) || 1;
    const far = Math.max(long, places(skill.far ?? skill.reach ?? skill.radius));
    for (let i = 0; i < (skill.hits ?? 1); i++) addBlow(siege, hero, 0.2 + i * BETWEEN, { ...blow, power: blow.power * (i ? skill.backs ?? 1 : 1), ...(skill.beats ? { beat: true } : {}), line: { x: hero.x + (dx / long) * far, y: hero.y + (dy / long) * far } });
    return;
  }
  const field = skill.kind === 'field';
  const around = skill.kind === 'strike' ? 0 : radius;
  const every = field || skill.pet ? skill.every ?? BETWEEN : BETWEEN;
  const count = field ? Math.round(skill.time / every) : skill.hits ?? 1;
  for (let i = 0; i < count; i++) addBlow(siege, hero, 0.2 + i * every, { ...blow, radius: around, ...(skill.spread ? { spread: places(skill.spread), n: i } : {}) });
  if (skill.turns) { // the more HP is missing, the more turns
    const turns = skill.turns.always ? skill.turns.most : Math.ceil(skill.turns.most * (1 - hero.hp / hero.maxHp));
    for (let i = 1; i <= turns; i++) addBlow(siege, hero, 0.2 + i * skill.turns.every, { ...blow, radius: around, power: skill.turns.power });
  }
  if (skill.rains) for (let i = 1; i <= Math.round(skill.rains.time / skill.rains.every); i++) addBlow(siege, hero, 0.2 + i * skill.rains.every, { ...blow, radius: around, power: skill.rains.power });
  addPoison(siege, hero, 0.2, skill.poison, { ...blow, radius: around });
}

// ---------- ultimates ----------

export const ultimateAt = (hero) => ({ charge: 0, open: !!ultimateOf(hero) }); // open: learned

export function castUltimate(siege, hero, emit, auto = false) {
  const id = ultimateOf(hero);
  if (!id || hero.down || hero.ult.charge < 1) return false;
  const target = aimAt(siege, hero, Math.max(hero.range, SIEGE_ULTIMATES.reach));
  if (!target) return false;
  const ult = ULTIMATES[id];
  const [x, y] = middleOf(target);
  const wide = (units) => places(SIEGE_ULTIMATES.radius[id] ?? units ?? 0);
  const biggest = wide(ult.radius ?? ult.last?.radius);
  if (auto) { // nothing is wasted on a nearly beaten rest
    const there = standing(siege).filter((one) => farFrom(one, x, y) <= Math.max(biggest, 1));
    if (hero.act !== 'attack' || there.reduce((sum, one) => sum + one.hp, 0) < hero.atk * ULTIMATE.worth) return false;
  }
  const blowOf = (one, n, last) => ({
    to: target.id, x, y, radius: wide(one.radius), power: one.power, ult: id, n, last, ...marksOf({ ...one, mark: ult.marks }),
    ...(one.radius ? {} : { spread: SIEGE_ULTIMATES.reach }),
  });
  for (let n = 0; n < ult.count; n++) {
    const blow = blowOf(ult, n, !ult.last && n === ult.count - 1);
    addBlow(siege, hero, ult.first + n * ult.every, blow);
    addPoison(siege, hero, ult.first + n * ult.every, ult.poison, blow);
  }
  if (ult.last?.each) { // every cut lights up again
    for (let n = 0; n < ult.count; n++) addBlow(siege, hero, ult.last.at, blowOf(ult.last, n, n === ult.count - 1));
  } else if (ult.last) addBlow(siege, hero, ult.last.at, blowOf(ult.last, ult.count, true));
  if (ult.light) for (let i = 1; i <= ult.light.time; i++) siege.due.push({ in: ult.time + i, mend: ult.light.part * (1 + hero.healing), who: null });
  if (ult.verse) siege.verse = ult.verse.time;
  if (ult.calls) callHelpers(siege, hero, ult.calls.helper, ult.calls.count);
  if (ult.fury) hero.hot = { left: ult.time, ...ult.fury, noFall: true };
  else guard(hero, 1, ult.time);
  hero.ult.charge = 0;
  emit({ type: 'ultimate', cls: hero.cls, id, x: hero.x, y: hero.y, toX: x, toY: y, radius: biggest, time: ult.time });
  return true;
}
