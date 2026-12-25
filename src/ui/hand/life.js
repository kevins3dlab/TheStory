// What makes a finished picture look alive: it breathes, crouches before a strike, stretches into it, and gives way when it is hit.
// The feet stay on the ground. A little stretch looks alive, too much looks broken: never more than MOST.
export const MOST = 0.16;
const hold = (v) => Math.max(-MOST, Math.min(MOST, v));

// tall, wide: how much higher and wider than drawn. lean: how far the top goes forward. weight: big ones move less.
export function lifeOf({ time = 0, swing = 0, flash = 0, walking = false, weight = 1, calm = false }) {
  if (calm) return { tall: 0, wide: 0, lean: 0 };
  let tall = walking ? Math.abs(Math.sin(time * 12)) * 0.035 : Math.sin(time * 3.2) * 0.018;
  let lean = 0;
  const p = 1 - swing;
  if (swing > 0) {
    if (p < 0.14) { tall -= 0.1 * (p / 0.14); lean = -0.08 * (p / 0.14); } // crouches
    else { const spring = Math.exp(-(p - 0.14) * 5) * Math.cos((p - 0.14) * 13); tall -= 0.07 * spring; lean = 0.13 * spring; } // springs forward, and swings back into place
  }
  tall -= 0.09 * Math.min(1, flash);
  tall = hold(tall / weight);
  return { tall, wide: hold(-tall * 0.8), lean: hold(lean / weight) };
}
// way: 1 looks to the right, -1 to the left.
export function liven(ctx, life, way) {
  ctx.transform(1 + life.wide, 0, -life.lean * way, 1 + life.tall, 0, 0);
}
