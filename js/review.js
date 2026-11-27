// Chess game review, in the spirit of chess.com: the engine analyses every position of the game in background workers,
// each move is classified (teoría, mejor, excelente, buena, imprecisión, error, oportunidad perdida, error grave, brillante),
// both players get an accuracy score, and the panel shows an evaluation graph, an eval bar and the best move on the board.

const C = window.ChessCore();
export const CLASSES = {
  brilliant: { name: 'Brillante', icon: '!!', color: '#1baca6' },
  best: { name: 'Mejor', icon: '★', color: '#81b64c' },
  excellent: { name: 'Excelente', icon: '✓', color: '#81b64c' },
  good: { name: 'Buena', icon: '✓', color: '#95af8a' },
  book: { name: 'Teoría', icon: '≡', color: '#a88865' },
  inaccuracy: { name: 'Imprecisión', icon: '?!', color: '#f0c03a' },
  mistake: { name: 'Error', icon: '?', color: '#e58f2a' },
  miss: { name: 'Oportunidad perdida', icon: '✕', color: '#ee6b55' },
  blunder: { name: 'Error grave', icon: '??', color: '#ca3431' }
};
export const ORDER = ['brilliant', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder'];
export const PHRASE = { brilliant: 'es una jugada brillante', best: 'es la mejor jugada', excellent: 'es excelente', good: 'es una buena jugada', book: 'es una jugada de teoría', inaccuracy: 'es una imprecisión', mistake: 'es un error', miss: 'deja escapar una oportunidad', blunder: 'es un error grave' };
const VAL = [0, 1, 3, 3, 5, 9, 0];

const winOf = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
const isMate = s => Math.abs(s) > C.MATE - 300;
const scoreCp = s => isMate(s) ? Math.sign(s) * 10000 : Math.max(-2000, Math.min(2000, s));
export function fmtEval(sw) { // white-POV score
  if (isMate(sw)) { const n = Math.ceil((C.MATE - Math.abs(sw)) / 2); return (sw > 0 ? '' : '-') + 'M' + Math.max(1, n); }
  const v = sw / 100; return (v > 0 ? '+' : '') + v.toFixed(Math.abs(v) >= 10 ? 0 : 1);
}

// ---------------- analysis (workers) ----------------
const WORKER_SRC = () => window.ChessCore.toString() + `
var C = ChessCore();
onmessage = function (e) {
  var d = e.data, pos = new C.Position();
  for (var i = 0; i < d.moves.length; i++) { var m = pos.findUci(d.moves[i]); if (!m) break; pos.make(m); }
  var legal = pos.legalMoves(), out = { id: d.id, ply: d.ply };
  if (!legal.length) { out.best = null; out.score = pos.inCheck() ? -C.MATE : 0; postMessage(out); return; }
  if (legal.length === 1) {
    pos.make(legal[0]); var l2 = pos.legalMoves();
    if (!l2.length) out.score = pos.inCheck() ? C.MATE - 1 : 0; else { var r2 = C.iterative(pos, { time: d.time, depth: d.depth }); out.score = -r2.score; }
    pos.unmake(); out.best = C.uci(legal[0]); postMessage(out); return;
  }
  var r = C.iterative(pos, { time: d.time, depth: d.depth });
  out.best = C.uci(r.move); out.score = r.score; out.depth = r.depth; postMessage(out);
};`;
export function analyze(movesUci, opts) {
  const n = movesUci.length, results = new Array(n + 1).fill(null);
  const nw = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
  let next = 0, done = 0, cancelled = false;
  const workers = [];
  const url = URL.createObjectURL(new Blob([WORKER_SRC()], { type: 'text/javascript' }));
  const finish = () => { workers.forEach(w => w.terminate()); URL.revokeObjectURL(url); };
  const feed = w => { if (cancelled) return; if (next > n) return; const ply = next++; w.postMessage({ id: ply, ply, moves: movesUci.slice(0, ply), time: opts.time || 320, depth: opts.depth || 14 }); };
  return {
    promise: new Promise(resolve => {
      for (let k = 0; k < nw; k++) {
        const w = new Worker(url); workers.push(w);
        w.onmessage = e => {
          if (cancelled) return;
          results[e.data.ply] = e.data; done++;
          if (opts.onProgress) opts.onProgress(done / (n + 1));
          if (done === n + 1) { finish(); resolve(classify(movesUci, results)); } else feed(w);
        };
        feed(w);
      }
    }),
    cancel() { cancelled = true; finish(); }
  };
}

function classify(moves, res) {
  const n = moves.length, pos = new C.Position();
  const side = i => (i % 2 === 0 ? 'w' : 'b'); // side to move in position i (games always start from the initial position)
  const W = res.map((r, i) => side(i) === 'w' ? r.score : -r.score); // white-POV scores
  const winW = W.map(s => isMate(s) ? (s > 0 ? 100 : 0) : winOf(scoreCp(s)));
  const out = { moves: [], W, winW, best: res.map(r => r.best), acc: { w: 0, b: 0 }, counts: { w: {}, b: {} } };
  const accs = { w: [], b: [] };
  let bookLine = true;
  for (let i = 0; i < n; i++) {
    const mover = side(i), u = moves[i];
    const before = mover === 'w' ? winW[i] : 100 - winW[i], after = mover === 'w' ? winW[i + 1] : 100 - winW[i + 1];
    const loss = Math.max(0, before - after);
    const m = pos.findUci(u), from = C.nameSq(u.slice(0, 2)), to = C.nameSq(u.slice(2, 4));
    const moved = Math.abs(pos.board[from]), captured = Math.abs(pos.board[to]);
    let cls;
    const key = moves.slice(0, i).join(' ');
    if (bookLine && i < 14 && C.BOOK[key] && C.BOOK[key].includes(u)) cls = 'book'; else bookLine = false;
    if (!cls) {
      if (u === res[i].best || loss < 0.6) {
        cls = 'best';
        // brilliant: the best move leaves a real piece hanging (the engine's reply takes it) and the position stays good
        const reply = res[i + 1] && res[i + 1].best;
        if (reply && reply.slice(2, 4) === u.slice(2, 4) && VAL[moved] >= 3 && VAL[moved] > VAL[captured] + 1 && after >= 45 && before < 97) cls = 'brilliant';
      } else if (loss <= 2) cls = 'excellent';
      else if (loss <= 5) cls = 'good';
      else if (loss <= 10) cls = 'inaccuracy';
      else if (loss <= 20) cls = 'mistake';
      else cls = 'blunder';
      // already decided games: small slips are not mistakes
      if (['inaccuracy', 'mistake', 'blunder'].includes(cls) && ((before > 97 && after > 90) || (before < 3 && after < 10))) cls = 'good';
      // the rival had just blundered and this move does not punish it
      const prev = out.moves[i - 1];
      if (prev && ['mistake', 'blunder'].includes(prev.cls) && ['mistake', 'blunder'].includes(cls) && before > 60) cls = 'miss';
    }
    const acc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
    accs[mover].push(cls === 'book' ? 100 : acc);
    out.counts[mover][cls] = (out.counts[mover][cls] || 0) + 1;
    out.moves.push({ ply: i + 1, uci: u, cls, loss, best: res[i].best, before, after });
    if (m) pos.make(m);
  }
  for (const c of ['w', 'b']) out.acc[c] = accs[c].length ? accs[c].reduce((a, b) => a + b, 0) / accs[c].length : 100;
  return out;
}

