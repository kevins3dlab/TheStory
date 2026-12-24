// Combat rules. No page, canvas, storage or clock in here, so tests can run them.
// Positions are world units. Heroes only ever add to x; the camera follows them.
import { CHEST } from '../data/chest.js';
import { CLASSES } from '../data/classes.js';
import { SKILLS } from '../data/skills.js';
import { MONSTERS, FIGHTS, MAX_STAGE, STAGE_GROWTH, LATE_GROWTH, LAST_GROWTH, BIG_BOSSES } from '../data/monsters.js';
import { chestState, fillChest, openChest, savedChest } from './chest.js';
import { joinedOf, putInBag, rollDrop } from './gear.js';
import { everyone, joinHeroes, shareExp } from './heroes.js';
import { heroStats, monsterExp, rageOf } from './levels.js';
import { isOpen, roundTime } from './stages.js';
import { goesByItself, isValidLineup, freshProgress } from './team.js';

export const REVIVE_TIME = 8;
export const WALK = 95; // squad walking speed
export const RETURN_SPEED = 185; // a revived hero hurries to catch up
export const MAX_DT = 0.1;
export const MAX_EVENTS = 200;
const GAP = 55; // space between heroes while walking
const BEHIND = 46; // close-up heroes stand this far behind each other, so nobody and no HP bar is hidden
const LEAD = 200; // where the front hero sits, measured from the left screen edge
const OFFSCREEN = 30; // how far outside the left edge a revived hero starts
const SPAWN_AHEAD = 800; // past the right edge of the widest screen
export const WIPE_PAUSE = 1.8; // a short look at the fallen squad before the restart
const REST_HEAL = 0.08; // part of max HP restored after each fight. After the last one of a stage it is everything
const SHOT_SPEED = 620;
const FLY_ON = 150; // how far past a beaten target a shot still finds a new one
const WAVE_EVERY = 3; // the next wave comes after this many seconds,
const WAVE_AT = 2; // or when this few monsters are left,
const WAVE_GAP = 1.2; // but never sooner than this
const RUSH_SPEED = 340; // monsters run in from far away, so there is less waiting
const RUSH_UNTIL = 270; // and slow to a walk this close to a hero
const TOUCH = 24; // a monster walks on until it is this close to a hero
const AFTER_SKILL = 0.35; // seconds from a skill or a strong hit to the next normal attack, and from a strong hit to the next skill
const BITE_ROWS = 1.9; // how many places back from the front a monster can still lunge from

// The lasting part of a hero, as a copy: what is saved, and all there is of a hero on the bench.
const lasting = ({ cls, level, exp, equipped, manual, gear }) => ({ cls, level, exp, equipped: [...equipped], manual: [...manual], gear: { ...gear } });

// random decides what drops and which hits are critical. Tests pass their own, so the same things happen every time.
export function newGame(progress = freshProgress(), random = Math.random) {
  const game = {
    random, stage: progress.stage, fight: progress.fight, gold: progress.gold, repeat: progress.repeat,
    bag: [...progress.bag], nextItem: progress.nextItem,
    cleared: progress.cleared, best: { ...progress.best },
    // Seconds since fight 1 of this try, and what that was when the current fight began. null: not known.
    clock: progress.began, began: progress.began,
    auto: progress.auto,
    chest: { ...progress.chest, called: false },
    wipes: 0, // in a row on this stage
    heroes: progress.lineup.map((cls) => lasting({ ...progress.heroes[cls], cls })),
    bench: Object.keys(progress.heroes).filter((cls) => !progress.lineup.includes(cls)).map((cls) => lasting({ ...progress.heroes[cls], cls })),
    monsters: [], waves: [], waveIn: 0, shots: [], events: [], nextId: 1,
  };
  resetPositions(game);
  welcome(game); // a save from before this hero existed
  return game;
}

function welcome(game) {
  for (const { cls } of joinHeroes(game)) emit(game, { type: 'join', hero: cls });
}

// The part of the game that gets saved. A fight always starts again after loading, so the clock is saved as it was when
// the fight began. The running clock would also make every autosave look like news.
export const progressOf = (game) => ({
  stage: game.stage, fight: game.fight, gold: game.gold, repeat: game.repeat,
  bag: [...game.bag], nextItem: game.nextItem,
  cleared: game.cleared, best: { ...game.best }, began: game.began,
  auto: game.auto, chest: savedChest(game.chest),
  lineup: game.heroes.map((h) => h.cls),
  heroes: Object.fromEntries(everyone(game).map((h) => {
    const { cls, ...rest } = lasting(h);
    return [cls, rest];
  })),
});

