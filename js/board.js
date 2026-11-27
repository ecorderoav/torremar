// 2D chess board in the style of modern chess sites: drag or click to move, legal-move dots, last-move and check
// highlights, right-click arrows and circles, stars for lessons, tap mode for quizzes, promotion picker, animations.
import { pieceSVG, arrowPolygon, installPieces } from './pieces.js';

export const FILES = 'abcdefgh';
export const sqName = (f, r) => FILES[f] + (r + 1);
export const sqFR = s => [FILES.indexOf(s[0]), +s[1] - 1];
export const ALL_SQUARES = Array.from({ length: 64 }, (_, i) => sqName(i % 8, i >> 3));
export const isLight = s => { const [f, r] = sqFR(s); return (f + r) % 2 === 1; };
export function fenToMap(fen) {
  const map = {}, rows = fen.split(' ')[0].split('/');
  rows.forEach((row, i) => { let f = 0; for (const ch of row) { if (/\d/.test(ch)) { f += +ch; continue; } map[sqName(f, 7 - i)] = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase(); f++; } });
  return map;
}
export function mapToFen(map, side = 'w') {
  let s = '';
  for (let r = 7; r >= 0; r--) { let e = 0; for (let f = 0; f < 8; f++) { const p = map[sqName(f, r)]; if (!p) { e++; continue; } if (e) { s += e; e = 0; } s += p[0] === 'w' ? p[1] : p[1].toLowerCase(); } if (e) s += e; if (r) s += '/'; }
  return s + ' ' + side + ' - - 0 1';
}
const STAR = '<svg viewBox="0 0 24 24" class="star"><path d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.3l-5.8 3.1 1.2-6.5L2.6 9.4l6.5-.8z"/></svg>';

