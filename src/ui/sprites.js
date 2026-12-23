// Every character is drawn here with simple shapes. Our own art, no image files.
// All sprites have their feet at (0, 0). Heroes face right, monsters face left.
const INK = '#16202b';

const channel = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
function mix(a, b, t) {
  return `rgb(${[0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t)).join(',')})`;
}

// A small set of drawing tools. flash (0 to 1) washes every colour towards white.
function pen(ctx, flash) {
  const tint = (c) => (flash > 0 ? mix(c, '#fff6e0', flash) : c);
  const finish = (fill, line) => {
    if (fill) { ctx.fillStyle = tint(fill); ctx.fill(); }
    if (line) { ctx.strokeStyle = tint(INK); ctx.lineWidth = line; ctx.stroke(); }
  };
  ctx.lineJoin = ctx.lineCap = 'round';
  return {
    oval(x, y, rx, ry, fill, line = 2, turn = 0) {
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); finish(fill, line);
    },
    box(x, y, w, h, r, fill, line = 2) {
      ctx.beginPath(); ctx.roundRect(x, y, w, h, r); finish(fill, line);
    },
    // SVG-style path text, handy for odd shapes.
    path(d, fill, line = 2) {
      const p = new Path2D(d);
      if (fill) { ctx.fillStyle = tint(fill); ctx.fill(p); }
      if (line) { ctx.strokeStyle = tint(INK); ctx.lineWidth = line; ctx.stroke(p); }
    },
    stroke(d, color, width) {
      ctx.strokeStyle = tint(color); ctx.lineWidth = width; ctx.stroke(new Path2D(d));
    },
    at(x, y, turn, draw) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(turn); draw(); ctx.restore();
    },
  };
}

export function glow(ctx, x, y, r, strength = 0.5, rgb = '242,184,75') {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${strength})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function face(p, { sad, blink }) {
  p.oval(-3, -36, 3.4, 2, '#f09a83', 0);
  p.oval(15, -36, 2.6, 2, '#f09a83', 0);
  if (sad) {
    p.stroke('M-2 -41 Q1 -37.500 4 -41 M9 -41 Q12 -37.500 15 -41', INK, 2.2);
    p.stroke('M4 -31 Q7 -34 10 -31', INK, 2);
  } else if (blink) {
    p.stroke('M-1 -41 H4 M9 -41 H14', INK, 2.2);
    p.stroke('M5 -34.500 Q7 -33 9 -34.500', INK, 1.8);
  } else {
    p.oval(2, -41, 2.4, 3.8, INK, 0);
    p.oval(12, -41, 2.4, 3.8, INK, 0);
    p.oval(2.700, -42.500, 0.9, 1.2, '#ffffff', 0);
    p.oval(12.700, -42.500, 0.9, 1.2, '#ffffff', 0);
    p.stroke('M5 -34.500 Q7 -32.500 9 -34.500', INK, 1.8);
  }
}

const LOOKS = {
  fighter: { body: '#c9503f', legs: '#5a4636', sleeve: '#a83f32' },
  mage: { body: '#5d4f97', legs: '#3b3263', sleeve: '#4c4080' },
  archer: { body: '#4f8560', legs: '#6b5136', sleeve: '#3f6d4e' },
};

