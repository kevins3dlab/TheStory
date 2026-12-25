// The night scene behind the fight. Far things move slower than near things (parallax).
import { glow } from './sprites.js';

// The same number in always gives the same "random" number out, so trees stay put.
export const pick = (n, salt) => {
  const v = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

// Calls draw(x, index) for each repeating item now on screen.
export function repeat(camera, speed, spacing, width, margin, draw) {
  const shift = camera * speed;
  for (let i = Math.floor((shift - margin) / spacing); i * spacing - shift < width + margin; i++) draw(i * spacing - shift, i);
}

export function hills(ctx, width, ground, camera, speed, color, height, wave) {
  const at = (x) => {
    const w = (x + camera * speed) / wave;
    return ground - height * (0.62 + 0.26 * Math.sin(w) + 0.12 * Math.sin(w * 2.3 + 1));
  };
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, ground + 5);
  for (let x = 0; x <= width + 8; x += 8) ctx.lineTo(x, at(x));
  ctx.lineTo(width + 8, ground + 5);
  ctx.fill();
}

export function drawBackdrop(ctx, width, height, ground, camera, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, '#16222f');
  sky.addColorStop(0.6, '#294157');
  sky.addColorStop(1, '#4b5f6c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  repeat(camera, 0.02, 34, width, 10, (x, i) => { // stars
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(time * 1.5 + i * 2);
    ctx.fillStyle = '#f3ead7';
    ctx.beginPath();
    ctx.arc(x + pick(i, 1) * 30, 8 + pick(i, 2) * 105, 0.7 + pick(i, 3) * 1.1, 0, 7);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  const moon = width * 0.8;
  glow(ctx, moon, 52, 52, 0.45, '243,234,215');
  ctx.fillStyle = '#f6ecd2';
  ctx.beginPath(); ctx.arc(moon, 52, 22, 0, 7); ctx.fill();
  ctx.fillStyle = '#e4d6b4';
  for (const [x, y, r] of [[-7, -4, 4], [6, 6, 5], [5, -10, 2.500]]) { ctx.beginPath(); ctx.arc(moon + x, 52 + y, r, 0, 7); ctx.fill(); }

  hills(ctx, width, ground, camera, 0.08, '#2c4358', 125, 130);
  hills(ctx, width, ground, camera, 0.18, '#25394c', 85, 90);

  repeat(camera, 0.3, 150, width, 90, (x, i) => { // little houses with lit windows
    if (pick(i, 4) < 0.3) return;
    const w = 34 + pick(i, 5) * 22;
    const h = 28 + pick(i, 6) * 16;
    const left = x + pick(i, 7) * 50;
    ctx.fillStyle = '#1d2e3e';
    ctx.fillRect(left, ground - 14 - h, w, h + 14);
    ctx.beginPath();
    ctx.moveTo(left - 7, ground - 13 - h);
    ctx.lineTo(left + w / 2, ground - 38 - h);
    ctx.lineTo(left + w + 7, ground - 13 - h);
    ctx.fill();
    ctx.fillRect(left + w * 0.7, ground - 40 - h, 7, 20);
    for (const wx of [0.2, 0.6]) {
      glow(ctx, left + w * wx + 4, ground - h, 16, 0.35);
      ctx.fillStyle = '#f2b84b';
      ctx.fillRect(left + w * wx, ground - 5 - h, 8, 10);
    }
  });

  repeat(camera, 0.55, 74, width, 60, (x, i) => { // trees
    const size = 0.8 + pick(i, 8) * 0.7;
    const mid = x + pick(i, 9) * 40;
    ctx.fillStyle = '#1a2b33';
    ctx.fillRect(mid - 3, ground - 30, 6, 32);
    if (pick(i, 10) < 0.5) {
      for (const [y, w] of [[-18, 24], [-40, 19], [-60, 13]]) {
        ctx.beginPath();
        ctx.moveTo(mid - w * size, ground + y * size);
        ctx.lineTo(mid, ground + (y - 34) * size);
        ctx.lineTo(mid + w * size, ground + y * size);
        ctx.fill();
      }
    } else {
      for (const [dx, y, r] of [[-12, -42, 17], [12, -44, 16], [0, -58, 19]]) {
        ctx.beginPath(); ctx.arc(mid + dx * size, ground + y * size, r * size, 0, 7); ctx.fill();
      }
    }
  });

  const grass = ctx.createLinearGradient(0, ground - 8, 0, height); // ground and path
  grass.addColorStop(0, '#4d6b45');
  grass.addColorStop(1, '#2b4236');
  ctx.fillStyle = grass;
  ctx.fillRect(0, ground - 8, width, height);
  ctx.fillStyle = '#8a7656';
  ctx.fillRect(0, ground + 2, width, 20);
  ctx.fillStyle = '#6f5f48';
  ctx.fillRect(0, ground + 20, width, 3);

  repeat(camera, 1, 46, width, 30, (x, i) => { // stones and grass
    ctx.fillStyle = '#a08c6a';
    ctx.beginPath(); ctx.ellipse(x + pick(i, 11) * 30, ground + 8 + pick(i, 12) * 9, 5, 2.200, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6f9460';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const d of [-4, 0, 4]) { ctx.moveTo(x + d * 0.4, ground - 5); ctx.lineTo(x + d, ground - 13); }
    ctx.stroke();
  });

  repeat(camera, 1, 330, width, 80, (x) => { // lantern posts
    const lean = Math.sin(time * 1.4 + x * 0.001) * 2;
    ctx.strokeStyle = '#16202b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, ground - 2); ctx.lineTo(x, ground - 100); ctx.quadraticCurveTo(x, ground - 114, x + 20, ground - 110);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + 20, ground - 110); ctx.lineTo(x + 20 + lean, ground - 98); ctx.stroke();
    glow(ctx, x + 20 + lean, ground - 88, 80, 0.4);
    ctx.fillStyle = '#f2b84b';
    ctx.beginPath(); ctx.roundRect(x + 12 + lean, ground - 98, 16, 20, 5); ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff1c9';
    ctx.beginPath(); ctx.ellipse(x + 20 + lean, ground - 87, 3, 5, 0, 0, 7); ctx.fill();
  });
}

// The sunken tower of the Drowned Bell: pillars, broken windows with moonlight, and water on the floor.
export function drawHall(ctx, width, height, ground, camera, time) {
  const dark = ctx.createLinearGradient(0, 0, 0, ground);
  dark.addColorStop(0, '#0d1626'); dark.addColorStop(0.7, '#1b3448'); dark.addColorStop(1, '#2c5563');
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, width, height);
  repeat(camera, 0.25, 210, width, 120, (x, i) => { // high windows, and the light that falls through
    const top = 34 + pick(i, 40) * 18;
    const light = ctx.createLinearGradient(0, top, 0, ground);
    light.addColorStop(0, 'rgba(150,215,235,.3)'); light.addColorStop(1, 'rgba(150,215,235,0)');
    ctx.fillStyle = light;
    ctx.beginPath(); ctx.moveTo(x - 18, top); ctx.lineTo(x + 18, top); ctx.lineTo(x - 28, ground); ctx.lineTo(x - 108, ground); ctx.fill();
    ctx.fillStyle = '#7fb6c8';
    ctx.beginPath(); ctx.moveTo(x - 18, top + 76); ctx.lineTo(x - 18, top + 12); ctx.quadraticCurveTo(x - 16, top - 14, x, top - 24); ctx.quadraticCurveTo(x + 16, top - 14, x + 18, top + 12); ctx.lineTo(x + 18, top + 76); ctx.fill();
    ctx.strokeStyle = '#142536'; ctx.lineWidth = 4; ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, top - 22); ctx.lineTo(x, top + 76); ctx.moveTo(x - 18, top + 24); ctx.lineTo(x + 18, top + 24); ctx.stroke();
  });
  repeat(camera, 0.5, 168, width, 70, (x, i) => { // pillars, some of them broken
    const top = pick(i, 41) < 0.35 ? ground - 70 - pick(i, 42) * 60 : -5;
    ctx.fillStyle = '#1d3142'; ctx.fillRect(x - 17, top, 34, ground - top);
    ctx.fillStyle = '#2c475a'; ctx.fillRect(x - 17, top, 9, ground - top);
    ctx.fillStyle = '#13222f'; ctx.fillRect(x - 25, ground - 17, 50, 17);
    if (top > 0) { ctx.beginPath(); ctx.moveTo(x - 17, top); ctx.lineTo(x - 8, top - 13); ctx.lineTo(x + 1, top - 3); ctx.lineTo(x + 9, top - 18); ctx.lineTo(x + 17, top); ctx.fill(); }
    ctx.strokeStyle = '#3f7a5c'; ctx.lineWidth = 3; // weed
    ctx.beginPath(); ctx.moveTo(x + 9, Math.max(0, top)); ctx.quadraticCurveTo(x + 15 + Math.sin(time + i) * 3, top + 40, x + 8, Math.max(0, top) + 62 + pick(i, 43) * 30); ctx.stroke();
  });
  repeat(camera, 0.7, 260, width, 60, (x, i) => { // drowned lanterns that still burn, cold and small
    const sway = Math.sin(time * 0.9 + i * 2) * 4;
    const y = 88 + pick(i, 44) * 30;
    ctx.strokeStyle = '#101c28'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + sway, y); ctx.stroke();
    glow(ctx, x + sway, y + 9, 62, 0.45, '84,228,240');
    ctx.fillStyle = '#7deee6';
    ctx.beginPath(); ctx.roundRect(x + sway - 7, y, 14, 19, 5); ctx.fill(); ctx.stroke();
  });
  const water = ctx.createLinearGradient(0, ground - 8, 0, height);
  water.addColorStop(0, '#4f8a94'); water.addColorStop(0.3, '#2c6272'); water.addColorStop(1, '#122c40');
  ctx.fillStyle = water;
  ctx.fillRect(0, ground - 8, width, height);
  repeat(camera, 1, 58, width, 40, (x, i) => { // stones under the water, and light on it
    ctx.fillStyle = 'rgba(14,34,50,.4)';
    ctx.beginPath(); ctx.roundRect(x, ground + 4 + pick(i, 45) * 10, 42, 9, 3); ctx.fill();
    ctx.strokeStyle = `rgba(200,250,246,${0.28 + 0.2 * Math.sin(time * 1.3 + i * 2)})`; ctx.lineWidth = 1.6;
    const y = ground - 3 + pick(i, 46) * 34;
    ctx.beginPath(); ctx.moveTo(x + 6 + Math.sin(time + i) * 5, y); ctx.lineTo(x + 34 + Math.sin(time + i) * 5, y); ctx.stroke();
  });
}

export function drawForeground(ctx, width, height, camera, time) {
  repeat(camera, 1.25, 120, width, 40, (x, i) => {
    ctx.strokeStyle = '#1b2d2a';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let b = -2; b <= 2; b++) { ctx.moveTo(x + b * 4, height + 4); ctx.lineTo(x + b * 8 + Math.sin(time + i) * 2, height - 14 - pick(i, b + 20) * 12); }
    ctx.stroke();
  });
  repeat(camera, 0.8, 95, width, 40, (x, i) => { // fireflies
    const fx = x + Math.sin(time * 0.7 + i * 3) * 22;
    const fy = 150 + pick(i, 30) * 75 + Math.sin(time * 1.1 + i) * 12;
    glow(ctx, fx, fy, 9, 0.35 + 0.35 * Math.sin(time * 2.4 + i * 1.7), '255,226,140');
  });
}