export class Board {
  constructor(el, opts = {}) {
    installPieces();
    this.el = el; this.o = Object.assign({ orientation: 'w', coords: true, mode: 'none' }, opts);
    this.map = {}; this.marks = {}; this.arrows = []; this.userArrows = []; this.userCircles = new Set(); this.stars = new Set(); this.dots = []; this.sel = null; this.anim = true;
    el.classList.add('board');
    el.innerHTML = `<div class="sqs"></div><div class="pcs"></div><svg class="arw" viewBox="0 0 8 8"></svg><div class="promo hidden"></div>`;
    this.sqs = el.querySelector('.sqs'); this.pcs = el.querySelector('.pcs'); this.arw = el.querySelector('.arw'); this.promoEl = el.querySelector('.promo');
    this.sqs.innerHTML = Array.from({ length: 64 }, (_, i) => `<div class="sq" data-i="${i}"><i class="mk"></i><b class="cf"></b><b class="cr"></b></div>`).join('');
    this.cells = [...this.sqs.children];
    this.pieceEls = new Map();
    this.layout();
    el.addEventListener('pointerdown', e => this.down(e));
    el.addEventListener('contextmenu', e => e.preventDefault());
    this.onMoveEv = e => this.moveEv(e); this.onUpEv = e => this.up(e);
  }
  // square under a client point, honouring orientation
  squareAt(x, y) {
    const r = this.el.getBoundingClientRect(); const c = Math.floor((x - r.left) / r.width * 8), w = Math.floor((y - r.top) / r.height * 8);
    if (c < 0 || c > 7 || w < 0 || w > 7) return null;
    return this.o.orientation === 'w' ? sqName(c, 7 - w) : sqName(7 - c, w);
  }
  cr(s) { const [f, r] = sqFR(s); return this.o.orientation === 'w' ? [f, 7 - r] : [7 - f, r]; }
  cellOf(s) { const [c, w] = this.cr(s); return this.cells[w * 8 + c]; }
  layout() {
    // squares: colour classes and coordinates follow the orientation
    this.cells.forEach((cell, i) => {
      const c = i % 8, w = i >> 3, s = this.o.orientation === 'w' ? sqName(c, 7 - w) : sqName(7 - c, w);
      cell.dataset.sq = s; cell.className = 'sq ' + (isLight(s) ? 'l' : 'd');
      cell.querySelector('.cf').textContent = this.o.coords && w === 7 ? s[0] : '';
      cell.querySelector('.cr').textContent = this.o.coords && c === 0 ? s[1] : '';
    });
    this.renderMarks(); this.renderPieces(false); this.renderArrows();
  }
  setOrientation(o) { if (o !== this.o.orientation) { this.o.orientation = o; this.layout(); } }
  flip() { this.setOrientation(this.o.orientation === 'w' ? 'b' : 'w'); }
  setMode(mode, handlers) { this.o.mode = mode; Object.assign(this.o, handlers || {}); this.select(null); this.el.dataset.mode = mode; }
  setPosition(map, animate = true) { this.map = { ...map }; this.renderPieces(animate); }
  setFen(fen, animate = true) { this.setPosition(fenToMap(fen), animate); }
  // marks: { sq: 'last'|'check'|'sel'|'ok'|'bad'|'hint'|'pick'|'dim'|... } (space-separated allowed)
  setMarks(marks) { this.marks = marks || {}; this.renderMarks(); }
  addMark(s, cls) { this.marks[s] = ((this.marks[s] || '') + ' ' + cls).trim(); this.renderMarks(); }
  setStars(list) { this.stars = new Set(list || []); this.renderMarks(); }
  setDots(list) { this.dots = list || []; this.renderMarks(); }
  setArrows(list) { this.arrows = list || []; this.renderArrows(); }
  clearUser() { this.userArrows = []; this.userCircles.clear(); this.renderArrows(); }
  renderMarks() {
    for (const cell of this.cells) {
      const s = cell.dataset.sq, mk = cell.querySelector('.mk');
      cell.className = 'sq ' + (isLight(s) ? 'l' : 'd') + (this.marks[s] ? ' ' + this.marks[s] : '') + (this.sel === s ? ' sel' : '') + (this.hoverSq === s ? ' hov' : '');
      const dot = this.dots.includes(s);
      mk.className = 'mk' + (dot ? (this.map[s] ? ' ring' : ' dot') : '');
      const hasStar = this.stars.has(s);
      if (hasStar && !cell.querySelector('.star')) cell.insertAdjacentHTML('beforeend', STAR);
      if (!hasStar) { const st = cell.querySelector('.star'); if (st) st.remove(); }
    }
  }
  renderPieces(animate) {
    const seen = new Set();
    // reuse elements: same square & piece first, then the nearest element with the same piece (that's the one that moved)
    const old = [...this.pieceEls.entries()].map(([el, d]) => ({ el, ...d }));
    const used = new Set();
    const want = Object.entries(this.map);
    const assign = new Map();
    for (const [s, p] of want) { const o = old.find(x => !used.has(x.el) && x.sq === s && x.p === p); if (o) { used.add(o.el); assign.set(s, o.el); } }
    for (const [s, p] of want) {
      if (assign.has(s)) continue;
      const [f, r] = sqFR(s);
      let best = null, bd = 99;
      for (const o of old) { if (used.has(o.el) || o.p !== p) continue; const [f2, r2] = sqFR(o.sq); const d = Math.abs(f - f2) + Math.abs(r - r2); if (d < bd) { bd = d; best = o; } }
      if (best) { used.add(best.el); assign.set(s, best.el); }
    }
    for (const o of old) if (!used.has(o.el)) {
      // captured or removed piece: fade out
      this.pieceEls.delete(o.el);
      if (animate && this.anim) { o.el.classList.add('gone'); setTimeout(() => o.el.remove(), 200); } else o.el.remove();
    }
    for (const [s, p] of want) {
      let el = assign.get(s);
      if (!el) { el = document.createElement('div'); el.className = 'pc-w'; el.innerHTML = pieceSVG(p); this.pcs.appendChild(el); if (animate && this.anim) { el.classList.add('new'); requestAnimationFrame(() => el.classList.remove('new')); } }
      else if (this.pieceEls.get(el).p !== p) el.innerHTML = pieceSVG(p);
      const [c, w] = this.cr(s);
      el.style.transition = animate && this.anim ? '' : 'none';
      el.style.transform = `translate(${c * 100}%, ${w * 100}%)`;
      if (!(animate && this.anim)) { void el.offsetWidth; el.style.transition = ''; }
      this.pieceEls.set(el, { sq: s, p });
      seen.add(el);
    }
    this.renderMarks();
  }
  renderArrows() {
    const pt = s => { const [c, w] = this.cr(s); return [c + 0.5, w + 0.5]; };
    const col = { g: '#15781b', o: '#ff9f1c', r: '#d9342b', b: '#2c7be5', y: '#e6b800', p: '#9b59d0' };
    let h = '';
    for (const a of [...this.arrows, ...this.userArrows]) {
      const poly = arrowPolygon(pt(a.from), pt(a.to), { w: 0.22, hw: 0.56, hl: 0.48 });
      h += `<polygon points="${poly.map(p => p.join(',')).join(' ')}" fill="${col[a.color || 'g'] || a.color}" opacity="${a.opacity || 0.82}"/>`;
    }
    for (const s of this.userCircles) { const [x, y] = pt(s); h += `<circle cx="${x}" cy="${y}" r="0.44" fill="none" stroke="${col.g}" stroke-width="0.075" opacity="0.8"/>`; }
    this.arw.innerHTML = h;
  }
  select(s) {
    this.sel = s;
    this.dots = s && this.o.legalFrom ? this.o.legalFrom(s) : [];
    this.renderMarks();
  }
  pieceAt(s) { return this.map[s]; }
  elAt(s) { for (const [el, d] of this.pieceEls) if (d.sq === s) return el; return null; }
  down(e) {
    // while the promotion picker is open, its own buttons handle the clicks (the board must not treat them as moves)
    if (this.promoOpen) return;
    const s = this.squareAt(e.clientX, e.clientY); if (!s) return;
    if (e.button === 2) { this.rDown = s; this.rStart = s; window.addEventListener('pointerup', this.onUpEv); return; }
    if (e.button !== 0) return;
    if (this.userArrows.length || this.userCircles.size) this.clearUser();
    if (this.o.mode === 'tap') { this.o.onTap && this.o.onTap(s); return; }
    if (this.o.mode !== 'move') return;
    const mine = this.map[s] && this.o.canMove && this.o.canMove(s);
    if (this.sel && this.sel !== s && this.dots.includes(s)) { this.tryMove(this.sel, s); return; }
    if (!mine) { this.select(null); return; }
    e.preventDefault();
    const was = this.sel === s;
    this.select(s);
    const el = this.elAt(s); if (!el) return;
    const r = this.el.getBoundingClientRect();
    this.drag = { s, el, x0: e.clientX, y0: e.clientY, moved: false, was, size: r.width / 8, rect: r };
    window.addEventListener('pointermove', this.onMoveEv); window.addEventListener('pointerup', this.onUpEv);
  }
  moveEv(e) {
    const d = this.drag; if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 4) return;
    d.moved = true; d.el.classList.add('drag');
    const x = e.clientX - d.rect.left - d.size / 2, y = e.clientY - d.rect.top - d.size / 2;
    d.el.style.transition = 'none'; d.el.style.transform = `translate(${x}px, ${y}px)`;
    const h = this.squareAt(e.clientX, e.clientY); if (h !== this.hoverSq) { this.hoverSq = h; this.renderMarks(); }
  }
  up(e) {
    window.removeEventListener('pointermove', this.onMoveEv); window.removeEventListener('pointerup', this.onUpEv);
    if (this.rDown) {
      const s = this.squareAt(e.clientX, e.clientY), a = this.rStart; this.rDown = null;
      if (!s) return;
      if (s === a) { if (this.userCircles.has(s)) this.userCircles.delete(s); else this.userCircles.add(s); }
      else { const i = this.userArrows.findIndex(x => x.from === a && x.to === s); if (i >= 0) this.userArrows.splice(i, 1); else this.userArrows.push({ from: a, to: s, color: 'o' }); }
      this.renderArrows(); return;
    }
    const d = this.drag; this.drag = null; this.hoverSq = null;
    if (!d) return;
    d.el.classList.remove('drag');
    const s = this.squareAt(e.clientX, e.clientY);
    if (d.moved) {
      if (s && s !== d.s && this.dots.includes(s)) { this.tryMove(d.s, s, true); return; }
      this.renderPieces(false); this.renderMarks(); return;
    }
    if (d.was) this.select(null);
  }
  async tryMove(from, to, dropped) {
    if (this.promoOpen) return;
    let promo = null;
    if (this.o.isPromotion && this.o.isPromotion(from, to)) {
      const pawn = this.map[from], color = pawn ? pawn[0] : (this.o.orientation || 'w');
      // show the pawn on the promotion square while the player chooses
      this.dots = []; this.sel = null;
      const before = { ...this.map }; delete this.map[from]; this.map[to] = pawn; this.renderPieces(false);
      promo = await this.askPromo(to, color);
      if (!promo) { this.map = before; this.renderPieces(false); this.select(null); if (this.o.restore) this.o.restore(); return; }
    }
    this.select(null);
    if (this.o.onMove) this.o.onMove({ from, to, promo, dropped });
  }
  askPromo(to, color) {
    return new Promise(res => {
      this.promoOpen = true;
      const [c, w] = this.cr(to), down = w <= 3;
      const order = ['q', 'n', 'r', 'b'];
      this.promoEl.innerHTML = '<div class="promo-bg"></div>' + order.map((t, i) => `<button type="button" data-t="${t}" aria-label="${{ q: 'Dama', n: 'Caballo', r: 'Torre', b: 'Alfil' }[t]}" style="left:${c * 12.5}%;top:${(down ? w + i : w - i) * 12.5}%">${pieceSVG(color + t.toUpperCase())}</button>`).join('');
      this.promoEl.classList.remove('hidden');
      const done = t => { this.promoOpen = false; this.promoEl.classList.add('hidden'); this.promoEl.innerHTML = ''; res(t); };
      // pointerdown inside the picker never reaches the board
      this.promoEl.onpointerdown = ev => ev.stopPropagation();
      this.promoEl.querySelectorAll('button').forEach(b => b.onclick = ev => { ev.stopPropagation(); done(b.dataset.t); });
      this.promoEl.querySelector('.promo-bg').onclick = ev => { ev.stopPropagation(); done(null); };
    });
  }
  shake() { this.el.classList.remove('shake'); void this.el.offsetWidth; this.el.classList.add('shake'); }
  flash(s, cls, ms = 700) { const cell = this.cellOf(s); if (!cell) return; cell.classList.add(cls); setTimeout(() => cell.classList.remove(cls), ms); }
}

