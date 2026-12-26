// The land of the kingdom, painted by hand: a clearing between woods and fields, with flowers and paths from the Lantern Hall to every building.
// Open fields lie on every side, so whoever attacks can come from anywhere.
// The paths find their own way, so they always fit to where the player has put the buildings.
import { BUILDINGS, LAND } from '../../data/kingdom.js';
import { dot } from './fine.js';
import { FARMS, blades, bladesOf, farm, farmed, flowers, forester, mushrooms, pebble, shrub } from './fine-land.js';
import { n } from './fine-town-stuff.js';
import { pen } from './pen.js';
import { random } from './scenery.js';
import { U } from './town-kit.js';

const key = (x, y) => `${x},${y}`;
const NEXT = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// From all of these places over free ones, as few steps as possible.
function search(starts, free) {
  const cost = new Map(starts.map((k) => [k, 0])), from = new Map(), open = [...starts];
  for (const k of open) { // grows while it runs: the near places come first
    const [x, y] = k.split(',').map(Number);
    for (const [dx, dy] of NEXT) {
      const to = key(x + dx, y + dy);
      if (cost.has(to) || !free(x + dx, y + dy)) continue;
      cost.set(to, cost.get(k) + 1); from.set(to, k); open.push(to);
    }
  }
  return { cost, from };
}

// What stands on the land, [{ id, x, y, size }]: the buildings of the kingdom, or the things of a camp.
const thingsOf = (layout) => layout.things ?? BUILDINGS.map(({ id, size }) => ({ id, size, ...layout[id] }));

// Every place where something stands.
function takenBy(layout) {
  const taken = new Set(layout.walls.map(([x, y]) => key(x, y)));
  for (const { x, y, size } of thingsOf(layout)) for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) taken.add(key(x + i, y + j));
  return taken;
}

// Gives { at: Set of places with a path, steps: [[from, to]] between the middles of places, in places of the land }.
export function pathsOf(layout) {
  const taken = takenBy(layout), things = Object.fromEntries(thingsOf(layout).map((one) => [one.id, one]));
  const free = (x, y) => x >= 0 && y >= 0 && x < LAND && y < LAND && !taken.has(key(x, y));
  const beside = (id) => { // the free places along its front sides first, then the others. Each with the point where the building starts
    const { x, y, size } = things[id];
    const all = [];
    for (let i = 0; i < size; i++) {
      const near = Math.abs(i - (size - 1) / 2);
      all.push([x + i, y + size, 0, 1, near], [x + size, y + i, 1, 0, near + 0.4], [x + i, y - 1, 0, -1, near + 3], [x - 1, y + i, -1, 0, near + 3]);
    }
    return all.filter(([a, b]) => free(a, b)).sort((a, b) => a[4] - b[4]).map(([a, b, dx, dy, cost]) => ({ x: a, y: b, cost, edge: [a + 0.5 - dx * 0.5, b + 0.5 - dy * 0.5] }));
  };
  const at = new Set(), steps = [];
  const doors = beside('hall').map((door) => ({ ...door, id: key(door.x, door.y) })); // a path may start on any free side of the hall
  const [start] = doors;
  if (!start) return { at, steps };
  at.add(key(start.x, start.y));
  steps.push([start.edge, [start.x + 0.5, start.y + 0.5]]);
  const { x: hx, y: hy } = layout.hall;
  const others = Object.keys(things).filter((id) => id !== 'hall')
    .sort((a, b) => Math.hypot(things[a].x - hx, things[a].y - hy) - Math.hypot(things[b].x - hx, things[b].y - hy) || a.localeCompare(b));
  for (const id of others) {
    const goals = beside(id);
    if (!goals.length) continue;
    const { cost, from } = search([...at, ...doors.map((door) => door.id).filter((id) => !at.has(id))], free);
    const goal = goals.filter((g) => cost.has(key(g.x, g.y))).sort((a, b) => cost.get(key(a.x, a.y)) + a.cost - cost.get(key(b.x, b.y)) - b.cost)[0];
    if (!goal) continue; // walled in
    steps.push([goal.edge, [goal.x + 0.5, goal.y + 0.5]]);
    for (let k = key(goal.x, goal.y); !at.has(k); k = from.get(k)) {
      at.add(k);
      if (!from.has(k)) { // a new door
        steps.push([doors.find((door) => door.id === k).edge, k.split(',').map((v) => Number(v) + 0.5)]);
        break;
      }
      steps.push([k, from.get(k)].map((one) => one.split(',').map((v) => Number(v) + 0.5)));
    }
  }
  return { at, steps };
}

const P = (x, y) => [(x - y) * U, ((x + y) / 2) * U];

