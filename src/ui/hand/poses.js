// The heroes who are drawn by hand: which drawing is shown when. Drawings change about 12 times a second, like in a cartoon.
import { HEROES as simpleStarters } from './heroes-simple.js';
import { HEROES as lanternStarters } from './heroes-lantern.js';
import * as berserker from './berserker.js';
import * as witch from './witch.js';
import * as hunter from './hunter.js';
import * as monk from './monk.js';
import * as chanter from './chanter.js';
import { figure, STANCE } from './body.js';
import { pen, R } from './pen.js';

const LATER = { berserker, witch, hunter, monk, chanter }; // the heroes who join later. Each has a file with both looks
const wearing = (look, starters) => ({ ...starters, ...Object.fromEntries(Object.entries(LATER).map(([cls, looks]) => [cls, looks[look]])) });
export const SETS = { simple: wearing('simple', simpleStarters), lantern: wearing('lantern', lanternStarters) };
// Drawings that only some heroes have, the same in every outfit.
const OWN = {
  fighter: {
    bash: { far: [[23, -18], [32, -20], 0], near: [[-17, -18], [-20, -13], 2.7] }, // the shield first
    fling: { far: [[24, -22], [35, -24], 0], near: [[-17, -18], [-20, -13], 2.7], empty: true },
    slam: { far: [[20, -18], [13, -18], 0.1], near: [[6, -12], [24, -13], 1.15] }, // the sword goes into the ground
  },
  berserker: { slam: { far: [[25, -15], [27.6, -13.8]], near: [[3, -14], [19, -17], 0.35], both: true } },
  hunter: { fling: { far: [[17, -10], [19, -6], 0.6], near: [[6, -14], [26, -17]] } }, // the crossbow hangs low, the other hand throws or points
};
for (const set of Object.values(SETS)) for (const [cls, poses] of Object.entries(OWN)) set[cls] = { ...set[cls], poses: { ...set[cls].poses, ...poses } };
const SPECIAL = ['bash', 'fling', 'slam'];
export const POSES = [...Object.keys(STANCE).filter((pose) => !SPECIAL.includes(pose)), 'blink'];
// Which drawings follow each other for a skill, so the body does what the effect shows: 4 of them, from the first to the last moment.
// A skill that is not here lifts the staff or the weapon (cast). The monk also has moves for one normal attack after the other.
const BLOW = ['ready', 'strike', 'hold', 'hold'], SLAM = ['ready', 'slam', 'slam', 'slam'], AIM = ['ready', 'strike', 'strike', 'hold'], TOSS = ['cast', 'fling', 'fling', 'fling'];
export const MOVES = {
  monk: monk.MOVES,
  chanter: chanter.MOVES,
  fighter: { heavySwing: BLOW, wideSweep: BLOW, shieldBump: ['ready', 'bash', 'bash', 'bash'], shieldThrow: ['ready', 'fling', 'fling', 'fling'], lanternBanner: SLAM, groundShaker: SLAM },
  rogue: { quickCuts: BLOW, weakSpot: BLOW, bladeSpin: ['ready', 'strike', 'hold', 'ready'], fanOfKnives: BLOW, flurry: ['strike', 'hold', 'strike', 'hold'], tradePlaces: BLOW, lightsOut: BLOW },
  berserker: { bigChop: BLOW, wildSwing: BLOW, bloodFeast: BLOW, bloodOath: BLOW, recklessBlow: SLAM, leap: ['ready', 'cast', 'cast', 'slam'], redStorm: ['ready', 'strike', 'hold', 'strike'] },
  archer: Object.fromEntries(['twinArrows', 'longShot', 'pinningShot', 'netArrow', 'fireflyVolley', 'whistlingArrow', 'moonArrow'].map((id) => [id, AIM])),
  hunter: { heavyBolt: AIM, barbedBolts: AIM, frostTrap: TOSS, powderFlask: TOSS, netSnare: TOSS, getThemBurr: TOSS, goodBadger: TOSS },
};
export const posesOf = (cls) => [...POSES, ...new Set(Object.values(MOVES[cls] ?? {}).flat(2).filter((pose) => !POSES.includes(pose)))];

