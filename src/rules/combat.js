// Combat rules. No page, canvas, storage or clock in here, so tests can run them.
// Positions are world units. Heroes only ever add to x; the camera follows them.
// What the skills of level 16 tell the screen, besides the usual events skill, impact, damage and pull:
//   { type: 'bounce', hero, skill, n, monster, x, toX }: Shield Throw goes on for the n-th time. It is a shot of kind 'shield', which first waits if x is toX
//   { type: 'heroleap', hero, skill, x, toX }: the hero jumps. The blow lands in the same moment
//   { type: 'gather', hero, skill, x, toX, trap }: Net Snare landed at x and pulls to toX. trap: onto a trap. Each monster has a pull event too
//   { type: 'frog', monster, x, time } and { type: 'weaken', monster, x, time }: Small and Green on a normal monster, and on a boss
//   game.fields: [{ id, skill, x, radius, left, all }]: every Ice Lantern, Lantern Banner, Ember Rain and Swamp. It is gone from the list when it ends
// The seconds on a monster (heldFor, frogFor, weakFor, slowFor, pinnedFor) are in rules/effects.js.
// And those of level 26:
//   fields: the ram of the banner is one impact with its own, smaller radius. Every tick only sends damage with the skill, never an impact
//   monster.arrow: { left, all, part } while a Whistling Arrow sticks in it, otherwise null. part: how full it is, from 0 to 1
//   { type: 'arrowburst', skill, monster, x, radius, part, amount }: it blows up, also when the monster has just fallen. Its damage events have the skill too
//   { type: 'trade', hero, skill, x, toX }: the rogue runs to toX, the far side, and is back at once: her x never changes.
//     The cut of the shadow comes a moment later as a twin event with trade: true
//   hero.oathFor: seconds left of Blood Oath, or 0
//   helper.holds: the id of the monster that Burr holds down, or null. He stands at it. monster.pinnedFor: seconds left, a boss too. The jump is a leap event
// And of the monk, see Off Balance in data/passives.js:
//   the attack event has combo: 0, 1 or 2. 2 is the kick, which adds the ring. monster.rings: 0 to 5, never on a boss
//   { type: 'offbalance', monster, x, rings }: a new ring. On a boss { type: 'offbalance', monster, x, boss: true }, which fills its bar
//   { type: 'topple', monster, x, time }. monster.toppledFor and toppledAll: seconds left and altogether
//   { type: 'flight', hero, skill, x, toX }: Flying Kick goes to toX and is back at once: x never changes. Whatever would hit meanwhile sends a dodge event
//   hero.counterFor, counterAll: seconds left and altogether of Counter Stance. { type: 'aside', hero, x, from, monster }: a hit from there did nothing
// And of the Chanter. game.chant, game.verse and game.voice are in rules/chant.js. All of this only while the Chanter stands:
//   { type: 'chant', id, x }: this chant begins. { type: 'beat', beats, x }: the Rhythm has so many now, up to 8. { type: 'rhythm', x, time }: it is full. x: of the Chanter
//   { type: 'encore', from, to, skill, x, toX }: this skill of the hero to is ready again
//   { type: 'fans', hero, skill, x, toX, out, back }: Flying Fans go to toX and back. out, back: seconds until each way hits. The hits are impact and damage events
//   game.fields has the bell too: { id, kind: 'bell', skill, target, x, radius, left, all }. x follows the monster target
//   { type: 'bell', x, target, radius }: it rings. Its damage events have bell: true
//   { type: 'echo', x, target, damage }: Second Voice repeats a critical hit. Its damage event has echo: true
// And of the second passives and the better skills, see data/passives.js. hero.eye, hero.flow and hero.spree are in rules/moments.js:
//   { type: 'bodyguard', hero, to, x, toX, monster }: the fighter catches a part of a hit on the hero to. Both get a damage event of their own
//   { type: 'careful', hero, x, at, toX }: the careful shot has hit at at and goes on through everybody up to toX
//   game.fields has the rain too: { kind: 'rain', skill, x, radius, left, all }. x follows the mark. Moon Arrow sends a fans event
//   { type: 'morecuts', hero, skill, monster, x, more }: Flurry got so many more cuts. { type: 'spree', hero, skill, x, n }: Lights Out is ready again at once
//   { type: 'badluck', monster, x, to }: this monster has missed and its poison flies to to. { type: 'deepen', monster, x }: its wounds bleed more now
//   { type: 'prey', helper, monster, x }: Burr leaps on a stopped monster. A leap event follows
//   { type: 'lastnote', hero, x, reach, choir }: the full Rhythm ends. choir: how many heroes sang. Its damage events have pair: 'lastnote'
// Every event with damage to a monster (damage, poisontick and boil) has dealt: [{ by, from, took }], see rules/meter.js.
//   by: the class of a hero. from: a skill, a strong hit, a passive or an ultimate, a kind of helper, or 'attack', 'bleed', 'poison', 'ice', 'shockwave'.
//   took: what the monster really lost, never more than it had. A tick of bleeding has one entry for each hero whose wounds are open
import { CHEST } from '../data/chest.js';
import { TRICKS } from '../data/bosses.js';
import { CLASSES } from '../data/classes.js';
import { HELPERS, HELPER_PLACE } from '../data/helpers.js';
import { FROG, GROUND, HEX, MARK, SHATTER, TOPPLE } from '../data/effects.js';
import { SPECIALS } from '../data/gear-lines.js';
import { PASSIVES } from '../data/passives.js';
import { RAIDS, RING } from '../data/raids.js';
import { SKILLS } from '../data/skills.js';
import { STAGGER } from '../data/stagger.js';
import { ULTIMATE, ULTIMATES } from '../data/ultimates.js';
import { MONSTERS, FIGHTS, MAX_STAGE, STAGE_GROWTH, LATE_GROWTH, LAST_GROWTH, BOSS_HP, MORE_HP, LINES_PAY, BOSS_ATK, BOSS_LEVELS, LEVEL_GAP, FOUR } from '../data/monsters.js';
import { OIL } from '../data/kindle.js';
import { addBeat, bestChant, changeChant, chantBonus, fadeChant, isHurt, newChant, nextChant, noChant, sounding } from './chant.js';
import { chestState, fillChest, openChest, savedChest } from './chest.js';
import { addRings, breaksShell, cannotWalk, crack, daze, fadeEffects, follow, forceOf, freeze, gearChill, getsThrough, hex, hold, iceTakes, isPinned, isToppled, makeFrog, mark, noEffects, onIce, openShell, paceOf, putOnShell, scent, shatter, slowDown, standsFirm, topple } from './effects.js';
import { collectRewards, firstItem } from './stage-rewards.js';
import { isUnwanted, joinedOf, melt, putInBag, rollAccessory, rollDrop, squadOf } from './gear.js';
import { squadSums } from './gear-lines.js';
import { everyone, joinHeroes, shareExp } from './heroes.js';
import { helperActs, makeRoom, newHelper, refit } from './helpers.js';
import { copyKingdom, takeBundle } from './kingdom.js';
import { heroStats, monsterExp, rageOf } from './levels.js';
import { dueEchoes, fadePairs, letOut, noPairs, storeUp } from './pairs.js';
import { flowOf, flowsOn, lookAt, noMoments, takesCare } from './moments.js';
import { addShield, bleed, deepen, fadeShield, holdBack, lostTenth, openWound, passive, wholeWound } from './passives.js';
import { addPoison, boil, jumping, poisonWorks } from './poison.js';
import { copyRaids, helpersNow, hurryOf, isRaidOpen, newRaid, payRaid, raidLevel, runRewards, stopRinging, windUp } from './raid.js';
import { fillByDamage, fillByHit, fillByRings, getsUp, goesDown, isDown, noStagger } from './stagger.js';
import { isOpen, kindAt, roundTime } from './stages.js';
import { goesByItself, isValidLineup, freshProgress } from './team.js';
import { noTricks, stopSlam, temperOf, trickActs, trickBreaks, trickFalls, trickGoesOn } from './tricks.js';
import { bigMoment, blowDue, blowsOf, chargeUp, counts, earn, furyOf, goodMoment, inUltimate, isBig, isOver, isReady, isUntouchable, newRun, restUlt, swell, ultimateOf } from './ultimates.js';
import { windsUp } from './windup.js';

export const REVIVE_TIME = 8;
export const WALK = 95; // squad walking speed
export const RETURN_SPEED = 185; // a revived hero hurries to catch up
export const MAX_DT = 0.1;
export const MAX_EVENTS = 200;
const GAP = 55; // space between heroes while walking
const BEHIND = 46; // close-up heroes stand this far behind each other, so nobody and no HP bar is hidden
const APART = 36; // and so far behind each other stand the Chanter and whoever shoots
const ROOM = 70; // from this near the one who comes back is let through
const STEP_BACK = 110;
const LEAD = 200; // where the front hero sits, measured from the left screen edge
const OFFSCREEN = 30; // how far outside the left edge a revived hero starts
const SPAWN_AHEAD = 800; // past the right edge of the widest screen
export const WIPE_PAUSE = 1.8; // a short look at the fallen squad before the restart
export const RAID_CHOICE = 10; // after a raid, won or lost: time to choose before the squad goes back to its stage by itself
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
const REAR = 20; // and the camera never comes closer than this to whoever stands furthest back
const IN_VIEW = 410; // this far from the left screen edge a hero can still be seen on every phone
const FAN_WIDE = 20; // how far past both ends of their way Flying Fans still hit
const LANDS_BEFORE = 40; // a helper who jumps on a group lands this far before its target
const PLAIN_HIT = { skill: null, radius: 0, stun: 0, crit: false, critHeal: 0, drain: 0, cracks: 0, stagger: 0 }; // a blow that only hurts
const ECHO_AFTER = 0.2; // seconds until Second Voice repeats a critical hit
const BITE_ROWS = 1.9; // how many places back from the front a monster can still lunge from

// The lasting part of a hero, as a copy: what is saved, and all there is of a hero on the bench.
const lasting = ({ cls, level, exp, equipped, manual, gear }) => ({ cls, level, exp, equipped: [...equipped], manual: [...manual], gear: { ...gear } });

// random decides what drops and which hits are critical. Tests pass their own, so the same things happen every time.
export function newGame(progress = freshProgress(), random = Math.random) {
  const game = {
    random, stage: progress.stage, fight: progress.fight, gold: progress.gold, dust: progress.dust, oil: progress.oil, repeat: progress.repeat,
    bag: [...progress.bag], nextItem: progress.nextItem, filter: { ...progress.filter },
    cleared: progress.cleared, rewarded: progress.rewarded, best: { ...progress.best },
    // Seconds since fight 1 of this try, and what that was when the current fight began. null: not known.
    clock: progress.began, began: progress.began,
    auto: progress.auto,
    chest: { ...progress.chest, called: false },
    kingdom: copyKingdom(progress.kingdom), // the fight only adds the bundles of bosses. The rest happens in rules/kingdom.js
    raids: copyRaids(progress.raids), raid: null, // the raid that is going on, see rules/raid.js. The stage waits meanwhile and is not touched
    wipes: 0, // in a row on this stage
    heroes: progress.lineup.map((cls) => lasting({ ...progress.heroes[cls], cls })),
    bench: Object.keys(progress.heroes).filter((cls) => !progress.lineup.includes(cls)).map((cls) => lasting({ ...progress.heroes[cls], cls })),
    monsters: [], helpers: [], traps: [], fields: [], bursts: [], harvests: [], answers: [], prey: [], waves: [], waveIn: 0, shots: [], events: [], nextId: 1,
    fans: [], voices: [], ...noChant(), // the Chanter: fans in the air, critical hits that will be heard again, and rules/chant.js
    ulting: null, light: null, // the ultimate that goes on and the light after one, see rules/ultimates.js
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
  stage: game.stage, fight: game.fight, gold: game.gold, dust: game.dust, oil: game.oil, repeat: game.repeat,
  bag: [...game.bag], nextItem: game.nextItem, filter: { ...game.filter },
  cleared: game.cleared, rewarded: game.rewarded, best: { ...game.best }, began: game.began,
  auto: game.auto, chest: savedChest(game.chest), kingdom: copyKingdom(game.kingdom), raids: copyRaids(game.raids),
  lineup: game.heroes.map((h) => h.cls),
  heroes: Object.fromEntries(everyone(game).map((h) => {
    const { cls, ...rest } = lasting(h);
    return [cls, rest];
  })),
});

// How a hero starts a stage: every skill and the strong hit are ready, and nothing is left from the fight before.
const rested = () => ({
  standFor: 0, standIn: 0, // the last stand: how long it still lasts, and when the next one can come
  petIn: 0, // seconds until the pet comes back after a fall
  strongIn: 0, cooldowns: {}, guardFor: 0, guard: 0, guardBy: null,
  healed: [], // healing by damage in the last second: { left, amount }
  walled: [], // the same for the hits on the shield, see Shield Wall
  shield: null, // the shield of light: { amount, left }, see Overflow
  wanted: [], // skills the player tapped, first tap first
  again: null, // a skill that goes off once more because of an Echo line: { id, in }
  combo: 0, flyFor: 0, counterFor: 0, counterAll: 0, // the monk: the next normal attack, and seconds of Flying Kick and Counter Stance
  ...noPairs(), ...noMoments(),
});

function resetPositions(game) {
  ultimateEnds(game);
  game.light = null;
  game.monsters = [];
  game.helpers = [];
  game.traps = [];
  game.fields = [];
  game.harvests = []; // bleeding monsters that burst, see Red Harvest
  game.bursts = []; // shields of light that are gone and still have to burst
  game.answers = []; // of Counter Stance, which still have to land
  game.prey = []; // monsters that somebody has just stopped, see Easy Prey
  Object.assign(game, { fans: [], voices: [], ...noChant() });
  game.waves = [];
  game.waveIn = 0;
  game.shots = [];
  game.chest.here = null; // nothing is paid and nothing is lost: a full gauge and the wish to open it stay
  game.camera = 0;
  game.wipeIn = 0;
  game.spawnIn = 0.25;
  game.heroes.forEach((hero, i) => Object.assign(hero, {
    x: LEAD - i * GAP, dir: 1, hp: maxHp(hero), fallen: false, reviveIn: 0, returning: false, leapt: false,
    moving: false, attackIn: 0, castIn: 0, ult: restUlt(), ...rested(),
  }));
  for (const hero of game.heroes) bringPet(game, hero, LEAD + HELPER_PLACE.ahead);
}

// Shared by a wipe on a stage, a new line-up and entering a stage.
export function restartStage(game) {
  game.fight = 0;
  game.clock = game.began = 0;
  resetPositions(game);
  emit(game, { type: 'restart' });
}

// Goes to any open stage, also during the pause after a wipe. Returns false if the stage is locked.
export function enterStage(game, stage) {
  if (!isOpen(game.cleared, stage)) return false;
  endRaid(game);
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
  endRaid(game);
  const all = everyone(game);
  game.heroes = lineup.map((cls) => all.find((h) => h.cls === cls));
  game.bench = all.filter((h) => !lineup.includes(h.cls)).map(lasting);
  restartStage(game);
  emit(game, { type: 'lineup' });
  return true;
}

// ---------- a boss raid ----------

export const raidOver = (game) => !!game.raid && (game.raid.won || game.wipeIn > 0); // the squad waits for the player to choose
// Seconds until the squad goes back by itself, or null when no raid has just ended.
export const choiceLeft = (game) => (raidOver(game) ? (game.raid.won ? game.raid.endIn : game.wipeIn) : null);