// pseudo-legal targets of a single piece, used by lessons on boards without kings (stars, "where can it go")
export function pieceTargets(map, s, opts = {}) {
  const p = map[s]; if (!p) return [];
  const [f, r] = sqFR(s), col = p[0], t = p[1], out = [];
  const at = (ff, rr) => (ff < 0 || ff > 7 || rr < 0 || rr > 7) ? undefined : (map[sqName(ff, rr)] || null);
  const ray = (df, dr, max) => { for (let k = 1; k <= max; k++) { const q = at(f + df * k, r + dr * k); if (q === undefined) break; if (q === null) { out.push(sqName(f + df * k, r + dr * k)); continue; } if (q[0] !== col) out.push(sqName(f + df * k, r + dr * k)); break; } };
  const R = [[1, 0], [-1, 0], [0, 1], [0, -1]], B = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  if (t === 'R' || t === 'Q') R.forEach(([a, b]) => ray(a, b, 7));
  if (t === 'B' || t === 'Q') B.forEach(([a, b]) => ray(a, b, 7));
  if (t === 'K') [...R, ...B].forEach(([a, b]) => ray(a, b, 1));
  if (t === 'N') for (const [a, b] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) { const q = at(f + a, r + b); if (q === null || (q && q[0] !== col)) out.push(sqName(f + a, r + b)); }
  if (t === 'P') {
    const d = col === 'w' ? 1 : -1, home = col === 'w' ? 1 : 6;
    if (at(f, r + d) === null) { out.push(sqName(f, r + d)); if (r === home && at(f, r + 2 * d) === null) out.push(sqName(f, r + 2 * d)); }
    for (const a of [-1, 1]) { const q = at(f + a, r + d); if (q && q[0] !== col) out.push(sqName(f + a, r + d)); else if (opts.attacks && q !== undefined) out.push(sqName(f + a, r + d)); }
  }
  return out;
}