// How a hero starts a stage: every skill and the strong hit are ready, and nothing is left from the fight before.
const rested = () => ({
  strongIn: 0, cooldowns: {}, guardFor: 0, guard: 0, guardBy: null,
  healed: [], // healing by damage in the last second: { left, amount }
  wanted: [], // skills the player tapped, first tap first
});

function resetPositions(game) {
  game.monsters = [];
  game.waves = [];
  game.waveIn = 0;
  game.shots = [];
  game.chest.here = null; // nothing is paid and nothing is lost: a full gauge and the wish to open it stay
  game.camera = 0;
  game.wipeIn = 0;
  game.spawnIn = 0.25;
  game.heroes.forEach((hero, i) => Object.assign(hero, {
    x: LEAD - i * GAP, dir: 1, hp: maxHp(hero), fallen: false, reviveIn: 0, returning: false,
    moving: false, attackIn: 0, castIn: 0, ...rested(),
  }));
}

// Shared by a wipe, a new line-up and entering a stage.
export function restartStage(game) {
  game.fight = 0;
  game.clock = game.began = 0;
  resetPositions(game);
  emit(game, { type: 'restart' });
}

// Goes to any open stage, also during the pause after a wipe. Returns false if the stage is locked.
export function enterStage(game, stage) {
  if (!isOpen(game.cleared, stage)) return false;
  game.stage = stage;
  game.wipes = 0;
  restartStage(game);
  emit(game, { type: 'enter', stage });
  return true;
}

// Changing the line-up starts the current stage again. Whoever is not in it goes to the bench. Returns false if not allowed.
export function changeLineup(game, lineup) {
  if (!isValidLineup(lineup, joinedOf(game))) return false;
  if (lineup.every((cls, i) => game.heroes[i].cls === cls)) return true;
  const all = everyone(game);
  game.heroes = lineup.map((cls) => all.find((h) => h.cls === cls));
  game.bench = all.filter((h) => !lineup.includes(h.cls)).map(lasting);
  restartStage(game);
  emit(game, { type: 'lineup' });
  return true;
}

// The player taps a skill: it goes off as soon as it can. A second tap before that takes it back.
// A fall, a restart and the end of a stage forget it. Returns false if there is nothing to tap.
export function tapSkill(game, cls, id) {
  const hero = game.heroes.find((h) => h.cls === cls);
  if (!hero || hero.fallen || !id || !hero.equipped.includes(id)) return false;
  hero.wanted = hero.wanted.includes(id) ? hero.wanted.filter((one) => one !== id) : [...hero.wanted, id];
  return true;
}

// Every change of gear goes through here: change(game) is wear, takeOff or wearBest from rules/gear.js.
// HP stays what it was, or drops to the new top. So a hat never heals and never kills, however often it is swapped.
export function changeGear(game, change) {
  const result = change(game);
  for (const hero of game.heroes) hero.hp = Math.min(hero.hp, maxHp(hero));
  return result;
}

// The screen collects events to draw numbers and effects. Oldest are dropped if nobody does.
export const takeEvents = (game) => game.events.splice(0);

function emit(game, event) {
  game.events.push(event);
  if (game.events.length > MAX_EVENTS) game.events.shift();
}

export const maxHp = (hero) => heroStats(hero).maxHp;
const standing = (game) => game.heroes.filter((h) => !h.fallen);
const nearest = (list, x) =>
  list.reduce((best, one) => (!best || Math.abs(one.x - x) < Math.abs(best.x - x) ? one : best), null);