// The stage is put aside: its fight and its clock stay as they are, also in the save. Returns false if this level is not open or a raid is going on.
export function startRaid(game, id, level) {
  if (!isRaidOpen(game.kingdom, id, level) || (game.raid && !raidOver(game))) return false;
  if (!game.raid && game.wipeIn > 0) game.fight = game.clock = game.began = 0; // that try of the stage was already lost
  game.raid = newRaid(id, level);
  resetPositions(game);
  emit(game, { type: 'restart' });
  emit(game, { type: 'raidstart', id, level });
  return true;
}

function endRaid(game) {
  if (game.raid && !raidOver(game)) emit(game, { type: 'raidleft', id: game.raid.id, level: game.raid.level });
  game.raid = null;
}

// Back to the start of the fight the squad was in, rested. In the middle of a stage that is a help, so this try gets no time.
// over: it is won or lost already, so nobody ran away.
export function leaveRaid(game, over = raidOver(game)) {
  if (!game.raid) return false;
  const { id, level } = game.raid;
  game.raid = null;
  game.clock = game.began = game.fight > 0 ? null : 0;
  resetPositions(game);
  emit(game, { type: 'restart' });
  if (!over) emit(game, { type: 'raidleft', id, level });
  return true;
}

// Returns false when the squad has gone back to its stage.
function runRaid(game, dt) {
  const { raid } = game;
  if (raid.won) {
    raid.endIn -= dt;
    return raid.endIn > 0 || !leaveRaid(game);
  }
  raid.clock += dt;
  const { boss: kind, helpers } = RAIDS[raid.id];
  const { hp, atk } = raidLevel(raid);
  if (!raid.spawned) {
    game.spawnIn -= dt;
    if (game.spawnIn > 0) return true;
    raid.spawned = true;
    addMonster(game, kind, game.camera + SPAWN_AHEAD, hp, atk, { level: raidLevel(raid).heroes, ringIn: RING.first, ringing: null });
    chooseChant(game);
  }
  const boss = game.monsters.find((m) => m.kind === kind);
  const come = helpersNow(raid, boss.hp / boss.maxHp);
  for (let i = 0; i < come; i++) addMonster(game, helpers.kind, game.camera + SPAWN_AHEAD + i * MONSTERS[helpers.kind].room, Math.round(hp * helpers.hp), atk * helpers.atk);
  return true;
}

// The boss is not dazed. Returns true while it rings and does nothing else.
function rings(game, monster, dt) {
  const what = windUp(monster, dt, hurryOf(game.raid));
  const { id, x } = monster;
  if (what === 'start') emit(game, { type: 'ringing', monster: id, x, time: RING.time });
  if (what !== 'hit') return !!what;
  game.raid.rings++;
  emit(game, { type: 'ring', monster: id, x });
  hurtAll(game, monster, RING.power);
  putOnShell(monster);
  game.raid.shells++;
  emit(game, { type: 'shell', monster: id, x });
  return true;
}

// Everybody who stands, helpers too. power: as a multiple of its attack.
function hurtAll(game, monster, power) {
  const force = monster.atk * power * forceOf(monster);
  for (const one of [...standing(game), ...game.helpers]) if (one.hp > 0) hurt(game, one, force * levelGap(monster, one), monster);
}

// A daze, ice or a knockdown stops a bell and a slam.
// bySkill: counts for the tip after a lost raid. A knockdown is not a skill.
function silence(game, monster, bySkill = true) {
  if (monster.slamming) {
    stopSlam(monster);
    emit(game, { type: 'slamstop', monster: monster.id, x: monster.x });
    return;
  }
  stopRinging(monster);
  if (bySkill) game.raid.stopped++;
  emit(game, { type: 'ringstop', monster: monster.id, x: monster.x });
}

// Everything a monster loses goes through here, so it also fills the stagger bar of a boss, and the arrow that sticks in it. Only what it still had counts.
// collects: false for the blow of an arrow, or arrows would feed each other. Gives back what it really lost.
function loses(monster, amount, collects = true) {
  const lost = Math.max(0, Math.min(monster.hp, amount));
  fillByDamage(monster, lost);
  monster.hp -= amount;
  const { arrow } = monster;
  if (arrow && collects) arrow.part = Math.min(1, arrow.part + (lost * arrow.share) / arrow.most);
  return lost;
}

// Once in every step, after all hits. So hits in the same moment do not get the extra damage yet, and a beaten boss never goes down first.
function knockDown(game, monster) {
  if (!goesDown(monster)) return;
  const { id, x } = monster;
  emit(game, { type: 'stagger', monster: id, x, time: STAGGER.time });
  if (windsUp(monster)) silence(game, monster, false);
  if (monster.shell) shellBreaks(game, monster);
  const event = trickFalls(monster);
  if (event) showTrick(game, monster, event);
  game.prey.push(id);
}

function shellBreaks(game, monster) {
  openShell(monster);
  game.raid.broken++;
  emit(game, { type: 'shellbreak', monster: monster.id, x: monster.x });
}

// Its helpers go with it.
function winRaid(game) {
  const { raid } = game;
  ultimateEnds(game);
  for (const { id, kind, x, dir } of game.monsters) emit(game, { type: 'defeat', monster: id, kind, x, dir });
  game.monsters = [];
  game.traps = [];
  game.fields = [];
  Object.assign(raid, { won: true, endIn: RAID_CHOICE });
  const time = roundTime(raid.clock);
  emit(game, { type: 'raidwin', id: raid.id, level: raid.level, time, ...payRaid(game, raid, time) });
}

function loseRaid(game) {
  const { id, level, rings: rang, stopped, shells, broken } = game.raid;
  const boss = game.monsters.find((m) => m.kind === RAIDS[id].boss);
  game.wipeIn = RAID_CHOICE;
  emit(game, { type: 'raidlost', id, level, part: boss ? boss.hp / boss.maxHp : 1, rings: rang, stopped, shells, broken });
}

// The player taps a skill: it goes off as soon as it can. A second tap before that takes it back.
// A fall, a restart and the end of a stage forget it. Returns false if there is nothing to tap.
export function tapSkill(game, cls, id) {
  const hero = game.heroes.find((h) => h.cls === cls);
  if (!hero || hero.fallen || !id || !hero.equipped.includes(id)) return false;
  hero.wanted = hero.wanted.includes(id) ? hero.wanted.filter((one) => one !== id) : [...hero.wanted, id];
  return true;
}

// The same for the ultimate, on Auto and on Manual. It waits for its turn while another one goes on, and for a monster.
// Returns false for a hero who has not learned it, who has fallen or whose charge is not full.
export function tapUltimate(game, cls) {
  const hero = game.heroes.find((h) => h.cls === cls);
  if (!hero || hero.fallen || !isReady(hero)) return false;
  hero.ult.wanted = hero.ult.wanted ? 0 : game.nextId++;
  return true;
}

// Every change of gear goes through here: change(game) is wear, takeOff or wearBest from rules/gear.js.
// HP stays what it was, or drops to the new top. So a hat never heals and never kills, however often it is swapped.
export function changeGear(game, change) {
  const result = change(game);
  for (const hero of game.heroes) {
    hero.hp = Math.min(hero.hp, maxHp(hero));
    refitPet(game, hero);
  }
  return result;
}

// The screen collects events to draw numbers and effects. Oldest are dropped if nobody does.
export const takeEvents = (game) => game.events.splice(0);

function emit(game, event) {
  game.events.push(event);
  if (game.events.length > MAX_EVENTS) game.events.shift();
  if (isBig(event)) for (const hero of fillers(game)) bigMoment(hero);
}

// Whose bar of the ultimate can fill now. Not while the own one goes on.
const fillers = (game) => standing(game).filter((h) => !inUltimate(game, h));
function earns(game, cls, what, times) {
  const hero = fillers(game).find((h) => h.cls === cls);
  if (hero) earn(hero, what, times);
}

export const maxHp = (hero) => heroStats(hero).maxHp;
const standing = (game) => game.heroes.filter((h) => !h.fallen);
const nearest = (list, x) =>
  list.reduce((best, one) => (!best || Math.abs(one.x - x) < Math.abs(best.x - x) ? one : best), null);

export function step(game, dt) {
  dt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), MAX_DT) : 0;
  if (dt === 0) return;
  for (const event of runRewards(game, dt)) emit(game, event);

  if (game.wipeIn > 0) {
    game.wipeIn -= dt;
    if (game.wipeIn <= 0 && !leaveRaid(game, true)) restartStage(game);
    return;
  }
  if (game.raid && !runRaid(game, dt)) return;
  const { here } = game.chest;
  if (here) here.dropIn = Math.max(0, here.dropIn - dt);
  else if (game.clock !== null && !game.raid) game.clock += dt; // the clock stands still while the squad breaks a chest

  if (here || game.raid) {
    // No new monsters until the chest is gone. A raid brings its own.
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
  chantGoesOn(game, dt);
  for (const monster of game.monsters) fadeEffects(monster, dt);
  for (const monster of game.monsters) if (getsUp(monster, dt)) emit(game, { type: 'staggerend', monster: monster.id, x: monster.x });
  for (const monster of game.monsters.filter((m) => m.boss)) for (const event of trickGoesOn(monster, dt)) showTrick(game, monster, event);
  ultimates(game, dt);
  for (const hero of standing(game)) heroActs(game, hero, dt);
  moveShots(game, dt);
  helpersAct(game, dt);
  trapsWait(game, dt);
  fieldsWork(game, dt);
  shieldsBurst(game);
  harvestsLand(game);
  answersLand(game);
  preyIsBitten(game);
  fansFly(game, dt);
  voicesSound(game, dt);
  for (const monster of game.monsters) bleeds(game, monster, dt);
  for (const monster of game.monsters) poisoned(game, monster, dt);
  arrowsWait(game, dt);
  clearDefeated(game); // before monsters act, so a beaten monster never hits back
  for (const monster of game.monsters) knockDown(game, monster);
  for (const monster of game.monsters) monsterActs(game, monster, dt);
  sendAway(game, (helper) => helper.hp <= 0, 'fell');
  sendAway(game, (helper) => helper.left <= 0, 'time');
  checkFalls(game);
  moveCamera(game, dt);
}

export function spawnFight(game) {
  game.monsters = [];
  game.waves = FIGHTS[(game.stage - 1) % FIGHTS.length][game.fight].map((wave) => wave.map((job) => kindAt(job, game.stage)));
  spawnWave(game);
}

const late = (growth, key, stage) => growth[key] ** Math.max(0, stage - growth.from);

const moreHp = (m, { stage, fight }) => MORE_HP.findLast(({ after }) => stage > after)?.[m.boss ? 'boss' : fight === 9 ? 'beside' : 'small'] ?? 1;
const linesPay = (stage) => LINES_PAY.findLast(({ after }) => stage > after) ?? { hp: 1, small: 1, bossAtk: 1 };

// These kinds come from the right, with the numbers of the stage.
function bring(game, kinds, more) {
  const { stage } = game;
  let x = game.camera + SPAWN_AHEAD;
  for (const kind of kinds) {
    const m = MONSTERS[kind];
    const grow = (key) => FOUR * (1 + (stage - 1) * STAGE_GROWTH[key]) * late(LATE_GROWTH, key, stage) * late(LAST_GROWTH, key, stage);
    const hp = m.hp * grow('hp') * (m.boss ? BOSS_HP[stage] ?? 1 : 1) * moreHp(m, game) * linesPay(stage)[m.boss || game.fight === 9 ? 'hp' : 'small'];
    const atk = m.atk * (m.boss ? BOSS_ATK[stage - 1] * linesPay(stage).bossAtk : grow('atk')); // every boss stage has its own number
    addMonster(game, kind, x, Math.round(hp), atk, { ...more, level: m.boss ? BOSS_LEVELS[stage - 1] : null });
    x += m.room;
    if (m.boss) emit(game, { type: 'boss', kind });
  }
}

function spawnWave(game) {
  bring(game, game.waves.shift());
  chooseChant(game);
  game.waveIn = WAVE_EVERY;
}

function addMonster(game, kind, x, hp, atk, more) {
  const { boss = false, room } = MONSTERS[kind];
  const touch = boss ? 50 : TOUCH;
  game.monsters.push({
    id: game.nextId++, kind, boss, x, dir: -1, hp, maxHp: hp, atk,
    touch, reach: boss ? touch : touch + room * BITE_ROWS, attackIn: 0.4, stunFor: 0, wounds: [], ...noEffects(), ...noTricks(kind), ...noStagger(boss), ...more,
  });
}

// ---------- heroes ----------

function waitToRevive(game, hero, dt) {
  hero.reviveIn -= dt;
  if (hero.reviveIn <= 0) standUp(game, hero);
}

function standUp(game, hero) {
  Object.assign(hero, {
    fallen: false, reviveIn: 0, returning: true, leapt: false, hp: maxHp(hero), x: game.camera - OFFSCREEN, dir: 1, attackIn: 0, castIn: 0,
  });
  emit(game, { type: 'revive', hero: hero.cls, x: hero.x });
}

// Close-up heroes strike past the ones before them. row: who is on the road, front first. Somebody who is not in it stands in front.
export function rangeIn(row, { cls }) {
  const { range, shot } = CLASSES[cls];
  const close = row.filter((h) => !CLASSES[h.cls].shot);
  if (!shot) return range + BEHIND * Math.max(0, close.findIndex((h) => h.cls === cls));
  if (!row.some((h) => h.cls === 'chanter') || !row.some((h) => h.cls === cls)) return range;
  // The Chanter stands in the middle, with room to both sides: behind everybody close-up, and whoever shoots from further away makes room.
  let place = close.length ? CLASSES[close[0].cls].range + BEHIND * (close.length - 1) : 0;
  for (const one of row.map((h) => CLASSES[h.cls]).filter((c) => c.shot).sort((x, y) => x.range - y.range)) {
    place = Math.max(one.range, place + APART);
    if (one === CLASSES[cls]) return place;
  }
}

const rangeOf = (game, hero) => rangeIn(standing(game), hero);

// Somebody who stands further ahead in the line-up is back. Close-up heroes behind that place step aside, or the one who came back would
// stay in the last row and never be hit again, and Stand Firm, rage and Counter Stance live from that.
function makesRoom(game, hero, dt) {
  if (CLASSES[hero.cls].shot || hero.leapt || hero.returning || hero.storm || inUltimate(game, hero)) return;
  const close = standing(game).filter((h) => !CLASSES[h.cls].shot);
  const ahead = close[close.indexOf(hero) - 1];
  if (!ahead) return void (hero.yields = false);
  if ((ahead.returning || ahead.yields) && ahead.x > hero.x - ROOM && ahead.x > game.camera + OFFSCREEN) hero.yields = true;
  const target = targetOf(game, hero);
  if (!target || hero.x <= ahead.x - BEHIND || hero.x <= game.camera + OFFSCREEN) hero.yields = false;
  if (hero.yields && target.x - hero.x < rangeOf(game, hero) - 6) hero.x -= STEP_BACK * dt;
}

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
    if (hero.leapt && group.some((h) => h !== hero && h.x + GAP >= hero.x)) hero.leapt = false; // the others have caught up
    if (game.raid?.won && !hero.returning) { // they rest where the boss fell
      hero.moving = false;
      continue;
    }
    const behind = front === null ? 0 : front - place(hero) - hero.x;
    const entering = hero.returning && hero.x < game.camera + OFFSCREEN;
    // Never before the hero can be seen, also when the others stand so far back that the last place is off the screen.
    if (hero.returning && !entering && (front === null ? hero.x >= game.camera + LEAD : behind < 4)) hero.returning = false;

    const onlyBehind = game.monsters.length > 0 && game.monsters.every((m) => m.x < hero.x);
    hero.moving = !targetOf(game, hero) && (entering || !onlyBehind);
    makesRoom(game, hero, dt);
    if (!hero.moving) continue;
    // Ahead of your place: stroll. Behind it: hurry. Never backwards.
    const pace = Math.min(1.6, Math.max(fighting ? 1 : 0.5, 1 + behind / 80));
    hero.x += (hero.returning ? RETURN_SPEED : WALK * pace) * dt;
    hero.dir = 1;
  }
}

