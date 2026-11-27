// merge generated puzzle files, re-verify every line with the engine, dedupe, write js/puzzles.js
const C = require('../js/engine.js')(); const fs = require('fs');
let all = []; for (const f of fs.readdirSync(__dirname).filter(f => /^pz\d+\.json$/.test(f))) all = all.concat(JSON.parse(fs.readFileSync(__dirname + '/' + f, 'utf8')));
const seen = new Set(), out = [];
for (const p of all) {
  const key = p.fen.split(' ').slice(0, 2).join(' '); if (seen.has(key)) continue;
  const pos = new C.Position(p.fen); let ok = true;
  for (const u of p.line) { const m = pos.findUci(u); if (!m) { ok = false; break; } pos.make(m); }
  if (!ok) continue;
  if (p.mate && !(pos.inCheck(pos.side) && pos.legalMoves().length === 0)) continue;
  seen.add(key);
  out.push({ id: 'z' + out.length, fen: p.fen, line: p.line, themes: p.themes, rating: p.rating, mate: p.mate });
}
out.sort((a, b) => a.rating - b.rating);
fs.writeFileSync(__dirname + '/../js/puzzles.js', '// Puzzles generated from engine self-play and verified move by move (see tools/genpuzzles.js).\nexport const PUZZLES = ' + JSON.stringify(out) + ';\n');
const t = {}; for (const p of out) for (const x of p.themes) t[x] = (t[x] || 0) + 1;
console.log(out.length, t);
