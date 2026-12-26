// The info card: rest the mouse on a skill or an item, or press and hold it on a phone. With the keyboard it comes with the focus.
// Anything with data-info gets one. What it can say is in info-words.js, so a new place only needs that one attribute.
import { drawGearIcon, drawPassiveIcon, drawSkillIcon, drawUltIcon } from './skill-icons.js';
import { infoOf } from './info-words.js';

const REST = 250; // how long the mouse has to rest
const NEXT = 400; // from one thing to the one beside it no waiting
const HOLD = 400; // how long a finger has to stay
const STILL = 10; // a finger that moves further wants to scroll
const EDGE = 8; // from the edge of the screen and from the thing itself
const DRAW = { skill: drawSkillIcon, ultimate: drawUltIcon, passive: drawPassiveIcon, gear: drawGearIcon };

// getGame() gives the running game, or null while nobody plays.
export function createInfoCard(getGame) {
  const card = document.getElementById('info');
  let on = null; // what the card belongs to
  let words = ''; // its data-info when the card came
  let described = null; // what a screen reader said about it before
  let timer = 0;
  let watch = 0;
  let closedAt = -Infinity;
  let finger = null; // { id, x, y }
  let held = null; // the hold has opened a card, so letting go must not press the button

  const infoFor = (target) => target?.closest?.('[data-info]') ?? null;

  function hide() {
    clearTimeout(timer);
    clearInterval(watch);
    if (!on) return;
    if (described === null) on.removeAttribute('aria-describedby');
    else if (described !== undefined) on.setAttribute('aria-describedby', described);
    on = null;
    card.hidden = true;
    closedAt = performance.now();
  }

  function show(el, spoken = false) {
    const info = getGame() && infoOf(getGame(), el.dataset.info);
    hide();
    if (!info) return;
    on = el;
    words = el.dataset.info;
    const { icon, name, sub, rank, gives, lines, about, rows, hint } = info;
    card.className = rank ? `item-card rank-${rank}` : '';
    card.innerHTML = `<div class="head">${icon ? '<canvas aria-hidden="true"></canvas>' : ''}<div><strong>${name}</strong><small>${sub}</small></div></div>
      ${gives ? `<div class="gives"><p>${gives}</p>${lines ? `<ul>${lines}</ul>` : ''}</div>` : ''}<div class="versus">${about ? `<p>${about}</p>` : ''}${rows.length ? `<ul>${rows.map(([what, much, how]) => `<li><span>${what}</span> <b${how ? ` class="${how}"` : ''}>${much}${how ? `<span class="unseen">, ${how}</span>` : ''}</b></li>`).join('')}</ul>` : ''}${hint ? `<p class="hint">${hint}</p>` : ''}</div>`;
    if (icon) DRAW[icon[0]](card.querySelector('canvas'), icon[1]);
    described = undefined;
    if (spoken) {
      described = el.getAttribute('aria-describedby');
      el.setAttribute('aria-describedby', [described, 'info'].filter(Boolean).join(' '));
    }
    card.hidden = false;
    place(el);
    // The page may build itself anew or change under the mouse.
    watch = setInterval(() => { if (!on.isConnected || on.dataset.info !== words || !on.getClientRects().length) hide(); }, 200);
  }

  // Above it, so no finger covers the card. Below, if there is no room.
  function place(el) {
    const at = el.getBoundingClientRect(), { offsetWidth: wide, offsetHeight: high } = card;
    const { clientWidth, clientHeight } = document.documentElement;
    const within = (n, most) => Math.max(EDGE, Math.min(n, most - EDGE));
    const top = at.top - high - EDGE >= EDGE ? at.top - high - EDGE : at.bottom + EDGE;
    card.style.left = `${within(at.left + at.width / 2 - wide / 2, clientWidth - wide)}px`;
    card.style.top = `${within(top, clientHeight - high)}px`;
  }

  document.addEventListener('pointerover', (event) => {
    if (event.pointerType !== 'mouse') return;
    const el = infoFor(event.target);
    if (el === on) return clearTimeout(timer);
    hide();
    if (el && !event.buttons) timer = setTimeout(() => show(el), performance.now() - closedAt < NEXT ? 0 : REST);
  });
  document.documentElement.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') hide(); });

  document.addEventListener('pointerdown', (event) => {
    held = null;
    hide(); // also the way to close it on a phone: tap anywhere
    if (event.pointerType === 'mouse') return;
    const el = infoFor(event.target);
    finger = { id: event.pointerId, x: event.clientX, y: event.clientY };
    if (el) timer = setTimeout(() => { if (finger) { show(el); held = on; } }, HOLD);
  }, true);
  document.addEventListener('pointermove', (event) => {
    if (finger?.id === event.pointerId && !held && Math.hypot(event.clientX - finger.x, event.clientY - finger.y) > STILL) clearTimeout(timer);
  });
  for (const type of ['pointerup', 'pointercancel']) {
    document.addEventListener(type, (event) => {
      if (event.pointerType === 'mouse') return;
      finger = null;
      if (!held) clearTimeout(timer);
    }, true);
  }
  // Letting go after holding is no tap. The keyboard has no detail, and always means it.
  document.addEventListener('click', (event) => {
    if (!held || !event.detail) return;
    if (held.contains(event.target)) { event.preventDefault(); event.stopPropagation(); }
    held = null;
  }, true);
  document.addEventListener('contextmenu', (event) => { if ((finger || held) && infoFor(event.target)) event.preventDefault(); });

  document.addEventListener('focusin', (event) => {
    const { target } = event;
    if (target.dataset?.info && target.matches(':focus-visible') && !finger) show(target, true);
  });
  document.addEventListener('focusout', () => { if (!held) hide(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') hide(); });
  document.addEventListener('scroll', () => { if (on && on === document.activeElement && described !== undefined) place(on); else hide(); }, // the keyboard scrolls to what it reaches
    { capture: true, passive: true });
  addEventListener('resize', hide);

  return { hide };
}