const lastSecond = (list, dt) => (list.length ? list.map(({ left, amount }) => ({ left: left - dt, amount })).filter((one) => one.left > 0) : list);

function heroActs(game, hero, dt) {
  hero.attackIn -= dt;
  hero.castIn -= dt;
  hero.strongIn = Math.max(0, hero.strongIn - dt);
  hero.guardFor = Math.max(0, hero.guardFor - dt);
  hero.standFor = Math.max(0, hero.standFor - dt);
  hero.standIn = Math.max(0, hero.standIn - dt);
  hero.flyFor = Math.max(0, hero.flyFor - dt);
  hero.counterFor = Math.max(0, hero.counterFor - dt);
  hero.preyIn = Math.max(0, hero.preyIn - dt);
  hero.healed = lastSecond(hero.healed, dt);
  hero.walled = lastSecond(hero.walled, dt);
  const { shield } = hero;
  fadeShield(hero, dt);
  if (shield && !hero.shield) shieldGone(game, hero, shield);
  fadePairs(hero, dt);
  shadowRepeats(game, hero, dt);
  if (hero.storm) spinsOn(game, hero, dt);
  if (hero.petIn > 0 && (hero.petIn -= dt) <= 0) petReturns(game, hero);
  for (const id in hero.cooldowns) hero.cooldowns[id] = Math.max(0, hero.cooldowns[id] - dt);
  if (isUntouchable(game, hero)) return; // busy with the ultimate

  const target = targetOf(game, hero);
  if (hero.again) castsAgain(game, hero, target, dt);
  if (target && target.x !== hero.x) hero.dir = Math.sign(target.x - hero.x);

  const atChest = !!game.chest.here;
  const ready = !(game.chest.here?.dropIn > 0); // nobody hits a chest that is still falling
  if (hero.castIn <= 0) {
    // A chest is no target for skills, only for normal attacks. Heals still go off.
    const cast = (tapped) => (s) => s && !(hero.cooldowns[s] > 0) && castSkill(game, hero, s, atChest ? null : target, tapped);
    const id = hero.wanted.find(cast(true)) ?? byItself(game, hero).find(cast(false));
    if (id) {
      hero.wanted = hero.wanted.filter((s) => s !== id);
      hero.cooldowns[id] = goesOn(game, hero, id, target) ? 0 : cooldownOf(hero, id);
      if (echoes(game, hero, id)) hero.again = { id, in: SPECIALS.echo.after };
      hero.castIn = Math.max(0.6, hero.storm?.left ?? 0); // whoever spins does nothing else
      hero.attackIn = Math.max(hero.attackIn, AFTER_SKILL, hero.storm?.left ?? 0);
    }
  }
  // The strong hit comes between the normal attacks by itself, on Auto and on Manual. A chest counts blows, so it waits there.
  // Never in the same moment as a skill, so both can be seen.
  if (target && !atChest && hero.strongIn <= 0 && hero.castIn <= 0) return strongHit(game, hero, target);
  if (target && ready && hero.attackIn <= 0) {
    // Gloves do not count at a chest, so it takes as long at level 1 as at level 50.
    hero.attackIn = atChest ? CLASSES[hero.cls].attackEvery : heroStats(hero).attackEvery / (1 + (furyOf(game, hero)?.faster ?? 0) + (hero.oathFor > 0 ? hero.oathFaster : 0) + chantBonus(game).faster);
    const offBalance = passive(hero, 'offBalance');
    const kick = !!offBalance && hero.combo === offBalance.every - 1;
    emit(game, { type: 'attack', hero: hero.cls, toX: target.x, ...(offBalance && { combo: hero.combo }) });
    if (offBalance) hero.combo = (hero.combo + 1) % offBalance.every;
    launch(game, hero, target, { power: 1, rings: kick ? 1 : 0 });
  }
}

// Seconds until a skill is ready again, with the lines on the gear.
export const cooldownOf = (hero, id) => SKILLS[id].cd * (1 - heroStats(hero).sooner);

// Lights Out: whether it is ready again at once, because it has just beaten its monster.
function goesOn(game, hero, id, target) {
  const { spree } = SKILLS[id];
  if (!spree) return false;
  const again = target?.hp <= 0 && hero.spree < spree;
  hero.spree = again ? hero.spree + 1 : 0;
  if (again) emit(game, { type: 'spree', hero: hero.cls, skill: id, x: hero.x, n: hero.spree });
  return again;
}

// Echo: the second time is free, comes a moment later and never echoes again. Without the line no luck is used up.
const echoes = (game, hero, id) => { const { echo } = heroStats(hero); return echo > 0 && SPECIALS.echo.kinds.includes(SKILLS[id].kind) && game.random() < echo; };
const WIDE_OPEN = 1 + PASSIVES.steadyEye.steps * PASSIVES.steadyEye.each; // Steady Eye: what the careful shot gets
const ECHO_WAITS = 2; // seconds for a target to come, then it is lost
function castsAgain(game, hero, target, dt) {
  const { again } = hero;
  again.in -= dt;
  if (again.in > 0 || hero.storm) return;
  if (castSkill(game, hero, again.id, game.chest.here ? null : target, true, true)) {
    for (const wait of ['castIn', 'attackIn']) hero[wait] = Math.max(hero[wait], hero.storm?.left ?? 0); // whoever spins does nothing else
    emit(game, { type: 'again', hero: hero.cls, skill: again.id, x: hero.x });
    hero.again = null;
  } else if (again.in < -ECHO_WAITS) hero.again = null;
}

// The skills that go off without a tap, in the order of the bar. Only ice comes first, so the mage's own Spark Ring can burst it.
function byItself(game, hero) {
  const auto = hero.equipped.filter((id) => id && goesByItself(game, hero, id));
  return [...auto.filter((id) => SKILLS[id].freeze), ...auto.filter((id) => !SKILLS[id].freeze)];
}

function strongHit(game, hero, target) {
  const { strong } = CLASSES[hero.cls];
  hero.strongIn = strong.cd;
  emit(game, { type: 'strong', hero: hero.cls, skill: strong.id, x: hero.x, toX: target.x });
  hero.attackIn = Math.max(hero.attackIn, AFTER_SKILL);
  hero.castIn = AFTER_SKILL;
  strike(game, hero, target, strong, strong.id, breaks(game, hero));
}

// Breaker: how many cracks this strong hit makes on top.
function breaks(game, hero) {
  const { breaker } = heroStats(hero);
  return breaker > 0 ? Math.floor(breaker) + (game.random() < breaker % 1 ? 1 : 0) : 0;
}

// One blow, or several shortly after each other. cracks: only by the first one, on top of its own.
function strike(game, hero, target, skill, id, cracks = 0) {
  const { hits = 1, critsAdd = 0 } = skill;
  let all = hits;
  for (let i = 0; i < all; i++) {
    const { crit } = launch(game, hero, target, cracks && !i ? { ...skill, cracks: (skill.cracks ?? 0) + cracks } : skill, i * 0.12, id);
    if (crit && all < hits + critsAdd) all++;
  }
  if (all > hits) emit(game, { type: 'morecuts', hero: hero.cls, skill: id, monster: target.id, x: target.x, more: all - hits });
}

// Returns true if the skill was used. The event says who was aimed at, so the screen can show it.
// A tapped heal does not wait until somebody is badly hurt. One missing HP is enough, as shown on the screen.
// With Overflow a tap also works at full HP, because it gives a shield.
// echo: the second time of an Echo. It costs nothing. Only its hits count for the ultimate, like all hits.
function castSkill(game, hero, id, target, tapped, echo = false) {
  const skill = SKILLS[id];
  const used = (at) => {
    emit(game, { type: 'skill', hero: hero.cls, skill: id, x: hero.x, ...at });
    if (!echo) {
      if (passive(hero, 'flowingHands')) flowsOn(hero, id);
      earns(game, hero.cls, 'skill');
      for (const field of game.fields) if (field.kind === 'bell') field.rings++; // it sounds in this step, see bellHangs
      beats(game, hero.cls);
    }
  };
  const hurt = (h) => (tapped ? !!passive(hero, 'overflow') || h.hp <= maxHp(h) - 1 : h.hp / maxHp(h) < skill.below);
  if (skill.both) {
    const friends = standing(game).filter((h) => h !== hero && canBeHealed(h));
    const two = friends.length ? [hero, friends.reduce((a, b) => (b.hp / maxHp(b) < a.hp / maxHp(a) ? b : a))] : [hero];
    if (!two.some(hurt)) return false;
    used({ toX: two.at(-1).x, targets: two.map((h) => h.cls) });
    two.forEach((h) => healBySkill(game, hero, h, skill, echo));
    return true;
  }
  if (skill.kind === 'heal') {
    const all = skill.self ? [hero] : standing(game);
    const able = all.filter(canBeHealed);
    if (!able.length && !tapped) return false;
    const friends = able.length ? able : all;
    const worst = friends.reduce((a, b) => (b.hp / maxHp(b) < a.hp / maxHp(a) ? b : a));
    if (!hurt(worst)) return false;
    used({ toX: worst.x, targets: [worst.cls] });
    healBySkill(game, hero, worst, skill, echo);
    return true;
  }
  if (skill.kind === 'healAll') {
    if (!standing(game).some((h) => hurt(h) && (tapped || canBeHealed(h)))) return false;
    used({ toX: hero.x, targets: standing(game).map((h) => h.cls) });
    standing(game).forEach((h) => healBySkill(game, hero, h, skill, echo));
    return true;
  }
  if (skill.far && !skill.reach) target = farTarget(game, hero, skill);
  if (!target) return false;
  if (skill.kind === 'encore') return encore(game, hero, id, skill, tapped, used);
  if (skill.kind === 'tune') {
    const next = game.chant && nextChant(game.chant, squadIsHurt(game), bossIsHere(game), tapped);
    if (!next) return false;
    used({ toX: hero.x, targets: [hero.cls] });
    sing(game, next, skill.old);
    if (tapped) game.tune = next;
    return true;
  }
  if (skill.sticks || skill.kind === 'bell') target = strongestOf(alive(game, hero.x, rangeOf(game, hero))) ?? target;
  if (skill.group && !tapped && !(skill.kind === 'flight' ? isRow(flightOf(game, hero, target, skill).reached, skill) : isCrowd(game, target.x, skill))) return false;
  if (skill.worth && !tapped && !isWorth(game, hero, skill.sticks || ['pet', 'bell', 'voice'].includes(skill.kind) ? null : target.x, skill)) return false;
  if (['field', 'trap'].includes(skill.kind) && !tapped && game.fields.filter((f) => !f.kind).length + game.traps.length >= GROUND.most) return false;
  if (skill.seeks) target = nearest(game.monsters.filter((m) => m.hp > 0 && m.markedFor > 0 && Math.abs(m.x - hero.x) <= rangeOf(game, hero)), hero.x) ?? target;
  if (skill.kind === 'trap') {
    const place = trapPlace(game, skill);
    if (!place || game.traps.length || (!tapped && !worthIce(place.monster))) return false;
    used({ toX: place.x, targets: [place.monster.id] });
    game.traps.push({ id: game.nextId++, x: place.x, left: skill.time, radius: skill.radius, step: skill.step, hit: hitOf(game, hero, skill, id) });
    return true;
  }
  if (skill.kind === 'field') {
    const { time, radius, slow, bossSlow, shelters, ram, every = 1, before = 0 } = skill;
    const x = target.x - Math.sign(target.x - hero.x) * Math.min(before, Math.abs(target.x - hero.x));
    used({ toX: x, targets: [target.id] });
    if (ram) land(game, target.id, x, hitOf(game, hero, { ...skill, ...ram }, id));
    const hit = skill.power ? { ...hitOf(game, hero, skill, id), quiet: true } : null;
    game.fields.push({ id: game.nextId++, skill: id, x, left: time, all: time, radius, slow, bossSlow, shelters, every, next: every, hit });
    return true;
  }
  if (skill.kind === 'pet') {
    const pet = petOf(game, hero);
    const strongest = strongestOf(alive(game, hero.x, skill.reach));
    if (!strongest) return false;
    if (!tapped && pet?.holds && pet.holds !== strongest.id) return false; // Burr does not let go for this by himself
    if (!tapped && pet && skill.pins && standsFirm(strongest)) return false; // he could not hold it
    used({ toX: pet ? strongest.x : hero.x, targets: pet ? [strongest.id] : [] });
    if (pet) petLeaps(game, hero, pet, strongest, skill, id);
    else petReturns(game, hero);
    return true;
  }
  const reached = (m) => m === target || (m.hp > 0 && windsUp(m) && Math.abs(m.x - target.x) <= skill.radius); // a bell or a slam behind the target counts too
  if (skill.freeze && !tapped && !game.monsters.some((m) => reached(m) && worthIce(m))) return false;
  if (skill.kind === 'boil' && !(target.hp > 0 && target.poison?.stacks >= (tapped ? 1 : skill.from))) return false;
  if (skill.wave && !tapped && hero.guardFor > 0) return false;
  if (skill.feast && !tapped && hero.hp / maxHp(hero) >= skill.below) return false;
  const cost = echo ? 0 : maxHp(hero) * (skill.cost ?? 0);
  if (cost && hero.hp - cost < 1) return false;
  if (skill.above && !tapped && hero.hp / maxHp(hero) <= skill.above) return false;
  if (skill.kind === 'guard') {
    used({ toX: hero.x, targets: [hero.cls] });
    hero.guardFor = skill.time;
    hero.guard = skill.amount;
    hero.guardBy = id;
    hero.ambush = skill.ambush ?? 0;
    hero.twinFor = passive(hero, 'shadowTwin') ? skill.solid ?? 0 : 0;
    return true;
  }
  if (skill.kind === 'counter') {
    used({ toX: hero.x, targets: [hero.cls] });
    Object.assign(hero, { counterFor: skill.time, counterAll: skill.time });
    return true;
  }
  if (skill.kind === 'fans') return throwFans(game, hero, target, skill, id, used);
  if (skill.kind === 'bell') {
    const { time, radius, power } = skill;
    used({ toX: target.x, targets: [target.id] });
    game.fields = game.fields.filter((f) => f.kind !== 'bell');
    game.fields.push({ id: game.nextId++, kind: 'bell', skill: id, target: target.id, x: target.x, radius, left: time, all: time, rings: 0, damage: heroStats(hero).atk * power * (1 + heroStats(hero).skills) });
    return true;
  }
  if (skill.kind === 'voice') {
    used({ toX: hero.x, targets: standing(game).map((h) => h.cls) });
    game.voice = skill.time;
    return true;
  }
  if (skill.kind === 'flight') {
    const { toX, reached: row } = flightOf(game, hero, target, skill);
    if (!row.length) return false; // too far off the screen
    used({ toX, targets: row.map((m) => m.id) });
    emit(game, { type: 'flight', hero: hero.cls, skill: id, x: hero.x, toX });
    hero.flyFor = skill.dodges;
    hero.attackIn = Math.max(hero.attackIn, skill.dodges);
    const hit = hitOf(game, hero, skill, id);
    for (const m of row) land(game, m.id, m.x, hit);
    return true;
  }
  if (skill.kind === 'echo') {
    const way = Math.sign(target.x - hero.x) || 1;
    const behind = alive(game, target.x, skill.reach).filter((m) => m !== target && (m.x - target.x) * way >= 0);
    used({ toX: target.x, targets: [target.id] });
    const hit = hitOf(game, hero, skill, id);
    for (const m of [target, ...behind]) land(game, m.id, m.x, { ...hit, damage: hit.damage * (1 + skill.ring * (m.boss ? skill.boss : m.rings)) });
    return true;
  }
  if (skill.leaps) {
    const toX = landingOf(game, hero, target, skill);
    if (Math.abs(target.x - toX) > skill.radius) return false; // too far off the screen
    used({ toX, targets: [target.id] });
    emit(game, { type: 'heroleap', hero: hero.cls, skill: id, x: hero.x, toX });
    if (toX > hero.x) Object.assign(hero, { x: toX, leapt: true });
    strike(game, hero, { id: target.id, x: toX }, skill, id);
    return true;
  }
  used({ toX: target.x, targets: [target.id] });
  if (skill.kind === 'call') {
    callHelpers(game, hero, target, skill, id);
    return true;
  }
  if (skill.kind === 'boil') {
    const { stacks, amount: boiled } = boil(target, skill);
    const amount = boiled * (1 + heroStats(hero).skills);
    const took = loses(target, amount);
    emit(game, { type: 'boil', monster: target.id, x: target.x, stacks, amount: Math.round(amount), dealt: [{ by: hero.cls, from: id, took }] });
    return true;
  }
  const turns = skill.turns?.always ? skill.turns.most : skill.turns ? Math.round(skill.turns.most * Math.min(1, Math.max(0, 1 - hero.hp / maxHp(hero)))) : 0; // before the hit gives HP back
  if (skill.trades) emit(game, { type: 'trade', hero: hero.cls, skill: id, x: hero.x, toX: farSide(game, hero, target, skill) });
  strike(game, hero, target, withChants(game, hero, skill), id);
  if (skill.wave) shockWave(game, hero, skill.wave);
  if (skill.oath) Object.assign(hero, { oathFor: skill.oath.time, oathFaster: skill.oath.faster });
  if (skill.pull) pullIn(game, hero, game.monsters.filter((m) => m.hp > 0 && !m.boss && Math.abs(m.x - target.x) <= skill.radius), skill.pull);
  if (turns) hero.storm = { skill: id, turns, next: skill.turns.every, left: turns * skill.turns.every, all: turns * skill.turns.every, x: target.x };
  // Also after the hit, so the hit still has the rage of the missing HP. The limit for healing by damage does not count it.
  if (skill.feast) heal(game, hero, maxHp(hero) * skill.feast * mends(hero));
  // Paid after the hit, so the price adds no rage to the hit it pays for.
  if (cost) {
    hero.hp -= cost;
    emit(game, { type: 'cost', hero: hero.cls, amount: Math.round(cost), x: hero.x });
  }
  return true;
}

