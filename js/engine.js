function ChessCore() {
  'use strict';
  const WHITE = 1, BLACK = -1;
  const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
  const N_OFF = [33, 31, 18, 14, -33, -31, -18, -14];
  const B_OFF = [17, 15, -17, -15];
  const R_OFF = [16, -16, 1, -1];
  const K_OFF = [17, 15, -17, -15, 16, -16, 1, -1];
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const F_CAP = 1, F_DOUBLE = 2, F_EP = 4, F_CASTLE = 8;
  const MATE = 30000, INF = 32000;
  const PIECE_CHARS = ' pnbrqk';

  // ---------- Zobrist (two 32-bit halves) ----------
  let seed = 0x9e3779b9;
  function rnd() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; }
  const zLo = [], zHi = [];
  for (let p = 0; p < 13; p++) {
    zLo.push(new Int32Array(128)); zHi.push(new Int32Array(128));
    for (let s = 0; s < 128; s++) { zLo[p][s] = rnd(); zHi[p][s] = rnd(); }
  }
  const zSideLo = rnd(), zSideHi = rnd();
  const zCastLo = new Int32Array(16), zCastHi = new Int32Array(16);
  for (let i = 0; i < 16; i++) { zCastLo[i] = rnd(); zCastHi[i] = rnd(); }
  const zEpLo = new Int32Array(8), zEpHi = new Int32Array(8);
  for (let i = 0; i < 8; i++) { zEpLo[i] = rnd(); zEpHi[i] = rnd(); }

  const castleMask = new Int8Array(128).fill(15);
  castleMask[0] = 13; castleMask[7] = 14; castleMask[4] = 12;
  castleMask[112] = 7; castleMask[119] = 11; castleMask[116] = 3;

  function sqName(sq) { return 'abcdefgh'[sq & 7] + ((sq >> 4) + 1); }
  function nameSq(n) { return (n.charCodeAt(1) - 49) * 16 + (n.charCodeAt(0) - 97); }
  function mFrom(m) { return m & 127; }
  function mTo(m) { return (m >> 7) & 127; }
  function mPromo(m) { return (m >> 14) & 7; }
  function mFlags(m) { return m >> 17; }
  function mk(from, to, promo, flags) { return from | (to << 7) | (promo << 14) | (flags << 17); }
  function uci(m) { const p = mPromo(m); return sqName(mFrom(m)) + sqName(mTo(m)) + (p ? PIECE_CHARS[p] : ''); }

  class Position {
    constructor(fen) {
      this.board = new Int8Array(128);
      this.stack = [];
      this.hashes = [];
      this.load(fen || START_FEN);
    }
    load(fen) {
      const b = this.board; b.fill(0);
      const parts = fen.trim().split(/\s+/);
      let r = 7, f = 0;
      for (const ch of parts[0]) {
        if (ch === '/') { r--; f = 0; continue; }
        if (ch >= '1' && ch <= '8') { f += +ch; continue; }
        const lower = ch.toLowerCase();
        const t = PIECE_CHARS.indexOf(lower);
        const c = ch === lower ? BLACK : WHITE;
        b[r * 16 + f] = t * c;
        if (t === KING) { if (c === WHITE) this.wk = r * 16 + f; else this.bk = r * 16 + f; }
        f++;
      }
      this.side = parts[1] === 'b' ? BLACK : WHITE;
      this.castling = 0;
      const cs = parts[2] || '-';
      if (cs.includes('K')) this.castling |= 1;
      if (cs.includes('Q')) this.castling |= 2;
      if (cs.includes('k')) this.castling |= 4;
      if (cs.includes('q')) this.castling |= 8;
      this.ep = (parts[3] && parts[3] !== '-') ? nameSq(parts[3]) : -1;
      this.halfmove = parseInt(parts[4] || '0', 10);
      this.fullmove = parseInt(parts[5] || '1', 10);
      this.stack = [];
      this.computeHash();
      this.hashes = [this.hashLo];
    }
    computeHash() {
      let lo = 0, hi = 0;
      for (let s = 0; s < 128; s++) {
        if (s & 0x88) { s += 7; continue; }
        const p = this.board[s];
        if (p) { lo ^= zLo[p + 6][s]; hi ^= zHi[p + 6][s]; }
      }
      if (this.side === BLACK) { lo ^= zSideLo; hi ^= zSideHi; }
      lo ^= zCastLo[this.castling]; hi ^= zCastHi[this.castling];
      if (this.ep >= 0) { lo ^= zEpLo[this.ep & 7]; hi ^= zEpHi[this.ep & 7]; }
      this.hashLo = lo; this.hashHi = hi;
    }
    fen() {
      let s = '';
      for (let r = 7; r >= 0; r--) {
        let empty = 0;
        for (let f = 0; f < 8; f++) {
          const p = this.board[r * 16 + f];
          if (!p) { empty++; continue; }
          if (empty) { s += empty; empty = 0; }
          const ch = PIECE_CHARS[Math.abs(p)];
          s += p > 0 ? ch.toUpperCase() : ch;
        }
        if (empty) s += empty;
        if (r) s += '/';
      }
      let cs = '';
      if (this.castling & 1) cs += 'K';
      if (this.castling & 2) cs += 'Q';
      if (this.castling & 4) cs += 'k';
      if (this.castling & 8) cs += 'q';
      return s + ' ' + (this.side === WHITE ? 'w' : 'b') + ' ' + (cs || '-') + ' ' +
        (this.ep >= 0 ? sqName(this.ep) : '-') + ' ' + this.halfmove + ' ' + this.fullmove;
    }
    attacked(sq, by) {
      const b = this.board;
      if (by === WHITE) {
        let t = sq - 15; if (!(t & 0x88) && b[t] === PAWN) return true;
        t = sq - 17; if (!(t & 0x88) && b[t] === PAWN) return true;
      } else {
        let t = sq + 15; if (!(t & 0x88) && b[t] === -PAWN) return true;
        t = sq + 17; if (!(t & 0x88) && b[t] === -PAWN) return true;
      }
      const kn = KNIGHT * by, ki = KING * by;
      for (let i = 0; i < 8; i++) {
        let t = sq + N_OFF[i]; if (!(t & 0x88) && b[t] === kn) return true;
        t = sq + K_OFF[i]; if (!(t & 0x88) && b[t] === ki) return true;
      }
      const bi = BISHOP * by, ro = ROOK * by, qu = QUEEN * by;
      for (let i = 0; i < 4; i++) {
        const o = B_OFF[i];
        let t = sq + o;
        while (!(t & 0x88)) {
          const p = b[t];
          if (p) { if (p === bi || p === qu) return true; break; }
          t += o;
        }
        const o2 = R_OFF[i];
        t = sq + o2;
        while (!(t & 0x88)) {
          const p = b[t];
          if (p) { if (p === ro || p === qu) return true; break; }
          t += o2;
        }
      }
      return false;
    }
    inCheck(side) {
      side = side || this.side;
      return this.attacked(side === WHITE ? this.wk : this.bk, -side);
    }
    genMoves(capsOnly) {
      const b = this.board, side = this.side, out = [];
      for (let sq = 0; sq < 128; sq++) {
        if (sq & 0x88) { sq += 7; continue; }
        const p = b[sq];
        if (!p || (p > 0) !== (side > 0)) continue;
        const t = p * side;
        if (t === PAWN) {
          const dir = 16 * side, rank = sq >> 4;
          const promoRank = side === WHITE ? 6 : 1, startRank = side === WHITE ? 1 : 6;
          const to = sq + dir;
          if (!b[to]) {
            if (rank === promoRank) {
              out.push(mk(sq, to, QUEEN, 0));
              if (!capsOnly) { out.push(mk(sq, to, KNIGHT, 0), mk(sq, to, ROOK, 0), mk(sq, to, BISHOP, 0)); }
            } else if (!capsOnly) {
              out.push(mk(sq, to, 0, 0));
              if (rank === startRank && !b[to + dir]) out.push(mk(sq, to + dir, 0, F_DOUBLE));
            }
          }
          for (let k = -1; k <= 1; k += 2) {
            const c = to + k;
            if (c & 0x88) continue;
            if (b[c] && (b[c] > 0) !== (side > 0)) {
              if (rank === promoRank) {
                out.push(mk(sq, c, QUEEN, F_CAP));
                if (!capsOnly) out.push(mk(sq, c, KNIGHT, F_CAP), mk(sq, c, ROOK, F_CAP), mk(sq, c, BISHOP, F_CAP));
              } else out.push(mk(sq, c, 0, F_CAP));
            } else if (c === this.ep) {
              out.push(mk(sq, c, 0, F_CAP | F_EP));
            }
          }
        } else if (t === KNIGHT || t === KING) {
          const offs = t === KNIGHT ? N_OFF : K_OFF;
          for (let i = 0; i < 8; i++) {
            const to = sq + offs[i];
            if (to & 0x88) continue;
            const q = b[to];
            if (!q) { if (!capsOnly) out.push(mk(sq, to, 0, 0)); }
            else if ((q > 0) !== (side > 0)) out.push(mk(sq, to, 0, F_CAP));
          }
          if (t === KING && !capsOnly) {
            if (side === WHITE && sq === 4) {
              if ((this.castling & 1) && !b[5] && !b[6] && b[7] === ROOK &&
                !this.attacked(4, BLACK) && !this.attacked(5, BLACK) && !this.attacked(6, BLACK))
                out.push(mk(4, 6, 0, F_CASTLE));
              if ((this.castling & 2) && !b[3] && !b[2] && !b[1] && b[0] === ROOK &&
                !this.attacked(4, BLACK) && !this.attacked(3, BLACK) && !this.attacked(2, BLACK))
                out.push(mk(4, 2, 0, F_CASTLE));
            } else if (side === BLACK && sq === 116) {
              if ((this.castling & 4) && !b[117] && !b[118] && b[119] === -ROOK &&
                !this.attacked(116, WHITE) && !this.attacked(117, WHITE) && !this.attacked(118, WHITE))
                out.push(mk(116, 118, 0, F_CASTLE));
              if ((this.castling & 8) && !b[115] && !b[114] && !b[113] && b[112] === -ROOK &&
                !this.attacked(116, WHITE) && !this.attacked(115, WHITE) && !this.attacked(114, WHITE))
                out.push(mk(116, 114, 0, F_CASTLE));
            }
          }
        } else {
          const offs = t === BISHOP ? B_OFF : t === ROOK ? R_OFF : K_OFF;
          for (let i = 0; i < offs.length; i++) {
            const o = offs[i];
            let to = sq + o;
            while (!(to & 0x88)) {
              const q = b[to];
              if (!q) { if (!capsOnly) out.push(mk(sq, to, 0, 0)); }
              else { if ((q > 0) !== (side > 0)) out.push(mk(sq, to, 0, F_CAP)); break; }
              to += o;
            }
          }
        }
      }
      return out;
    }
    // returns false (and restores) if the move leaves own king in check
    make(m) {
      const b = this.board, side = this.side;
      const from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, flags = m >> 17;
      const piece = b[from];
      let capSq = to, captured = b[to];
      if (flags & F_EP) { capSq = to - 16 * side; captured = b[capSq]; }
      this.stack.push({ m, captured, capSq, castling: this.castling, ep: this.ep, halfmove: this.halfmove, lo: this.hashLo, hi: this.hashHi });
      let lo = this.hashLo, hi = this.hashHi;
      lo ^= zLo[piece + 6][from]; hi ^= zHi[piece + 6][from];
      if (captured) { lo ^= zLo[captured + 6][capSq]; hi ^= zHi[captured + 6][capSq]; b[capSq] = 0; }
      const placed = promo ? promo * side : piece;
      b[to] = placed; b[from] = 0;
      lo ^= zLo[placed + 6][to]; hi ^= zHi[placed + 6][to];
      if (flags & F_CASTLE) {
        let rf, rt;
        if (to > from) { rf = from + 3; rt = from + 1; } else { rf = from - 4; rt = from - 1; }
        const rook = b[rf];
        b[rt] = rook; b[rf] = 0;
        lo ^= zLo[rook + 6][rf] ^ zLo[rook + 6][rt]; hi ^= zHi[rook + 6][rf] ^ zHi[rook + 6][rt];
      }
      if (piece === KING) this.wk = to; else if (piece === -KING) this.bk = to;
      lo ^= zCastLo[this.castling]; hi ^= zCastHi[this.castling];
      this.castling &= castleMask[from] & castleMask[to];
      lo ^= zCastLo[this.castling]; hi ^= zCastHi[this.castling];
      if (this.ep >= 0) { lo ^= zEpLo[this.ep & 7]; hi ^= zEpHi[this.ep & 7]; }
      this.ep = (flags & F_DOUBLE) ? from + 16 * side : -1;
      if (this.ep >= 0) { lo ^= zEpLo[this.ep & 7]; hi ^= zEpHi[this.ep & 7]; }
      this.halfmove = (captured || piece === PAWN || piece === -PAWN) ? 0 : this.halfmove + 1;
      if (side === BLACK) this.fullmove++;
      this.side = -side;
      lo ^= zSideLo; hi ^= zSideHi;
      this.hashLo = lo; this.hashHi = hi;
      this.hashes.push(lo);
      if (this.attacked(side === WHITE ? this.wk : this.bk, -side)) { this.unmake(); return false; }
      return true;
    }
    unmake() {
      const u = this.stack.pop();
      const b = this.board, m = u.m;
      const from = m & 127, to = (m >> 7) & 127, promo = (m >> 14) & 7, flags = m >> 17;
      this.side = -this.side;
      const side = this.side;
      const piece = promo ? PAWN * side : b[to];
      b[from] = piece; b[to] = 0;
      if (u.captured) b[u.capSq] = u.captured;
      if (flags & F_CASTLE) {
        let rf, rt;
        if (to > from) { rf = from + 3; rt = from + 1; } else { rf = from - 4; rt = from - 1; }
        b[rf] = b[rt]; b[rt] = 0;
      }
      if (piece === KING) this.wk = from; else if (piece === -KING) this.bk = from;
      this.castling = u.castling; this.ep = u.ep; this.halfmove = u.halfmove;
      if (side === BLACK) this.fullmove--;
      this.hashLo = u.lo; this.hashHi = u.hi;
      this.hashes.pop();
    }
    makeNull() {
      this.stack.push({ m: 0, ep: this.ep, halfmove: this.halfmove, lo: this.hashLo, hi: this.hashHi, isNull: true });
      let lo = this.hashLo, hi = this.hashHi;
      if (this.ep >= 0) { lo ^= zEpLo[this.ep & 7]; hi ^= zEpHi[this.ep & 7]; }
      this.ep = -1; this.halfmove++;
      this.side = -this.side; lo ^= zSideLo; hi ^= zSideHi;
      this.hashLo = lo; this.hashHi = hi; this.hashes.push(lo);
    }
    unmakeNull() {
      const u = this.stack.pop();
      this.side = -this.side; this.ep = u.ep; this.halfmove = u.halfmove;
      this.hashLo = u.lo; this.hashHi = u.hi; this.hashes.pop();
    }
    legalMoves() {
      const res = [];
      for (const m of this.genMoves(false)) { if (this.make(m)) { this.unmake(); res.push(m); } }
      return res;
    }
    repetitions() {
      // how many times the current position occurred (including now)
      const h = this.hashLo, n = this.hashes.length;
      let count = 0;
      for (let i = n - 1; i >= 0 && i >= n - 1 - this.halfmove; i -= 2) if (this.hashes[i] === h) count++;
      return count;
    }
    insufficientMaterial() {
      const minors = [];
      for (let s = 0; s < 128; s++) {
        if (s & 0x88) { s += 7; continue; }
        const t = Math.abs(this.board[s]);
        if (!t || t === KING) continue;
        if (t === PAWN || t === ROOK || t === QUEEN) return false;
        minors.push({ t, color: ((s >> 4) + (s & 7)) & 1 });
      }
      if (minors.length <= 1) return true;
      if (minors.every(x => x.t === BISHOP) && minors.every(x => x.color === minors[0].color)) return true;
      return false;
    }
    san(m, legal) {
      legal = legal || this.legalMoves();
      const from = mFrom(m), to = mTo(m), flags = mFlags(m), promo = mPromo(m);
      const t = Math.abs(this.board[from]);
      let s;
      if (flags & F_CASTLE) s = (to & 7) === 6 ? 'O-O' : 'O-O-O';
      else {
        const L = ' PNBRQK'[t];
        if (t === PAWN) {
          s = (flags & F_CAP) ? 'abcdefgh'[from & 7] + 'x' : '';
          s += sqName(to);
          if (promo) s += '=' + ' PNBRQK'[promo];
        } else {
          let amb = false, sameFile = false, sameRank = false;
          for (const o of legal) {
            if (o === m || mTo(o) !== to || mFrom(o) === from) continue;
            if (Math.abs(this.board[mFrom(o)]) !== t) continue;
            amb = true;
            if ((mFrom(o) & 7) === (from & 7)) sameFile = true;
            if ((mFrom(o) >> 4) === (from >> 4)) sameRank = true;
          }
          let d = '';
          if (amb) {
            if (!sameFile) d = 'abcdefgh'[from & 7];
            else if (!sameRank) d = String((from >> 4) + 1);
            else d = sqName(from);
          }
          s = L + d + ((flags & F_CAP) ? 'x' : '') + sqName(to);
        }
      }
      this.make(m);
      if (this.inCheck()) s += this.legalMoves().length ? '+' : '#';
      this.unmake();
      return s;
    }
    findUci(u) {
      for (const m of this.legalMoves()) if (uci(m) === u) return m;
      return 0;
    }
  }

  function perft(pos, depth) {
    if (depth === 0) return 1;
    let n = 0;
    const moves = pos.genMoves(false);
    for (const m of moves) {
      if (!pos.make(m)) continue;
      n += depth === 1 ? 1 : perft(pos, depth - 1);
      pos.unmake();
    }
    return n;
  }

  // ---------- Evaluation ----------
  const VAL = [0, 100, 320, 330, 500, 900, 0];
  const PST_SRC = {
    1: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    2: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    3: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    4: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    5: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    6: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
    7: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50]
  };
  // PST[type][0x88 square] for white; black uses mirrored square
  const PSTW = [], PSTB = [];
  for (let t = 1; t <= 7; t++) {
    PSTW[t] = new Int16Array(128); PSTB[t] = new Int16Array(128);
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      PSTW[t][r * 16 + f] = PST_SRC[t][(7 - r) * 8 + f];
      PSTB[t][r * 16 + f] = PST_SRC[t][r * 8 + f];
    }
  }
  function centerDist(sq) {
    const f = sq & 7, r = sq >> 4;
    return Math.max(3 - f, f - 4) + Math.max(3 - r, r - 4);
  }

  function evaluate(pos) {
    const b = pos.board;
    let mg = 0, kingMgW = 0, kingEgW = 0, kingMgB = 0, kingEgB = 0;
    let phase = 0, wB = 0, bB = 0, wMat = 0, bMat = 0, wPawns = 0, bPawns = 0;
    const wPawnFiles = new Int8Array(8), bPawnFiles = new Int8Array(8);
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s];
      if (!p) continue;
      if (p > 0) {
        if (p === KING) { kingMgW = PSTW[6][s]; kingEgW = PSTW[7][s]; continue; }
        mg += VAL[p] + PSTW[p][s];
        if (p === PAWN) { wPawns++; wPawnFiles[s & 7]++; } else wMat += VAL[p];
        if (p === BISHOP) wB++;
      } else {
        const t = -p;
        if (t === KING) { kingMgB = PSTB[6][s]; kingEgB = PSTB[7][s]; continue; }
        mg -= VAL[t] + PSTB[t][s];
        if (t === PAWN) { bPawns++; bPawnFiles[s & 7]++; } else bMat += VAL[t];
        if (t === BISHOP) bB++;
      }
      const t = Math.abs(p);
      phase += t === KNIGHT || t === BISHOP ? 1 : t === ROOK ? 2 : t === QUEEN ? 4 : 0;
    }
    if (phase > 24) phase = 24;
    let score = mg + ((kingMgW - kingMgB) * phase + (kingEgW - kingEgB) * (24 - phase)) / 24;
    if (wB >= 2) score += 30;
    if (bB >= 2) score -= 30;
    for (let f = 0; f < 8; f++) {
      if (wPawnFiles[f] > 1) score -= 12 * (wPawnFiles[f] - 1);
      if (bPawnFiles[f] > 1) score += 12 * (bPawnFiles[f] - 1);
    }
    // Mop-up: help the winning side drive the lone king to the edge
    const diff = (wMat + wPawns * 100) - (bMat + bPawns * 100);
    if (phase < 10 && Math.abs(diff) >= 300) {
      const winnerK = diff > 0 ? pos.wk : pos.bk, loserK = diff > 0 ? pos.bk : pos.wk;
      const kd = Math.abs((winnerK & 7) - (loserK & 7)) + Math.abs((winnerK >> 4) - (loserK >> 4));
      const bonus = centerDist(loserK) * 12 + (14 - kd) * 5;
      score += diff > 0 ? bonus : -bonus;
    }
    return (score | 0) * pos.side + 8;
  }

  // ---------- Search ----------
  const TT_BITS = 19, TT_SIZE = 1 << TT_BITS, TT_MASK = TT_SIZE - 1;
  const ttKey = new Int32Array(TT_SIZE), ttMove = new Int32Array(TT_SIZE), ttScore = new Int32Array(TT_SIZE);
  const ttDepth = new Int8Array(TT_SIZE), ttFlag = new Int8Array(TT_SIZE);
  const T_EXACT = 1, T_LOWER = 2, T_UPPER = 3;

  function Searcher(pos) {
    this.pos = pos;
    this.nodes = 0;
    this.stop = false;
    this.deadline = Infinity;
    this.killers = [];
    for (let i = 0; i < 128; i++) this.killers.push([0, 0]);
    this.history = new Int32Array(13 * 128);
  }
  Searcher.prototype.timeCheck = function () {
    if ((++this.nodes & 2047) === 0 && Date.now() > this.deadline) this.stop = true;
  };
  Searcher.prototype.orderScores = function (moves, ttm, ply) {
    const b = this.pos.board, sc = new Int32Array(moves.length);
    const k = this.killers[ply] || [0, 0];
    for (let i = 0; i < moves.length; i++) {
      const m = moves[i];
      if (m === ttm) { sc[i] = 2000000; continue; }
      const fl = m >> 17;
      if (fl & F_CAP) {
        const victim = (fl & F_EP) ? PAWN : Math.abs(b[(m >> 7) & 127]);
        sc[i] = 1000000 + VAL[victim] * 10 - Math.abs(b[m & 127]);
      } else if ((m >> 14) & 7) sc[i] = 900000;
      else if (m === k[0]) sc[i] = 800000;
      else if (m === k[1]) sc[i] = 700000;
      else sc[i] = this.history[(b[m & 127] + 6) * 128 + ((m >> 7) & 127)];
    }
    return sc;
  };
  function pickNext(moves, sc, i) {
    let best = i;
    for (let j = i + 1; j < moves.length; j++) if (sc[j] > sc[best]) best = j;
    if (best !== i) {
      const tm = moves[i]; moves[i] = moves[best]; moves[best] = tm;
      const ts = sc[i]; sc[i] = sc[best]; sc[best] = ts;
    }
    return moves[i];
  }
  Searcher.prototype.quiesce = function (alpha, beta, ply) {
    this.timeCheck();
    if (this.stop) return 0;
    const pos = this.pos;
    const stand = evaluate(pos);
    if (ply >= 100) return stand;
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    const moves = pos.genMoves(true);
    const sc = this.orderScores(moves, 0, ply);
    for (let i = 0; i < moves.length; i++) {
      const m = pickNext(moves, sc, i);
      if (!pos.make(m)) continue;
      const score = -this.quiesce(-beta, -alpha, ply + 1);
      pos.unmake();
      if (this.stop) return 0;
      if (score > alpha) { alpha = score; if (score >= beta) return score; }
    }
    return alpha;
  };
  Searcher.prototype.hasPieces = function (side) {
    const b = this.pos.board;
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s] * side;
      if (p > PAWN && p < KING) return true;
    }
    return false;
  };
  Searcher.prototype.search = function (depth, alpha, beta, ply, nullOk) {
    const pos = this.pos;
    this.timeCheck();
    if (this.stop) return 0;
    if (ply > 0) {
      if (pos.halfmove >= 100 || pos.repetitions() > 1) return 0;
      // mate distance pruning
      if (alpha < -MATE + ply) alpha = -MATE + ply;
      if (beta > MATE - ply - 1) beta = MATE - ply - 1;
      if (alpha >= beta) return alpha;
    }
    const inCheck = pos.inCheck();
    if (inCheck) depth++;
    if (depth <= 0) return this.quiesce(alpha, beta, ply);
    if (ply >= 100) return evaluate(pos);

    const idx = pos.hashLo & TT_MASK;
    let ttm = 0;
    if (ttKey[idx] === pos.hashHi) {
      ttm = ttMove[idx];
      if (ply > 0 && ttDepth[idx] >= depth) {
        let s = ttScore[idx];
        if (s > MATE - 200) s -= ply; else if (s < -MATE + 200) s += ply;
        const f = ttFlag[idx];
        if (f === T_EXACT) return s;
        if (f === T_LOWER && s >= beta) return s;
        if (f === T_UPPER && s <= alpha) return s;
      }
    }
    const pvNode = beta - alpha > 1;
    if (nullOk && !pvNode && !inCheck && depth >= 3 && this.hasPieces(pos.side) && evaluate(pos) >= beta) {
      pos.makeNull();
      const s = -this.search(depth - 3, -beta, -beta + 1, ply + 1, false);
      pos.unmakeNull();
      if (this.stop) return 0;
      if (s >= beta) return beta;
    }

    const moves = pos.genMoves(false);
    const sc = this.orderScores(moves, ttm, ply);
    let legal = 0, best = -INF, bestMove = 0;
    const alphaOrig = alpha;
    for (let i = 0; i < moves.length; i++) {
      const m = pickNext(moves, sc, i);
      if (!pos.make(m)) continue;
      legal++;
      let score;
      const quiet = !((m >> 17) & F_CAP) && !((m >> 14) & 7);
      if (legal === 1) score = -this.search(depth - 1, -beta, -alpha, ply + 1, true);
      else {
        let red = 0;
        if (depth >= 3 && legal > 3 && quiet && !inCheck && !pos.inCheck()) red = legal > 8 ? 2 : 1;
        score = -this.search(depth - 1 - red, -alpha - 1, -alpha, ply + 1, true);
        if (score > alpha && (red || score < beta)) score = -this.search(depth - 1, -beta, -alpha, ply + 1, true);
      }
      pos.unmake();
      if (this.stop) return 0;
      if (score > best) {
        best = score; bestMove = m;
        if (score > alpha) {
          alpha = score;
          if (ply === 0) { this.rootBest = m; this.rootScore = score; }
          if (alpha >= beta) {
            if (quiet) {
              const k = this.killers[ply];
              if (k && k[0] !== m) { k[1] = k[0]; k[0] = m; }
              this.history[(pos.board[m & 127] + 6) * 128 + ((m >> 7) & 127)] += depth * depth;
            }
            break;
          }
        }
      }
    }
    if (!legal) return inCheck ? -MATE + ply : 0;
    let store = best;
    if (store > MATE - 200) store += ply; else if (store < -MATE + 200) store -= ply;
    ttKey[idx] = pos.hashHi; ttMove[idx] = bestMove; ttScore[idx] = store; ttDepth[idx] = depth;
    ttFlag[idx] = best <= alphaOrig ? T_UPPER : best >= beta ? T_LOWER : T_EXACT;
    return best;
  };

  function iterative(pos, opts) {
    const s = new Searcher(pos);
    const start = Date.now();
    s.deadline = opts.time ? start + opts.time : Infinity;
    const maxDepth = opts.depth || 64;
    let best = 0, bestScore = 0, reached = 0;
    const legal = pos.legalMoves();
    if (legal.length === 1) return { move: legal[0], score: 0, depth: 0, nodes: 0 };
    for (let d = 1; d <= maxDepth; d++) {
      s.rootBest = 0;
      const score = s.search(d, -INF, INF, 0, false);
      if (s.stop) { if (s.rootBest && d > 1) best = s.rootBest; break; }
      best = s.rootBest || best; bestScore = score; reached = d;
      if (Math.abs(score) > MATE - 100) break;
      if (opts.time && Date.now() - start > opts.time * 0.55) break;
    }
    if (!best) best = legal[0];
    return { move: best, score: bestScore, depth: reached, nodes: s.nodes };
  }

  // every legal move with its score at a fixed depth (used by the puzzle generator and the trainer)
  function scoreMoves(pos, depth) {
    const s = new Searcher(pos); s.deadline = Infinity;
    const out = [];
    for (const m of pos.legalMoves()) { pos.make(m); const v = -s.search(depth - 1, -INF, INF, 1, true); pos.unmake(); out.push({ m, u: uci(m), score: v }); }
    out.sort((a, b) => b.score - a.score);
    return out;
  }

  // Weaker play: score every root move at a fixed depth, add noise
  function noisyChoice(pos, opts) {
    const legal = pos.legalMoves();
    if (legal.length === 1) return { move: legal[0], score: 0, depth: 0 };
    if (opts.blunder && Math.random() < opts.blunder) {
      return { move: legal[(Math.random() * legal.length) | 0], score: 0, depth: 0 };
    }
    const s = new Searcher(pos);
    let best = 0, bestVal = -Infinity;
    for (const m of legal) {
      pos.make(m);
      let v = -s.search(opts.depth - 1, -INF, INF, 1, true);
      pos.unmake();
      const g = (Math.random() + Math.random() + Math.random() - 1.5) * 2 * opts.noise;
      if (v + g > bestVal) { bestVal = v + g; best = m; }
    }
    return { move: best, score: bestVal | 0, depth: opts.depth };
  }

  const BOOK = {
    '': ['e2e4', 'e2e4', 'd2d4', 'd2d4', 'c2c4', 'g1f3'],
    'e2e4': ['e7e5', 'e7e5', 'c7c5', 'c7c5', 'e7e6', 'c7c6'],
    'd2d4': ['d7d5', 'g8f6', 'g8f6', 'e7e6'],
    'c2c4': ['e7e5', 'g8f6', 'c7c5'],
    'g1f3': ['d7d5', 'g8f6'],
    'e2e4 e7e5': ['g1f3', 'g1f3', 'b1c3', 'f1c4'],
    'e2e4 e7e5 g1f3': ['b8c6', 'b8c6', 'g8f6'],
    'e2e4 e7e5 g1f3 b8c6': ['f1b5', 'f1c4', 'd2d4'],
    'e2e4 c7c5': ['g1f3', 'b1c3'],
    'e2e4 c7c5 g1f3': ['d7d6', 'b8c6', 'e7e6'],
    'e2e4 e7e6': ['d2d4'],
    'e2e4 e7e6 d2d4': ['d7d5'],
    'e2e4 c7c6': ['d2d4'],
    'e2e4 c7c6 d2d4': ['d7d5'],
    'd2d4 d7d5': ['c2c4', 'g1f3'],
    'd2d4 d7d5 c2c4': ['e7e6', 'c7c6', 'd5c4'],
    'd2d4 g8f6': ['c2c4', 'g1f3'],
    'd2d4 g8f6 c2c4': ['e7e6', 'g7g6'],
    'c2c4 e7e5': ['b1c3', 'g2g3'],
    'g1f3 d7d5': ['d2d4', 'g2g3'],
    'g1f3 g8f6': ['c2c4', 'd2d4']
  };

  function chooseMove(moveList, level) {
    const pos = new Position();
    for (const u of moveList) { const m = pos.findUci(u); if (!m) break; pos.make(m); }
    const key = moveList.join(' ');
    if (level.book && BOOK[key] && Math.random() < level.book) {
      const opts = BOOK[key];
      const u = opts[(Math.random() * opts.length) | 0];
      if (pos.findUci(u)) return { move: u, score: 0, depth: 0, book: true };
    }
    let r;
    if (level.noise) r = noisyChoice(pos, level);
    else r = iterative(pos, level);
    return { move: uci(r.move), score: r.score, depth: r.depth, nodes: r.nodes };
  }

  return {
    WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, START_FEN,
    F_CAP, F_DOUBLE, F_EP, F_CASTLE,
    Position, perft, evaluate, iterative, chooseMove, scoreMoves, uci, sqName, nameSq, BOOK, MATE,
    mFrom, mTo, mPromo, mFlags
  };
}
if (typeof module !== 'undefined') module.exports = ChessCore;
