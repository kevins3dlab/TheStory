// Every character is drawn here: small but powerful. Our own art, drawn in code, no image files.
// All sprites have their feet at (0, 0). Heroes face right, monsters face left.
//
// How it works: heroes, helpers and monsters are drawn by hand (see hand/): every pose is one finished picture.
// It is painted once on a small canvas of its own. A frame then only moves those pictures, so it draws fast.
import { blob, burst, dart, poly } from './hand/brushes.js';
import { lightFan } from './hand/chanter.js';
import { drawSpark, paintChestBox, paintChestLid } from './hand/props.js';
import { BURNS_FROM, fireOf, FLAMES, GLOWS_FROM, paintFlame, paintGlow, paintSpark, REACH, stillPose } from './hand/kindled.js';
import { lifeOf, liven } from './hand/life.js';
import { BEASTS, BEAST_POSES, beastPoseAt, paintBeast } from './hand/beasts.js';
import { HELPER_POSES, helperPoseAt, HELPERS, paintHelper } from './hand/helpers.js';
import { paintPose, paintTrail, poseAt, posesOf, SETS, TRAILS, trailAt } from './hand/poses.js';
import { paintWarrior, WARRIOR_LOOKS, WARRIOR_POSES, warriorPoseAt } from './hand/warriors.js';

// ---------- Colours ----------
const CREAM = '#fff6e0';
const GLOW = { amber: '255,184,72', violet: '176,120,255', cyan: '84,228,240', ember: '255,120,50', ice: '120,200,255', venom: '150,235,70' };

// The same number in always gives the same "random" number out.
const pick = (n) => { const v = Math.sin(n * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };

// ---------- Keeping painted parts ----------
const parts = {}; // name: { paint(ctx), room, around }. room: how far it may reach to the sides (110 if not given)
// around: [part, more]. It is as big as that part and a bit more, so it does not have to be measured
function addPart(name, part) {
  if (name in parts) throw new Error(`Two parts are called ${name}`);
  parts[name] = part;
}
const boxes = {}; // name: the space the part needs
const pictures = new Map(); // name and sharpness: the finished picture

const lights = new Map(); // colour: the picture of a soft light

const blank = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// When the graphics card resets (sleep, driver update), the browser empties every canvas and later says "restored".
// Then all kept pictures are thrown away, and painted again when they are next needed.
export function forgetPictures() {
  pictures.clear();
  lights.clear();
  for (const name in boxes) delete boxes[name];
}
// Every boss needs large pictures of its own. When they need too much memory, all go, so a phone never runs out of it. Called between two stages, and when a raid starts or ends.
const MOST_DOTS = 14e6; // every dot needs 4 bytes, so about 56 MB
export function tidyPictures() {
  const old = [...pictures.values()];
  if (old.reduce((sum, { width, height }) => sum + width * height, 0) <= MOST_DOTS) return;
  pictures.clear();
  for (const canvas of old) canvas.width = canvas.height = 0; // some phones only give the memory back this way
}
// Pictures that were already thrown away have no say any more, so one reset means painting everything only once.
function keep(map, key, canvas) {
  map.set(key, canvas);
  canvas.addEventListener('contextrestored', () => { if (map.get(key) === canvas) forgetPictures(); });
}

// Paints the part small and looks which pixels were used.
function measure(name) {
  if (parts[name].around) {
    const [other, more] = parts[name].around, { x, y, w, h } = (boxes[other] ??= measure(other));
    return { x: x - more, y: y - more, w: w + more * 2, h: h + more * 2 };
  }
  const half = parts[name].room ?? 110;
  const canvas = blank(half, half * 1.5);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(0.5, 0, 0, 0.5, half / 2, half);
  parts[name].paint(ctx);
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let [l, t, r, b] = [width, height, 0, 0];
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 3) continue;
    const x = ((i - 3) / 4) % width;
    const y = Math.floor((i - 3) / 4 / width);
    l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
  }
  return { x: l * 2 - half - 3, y: t * 2 - half * 2 - 3, w: (r - l) * 2 + 8, h: (b - t) * 2 + 8 };
}