const alive = (game, x, reach) => game.monsters.filter((m) => m.hp > 0 && Math.abs(m.x - x) <= reach);
// null: nobody. A boss has more HP than all others.
const strongestOf = (monsters) => monsters.reduce((a, b) => (a && (a.boss - b.boss || a.maxHp - b.maxHp) >= 0 ? a : b), null);

// The closest one, or for a frog the strongest normal one, and a boss only if there is no other.
function farTarget(game, hero, { far, frog, leaps, radius }) {
  if (hero.returning && hero.x < game.camera + OFFSCREEN) return null;
  const near = alive(game, hero.x, far).filter((m) => !leaps || m.x >= hero.x - radius); // nobody jumps back
  const strongest = frog ? near.filter((m) => !m.boss).reduce((a, b) => (a && a.maxHp >= b.maxHp ? a : b), null) : null;
  return strongest ?? nearest(near, hero.x);
}

// Whether it is worth it for a skill that waits for a group.
function isCrowd(game, x, { group, far, radius = far, gathers }) {
  const near = alive(game, x, radius);
  return near.length >= group || near.some((m) => m.boss) || !!(gathers && trapNear(game, x, gathers));
}

// The same for a flight: only those count that it really reaches.
const isRow = (reached, { group }) => reached.length >= group || reached.some((m) => m.boss);

const middleOf = (monsters) => { const xs = monsters.map((m) => m.x); return (Math.min(...xs) + Math.max(...xs)) / 2; };

// Whether there is enough HP left to use such a skill on. x: the middle of a group, or null for one that only goes for the strongest.
function isWorth(game, hero, x, { worth, radius, reach = rangeOf(game, hero) }) {
  const there = x === null ? [strongestOf(alive(game, hero.x, reach))].filter(Boolean) : alive(game, x, radius);
  return there.reduce((sum, m) => sum + m.hp, 0) >= heroStats(hero).atk * worth;
}

// How far the rogue runs when she trades places: past the last of the group, but in front of every boss, and where she can be seen.
function farSide(game, hero, target, { radius, trades }) {
  const way = Math.sign(target.x - hero.x) || 1;
  const group = alive(game, target.x, radius).filter((m) => (m.x - hero.x) * way >= 0);
  const ends = group.filter((m) => m.boss).map((m) => (m.x - hero.x) * way - m.touch);
  const edge = way > 0 ? game.camera + IN_VIEW - hero.x : hero.x - game.camera - OFFSCREEN;
  const last = Math.max(...group.map((m) => (m.x - hero.x) * way)) + trades;
  return hero.x + way * Math.max(0, Math.min(last, edge, ...ends));
}

// Whom Flying Kick reaches, and how far it goes: to the last of them, but in front of a boss, and where the hero can be seen.
function flightOf(game, hero, target, { far }) {
  const way = Math.sign(target.x - hero.x) || 1;
  const ahead = (m) => (m.x - hero.x) * way;
  const front = (m) => ahead(m) - (m.boss ? m.touch : 0);
  const row = alive(game, hero.x, far).filter((m) => ahead(m) >= 0);
  const wall = Math.min(...row.filter((m) => m.boss).map(ahead));
  const edge = way > 0 ? game.camera + IN_VIEW - hero.x : hero.x - game.camera - OFFSCREEN;
  const reached = row.filter((m) => ahead(m) <= wall && front(m) <= edge);
  return { reached, toX: hero.x + way * Math.max(0, ...reached.map(front)) };
}

// Where a leap ends: in the middle of the group, but in front of every boss, and where the hero can be seen.
function landingOf(game, hero, target, { radius }) {
  const bosses = game.monsters.filter((m) => m.boss && m.hp > 0 && m.x > hero.x).map((m) => m.x - m.touch);
  return Math.max(hero.x, Math.min(middleOf(alive(game, target.x, radius)), game.camera + IN_VIEW, ...bosses));
}

// How many times as much a heal or a shield is with the lines on the gear: of whoever gives it, and of whoever gets it.
const mends = (to, by = to) => (1 + heroStats(to).healed) * (1 + heroStats(by).healing);

// Second Wind: more for every monster close by.
function crowdOf(game, hero, { crowd }) {
  if (!crowd) return 0;
  const near = alive(game, hero.x, crowd.reach).reduce((sum, m) => sum + (m.boss ? crowd.boss : 1), 0);
  return Math.min(crowd.most, near) * crowd.each;
}

// With Overflow, a part of every heal and all that is above full HP becomes a shield of light.
function healBySkill(game, healer, hero, skill, echo) {
  const amount = maxHp(hero) * (skill.amount + crowdOf(game, healer, skill)) * mends(hero, healer) * (skill.kind === 'heal' ? flowOf(healer) : 1);
  const above = Math.max(0, amount - (maxHp(hero) - hero.hp));
  if (canBeHealed(hero)) heal(game, hero, amount);
  if (!echo) earns(game, healer.cls, 'mend');
  const overflow = passive(healer, 'overflow');
  if (!overflow) return;
  const gained = addShield(hero, above + amount * overflow.gift, maxHp(hero) * (1 + heroStats(healer).healing), heroStats(healer).atk * overflow.burst);
  if (gained > 0) emit(game, { type: 'shield', hero: hero.cls, amount: Math.round(gained), x: hero.x });
}

// Not by others while the Blood Oath lasts. Shields, the own hits and the last stand still work.
const canBeHealed = (hero) => !(hero.oathFor > 0);

function heal(game, hero, amount) {
  const gained = Math.min(maxHp(hero) - hero.hp, amount);
  if (gained <= 0) return;
  hero.hp += gained;
  emit(game, { type: 'heal', hero: hero.cls, amount: Math.round(gained), x: hero.x });
}

// Healing that comes from hitting or from being hit. Never more than the limit within any second, however many hits there are.
// done: what this kind of healing gave in the last second. perSecond: the limit, as a part of max HP.
function healWithin(game, hero, amount, done, perSecond) {
  if (hero.fallen || hero.hp <= 0) return;
  const part = Math.min(amount * mends(hero), maxHp(hero) - hero.hp, maxHp(hero) * perSecond - done.reduce((sum, one) => sum + one.amount, 0));
  if (part <= 0) return;
  done.push({ left: 1, amount: part });
  heal(game, hero, part);
}

// What one poison of this hero does in a second. 0: this hero has none.
const venomOf = (hero, atk) => (passive(hero, 'slowVenom')?.perSecond ?? 0) * atk;

// Close-up hits land at once. Arrows and orbs have to fly there.
// A helper or a pet who jumps on a monster is the hit, so that lands at once too.
// id: the skill or the strong hit, or null for a normal attack.
function launch(game, hero, target, skill, wait = 0, id = null) {
  const atChest = game.chest.here === target;
  const looks = !atChest && !skill.radius && !!passive(hero, 'steadyEye');
  const careful = looks && !wait && takesCare(hero, target.id);
  const hit = hitOf(game, hero, careful ? { ...skill, crit: true, power: skill.power * WIDE_OPEN } : skill, id, atChest ? 0 : hero.ambush); // a chest does not use the ambush up
  Object.assign(hit, { looks, careful });
  if (!atChest) hero.ambush = 0;
  hit.way = Math.sign(target.x - hero.x) || 1;
  const kind = skill.flies ?? CLASSES[hero.cls].shot;
  // Of several bolts only the first one follows the scent.
  hit.follows = !!kind && !hit.radius && !hit.scents && !wait && !!passive(hero, 'huntingTogether');
  if (!kind || skill.helper || skill.kind === 'pet') {
    const twin = atChest ? null : passive(hero, 'shadowTwin');
    if (twin) hero.echoes.push({ in: twin.after, targetId: target.id, x: target.x, damage: hit.damage, boss: hit.boss, radius: hit.radius, own: skill.twin ?? 0 });
    land(game, target.id, target.x, hit);
    return hit;
  }
  game.shots.push({
    id: game.nextId++, owner: hero.cls, kind, speed: skill.speed ?? SHOT_SPEED, x: hero.x, fromX: hero.x, aimX: target.x, targetId: target.id, wait, hit,
  });
  return hit;
}

// Everything that one blow does where it lands. Its luck is decided here.
// skill.as: what its damage counts as, if not as the skill itself, see dealt at the top.
// ambush: critical for sure, and with this many wounds.
function hitOf(game, hero, skill, id, ambush = 0) {
  const { atk, critChance, critPower, critHeal, skills, boss, bleed: deeper, frost } = heroStats(hero);
  // Once for each hit, so also once for a whole group. Without any chance no luck is used up, and the same drops follow.
  const chance = critChance + (game.voice > 0 ? SKILLS.secondVoice.luck : 0);
  const crit = !!skill.crit || ambush > 0 || (chance > 0 && game.random() < chance);
  const { anger, power, drain } = rageOf(hero);
  const fury = 1 + (furyOf(game, hero)?.rage ?? 0) * anger;
  const { more } = chantBonus(game);
  const learned = skill.ult || Object.hasOwn(SKILLS, id ?? '') ? 1 + skills : 1; // not the strong hit and normal attacks
  const flow = passive(hero, 'flowingHands') && Object.hasOwn(SKILLS, id ?? '') ? flowOf(hero) : 1;
  const damage = atk * skill.power * power * fury * (crit ? critPower : 1) * learned * (1 + more) * flow;
  const hit = {
    skill: id, as: skill.as, damage, radius: skill.radius ?? 0, stun: skill.stun ?? 0, crit, by: hero.cls, drain,
    cracks: skill.cracks ?? 0, marks: !!skill.mark, freezes: !!skill.freeze, shatters: !!skill.shatters, critHeal: crit ? critHeal : 0,
  };
  hit.venom = venomOf(hero, atk) * (1 + more);
  hit.poison = hit.venom ? skill.poison ?? 1 : 0;
  hit.hexes = !!skill.hex;
  const opens = passive(hero, 'openWounds');
  hit.wounds = opens ? Math.max(skill.wounds ?? 0, crit ? Math.max(1, ambush) : 0) : crit && deeper ? 1 : 0; // how many
  hit.deep = (opens ? 1 : 0) + wholeWound(deeper); // Bleed: a wound of its own, or a deeper one
  hit.cuts = wholeWound(skill.cuts ?? 0);
  hit.chills = frost > 0 && game.random() < frost;
  hit.boss = boss;
  hit.seeks = !!skill.seeks;
  hit.pierce = CLASSES[hero.cls].shot && !hit.radius ? passive(hero, 'piercing') : null;
  hit.push = skill.push ?? 0;
  hit.stagger = ((id === CLASSES[hero.cls].strong.id ? STAGGER.strong : 0) + (skill.stagger ?? 0)) / (skill.hits ?? 1); // shared, so many small blows are not worth more
  hit.chill = skill.chill;
  hit.onIce = skill.onIce ?? 0;
  hit.scents = skill.kind === 'pet';
  hit.bounces = skill.bounces;
  hit.holds = skill.holds;
  hit.frog = skill.frog;
  hit.gathers = skill.gathers;
  hit.rains = skill.rains;
  hit.deepens = skill.deepens;
  hit.pins = skill.pins;
  hit.rings = skill.rings ?? 0;
  hit.topples = skill.topples;
  if (skill.sticks) hit.sticks = { ...skill.sticks, damage: (damage / skill.power) * skill.sticks.power, most: atk * skill.sticks.most };
  return hit;
}

function moveShots(game, dt) {
  const onwards = [];
  game.shots = game.shots.filter((shot) => {
    const target = marked(game, shot) ?? game.monsters.find((m) => m.id === shot.targetId && m.hp > 0) ?? nextTarget(game, shot);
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
    if (land(game, shot.targetId, shot.aimX, shot.hit)) {
      if (shot.hit.careful) goesThrough(game, shot);
      else if (shot.hit.pierce) onwards.push(pierced(game, shot));
    }
    if (shot.hit.bounces) onwards.push(bounced(game, shot));
    return false;
  });
  game.shots.push(...onwards.filter(Boolean));
}

