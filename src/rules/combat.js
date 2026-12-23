// Combat rules. No page, canvas, storage or clock in here, so tests can run them.
// Positions are world units. Heroes only ever add to x; the camera follows them.
import { CLASSES } from '../data/classes.js';
import { SKILLS } from '../data/skills.js';
import { MONSTERS, FIGHTS, MAX_STAGE, STAGE_GROWTH } from '../data/monsters.js';
import { heroStats, gainExp } from './levels.js';
import { isValidLineup, unlockSkills, freshProgress } from './team.js';

export const REVIVE_TIME = 8;
export const WALK = 95; // squad walking speed
export const RETURN_SPEED = 185; // a revived hero hurries to catch up
export const MAX_DT = 0.1;
export const MAX_EVENTS = 200;
const GAP = 55; // space between heroes while walking
const LEAD = 200; // where the front hero sits, measured from the left screen edge
const OFFSCREEN = 30; // how far outside the left edge a revived hero starts
const SPAWN_AHEAD = 800; // past the right edge of the widest screen
const WIPE_PAUSE = 1.8; // a short look at the fallen squad before the restart
const REST_HEAL = 0.08; // part of max HP restored after each fight
const SHOT_SPEED = 620;

export function newGame(progress = freshProgress()) {
  const game = {
    stage: progress.stage, fight: progress.fight, gold: progress.gold, repeat: progress.repeat,
    heroes: progress.lineup.map((cls) => {
      const { level, exp, equipped } = progress.heroes[cls];
      return { cls, level, exp, equipped: [...equipped] };
    }),
    monsters: [], shots: [], events: [], nextId: 1,
  };
  resetPositions(game);
  return game;
}

// The part of the game that gets saved.
export const progressOf = (game) => ({
  stage: game.stage, fight: game.fight, gold: game.gold, repeat: game.repeat,
  lineup: game.heroes.map((h) => h.cls),
  heroes: Object.fromEntries(game.heroes.map((h) => [h.cls, { level: h.level, exp: h.exp, equipped: [...h.equipped] }])),
});

function resetPositions(game) {
  game.monsters = [];
  game.shots = [];
  game.camera = 0;
  game.wipeIn = 0;
  game.spawnIn = 0.4;
  game.heroes.forEach((hero, i) => Object.assign(hero, {
    x: LEAD - i * GAP, dir: 1, hp: maxHp(hero), fallen: false, reviveIn: 0, returning: false,
    moving: false, attackIn: 0, castIn: 0, cooldowns: {}, guardFor: 0, guard: 0,
  }));
}

export function restartStage(game) {
  game.fight = 0;
  resetPositions(game);
  emit(game, { type: 'restart' });
}

// Changing the line-up starts the current stage again. Returns false if not allowed.
export function changeLineup(game, lineup) {
  if (!isValidLineup(lineup)) return false;
  if (lineup.every((cls, i) => game.heroes[i].cls === cls)) return true;
  game.heroes = lineup.map((cls) => game.heroes.find((h) => h.cls === cls));
  restartStage(game);
  return true;
}

// The screen collects events to draw numbers and effects. Oldest are dropped if nobody does.
export const takeEvents = (game) => game.events.splice(0);

function emit(game, event) {
  game.events.push(event);
  if (game.events.length > MAX_EVENTS) game.events.shift();
}

export const maxHp = (hero) => heroStats(hero.cls, hero.level).maxHp;
const attackOf = (hero) => heroStats(hero.cls, hero.level).atk;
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

  if (!game.monsters.length) {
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
  const plan = FIGHTS[(game.stage - 1) % FIGHTS.length][game.fight];
  const grow = (rate) => 1 + (game.stage - 1) * rate;
  game.monsters = plan.map((kind, i) => {
    const m = MONSTERS[kind];
    const hp = Math.round(m.hp * grow(STAGE_GROWTH.hp));
    return {
      id: game.nextId++, kind, boss: !!m.boss, x: game.camera + SPAWN_AHEAD + i * 45, dir: -1,
      hp, maxHp: hp, atk: m.atk * grow(STAGE_GROWTH.atk),
      reach: m.boss ? 50 : 24 + i * 18, // small gaps so a group does not stand in one spot
      attackIn: 0.4, stunFor: 0,
    };
  });
  if (game.fight === 9) emit(game, { type: 'boss' });
}

