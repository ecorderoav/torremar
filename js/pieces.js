// Original piece set (shapes drawn for Escaque), shaded like a modern online board, plus the arrow helper.
const SHAPES = {
  p: `<path d="M37 49 h26 c-1 13 5 20 11 26 h-48 c6-6 12-13 11-26 Z"/>
      <rect x="35" y="43" width="30" height="8" rx="4"/>
      <circle cx="50" cy="31" r="12.5"/>
      <rect x="23" y="75" width="54" height="11" rx="4"/>`,
  r: `<path d="M34 72 L36 40 H64 L66 72 Z"/>
      <rect x="26" y="70" width="48" height="8" rx="2.5"/>
      <rect x="22" y="77" width="56" height="10" rx="3.5"/>
      <rect x="29" y="33" width="42" height="8" rx="2.5"/>
      <path d="M28 34 V17 H37 V23 H45.5 V17 H54.5 V23 H63 V17 H72 V34 Z"/>
      <path d="M36 50 H64 M35.5 61 H64.5" fill="none" stroke="{D}" stroke-width="2.4"/>`,
  b: `<path d="M38 78 C40 70 42 63 43.5 57 H56.5 C58 63 60 70 62 78 Z"/>
      <rect x="35" y="52" width="30" height="7" rx="3.5"/>
      <path d="M50 15 C38 26 33 36 36 45 C38 51 62 51 64 45 C67 36 62 26 50 15 Z"/>
      <circle cx="50" cy="12" r="4.8"/>
      <rect x="23" y="77" width="54" height="10" rx="3.5"/>
      <path d="M54.5 26 L45.5 38.5" fill="none" stroke="{D}" stroke-width="2.6" stroke-linecap="round"/>`,
  n: `<path d="M31 79 C33 70 38 62 43 57 C37 58 30 60 24 60 C19 60 16 56 17 51 C18 46 22 42 27 37 C32 31 37 26 43 21 L47 11 L53 19 C63 23 70 34 71 47 C72 60 70 70 69 79 Z"/>
      <rect x="23" y="77" width="54" height="10" rx="3.5"/>
      <circle cx="39" cy="31" r="2.8" fill="{D}" stroke="none"/>
      <path d="M57 25 C64 33 67 45 66 58 C65.5 66 65 72 64.5 77" fill="none" stroke="{D}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M21 52 l3 -1" fill="none" stroke="{D}" stroke-width="2.4" stroke-linecap="round"/>`,
  q: `<path d="M30 78 L23 37 L36.5 57 L37.5 28 L46 55 L50 24 L54 55 L62.5 28 L63.5 57 L77 37 L70 78 Z"/>
      <circle cx="23" cy="33" r="4.6"/><circle cx="37.5" cy="24.5" r="4.6"/><circle cx="50" cy="20" r="4.6"/>
      <circle cx="62.5" cy="24.5" r="4.6"/><circle cx="77" cy="33" r="4.6"/>
      <rect x="23" y="77" width="54" height="10" rx="3.5"/>
      <path d="M31 70 Q50 64 69 70" fill="none" stroke="{D}" stroke-width="2.4"/>`,
  k: `<path d="M30 78 C28 66 21 56 25 48 C29 40 42 41 50 52 C58 41 71 40 75 48 C79 56 72 66 70 78 Z"/>
      <path d="M50 52 C43 42 43 34 50 29 C57 34 57 42 50 52 Z"/>
      <path d="M47 8 H53 V14 H59 V20 H53 V27 H47 V20 H41 V14 H47 Z"/>
      <rect x="23" y="77" width="54" height="10" rx="3.5"/>
      <path d="M31 69 Q50 62 69 69" fill="none" stroke="{D}" stroke-width="2.4"/>`
};

let installed = false;
export function installPieces() {
  if (installed) return; installed = true;
  const sym = (c) => Object.entries(SHAPES).map(([t, body]) => {
    const D = c === 'w' ? '#3b3632' : '#a8a29a';
    return `<symbol id="pc-${c}${t}" viewBox="0 0 100 100"><g fill="url(#pc-grad-${c})" stroke="${c === 'w' ? '#2b2622' : '#0e0c0b'}" stroke-width="3.2" stroke-linejoin="round">${body.replace(/\{D\}/g, D)}</g>` +
      `<g fill="none" stroke="${c === 'w' ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.16)'}" stroke-width="2" stroke-linecap="round"><path d="${HILITE[t]}"/></g></symbol>`;
  }).join('');
  const div = document.createElement('div');
  div.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  div.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg"><defs>
    <linearGradient id="pc-grad-w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f1efea"/><stop offset="1" stop-color="#cfcac2"/></linearGradient>
    <linearGradient id="pc-grad-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#66625d"/><stop offset=".5" stop-color="#3a3734"/><stop offset="1" stop-color="#1d1b19"/></linearGradient>
    ${sym('w')}${sym('b')}</defs></svg>`;
  document.body.prepend(div);
}
// small light strokes that give each piece a glossy edge
const HILITE = { p: 'M44 26 Q46 22 50 21.5', r: 'M33 21 V30', b: 'M45 26 Q47 21 50 18.5', n: 'M45 17 L47.5 13', q: 'M28 41 L33 63', k: 'M30 52 Q32 46 38 45' };
export function pieceSVG(code, cls) { const c = code[0], t = code[1].toLowerCase(); return `<svg class="pc ${cls || ''}" viewBox="0 0 100 100" aria-hidden="true"><use href="#pc-${c}${t}"/></svg>`; }
export const PIECE_NAMES = { k: 'rey', q: 'dama', r: 'torre', b: 'alfil', n: 'caballo', p: 'peón' };
// Arrow outline polygon between two square centres (units = squares). Knight moves get an L-shaped arrow.
export function arrowPolygon(a, b, opt) {
  opt = opt || {};
  const h = (opt.w || 0.2) / 2, hw = (opt.hw || 0.52) / 2, HL = opt.hl || 0.44;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const adx = Math.abs(Math.round(dx)), ady = Math.abs(Math.round(dy));
  const knight = (adx === 1 && ady === 2) || (adx === 2 && ady === 1);
  const add = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k];
  const unit = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; };
  if (!knight) {
    const u = unit(a, b), n = [-u[1], u[0]], S = add(b, u, -HL);
    return [add(a, n, h), add(S, n, h), add(S, n, hw), b, add(S, n, -hw), add(S, n, -h), add(a, n, -h)];
  }
  const c = ady === 2 ? [a[0], b[1]] : [b[0], a[1]];
  const u1 = unit(a, c), n1 = [-u1[1], u1[0]], u2 = unit(c, b), n2 = [-u2[1], u2[0]], S = add(b, u2, -HL);
  const cl = add(add(c, n1, h), n2, h), cr = add(add(c, n1, -h), n2, -h);
  return [add(a, n1, h), cl, add(S, n2, h), add(S, n2, hw), b, add(S, n2, -hw), add(S, n2, -h), cr, add(a, n1, -h)];
}
