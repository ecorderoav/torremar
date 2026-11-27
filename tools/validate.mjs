import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const C = require('../js/engine.js')();
globalThis.window = { ChessCore: () => C };
const { UNITS, generate } = await import('../js/course.js');
const { pieceTargets, fenToMap } = await import('../js/board.js');
let errors = 0; const err = (...a) => { errors++; console.log('ERROR', ...a); };
const hasKings = f => /K/.test(f.split(' ')[0]) && /k/.test(f.split(' ')[0]);
const uci = m => C.uci(m);
function legalU(pos) { return pos.legalMoves().map(uci); }
function isMateAfter(pos, u) { const m = pos.findUci(u); pos.make(m); const r = pos.inCheck(pos.side) && pos.legalMoves().length === 0; pos.unmake(); return r; }
for (const u of UNITS) for (const l of u.lessons) for (const it of l.items) {
  if (it.gen) { for (let k = 0; k < 30; k++) { const g = generate(it, { puzzle: () => ({}) }); if (!g) err(l.id, 'gen failed', JSON.stringify(it)); } continue; }
  const tag = `${l.id} [${it.t}] ${it.q || it.title}`;
  if (it.fen) {
    if (hasKings(it.fen)) {
      let pos; try { pos = new C.Position(it.fen); } catch (e) { err(tag, 'bad fen'); continue; }
      // the side not to move must not be in check
      if (pos.inCheck(-pos.side)) err(tag, 'side not to move is in check');
      if (it.t === 'move') {
        const L = legalU(pos);
        if (it.accept) for (const a of it.accept) { const ok = a.endsWith('*') ? L.some(x => x.startsWith(a.slice(0, 4))) : L.includes(a) || L.includes(a + 'q'); if (!ok) err(tag, 'accept not legal', a, L.join(' ')); }
        if (it.goal === 'mate' && it.line) { const p = new C.Position(it.fen); for (const x of it.line) { const m = p.findUci(x); if (!m) break; p.make(m); } if (!(p.inCheck(p.side) && p.legalMoves().length === 0)) err(tag, 'line does not end in mate'); }
        else if (it.goal === 'mate') { const ms = L.filter(x => isMateAfter(pos, x)); if (!ms.length) err(tag, 'no mate'); else console.log('  mates', tag, ms.join(' ')); }
        if (it.goal === 'check') { const cs = L.filter(x => { const m = pos.findUci(x); pos.make(m); const c = pos.inCheck(pos.side); pos.unmake(); return c; }); if (!cs.length) err(tag, 'no check'); else console.log('  checks', tag, cs.join(' ')); }
        if (it.goal === 'legal') console.log('  legal', tag, L.join(' '));
        if (it.line) { const p = new C.Position(it.fen); for (const x of it.line) { const m = p.findUci(x); if (!m) { err(tag, 'line illegal', x); break; } p.make(m); } }
        if (it.accept && it.accept.length && !it.line) {
          // show the engine's opinion of the accepted moves vs the best move
          const sc = C.scoreMoves(new C.Position(it.fen), 4); const best = sc[0];
          console.log('  eval', tag, 'best', best.u, best.score, '| accepted', it.accept.map(a => { const s = sc.find(x => x.u.startsWith(a.replace('*', ''))); return a + ':' + (s ? s.score : '?'); }).join(' '));
        }
      }
      if (it.t === 'quiz' && /¿Es jaque mate\?|mate o ahogado/.test(it.q)) {
        const mate = pos.inCheck(pos.side) && pos.legalMoves().length === 0, stale = !pos.inCheck(pos.side) && pos.legalMoves().length === 0;
        const expect = /ahogado/.test(it.q) ? (mate ? 0 : stale ? 1 : -1) : (mate ? 0 : 1);
        if (expect !== it.answer) err(tag, 'quiz answer wrong', { mate, stale });
      }
      if (it.t === 'tap' && /jaque/.test(it.q)) { console.log('  incheck', tag, pos.inCheck(pos.side)); }
      if (it.t === 'tap' && /rey blanco puede ir/.test(it.q)) { const L = legalU(pos).map(x => x.slice(2, 4)).sort(); if (L.join() !== [...it.targets].sort().join()) err(tag, 'king targets differ', L.join()); }
    } else if (it.t === 'move') {
      const map = fenToMap(it.fen);
      for (const a of it.accept || []) { const from = a.slice(0, 2), to = a.slice(2, 4); if (!pieceTargets(map, from).includes(to)) err(tag, 'free accept illegal', a); }
    }
  }
  if (it.t === 'play') { const pos = new C.Position(it.fen); console.log('  play', tag, 'eval', C.iterative(pos, { depth: 6 }).score); }
  if (it.t === 'quiz' && (it.answer == null || it.answer >= it.options.length)) err(tag, 'answer index');
  if (it.t === 'tap' && it.fen && !hasKings(it.fen) && it.from) { /* generated */ }
}
// pastor defence: what the engine thinks of every black move
{ const p = new C.Position('r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3'); console.log('pastor', C.scoreMoves(p, 4).slice(0, 8).map(x => x.u + ':' + x.score).join(' ')); }
console.log('errors', errors);
