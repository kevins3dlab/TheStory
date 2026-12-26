// Draws the fight window from the game state. It reads the game and never changes it.
import { lookAt } from '../data/looks.js';
import { CHEST } from '../data/chest.js';
import { CLASSES } from '../data/classes.js';
import { MONSTERS } from '../data/monsters.js';
import { SKILLS } from '../data/skills.js';
import { ULTIMATE, ULTIMATES } from '../data/ultimates.js';
import { maxHp, RAID_CHOICE, REVIVE_TIME, WIPE_PAUSE } from '../rules/combat.js';
import { rageOf } from '../rules/levels.js';
import { hasPassive } from '../rules/passives.js';
import { areaName, areaOf, stageName } from '../rules/stages.js';
import { drawHall, drawHallFront, forgetHall } from './hand/hall.js';
import { drawIceBlock, drawJaws, drawShelterArc, drawSpark, drawSplinter, drawStar } from './hand/props.js';
import { hoop, spike } from './hand/brushes.js';
import { RAMPS } from './hand/skills.js';
import { bubble, drop, MORE_RAMPS } from './hand/skills-more.js';
import { hangLantern, netOver, paintFrog } from './hand/skills-new.js';
import { paintAside, paintCounter, paintRings } from './hand/skills-monk.js';
import { paintBell, paintChant, paintEcho, paintEncore, paintRung, paintTune, paintVerse, paintVoice } from './hand/skills-chanter.js';
import { arrowBurst, FIELDS, paintOath, paintStuck } from './hand/skills-26.js';
import { drawAmbush, drawStore, PAIRS } from './hand/pairs.js';
import { paintBadLuck, paintBodyguard, paintCareful, paintDeepen, paintFlow, paintLastNote, paintSpree } from './hand/moments.js';
import { litOf } from './hand/kindled.js';
import { drawKindLight, echoes, ULTS } from './hand/ultimates.js';
import { placeFor } from './number-places.js';
import { CRIT, critical, label as paintLabel, number as paintNumber } from './letters.js';
import { drawEmber, drawEmberFront, forgetEmber } from './hand/ember.js';
import { drawForest, drawForestFront, forgetForest } from './hand/forest.js';
import { drawMeadow, drawMeadowFront, forgetMeadow } from './hand/meadow.js';
import { listed } from './kingdom-words.js';
import { drawPart, fromSky, partOf, visualOf } from './effects.js';
import { drawChest, drawHero, drawFallen, drawHelper, drawMonster, drawOpenChest, drawShot, drawTwin, forgetPictures, glow, tidyPictures } from './sprites.js';

const HEIGHT = 300; // world units from top to bottom
const GROUND = 246;
const MIN_WIDTH = 460; // narrow phones still see this much
const MAX_WIDTH = 760;
// Where things are on the page, for what lies over the picture: pixels for one unit, how much of the road is seen, and the height of the ground.
export function fightPlace(cssWidth) {
  const width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, cssWidth));
  return { scale: cssWidth / width, width, ground: GROUND };
}
const MOST_DOTS = 2400; // across the picture. On a very large, very sharp screen more would only cost speed
const SWING_TIME = { usual: 0.32, rogue: 0.24, monk: 0.28, berserker: 0.5 }; // short enough to end before the next attack, also with the best gloves and lines
export const swingTime = (id) => SWING_TIME[id] ?? SWING_TIME.usual;
const FLASH_TIME = 0.16;
const SLIP_TIME = 0.35; // a quick step back and forward again
const CAST_TIME = 0.5; // the last drawing comes after 0.3 s, so it is also seen when the next attack comes at once
const MAX_EFFECTS = 24; // the oldest make room for new ones
const MAX_TEXTS = 18;
const SHAKE_TIME = 0.35;
const SHAKE_SIZE = 4;
const isNumber = (t) => /^[+-]?[\d.,]+[kM]?$/.test(t.words);
const RAGE = '255,84,40';
const BLOOD = '#ff5a72';
const HARVEST = '#ff8f6a';
const STEEL = '#c3d3e2';
const TARGET = '#ffa53d';
const VENOM = '#b4f25a';
const HEX = '#c98be6';
const BUBBLES = 7; // poison, from the first bubble on a monster to the most of them
const HELPERS = { toadling: { shadow: 17, bar: 21 }, croaker: { shadow: 40, bar: 56 }, badger: { shadow: 26, bar: 34 } };
const COLD = '#9fdcff'; // Burr and the traps
const SCENT = '#ffbe7a';
const ULT_NAME = 1.3; // seconds that the name of an ultimate is shown
const ULT_FLASH = 0.16;
const TWIN_TIME = 0.3; // the shadow at the monster
// The numbers of what works together, see hand/pairs.js.
const PAIR_NUMBERS = { shockwave: ['#ffd765', 23], shieldburst: ['#c8ecff', 18], twin: ['#c9a8ff', 14], lastnote: ['#ffe27a', 25] };
const FLIGHT_TIME = 0.5; // the flying kick, there and back
const DART_TIME = 0.34; // out of the second row to the monster, a cut, and back
const TRADE_TIME = 0.5; // the rogue on the far side and back
const LEAP_TIME = 0.32; // Burr in the air, and a hero who leaps
const SHOVE_TIME = 0.22; // pushed back by a heavy bolt
const ICE = '#8fdcff';
const LIGHT = '190,232,255'; // the shield of light, see Overflow in data/passives.js
const ROW = 18; // room for the row of effects above an HP bar, so numbers do not cover it
const SHIELD_FADES = 1.5; // seconds
const STILL = 0.4; // the moment at which dazed and beaten monsters are drawn
const MUZZLE = { archer: [28, -17], mage: [27, -57], witch: [42, -34], hunter: [42, -20], chanter: [52, -30] }; // where shots leave the bow and the staff
const ECHO = '#f4b8ff', RUNG = '#ffe28a'; // Second Voice, Bell of Echoes
const TUNE_RING = { wind: '110,240,170', ember: '255,140,60', stone: '170,195,235' };
const RING_TIME = 0.5; // the bell of the Chanter swings
const LANE = 6; // a crowd stands a little nearer and further away, so everyone can be seen

// What is behind and in front of the fight in each area.
const HALL = [drawHall, drawHallFront];
const SCENES = [[drawForest, drawForestFront], [drawMeadow, drawMeadowFront], [drawEmber, drawEmberFront]];

function tidy(game) {
  tidyPictures();
  const area = game.raid ? 'hall' : areaOf(game.stage); // only the background that is needed now keeps its pictures
  if (area !== 'hall') forgetHall();
  if (area !== 1) forgetForest();
  if (area !== 2) forgetMeadow();
  if (area !== 3) forgetEmber();
}