// Where a shot that seeks marked monsters goes, also when the mark has just jumped. null: no mark is near its aim.
function marked(game, { hit, targetId, aimX }) {
  if (!hit.seeks) return null;
  const near = game.monsters.filter((m) => m.hp > 0 && m.markedFor > 0 && Math.abs(m.x - aimX) <= FLY_ON);
  return near.find((m) => m.id === targetId) ?? nearest(near, aimX);
}

// An arrow that has gone through its monster only hurts.
const bare = (hit) => ({ ...hit, stun: 0, cracks: 0, marks: false, freezes: false, chills: false, shatters: false, critHeal: 0, pierce: null, seeks: false, stagger: 0, sticks: null, looks: false, careful: false });

// The careful shot of Steady Eye goes on through everybody behind, with all of its damage.
function goesThrough(game, { hit, targetId, aimX: x, fromX }) {
  const way = Math.sign(x - fromX) || 1;
  const { reach } = PASSIVES.steadyEye;
  const behind = alive(game, x, reach).filter((m) => m.id !== targetId && (m.x - x) * way >= 0);
  emit(game, { type: 'careful', hero: hit.by, x: fromX, at: x, toX: x + way * reach });
  for (const m of behind) land(game, m.id, m.x, { ...bare(hit), as: 'steadyEye' });
}

// Piercing: the arrow flies on to the next monster behind, once, for a part of the damage. It leaves nothing behind and bursts no ice. null: nobody is there.
function pierced(game, shot) {
  const { share, reach } = shot.hit.pierce;
  const x = shot.aimX;
  const way = Math.sign(x - shot.fromX) || 1;
  const next = nearest(game.monsters.filter((m) => m.id !== shot.targetId && m.hp > 0 && (m.x - x) * way >= 0 && Math.abs(m.x - x) <= reach), x);
  if (!next) return null;
  const hit = { ...bare(shot.hit), damage: shot.hit.damage * share, as: 'piercing' };
  return { ...shot, id: game.nextId++, x, fromX: x, aimX: next.x, targetId: next.id, hit, pierced: true };
}

// Shield Throw goes on to whoever was hit least, so a single monster gets every hit. It crits every time or never. had: the ids of all it has hit. null: that was all.
function bounced(game, shot) {
  const { hit, aimX: x, targetId } = shot;
  const { count, reach, cracks, wait } = hit.bounces;
  const had = [...(shot.had ?? []), targetId];
  if (had.length > count) return null;
  const times = (m) => had.filter((id) => id === m.id).length;
  const [next] = alive(game, x, reach).sort((a, b) => times(a) - times(b) || (a.id === targetId) - (b.id === targetId) || Math.abs(a.x - x) - Math.abs(b.x - x));
  if (!next) return null;
  emit(game, { type: 'bounce', hero: shot.owner, skill: hit.skill, n: had.length, monster: next.id, x, toX: next.x });
  const again = next.id === targetId;
  return { ...shot, id: game.nextId++, x, fromX: x, aimX: next.x, targetId: next.id, wait: again ? wait : 0, had, hit: { ...hit, cracks: times(next) < cracks ? hit.cracks : 0 } };
}

// The target is already beaten: fly on to the closest one ahead. Skills that hit an area keep their spot.
function nextTarget(game, shot) {
  if (shot.hit.radius) return null;
  const way = Math.sign(shot.aimX - shot.fromX) || 1;
  const ahead = game.monsters.filter((m) => m.hp > 0 && (m.x - shot.x) * way > 0 && Math.abs(m.x - shot.aimX) <= FLY_ON);
  return nearest(ahead, shot.aimX);
}

// boss: a line on the gear.
const onBoss = (monster, { boss = 0 }) => (monster.boss ? 1 + boss : 1);

// Gives back whether a monster was hit. damage: before armor and mark, which can differ for every monster it hits.
function land(game, targetId, x, hit) {
  const { skill, damage, radius, stun, crit, critHeal, drain, by, wounds } = hit;
  if (game.chest.here?.id === targetId) {
    hitChest(game);
    return false;
  }
  // With nobody left to hit, a single shot ends quietly.
  if (skill && !hit.quiet && (radius || game.monsters.some((m) => m.id === targetId && m.hp > 0))) emit(game, { type: 'impact', skill, x, radius, monster: targetId });
  let hardest = 0; // the most that got through to one monster. A critical hit heals by it once, also when it hits a group
  let followed = false; // whether a bolt found the scent of the pet
  let fed = false; // whether one of them was already bleeding, for Blood Thirst
  let drunk = 0; // only what the monsters still had, so hitting harder than needed heals nothing extra
  const reached = game.monsters.filter((m) => m.hp > 0 && (radius ? Math.abs(m.x - x) <= radius : m.id === targetId));
  if (hit.sticks) for (const m of reached) stickIn(game, m, hit);
  for (const m of reached) {
    const own = damage * onBoss(m, hit) * (hit.looks ? lookAt(game.heroes.find((h) => h.cls === by), m.id) : 1);
    const found = hit.follows && m.scentFor > 0;
    const through = getsThrough(m, own * (found ? follow(m) : 1) * (hit.onIce && onIce(m) ? 1 + hit.onIce : 1));
    followed ||= found;
    hardest = Math.max(hardest, through);
    const feeds = drain && m.wounds.length ? PASSIVES.bloodThirst.feeds : 1;
    fed ||= feeds > 1;
    const took = loses(m, through, !hit.sticks);
    drunk += took * feeds;
    if (crit && game.voice > 0) game.voices.push({ in: ECHO_AFTER, target: m.id, damage: through * SKILLS.secondVoice.share, by });
    daze(m, stun);
    if (hit.deepens && deepen(m, hit.deepens)) emit(game, { type: 'deepen', monster: m.id, x: m.x });
    for (let i = 0; i < wounds; i++) openWound(m, getsThrough(m, own, true), hit.deep, by);
    if (hit.cuts) openWound(m, getsThrough(m, own, true), hit.cuts, by);
    emit(game, { type: 'damage', monster: m.id, amount: Math.round(through), x: m.x, skill, crit, ...(found && { scent: true }), ...(hit.pair && { pair: hit.pair }), ...(hit.ult && { ult: hit.ult }), dealt: [{ by, from: hit.ult ?? hit.as ?? skill ?? 'attack', took }] });
  }
  if (by && !hit.ult && reached.length) {
    if (crit) earns(game, by, 'crit');
    if (reached.some((m) => m.markedFor > 0)) earns(game, by, 'marked');
  }
  if (hit.shatters) burstIce(game, reached, damage, hit);
  for (const m of reached) if (m.hp > 0 && windsUp(m) && (stun || hit.freezes)) silence(game, m);
  for (const m of reached) if (m.hp > 0) leaveBehind(game, m, hit);
  if (hit.gathers) gather(game, reached, x, hit);
  if (hit.rains) keepsRaining(game, x, hit);
  if (reached.length && (critHeal || drain)) {
    const hero = game.heroes.find((h) => h.cls === by);
    const { critHealMost, healPerSecond } = heroStats(hero);
    healWithin(game, hero, Math.min(hardest * critHeal, maxHp(hero) * critHealMost) + drunk * drain, hero.healed, healPerSecond * (fed ? PASSIVES.bloodThirst.limit : 1));
  }
  if (followed) feedsBoth(game, by);
  return reached.length > 0;
}

// Hunting Together: the hunter and the pet both get HP back. Whoever is down gets nothing.
function feedsBoth(game, cls) {
  const hero = game.heroes.find((h) => h.cls === cls);
  const { heal: part, petHeal } = PASSIVES.huntingTogether;
  if (!hero.fallen) heal(game, hero, maxHp(hero) * part * mends(hero));
  const pet = petOf(game, hero);
  if (!pet || pet.hp <= 0) return;
  const gained = Math.min(pet.maxHp - pet.hp, pet.maxHp * petHeal * (1 + heroStats(hero).healing));
  if (gained <= 0) return;
  pet.hp += gained;
  emit(game, { type: 'helperheal', helper: pet.id, x: pet.x, amount: Math.round(gained) });
}

// damage: of the hit that broke the ice, before armor and mark. A burst only hurts: it leaves nothing behind and heals nobody.
function burstIce(game, reached, damage, hit) {
  const { ult } = hit;
  const { burst, hurt } = shatter(reached, game.monsters);
  if (burst.length && !ult) earns(game, 'mage', 'burst');
  for (const { id, x } of burst) emit(game, { type: 'shatter', monster: id, x, radius: SHATTER.reach });
  for (const [m, share] of hurt) {
    if (m.hp <= 0) continue;
    const through = getsThrough(m, damage * share * onBoss(m, hit));
    const took = loses(m, through);
    emit(game, { type: 'damage', monster: m.id, amount: Math.round(through), x: m.x, burst: true, ...(ult && { ult }), dealt: [{ by: hit.by, from: ult ?? 'ice', took }] });
  }
}

// After the damage and the burst, so all of this only counts from the next hit on.
function leaveBehind(game, monster, hit) {
  const { cracks, marks, freezes, hexes, poison, venom, scents, push, way, chill, stun, stagger, ult, holds, frog, pins } = hit;
  const { id, x, cracks: before } = monster;
  if (crack(monster, cracks)) emit(game, { type: 'crack', monster: id, x, count: monster.cracks });
  if (breaksShell(monster)) shellBreaks(game, monster);
  if (freezes) freeze(monster, chill);
  else if (hit.chills && gearChill(monster)) emit(game, { type: 'chill', monster: id, x });
  const iced = !!freezes && onIce(monster);
  fillByHit(monster, ult ? { more: stagger, cracks: 0 } : { dazed: stun > 0, iced, cracks: monster.cracks - before, more: stagger });
  if (push) pushBack(game, monster, push * way);
  if (scents) {
    scent(monster);
    emit(game, { type: 'scent', monster: id, x });
    earns(game, 'hunter', 'bite');
  }
  if (poison) givePoison(game, monster, Array(poison).fill(venom * onBoss(monster, hit)));
  if (hexes) {
    hex(monster);
    emit(game, { type: 'hex', monster: id, x });
  }
  if (holds) hold(monster, holds);
  if ((stun > 0 || iced || holds) && !scents && (monster.boss || !standsFirm(monster))) game.prey.push(id);
  if (pins && !standsFirm(monster)) monster.pinnedFor = pins.time;
  unbalance(game, monster, hit);
  if (frog) {
    makeFrog(monster, frog);
    emit(game, { type: monster.boss ? 'weaken' : 'frog', monster: id, x, time: frog });
  }
  const event = trickBreaks(monster, hexes || frog || iced);
  if (event) showTrick(game, monster, event);
  if (!marks) return;
  mark(monster);
  emit(game, { type: 'mark', monster: id, x });
}

// Off Balance: the rings of a hit, and what they do. While the monk stands, a daze by somebody else counts too.
// On a boss they fill its bar, but not those of the ultimate, which has a number of its own for that.
function unbalance(game, monster, { rings, stun, by, ult, topples = TOPPLE.rings }) {
  const monk = standing(game).find((h) => passive(h, 'offBalance'));
  const { daze: dazed, boss, heal: part, bossHeal, healPerSecond } = PASSIVES.offBalance;
  const { id, x } = monster;
  const gives = (share) => { if (monk) healWithin(game, monk, maxHp(monk) * share, monk.healed, healPerSecond); };
  if (monster.boss) {
    if (!rings || ult || isDown(monster)) return;
    fillByRings(monster, rings * boss);
    emit(game, { type: 'offbalance', monster: id, x, boss: true });
    earns(game, 'monk', 'ring', rings);
    return gives(rings * bossHeal);
  }
  const more = rings || (stun > 0 && monk && by !== monk.cls ? dazed : 0);
  if (more && addRings(monster, more)) {
    emit(game, { type: 'offbalance', monster: id, x, rings: monster.rings });
    earns(game, 'monk', 'ring', more);
  }
  if (monster.rings < topples) return;
  topple(monster);
  game.prey.push(id);
  emit(game, { type: 'topple', monster: id, x, time: TOPPLE.time });
  earns(game, 'monk', 'topple');
  gives(part);
}

// Only on the road in front of the squad: not further than monsters run up by themselves, and not off the left edge.
function pushBack(game, monster, by) {
  if (monster.boss) return;
  const { x } = monster;
  const furthest = Math.max(...standing(game).map((h) => h.x)) + RUSH_UNTIL;
  const toX = by > 0 ? Math.max(x, Math.min(x + by, furthest)) : Math.min(x, Math.max(x + by, game.camera + OFFSCREEN + 10));
  if (toX === x || standing(game).some((h) => (h.x - x) * (h.x - toX) < 0)) return; // never past a hero
  monster.x = toX;
  emit(game, { type: 'push', monster: monster.id, x, toX });
}

// ---------- what works together: the state is in rules/pairs.js ----------

// Damage to everything this close. It only hurts: it leaves nothing behind, bursts no ice and heals nobody. pair: for the screen, whose damage it is. who: { by, from }, see dealt at the top.
function hurtsAround(game, x, radius, damage, pair, who, ult) {
  for (const m of game.monsters) {
    if (m.hp <= 0 || Math.abs(m.x - x) > radius) continue;
    const through = getsThrough(m, damage);
    const took = loses(m, through);
    emit(game, { type: 'damage', monster: m.id, amount: Math.round(through), x: m.x, pair, ...(ult && { ult }), dealt: [{ ...who, took }] });
  }
}

// What Stand Firm has stored goes off, around the fighter, or where the ultimate lands.
function shockWave(game, hero, radius, x = hero.x, ult = null) {
  const part = hero.store?.part;
  const damage = letOut(hero);
  if (!damage) return;
  emit(game, { type: 'shockwave', hero: hero.cls, x, radius, part, amount: Math.round(damage) });
  hurtsAround(game, x, radius, damage, 'shockwave', { by: hero.cls, from: ult ?? 'shockwave' }, ult);
}

// An arrow that is still in there from before blows up first.
function stickIn(game, monster, { skill, by, sticks }) {
  if (monster.arrow) arrowBlows(game, monster);
  const { time, share, most, damage, radius } = sticks;
  monster.arrow = { left: time, all: time, part: 0, share, most, damage, radius, skill, by };
}

// Every arrow whose time is over, or whose monster has fallen. A blow can fell the next one with an arrow, so it looks again.
function arrowsWait(game, dt) {
  for (const { arrow } of game.monsters) if (arrow) arrow.left -= dt;
  const due = () => game.monsters.find(({ arrow, hp }) => arrow && (arrow.left <= 1e-9 || hp <= 0));
  for (let monster = due(); monster; monster = due()) arrowBlows(game, monster);
}

// What it collected has already gone through armor and mark, so only its own damage does now. It only hurts, and no arrow collects it.
function arrowBlows(game, monster) {
  const { arrow, x } = monster;
  const { skill, by, radius, part, damage } = arrow;
  const collected = part * arrow.most;
  monster.arrow = null;
  emit(game, { type: 'arrowburst', skill, monster: monster.id, x, radius, part, amount: Math.round(damage + collected) });
  for (const m of alive(game, x, radius)) {
    const through = getsThrough(m, damage) + collected;
    const took = loses(m, through, false);
    emit(game, { type: 'damage', monster: m.id, amount: Math.round(through), x: m.x, skill, crit: false, dealt: [{ by, from: skill, took }] });
  }
}

