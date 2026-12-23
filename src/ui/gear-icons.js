// Small gear icons, drawn in code. One drawing per gear type, on a 24 by 24 grid, with the pens from skill-icons.js.
import { drawIcon } from './skill-icons.js';

// color, accent: red, green, blue, picked to match the heroes who wear the gear.
export const GEAR_ICONS = {
  sword: { color: '196,212,226', accent: '242,184,75', draw: (p) => { p.f([[20, 2], [22, 4], [21, 8], [11, 17], [7, 13], [16, 3]], 1); p.l([[5, 11], [13, 19]], 2, 2.6); p.l([[8, 16], [3, 21]], 2, 2.8); } },
  staff: { color: '255,160,70', accent: '196,150,104', draw: (p) => { p.l([[5, 22], [15, 9]], 2, 2.6); p.l([[11, 8], [13, 3], [19, 2], [22, 7], [19, 12], [15, 12]], 2, 1.8); p.d(17, 7, 3.2, 1); } },
  bow: { color: '130,205,120', accent: '243,234,215', draw: (p) => { p.l([[8, 2], [15, 5], [18, 12], [15, 19], [8, 22]], 1, 2.8); p.l([[8, 2], [8, 22]], 2, 1.2); p.l([[3, 12], [19, 12]], 2, 1.6); p.f([[22, 12], [17, 9], [17, 15]], 2); } },
  gloves: { color: '190,130,84', accent: '242,184,75', draw: (p) => { p.f([[8, 16], [4, 11], [5, 8], [8, 10], [8, 4], [10, 3], [12, 5], [14, 3], [16, 5], [18, 5], [19, 8], [18, 16]], 1); p.l([[8, 19], [18, 19]], 2, 3.4); p.l([[12, 6], [12, 10]], 2, 1); p.l([[15.5, 6], [15.5, 10]], 2, 1); } },
  hat: { color: '110,140,205', accent: '242,184,75', draw: (p) => { p.f([[6, 16], [9, 7], [15, 2], [19, 5], [15, 7], [18, 16]], 1); p.f([[1, 18], [6, 15], [18, 15], [23, 18], [18, 21], [6, 21]], 1); p.l([[6.5, 15], [17.5, 15]], 2, 2.4); } },
  shoes: { color: '176,104,78', accent: '243,234,215', draw: (p) => { p.f([[5, 3], [13, 3], [13, 11], [21, 14], [22, 18], [4, 18]], 1); p.l([[4, 20], [22, 20]], 2, 2.6); p.l([[5, 6], [13, 6]], 2, 2); p.l([[12, 12], [15, 10.5]], 2, 1.4); } },
};

export function drawGearIcon(canvas, type) {
  const { draw, color, accent } = GEAR_ICONS[type];
  drawIcon(canvas, draw, color, accent, 36);
}
