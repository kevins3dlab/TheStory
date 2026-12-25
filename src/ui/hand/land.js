// The land of the kingdom, painted by hand: a clearing between woods and fields, with flowers and paths from the Lantern Hall to every building.
// A road leads from the gate out into the world, so whoever attacks can march up to the walls.
// The paths find their own way, so they always fit to where the player has put the buildings.
import { LAND } from '../../data/kingdom.js';
import { buildingAt, buildingOf } from '../../rules/kingdom.js';
import { pen } from './pen.js';
import { random } from './scenery.js';
import { MOSS, tools, U } from './town-kit.js';

const PETALS = [['#ff9cc0', '#ffd8e4'], ['#ffd65a', '#fff2b0'], ['#ffffff', '#ffd65a'], ['#b99cf4', '#efe2ff']];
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

// From the outer sides of the gate to the nearest edge in front, and on from there.
function roadOf({ gate: { x, y } }, free) {
  const FAR = LAND + 16;
  if (x === LAND - 1) return [[[LAND, y + 0.5], [FAR, y + 0.5]]];
  if (y === LAND - 1) return [[[x + 0.5, LAND], [x + 0.5, FAR]]];
  const [first, edge] = free(x + 1, y) ? [key(x + 1, y), [x + 1, y + 0.5]] : [key(x, y + 1), [x + 0.5, y + 1]];
  if (!free(...first.split(',').map(Number))) return [];
  const { cost, from } = search([first], free);
  const end = [...cost.keys()].find((k) => k.split(',').some((v) => Number(v) === LAND - 1)); // the first one found is the nearest
  if (!end) return [];
  const middle = (k) => k.split(',').map((v) => Number(v) + 0.5);
  const [ex, ey] = middle(end);
  const road = [[[ex, ey], ex > LAND - 1 ? [FAR, ey] : [ex, FAR]]];
  for (let k = end; k !== first; k = from.get(k)) road.push([middle(k), middle(from.get(k))]);
  road.push([edge, middle(first)]);
  return road;
}

// Gives { at: Set of places with a path, steps: [[from, to]] between the middles of places, in places of the land,
// road: the same kind of steps, from the gate out of the land }.
export function pathsOf(layout) {
  const free = (x, y) => x >= 0 && y >= 0 && x < LAND && y < LAND && !buildingAt(layout, x, y);
  const beside = (id) => { // the free places along its front sides first, then the others. Each with the point where the building starts
    const { x, y } = layout[id], { size } = buildingOf(id);
    const all = [];
    for (let i = 0; i < size; i++) {
      const near = Math.abs(i - (size - 1) / 2);
      all.push([x + i, y + size, 0, 1, near], [x + size, y + i, 1, 0, near + 0.4], [x + i, y - 1, 0, -1, near + 3], [x - 1, y + i, -1, 0, near + 3]);
    }
    return all.filter(([a, b]) => free(a, b)).sort((a, b) => a[4] - b[4]).map(([a, b, dx, dy, cost]) => ({ x: a, y: b, cost, edge: [a + 0.5 - dx * 0.5, b + 0.5 - dy * 0.5] }));
  };
  const at = new Set(), steps = [], road = roadOf(layout, free);
  for (const [a, b] of road) for (const [x, y] of [a, b]) if (x % 1 && y % 1 && free(x - 0.5, y - 0.5)) at.add(key(x - 0.5, y - 0.5)); // nothing grows on the road
  const start = beside('hall')[0];
  if (!start) return { at, steps, road };
  const town = new Set([key(start.x, start.y)]); // the road is no way between two buildings of the town: it may lie outside the walls
  steps.push([start.edge, [start.x + 0.5, start.y + 0.5]]);
  const { x: hx, y: hy } = layout.hall;
  const others = Object.keys(layout).filter((id) => id !== 'hall' && !buildingOf(id).wall)
    .sort((a, b) => Math.hypot(layout[a].x - hx, layout[a].y - hy) - Math.hypot(layout[b].x - hx, layout[b].y - hy) || a.localeCompare(b));
  for (const id of others) {
    const goals = beside(id);
    if (!goals.length) continue;
    const { cost, from } = search([...town], free);
    const goal = goals.filter((g) => cost.has(key(g.x, g.y))).sort((a, b) => cost.get(key(a.x, a.y)) + a.cost - cost.get(key(b.x, b.y)) - b.cost)[0];
    if (!goal) continue; // walled in
    steps.push([goal.edge, [goal.x + 0.5, goal.y + 0.5]]);
    for (let k = key(goal.x, goal.y); !town.has(k); k = from.get(k)) {
      town.add(k);
      steps.push([k, from.get(k)].map((one) => one.split(',').map((v) => Number(v) + 0.5)));
    }
  }
  for (const k of town) at.add(k);
  return { at, steps, road };
}

