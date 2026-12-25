// The landing page: log in or create an account. The game does not run behind it.
const $ = (id) => document.getElementById(id);
const OFFLINE = 'The game server is not answering. If you are the owner, start it with "npm start" in the game folder. Then press Try again.';
const KNOWN_KEY = 'lantern-squad-known'; // someone logged in here before, so open the log in form right away

const known = () => {
  try { return localStorage.getItem(KNOWN_KEY) !== null; } catch { return false; }
};
const remember = () => {
  try { localStorage.setItem(KNOWN_KEY, '1'); } catch { /* only a convenience */ }
};

// The parts every password form shares. action() sends it, and any error it throws is shown in the form.
export function setUpForm(form, action) {
  const passwords = [...form.querySelectorAll('input[type="password"]')];
  const fresh = passwords.filter((input) => input.autocomplete === 'new-password'); // the new one, twice
  const show = form.querySelector('[data-show]');
  const error = form.querySelector('.error');
  const reveal = (yes) => {
    show.checked = yes;
    for (const input of passwords) input.type = yes ? 'text' : 'password';
  };
  let busy = false;
  show.onchange = () => reveal(show.checked);
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    error.textContent = '';
    if (fresh.length && fresh[0].value !== fresh[1].value) {
      error.textContent = 'The two passwords are not the same.';
      fresh[1].focus();
      return;
    }
    busy = true;
    form.setAttribute('aria-busy', 'true');
    reveal(false); // password managers look for password fields
    try {
      await action();
      for (const input of passwords) input.value = '';
    } catch (problem) {
      error.textContent = problem.message;
    } finally {
      busy = false;
      form.removeAttribute('aria-busy');
    }
  };
}

// onPlay() opens the game of whoever is logged in. paint(canvas) draws the picture at the top.
export function createLanding({ saves, onPlay, paint = () => {} }) {
  let painted = false;
  function show(part, title, words) {
    $('landing').hidden = false;
    for (const id of ['landing-pause', 'landing-forms']) $(id).hidden = id !== part;
    $('landing-title').textContent = title;
    $('landing-note').textContent = words;
    if (painted || !part) return; // not while the game is only loading
    painted = true;
    try { paint($('landing-view')); } catch (problem) { console.warn('No picture on the landing page:', problem); } // never in the way of logging in
  }

  function choose(id) {
    for (const each of ['login', 'signup']) {
      $(each).hidden = each !== id;
      $(`choose-${each}`).setAttribute('aria-pressed', each === id);
      $(each).querySelector('.error').textContent = '';
    }
  }

  const wait = () => show('', 'One moment...', '');

  function pause(words, button, canLogOut = true) {
    show('landing-pause', 'The game is paused', words);
    $('landing-go').textContent = button;
    $('landing-log-out').hidden = !canLogOut;
    $('landing-title').focus();
  }

  function forms(words = '') {
    for (const id of ['login', 'signup']) $(id).reset(); // nothing the last person typed stays behind
    show('landing-forms', 'Welcome', words);
    choose(known() ? 'login' : null);
    $('landing-title').focus();
  }

  // Every failure ends in words on the screen.
  async function attempt(action) {
    wait();
    try {
      await action();
    } catch (error) {
      if (error.code === 'login') forms();
      else if (error.code === 'offline') pause(OFFLINE, 'Try again', false);
      else pause(error.message, 'Try again');
    }
  }

  const start = () => attempt(async () => {
    if (await saves.me()) await onPlay();
    else forms();
  });

  async function entered() {
    remember();
    await attempt(onPlay);
  }

  $('choose-login').onclick = () => { choose('login'); $('login-name').focus(); };
  $('choose-signup').onclick = () => { choose('signup'); $('signup-name').focus(); };
  $('landing-go').onclick = start;
  $('landing-log-out').onclick = () => attempt(async () => { await saves.logOut(); forms(); });
  setUpForm($('login'), async () => {
    await saves.logIn($('login-name').value.trim(), $('login-password').value);
    await entered();
  });
  setUpForm($('signup'), async () => {
    await saves.signUp($('signup-name').value.trim(), $('signup-password').value, $('signup-invite').value);
    $('signup-invite').value = '';
    await entered();
  });

  return { start, wait, pause, forms, hide() { $('landing').hidden = true; } };
}
