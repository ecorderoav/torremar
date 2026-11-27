// Torremar: play chess (bots, online, a friend on the same device), puzzles, lessons, openings and profile.
import { UNITS, allLessons, START } from './course.js';
import { runLesson, toSpanish, confetti } from './lesson.js';
import { Board, fenToMap } from './board.js';
import { Game, engine, sanLine } from './rules.js';
import { icon } from './icons.js';
import { pieceSVG } from './pieces.js';
import { play as sfx, isMuted, setMuted } from './sound.js';
import { analyze, CLASSES, ORDER, PHRASE, fmtEval } from './review.js';
import { PUZZLES } from './puzzles.js';
import { OPENINGS, EXTRA_NAMES } from './openings.js';
import * as online from './online.js';
import { avatarImg, imgUrl, randomAvatar, randomBanner, randomSeed, ANIMALS, LANDSCAPES, fileToAvatar, fileToBanner, COUNTRIES, flag } from './avatars.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dstr = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => dstr(new Date());
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const pick = a => a[(Math.random() * a.length) | 0];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const split = s => s.trim().split(/\s+/);
const LESSONS = allLessons();

// ---------------- state ----------------
const KEY = 'torremar.v1';
const DEF = () => ({ name: '', avatar: randomAvatar(), banner: randomBanner(), bio: '', country: '', created: today(), xp: 0, days: {}, streak: 0, last: null, best: 0, done: {}, prating: 800, psolved: [], pstreak: 0, elo: 800, games: [], badges: [], openings: {}, board: 'green', coords: true, dots: true, lastBot: 1, lastCol: 'w', lastTime: '10+0' });
let S;
try { S = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = DEF(); }
const PROGRESS = ['xp', 'days', 'streak', 'last', 'best', 'done', 'prating', 'psolved', 'pstreak', 'elo', 'games', 'badges', 'openings', 'created'];
const progressData = () => Object.fromEntries(PROGRESS.map(k => [k, S[k]]));
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
  if (online.me()) online.pushProgress(progressData());
}
const displayName = () => S.name || 'Invitado';
const streakAlive = () => !S.last ? 0 : dayDiff(S.last, today()) <= 1 ? S.streak : 0;
function addXP(n) {
  const t = today();
  S.xp += n; S.days[t] = (S.days[t] || 0) + n;
  if (S.last !== t) { const d = S.last ? dayDiff(S.last, t) : 99; S.streak = d === 1 ? S.streak + 1 : 1; S.last = t; S.best = Math.max(S.best, S.streak); }
  save(); badges();
}
function applyPrefs() {
  document.documentElement.dataset.board = S.board || 'green';
  document.documentElement.classList.toggle('no-coords', !S.coords);
  document.documentElement.classList.toggle('no-dots', !S.dots);
}
applyPrefs();

// ---------------- achievements ----------------
const openingMastered = id => { const o = S.openings[id]; return !!(o && o.lines && Object.values(o.lines).some(x => x >= 2)); };
const BADGES = [
  { id: 'first', name: 'Primer paso', desc: 'Completa tu primera lección', ok: () => Object.keys(S.done).length >= 1 },
  { id: 'unit1', name: 'Conozco el tablero', desc: 'Termina el curso «El tablero»', ok: () => UNITS[0].lessons.every(l => S.done[l.id]) },
  { id: 'pieces', name: 'Todas las piezas', desc: 'Termina «Cómo se mueven las piezas»', ok: () => UNITS[1].lessons.every(l => S.done[l.id]) },
  { id: 'l20', name: 'Estudiante', desc: 'Completa 20 lecciones', ok: () => Object.keys(S.done).length >= 20 },
  { id: 'lall', name: 'Graduado', desc: 'Completa todas las lecciones', ok: () => LESSONS.every(l => S.done[l.id]) },
  { id: 'puz10', name: 'Resolutor', desc: 'Resuelve 10 puzzles', ok: () => S.psolved.length >= 10 },
  { id: 'puz100', name: 'Táctico', desc: 'Resuelve 100 puzzles', ok: () => S.psolved.length >= 100 },
  { id: 'win', name: 'Primera victoria', desc: 'Gana una partida a un bot', ok: () => S.games.some(g => g.res === 1) },
  { id: 'master', name: 'Contra la máquina', desc: 'Gana al bot Maestro', ok: () => S.games.some(g => g.res === 1 && g.bot === 5) },
  { id: 'open1', name: 'Repertorio', desc: 'Domina una línea de apertura', ok: () => OPENINGS.some(o => openingMastered(o.id)) },
  { id: 'open5', name: 'Teórico', desc: 'Domina cinco aperturas', ok: () => OPENINGS.filter(o => openingMastered(o.id)).length >= 5 },
  { id: 'streak7', name: 'Constancia', desc: 'Racha de 7 días', ok: () => S.best >= 7 }
];
function badges() { let fresh = null; for (const b of BADGES) if (!S.badges.includes(b.id) && b.ok()) { S.badges.push(b.id); fresh = b; } if (fresh) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } toast(`${icon('trophy')} Logro desbloqueado: <b>${fresh.name}</b>`); } }
function toast(html) { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = html; document.body.appendChild(t); setTimeout(() => t.classList.add('out'), 2800); setTimeout(() => t.remove(), 3300); }
function modal(html, cls = '') {
  const ov = $('#overlay'); const m = document.createElement('div'); m.className = 'modal ' + cls;
  m.innerHTML = `<div class="mcard">${html}</div>`; ov.appendChild(m);
  const close = () => m.remove();
  m.onclick = e => { if (e.target === m) close(); };
  $$('[data-close]', m).forEach(b => b.onclick = close);
  return { el: m, close };
}

// ---------------- logo ----------------
export const LOGO = `<svg class="logo-ic" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="tm-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3aa6d0"/><stop offset="1" stop-color="#1b6f93"/></linearGradient></defs><rect width="40" height="40" rx="10" fill="url(#tm-sea)"/><path d="M12 7h3.6v3h2.6V7h3.6v3h2.6V7H28v6.4l-2.6 2.2v8.6H14.6v-8.6L12 13.4z" fill="#fff"/><rect x="11.6" y="25.2" width="16.8" height="3.4" rx="1.2" fill="#fff"/><path d="M3 33.2c2.8 0 2.8-2.2 5.6-2.2s2.8 2.2 5.6 2.2 2.8-2.2 5.6-2.2 2.8 2.2 5.6 2.2 2.8-2.2 5.6-2.2 2.8 2.2 5.6 2.2" fill="none" stroke="#bfe9f7" stroke-width="2.2" stroke-linecap="round"/></svg>`;

// ---------------- shell ----------------
const app = $('#app');
const NAV = [['inicio', 'Inicio', 'rook'], ['jugar', 'Jugar', 'swords'], ['puzzles', 'Puzzles', 'puzzle'], ['aprender', 'Aprender', 'cap'], ['aperturas', 'Aperturas', 'book'], ['perfil', 'Perfil', 'user']];
function shell() {
  app.innerHTML = `
  <aside class="side"><a class="logo" href="#inicio">${LOGO}<span>Torremar</span></a>
    <nav class="side-nav">${NAV.map(([id, n, ic]) => `<a href="#${id}" data-r="${id}">${icon(ic)}<span>${n}</span></a>`).join('')}</nav>
    <div class="side-foot" id="side-foot"></div></aside>
  <main class="view" id="view"></main>
  <nav class="tabbar">${NAV.map(([id, n, ic]) => `<a href="#${id}" data-r="${id}">${icon(ic)}<span>${n}</span></a>`).join('')}</nav>
  <div id="overlay"></div>`;
  sideFoot();
}
function sideFoot() {
  const f = $('#side-foot'); if (!f) return;
  const u = online.me();
  f.innerHTML = `${u ? `<a class="acct" href="#perfil">${avatarImg(S.avatar, displayName(), 'av sm')}<span>${esc(displayName())}</span></a>`
    : `<a class="btn primary wide sm" href="#cuenta">${online.configured() ? 'Registrarse' : 'Mi cuenta'}</a>${online.configured() ? '<a class="btn ghost wide sm" href="#cuenta/entrar">Entrar</a>' : ''}`}
    <div class="side-tools"><button class="icon-btn" id="snd" title="Sonido">${icon(isMuted() ? 'mute' : 'sound')}</button><a class="icon-btn" href="#ajustes" title="Ajustes">${icon('gear')}</a></div>`;
  $('#snd').onclick = () => { setMuted(!isMuted()); sideFoot(); };
}

// ---------------- router ----------------
let cleanupView = null;
function route() {
  const h = (location.hash || '#inicio').slice(1), [r, arg] = [h.split('/')[0], h.split('/').slice(1).join('/')];
  if (cleanupView) { try { cleanupView(); } catch (e) { } cleanupView = null; }
  $('#overlay').innerHTML = '';
  document.body.dataset.route = r;
  $$('[data-r]').forEach(a => a.classList.toggle('on', a.dataset.r === r || (r === 'bots' || r === 'local' || r === 'online') && a.dataset.r === 'jugar'));
  const v = $('#view'); v.className = 'view'; window.scrollTo(0, 0);
  const views = { inicio: viewHome, jugar: viewPlayHub, bots: viewBots, local: viewLocal, online: viewOnline, puzzles: viewPuzzles, aprender: viewLearn, aperturas: viewOpenings, perfil: viewProfile, cuenta: viewAccount, ajustes: viewSettings };
  (views[r] || viewHome)(v, arg);
}
window.addEventListener('hashchange', route);
const go = h => { if (location.hash === h) route(); else location.hash = h; };

// ---------------- welcome ----------------
function welcome() {
  let av = S.avatar;
  const m = modal(`<div class="wl">${LOGO}<h2>Bienvenido a Torremar</h2><p class="muted">Juega, aprende y domina el tablero. ¿Cómo te llamamos?</p>
    <div class="wl-row"><button class="wl-av" id="wl-av" title="Otra foto">${avatarImg(av, 'T', 'av xl')}<span>${icon('shuffle')}</span></button>
    <label class="field grow"><span>Tu nombre</span><input id="wl-name" maxlength="20" autocomplete="nickname" placeholder="Por ejemplo, Marta"></label></div>
    <div class="field"><span>¿Cuánto sabes de ajedrez?</span><div class="chips" id="wl-lvl"><button data-v="0" class="on">Empiezo de cero</button><button data-v="2">Sé mover las piezas</button><button data-v="5">Ya juego partidas</button></div></div>
    <button class="btn primary wide big" id="wl-go">Empezar</button></div>`, 'welcome-modal');
  $('#wl-av').onclick = () => { av = randomAvatar(); $('#wl-av img').outerHTML = avatarImg(av, 'T', 'av xl'); };
  $$('#wl-lvl button').forEach(b => b.onclick = () => $$('#wl-lvl button').forEach(x => x.classList.toggle('on', x === b)));
  const ok = () => {
    const n = $('#wl-name').value.trim(); if (!n) { $('#wl-name').focus(); $('#wl-name').classList.add('err'); return; }
    S.name = n; S.avatar = av;
    const lvl = +$('#wl-lvl .on').dataset.v; for (let u = 0; u < lvl; u++) for (const l of UNITS[u].lessons) S.done[l.id] = S.done[l.id] || { skipped: true };
    if (lvl >= 5) { S.elo = 1000; S.prating = 1000; }
    save(); m.close(); sfx('start'); shell(); route();
  };
  $('#wl-go').onclick = ok; $('#wl-name').onkeydown = e => { if (e.key === 'Enter') ok(); };
  setTimeout(() => $('#wl-name').focus(), 50);
}

// ---------------- home ----------------
const OPERA = 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#';
function nextLesson() { return LESSONS.find(l => !S.done[l.id]) || null; }
function viewHome(v) {
  const nl = nextLesson(), doneN = LESSONS.filter(l => S.done[l.id]).length;
  const dp = dailyPuzzle(), op = OPENINGS[Math.floor(Date.now() / 864e5 / 7) % OPENINGS.length];
  const p = online.myProfile();
  v.innerHTML = `<div class="home">
    <section class="hero">
      <div class="hero-board"><div id="hero-b"></div><p class="hero-cap muted">La partida de la Ópera · Morphy, París 1858</p></div>
      <div class="hero-txt">
        <h1>Juega al ajedrez.<br>Aprende de verdad.</h1>
        <p class="lead">Partidas online, bots de todos los niveles, ${LESSONS.length} lecciones, ${PUZZLES.length} puzzles y ${OPENINGS.length} aperturas para practicar.</p>
        <div class="cta">
          <a class="btn primary big wide" href="#online">${icon('globe')}<span><b>Jugar online</b><small>Reta a otros jugadores</small></span></a>
          <a class="btn ghost big wide" href="#bots">${icon('robot')}<span><b>Jugar contra el ordenador</b><small>Seis niveles, de 400 a 2100</small></span></a>
          <a class="btn ghost big wide" href="#aprender">${icon('cap')}<span><b>Aprender</b><small>${nl ? 'Siguiente: ' + esc(nl.title) : 'Curso completado'}</small></span></a>
        </div>
      </div>
    </section>
    <section class="home-cards">
      <a class="card hc" href="#puzzles/diario"><h3>${icon('puzzle')} Puzzle del día</h3><div class="mini" id="hc-daily"></div><p class="muted">Juegan las ${dp.fen.split(' ')[1] === 'w' ? 'blancas' : 'negras'} · dificultad ${dp.rating}</p></a>
      <a class="card hc" href="#aprender"><h3>${icon('cap')} Tu curso</h3><div class="big-num">${doneN}<small>/${LESSONS.length}</small></div><div class="pbar"><i style="width:${doneN / LESSONS.length * 100}%"></i></div><p class="muted">${nl ? `Te toca: <b>${esc(nl.title)}</b> (${esc(nl.unit.title)})` : '¡Has completado todas las lecciones!'}</p></a>
      <a class="card hc" href="#aperturas/${op.id}"><h3>${icon('book')} Apertura de la semana</h3><div class="mini" id="hc-open"></div><p><b>${esc(op.name)}</b> <span class="muted">· ${op.side === 'w' ? 'con blancas' : 'con negras'}</span></p></a>
      <section class="card hc stats-c"><h3>${icon('chart')} Tus ratings</h3>
        <ul class="kv"><li>${icon('globe')}<span>Online</span><b>${p ? p.rating : '—'}</b></li><li>${icon('robot')}<span>Contra bots</span><b>${Math.round(S.elo)}</b></li><li>${icon('puzzle')}<span>Puzzles</span><b>${Math.round(S.prating)}</b></li><li>${icon('flame')}<span>Racha</span><b>${streakAlive()} ${streakAlive() === 1 ? 'día' : 'días'}</b></li></ul></section>
    </section></div>`;
  const mini = (el, fen, o) => { const b = new Board(el, { coords: false, orientation: o || 'w' }); b.setFen(fen, false); return b; };
  mini($('#hc-daily'), dp.fen, dp.fen.split(' ')[1]);
  const og = new Game(); try { sanLine(split(op.lines[0].moves)).forEach(u => og.play(u)); } catch (e) { }
  mini($('#hc-open'), og.fen(), op.side);
  // hero: replay a famous game in a loop
  const hb = new Board($('#hero-b'), { coords: true }); let line = []; try { line = sanLine(split(OPERA)); } catch (e) { }
  let k = 0, g = new Game(), t = null;
  hb.setFen(START, false);
  const step = () => {
    if (!hb.el.isConnected) return;
    if (k >= line.length) { t = setTimeout(() => { g = new Game(); k = 0; hb.setFen(START, false); hb.setMarks({}); t = setTimeout(step, 1200); }, 3500); return; }
    const r = g.play(line[k++]); hb.setPosition(g.map()); const mk = { [r.from]: 'last', [r.to]: 'last' }; if (r.check) mk[g.kingSq()] = 'last check'; hb.setMarks(mk);
    t = setTimeout(step, 1100);
  };
  t = setTimeout(step, 900);
  cleanupView = () => clearTimeout(t);
}

