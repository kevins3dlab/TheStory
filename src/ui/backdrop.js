// Helpers for the scenes behind the fight, and the hall of the Drowned Bell. Far things move slower than near things (parallax).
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
