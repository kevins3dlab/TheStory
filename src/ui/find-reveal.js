// The short moment for a Unique or Legendary find: a beam of light where it fell, then a small card in the sky.
// It only looks at what happened. It never touches the game, takes no clicks (see #find in style.css) and moves nothing on the page.
import { GEAR, RANKS, TIERS } from '../data/gear.js';
import { fightPlace } from './fight.js';
import { drawGearIcons, iconOf, lineWords } from './gear-parts.js';
import { burst, clamp, hoop, out, pick, poly, stroke, twinkle } from './hand/brushes.js';

const $ = (id) => document.getElementById(id);

export const MOST = 3; // finds that wait. The rest is only counted: "+2 more"
export const LIFE = { unique: 2600, legendary: 3200 }; // how long each one is seen
const LEAVES = 250; // the end of that, while it fades
const SEEN = 1500; // whoever saw this much of a card does not get it again
// Five colours each, like all brushes: line, deep, base, light, white.
const COLORS = {
  unique: ['#2c1636', '#7a431a', '#d98a2c', '#ffcf5e', '#fff6d0'],
  legendary: ['#2c1636', '#8a2438', '#e8583f', '#ffa37c', '#fff0dc'],
};

// ---------- which finds, and in which order. No page needed ----------

// What went into the bag: from a monster, a chest or a raid. x: where it fell, if it fell somewhere.
function findOf(e) {
  if (e.type === 'drop') return e.left ? null : { item: e.item, x: e.x }; // left: the bag was full
  if (e.type === 'chestopen' || e.type === 'raiditem') return { item: e.item, x: e.x };
  if (e.type === 'raidwin') return { item: e.reward?.item };
  return null;
}

export function createFinds() {
  let waiting = [];
  let more = 0;
  // The oldest one makes room, but a Legendary only for other Legendary ones.
  function trim() {
    while (waiting.length > MOST) {
      waiting.splice(Math.max(0, waiting.findIndex(({ item }) => item.rank === 'unique')), 1);
      more++;
    }
  }
  return {
    add(events, from = 0) {
      waiting.push(...events.map(findOf).filter((find) => find?.item && Object.hasOwn(LIFE, find.item.rank)).map((find) => ({ ...find, from })));
      trim();
    },
    // The next one to show, or null. The last one says how many more there were.
    next() {
      const find = waiting.shift();
      if (!find) return null;
      const last = { ...find, more: waiting.length ? 0 : more };
      if (!waiting.length) more = 0;
      return last;
    },
    // It was hardly seen, so it comes first again.
    back({ item, x, from, more: rest }) {
      waiting.unshift({ item, x, from });
      more += rest;
      trim();
    },
    reset() { waiting = []; more = 0; },
  };
}

// ---------- the page ----------

// Where on the picture the light stands. A find has its place on the road, and the camera moves along that road.
// from: the camera when it fell. A camera further back than that belongs to a new stage, so the light stays where it fell. No x: from a raid, in the middle.
export const lightAt = ({ x, from }, camera, width) => Math.min(width - 24, Math.max(24, x === undefined ? width / 2 : x - Math.max(from, camera)));

const shortName = ({ tier, type }) => `${TIERS[tier - 1].name} ${GEAR[type].name}`;

function cardOf({ item, more }) {
  const lines = (item.glow ?? []).map((line) => {
    const { name, value, tone } = lineWords(item, line);
    return `<li class="${tone}"><span>${name}</span> <b>${value}</b></li>`;
  }).join('');
  return `<canvas class="beam"></canvas><div class="find-card rank-${item.rank}"><canvas class="frame"></canvas>${iconOf(item)}
    <div><span class="rank">${RANKS[item.rank].name}</span><strong>${shortName(item)}</strong></div><ul>${lines}</ul>${more ? `<em>+${more} more</em>` : ''}</div>`;
}