// ---------------- the arena: board, players, move list ----------------
const OPEN_INDEX = (() => {
  const m = new Map();
  for (const [moves, name] of EXTRA_NAMES) m.set(moves, name);
  for (const o of OPENINGS) for (const l of o.lines) {
    const s = split(l.moves);
    for (let i = 2; i <= s.length; i++) { const k = s.slice(0, i).join(' '); if (i >= 4 || !m.has(k)) m.set(k, i >= 6 ? `${o.name}: ${l.name}` : o.name); }
  }
  return m;
})();
const clean = s => s.replace(/[+#]/g, '');
function openingName(hist) {
  const sans = hist.slice(0, 24).map(h => clean(h.san)); let name = '';
  for (let i = 1; i <= sans.length; i++) { const n = OPEN_INDEX.get(sans.slice(0, i).join(' ')); if (n) name = n; }
  return name;
}
const fmtClock = ms => { if (ms == null) return ''; ms = Math.max(0, ms); const s = Math.ceil(ms / 1000); if (ms < 10000) return (ms / 1000).toFixed(1); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// keep an element of a scroll box in view without scrolling the page (scrollIntoView moves the whole page)
function keepVisible(box, el) {
  if (!box || !el) return;
  if (box.scrollWidth > box.clientWidth + 4 && getComputedStyle(box).overflowX !== 'hidden') {
    const l = el.offsetLeft - box.offsetLeft; if (l < box.scrollLeft || l + el.offsetWidth > box.scrollLeft + box.clientWidth) box.scrollLeft = l - box.clientWidth / 2;
  } else {
    const top = el.offsetTop - box.offsetTop; if (top < box.scrollTop || top + el.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = top - box.clientHeight / 2 + el.offsetHeight;
  }
}
class Arena {
  constructor(v, o) {
    this.o = o; this.g = o.game || new Game(); this.viewPly = null; this.review = null; this.me = o.orientation || 'w';
    v.classList.add('full');
    v.innerHTML = `<div class="arena ${o.noPlayers ? 'np' : ''}">
      <section class="board-col">
        ${o.noPlayers ? '' : '<div class="pl top"></div>'}
        <div class="bwrap"><div class="evalbar hidden"><i></i><span></span></div><div class="brd"></div></div>
        ${o.noPlayers ? '' : '<div class="pl bottom"></div>'}
      </section>
      <aside class="panel">
        <header class="pn-h">${icon(o.ic || 'swords')}<span>${esc(o.title || '')}</span></header>
        <div class="pn-top"></div>
        <div class="pn-open"></div>
        <div class="mlist"></div>
        <div class="pn-nav"><button class="icon-btn" data-n="first" title="Inicio">${icon('first')}</button><button class="icon-btn" data-n="back" title="Atrás">${icon('back')}</button><button class="icon-btn" data-n="fwd" title="Adelante">${icon('fwd')}</button><button class="icon-btn" data-n="last" title="Final">${icon('last')}</button><button class="icon-btn" data-n="flip" title="Girar tablero">${icon('flip')}</button></div>
        <div class="pn-act"></div>
      </aside></div>`;
    this.root = v.firstElementChild;
    this.board = new Board($('.brd', this.root), { orientation: this.me });
    this.top = $('.pn-top', this.root); this.act = $('.pn-act', this.root); this.ml = $('.mlist', this.root); this.openEl = $('.pn-open', this.root);
    $$('[data-n]', this.root).forEach(b => b.onclick = () => this.nav(b.dataset.n));
    this.keys = e => { if (e.target.closest('input,textarea,select')) return; if (e.key === 'ArrowLeft') { e.preventDefault(); this.nav('back'); } if (e.key === 'ArrowRight') { e.preventDefault(); this.nav('fwd'); } };
    window.addEventListener('keydown', this.keys);
    this.rendered = -1;
  }
  destroy() { window.removeEventListener('keydown', this.keys); }
  player(pos, p) {
    const el = $('.pl.' + pos, this.root); if (!el) return;
    el.innerHTML = `${avatarImg(p.img, p.name, 'av')}<div class="pl-id"><div><b>${esc(p.name)}</b>${p.rating != null ? ` <span class="muted">(${p.rating})</span>` : ''} ${p.flag ? `<span class="flag">${flag(p.flag)}</span>` : ''}${p.tag ? `<em class="tag">${esc(p.tag)}</em>` : ''}</div><div class="caps"></div></div><div class="clock hidden"></div>`;
    el.dataset.side = p.side || '';
  }
  clock(side, ms, running) {
    const el = $(`.pl[data-side="${side}"] .clock`, this.root); if (!el) return;
    el.classList.toggle('hidden', ms == null); el.textContent = fmtClock(ms); el.classList.toggle('run', !!running); el.classList.toggle('low', ms != null && ms < 20000);
  }
  ply() { return this.viewPly == null ? this.g.hist.length : this.viewPly; }
  posAt(ply) { const t = new Game(this.g.startFen); for (let i = 0; i < ply; i++) t.play(this.g.hist[i].uci); return t; }
  setGame(g) { this.g = g; this.viewPly = null; this.rendered = -1; }
  paint(animate = true) {
    const ply = this.ply(), tmp = this.posAt(ply);
    this.board.setPosition(tmp.map(), animate);
    const mk = {}, last = ply ? this.g.hist[ply - 1] : null;
    if (last) { mk[last.from] = 'last'; mk[last.to] = 'last'; }
    if (tmp.inCheck()) mk[tmp.kingSq()] = ((mk[tmp.kingSq()] || '') + ' check').trim();
    const arrows = [];
    $$('.badge', this.board.el).forEach(b => b.remove());
    if (this.review && this.review.data && last) {
      const mv = this.review.data.moves[ply - 1];
      mk[last.to] = 'last badge-' + mv.cls;
      if (mv.best && mv.best !== mv.uci && !['best', 'book', 'brilliant'].includes(mv.cls)) arrows.push({ from: mv.best.slice(0, 2), to: mv.best.slice(2, 4), color: 'g' });
      this.board.cellOf(last.to).insertAdjacentHTML('beforeend', `<span class="badge" style="background:${CLASSES[mv.cls].color}">${CLASSES[mv.cls].icon}</span>`);
    }
    this.board.setMarks(mk); if (!this.keepArrows) this.board.setArrows(arrows);
    // captured material
    const counts = { w: {}, b: {} }; for (const p of Object.values(tmp.map())) counts[p[0]][p[1]] = (counts[p[0]][p[1]] || 0) + 1;
    const full = { P: 8, N: 2, B: 2, R: 2, Q: 1 }, val = { P: 1, N: 3, B: 3, R: 5, Q: 9 };
    const capsOf = c => { const o = c === 'w' ? 'b' : 'w'; let h = '', s = 0; for (const t of ['Q', 'R', 'B', 'N', 'P']) { const n = Math.max(0, full[t] - (counts[o][t] || 0)); s += n * val[t]; for (let i = 0; i < n; i++) h += pieceSVG(o + t, 'cap'); } return { h, s }; };
    const W = capsOf('w'), B = capsOf('b');
    const cw = $('.pl[data-side="w"] .caps', this.root), cb = $('.pl[data-side="b"] .caps', this.root);
    if (cw) cw.innerHTML = W.h + (W.s > B.s ? `<em>+${W.s - B.s}</em>` : '');
    if (cb) cb.innerHTML = B.h + (B.s > W.s ? `<em>+${B.s - W.s}</em>` : '');
    this.moves();
    if (!this.o.hideOpen) {
      const on = ply ? openingName(this.g.hist.slice(0, ply)) : '';
      this.openEl.textContent = this.o.openLabel || on || '';
      this.openEl.classList.toggle('hidden', !this.openEl.textContent);
    }
    // eval bar while reviewing
    const eb = $('.evalbar', this.root);
    if (this.review && this.review.data) { const d = this.review.data, w = d.winW[ply], flip = this.board.o.orientation === 'b'; eb.classList.remove('hidden'); eb.classList.toggle('flip', flip); eb.querySelector('i').style.height = (flip ? 100 - w : w) + '%'; const t = eb.querySelector('span'); t.textContent = fmtEval(d.W[ply]).replace('+', ''); t.className = d.W[ply] >= 0 ? 'w' : 'b'; } else eb.classList.add('hidden');
    if (this.o.onPaint) this.o.onPaint(ply);
  }
  moves() {
    const n = this.g.hist.length, ply = this.ply(), rv = this.review && this.review.data;
    const key = n + ':' + (rv ? 'r' : '') + ':' + (this.o.bookPlies || 0);
    if (this.rendered !== key) {
      let rows = '';
      const startBlack = this.g.startFen.split(' ')[1] === 'b';
      for (let i = 0; i < n; i += 2) {
        const cell = k => { const m = this.g.hist[k]; if (!m) return '<span class="mvi empty"></span>'; const r = rv ? rv.moves[k] : null; return `<span class="mvi ${k < (this.o.bookPlies || 0) ? 'book' : ''}" data-p="${k + 1}">${r ? `<i class="cls" style="background:${CLASSES[r.cls].color}">${CLASSES[r.cls].icon}</i>` : ''}${pieceSan(m.san, k % 2 === (startBlack ? 1 : 0) ? 'w' : 'b')}</span>`; };
        rows += `<div class="mrow"><span class="mn">${i / 2 + 1}.</span>${cell(i)}${cell(i + 1)}</div>`;
      }
      this.ml.innerHTML = rows || `<p class="muted small empty-ml">${esc(this.o.emptyText || 'Las jugadas aparecerán aquí.')}</p>`;
      $$('.mvi[data-p]', this.ml).forEach(x => x.onclick = () => { const p = +x.dataset.p; this.viewPly = p >= this.g.hist.length ? null : p; this.paint(false); });
      this.rendered = key;
    }
    $$('.mvi.cur', this.ml).forEach(x => x.classList.remove('cur'));
    const cur = $(`.mvi[data-p="${ply}"]`, this.ml);
    if (cur) { cur.classList.add('cur'); keepVisible(this.ml, cur); } else if (ply === n) { this.ml.scrollTop = this.ml.scrollHeight; this.ml.scrollLeft = this.ml.scrollWidth; }
  }
  nav(d) {
    const n = this.g.hist.length; let p = this.ply();
    if (d === 'flip') { this.board.flip(); this.flipPlayers(); return; }
    if (d === 'first') p = 0; if (d === 'back') p = Math.max(0, p - 1); if (d === 'fwd') p = Math.min(n, p + 1); if (d === 'last') p = n;
    this.viewPly = p >= n ? null : p; this.paint(d === 'fwd'); if (d === 'fwd' || d === 'back') sfx('move');
  }
  flipPlayers() { const t = $('.pl.top', this.root), b = $('.pl.bottom', this.root); if (!t || !b) return; const h = t.innerHTML, s = t.dataset.side; t.innerHTML = b.innerHTML; t.dataset.side = b.dataset.side; b.innerHTML = h; b.dataset.side = s; this.paint(false); }
}
// SAN with a little piece icon instead of the letter, like modern chess sites
function pieceSan(san, color) {
  const m = /^([KQRBN])(.*)$/.exec(san);
  const body = toSpanish(m ? m[2] : san).replace(/=([QRBN])/, (x, p) => '=' + toSpanish(p));
  return m ? `${pieceSVG('w' + m[1], 'mpc')}${esc(body)}` : esc(body);
}
const sanToEs = s => toSpanish(s);

// ---------------- play hub ----------------
function viewPlayHub(v) {
  const p = online.myProfile();
  v.innerHTML = `<div class="page narrow"><header class="page-h"><h1>Jugar</h1><p class="muted">Elige contra quién quieres jugar.</p></header>
    <div class="play-grid">
      <a class="card play-card" href="#online"><div class="pc-ic g">${icon('globe')}</div><div><h3>Jugar online</h3><p class="muted">Partidas con reloj contra otros jugadores. ${p ? `Tu rating: <b>${p.rating}</b>` : online.configured() ? 'Necesitas una cuenta.' : 'Requiere configurar las cuentas.'}</p></div></a>
      <a class="card play-card" href="#bots"><div class="pc-ic b">${icon('robot')}</div><div><h3>Contra el ordenador</h3><p class="muted">Seis bots de 400 a 2100. Tu Elo contra bots: <b>${Math.round(S.elo)}</b>.</p></div></a>
      <a class="card play-card" href="#local"><div class="pc-ic o">${icon('users')}</div><div><h3>Con un amigo aquí</h3><p class="muted">Los dos en el mismo dispositivo, por turnos.</p></div></a>
      <a class="card play-card" href="#aperturas"><div class="pc-ic p">${icon('book')}</div><div><h3>Practicar una apertura</h3><p class="muted">Empieza la partida desde tu apertura favorita.</p></div></a>
    </div>
    ${S.games.length ? `<h2 class="sec">Últimas partidas contra bots</h2><div class="card list">${S.games.slice(0, 8).map(gm => `<div class="li"><span class="res ${gm.res === 1 ? 'w' : gm.res === 0 ? 'l' : 'd'}">${gm.res === 1 ? 'Victoria' : gm.res === 0 ? 'Derrota' : 'Tablas'}</span><span>vs ${esc((BOTS[gm.bot] || BOTS[0]).name)} (${(BOTS[gm.bot] || BOTS[0]).elo})</span><span class="muted">${gm.n ? Math.ceil(gm.n / 2) + ' jugadas' : ''}${gm.open ? ' · ' + esc(gm.open) : ''}</span><span class="muted">${gm.date.split('-').reverse().join('/')}</span></div>`).join('')}</div>` : ''}</div>`;
}

// ---------------- bots ----------------
const LEVELS = [{ depth: 1, noise: 250, blunder: 0.3 }, { depth: 2, noise: 120, blunder: 0.1, book: 0.3 }, { depth: 3, noise: 45, blunder: 0.04, book: 0.7 }, { time: 300, depth: 5, book: 0.9 }, { time: 900, depth: 8, book: 1 }, { time: 2200, book: 1 }];
const BOTS = [
  { name: 'Novato', elo: 400, img: 'p:1025', desc: 'Mueve casi sin pensar. Perfecto para tu primera partida.' },
  { name: 'Aprendiz', elo: 800, img: 'p:237', desc: 'Ve lo evidente, pero se despista a menudo.' },
  { name: 'Aficionado', elo: 1200, img: 'p:1074', desc: 'Juega con criterio y castiga los regalos.' },
  { name: 'Jugador de club', elo: 1500, img: 'p:1084', desc: 'Calcula varias jugadas por delante.' },
  { name: 'Experto', elo: 1800, img: 'p:1024', desc: 'Sólido y preciso. Hay que ganárselo.' },
  { name: 'Maestro', elo: 2100, img: 'p:1018', desc: 'Piensa a fondo cada jugada. Solo para valientes.' }
];
const BOT_SAY = { hi: ['¡Buena suerte!', 'Cuando quieras.', 'Que gane el mejor.'], cap: ['Me la quedo.', 'Gracias.', 'Material es material.'], lost: ['Bien visto.', 'Buena captura.', 'Vaya, no lo vi.'], check: ['Jaque.', 'Cuidado con tu rey.'], checked: ['Buena jugada.', 'Interesante.'], win: 'Buena partida. ¿Revancha?', lose: '¡Bien jugado! Me has ganado.', draw: 'Tablas. Partida igualada.' };
let G = null;
function botPlayer(bot, side) { return { name: bot.name, rating: bot.elo, img: bot.img, side, tag: 'BOT' }; }
function mePlayer(side) { const p = online.myProfile(); return { name: displayName(), rating: Math.round(S.elo), img: S.avatar, side, flag: S.country || (p && p.country) }; }
function newBotGame(botIdx, me, pre = [], label = '') {
  const game = new Game(); for (const u of pre) game.play(u);
  G = { bot: botIdx, me, game, over: null, pre: pre.length, label };
}
function viewBots(v) {
  if (G) return botGame(v);
  // bot picker inside the arena, like chess.com
  let sel = S.lastBot ?? 1, col = S.lastCol || 'w';
  const A = new Arena(v, { title: 'Jugar contra bots', ic: 'robot', orientation: 'w' });
  A.board.setFen(START, false); A.board.setMode('none');
  const paintPick = () => {
    const bot = BOTS[sel];
    A.player('top', botPlayer(bot, 'b')); A.player('bottom', mePlayer('w'));
    A.top.innerHTML = `<div class="bot-say">${avatarImg(bot.img, bot.name, 'av lg')}<div class="bubble">${esc(bot.desc)}</div></div>`;
    A.ml.innerHTML = `<div class="bot-list">${BOTS.map((b, i) => `<button class="bot-row ${i === sel ? 'on' : ''}" data-i="${i}">${avatarImg(b.img, b.name, 'av')}<span><b>${b.name}</b><small>${b.elo}</small></span></button>`).join('')}</div>`;
    A.openEl.classList.add('hidden');
    $$('.bot-row', A.ml).forEach(b => b.onclick = () => { sel = +b.dataset.i; sfx('tap'); paintPick(); });
    A.act.innerHTML = `<div class="seg" id="col">${[['w', 'Blancas'], ['r', 'Al azar'], ['b', 'Negras']].map(([c, n]) => `<button data-c="${c}" class="${col === c ? 'on' : ''}">${c === 'r' ? '<i class="half"></i>' : pieceSVG(c + 'K')}<span>${n}</span></button>`).join('')}</div><button class="btn primary wide big" id="go-play">Jugar</button>`;
    $$('#col button', A.act).forEach(b => b.onclick = () => { col = b.dataset.c; sfx('tap'); paintPick(); });
    $('#go-play', A.act).onclick = () => { S.lastBot = sel; S.lastCol = col; save(); let me = col === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : col; newBotGame(sel, me); sfx('start'); A.destroy(); botGame(v); };
  };
  $('.pn-nav', A.root).classList.add('hidden');
  paintPick();
  cleanupView = () => A.destroy();
}
function botGame(v) {
  const bot = BOTS[G.bot], me = G.me, g = G.game, opp = me === 'w' ? 'b' : 'w';
  const A = new Arena(v, { title: G.label ? `Práctica: ${G.label}` : 'Jugar contra bots', ic: 'robot', orientation: me, game: g, bookPlies: G.pre, openLabel: G.label || '' });
  A.player('top', botPlayer(bot, opp)); A.player('bottom', mePlayer(me));
  let thinking = false;
  const say = (k, p = 0.7) => { if (Math.random() > p) return; const el = $('.bot-say .bubble', A.root); if (!el) return; el.textContent = typeof BOT_SAY[k] === 'string' ? BOT_SAY[k] : pick(BOT_SAY[k]); el.classList.remove('pop-in'); void el.offsetWidth; el.classList.add('pop-in'); };
  const top = () => {
    let h = `<div class="bot-say">${avatarImg(bot.img, bot.name, 'av lg')}<div class="bubble">${G.over ? esc(G.over.res === 1 ? BOT_SAY.lose : G.over.res === 0 ? BOT_SAY.win : BOT_SAY.draw) : esc(pick(BOT_SAY.hi))}</div></div>`;
    if (G.over) {
      h += `<div class="g-result ${G.over.res === 1 ? 'win' : G.over.res === 0 ? 'lose' : 'draw'}"><b>${G.over.res === 1 ? '¡Has ganado!' : G.over.res === 0 ? 'Has perdido' : 'Tablas'}</b><span>${esc(G.over.reason)}${G.over.delta != null ? ` · Elo ${G.over.delta >= 0 ? '+' : ''}${G.over.delta}` : ''}</span></div>`;
      h += reviewBlock(A, 'Tú', bot.name, me);
    }
    A.top.innerHTML = h;
    const sb = $('#rv-start', A.top); if (sb) sb.onclick = startReview;
  };
  const actions = () => {
    A.act.innerHTML = G.over
      ? `<div class="row3"><button class="btn primary" id="g-again">${icon('redo')} Revancha</button><button class="btn ghost" id="g-new">${icon('robot')} Otro bot</button></div>`
      : `<div class="row3"><button class="btn ghost" id="g-resign" title="Abandonar">${icon('flag')}</button><button class="btn ghost" id="g-undo" title="Deshacer">${icon('undo')}</button><button class="btn ghost" id="g-hint" title="Pista">${icon('bulb')}</button></div>`;
    const on = (id, f) => { const e = $('#' + id, A.act); if (e) e.onclick = f; };
    on('g-again', () => { const pre = G.pre ? g.hist.slice(0, G.pre).map(h => h.uci) : [], label = G.label, openId = G.openId; newBotGame(G.bot, G.pre ? me : opp, pre, label); G.openId = openId; A.destroy(); sfx('start'); botGame(v); });
    on('g-new', () => { G = null; A.destroy(); viewBots(v); });
    on('g-undo', () => { if (thinking || g.hist.length <= G.pre) return; g.undo(); if (g.turn !== me && g.hist.length > G.pre) g.undo(); A.viewPly = null; A.board.setArrows([]); A.paint(false); });
    on('g-hint', async () => { if (thinking || g.turn !== me || G.over) return; const r = await engine({ kind: 'best', fen: g.startFen, moves: g.hist.map(h => h.uci), time: 700 }); if (r && r.move) { A.keepArrows = true; A.board.setArrows([{ from: r.move.slice(0, 2), to: r.move.slice(2, 4), color: 'b' }]); setTimeout(() => { A.keepArrows = false; }, 50); } });
    on('g-resign', () => { const m = modal(`<h3>¿Abandonar la partida?</h3><p class="muted">Contará como derrota.</p><div class="row2"><button class="btn danger" id="y">Abandonar</button><button class="btn ghost" data-close>Seguir jugando</button></div>`); $('#y', m.el).onclick = () => { m.close(); finish({ res: 0, reason: 'Has abandonado' }); }; });
  };
  function finish(o) {
    if (G.over) return;
    const exp = 1 / (1 + Math.pow(10, (bot.elo - S.elo) / 400)), k = S.games.length < 10 ? 40 : 24;
    const delta = Math.round(k * ((o.res === 1 ? 1 : o.res === 0 ? 0 : 0.5) - exp));
    S.elo = Math.max(100, S.elo + delta);
    S.games.unshift({ bot: G.bot, res: o.res, date: today(), n: g.hist.length, open: openingName(g.hist) }); S.games = S.games.slice(0, 50);
    if (G.label) { const id = G.openId; if (id) { const st = S.openings[id] = S.openings[id] || {}; st.played = (st.played || 0) + 1; if (o.res === 1) st.won = (st.won || 0) + 1; } }
    G.over = { ...o, delta }; addXP(o.res === 1 ? 10 : 5); save();
    A.board.setMode('none'); sfx(o.res === 1 ? 'done' : o.res === 0 ? 'lose' : 'right');
    top(); actions(); A.paint(false);
  }
  function checkEnd() {
    const ov = g.over(); if (!ov) return false;
    const res = ov.result === '½-½' ? 0.5 : ((ov.result === '1-0') === (me === 'w') ? 1 : 0);
    finish({ res, reason: ov.reason === 'jaque mate' ? (res === 1 ? 'Por jaque mate' : 'Te han dado jaque mate') : 'Tablas por ' + ov.reason }); return true;
  }
  async function botMove() {
    if (G.over || g.turn === me) return;
    thinking = true; const t0 = Date.now();
    const r = await engine({ kind: 'choose', moves: g.hist.map(h => h.uci), level: LEVELS[G.bot] });
    await sleep(Math.max(0, 450 - (Date.now() - t0)));
    thinking = false;
    if (!G || G.game !== g || G.over || !A.root.isConnected) return;
    const m = g.play(r.move); if (!m) return;
    A.viewPly = null; A.paint(); sfx(m.captured ? 'capture' : m.castle ? 'castle' : m.check ? 'check' : 'move');
    if (!checkEnd()) { if (m.check) say('check'); else if (m.captured) say('cap', 0.5); }
  }
  A.board.setMode('move', {
    canMove: s => !G.over && !thinking && A.viewPly == null && g.turn === me && A.board.map[s] && A.board.map[s][0] === me,
    legalFrom: s => g.legalFrom(s), isPromotion: (f, t) => g.isPromotion(f, t), restore: () => A.paint(false),
    onMove: ({ from, to, promo }) => {
      const m = g.play(from + to + (promo || '')); if (!m) return A.paint(false);
      A.board.setArrows([]); A.paint(); sfx(m.promo ? 'promote' : m.captured ? 'capture' : m.castle ? 'castle' : m.check ? 'check' : 'move');
      if (!checkEnd()) { if (m.check) say('checked', 0.6); else if (m.captured) say('lost', 0.5); botMove(); }
    }
  });
  function startReview() {
    A.review = { status: 'running', progress: 0, data: null };
    const job = analyze(g.hist.map(h => h.uci), { time: 320, onProgress: p => { if (A.review) { A.review.progress = p; top(); } } });
    job.promise.then(d => { if (!A.root.isConnected) return; A.review.status = 'done'; A.review.data = d; A.viewPly = Math.min(1, g.hist.length); top(); A.paint(false); });
    top();
  }
  A.o.onPaint = () => { if (A.review && A.review.data) top(); };
  top(); actions(); A.paint(false);
  cleanupView = () => A.destroy();
  if (!G.over && g.turn !== me) botMove();
}
function reviewBlock(A, meName, oppName, me) {
  const rv = A.review;
  if (!rv) return `<button class="btn primary wide" id="rv-start">${icon('chart')} Revisar la partida</button>`;
  if (rv.status === 'running') return `<div class="rv-progress"><i style="width:${Math.round(rv.progress * 100)}%"></i></div><p class="muted small">Analizando la partida… ${Math.round(rv.progress * 100)}%</p>`;
  const d = rv.data, ply = A.ply(), mv = ply ? d.moves[ply - 1] : null, opp = me === 'w' ? 'b' : 'w';
  let h = `<div class="rv-acc"><div><small>${esc(meName)}</small><b>${d.acc[me].toFixed(1)}</b><small>precisión</small></div><div><small>${esc(oppName)}</small><b>${d.acc[opp].toFixed(1)}</b><small>precisión</small></div></div>`;
  if (mv) {
    const cl = CLASSES[mv.cls]; let bestSan = null;
    if (mv.best && mv.best !== mv.uci) { const t = A.posAt(ply - 1); const m = t.find(mv.best); bestSan = m ? t.pos.san(m, t.legal()) : null; }
    h += `<div class="rv-expl"><i class="cls big" style="background:${cl.color}">${cl.icon}</i><div><b>${esc(sanToEs(A.g.hist[ply - 1].san))}</b> ${PHRASE[mv.cls]}.${bestSan && !['best', 'book', 'brilliant'].includes(mv.cls) ? `<br><span class="muted">Lo mejor era <b class="hint">${esc(sanToEs(bestSan))}</b>.</span>` : ''}</div><span class="ev ${d.W[ply] >= 0 ? 'w' : 'b'}">${fmtEval(d.W[ply])}</span></div>`;
  } else h += '<p class="muted small">Recorre la partida con las flechas para ver cada jugada.</p>';
  h += `<details class="rv-sum"><summary>Resumen de jugadas</summary><table>${ORDER.map(k => `<tr><td class="c">${d.counts[me][k] || 0}</td><td><i class="cls" style="background:${CLASSES[k].color}">${CLASSES[k].icon}</i>${CLASSES[k].name}</td><td class="c">${d.counts[opp][k] || 0}</td></tr>`).join('')}</table></details>`;
  return h;
}

// ---------------- local game (two players, one device) ----------------
let L2 = null;
function viewLocal(v) {
  if (!L2) L2 = { game: new Game(), over: null, autoflip: false };
  const g = L2.game;
  const A = new Arena(v, { title: 'Partida entre amigos', ic: 'users', orientation: 'w', game: g });
  A.player('top', { name: 'Negras', img: 's:negras-' + (S.name || 'x'), side: 'b' }); A.player('bottom', { name: 'Blancas', img: 's:blancas-' + (S.name || 'x'), side: 'w' });
  const top = () => {
    const ov = L2.over;
    A.top.innerHTML = ov ? `<div class="g-result ${ov.result === '½-½' ? 'draw' : 'win'}"><b>${ov.result === '1-0' ? 'Ganan las blancas' : ov.result === '0-1' ? 'Ganan las negras' : 'Tablas'}</b><span>${esc(ov.reason)}</span></div>`
      : `<div class="turn-line"><i class="${g.turn}"></i>Juegan las ${g.turn === 'w' ? 'blancas' : 'negras'}</div>`;
    A.act.innerHTML = `<div class="row3"><button class="btn ghost" id="l-undo" title="Deshacer">${icon('undo')}</button><label class="chk"><input type="checkbox" id="l-flip" ${L2.autoflip ? 'checked' : ''}> Girar en cada turno</label><button class="btn ghost" id="l-new">${icon('redo')} Nueva</button></div>`;
    $('#l-undo', A.act).onclick = () => { if (!g.hist.length) return; g.undo(); L2.over = null; A.viewPly = null; setup(); A.paint(false); top(); };
    $('#l-new', A.act).onclick = () => { L2 = { game: new Game(), over: null, autoflip: L2.autoflip }; A.destroy(); viewLocal(v); };
    $('#l-flip', A.act).onchange = e => { L2.autoflip = e.target.checked; orient(); };
  };
  const orient = () => { const want = L2.autoflip ? g.turn : 'w'; if (A.board.o.orientation !== want) { A.board.setOrientation(want); A.flipPlayers(); } };
  const setup = () => A.board.setMode(L2.over ? 'none' : 'move', {
    canMove: s => !L2.over && A.viewPly == null && A.board.map[s] && A.board.map[s][0] === g.turn,
    legalFrom: s => g.legalFrom(s), isPromotion: (f, t) => g.isPromotion(f, t), restore: () => A.paint(false),
    onMove: ({ from, to, promo }) => {
      const m = g.play(from + to + (promo || '')); if (!m) return A.paint(false);
      A.paint(); sfx(m.promo ? 'promote' : m.captured ? 'capture' : m.castle ? 'castle' : m.check ? 'check' : 'move');
      const ov = g.over(); if (ov) { L2.over = ov; sfx('done'); setup(); } else setTimeout(orient, 350);
      top();
    }
  });
  setup(); top(); A.paint(false);
  cleanupView = () => A.destroy();
}

// ---------------- online ----------------
const TIMES = [['1+0', 'Bala'], ['3+0', 'Blitz'], ['3+2', 'Blitz'], ['5+0', 'Blitz'], ['10+0', 'Rápida'], ['15+10', 'Rápida'], ['30+0', 'Clásica'], ['0+0', 'Sin reloj']];
const timeLabel = (ms, inc) => !ms ? 'Sin reloj' : `${ms / 60000}+${inc / 1000}`;
function onlineGate(v) {
  if (!online.configured()) {
    v.innerHTML = `<div class="page narrow"><header class="page-h"><h1>Jugar online</h1></header><section class="card"><h3>${icon('globe')} Las partidas online aún no están activadas</h3>
      <p>Para jugar online y tener cuenta hace falta conectar Torremar con un proyecto gratuito de <b>Supabase</b>. Son unos minutos: los pasos están en <code>docs/ONLINE.md</code>.</p>
      <p class="muted">Mientras tanto puedes jugar contra el ordenador o con un amigo en este dispositivo. Tu progreso se guarda en este navegador.</p>
      <div class="row2"><a class="btn primary" href="#bots">Jugar contra el ordenador</a><a class="btn ghost" href="#local">Con un amigo aquí</a></div></section></div>`;
    return true;
  }
  if (!online.me()) {
    v.innerHTML = `<div class="page narrow"><header class="page-h"><h1>Jugar online</h1></header><section class="card center"><h3>Entra en tu cuenta para jugar online</h3><p class="muted">Necesitas una cuenta para que los demás sepan contra quién juegan y para guardar tu rating.</p>
      <div class="row2"><a class="btn primary" href="#cuenta">Crear cuenta</a><a class="btn ghost" href="#cuenta/entrar">Entrar</a></div></section></div>`;
    return true;
  }
  return false;
}
function viewOnline(v, arg) {
  if (onlineGate(v)) return;
  if (arg) return onlineGame(v, arg);
  const uid = online.me().id;
  let tsel = S.lastTime || '10+0', csel = 'r', stop = null;
  v.innerHTML = `<div class="page"><header class="page-h"><h1>Jugar online</h1><p class="muted">Crea un reto o acepta uno de la lista. Tu rating: <b>${(online.myProfile() || {}).rating || 1200}</b></p></header>
    <div class="lobby">
      <section class="card"><h3>Nuevo reto</h3>
        <div class="tgrid">${TIMES.map(([t, n]) => `<button data-t="${t}" class="${t === tsel ? 'on' : ''}"><b>${t === '0+0' ? '∞' : t}</b><small>${n}</small></button>`).join('')}</div>
        <div class="seg" id="ocol">${[['w', 'Blancas'], ['r', 'Al azar'], ['b', 'Negras']].map(([c, n]) => `<button data-c="${c}" class="${csel === c ? 'on' : ''}">${c === 'r' ? '<i class="half"></i>' : pieceSVG(c + 'K')}<span>${n}</span></button>`).join('')}</div>
        <button class="btn primary wide big" id="o-create">Crear reto</button>
        <p class="muted small">Cuando alguien acepte, la partida empezará sola. También puedes mandar el enlace a un amigo.</p></section>
      <section class="card"><h3>Retos abiertos</h3><div id="o-open" class="list"><p class="muted small">Cargando…</p></div></section>
      <section class="card"><h3>Tus partidas</h3><div id="o-mine" class="list"><p class="muted small">Cargando…</p></div></section>
      <section class="card"><h3>Clasificación</h3><div id="o-top" class="list"><p class="muted small">Cargando…</p></div></section>
    </div></div>`;
  $$('.tgrid button', v).forEach(b => b.onclick = () => { tsel = b.dataset.t; $$('.tgrid button', v).forEach(x => x.classList.toggle('on', x === b)); });
  $$('#ocol button', v).forEach(b => b.onclick = () => { csel = b.dataset.c; $$('#ocol button', v).forEach(x => x.classList.toggle('on', x === b)); });
  $('#o-create').onclick = async () => {
    const [m, i] = tsel.split('+').map(Number); S.lastTime = tsel; save();
    try { $('#o-create').disabled = true; const gm = await online.createGame(m, i, csel); location.hash = '#online/' + gm.id; }
    catch (e) { toast(esc(e.message)); $('#o-create').disabled = false; }
  };
  const row = (gm, btn) => { const opp = gm.w && gm.w.id !== uid ? gm.w : gm.b && gm.b.id !== uid ? gm.b : (gm.w || gm.b); return `<div class="li">${avatarImg(opp && opp.avatar, opp && opp.username, 'av sm')}<span><b>${esc(opp ? opp.username : '?')}</b> <span class="muted">(${opp ? opp.rating : ''})</span></span><span class="muted">${timeLabel(gm.time_ms, gm.inc_ms)}</span>${btn}</div>`; };
  async function load() {
    try {
      const open = (await online.openGames());
      $('#o-open').innerHTML = open.length ? open.map(gm => gm.created_by === uid ? row(gm, `<a class="btn ghost sm" href="#online/${gm.id}">Tu reto</a>`) : row(gm, `<button class="btn primary sm" data-join="${gm.id}">Jugar</button>`)).join('') : '<p class="muted small">No hay retos ahora mismo. ¡Crea uno!</p>';
      $$('[data-join]', v).forEach(b => b.onclick = async () => { try { await online.joinGame(b.dataset.join); location.hash = '#online/' + b.dataset.join; } catch (e) { toast(esc(e.message)); load(); } });
      const mine = await online.myGames();
      $('#o-mine').innerHTML = mine.length ? mine.map(gm => { const c = gm.white === uid ? 'w' : 'b'; const res = gm.status === 'playing' ? '<span class="res p">En juego</span>' : gm.result === '1/2-1/2' ? '<span class="res d">Tablas</span>' : (gm.result === '1-0') === (c === 'w') ? '<span class="res w">Victoria</span>' : '<span class="res l">Derrota</span>'; return row(gm, `${res}<a class="btn ghost sm" href="#online/${gm.id}">Ver</a>`); }).join('') : '<p class="muted small">Aún no has jugado online.</p>';
      const top = await online.leaderboard(10);
      $('#o-top').innerHTML = top.length ? top.map((p, i) => `<a class="li" href="#perfil/${p.id}"><span class="rank">${i + 1}</span>${avatarImg(p.avatar, p.username, 'av sm')}<span><b>${esc(p.username)}</b> ${flag(p.country)}</span><b>${p.rating}</b></a>`).join('') : '<p class="muted small">Todavía no hay partidas.</p>';
    } catch (e) { $('#o-open').innerHTML = `<p class="muted small">${esc(e.message)}</p>`; }
  }
  load(); stop = online.watchLobby(() => { if ($('#o-open')) load(); });
  cleanupView = () => stop && stop();
}
async function onlineGame(v, id) {
  v.innerHTML = '<div class="page narrow"><p class="muted">Cargando partida…</p></div>';
  let row; try { row = await online.getGame(id); } catch (e) { row = null; }
  if (!row) { v.innerHTML = `<div class="page narrow"><section class="card"><h3>No se encuentra la partida</h3><a class="btn primary" href="#online">Volver</a></section></div>`; return; }
  const uid = online.me().id;
  if (row.status === 'waiting') return waitingRoom(v, row, uid);
  const myColor = row.white === uid ? 'w' : row.black === uid ? 'b' : null, view = myColor || 'w';
  const g = new Game(); for (const u of row.moves) g.play(u);
  const A = new Arena(v, { title: 'Partida online', ic: 'globe', orientation: view, game: g });
  const pinfo = (p, side) => ({ name: p ? p.username : '?', rating: p ? p.rating : null, img: p && p.avatar, flag: p && p.country, side });
  const setPlayers = () => { const opp = view === 'w' ? 'b' : 'w'; A.player('top', pinfo(row[opp], opp)); A.player('bottom', pinfo(row[view], view)); };
  setPlayers();
  let recvAt = Date.now(), busy = false, claimed = false;
  const clocks = () => {
    if (!row.time_ms) { A.clock('w', null); A.clock('b', null); return; }
    const side = row.ply % 2 === 0 ? 'w' : 'b', running = row.status === 'playing' && row.ply >= 2;
    const el = running ? Date.now() - recvAt : 0;
    const w = row.wtime - (side === 'w' ? el : 0), b = row.btime - (side === 'b' ? el : 0);
    A.clock('w', w, running && side === 'w'); A.clock('b', b, running && side === 'b');
    if (running && !claimed && myColor && side !== myColor && (side === 'w' ? w : b) < -800) { claimed = true; online.claimTimeout(id).then(update).catch(() => { claimed = false; }); }
  };
  const resultText = () => { if (row.status === 'aborted') return { t: 'Partida cancelada', c: 'draw' }; const r = row.result; if (!r) return null; if (r === '1/2-1/2') return { t: 'Tablas', c: 'draw' }; const wWin = r === '1-0'; if (!myColor) return { t: wWin ? 'Ganan las blancas' : 'Ganan las negras', c: 'win' }; return (wWin === (myColor === 'w')) ? { t: '¡Has ganado!', c: 'win' } : { t: 'Has perdido', c: 'lose' }; };
  const top = () => {
    const rt = resultText();
    let h = '';
    if (rt) { const d = row.rating_change; const mine = d == null || !myColor ? '' : ` · Rating ${myColor === 'w' ? (d >= 0 ? '+' : '') + d : (-d >= 0 ? '+' : '') + (-d)}`; h += `<div class="g-result ${rt.c}"><b>${rt.t}</b><span>${esc(row.reason || '')}${mine}</span></div>`; h += reviewBlock(A, row[view] ? row[view].username : '', row[view === 'w' ? 'b' : 'w'] ? row[view === 'w' ? 'b' : 'w'].username : '', view); }
    else if (!myColor) h += '<p class="muted small">Estás viendo esta partida como espectador.</p>';
    else if (row.draw_offer && row.draw_offer !== myColor) h += `<div class="draw-offer">${icon('hand')} Tu rival ofrece tablas <button class="btn primary sm" id="d-yes">Aceptar</button><button class="btn ghost sm" id="d-no">Rechazar</button></div>`;
    else if (row.draw_offer === myColor) h += '<p class="muted small">Has ofrecido tablas. Esperando respuesta…</p>';
    else h += `<div class="turn-line"><i class="${g.turn}"></i>${g.turn === myColor ? 'Te toca' : 'Juega tu rival'} · ${timeLabel(row.time_ms, row.inc_ms)}</div>`;
    A.top.innerHTML = h;
    const on = (sel, f) => { const e = $(sel, A.top); if (e) e.onclick = f; };
    on('#d-yes', () => online.answerDraw(id, true).then(update).catch(e => toast(esc(e.message))));
    on('#d-no', () => online.answerDraw(id, false).then(update).catch(e => toast(esc(e.message))));
    on('#rv-start', () => { A.review = { status: 'running', progress: 0 }; const job = analyze(g.hist.map(h => h.uci), { time: 320, onProgress: p => { A.review.progress = p; top(); } }); job.promise.then(d => { A.review.status = 'done'; A.review.data = d; A.viewPly = Math.min(1, g.hist.length); top(); A.paint(false); }); top(); });
    const playing = row.status === 'playing' && myColor;
    A.act.innerHTML = playing
      ? `<div class="row3">${row.ply < 2 ? `<button class="btn ghost" id="o-abort">${icon('x')} Cancelar</button>` : `<button class="btn ghost" id="o-resign" title="Abandonar">${icon('flag')} Abandonar</button>`}<button class="btn ghost" id="o-draw" ${row.draw_offer ? 'disabled' : ''}>${icon('hand')} Tablas</button><button class="btn ghost" id="o-link" title="Copiar enlace">${icon('link')}</button></div>`
      : `<div class="row3"><a class="btn primary" href="#online">${icon('globe')} Nueva partida</a><button class="btn ghost" id="o-link">${icon('link')} Enlace</button></div>`;
    const on2 = (sel, f) => { const e = $(sel, A.act); if (e) e.onclick = f; };
    on2('#o-abort', () => online.abortGame(id).then(update).catch(e => toast(esc(e.message))));
    on2('#o-resign', () => { const m = modal(`<h3>¿Abandonar la partida?</h3><p class="muted">Tu rival gana y pierdes puntos de rating.</p><div class="row2"><button class="btn danger" id="y">Abandonar</button><button class="btn ghost" data-close>Seguir jugando</button></div>`); $('#y', m.el).onclick = () => { m.close(); online.resign(id).then(update).catch(e => toast(esc(e.message))); }; });
    on2('#o-draw', () => online.offerDraw(id).then(update).catch(e => toast(esc(e.message))));
    on2('#o-link', () => copyLink(location.href));
  };
  function update(nr) {
    if (!nr) return;
    const prevPly = g.hist.length, prevStatus = row.status;
    row = { ...row, ...nr, w: nr.w || row.w, b: nr.b || row.b }; recvAt = Date.now();
    // replay any moves we do not have yet (or rebuild if they differ)
    const same = row.moves.length >= g.hist.length && g.hist.every((h, i) => h.uci === row.moves[i]);
    if (!same) { while (g.hist.length) g.undo(); }
    let last = null; for (let i = g.hist.length; i < row.moves.length; i++) last = g.play(row.moves[i]);
    if (g.hist.length !== prevPly) { if (A.viewPly != null && A.viewPly >= prevPly) A.viewPly = null; A.paint(true); if (last) sfx(last.captured ? 'capture' : last.castle ? 'castle' : last.check ? 'check' : 'move'); }
    if (row.status !== prevStatus && row.status !== 'playing') { sfx('done'); setPlayers(); A.paint(false); }
    setup(); top(); clocks();
    if (row.status === 'finished' && myColor) refreshMe();
  }
  const setup = () => A.board.setMode(row.status === 'playing' && myColor ? 'move' : 'none', {
    canMove: s => row.status === 'playing' && !busy && A.viewPly == null && g.turn === myColor && A.board.map[s] && A.board.map[s][0] === myColor,
    legalFrom: s => g.legalFrom(s), isPromotion: (f, t) => g.isPromotion(f, t), restore: () => A.paint(false),
    onMove: async ({ from, to, promo }) => {
      const ply = g.hist.length, m = g.play(from + to + (promo || '')); if (!m) return A.paint(false);
      A.paint(); sfx(m.promo ? 'promote' : m.captured ? 'capture' : m.castle ? 'castle' : m.check ? 'check' : 'move');
      busy = true;
      try {
        let nr = await online.sendMove(id, m.uci, ply);
        const ov = g.over();
        if (ov && nr.status === 'playing') nr = await online.finishGame(id, ov.result === '½-½' ? '1/2-1/2' : ov.result, ov.reason);
        update(nr);
      } catch (e) { toast(esc(e.message)); update(await online.getGame(id)); }
      busy = false;
    }
  });
  async function refreshMe() { try { const p = await online.getProfile(uid); if (p) { /* keep the cached profile fresh for the rating chips */ Object.assign(online.myProfile() || {}, p); } } catch (e) { } }
  setup(); top(); A.paint(false); clocks();
  const stop = online.watchGame(id, update);
  const tick = setInterval(clocks, 200);
  cleanupView = () => { stop(); clearInterval(tick); A.destroy(); };
}
function waitingRoom(v, row, uid) {
  const mine = row.created_by === uid, creator = row.w || row.b;
  const link = location.origin + location.pathname + '#online/' + row.id;
  v.innerHTML = `<div class="page narrow"><section class="card center wait">
    ${avatarImg(creator && creator.avatar, creator && creator.username, 'av xl')}
    <h2>${mine ? 'Esperando rival…' : `${esc(creator ? creator.username : 'Alguien')} te reta`}</h2>
    <p class="muted">${timeLabel(row.time_ms, row.inc_ms)} · ${row.white ? (mine ? 'juegas con blancas' : 'juegas con negras') : (mine ? 'juegas con negras' : 'juegas con blancas')}</p>
    ${mine ? `<div class="linkbox"><input readonly value="${esc(link)}"><button class="btn ghost" id="w-copy">${icon('copy')} Copiar</button></div><p class="muted small">Manda este enlace a un amigo o espera a que alguien acepte el reto desde la lista.</p><button class="btn link" id="w-cancel">Cancelar reto</button>`
      : `<button class="btn primary big" id="w-join">Aceptar el reto</button>`}
  </section></div>`;
  const c = $('#w-copy'); if (c) c.onclick = () => copyLink(link);
  const x = $('#w-cancel'); if (x) x.onclick = () => online.abortGame(row.id).then(() => { location.hash = '#online'; }).catch(e => toast(esc(e.message)));
  const j = $('#w-join'); if (j) j.onclick = () => online.joinGame(row.id).then(() => route()).catch(e => toast(esc(e.message)));
  const stop = online.watchGame(row.id, nr => { if (nr.status !== 'waiting') { stop(); sfx('start'); route(); } });
  cleanupView = () => stop();
}
function copyLink(t) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(`${icon('check')} Enlace copiado`)).catch(() => prompt('Copia el enlace:', t)); }

// ---------------- puzzles ----------------
const THEMES = [['', 'Todos'], ['mateIn1', 'Mate en 1'], ['mateIn2', 'Mate en 2'], ['mateIn3', 'Mate en 3'], ['fork', 'Ataque doble'], ['hanging', 'Pieza colgada'], ['check', 'Jaque'], ['advantage', 'Ganar material']];
function dailyPuzzle() { const t = today(); let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const pool = PUZZLES.filter(p => p.rating >= 900 && p.rating <= 1500); return pool[h % pool.length] || PUZZLES[0]; }
let pzTheme = '';
function viewPuzzles(v, arg) {
  const daily = arg === 'diario';
  const A = new Arena(v, { title: daily ? 'Puzzle del día' : 'Puzzles', ic: 'puzzle', noPlayers: true, hideOpen: true });
  $('.pn-nav', A.root).classList.add('hidden'); A.openEl.classList.add('hidden');
  A.ml.classList.add('pz-body');
  const board = A.board;
  let P = null, g = null, step = 0, failed = false, finished = false, hinted = false;
  const render = (msg, cls = '') => {
    A.top.innerHTML = `<div class="pz-head"><div class="rating-big"><span>Tu rating</span><b>${Math.round(S.prating)}</b><i id="pz-delta"></i></div><div class="pz-streak">${S.pstreak > 1 ? `${icon('flame')} ${S.pstreak} seguidos` : ''}</div></div>
      <div class="pz-msg ${cls}"><div class="turn-line"><i class="${P.fen.split(' ')[1]}"></i>Juegan las ${P.fen.split(' ')[1] === 'w' ? 'blancas' : 'negras'}</div><p>${msg}</p></div>`;
  };
  const meta = () => {
    A.ml.innerHTML = `<div class="pz-meta"><span>${icon('chart')} Dificultad <b>${P.rating}</b></span><span>${P.mate ? `Mate en ${P.mate}` : 'Gana material'}</span></div>
      ${daily ? '' : `<label class="field"><span>Tema</span><select id="pz-theme">${THEMES.map(([k, n]) => `<option value="${k}" ${k === pzTheme ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`}
      <p class="muted small">Resueltos: ${S.psolved.length} de ${PUZZLES.length}</p>`;
    const sel = $('#pz-theme', A.ml); if (sel) sel.onchange = () => { pzTheme = sel.value; load(choose()); };
  };
  const acts = () => {
    A.act.innerHTML = finished ? `<button class="btn primary wide big" id="pz-next">${daily ? 'Más puzzles' : 'Siguiente puzzle'}</button>`
      : `<div class="row3"><button class="btn ghost" id="pz-hint">${icon('bulb')} Pista</button><button class="btn ghost" id="pz-sol">Solución</button></div>`;
    const n = $('#pz-next', A.act); if (n) n.onclick = () => { sfx('tap'); if (daily) location.hash = '#puzzles'; else load(choose()); };
    const h = $('#pz-hint', A.act); if (h) h.onclick = () => { if (finished) return; hinted = true; const u = P.line[step]; board.setMarks({ ...board.marks, [u.slice(0, 2)]: 'hint' }); render('Mueve la pieza marcada.'); };
    const s = $('#pz-sol', A.act); if (s) s.onclick = solution;
  };
  const paint = last => { board.setPosition(g.map()); const mk = {}; if (last) { mk[last.from] = 'last'; mk[last.to] = 'last'; } if (g.inCheck()) mk[g.kingSq()] = ((mk[g.kingSq()] || '') + ' check').trim(); board.setMarks(mk); };
  const choose = () => {
    const pool0 = PUZZLES.filter(p => !pzTheme || p.themes.includes(pzTheme));
    const unsolved = pool0.filter(p => !S.psolved.includes(p.id)); const pool = (unsolved.length ? unsolved : pool0).slice();
    pool.sort((a, b) => Math.abs(a.rating - S.prating) - Math.abs(b.rating - S.prating));
    return pool[(Math.random() * Math.min(6, pool.length)) | 0];
  };
  function load(p) {
    P = p; g = new Game(p.fen); step = 0; failed = false; finished = false; hinted = false;
    const side = g.turn;
    board.setOrientation(side); board.setFen(p.fen, false); board.setArrows([]); paint(null);
    render('Encuentra la mejor jugada.'); meta(); acts();
    board.setMode('move', {
      canMove: s => !finished && board.map[s] && board.map[s][0] === side && g.turn === side,
      legalFrom: s => g.legalFrom(s), isPromotion: (f, t) => g.isPromotion(f, t), restore: () => paint(g.hist[g.hist.length - 1]),
      onMove: ({ from, to, promo }) => {
        const r = g.play(from + to + (promo || '')); if (!r) return;
        paint(r); sfx(r.promo ? 'promote' : r.captured ? 'capture' : r.check ? 'check' : 'move');
        const want = P.line[step];
        const ok = r.uci.slice(0, 4) === want.slice(0, 4) || (step === P.line.length - 1 && P.mate && r.mate);
        if (!ok) {
          board.shake(); sfx('wrong');
          setTimeout(() => { g.undo(); paint(g.hist[g.hist.length - 1]); }, 600);
          if (!failed) { failed = true; rate(false); }
          render(pick(['No es esa. Inténtalo otra vez.', 'Casi. Mira qué piezas están sin defender.', 'Revisa jaques, capturas y amenazas.']), 'bad');
          return;
        }
        step++;
        if (step >= P.line.length) return solved();
        render('¡Bien! Sigue…', 'ok');
        setTimeout(() => { const rr = g.play(P.line[step]); step++; if (rr) { paint(rr); sfx(rr.captured ? 'capture' : rr.check ? 'check' : 'move'); } }, 450);
      }
    });
  }
  function rate(win) {
    const exp = 1 / (1 + Math.pow(10, (P.rating - S.prating) / 400)), d = Math.round(24 * ((win ? 1 : 0) - exp));
    S.prating = Math.max(100, S.prating + d); save();
    setTimeout(() => { const de = $('#pz-delta'); if (de) { de.textContent = (d >= 0 ? '+' : '') + d; de.className = d >= 0 ? 'up' : 'down'; } }, 0);
  }
  function solved() {
    finished = true; board.setMode('none');
    if (!failed && !hinted) { rate(true); S.pstreak++; } else S.pstreak = 0;
    if (!S.psolved.includes(P.id)) { S.psolved.push(P.id); addXP(failed ? 2 : 5); }
    save(); sfx('right'); badges();
    render(failed ? 'Resuelto. ¡El siguiente a la primera!' : pick(['¡Genial!', '¡Muy bien!', '¡Excelente!', '¡Perfecto!']), 'ok'); acts();
  }
  async function solution() {
    if (finished) return; if (!failed) { failed = true; rate(false); } finished = true; board.setMode('none'); S.pstreak = 0; acts();
    while (step < P.line.length) { const r = g.play(P.line[step]); step++; if (r) { paint(r); board.setArrows([{ from: r.from, to: r.to, color: 'g' }]); sfx('move'); } await sleep(700); }
    render('Así se resolvía. Fíjate en el patrón para la próxima.'); save();
  }
  load(daily ? dailyPuzzle() : choose());
  cleanupView = () => A.destroy();
}

// ---------------- learn ----------------
const LEVELS_ORDER = ['Principiante', 'Intermedio', 'Avanzado'];
function unitProgress(u) { const n = u.lessons.filter(l => S.done[l.id]).length; return { n, t: u.lessons.length }; }
function viewLearn(v, arg) {
  if (arg) { const u = UNITS.find(x => x.id === arg); if (u) return viewUnit(v, u); }
  const doneN = LESSONS.filter(l => S.done[l.id]).length, nl = nextLesson();
  v.innerHTML = `<div class="page"><header class="page-h row-h"><div><h1>Lecciones</h1><p class="muted">${UNITS.length} cursos · ${LESSONS.length} lecciones con ejercicios en el tablero.</p></div>
      ${nl ? `<button class="btn primary big" id="cont">${icon('play')}<span><b>Continuar</b><small>${esc(nl.title)}</small></span></button>` : ''}</header>
    <div class="pbar big"><i style="width:${doneN / LESSONS.length * 100}%"></i><span>${doneN} / ${LESSONS.length} lecciones</span></div>
    ${LEVELS_ORDER.map(lv => { const us = UNITS.filter(u => (u.level || 'Principiante') === lv); if (!us.length) return ''; return `<h2 class="sec">${lv}</h2><div class="ucards">${us.map(u => { const p = unitProgress(u); return `<a class="card ucard" href="#aprender/${u.id}" style="--uc:${u.color}"><div class="uc-ic">${icon(u.icon || 'book')}</div><div class="uc-b"><h3>${esc(u.title)}</h3><p class="muted">${esc(u.desc)}</p><div class="pbar sm"><i style="width:${p.n / p.t * 100}%"></i></div><small class="muted">${p.n === p.t ? '✓ Completado' : `${p.n} de ${p.t} lecciones`}</small></div></a>`; }).join('')}</div>`; }).join('')}
    <p class="muted center small">¿Buscas aperturas? Están en su propia sección: <a href="#aperturas">Aperturas</a>.</p></div>`;
  const c = $('#cont'); if (c) c.onclick = () => startLesson(nl);
}
function viewUnit(v, u) {
  const p = unitProgress(u), ui = UNITS.indexOf(u);
  v.innerHTML = `<div class="page narrow"><a class="back" href="#aprender">${icon('back')} Lecciones</a>
    <header class="unit-hero" style="--uc:${u.color}"><div class="uc-ic big">${icon(u.icon || 'book')}</div><div><small>${esc(u.level || 'Principiante')} · Curso ${ui + 1}</small><h1>${esc(u.title)}</h1><p>${esc(u.desc)}</p><div class="pbar sm"><i style="width:${p.n / p.t * 100}%"></i></div></div></header>
    <div class="card lessons">${u.lessons.map((l, i) => { const d = S.done[l.id]; return `<button class="lrow ${d ? 'done' : ''}" data-l="${l.id}"><span class="ln">${d ? icon('check') : i + 1}</span><span class="lt"><b>${esc(l.title)}</b><small class="muted">${l.review ? 'Repaso · ' : ''}${l.items.length} ejercicios${d && d.best ? ` · mejor precisión ${d.best}%` : ''}</small></span><span class="btn ${d ? 'ghost' : 'primary'} sm">${d ? 'Repasar' : 'Empezar'}</span></button>`; }).join('')}</div>
    <h2 class="sec">Guía rápida</h2><div class="g-list">${u.guide.map((g, i) => `<article class="card g-item ${g.fen ? 'withb' : ''}">${g.fen ? `<div class="g-b" id="gb${i}"></div>` : ''}<div><h3>${g.h}</h3><p>${g.p}</p></div></article>`).join('')}</div></div>`;
  $$('.lrow', v).forEach(b => b.onclick = () => startLesson(LESSONS.find(l => l.id === b.dataset.l)));
  u.guide.forEach((g, i) => { if (!g.fen) return; const b = new Board($('#gb' + i), { coords: false }); b.setFen(g.fen, false); if (g.marks) b.setMarks(g.marks); if (g.arrows) b.setArrows(g.arrows.map(([f, t, c]) => ({ from: f, to: t, color: c || 'g' }))); });
}
function startLesson(L, extra = {}) {
  if (!L) return;
  const replay = !!(S.done[L.id] && !S.done[L.id].skipped) && !L.prebuilt;
  sfx('start');
  const ov = $('#overlay'); ov.innerHTML = '<div class="ls-root"></div>'; document.body.classList.add('in-lesson');
  const exit = () => { ov.innerHTML = ''; document.body.classList.remove('in-lesson'); route(); };
  runLesson($('.ls-root'), L, {
    practice: true, replay, infinite: true, name: S.name,
    hearts: () => 5, loseHeart: () => { },
    puzzle: spec => lessonPuzzle(spec),
    onClose: () => exit(),
    onDone: r => {
      if (extra.onDone) extra.onDone(r);
      else S.done[L.id] = { best: Math.max((S.done[L.id] && S.done[L.id].best) || 0, r.acc), at: today() };
      addXP(replay ? 5 : r.xp); save(); exit();
    }
  });
}
const usedInLesson = new Set();
function lessonPuzzle(spec) {
  let pool = PUZZLES.filter(p => (spec.theme === 'any' || p.themes.includes(spec.theme)) && p.rating <= (spec.max || 3000) && !usedInLesson.has(p.id));
  if (!pool.length) pool = PUZZLES.filter(p => (spec.theme === 'any' || p.themes.includes(spec.theme)) && !usedInLesson.has(p.id));
  if (!pool.length) pool = PUZZLES;
  const p = pool[(Math.random() * pool.length) | 0]; usedInLesson.add(p.id); if (usedInLesson.size > 120) usedInLesson.clear();
  const side = p.fen.split(' ')[1] === 'w' ? 'blancas' : 'negras';
  const q = p.mate ? `Mate en ${p.mate}` : p.themes.includes('fork') ? 'Encuentra el ataque doble' : p.themes.includes('hanging') ? 'Gana material' : 'Encuentra la mejor jugada';
  return { t: 'move', puzzle: true, q, fen: p.fen, line: p.line, mate: p.mate, themes: p.themes, goal: p.mate ? 'mate' : null, explain: p.mate ? '' : `Las ${side} ganan material.` };
}

// ---------------- openings ----------------
const lineUci = l => { try { return sanLine(split(l.moves)); } catch (e) { console.warn(e.message); return []; } };
function openingStats(o) { const st = S.openings[o.id] || {}; const lines = st.lines || {}; return { mastered: o.lines.filter((l, i) => (lines[i] || 0) >= 2).length, total: o.lines.length, played: st.played || 0, traps: st.traps || 0 }; }
function viewOpenings(v, arg) {
  if (arg) { const o = OPENINGS.find(x => x.id === arg); if (o) return viewOpening(v, o); }
  let side = sessionStorage.getItem('tm.oside') || 'w';
  const draw = () => {
    v.innerHTML = `<div class="page"><header class="page-h"><h1>Aperturas</h1><p class="muted">Aprende la línea, entrénala jugada a jugada, resuelve sus trampas y juega partidas enteras empezando desde ella.</p></header>
      <div class="seg tabs" id="oside"><button data-s="w" class="${side === 'w' ? 'on' : ''}">${pieceSVG('wK')}<span>Con blancas</span></button><button data-s="b" class="${side === 'b' ? 'on' : ''}">${pieceSVG('bK')}<span>Con negras</span></button></div>
      <div class="ocards">${OPENINGS.filter(o => o.side === side).map(o => { const s = openingStats(o); return `<a class="card ocard" href="#aperturas/${o.id}"><div class="mini" data-o="${o.id}"></div><div class="oc-b"><h3>${esc(o.name)}</h3><p class="muted small">${esc(o.level)} · ${o.eco}</p><div class="pbar sm"><i style="width:${s.mastered / s.total * 100}%"></i></div><small class="muted">${s.mastered}/${s.total} líneas dominadas${s.played ? ` · ${s.played} partidas` : ''}</small></div></a>`; }).join('')}</div></div>`;
    $$('#oside button', v).forEach(b => b.onclick = () => { side = b.dataset.s; try { sessionStorage.setItem('tm.oside', side); } catch (e) { } draw(); });
    $$('.mini[data-o]', v).forEach(el => { const o = OPENINGS.find(x => x.id === el.dataset.o); const g = new Game(); lineUci(o.lines[0]).forEach(u => g.play(u)); const b = new Board(el, { coords: false, orientation: o.side }); b.setFen(g.fen(), false); });
  };
  draw();
}
function viewOpening(v, o) {
  let tab = 'learn', li = 0;
  const lines = o.lines.map(lineUci);
  const A = new Arena(v, { title: o.name, ic: 'book', orientation: o.side, noPlayers: true, hideOpen: true });
  A.openEl.classList.add('hidden');
  const st = () => (S.openings[o.id] = S.openings[o.id] || { lines: {} });
  const tabs = () => `<div class="seg tabs sm">${[['learn', 'Aprender'], ['drill', 'Entrenar'], ['traps', 'Trampas'], ['play', 'Jugar']].map(([k, n]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  const lineChips = (withRandom) => `<div class="chips sm">${o.lines.map((l, i) => `<button data-li="${i}" class="${li === i ? 'on' : ''}">${esc(l.name)}${(st().lines[i] || 0) >= 2 ? ' ✓' : ''}</button>`).join('')}${withRandom ? `<button data-li="r">${icon('shuffle')} Al azar</button>` : ''}</div>`;
  let timer = null, drill = null;
  const stopAll = () => { clearTimeout(timer); timer = null; drill = null; A.board.setArrows([]); };
  const header = () => `<a class="back sm" href="#aperturas">${icon('back')} Aperturas</a><p class="o-desc">${esc(o.desc)}</p>${tabs()}`;
  const bindTop = () => { $$('[data-t]', A.top).forEach(b => b.onclick = () => { tab = b.dataset.t; show(); }); };
  function show() {
    stopAll(); A.board.setOrientation(o.side); A.keepArrows = false;
    ({ learn: showLearn, drill: showDrill, traps: showTraps, play: showPlay })[tab]();
  }
  // 1) learn: step through the line with notes
  function showLearn() {
    const g = new Game(); lines[li].forEach(u => g.play(u)); A.setGame(g); A.viewPly = 0;
    $('.pn-nav', A.root).classList.remove('hidden');
    A.top.innerHTML = `${header()}${lineChips(false)}<div class="note" id="note"></div>`;
    bindTop(); $$('[data-li]', A.top).forEach(b => b.onclick = () => { li = +b.dataset.li; show(); });
    A.o.onPaint = ply => { const n = $('#note', A.top); if (!n) return; const note = o.lines[li].notes[ply]; n.innerHTML = ply === 0 ? `<b>Ideas clave</b><ul>${o.ideas.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : note ? `<b>${ply % 2 ? Math.ceil(ply / 2) + '.' : Math.ceil(ply / 2) + '...'} ${esc(sanToEs(g.hist[ply - 1].san))}</b> ${esc(note)}` : `<b>${ply % 2 ? Math.ceil(ply / 2) + '.' : Math.ceil(ply / 2) + '...'} ${esc(sanToEs(g.hist[ply - 1].san))}</b>`; };
    A.act.innerHTML = `<div class="row2"><button class="btn ghost" id="o-auto">${icon('play')} Reproducir</button><button class="btn primary" id="o-todrill">Entrenar esta línea</button></div>`;
    $('#o-auto', A.act).onclick = () => { if (timer) { clearTimeout(timer); timer = null; $('#o-auto', A.act).innerHTML = `${icon('play')} Reproducir`; return; } $('#o-auto', A.act).innerHTML = `${icon('pause')} Pausa`; if (A.ply() >= g.hist.length) { A.viewPly = 0; A.paint(false); } const stepF = () => { if (A.ply() >= g.hist.length) { timer = null; const b = $('#o-auto', A.act); if (b) b.innerHTML = `${icon('play')} Reproducir`; return; } A.nav('fwd'); timer = setTimeout(stepF, 1300); }; timer = setTimeout(stepF, 500); };
    $('#o-todrill', A.act).onclick = () => { tab = 'drill'; show(); };
    A.board.setMode('none'); A.paint(false);
  }
  // 2) drill: play your side of the line from memory
  function showDrill(randomLine) {
    if (randomLine) li = (Math.random() * o.lines.length) | 0;
    const line = lines[li], me = o.side, g = new Game(); A.setGame(g);
    drill = { k: 0, errors: 0, wrongHere: 0 };
    $('.pn-nav', A.root).classList.add('hidden');
    const msg = (t, cls = '') => { const n = $('#note', A.top); if (n) { n.className = 'note ' + cls; n.innerHTML = t; } };
    A.top.innerHTML = `${header()}${lineChips(true)}<div class="note" id="note"></div>`;
    bindTop(); $$('[data-li]', A.top).forEach(b => b.onclick = () => { if (b.dataset.li === 'r') showDrill(true); else { li = +b.dataset.li; showDrill(); } });
    A.o.onPaint = null;
    A.act.innerHTML = `<div class="row2"><button class="btn ghost" id="d-hint">${icon('bulb')} Pista</button><button class="btn ghost" id="d-restart">${icon('redo')} Reiniciar</button></div>`;
    $('#d-restart', A.act).onclick = () => showDrill();
    $('#d-hint', A.act).onclick = () => { if (!drill || drill.k >= line.length) return; drill.errors++; const u = line[drill.k]; A.keepArrows = true; A.board.setArrows([{ from: u.slice(0, 2), to: u.slice(2, 4), color: 'b' }]); };
    const autoplay = () => {
      if (!drill) return;
      while (drill.k < line.length && g.turn !== me) {
        const d = drill; timer = setTimeout(() => { if (drill !== d) return; const r = g.play(line[d.k++]); A.paint(); sfx(r.captured ? 'capture' : 'move'); if (d.k >= line.length) done(); else msg(`Tu turno: ${me === 'w' ? 'blancas' : 'negras'}. Jugada ${Math.ceil((d.k + 1) / 2)}.`); }, 450);
        return;
      }
      if (drill.k >= line.length) done();
    };
    const done = () => {
      const s = st(); const clean = drill.errors === 0;
      s.lines[li] = (s.lines[li] || 0) + (clean ? 1 : 0); if (!clean) s.lines[li] = Math.min(s.lines[li], 1);
      addXP(clean ? 5 : 2); save(); badges(); sfx(clean ? 'done' : 'right');
      const n = s.lines[li];
      msg(clean ? `<b>¡Línea completada sin errores!</b> ${n >= 2 ? 'Línea dominada ✓' : 'Repítela otra vez sin fallos para dominarla.'}` : `<b>Línea completada</b> con ${drill.errors} ${drill.errors === 1 ? 'error' : 'errores'}. Repítela sin fallos para dominarla.`, 'ok');
      A.act.innerHTML = `<div class="row2"><button class="btn primary" id="d-again">${icon('redo')} Otra vez</button><button class="btn ghost" id="d-play">${icon('robot')} Jugar desde aquí</button></div>`;
      $('#d-again', A.act).onclick = () => showDrill(); $('#d-play', A.act).onclick = () => { tab = 'play'; show(); };
      drill = null; A.board.setMode('none'); A.top.querySelectorAll('[data-li]').forEach(b => { const i = +b.dataset.li; if (!isNaN(i)) b.textContent = o.lines[i].name + ((st().lines[i] || 0) >= 2 ? ' ✓' : ''); });
    };
    A.board.setMode('move', {
      canMove: s => drill && g.turn === me && A.board.map[s] && A.board.map[s][0] === me && drill.k < line.length,
      legalFrom: s => g.legalFrom(s), isPromotion: (f, t) => g.isPromotion(f, t), restore: () => A.paint(false),
      onMove: ({ from, to, promo }) => {
        const want = line[drill.k];
        if ((from + to) !== want.slice(0, 4)) {
          const tmp = new Game(g.fen()); const r = tmp.play(from + to + (promo || ''));
          A.board.shake(); sfx('wrong'); drill.errors++; drill.wrongHere++;
          A.paint(false);
          if (drill.wrongHere >= 2) { A.keepArrows = true; A.board.setArrows([{ from: want.slice(0, 2), to: want.slice(2, 4), color: 'g' }]); msg(`${r ? `${esc(sanToEs(r.san))} no es la jugada de la línea.` : ''} La jugada es la de la flecha.`, 'bad'); }
          else msg(`${r ? `${esc(sanToEs(r.san))} se puede jugar, pero` : 'Esa jugada'} no es la de la línea. Inténtalo otra vez.`, 'bad');
          return;
        }
        const r = g.play(want); drill.k++; drill.wrongHere = 0; A.keepArrows = false; A.board.setArrows([]);
        A.paint(); sfx(r.captured ? 'capture' : r.castle ? 'castle' : 'move');
        const note = o.lines[li].notes[drill.k]; msg(note ? `${icon('check')} ${esc(note)}` : `${icon('check')} ¡Bien!`, 'ok');
        autoplay();
      }
    });
    A.paint(false);
    msg(`Juega la línea <b>${esc(o.lines[li].name)}</b> con ${me === 'w' ? 'blancas' : 'negras'}. ${me === 'b' ? 'Las blancas empiezan.' : 'Empiezas tú.'}`);
    autoplay();
  }
  // 3) traps as a lesson
  function showTraps() {
    const g = new Game(); lines[li].forEach(u => g.play(u)); A.setGame(g); A.viewPly = null; A.board.setMode('none');
    $('.pn-nav', A.root).classList.add('hidden'); A.o.onPaint = null;
    const n = st().traps || 0;
    A.top.innerHTML = `${header()}${o.traps.length ? `<p>${o.traps.length} ${o.traps.length === 1 ? 'ejercicio' : 'ejercicios'} con las trampas y los golpes típicos de esta apertura.</p><ul class="trap-list">${o.traps.map(t => `<li>${icon('target')} ${esc(t.title)}</li>`).join('')}</ul>${n ? `<p class="muted small">Completado ${n} ${n === 1 ? 'vez' : 'veces'}.</p>` : ''}` : '<p class="muted">Esta apertura es más posicional: no tiene trampas rápidas. Entrena la línea y juega partidas desde ella.</p>'}`;
    bindTop();
    A.act.innerHTML = o.traps.length ? `<button class="btn primary wide big" id="t-go">${icon('play')} Empezar ejercicios</button>` : `<button class="btn primary wide" id="t-play">Jugar desde la apertura</button>`;
    const go = $('#t-go', A.act); if (go) go.onclick = () => startLesson(trapLesson(o), { onDone: () => { st().traps = (st().traps || 0) + 1; save(); } });
    const pl = $('#t-play', A.act); if (pl) pl.onclick = () => { tab = 'play'; show(); };
    A.paint(false);
  }
  // 4) play a full game from the end of the line
  function showPlay() {
    const g = new Game(); lines[li].forEach(u => g.play(u)); A.setGame(g); A.viewPly = null; A.board.setMode('none');
    $('.pn-nav', A.root).classList.remove('hidden'); A.o.onPaint = null;
    let bot = Math.min(S.lastBot ?? 1, 5);
    const s = openingStats(o);
    A.top.innerHTML = `${header()}${lineChips(false)}<p>Empieza una partida contra el ordenador en esta posición, con ${o.side === 'w' ? 'blancas' : 'negras'}. Así practicas los planes de la apertura de verdad.</p>${s.played ? `<p class="muted small">Has jugado ${s.played} ${s.played === 1 ? 'partida' : 'partidas'} con esta apertura.</p>` : ''}<div class="bot-list compact">${BOTS.map((b, i) => `<button class="bot-row ${i === bot ? 'on' : ''}" data-i="${i}">${avatarImg(b.img, b.name, 'av sm')}<span><b>${b.name}</b><small>${b.elo}</small></span></button>`).join('')}</div>`;
    bindTop();
    $$('[data-li]', A.top).forEach(b => b.onclick = () => { li = +b.dataset.li; show(); });
    $$('.bot-row', A.top).forEach(b => b.onclick = () => { bot = +b.dataset.i; $$('.bot-row', A.top).forEach(x => x.classList.toggle('on', x === b)); });
    A.act.innerHTML = `<button class="btn primary wide big" id="p-go">${icon('swords')} Jugar desde aquí</button>`;
    $('#p-go', A.act).onclick = () => { newBotGame(bot, o.side, lines[li], `${o.name} (${o.lines[li].name})`); G.openId = o.id; A.destroy(); location.hash = '#bots'; };
    A.paint(false);
  }
  show();
  cleanupView = () => { stopAll(); A.destroy(); };
}
function trapLesson(o) {
  const items = [];
  for (const t of o.traps) {
    const g = new Game(); sanLine(split(t.moves)).forEach(u => g.play(u));
    const fen = g.fen(), sans = g.hist.map((h, i) => (i % 2 ? '' : (i / 2 + 1) + '.') + sanToEs(h.san)).join(' ');
    items.push({ t: 'learn', title: t.title, text: `Posición tras ${sans}.`, fen, side: g.turn });
    const it = { t: 'move', q: t.q, fen, explain: t.explain, noMirror: true, side: g.turn };
    if (t.sol) { const l = sanLine(split(t.sol), fen); if (t.goal === 'mate' && l.length === 1) it.goal = 'mate'; else if (l.length === 1) it.accept = l; else { it.line = l; if (t.goal) it.goal = t.goal; } }
    if (t.accept) it.accept = t.accept.map(a => new Game(fen).sanToUci(a)).filter(Boolean);
    items.push(it);
  }
  return { id: 'trap-' + o.id, title: 'Trampas: ' + o.name, prebuilt: true, review: true, items };
}

// ---------------- profile ----------------
function viewProfile(v, arg) {
  if (arg && online.configured()) return publicProfile(v, arg);
  const p = online.myProfile(), doneN = LESSONS.filter(l => S.done[l.id]).length, wins = S.games.filter(x => x.res === 1).length;
  const mastered = OPENINGS.filter(o => openingMastered(o.id)).length;
  v.innerHTML = `<div class="page profile">
    <header class="pf-head"><div class="pf-banner" style="background-image:url('${esc(imgUrl(S.banner, 1200, 320))}')"></div>
      <div class="pf-row">${avatarImg(S.avatar, displayName(), 'av pf-av', 256)}<div class="pf-id"><h1>${esc(displayName())} ${S.country ? `<span class="flag">${flag(S.country)}</span>` : ''}</h1>
        <p class="muted">${p ? 'Cuenta online' : 'Perfil local'} · en Torremar desde ${S.created.split('-').reverse().join('/')}</p>${S.bio ? `<p class="bio">${esc(S.bio)}</p>` : ''}</div>
        <button class="btn ghost" id="pf-edit">${icon('edit')} Editar perfil</button></div></header>
    ${!p && online.configured() ? `<section class="card notice">${icon('globe')}<div><b>Crea una cuenta</b> para jugar online y guardar tu progreso en la nube.</div><a class="btn primary sm" href="#cuenta">Crear cuenta</a></section>` : ''}
    <h2 class="sec">Estadísticas</h2>
    <div class="pf-stats">
      ${p ? `<div class="card st">${icon('globe')}<b>${p.rating}</b><span>Rating online · ${p.wins}V ${p.losses}D ${p.draws}T</span></div>` : ''}
      <div class="card st">${icon('robot')}<b>${Math.round(S.elo)}</b><span>Contra bots · ${wins} victorias</span></div>
      <div class="card st">${icon('puzzle')}<b>${Math.round(S.prating)}</b><span>Puzzles · ${S.psolved.length} resueltos</span></div>
      <div class="card st">${icon('cap')}<b>${doneN}/${LESSONS.length}</b><span>Lecciones</span></div>
      <div class="card st">${icon('book')}<b>${mastered}/${OPENINGS.length}</b><span>Aperturas dominadas</span></div>
      <div class="card st">${icon('flame')}<b>${streakAlive()}</b><span>Días de racha · mejor ${S.best}</span></div></div>
    <h2 class="sec">Actividad</h2><div class="card"><div class="heat">${heat()}</div></div>
    ${p ? `<h2 class="sec">Partidas online</h2><div class="card list" id="pf-games"><p class="muted small">Cargando…</p></div>` : ''}
    <h2 class="sec">Logros</h2><div class="badges">${BADGES.map(b => `<div class="card bdg ${S.badges.includes(b.id) ? 'got' : ''}">${icon('trophy')}<b>${b.name}</b><small>${b.desc}</small></div>`).join('')}</div></div>`;
  $('#pf-edit').onclick = editProfile;
  if (p) onlineGamesList($('#pf-games'), p.id);
}
function heat() {
  const weeks = 20, end = new Date(); const cells = [];
  for (let i = weeks * 7 - 1; i >= 0; i--) { const d = new Date(end); d.setDate(d.getDate() - i); const k = dstr(d); const x = S.days[k] || 0; cells.push(`<i class="l${x === 0 ? 0 : x < 10 ? 1 : x < 25 ? 2 : x < 50 ? 3 : 4}" title="${k}: ${x} XP"></i>`); }
  return cells.join('');
}
async function onlineGamesList(el, uid) {
  try {
    const gs = await online.myGames(uid, 12);
    el.innerHTML = gs.length ? gs.map(gm => { const c = gm.white === uid ? 'w' : 'b'; const opp = c === 'w' ? gm.b : gm.w; const res = gm.status === 'playing' ? '<span class="res p">En juego</span>' : gm.result === '1/2-1/2' ? '<span class="res d">Tablas</span>' : (gm.result === '1-0') === (c === 'w') ? '<span class="res w">Victoria</span>' : '<span class="res l">Derrota</span>'; return `<a class="li" href="#online/${gm.id}">${res}${avatarImg(opp && opp.avatar, opp && opp.username, 'av sm')}<span>${esc(opp ? opp.username : '?')} <span class="muted">(${opp ? opp.rating : ''})</span></span><span class="muted">${timeLabel(gm.time_ms, gm.inc_ms)} · ${Math.ceil(gm.ply / 2)} jugadas</span></a>`; }).join('') : '<p class="muted small">Sin partidas online todavía.</p>';
  } catch (e) { el.innerHTML = `<p class="muted small">${esc(e.message)}</p>`; }
}
async function publicProfile(v, id) {
  v.innerHTML = '<div class="page"><p class="muted">Cargando perfil…</p></div>';
  await online.init();
  let p = null; try { p = await online.getProfile(id); } catch (e) { }
  if (!p) { v.innerHTML = '<div class="page narrow"><section class="card"><h3>Perfil no encontrado</h3></section></div>'; return; }
  const d = p.data || {};
  v.innerHTML = `<div class="page profile">
    <header class="pf-head"><div class="pf-banner" style="background-image:url('${esc(imgUrl(p.banner || 'p:1015', 1200, 320))}')"></div>
      <div class="pf-row">${avatarImg(p.avatar, p.username, 'av pf-av', 256)}<div class="pf-id"><h1>${esc(p.username)} ${flag(p.country)}</h1><p class="muted">En Torremar desde ${new Date(p.created_at).toLocaleDateString('es')}</p>${p.bio ? `<p class="bio">${esc(p.bio)}</p>` : ''}</div></div></header>
    <h2 class="sec">Estadísticas</h2><div class="pf-stats">
      <div class="card st">${icon('globe')}<b>${p.rating}</b><span>Rating online · ${p.wins}V ${p.losses}D ${p.draws}T</span></div>
      <div class="card st">${icon('puzzle')}<b>${Math.round(d.prating || 800)}</b><span>Puzzles · ${(d.psolved || []).length} resueltos</span></div>
      <div class="card st">${icon('cap')}<b>${Object.keys(d.done || {}).length}</b><span>Lecciones completadas</span></div></div>
    <h2 class="sec">Partidas online</h2><div class="card list" id="pf-games"><p class="muted small">Cargando…</p></div></div>`;
  onlineGamesList($('#pf-games'), p.id);
}
function editProfile() {
  let av = S.avatar, bn = S.banner, gal = 'animals';
  const m = modal(`<header class="m-h"><h2>Editar perfil</h2><button class="icon-btn" data-close>${icon('x')}</button></header>
    <div class="ep">
      <div class="ep-prev"><div class="pf-banner sm" id="ep-bn"></div><div id="ep-av"></div></div>
      <label class="field"><span>Nombre</span><input id="ep-name" maxlength="20" value="${esc(S.name)}"></label>
      <label class="field"><span>Sobre ti</span><textarea id="ep-bio" maxlength="200" rows="2" placeholder="Por ejemplo: aprendiendo la Siciliana">${esc(S.bio)}</textarea></label>
      <label class="field"><span>País</span><select id="ep-cc">${COUNTRIES.map(([c, n]) => `<option value="${c}" ${S.country === c ? 'selected' : ''}>${flag(c)} ${n}</option>`).join('')}</select></label>
      <div class="field"><span>Foto de perfil</span>
        <div class="seg sm" id="ep-gal"><button data-g="animals" class="on">Animales</button><button data-g="land">Paisajes</button></div>
        <div class="gal" id="ep-grid"></div>
        <div class="row3"><button class="btn ghost sm" id="ep-rand">${icon('shuffle')} Aleatoria</button><label class="btn ghost sm file">${icon('camera')} Subir foto<input type="file" accept="image/*" id="ep-file" hidden></label></div></div>
      <div class="field"><span>Portada</span><div class="gal wide" id="ep-bgrid"></div>
        <div class="row3"><button class="btn ghost sm" id="ep-brand">${icon('shuffle')} Aleatoria</button><label class="btn ghost sm file">${icon('camera')} Subir imagen<input type="file" accept="image/*" id="ep-bfile" hidden></label></div></div>
      <button class="btn primary wide big" id="ep-save">Guardar</button>
      <p class="muted small">Las fotos de la galería son de Lorem Picsum (fotografías libres de Unsplash).</p>
    </div>`, 'wide');
  const el = m.el;
  const prev = () => { $('#ep-av', el).innerHTML = avatarImg(av, $('#ep-name', el).value || 'T', 'av xl', 256); $('#ep-bn', el).style.backgroundImage = `url('${imgUrl(bn, 900, 240)}')`; $$('#ep-grid button', el).forEach(b => b.classList.toggle('on', b.dataset.v === av)); $$('#ep-bgrid button', el).forEach(b => b.classList.toggle('on', b.dataset.v === bn)); };
  const grid = () => { const ids = gal === 'animals' ? ANIMALS : LANDSCAPES; $('#ep-grid', el).innerHTML = ids.map(i => `<button data-v="p:${i}"><img src="${imgUrl('p:' + i, 96)}" alt="" loading="lazy"></button>`).join(''); $$('#ep-grid button', el).forEach(b => b.onclick = () => { av = b.dataset.v; prev(); }); prev(); };
  $('#ep-bgrid', el).innerHTML = LANDSCAPES.map(i => `<button data-v="p:${i}"><img src="${imgUrl('p:' + i, 240, 80)}" alt="" loading="lazy"></button>`).join('');
  $$('#ep-bgrid button', el).forEach(b => b.onclick = () => { bn = b.dataset.v; prev(); });
  $$('#ep-gal button', el).forEach(b => b.onclick = () => { gal = b.dataset.g; $$('#ep-gal button', el).forEach(x => x.classList.toggle('on', x === b)); grid(); });
  $('#ep-rand', el).onclick = () => { av = randomSeed(); prev(); };
  $('#ep-brand', el).onclick = () => { bn = randomSeed(); prev(); };
  $('#ep-file', el).onchange = async e => { const f = e.target.files[0]; if (f) { try { av = await fileToAvatar(f); prev(); } catch (x) { toast('No se pudo leer la imagen'); } } };
  $('#ep-bfile', el).onchange = async e => { const f = e.target.files[0]; if (f) { try { bn = await fileToBanner(f); prev(); } catch (x) { toast('No se pudo leer la imagen'); } } };
  $('#ep-name', el).oninput = prev;
  grid();
  $('#ep-save', el).onclick = async () => {
    const name = $('#ep-name', el).value.trim(); if (!name) { $('#ep-name', el).classList.add('err'); return; }
    S.name = name; S.bio = $('#ep-bio', el).value.trim(); S.country = $('#ep-cc', el).value; S.avatar = av; S.banner = bn; save();
    if (online.me()) {
      try { await online.updateProfile({ username: name, bio: S.bio, country: S.country, avatar: av, banner: bn }); }
      catch (e) { toast(esc(e.message)); return; }
    }
    m.close(); sideFoot(); toast(`${icon('check')} Perfil guardado`); route();
  };
}

// ---------------- account ----------------
function viewAccount(v, arg) {
  if (!online.configured()) {
    v.innerHTML = `<div class="page narrow"><header class="page-h"><h1>Tu cuenta</h1></header><section class="card"><h3>Las cuentas aún no están activadas</h3><p>Torremar está preparado para cuentas y partidas online con <b>Supabase</b> (gratis). Quien publique la web tiene que crear el proyecto y pegar dos claves en <code>js/config.js</code>; los pasos están en <code>docs/ONLINE.md</code>.</p><p class="muted">Mientras tanto, tu perfil y tu progreso se guardan en este navegador.</p><a class="btn primary" href="#perfil">Ver mi perfil</a></section></div>`;
    return;
  }
  const u = online.me();
  if (u) {
    const p = online.myProfile();
    v.innerHTML = `<div class="page narrow"><header class="page-h"><h1>Tu cuenta</h1></header><section class="card center">${avatarImg(S.avatar, displayName(), 'av xl')}<h2>${esc(p ? p.username : displayName())}</h2><p class="muted">${esc(u.email || '')}</p><div class="row2"><a class="btn primary" href="#perfil">Ver perfil</a><button class="btn ghost" id="a-out">${icon('logout')} Cerrar sesión</button></div></section></div>`;
    $('#a-out').onclick = async () => { await online.signOut(); toast('Sesión cerrada'); sideFoot(); location.hash = '#inicio'; };
    return;
  }
  let mode = arg === 'entrar' ? 'in' : 'up';
  const draw = () => {
    v.innerHTML = `<div class="page narrow"><section class="card auth">${LOGO}<h1>${mode === 'up' ? 'Crea tu cuenta' : 'Entra en Torremar'}</h1>
      <div class="seg tabs"><button data-m="up" class="${mode === 'up' ? 'on' : ''}">Registrarse</button><button data-m="in" class="${mode === 'in' ? 'on' : ''}">Entrar</button></div>
      <form id="a-form">${mode === 'up' ? `<label class="field"><span>Nombre de usuario</span><input name="u" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_\\-ÁÉÍÓÚáéíóúÑñ]+" value="${esc(S.name)}" autocomplete="username"></label>` : ''}
        <label class="field"><span>Correo electrónico</span><input name="e" type="email" required autocomplete="email"></label>
        <label class="field"><span>Contraseña</span><input name="p" type="password" required minlength="6" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}"></label>
        <p class="a-err hidden"></p>
        <button class="btn primary wide big" type="submit">${mode === 'up' ? 'Crear cuenta' : 'Entrar'}</button></form>
      ${mode === 'in' ? '<button class="btn link" id="a-forgot">¿Has olvidado la contraseña?</button>' : '<p class="muted small">Tu progreso de este navegador se guardará en tu cuenta.</p>'}</section></div>`;
    $$('[data-m]', v).forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
    const err = t => { const e = $('.a-err', v); e.textContent = t; e.classList.toggle('hidden', !t); };
    $('#a-form').onsubmit = async e => {
      e.preventDefault(); err(''); const f = e.target, btn = f.querySelector('button[type=submit]'); btn.disabled = true;
      try {
        if (mode === 'up') { const r = await online.signUp(f.e.value.trim(), f.p.value, f.u.value.trim()); if (r.needsConfirm) { v.querySelector('.auth').innerHTML = `${LOGO}<h1>Revisa tu correo</h1><p>Te hemos enviado un enlace para confirmar la cuenta. Después, vuelve y entra.</p><a class="btn primary" href="#cuenta/entrar">Entrar</a>`; return; } }
        else await online.signIn(f.e.value.trim(), f.p.value);
        toast(`${icon('check')} ¡Bienvenido!`); location.hash = '#perfil';
      } catch (x) { err(x.message); btn.disabled = false; }
    };
    const fg = $('#a-forgot'); if (fg) fg.onclick = async () => { const em = $('#a-form').e.value.trim(); if (!em) return err('Escribe tu correo arriba.'); try { await online.resetPassword(em); toast('Te hemos enviado un correo'); } catch (x) { err(x.message); } };
  };
  draw();
}
// when signing in: bring the account's progress and profile, or upload this browser's
async function syncOnLogin() {
  const p = online.myProfile(); if (!p) return;
  const d = p.data || {};
  if ((d.xp || 0) > S.xp || (Object.keys(d.done || {}).length > Object.keys(S.done).length)) { for (const k of PROGRESS) if (d[k] != null) S[k] = d[k]; }
  S.name = p.username;
  if (p.avatar) S.avatar = p.avatar; if (p.banner) S.banner = p.banner; if (p.bio) S.bio = p.bio; if (p.country) S.country = p.country;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { }
  const patch = {}; if (!p.avatar) patch.avatar = S.avatar; if (!p.banner) patch.banner = S.banner;
  try { await online.updateProfile({ ...patch, data: progressData() }); } catch (e) { console.warn(e.message); }
}

// ---------------- settings ----------------
function viewSettings(v) {
  const themes = [['green', 'Verde', '#ebecd0', '#739552'], ['brown', 'Madera', '#f0d9b5', '#b58863'], ['blue', 'Mar', '#dee3e6', '#8ca2ad'], ['purple', 'Lavanda', '#e8e4f0', '#9b88c0'], ['gray', 'Gris', '#e0e0e0', '#9a9a9a']];
  v.innerHTML = `<div class="page narrow"><header class="page-h"><h1>Ajustes</h1></header>
    <section class="card"><h3>Tablero</h3><div class="themes">${themes.map(([k, n, l, d]) => `<button data-b="${k}" class="${S.board === k ? 'on' : ''}"><span class="sw" style="background:linear-gradient(135deg,${l} 50%,${d} 50%)"></span>${n}</button>`).join('')}</div>
      <div class="set-prev"><div id="set-b"></div></div>
      <label class="chk"><input type="checkbox" id="s-coords" ${S.coords ? 'checked' : ''}> Mostrar coordenadas</label>
      <label class="chk"><input type="checkbox" id="s-dots" ${S.dots ? 'checked' : ''}> Mostrar jugadas legales</label>
      <label class="chk"><input type="checkbox" id="s-snd" ${isMuted() ? '' : 'checked'}> Sonidos</label></section>
    <section class="card"><h3>Cuenta y datos</h3>${online.me() ? `<p>Has entrado como <b>${esc((online.myProfile() || {}).username || '')}</b>.</p><button class="btn ghost" id="s-out">${icon('logout')} Cerrar sesión</button>` : `<p class="muted">Tu progreso se guarda en este navegador.</p>${online.configured() ? '<a class="btn primary" href="#cuenta">Crear cuenta o entrar</a>' : ''}`}
      <hr><button class="btn link danger-t" id="s-reset">Borrar todo mi progreso de este navegador</button></section></div>`;
  const b = new Board($('#set-b'), {}); b.setFen('r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', false); b.setMarks({ f3: 'last', g5: '' }); b.setDots(['g5', 'e5', 'd4', 'h4']);
  $$('.themes button', v).forEach(x => x.onclick = () => { S.board = x.dataset.b; save(); applyPrefs(); $$('.themes button', v).forEach(y => y.classList.toggle('on', y === x)); });
  $('#s-coords').onchange = e => { S.coords = e.target.checked; save(); applyPrefs(); };
  $('#s-dots').onchange = e => { S.dots = e.target.checked; save(); applyPrefs(); };
  $('#s-snd').onchange = e => { setMuted(!e.target.checked); sideFoot(); };
  const o = $('#s-out'); if (o) o.onclick = async () => { await online.signOut(); sideFoot(); route(); };
  $('#s-reset').onclick = () => {
    const m = modal(`<h3>¿Borrar todo?</h3><p class="muted">Perderás lecciones, puzzles, partidas y aperturas guardadas en este navegador. No se puede deshacer.</p><div class="row2"><button class="btn danger" id="y">Sí, borrar</button><button class="btn ghost" data-close>Cancelar</button></div>`);
    $('#y', m.el).onclick = () => { m.close(); const keep = { name: S.name, avatar: S.avatar, banner: S.banner, bio: S.bio, country: S.country }; S = Object.assign(DEF(), keep); save(); G = null; toast('Progreso borrado'); route(); };
  };
}

// ---------------- boot ----------------
window.__tm = { get S() { return S; }, startLesson, LESSONS, OPENINGS, trapLesson, get G() { return G; } };
shell();
route();
if (!S.name) welcome();
online.init().then(ok => {
  if (!ok) return;
  if (online.me()) syncOnLogin().then(() => { sideFoot(); });
  let was = online.me() && online.me().id;
  online.onAuth(async u => { const now = u && u.id; if (now && now !== was) { await syncOnLogin(); route(); } was = now; sideFoot(); });
  sideFoot();
});