const WALK = ['walk1', 'walk2', 'walk3', 'walk4'];
// swing (normal attack) and cast (skill): 1 just started, 0 finished. hits: how many normal attacks there were. move: one drawing that is wished for.
export function poseAt({ time = 0, walking = false, swing = 0, cast = 0, cls = '', skill = '', hits = 0, move = '' }) {
  if (move) return move;
  const p = 1 - swing, own = MOVES[cls];
  if (own?.combo && swing > 0 && p < 0.72) return own.combo[hits % own.combo.length][p < 0.1 ? 0 : p < 0.42 ? 1 : 2];
  if (own?.[skill] && swing <= 0 && cast > 0.1) return own[skill][Math.min(own[skill].length - 1, cast > 0.86 ? 0 : cast > 0.55 ? 1 : cast > 0.28 ? 2 : 3)];
  if (swing > 0 && p < 0.1) return 'ready';
  if (swing > 0 && p < 0.42) return 'strike';
  if (swing > 0 && p < 0.72) return 'hold';
  if (cast > 0.88) return 'ready';
  if (cast > 0.15) return 'cast';
  if (walking) return WALK[Math.floor(time * 8) % 4];
  if (time % 3.7 < 0.13) return 'blink';
  return time % 1.2 < 0.6 ? 'idle' : 'idle2';
}

// One drawing of one hero. A blink is the first drawing with the eyes shut.
export function paintPose(ctx, cls, look, pose) {
  const hero = SETS[look][cls];
  if (pose !== 'blink') return figure(ctx, hero, pose);
  figure(ctx, { ...hero, stance: { ...hero.stance, idle: { ...STANCE.idle, ...hero.stance?.idle, mood: 'shut' } } }, 'idle');
}

// The trail of a blade: a big one, then a thin rest of it. Only for heroes who hit close by.
export const TRAILS = { fighter: ['#a24a12', '#ffb03c', '#ffe58a', '#ffffff'], rogue: [R.rose[1], '#f0406e', '#ff9ab0', '#ffffff'], berserker: ['#24406c', '#6fb4e0', '#d4efff', '#ffffff'], monk: ['#0f5560', '#2ab4ae', '#a4ffe4', '#ffffff'] };
export const trailAt = (cls, swing, hits = 0) => { const p = 1 - swing; return !(cls in TRAILS) || !swing || p < 0.1 || p > 0.42 ? 0 : p < 0.27 ? 1 : 2; };
export function paintTrail(ctx, cls, part) {
  const p = pen(ctx), [line, base, light, white] = TRAILS[cls];
  if (cls === 'monk') { // fists go straight ahead, two in a row
    const y = part === 1 ? 0 : 5;
    p.cel(`M28 ${y - 42} L62 ${y - 38} L58 ${y - 33} L88 ${y - 25} L58 ${y - 17} L62 ${y - 12} L30 ${y - 10} L42 ${y - 18} L26 ${y - 25} L42 ${y - 33} Z`, [line, base, base, light, white], { w: 0.9, sh: `M22 ${y - 24} H92 V${y - 6} H22 Z` });
    p.fill(`M44 ${y - 30} L80 ${y - 25} L44 ${y - 20} L54 ${y - 25} Z`, white);
    return;
  }
  if (part === 2) {
    p.fill('M52 -66 C78 -52 86 -28 68 -6 L74 -22 L68 -20 L74 -34 L67 -33 L69 -46 L62 -47 Z', base);
    p.fill('M62 -56 C77 -44 81 -28 72 -11 C77 -28 73 -44 62 -56 Z', white);
    return;
  }
  p.cel('M10 -86 C52 -92 92 -58 84 -20 C81 -6 70 3 56 6 L64 -5 L55 -3 L67 -17 L57 -17 L66 -31 L54 -34 L61 -45 L47 -49 L51 -60 L36 -63 L38 -72 L23 -73 Z', [line, base, base, light, white], { w: 0.9, sh: 'M10 -86 C34 -78 54 -62 62 -44 C71 -24 68 -6 56 8 L36 -20 L30 -70 Z', hi: 'M36 -83 C68 -76 87 -50 81 -22 C79 -12 74 -5 67 0 C78 -18 77 -40 65 -56 C58 -68 48 -77 36 -83 Z' });
}