const DUSK = '#5a2fb4';
// tint: 'white' for a flash, 'dusk' for the shadow of the rogue, where the drawing still shines through a little.
function picture(name, sharp, tint) {
  const key = `${name} ${sharp}${tint ? ` ${tint}` : ''}`;
  const made = pictures.get(key);
  if (made) return made;
  const box = (boxes[name] ??= measure(name));
  const canvas = blank(Math.ceil(box.w * sharp), Math.ceil(box.h * sharp));
  const ctx = canvas.getContext('2d');
  if (tint) {
    ctx.drawImage(picture(name, sharp), 0, 0);
    ctx.globalCompositeOperation = tint === 'dusk' ? 'source-atop' : 'source-in';
    if (tint === 'dusk') ctx.globalAlpha = 0.68;
    ctx.fillStyle = tint === 'dusk' ? DUSK : CREAM;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    ctx.setTransform(sharp, 0, 0, sharp, -box.x * sharp, -box.y * sharp);
    parts[name].paint(ctx);
  }
  keep(pictures, key, canvas);
  return canvas;
}

// Pictures have more dots than the screen needs, so turning them keeps them sharp. The steps are coarse,
// so a small stretch in a pose does not mean painting everything again.
function sharpness(ctx, size = 1) {
  const m = ctx.getTransform();
  const scale = Math.max(Math.hypot(m.a, m.b) * size, Math.hypot(m.c, m.d) * size, 0.6);
  const step = 2 ** (Math.ceil(Math.log2(scale / 1.12) * 2) / 2);
  return Math.min(step * 1.7, Math.max(step * 1.2, 4));
}

// One character for one frame. put() draws a part, at() moves and turns whatever is drawn inside it.
function puppet(ctx, flash = 0, sharp = sharpness(ctx), tint = '') {
  return {
    sharp,
    put(name) {
      const art = picture(name, sharp, tint);
      const { x, y } = boxes[name];
      ctx.drawImage(art, x, y, art.width / sharp, art.height / sharp);
      if (flash <= 0.02) return;
      const before = ctx.globalAlpha;
      ctx.globalAlpha = before * Math.min(1, flash);
      ctx.drawImage(picture(name, sharp, 'white'), x, y, art.width / sharp, art.height / sharp);
      ctx.globalAlpha = before;
    },
    at(x, y, turn, draw, sx = 1, sy = 1) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.scale(sx, sy);
      draw();
      ctx.restore();
    },
  };
}

// A soft light. The picture of each colour is made once and stretched.
export function glow(ctx, x, y, r, strength = 0.5, rgb = '242,184,75') {
  let light = lights.get(rgb);
  if (!light) {
    light = blank(128, 128);
    const c = light.getContext('2d');
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${rgb},1)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    keep(lights, rgb, light);
  }
  const before = ctx.globalAlpha;
  ctx.globalAlpha = before * Math.max(0, Math.min(1, strength));
  ctx.drawImage(light, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = before;
}

// ---------- Moving the heroes ----------
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const between = (a, b, t) => a + (b - a) * t;

// The heroes drawn by hand: every drawing of a hero is one finished picture. They do not turn, so they need fewer dots.
const HAND_SIZE = 0.8; // their size next to the others
for (const [look, heroes] of Object.entries(SETS)) for (const cls of Object.keys(heroes)) for (const pose of posesOf(cls)) {
  addPart(`${cls} ${look} ${pose}`, { paint: (c) => paintPose(c, cls, look, pose), room: 130 });
  addPart(`${cls} ${look} ${pose} kindled`, { paint: (c) => paintGlow(c, cls, look, pose), around: [`${cls} ${look} ${pose}`, REACH] });
}
for (const cls of Object.keys(TRAILS)) for (const part of [1, 2, 3]) addPart(`${cls} trail ${part}`, { paint: (c) => paintTrail(c, cls, part) });
for (let part = 0; part < FLAMES; part++) addPart(`kindled ${part}`, { paint: (c) => paintFlame(c, part) });
addPart('kindled spark', { paint: paintSpark });
// lit: the lanterns that burn on the weapon, see hand/kindled.js. The flames stand behind the hero, the light lies around the weapon.
function handHero(ctx, cls, look, pose, flash, trail = 0, sharp = sharpness(ctx, HAND_SIZE), { lit = 0, time = 0, calm = false } = {}) {
  ctx.save();
  ctx.scale(HAND_SIZE, HAND_SIZE);
  const k = puppet(ctx, flash, sharp * 0.6);
  if (lit >= BURNS_FROM) {
    const fire = puppet(ctx, 0, k.sharp);
    for (const [part, x, y, size] of fireOf(cls, look, pose, time, calm)) fire.at(x, y, 0, () => fire.put(`kindled ${part}`), size, size);
  }
  k.put(`${cls} ${look} ${pose}`);
  if (lit >= GLOWS_FROM) {
    const before = ctx.globalAlpha;
    ctx.globalAlpha = before * ((lit >= BURNS_FROM ? 0.9 : 0.75) + (calm ? 0 : Math.sin(time * 3) * 0.1));
    puppet(ctx, 0, k.sharp * 0.5).put(`${cls} ${look} ${stillPose(pose)} kindled`); // it is soft, so half as sharp is enough
    ctx.globalAlpha = before;
  }
  if (trail) puppet(ctx, 0, k.sharp).put(`${cls} trail ${trail}`);
  ctx.restore();
}