export function step(game, dt) {
  dt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), MAX_DT) : 0;
  if (dt === 0) return;

  if (game.wipeIn > 0) {
    game.wipeIn -= dt;
    if (game.wipeIn <= 0) restartStage(game);
    return;
  }
  const { here } = game.chest;
  if (here) here.dropIn = Math.max(0, here.dropIn - dt);
  else if (game.clock !== null) game.clock += dt; // the clock stands still while the squad breaks a chest

  if (here) {
    // No new monsters until the chest is gone.
  } else if (game.waves.length) {
    game.waveIn -= dt;
    const early = game.monsters.length <= WAVE_AT && game.waveIn <= WAVE_EVERY - WAVE_GAP;
    if (game.waveIn <= 0 || early) spawnWave(game);
  } else if (!game.monsters.length) {
    game.spawnIn -= dt;
    if (game.spawnIn <= 0) spawnFight(game);
  }

  for (const hero of game.heroes) if (hero.fallen) waitToRevive(game, hero, dt);
  moveHeroes(game, dt);
  for (const hero of standing(game)) heroActs(game, hero, dt);
  moveShots(game, dt);
  clearDefeated(game); // before monsters act, so a beaten monster never hits back
  for (const monster of game.monsters) monsterActs(game, monster, dt);
  checkFalls(game);
  moveCamera(game, dt);
}

export function spawnFight(game) {
  game.monsters = [];
  game.waves = [...FIGHTS[(game.stage - 1) % FIGHTS.length][game.fight]];
  spawnWave(game);
}

const late = (growth, key, stage) => growth[key] ** Math.max(0, stage - growth.from);

function spawnWave(game) {
  const { stage } = game;
  let x = game.camera + SPAWN_AHEAD;
  for (const kind of game.waves.shift()) {
    const m = MONSTERS[kind];
    const big = m.boss && BIG_BOSSES[stage];
    const grow = (key) => (1 + (stage - 1) * STAGE_GROWTH[key]) * late(LATE_GROWTH, key, stage) * late(LAST_GROWTH, key, stage) * (big ? big[key] : 1);
    const hp = Math.round(m.hp * grow('hp'));
    const touch = m.boss ? 50 : TOUCH;
    game.monsters.push({
      id: game.nextId++, kind, boss: !!m.boss, x, dir: -1,
      hp, maxHp: hp, atk: m.atk * grow('atk'),
      touch, reach: m.boss ? touch : touch + m.room * BITE_ROWS, attackIn: 0.4, stunFor: 0,
    });
    x += m.room;
    if (m.boss) emit(game, { type: 'boss' });
  }
  game.waveIn = WAVE_EVERY;
}

// ---------- heroes ----------

function waitToRevive(game, hero, dt) {
  hero.reviveIn -= dt;
  if (hero.reviveIn <= 0) standUp(game, hero);
}

function standUp(game, hero) {
  Object.assign(hero, {
    fallen: false, reviveIn: 0, returning: true, hp: maxHp(hero), x: game.camera - OFFSCREEN, dir: 1, attackIn: 0, castIn: 0,
  });
  emit(game, { type: 'revive', hero: hero.cls, x: hero.x });
}

// Close-up heroes strike past the ones before them. row: who is on the road, front first. Somebody who is not in it stands in front.
export function rangeIn(row, { cls }) {
  const { range, shot } = CLASSES[cls];
  return shot ? range : range + BEHIND * Math.max(0, row.filter((h) => !CLASSES[h.cls].shot).findIndex((h) => h.cls === cls));
}

// Whoever is still on the way back lines up behind the others, because nobody makes room by stepping back.
const rangeOf = (game, hero) => rangeIn(standing(game).sort((a, b) => a.returning - b.returning), hero);

const targetOf = (game, hero) => {
  // A returning hero steps fully onto the screen before stopping to fight.
  if (hero.returning && hero.x < game.camera + OFFSCREEN) return null;
  const monster = game.chest.here ?? nearest(game.monsters, hero.x); // a chest and monsters are never there together
  return monster && Math.abs(monster.x - hero.x) <= rangeOf(game, hero) ? monster : null;
};

function moveHeroes(game, dt) {
  const heroes = standing(game);
  const fighting = heroes.some((h) => targetOf(game, h));
  // Where 1st place should be, judged by the heroes already walking together.
  const group = heroes.filter((h) => !h.returning);
  const place = (h) => game.heroes.indexOf(h) * GAP;
  const front = group.length ? group.reduce((sum, h) => sum + h.x + place(h), 0) / group.length : null;

  for (const hero of heroes) {
    const behind = front === null ? 0 : front - place(hero) - hero.x;
    if (hero.returning && (front === null ? hero.x >= game.camera + LEAD : behind < 4)) hero.returning = false;

    const entering = hero.returning && hero.x < game.camera + OFFSCREEN;
    const onlyBehind = game.monsters.length > 0 && game.monsters.every((m) => m.x < hero.x);
    hero.moving = !targetOf(game, hero) && (entering || !onlyBehind);
    if (!hero.moving) continue;
    // Ahead of your place: stroll. Behind it: hurry. Never backwards.
    const pace = Math.min(1.6, Math.max(fighting ? 1 : 0.5, 1 + behind / 80));
    hero.x += (hero.returning ? RETURN_SPEED : WALK * pace) * dt;
    hero.dir = 1;
  }
}