// A shield of light is used up or has faded. It bursts in the next moment in which monsters can fall, see step.
const shieldGone = (game, hero, { burst }) => { if (burst) game.bursts.push({ hero: hero.cls, x: hero.x, damage: burst }); };
function shieldsBurst(game) {
  const { burstReach } = PASSIVES.overflow;
  for (const { hero, x, damage } of game.bursts.splice(0)) {
    emit(game, { type: 'shieldburst', hero, x, radius: burstReach });
    hurtsAround(game, x, burstReach, damage, 'shieldburst', { by: PASSIVES.overflow.cls, from: 'overflow' }); // of whoever gave the shield
  }
}

// In the next moment in which monsters can fall, like those shields.
function answersLand(game) {
  for (const { monster: id, hit } of game.answers.splice(0)) {
    const monster = game.monsters.find((m) => m.id === id && m.hp > 0);
    if (monster) land(game, id, monster.x, hit);
  }
}

// Normal monsters come closer to the hero, or to another place, never past anybody of the squad, and each keeps its room behind the one before.
function pullIn(game, hero, monsters, by, to = hero.x) {
  let closest = null; // the ones from the left keep their room to it too
  for (const side of [1, -1]) {
    let last = closest;
    for (const m of monsters.filter((one) => (one.x - to) * side > 0 || (side > 0 && one.x === to)).sort((a, b) => (a.x - b.x) * side)) {
      const before = Math.max(to * side, Math.max(...standing(game).map((h) => h.x * side).filter((x) => x <= m.x * side)) + TOUCH);
      const stop = last ? Math.max(before, last.x * side + (MONSTERS[last.kind].room + MONSTERS[m.kind].room) / 2) : before;
      const { x } = m;
      m.x = Math.min(x * side, Math.max(x * side - by, stop)) * side;
      last = m;
      closest ??= m;
      if (m.x !== x) emit(game, { type: 'pull', hero: hero.cls, monster: m.id, x, toX: m.x });
    }
  }
}

// Net Snare: all the way onto the trap, or to the middle of whom it hit. A trap there closes in the same moment, see trapsWait.
function gather(game, reached, x, { skill, by, gathers }) {
  const group = reached.filter((m) => m.hp > 0 && !m.boss);
  if (!group.length) return;
  const trap = trapNear(game, x, gathers);
  const toX = trap?.x ?? middleOf(group);
  emit(game, { type: 'gather', hero: by, skill, x, toX, trap: !!trap });
  pullIn(game, game.heroes.find((h) => h.cls === by), group, Infinity, toX);
}

// The storm of the berserker: one more turn around whoever is in reach now, with the rage of now.
function spinsOn(game, hero, dt) {
  const { storm } = hero;
  if (game.chest.here) { // nobody is left to hit
    hero.storm = null;
    hero.castIn = Math.min(hero.castIn, 0.6); // no longer busy with it
    hero.attackIn = Math.min(hero.attackIn, AFTER_SKILL);
    return;
  }
  storm.left -= dt;
  storm.next -= dt;
  if (storm.next > 0) return;
  const skill = SKILLS[storm.skill];
  storm.next += skill.turns.every;
  storm.x = targetOf(game, hero)?.x ?? storm.x;
  if (--storm.turns <= 0) hero.storm = null;
  land(game, null, storm.x, hitOf(game, hero, { ...skill, power: skill.turns.power }, storm.skill));
}

// Shadow Twin: only the damage comes again. No wounds, no healing, no cracks, and nothing that the shadow would repeat once more.
function shadowRepeats(game, hero, dt) {
  const due = dueEchoes(hero, dt);
  if (!due.length) return;
  const { share, solidShare } = PASSIVES.shadowTwin;
  const solid = hero.twinFor > 0;
  const found = due.filter(({ targetId, x, damage, boss, radius, own }) => land(game, targetId, x, { ...PLAIN_HIT, boss, damage: damage * Math.max(own, solid ? solidShare : share), radius, by: hero.cls, pair: 'twin', as: 'shadowTwin' }));
  if (found.length) emit(game, { type: 'twin', hero: hero.cls, x: hero.x, toX: found[0].x, radius: found[0].radius, hits: found.length, solid, ...(found[0].own && { trade: true }) });
}

// Mark and hex go on to the nearest monster that still stands, with the time that was left.
function jumpsOn(game, fallen) {
  const next = nearest(game.monsters, fallen.x);
  if (!next) return;
  for (const [type, time, least] of [['markjump', 'markedFor', MARK.least], ['hexjump', 'hexFor', HEX.least]]) {
    if (!(fallen[time] > 0)) continue;
    next[time] = Math.max(next[time], fallen[time], least);
    emit(game, { type, monster: next.id, from: fallen.x, to: next.x });
    if (type === 'markjump') for (const hero of game.heroes) if (hero.eye?.on === fallen.id) hero.eye.on = next.id; // and the Steady Eye with it
    const event = type === 'hexjump' && trickBreaks(next, true); // it cools a boss down like any other hex
    if (event) showTrick(game, next, event);
  }
}

// A toadling that goes leaves poison on everything close by.
function toadBursts(game, { id, kind, x, venom }) {
  const { bursts } = HELPERS[kind];
  if (!bursts || !venom) return;
  emit(game, { type: 'toadburst', helper: id, x, radius: bursts.reach });
  for (const m of game.monsters) if (m.hp > 0 && Math.abs(m.x - x) <= bursts.reach) givePoison(game, m, Array(bursts.poison).fill(venom));
}

// powers: see addPoison. stacks: how many there are now, also when there was no room for more.
function givePoison(game, monster, powers) {
  if (addPoison(monster, powers)) emit(game, { type: 'poison', monster: monster.id, x: monster.x, stacks: monster.poison.stacks });
}

// ---------- ultimates: when and on whom is in rules/ultimates.js ----------

const inReach = (game, hero) => game.monsters.filter((m) => m.hp > 0 && Math.abs(m.x - hero.x) <= ULTIMATE.reach)
  .sort((a, b) => Math.abs(a.x - hero.x) - Math.abs(b.x - hero.x));

function ultimates(game, dt) {
  const heroes = standing(game);
  if (heroes.some((h) => targetOf(game, h)) && !game.chest.here) for (const hero of fillers(game)) {
    chargeUp(hero, dt, rageOf(hero).anger);
    if (game.verse > 0 && !passive(hero, 'rhythm')) swell(hero, dt * ULTIMATES.lastVerse.verse.fills);
  }
  if (game.light) lightHeals(game, dt);
  if (game.ulting) return ultimateGoes(game, dt);
  const next = heroes.filter((h) => h.ult.wanted).sort((a, b) => a.ult.wanted - b.ult.wanted);
  const auto = game.auto ? heroes.filter((h) => !h.ult.wanted) : [];
  for (const hero of [...next, ...auto]) {
    if (!isReady(hero) || hero.castIn > dt || game.chest.here || !targetOf(game, hero)) continue;
    const near = inReach(game, hero);
    if (!near.length || (!hero.ult.wanted && !goodMoment(hero, near, bossComes(game), heroStats(hero).atk, dt))) continue;
    return ultimateStarts(game, hero, near);
  }
}

// In a later wave of this fight, or still running in.
const bossComes = (game) => game.monsters.some((m) => m.boss) || game.waves.some((wave) => wave.some((kind) => MONSTERS[kind].boss));

function ultimateStarts(game, hero, near) {
  const id = ultimateOf(hero);
  hero.ult = restUlt();
  game.ulting = newRun(hero, id, near[0]);
  emit(game, { type: 'ultimate', hero: hero.cls, id, x: hero.x, toX: near[0].x });
  if (ULTIMATES[id].rides) {
    letsGo(game, petOf(game, hero));
    petReturns(game, hero);
  }
  if (ULTIMATES[id].marks) for (const m of near) {
    mark(m);
    emit(game, { type: 'mark', monster: m.id, x: m.x });
  }
}

function ultimateGoes(game, dt) {
  const run = game.ulting;
  const hero = game.heroes.find((h) => h.cls === run.hero);
  const u = ULTIMATES[run.id];
  run.at += dt;
  for (let due = blowDue(run); due; due = blowDue(run)) {
    const near = inReach(game, hero); // again for every blow, because the one before may have beaten somebody
    if (near.length) for (const blow of blowsOf(run, due, near)) ultimateHits(game, hero, run, blow, due);
    if (!due.last) continue;
    if (u.verse) game.verse = u.verse.time;
    if (u.light) game.light = { left: u.light.time, all: u.light.time, next: 1, part: u.light.part * (1 + heroStats(hero).healing), by: hero.cls };
    if (u.calls) callHelpers(game, hero, near[0], u.calls, null);
  }
  const alive = game.monsters.some((m) => m.hp > 0);
  if (isOver(run) || game.chest.here || (!alive && !u.fury)) ultimateEnds(game);
  else if (alive) run.toX = inReach(game, hero)[0]?.x ?? run.toX;
}

function ultimateHits(game, hero, run, blow, { n, last }) {
  const { target, radius = 0, toX = target.x, letsOut } = blow;
  emit(game, { type: 'ulthit', hero: hero.cls, id: run.id, x: run.x, toX, monster: target.id, radius, n, last });
  run.x = toX;
  counts(run, target);
  land(game, target.id, target.x, { ...hitOf(game, hero, { ...blow, radius, ult: true }, null), ult: run.id });
  if (letsOut) shockWave(game, hero, letsOut, target.x, run.id);
}

function ultimateEnds(game) {
  if (!game.ulting) return;
  const { hero, id } = game.ulting;
  game.ulting = null;
  emit(game, { type: 'ultend', hero, id });
}

function lightHeals(game, dt) {
  const { light } = game;
  light.left -= dt;
  light.next -= dt;
  if (light.next <= 1e-9) {
    light.next += 1;
    for (const hero of standing(game).filter(canBeHealed)) heal(game, hero, maxHp(hero) * light.part * (1 + heroStats(hero).healed));
  }
  if (light.left <= 1e-9) game.light = null;
}

// ---------- helpers ----------

// The first one comes furthest ahead. A skill with a radius lands right before its target and hits everything around it.
function callHelpers(game, hero, target, skill, id) {
  const stats = heroStats(hero);
  const dir = Math.sign((target?.x ?? Infinity) - hero.x) || 1;
  for (let i = 0; i < skill.count; i++) {
    const x = skill.radius ? target.x - dir * Math.min(LANDS_BEFORE, Math.abs(target.x - hero.x)) : hero.x + dir * (HELPER_PLACE.room * (skill.count - i));
    const helper = newHelper(game.nextId++, skill.helper, hero.cls, stats, x, dir, venomOf(hero, stats.atk));
    game.helpers.push(helper);
    emit(game, { type: 'call', hero: hero.cls, skill: id, helper: helper.id, kind: helper.kind, x });
  }
  const { stay, go } = makeRoom(game.helpers);
  sendAway(game, (helper) => go.includes(helper), 'time');
  game.helpers = stay;
  if (skill.radius) launch(game, hero, target, skill, 0, id);
}

function helpersAct(game, dt) {
  const front = Math.max(...standing(game).map((h) => h.x));
  const more = 1 + chantBonus(game).more;
  game.helpers.forEach((helper, place) => {
    if (isUntouchable(game, helper)) return void (helper.moving = false);
    const target = heldBy(game, helper) ?? nearest(game.monsters.filter((m) => m.hp > 0), helper.x);
    if (!helperActs(helper, target, front, place, dt)) return;
    emit(game, { type: 'helperattack', helper: helper.id, kind: helper.kind, x: helper.x, monster: target.id });
    const owner = game.heroes.find((h) => h.cls === helper.owner);
    const bitten = land(game, target.id, target.x, { ...PLAIN_HIT, damage: helper.atk * more, boss: heroStats(owner).boss, by: helper.owner, as: helper.kind, venom: helper.venom * more, poison: helper.venom ? 1 : 0, scents: !!HELPERS[helper.kind].scents });
    const sip = passive(owner, 'slowVenom')?.sip;
    if (bitten && sip && !owner.fallen) heal(game, owner, maxHp(owner) * sip * mends(owner));
  });
}

function sendAway(game, gone, why) {
  for (const helper of game.helpers.filter(gone)) {
    const { id, kind, x, stays, owner } = helper;
    letsGo(game, helper);
    emit(game, { type: 'helpergone', helper: id, kind, x, why });
    toadBursts(game, helper);
    if (stays) game.heroes.find((h) => h.cls === owner).petIn = HELPERS[kind].back;
  }
  game.helpers = game.helpers.filter((helper) => !gone(helper));
}

// ---------- pets: helpers that belong to a hero and stay ----------

const petOf = (game, hero) => game.helpers.find((helper) => helper.stays && helper.owner === hero.cls);

// Gives back the new pet, or nothing for a hero without one or with one that stands. It walks in front of helpers who are called.
function bringPet(game, hero, x) {
  const { pet } = CLASSES[hero.cls];
  if (!pet || petOf(game, hero)) return null;
  const stats = heroStats(hero);
  const helper = newHelper(game.nextId++, pet, hero.cls, stats, x, 1, venomOf(hero, stats.atk));
  game.helpers.unshift(helper);
  return helper;
}

function petReturns(game, hero) {
  hero.petIn = 0;
  const helper = bringPet(game, hero, hero.x);
  if (helper) emit(game, { type: 'call', hero: hero.cls, helper: helper.id, kind: helper.kind, x: helper.x, back: true });
}

function refitPet(game, hero) {
  const pet = petOf(game, hero);
  if (pet) refit(pet, heroStats(hero));
}

// Full HP after every fight. One that has fallen still needs its time.
function petsRest(game) {
  for (const helper of game.helpers) if (helper.stays) helper.hp = helper.maxHp;
}

// The monster that a pet holds down. It stays at it, also when somebody pulls or pushes it, or a boss walks on. null: none, or no longer.
function heldBy(game, pet) {
  if (!pet.holds) return null;
  const monster = game.monsters.find((m) => m.id === pet.holds && m.hp > 0 && m.pinnedFor > 0);
  if (!monster) pet.holds = null;
  else pet.x = monster.x - pet.dir * Math.min(LANDS_BEFORE, Math.abs(monster.x - pet.x));
  return monster ?? null;
}

function letsGo(game, pet) {
  if (!pet?.holds) return;
  const monster = game.monsters.find((m) => m.id === pet.holds);
  if (monster) monster.pinnedFor = 0;
  pet.holds = null;
}

// It lands right before the monster, and its next normal bite comes a full pause later.
function petLeaps(game, hero, pet, monster, skill, id) {
  const { x } = pet;
  const dir = Math.sign(monster.x - hero.x) || 1;
  if (pet.holds !== monster.id) letsGo(game, pet);
  const { attackEvery } = HELPERS[pet.kind];
  Object.assign(pet, { x: monster.x - dir * Math.min(LANDS_BEFORE, Math.abs(monster.x - hero.x)), dir, luresFor: Math.max(pet.luresFor, skill.lures ?? 0), attackIn: skill.pins?.every ?? attackEvery });
  emit(game, { type: 'leap', helper: pet.id, x, toX: pet.x });
  launch(game, hero, monster, skill, 0, id);
  if (skill.pins && monster.hp > 0) Object.assign(pet, { holds: monster.id, bitesEvery: skill.pins.every });
}