// swing (normal attack) and cast (skill): 1 just started, 0 finished. look: what they wear, from looks.js.
// calm: for people who asked for less motion. lit: the lanterns that burn on the weapon, 0 to 10.
export function drawHero(ctx, cls, { time = 0, walking = false, swing = 0, cast = 0, flash = 0, look = 'simple', calm = false, skill, hits, move, lit = 0 }) {
  const sharp = sharpness(ctx, HAND_SIZE); // before it is stretched, or one picture would be painted in several sizes
  ctx.save();
  liven(ctx, lifeOf({ time, swing, flash, walking, calm }), 1);
  handHero(ctx, cls, look, poseAt({ time, walking, swing, cast, cls, skill, hits, move }), flash, trailAt(cls, swing, hits), sharp, { lit, time, calm });
  ctx.restore();
}

// The shadow of the rogue: the same drawing, dark and violet.
export function drawTwin(ctx, cls, { time = 0, walking = false, swing = 0, hits, look = 'simple' }) {
  ctx.save();
  ctx.scale(HAND_SIZE, HAND_SIZE);
  puppet(ctx, 0, sharpness(ctx) * 0.6, 'dusk').put(`${cls} ${look} ${poseAt({ time, walking, swing, cast: 0, cls, hits })}`);
  ctx.restore();
}

// ---------- Fallen heroes ----------
// Knocked back in a small arc, then sitting there.
export function drawFallen(ctx, cls, since, time, look = 'simple') {
  const p = Math.min(1, since / 0.3);
  ctx.save();
  ctx.translate(-p * 6, -Math.sin(p * Math.PI) * 13);
  if (p < 1) ctx.rotate(-p * 0.35);
  handHero(ctx, cls, look, 'fallen', p < 1 ? 0.3 : 0);
  ctx.restore();
}

// ---------- The chest ----------
addPart('chest box', { paint: (c) => paintChestBox(c) });
addPart('chest lid', { paint: (c) => paintChestLid(c) });

// worn: how far it is broken, 0 to 1. Light comes through the seam, more with every hit.
export function drawChest(ctx, { worn = 0, flash = 0, time = 0 }) {
  const k = puppet(ctx, flash);
  glow(ctx, 0, -22, 40 + worn * 14, 0.35 + worn * 0.45 + Math.sin(time * 5) * 0.05, GLOW.amber);
  k.put('chest box');
  const gap = 1.5 + worn * 3;
  ctx.fillStyle = '#fff0b0';
  ctx.fillRect(-25, -25 - gap, 50, gap + 1);
  k.at(0, -25 - gap, 0, () => k.put('chest lid'));
  glow(ctx, 0, -26, 20 + worn * 14, worn * 0.7, GLOW.amber);
}

