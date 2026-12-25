// A stand-in for the browser's canvas, so drawing code can run in the tests.
// It counts what is drawn, remembers how far things were turned, and refuses bad numbers.
import assert from 'node:assert/strict';

export function fakeCanvas() {
  const count = { drawn: 0, open: 0, turns: [], pictures: [] };
  const alphas = []; // like a real canvas, restore() brings back how see-through things were
  const ctx = new Proxy({ globalAlpha: 1 }, {
    get(target, name) {
      if (name in target) return target[name];
      return (...args) => {
        for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), `${String(name)}(${args})`);
        if (name === 'arc') assert.ok(args[2] >= 0, 'radius');
        if (name === 'ellipse') assert.ok(args[2] >= 0 && args[3] >= 0, 'radius');
        if (['fill', 'stroke', 'fillRect', 'drawImage'].includes(name)) count.drawn++;
        if (name === 'drawImage') count.pictures.push(args[0]);
        if (name === 'rotate') count.turns.push(args[0]);
        if (name === 'save') { count.open++; alphas.push(target.globalAlpha); }
        if (name === 'restore') { count.open--; target.globalAlpha = alphas.pop() ?? 1; }
        if (name === 'getTransform') return { a: 1, b: 0, c: 0, d: 1 };
        if (name === 'getImageData') return { data: new Uint8Array(args[2] * args[3] * 4).fill(255), width: args[2], height: args[3] };
        return { addColorStop() {} };
      };
    },
    set(target, name, value) { target[name] = value; return true; },
  });
  return { ctx, count };
}

// Every canvas the drawing code makes for itself, newest last.
export const made = [];
globalThis.document = {
  createElement() {
    const canvas = Object.assign(new EventTarget(), { getContext: () => fakeCanvas().ctx });
    made.push(canvas);
    return canvas;
  },
};
globalThis.DOMMatrix = class {};
globalThis.Path2D = class { constructor(d) { if (typeof d === 'string') assert.ok(!/--|NaN|undefined/.test(d), `a broken path: ${d}`); return fakeCanvas().ctx; } };