export function createFindReveal() {
  const finds = createFinds();
  let shown = null;
  let age = 0;
  let last = 0;
  let beam = null; // the canvas of the light and where it stands
  $('scene').insertAdjacentHTML('beforeend', '<div id="find" aria-hidden="true" hidden></div><span id="find-say" class="unseen" role="status"></span>');
  $('find').hidden = true;

  function hide() {
    shown = null;
    $('find').hidden = true;
    $('find').innerHTML = '';
    $('find-say').textContent = '';
  }

  function show(find) {
    shown = find;
    age = 0;
    const { rank } = find.item;
    const box = $('find');
    box.innerHTML = cardOf(find); // new parts every time, so their movement starts again
    box.classList.toggle('leaves', false);
    box.hidden = false;
    drawGearIcons(box);
    $('find-say').textContent = `${RANKS[rank].name} find: ${shortName(find.item)}${find.more ? `, and ${find.more} more` : ''}.`;

    const card = box.querySelector('.find-card');
    drawFrame(card.querySelector('.frame'), card.offsetWidth, card.offsetHeight, rank);

    const { scale, width, ground } = fightPlace(box.clientWidth);
    const wide = rank === 'legendary' ? 190 : 110;
    const canvas = box.querySelector('.beam');
    const dots = Math.min(2, window.devicePixelRatio || 1);
    const tall = ground + 20;
    canvas.width = Math.round(wide * scale * dots);
    canvas.height = Math.round(tall * scale * dots);
    Object.assign(canvas.style, { width: `${wide * scale}px`, height: `${tall * scale}px` });
    beam = { canvas, scale, width, ctx: canvas.getContext('2d'), size: scale * dots, wide, tall, ground, rank };
  }

  // Called on every frame. seen: the fight is on the screen. camera: where the left edge of the picture is on the road.
  function update(events, seen, camera = 0) {
    finds.add(events, camera);
    const now = performance.now();
    const step = Math.min(100, now - last); // a tab that slept did not show it meanwhile
    last = now;
    // The panel after a raid lies on the same spot and has buttons, so the finds wait for it too.
    if (!seen || document.hidden || !$('raid-result').hidden) {
      if (!shown) return;
      if (age < SEEN) finds.back(shown);
      return hide();
    }
    if (shown) {
      age += step;
      if (age >= LIFE[shown.item.rank]) hide();
    }
    if (!shown) {
      const find = finds.next();
      if (find) show(find);
    }
    if (!shown) return;
    const left = LIFE[shown.item.rank] - age;
    if (left < LEAVES) $('find').classList.toggle('leaves', true);
    beam.canvas.style.left = `${(lightAt(shown, camera, beam.width) - beam.wide / 2) * beam.scale}px`;
    drawBeam(beam, age / 1000, left / 1000);
  }

  return { update, reset() { finds.reset(); hide(); } };
}

// ---------- the drawings ----------

// The light from the sky. t: seconds since it began. left: seconds until it is gone.
function drawBeam({ ctx, size, wide, tall, ground, rank }, t, left) {
  const cols = COLORS[rank];
  const big = rank === 'legendary';
  const middle = wide / 2;
  ctx.setTransform(size, 0, 0, size, 0, 0);
  ctx.clearRect(0, 0, wide, tall);
  ctx.lineCap = ctx.lineJoin = 'round';
  const falls = out(clamp(t / 0.22));
  const foot = ground * falls;
  const half = (big ? 21 : 11) * (1 + 0.5 * clamp(1 - (t - 0.2) / 0.3) * (t > 0.2 ? 1 : 0)) * (0.35 + 0.65 * clamp(left / 0.5));
  const strength = clamp(left / 0.5);

  // Rays that fan out from the ground behind it, only for a Legendary
  if (big && t > 0.2) {
    for (let i = 0; i < 7; i++) {
      const lean = (i - 3) * 0.17 + Math.sin(t * 0.9 + i) * 0.03;
      const far = (i % 2 ? 150 : 205) * out(clamp((t - 0.2) / 0.4));
      const tip = [middle + Math.sin(lean) * far, ground - Math.cos(lean) * far];
      ctx.globalAlpha = 0.26 * strength;
      poly(ctx, [[middle - 3, ground], [tip[0] - 7, tip[1]], [tip[0] + 7, tip[1]], [middle + 3, ground]], cols[i % 2 ? 2 : 3]);
    }
  }
  // The column: layers from the dark line to the white middle, with edges that waver
  const STEPS = 12;
  for (const [part, color, alpha] of [[1.16, cols[0], 0.5], [1, cols[2], 0.6], [0.7, cols[3], 0.6], [0.32, cols[4], 0.9]]) {
    const edge = (side) => Array.from({ length: STEPS + 1 }, (_, i) => {
      const down = i / STEPS;
      const waver = Math.sin(down * 11 + t * 9 + side) * 1.3 * part;
      return [middle + side * (half * part * (0.72 + 0.28 * down) + waver), foot * down];
    });
    ctx.globalAlpha = alpha * strength;
    poly(ctx, [...edge(-1), ...edge(1).reverse()], color);
  }
  // Two ribbons wind around the light of a Legendary
  if (big) {
    for (const turn of [0, Math.PI]) {
      const band = Array.from({ length: 41 }, (_, i) => [middle + Math.sin(i * 0.32 + t * 4 + turn) * (half + 8), (foot * i) / 40]);
      ctx.globalAlpha = 0.9 * strength;
      stroke(ctx, band, cols[0], 4.2); stroke(ctx, band, cols[2], 2.6); stroke(ctx, band, cols[4], 0.9);
    }
  }
  // It comes out of the dark above
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'destination-in';
  const sky = ctx.createLinearGradient(0, 0, 0, tall);
  sky.addColorStop(0, 'rgba(0,0,0,0)'); sky.addColorStop(0.4, 'rgba(0,0,0,1)');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, wide, tall);
  ctx.globalCompositeOperation = 'source-over';

  const since = t - 0.2;
  if (since < 0) return;
  ctx.globalAlpha = strength;
  const lands = clamp(since / 0.6);
  for (const late of big ? [0, 0.3] : [0]) {
    const wave = clamp((since - late) / 0.7);
    if (wave > 0) hoop(ctx, middle, ground, out(wave) * (big ? 84 : 46), out(wave) * (big ? 14 : 9), 5 * (1 - wave), cols);
  }
  if (lands < 1) burst(ctx, middle, ground - 4, (big ? 40 : 24) * (1 - lands * lands), 8, cols, 0.2);
  // Sparks rise in it
  for (let i = 0; i < (big ? 16 : 7); i++) {
    const way = (since * (0.35 + pick(i + 3) * 0.35) + pick(i + 20)) % 1;
    const side = (pick(i + 40) - 0.5) * 2 * (half + (big ? 26 : 14));
    twinkle(ctx, middle + side, ground - 6 - way * 170, (big ? 6 : 4.4) * (0.6 + pick(i) * 0.5) * Math.sin(way * Math.PI), cols[0], i % 3 ? cols[3] : cols[4]);
  }
  ctx.globalAlpha = 1;
}