// t: 0 to 1. The lid flies away from the squad, light comes out, and everything fades.
// calm is for people who asked for less motion: the chest stands open and only fades.
export function drawOpenChest(ctx, t, calm = false) {
  const p = calm ? 0.3 : 1 - (1 - t) ** 3;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, (1 - t) * 2.5);
  const k = puppet(ctx);
  glow(ctx, 0, -28, 62, 0.9 * (1 - t), GLOW.amber);
  const light = ctx.createLinearGradient(0, -25, 0, -25 - p * 95);
  light.addColorStop(0, 'rgba(255,226,150,.6)');
  light.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.moveTo(-23, -25); ctx.lineTo(-23 - p * 14, -25 - p * 95); ctx.lineTo(23 + p * 14, -25 - p * 95); ctx.lineTo(23, -25); ctx.fill();
  if (calm) k.at(24, -30, 1.1, () => k.put('chest lid'));
  else k.at(p * 60, -28 - Math.sin(p * 2.6) * 62, p * 3.4, () => k.put('chest lid'));
  k.put('chest box');
  if (!calm) {
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI * (0.15 + 0.7 * pick(i));
      const far = p * (40 + 50 * pick(i + 20));
      drawSpark(ctx, Math.cos(a) * far, -26 + Math.sin(a) * far + t * t * 26, 7 * (1 - t) + 1, i % 3 ? '#f0a030' : '#ffd65a');
    }
  }
  ctx.restore();
}

// ---------- Monsters ----------
// Every pose is one finished picture.
const partOf = (kind, pose, state) => `hand ${kind} ${pose}${state && ` ${state}`}`;
for (const [kind, { scale, states = [''] }] of Object.entries(BEASTS)) for (const pose of Object.keys(BEAST_POSES)) for (const state of states) {
  addPart(partOf(kind, pose, state), { paint: (c) => paintBeast(c, kind, pose, state), room: scale > 1.2 ? 180 : 110 });
}

// Winding up to ring: it rises, swings wider and wider around its crown, and the cold light grows. far: 0 to 1.
function ring(ctx, { scale, hangs }, far, time, calm) {
  glow(ctx, 0, -hangs * scale * 0.55, 80 + far * 60, 0.35 + far * 0.6, GLOW.cyan);
  if (calm) return;
  ctx.translate(0, -far * 16 - hangs * scale);
  ctx.rotate(Math.sin(time * (5 + far * 5)) * (0.05 + far * 0.13));
  ctx.translate(0, hangs * scale);
}

// ringing: 0 to 1. shell, open: the looks of the bell. dazed: dizzy eyes and a limp body. Give it the same time every frame and it stands still.
export function drawMonster(ctx, kind, { time = 0, swing = 0, flash = 0, dazed = false, calm = false, ringing = 0, shell = false, open = false }) {
  // An attack: pull back a little, strike with the whole body, ease back.
  const p = 1 - swing;
  const reach = swing > 0 && !calm ? between(-0.32 * smooth(0, 0.14, p), 1, smooth(0.14, 0.32, p)) * (1 - smooth(0.46, 1, p)) : 0;
  const { scale, flies, states } = BEASTS[kind];
  const big = scale > 1.2;
  const sharp = sharpness(ctx) * (big ? 0.45 : 0.6); // before it is stretched
  const beat = (big ? 0.6 : 1) * (flies ? 2.6 : 1);
  ctx.save();
  ctx.translate(-reach * (big ? 14 : 11), flies && !dazed && !calm ? Math.round(Math.sin(time * 3) * 3) * (big ? 1.6 : 1) : 0);
  if (ringing) ring(ctx, BEASTS[kind], ringing, time, calm);
  liven(ctx, lifeOf({ time, swing, flash, weight: big ? 1.4 : 1, calm: calm || dazed }), -1);
  puppet(ctx, flash, sharp).put(partOf(kind, ringing && !dazed ? 'ready' : beastPoseAt({ time: time * beat, swing, dazed }), !states ? '' : open ? 'open' : shell ? 'shell' : ''));
  ctx.restore();
}

// ---------- Helpers ----------
// Burr and the toads. They fight for the heroes, so they face right.
for (const kind of Object.keys(HELPERS)) for (const pose of Object.keys(HELPER_POSES)) addPart(`helper ${kind} ${pose}`, { paint: (c) => paintHelper(c, kind, pose) });
export function drawHelper(ctx, kind, { time = 0, walking = false, swing = 0, flash = 0 }) {
  const reach = swing > 0 ? Math.sin(Math.min(1, (1 - swing) * 1.6) * Math.PI) : 0; // a short jump forward
  ctx.save();
  ctx.translate(reach * (kind === 'croaker' ? 10 : 7), -reach * 3);
  puppet(ctx, flash, sharpness(ctx) * (kind === 'croaker' ? 0.5 : 0.6)).put(`helper ${kind} ${helperPoseAt({ time, walking, swing })}`);
  ctx.restore();
}