// view: { half, at(x, y, z), width, height } from kingdom-paint.js.
export function drawLand(ctx, view, layout) {
  ctx.save();
  ctx.translate(...view.at(0, 0, 0));
  const s = view.half / U;
  ctx.scale(s, s);
  const p = pen(ctx);
  const [ox, oy] = view.at(0, 0, 0);
  const box = [-ox / s, -oy / s, view.width / s, view.height / s];
  const line = (points) => points.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
  const flat = (draw) => { ctx.save(); ctx.transform(U, U / 2, -U, U / 2, 0, 0); draw(); ctx.restore(); }; // here one place is 1 long
  const q = random(41);

  // ---------- the world around ----------
  const spots = (many, place, light, dark) => { // the grass has lighter and darker spots
    const all = ['', ''];
    for (let i = 0; i < many; i++) { const [x, y] = place(), w = 26 + q() * 44; all[i % 2] += `M${n(x - w)} ${n(y)} q${n(w * 0.3)} ${n(-w * 0.42)} ${n(w)} ${n(-w * 0.36)} t${n(w)} ${n(w * 0.3)} q${n(-w * 0.3)} ${n(w * 0.44)} ${n(-w)} ${n(w * 0.38)} t${n(-w)} ${n(-w * 0.32)} Z`; }
    p.fill(all[1], light); p.fill(all[0], dark);
  };
  const grown = (many, place, light, dark, w) => { const to = bladesOf(); for (let i = 0; i < many; i++) blades(to, ...place(), q()); p.line(to.dark, dark, w); p.line(to.light, light, w); };
  const anywhere = () => [box[0] + q() * box[2], box[1] + q() * box[3]], inside = () => P(q() * LAND, q() * LAND);
  ctx.fillStyle = '#5fa552';
  ctx.fillRect(...box);
  spots(150, anywhere, 'rgba(126,190,92,.4)', 'rgba(50,124,78,.35)');
  grown(700, anywhere, '#8cc862', '#3c8448', 0.9);
  const trees = forester(p, s);
  woods(p, box, trees.tree);
  trees.done();
  const haze = ctx.createLinearGradient(0, box[1], 0, box[1] + box[3]); // softens the woods, so the town stands out
  haze.addColorStop(0, 'rgba(150,206,190,.62)'); haze.addColorStop(0.45, 'rgba(104,172,134,.36)'); haze.addColorStop(1, 'rgba(96,166,84,.1)');
  ctx.fillStyle = haze;
  ctx.fillRect(...box);

  // ---------- the clearing ----------
  const [back, right, front, left] = [P(0, 0), P(LAND, 0), P(LAND, LAND), P(0, LAND)];
  const grass = `${line([back, right, front, left])} Z`;
  p.line(grass, 'rgba(38,96,62,.45)', 9);
  p.fill(grass, '#7cc05a');
  ctx.save();
  ctx.clip(new Path2D(grass));
  spots(110, inside, 'rgba(164,218,104,.5)', 'rgba(74,158,84,.32)');
  const { x: hx, y: hy } = layout.hall; // warm light around the hall
  flat(() => {
    const glow = ctx.createRadialGradient(hx + 1.5, hy + 1.5, 1, hx + 1.5, hy + 1.5, 5.5);
    glow.addColorStop(0, 'rgba(255,226,120,.6)'); glow.addColorStop(1, 'rgba(255,226,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, LAND, LAND);
  });
  grown(1100, inside, '#b4e478', '#58a24e', 0.8);
  ctx.restore();
  p.line(grass, '#a8dc6c', 1.8);
  const fringe = ['', '', '']; // the grass hangs over the edge
  for (let i = 0; i < 520; i++) {
    const t = (i + q()) / 520 * 4, [a, b] = [[left, front], [front, right], [back, left], [back, right]][Math.floor(t)], u = t % 1, over = t < 2;
    const [x, y, l] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 3 + q() * 4];
    fringe[i % 3] += `M${n(x - 2.2)} ${n(y - 0.6)} h4.400 L${n(x + q() * 2 - 1)} ${n(over ? y + l : y - l)} Z`;
  }
  p.fill(fringe[0], '#4e9a4a'); p.fill(fringe[1], '#7cc05a'); p.fill(fringe[2], '#9cd864');

  const { at, steps } = pathsOf(layout);
  pave(p, flat, steps, q);

  const taken = takenBy(layout);
  const lots = random(53), seeds = Array.from({ length: LAND * LAND }, () => 1 + Math.floor(lots() * 1e9)); // the same for a place whatever is built around it
  for (let x = 0; x < LAND; x++) for (let y = 0; y < LAND; y++) { // what grows on the free places
    const r = random(seeds[x * LAND + y]);
    if (at.has(key(x, y)) || taken.has(key(x, y))) continue;
    const [cx, cy] = P(x + 0.3 + r() * 0.4, y + 0.3 + r() * 0.4), kind = r() * 1.7; // some stay empty
    if (kind < 0.28) flowers(p, cx, cy, r);
    else if (kind < 0.4) pebble(p, cx, cy, r);
    else if (kind < 0.54) shrub(p, cx, cy, r);
    else if (kind < 0.555) mushrooms(p, cx, cy);
    else if (kind < 0.95) p.fill(`M${n(cx - 5)} ${n(cy)} l-2.200 -5.500 l3 3.200 l.4 -6.800 l2.400 5 l1.800 -7.200 l1.300 6.800 l3.200 -4.600 l-1.200 6.400 Z`, kind < 0.76 ? '#4c9c50' : '#9ed664');
  }
  ctx.restore();
}

