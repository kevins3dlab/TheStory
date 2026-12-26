// The picture of a siege: a camp from above, everybody who fights, and the effects. It only shows what rules/siege.js says.
// The land, the buildings and the walls are painted once and kept. A frame only puts them in their places, so it stays smooth on a phone.
import { CLASSES } from '../data/classes.js';
import { LAND } from '../data/kingdom.js';
import { lookAt } from '../data/looks.js';
import { SIEGE } from '../data/siege.js';
import { ULTIMATES } from '../data/ultimates.js';
import { buildingOf } from '../rules/kingdom.js';
import { mayDeploy } from '../rules/siege.js';
import { isOutside } from '../rules/siege-path.js';
import { drawPart, partOf, visualOf } from './effects.js';
import { blob, burst, flame, hoop, out, pick, puff } from './hand/brushes.js';
import { DUST, FIRE, paintCracks, paintFlag, paintItem, paintRuin, SMOKE } from './hand/camp.js';
import { litOf } from './hand/kindled.js';
import { drawBuilding, tallOf } from './hand/town.js';
import { U } from './hand/town-kit.js';
import { paintBell, paintChant, paintEcho, paintEncore, paintRung, paintTune, paintVerse, paintVoice } from './hand/skills-chanter.js';
import { ULTS } from './hand/ultimates.js';
import { paintLand, putLand } from './kingdom-paint.js';
import { panned, toLand, toScreen, viewOf, zoomed } from './kingdom-view.js';
import { CRIT, critical, label, number } from './letters.js';
import { drawFallen, drawHelper, drawHero, drawShot, drawWarrior, glow, tidyPictures } from './sprites.js';

const HERO = 0.034, WARRIOR = 0.026; // their size, for each dot of half a place
const EFFECT = 0.026; // the same for the effects, which were drawn for the stages
const SWING = 0.42, CAST = 0.6, FLASH = 0.16; // seconds
export const ITEM_NAMES = { lantern: 'Healing Lantern', horn: 'War Horn' };
const MOST_EFFECTS = 60, MOST_NUMBERS = 26;
const RING = { fighter: '#ffc93a', rogue: '#ff6a9a', mage: '#b48cff', archer: '#8ae05a', berserker: '#7cc4ff', witch: '#c8f050', hunter: '#8fe0ff', monk: '#5af0d0', chanter: '#ffa84a' };

export const startHalf = (width) => Math.min(30, Math.max(9.5, width / 40));
export const layoutOf = (siege) => {
  const { x, y } = siege.buildings.find((one) => one.kind === 'hall');
  return { hall: { x, y }, things: siege.buildings.map((one) => ({ id: one.kind === 'hall' ? 'hall' : one.id, x: one.x, y: one.y, size: one.size })), walls: siege.walls.map((one) => [one.x, one.y]) };
};
// How broken something looks: 0 whole, 1 cracked, 2 burning. The same steps as the event `crack`.
export const brokenAt = ({ hp, maxHp }) => (hp / maxHp <= 0.33 ? 2 : hp / maxHp <= 0.66 ? 1 : 0);
// Everything that stands, from the back to the front. Whoever walks beside a building is in front of it or behind it by where its middle is.
export function sorted(siege, places) {
  const deep = (one) => (one.size ? one.x + one.y + one.size : one.x + one.y);
  const things = [...siege.buildings, ...siege.walls.map((one) => ({ ...one, size: 1, wall: true }))].map((one) => ({ kind: 'thing', one, deep: one.fallen ? -1 : deep(one) }));
  const units = siege.units.map((one) => ({ kind: 'unit', one, at: places.get(one.id) ?? one })).filter(({ one }) => !one.down || one.cls).map((all) => ({ ...all, deep: all.at.x + all.at.y }));
  return [...things, ...units].sort((a, b) => a.deep - b.deep);
}