export function createFightView(canvas) {
  const ctx = canvas.getContext('2d');
  let width = MAX_WIDTH;
  let time = 0;
  let effects = [];
  let texts = [];
  let watched = []; // the monsters of the fight on the screen
  let shake = 0;
  let motion = {}; // per hero or monster: how far through a swing or flash they are
  let banner = null;
  let music = {}; // the chant that goes on and the seconds left of The Last Verse, as the rules say it. Nothing without a Chanter
  let eyed = null; // the Steady Eye of the archer: { on, steps }, see rules/moments.js
  let wings = 0; // how far the wings of The Last Verse are open
  let ult = null; // the ultimate that goes on: what the view has to remember about it, see runOf
  let dark = null; // the night that falls over the world meanwhile: { color, strength, far }
  let flashing = null; // one flash when a big blow lands: { color, left }
  const lying = new Set(); // the bosses that are knocked down
  let fade = 0;
  let look = null; // what the heroes wear, from looks.js
  let dressIn = 0; // seconds until they put on something new

  function resize() {
    const cssWidth = canvas.parentElement.clientWidth;
    if (!cssWidth) return;
    const { scale, ...place } = fightPlace(cssWidth);
    width = place.width;
    const dots = Math.min(3, window.devicePixelRatio || 1, Math.max(1, MOST_DOTS / cssWidth)); // sharp on high-DPI screens
    canvas.style.height = `${HEIGHT * scale}px`;
    const w = Math.round(cssWidth * dots);
    const h = Math.round(HEIGHT * scale * dots);
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  }
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();

  const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const moving = (id) => (motion[id] ??= { swing: 0, flash: 0, cast: 0 });
  const add = (effect) => {
    effects.push({ age: 0, ...effect });
    if (effects.length > MAX_EFFECTS) effects.shift();
  };

  // Floating words. The same key within a short time adds up in one number, so a crowd does not bury the screen in digits.
  const KEEP_ADDING = 0.4;
  const halfWidth = (t) => (String(t.words).length + (t.crit ? 0.3 : 0)) * t.size * (isNumber(t) ? 0.35 : 0.29) + 3; // number() is wider than label()
  function text(key, x, y, words, color, size, life = 0.8, crit = false, adding = KEEP_ADDING) {
    const same = texts.find((t) => t.key === key && t.age < adding);
    if (same) {
      if (typeof words === 'number') same.words += words;
      else same.words = words;
      if (size >= same.size) Object.assign(same, { size, color });
      same.age = Math.min(same.age, crit ? 0.05 : 0.1); // a critical hit bursts in again
      return;
    }
    const t = { key, x, y, words, color, size, life, crit, age: 0 };
    const { instead, ...place } = placeFor(t, texts, { halfWidth, rise, lowest: faceOf(key), faces: watched.filter(({ boss }) => boss).map(faceIn), chance: Math.random() });
    if (instead) texts.splice(texts.indexOf(instead), 1);
    Object.assign(t, place);
    texts.push(t);
    if (texts.length > MAX_TEXTS) texts.shift();
  }
  // Hair, horns and hats may be covered by numbers, a face never. The number of whoever was hit is the last word of the key.
  function faceOf(key) {
    const hit = watched.find(({ id }) => key.trim().split(' ')[1] === String(id));
    return Math.min(172, GROUND - (hit ? MONSTERS[hit.kind].size * 0.84 : 0));
  }
  const faceIn = ({ kind, x }) => { const { size } = MONSTERS[kind]; return { x: x - size * 0.07, y: GROUND - size * 0.54, size: size * 0.32, half: size * 0.22 }; };
  const heightOf = (t) => Math.max(t.size * 0.6 + 2, t.y - rise(t)); // never out at the top
  const rise = (t) => 18 * (t.age / t.life);
  const lane = (monster) => (monster.boss ? -LANE : ((monster.id % 3) - 1) * LANE);

  const say = (words, small = '', life = 1.8) => { banner = { words, small, life, age: 0 }; };

  // Close-up heroes behind the first one reach further in the rules. Here they jump to the monster, cut, and are back at once, so nobody hits the air.
  // Gives back how far. toX: where whom they hit stands, a monster or a chest. It goes by the range of the class, so every new close-up hero does it too.
  const missing = (hero, toX) => (CLASSES[hero.cls].shot || lessMotion.matches || Math.abs(toX - hero.x) < CLASSES[hero.cls].range + 10
    ? 0 : Math.sign(toX - hero.x) * Math.min(150, Math.abs(toX - hero.x) - CLASSES[hero.cls].range + 24));
  const FROM_AFAR = (skill) => skill && (!['strike', 'area', 'field'].includes(skill.kind) || skill.flies || skill.trades || skill.leaps); // these need no jump, or have one of their own
  function dartOf(game, cls, toX) {
    const hero = game.heroes.find((h) => h.cls === cls);
    const by = hero && Number.isFinite(toX) ? missing(hero, toX) : 0;
    if (by && !hero.storm) Object.assign(moving(cls), { dart: 1, by }); // whoever spins stays out there, see stay
    return by;
  }

  function onEvent(game, e) {
    watched = game.monsters;
    const monster = e.monster && game.monsters.find((m) => m.id === e.monster);
    switch (e.type) {
      case 'attack': // an attack ends the skill pose
        Object.assign(moving(e.hero), { swing: 1, cast: 0, hits: e.combo ?? (moving(e.hero).hits ?? 0) + 1 }); // without a number from the rules they are counted here
        dartOf(game, e.hero, e.toX);
        break;
      case 'bite': Object.assign(moving(e.monster), { swing: 1, away: e.away }); break;
      case 'strong':
      case 'skill':
        Object.assign(moving(e.hero), { swing: 0, cast: 1, skill: e.skill });
        // No name over the hero: the icon under the fight and the effect already show which skill it was.
        { // in the second row the cut happens where the monster is
          const by = FROM_AFAR(SKILLS[e.skill]) ? 0 : dartOf(game, e.hero, e.toX);
          skillEffect(e.skill, 'cast', { x: e.x + by, dir: Math.sign(e.toX - e.x) || 1, far: Math.abs(e.toX - e.x - by) });
        }
        if (SKILLS[e.skill]?.both && e.targets?.length > 1) skillEffect(e.skill, 'hit', { x: e.toX, radius: 40, n: 0 }); // the friend gets it too
        if (SKILLS[e.skill]?.kind === 'field' && !SKILLS[e.skill].ram) skillEffect(e.skill, 'hit', { x: e.toX, radius: SKILLS[e.skill].radius });
        if (SKILLS[e.skill]?.kind === 'bell') skillEffect(e.skill, 'hit', { x: e.toX, radius: SKILLS[e.skill].radius });
        break;
      case 'chant': { // the new chant shows on everybody at once
        const singer = game.heroes.find((h) => h.cls === 'chanter' && !h.fallen);
        if (singer) for (const h of game.heroes) if (!h.fallen) add({ kind: 'ring', x: h.x, radius: 34, color: TUNE_RING[e.id] ?? '255,226,140', life: 0.5 });
        break;
      }
      case 'rhythm':
        for (const h of game.heroes) if (!h.fallen) add({ kind: 'ring', x: h.x, radius: 52, color: '255,214,90', life: 0.7 });
        break;
      case 'encore': {
        const [from, to] = [e.from, e.to].map((who) => game.heroes.find((h) => h.cls === who));
        if (to) add({ kind: 'encore', x: to.x, from: (from ?? to).x - to.x, life: 0.9 });
        break;
      }
      case 'bell': { // a skill has rung it
        const hung = game.monsters.find((m) => m.id === e.target);
        moving('bell').rung = 1;
        if (Number.isFinite(e.x ?? hung?.x)) add({ kind: 'rung', x: e.x ?? hung.x, up: 0, high: bellAt(hung), radius: e.radius, life: 0.6 });
        break;
      }
      case 'echo': {
        const heard = game.monsters.find((m) => m.id === e.target), x = heard?.x ?? e.x;
        if (!Number.isFinite(x)) break;
        add({ kind: 'echo', x, up: heartOf(heard), life: 0.45 });
        break;
      }
      case 'heroleap': Object.assign(moving(e.hero), { leap: 1, from: e.x - e.toX }); break;
      case 'trade': Object.assign(moving(e.hero), { trade: 1, to: e.toX - e.x }); break;
      case 'flight': Object.assign(moving(e.hero), { flight: 1, to: e.toX - e.x }); break;
      case 'aside':
        add({ kind: 'aside', x: e.x, dir: Math.sign(e.from - e.x) || 1, life: 0.4 });
        text(`dodge ${e.hero}`, e.x, GROUND - 84, 'Blocked!', '#a0ffdc', 16, 0.7);
        break;
      case 'offbalance': if (e.boss) add({ kind: 'offbalance', x: e.x, up: 0, life: 0.6 }); break;
      case 'topple':
        add({ kind: 'topple', x: e.x, up: 0, life: 0.6 });
        text(`topple ${e.monster}`, e.x, GROUND - Math.max(monster ? MONSTERS[monster.kind].size + 30 : 0, 90), 'Toppled!', '#ffe08a', 19, 0.9);
        break;
      case 'arrowburst':
        add({ kind: 'arrowburst', x: e.x, up: 0, radius: e.radius, part: e.part, life: 0.8 });
        if (!lessMotion.matches) shake = Math.max(shake, 0.4 + e.part * 0.5);
        break;
      case 'gather': { // the net is dragged along to where it pulls
        const net = effects.findLast((one) => one.skill === e.skill && one.part === 'hit');
        if (net) net.toX = e.toX;
        break;
      }
      case 'weaken': text(`weak ${e.monster}`, e.x, GROUND - Math.max(monster ? MONSTERS[monster.kind].size + 30 : 0, 90), 'Weaker!', '#a8f07a', 20, 1.1); break;
      case 'impact':
        // Who leaps lands a moment later than the rules say, so the ground breaks when the feet touch it.
        if (visualOf(e.skill).once && effects.some((one) => one.skill === e.skill && one.part === 'hit')) break;
        skillEffect(e.skill, 'hit', { x: e.x, lift: liftOf(monster, e.skill, e.radius), radius: e.radius, n: impacts++, ...(SKILLS[e.skill]?.leaps && !lessMotion.matches && { age: -LEAP_TIME }) });
        if (visualOf(e.skill).shake && !lessMotion.matches) shake = Math.max(shake, visualOf(e.skill).shake);
        break;
      case 'damage':
        if (e.ult) { // all blows on a monster add up in one huge number
          const y = GROUND - Math.max(monster ? MONSTERS[monster.kind].size + 46 : 0, 118) + (ULTS[e.ult].low ? 40 : 0);
          text(`ult ${e.monster}`, e.x, y, e.amount, ULTS[e.ult].color, ULTS[e.ult].size, 1.3, false, 1);
          moving(e.monster).flash = 1;
          break;
        }
        if (e.bleed) { // no flash, and a red number of its own
          text(`bleed ${e.monster}`, e.x + 10, GROUND - (monster ? MONSTERS[monster.kind].size : 50) - 24 - ROW, e.amount, BLOOD, 17, 0.8);
          break;
        }
        if (e.burst) { // the ice of a frozen monster: a number of its own, as big as a critical hit
          text(`burst ${e.monster}`, e.x - 8, GROUND - Math.max(monster ? MONSTERS[monster.kind].size + 38 : 0, 84), e.amount, ICE, 22, 0.9);
          moving(e.monster).flash = 1;
          break;
        }
        if (e.harvest) { // a bleeding monster burst beside it
          text(`harvest ${e.monster}`, e.x + 8, GROUND - Math.max(monster ? MONSTERS[monster.kind].size + 38 : 0, 84), e.amount, HARVEST, 22, 0.9);
          moving(e.monster).flash = 1;
          break;
        }
        if (e.echo || e.bell) { // Second Voice, and a ring of the bell: small numbers of their own beside the others
          text(`${e.echo ? 'echo' : 'rung'} ${e.monster}`, e.x + (e.echo ? 16 : -16), GROUND - (monster ? MONSTERS[monster.kind].size : 50) - 40 - (suffers(monster) ? ROW : 0), e.amount, e.echo ? ECHO : RUNG, 17, 0.8);
          break;
        }
        if (e.pair) {
          const [color, size] = PAIR_NUMBERS[e.pair];
          const small = e.pair === 'twin';
          const y = GROUND - (monster ? MONSTERS[monster.kind].size : 50) - (small ? 24 : 40) - (suffers(monster) ? ROW : 0);
          text(`${e.pair} ${e.monster}`, e.x + (small ? 14 : 0), y, e.amount, color, size, small ? 0.6 : 0.9);
          if (!small) moving(e.monster).flash = 1;
          break;
        }
        moving(e.hero ?? e.monster).flash = 1;
        if (e.scent) { // the bolt found the scent of Burr's bite
          text(`scent ${e.monster}`, e.x + 6, GROUND - Math.max(monster ? MONSTERS[monster.kind].size + 38 : 0, 88), e.amount, SCENT, 22, 0.9);
          break;
        }
        if (e.held) text(`held ${e.hero}`, e.x, GROUND - 90, e.held, '#bfe6ff', 17);
        if (e.hero) { if (e.amount || !e.held) text(`hurt ${e.hero}`, e.x, GROUND - 74, e.amount, '#ff9d8a', 15); }
        else if (e.crit) {
          // Higher up than other numbers, so its size covers no heroes and no HP bars.
          const y = GROUND - Math.max(monster ? MONSTERS[monster.kind].size + 38 + (suffers(monster) ? ROW : 0) : 0, 102);
          text(`crit ${e.monster}`, e.x, y, e.amount, CRIT.color, CRIT.size, 0.9, true);
        } else {
          const y = GROUND - (monster ? MONSTERS[monster.kind].size : 50) - 24 - (suffers(monster) ? ROW : 0);
          // Skills hit with big numbers in their own colour, normal attacks stay small. Each adds up on its own.
          text(`hit ${e.monster} ${e.skill ?? ''}`, e.x, y, e.amount, e.skill ? `rgb(${visualOf(e.skill).color})` : '#d9d3c4', e.skill ? 19 : 13, e.skill ? 0.9 : 0.6);
        }
        break;
      case 'ultimate': ult = { id: e.id, from: null, to: null, cuts: [], middle: e.toX, next: e.toX }; break;
      case 'ulthit': ultHits(e); break;
      case 'ultend': ult = null; break;
      case 'cost': text(`cost ${e.hero}`, e.x, GROUND - 74, `-${e.amount} HP`, '#ff7a6b', 15); break;
      case 'stand':
        text(`stand ${e.hero}`, e.x, GROUND - 96, 'Not yet!', '#ff8a5c', 21, 1.2);
        add({ kind: 'stand', x: e.x, up: 30, life: 0.6 });
        if (!lessMotion.matches) shake = Math.max(shake, 0.7);
        break;
      case 'raidstart': say('The Drowned Bell', `Level ${e.level}`, 2.6); break;
      case 'ring':
        add({ kind: 'toll', x: e.x, up: 70, life: 0.9 });
        text(`ring ${e.monster}`, e.x + 118, GROUND - 120, 'DONG!', '#a8fff5', 30, 1.1);
        if (!lessMotion.matches) shake = Math.max(shake, 1);
        break;
      case 'ringstop':
        add({ kind: 'crack', x: e.x, up: 70, life: 0.5 });
        text(`ring ${e.monster}`, e.x + 118, GROUND - 120, 'Stopped!', '#ffe08a', 24, 1.1);
        break;
      case 'shell': text(`shell ${e.monster}`, e.x + 118, GROUND - 88, 'Shell!', STEEL, 20, 1); break;
      case 'shellbreak':
        add({ kind: 'crack', x: e.x, up: 70, life: 0.7 });
        text(`shell ${e.monster}`, e.x + 118, GROUND - 88, 'Broken open!', '#ffd27a', 25, 1.3);
        if (!lessMotion.matches) shake = Math.max(shake, 0.8);
        break;
      case 'dodge': moving(e.hero).slip = 1; text(`dodge ${e.hero}`, e.x, GROUND - 84, 'Dodge!', '#e9f7c4', 16, 0.7); break;
      case 'leap': Object.assign(moving(`helper ${e.helper}`), { leap: 1, from: e.x - e.toX }); break;
      case 'snap':
        add({ kind: 'snap', x: e.x, up: 0, radius: e.radius, life: 0.7 });
        if (!lessMotion.matches) shake = Math.max(shake, 0.4);
        break;
      case 'scent': add({ kind: 'scent', x: e.x, up: heartOf(monster), life: 0.4 }); break;
      case 'shockwave':
        add({ kind: 'shockwave', x: e.x, radius: e.radius, part: e.part, life: 0.75 });
        if (!lessMotion.matches) shake = Math.max(shake, 0.4 + e.part * 0.4);
        break;
      case 'shieldburst': add({ kind: 'shieldburst', x: e.x, radius: e.radius, life: 0.55 }); break;
      case 'toadburst': add({ kind: 'toadburst', x: e.x, radius: e.radius, life: 0.7 }); break;
      case 'markjump':
      case 'hexjump': add({ kind: e.type, x: e.from, to: e.to - e.from, life: 0.75 }); break;
      case 'pull':
        if (monster) Object.assign(moving(e.monster), { shove: 1, by: e.x - e.toX });
        add({ kind: 'pull', x: e.x, to: e.toX - e.x, life: 0.45 });
        break;
      case 'twin':
        Object.assign(moving('twin'), { dash: 1, at: e.radius ? e.x : e.toX, dir: Math.sign(e.toX - e.x) || 1 });
        add({ kind: 'twin', x: e.radius ? e.x : e.toX, dir: Math.sign(e.toX - e.x) || 1, radius: e.radius, solid: e.solid || e.trade, life: 0.35 });
        break;
      case 'push': if (monster) Object.assign(moving(e.monster), { shove: 1, by: e.x - e.toX }); break;
      case 'call': add({ kind: 'sprout', cold: e.kind === 'badger', x: e.x, up: 18, size: e.kind === 'croaker' ? 2 : 1, life: 0.5 }); break;
      case 'helperattack': moving(`helper ${e.helper}`).swing = 1; break;
      case 'helperhurt': moving(`helper ${e.helper}`).flash = 1; break;
      case 'helpergone': delete motion[`helper ${e.helper}`]; add({ kind: 'gone', x: e.x, helper: e.kind, life: 0.5 }); break;
      case 'poisontick': text(`poison ${e.monster}`, e.x - 12, GROUND - (monster ? MONSTERS[monster.kind].size : 50) - 24 - ROW, e.amount, VENOM, 16, 0.8); break;
      case 'spread': add({ kind: 'spread', x: e.x, up: 26, to: e.to - e.x, life: 0.55 }); break;
      case 'boil':
        text(`boil ${e.monster}`, e.x, GROUND - Math.max(monster ? MONSTERS[monster.kind].size + 38 : 0, 90), e.amount, VENOM, 23, 1);
        moving(e.monster).flash = 1;
        break;
      case 'block': add({ kind: 'block', hero: e.hero, x: e.x, life: 0.4 }); break;
      case 'chill': add({ kind: 'ring', x: e.x, radius: 34, color: '120,205,255', life: 0.5 }); break; // a Frost line
      case 'again': text(`again ${e.hero}`, e.x, GROUND - 96, 'Echo!', '#ffd86a', 17, 0.9); break; // an Echo line
      case 'crack': add({ kind: 'crack', x: e.x, up: heartOf(monster), size: monster?.boss ? 1.6 : 1, life: 0.6 }); break;
      case 'mark': add({ kind: 'mark', x: e.x, up: heartOf(monster), life: 0.6 }); break;
      case 'shatter': add({ kind: 'shatter', x: e.x, up: heartOf(monster), radius: e.radius, life: 0.7 }); break;
      case 'bodyguard': if (!effects.some((one) => one.kind === 'bodyguard' && one.age < 0.3)) add({ kind: 'bodyguard', x: e.toX, from: e.x - e.toX, life: 0.5 }); break;
      case 'careful':
        add({ kind: 'careful', x: e.at, dir: Math.sign(e.toX - e.at) || 1, back: Math.abs(e.at - e.x) * 0.6, far: Math.min(300, Math.abs(e.toX - e.at)), life: 0.55 });
        if (!lessMotion.matches) shake = Math.max(shake, 0.35);
        break;
      case 'morecuts': text(`cuts ${e.monster}`, e.x, GROUND - Math.max(monster ? MONSTERS[monster.kind].size + 64 : 0, 126), `+${e.more} ${e.more > 1 ? 'cuts' : 'cut'}!`, '#ff9ade', 19, 0.9); break;
      case 'spree':
        add({ kind: 'spree', x: e.x, n: e.n, life: 0.8 });
        text(`spree ${e.hero}`, e.x, GROUND - 104, 'Again!', '#d9b0ff', 21, 0.9);
        break;
      case 'badluck':
        add({ kind: 'badluck', x: e.x, to: e.to - e.x, life: 0.75 });
        text(`luck ${e.monster}`, e.x, GROUND - Math.max(monster ? MONSTERS[monster.kind].size + 30 : 0, 90), 'Missed!', '#c9f28a', 17, 0.8);
        break;
      case 'deepen':
        add({ kind: 'deepen', x: e.x, life: 0.6 });
        text(`deep ${e.monster}`, e.x, GROUND - Math.max(monster ? MONSTERS[monster.kind].size + 58 : 0, 116), 'Deeper!', BLOOD, 18, 0.9);
        break;
      case 'prey': text(`prey ${e.monster}`, e.x, GROUND - Math.max(monster ? MONSTERS[monster.kind].size + 58 : 0, 116), 'Easy prey!', SCENT, 17, 0.8); break;
      case 'lastnote':
        add({ kind: 'lastnote', x: e.x, reach: e.reach, choir: e.choir, life: 0.95 });
        if (!lessMotion.matches) shake = Math.max(shake, 0.5);
        break;
      case 'harvest': add({ kind: 'harvest', x: e.x, up: monster ? heartOf(monster) : 26, radius: e.radius, life: 0.7 }); break;
      case 'helperheal': if (e.amount) text(`heal ${e.helper}`, e.x, GROUND - 58, `+${e.amount}`, '#9bea94', 13); break;
      case 'heal': if (e.amount) text(`heal ${e.hero}`, e.x, GROUND - 78, `+${e.amount}`, '#9bea94', 15); break;
      case 'defeat': delete motion[e.monster]; add({ kind: 'puff', lay: lying.delete(e.monster), size: MONSTERS[e.kind].size, x: e.x, monster: e.kind, dir: e.dir, life: 0.6 }); break;
      case 'chesthit': moving('chest').flash = 1; break;
      case 'melt': text(`melt ${e.item.type}`, e.x, GROUND - 60, `+${e.dust} dust`, '#9fe8ff', 13, 0.8); break;
      case 'chestopen':
        delete motion.chest;
        add({ kind: 'chest', x: e.x, life: 1.1 });
        // Once for the whole squad. Several of them would run into each other on a phone.
        text('chest', (game.heroes[1].x + game.heroes[2].x) / 2, GROUND - 98, `+${e.exp.toLocaleString('en')} EXP each`, '#ffd98a', 16, 1.6);
        break;
      case 'chestaway': delete motion.chest; add({ kind: 'ring', x: e.x, radius: 40, color: '242,184,75', life: 0.7 }); break;
      case 'levelup': text(`level ${e.hero}`, e.x, GROUND - 112, 'Level up!', '#f2b84b', 17, 1.5); break;
      case 'revive': add({ kind: 'ring', x: e.x + 30, radius: 50, color: '242,184,75', life: 0.7 }); break;
      case 'boss': say('Boss!', MONSTERS[e.kind].name); break;
      case 'slam':
        add({ kind: 'ring', x: e.x, radius: 230, color: '255,170,90', life: 0.7 });
        add({ kind: 'ring', x: e.x, radius: 130, color: '255,226,160', life: 0.5 });
        if (!lessMotion.matches) shake = 1;
        break;
      case 'stagger':
        add({ kind: 'ring', x: e.x, radius: 190, color: '255,236,170', life: 0.7 });
        add({ kind: 'ring', x: e.x, radius: 95, color: '255,255,255', life: 0.45 });
        if (!lessMotion.matches) shake = 1;
        break;
      case 'slamstop': text(`trick ${e.monster}`, e.x, GROUND - 150, 'Stopped!', '#9bea94', 20, 1.1); break;
      case 'calls': text(`trick ${e.monster}`, e.x, GROUND - 150, 'Help me!', '#ffd98a', 19, 1.1); break;
      case 'rage': text(`trick ${e.monster}`, e.x, GROUND - 150, 'Furious!', '#ff7a5a', 21, 1.2); add({ kind: 'ring', x: e.x, radius: 110, color: '255,80,60', life: 0.6 }); break;
      case 'mend': if (e.amount) text(`mend ${e.monster}`, e.x + 30, GROUND - MONSTERS[game.monsters.find((m) => m.id === e.monster)?.kind ?? 'oldStump'].size - 40, `+${e.amount.toLocaleString('en')}`, '#9bea94', 17, 0.9); break;
      case 'hide': text(`trick ${e.monster}`, e.x, GROUND - 150, 'Hiding!', STEEL, 19, 1.1); break;
      case 'hideout': if (e.broken) text(`trick ${e.monster}`, e.x, GROUND - 150, 'Out you come!', '#9bea94', 19, 1.1); break;
      case 'cooled': text(`trick ${e.monster}`, e.x, GROUND - 165, 'Cooled down!', ICE, 20, 1.1); break;
      case 'stageclear': tidy(game); say(`Stage ${stageName(e.stage)} clear!`, game.stage === e.stage ? 'Once more' : `On to stage ${stageName(game.stage)}`); break;
      case 'enter': tidy(game); say(`Stage ${stageName(e.stage)}`, areaName(e.stage)); break;
      case 'wipe': say('The lanterns went out...', 'Trying again', 2); break;
      case 'restart': tidy(game); ult = null; effects = []; texts = []; shake = 0; motion = {}; fade = 1; break;
    }
  }

  // ---------- ultimates: the drawings are in hand/ultimates.js ----------
  function ultHits({ id, x, toX, n, last, radius }) {
    const { life, shake: jolt, color } = ULTS[id];
    if (ult) { ult.cuts[n] = toX; Object.assign(ult, { from: x, to: toX }); }
    const stays = id === 'thousandShadows' && !last; // these cuts wait for the end
    add({ kind: 'ulthit', id, x: toX, from: x, n, last, radius, side: Math.sign(toX - x) || 1, life: stays ? ULTIMATES[id].last.at - ULTIMATES[id].first - n * ULTIMATES[id].every : last ? Math.max(life, 0.9) : life });
    if (lessMotion.matches) return;
    shake = Math.max(shake, last || jolt < 1 ? jolt : 0.25);
    if (last && jolt === 1) flashing = { color, left: ULT_FLASH };
  }

  // Everything a drawing needs to know: the state from the rules, and where the next blow will most likely land.
  function runOf(game) {
    if (!game.ulting) return null;
    const { id, hero: cls, hits } = game.ulting;
    if (ult?.id !== id) ult = { id, from: null, to: null, cuts: [], middle: game.ulting.toX, next: game.ulting.toX }; // it began while another page was open
    const hero = game.heroes.find((h) => h.cls === cls);
    const near = game.monsters.filter((m) => m.hp > 0 && Math.abs(m.x - hero.x) <= ULTIMATE.reach).sort((a, b) => Math.abs(a.x - hero.x) - Math.abs(b.x - hero.x));
    if (near.length) {
      ult.middle = (near.find((m) => m.boss) ?? near[0]).x;
      ult.next = near.reduce((a, b) => ((hits[b.id] ?? 0) < (hits[a.id] ?? 0) ? b : a)).x;
    }
    return { ...game.ulting, ...ult, left: game.camera, wide: width, who: hero };
  }

  function drawUlt(run, part) {
    if (!run || lessMotion.matches || !ULTS[run.id][part]) return;
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    ULTS[run.id][part](ctx, run, run.who);
    ctx.restore();
  }

  // The world gets dark in the colour of the ultimate, and light again after it.
  function nightFalls(run, dt) {
    if (run) dark = { night: ULTS[run.id].night, far: Math.min(1, (dark?.far ?? 0) + dt * 6) };
    else if (dark && (dark.far -= dt * 3) <= 0) dark = null;
    if (!dark) return;
    ctx.fillStyle = `rgba(${dark.night[0]},${dark.night[1] * dark.far})`;
    ctx.fillRect(0, 0, width, HEIGHT);
  }

  function sayUltimate({ id, at: since }) {
    if (since > ULT_NAME || banner) return;
    const calm = lessMotion.matches;
    ctx.save();
    ctx.globalAlpha = Math.min(1, since * 9, (ULT_NAME - since) * 4);
    ctx.translate(width / 2, 40);
    if (!calm) ctx.scale(1 + 0.5 * Math.max(0, 1 - since / 0.14), 1 + 0.5 * Math.max(0, 1 - since / 0.14));
    label(ULTIMATES[id].name, 0, 0, 31, '#fff3d6');
    ctx.restore();
  }

  let impacts = 0; // gives two arrows in a row a different height
  function skillEffect(skill, part, d) {
    if (partOf(skill, part) || partOf(skill, `${part}Under`)) add({ kind: 'skill', skill, part, tune: music.chant?.id, life: visualOf(skill).life, ...d });
  }
  function drawSkills(under) {
    for (const e of effects) {
      if (e.kind !== 'skill' || e.age < 0) continue;
      ctx.save();
      ctx.translate(e.x + ((e.toX ?? e.x) - e.x) * (lessMotion.matches ? 1 : Math.min(1, (e.age / e.life) * 2.5)), -(e.lift ?? 0));
      drawPart(ctx, e.skill, under ? `${e.part}Under` : e.part, { ...e, t: e.age / e.life, time }, lessMotion.matches);
      ctx.restore();
    }
  }

  // New gear is a moment of its own: after the news about the stage, everybody changes at once.
  function dress(game, dt) {
    const now = lookAt(game.cleared);
    if (look === null) look = now.id;
    if (look === now.id) return void (dressIn = 0);
    dressIn ||= 2.6;
    dressIn -= dt;
    if (dressIn > 0) return;
    dressIn = 0;
    look = now.id;
    if (!now.news) return;
    say(now.news, 'Look at your heroes!', 3);
    for (const { x } of game.heroes) {
      add({ kind: 'ring', x, radius: 58, color: '255,226,140', life: 0.9 });
      add({ kind: 'ring', x, radius: 34, color: '255,255,255', life: 0.6 });
    }
  }

  function draw(game, events, dt) {
    time += dt;
    music = { chant: game.chant ?? null, verse: game.verse ?? 0 };
    wings = Math.max(0, Math.min(1, wings + (music.verse > 0 ? dt * 3 : -dt * 3)));
    for (const e of events) onEvent(game, e);
    // Several can join at once, from an old save. They share the words, and more than two names go in the small line, or they would not fit a phone.
    const joined = events.filter((e) => e.type === 'join').map((e) => CLASSES[e.hero].name);
    if (joined.length > 2) say(`${joined.length} new heroes join!`, listed(joined), 4);
    else if (joined.length) say(joined.length > 1 ? `${joined.join(' and ')} join!` : `The ${joined[0]} joins!`, 'Waiting on the bench', 2.6);
    for (const key in motion) {
      motion[key].swing = Math.max(0, motion[key].swing - dt / swingTime(key));
      motion[key].flash = Math.max(0, motion[key].flash - dt / FLASH_TIME);
      motion[key].slip = Math.max(0, (motion[key].slip ?? 0) - dt / SLIP_TIME);
      if (motion[key].trade) motion[key].trade = Math.max(0, motion[key].trade - dt / TRADE_TIME);
      if (motion[key].flight) motion[key].flight = Math.max(0, motion[key].flight - dt / FLIGHT_TIME);
      if (motion[key].leap) motion[key].leap = Math.max(0, motion[key].leap - dt / LEAP_TIME);
      if (motion[key].dash) motion[key].dash = Math.max(0, motion[key].dash - dt / TWIN_TIME);
      if (motion[key].rung) motion[key].rung = Math.max(0, motion[key].rung - dt / RING_TIME);
      if (motion[key].dart) motion[key].dart = Math.max(0, motion[key].dart - dt / DART_TIME);
      if (motion[key].shove) motion[key].shove = Math.max(0, motion[key].shove - dt / SHOVE_TIME);
      motion[key].cast = Math.max(0, motion[key].cast - dt / CAST_TIME);
    }
    for (const e of effects) e.age += dt;
    effects = effects.filter((e) => e.age < e.life);
    for (const t of texts) t.age += dt;
    texts = texts.filter((t) => t.age < t.life);
    shake = Math.max(0, shake - dt / SHAKE_TIME);
    fade = Math.max(0, fade - dt * 1.8);
    if (banner && (banner.age += dt) > banner.life) banner = null;
    dress(game, dt);
    for (const hero of game.heroes) { // the storm of the berserker turns where it hits, for as long as it turns
      const its = moving(hero.cls), goal = hero.storm && !hero.fallen ? missing(hero, hero.storm.x) : 0;
      its.stay = goal + ((its.stay ?? 0) - goal) * Math.exp(-dt * 16);
      if (!goal && Math.abs(its.stay) < 0.5) its.stay = 0;
    }
    const archer = game.heroes.find((h) => h.cls === 'archer');
    eyed = archer && !archer.fallen ? archer.eye : null;
    const run = runOf(game);
    if (flashing && (flashing.left -= dt) <= 0) flashing = null;

    const scale = canvas.width / width;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const [behind, before] = game.raid ? HALL : SCENES[(areaOf(game.stage) - 1) % SCENES.length];
    behind(ctx, width, HEIGHT, GROUND, game.camera, time, lessMotion.matches);
    nightFalls(run, dt);

    ctx.save();
    const jolt = shake * shake * SHAKE_SIZE;
    ctx.translate(-game.camera + Math.sin(time * 71) * jolt, GROUND + 8 + Math.sin(time * 83) * jolt);
    drawUlt(run, 'sky');
    drawSkills(true);
    for (const e of effects) if (e.kind === 'puff') drawPuff(e);
    // Behind the squad, so it never covers anybody.
    for (const e of effects) if (e.kind === 'chest') drawBroken(e);
    if (game.chest.here) drawStandingChest(game.chest.here);
    for (const field of game.fields ?? []) if (field.kind !== 'bell') drawField(field, true);
    for (const trap of game.traps ?? []) if (trap.kind !== 'bell') drawTrap(trap);
    // Furthest away first. A boss stands behind its helpers.
    const crowd = [...game.monsters].sort((a, b) => lane(a) - lane(b));
    for (const monster of crowd) drawOneMonster(monster);
    for (const e of effects) if (e.kind === 'gone') drawGone(e);
    for (const field of game.fields ?? []) if (field.kind !== 'bell') drawField(field, false);
    for (const one of [...(game.fields ?? []), ...(game.traps ?? [])]) if (one.kind === 'bell') drawBell(one, game.monsters);
    // The giant stands behind the squad, the small ones before it. So everybody can be seen.
    const helpers = game.helpers ?? [];
    for (const helper of helpers) if (helper.kind === 'croaker') drawOneHelper(helper);
    // Behind all heroes, so it covers nobody's face.
    for (const hero of game.heroes) if (!hero.fallen && hasPassive(hero, 'shadowTwin')) drawShadowTwin(hero);
    // Last place first, so 1st place is drawn in front.
    // Whoever does the ultimate comes last, in front of everybody. Burr is part of the one of the hunter.
    const busy = run && !lessMotion.matches ? run.who : null;
    if (game.light) for (const { x, fallen } of game.heroes) if (!fallen) shineOn(x, game.light);
    drawWings(game, run, busy);
    for (const hero of [...game.heroes].reverse()) if (!hero.fallen && hero !== busy) drawOneHero(hero);
    for (const helper of helpers) if (helper.kind !== 'croaker' && !(busy && ULTIMATES[run.id].rides && helper.kind === 'badger')) drawOneHelper(onTop(game, helper));
    if (busy) drawBusy(run);
    drawChant(game);
    for (const e of effects) if (e.kind === 'block') drawBlock(e, game.heroes.find((h) => h.cls === e.hero));
    for (const shot of game.shots) {
      if (!(shot.wait > 0)) drawOneShot(shot, game.monsters.find((m) => m.id === shot.targetId));
      else if (shot.had && !lessMotion.matches) drawReturn(shot);
    }
    drawSkills(false);
    drawUlt(run, 'over');
    for (const e of effects) if (HITS[e.kind]) HITS[e.kind](e, e.age / e.life);
    // Everything the player has to read comes last, so no effect can hide it. Skill names stay behind the HP bars.
    const isName = (t) => t.key.startsWith('name');
    ctx.translate(0, -GROUND - 8);
    for (const t of texts) if (isName(t)) drawText(t, game.camera);
    ctx.translate(0, GROUND + 8);
    for (const monster of crowd) drawMonsterBar(monster);
    drawAllAilments(crowd, dt);
    for (const helper of helpers) hpBar(helper.x, 19, HELPERS[helper.kind].bar, helper.hp / helper.maxHp, helper.kind === 'badger' ? COLD : VENOM);
    for (const hero of game.heroes) if (!hero.fallen) drawHeroBar(hero);
    for (const hero of game.heroes) if (hero.fallen) drawDown(hero, game.wipeIn > 0 ? (game.raid ? RAID_CHOICE : WIPE_PAUSE) - game.wipeIn : 0, !(game.raid && game.wipeIn > 0));
    ctx.translate(0, -GROUND - 8);
    for (const e of effects) if (e.kind === 'ring') drawRing(e);
    for (const t of texts) if (!isName(t)) drawText(t, game.camera);
    ctx.translate(0, GROUND + 8);
    for (const monster of crowd) { // the things to act on, so no number covers them
      if (monster.stagger?.downFor > 0) sayStaggered(monster);
      else if (monster.ringing || monster.slamming) windUp(monster);
    }
    ctx.restore();

    before(ctx, width, HEIGHT, game.camera, time, lessMotion.matches);
    if (game.wipeIn > 0) shade(0.45);
    if (fade > 0) shade(fade);
    if (flashing) {
      ctx.globalAlpha = (flashing.left / ULT_FLASH) * 0.45;
      ctx.fillStyle = flashing.color;
      ctx.fillRect(0, 0, width, HEIGHT);
      ctx.globalAlpha = 1;
    }
    if (run) sayUltimate(run);
    if (banner) drawBanner();
  }

  const shade = (alpha) => {
    ctx.fillStyle = `rgba(18,27,37,${alpha})`;
    ctx.fillRect(0, 0, width, HEIGHT);
  };

  function shadow(size) {
    ctx.fillStyle = 'rgba(15,22,30,.35)';
    ctx.beginPath(); ctx.ellipse(0, 1, size, size * 0.22, 0, 0, 7); ctx.fill();
  }

  function hpBar(x, y, w, part, color) {
    ctx.fillStyle = '#16202b';
    ctx.beginPath(); ctx.roundRect(x - w / 2 - 1.5, y - 1.5, w + 3, 8, 4); ctx.fill();
    if (part <= 0) return;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y, Math.max(3, w * Math.min(1, part)), 5, 2.5); ctx.fill();
    if (w * part < 6) return;
    ctx.fillStyle = 'rgba(255,255,255,.45)'; // light on its upper edge
    ctx.beginPath(); ctx.roundRect(x - w / 2 + 1.5, y + 0.8, w * Math.min(1, part) - 3, 1.4, 0.7); ctx.fill();
  }

  // Only for a hero in danger: below half. The display under the fight always shows the HP of everybody.
  function drawHeroBar(hero) {
    const part = hero.hp / maxHp(hero);
    if (part >= 0.5) return;
    const { anger } = rageOf(hero);
    if (anger > 0.05) { // a light around the bar. The bar itself stays as it is
      glow(ctx, hero.x, 11.5, 34, anger * 0.8, RAGE);
      ctx.strokeStyle = `rgba(${RAGE},${anger})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(hero.x - 24, 6, 48, 11, 5.5); ctx.stroke();
    }
    hpBar(hero.x, 9, 42, part, part < 0.3 ? '#e4634f' : '#7fd67a');
    if (!hero.shield) return;
    // From the right, over the green.
    const w = Math.max(3, 42 * Math.min(1, hero.shield.amount / maxHp(hero)));
    ctx.fillStyle = `rgb(${LIGHT})`;
    ctx.beginPath(); ctx.roundRect(hero.x + 21 - w, 9, w, 5, 2.5); ctx.fill();
  }

  function drawMonsterBar(monster) {
    const y = lane(monster) - MONSTERS[monster.kind].size - 14;
    hpBar(monster.x, y, monster.boss ? 120 : 28, monster.hp / monster.maxHp, '#e4634f');
    if (monster.stagger) staggerBar(monster.x, y + 7.5, monster.stagger);
    if (monster.level) label(`Lv ${monster.level}`, monster.x - 80, y + 3, 13, '#ffd9a0');
  }

  // Fills with every hit. Full: the boss is down, and the bar runs out until it gets up again.
  function staggerBar(x, y, { fill, downFor, downAll }) {
    const down = downFor > 0;
    const part = Math.min(1, down ? downFor / downAll : fill);
    ctx.fillStyle = '#16202b';
    ctx.beginPath(); ctx.roundRect(x - 48, y - 1.5, 96, 6, 3); ctx.fill();
    if (part <= 0) return;
    if (down || (part > 0.8 && (lessMotion.matches || Math.sin(time * 12) > 0))) glow(ctx, x, y + 1.5, 60, 0.35, '255,236,170');
    ctx.fillStyle = down ? '#ffb04a' : '#fff3c4';
    ctx.beginPath(); ctx.roundRect(x - 46.5, y, 93 * part, 3, 1.5); ctx.fill();
  }

  // The best moment to hit. Only at first, so the big numbers have their place after that.
  function sayStaggered(monster) {
    const { downFor, downAll } = monster.stagger;
    const left = 1.6 - (downAll - downFor);
    if (left <= 0) return;
    const y = lane(monster) - MONSTERS[monster.kind].size - 42;
    ctx.save();
    ctx.globalAlpha = Math.min(1, left * 4);
    ctx.fillStyle = 'rgba(13,24,38,.86)';
    ctx.beginPath(); ctx.roundRect(monster.x - 72, y - 15, 144, 30, 9); ctx.fill();
    ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2; ctx.stroke();
    label('Staggered!', monster.x, y + 1, 23, '#ffe08a');
    ctx.restore();
  }

  // The bell rings, or a boss hits everybody, when this is full. A daze or ice stops it.
  function windUp(monster) {
    const { x } = monster;
    const { left, all } = monster.ringing ?? monster.slamming;
    const y = lane(monster) - MONSTERS[monster.kind].size - 48;
    ctx.fillStyle = 'rgba(13,24,38,.82)';
    ctx.beginPath(); ctx.roundRect(x - 78, y - 23, 156, 35, 8); ctx.fill();
    hpBar(x, y, 104, 1 - left / all, monster.ringing ? '#6ff0e6' : '#ffb04a');
    label(monster.ringing ? 'It is about to ring!' : 'A big hit is coming!', x, y - 12, 14, monster.ringing ? '#c9fff8' : '#ffe6b8');
  }

  // Every row of effects gets a place of its own: not on another row, and not on the HP bar of a neighbour. The first monster keeps its place.
  // It stays where it is while that is free, and glides, so the rows do not hop when monsters walk.
  function drawAllAilments(crowd, dt) {
    const barOf = (m) => lane(m) - MONSTERS[m.kind].size - 14;
    const taken = crowd.map((m) => ({ of: m, x: m.x, half: (m.boss ? 60 : 14) + 2, top: barOf(m) - 2, bottom: barOf(m) + 7 }));
    for (const monster of crowd.filter(suffers).sort((a, b) => a.id - b.id)) {
      const half = widthOf(monster) / 2;
      const home = barOf(monster) - 11;
      const free = (up) => !taken.some((t) => t.of !== monster && Math.abs(t.x - monster.x) < t.half + half && home - up - 8 < t.bottom && home - up + 8 > t.top);
      const row = (moving(monster.id).row ??= { up: 0, now: 0, free: 0 });
      row.free = row.up && free(0) ? row.free + dt : 0; // back down only when there has been room for a while
      if (row.free > 0.6) row.up = 0;
      if (!free(row.up)) { row.up = 0; while (row.up < 80 && !free(row.up)) row.up += 5; }
      row.now += (row.up - row.now) * Math.min(1, dt * 12);
      const y = home - row.up;
      taken.push({ of: null, x: monster.x, half, top: y - 8, bottom: y + 8 });
      drawAilments(monster, home - row.now);
    }
  }

  // A glow in the colour of the skill. The pose itself belongs to drawHero. With less motion only this glow is shown.
  function castGlow({ cast, skill }) {
    if (!cast) return;
    const { color } = visualOf(skill);
    glow(ctx, 10, -32, 46, 0.55 * cast, color);
    ctx.strokeStyle = `rgba(${color},${cast})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 2, 34 - cast * 10, 8 - cast * 2, 0, 0, 7); ctx.stroke();
  }

  // The shadow of the rogue stays close behind its owner and copies every cut a moment later. In the smoke it is solid and leaps at the monster itself.
  function drawShadowTwin(hero) {
    const { dash = 0, at: place = 0, dir = 1 } = moving('twin');
    const solid = hero.twinFor > 0;
    const calm = lessMotion.matches;
    const jumps = solid && dash > 0 && !calm;
    ctx.save();
    ctx.globalAlpha = solid ? 0.95 : dash > 0 ? 0.85 : 0.7;
    ctx.translate(jumps ? place - dir * 30 : hero.x - hero.dir * 15, jumps ? 0 : -13);
    if (solid) glow(ctx, 0, -28, 48, 0.55, '154,98,244');
    ctx.scale((jumps ? dir : hero.dir) * 1.13, 1.13);
    drawTwin(ctx, hero.cls, { time: calm ? 0 : time - 0.12 + hero.cls.length, walking: hero.moving && !jumps, swing: calm ? 0 : dash, hits: moving(hero.cls).hits, look });
    ctx.restore();
  }

  function shineOn(x, { left, all }) {
    ctx.save();
    ctx.translate(x, 0);
    drawKindLight(ctx, left / all, lessMotion.matches ? 0.4 : time);
    ctx.restore();
  }

  // The hero of the ultimate, wherever that is now. The shadow stays on the road.
  function drawBusy(run) {
    const hero = run.who;
    for (const { x, y, dir, alpha } of echoes(run).reverse()) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y); ctx.scale(dir * 1.1, 1.1);
      drawTwin(ctx, hero.cls, { swing: 0.7, look });
      ctx.restore();
    }
    const place = ULTS[run.id].place(run, hero.x);
    drawUlt(run, 'mount');
    if (!place.hidden) drawOneHero({ ...hero, x: place.x, dir: place.dir ?? hero.dir }, place);
  }

  // place: from an ultimate, see drawBusy.
  function drawOneHero(hero, place = null) {
    const pose = moving(hero.cls);
    const { flash } = pose;
    const swing = place?.swing ?? (place?.cast ? 0 : pose.swing);
    const cast = place?.cast ?? (place?.swing ? 0 : pose.cast);
    ctx.save();
    const { leap = 0, from = 0, trade = 0, to = 0, flight = 0, dart = 0, by = 0, stay = 0 } = lessMotion.matches ? {} : place ? { ...pose, dart: 0, stay: 0 } : pose;
    const out = Math.min(1, (1 - dart) / 0.18, dart / 0.4); // there in a flash, back a little slower
    const away = flight ? Math.min(1, (1 - flight) / 0.4, flight / 0.35) : trade > 0.35 ? 1 : trade / 0.35; // at once on the far side, and back in a dash
    ctx.translate(hero.x + from * leap + to * away + by * out + stay, 0);
    glow(ctx, 0, -28, 62, 0.22);
    drawRage(rageOf(hero).anger);
    if (music.chant) round(() => paintTune(ctx, music.chant.id, lessMotion.matches ? 0 : time, music.chant.full > 0));
    if (hero.standFor > 0) drawStand();
    if (hero.oathFor > 0) round(() => paintOath(ctx, lessMotion.matches ? 0 : time, hero.oathFor));
    if (hero.counterFor > 0) round(() => paintCounter(ctx, lessMotion.matches ? 0 : time, hero.counterFor / (hero.counterAll || 3)));
    if (hero.flow?.steps) round(() => paintFlow(ctx, hero.flow.steps, lessMotion.matches ? 0.6 : time));
    if (hero.store) drawStore(ctx, hero.store.part, lessMotion.matches ? 0 : time);
    shadow(20);
    ctx.save();
    if (place) ctx.translate(0, place.y);
    if (leap) ctx.translate(0, -Math.sin(leap * Math.PI) * 62);
    if (flight) ctx.translate(0, -Math.sin(away * Math.PI * 0.5) * 12);
    if (dart) ctx.translate(0, -out * 24);
    ctx.scale(trade > 0.35 ? -hero.dir : hero.dir, 1); // looks back at whom she cut
    if (place) { ctx.rotate(place.turn ?? 0); ctx.scale(place.size ?? 1, place.size ?? 1); }
    if (hero.storm && !lessMotion.matches && Math.sin(time * 20) < 0) ctx.scale(-1, 1); // goes on spinning
    const slip = lessMotion.matches ? 0 : Math.sin((pose.slip ?? 0) * Math.PI);
    if (slip) { // a pale shape stays where the hit went
      ctx.save();
      ctx.globalAlpha = 0.3;
      drawHero(ctx, hero.cls, { time: STILL, walking: false, swing: 0, cast: 0, flash: 0.5, look });
      ctx.restore();
      ctx.translate(-16 * slip, -4 * slip);
      ctx.rotate(-0.16 * slip);
    }
    if (!place) castGlow(pose);
    drawHero(ctx, hero.cls, { time: time + hero.cls.length, walking: hero.moving, swing, cast: lessMotion.matches ? 0 : hero.storm ? 0.4 : cast, flash: flash * 0.6, look, lit: litOf(hero), calm: lessMotion.matches, skill: place ? '' : pose.skill, hits: pose.hits, move: place?.move ?? (flight ? 'fly' : hero.counterFor > 0 && !(swing > 0 || cast > 0) ? 'shield' : undefined) });
    if (hero.ambush) drawAmbush(ctx, lessMotion.matches ? 0 : time);
    ctx.restore();
    if (hero.guardFor > 0) drawPart(ctx, hero.guardBy, 'aura', { t: 0, time: lessMotion.matches ? 0 : time });
    if (hero.shield) drawLight(hero.shield);
    ctx.restore();
  }

  // Which chant goes on, and the beats, small and over the Chanter. Behind numbers and HP bars.
  function drawChant(game) {
    const singer = game.chant && game.heroes.find((h) => h.cls === 'chanter' && !h.fallen);
    if (!singer) return;
    const calm = lessMotion.matches;
    round(() => { ctx.translate(singer.x, -108 + (calm ? 0 : Math.sin(time * 2.4) * 2)); paintChant(ctx, game.chant, calm ? 0 : time); if (game.voice > 0) paintVoice(ctx, calm ? 0 : time, game.voice); });
  }
  // Behind the whole squad, so nobody is hidden for as long as the verse lasts.
  function drawWings(game, run, busy) {
    const singer = wings && game.heroes.find((h) => h.cls === 'chanter' && !h.fallen);
    if (!singer) return;
    const { x, y } = busy === singer ? ULTS[run.id].place(run, singer.x) : { x: singer.x, y: 0 };
    round(() => { ctx.translate(x, y); paintVerse(ctx, lessMotion.matches ? 0 : time, wings); });
  }
  // Bell of Echoes hangs over its monster, higher than the HP bar, and goes along with it.
  const bellAt = (monster) => Math.min(188, (monster ? MONSTERS[monster.kind].size : 44) + 62);
  function drawBell({ x, target, targetId, left = 1, all = left + 1 }, monsters) {
    const hung = monsters.find((m) => m.id === (target ?? targetId)), calm = lessMotion.matches;
    round(() => {
      ctx.translate(hung?.x ?? x, (hung ? lane(hung) : 0) - bellAt(hung));
      paintBell(ctx, calm ? 0 : time, Math.max(0, Math.min(1, (all - left) / 0.25, left / 0.3)), calm ? 0 : moving('bell').rung ?? 0);
    });
  }

  // What a skill leaves on the ground, or over the road. under: behind the monsters.
  function drawField({ skill, x, radius, left, all }, under) {
    const calm = lessMotion.matches;
    const d = { radius, time: calm ? 1 : time, grown: Math.max(0, Math.min(1, (all - left) / 0.3, left / 0.4)), calm };
    ctx.save(); ctx.translate(x, 0); ctx.lineCap = ctx.lineJoin = 'round';
    if (FIELDS[skill]) FIELDS[skill](ctx, d, under);
    else if (!under) hangLantern(ctx, d);
    ctx.restore();
  }
  const round = (paint) => { ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; paint(); ctx.restore(); };

  function drawOneHelper(helper) {
    const { swing, flash, leap = 0, from = 0 } = moving(`helper ${helper.id}`);
    const calm = lessMotion.matches;
    ctx.save();
    ctx.translate(helper.x + (calm ? 0 : from * leap), helper.kind === 'croaker' ? 0 : 5); // the small ones a little nearer than the heroes
    shadow(HELPERS[helper.kind].shadow);
    if (helper.up) ctx.translate(0, -helper.up); // on top of the monster he holds down
    if (helper.luresFor > 0) { // everybody goes for Burr now
      const beat = calm ? 0 : Math.sin(time * 9) * 0.15;
      glow(ctx, 0, -14, 52, 0.55 + beat, '255,150,80');
      ctx.strokeStyle = `rgba(255,190,122,${0.8 + beat})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 2, 36, 8, 0, 0, 7); ctx.stroke();
    }
    if (leap && !calm) ctx.translate(0, -Math.sin(leap * Math.PI) * 34);
    if (helper.left < 2 && !lessMotion.matches) ctx.globalAlpha = 0.72 + Math.sin(time * 14) * 0.2; // soon gone
    ctx.scale(helper.dir || 1, 1);
    drawHelper(ctx, helper.kind, { time: (lessMotion.matches ? 0 : time) + helper.id * 0.4, walking: helper.moving && !lessMotion.matches, swing: lessMotion.matches ? 0 : swing, flash: flash * 0.6 });
    ctx.restore();
  }

  // Burr sits on the monster he holds down. Next to a boss he only climbs up a little.
  function onTop(game, helper) {
    const held = helper.holds && game.monsters.find((m) => m.id === helper.holds);
    if (!held) return helper;
    const size = held.frogFor > 0 ? 40 : MONSTERS[held.kind].size;
    return { ...helper, x: held.x - (held.boss ? size * 0.42 : 4), moving: false, up: held.boss ? size * 0.3 : size * 0.62 + (lessMotion.matches ? 0 : Math.abs(Math.sin(time * 9)) * 4) };
  }

  // A helper sinks into the ground with a few bubbles.
  function drawGone(e) {
    const t = e.age / e.life;
    ctx.save();
    ctx.translate(e.x, 3);
    ctx.globalAlpha = 1 - t;
    ctx.save();
    ctx.scale(1 + t * 0.3, 1 - t * 0.85);
    drawHelper(ctx, e.helper, { flash: 0.3 });
    ctx.restore();
    ctx.fillStyle = e.helper === 'badger' ? COLD : VENOM;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc((i - 2.5) * 9, -8 - t * (18 + (i % 3) * 13), 3.5 * (1 - t) + 0.8, 0, 7); ctx.fill(); }
    ctx.restore();
  }

  // An open trap on the ground: two jaws and a cold light. It blinks before it is gone.
  function drawTrap({ x, left, radius }) {
    const calm = lessMotion.matches;
    ctx.save();
    ctx.translate(x, 5);
    if (left < 2 && !calm) ctx.globalAlpha = 0.7 + Math.sin(time * 14) * 0.3;
    glow(ctx, 0, -2, 46, 0.6 + (calm ? 0 : Math.sin(time * 4) * 0.15), '104,190,240');
    ctx.strokeStyle = 'rgba(159,220,255,.55)'; ctx.lineWidth = 2; ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.ellipse(0, 0, radius, 11, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    drawJaws(ctx);
    ctx.restore();
  }

  // Poison bubbles up on a monster, more with every poison.
  function drawPoison(size, stacks, id) {
    glow(ctx, 0, -size * 0.45, size * 0.7, 0.12 + stacks * 0.035, '150,235,70');
    for (let i = 0; i < Math.min(BUBBLES, Math.ceil(stacks * 0.7)); i++) {
      const up = lessMotion.matches ? (i * 0.29) % 1 : (time * 0.7 + i * 0.29 + id * 0.13) % 1;
      const x = Math.sin(i * 2.3 + id) * size * 0.36;
      const r = (2 + (i % 3)) * Math.sin(Math.PI * Math.min(1, up + 0.12));
      bubble(ctx, x, -size * 0.2 - up * size * 0.85, r * 1.15, MORE_RAMPS.VENOM);
    }
  }

  // Red light behind a hero who refuses to fall. The body stays clear.
  function drawStand() {
    const beat = lessMotion.matches ? 0 : Math.sin(time * 18) * 0.1;
    glow(ctx, 0, -32, 78, 0.9 + beat, RAGE);
    ctx.strokeStyle = `rgba(255,150,80,${0.85 + beat})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(0, -32, 36, 44, 0, 0, 7); ctx.stroke();
  }

  // A bubble of light around the hero. Thin in the middle, so the hero stays clear.
  function drawLight({ left }) {
    const strength = Math.min(1, left / SHIELD_FADES) * (lessMotion.matches ? 0.8 : 0.75 + Math.sin(time * 3) * 0.1);
    ctx.fillStyle = `rgba(${LIGHT},${strength * 0.1})`;
    ctx.strokeStyle = `rgba(${LIGHT},${strength * 0.9})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, -32, 34, 41, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(0, -32, 27, 34, 0, 3.5, 4.4); ctx.stroke();
  }

  // A hit lands on the shield: a steel arc in front of the hero, and sparks.
  function drawBlock(e, hero) {
    if (!hero || hero.fallen) return;
    const t = lessMotion.matches ? 0.3 : e.age / e.life;
    ctx.save();
    ctx.translate(hero.x, -30);
    ctx.scale(hero.dir, 1);
    ctx.globalAlpha = Math.min(1, (1 - e.age / e.life) * 2);
    ctx.lineCap = 'round';
    for (const [color, w] of [['#3f78c4', 12], ['#e3f1ff', 5]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w * (1 - t * 0.5);
      ctx.beginPath(); ctx.arc(4 + t * 5, 0, 28, -0.95, 0.95); ctx.stroke();
    }
    ctx.strokeStyle = '#ffe38a';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      const a = (i - 2) * 0.5;
      const from = 34 + t * 14;
      ctx.beginPath(); ctx.moveTo(4 + Math.cos(a) * from, Math.sin(a) * from); ctx.lineTo(4 + Math.cos(a) * (from + 15 * (1 - t)), Math.sin(a) * (from + 15 * (1 - t))); ctx.stroke();
    }
    ctx.restore();
  }

  // Grows with the rage and beats like a heart. Behind the hero, so the face stays clear. With less motion it only grows.
  function drawRage(anger) {
    if (anger <= 0.05) return;
    const calm = lessMotion.matches;
    const beat = calm ? 0 : Math.sin(time * (4 + anger * 5)) * 0.08;
    glow(ctx, 0, -32, 44 + anger * 30, anger * (0.8 + beat), RAGE);
    if (calm || anger < 0.4) return;
    ctx.fillStyle = `rgba(255,170,90,${anger})`;
    for (let i = 0; i < 5; i++) {
      const up = (time * 0.9 + i * 0.37) % 1;
      ctx.beginPath(); ctx.arc((i - 2) * 13 + Math.sin(time * 4 + i * 2) * 3, -10 - up * 66, 2.2 * (1 - up) + 0.4, 0, 7); ctx.fill();
    }
  }

  // paused: the countdown stands still while everyone is down, but the last hero still has to finish falling.
  // counts: false after a lost raid, where nobody gets up again and the panel has a countdown of its own.
  function drawDown(hero, paused, counts) {
    ctx.save();
    ctx.translate(hero.x, 14);
    shadow(34);
    drawFallen(ctx, hero.cls, REVIVE_TIME - hero.reviveIn + paused, time, look);
    if (!counts) return ctx.restore();
    // Countdown in a paper lantern
    ctx.translate(0, -74 + Math.sin(time * 2) * 2);
    glow(ctx, 0, 0, 34, 0.45);
    ctx.fillStyle = '#f2b84b';
    ctx.strokeStyle = '#16202b';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-14, -15, 28, 30, 10); ctx.fill(); ctx.stroke();
    label(String(Math.ceil(hero.reviveIn)), 0, 1, 20, '#1d2b3a', false);
    ctx.restore();
  }

  function drawOneMonster(monster) {
    const down = monster.stagger?.downFor > 0 ? monster.stagger : monster.toppledFor > 0 ? { downFor: monster.toppledFor, downAll: monster.toppledAll } : null; // both lie on the ground
    const dazed = monster.stunFor > 0 || !!down;
    const { flash, away = 0, swing: started, shove = 0, by = 0 } = moving(monster.id);
    const swing = dazed ? 0 : started;
    const { size } = MONSTERS[monster.kind];
    const lunge = lessMotion.matches ? 0 : Math.sin(swing * Math.PI); // from the second row it jumps at the hero and back
    ctx.save();
    ctx.translate(monster.x + monster.dir * lunge * Math.max(0, away - 34) + (lessMotion.matches ? 0 : by * shove * shove), lane(monster));
    shadow(monster.boss ? 70 : 22);
    // A boss that winds up rises and shakes. One that hides ducks into its shell.
    const { slamming, hiding = 0, raging, heat = 0 } = monster;
    const wound = slamming ? 1 - slamming.left / slamming.all : 0;
    if (raging) glow(ctx, 0, -size * 0.5, size * 0.95, 0.4 + (lessMotion.matches ? 0 : Math.sin(time * 9) * 0.1), '255,60,40');
    if (heat) glow(ctx, 0, -size * 0.55, size * (0.8 + heat * 0.08), 0.14 * heat, '255,140,40');
    if (wound) glow(ctx, 0, -size * 0.4, size * (0.7 + wound * 0.6), 0.2 + wound * 0.6, '255,170,80');
    ctx.save();
    ctx.translate(wound && !lessMotion.matches ? Math.sin(time * 40) * wound * 2.5 : 0, -lunge * Math.min(16, away * 0.2) - wound * 16);
    ctx.scale(-monster.dir, hiding > 0 ? 0.72 : 1);
    lying[down ? 'add' : 'delete'](monster.id);
    const lies = down ? Math.min(1, (down.downAll - down.downFor) / 0.3, down.downFor / 0.4) : 0;
    if (down) tipOver(size, lies); // lies there, and gets up in the last moment
    if (monster.frogFor > 0) {
      const jump = lessMotion.matches || dazed ? 0 : Math.max(0, Math.sin(time * 5 + monster.id));
      ctx.scale(1.25, 1.25); // it looks to the hero, like everybody
      ctx.scale(-1, 1);
      paintFrog(ctx, { hop: jump, blink: (time + monster.id) % 2.4 < 0.12 });
    } else drawMonster(ctx, monster.kind, { time: dazed ? STILL : time + monster.id * 0.7, dazed, swing, calm: lessMotion.matches, flash: flash * (monster.boss ? 0.35 : 0.75), ringing: monster.ringing ? 1 - monster.ringing.left / monster.ringing.all : 0, shell: !!monster.shell, open: monster.openFor > 0 });
    ctx.restore();
    if (monster.rings) round(() => paintRings(ctx, monster.rings, lessMotion.matches ? 0 : time + monster.id, Math.max(22, size * 0.46)));
    if (hiding > 0) drawShelter(size);
    if (monster.chilledFor > 0) glow(ctx, 0, -size / 2, size * 0.75, 0.55, '120,205,255');
    if (monster.hexFor > 0) { // pressed down by a plum light
      glow(ctx, 0, -size / 2, size * 0.7, 0.45, '178,92,214');
      ctx.strokeStyle = 'rgba(201,139,230,.85)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, 2, size * 0.5, 7, 0, 0, 7); ctx.stroke();
    }
    if (monster.weakFor > 0) { // the frog that could not get in: green light around the feet
      glow(ctx, 0, -size / 2, size * 0.7, 0.35, '126,222,78');
      ctx.strokeStyle = 'rgba(168,240,122,.85)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, 3, size * 0.56, 8, 0, 0, 7); ctx.stroke();
    }
    if (monster.heldFor > 0) { ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; const small = monster.frogFor > 0 ? 40 : size; netOver(ctx, Math.max(46, small * 1.05), small + 6); ctx.restore(); }
    if (monster.arrow) round(() => { ctx.translate(0, -(monster.frogFor > 0 ? 40 : size) * 0.72); paintStuck(ctx, monster.arrow.part, time, lessMotion.matches); });
    if (monster.poison?.stacks) drawPoison(size, monster.poison.stacks, monster.id);
    if (monster.frozenFor > 0) drawIce(size, monster.id);
    if (dazed && !(monster.frozenFor > 0)) {
      const [stars, wide, big, x, y] = down ? [5, 34, 9, monster.dir * -size * 0.3 * lies, -size * (1 - 0.14 * lies)] : monster.boss ? [4, 34, 8, 0, -size * 0.94] : [3, 18, 6, 0, -size - 4]; // where the head is
      for (let i = 0; i < stars; i++) {
        const a = (lessMotion.matches ? 0 : time * 5) + (i * Math.PI * 2) / stars;
        drawStar(ctx, x + Math.cos(a) * wide, y + Math.sin(a) * 5, big * (1 + Math.sin(a) * 0.2), Math.cos(a) * 0.3);
      }
    }
    ctx.restore();
  }

  // Backwards, on its back foot, so nothing sinks into the road. far: 0 to 1.
  function tipOver(size, far) {
    ctx.translate(-size * 0.32, 0);
    ctx.rotate(-far * 0.42);
    ctx.translate(size * 0.32, 0);
  }

  // A bright arc over a boss that hides: hits bounce off.
  const drawShelter = (size) => drawShelterArc(ctx, size * 0.66 + 6, size * 1.05);

  const drawIce = (size, id) => drawIceBlock(ctx, size * 0.5 + 9, size + 9, (id % 3) * 3);

  // Splinters fly out of one point and fall. With less motion they stand where they would be halfway.
  function splinters(count, far, t, colors, long) {
    const way = lessMotion.matches ? 0.5 : 1 - (1 - t) ** 2;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (i % 3) * 0.3;
      const d = far * way * (0.65 + (i % 4) * 0.13);
      ctx.save();
      ctx.translate(Math.cos(a) * d, Math.sin(a) * d * 0.8 + way * way * 16);
      ctx.rotate(a + way * 2);
      drawSplinter(ctx, long * 1.2, colors[i % colors.length]);
      ctx.restore();
    }
  }

  // What lands on a monster besides the damage. up: how high its middle is.
  // A big one is hit in the body, not at its feet, by whatever flies at it alone. Everything that hits a crowd stays on the ground.
  const liftOf = (monster, skill, radius) => (!monster?.boss || radius || (skill && (!partOf(skill, 'shot') || fromSky(skill) || partOf(skill, 'grounded'))) ? 0 : Math.max(0, Math.min(36, heartOf(monster) - 28)));
  const heartOf = (monster) => (monster ? MONSTERS[monster.kind].size * 0.5 : 25);
  const at = (e, t, paint) => {
    ctx.save();
    ctx.translate(e.x, -e.up);
    ctx.globalAlpha = Math.min(1, (1 - t) * 2.2);
    ctx.lineCap = ctx.lineJoin = 'round';
    paint();
    ctx.restore();
  };
  const HITS = {
    // The last stand: two red rings burst out of the hero.
    stand: (e, t) => at(e, t, () => {
      const far = lessMotion.matches ? 0.6 : Math.sqrt(t);
      glow(ctx, 0, 0, 80, 0.4 * (1 - t), RAGE);
      for (const [r, wide, color] of [[72, 7, '#c22840'], [50, 4, '#ffc37a']]) {
        ctx.beginPath(); ctx.arc(0, 0, r * far, 0, 7);
        ctx.lineWidth = wide * (1 - t) + 1; ctx.strokeStyle = color; ctx.stroke();
      }
    }),
    rung: (e, t) => at(e, t, () => paintRung(ctx, lessMotion.matches ? 0.4 : t, e.high, e.radius || 90)),
    echo: (e, t) => at(e, t, () => paintEcho(ctx, lessMotion.matches ? 0.4 : t)),
    encore: (e, t) => at({ x: e.x, up: 0 }, t, () => { // golden lights run from the Chanter to the friend, and the ring turns there
      const calm = lessMotion.matches;
      if (!calm && e.from) for (let i = 0; i < 5; i++) { const q = Math.min(1, Math.max(0, t * 2.6 - i * 0.09)); if (q > 0 && q < 1) drawStar(ctx, e.from * (1 - q), -34 - Math.sin(q * Math.PI) * 58, 9 - i * 1.3, q * 6); }
      paintEncore(ctx, calm ? 0.4 : Math.max(0, t * 1.25 - 0.25));
    }),
    arrowburst: (e, t) => at(e, t, () => arrowBurst(ctx, lessMotion.matches ? 0.4 : t, e.radius, e.part)),
    aside: (e, t) => { ctx.save(); ctx.translate(e.x, 0); ctx.scale(e.dir, 1); ctx.lineCap = ctx.lineJoin = 'round'; paintAside(ctx, lessMotion.matches ? 0.3 : t); ctx.restore(); },
    // The kick shakes a boss: rings fly up into its bar. A normal monster falls over in a ring of dust.
    offbalance: (e, t) => at(e, t, () => { ctx.globalAlpha *= 1 - t; ctx.translate(0, lessMotion.matches ? -20 : -t * 46); paintRings(ctx, 2, 0, 44); }),
    topple: (e, t) => at(e, t, () => { ctx.globalAlpha *= 1 - t; const wide = lessMotion.matches ? 40 : 24 + t * 34; paintRings(ctx, 4, 0, wide); }),
    // A helper pops out of the ground.
    sprout: (e, t) => at(e, t, () => {
      const far = lessMotion.matches ? 0.6 : Math.sqrt(t);
      glow(ctx, 0, 0, 46 * e.size, 0.8 * (1 - t), e.cold ? '120,200,255' : '150,235,70');
      for (let i = 0; i < 9; i++) { const a = -Math.PI * (i / 8); drop(ctx, Math.cos(a) * 36 * e.size * far, 16 + Math.sin(a) * 42 * e.size * far, 4.5 * (1 - t) + 0.5, a, e.cold ? RAMPS.ICE : MORE_RAMPS.VENOM); }
    }),
    // The trap closes: a burst of ice out of the ground.
    snap: (e, t) => at(e, t, () => {
      const p = lessMotion.matches ? 0.8 : 1 - (1 - Math.min(1, t * 2.6)) ** 3;
      glow(ctx, 0, -16, e.radius * 1.2, 0.9 * (1 - t), '104,190,240');
      hoop(ctx, 0, 5, e.radius * p, 14 * p, 6 * (1 - t) + 0.5, RAMPS.ICE);
      for (let i = 0; i < 9; i++) spike(ctx, (i / 8 - 0.5) * 1.8 * e.radius * p, 6, (24 + (i % 3) * 13 + (4 - Math.abs(i - 4)) * 5) * p, 8, (i - 4) * 4, RAMPS.ICE);
    }),
    // The bite of Burr: two rows of teeth.
    scent: (e, t) => at(e, t, () => {
      const gap = lessMotion.matches ? 8 : 22 * (1 - Math.min(1, t * 3)) + 4;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(-19, side * (gap + 11));
        for (let i = 0; i < 4; i++) { ctx.lineTo(-14 + i * 9.5, side * gap); ctx.lineTo(-9.5 + i * 9.5, side * (gap + 9)); }
        ctx.quadraticCurveTo(0, side * (gap + 19), -19, side * (gap + 11)); ctx.closePath();
        ctx.lineWidth = 3; ctx.strokeStyle = '#16202b'; ctx.stroke();
        ctx.fillStyle = '#fff6e6'; ctx.fill();
      }
    }),
    // The poison of a fallen monster jumps to the next one: a trail of green puffs.
    spread: (e, t) => at(e, t * 0.6, () => {
      for (let i = 0; i < 6; i++) {
        const q = lessMotion.matches ? i / 5 : Math.max(0, Math.min(1, t * 1.5 - i * 0.09));
        const x = e.to * q;
        bubble(ctx, x, -Math.sin(q * Math.PI) * 34, 8.5 - i * 1.1, i % 2 ? MORE_RAMPS.BOG : MORE_RAMPS.VENOM);
      }
    }),
    // A sight closes on the monster.
    mark: (e, t) => at(e, t, () => {
      const r = lessMotion.matches ? 24 : 24 + 34 * (1 - Math.min(1, t * 2.4)) ** 2;
      const sight = () => {
        ctx.beginPath(); ctx.arc(0, 0, r, 0, 7);
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.moveTo(Math.cos(a) * (r - 9), Math.sin(a) * (r - 9)); ctx.lineTo(Math.cos(a) * (r + 9), Math.sin(a) * (r + 9)); }
      };
      sight(); ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(22,32,43,.8)'; ctx.stroke();
      sight(); ctx.lineWidth = 4; ctx.strokeStyle = TARGET; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fillStyle = '#fff0c9'; ctx.fill();
    }),
    // The wave of the bell: three rings that run over the whole road.
    toll: (e, t) => at(e, t, () => {
      const calm = lessMotion.matches;
      glow(ctx, 0, 0, 120, 0.8 * (1 - t), '84,228,240');
      for (let i = 0; i < 3; i++) {
        const far = calm ? 90 + i * 60 : Math.max(0, t * 1.25 - i * 0.13) * 520;
        if (!far) continue;
        ctx.beginPath(); ctx.ellipse(0, 10, far, far * 0.42, 0, 0, 7);
        ctx.lineWidth = (9 - i * 2) * (1 - t) + 1; ctx.strokeStyle = `rgba(160,255,246,${0.85 * (1 - t)})`; ctx.stroke();
      }
    }),
    crack: (e, t) => at(e, t, () => {
      glow(ctx, 0, 0, 90, 0.9 * (1 - t), '255,214,120');
      splinters(18, 105, t, ['#8797a8', '#dbe8ee', '#b39a52'], 13);
    }),
    // Red Harvest: a crown of red blades bursts out of the monster, and drops fly to whoever stands close by.
    harvest: (e, t) => at(e, t, () => {
      const calm = lessMotion.matches;
      const far = calm ? 0.7 : 1 - (1 - t) ** 3;
      glow(ctx, 0, 0, e.radius * 0.85, 0.85 * (1 - t), '236,40,66');
      ctx.beginPath(); ctx.ellipse(0, e.up * 0.8, e.radius * far, 14, 0, 0, 7);
      ctx.lineWidth = 7 * (1 - t) + 1; ctx.strokeStyle = `rgba(255,120,120,${0.9 * (1 - t)})`; ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + (i / 8) * Math.PI;
        const long = (i % 2 ? 44 : 62) * (1 - t * 0.6);
        ctx.save();
        ctx.translate(Math.cos(a) * e.radius * 0.5 * far, Math.sin(a) * e.radius * 0.42 * far + 8);
        ctx.rotate(a + Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(0, -long * 0.6); ctx.quadraticCurveTo(9, 0, 0, long * 0.4); ctx.quadraticCurveTo(-5, 0, 0, -long * 0.6); ctx.closePath();
        ctx.lineWidth = 3.5; ctx.strokeStyle = '#3a0a18'; ctx.stroke(); ctx.fillStyle = i % 2 ? '#ff6f6a' : '#d81f3c'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, -long * 0.42); ctx.quadraticCurveTo(3, -4, 0.5, long * 0.15); ctx.lineWidth = 1.6; ctx.strokeStyle = '#ffd2c4'; ctx.stroke();
        ctx.restore();
      }
      splinters(14, e.radius * 0.95, t, ['#e0263f', '#ff8d80', '#8c1028'], 10);
    }),
    shatter: (e, t) => at(e, t, () => {
      glow(ctx, 0, 0, e.radius * 0.8, 0.8 * (1 - t), '150,225,255');
      ctx.beginPath(); ctx.ellipse(0, e.up * 0.8, e.radius * (lessMotion.matches ? 0.8 : Math.sqrt(t)), 13, 0, 0, 7);
      ctx.lineWidth = 5 * (1 - t) + 1; ctx.strokeStyle = 'rgba(225,247,255,.9)'; ctx.stroke();
      splinters(16, e.radius * 0.85, t, [ICE, '#f2fcff', '#5fb8ea'], 11);
    }),
  };

  const MOMENTS = {
    bodyguard: (e, t) => paintBodyguard(ctx, t, e.from), careful: (e, t) => { ctx.scale(e.dir, 1); paintCareful(ctx, t, e.back, e.far); },
    badluck: (e, t) => paintBadLuck(ctx, t, e.to), deepen: (e, t) => paintDeepen(ctx, t), spree: (e, t) => paintSpree(ctx, t, e.n), lastnote: (e, t) => paintLastNote(ctx, t, e.reach, e.choir),
  };
  for (const kind of Object.keys(MOMENTS)) HITS[kind] = (e, t) => at({ x: e.x, up: 0 }, t, () => MOMENTS[kind](e, lessMotion.matches ? 0.4 : t));
  for (const kind of Object.keys(PAIRS)) HITS[kind] = (e, t) => at({ x: e.x, up: 0 }, t, () => PAIRS[kind](ctx, e, lessMotion.matches ? 0.45 : t));

  HITS.ulthit = (e, t) => at({ x: e.x, up: 0 }, t, () => ULTS[e.id].hit(ctx, e, lessMotion.matches ? 0.4 : t));

  // What a monster suffers from, in a row above its HP bar: one small picture for each effect, and how many times it stacks.
  // Later effects only need a line in here. over: fine lines on top. once: it does not add up, so there is no number.
  const AILMENTS = [
    { // a drop with a skull-like face: two eyes
      count: (monster) => monster.poison?.stacks ?? 0, color: VENOM, draw: () => { ctx.moveTo(0, -7); ctx.quadraticCurveTo(7, 1, 0, 6); ctx.quadraticCurveTo(-7, 1, 0, -7); },
      over: () => { ctx.moveTo(-2.2, 0.2); ctx.lineTo(-0.9, 1.4); ctx.moveTo(2.2, 0.2); ctx.lineTo(0.9, 1.4); },
    },
    { count: (monster) => monster.wounds?.length ?? 0, color: BLOOD, draw: () => { ctx.moveTo(0, -7); ctx.quadraticCurveTo(7, 1, 0, 5); ctx.quadraticCurveTo(-7, 1, 0, -7); } },
    {
      count: (monster) => monster.cracks ?? 0, color: STEEL,
      draw: () => { ctx.moveTo(-6, -6); ctx.lineTo(6, -6); ctx.quadraticCurveTo(6.5, 3, 0, 7); ctx.quadraticCurveTo(-6.5, 3, -6, -6); },
      over: () => { ctx.moveTo(1.5, -6); ctx.lineTo(-2, -1.5); ctx.lineTo(2, 1); ctx.lineTo(-0.5, 6); },
    },
    { count: (monster) => (monster.markedFor > 0 ? 1 : 0), once: true, color: TARGET, draw: () => ctx.arc(0, 0, 6.5, 0, 7), over: () => { ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.moveTo(0, -6); ctx.lineTo(0, 6); } },
    {
      count: (monster) => (monster.chilledFor > 0 ? 1 : 0), once: true, color: ICE, draw: () => ctx.arc(0, 0, 6.5, 0, 7),
      over: () => { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + Math.PI / 2; ctx.moveTo(-Math.cos(a) * 5, -Math.sin(a) * 5); ctx.lineTo(Math.cos(a) * 5, Math.sin(a) * 5); } },
    },
  ];
  AILMENTS.push({ // an eye
    count: (monster) => (monster.hexFor > 0 ? 1 : 0), once: true, color: HEX, draw: () => { ctx.moveTo(-7.5, 0); ctx.quadraticCurveTo(0, -8.5, 7.5, 0); ctx.quadraticCurveTo(0, 8.5, -7.5, 0); }, over: () => { ctx.moveTo(0, -2.6); ctx.lineTo(0, 2.6); ctx.moveTo(1.2, -1.5); ctx.lineTo(1.2, 1.5); },
  });
  AILMENTS.push({ // a paw: the next bolt of the hunter hits harder
    count: (monster) => (monster.scentFor > 0 ? 1 : 0), once: true, color: SCENT,
    draw: () => { ctx.ellipse(0, 3, 5, 3.8, 0, 0, 7); for (const [x, y] of [[-5.5, -1.5], [-2, -4.8], [2, -4.8], [5.5, -1.5]]) { ctx.moveTo(x + 1.9, y); ctx.arc(x, y, 1.9, 0, 7); } },
  });
  AILMENTS.push({ // the Steady Eye of the archer opens a little more with every arrow. Wide open and golden: now comes the careful shot
    count: (monster) => (eyed?.on === monster.id && eyed.steps > 0 ? 1 : 0), once: true, get color() { return eyed?.steps >= 5 ? '#ffe07a' : '#b9f09a'; },
    draw: () => { const open = 2 + eyed.steps * 1.7; ctx.moveTo(-8, 0); ctx.quadraticCurveTo(0, -open - 1, 8, 0); ctx.quadraticCurveTo(0, open, -8, 0); },
    over: () => ctx.arc(0, 0, Math.min(2.6, 0.7 + eyed.steps * 0.4), 0, 7),
  });
  const suffers = (monster) => !!monster && AILMENTS.some((one) => one.count(monster));
  const AILMENT_WIDTH = { counted: 34, once: 18 };
  const widthOf = (monster) => AILMENTS.reduce((sum, one) => sum + (one.count(monster) ? (one.once ? AILMENT_WIDTH.once : AILMENT_WIDTH.counted) : 0), 0);
  function drawAilments(monster, y) {
    const here = AILMENTS.map((one) => ({ ...one, times: one.count(monster), wide: one.once ? AILMENT_WIDTH.once : AILMENT_WIDTH.counted })).filter((one) => one.times);
    let x = monster.x - here.reduce((sum, one) => sum + one.wide, 0) / 2;
    for (const { color, draw, over, once, times, wide } of here) {
      ctx.save();
      ctx.translate(x + 8, y);
      x += wide;
      ctx.beginPath();
      draw();
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#16202b';
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fill();
      if (over) { ctx.beginPath(); over(); ctx.lineWidth = 1.6; ctx.stroke(); }
      if (!once) label(`${times}x`, 14, 0, 13, '#fff3ea');
      ctx.restore();
    }
  }

  // Falls faster and faster, then shakes with every hit. With less motion it fades in and stands still.
  function drawStandingChest({ x, hits, dropIn }) {
    const { flash } = moving('chest');
    const calm = lessMotion.matches;
    const fallen = 1 - dropIn / CHEST.drop;
    ctx.save();
    ctx.translate(x + (calm ? 0 : Math.sin(time * 70) * flash * 3), 0);
    if (calm) ctx.globalAlpha = fallen;
    shadow(20 + fallen * 12);
    if (!calm) ctx.translate(0, -230 * (1 - fallen * fallen));
    drawChest(ctx, { worn: hits / CHEST.hits, flash: flash * 0.6, time: calm ? 0 : time });
    ctx.restore();
  }

  function drawBroken(e) {
    ctx.save();
    ctx.translate(e.x, 0);
    drawOpenChest(ctx, e.age / e.life, lessMotion.matches);
    ctx.restore();
  }

  // The shield jumps off a single monster and comes back to it.
  function drawReturn({ aimX, wait, hit }) {
    const up = Math.sin(Math.min(1, wait / hit.bounces.wait) * Math.PI);
    ctx.save();
    ctx.translate(aimX - 44 * up, -30 - 34 * up);
    drawPart(ctx, hit.skill, 'shot', { t: 0, time, still: true });
    ctx.restore();
  }

  function drawOneShot(shot, aimedAt) {
    const way = Math.sign(shot.aimX - shot.fromX) || 1;
    const far = Math.abs(shot.aimX - shot.fromX);
    const trip = Math.min(1, Math.abs(shot.x - shot.fromX) / Math.max(1, far));
    const { skill } = shot.hit;
    const calm = lessMotion.matches;
    if (calm && skill && fromSky(skill)) return; // only the landing is shown
    ctx.save();
    if (skill && fromSky(skill)) {
      ctx.translate(shot.aimX, 0);
      drawPart(ctx, skill, 'shot', { t: trip, far, dir: way, time }, calm);
      ctx.restore();
      return;
    }
    const [startX, startY] = shot.pierced || shot.had ? [0, -28] : MUZZLE[shot.owner] ?? [20, -28];
    ctx.translate(shot.x + way * startX * (1 - trip), startY + (-28 - liftOf(aimedAt, skill, shot.hit.radius) - startY) * trip - Math.sin(trip * Math.PI) * 6);
    ctx.scale(way, 1);
    if (shot.pierced) { // a bright trail, so it can be seen that the arrow flies on
      ctx.strokeStyle = 'rgba(170,255,150,.85)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-Math.min(46, trip * far), 0); ctx.lineTo(0, 0); ctx.stroke();
    }
    if (skill) drawPart(ctx, skill, 'shot', { t: trip, far, n: shot.id, time, tail: shot.pierced || shot.had ? 1 : Math.min(1, trip * far / 150) /* a trail never reaches back through the one who shot */ }, calm);
    else drawShot(ctx, shot, time);
    ctx.restore();
  }

  function drawPuff(e) { // a beaten monster shrinks away into sparks
    const t = e.age / e.life;
    ctx.save();
    ctx.translate(e.x, 0);
    ctx.globalAlpha = 1 - t;
    ctx.save();
    ctx.scale(-e.dir * (1 - t * 0.5), 1 - t * 0.7);
    if (e.lay) tipOver(e.size, 1);
    drawMonster(ctx, e.monster, { time: STILL, dazed: true, flash: 0.5 });
    ctx.restore();
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      drawSpark(ctx, Math.cos(a) * t * 46, -24 - Math.abs(Math.sin(a)) * t * 48, 9 * (1 - t) + 1, '#ffc84e');
    }
    ctx.restore();
  }

  function drawRing(e) {
    const t = e.age / e.life;
    ctx.fillStyle = `rgba(${e.color},${0.25 * (1 - t)})`;
    ctx.strokeStyle = `rgba(${e.color},${1 - t})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(e.x, GROUND, e.radius * (0.3 + 0.7 * t), e.radius * 0.35 * (0.3 + 0.7 * t), 0, 0, 7);
    ctx.fill(); ctx.stroke();
  }

  const label = (...all) => paintLabel(ctx, ...all);

  const number = (...all) => paintNumber(ctx, ...all);

  function drawText(e, left) {
    const side = halfWidth(e) + 4; // keep the whole word on the screen
    const x = Math.min(left + width - side, Math.max(left + side, e.x));
    ctx.globalAlpha = Math.min(1, (1 - e.age / e.life) * 2.5);
    if (e.crit) critical(ctx, e.words, x, heightOf(e), e.size, e.age, lessMotion.matches);
    else (isNumber(e) ? number : label)(e.words, x, heightOf(e), e.size, e.color);
    ctx.globalAlpha = 1;
  }

  function drawBanner() {
    ctx.globalAlpha = Math.min(1, banner.age * 5, (banner.life - banner.age) * 3);
    label(banner.words, width / 2, 44, 30, '#f2b84b');
    label(banner.small, width / 2, 72, 17, '#f3ead7');
    ctx.globalAlpha = 1;
  }

  // A different player's game starts: nothing from the last one may linger.
  function reset() {
    effects = [];
    texts = [];
    shake = 0;
    motion = {};
    ult = dark = flashing = null;
    banner = null;
    look = null;
    fade = 1;
  }

  return { draw, reset };
}