// ---------- The warriors of the kingdom ----------
for (const kind of Object.keys(WARRIOR_LOOKS)) for (const pose of WARRIOR_POSES) addPart(`warrior ${kind} ${pose}`, { paint: (c) => paintWarrior(c, kind, pose) });
export function drawWarrior(ctx, kind, { time = 0, walking = false, swing = 0, flash = 0 }) {
  ctx.save();
  ctx.scale(HAND_SIZE, HAND_SIZE);
  puppet(ctx, flash, sharpness(ctx) * 0.6).put(`warrior ${kind} ${warriorPoseAt({ time, walking, swing })}`);
  ctx.restore();
}

// ---------- Normal attacks that fly ----------
const PEBBLE = ['#25243e', '#64617e', '#a9a3b0', '#ebe4d0', '#ffffff'];
const SHOTS = { bolt: ['#22335c', '#4d74ac', '#8dbbe8', '#d3ecff', '#ffffff'], spore: ['#20480c', '#4a9a14', '#8edc28', '#d8ff66', '#ffffff'], arrow: ['#1c4a10', '#4a9420', '#86d63a', '#d6fb7e', '#ffffff'], star: ['#2a1168', '#5e30b8', '#9a62f4', '#d6b8ff', '#ffffff'] };
export function drawShot(ctx, shot, time) {
  if (shot.kind === 'arrow') {
    glow(ctx, 4, 0, 16, 0.5, '205,255,70');
    dart(ctx, 14, 0, 0, 26, SHOTS.arrow, 26);
  } else if (shot.kind === 'stone') {
    blob(ctx, 0, 0, 7.4, 7.4, PEBBLE[0]); blob(ctx, 0, 0, 6, 6, PEBBLE[2]); blob(ctx, -1.6, -1.8, 3.2, 2.8, PEBBLE[3]);
  } else if (shot.kind === 'ball') { // of the cannon, with a glowing fuse
    glow(ctx, 0, 0, 26, 0.7, GLOW.ember);
    blob(ctx, 0, 0, 11.6, 11.6, '#141226'); blob(ctx, 0, 0, 10, 10, '#34365a'); blob(ctx, -3, -3.4, 4.4, 3.8, '#7078a0');
  } else if (shot.kind === 'fan') { // the Chanter: a spinning fan of light
    glow(ctx, 0, 0, 24, 0.7, GLOW.amber);
    poly(ctx, [[-34, 0], [-4, -7], [-4, 7]], '#d88a1c'); poly(ctx, [[-26, 0], [-4, -4.500], [-4, 4.500]], '#fff0a8');
    lightFan(ctx, 0, 0, 0.46, time * 24, 1.2);
  } else if (shot.kind === 'bolt') {
    glow(ctx, 0, 0, 18, 0.5, GLOW.ice);
    dart(ctx, 15, 0, 0, 20, SHOTS.bolt, 22);
  } else if (shot.kind === 'spore') {
    const k = Math.floor(time * 14) % 2;
    for (const [x, y, size] of [[-13, 2, 4], [-22, -3, 3], [-30, 2, 2]]) { blob(ctx, x, k ? y : -y, size + 1.2, size + 1.2, SHOTS.spore[0]); blob(ctx, x, k ? y : -y, size, size, SHOTS.spore[2]); }
    glow(ctx, 0, 0, 22, 0.7, GLOW.venom);
    burst(ctx, 0, 0, 13, 8, [SHOTS.spore[0], SHOTS.spore[2]], k * 0.4, 0.6, 1);
    blob(ctx, 0, 0, 6.5, 6.5, SHOTS.spore[3]); blob(ctx, 1.5, -1.8, 2.6, 2.4, '#ffffff');
  } else { // the mage: a splinter of moonlight
    const k = Math.floor(time * 14) % 2;
    glow(ctx, 0, 0, 24, 0.8, GLOW.violet);
    poly(ctx, [[-32 - k * 6, 0], [-4, -8.5], [-4, 8.5]], SHOTS.star[1]);
    poly(ctx, [[-23, 0], [-4, -5.5], [-4, 5.5]], SHOTS.star[2]);
    burst(ctx, 0, 0, 13, 4, [SHOTS.star[0], SHOTS.star[3], SHOTS.star[4]], k * 0.4, 0.5, 1);
  }
}