const EDGE = 16; // the frame is this much larger than the card, so its crest has room
// The frame around the card: metal with a dark line, an engraved edge and stones. A Legendary has a crown of rays, and a stone at the bottom too.
function drawFrame(canvas, w, h, rank) {
  const cols = COLORS[rank];
  const big = rank === 'legendary';
  const dots = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = Math.round((w + EDGE * 2) * dots);
  canvas.height = Math.round((h + EDGE * 2) * dots);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dots, 0, 0, dots, EDGE * dots, EDGE * dots);
  ctx.lineCap = ctx.lineJoin = 'round';
  const plate = (inset, cut) => {
    const [l, t, r, b] = [inset, inset, w - inset, h - inset];
    return [[l + cut, t], [r - cut, t], [r, t + cut], [r, b - cut], [r - cut, b], [l + cut, b], [l, b - cut], [l, t + cut]];
  };
  const stone = (x, y, s) => {
    poly(ctx, [[x, y - s - 2], [x + s + 1.6, y], [x, y + s + 2], [x - s - 1.6, y]], cols[0]);
    poly(ctx, [[x, y - s], [x + s, y], [x, y + s], [x - s, y]], cols[2]);
    poly(ctx, [[x, y - s], [x, y + s], [x - s, y]], cols[3]);
    poly(ctx, [[x, y - s * 0.7], [x - s * 0.15, y - s * 0.1], [x - s * 0.6, y]], cols[4]);
  };
  const metal = big ? 4 : 3;

  if (big) { // the crown behind the upper edge
    for (let i = -4; i <= 4; i++) {
      const x = w / 2 + i * 8.5, tall = 14 - Math.abs(i) * 2.2;
      poly(ctx, [[x - 4.6, 4], [x + i * 1.6, -tall - 1.6], [x + 4.6, 4]], cols[0]);
      poly(ctx, [[x - 3, 4], [x + i * 1.6, -tall + 1], [x + 3, 4]], cols[i % 2 ? 3 : 2]);
      poly(ctx, [[x - 3, 4], [x + i * 1.6, -tall + 1], [x - 0.4, 4]], cols[i % 2 ? 4 : 3]);
    }
  }
  poly(ctx, plate(-2, 9), cols[0]);
  poly(ctx, plate(0, 8.5), cols[1]);
  const shine = ctx.createLinearGradient(0, 0, w * 0.35, h);
  for (const [at, color] of [[0, cols[4]], [0.18, cols[3]], [0.5, cols[2]], [0.75, cols[3]], [1, cols[1]]]) shine.addColorStop(at, color);
  poly(ctx, plate(0.8, 8), shine);
  poly(ctx, plate(metal, 7), cols[0]);
  const night = ctx.createLinearGradient(0, 0, 0, h);
  night.addColorStop(0, big ? '#43203f' : '#33283f'); night.addColorStop(1, '#17192b');
  poly(ctx, plate(metal + 1.4, 6.4), night);
  // An engraved line inside, and small cuts in the metal
  const inner = plate(metal + 4, 5);
  ctx.globalAlpha = 0.45;
  stroke(ctx, [...inner, inner[0]], cols[2], 0.8);
  ctx.globalAlpha = 0.6;
  for (let x = 18; x < w - 14; x += 7) if (Math.abs(x - w / 2) > (big ? 42 : 14)) for (const y of [0, h - metal]) stroke(ctx, [[x, y + 1.2], [x + 1.6, y + metal - 0.8]], cols[1], 0.8);
  ctx.globalAlpha = 1;
  for (const x of [4.5, w - 4.5]) for (const y of [4.5, h - 4.5]) stone(x, y, big ? 5 : 3.4);
  stone(w / 2, 1, big ? 8 : 5);
  if (big) { stone(w / 2 - 15, 1, 4); stone(w / 2 + 15, 1, 4); }
}
