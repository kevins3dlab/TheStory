// Draws the fight window from the game state. It reads the game and never changes it.
import { SKILLS } from '../data/skills.js';
import { MONSTERS } from '../data/monsters.js';
import { maxHp, REVIVE_TIME } from '../rules/combat.js';
import { drawBackdrop, drawForeground } from './backdrop.js';
import { drawHero, drawFallen, drawMonster, drawShot, glow } from './sprites.js';

const HEIGHT = 300; // world units from top to bottom
const GROUND = 246;
const MIN_WIDTH = 460; // narrow phones still see this much
const MAX_WIDTH = 760;
const SWING_TIME = 0.32;
const FLASH_TIME = 0.16;
const MAX_EFFECTS = 80;

export function createFightView(canvas) {
  const ctx = canvas.getContext('2d');
  let width = MAX_WIDTH;
  let time = 0;
  let effects = [];
  let motion = {}; // per hero or monster: how far through a swing or flash they are
  let banner = null;
  let fade = 0;

  function resize() {
    const cssWidth = canvas.parentElement.clientWidth;
    if (!cssWidth) return;
    width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, cssWidth));
    const scale = cssWidth / width;
    const dots = Math.min(3, window.devicePixelRatio || 1); // sharp on high-DPI screens
    canvas.style.height = `${HEIGHT * scale}px`;
    const w = Math.round(cssWidth * dots);
    const h = Math.round(HEIGHT * scale * dots);
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  }
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();

  const moving = (id) => (motion[id] ??= { swing: 0, flash: 0 });
  const add = (effect) => {
    effects.push({ age: 0, ...effect });
    if (effects.length > MAX_EFFECTS) effects.shift();
  };
  const text = (x, y, words, color, size = 16, life = 0.9) => add({ kind: 'text', x: x + (Math.random() - 0.5) * 18, y, words, color, size, life });
  const say = (words, small = '', life = 1.8) => { banner = { words, small, life, age: 0 }; };

  function onEvent(game, e) {
    const monster = e.monster && game.monsters.find((m) => m.id === e.monster);
    switch (e.type) {
      case 'attack': moving(e.hero).swing = 1; break;
      case 'bite': moving(e.monster).swing = 1; break;
      case 'skill':
        moving(e.hero).swing = 1;
        add({ kind: 'text', x: e.x, y: GROUND - 96, words: SKILLS[e.skill].name, color: '#f2b84b', size: 15, life: 1.1 });
        if (SKILLS[e.skill].kind === 'guard') add({ kind: 'ring', x: e.x, radius: 40, color: '150,205,240', life: 0.5 });
        break;
      case 'damage':
        moving(e.hero ?? e.monster).flash = 1;
        if (e.hero) text(e.x, GROUND - 74, e.amount, '#ff9d8a');
        else text(e.x, GROUND - (monster ? MONSTERS[monster.kind].size : 50) - 14, e.amount, '#fff6e0', 18);
        break;
      case 'heal': text(e.x, GROUND - 82, `+${e.amount}`, '#9bea94'); break;
      case 'burst': add({ kind: 'ring', x: e.x, radius: e.radius, color: '255,190,90', life: 0.45 }); break;
      case 'defeat': delete motion[e.monster]; add({ kind: 'puff', x: e.x, monster: e.kind, dir: e.dir, life: 0.6 }); break;
      case 'levelup': text(e.x, GROUND - 112, 'Level up!', '#f2b84b', 18, 1.5); break;
      case 'revive': add({ kind: 'ring', x: e.x + 30, radius: 50, color: '242,184,75', life: 0.7 }); break;
      case 'boss': say('Boss!', MONSTERS.oldStump.name); break;
      case 'stageclear': say(`Stage ${e.stage} clear!`, game.stage === e.stage ? 'Once more' : `On to stage ${game.stage}`); break;
      case 'wipe': say('The lanterns went out...', 'Trying again', 2); break;
      case 'restart': effects = []; motion = {}; fade = 1; break;
    }
  }

  function draw(game, events, dt) {
    time += dt;
    for (const e of events) onEvent(game, e);
    for (const key in motion) {
      motion[key].swing = Math.max(0, motion[key].swing - dt / SWING_TIME);
      motion[key].flash = Math.max(0, motion[key].flash - dt / FLASH_TIME);
    }
    for (const e of effects) e.age += dt;
    effects = effects.filter((e) => e.age < e.life);
    fade = Math.max(0, fade - dt * 1.8);
    if (banner && (banner.age += dt) > banner.life) banner = null;

    const scale = canvas.width / width;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawBackdrop(ctx, width, HEIGHT, GROUND, game.camera, time);

    ctx.save();
    ctx.translate(-game.camera, GROUND + 8);
    for (const e of effects) if (e.kind === 'puff') drawPuff(e);
    for (const monster of game.monsters) drawOneMonster(monster);
    // Last place first, so 1st place is drawn in front.
    for (const hero of [...game.heroes].reverse()) if (!hero.fallen) drawOneHero(hero);
    // Fallen heroes lie nearest to us, so a big monster cannot hide them or their countdown.
    for (const hero of game.heroes) if (hero.fallen) drawDown(hero);
    for (const shot of game.shots) if (!(shot.wait > 0)) drawOneShot(shot);
    ctx.translate(0, -GROUND - 8);
    for (const e of effects) if (e.kind === 'ring') drawRing(e);
    for (const e of effects) if (e.kind === 'text') drawText(e);
    ctx.restore();

    drawForeground(ctx, width, HEIGHT, game.camera, time);
    if (game.wipeIn > 0) shade(0.45);
    if (fade > 0) shade(fade);
    if (banner) drawBanner();
  }

  const shade = (alpha) => {
    ctx.fillStyle = `rgba(18,27,37,${alpha})`;
    ctx.fillRect(0, 0, width, HEIGHT);
  };

  function shadow(size) {
    ctx.fillStyle = 'rgba(15,22,30,.35)';
    ctx.beginPath(); ctx.ellipse(0, 1, size, size * 0.22, 0, 0, 7); ctx.fill();
  }

  function hpBar(y, w, part, color) {
    ctx.fillStyle = '#16202b';
    ctx.beginPath(); ctx.roundRect(-w / 2 - 1.5, y - 1.5, w + 3, 8, 4); ctx.fill();
    if (part <= 0) return;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(-w / 2, y, Math.max(3, w * Math.min(1, part)), 5, 2.5); ctx.fill();
  }

  function drawOneHero(hero) {
    const { swing, flash } = moving(hero.cls);
    ctx.save();
    ctx.translate(hero.x, 0);
    glow(ctx, 0, -28, 62, 0.22);
    shadow(20);
    ctx.save();
    ctx.scale(hero.dir, 1);
    drawHero(ctx, hero.cls, { time: time + hero.cls.length, walking: hero.moving, swing, flash: flash * 0.6 });
    ctx.restore();
    if (hero.guardFor > 0) {
      ctx.strokeStyle = 'rgba(160,215,245,.8)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(2, -32, 32, 40, 0, 0, 7); ctx.stroke();
    }
    const part = hero.hp / maxHp(hero);
    hpBar(9, 42, part, part < 0.3 ? '#e4634f' : '#7fd67a');
    ctx.restore();
  }

  function drawDown(hero) {
    ctx.save();
    ctx.translate(hero.x, 14);
    shadow(34);
    drawFallen(ctx, hero.cls, REVIVE_TIME - hero.reviveIn, time);
    // Countdown in a paper lantern
    ctx.translate(0, -62 + Math.sin(time * 2) * 2);
    glow(ctx, 0, 0, 34, 0.45);
    ctx.fillStyle = '#f2b84b';
    ctx.strokeStyle = '#16202b';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-14, -15, 28, 30, 10); ctx.fill(); ctx.stroke();
    label(String(Math.ceil(hero.reviveIn)), 0, 1, 20, '#1d2b3a', false);
    ctx.restore();
  }

  function drawOneMonster(monster) {
    const { swing, flash } = moving(monster.id);
    const { size } = MONSTERS[monster.kind];
    ctx.save();
    ctx.translate(monster.x, 0);
    shadow(monster.boss ? 70 : 22);
    ctx.save();
    ctx.scale(-monster.dir, 1);
    const dazed = monster.stunFor > 0;
    drawMonster(ctx, monster.kind, { time: dazed ? 0.4 : time + monster.id * 0.7, swing, flash: flash * 0.75 });
    ctx.restore();
    if (dazed) {
      ctx.fillStyle = '#f2b84b';
      for (let i = 0; i < 3; i++) {
        const a = time * 5 + i * 2.1;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 18, -size - 4 + Math.sin(a) * 5, 3, 0, 7); ctx.fill();
      }
    }
    hpBar(-size - 18, monster.boss ? 120 : 40, monster.hp / monster.maxHp, '#e4634f');
    ctx.restore();
  }

  function drawOneShot(shot) {
    const way = Math.sign(shot.aimX - shot.fromX) || 1;
    const trip = Math.min(1, Math.abs(shot.x - shot.fromX) / Math.max(1, Math.abs(shot.aimX - shot.fromX)));
    ctx.save();
    ctx.translate(shot.x + way * 20 * (1 - trip), -28 - Math.sin(trip * Math.PI) * 10);
    ctx.scale(way, 1);
    drawShot(ctx, shot, time);
    ctx.restore();
  }

  function drawPuff(e) { // a beaten monster shrinks away into sparks
    const t = e.age / e.life;
    ctx.save();
    ctx.translate(e.x, 0);
    ctx.globalAlpha = 1 - t;
    ctx.save();
    ctx.scale(-e.dir * (1 - t * 0.5), 1 - t * 0.7);
    drawMonster(ctx, e.monster, { time: 0.4, flash: 0.5 });
    ctx.restore();
    ctx.fillStyle = '#ffe2a0';
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      ctx.beginPath(); ctx.arc(Math.cos(a) * t * 46, -24 - Math.abs(Math.sin(a)) * t * 48, 3.5 * (1 - t) + 0.5, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  function drawRing(e) {
    const t = e.age / e.life;
    ctx.fillStyle = `rgba(${e.color},${0.25 * (1 - t)})`;
    ctx.strokeStyle = `rgba(${e.color},${1 - t})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(e.x, GROUND, e.radius * (0.3 + 0.7 * t), e.radius * 0.35 * (0.3 + 0.7 * t), 0, 0, 7);
    ctx.fill(); ctx.stroke();
  }

  function label(words, x, y, size, color, outline = true) {
    ctx.font = `bold ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#16202b';
      ctx.strokeText(words, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(words, x, y);
  }

  function drawText(e) {
    ctx.globalAlpha = Math.min(1, (1 - e.age / e.life) * 2.5);
    label(e.words, e.x, e.y - 26 * (e.age / e.life), e.size, e.color);
    ctx.globalAlpha = 1;
  }

  function drawBanner() {
    ctx.globalAlpha = Math.min(1, banner.age * 5, (banner.life - banner.age) * 3);
    label(banner.words, width / 2, 84, 30, '#f2b84b');
    label(banner.small, width / 2, 112, 17, '#f3ead7');
    ctx.globalAlpha = 1;
  }

  // A different player's game starts: nothing from the last one may linger.
  function reset() {
    effects = [];
    motion = {};
    banner = null;
    fade = 1;
  }

  return { draw, reset };
}

// One small still picture for a character card.
export function drawPortrait(canvas, cls) {
  const dots = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = canvas.height = 84 * dots;
  const ctx = canvas.getContext('2d');
  ctx.scale(dots, dots);
  glow(ctx, 42, 46, 42, 0.35);
  ctx.translate(40, 80);
  ctx.scale(0.88, 0.88);
  drawHero(ctx, cls, { time: 0.6 });
}