// view: { half, at(x, y, z), width, height } from kingdom-page.js. moving: a building is being moved, so the places can be seen and nothing stands around.
export function drawLand(ctx, view, layout, moving = false) {
  ctx.save();
  ctx.translate(...view.at(0, 0, 0));
  const s = view.half / U;
  ctx.scale(s, s);
  const p = pen(ctx);
  const [ox, oy] = view.at(0, 0, 0);
  const box = [-ox / s, -oy / s, view.width / s, view.height / s];
  const P = (x, y, z = 0) => [(x - y) * U, ((x + y) / 2 - z) * U];
  const line = (points) => points.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
  const flat = (draw) => { ctx.save(); ctx.transform(U, U / 2, -U, U / 2, 0, 0); draw(); ctx.restore(); }; // here one place is 1 long
  const q = random(41);

  // ---------- the world around ----------
  const spots = (many, place, light, dark) => {
    for (let i = 0; i < many; i++) { // the grass has lighter and darker spots
      const [x, y] = place(), w = 26 + q() * 44;
      p.fill(`M${(x - w).toFixed(1)} ${y.toFixed(1)} q${w * 0.3} ${-w * 0.42} ${w} ${-w * 0.36} t${w} ${w * 0.3} q${-w * 0.3} ${w * 0.44} ${-w} ${w * 0.38} t${-w} ${-w * 0.32} Z`, i % 2 ? light : dark);
    }
  };
  ctx.fillStyle = '#5fa552';
  ctx.fillRect(...box);
  spots(70, () => [box[0] + q() * box[2], box[1] + q() * box[3]], 'rgba(126,190,92,.4)', 'rgba(50,124,78,.35)');
  const { at, steps, road } = pathsOf(layout);
  const pave = (ways) => {
    flat(() => {
      const way = new Path2D(ways.map(([a, b]) => `M${a.join(' ')} L${b.join(' ')}`).join(' '));
      for (const [color, w] of [['#4c8a4c', 0.68], ['#8a6048', 0.6], ['#dcb27c', 0.52]]) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(way); }
    });
    for (const [a, b] of ways) { // flat stones on it
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]), many = Math.max(1, Math.round(long * 3));
      for (let i = 0; i < many; i++) {
        const t = (i + 0.5) / many, off = (i % 2 ? 1 : -1) * 0.12;
        const across = a[0] === b[0] ? [off, 0] : [0, off];
        const [x, y] = P(a[0] + (b[0] - a[0]) * t + across[0], a[1] + (b[1] - a[1]) * t + across[1]);
        const w = 4.4 + q() * 1.8;
        p.fill(`M${(x - w).toFixed(1)} ${(y + 0.8).toFixed(1)} a${w.toFixed(1)} ${(w * 0.5).toFixed(1)} 0 1 0 ${(w * 2).toFixed(1)} 0 a${w.toFixed(1)} ${(w * 0.5).toFixed(1)} 0 1 0 ${(-w * 2).toFixed(1)} 0 Z`, '#a87c5c');
        p.fill(`M${(x - w).toFixed(1)} ${y.toFixed(1)} a${w.toFixed(1)} ${(w * 0.5).toFixed(1)} 0 1 0 ${(w * 2).toFixed(1)} 0 a${w.toFixed(1)} ${(w * 0.5).toFixed(1)} 0 1 0 ${(-w * 2).toFixed(1)} 0 Z`, i % 3 ? '#efd6a8' : '#d8c4b0');
      }
    }
  };

  woods(ctx, box, road);
  const haze = ctx.createLinearGradient(0, box[1], 0, box[1] + box[3]); // softens the woods, so the town stands out
  haze.addColorStop(0, 'rgba(150,206,190,.72)'); haze.addColorStop(0.45, 'rgba(104,172,134,.5)'); haze.addColorStop(1, 'rgba(96,166,84,.25)');
  ctx.fillStyle = haze;
  ctx.fillRect(...box);

  // ---------- the clearing ----------
  const [back, right, front, left] = [P(0, 0), P(LAND, 0), P(LAND, LAND), P(0, LAND)];
  const grass = `${line([back, right, front, left])} Z`;
  p.line(grass, 'rgba(38,96,62,.45)', 9);
  p.fill(grass, '#7cc05a');
  ctx.save();
  ctx.clip(new Path2D(grass));
  spots(46, () => P(q() * LAND, q() * LAND), 'rgba(164,218,104,.5)', 'rgba(74,158,84,.32)');
  const { x: hx, y: hy } = layout.hall; // warm light around the hall
  flat(() => {
    const glow = ctx.createRadialGradient(hx + 1.5, hy + 1.5, 1, hx + 1.5, hy + 1.5, 5.5);
    glow.addColorStop(0, 'rgba(255,226,120,.6)'); glow.addColorStop(1, 'rgba(255,226,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, LAND, LAND);
  });

  ctx.restore();
  p.line(grass, '#a8dc6c', 1.8);
  for (let i = 0; i < 60; i++) { // tufts along the edge in front
    const t = (i + q() * 0.6) / 60, [a, b, u] = t < 0.5 ? [left, front, t * 2] : [front, right, t * 2 - 1];
    const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u;
    p.fill(`M${(x - 3).toFixed(1)} ${(y - 0.5).toFixed(1)} h6 l-1.600 4.400 l-1.400 -2.400 l-1.600 3.200 Z`, i % 2 ? '#5aa84e' : '#8ace5c');
  }

  // ---------- the paths ----------
  pave(moving ? road.slice(0, 1) : [...road, ...steps]);

  if (moving) { // every place can be seen
    let grid = '';
    for (let i = 0; i <= LAND; i++) grid += `${line([P(i, 0), P(i, LAND)])} ${line([P(0, i), P(LAND, i)])} `;
    p.line(grid, 'rgba(24,70,50,.45)', 1.1);
  } else for (let x = 0; x < LAND; x++) for (let y = 0; y < LAND; y++) { // what grows on the free places
    const r = random(x * 97 + y * 389 + 7);
    r();
    if (at.has(key(x, y)) || buildingAt(layout, x, y)) continue;
    const [cx, cy] = P(x + 0.3 + r() * 0.4, y + 0.3 + r() * 0.4), kind = r();
    if ((x === 0 || y === 0) && kind < 0.75) { tree(ctx, x, y, kind < 0.4, 0.85 + r() * 0.3); continue; }
    if (kind < 0.34) p.fill(`M${cx - 4} ${cy} l-2 -5 l3.400 3 l.6 -6 l2.400 5.400 l3 -3.400 l-1 6 Z`, kind < 0.17 ? '#4c9c50' : '#a4da68');
    else if (kind < 0.62) {
      const [petal, heart] = PETALS[Math.floor(r() * PETALS.length)];
      for (let i = 0; i < 3; i++) {
        const [fx, fy] = [cx + [-6, 1, 7][i] + r() * 2, cy + [1, -4, 3][i]];
        p.line(`M${fx} ${fy} v4`, '#3f8a48', 1);
        p.fill([[-1.8, 0], [1.8, 0], [0, -1.8], [0, 1.8]].map(([a, b]) => `M${fx + a - 1.5} ${fy + b} a1.500 1.500 0 1 0 3 0 a1.500 1.500 0 1 0 -3 0 Z`).join(' '), petal);
        p.fill(`M${fx - 1} ${fy} a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0 Z`, heart);
      }
    } else if (kind < 0.72) p.at(cx, cy, 0, () => p.cel('M-5 1 L-4 -3 L0 -5 L4 -3 L5 1 C2 3 -2 3 -5 1 Z', ['#33304a', '#5a5874', '#8a869a', '#bdb6b2', '#ebe4d0'], { w: 0.9, sh: 'M0 -6 L2 -1 L1 3 H7 V-6 Z' }));
    else if (kind < 0.84) p.at(cx, cy, 0, () => p.cel('M-10 2 C-14 -3 -10 -9 -6 -8 C-5 -14 4 -15 6 -9 C11 -10 14 -3 10 2 C4 4 -4 4 -10 2 Z', MOSS, { w: 0.9, sh: 'M-12 -1 C-4 2 4 0 8 -8 H15 V5 H-12 Z', hi: 'M-5 -8 C-3 -12 2 -12 3 -9 C0 -9 -3 -8 -5 -8 Z' }), 0.62);
  }
  ctx.restore();
}