// ---------- heroes ----------

function waitToRevive(game, hero, dt) {
  hero.reviveIn -= dt;
  if (hero.reviveIn > 0) return;
  Object.assign(hero, {
    fallen: false, reviveIn: 0, returning: true, hp: maxHp(hero), x: game.camera - OFFSCREEN, dir: 1, attackIn: 0, castIn: 0,
  });
  emit(game, { type: 'revive', hero: hero.cls, x: hero.x });
}

const targetOf = (game, hero) => {
  // A returning hero steps fully onto the screen before stopping to fight.
  if (hero.returning && hero.x < game.camera + OFFSCREEN) return null;
  const monster = nearest(game.monsters, hero.x);
  return monster && Math.abs(monster.x - hero.x) <= CLASSES[hero.cls].range ? monster : null;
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
  hero.guardFor = Math.max(0, hero.guardFor - dt);
  for (const id in hero.cooldowns) hero.cooldowns[id] = Math.max(0, hero.cooldowns[id] - dt);

  const target = targetOf(game, hero);
  if (target && target.x !== hero.x) hero.dir = Math.sign(target.x - hero.x);

  if (hero.castIn <= 0) {
    const id = hero.equipped.find((s) => s && !(hero.cooldowns[s] > 0) && castSkill(game, hero, SKILLS[s], target));
    if (id) {
      hero.cooldowns[id] = SKILLS[id].cd;
      hero.castIn = 0.6;
      hero.attackIn = Math.max(hero.attackIn, 0.35);
      emit(game, { type: 'skill', hero: hero.cls, skill: id, x: hero.x });
    }
  }
  if (target && hero.attackIn <= 0) {
    hero.attackIn = CLASSES[hero.cls].attackEvery;
    emit(game, { type: 'attack', hero: hero.cls });
    launch(game, hero, target, { power: 1 });
  }
}

// Returns true if the skill was used.
function castSkill(game, hero, skill, target) {
  const hurt = (h) => h.hp / maxHp(h) < skill.below;
  if (skill.kind === 'heal') {
    const friends = skill.self ? [hero] : standing(game);
    const worst = friends.reduce((a, b) => (b.hp / maxHp(b) < a.hp / maxHp(a) ? b : a));
    if (!hurt(worst)) return false;
    heal(game, worst, maxHp(worst) * skill.amount);
    return true;
  }
  if (skill.kind === 'healAll') {
    if (!standing(game).some(hurt)) return false;
    standing(game).forEach((h) => heal(game, h, maxHp(h) * skill.amount));
    return true;
  }
  if (!target) return false;
  if (skill.kind === 'guard') {
    hero.guardFor = skill.time;
    hero.guard = skill.amount;
    return true;
  }
  for (let i = 0; i < (skill.hits ?? 1); i++) launch(game, hero, target, skill, i * 0.12);
  return true;
}

function heal(game, hero, amount) {
  const gained = Math.min(maxHp(hero) - hero.hp, amount);
  if (gained <= 0) return;
  hero.hp += gained;
  emit(game, { type: 'heal', hero: hero.cls, amount: Math.round(gained), x: hero.x });
}

// Close-up hits land at once. Arrows and orbs have to fly there.
function launch(game, hero, target, skill, wait = 0) {
  const hit = { damage: attackOf(hero) * skill.power, radius: skill.radius ?? 0, stun: skill.stun ?? 0 };
  const kind = CLASSES[hero.cls].shot;
  if (!kind) return land(game, target.id, target.x, hit);
  game.shots.push({
    id: game.nextId++, owner: hero.cls, kind, big: skill.power > 1.2, x: hero.x, fromX: hero.x, aimX: target.x, targetId: target.id, wait, hit,
  });
}

function moveShots(game, dt) {
  game.shots = game.shots.filter((shot) => {
    const target = game.monsters.find((m) => m.id === shot.targetId && m.hp > 0);
    if (target) shot.aimX = target.x;
    if (shot.wait > 0) {
      shot.wait -= dt;
      return true;
    }
    const left = shot.aimX - shot.x;
    if (Math.abs(left) > SHOT_SPEED * dt) {
      shot.x += Math.sign(left) * SHOT_SPEED * dt;
      return true;
    }
    land(game, shot.targetId, shot.aimX, shot.hit);
    return false;
  });
}

