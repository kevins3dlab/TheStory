// Where a new number of the fight goes, so numbers can be read and stay with whoever was hit. Only positions, no drawing.
const TOP = 14; // no number starts above this
const BESIDE = [0, 1, -1]; // the columns over a tall monster: the middle first, then a little to the right and to the left

// t and taken: { x, y, size }. halfWidth(t), rise(t): how wide it is, and how far it has floated up. chance: a number from 0 to 1. lowest: where the face begins.
// faces: { x, y, size, half } of big monsters: nobody's number lies on them, also not that of somebody in front.
// Numbers stack upwards. If there is no room left above, as over a tall boss, they fill the free places around the top of its head,
// a little out of line. They never cover the face and never wander off to the side. Gives back { x, y, instead }. instead: the old number that has to make room.
export function placeFor(t, taken, { halfWidth, rise, lowest, chance = 0.5, faces = [] }) {
  const wide = halfWidth(t);
  const hits = (x, y) => faces.find((o) => Math.abs(o.x - x) < o.half + wide && Math.abs(o.y - y) < (o.size + t.size) / 2) ?? taken.find((o) => Math.abs(o.x - x) < halfWidth(o) + wide && Math.abs(o.y - rise(o) - y) < (o.size + t.size) / 2);
  let y = Math.max(TOP, t.y);
  for (let tries = 0; tries < 12 && y >= TOP; tries++) {
    const hit = hits(t.x, y);
    if (!hit) return { x: t.x, y, instead: null };
    y = hit.y - (faces.includes(hit) ? 0 : rise(hit)) - (hit.size + t.size) / 2 - 1;
  }
  const lean = (chance - 0.5) * 14; // not in a perfect line
  const from = Math.max(TOP, t.y);
  for (let row = 0; !row || from + row * (t.size + 1) <= lowest; row++) {
    for (const side of BESIDE) {
      const place = { x: t.x + side * Math.min(44, wide + 10) + lean, y: from + row * (t.size + 1) };
      if (!hits(place.x, place.y)) return { ...place, instead: null };
    }
  }
  const instead = taken.filter((o) => Math.abs(o.x - t.x) < 70).sort((a, b) => b.age - a.age)[0] ?? null;
  return instead ? { x: instead.x, y: Math.max(TOP, instead.y - rise(instead)), instead } : { x: t.x, y: from, instead };
}