// Trodden earth with flat stones, and grass that grows in from the sides.
function pave(p, flat, ways, q) {
  flat(() => {
    const way = new Path2D(ways.map(([a, b]) => `M${a.join(' ')} L${b.join(' ')}`).join(' '));
    for (const [color, w] of [['#4c8a4c', 0.7], ['#8a6048', 0.6], ['#c89a68', 0.53], ['#dcb27c', 0.4]]) p.line(way, color, w);
  });
  const STONES = ['#efd6a8', '#e2c8a4', '#d4c0b0', '#f6e4c0'], tops = ['', '', '', ''];
  let [low, light, sand, green] = ['', '', '', ''];
  for (const [a, b] of ways) {
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]), many = Math.max(1, Math.round(far * 3)), along = a[0] === b[0];
    for (let i = 0; i < many; i++) {
      const t = (i + 0.5) / many, on = (off) => P(a[0] + (b[0] - a[0]) * t + (along ? off : 0), a[1] + (b[1] - a[1]) * t + (along ? 0 : off));
      const [x, y] = on((i % 2 ? 1 : -1) * 0.12), w = 4 + q() * 1.8, h = w * (0.46 + q() * 0.1), k = q() * 0.8;
      const slab = (by) => `M${n(x - w)} ${n(y + by)} L${n(x - w * 0.6)} ${n(y - h + k + by)} L${n(x + w * 0.35)} ${n(y - h + by)} L${n(x + w)} ${n(y - k + by)} L${n(x + w * 0.6)} ${n(y + h - k * 0.5 + by)} L${n(x - w * 0.4)} ${n(y + h + by)} Z`;
      low += slab(1); tops[Math.floor(q() * 4)] += slab(0); light += `M${n(x - w * 0.8)} ${n(y - 0.5)} L${n(x - w * 0.55)} ${n(y - h + k + 0.5)} L${n(x + w * 0.3)} ${n(y - h + 0.6)}`;
      const [sx, sy] = on((i % 2 ? -1 : 1) * (0.1 + q() * 0.1)); sand += `${dot(n(sx), n(sy), 0.9, 0.6)} ${dot(n(sx + 2), n(sy + 1.5), 0.6, 0.4)} `;
      const [gx, gy] = on((q() < 0.5 ? -1 : 1) * 0.29); green += `M${n(gx - 2)} ${n(gy + 1)} l-.8 -3 l1.700 1.600 l.8 -3.400 l1 3.200 l1.800 -2 l-.6 3 Z`;
    }
  }
  p.line(low, '#8a6048', 1.3); p.fill(low, '#a87c5c'); tops.forEach((d, i) => p.fill(d, STONES[i])); p.line(light, '#fff4d8', 0.55); p.fill(sand, '#a87c5c'); p.fill(green, '#5cac50');
}

// Dense behind the clearing, and only here and there in front, with fields between. A strip of open land lies all around, where attackers will start.
function woods(p, box, tree) {
  const r = random(97), wide = Math.ceil(Math.max(-box[0], box[0] + box[2]) / U) + 1, farms = [...FARMS].sort((a, b) => a[1] + a[2] - b[1] - b[2]);
  for (const one of farms) farm(p, one, P);
  for (let sum = Math.floor((box[1] / U) * 2); sum < ((box[1] + box[3]) / U) * 2 + 3; sum++) for (let across = -wide; across <= wide; across++) {
    if ((sum + across) % 2) continue;
    const [x, y] = [(sum + across) / 2, (sum - across) / 2], [grows, size, kind] = [r(), 0.85 + r() * 0.35, r()];
    if ((x >= -3 && y >= -3 && x <= LAND + 3 && y <= LAND + 3) || farmed(x, y)) continue;
    if (grows < (x < 0 || y < 0 ? 0.5 : 0.2)) tree(...P(x + 0.5, y + 0.5), kind, size);
  }
}