function heroActs(game, hero, dt) {
  hero.attackIn -= dt;
  hero.castIn -= dt;
  hero.strongIn = Math.max(0, hero.strongIn - dt);
  hero.guardFor = Math.max(0, hero.guardFor - dt);
  if (hero.healed.length) hero.healed = hero.healed.map(({ left, amount }) => ({ left: left - dt, amount })).filter((one) => one.left > 0);
  for (const id in hero.cooldowns) hero.cooldowns[id] = Math.max(0, hero.cooldowns[id] - dt);

  const target = targetOf(game, hero);
  if (target && target.x !== hero.x) hero.dir = Math.sign(target.x - hero.x);

  const atChest = !!game.chest.here;
  const ready = !(game.chest.here?.dropIn > 0); // nobody hits a chest that is still falling
  if (hero.castIn <= 0) {
    // A chest is no target for skills, only for normal attacks. Heals still go off.
    const cast = (tapped) => (s) => s && !(hero.cooldowns[s] > 0) && castSkill(game, hero, s, atChest ? null : target, tapped);
    const id = hero.wanted.find(cast(true)) ?? hero.equipped.filter((s) => goesByItself(game, hero, s)).find(cast(false));
    if (id) {
      hero.wanted = hero.wanted.filter((s) => s !== id);
      hero.cooldowns[id] = SKILLS[id].cd;
      hero.castIn = 0.6;
      hero.attackIn = Math.max(hero.attackIn, AFTER_SKILL);
    }
  }
  // The strong hit comes between the normal attacks by itself, on Auto and on Manual. A chest counts blows, so it waits there.
  // Never in the same moment as a skill, so both can be seen.
  if (target && !atChest && hero.strongIn <= 0 && hero.castIn <= 0) return strongHit(game, hero, target);
  if (target && ready && hero.attackIn <= 0) {
    // Gloves do not count at a chest, so it takes as long at level 1 as at level 50.
    hero.attackIn = atChest ? CLASSES[hero.cls].attackEvery : heroStats(hero).attackEvery;
    emit(game, { type: 'attack', hero: hero.cls });
    launch(game, hero, target, { power: 1 });
  }
}

function strongHit(game, hero, target) {
  const { strong } = CLASSES[hero.cls];
  hero.strongIn = strong.cd;
  emit(game, { type: 'strong', hero: hero.cls, skill: strong.id, x: hero.x, toX: target.x });
  hero.attackIn = Math.max(hero.attackIn, AFTER_SKILL);
  hero.castIn = AFTER_SKILL;
  strike(game, hero, target, strong, strong.id);
}

// One blow, or several shortly after each other.
function strike(game, hero, target, skill, id) {
  for (let i = 0; i < (skill.hits ?? 1); i++) launch(game, hero, target, skill, i * 0.12, id);
}