// One small still picture for the card of a hero. Nothing draws it again by itself, so it has to come back after a graphics reset.
// unknown: only a dark shape, for a hero who has not joined yet.
export function drawPortrait(canvas, cls, look, unknown = false) {
  paintPortrait(canvas, cls, look, unknown);
  canvas.addEventListener('contextrestored', () => { forgetPictures(); paintPortrait(canvas, cls, look, unknown); });
}

function paintPortrait(canvas, cls, look, unknown) {
  const dots = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = canvas.height = 84 * dots;
  const ctx = canvas.getContext('2d');
  ctx.scale(dots, dots);
  if (!unknown) glow(ctx, 42, 46, 42, 0.35);
  ctx.save();
  const strong = look === 'lantern'; // longer weapons need more room
  const [x, size, y = 80] = (strong && { fighter: [53, 0.76], rogue: [42, 0.84], archer: [39, 0.84, 76], berserker: [52, 0.74], witch: [37, 0.76], hunter: [38, 0.77, 78], monk: [44, 0.76], chanter: [40, 0.68, 78] }[cls]) || { chanter: [40, 0.76, 78], monk: [44, 0.8], witch: [39, 0.8], berserker: [51, 0.82], hunter: [38, 0.9], mage: [36, 0.8], archer: [40, 0.92], rogue: [42, 0.92], fighter: [44, 0.92] }[cls] || [40, 0.88]; // big hats need more room
  ctx.translate(x, y);
  ctx.scale(size, size);
  drawHero(ctx, cls, { time: 0.5, look });
  ctx.restore();
  if (!unknown) return;
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#0b1119';
  ctx.fillRect(0, 0, 84, 84);
  ctx.globalCompositeOperation = 'destination-over';
  glow(ctx, 42, 46, 42, 0.45, '120,150,190');
}

// The picture on the landing page: the four who start, on the first road.
export function drawWelcome(canvas) {
  const paint = () => {
    const [width, height, top] = [470, 216, 64]; // top: how much of the sky is left out
    const dots = 2;
    Object.assign(canvas, { width: width * dots, height: height * dots });
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dots, 0, 0, dots, 0, -top * dots);
    drawForest(ctx, width, HEIGHT, GROUND, 130);
    [['archer', 82], ['mage', 168], ['rogue', 262], ['fighter', 352]].forEach(([cls, x], i) => {
      ctx.save();
      ctx.translate(x, GROUND + 8);
      ctx.scale(1.12, 1.12);
      drawHero(ctx, cls, { time: 0.4 + i * 0.7, look: 'lantern' });
      ctx.restore();
    });
    forgetForest(); // the fight paints its own
  };
  paint();
  canvas.addEventListener('contextrestored', () => { forgetPictures(); paint(); });
}