export function createSiegeView(canvas) {
  const ctx = canvas.getContext('2d');
  const land = document.createElement('canvas');
  const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let kept = new Map(), sharp = 0, landFor = '', sharpIn = 0;
  let view = null, camp = '', joins = [];
  let places = new Map(), motion = new Map(), looks = new Map(); // of each unit: where it is shown, how far through a swing it is, and to which side it looks
  let effects = [], numbers = [], shots = [], banner = null, dark = null;
  let time = 0, shake = 0, rung = 0; // rung: the bell of the Chanter still swings
  const lost = () => { kept = new Map(); landFor = ''; };
  for (const one of [canvas, land]) one.addEventListener('contextrestored', lost);

  const calm = () => lessMotion.matches;
  const add = (effect) => { effects.push({ age: 0, ...effect }); if (effects.length > MOST_EFFECTS) effects.shift(); };
  const moving = (id) => { if (!motion.has(id)) motion.set(id, { swing: 0, cast: 0, flash: 0, big: 0, skill: '', hits: 0 }); return motion.get(id); };
  const sideTo = (a, b) => Math.sign(b.x - b.y - (a.x - a.y)) || 1; // to which side something lies on the screen

  // ---------- pictures ----------

  // A canvas around something of this size. draw(ctx) draws in the units of town-kit.js, with the back corner at (0, 0).
  function keep(looks, size, tall, draw) {
    if (kept.has(looks)) return kept.get(looks);
    const wide = size + 0.9, high = tall + 0.9;
    const el = document.createElement('canvas');
    Object.assign(el, { width: Math.ceil(wide * 2 * sharp), height: Math.ceil((high + wide) * sharp) });
    el.addEventListener('contextrestored', lost);
    draw(el.getContext('2d'), { half: sharp, at: (x, y, up = 0) => [(wide + x - y) * sharp, (high + (x + y) / 2 - up) * sharp] }, (c) => { c.translate(wide * sharp, high * sharp); c.scale(sharp / U, sharp / U); });
    const picture = { el, wide, high, w: el.width / sharp, h: el.height / sharp };
    kept.set(looks, picture);
    return picture;
  }
  function pictureOf(one, seed) {
    if (one.fallen) return keep(`ruin ${one.size} ${one.wall ? `wall ${seed % 4}` : seed}`, one.size, 1, (c, _, scale) => { scale(c); paintRuin(c, one.size, seed % 4 + (one.wall ? 0 : seed), one.wall); });
    const b = buildingOf(one.wall ? 'wall' : one.kind), how = brokenAt(one), tall = tallOf(b, one.wall ? camp.wallLevel : one.level);
    const state = one.wall ? { level: camp.wallLevel, joins: joins[seed] } : { level: one.level };
    return keep(`${b.id} ${how} ${JSON.stringify(state)}`, b.size, tall, (c, at, scale) => {
      drawBuilding(c, at, b, { x: 0, y: 0 }, state);
      if (how) { c.save(); scale(c); paintCracks(c, b.size, tall, how, seed + 1); c.restore(); }
    });
  }
  function put(picture, x, y, dots) {
    const [sx, sy] = toScreen(view, x, y), { half } = view;
    if (sx < -picture.wide * half || sx > view.width + picture.wide * half || sy < -picture.wide * half || sy > view.height + picture.high * half) return;
    const snap = (n) => Math.round(n * dots) / dots;
    ctx.drawImage(picture.el, snap(sx - picture.wide * half), snap(sy - picture.high * half), picture.w * half, picture.h * half);
  }

  // ---------- what happened ----------

  function tell(siege, events) {
    const unitOf = (id) => (id[0] === 'u' ? siege.units[+id.slice(1)] : null);
    const heroOf = (cls) => siege.units.find((unit) => unit.cls === cls);
    for (const e of events) {
      if (e.type === 'shot') {
        const unit = unitOf(e.from);
        if (unit) swing(unit);
        const kind = unit?.kind === 'slinger' ? 'stone' : unit ? CLASSES[unit.cls]?.shot : e.by === 'cannon' ? 'ball' : 'arrow';
        const up = unit ? 0.9 : tallOf(buildingOf(e.by), 1) * 0.86;
        shots.push({ kind, x: e.x, y: e.y, up, toX: e.toX, toY: e.toY, toUp: unit ? 0.8 : e.by === 'cannon' ? 0.2 : 0.9, age: 0, life: e.time, high: e.by === 'cannon' ? 2.4 : kind === 'stone' ? 1.2 : 0.25 });
        if (e.by === 'cannon') add({ kind: 'puff', x: e.x + 0.5, y: e.y + 1, up: 1.1, life: 0.5, size: 9 });
      } else if (e.type === 'hit') hit(siege, e, unitOf(e.id));
      else if (e.type === 'fall') { if (!unitOf(e.id).cls) add({ kind: 'gone', x: e.x, y: e.y, life: 0.5 }); else say(e, 'Down!', '#ffb0a0'); }
      else if (e.type === 'crack') add({ kind: 'dust', ...middle(siege, e.id), life: 0.6, size: 0.6 });
      else if (e.type === 'crumble') {
        const at = middle(siege, e.id);
        add({ kind: 'dust', ...at, life: 0.9, size: at.size });
        if (e.id[0] === 'b') shake = Math.max(shake, at.size > 2 ? 1 : 0.45);
      } else if (e.type === 'skill') {
        Object.assign(moving(heroOf(e.cls).id), { cast: 1, skill: e.id });
        const dir = sideTo(e, { x: e.toX, y: e.toY });
        looks.set(heroOf(e.cls).id, dir);
        const [a, b] = [toScreen(view, e.x, e.y), toScreen(view, e.toX, e.toY)];
        const far = Math.hypot(a[0] - b[0], a[1] - b[1]) / (view.half * EFFECT);
        skillEffect(e.id, 'cast', { x: e.x, y: e.y, dir, far });
        if (partOf(e.id, 'shot') && far > 20) add({ kind: 'skill', part: 'shot', skill: e.id, x: e.x, y: e.y, toX: e.toX, toY: e.toY, dir, far, life: 0.22 });
        skillEffect(e.id, 'hit', { x: e.toX, y: e.toY, dir, n: 0, radius: Math.max(40, e.radius * SIEGE.place), age: -0.18 });
      } else if (e.type === 'ultimate') {
        const id = heroOf(e.cls).id;
        Object.assign(moving(id), { big: e.time, cast: 1, skill: '' });
        looks.set(id, sideTo(e, { x: e.toX, y: e.toY }));
        banner = { words: `${ULTIMATES[e.id].name}!`, age: 0, life: 1.6 };
        dark = { night: ULTS[e.id].night, left: Math.min(3, e.time), far: 0 };
      } else if (e.type === 'ulthit') {
        const { life, shake: jolt = 0 } = ULTS[e.id];
        add({ kind: 'ult', ...e, type: undefined, radius: Math.max(60, e.radius * SIEGE.place), life });
        if (e.last || ULTIMATES[e.id].count === 1) shake = Math.max(shake, jolt);
      } else if (e.type === 'item') {
        add({ kind: e.item === 'horn' ? 'call' : 'light', x: e.x, y: e.y, life: 0.7, size: e.radius });
        banner = { words: ITEM_NAMES[e.item], age: 0, life: 1.4, lantern: true };
      } else if (e.type === 'zoneheal') { if (unitOf(e.at)?.cls) say({ ...e, id: e.at }, `+${e.amount}`, '#8df08a', 13); else add({ kind: 'spark', x: e.x, y: e.y, life: 0.5 }); }
      else if (e.type === 'wallbreak') { add({ kind: 'blast', x: e.x, y: e.y, life: 0.6 }); add({ kind: 'dust', x: e.x, y: e.y, up: 0.3, life: 0.8, size: 1 }); shake = Math.max(shake, 0.4); }
      else if (e.type === 'bell') { rung = 1; add({ kind: 'rung', x: e.x, y: e.y, life: 0.6, size: Math.max(50, (e.radius || 0) * SIEGE.place * 0.76) }); }
      else if (e.type === 'echo') add({ kind: 'echo', x: e.x, y: e.y, up: 0.8, life: 0.45 });
      else if (e.type === 'encore') add({ kind: 'encore', x: e.toX, y: e.toY, life: 0.9 });
      else if (e.type === 'rhythm') add({ kind: 'light', x: e.x, y: e.y, life: 0.7 });
      else if (e.type === 'heal') say(e, `+${e.amount}`, '#8df08a', 15);
      else if (e.type === 'lantern') banner = { words: e.n === 1 ? 'First lantern!' : e.n === 2 ? 'Second lantern!' : 'All three lanterns!', age: 0, life: 1.8, lantern: true };
    }
  }
  const middle = (siege, id) => {
    const one = (id[0] === 'w' ? siege.walls : siege.buildings)[+id.slice(1)], size = one.size ?? 1;
    return { x: one.x + size / 2, y: one.y + size / 2, size, up: 0.4 };
  };
  const swing = (unit) => { const m = moving(unit.id); if (m.swing < 0.35) { m.swing = 1; m.hits++; } };
  function skillEffect(skill, part, d) { if (partOf(skill, part) || partOf(skill, `${part}Under`)) add({ kind: 'skill', skill, part, tune: camp.chant?.id, life: visualOf(skill).life, ...d }); }

  function hit(siege, e, unit) {
    if (unit) { // one of us
      moving(unit.id).flash = 1;
      if (e.radius) add({ kind: 'blast', x: e.x, y: e.y, life: 0.45, only: `${e.radius}` });
      if (unit.cls && !e.dodged) say(e, `-${e.amount}`, '#ff9a8a', 14);
      return;
    }
    // Blows on the same building soon after each other become one number that grows, or nobody could read them.
    const last = numbers.findLast((one) => one.id === e.id && one.age < 0.4 && one.crit === e.crit);
    if (last) { last.sum += e.amount; last.words = shortNumber(last.sum); last.age = Math.min(last.age, 0.12); return; }
    if (e.id[0] === 'w' && !e.crit && numbers.length > 8) return;
    say(e, shortNumber(e.amount), e.crit ? CRIT.color : '#fff3d6', e.crit ? 21 : 16, e.crit);
  }
  function say({ id, x, y, amount = 0 }, words, color, size = 16, crit = false) {
    numbers.push({ id, x, y, up: id[0] === 'b' ? 1.7 : 1.5, words, sum: amount, color, size, crit, age: 0, life: 0.95, by: (pick(numbers.length + x * 7) - 0.5) * 0.8 });
    if (numbers.length > MOST_NUMBERS) numbers.shift();
  }

  // ---------- one frame ----------

  function move(siege, dt) {
    time += dt;
    shake = Math.max(0, shake - dt * 2.6);
    rung = Math.max(0, rung - dt * 2);
    for (const list of [effects, numbers, shots]) for (const one of list) one.age += dt;
    effects = effects.filter((one) => one.age < one.life);
    numbers = numbers.filter((one) => one.age < one.life);
    for (const one of shots) if (one.age >= one.life && one.kind === 'ball') add({ kind: 'blast', x: one.toX, y: one.toY, life: 0.5 });
    shots = shots.filter((one) => one.age < one.life);
    if (banner && (banner.age += dt) > banner.life) banner = null;
    if (dark) { dark.left -= dt; dark.far = Math.min(1, Math.max(0, dark.far + (dark.left > 0 ? dt : -dt) * 5)); if (dark.left <= 0 && !dark.far) dark = null; }
    const soft = Math.min(1, dt * 14);
    for (const unit of siege.units) {
      const m = moving(unit.id), at = places.get(unit.id);
      if (!at) places.set(unit.id, { x: unit.x, y: unit.y, since: 0 });
      else { at.x += (unit.x - at.x) * soft; at.y += (unit.y - at.y) * soft; }
      if (unit.act === 'attack' && m.cd !== undefined && unit.cd > m.cd + 0.05) swing(unit); // a new blow has begun
      m.cd = unit.cd;
      m.swing = Math.max(0, m.swing - dt / SWING); m.cast = Math.max(0, m.cast - dt / CAST); m.flash = Math.max(0, m.flash - dt / FLASH); m.big = Math.max(0, m.big - dt);
      if (unit.down) places.get(unit.id).since += dt;
      const side = Math.cos(unit.face) - Math.sin(unit.face); // to the right on the screen
      if (Math.abs(side) > 0.25 && unit.act !== 'idle' && m.cast <= 0) looks.set(unit.id, Math.sign(side));
    }
  }

  // events: from takeSiegeEvents. chosen: a group waits to be put down, so the places for it are shown. cursor: the place of the keyboard, or null.
  function draw(siege, events, dt, { chosen = null, cursor = null, cleared = 0 } = {}) {
    const [width, height] = [canvas.clientWidth, canvas.clientHeight], dots = Math.min(3, window.devicePixelRatio || 1);
    if (!width || !height) return;
    if (camp !== siege) open(siege);
    if (!view || view.width !== width || view.height !== height) {
      const at = view ? { half: view.half, ...centre() } : { half: startHalf(width), x: LAND / 2 + 0.6, y: LAND / 2 + 0.6 };
      view = viewOf(width, height, at);
    }
    const size = { width: Math.round(width * dots), height: Math.round(height * dots) };
    if (canvas.width !== size.width || canvas.height !== size.height) Object.assign(canvas, size);
    if (landFor !== `${dots}`) {
      paintLand(land, layoutOf(siege), Math.min(dots, 2));
      const c = land.getContext('2d'); // the land of the robbers: dusty and warm
      c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#f2d6b8'; c.fillRect(0, 0, land.width, land.height); c.restore();
      landFor = `${dots}`;
    }
    sharpIn -= dt;
    if (sharp !== view.half * dots && (sharpIn <= 0 || !sharp)) { kept = new Map(); sharp = view.half * dots; }

    move(siege, dt);
    tell(siege, events);
    ctx.setTransform(dots, 0, 0, dots, 0, 0);
    ctx.globalAlpha = 1;
    ctx.save();
    if (shake && !calm()) ctx.translate(Math.sin(time * 71) * shake * 5, Math.cos(time * 57) * shake * 4);
    putLand(ctx, land, view);
    if (chosen) drawZone(siege);
    if (dark && !calm()) { ctx.fillStyle = `rgba(${dark.night[0]},${dark.night[1] * dark.far * 0.8})`; ctx.fillRect(-9, -9, width + 18, height + 18); }
    for (const unit of siege.units) if (unit.cls && !unit.down) ringUnder(unit);
    for (const zone of siege.zones ?? []) drawField(zone);
    drawEffects(true);
    const all = sorted(siege, places);
    const hall = siege.buildings.find((one) => one.kind === 'hall');
    let flag = !hall.fallen && siege.camp !== 'home'; // robbers show their flag
    const flagAt = [hall.x - 0.55, hall.y + hall.size + 0.35];
    for (const { kind, one, at, deep } of all) {
      if (flag && deep > flagAt[0] + flagAt[1]) { drawFlag(flagAt, dots); flag = false; }
      if (kind === 'unit') drawUnit(one, at, cleared);
      else {
        put(pictureOf(one, +one.id.slice(1)), one.x, one.y, dots);
        if (!one.fallen && !one.wall) drawState(one);
      }
    }
    if (flag) drawFlag(flagAt, dots);
    const singer = siege.chant && siege.units.find((unit) => unit.cls === 'chanter' && !unit.down);
    if (singer) { const at = places.get(singer.id); put2(at.x, at.y, 0, view.half * HERO, () => { ctx.translate(0, -112); paintChant(ctx, siege.chant, calm() ? 0 : time); if (siege.voice > 0) paintVoice(ctx, calm() ? 0 : time, siege.voice); }); }
    for (const { kind, one, at } of all) bar(one, kind === 'unit' ? at : null);
    for (const zone of siege.zones ?? []) drawItem(zone);
    if (siege.bell) { const { x, y, left, all } = siege.bell; put2(x, y, 2.6, view.half * 0.036, () => paintBell(ctx, calm() ? 0 : time, Math.max(0, Math.min(1, (all - left) * 4, left * 3)), calm() ? 0 : rung)); }
    for (const one of shots) drawFlying(one);
    drawEffects(false);
    for (const one of numbers) drawNumber(one);
    if (cursor) drawCursor(siege, cursor);
    ctx.restore();
    if (banner) drawBanner(width);
  }

  const put2 = (x, y, up, scale, draw) => { ctx.save(); ctx.translate(...toScreen(view, x, y, up)); ctx.scale(scale, scale); draw(); ctx.restore(); };

  function drawFlag([x, y], dots) { const wave = calm() ? 0 : Math.floor(time * 3) % 2; put(keep(`flag ${wave}`, 2, 3.4, (c, _, scale) => { scale(c); paintFlag(c, wave); }), x, y, dots); }

  // Smoke and fire over a building that is nearly gone, and stars over a tower that cannot shoot.
  function drawState(one) {
    const how = brokenAt(one), at = [one.x + one.size / 2, one.y + one.size / 2], k = view.half * 0.034;
    if (how === 2) for (let i = 0; i < 2; i++) {
      const s = pick(+one.id.slice(1) * 3 + i) - 0.5, t = calm() ? 0.4 : (time * 0.7 + i * 0.5) % 1;
      put2(at[0] + s * one.size * 0.6, at[1] + 0.2, 0.9, k, () => {
        ctx.globalAlpha = 1 - t; puff(ctx, s * 16, -20 - t * 46, 6 + t * 11, SMOKE); ctx.globalAlpha = 1;
        flame(ctx, s * 12, 0, 24 + (calm() ? 0 : Math.sin(time * 13 + i * 2) * 4), 9, FIRE, s * 6);
      });
    }
    if (one.still > 0) put2(at[0], at[1], tallOf(buildingOf(one.kind), one.level) + 0.2, k, () => { for (let i = 0; i < 3; i++) { const a = time * 4 + i * 2.1; burst(ctx, Math.cos(a) * 20, Math.sin(a) * 7, 8, 5, ['#6a4a10', '#ffd65a', '#fff6d0'], a, 0.45, 1); } });
  }

  // A healing lantern or a war horn: its ground, and the thing itself over it. The ground is a circle on the land, so it is flat on the screen.
  const FIELD = { lantern: ['255,214,90', '#ffe28a'], horn: ['255,110,50', '#ffb070'] };
  function drawField({ kind, x, y, radius, left, all }) {
    const [glowing, line] = FIELD[kind], [sx, sy] = toScreen(view, x, y), wide = radius * view.half * Math.SQRT2, fade = Math.min(1, left * 2, (all - left) * 5 + 0.2);
    ctx.save(); ctx.globalAlpha = fade; ctx.translate(sx, sy); ctx.scale(1, 0.5);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, wide);
    g.addColorStop(0, `rgba(${glowing},.6)`); g.addColorStop(0.75, `rgba(${glowing},.26)`); g.addColorStop(1, `rgba(${glowing},.12)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, wide, 0, 7); ctx.fill();
    ctx.strokeStyle = line; ctx.lineWidth = 3; ctx.stroke();
    if (!calm()) { const t = (time * (kind === 'horn' ? 1.4 : 0.6)) % 1; ctx.globalAlpha = fade * (1 - t); ctx.beginPath(); ctx.arc(0, 0, wide * t, 0, 7); ctx.stroke(); }
    ctx.restore();
  }
  function drawItem({ kind, x, y, left, all }) {
    const age = all - left, drop = calm() ? 0 : Math.max(0, 1 - age * 4) ** 2 * 60, sway = calm() ? 0 : Math.sin(time * 3) * 2;
    put2(x, y, 0, view.half * 0.036, () => {
      ctx.globalAlpha = Math.min(1, left * 2);
      blob(ctx, 0, 0, 20, 8, 'rgba(20,26,50,.35)');
      glow(ctx, 0, -30, 60, 0.7, FIELD[kind][0]);
      ctx.translate(0, -8 - drop + sway); paintItem(ctx, kind);
      ctx.globalAlpha = 1;
    });
  }

  function ringUnder(unit) {
    const at = places.get(unit.id);
    if (unit.cls === 'chanter' && camp.verse > 0) put2(at.x, at.y, 0, view.half * HERO, () => paintVerse(ctx, calm() ? 0 : time, Math.min(1, camp.verse * 2))); // under everybody, so nobody is hidden
    put2(at.x, at.y, 0, view.half * 0.03, () => {
      if (unit.hot || moving(unit.id).big) glow(ctx, 0, -20, 70, 0.75, unit.hot ? '255,70,60' : '255,220,120');
      ctx.beginPath(); ctx.ellipse(0, 0, 25, 12, 0, 0, 7);
      ctx.fillStyle = 'rgba(20,26,50,.32)'; ctx.fill();
      ctx.lineWidth = 3.4; ctx.strokeStyle = RING[unit.cls] ?? '#ffffff'; ctx.stroke();
      if (camp.chant) paintTune(ctx, camp.chant.id, calm() ? 0 : time, camp.chant.full > 0);
    });
  }

  function drawUnit(unit, at, cleared) {
    const m = moving(unit.id), dir = looks.get(unit.id) ?? (unit.x - unit.y < 0 ? 1 : -1);
    const d = { time: calm() ? 0 : time + pick(+unit.id.slice(1)) * 3, walking: unit.act === 'walk', swing: m.swing, flash: m.flash * 0.8 };
    put2(at.x, at.y, 0, view.half * (unit.cls ? HERO : WARRIOR), () => {
      if (!unit.cls) blob(ctx, 0, 0, unit.kind === 'croaker' ? 34 : 17, unit.kind === 'croaker' ? 14 : 7, 'rgba(20,26,50,.3)');
      ctx.scale(dir, 1);
      const look = lookAt(cleared).id;
      if (unit.down) { ctx.globalAlpha = 0.75; drawFallen(ctx, unit.cls, at.since, 0, look); ctx.globalAlpha = 1; return; }
      if (unit.cls) {
        drawHero(ctx, unit.cls, { ...d, look, cast: m.big > 0 ? 0.5 : m.cast, skill: m.skill, hits: m.hits, calm: calm(), lit: litOf(camp.squad.find((one) => one.cls === unit.cls)) });
        if (unit.guard) { ctx.scale(0.8, 0.8); const { id } = unit.guard; if (id && partOf(id, 'aura')) drawPart(ctx, id, 'aura', { t: 0, time: calm() ? 0 : time }); else hoop(ctx, 0, -32, 34, 40, 4, ['#1a4c8a', '#4aa0e8', '#a8dcff', '#d8f2ff', '#ffffff']); }
      } else if (unit.owner) drawHelper(ctx, unit.kind, d);
      else drawWarrior(ctx, unit.kind, d);
    });
  }

  // HP over whatever is hurt. at: only for units.
  function bar(one, at) {
    if (one.fallen || one.down || one.hp >= one.maxHp) return;
    if (one.wall && !(one.hp < one.maxHp * 0.98)) return;
    const size = one.size ?? 0, b = at ? null : buildingOf(one.wall ? 'wall' : one.kind);
    const [x, y] = at ? toScreen(view, at.x, at.y, one.cls ? 3 : 2.5) : toScreen(view, one.x + size / 2, one.y + size / 2, tallOf(b, one.level) + 0.25);
    const wide = at ? (one.cls ? 26 : 16) : one.wall ? 16 : 22 + size * 8, high = at && !one.cls ? 3 : 4;
    ctx.fillStyle = '#1a1028'; ctx.fillRect(x - wide / 2 - 1, y - 1, wide + 2, high + 2);
    const part = Math.max(0, one.hp / one.maxHp);
    ctx.fillStyle = at ? (part < 0.35 ? '#ff6a4a' : '#6fdc6a') : '#ff8a4a';
    ctx.fillRect(x - wide / 2, y, wide * part, high);
  }

  function drawFlying(one) {
    const t = one.age / one.life, x = one.x + (one.toX - one.x) * t, y = one.y + (one.toY - one.y) * t;
    const rise = (at) => one.up + (one.toUp - one.up) * at + Math.sin(at * Math.PI) * one.high;
    const a = toScreen(view, x, y, rise(t)), next = Math.min(1, t + 0.04);
    const b = toScreen(view, one.x + (one.toX - one.x) * next, one.y + (one.toY - one.y) * next, rise(next));
    ctx.save(); ctx.translate(...a); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); const k = view.half * 0.028; ctx.scale(k, k);
    if (one.kind) drawShot(ctx, one, time);
    ctx.restore();
  }

  function drawEffects(under) {
    for (const e of effects) {
      if (e.age < 0) continue;
      const t = e.age / e.life;
      if (e.kind === 'skill') {
        const far = e.toX === undefined ? 0 : t;
        put2(e.x + ((e.toX ?? e.x) - e.x) * far, e.y + ((e.toY ?? e.y) - e.y) * far, 0, view.half * EFFECT, () => drawPart(ctx, e.skill, under ? `${e.part}Under` : e.part, { ...e, x: 0, y: 0, t, time }, calm()));
      } else if (under) continue;
      else if (e.kind === 'ult') put2(e.x, e.y, 0, view.half * EFFECT, () => ULTS[e.id].hit(ctx, { ...e, x: 0, y: 0 }, calm() ? 0.4 : t));
      else put2(e.x, e.y, e.up ?? 0, view.half * 0.034, () => SMALL[e.kind](e, calm() ? 0.45 : t));
    }
  }
  const SMALL = {
    rung: (e, t) => paintRung(ctx, t, 76, e.size),
    echo: (e, t) => paintEcho(ctx, t),
    encore: (e, t) => paintEncore(ctx, t),
    light: (e, t) => { glow(ctx, 0, -20, 130 * out(t), 0.8 * (1 - t), '255,220,110'); hoop(ctx, 0, 0, 80 * out(t), 40 * out(t), 7 * (1 - t) + 0.5, ['#8a4408', '#ffb42a', '#ffd76a', '#fff2b8', '#ffffff']); },
    call: (e, t) => { for (let i = 0; i < 3; i++) { const q = out(Math.max(0, Math.min(1, t * 1.4 - i * 0.2))); if (q) hoop(ctx, 0, -10, 90 * q, 45 * q, 8 * (1 - q) + 0.5, FIRE); } },
    spark: (e, t) => { ctx.globalAlpha = 1 - t; for (let i = 0; i < 3; i++) burst(ctx, (i - 1) * 11, -20 - t * 26 - pick(i) * 10, 5, 4, ['#1f6a2a', '#7ff08a', '#e4ffd8'], 0, 0.4, 0.5); ctx.globalAlpha = 1; },
    puff: (e, t) => { ctx.globalAlpha = 1 - t; for (let i = 0; i < 3; i++) puff(ctx, -8 - i * 6 * out(t), 3 + i * 4 - t * 18, e.size * (0.6 + t), SMOKE); ctx.globalAlpha = 1; },
    gone: (e, t) => { ctx.globalAlpha = 1 - t; for (let i = 0; i < 4; i++) puff(ctx, (i - 1.5) * 13 * out(t), -14 - pick(i) * 18 - t * 16, 10 * (1 - t * 0.6), DUST); ctx.globalAlpha = 1; },
    dust: (e, t) => {
      const far = out(t) * 30 * e.size;
      ctx.globalAlpha = Math.min(1, (1 - t) * 2);
      for (let i = 0; i < 6; i++) { const a = i * 1.05; puff(ctx, Math.cos(a) * far, 14 - Math.abs(Math.sin(a)) * far * 0.7 - t * 14, (9 + pick(i) * 7) * (0.6 + e.size * 0.25) * (1 - t * 0.5), DUST); }
      for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.1 + 0.8 * pick(i + 3)); blob(ctx, Math.cos(a) * far * 1.5, Math.sin(a) * far * 1.6 + t * t * 46, 3.4, 2.8, i % 2 ? '#5a5874' : '#8f5c40'); }
      ctx.globalAlpha = 1;
    },
    blast: (e, t) => {
      glow(ctx, 0, -8, 70, 0.8 * (1 - t), '255,140,50');
      hoop(ctx, 0, 0, 44 * out(t), 21 * out(t), 6 * (1 - t) + 0.5, FIRE);
      if (t < 0.45) burst(ctx, 0, -8, 34 * (0.6 + t), 9, [FIRE[0], FIRE[2], FIRE[4]], 0.3, 0.4, 0.8);
      ctx.globalAlpha = 1 - t; for (let i = 0; i < 4; i++) puff(ctx, (i - 1.5) * 18 * out(t), -10 - t * 30 - pick(i) * 8, 9, SMOKE); ctx.globalAlpha = 1;
    },
  };

  function drawNumber(one) {
    const t = one.age / one.life, [x, y] = toScreen(view, one.x + one.by, one.y - one.by, one.up);
    ctx.globalAlpha = Math.min(1, (1 - t) * 2.6);
    const size = one.size * Math.min(1.25, Math.max(0.85, view.half / 16)) * (one.crit ? 1.15 : 1);
    const place = [Math.min(view.width - 24, Math.max(24, x)), Math.max(12, y - (calm() ? 8 : out(t) * 24))];
    if (one.crit) critical(ctx, one.words, ...place, size, one.age, calm());
    else (/^[+-]?\d/.test(one.words) ? number : label)(ctx, one.words, ...place, size, one.color);
    ctx.globalAlpha = 1;
  }

  // Red ground, the same as mayDeploy: too close to a building or wall, or inside of a closed ring. The outermost row is always free.
  // Fallen walls still count, so the inside is the same for the whole siege.
  let insideOf = null, inside = [];
  function drawZone(siege) {
    if (insideOf !== siege) {
      [insideOf, inside] = [siege, []];
      for (let x = 1; x < LAND - 1; x++) for (let y = 1; y < LAND - 1; y++) if (!isOutside(siege, x + 0.5, y + 0.5)) inside.push([x, y]);
    }
    const path = (corners) => { corners.forEach(([px, py], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, ...toScreen(view, px, py))); ctx.closePath(); };
    ctx.save();
    ctx.beginPath();
    path([[1, 1], [LAND - 1, 1], [LAND - 1, LAND - 1], [1, LAND - 1]]);
    ctx.clip();
    ctx.beginPath();
    for (const [x, y] of inside) path([[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]]);
    const far = SIEGE.free, cut = far * 0.7;
    for (const { x, y, size = 1 } of [...siege.buildings, ...siege.walls]) {
      const [a, b, c, d] = [x - far, y - far, x + size + far, y + size + far];
      path([[x, b], [x + size, b], [x + size + cut, y - cut], [c, y], [c, y + size], [x + size + cut, y + size + cut], [x + size, d], [x, d], [x - cut, y + size + cut], [a, y + size], [a, y], [x - cut, y - cut]]);
    }
    ctx.fillStyle = 'rgba(214, 52, 52, .26)';
    ctx.fill('nonzero');
    ctx.restore();
    ctx.beginPath();
    path([[0, 0], [LAND, 0], [LAND, LAND], [0, LAND]]);
    ctx.setLineDash([9, 7]); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255, 248, 200, .8)'; ctx.stroke(); ctx.setLineDash([]);
  }
  function drawCursor(siege, { x, y }) {
    const good = mayDeploy(siege, x, y);
    put2(x, y, 0, view.half * 0.034, () => hoop(ctx, 0, 0, 26, 13, 6, good ? ['#14502a', '#2ea852', '#7ff08a', '#c9ffc5', '#ffffff'] : ['#5a1420', '#c83a3a', '#ff7a6a', '#ffd2c9', '#ffffff']));
  }

  function drawBanner(width) {
    const { words, age, life, lantern } = banner, big = Math.min(34, width / 13);
    ctx.globalAlpha = Math.min(1, age * 6, (life - age) * 3);
    label(ctx, words, width / 2, 34 + (calm() ? 0 : 10 * Math.max(0, 1 - age * 7)), big, lantern ? '#ffd76a' : '#fff3d6');
    ctx.globalAlpha = 1;
  }

  // ---------- from outside ----------

  function open(siege) {
    [camp, places, motion, looks, effects, numbers, shots, banner, dark, shake] = [siege, new Map(), new Map(), new Map(), [], [], [], null, null, 0];
    view = null; lost(); sharp = 0;
    const at = new Set(siege.walls.map((one) => `${one.x} ${one.y}`));
    joins = siege.walls.map(({ x, y }) => [[-1, 0], [0, -1], [1, 0], [0, 1]].map(([a, b]) => at.has(`${x + a} ${y + b}`))); // stays the same when a neighbour falls
    tidyPictures();
  }
  const centre = () => { const [x, y] = toLand(view, view.width / 2, view.height / 2); return { x, y }; };
  return {
    draw,
    // The pictures are only needed while somebody looks at the camp.
    forget() { camp = ''; view = null; kept = new Map(); landFor = ''; land.width = land.height = 1; },
    landAt: (sx, sy) => view && toLand(view, sx, sy),
    pan(dx, dy) { if (view) view = panned(view, dx, dy); },
    zoom(by, x, y) { if (!view) return false; const next = zoomed(view, by, x, y), other = next.half !== view.half; view = next; if (other) sharpIn = 0.18; return other; },
    show(x, y) { if (view) view = viewOf(view.width, view.height, { half: view.half, x, y }); },
    size: () => view && { width: view.width, height: view.height, half: view.half },
  };
}

// 950, 12.4k. The same way everywhere in a siege, because the numbers there add up.
export const shortNumber = (n) => (n < 10000 ? String(Math.round(n)) : n < 1e6 ? `${(n / 1000).toFixed(n < 1e5 ? 1 : 0)}k` : `${(n / 1e6).toFixed(1)}M`);
