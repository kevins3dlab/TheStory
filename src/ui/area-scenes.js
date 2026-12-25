// The scenes of Sunken Meadow and Ember Wood. Lantern Road is in hand/forest.js, the hall of the Drowned Bell in backdrop.js.
// Each has a back part and a front part, and the path is always in the same place, so the fight looks the same everywhere.
import { hills, pick, repeat } from './backdrop.js';
import { glow } from './sprites.js';

function sky(ctx, width, height, ground, ...colors) {
  const g = ctx.createLinearGradient(0, 0, 0, ground);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
}

// ---------- Sunken Meadow: a village that the water took, early in the morning ----------

function mist(ctx, width, y, h, strength) {
  const g = ctx.createLinearGradient(0, y - h, 0, y + h);
  g.addColorStop(0, 'rgba(205,232,218,0)'); g.addColorStop(0.5, `rgba(205,232,218,${strength})`); g.addColorStop(1, 'rgba(205,232,218,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, y - h, width, h * 2);
}

export function drawMeadow(ctx, width, height, ground, camera, time) {
  sky(ctx, width, height, ground, '#1d4a55', '#3f8582', '#a9bd8e');
  const sun = width * 0.72;
  glow(ctx, sun, 92, 120, 0.55, '255,236,170');
  ctx.fillStyle = '#fbeebb';
  ctx.beginPath(); ctx.arc(sun, 92, 27, 0, 7); ctx.fill();
  hills(ctx, width, ground, camera, 0.06, '#5c9486', 105, 170);
  mist(ctx, width, ground - 66, 34, 0.5);

  repeat(camera, 0.2, 230, width, 120, (x, i) => { // roofs and a windmill that still look out of the water
    const left = x + pick(i, 50) * 60;
    ctx.fillStyle = '#3c6f6b';
    if (i % 3 === 0) {
      ctx.beginPath(); ctx.moveTo(left - 17, ground - 24); ctx.lineTo(left - 10, ground - 106); ctx.lineTo(left + 10, ground - 106); ctx.lineTo(left + 17, ground - 24); ctx.fill();
      ctx.beginPath(); ctx.moveTo(left - 14, ground - 104); ctx.lineTo(left, ground - 124); ctx.lineTo(left + 14, ground - 104); ctx.fill();
      ctx.save(); ctx.translate(left, ground - 102); ctx.rotate(time * 0.12 + i);
      ctx.strokeStyle = '#345f5d'; ctx.lineWidth = 3;
      for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -44); ctx.stroke(); if (k !== 2) ctx.fillRect(2, -43, 9, 30); }
      ctx.restore();
    } else {
      const w = 60 + pick(i, 51) * 30;
      ctx.save(); ctx.translate(left, ground - 26); ctx.rotate((pick(i, 52) - 0.5) * 0.22);
      ctx.beginPath(); ctx.moveTo(-w / 2, 12); ctx.lineTo(-w * 0.32, -26); ctx.lineTo(w * 0.32, -26); ctx.lineTo(w / 2, 12); ctx.fill();
      ctx.fillRect(w * 0.12, -42, 9, 22);
      ctx.restore();
    }
  });
  const lake = ctx.createLinearGradient(0, ground - 34, 0, ground);
  lake.addColorStop(0, '#8fb79a'); lake.addColorStop(1, '#3d7c7c');
  ctx.fillStyle = lake;
  ctx.fillRect(0, ground - 34, width, 40);
  repeat(camera, 0.3, 64, width, 40, (x, i) => { // light on the water
    ctx.strokeStyle = `rgba(250,250,215,${0.25 + 0.2 * Math.sin(time * 1.2 + i * 2.2)})`;
    ctx.lineWidth = 1.6;
    const y = ground - 28 + pick(i, 53) * 18;
    const w = 14 + pick(i, 54) * 26;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  });

  repeat(camera, 0.55, 190, width, 90, (x, i) => { // willows
    const mid = x + pick(i, 55) * 70;
    const tall = 104 + pick(i, 56) * 34;
    ctx.strokeStyle = '#24474a'; ctx.lineCap = 'round';
    ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(mid, ground - 4); ctx.quadraticCurveTo(mid - 9, ground - tall * 0.6, mid + 4, ground - tall); ctx.stroke();
    ctx.fillStyle = '#2f5f55';
    for (const [dx, dy, r] of [[-26, -4, 25], [4, -20, 31], [33, -3, 25]]) { ctx.beginPath(); ctx.arc(mid + dx, ground - tall + dy, r, 0, 7); ctx.fill(); }
    ctx.strokeStyle = '#2f5f55'; ctx.lineWidth = 5;
    ctx.beginPath();
    for (let k = -5; k <= 5; k++) {
      const top = mid + 4 + k * 10;
      ctx.moveTo(top, ground - tall + 6);
      ctx.quadraticCurveTo(top + k * 1.5, ground - tall + 34, top + k * 2 + Math.sin(time * 0.9 + k + i) * 4, ground - tall + 54 + pick(i * 7 + k, 57) * 32);
    }
    ctx.stroke();
  });
  mist(ctx, width, ground - 20, 24, 0.35);

  const water = ctx.createLinearGradient(0, ground - 8, 0, height); // shallow water, and a path of planks through it
  water.addColorStop(0, '#5b9a8c'); water.addColorStop(0.35, '#34736f'); water.addColorStop(1, '#173f47');
  ctx.fillStyle = water;
  ctx.fillRect(0, ground - 8, width, height);
  ctx.fillStyle = '#1b3f42';
  ctx.fillRect(0, ground + 19, width, 6);
  repeat(camera, 1, 26, width, 30, (x, i) => {
    ctx.fillStyle = ['#a08a63', '#93805e', '#ab9670'][Math.floor(pick(i, 58) * 3)];
    ctx.fillRect(x + 1, ground + 1 + pick(i, 59) * 2, 24, 19);
    ctx.fillStyle = 'rgba(60,40,40,.35)';
    ctx.fillRect(x + 1, ground + 17, 24, 3);
    ctx.fillRect(x + 6 + pick(i, 60) * 9, ground + 4, 1.5, 11);
  });
  repeat(camera, 1, 122, width, 50, (x, i) => { // lily pads and reeds at the edge
    ctx.fillStyle = '#6fa352';
    for (const [dx, y, r] of [[0, 36, 13], [25, 45, 9]]) { ctx.beginPath(); ctx.ellipse(x + dx + pick(i, 61) * 30, ground + y, r, r * 0.3, 0, 0.4, 6.1); ctx.lineTo(x + dx + pick(i, 61) * 30, ground + y); ctx.fill(); }
    if (pick(i, 62) < 0.5) { ctx.fillStyle = '#f4a6c4'; ctx.beginPath(); ctx.ellipse(x + 2 + pick(i, 61) * 30, ground + 33, 4.5, 3, 0, 0, 7); ctx.fill(); }
    ctx.strokeStyle = '#86ad5a'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = 0; k < 5; k++) { ctx.moveTo(x + 60 + k * 4, ground - 3); ctx.lineTo(x + 60 + k * 5 + Math.sin(time + i + k) * 2, ground - 18 - pick(i, 63 + k) * 14); }
    ctx.stroke();
  });
  repeat(camera, 1, 330, width, 80, (x, i) => { // posts with a small green light, half sunk
    const lean = (pick(i, 70) - 0.5) * 16;
    ctx.strokeStyle = '#234044'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, ground); ctx.lineTo(x + lean, ground - 76); ctx.stroke();
    glow(ctx, x + lean, ground - 86, 62, 0.5, '190,255,170');
    ctx.fillStyle = '#d9f7a0'; ctx.strokeStyle = '#234044'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(x + lean - 8, ground - 96, 16, 20, 5); ctx.fill(); ctx.stroke();
  });
}

export function drawMeadowFront(ctx, width, height, camera, time) {
  repeat(camera, 1.25, 150, width, 60, (x, i) => { // reeds, close by
    ctx.lineCap = 'round';
    for (let k = -2; k <= 2; k++) {
      const top = height - 18 - pick(i, k + 80) * 20;
      const tip = x + k * 10 + Math.sin(time * 0.8 + i) * 3;
      ctx.strokeStyle = '#173a3a'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(x + k * 6, height + 4); ctx.lineTo(tip, top); ctx.stroke();
      if (k % 2 === 0) { ctx.strokeStyle = '#4a3226'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(tip, top); ctx.lineTo(tip, top + 9); ctx.stroke(); }
    }
  });
  repeat(camera, 0.8, 130, width, 40, (x, i) => { // small lights that dance over the water
    const y = 165 + pick(i, 85) * 60 + Math.sin(time * 0.9 + i) * 10;
    glow(ctx, x + Math.sin(time * 0.5 + i * 3) * 26, y, 10, 0.35 + 0.3 * Math.sin(time * 1.9 + i * 1.7), '200,255,190');
  });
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