// pose: time, walking, swing (1 just started, 0 finished), flash, sad
export function drawHero(ctx, cls, { time = 0, walking = false, swing = 0, flash = 0, sad = false }) {
  const p = pen(ctx, flash);
  const look = LOOKS[cls];
  const stride = walking ? Math.sin(time * 11) : 0;
  const bob = walking ? Math.abs(Math.cos(time * 11)) * 3 : Math.sin(time * 2.6) * 0.8;
  const reach = Math.sin(swing * Math.PI); // out and back
  const blink = time % 3.7 < 0.13;

  p.oval(-5 + stride * 5, -3 - Math.max(0, stride) * 3, 6, 4, look.legs);
  p.oval(6 - stride * 5, -3 - Math.max(0, -stride) * 3, 6, 4, look.legs);

  ctx.save();
  ctx.translate(reach * (cls === 'fighter' ? 7 : -2), -bob);

  if (cls === 'fighter') {
    p.path('M-9 -24 Q-22 -16 -19 -5 Q-12 -9 -4 -7 Z', '#8c3329'); // cape
    p.box(-11, -26, 23, 22, 8, look.body);
    p.box(-11, -13, 23, 4, 1, '#5a4636', 0);
    p.oval(1, -11, 3, 3, '#f2b84b', 1.5);
    p.oval(5, -41, 18, 16, '#f6cfa8');
    face(p, { sad, blink });
    p.path('M-14 -43 Q-13 -62 6 -61 Q23 -60 23 -45 Q14 -51 6 -49 Q-4 -49 -7 -36 Q-13 -36 -14 -43 Z', '#9fb0bd'); // helmet
    p.path('M2 -60 Q-4 -73 -17 -67 Q-10 -63 -7 -56 Z', '#f2b84b'); // plume
    if (!sad) {
      p.at(-6, -19, -0.35 + reach * 1.9, () => { // sword
        p.box(-2.500, -36, 6, 30, 3, '#e8edf0');
        p.box(-7, -8, 15, 4, 2, '#f2b84b');
        p.box(-1.500, -5, 4, 8, 2, '#5a4636');
        p.oval(0, 0, 4, 4, look.sleeve);
      });
      p.oval(15, -15, 10, 12, '#3e6484'); // shield with a lantern on it
      p.oval(15, -15, 6.5, 8.500, '#f3ead7', 0);
      p.box(12.500, -18, 5, 7, 1.5, '#f2b84b', 1.2);
    }
  }

  if (cls === 'mage') {
    p.path('M-8 -26 Q-17 -8 -14 -2 Q1 3 16 -2 Q17 -10 10 -26 Z', look.body); // robe
    p.stroke('M-13 -5 Q1 0 15 -5', '#f2b84b', 2.5);
    p.path('M-11 -48 Q-17 -30 -10 -23 L-2 -28 Z', '#e9dcc6'); // hair
    p.oval(5, -40, 17, 15, '#f3c9a5');
    face(p, { sad, blink });
    if (!sad) wizardHat(p);
    if (!sad) {
      p.at(17, -15, reach * 0.45, () => { // staff with a lantern
        p.stroke('M0 14 V-40 Q1 -48 9 -46', INK, 6);
        p.stroke('M0 14 V-40 Q1 -48 9 -46', '#8a6440', 3);
        glow(ctx, 10, -36, 18 + reach * 14, 0.6);
        p.box(5.500, -43, 9, 12, 3, '#f2b84b', 1.8);
        p.oval(10, -37, 2, 3, '#fff6e0', 0);
        p.oval(0, 0, 4, 4, look.sleeve);
      });
    }
  }

  if (cls === 'archer') {
    if (!sad) {
      p.at(-10, -20, -0.4, () => { // quiver
        p.stroke('M-2 -12 V-19 M3 -12 V-20', '#f3ead7', 2.5);
        p.box(-6, -13, 12, 20, 3, '#7a5534');
      });
    }
    p.box(-10, -26, 21, 22, 8, look.body);
    p.stroke('M-9 -23 L10 -9', '#7a5534', 3);
    p.path('M-12 -34 Q-27 -50 -18 -62 Q-4 -66 9 -61 Q24 -55 23 -40 Q22 -26 5 -25 Q-8 -25 -12 -34 Z', look.sleeve); // hood
    p.oval(7, -40, 14.500, 13, '#e9b98f');
    p.path('M-6 -45 Q4 -56 20 -47 Q12 -49 6 -45 Q1 -48 -6 -45 Z', '#8a4b2c', 1.2); // fringe
    face(p, { sad, blink });
    if (!sad) {
      const pull = swing > 0.5 ? (1 - swing) * 14 : 0;
      p.at(18, -18, 0, () => { // bow
        p.stroke(`M0 -20 L${-pull} 0 L0 20`, '#f3ead7', 1.2);
        p.stroke('M0 -20 Q15 0 0 20', INK, 6);
        p.stroke('M0 -20 Q15 0 0 20', '#b9824a', 3);
        p.oval(7, 0, 4, 4, look.body);
      });
    }
  }
  ctx.restore();
}

function wizardHat(p) {
  p.path('M-8 -52 Q-4 -72 -12 -86 Q8 -84 20 -53 Z', '#5d4f97');
  p.path('M-12 -86 Q-22 -86 -21 -77 Q-16 -81 -9 -78 Z', '#5d4f97');
  p.oval(6, -52, 23, 5.500, '#6f60ad', 2, 0.05);
  p.path('M4 -72 l2.200 4.500 5 .6 -3.700 3.400 1 4.900 -4.500 -2.400 -4.400 2.400 1 -4.900 -3.700 -3.400 5 -.6 Z', '#f2b84b', 1);
}

