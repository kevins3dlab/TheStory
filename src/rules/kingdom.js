// The rules for placing buildings. A layout says where each building stands: { hall: { x: 4, y: 4 }, ... }.
import { BUILDINGS, LAND } from '../data/kingdom.js';

const BY_ID = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));

export const buildingOf = (id) => BY_ID[id];
export const startLayout = () => Object.fromEntries(BUILDINGS.map(({ id, x, y }) => [id, { x, y }]));

export function onLand(id, x, y) {
  const last = LAND - BY_ID[id].size;
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x <= last && y <= last;
}

// The nearest place where the whole building is on the land.
export function keepOnLand(id, x, y) {
  const last = LAND - BY_ID[id].size;
  const keep = (n) => Math.min(last, Math.max(0, Math.round(n)));
  return { x: keep(x), y: keep(y) };
}

// The id of another building that stands (partly) where this one would go, or null.
export function inTheWay(layout, id, x, y) {
  const { size } = BY_ID[id];
  const other = BUILDINGS.find((b) => {
    const at = layout[b.id];
    return b.id !== id && x < at.x + b.size && at.x < x + size && y < at.y + b.size && at.y < y + size;
  });
  return other?.id ?? null;
}

export const isFree = (layout, id, x, y) => onLand(id, x, y) && !inTheWay(layout, id, x, y);

// Gives a new layout, or the same one if the place is not free.
export const move = (layout, id, x, y) => (isFree(layout, id, x, y) ? { ...layout, [id]: { x, y } } : layout);

// The id of the building on this place, or null.
export function buildingAt(layout, x, y) {
  return BUILDINGS.find(({ id, size }) => x >= layout[id].x && x < layout[id].x + size && y >= layout[id].y && y < layout[id].y + size)?.id ?? null;
}

// The order to draw in, so that what stands in front covers what stands behind. Right for sizes 1 to 3.
export function backToFront(layout) {
  const depth = ({ id, size }) => layout[id].x + layout[id].y + size;
  return [...BUILDINGS].sort((a, b) => depth(a) - depth(b)).map((b) => b.id);
}
