// The window of the chat, over the game: the world, the private chats, and a line to write. Everything others wrote is only ever put in as text.
import { createChatLine } from '../chat.js';

const $ = (id) => document.getElementById(id);
const setText = (el, words) => { if (el.textContent !== words) el.textContent = words; };
export const EMOJIS = ['😀', '😂', '😍', '😎', '😴', '😭', '😡', '😱', '👍', '👏', '🙏', '💪', '🔥', '❤️', '🎉', '⭐', '⚔️', '🛡️', '🏹', '🏰', '💎', '🐸', '🦡', '👑'];
const WORLD = 'Everybody can read this. Write no passwords, addresses or phone numbers.';
const PRIVATE = 'Only the two of you see this in the game. The owner of the game keeps it on their PC and could read it.';

export function whenWords(at, now = new Date()) {
  const date = new Date(at), time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return date.toDateString() === now.toDateString() ? time : `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${time}`;
}

export function createChatBox({ fetch }) {
  const box = $('chat'), list = $('chat-list'), input = $('chat-text');
  const line = createChatLine({ fetch, onChange: show });
  const { state } = line;
  let where = null; // null: the world, otherwise the name of the other one
  const started = new Set(); // private chats without a message yet
  let shown = new Map(); // the messages on the screen, by id
  let tabs = '';
  let picked = null; // the message whose buttons are open
  let sending = false;
  let entry = false; // the window has an entry of its own in the history

  // The window covers the page on a phone, so there the back button closes it.
  const isNarrow = () => window.matchMedia('(max-width: 559px)').matches;
  const isOpen = () => !box.hidden;

  function open() {
    if (isOpen()) return;
    box.hidden = false;
    $('open-chat').setAttribute('aria-expanded', 'true');
    entry = isNarrow() || !!history.state?.chat; // after a reload the entry is still there
    if (entry && !history.state?.chat) history.pushState({ ...history.state, chat: true }, '');
    line.setOpen(true);
    fit();
    show();
    list.scrollTop = list.scrollHeight;
    (window.matchMedia('(hover: hover) and (pointer: fine)').matches ? input : $('chat-title')).focus({ preventScroll: true }); // on a phone the keyboard would jump up
  }
  function hide() {
    if (!isOpen()) return;
    const inside = box.contains(document.activeElement);
    box.hidden = true;
    $('open-chat').setAttribute('aria-expanded', 'false');
    line.setOpen(false);
    if (inside) $('open-chat').focus({ preventScroll: true });
  }
  function close() {
    if (entry && history.state?.chat && isOpen()) history.back();
    hide();
  }
  addEventListener('popstate', () => { if (!history.state?.chat && entry) hide(); });

  // The keyboard of a phone covers the page without making it smaller. The window then takes the part that is left.
  function fit() {
    const seen = window.visualViewport;
    const typing = !!seen && isOpen() && isNarrow() && window.innerHeight - seen.height > 120;
    box.classList.toggle('typing', typing);
    if (!typing) return;
    box.style.setProperty('--top', `${Math.round(seen.offsetTop)}px`);
    box.style.setProperty('--high', `${Math.round(seen.height)}px`);
    list.scrollTop = list.scrollHeight;
  }
  window.visualViewport?.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('scroll', fit);

  // ---------- what is on the screen ----------

  const here = () => [...state.messages.values()].filter((m) => m.with === where).sort((a, b) => a.id - b.id);

  function show() {
    const all = [...state.unread.values()].reduce((sum, n) => sum + n, 0);
    $('mark-chat').hidden = !all;
    setText($('mark-chat'), all > 99 ? '99' : String(all));
    setText($('why-chat'), all ? `${all} unread` : '');
    if (!isOpen()) return;
    showTabs();
    showList();
    setText($('chat-note'), where === null ? WORLD : PRIVATE);
    if (state.trouble) say(state.trouble); else if ($('chat-say').dataset.trouble) say('');
    $('chat-say').dataset.trouble = state.trouble ? '1' : '';
    const newest = here().at(-1);
    if (newest && state.unread.has(where) && !document.hidden) line.seen(where, newest.id).then(show, () => {}); // if it does not arrive, the next news say so
  }

  function showTabs() {
    const latest = new Map([...started].map((name) => [name, Infinity]));
    for (const m of state.messages.values()) if (m.with !== null) latest.set(m.with, Math.max(m.id, latest.get(m.with) ?? 0));
    if (where !== null && !latest.has(where)) latest.set(where, Infinity);
    const names = [...latest].sort((a, b) => b[1] - a[1]).map(([name]) => name);
    const looks = JSON.stringify([where, names.map((name) => [name, state.unread.get(name)]), state.unread.get(null)]);
    if (looks === tabs) return;
    tabs = looks;
    const focus = document.activeElement?.dataset?.chat;
    $('chat-tabs').replaceChildren(...[null, ...names].map((name) => {
      const tab = document.createElement('button'), n = state.unread.get(name);
      tab.type = 'button';
      tab.dataset.chat = name ?? '';
      tab.setAttribute('aria-pressed', String(name === where));
      tab.append(name ?? 'World');
      if (n && name !== where) { const mark = document.createElement('b'); mark.textContent = n; tab.append(' ', mark); }
      tab.onclick = () => go(name);
      return tab;
    }));
    if (focus !== undefined) [...$('chat-tabs').children].find((tab) => tab.dataset.chat === focus)?.focus({ preventScroll: true });
  }

  // Only what is new is added, so nothing jumps under a finger.
  function showList(anew = false) {
    const messages = here(), ids = new Set(messages.map((m) => m.id));
    const atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
    if (anew || messages.some((m) => !shown.has(m.id) && [...shown.keys()].at(-1) > m.id)) { list.replaceChildren(); shown = new Map(); }
    for (const [id, el] of shown) if (!ids.has(id)) { el.remove(); shown.delete(id); if (picked === id) picked = null; }
    let mine = false;
    for (const m of messages) {
      if (shown.has(m.id)) continue;
      const el = row(m);
      shown.set(m.id, el);
      list.append(el);
      mine = m.mine;
    }
    $('chat-none').hidden = messages.length > 0;
    setText($('chat-none'), where === null ? 'Nobody has written yet. Say hello!' : `Write the first message to ${where}.`);
    if (anew || atEnd || mine) list.scrollTop = list.scrollHeight;
  }
  function row(m) {
    const el = document.createElement('li');
    if (m.mine) el.className = 'mine';
    const who = document.createElement('button'), time = document.createElement('time'), text = document.createElement('p');
    who.type = 'button';
    who.className = 'who';
    who.textContent = m.mine ? 'You' : m.from;
    who.setAttribute('aria-expanded', 'false');
    who.onclick = () => pick(m, el, who);
    time.textContent = whenWords(m.at);
    text.textContent = m.text;
    text.dir = 'auto';
    el.append(who, time, text);
    return el;
  }

  // The buttons for one message: under it, after a tap on the name.
  function pick(m, el, who) {
    const old = list.querySelector('.acts');
    const again = picked === m.id;
    if (old) { old.parentElement.querySelector('.who').setAttribute('aria-expanded', 'false'); old.remove(); }
    picked = null;
    if (again) return;
    picked = m.id;
    who.setAttribute('aria-expanded', 'true');
    const acts = document.createElement('div');
    acts.className = 'acts';
    const add = (words, action) => { const button = document.createElement('button'); button.type = 'button'; button.textContent = words; button.onclick = action; acts.append(button); };
    if (!m.mine && where === null) add('Private chat', () => go(m.from));
    if (!m.mine) add('Mute', () => { if (confirm(`Mute ${m.from}? You see nothing from ${m.from} any more. They are not told.`)) act(() => line.mute(m.from, true), `${m.from} is muted.`); });
    if (m.mine || (state.host && m.with === null)) add('Delete', () => { if (confirm('Delete this message for everybody?')) act(() => line.remove(m.id), 'Deleted.'); });
    el.append(acts);
    acts.scrollIntoView({ block: 'nearest' });
  }

  let quiet = 0;
  // good: it worked, so it is not a warning and goes away by itself.
  function say(words, good = false) {
    clearTimeout(quiet);
    const atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
    setText($('chat-say'), words);
    if (atEnd) list.scrollTop = list.scrollHeight; // the line takes a little room from the list
    $('chat-say').classList.toggle('good', good);
    if (good) quiet = setTimeout(() => say(''), 4000);
  }
  async function act(what, done = '') {
    try { await what(); say(done, true); } catch (error) { say(error.message); }
  }

  function tidy() {
    picked = null;
    $('chat-new').hidden = $('chat-emojis').hidden = true;
    for (const id of ['chat-more', 'chat-smile']) $(id).setAttribute('aria-expanded', 'false');
    $('chat-muted').replaceChildren();
    $('chat-name').value = '';
  }

  function go(name) {
    where = name;
    if (name !== null && ![...state.messages.values()].some((m) => m.with === name)) started.add(name);
    tidy();
    say('');
    showList(true);
    show();
  }

  // ---------- writing ----------

  $('chat-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = input.value, to = where;
    if (sending || !text.trim()) return;
    sending = true;
    try {
      const { with: name } = await line.write(to, text);
      if (input.value === text) input.value = '';
      say('');
      if (to !== null) started.delete(to);
      if (to !== null && where === to && name !== to) go(name); // the name with its real capitals
      list.scrollTop = list.scrollHeight;
    } catch (error) {
      say(error.message); // what was written stays
    }
    sending = false;
  });

  $('chat-emojis').replaceChildren(...EMOJIS.map((emoji) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = emoji;
    button.onclick = () => {
      const [from, to] = [input.selectionStart ?? input.value.length, input.selectionEnd ?? input.value.length];
      if (input.value.length - (to - from) + emoji.length > input.maxLength) return;
      input.setRangeText(emoji, from, to, 'end');
    };
    return button;
  }));
  $('chat-emojis').addEventListener('pointerdown', (event) => event.preventDefault()); // the keyboard of the phone stays as it is
  const toggle = (id, by) => { const el = $(id); el.hidden = !el.hidden; $(by).setAttribute('aria-expanded', String(!el.hidden)); return !el.hidden; };
  $('chat-smile').onclick = () => { toggle('chat-emojis', 'chat-smile'); };

  // Another player, and who is muted.
  $('chat-more').onclick = () => { if (toggle('chat-new', 'chat-more')) { showMuted(); $('chat-name').focus({ preventScroll: true }); } };
  function showMuted() {
    $('chat-muted').replaceChildren(...state.muted.map((name) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `Unmute ${name}`;
      button.onclick = async () => { await act(() => line.mute(name, false), `You see ${name} again.`); showMuted(); };
      return button;
    }));
  }
  $('chat-new').addEventListener('submit', (event) => {
    event.preventDefault();
    const name = $('chat-name').value.trim();
    if (!name) return;
    $('chat-name').value = '';
    const known = [...state.messages.values()].find((m) => m.with?.toLowerCase() === name.toLowerCase())?.with;
    go(known ?? name);
    input.focus({ preventScroll: true });
  });

  $('open-chat').onclick = () => (isOpen() ? close() : open());
  $('chat-close').onclick = close;
  box.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); }
    event.stopPropagation(); // the keys of the game are not meant
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) line.refresh(); });

  return {
    // Somebody plays. Another player than before starts at the world.
    start(name) {
      if (state.of !== undefined && state.of !== name) { where = null; started.clear(); shown = new Map(); list.replaceChildren(); input.value = ''; tabs = ''; say(''); tidy(); }
      line.start(name);
      show();
    },
    stop() { hide(); line.stop(); },
    // Another page is about to open: then() does that. On a phone the window would cover it, and its entry in the history has to go first.
    leave(then) {
      if (!isOpen() || !entry) { if (isNarrow()) hide(); return then(); }
      hide();
      if (!history.state?.chat) return then();
      addEventListener('popstate', then, { once: true });
      history.back();
    },
  };
}
