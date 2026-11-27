// Lesson player: a queue of exercises with a progress bar, lives, a feedback footer, retries of missed exercises
// at the end, and a results screen. Every exercise type draws itself into .ls-stage.
import { Board, fenToMap, sqFR } from './board.js';
import { makeGame, Game, engine, MATE } from './rules.js';
import { generate, buildItems } from './course.js';
import { pieceSVG, PIECE_NAMES } from './pieces.js';
import { play as sfx } from './sound.js';
import { icon } from './icons.js';

const PRAISE = ['¡Genial!', '¡Muy bien!', '¡Excelente!', '¡Perfecto!', '¡Así se hace!', '¡Bravo!', '¡Toma ya!', '¡Eso es!', '¡Qué buen ojo!', '¡Clavado!', '¡Jugada de crack!'];
const OOPS = ['Uy, por poco', 'Casi…', 'No pasa nada', '¡A la próxima!', 'Hasta los campeones fallan', 'Vaya, casi lo tienes'];
const COMBO = n => n >= 10 ? `¡${n} seguidas! Imparable` : n >= 5 ? `¡${n} seguidas! Estás que te sales` : `¡${n} seguidas!`;
const pick = a => a[(Math.random() * a.length) | 0];
const PNAME = { k: 'rey', q: 'dama', r: 'torre', b: 'alfil', n: 'caballo', p: 'peón' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sideName = s => s === 'w' ? 'blancas' : 'negras';

export function runLesson(root, lesson, app) {
  // app: { hearts(), loseHeart(), practice:boolean, puzzle(spec), onClose(), onDone(result) }
  const items = (lesson.prebuilt ? lesson.items : buildItems(lesson, !!app.replay)).map(it => it.gen ? generate(it, app) : it).filter(Boolean);
  let combo = 0;
  const inf = () => app.practice || app.infinite;
  const queue = items.map((it, i) => ({ it, i, tries: 0 }));
  const total = items.length;
  let done = 0, mistakes = 0, firstTry = 0, graded = 0, cur = null, state = 'idle', t0 = Date.now(), closed = false;
  root.innerHTML = `<div class="lesson" role="dialog" aria-label="${esc(lesson.title)}">
    <header class="ls-top"><button class="icon-btn ls-x" aria-label="Salir">${icon('x')}</button><div class="ls-bar"><i></i></div><div class="ls-count"><b></b></div></header>
    <main class="ls-main"><div class="ls-stage"></div></main>
    <footer class="ls-foot"><div class="ls-foot-in"><div class="ls-fb"></div><div class="ls-btns"><button class="btn ghost ls-skip">Saltar</button><button class="btn primary ls-go" disabled>Comprobar</button></div></div></footer>
    <div class="ls-modal hidden"></div></div>`;
  const $ = s => root.querySelector(s);
  const stage = $('.ls-stage'), foot = $('.ls-foot'), fb = $('.ls-fb'), go = $('.ls-go'), skip = $('.ls-skip'), bar = $('.ls-bar i'), heartsEl = $('.ls-count b'), modal = $('.ls-modal');
  const paintTop = () => { bar.style.width = (done / total * 100) + '%'; heartsEl.textContent = `${Math.min(done + 1, total)} / ${total}`; };
  paintTop();
  let onGo = null, onSkip = null;
  go.onclick = () => onGo && onGo(); skip.onclick = () => onSkip && onSkip();
  const keyH = e => {
    if (closed) return;
    if (e.key === 'Enter' && !go.disabled && !e.target.closest('input')) { e.preventDefault(); go.click(); }
    if (/^[1-6]$/.test(e.key) && state === 'answer') { const b = stage.querySelectorAll('.opt')[+e.key - 1]; if (b) b.click(); }
  };
  window.addEventListener('keydown', keyH);
  $('.ls-x').onclick = () => confirmQuit();
  function close() { closed = true; window.removeEventListener('keydown', keyH); if (cur && cur.cleanup) cur.cleanup(); }
  function confirmQuit() {
    if (done === 0) { close(); app.onClose(); return; }
    showModal(`<h3>¿Salir de la lección?</h3><p>Perderás el progreso de esta lección.</p>
      <button class="btn primary wide" data-a="stay">Seguir</button><button class="btn link wide" data-a="quit">Salir de la lección</button>`, a => { if (a === 'quit') { close(); app.onClose(); } });
  }
  function showModal(html, cb) {
    modal.innerHTML = `<div class="ls-card">${html}</div>`; modal.classList.remove('hidden');
    modal.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { modal.classList.add('hidden'); cb(b.dataset.a); });
  }
  // ---------- footer states ----------
  function footer(mode, opts = {}) {
    foot.className = 'ls-foot' + (mode === 'ok' ? ' ok' : mode === 'bad' ? ' bad' : '');
    if (mode === 'ok' || mode === 'bad') {
      const mood = mode === 'ok' ? (combo >= 3 ? 'cheer' : 'happy') : 'sad';
      fb.innerHTML = `<div class="fb-ic">${icon(mode === 'ok' ? 'check' : 'x')}</div><div><h4>${mode === 'ok' ? (opts.title || (combo >= 3 ? COMBO(combo) : pick(PRAISE))) : (opts.title || pick(OOPS))}</h4>${opts.text ? `<p>${opts.text}</p>` : ''}</div>`;
      skip.classList.toggle('hidden', !opts.replay); skip.textContent = 'Ver otra vez'; onSkip = opts.replay || null;
      go.disabled = false; go.textContent = opts.btn || 'Continuar';
      go.className = 'btn ls-go ' + (mode === 'ok' ? 'primary' : 'danger');
      onGo = opts.next || nextItem;
      setTimeout(() => go.focus({ preventScroll: true }), 30);
    } else {
      fb.innerHTML = opts.hint ? `<p class="ls-hint">${opts.hint}</p>` : '';
      skip.classList.toggle('hidden', !opts.skip); skip.textContent = opts.skipLabel || 'Saltar';
      go.className = 'btn primary ls-go'; go.textContent = opts.btn || 'Comprobar'; go.disabled = !!opts.disabled;
      onGo = opts.go || null; onSkip = opts.skip || null;
    }
  }
  // ---------- grading ----------
  function right(text, extra) {
    if (state === 'graded') return; state = 'graded';
    sfx('right'); combo++;
    if (cur.tries === 0) firstTry++;
    graded++; done++; paintTop();
    footer('ok', { text, ...extra });
  }
  function wrong(text, extra = {}) {
    if (state === 'graded') return; state = 'graded';
    sfx('wrong'); mistakes++; combo = 0;
    if (!inf()) app.loseHeart();
    if (app.onMistake) app.onMistake(cur.it);
    paintTop();
    if (cur.tries < 1 && !extra.noRetry) queue.push({ it: cur.it, i: cur.i, tries: cur.tries + 1, retry: true });
    else { done++; paintTop(); }
    cur.tries++;
    footer('bad', { text, ...extra, next: () => { if (!inf() && app.hearts() <= 0) return outOfHearts(); nextItem(); } });
  }
  function outOfHearts() {
    showModal(`<h3>Te has quedado sin vidas</h3><p>Repasa una lección ya completada en modo práctica para recuperarlas, o espera: cada 20 minutos recuperas una.</p>
      <button class="btn primary wide" data-a="ok">Entendido</button>`, () => { close(); app.onClose('hearts'); });
  }
  // ---------- flow ----------
  function nextItem() {
    if (cur && cur.cleanup) cur.cleanup();
    const q = queue.shift();
    if (!q) return finish();
    cur = { ...q, cleanup: null }; state = 'answer';
    stage.innerHTML = ''; stage.className = 'ls-stage t-' + q.it.t;
    if (q.retry) stage.insertAdjacentHTML('afterbegin', `<div class="retry-tag">${icon('redo')} Error anterior</div>`);
    RENDER[q.it.t](q.it);
    stage.scrollTop = 0;
  }
  function finish() {
    close();
    const secs = Math.round((Date.now() - t0) / 1000), acc = graded ? Math.round(firstTry / graded * 100) : 100;
    const perfect = mistakes === 0, xp = (lesson.review ? 15 : 10) + (perfect ? 5 : 0);
    sfx('done');
    root.innerHTML = `<div class="lesson done"><main class="ls-main"><div class="ls-end">
      <canvas class="confetti"></canvas>
      <div class="end-ic">${icon('trophy')}</div>
      <h2>${perfect ? '¡Lección perfecta!' : '¡Lección completada!'}</h2>
      <p class="end-line">${endLine(perfect, acc, secs, app.name)}</p>
      <div class="end-stats">
        <div class="stat gold"><b>XP total</b><span>${icon('bolt')} ${xp}</span></div>
        <div class="stat green"><b>${acc >= 90 ? 'Increíble' : acc >= 70 ? 'Buena' : 'Precisión'}</b><span>${icon('target')} ${acc}%</span></div>
        <div class="stat blue"><b>Rapidez</b><span>${icon('clock')} ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</span></div>
      </div></div></main>
      <footer class="ls-foot"><div class="ls-foot-in"><div class="ls-fb"></div><div class="ls-btns"><button class="btn primary ls-go">Continuar</button></div></div></footer></div>`;
    confetti(root.querySelector('.confetti'));
    const b = root.querySelector('.ls-go'); b.focus();
    b.onclick = () => app.onDone({ xp, acc, secs, perfect });
  }
  // ---------- exercise renderers ----------
  const boardBox = (cls = '') => { const w = document.createElement('div'); w.className = 'ls-board ' + cls; const b = document.createElement('div'); w.appendChild(b); return [w, b]; };
  function prompt(text, sub) { return `<h2 class="ls-q">${text}</h2>${sub ? `<p class="ls-sub">${sub}</p>` : ''}`; }
  function showMoves(board, fen, sq) { const g = makeGame(fen); const map = fenToMap(fen); const side = map[sq] ? map[sq][0] : 'w'; if (g.free) g.side = side; board.setDots(g.legalFrom(sq)); board.addMark(sq, 'sel'); }
  const RENDER = {
    learn(it) {
      stage.innerHTML += `<div class="learn ${it.fen ? '' : 'nofen'}"><div class="coach"><div class="bubble"><h3>${it.title}</h3><p>${it.text}</p></div></div></div>`;
      const L = stage.querySelector('.learn');
      let timer = null;
      if (it.fen) {
        const [wrap, el] = boardBox(); L.prepend(wrap);
        const b = new Board(el, { orientation: it.side || 'w' });
        const reset = () => { b.setFen(it.fen, false); b.setMarks({ ...(it.marks || {}) }); b.setArrows((it.arrows || []).map(([f, t, c]) => ({ from: f, to: t, color: c || 'g' }))); if (it.show) showMoves(b, it.fen, it.show); };
        reset();
        if (it.demo) {
          let g = makeGame(it.fen), k = 0;
          const stepDemo = () => {
            if (closed || state !== 'answer') return;
            if (k >= it.demo.length) { timer = setTimeout(() => { reset(); k = 0; g = makeGame(it.fen); timer = setTimeout(stepDemo, 900); }, 2200); return; }
            const r = g.play(it.demo[k++]); if (!r) return;
            b.setPosition(g.map()); b.setArrows([]); b.setDots([]);
            const marks = { [r.from]: 'last', [r.to]: 'last' }; if (r.check && !g.free) marks[g.kingSq()] = 'last check'; b.setMarks(marks);
            sfx(r.captured ? 'capture' : r.castle ? 'castle' : r.check ? 'check' : 'move');
            if (k === it.demo.length && it.arrows) setTimeout(() => b.setArrows(it.arrows.map(([f, t, c]) => ({ from: f, to: t, color: c || 'r' }))), 300);
            timer = setTimeout(stepDemo, 1000);
          };
          timer = setTimeout(stepDemo, 900);
        }
      }
      cur.cleanup = () => clearTimeout(timer);
      footer('idle', { btn: 'Continuar', go: () => { done++; paintTop(); state = 'graded'; nextItem(); } });
    },
    quiz(it) {
      stage.innerHTML += `<div class="quiz ${it.fen ? 'withb' : ''}">${prompt(it.q)}<div class="qbody"><div class="opts">${it.options.map((o, i) => `<button class="opt" data-i="${i}"><kbd>${i + 1}</kbd><span>${o}</span></button>`).join('')}</div></div></div>`;
      let qb = null, qcap = null;
      if (it.fen) { const [wrap, el] = boardBox('small'); stage.querySelector('.qbody').prepend(wrap); const b = new Board(el, { orientation: it.side || 'w' }); qb = b; qcap = caption(wrap); b.setFen(it.fen, false); const mk = { ...(it.marks || {}) }; const g = makeGame(it.fen); if (!g.free && g.inCheck()) mk[g.kingSq()] = ((mk[g.kingSq()] || '') + ' check').trim(); b.setMarks(mk); if (it.arrows) b.setArrows(it.arrows.map(([f, t, c]) => ({ from: f, to: t, color: c || 'g' }))); }
      let sel = null;
      const opts = [...stage.querySelectorAll('.opt')];
      opts.forEach(o => o.onclick = () => { if (state !== 'answer') return; sfx('tap'); opts.forEach(x => x.classList.toggle('on', x === o)); sel = +o.dataset.i; go.disabled = false; });
      footer('idle', { skip: () => { cur.tries = 1; wrong(`${esc(it.options[it.answer])}. ${it.explain || ''}`, { noRetry: false }); }, disabled: true, go: () => {
        if (sel == null) return;
        opts.forEach(x => x.disabled = true);
        if (sel === it.answer) { opts[sel].classList.add('right'); right(it.explain); }
        else {
          opts[sel].classList.add('wrong'); opts[it.answer].classList.add('right');
          const replay = qb && it.why ? () => explainWhy(qb, it, qcap) : null;
          wrong(`${esc(it.options[it.answer])}. ${it.explain || ''}`, replay ? { replay } : {});
          if (replay) setTimeout(replay, 300);
        }
      } });
    },
    tap(it) {
      stage.innerHTML += `<div class="tap">${prompt(it.q, it.multi ? 'Toca para marcar y desmarcar.' : '')}</div>`;
      const [wrap, el] = boardBox(); stage.querySelector('.tap').appendChild(wrap);
      const b = new Board(el, { orientation: it.side || 'w', mode: 'tap' }); b.setFen(it.fen, false);
      const tcap = caption(wrap);
      const base = {}; if (it.from) base[it.from] = 'sel'; const g0 = makeGame(it.fen); if (!g0.free && g0.inCheck()) base[g0.kingSq()] = 'check';
      b.setMarks({ ...base });
      const picked = new Set();
      const check = () => {
        b.setMode('none');
        const tg = new Set(it.targets), marks = { ...base };
        if (it.multi) {
          let ok = picked.size === tg.size && [...picked].every(s => tg.has(s));
          for (const s of tg) marks[s] = picked.has(s) ? 'ok' : 'miss';
          for (const s of picked) if (!tg.has(s)) marks[s] = 'bad';
          b.setMarks(marks);
          if (ok) right(it.explain);
          else {
            const replay = it.from ? () => explainRays(b, it.from, it.targets, tcap) : null;
            wrong(it.explain || 'Las casillas correctas están en verde.', replay ? { replay } : {});
            if (replay) setTimeout(replay, 350);
          }
        }
      };
      b.setMode('tap', { onTap: s => {
        if (state !== 'answer') return;
        sfx('tap');
        if (!it.multi) {
          b.setMode('none');
          const ok = it.targets.includes(s);
          const marks = { ...base, [s]: ok ? 'ok' : 'bad' }; if (!ok) for (const t of it.targets) marks[t] = 'miss';
          b.setMarks(marks);
          if (ok) right(it.explain); else wrong(`${it.any ? '' : `Era ${it.targets[0]}. `}${it.explain || ''}`);
          return;
        }
        if (picked.has(s)) picked.delete(s); else picked.add(s);
        const marks = { ...base }; for (const p of picked) marks[p] = (marks[p] ? marks[p] + ' ' : '') + 'pick'; b.setMarks(marks);
        go.disabled = picked.size === 0;
      } });
      footer('idle', { disabled: true, skip: it.multi ? () => { cur.tries = 1; picked.clear(); check(); } : null, go: it.multi ? check : null, hint: it.multi ? '' : '' });
      if (!it.multi) footer('idle', { skip: () => { cur.tries = 1; b.setMode('none'); const marks = { ...base }; for (const t of it.targets) marks[t] = 'miss'; b.setMarks(marks); wrong(it.explain || ''); }, disabled: true });
    },
    move(it) { moveExercise(it); },
    puzzle(it) { moveExercise(it); },
    stars(it) {
      stage.innerHTML += `<div class="stars-ex">${prompt(it.q, `Mínimo: ${it.par} ${it.par === 1 ? 'jugada' : 'jugadas'}`)}<div class="stars-count"></div></div>`;
      const [wrap, el] = boardBox(); stage.querySelector('.stars-ex').appendChild(wrap);
      const b = new Board(el, { orientation: 'w' });
      let g, left, moves;
      const counter = stage.querySelector('.stars-count');
      const paint = () => { counter.innerHTML = `${icon('star')} ${it.stars.length - left.size}/${it.stars.length} · ${moves} ${moves === 1 ? 'jugada' : 'jugadas'}`; };
      const reset = () => { g = makeGame(it.fen); left = new Set(it.stars); moves = 0; b.setFen(it.fen, false); b.setStars([...left]); b.setMarks({}); paint(); };
      reset();
      b.setMode('move', {
        canMove: s => state === 'answer' && b.map[s] && b.map[s][0] === 'w', legalFrom: s => g.legalFrom(s), isPromotion: () => false,
        onMove: ({ from, to }) => {
          const r = g.play(from + to); if (!r) return;
          moves++; b.setPosition(g.map()); b.setMarks({ [from]: 'last', [to]: 'last' });
          if (left.has(to)) { left.delete(to); b.setStars([...left]); sfx('star'); b.flash(to, 'pop'); } else sfx('move');
          paint();
          if (!left.size) {
            b.setMode('none');
            const perfect = moves <= it.par;
            right(perfect ? `¡En el mínimo de jugadas posible (${it.par})!` : `Lo has hecho en ${moves}. Se puede en ${it.par}: ¡inténtalo la próxima vez!`, { title: perfect ? '¡Perfecto!' : '¡Conseguido!' });
          }
        }
      });
      footer('idle', { skip: () => { if (state === 'answer') { reset(); sfx('tap'); } }, skipLabel: 'Reiniciar', hint: 'Arrastra la pieza o toca la pieza y después la casilla.' });
      go.classList.add('hidden-go');
    },
    match(it) {
      const L = it.pairs.map((p, i) => ({ i, v: p[0] })), R = it.pairs.map((p, i) => ({ i, v: p[1] })).sort(() => Math.random() - 0.5), Ls = [...L].sort(() => Math.random() - 0.5);
      const tile = (x, side) => `<button class="opt mt" data-s="${side}" data-i="${x.i}">${/^[wb][KQRBNP]$/.test(x.v) ? `<span class="mt-pc">${pieceSVG(x.v)}</span><span class="mt-n">${PIECE_NAMES[x.v[1].toLowerCase()]}</span>` : `<span>${esc(x.v)}</span>`}</button>`;
      stage.innerHTML += `<div class="match">${prompt(it.q)}<div class="mcols"><div>${Ls.map(x => tile(x, 'L')).join('')}</div><div>${R.map(x => tile(x, 'R')).join('')}</div></div></div>`;
      // when pairing pieces with their names, hide the name on the piece tile
      if (it.pairs.every(p => PIECE_NAMES[p[0][1]?.toLowerCase()] && p[1].toLowerCase() === PIECE_NAMES[p[0][1].toLowerCase()])) stage.querySelectorAll('.mt-n').forEach(n => n.remove());
      let selL = null, selR = null, left = it.pairs.length, errs = 0;
      const btns = [...stage.querySelectorAll('.mt')];
      btns.forEach(bt => bt.onclick = () => {
        if (state !== 'answer' || bt.classList.contains('done')) return;
        sfx('tap');
        if (bt.dataset.s === 'L') { selL = bt; btns.filter(x => x.dataset.s === 'L').forEach(x => x.classList.toggle('on', x === bt)); }
        else { selR = bt; btns.filter(x => x.dataset.s === 'R').forEach(x => x.classList.toggle('on', x === bt)); }
        if (selL && selR) {
          const a = selL, c = selR; selL = selR = null;
          if (a.dataset.i === c.dataset.i) { a.className = c.className = 'opt mt done'; left--; sfx('star'); if (!left) { if (errs) { cur.tries = 1; } right(errs ? 'Todas emparejadas.' : null); } }
          else { a.classList.add('wrong'); c.classList.add('wrong'); errs++; mistakes++; combo = 0; if (!inf()) { app.loseHeart(); paintTop(); } sfx('wrong'); setTimeout(() => { a.className = c.className = 'opt mt'; }, 600); if (!inf() && app.hearts() <= 0) { state = 'graded'; setTimeout(outOfHearts, 650); } }
        }
      });
      footer('idle', { disabled: true, hint: 'Toca una ficha de cada columna.' });
    },
    play(it) { playExercise(it); }
  };
  // ---------- move & puzzle ----------
  function moveExercise(it) {
    const g = makeGame(it.fen), side = g.turn, solver = side;
    const isPuzzle = !!it.line && !!it.puzzle;
    const title = it.q || puzzleTitle(it);
    stage.innerHTML += `<div class="mv">${prompt(title, `Juegan las ${sideName(side)}`)}<div class="turn-dot ${side}"></div></div>`;
    const [wrap, el] = boardBox(); stage.querySelector('.mv').appendChild(wrap);
    const b = new Board(el, { orientation: side });
    const cap = caption(wrap);
    const line = it.line || null; let step = 0;
    const paint = (last) => { b.setPosition(g.map()); const mk = {}; if (last) { mk[last.from] = 'last'; mk[last.to] = 'last'; } if (!g.free && g.inCheck()) mk[g.kingSq()] = ((mk[g.kingSq()] || '') + ' check').trim(); b.setMarks(mk); };
    b.setFen(it.fen, false); paint(null);
    const acceptOk = (r) => {
      if (line) {
        const want = line[step];
        if (r.uci === want || r.uci.slice(0, 4) === want.slice(0, 4)) return true;
        if (step === line.length - 1 && (it.mate || it.goal === 'mate') && r.mate) return true; // any mate at the end
        return false;
      }
      if (it.accept) return it.accept.some(a => a.endsWith('*') ? r.uci.slice(0, 4) === a.slice(0, 4) : (r.uci === a || (a.length === 4 && r.uci.slice(0, 4) === a && !r.promo)));
      if (it.goal === 'mate') return r.mate;
      if (it.goal === 'check') return r.check;
      if (it.goal === 'legal') return true;
      return false;
    };
    const solutionArrow = () => {
      let u = line ? line[step] : it.accept ? it.accept[0].replace('*', '') : null;
      if (!u && it.goal === 'mate') u = g.mates()[0];
      if (!u && it.goal === 'check') u = g.checks()[0];
      return u ? [{ from: u.slice(0, 2), to: u.slice(2, 4), color: 'g' }] : [];
    };
    const sound = r => sfx(r.mate ? 'done' : r.promo ? 'promote' : r.captured ? 'capture' : r.castle ? 'castle' : r.check ? 'check' : 'move');
    b.setMode('move', {
      canMove: s => state === 'answer' && b.map[s] && b.map[s][0] === solver && g.turn === solver,
      legalFrom: s => g.legalFrom(s), isPromotion: (f, t) => g.isPromotion(f, t), restore: () => paint(g.hist[g.hist.length - 1]),
      onMove: ({ from, to, promo }) => {
        const r = g.play(from + to + (promo || '')); if (!r) { paint(g.hist[g.hist.length - 1]); return; }
        paint(r); sound(r);
        if (!acceptOk(r)) {
          b.setMode('none'); b.shake();
          const sol = solutionText(), wrongMove = r;
          // undo to the position before the wrong move, then explain it on the board
          if (g.free) g.m = fenToMap(it.fen); else g.undo();
          const fenBefore = g.free ? null : g.fen();
          const replay = () => explainMove({ b, it, fenBefore, wrongU: wrongMove.uci, correct: solutionArrow()[0], caption: cap, free: g.free, goal: it.goal, sol });
          wrong(sol ? `${sol}. ${it.explain || ''}` : (it.explain || ''), { replay });
          setTimeout(replay, 450);
          return;
        }
        step++;
        if (line && step < line.length) {
          // opponent's reply, then the solver again
          b.setMode('none');
          setTimeout(() => {
            if (closed) return;
            const rr = g.play(line[step]); step++;
            if (rr) { paint(rr); sound(rr); }
            b.setMode('move'); b.o.canMove = s => state === 'answer' && b.map[s] && b.map[s][0] === solver && g.turn === solver;
            fb.innerHTML = '<p class="ls-hint">¡Bien! Sigue…</p>';
          }, 550);
          return;
        }
        b.setMode('none');
        right(it.explain || (r.mate ? '¡Jaque mate!' : null));
      }
    });
    function solutionText() {
      if (line) { const u = line[step]; const gg = makeGame(g.fen()); return `La jugada era ${sanOf(gg, u)}`; }
      if (it.accept) { const gg = makeGame(it.fen); return (it.accept.length > 1 ? 'Valía ' : 'Era ') + it.accept.map(a => sanOf(gg, a.replace('*', 'q'))).join(' o '); }
      if (it.goal === 'mate') { const gg = makeGame(it.fen); const m = gg.mates(); return m.length ? `El mate era ${m.map(u => sanOf(makeGame(it.fen), u)).join(' o ')}` : ''; }
      return '';
    }
    footer('idle', { skip: () => {
      cur.tries = 1; b.setMode('none'); b.setArrows(solutionArrow()); const s = solutionText();
      const replay = () => explainMove({ b, it, fenBefore: g.free ? null : g.fen(), wrongU: null, correct: solutionArrow()[0], caption: cap, free: g.free, goal: it.goal, sol: s });
      wrong(s ? `${s}. ${it.explain || ''}` : (it.explain || ''), { replay }); setTimeout(replay, 300);
    }, disabled: true, hint: it.puzzle ? themeHint(it) : '' });
    go.classList.add('hidden-go');
  }
  function sanOf(g, u) { if (g.free) return u.slice(0, 2) + '-' + u.slice(2, 4); const m = g.find(u) || g.find(u + 'q'); if (!m) return u; return toSpanish(g.pos.san(m, g.legal())); }
  function puzzleTitle(it) { if (it.mate) return `Mate en ${it.mate}`; return 'Encuentra la mejor jugada'; }
  function themeHint(it) { const t = it.themes || []; if (t.includes('fork')) return 'Pista: busca un ataque doble.'; if (t.includes('hanging')) return 'Pista: alguna pieza rival está mal defendida.'; if (t.includes('check')) return 'Pista: empieza con un jaque.'; return ''; }
  // ---------- play vs engine ----------
  function playExercise(it) {
    const g = new Game(it.fen), side = g.turn;
    stage.innerHTML += `<div class="mv">${prompt(it.q, `Juegas con las ${sideName(side)} contra el ordenador · máximo ${it.max} jugadas`)}<div class="play-count"></div></div>`;
    const [wrap, el] = boardBox(); stage.querySelector('.mv').appendChild(wrap);
    const b = new Board(el, { orientation: side }), cnt = stage.querySelector('.play-count');
    let n = 0, busy = false;
    const paint = last => { b.setPosition(g.map()); const mk = {}; if (last) { mk[last.from] = 'last'; mk[last.to] = 'last'; } if (g.inCheck()) mk[g.kingSq()] = ((mk[g.kingSq()] || '') + ' check').trim(); b.setMarks(mk); cnt.textContent = `Jugadas: ${n} / ${it.max}`; };
    b.setFen(it.fen, false); paint(null);
    const fail = msg => { b.setMode('none'); wrongRetry(msg); };
    function wrongRetry(msg) {
      state = 'graded'; sfx('wrong'); mistakes++; combo = 0; if (!inf()) app.loseHeart(); paintTop();
      footer('bad', { title: 'Casi…', text: msg + ' ' + (it.explain || ''), btn: 'Reintentar', next: () => { if (!inf() && app.hearts() <= 0) return outOfHearts(); cur.tries++; state = 'answer'; stage.innerHTML = ''; playExercise(it); } });
    }
    b.setMode('move', {
      canMove: s => state === 'answer' && !busy && b.map[s] && b.map[s][0] === side && g.turn === side,
      legalFrom: s => g.legalFrom(s), isPromotion: (f, t) => g.isPromotion(f, t), restore: () => paint(g.hist[g.hist.length - 1]),
      onMove: async ({ from, to, promo }) => {
        const r = g.play(from + to + (promo || '')); if (!r) return paint(g.hist[g.hist.length - 1]);
        n++; paint(r); sfx(r.mate ? 'done' : r.captured ? 'capture' : r.check ? 'check' : 'move');
        if (r.mate) { b.setMode('none'); return right(`¡Mate en ${n} jugadas!`); }
        if (r.stalemate) return fail('¡Ahogado! Eso son tablas.');
        if (it.goal === 'promote' && r.promo) {
          // promoted: make sure the new piece survives the reply
          const sc = await engine({ kind: 'best', fen: g.fen(), time: 300 });
          if (sc && sc.move && sc.move.slice(2, 4) === r.to) return fail('La nueva dama se puede capturar.');
          b.setMode('none'); return right('¡Peón coronado!');
        }
        const ov = g.over(); if (ov) return fail(`Tablas (${ov.reason}).`);
        if (n >= it.max) return fail(`Has superado las ${it.max} jugadas.`);
        busy = true;
        const best = await engine({ kind: 'best', fen: g.fen(), time: 350 });
        busy = false; if (closed || state !== 'answer') return;
        const rr = g.play(best.move); if (!rr) return;
        paint(rr); sfx(rr.captured ? 'capture' : rr.check ? 'check' : 'move');
        if (it.goal === 'promote' && !Object.values(g.map()).some(p => p === side + 'P') && !Object.values(g.map()).some(p => p === side + 'Q')) return fail('Te han capturado el peón.');
        const material = g.material(); if (it.goal === 'mate' && material[side] < 5) return fail('Has perdido la pieza que daba el mate.');
        const ov2 = g.over(); if (ov2) return fail(`Tablas (${ov2.reason}).`);
      }
    });
    footer('idle', { skip: () => { cur.tries = 1; b.setMode('none'); wrong(it.explain || '', { noRetry: true }); }, disabled: true, hint: 'Tómate tu tiempo: el ordenador responde a cada jugada.' });
  }
  nextItem();
}
// SAN uses English letters; show Spanish piece letters (R rey, D dama, T torre, A alfil, C caballo)
export function toSpanish(san) { return san.replace(/[KQRBN]/g, c => ({ K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C' }[c])); }
// confetti burst for the results screen
export function confetti(cv) {
  if (!cv || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const g = cv.getContext('2d'), W = cv.width = cv.offsetWidth * devicePixelRatio, H = cv.height = cv.offsetHeight * devicePixelRatio;
  const cols = ['#58cc02', '#1cb0f6', '#ffc800', '#ff4b4b', '#ce82ff', '#ff9600'];
  const ps = Array.from({ length: 140 }, () => ({ x: W / 2, y: H * 0.35, vx: (Math.random() - 0.5) * 22 * devicePixelRatio, vy: (-Math.random() * 18 - 6) * devicePixelRatio, r: Math.random() * 6 + 4, c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4 }));
  let t = 0;
  const tick = () => {
    g.clearRect(0, 0, W, H); t++;
    for (const p of ps) { p.vy += 0.55 * devicePixelRatio; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.a += p.va; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); g.restore(); }
    if (t < 160 && cv.isConnected) requestAnimationFrame(tick); else g.clearRect(0, 0, W, H);
  };
  tick();
}

// ---------------- explanations of mistakes ----------------
function caption(wrap) {
  const el = document.createElement('div'); el.className = 'why-cap hidden';
  el.innerHTML = `<span class="why-ic">${icon('bulb')}</span><p></p>`;
  wrap.appendChild(el);
  return {
    show(t) { el.querySelector('p').textContent = t; el.classList.remove('hidden', 'cap-in'); void el.offsetWidth; el.classList.add('cap-in'); },
    hide() { el.classList.add('hidden'); }
  };
}
const token = b => (b._why = (b._why || 0) + 1);
const alive = (b, t) => b._why === t && b.el.isConnected;
function marksFor(g, last) { const mk = {}; if (last) { mk[last.from] = 'last'; mk[last.to] = 'last'; } if (!g.free && g.inCheck()) mk[g.kingSq()] = ((mk[g.kingSq()] || '') + ' check').trim(); return mk; }
// replay: your move, the rival's best answer (why it fails), then the right move
async function explainMove(o) {
  const { b } = o, t = token(b);
  const startFen = o.free ? o.it.fen : o.fenBefore;
  let g = makeGame(startFen);
  b.setDots([]); b.setArrows([]); b.setPosition(g.map(), false); b.setMarks(marksFor(g, null));
  if (!o.free && o.wrongU) {
    const w = g.play(o.wrongU);
    if (w) {
      o.caption.show(`Si juegas ${toSpanish(w.san)}…`);
      await sleep(350); if (!alive(b, t)) return;
      b.setPosition(g.map()); b.setMarks(marksFor(g, w)); b.setArrows([{ from: w.from, to: w.to, color: 'r' }]); sfx(w.captured ? 'capture' : 'move');
      await sleep(1200); if (!alive(b, t)) return;
      let text = '';
      if (w.stalemate) text = '…el rey rival no está en jaque pero no puede moverse: ¡ahogado! La partida acabaría en tablas.';
      else if (!w.mate) {
        const before = g.map(), kingFrom = g.kingSq();
        const res = await engine({ kind: 'best', fen: g.fen(), time: 220 });
        if (!alive(b, t)) return;
        const rep = res && res.move ? g.play(res.move) : null;
        if (rep) {
          b.setPosition(g.map()); b.setMarks(marksFor(g, rep));
          b.setArrows([{ from: w.from, to: w.to, color: 'r', opacity: 0.3 }, { from: rep.from, to: rep.to, color: 'o' }]);
          sfx(rep.captured ? 'capture' : rep.check ? 'check' : 'move');
          const victim = before[rep.to], vname = victim ? PNAME[victim[1].toLowerCase()] : 'peón', rs = toSpanish(rep.san);
          if (rep.mate) text = `…y el rival te da jaque mate con ${rs}. ¡Mucho cuidado!`;
          else if (w.check && rep.from === kingFrom && !rep.captured) text = `Es jaque, sí, pero el rey se escapa con ${rs}.`;
          else if (w.check && rep.captured && rep.to === w.to) text = `Es jaque, pero el rival captura tu ${vname}: ${rs}.`;
          else if (w.check) text = `Es jaque, pero el rival se defiende con ${rs}.`;
          else if (rep.captured) text = `${o.goal === 'mate' ? 'No es jaque. ' : ''}El rival responde ${rs} y se queda con tu ${vname}.`;
          else if (rep.check) text = `El rival contesta con jaque: ${rs}.`;
          else text = `${o.goal === 'mate' ? 'Eso no es jaque, así que ' : ''}el rival juega ${rs} tan tranquilo. Había algo mejor.`;
        }
      }
      if (text) { o.caption.show(text); await sleep(2600); if (!alive(b, t)) return; }
    }
  }
  if (o.correct) {
    g = makeGame(startFen); b.setPosition(g.map()); b.setMarks(marksFor(g, null));
    b.setArrows([{ from: o.correct.from, to: o.correct.to, color: 'g' }]);
    o.caption.show(o.sol ? `${o.sol}. Mira:` : 'La buena era esta. Mira:');
    await sleep(1000); if (!alive(b, t)) return;
    const u = o.correct.from + o.correct.to, rr = g.play(u) || g.play(u + 'q');
    if (rr) { b.setPosition(g.map()); b.setMarks(marksFor(g, rr)); sfx(rr.mate ? 'done' : rr.captured ? 'capture' : rr.check ? 'check' : 'move'); if (rr.mate) o.caption.show(`${toSpanish(rr.san)}: ¡jaque mate!`); }
    await sleep(1800); if (!alive(b, t)) return;
    g = makeGame(startFen); b.setPosition(g.map()); b.setMarks(marksFor(g, null)); b.setArrows([{ from: o.correct.from, to: o.correct.to, color: 'g' }]);
  }
}
// quiz positions: highlight what matters and play the key moves
async function explainWhy(b, it, cap) {
  const t = token(b), w = it.why;
  let g = makeGame(it.fen);
  b.setPosition(g.map(), false); b.setMarks({ ...(it.marks || {}), ...marksFor(g, null) }); b.setArrows([]);
  cap.show(w.text);
  await sleep(500); if (!alive(b, t)) return;
  if (w.marks || w.arrows) { b.setMarks({ ...marksFor(g, null), ...(w.marks || {}) }); b.setArrows((w.arrows || []).map(([f, to, c]) => ({ from: f, to, color: c || 'g' }))); }
  for (const u of w.moves || []) {
    await sleep(850); if (!alive(b, t)) return;
    const r = g.play(u); if (!r) break;
    b.setPosition(g.map()); b.setMarks(marksFor(g, r)); b.setArrows([{ from: r.from, to: r.to, color: 'o' }]);
    sfx(r.promo ? 'promote' : r.captured ? 'capture' : r.check ? 'check' : 'move');
  }
}
// "where can this piece go": draw its lines one by one
async function explainRays(b, from, targets, cap) {
  const t = token(b), [f0, r0] = sqFR(from), best = {};
  for (const s of targets) {
    const [f, r] = sqFR(s), straight = f === f0 || r === r0 || Math.abs(f - f0) === Math.abs(r - r0);
    const key = straight ? Math.sign(f - f0) + ',' + Math.sign(r - r0) : s, d = Math.max(Math.abs(f - f0), Math.abs(r - r0));
    if (!best[key] || best[key].d < d) best[key] = { s, d };
  }
  const arrows = [];
  const piece = b.map[from]; cap.show(`Así se mueve ${piece ? ({ R: 'la torre', B: 'el alfil', Q: 'la dama', K: 'el rey', N: 'el caballo', P: 'el peón' }[piece[1]]) : 'la pieza'}: estas son todas sus casillas.`);
  for (const x of Object.values(best)) { await sleep(260); if (!alive(b, t)) return; arrows.push({ from, to: x.s, color: 'g', opacity: 0.7 }); b.setArrows([...arrows]); sfx('tap'); }
}
function endLine(perfect, acc, secs, name) {
  const n = name ? `, ${name}` : '';
  if (perfect) return pick([`¡Ni un fallo${n}! Así da gusto.`, `¡Impecable${n}!`, `Perfecto${n}. ¿Te animas con la siguiente?`]);
  if (acc >= 80) return pick([`¡Muy bien${n}! Cada día juegas mejor.`, `Buen trabajo${n}. Los fallos se quedan aquí; lo aprendido te lo llevas.`]);
  return pick([`Lo importante es no rendirse${n}. Repite la lección cuando quieras: los ejercicios cambian.`, `Bien hecho por terminarla${n}. La próxima saldrá mejor.`]);
}
