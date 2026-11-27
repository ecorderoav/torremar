// Offline puzzle generator: noisy self-play, find positions right after a blunder where exactly one move wins,
// extract the forcing line, tag themes, rate. Usage: node genpuzzles.js <games> <out.json> [seed]
const C = require('../js/engine.js')();
const fs = require('fs');
const N = +process.argv[2] || 50, OUT = process.argv[3] || 'puzzles.json';
const LEVELS = [{ depth: 1, noise: 250, blunder: 0.25 }, { depth: 2, noise: 120, blunder: 0.1 }, { depth: 2, noise: 60, blunder: 0.06 }, { depth: 3, noise: 45, blunder: 0.05 }, { depth: 3, noise: 25, blunder: 0.03, book: 0.5 }];
const VAL = [0, 100, 300, 310, 500, 900, 0];
const MATE = C.MATE, isMate = s => Math.abs(s) > MATE - 100;
const mateIn = s => Math.ceil((MATE - s) / 2);
function material(pos, side) { let s = 0; for (let sq = 0; sq < 128; sq++) { if (sq & 0x88) continue; const p = pos.board[sq]; if (p) s += Math.sign(p) * VAL[Math.abs(p)]; } return s * side; }
const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : [];
const seen = new Set(out.map(p => p.fen.split(' ').slice(0, 4).join(' ')));
function bestOf(pos, d) { const sm = C.scoreMoves(pos, d); return sm; }
function forkTargets(pos, sq, solverSide) {
  // pieces of value >= 300 (or the king) attacked by the piece standing on sq
  let n = 0;
  const opp = -solverSide;
  if (pos.inCheck(opp) && pos.attacked((opp === C.WHITE ? pos.wk : pos.bk), solverSide)) n++;
  if (pos.inCheck(opp)) { /* null move not allowed in check: count captures via a copy with side flipped */ }
  const fen = pos.fen().split(' '); fen[1] = solverSide === C.WHITE ? 'w' : 'b'; fen[3] = '-';
  let q; try { q = new C.Position(fen.join(' ')); } catch (e) { return n; }
  for (const m of q.genMoves(true)) { if (C.mFrom(m) !== sq) continue; const t = Math.abs(q.board[C.mTo(m)]); if (VAL[t] >= 300) n++; }
  return n;
}
function analyse(pos, moves) {
  const side = pos.side, start = material(pos, side);
  const sm = bestOf(pos, 5); if (sm.length < 2) return null;
  const b1 = sm[0].score, b2 = sm[1].score;
  let kind;
  if (isMate(b1) && b1 > 0) { const n = mateIn(b1); if (n > 3) return null; if (n >= 2 && isMate(b2) && b2 > 0 && mateIn(b2) <= n) return null; kind = 'mate'; }
  else if (b1 >= 250 && b1 - b2 >= 220 && b2 <= 150) kind = 'material';
  else return null;
  const line = [], p = new C.Position(pos.fen());
  let solverMoves = 0, first = null;
  for (;;) {
    const sm2 = solverMoves === 0 ? sm : bestOf(p, 5);
    if (!sm2.length) return null;
    const m = sm2[0];
    if (solverMoves > 0 && kind === 'material' && sm2.length > 1 && m.score - sm2[1].score < 150) return null; // not unique
    if (solverMoves > 0 && kind === 'mate' && !(isMate(m.score) && m.score > 0)) return null;
    line.push(m.u); p.make(p.findUci(m.u)); solverMoves++;
    if (!first) first = { u: m.u, to: C.mTo(m.m), cap: !!(C.mFlags(m.m) & C.F_CAP), check: p.inCheck(p.side) };
    const replies = p.legalMoves();
    if (!replies.length) { if (p.inCheck(p.side)) return { line, kind: 'mate', mate: solverMoves, first, start }; return null; }
    if (kind === 'material') {
      const gain = material(p, side) - start;
      const opp = bestOf(p, 4);
      if (gain >= 200 && -opp[0].score >= 200) return { line, kind, first, start, gain };
    }
    if (solverMoves >= 3) return null;
    const rep = bestOf(p, 4)[0]; line.push(rep.u); p.make(p.findUci(rep.u));
  }
}
let g = 0, t0 = Date.now();
for (; g < N; g++) {
  const lw = LEVELS[(Math.random() * LEVELS.length) | 0], lb = LEVELS[(Math.random() * LEVELS.length) | 0];
  const pos = new C.Position(), moves = [];
  let prevEval = 0;
  for (let ply = 0; ply < 110; ply++) {
    const legal = pos.legalMoves(); if (!legal.length || pos.halfmove >= 60 || pos.insufficientMaterial()) break;
    const e = legal.length === 1 ? prevEval * -1 : C.iterative(pos, { depth: 4 }).score;
    if (ply >= 6 && e >= 200 && prevEval > -150 && !isMate(prevEval)) {
      const key = pos.fen().split(' ').slice(0, 4).join(' ');
      if (!seen.has(key)) {
        seen.add(key);
        const r = analyse(pos, moves);
        if (r) {
          const p2 = new C.Position(pos.fen()); p2.make(p2.findUci(r.first.u));
          const themes = [];
          if (r.kind === 'mate') { themes.push('mate', 'mateIn' + r.mate); }
          else {
            const n1 = r.line.length;
            if (n1 === 1 && r.first.cap) themes.push('hanging');
            const fk = forkTargets(p2, r.first.to, pos.side);
            if (fk >= 2 && !r.first.cap) themes.push('fork');
            if (r.first.check && !themes.includes('fork')) themes.push('check');
            if (!themes.length) themes.push('advantage');
          }
          const solver = (r.line.length + 1) / 2;
          let rating = r.kind === 'mate' ? [0, 650, 1150, 1500][r.mate] : [0, 750, 1150, 1500][solver];
          if (!r.first.cap && !r.first.check) rating += 150;
          rating += ((Math.random() * 160) | 0) - 80;
          out.push({ id: 'p' + out.length, fen: pos.fen(), line: r.line, themes, rating, mate: r.kind === 'mate' ? r.mate : 0 });
        }
      }
    }
    const lv = pos.side === C.WHITE ? lw : lb;
    const r = C.chooseMove(moves, lv);
    moves.push(r.move); pos.make(pos.findUci(r.move));
    prevEval = e;
  }
  if (g % 10 === 9) { fs.writeFileSync(OUT, JSON.stringify(out)); console.log(`games ${g + 1}, puzzles ${out.length}, ${((Date.now() - t0) / 1000) | 0}s`); }
}
fs.writeFileSync(OUT, JSON.stringify(out));
console.log('done', out.length);
