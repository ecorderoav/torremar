// Profile pictures and banners: photos from Lorem Picsum (free Unsplash photos: landscapes, animals, nature),
// a random one by seed, or a picture the player uploads (resized and stored as a small data URL).
export const ANIMALS = [237, 1025, 1074, 1084, 1024, 1062, 219, 40, 169, 200, 593, 433, 582, 1003, 1020, 1069];
export const LANDSCAPES = [10, 11, 13, 15, 16, 17, 28, 29, 1015, 1016, 1018, 1019, 1036, 1039, 1043, 1044, 1050, 1051, 1056, 1057];
const BASE = 'https://picsum.photos';
// value forms: 'p:237' (photo id), 's:word' (random photo by seed), 'data:image/…' (upload)
export function imgUrl(v, w = 128, h = w) {
  if (!v) return '';
  if (v.startsWith('data:') || v.startsWith('https://')) return v;
  if (v.startsWith('p:')) return `${BASE}/id/${v.slice(2)}/${w}/${h}`;
  if (v.startsWith('s:')) return `${BASE}/seed/${encodeURIComponent(v.slice(2))}/${w}/${h}`;
  return '';
}
export const randomSeed = () => 's:' + Math.random().toString(36).slice(2, 9);
export const randomAvatar = () => Math.random() < 0.5 ? 'p:' + ANIMALS[(Math.random() * ANIMALS.length) | 0] : 'p:' + LANDSCAPES[(Math.random() * LANDSCAPES.length) | 0];
export const randomBanner = () => 'p:' + LANDSCAPES[(Math.random() * LANDSCAPES.length) | 0];
// coloured initial, used while a photo loads or if it fails
const COLS = ['#81b64c', '#2f8fb3', '#c46b2d', '#8f6fd8', '#d4a72c', '#d65151', '#2fb5a3'];
export function initialAvatar(name) {
  const n = (name || '?').trim(), c = COLS[[...n].reduce((a, ch) => a + ch.charCodeAt(0), 0) % COLS.length];
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="${c}"/><text x="20" y="27" font-family="Arial,sans-serif" font-weight="700" font-size="20" fill="#fff" text-anchor="middle">${(n[0] || '?').toUpperCase().replace(/[<&>]/g, '')}</text></svg>`)}`;
}
// <img> markup with fallback to the initial
export function avatarImg(v, name, cls = 'av', size = 128) {
  const fb = initialAvatar(name);
  const src = imgUrl(v, size) || fb;
  return `<img class="${cls}" src="${src}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${fb}'">`;
}
// resize an uploaded file to a square jpeg data URL
export function fileToAvatar(file, size = 160) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = size;
        const s = Math.min(im.width, im.height), g = c.getContext('2d');
        g.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, size, size);
        res(c.toDataURL('image/jpeg', 0.82));
      };
      im.onerror = rej; im.src = r.result;
    };
    r.onerror = rej; r.readAsDataURL(file);
  });
}
export function fileToBanner(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => { const W = 900, H = 240, c = document.createElement('canvas'); c.width = W; c.height = H; const sc = Math.max(W / im.width, H / im.height), w = im.width * sc, h = im.height * sc; c.getContext('2d').drawImage(im, (W - w) / 2, (H - h) / 2, w, h); res(c.toDataURL('image/jpeg', 0.78)); }; im.onerror = rej; im.src = r.result; };
    r.onerror = rej; r.readAsDataURL(file);
  });
}
export const COUNTRIES = [['', 'Sin país'], ['ES', 'España'], ['MX', 'México'], ['AR', 'Argentina'], ['CO', 'Colombia'], ['CL', 'Chile'], ['PE', 'Perú'], ['VE', 'Venezuela'], ['UY', 'Uruguay'], ['EC', 'Ecuador'], ['US', 'Estados Unidos'], ['GB', 'Reino Unido'], ['FR', 'Francia'], ['DE', 'Alemania'], ['IT', 'Italia'], ['PT', 'Portugal'], ['BR', 'Brasil']];
export const flag = cc => cc && cc.length === 2 ? String.fromCodePoint(...[...cc.toUpperCase()].map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65)) : '';