// Easy Prey: Burr bites one of those that somebody has just stopped, the strongest, on top of his own bites. He does not let go of a monster for it.
function preyIsBitten(game) {
  const stopped = game.prey.splice(0);
  if (!stopped.length) return;
  const hero = standing(game).find((h) => passive(h, 'easyPrey'));
  const pet = hero && !(hero.preyIn > 0) && petOf(game, hero);
  if (!pet || pet.holds || isUntouchable(game, pet)) return;
  const { power, reach, wait } = PASSIVES.easyPrey;
  const monster = strongestOf(alive(game, hero.x, reach).filter((m) => stopped.includes(m.id)));
  if (!monster) return;
  hero.preyIn = wait;
  const { attackIn } = pet;
  emit(game, { type: 'prey', helper: pet.id, monster: monster.id, x: monster.x });
  petLeaps(game, hero, pet, monster, { kind: 'pet', power, as: 'easyPrey' }, null);
  pet.attackIn = attackIn;
}

// ---------- traps ----------

// By itself, ice waits until it does something. Stopping a boss that winds up, for a bell or a slam, is always worth it.
const worthIce = (monster) => windsUp(monster) || iceTakes(monster);

const TRAP_REACH = 260; // how far ahead a trap can be laid under a boss that winds up

// Under a boss that winds up, or on the way of the monster closest to the first hero, or right under one that walks no further. null: nobody is there.
function trapPlace(game, { before }) {
  const front = Math.max(...standing(game).map((h) => h.x));
  const alive = game.monsters.filter((m) => m.hp > 0);
  const monster = alive.find((m) => windsUp(m) && Math.abs(m.x - front) <= TRAP_REACH) ?? nearest(alive, front);
  if (!monster) return null;
  const foe = nearest([...standing(game), ...game.helpers], monster.x);
  const way = Math.abs(foe.x - monster.x) - monster.touch; // what it still has to walk
  const gap = monster.stunFor > 0 || isToppled(monster) || isDown(monster) || windsUp(monster) ? 0 : Math.min(before, Math.max(0, way / 2));
  return { monster, x: monster.x + Math.sign(front - monster.x) * gap };
}

// A monster that is in ice, or has just thawed, does not set it off. So a trap is never lost on one. A boss that winds up does, as soon as the ice can reach it.
function trapsWait(game, dt) {
  for (const trap of game.traps) {
    const first = nearest(game.monsters.filter((m) => m.hp > 0 && Math.abs(m.x - trap.x) <= (windsUp(m) ? trap.radius : trap.step) && worthIce(m)), trap.x);
    trap.left = first ? 0 : trap.left - dt;
    if (!first) continue;
    emit(game, { type: 'snap', x: trap.x, radius: trap.radius });
    earns(game, 'hunter', 'trap');
    land(game, first.id, trap.x, trap.hit);
  }
  game.traps = game.traps.filter((trap) => trap.left > 0);
}

const trapNear = (game, x, reach) => nearest(game.traps.filter((trap) => Math.abs(trap.x - x) <= reach), x);

// ---------- fields: what lies on the road or hangs over it ----------

// The part of a hit that a banner nearby keeps away.
const shelterOf = (game, one) => Math.max(0, ...game.fields.filter((f) => f.shelters && Math.abs(f.x - one.x) <= f.radius).map((f) => f.shelters));

function fieldsWork(game, dt) {
  for (const field of game.fields) {
    if (field.kind === 'bell') {
      bellHangs(game, field, dt);
      continue;
    }
    if (field.kind === 'rain') followsMark(game, field, dt);
    if (field.slow) for (const m of alive(game, field.x, field.radius)) slowDown(m, m.boss ? field.bossSlow : field.slow);
    field.left -= dt;
    field.next -= dt;
    if (field.next > 1e-9) continue;
    field.next += field.every;
    if (field.hit) land(game, null, field.x, field.hit);
  }
  game.fields = game.fields.filter((field) => field.left > 1e-9);
}

// Arrow Rain: goes on where it has landed.
function keepsRaining(game, x, { skill, by, radius, rains }) {
  const { time, every, power } = rains;
  const hero = game.heroes.find((h) => h.cls === by);
  const hit = { ...hitOf(game, hero, { ...SKILLS[skill], rains: null, power }, skill), quiet: true };
  game.fields = game.fields.filter((f) => f.kind !== 'rain');
  game.fields.push({ id: game.nextId++, kind: 'rain', skill, x, left: time, all: time, radius, every, next: every, hit });
}
function followsMark(game, field, dt) {
  const { reach, pace } = SKILLS[field.skill].rains;
  const to = nearest(alive(game, field.x, reach).filter((m) => m.markedFor > 0), field.x);
  if (to) field.x += Math.sign(to.x - field.x) * Math.min(pace * dt, Math.abs(to.x - field.x));
}

// ---------- the Chanter: the rules of the chants are in rules/chant.js ----------

const chanterOf = (game) => standing(game).find((h) => passive(h, 'rhythm'));
const bossIsHere = (game) => game.monsters.some((m) => m.boss && m.hp > 0);
const squadIsHurt = (game) => isHurt(standing(game), (h) => h.hp / maxHp(h), game.chant?.id);

function sing(game, id, keep) {
  changeChant(game.chant, id, keep);
  emit(game, { type: 'chant', id, x: chanterOf(game).x });
}

// With every new wave the Chanter begins what fits. Only somebody with Change of Tune on Manual decides alone.
const playerPicks = (game, hero) => hero.equipped.includes('changeOfTune') && !goesByItself(game, hero, 'changeOfTune');
function chooseChant(game) {
  const hero = chanterOf(game);
  if (!hero || !game.chant || game.chant.old || playerPicks(game, hero)) return; // two at once last as long as they should
  const id = bestChant(squadIsHurt(game), bossIsHere(game));
  if (id !== game.chant.id) sing(game, id);
}

function chantGoesOn(game, dt) {
  const hero = chanterOf(game);
  if (!hero) return void Object.assign(game, noChant());
  if (game.chant) {
    const was = game.chant.full;
    fadeChant(game, dt);
    if (was > 0 && !game.chant.full) lastNote(game, hero);
    return;
  }
  game.chant = newChant(null);
  // After a fall or on a new stage the player's last choice comes back. game.tune: that one, or not there.
  sing(game, (playerPicks(game, hero) && game.tune) || bestChant(squadIsHurt(game), bossIsHere(game)));
}

// Only skills, and each way of Flying Fans that hits. During a full Rhythm the count waits. Never an echo, a ring of the bell, poison or a helper.
function beats(game, cls) {
  if (!game.chant || game.chant.full > 0) return;
  (game.chant.by ??= new Set()).add(cls);
  const { x } = chanterOf(game);
  const beat = game.chant.beats + 1;
  const full = addBeat(game.chant);
  emit(game, { type: 'beat', beats: beat, x });
  earns(game, 'chanter', 'beat');
  if (!full) return;
  Object.assign(game.chant, { choir: game.chant.by.size, by: null }); // how many different heroes, for the Last Note
  emit(game, { type: 'rhythm', x, time: PASSIVES.rhythm.time });
  earns(game, 'chanter', 'rhythm');
}

// The full Rhythm is over: one great note for everybody ahead who can be seen, a boss too.
function lastNote(game, hero) {
  const note = passive(hero, 'lastNote');
  if (!note) return;
  const { reach, power, each, stagger } = note;
  const ahead = alive(game, hero.x + reach / 2, reach / 2);
  if (!ahead.length) return;
  const { choir = 1 } = game.chant;
  emit(game, { type: 'lastnote', hero: hero.cls, x: hero.x, reach, choir });
  const hit = { ...hitOf(game, hero, { power: power + each * choir, stagger, as: 'lastNote' }, null), pair: 'lastnote' };
  for (const m of ahead) land(game, m.id, m.x, hit);
}

// What the chants that sound do to a skill of the Chanter, and more hits during a full Rhythm. The shield goes to the friend in front at once.
function withChants(game, hero, skill) {
  if (skill.fullHits && game.chant?.full > 0) return { ...skill, hits: skill.fullHits };
  if (!skill.chants) return skill;
  const { shield, ...more } = Object.assign({}, ...sounding(game).map((id) => skill.chants[id]));
  if (shield) {
    const friends = standing(game).filter((h) => h !== hero);
    const first = friends.length ? friends.reduce((a, b) => (b.x > a.x ? b : a)) : hero;
    const gives = 1 + heroStats(hero).healing;
    const room = Math.max(0, maxHp(first) * shield * gives - (first.shield?.amount ?? 0)); // two of them never add up
    const gained = room && addShield(first, room, maxHp(first) * gives);
    if (gained > 0) emit(game, { type: 'shield', hero: first.cls, amount: Math.round(gained), x: first.x });
  }
  return { ...skill, ...more };
}

// Never an ultimate, which is no skill, and never one of the Chanter. Its own wait is longer than it takes to help the same skill again.
function encore(game, hero, id, { least }, tapped, used) {
  const waits = standing(game).filter((h) => h !== hero).flatMap((friend) => friend.equipped.filter(Boolean).map((skill) => ({ friend, skill, left: friend.cooldowns[skill] ?? 0 })));
  const longest = waits.reduce((a, b) => (a && a.left >= b.left ? a : b), null);
  if (!longest || longest.left <= 0 || (!tapped && longest.left < least)) return false;
  const { friend, skill } = longest;
  used({ toX: friend.x, targets: [friend.cls] });
  friend.cooldowns[skill] = 0;
  emit(game, { type: 'encore', from: hero.cls, to: friend.cls, skill, x: hero.x, toX: friend.x });
  return true;
}

// To the last one in reach who can be seen, right through a boss. The luck of both ways is decided now.
function throwFans(game, hero, target, skill, id, used) {
  const way = Math.sign(target.x - hero.x) || 1;
  const ahead = (m) => (m.x - hero.x) * way;
  const edge = Math.max(ahead(target), way > 0 ? game.camera + IN_VIEW - hero.x : hero.x - game.camera - OFFSCREEN);
  const row = alive(game, hero.x, skill.far).filter((m) => ahead(m) >= 0 && ahead(m) <= edge);
  const toX = hero.x + way * Math.max(ahead(target), ...row.map(ahead));
  const { out, back } = skill;
  used({ toX, targets: row.map((m) => m.id) });
  emit(game, { type: 'fans', hero: hero.cls, skill: id, x: hero.x, toX, out, back });
  for (const [after, part] of [[out, 1], [back, skill.backs ?? 1]]) game.fans.push({ in: after, x: hero.x, toX, hit: hitOf(game, hero, { ...skill, power: skill.power * part }, id) });
  return true;
}

// Whoever is on the way in that moment is hit, also when the Chanter has fallen meanwhile.
function fansFly(game, dt) {
  for (const fan of game.fans) fan.in -= dt;
  const due = game.fans.filter((fan) => fan.in <= 1e-9);
  game.fans = game.fans.filter((fan) => fan.in > 1e-9);
  for (const { x, toX, hit } of due) {
    const row = alive(game, (x + toX) / 2, Math.abs(toX - x) / 2 + FAN_WIDE);
    for (const m of row) land(game, m.id, m.x, hit);
    if (row.length && hit.by === 'chanter') beats(game, hit.by);
  }
}

// It hangs over its monster and is gone with it. A ring only hurts: no luck, no beat and no echo.
function bellHangs(game, bell, dt) {
  const target = game.monsters.find((m) => m.id === bell.target && m.hp > 0);
  if (target) bell.x = target.x;
  bell.left = target ? bell.left - dt : 0;
  for (; bell.rings > 0; bell.rings--) {
    emit(game, { type: 'bell', x: bell.x, target: bell.target, radius: bell.radius });
    for (const m of alive(game, bell.x, bell.radius)) {
      const through = getsThrough(m, bell.damage);
      const took = loses(m, through);
      emit(game, { type: 'damage', monster: m.id, amount: Math.round(through), x: m.x, bell: true, dealt: [{ by: SKILLS[bell.skill].cls, from: bell.skill, took }] });
    }
  }
}

// What an echo does has already gone through armor and mark. It counts for whoever did the critical hit.
function voicesSound(game, dt) {
  for (const voice of game.voices) voice.in -= dt;
  const due = game.voices.filter((voice) => voice.in <= 1e-9);
  game.voices = game.voices.filter((voice) => voice.in > 1e-9);
  for (const { target, damage, by } of due) {
    const m = game.monsters.find((one) => one.id === target && one.hp > 0);
    if (!m) continue;
    const took = loses(m, damage);
    emit(game, { type: 'echo', x: m.x, target, damage: Math.round(damage) });
    emit(game, { type: 'damage', monster: target, amount: Math.round(damage), x: m.x, echo: true, dealt: [{ by, from: 'secondVoice', took }] });
  }
}

// ---------- monsters ----------

// Also when the rogue has fallen. Nobody is healed by it. A monster that falls to it is cleared like any other.
function bleeds(game, monster, dt) {
  if (monster.hp <= 0) return;
  const { wounds } = monster;
  const lost = bleed(monster, dt);
  if (!lost) return;
  const took = loses(monster, lost);
  const dealt = Object.entries(monster.bledBy).map(([by, part]) => ({ by, from: 'bleed', took: (took * part) / lost }));
  monster.bledBy = {};
  if (monster.hp <= 0) monster.wounds = wounds; // it did fall while bleeding, also to the very last drop
  emit(game, { type: 'damage', monster: monster.id, amount: Math.round(lost), x: monster.x, bleed: true, dealt });
  earns(game, 'rogue', 'bleed');
}

// Like bleeding: also when the witch has fallen, and nobody is healed by it.
function poisoned(game, monster, dt) {
  if (monster.hp <= 0) return;
  const lost = poisonWorks(monster, dt);
  if (!lost) return;
  const took = loses(monster, lost);
  emit(game, { type: 'poisontick', monster: monster.id, x: monster.x, amount: Math.round(lost), dealt: [{ by: PASSIVES.slowVenom.cls, from: 'poison', took }] }); // only this passive poisons
  earns(game, 'witch', 'poison');
}

// Only to monsters that still stand, and they can only fall in a later step. So this never runs in circles.
function poisonJumps(game, fallen) {
  const powers = jumping(fallen);
  if (!powers.length) return;
  const { to, reach } = PASSIVES.slowVenom;
  const away = (m) => Math.abs(m.x - fallen.x);
  for (const m of game.monsters.filter((one) => away(one) <= reach).sort((a, b) => away(a) - away(b)).slice(0, to)) {
    emit(game, { type: 'spread', x: fallen.x, to: m.x });
    givePoison(game, m, powers);
  }
}

// Red Harvest: a bleeding monster bursts, hurts everybody close by and leaves a wound on them. On a boss it hurts the boss too. It heals nobody.
// It lands in the next moment in which monsters can fall, like the shields of light. So nobody it beats hits back, and one after the other bursts.
function harvest(game, monster) {
  const hero = monster.wounds.length ? standing(game).find((h) => passive(h, 'redHarvest')) : null;
  if (!hero) return;
  const { power, boss } = PASSIVES.redHarvest;
  const damage = heroStats(hero).atk * rageOf(hero).power * (1 + chantBonus(game).more) * (monster.boss ? boss : power);
  game.harvests.push({ hero: hero.cls, id: monster.id, x: monster.x, damage, deepest: monster.wounds[0].perSecond });
}
function harvestsLand(game) {
  const { reach, spread } = PASSIVES.redHarvest;
  for (const { hero, id, x, damage, deepest } of game.harvests.splice(0)) {
    emit(game, { type: 'harvest', hero, monster: id, x, radius: reach });
    for (const m of alive(game, x, reach)) {
      const through = getsThrough(m, damage);
      const took = loses(m, through);
      if (m.id !== id) openWound(m, deepest / PASSIVES.openWounds.perSecond, spread, hero);
      emit(game, { type: 'damage', monster: m.id, amount: Math.round(through), x: m.x, harvest: true, dealt: [{ by: hero, from: 'redHarvest', took }] });
    }
  }
}