// Lying on the ground, crying, with their things dropped beside them.
export function drawFallen(ctx, cls, since, time) {
  const p = pen(ctx, 0);
  const t = Math.min(1, since / 0.45);
  const hop = Math.sin(t * Math.PI) * 14;
  if (cls === 'fighter') {
    p.at(30, -4, 1.45, () => { p.box(-3, -20, 6, 30, 3, '#e8edf0'); p.box(-7, 8, 15, 4, 2, '#f2b84b'); });
  } else if (cls === 'mage') {
    p.at(22, 20, 0.12, () => wizardHat(p));
  } else {
    p.at(28, -3, 1.500, () => p.stroke('M0 -18 Q14 0 0 18', '#b9824a', 3.500));
  }
  p.at(14, -11 - hop, -t * 1.5, () => {
    drawHero(ctx, cls, { sad: t > 0.4, time: 0 });
  });
  if (t < 1) return;
  for (let i = 0; i < 4; i++) { // little fountains of tears
    const age = (time * 0.9 + i / 4) % 1;
    const side = i % 2 ? 1 : -1;
    ctx.globalAlpha = 1 - age;
    p.oval(-27 + side * (4 + age * 16), -24 - Math.sin(age * Math.PI) * 14 + age * 16, 2.2, 3, '#a9dcf2', 0);
  }
  ctx.globalAlpha = 1;
}

const eyes = (p, x, y, gap, size = 4) => {
  for (const side of [0, gap]) {
    p.oval(x + side, y, size, size * 1.25, '#fffaf0', 1.5);
    p.oval(x + side - size * 0.3, y + 0.5, size * 0.5, size * 0.75, INK, 0);
  }
};