// Returns true if the skill was used. The event says who was aimed at, so the screen can show it.
// A tapped heal does not wait until somebody is badly hurt. One missing HP is enough, as shown on the screen.
function castSkill(game, hero, id, target, tapped) {
  const skill = SKILLS[id];
  const used = (at) => emit(game, { type: 'skill', hero: hero.cls, skill: id, x: hero.x, ...at });
  const hurt = (h) => (tapped ? h.hp <= maxHp(h) - 1 : h.hp / maxHp(h) < skill.below);
  if (skill.kind === 'heal') {
    const friends = skill.self ? [hero] : standing(game);
    const worst = friends.reduce((a, b) => (b.hp / maxHp(b) < a.hp / maxHp(a) ? b : a));
    if (!hurt(worst)) return false;
    used({ toX: worst.x, targets: [worst.cls] });
    heal(game, worst, maxHp(worst) * skill.amount);
    return true;
  }
  if (skill.kind === 'healAll') {
    if (!standing(game).some(hurt)) return false;
    used({ toX: hero.x, targets: standing(game).map((h) => h.cls) });
    standing(game).forEach((h) => heal(game, h, maxHp(h) * skill.amount));
    return true;
  }
  if (!target) return false;
  if (skill.feast && !tapped && hero.hp / maxHp(hero) >= skill.below) return false;
  const cost = maxHp(hero) * (skill.cost ?? 0);
  if (cost && (hero.hp - cost < 1 || (!tapped && hero.hp / maxHp(hero) <= skill.above))) return false;
  if (skill.kind === 'guard') {
    used({ toX: hero.x, targets: [hero.cls] });
    hero.guardFor = skill.time;
    hero.guard = skill.amount;
    hero.guardBy = id;
    return true;
  }
  used({ toX: target.x, targets: [target.id] });
  strike(game, hero, target, skill, id);
  // Also after the hit, so the hit still has the rage of the missing HP. The limit for healing by damage does not count it.
  if (skill.feast) heal(game, hero, maxHp(hero) * skill.feast);
  // Paid after the hit, so the price adds no rage to the hit it pays for.
  if (cost) {
    hero.hp -= cost;
    emit(game, { type: 'cost', hero: hero.cls, amount: Math.round(cost), x: hero.x });
  }
  return true;
}

function heal(game, hero, amount) {
  const gained = Math.min(maxHp(hero) - hero.hp, amount);
  if (gained <= 0) return;
  hero.hp += gained;
  emit(game, { type: 'heal', hero: hero.cls, amount: Math.round(gained), x: hero.x });
}

// Healing that comes from hitting. Never more than the limit within any second, however many hits a hero gets in.
function healByDamage(game, hero, amount) {
  if (hero.fallen || hero.hp <= 0) return;
  const top = maxHp(hero) * heroStats(hero).healPerSecond;
  const part = Math.min(amount, maxHp(hero) - hero.hp, top - hero.healed.reduce((sum, one) => sum + one.amount, 0));
  if (part <= 0) return;
  hero.healed.push({ left: 1, amount: part });
  heal(game, hero, part);
}

// Close-up hits land at once. Arrows and orbs have to fly there.
// id: the skill or the strong hit, or null for a normal attack.
function launch(game, hero, target, skill, wait = 0, id = null) {
  const { atk, critChance, critPower, critHeal, critHealMost } = heroStats(hero);
  // Once for each hit, so also once for a whole group. Without any chance no luck is used up, and the same drops follow.
  const crit = !!skill.crit || (critChance > 0 && game.random() < critChance);
  const { power, drain } = rageOf(hero);
  const damage = atk * skill.power * power * (crit ? critPower : 1);
  const hit = {
    skill: id, damage, radius: skill.radius ?? 0, stun: skill.stun ?? 0, crit, by: hero.cls, drain,
    heal: crit ? Math.min(damage * critHeal, maxHp(hero) * critHealMost) : 0,
  };
  const kind = CLASSES[hero.cls].shot;
  if (!kind) return land(game, target.id, target.x, hit);
  game.shots.push({
    id: game.nextId++, owner: hero.cls, kind, speed: skill.speed ?? SHOT_SPEED, x: hero.x, fromX: hero.x, aimX: target.x, targetId: target.id, wait, hit,
  });
}

function moveShots(game, dt) {
  game.shots = game.shots.filter((shot) => {
    const target = game.monsters.find((m) => m.id === shot.targetId && m.hp > 0) ?? nextTarget(game, shot);
    if (target) Object.assign(shot, { targetId: target.id, aimX: target.x });
    if (shot.wait > 0) {
      shot.wait -= dt;
      return true;
    }
    const left = shot.aimX - shot.x;
    if (Math.abs(left) > shot.speed * dt) {
      shot.x += Math.sign(left) * shot.speed * dt;
      return true;
    }
    land(game, shot.targetId, shot.aimX, shot.hit);
    return false;
  });
}