function land(game, targetId, x, { damage, radius, stun }) {
  if (radius) emit(game, { type: 'burst', x, radius });
  for (const m of game.monsters) {
    if (m.hp <= 0 || (radius ? Math.abs(m.x - x) > radius : m.id !== targetId)) continue;
    m.hp -= damage;
    m.stunFor = Math.max(m.stunFor, stun);
    emit(game, { type: 'damage', monster: m.id, amount: Math.round(damage), x: m.x });
  }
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

  if (Math.abs(close.x - monster.x) > monster.reach) {
    // Walk left. Only turn round if every hero is already behind.
    monster.dir = heroes.some((h) => h.x <= monster.x) ? -1 : 1;
    const x = monster.x + monster.dir * MONSTERS[monster.kind].speed * dt;
    monster.x = monster.dir < 0 ? Math.max(x, Math.min(monster.x, game.camera + OFFSCREEN + 10)) : x;
    return;
  }
  if (close.x !== monster.x) monster.dir = Math.sign(close.x - monster.x);
  if (monster.attackIn > 0) return;
  monster.attackIn = MONSTERS[monster.kind].attackEvery;
  const damage = monster.atk * (close.guardFor > 0 ? 1 - close.guard : 1);
  close.hp -= damage;
  emit(game, { type: 'bite', monster: monster.id });
  emit(game, { type: 'damage', hero: close.cls, amount: Math.round(damage), x: close.x });
}

function clearDefeated(game) {
  const beaten = game.monsters.filter((m) => m.hp <= 0);
  if (!beaten.length) return;
  game.monsters = game.monsters.filter((m) => m.hp > 0);

  for (const m of beaten) {
    const base = MONSTERS[m.kind];
    const grow = 1 + (game.stage - 1) * STAGE_GROWTH.reward;
    game.gold += Math.round(base.gold * grow);
    emit(game, { type: 'defeat', monster: m.id, kind: m.kind, x: m.x, dir: m.dir });
    // Fallen heroes still learn a little: half EXP.
    for (const hero of game.heroes) reward(game, hero, Math.round(base.exp * grow * (hero.fallen ? 0.5 : 1)));
  }
  if (!game.monsters.length) winFight(game);
}

function reward(game, hero, exp) {
  const before = hero.level;
  if (!gainExp(hero, exp)) return;
  if (!hero.fallen) hero.hp = maxHp(hero);
  emit(game, { type: 'levelup', hero: hero.cls, level: hero.level, x: hero.x });
  for (const skill of unlockSkills(hero, before)) emit(game, { type: 'unlock', hero: hero.cls, skill });
}

function winFight(game) {
  for (const hero of standing(game)) heal(game, hero, maxHp(hero) * REST_HEAL);
  game.spawnIn = 0.4;
  if (game.fight < 9) {
    game.fight++;
    return;
  }
  emit(game, { type: 'stageclear', stage: game.stage });
  game.fight = 0;
  if (!game.repeat) game.stage = Math.min(MAX_STAGE, game.stage + 1);
}

// ---------- falling and camera ----------

function checkFalls(game) {
  for (const hero of standing(game)) {
    if (hero.hp > 0) continue;
    Object.assign(hero, { hp: 0, fallen: true, reviveIn: REVIVE_TIME, returning: false, moving: false, guardFor: 0 });
    // Arrows already flying still land, but a fallen hero cannot let go of any more.
    game.shots = game.shots.filter((shot) => shot.owner !== hero.cls || shot.wait <= 0);
    emit(game, { type: 'fall', hero: hero.cls, x: hero.x });
  }
  if (!standing(game).length) {
    game.wipeIn = WIPE_PAUSE;
    emit(game, { type: 'wipe' });
  }
}

// Eases towards the front hero and never goes back, so a fall cannot jerk the view.
function moveCamera(game, dt) {
  const heroes = standing(game);
  if (!heroes.length) return;
  const goal = Math.max(...heroes.map((h) => h.x)) - LEAD;
  game.camera += Math.max(0, goal - game.camera) * Math.min(1, 4 * dt);
}
