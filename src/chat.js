// The chat as the page knows it: asks the server for news and sends what is written. No drawing, and nothing of the game.
const OPEN = 2000; // milliseconds between two questions
const CLOSED = 10_000;
const TIMEOUT = 8000;

export class ChatError extends Error {}

// onChange(): something is new. isHidden(): nobody can see the page, so it does not ask.
export function createChatLine({ fetch, onChange = () => {}, isHidden = () => document.hidden }) {
  let me = null; // the user name, or null while nobody plays
  let last = 0;
  let timer = 0;
  let open = false;
  let run = 0; // answers for somebody who is not here any more are thrown away
  let asking = null;
  const messages = new Map(); // by id, the oldest first
  const state = { messages, unread: new Map(), muted: [], host: false, trouble: '' };

  async function api(path, body) {
    let response, data;
    try {
      response = await fetch(path, {
        method: body ? 'POST' : 'GET', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body), cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT),
      });
      data = await response.json();
    } catch { throw new ChatError('The chat cannot reach the game server right now.'); }
    if (!response.ok) throw Object.assign(new ChatError(data?.message ?? 'The game server had a problem.'), { code: data?.code });
    return data;
  }

  function forget() {
    last = 0;
    messages.clear();
    state.unread.clear();
    Object.assign(state, { muted: [], host: false, trouble: '' });
  }

  async function ask() {
    const mine = run;
    try {
      const news = await api(`/api/chat?after=${last}`);
      if (mine !== run || news.name !== me) return; // another account in this browser: saving stops the game by itself
      if (news.all) messages.clear();
      last = news.last;
      for (const m of news.messages) if (m.gone) messages.delete(m.id); else messages.set(m.id, m);
      state.unread = new Map(news.unread.map(({ with: who, count }) => [who, count]));
      const others = !news.all && news.muted.join() !== state.muted.join(); // muted or unmuted, perhaps on another device
      Object.assign(state, { muted: news.muted, host: news.host, trouble: '' });
      if (others) { last = 0; return ask(); } // what can be seen is different now, so from the start
    } catch (error) {
      if (mine !== run) return;
      state.trouble = error.message;
    }
    onChange();
  }
  // One question at a time. Whoever asks while one is on its way gets a new one after it.
  function refresh() {
    clearTimeout(timer);
    if (me === null) return Promise.resolve();
    const mine = run;
    const next = (asking ?? Promise.resolve()).then(() => (mine === run ? ask() : undefined)).finally(() => {
      if (asking === next) asking = null;
      if (mine === run && !asking) { clearTimeout(timer); timer = setTimeout(tick, open ? OPEN : CLOSED); }
    });
    asking = next;
    return next;
  }
  function tick() {
    if (!isHidden()) refresh();
    else timer = setTimeout(tick, open ? OPEN : CLOSED);
  }

  const send = (what, body) => api(`/api/chat/${what}`, { as: me, ...body });
  return {
    state, refresh,
    start(name) {
      if (name === me) return;
      run++;
      if (name !== state.of) forget();
      state.of = me = name;
      refresh();
    },
    stop() { run++; me = null; asking = null; clearTimeout(timer); },
    setOpen(value) { open = value; if (open) refresh(); },
    // to: a user name, or null for the world. Gives back the message.
    async write(to, text) { const message = await send('write', { to, text }); await refresh(); return message; },
    async remove(id) { await send('delete', { id }); await refresh(); },
    async mute(name, on) { await send('mute', { name, on }); last = 0; await refresh(); }, // other messages can be seen now, so from the start
    async seen(who, id) { state.unread.delete(who); await send('seen', { with: who, id }); },
  };
}