// Dense behind the clearing, and only here and there in front, where the road comes in.
function woods(ctx, box, road) {
  const [[, [rx, ry]] = [0, [0, 0]]] = road; // where the road goes to
  const r = random(97);
  for (let sum = -26; sum < LAND * 2 + 22; sum++) for (let x = sum - 34; x <= 34; x++) {
    const y = sum - x, [grows, size, kind] = [r(), 0.85 + r() * 0.35, r()];
    if (x >= -2 && y >= -2 && x <= LAND + 3 && y <= LAND + 3) continue; // no tree reaches over the clearing
    const sx = (x - y) * U, sy = ((x + y) / 2 + 0.5) * U;
    if (sx < box[0] - 15 || sx > box[0] + box[2] + 15 || sy < box[1] || sy > box[1] + box[3] + 8) continue;
    const off = rx > ry ? y + 0.5 - ry : x + 0.5 - rx;
    if (off > -1.6 && off < 3.6 && Math.max(x, y) >= LAND) continue; // the road stays free
    if (grows < (x < 0 || y < 0 ? 0.5 : 0.2)) tree(ctx, x, y, kind < 0.5, size);
  }
}

// Inside, trees only grow along the two sides at the back, so they never hide anything.
function tree(ctx, x, y, pointed, size) {
  const { on, cel } = tools(ctx);
  const LEAF = ['#123c34', '#1e6448', '#33904e', '#66b84e', '#bce474'];
  on(x + 0.5, y + 0.5, 0, () => {
    cel('M-10 1 a10 4 0 1 0 20 0 a10 4 0 1 0 -20 0 Z', ['#5a9c4c', '#4c8a4c', '#4c8a4c', '#4c8a4c', '#4c8a4c'], { w: 0.2 });
    cel('M-2.600 2 L-2 -10 H2 L2.600 2 Z', ['#2c1a2c', '#4a2c38', '#6e4640', '#94664a', '#c49268'], { sh: 'M0 -11 H4 V3 H0 Z' });
    if (pointed) for (const [b, w, h] of [[-6, 12, 15], [-15, 9.5, 13], [-23, 6.5, 12]]) cel(`M${-w} ${b} L0 ${b - h} L${w} ${b} C${w * 0.6} ${b + 3} ${w * 0.4} ${b} ${w * 0.2} ${b + 2.6} C${-w * 0.2} ${b} ${-w * 0.5} ${b + 3.4} ${-w} ${b} Z`, LEAF, { sh: `M1 ${b - h - 1} L${w * 0.3} ${b + 4} H${w + 2} V${b - h} Z`, hi: `M${-w * 0.7} ${b - 2} L-1 ${b - h + 2} L${-w * 0.2} ${b - 3} Z` });
    else cel('M-12 -10 C-17 -16 -13 -23 -8 -23 C-8 -31 5 -33 8 -25 C14 -25 17 -15 12 -10 C6 -5 -6 -5 -12 -10 Z', LEAF, { sh: 'M-14 -12 C-4 -8 6 -12 9 -26 H18 V-3 H-14 Z', hi: 'M-8 -21 C-7 -28 1 -30 4 -26 C0 -26 -4 -24 -8 -21 Z' });
  }, size);
}