// The target is already beaten: fly on to the closest one ahead. Skills that hit an area keep their spot.
function nextTarget(game, shot) {
  if (shot.hit.radius) return null;
  const way = Math.sign(shot.aimX - shot.fromX) || 1;
  const ahead = game.monsters.filter((m) => m.hp > 0 && (m.x - shot.x) * way > 0 && Math.abs(m.x - shot.aimX) <= FLY_ON);
  return nearest(ahead, shot.aimX);
}

function land(game, targetId, x, { skill, damage, radius, stun, crit, heal: back, drain, by }) {
  if (game.chest.here?.id === targetId) return hitChest(game);
  // With nobody left to hit, a single shot ends quietly.
  if (skill && (radius || game.monsters.some((m) => m.id === targetId && m.hp > 0))) emit(game, { type: 'impact', skill, x, radius, monster: targetId });
  let landed = false;
  let dealt = 0; // only what the monsters still had, so hitting harder than needed heals nothing extra
  for (const m of game.monsters) {
    if (m.hp <= 0 || (radius ? Math.abs(m.x - x) > radius : m.id !== targetId)) continue;
    dealt += Math.min(m.hp, damage);
    m.hp -= damage;
    m.stunFor = Math.max(m.stunFor, stun);
    emit(game, { type: 'damage', monster: m.id, amount: Math.round(damage), x: m.x, skill, crit });
    landed = true;
  }
  if (landed && (back || drain)) healByDamage(game, game.heroes.find((h) => h.cls === by), back + dealt * drain);
}

// ---------- monsters ----------

function monsterActs(game, monster, dt) {
  if (monster.stunFor > 0) {
    monster.stunFor -= dt;
    return;
  }
  monster.attackIn -= dt;
  const heroes = standing(game).filter((h) => h.hp > 0);
  const close = nearest(heroes, monster.x);
  if (!close) return;

  const away = Math.abs(close.x - monster.x);
  if (away > monster.touch) {
    // Walk left. Only turn round if every hero is already behind.
    monster.dir = heroes.some((h) => h.x <= monster.x) ? -1 : 1;
    const room = roomAhead(game, monster);
    if (room > 0) {
      const speed = away > RUSH_UNTIL ? RUSH_SPEED : MONSTERS[monster.kind].speed;
      const x = monster.x + monster.dir * Math.min(room, speed * dt);
      monster.x = monster.dir < 0 ? Math.max(x, Math.min(monster.x, game.camera + OFFSCREEN + 10)) : x;
      return;
    }
    if (away > monster.reach) return; // waiting behind the others for a turn
  }
  if (close.x !== monster.x) monster.dir = Math.sign(close.x - monster.x);
  if (monster.attackIn > 0) return;
  monster.attackIn = MONSTERS[monster.kind].attackEvery;
  // Guard works on what the shoes let through, so the two together never stop everything.
  const damage = monster.atk * (1 - heroStats(close).block) * (close.guardFor > 0 ? 1 - close.guard : 1);
  close.hp -= damage;
  emit(game, { type: 'bite', monster: monster.id, away: Math.abs(close.x - monster.x) });
  emit(game, { type: 'damage', hero: close.cls, amount: Math.round(damage), x: close.x });
}

// How far a monster can walk before it bumps into the one in front of it.
// A boss and its helpers share the ground, so neither can block the other.
function roomAhead(game, monster) {
  let room = Infinity;
  for (const other of game.monsters) {
    if (other === monster || other.boss !== monster.boss) continue;
    const gap = (other.x - monster.x) * monster.dir;
    if (gap < 0 || (gap === 0 && other.id > monster.id)) continue;
    room = Math.min(room, gap - (MONSTERS[monster.kind].room + MONSTERS[other.kind].room) / 2);
  }
  return room;
}

function clearDefeated(game) {
  const beaten = game.monsters.filter((m) => m.hp <= 0);
  if (!beaten.length) return;
  game.monsters = game.monsters.filter((m) => m.hp > 0);

  for (const m of beaten) {
    const base = MONSTERS[m.kind];
    const grow = 1 + (game.stage - 1) * STAGE_GROWTH.reward;
    const exp = monsterExp(m.kind, game.stage);
    game.gold += Math.round(base.gold * grow);
    emit(game, { type: 'defeat', monster: m.id, kind: m.kind, x: m.x, dir: m.dir });
    dropFrom(game, m);
    fillChest(game, Math.round(exp));
    reward(game, exp, 0.5); // fallen heroes still learn a little: half EXP
  }
  if (!game.monsters.length && !game.waves.length) winFight(game);
}