const MONSTER_ART = {
  mossling(p, { time, reach }) {
    const squash = Math.sin(time * 7) * 1.5;
    p.oval(-8, -3, 6, 4, '#4d7f45');
    p.oval(9, -3, 6, 4, '#4d7f45');
    p.path(`M-20 -4 Q-24 ${-32 - squash} 0 ${-34 - squash} Q24 ${-32 - squash} 20 -4 Q0 2 -20 -4 Z`, '#7fbf6a');
    p.at(1, -33 - squash, Math.sin(time * 4) * 0.12, () => {
      p.stroke('M0 0 V-8', '#3f6b3a', 3);
      p.oval(-6, -11, 7, 4, '#a7dc86', 1.8, 0.4);
      p.oval(6, -11, 7, 4, '#a7dc86', 1.8, -0.4);
    });
    eyes(p, -12, -20, 12);
    p.path(`M-10 -11 Q-6 ${-9 + reach * 6} -1 -11 Z`, '#8c3329', 1.5);
  },
  puddlekin(p, { time, reach }) {
    const s = Math.sin(time * 6) * 2;
    p.path(`M${-21 - s} -2 Q${-22 - s} -24 -4 ${-40 + s} Q2 ${-46 + s} 6 ${-40 + s} Q${23 + s} -22 ${21 + s} -2 Q0 4 ${-21 - s} -2 Z`, '#5aa9b8');
    p.oval(9, -27, 3, 6, '#b7e6ea', 0, -0.4);
    p.path(`M-17 ${-37 + s} Q0 ${-50 + s} 18 ${-37 + s} L4 ${-39 + s} Z`, '#7fbf6a');
    p.oval(9, -45 + s, 4, 3, '#f3b6c6', 1.5);
    eyes(p, -12, -20, 12);
    p.oval(-6, -9, 3, 1.5 + reach * 4, '#2b5f73', 1.5);
  },
  cinderBat(p, { time, reach }) {
    const flap = Math.sin(time * 14);
    const y = -36 + Math.sin(time * 4) * 4;
    p.at(0, y, 0, () => {
      for (const side of [-1, 1]) {
        p.path(`M${side * 9} -3 Q${side * 24} ${-20 * flap - 8} ${side * 34} ${-14 * flap} Q${side * 27} ${-4 * flap + 3} ${side * 23} ${6 - 4 * flap} Q${side * 17} 3 ${side * 10} 7 Z`, '#7d4a96');
      }
      p.path('M-13 -8 L-13 -23 L-3 -14 Z M13 -8 L13 -23 L3 -14 Z', '#e4834f');
      p.oval(0, 0, 15, 14, '#b77bd0');
      eyes(p, -8, -2, 11);
      p.path(`M-8 6 L-5 ${10 + reach * 4} L-2 6 L1 ${10 + reach * 4} L4 6 Z`, '#fffaf0', 1.2);
    });
  },
  bramblehog(p, { time, reach }) {
    const step = Math.sin(time * 8) * 2;
    for (const [x, d] of [[-13, 1], [-2, -1], [12, 1]]) p.oval(x + step * d, -3, 5, 4, '#5d4030');
    p.path('M-14 -30 L-13 -45 L-3 -36 L3 -50 L9 -36 L20 -44 L20 -31 L32 -30 L25 -20 L32 -11 L22 -5 L-10 -5 Z', '#5f7a48');
    p.path('M-31 -11 Q-22 -31 -4 -31 Q14 -28 16 -5 L-20 -5 Q-29 -6 -31 -11 Z', '#c08a5a');
    p.oval(-31, -13, 4, 4, '#c9503f', 1.8);
    eyes(p, -20, -19, 11, 3.500);
    p.stroke(`M-24 -9 Q-19 ${-6 + reach * 3} -14 -9`, INK, 2);
    p.oval(10, -37, 3.500, 3.500, '#c9503f', 1.5);
    p.oval(22, -25, 3.500, 3.500, '#c9503f', 1.5);
  },
  oldStump(p, { time, reach, ctx }) {
    const sway = Math.sin(time * 1.8) * 0.03 - reach * 0.12;
    p.path('M-46 -8 Q-72 -8 -78 2 Q-40 6 0 4 Q48 6 80 2 Q70 -10 46 -8 Z', '#5d4030', 2.500); // roots
    p.at(0, -4, sway, () => {
      const lift = Math.sin(time * 2) * 0.06;
      p.at(40, -68, -0.5 + lift, () => p.path('M0 -9 L36 -14 L50 -36 L54 -16 L70 -12 L52 -3 L34 2 L0 11 Z', '#7a5638', 2.500));
      p.path('M-50 0 Q-38 -30 -42 -62 L-46 -100 L-27 -92 L-15 -112 L4 -95 L22 -108 L30 -92 L46 -98 L42 -60 Q38 -28 52 0 Z', '#a8784f', 2.500); // trunk
      p.stroke('M-30 -10 Q-24 -28 -28 -42 M32 -10 Q26 -34 30 -80 M12 -8 Q10 -16 13 -24', '#7a5638', 3);
      p.path('M-44 -96 Q-50 -112 -28 -108 Q-22 -122 0 -114 Q22 -126 30 -108 Q50 -112 46 -94 Q34 -88 28 -98 Q14 -88 4 -100 Q-12 -88 -22 -99 Q-32 -88 -44 -96 Z', '#5f7a48', 2.500); // moss
      for (const x of [-20, 14]) {
        p.oval(x, -66, 11, 12, '#2a1a14');
        glow(ctx, x - 2, -65, 20, 0.7);
        p.oval(x - 2, -65, 5, 6, '#f2b84b', 0);
      }
      p.stroke('M-34 -84 L-10 -77 M26 -84 L5 -77', INK, 5);
      const open = 6 + reach * 14;
      p.path(`M-30 -42 L-21 -36 L-13 -43 L-4 -36 L5 -43 L14 -36 L22 -42 Q18 ${-28 + open} -4 ${-26 + open} Q-26 ${-28 + open} -30 -42 Z`, '#2a1a14');
      p.stroke('M44 -34 V-28', '#f3ead7', 5); // mushroom
      p.path('M33 -34 Q44 -50 55 -34 Z', '#c9503f');
      p.at(-40, -60, 0.35 + lift - reach * 1, () => { // the arm it swings
        p.path('M0 -10 L-34 -12 L-50 -32 L-52 -13 L-70 -10 L-54 0 L-60 14 L-42 5 L0 10 Z', '#8a6240', 2.500);
      });
    });
  },
};

export function drawMonster(ctx, kind, { time = 0, swing = 0, flash = 0 }) {
  const reach = Math.sin(swing * Math.PI);
  ctx.save();
  ctx.translate(-reach * (kind === 'oldStump' ? 5 : 8), 0);
  MONSTER_ART[kind](pen(ctx, flash), { time, reach, ctx });
  ctx.restore();
}

export function drawShot(ctx, shot, time) {
  if (shot.kind === 'arrow') {
    const p = pen(ctx, 0);
    if (shot.big) glow(ctx, 0, 0, 22, 0.5);
    p.stroke('M-20 0 H4', shot.big ? '#ffe2a0' : '#f3ead7', 2.500);
    p.path('M3 -4 L12 0 L3 4 Z', '#dfe7ea', 1);
    p.stroke('M-20 0 l-5 -4 M-20 0 l-5 4', '#e4634f', 2);
  } else {
    const r = (shot.big ? 9 : 6) + Math.sin(time * 30);
    glow(ctx, 0, 0, r * 3.500, 0.7, '255,150,70');
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath(); ctx.arc(1, -1, r * 0.5, 0, Math.PI * 2); ctx.fill();
  }
}
