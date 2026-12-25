// The scene of the Ember Wood. Lantern Road is in hand/forest.js, Sunken Meadow in hand/meadow.js, the hall of the Drowned Bell in backdrop.js.
// It has a back part and a front part, and the path is always in the same place, so the fight looks the same everywhere.
import { hills, pick, repeat } from './backdrop.js';
import { glow } from './sprites.js';

function sky(ctx, width, height, ground, ...colors) {
  const g = ctx.createLinearGradient(0, 0, 0, ground);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
}

// ---------- Ember Wood: a forest that has burnt for a hundred years ----------

export function drawEmberWood(ctx, width, height, ground, camera, time) {
  sky(ctx, width, height, ground, '#1c0f1f', '#59202f', '#c4512f', '#f09a45');
  const sun = width * 0.76;
  glow(ctx, sun, 70, 110, 0.5, '255,120,60');
  ctx.fillStyle = '#ff9d58';
  ctx.beginPath(); ctx.arc(sun, 70, 25, 0, 7); ctx.fill();
  repeat(camera, 0.03, 170, width, 150, (x, i) => { // smoke, across the sun too
    ctx.fillStyle = 'rgba(38,16,34,.38)';
    const y = 34 + pick(i, 90) * 70;
    const drift = ((time * 4 + i * 40) % 60) - 30;
    ctx.beginPath(); ctx.ellipse(x + drift, y, 92, 9 + pick(i, 91) * 8, -0.04, 0, 7); ctx.fill();
  });
  hills(ctx, width, ground, camera, 0.07, '#7c2f33', 128, 105);
  repeat(camera, 0.07, 190, width, 60, (x, i) => { // far fires
    glow(ctx, x + pick(i, 92) * 90, ground - 62 - pick(i, 93) * 30, 26, 0.45 + 0.2 * Math.sin(time * 3 + i), '255,170,70');
  });
  hills(ctx, width, ground, camera, 0.18, '#4b2030', 82, 80);

  const trunks = (speed, gap, color, tall, wide, salt, burns) => repeat(camera, speed, gap, width, 90, (x, i) => { // bare trunks with broken branches
    const mid = x + pick(i, salt) * gap * 0.5;
    const h = tall * (0.75 + pick(i, salt + 1) * 0.5);
    const w = wide * (0.7 + pick(i, salt + 2) * 0.6);
    const lean = (pick(i, salt + 3) - 0.5) * 24;
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(mid - w, ground); ctx.lineTo(mid + lean - w * 0.35, ground - h); ctx.lineTo(mid + lean, ground - h - 15); ctx.lineTo(mid + lean + w * 0.4, ground - h + 5); ctx.lineTo(mid + w, ground); ctx.fill();
    ctx.lineWidth = w * 0.5;
    ctx.beginPath();
    for (const [at, side, long] of [[0.55, 1, 30], [0.7, -1, 26], [0.86, 1, 18]]) {
      const bx = mid + lean * at;
      const by = ground - h * at;
      ctx.moveTo(bx, by); ctx.lineTo(bx + side * long, by - 20); ctx.lineTo(bx + side * (long + 5), by - 38);
    }
    ctx.stroke();
    if (!burns || pick(i, salt + 4) > 0.62) return;
    glow(ctx, mid + lean * 0.4, ground - h * 0.35, 46, 0.42 + 0.1 * Math.sin(time * 4 + i), '255,120,50');
    ctx.strokeStyle = '#ff8a3a'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(mid, ground - 8); ctx.lineTo(mid - 3 + lean * 0.2, ground - h * 0.22); ctx.lineTo(mid + 3 + lean * 0.35, ground - h * 0.36); ctx.lineTo(mid + lean * 0.55, ground - h * 0.56); ctx.stroke();
  });
  trunks(0.32, 82, '#38182a', 128, 7, 100, false);
  trunks(0.55, 158, '#231020', 168, 12, 110, true);

  const ash = ctx.createLinearGradient(0, ground - 8, 0, height);
  ash.addColorStop(0, '#5a4049'); ash.addColorStop(1, '#25151f');
  ctx.fillStyle = ash;
  ctx.fillRect(0, ground - 8, width, height);
  ctx.fillStyle = '#80676a';
  ctx.fillRect(0, ground + 2, width, 20);
  ctx.fillStyle = '#4b343d';
  ctx.fillRect(0, ground + 20, width, 3);
  repeat(camera, 1, 52, width, 40, (x, i) => {
    ctx.fillStyle = '#a08a88';
    ctx.beginPath(); ctx.ellipse(x + pick(i, 120) * 34, ground + 7 + pick(i, 121) * 9, 6, 2.2, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2a1722'; ctx.lineWidth = 2; // burnt stalks
    ctx.beginPath();
    for (const d of [-4, 1, 5]) { ctx.moveTo(x + d * 0.4, ground - 5); ctx.lineTo(x + d, ground - 12 - pick(i, 122 + d) * 6); }
    ctx.stroke();
  });
  repeat(camera, 1, 176, width, 60, (x, i) => { // cracks with fire in them
    const y = ground + 33;
    const far = pick(i, 130) * 60;
    glow(ctx, x + far + 22, y, 30, 0.4 + 0.12 * Math.sin(time * 2.4 + i), '255,110,40');
    ctx.strokeStyle = '#ff9a3c'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x + far, y - 3); ctx.lineTo(x + far + 14, y + 3); ctx.lineTo(x + far + 25, y - 2); ctx.lineTo(x + far + 44, y + 5); ctx.stroke();
  });
  repeat(camera, 1, 330, width, 80, (x, i) => { // iron baskets with fire
    ctx.strokeStyle = '#1a0d18'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, ground - 2); ctx.lineTo(x, ground - 78); ctx.stroke();
    glow(ctx, x, ground - 94, 74, 0.5 + 0.06 * Math.sin(time * 7 + i), '255,140,60');
    for (const [color, s] of [['#ff6a24', 1], ['#ffd05a', 0.55]]) {
      const lick = Math.sin(time * 6 + i) * 2;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(x - 10 * s, ground - 84); ctx.quadraticCurveTo(x - 13 * s, ground - 84 - 16 * s, x + lick, ground - 84 - 32 * s); ctx.quadraticCurveTo(x + 13 * s, ground - 84 - 14 * s, x + 10 * s, ground - 84); ctx.fill();
    }
    ctx.fillStyle = '#1a0d18';
    ctx.beginPath(); ctx.moveTo(x - 14, ground - 90); ctx.lineTo(x + 14, ground - 90); ctx.lineTo(x + 8, ground - 75); ctx.lineTo(x - 8, ground - 75); ctx.fill();
  });
}

export function drawEmberWoodFront(ctx, width, height, camera, time) {
  repeat(camera, 1.25, 170, width, 60, (x, i) => { // roots and burnt twigs, close by
    ctx.strokeStyle = '#150a14'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    for (const k of [-1, 0, 1]) { const top = height - 16 - pick(i, k + 140) * 18; ctx.moveTo(x + k * 8, height + 4); ctx.lineTo(x + k * 17, top); ctx.lineTo(x + k * 17 + 8, top - 8); }
    ctx.stroke();
  });
  const before = ctx.globalAlpha;
  repeat(camera, 0.8, 58, width, 40, (x, i) => { // embers on the wind
    const age = (time * (0.09 + pick(i, 145) * 0.07) + pick(i, 146)) % 1;
    ctx.globalAlpha = before * Math.sin(age * Math.PI) * 0.9;
    ctx.fillStyle = i % 3 ? '#ffb45a' : '#ff7038';
    const size = 1.6 + pick(i, 147) * 1.8;
    ctx.fillRect(x + age * 60 + Math.sin(time * 1.6 + i) * 8, height - 40 - age * (height - 70), size, size);
  });
  ctx.globalAlpha = before;
}