// Tells the screen, and does what a trick does to others.
function showTrick(game, monster, { type, pays, ...more }) {
  emit(game, { type, monster: monster.id, x: monster.x, ...more });
  if (type === 'slam') hurtAll(game, monster, TRICKS.slam.power);
  if (type === 'calls') bring(game, Array(more.count).fill(kindAt(MONSTERS[monster.kind].small, game.stage)), pays ? {} : { calledBy: monster.id });
}

// Returns true while the boss does nothing else.
function tricks(game, monster, dt) {
  const { busy, event } = trickActs(monster, dt, game.monsters.filter((m) => m.calledBy === monster.id && m.hp > 0).length);
  if (event) showTrick(game, monster, event);
  return busy;
}

function monsterActs(game, monster, dt) {
  const dazed = monster.stunFor > 0;
  if (dazed) monster.stunFor -= dt; // also while it is down, so the two never add up
  if (dazed || isToppled(monster) || isDown(monster) || isPinned(monster)) return;
  dt *= paceOf(monster);
  const frog = monster.frogFor > 0;
  if (!frog) monster.attackIn -= dt * (game.raid ? hurryOf(game.raid) : temperOf(monster));
  const foes = [...standing(game), ...game.helpers].filter((one) => one.hp > 0);
  const lure = foes.find((one) => one.luresFor > 0 && Math.abs(one.x - monster.x) <= monster.reach);
  const close = lure ?? nearest(foes, monster.x);
  if (!close) return;

  const away = Math.abs(close.x - monster.x);
  if (monster.ringIn !== undefined && away <= RUSH_UNTIL && rings(game, monster, dt)) return;
  if (monster.boss && away <= RUSH_UNTIL && tricks(game, monster, dt)) return;
  if (away > monster.touch && !lure) {
    // Walk left. Only turn round if everybody is already behind.
    monster.dir = foes.some((h) => h.x <= monster.x) ? -1 : 1;
    const room = cannotWalk(monster) ? 0 : roomAhead(game, monster);
    if (room > 0) {
      const speed = away > RUSH_UNTIL ? RUSH_SPEED : MONSTERS[monster.kind].speed * (frog ? FROG.pace : 1);
      const x = monster.x + monster.dir * Math.min(room, speed * dt);
      monster.x = monster.dir < 0 ? Math.max(x, Math.min(monster.x, game.camera + OFFSCREEN + 10)) : x;
      return;
    }
    if (away > monster.reach) return; // waiting behind the others for a turn
  }
  if (close.x !== monster.x) monster.dir = Math.sign(close.x - monster.x);
  if (monster.attackIn > 0 || frog) return;
  monster.attackIn = MONSTERS[monster.kind].attackEvery;
  emit(game, { type: 'bite', monster: monster.id, away: Math.abs(close.x - monster.x) });
  if (misses(game, monster)) return;
  // A dodged hit does nothing at all. No luck is used up by heroes who cannot dodge.
  const dodge = close.kind ? 0 : CLASSES[close.cls].dodge;
  if (dodge && game.random() < dodge) return emit(game, { type: 'dodge', hero: close.cls, x: close.x });
  hurt(game, close, monster.atk * forceOf(monster) * levelGap(monster, close), monster);
}

// Bad Luck: whoever has too much poison in it sometimes misses, and one of its poisons goes to the closest monster beside it, or back to itself.
function misses(game, monster) {
  const { from, chance, boss, stumble, reach } = PASSIVES.badLuck;
  if (!(monster.poison?.stacks >= from) || !standing(game).some((h) => passive(h, 'badLuck'))) return false;
  if (game.random() >= (monster.boss ? boss : chance)) return false;
  const to = nearest(alive(game, monster.x, reach).filter((m) => m !== monster), monster.x) ?? monster;
  emit(game, { type: 'badluck', monster: monster.id, x: monster.x, to: to.x });
  givePoison(game, to, [monster.poison.doses[0].power]);
  if (!monster.boss) daze(monster, stumble);
  return true;
}

// How many times as hard a stage boss hits this hero: softer above its level, harder below. The boss of a raid has the level its raid is made for. Small monsters and helpers: always 1.
function levelGap(monster, hero) {
  if (!monster.level || !hero.level) return 1;
  const above = hero.level - monster.level;
  return LEVEL_GAP.each ** Math.max(-LEVEL_GAP.below, Math.min(LEVEL_GAP.above, above));
}

// Flying Kick and Counter Stance: whether the hit does nothing. The answer only goes to whoever is close enough.
function avoids(game, hero, monster) {
  if (hero.flyFor > 0) {
    emit(game, { type: 'dodge', hero: hero.cls, x: hero.x });
    return true;
  }
  if (!(hero.counterFor > 0)) return false;
  emit(game, { type: 'aside', hero: hero.cls, x: hero.x, from: monster.x, monster: monster.id });
  if (Math.abs(monster.x - hero.x) <= Math.max(monster.reach, rangeOf(game, hero))) {
    const { power, rings } = SKILLS.counterStance;
    game.answers.push({ monster: monster.id, hit: hitOf(game, hero, { power, rings }, 'counterStance') });
  }
  return true;
}

// A monster hits a hero or a helper with this force.
function hurt(game, close, force, monster) {
  if (isUntouchable(game, close) || (close.cls && avoids(game, close, monster))) return;
  const shelter = shelterOf(game, close);
  if (close.kind) { // a helper: no shoes, no guard
    force *= 1 - shelter;
    close.hp -= force;
    emit(game, { type: 'helperhurt', helper: close.id, x: close.x, amount: Math.round(force) });
    return;
  }
  force = stepsIn(game, close, force, monster);
  takes(game, close, force, shelter);
}

// Bodyguard: the fighter takes a part of every hit on the most hurt friend. Gives back what is left for the friend.
function stepsIn(game, friend, force, monster) {
  const guard = standing(game).find((h) => passive(h, 'bodyguard'));
  if (!guard || guard === friend || isUntouchable(game, guard)) return force;
  const { share, least } = PASSIVES.bodyguard;
  if (guard.hp <= maxHp(guard) * least) return force;
  const needy = standing(game).filter((h) => h !== guard).reduce((a, b) => (b.hp / maxHp(b) < a.hp / maxHp(a) ? b : a));
  if (needy !== friend) return force;
  emit(game, { type: 'bodyguard', hero: guard.cls, to: friend.cls, x: guard.x, toX: friend.x, monster: monster.id });
  takes(game, guard, force * share, shelterOf(game, guard), true);
  return force * (1 - share);
}

// What a hit does to a hero. caught: by the Bodyguard. Then it never lands on the shield, and Stand Firm stores all of it.
function takes(game, close, force, shelter, caught = false) {
  // Guard works on what the shoes let through, so the two together never stop everything.
  const guarded = close.guardFor > 0;
  const wall = passive(close, 'shieldWall');
  const onShield = !caught && !!wall && (guarded || game.random() < wall.chance); // no luck is used up without the passive, or on guard
  const comes = force * (1 - heroStats(close).block) * (1 - chantBonus(game).less);
  if (guarded && close.guardBy) storeUp(close, comes * (caught ? 1 : close.guard), SKILLS[close.guardBy], maxHp(close));
  const kept = Math.max(guarded ? close.guard : 0, shelter); // of a guard and a banner only the stronger counts
  const damage = comes * (1 - kept) * (onShield ? 1 - wall.block : 1);
  const { shield } = close;
  const held = holdBack(close, damage);
  if (shield && !close.shield) shieldGone(game, close, shield);
  close.hp -= damage - held;
  emit(game, { type: 'damage', hero: close.cls, amount: Math.round(damage - held), x: close.x, ...(held && { held: Math.round(held) }) });
  if (!caught) earns(game, close.cls, 'hurt');
  if (!onShield) return;
  emit(game, { type: 'block', hero: close.cls, x: close.x });
  earns(game, close.cls, 'block');
  healWithin(game, close, (maxHp(close) - close.hp) * wall.heal, close.walled, wall.healPerSecond);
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
  for (const m of game.monsters) if (m.boss && m.hp > 0 && lostTenth(m)) harvest(game, m);
  const beaten = game.monsters.filter((m) => m.hp <= 0);
  if (!beaten.length) return;
  game.monsters = game.monsters.filter((m) => m.hp > 0);
  const raidWon = !!game.raid && beaten.some((m) => m.boss);
  const more = squadSums(game.heroes); // the farming lines of everybody together

  for (const m of beaten) {
    emit(game, { type: 'defeat', monster: m.id, kind: m.kind, x: m.x, dir: m.dir });
    for (const hero of fillers(game)) earn(hero, 'kill');
    poisonJumps(game, m);
    if (!m.boss) harvest(game, m);
    if (!raidWon) jumpsOn(game, m); // or everybody left goes with the boss
    if (game.raid || m.calledBy) continue; // no gold, EXP or finds, and nothing for the chest
    game.gold += Math.round(MONSTERS[m.kind].gold * (1 + (game.stage - 1) * STAGE_GROWTH.reward) * (1 + more.gold));
    const exp = monsterExp(m.kind, game.stage);
    dropFrom(game, m, more.drop);
    fillChest(game, Math.round(exp)); // without the lines: they count when it is opened
    reward(game, exp * (1 + more.exp), 0.5); // fallen heroes still learn a little: half EXP
  }
  if (game.raid) {
    if (raidWon) winRaid(game);
  } else if (!game.monsters.length && !game.waves.length) winFight(game);
}

// The item goes in the bag. Nobody puts it on by themselves. With a full bag it stays on the road.
function dropFrom(game, monster, more) {
  leave(game, rollDrop(game.stage, monster.boss, game.random, joinedOf(game), squadOf(game), more), monster);
  if (monster.boss && game.stage <= game.cleared) leave(game, rollAccessory(game.stage, game.random, joinedOf(game), squadOf(game)), monster);
}
// always: also with a full bag, which then holds one more.
function leave(game, drop, monster, always = false) {
  if (drop && isUnwanted(game, drop)) emit(game, { type: 'melt', item: drop, ...melt(game, drop), x: monster.x });
  else if (drop) emit(game, { type: 'drop', item: drop, left: !putInBag(game, drop, always), x: monster.x });
}

// Heroes on the bench gain levels and skills quietly: they are not in the fight, and the news is about the fight.
function reward(game, exp, fallenShare) {
  for (const { hero, skills, learned } of shareExp(game, exp, fallenShare)) {
    if (!game.heroes.includes(hero)) continue;
    refitPet(game, hero);
    if (!hero.fallen) hero.hp = maxHp(hero);
    emit(game, { type: 'levelup', hero: hero.cls, level: hero.level, x: hero.x });
    for (const skill of skills) emit(game, { type: 'unlock', hero: hero.cls, skill });
    for (const id of learned) emit(game, { type: 'passive', hero: hero.cls, passive: id });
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
  inside.exp = Math.round(inside.exp * (1 + squadSums(game.heroes).exp));
  reward(game, inside.exp, 1);
  emit(game, { type: 'chestopen', x: here.x, ...inside });
}

function winFight(game) {
  game.spawnIn = 0.25;
  game.traps = [];
  game.fields = [];
  petsRest(game);
  if (game.fight < 9) {
    for (const hero of standing(game)) heal(game, hero, maxHp(hero) * REST_HEAL * (1 + heroStats(hero).healed));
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
    Object.assign(hero, { hp: maxHp(hero), ult: restUlt(), ...rested() });
  }
}

function winStage(game) {
  const { stage } = game;
  const time = roundTime(game.clock);
  const newBest = time !== null && !(game.best[stage] <= time);
  if (newBest) game.best[stage] = time;
  const first = stage > game.cleared;
  game.cleared = Math.max(game.cleared, stage);
  // Only now, so it comes once, also if the squad falls to the helpers of the boss.
  if (first) leave(game, firstItem(stage, game.random, squadOf(game)), { x: Math.max(...game.heroes.map((h) => h.x)) + 60 }, true);
  // Older stages may still wait for their button on the map. Then this one waits with them.
  const paid = first && game.rewarded === stage - 1 ? collectRewards(game) : { gold: 0, oil: 0 };
  game.wipes = 0;
  game.oil += OIL.boss;
  freshStart(game);
  sendAway(game, (helper) => !helper.stays, 'time');
  for (const hero of game.heroes) bringPet(game, hero, hero.x);
  game.clock = game.began = 0;
  emit(game, { type: 'stageclear', stage, time, newBest, gold: paid.gold, oil: OIL.boss + paid.oil, waits: first && game.rewarded < stage });
  emit(game, { type: 'bundle', ...takeBundle(game.kingdom, stage), x: Math.max(...game.heroes.map((h) => h.x)) });
  game.fight = 0;
  if (!game.repeat) game.stage = Math.min(MAX_STAGE, game.stage + 1);
  welcome(game);
}

// ---------- falling and camera ----------

// The last stand, see classes.js. While it lasts, HP never goes under 1.
function refusesToFall(game, hero) {
  const { stand } = CLASSES[hero.cls];
  if (!stand) return false;
  if (hero.standFor > 0) hero.hp = 1;
  else if (hero.standIn <= 0) {
    Object.assign(hero, { hp: Math.max(1, maxHp(hero) * stand.heal), standFor: stand.time, standIn: stand.every });
    emit(game, { type: 'stand', hero: hero.cls, x: hero.x });
  } else return false;
  return true;
}

function checkFalls(game) {
  for (const hero of standing(game)) {
    if (hero.hp <= 0 && inUltimate(game, hero)) hero.hp = 1;
    if (hero.hp > 0 || refusesToFall(game, hero)) continue;
    hero.ult.wanted = 0;
    Object.assign(hero, { hp: 0, fallen: true, reviveIn: REVIVE_TIME, returning: false, yields: false, moving: false, guardFor: 0, counterFor: 0, flyFor: 0, shield: null, wanted: [], again: null, ...noPairs(), ...noMoments() });
    // Arrows already flying still land, but a fallen hero cannot let go of any more.
    game.shots = game.shots.filter((shot) => shot.owner !== hero.cls || shot.wait <= 0 || shot.had);
    emit(game, { type: 'fall', hero: hero.cls, x: hero.x });
    if (passive(hero, 'rhythm')) Object.assign(game, noChant()); // the song is over
  }
  if (!standing(game).length && game.raid) loseRaid(game);
  else if (!standing(game).length) {
    game.wipeIn = WIPE_PAUSE;
    game.wipes++;
    game.clock = game.began = null; // this try is over, so loading a save from this moment gives no time
    emit(game, { type: 'wipe', wipes: game.wipes, stage: game.stage });
  }
}

// Eases towards the front hero and never goes back, so a fall cannot jerk the view.
// It does not follow a leap until the others have caught up, or those who shoot from behind would be left off the screen.
function moveCamera(game, dt) {
  const together = standing(game).filter((h) => !h.leapt);
  const heroes = together.length ? together : standing(game);
  if (!heroes.length) return;
  // Whoever shoots from behind may stand still while the others are far ahead after a leap.
  const last = Math.min(...standing(game).filter((h) => !h.returning).map((h) => h.x)) - REAR;
  const goal = Math.min(last, Math.max(...heroes.map((h) => h.x)) - LEAD);
  game.camera += Math.max(0, goal - game.camera) * Math.min(1, 4 * dt);
}
