// A stand-in for the few parts of the page that the screen code needs.
import { fakeCanvas } from './fake-canvas.js';

export function fakePage(t) {
  const clock = { now: 1000 };
  t.mock.method(performance, 'now', () => clock.now);
  const parts = {};
  const blank = (id) => {
    const attributes = {};
    const inside = {}; // the same part every time, as on a real page
    const marks = new Set();
    return Object.assign(new EventTarget(), {
      id, top: 0, attributes, innerHTML: '', textContent: '', className: '', hidden: false, disabled: false, dataset: {}, children: [],
      style: { setProperty() {} }, marks, classList: { toggle(name, on) { if (on) marks.add(name); else marks.delete(name); } }, contains: () => false, insertAdjacentHTML(_, html) { this.innerHTML += html; }, replaceChildren(...list) { this.children = list; }, getContext: () => fakeCanvas().ctx,
      querySelector: (what) => (inside[what] ??= blank(what)), querySelectorAll: (what) => what.startsWith('canvas[') ? [] : (inside[`all ${what}`] ??= Array.from({ length: 4 }, () => blank(what))),
      setAttribute(name, value) { attributes[name] = String(value); }, removeAttribute(name) { delete attributes[name]; }, focus() { document.activeElement = this; }, getBoundingClientRect() { return { top: this.top }; },
    });
  };
  globalThis.window = { scrollY: 0, scrollTo(_, y) { window.scrollY = y; } };
  document.activeElement = null;
  document.getElementById = (id) => (parts[id] ??= blank(id));
  t.mock.method(document, 'createElement', () => blank(''));
  return { clock, part: document.getElementById };
}
