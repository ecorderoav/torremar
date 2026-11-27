// Thin layer over the engine for the UI: legal moves by square, SAN, game state; a "free" mode for lesson boards
// without kings; and a Web Worker for engine searches so the page never freezes.
import { fenToMap, mapToFen, pieceTargets } from './board.js';
export const C = window.ChessCore();
const VAL = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };

export class Game {
  constructor(fen) { this.startFen = fen || C.START_FEN; this.pos = new C.Position(this.startFen); this.hist = []; this.free = false; }
  get turn() { return this.pos.side === C.WHITE ? 'w' : 'b'; }
  fen() { return this.pos.fen(); }
  map() { return fenToMap(this.pos.fen()); }
  legal() { return this.pos.legalMoves(); }
  legalFrom(sq) { const out = []; for (const m of this.legal()) if (C.sqName(C.mFrom(m)) === sq) { const t = C.sqName(C.mTo(m)); if (!out.includes(t)) out.push(t); } return out; }
  isPromotion(from, to) { return this.legal().some(m => C.sqName(C.mFrom(m)) === from && C.sqName(C.mTo(m)) === to && C.mPromo(m)); }
  find(u) { return this.pos.findUci(u); }
  // play a move given as uci (promotion letter optional, defaults to queen)
  play(u) {
    let m = this.pos.findUci(u);
    if (!m && u.length === 4) m = this.pos.findUci(u + 'q');
    if (!m) return null;
    const legal = this.legal(), san = this.pos.san(m, legal), flags = C.mFlags(m);
    const captured = (flags & C.F_CAP) ? true : false;
    this.pos.make(m);
    const uci = C.uci(m), check = this.pos.inCheck(this.pos.side), any = this.legal().length > 0;
    const r = { uci, san, from: uci.slice(0, 2), to: uci.slice(2, 4), promo: uci[4] || null, captured, castle: !!(flags & C.F_CASTLE), ep: !!(flags & C.F_EP), check, mate: check && !any, stalemate: !check && !any };
    this.hist.push(r);
    return r;
  }
  // SAN with English letters (e4, Nf3, O-O, exd5, e8=Q, Bb5+) to uci, or null if it is not legal here
  sanToUci(san) {
    const clean = x => x.replace(/[+#!?]/g, '').replace(/0/g, 'O');
    const want = clean(san), legal = this.legal();
    for (const m of legal) if (clean(this.pos.san(m, legal)) === want) return C.uci(m);
    return null;
  }
  playSan(san) { const u = this.sanToUci(san); return u ? this.play(u) : null; }
  undo() { if (!this.hist.length) return; this.pos.unmake(); this.hist.pop(); }
  inCheck() { return this.pos.inCheck(this.pos.side); }
  kingSq(side) { const s = (side || this.turn) === 'w' ? this.pos.wk : this.pos.bk; return C.sqName(s); }
  over() {
    const any = this.legal().length > 0;
    if (!any) return this.inCheck() ? { result: this.turn === 'w' ? '0-1' : '1-0', reason: 'jaque mate' } : { result: '½-½', reason: 'ahogado' };
    if (this.pos.halfmove >= 100) return { result: '½-½', reason: 'regla de las 50 jugadas' };
    if (this.pos.repetitions() >= 2) return { result: '½-½', reason: 'triple repetición' };
    if (this.pos.insufficientMaterial()) return { result: '½-½', reason: 'material insuficiente' };
    return null;
  }
  material() { const m = this.map(); let w = 0, b = 0; for (const p of Object.values(m)) { if (p[0] === 'w') w += VAL[p[1]]; else b += VAL[p[1]]; } return { w, b }; }
  mates() { const out = []; for (const m of this.legal()) { this.pos.make(m); const mate = this.pos.inCheck(this.pos.side) && this.pos.legalMoves().length === 0; this.pos.unmake(); if (mate) out.push(C.uci(m)); } return out; }
  checks() { const out = []; for (const m of this.legal()) { this.pos.make(m); if (this.pos.inCheck(this.pos.side)) out.push(C.uci(m)); this.pos.unmake(); } return out; }
}
// boards without kings: pieces move by their rules, no check, side to move stays the same (lesson boards)
export class FreeGame {
  constructor(fen) { this.startFen = fen; this.m = fenToMap(fen); this.side = fen.split(' ')[1] || 'w'; this.hist = []; this.free = true; }
  get turn() { return this.side; }
  fen() { return mapToFen(this.m, this.side); }
  map() { return { ...this.m }; }
  legalFrom(sq) { const p = this.m[sq]; if (!p || p[0] !== this.side) return []; return pieceTargets(this.m, sq); }
  isPromotion(from, to) { const p = this.m[from]; return p && p[1] === 'P' && (to[1] === '8' || to[1] === '1'); }
  play(u) {
    const from = u.slice(0, 2), to = u.slice(2, 4), p = this.m[from];
    if (!p || !this.legalFrom(from).includes(to)) return null;
    const captured = !!this.m[to]; delete this.m[from];
    const promo = this.isPromotionPiece(p, to) ? (u[4] || 'q') : null;
    this.m[to] = promo ? p[0] + promo.toUpperCase() : p;
    const r = { uci: from + to + (promo || ''), san: from + (captured ? 'x' : '-') + to, from, to, promo, captured, check: false, mate: false };
    this.hist.push(r); return r;
  }
  isPromotionPiece(p, to) { return p[1] === 'P' && (to[1] === '8' || to[1] === '1'); }
  undo() { /* lessons rebuild the board instead */ }
  inCheck() { return false; }
  over() { return null; }
  mates() { return []; } checks() { return []; }
}
export const hasKings = fen => /K/.test(fen.split(' ')[0]) && /k/.test(fen.split(' ')[0]);
export const makeGame = fen => hasKings(fen) ? new Game(fen) : new FreeGame(fen);

// ---------------- engine worker ----------------
let worker = null, seq = 0; const waiting = new Map();
function getWorker() {
  if (worker) return worker;
  const src = window.ChessCore.toString() + `
var C = ChessCore();
onmessage = function (e) {
  var d = e.data, r;
  try {
    if (d.kind === 'choose') r = C.chooseMove(d.moves, d.level);
    else {
      var pos = new C.Position(d.fen);
      for (var i = 0; i < (d.moves || []).length; i++) { var m = pos.findUci(d.moves[i]); if (!m) break; pos.make(m); }
      if (d.kind === 'best') { var x = C.iterative(pos, { time: d.time || 500, depth: d.depth || 64 }); r = { move: C.uci(x.move), score: x.score, depth: x.depth }; }
      else if (d.kind === 'scores') { r = C.scoreMoves(pos, d.depth || 4).map(function (s) { return { u: s.u, score: s.score }; }); }
    }
  } catch (err) { r = { error: String(err) }; }
  postMessage({ id: d.id, r: r });
};`;
  worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
  worker.onmessage = e => { const w = waiting.get(e.data.id); if (w) { waiting.delete(e.data.id); w(e.data.r); } };
  return worker;
}
export function engine(req) {
  return new Promise(res => {
    const id = ++seq; waiting.set(id, res);
    try { getWorker().postMessage({ ...req, id }); }
    catch (e) {
      // no workers available: search on the main thread
      waiting.delete(id);
      setTimeout(() => {
        if (req.kind === 'choose') return res(C.chooseMove(req.moves, req.level));
        const pos = new C.Position(req.fen); for (const u of req.moves || []) { const m = pos.findUci(u); if (!m) break; pos.make(m); }
        const x = C.iterative(pos, { time: Math.min(req.time || 500, 400) }); res({ move: C.uci(x.move), score: x.score });
      }, 20);
    }
  });
}
export const MATE = C.MATE;
// a list of SAN moves from a start position to uci (throws on an illegal move: used to check the data)
export function sanLine(sans, fen) {
  const g = new Game(fen); const out = [];
  for (const s of sans) { const u = g.sanToUci(s); if (!u) throw new Error('Jugada ilegal ' + s + ' tras ' + out.join(' ')); g.play(u); out.push(u); }
  return out;
}
