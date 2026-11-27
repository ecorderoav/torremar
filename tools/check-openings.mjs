// Checks the openings data: every line and trap is legal, and the engine agrees with the trap solutions.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const C = require('../js/engine.js')();
globalThis.window = { ChessCore: () => C };
const { OPENINGS, EXTRA_NAMES } = await import('../js/openings.js');
const { Game, sanLine } = await import('../js/rules.js');
let errors = 0; const err = (...a) => { errors++; console.log('ERROR', ...a); };
const split = s => s.trim().split(/\s+/);
for (const o of OPENINGS) {
  for (const l of o.lines) { try { const u = sanLine(split(l.moves)); const plies = u.length; for (const k of Object.keys(l.notes || {})) if (+k > plies) err(o.id, l.name, 'note beyond line', k); } catch (e) { err(o.id, l.name, e.message); } }
  for (const t of o.traps) {
    try {
      const pre = sanLine(split(t.moves)); const g = new Game(); pre.forEach(u => g.play(u));
      const side = g.turn;
      if (t.sol) {
        const sol = sanLine(split(t.sol), g.fen());
        const r = C.iterative(new C.Position(g.fen()), { time: 2500 });
        const g1 = new Game(g.fen()); g1.play(sol[0]); const r1 = C.iterative(new C.Position(g1.fen()), { time: 2500 });
        console.log(`${o.id} | ${t.title} | ${side} | sol ${sol[0]}:${-r1.score} best ${C.uci(r.move)}:${r.score}`);
        if (t.goal !== 'mate' && -r1.score < r.score - 40) err(o.id, t.title, 'solution is not the best move');
        if (t.goal === 'mate') { const g2 = new Game(g.fen()); sol.forEach(u => g2.play(u)); const ov = g2.over(); if (!ov || ov.reason !== 'jaque mate') err(o.id, t.title, 'not mate'); }
      }
      if (t.accept) {
        const acc = t.accept.map(a => g.sanToUci(a)); if (acc.some(x => !x)) err(o.id, t.title, 'accept illegal', t.accept);
        const sc = C.scoreMoves(new C.Position(g.fen()), 4);
        console.log(`${o.id} | ${t.title} | best ${sc.slice(0, 5).map(x => x.u + ':' + x.score).join(' ')} | accepted ${acc.map(u => u + ':' + (sc.find(x => x.u === u) || {}).score).join(' ')}`);
      }
    } catch (e) { err(o.id, t.title, e.message); }
  }
}
for (const [m] of EXTRA_NAMES) { try { sanLine(split(m)); } catch (e) { err('extra', m, e.message); } }
console.log('errors', errors);