// The item goes in the bag. Nobody puts it on by themselves. With a full bag it stays on the road.
function dropFrom(game, monster) {
  const drop = rollDrop(game.stage, monster.boss, game.random, joinedOf(game));
  if (drop) emit(game, { type: 'drop', item: drop, left: !putInBag(game, drop), x: monster.x });
}

// Heroes on the bench gain levels and skills quietly: they are not in the fight, and the news is about the fight.
function reward(game, exp, fallenShare) {
  for (const { hero, skills } of shareExp(game, exp, fallenShare)) {
    if (!game.heroes.includes(hero)) continue;
    if (!hero.fallen) hero.hp = maxHp(hero);
    emit(game, { type: 'levelup', hero: hero.cls, level: hero.level, x: hero.x });
    for (const skill of skills) emit(game, { type: 'unlock', hero: hero.cls, skill });
  }
}

// ---------- the chest ----------

// Between two fights, if the player asked for it and there is room for the item.
// In front of everybody, also of heroes who lie on the road.
function dropChest(game) {
  if (chestState(game) !== 'coming') return;
  const x = Math.max(...game.heroes.map((h) => h.x)) + CHEST.ahead;
  game.chest.here = { id: game.nextId++, x, hits: 0, dropIn: CHEST.drop };
  emit(game, { type: 'chestdrop', x });
}

// The last hit pays: the item, the empty gauge and the EXP for everybody come in the same step.
function hitChest(game) {
  const { here } = game.chest;
  here.hits++;
  emit(game, { type: 'chesthit', x: here.x });
  if (here.hits < CHEST.hits) return;
  const inside = openChest(game);
  if (!inside) return emit(game, { type: 'chestaway', x: here.x });
  reward(game, inside.exp, 1);
  emit(game, { type: 'chestopen', x: here.x, ...inside });
}

function winFight(game) {
  game.spawnIn = 0.25;
  if (game.fight < 9) {
    for (const hero of standing(game)) heal(game, hero, maxHp(hero) * REST_HEAL);
    game.fight++;
    game.began = roundTime(game.clock);
  } else winStage(game);
  dropChest(game);
}

// As if the squad had just entered the stage, but they keep walking: nobody who stands is moved.
// HP is filled without heal events, or the screen would be full of numbers.
function freshStart(game) {
  for (const hero of game.heroes) {
    if (hero.fallen) standUp(game, hero);
    Object.assign(hero, { hp: maxHp(hero), ...rested() });
  }
}

function winStage(game) {
  const { stage } = game;
  const time = roundTime(game.clock);
  const newBest = time !== null && !(game.best[stage] <= time);
  if (newBest) game.best[stage] = time;
  game.cleared = Math.max(game.cleared, stage);
  game.wipes = 0;
  freshStart(game);
  game.clock = game.began = 0;
  emit(game, { type: 'stageclear', stage, time, newBest });
  game.fight = 0;
  if (!game.repeat) game.stage = Math.min(MAX_STAGE, game.stage + 1);
  welcome(game);
}

// ---------- falling and camera ----------

function checkFalls(game) {
  for (const hero of standing(game)) {
    if (hero.hp > 0) continue;
    Object.assign(hero, { hp: 0, fallen: true, reviveIn: REVIVE_TIME, returning: false, moving: false, guardFor: 0, wanted: [] });
    // Arrows already flying still land, but a fallen hero cannot let go of any more.
    game.shots = game.shots.filter((shot) => shot.owner !== hero.cls || shot.wait <= 0);
    emit(game, { type: 'fall', hero: hero.cls, x: hero.x });
  }
  if (!standing(game).length) {
    game.wipeIn = WIPE_PAUSE;
    game.wipes++;
    game.clock = game.began = null; // this try is over, so loading a save from this moment gives no time
    emit(game, { type: 'wipe', wipes: game.wipes, stage: game.stage });
  }
}

// Eases towards the front hero and never goes back, so a fall cannot jerk the view.
function moveCamera(game, dt) {
  const heroes = standing(game);
  if (!heroes.length) return;
  const goal = Math.max(...heroes.map((h) => h.x)) - LEAD;
  game.camera += Math.max(0, goal - game.camera) * Math.min(1, 4 * dt);
}
