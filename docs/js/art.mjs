// ドット絵。すべてコードで描く。画像ファイルは使わない
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + .5) / 16;
export const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const hash = (x, y = 0) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), m = (p, q, t) => p + (q - p) * t; return m(m(hash(i, j), hash(i + 1, j), a), m(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
export const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1, y * 2.1) * .3 + noise(x * 4.3, y * 4.3) * .15;
// 色の列は中身の文字列で覚える。配列そのものをキーにすると、その場で書いた配列の数だけ増え続ける
const cache = new Map(), pal = r => { const k = r.join(); let p = cache.get(k); if (!p) cache.set(k, p = r.map(rgb)); return p; };
/** 0〜1の明るさを色の列へ。境目は4×4の点の模様でつなぐ */
export const pick = (ramp, t, x, y, d = .9) => { const p = pal(ramp); return p[Math.max(0, Math.min(p.length - 1, Math.floor(t * (p.length - 1) + (bayer(x, y) - .5) * d + .5)))]; };
export function paint(w, h, f) {
  const [c, g] = canvas(w, h), im = g.createImageData(c.width, c.height), d = im.data;
  for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) { const p = f(x, y); if (p) { d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = p[3] ?? 255; } }
  g.putImageData(im, 0, 0); return c;
}
const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
/** 光の当たった球。葉、月、実などに使う */
function ball(g, cx, cy, r, ramp, rough = 0, seed = 0) {
  const c = paint(r * 2 + 4, r * 2 + 4, (x, y) => { const dx = x - r - 2, dy = y - r - 2, d = Math.hypot(dx, dy), e = r - (rough ? noise(x / 3 + seed, y / 3) * rough : 0); if (d > e) return; return pick(ramp, .5 - (dx * .5 + dy) / r * .42 + (rough ? (noise(x / 3.2 + seed * 7, y / 2.6) - .5) * .5 : 0), x, y); });
  g.drawImage(c, cx - r - 2 | 0, cy - r - 2 | 0);
}

export const INK = '#1b0f3a';
export const THEMES = [
  { sky: ['#1766b4', '#2590cc', '#48bcd6', '#86dcd2', '#c6f0c4', '#fff6bc'], far: ['#4fb3bf', '#74ccc4', '#a2e2c8'], mid: ['#1f7f86', '#2fa383', '#62c878'], top: ['#f6ff94', '#bdee3e', '#6fc52e', '#2c8a44'], soil: ['#34134a', '#4d1f5c', '#6e2f68', '#974a72'], chip: '#c9708a', light: '#fff2a0' },
  { sky: ['#2a1160', '#561c84', '#9a2a90', '#e2467e', '#ff8258', '#ffcc62'], far: ['#8a2c86', '#b04088', '#d85f86'], mid: ['#3e1660', '#5a2076', '#843080'], top: ['#fff0a8', '#ffb84e', '#d86a3c', '#80305a'], soil: ['#1d0a34', '#32124a', '#4e1e5e', '#742f68'], chip: '#c4528a', light: '#ffd070' },
  { sky: ['#060820', '#0c1238', '#172254', '#263a78', '#40609c', '#6890b4'], far: ['#16245a', '#22366e', '#365088'], mid: ['#0a1030', '#121c48', '#1e2d64'], top: ['#ffffff', '#cdd2f2', '#8b94cc', '#4c5494'], soil: ['#0d0f2c', '#181c44', '#262c60', '#3a427e'], chip: '#c89a3c', light: '#ffd86a' },
];
const DAWN = ['#3f3f9a', '#7d58b6', '#d474a8', '#ff9c84', '#ffd08a', '#fff2c0'];

// 主人公「ポチ」────────────────────
const BODY = [
  '.....rr.....',
  '.....rR.....',
  '....kkkk....',
  '..kkyyyykk..',
  '.kywwyyyyyk.',
  '.kywyyyyyyk.',
  'kyyyeyyeyyyk',
  'kyyyeyyeyyyk',
  'kypyyyyyypyk',
  'kooyyyyyyook',
  '.kooooooook.',
  '..kkkkkkkk..',
];
const FEET = [['..kk....kk..'], ['.kk....kk...'], ['...kk.kk....'], ['....kk..kk..']];
const COLORS = {
  hero: { y: '#ffdc3a', o: '#f39a1e', w: '#fffbd8', p: '#ff7d62', r: '#ff3b5c', R: '#a81444', k: INK, e: INK },
  mid: { y: '#f8bf2c', o: '#d97a1c', w: '#ffe894', p: '#ee6450', r: '#d82c54', R: '#8a1040', k: INK, e: INK },
  back: { y: '#dd9422', o: '#ad5620', w: '#f8bc50', p: '#c84c44', r: '#aa2050', R: '#6c0c3a', k: INK, e: INK },
  dark: { y: '#24174a', o: '#190f36', w: '#30205c', p: '#24174a', r: '#5a1238', R: '#3a0c2c', k: '#120a28', e: '#ffec96' },
  gold: { y: '#ffcf4a', o: '#b8761a', w: '#ffffff', p: '#ffec9a', r: '#ffffff', R: '#d8a434', k: '#3c2008', e: '#3c2008' },
};
const sprites = new Map();
/** 歩きのコマ f、まばたき blink、向き dir */
export function pochi(kind, f = 0, blink = false, dir = 1) {
  const key = kind + f + blink + dir; if (sprites.has(key)) return sprites.get(key);
  const P = COLORS[kind], rows = [...BODY, ...FEET[f]].map((r, y) => blink && y === 6 ? r.replaceAll('e', 'y') : r), C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));
  const c = paint(12, 13, (x, y) => { let q = x; if (y >= 4 && y < 9) { q = x - (dir > 0 ? 1 : -1); if (q < 1 || q > 10 || x < 2 || x > 9) q = x; } return C[rows[y][dir > 0 ? q : 11 - q]]; });
  sprites.set(key, c); return c;
}
/** 書きかけで止まった記録。行ごとにずれ、色も化ける */
export function bug(f) {
  const key = 'bug' + f; if (sprites.has(key)) return sprites.get(key);
  const src = pochi('hero', f & 1), d = src.getContext('2d').getImageData(0, 0, 12, 13).data, col = ['#ff3bd0', '#29f0ff', '#7a2cff', '#ffffff'].map(rgb);
  const c = paint(18, 13, (x, y) => { const s = Math.floor(hash(y >> 1, f) * 7) - 3, q = x - 3 - s; if (q < 0 || q > 11) return; const i = (y * 12 + q) * 4; if (!d[i + 3]) return; return d[i] < 60 ? [27, 15, 58] : col[Math.floor(hash(y >> 1, f + 9) * 3.4)]; });
  sprites.set(key, c); return c;
}

// 向かいあうゲーム機 ──────────────────
const MACHINE = { cable: [['#ff8a70', '#f0405a', '#b01e52', '#6c1048'], ['#8af0dc', '#2cc0b8', '#14808e', '#0c4c68']], box: [['#fff6b8', '#ffc83a', '#d08018', '#7a4214'], ['#ffffff', '#ccd2ea', '#8a90bc', '#4c4e82']] };
export const MW = 92, MH = 116, SCREEN = [14, 14, 64, 46];
export function machine(kind, side) {
  const [hi, base, low, deep] = MACHINE[kind][side], [c, g] = canvas(MW, MH), R = 9;
  const inside = (x, y, x0, y0, w, h, r) => { const dx = Math.max(x0 + r - x, x - (x0 + w - 1 - r), 0), dy = Math.max(y0 + r - y, y - (y0 + h - 1 - r), 0); return x >= x0 && y >= y0 && x < x0 + w && y < y0 + h && dx * dx + dy * dy <= r * r + 1; };
  g.drawImage(paint(MW, MH, (x, y) => {
    if (!inside(x, y, 0, 0, MW, MH + 12, R)) return; if (!inside(x, y, 2, 2, MW - 4, MH + 8, R - 2)) return rgb(INK);
    if (x < 5 || y < 5) return rgb(hi); if (x > MW - 9) return rgb(x > MW - 5 ? deep : low);
    return pick([low, base, base, hi], .62 - (x + y - 80) / 330, x, y, 1.2);
  }), 0, 0);
  rect(g, 8, 8, 76, 58, INK); rect(g, 9, 9, 74, 56, '#3a3266'); rect(g, 9, 9, 74, 1, '#6c62a0'); rect(g, SCREEN[0] - 1, SCREEN[1] - 1, SCREEN[2] + 2, SCREEN[3] + 2, INK);
  // 十字キー、A・Bボタン、スピーカー
  const plus = (dx, dy, k) => { rect(g, 14 + dx, 82 + dy, 21, 7, k); rect(g, 21 + dx, 75 + dy, 7, 21, k); }; plus(0, 2, deep); plus(0, 0, INK); rect(g, 22, 76, 5, 1, '#6c62a0'); rect(g, 15, 83, 6, 1, '#6c62a0');
  for (const [x, y] of [[52, 86], [67, 78]]) { ball(g, x + 5, y + 7, 7, [deep, deep]); ball(g, x + 5, y + 5, 7, side ^ kind === 'box' ? ['#5a1a6a', '#b03a9a', '#ff8ac8'] : ['#1b3a8a', '#3a78e0', '#a0dcff']); }
  for (let i = 0; i < 5; i++) for (let k = 0; k < 7; k++) rect(g, 56 + i * 5 - k * 1.2, 101 + k * 2, 2, 2, deep);
  return c;
}
/** 銀行。柱と破風のある石の建物。中央の窓が画面になる */
export function bank(side) {
  const [c, g] = canvas(MW, MH + 14), S = ['#565e9e', '#8b94cc', '#c4caee', '#ffffff'], y0 = 14;
  const stone = (x, y, w, h, t = .7) => g.drawImage(paint(w, h, (a, b) => a === 0 || b === 0 ? rgb(S[3]) : a === w - 1 || b === h - 1 ? rgb(S[0]) : pick(S, t - a / w * .35 + (noise(a / 5 + x, b / 5 + y) - .5) * .2, a, b)), x, y);
  rect(g, 4, 30, MW - 8, MH, INK);
  for (let y = 0; y < 26; y++) { const h = y * 1.85 | 0; rect(g, 46 - h - 2, y0 - 14 + y, h * 2 + 4, 1, INK); if (y > 1) { rect(g, 46 - h + 1, y0 - 14 + y, h * 2 - 2, 1, y > 22 ? S[2] : S[1]); rect(g, 46 - h + 1, y0 - 14 + y, 3, 1, S[3]); } }
  ball(g, 46, 17, 7, ['#7a4214', '#d89020', '#ffd84a', '#fffbd0']); rect(g, 45, 13, 2, 9, '#7a4214'); rect(g, 43, 15, 6, 1, '#7a4214'); rect(g, 43, 18, 6, 1, '#7a4214');
  stone(0, 26, MW, 8); stone(3, 34, MW - 6, 4, .5);
  const bot = MH + 14; for (const x of [4, 76]) { stone(x - 1, 38, 14, 5); g.drawImage(paint(12, bot - 52, a => a % 3 === 2 ? rgb(S[1]) : pick(S, .95 - a / 12 * .7, a, 0, 0)), x, 43); stone(x - 1, bot - 9, 14, 5); }
  rect(g, 17, 38, 58, 50, '#d89020'); rect(g, 18, 39, 56, 48, INK);
  ball(g, 46, 109, 19, ['#1a1f4c', '#39427e', '#7880bc', '#c4caee']); ball(g, 46, 109, 14, ['#39427e', '#565e9e', '#a8b0dc']); for (let i = 0; i < 8; i++) rect(g, 45 + Math.cos(i * .785) * 16, 108 + Math.sin(i * .785) * 16, 2, 2, '#ffd84a'); rect(g, 45, 100, 2, 18, side ? '#ffd84a' : '#ffffff'); rect(g, 37, 108, 18, 2, side ? '#ffd84a' : '#ffffff'); ball(g, 46, 109, 4, ['#7a4214', '#ffd84a', '#fffbd0']);
  stone(0, bot - 4, MW, 4, .8); return c;
}
export const BANKSCREEN = [18, 25, 56, 48];
export function gate(T, w = 26, h = 120) {
  return paint(w, h, (x, y) => { if (x < 1 || x > w - 2 || y < 1) return rgb(INK); const bolt = (x - 5) ** 2 + ((y % 24) - 12) ** 2 < 5 || (x - w + 6) ** 2 + ((y % 24) - 12) ** 2 < 5; if (bolt) return rgb('#fff6c8'); if (y % 24 < 1) return rgb(INK); if (y % 24 === 1) return rgb('#ff9a7a'); const s = (x + y) % 16 < 8 && x > 8 && x < w - 9; return s ? pick(['#ffdc3a', '#ffdc3a', '#f39a1e'], x / w, x, y) : pick(['#f0405a', '#b01e52', '#6c1048'], x / w, x, y); });
}
export function lever() {
  const [c, g] = canvas(120, 150); g.drawImage(paint(120, 70, (x, y) => { const e = y < 6 ? 6 - y : 0; if (x < e || x > 119 - e) return; if (x < e + 2 || x > 117 - e || y < 2) return rgb(INK); if (y < 5) return rgb('#ffb0a0'); return (x + y * 1) % 28 < 14 && y > 50 ? rgb(y > 66 ? INK : '#ffdc3a') : y > 50 ? rgb(INK) : pick(['#ff7a62', '#f0405a', '#b01e52'], x / 120, x, y); }), 0, 80);
  rect(g, 52, 84, 18, 36, INK); return c;
}

// 背景 ─────────────────────────
export function sky(k, w, h, dawn = false) {
  const T = dawn ? DAWN : THEMES[k].sky, hz = h * .78, sx = w * (k === 1 ? .66 : .72), sy = k === 1 ? h * .5 : k === 2 ? (dawn ? h * .55 : h * .2) : h * .24, R = k === 1 ? 52 : k === 2 ? (dawn ? 34 : 20) : 24;
  return paint(w, h, (x, y) => {
    const dx = x - sx, dy = y - sy, r = Math.hypot(dx, dy), t = Math.min(1, y / hz);
    if (r < R && (k === 1 || dawn)) { const cut = k === 1 && dy > 4 && (dy | 0) % 9 < dy / 9; if (!cut) return pick(['#ff5a6a', '#ff9a4e', '#ffd860', '#fff8c4'], .78 - dy / R * .5, x, y); }
    if (r < R && k === 2) { const e = Math.hypot(dx - 8, dy + 5); return e < R - 3 ? pick(T, .25, x, y) : pick(['#8aa0d0', '#e0e8ff', '#ffffff'], .7 - dy / R * .3, x, y); }
    let v = t * .98 + (fbm(x / 80, y / 15) - .5) * .16 + Math.max(0, 1 - r / (R * 4)) * (k === 2 && !dawn ? .18 : .3);
    if (k === 0) {                                                       // 太陽の光の筋と、角ばった雲
      if (r < R) return pick(['#ffe88a', '#fff8d0', '#ffffff'], 1.1 - r / R * .5, x, y);
      const a = Math.atan2(dy, dx), ray = Math.sin(a * 13) > .25 ? .1 : 0; v += ray * Math.max(0, 1 - r / (h * .9));
      const cx = Math.floor(x / 4) * 4, cy = Math.floor(y / 4) * 4, m = fbm(cx / 46 + 3, cy / 13 + 5) - Math.abs(cy / h - .32) * .55; if (m > .5) return pick(['#9fdfe0', '#d8f6ea', '#ffffff'], (m - .5) * 5 + .25 - ((y % 4) / 14), x, y);
    }
    if (k === 1) { const m = fbm(x / 60, y / 7) - Math.abs(t - .55) * .5; if (m > .5) v += (m - .5) * 1.1; if (y < h * .3 && hash(x, y) > .9975) return [255, 214, 220]; }
    if (k === 2) { const m = fbm(x / 54, y / 20 + 3); v += dawn ? (m - .5) * .3 : (m - .5) * .5 - .1; if (dawn && t < .3 && hash(x, y) > .998) return [255, 240, 230]; }
    return pick(T, v, x, y, 1.1);
  });
}
function cart(g, x, y, w, h, R, label) {                                   // 地面に刺さったカセット
  rect(g, x, y, w, h, R[0]); rect(g, x, y, w, 2, R[2]); rect(g, x, y, 2, h, R[1]); rect(g, x + w - 6, y, 6, 5, R[0]);
  for (let i = 0; i < 5; i++) rect(g, x + 5, y + 5 + i * 2, w - 12, 1, R[1]); rect(g, x + 5, y + 18, w - 10, h * .36, label ?? R[2]); rect(g, x + 7, y + 20, w - 20, 2, R[0]); rect(g, x + 7, y + 24, w - 26, 2, R[0]);
}
/** 横につながる遠景。kind 0 が奥、1 が手前 */
export function layer(k, kind, w, h) {
  const T = THEMES[k], R = kind ? T.mid : T.far, [c, g] = canvas(w, h), wrap = (x, f) => { f(x); f(x - w); }, wave = (x, a, s) => { let v = 0; for (const [n, m] of [[1, .5], [2, .3], [5, .2]]) v += Math.sin(x / w * 6.283 * n * a + s * n) * m; return v; };
  if (k === 0) {
    if (!kind) for (let i = 0; i < 7; i++) { const x = i * w / 7 + hash(i, 4) * 20, b = 58 + hash(i, 2) * 54; wrap(x, X => { if (i % 3 === 1) { rect(g, X, h - b, 16, b, R[0]); rect(g, X, h - b, 2, b, R[1]); rect(g, X - 15, h - b + 15, 46, 16, R[0]); rect(g, X - 15, h - b + 15, 46, 2, R[2]); rect(g, X, h - b, 16, 2, R[2]); } else cart(g, X, h - b, 40 + hash(i, 5) * 12, b, R); }); }
    g.drawImage(paint(w, h, (x, y) => { const e = h - (kind ? 46 : 30) - wave(x, 1, kind * 2 + 1) * (kind ? 22 : 13); if (y < e) return; return pick(R, .95 - (y - e) / 46 + (noise(x / 5, y / 3) - .5) * .4, x, y); }), 0, 0);
    if (kind) for (let i = 0; i < 15; i++) { const x = i * w / 15 + hash(i, 1) * 16, y = h - 48 - wave(x, 1, 3) * 22, r = 9 + hash(i, 6) * 10 | 0; wrap(x, X => { rect(g, X - 1, y - r, 4, r + 10, '#4a2a5c'); ball(g, X + 1, y - r - 5, r, ['#146060', '#20846a', '#46b45c', '#a0e060'], 4, i); if (i % 2) for (let j = 0; j < 3; j++) ball(g, X - r * .5 + j * r * .55, y - r - 6 + j % 2 * 7, 2, ['#a81444', '#ff4a6a', '#ffd0c0']); }); }
  }
  if (k === 1) for (let i = 0; i < (kind ? 12 : 15); i++) {                 // 積み上がった保管箱の街
    const x = i * w / (kind ? 12 : 15) + hash(i, 1) * 10; let y = h; const n = (kind ? 1 : 3) + hash(i, kind + 2) * (kind ? 4 : 5) | 0;
    wrap(x, X => { y = h; for (let j = 0; j < n; j++) { const a = 26 + hash(i, j) * 22 | 0, b = 15 + hash(j, i) * 10 | 0, z = X + (hash(i * 7, j) - .5) * 14; y -= b; rect(g, z, y, a, b, R[0]); rect(g, z, y, a, 2, R[2]); rect(g, z, y, 2, b, R[1]); rect(g, z + 5, y + 5, a - 14, b - 9, R[1]); for (let q = 0; q < 3; q++) if (hash(i + q, j * 5) > .35) rect(g, z + 8 + q * 7, y + 7, 3, 4, kind ? '#ffc24a' : '#ff9a7a'); } });
  }
  if (k === 2) {
    for (let i = 0; i < (kind ? 9 : 12); i++) { const n = kind ? 9 : 12, x = i * w / n + hash(i, 1) * 8, a = 38 + hash(i, 2) * 20 | 0, b = (kind ? 40 : 66) + hash(i, 3) * 44 | 0; wrap(x, X => {
      const y = h - b; rect(g, X, y, a, b, R[0]); if (i % 2) { for (let q = 0; q < 12; q++) rect(g, X + a / 2 - q * a / 22, y - 12 + q, q * a / 11, 1, q > 9 ? R[2] : R[1]); for (let q = 3; q < a - 4; q += 8) { rect(g, X + q, y + 5, 4, b, R[1]); rect(g, X + q, y + 5, 1, b, R[2]); } } else { rect(g, X, y, a, 2, R[2]); ball(g, X + a / 2, y, a / 3 | 0, [R[0], R[1], R[2]]); rect(g, X, y, a, b, R[0]); rect(g, X, y, a, 2, R[2]); for (let q = 5; q < b - 8; q += 9) for (let z = 5; z < a - 5; z += 7) if (hash(i * 9 + z, q) > .5) rect(g, X + z, y + q, 3, 4, hash(q, z) > .5 ? '#ffd86a' : '#c88a3c'); } }); }
  }
  return c;
}

// 地形 ─────────────────────────
export const TOP = 240;                                                     // 高さ0の線が、絵の上から何ドット目か
export function terrain(l) {
  const T = THEMES[l.theme], x0 = l.ground[0][0], x1 = l.ground.at(-1)[1], w = x1 - x0, h = TOP + 190, gy = new Int16Array(w).fill(9999), k = l.theme;
  for (const [a, b, y] of l.ground) for (let x = a; x < b; x++) gy[x - x0] = y + TOP;
  const c = paint(w, h, (x, y) => {
    const e = gy[x], d = y - e; if (e === 9999 || d < 0) return;
    const L = Math.min(gy[x - 1] ?? e, 9999), Rr = Math.min(gy[x + 1] ?? e, 9999), lx = gy[x - 6] ?? e, edgeL = L > y, edgeR = Rr > y, X = x + x0;
    if (edgeL || edgeR) return rgb(INK); if (d === 0) return rgb(INK);
    if (k === 0) { const f = 5 + noise(X / 3, 1) * 5; if (d < f) return pick(T.top, (d - 1) / 9 + (bayer(X * 3, y) - .5) * .1, X, y); if (d < f + 1.5) return rgb(INK); }
    else if (k === 1) { if (d < 8) return X % 28 === 0 ? rgb(INK) : pick(T.top, (d - 1) / 8, X, y, .6); if (d < 9.5) return rgb(INK); }
    else { if (d < 9) return (X + 4) % 34 === 0 ? rgb(T.top[3]) : pick(T.top, (d - 1) / 9, X, y, .6); if (d < 10.5) return rgb(INK); }
    let v = .62 - d / 210 + (fbm(X / 13, y / 11) - .5) * .7 + (lx > y ? .28 : 0);
    if (k === 1) { const bx = (X + (y / 22 | 0) * 19) % 38, by = y % 22; if (bx < 1 || by < 1) return rgb(T.soil[0]); if (bx < 3 || by < 3) v += .22; if (bx > 9 && bx < 26 && by > 7 && by < 15) v += .16; }
    if (k === 2) { const bx = (X + (y / 14 | 0) * 15) % 30, by = y % 14; if (bx < 1 || by < 1) return rgb(T.soil[0]); if (by < 2) v += .2; }
    return pick(T.soil, v, X, y);
  }), g = c.getContext('2d');
  // 土の中のもの: 配線とカセット、箱のしるし、金貨
  for (const [a, b, y] of l.ground) for (let x = a + 26, i = 0; x < b - 40; x += 46 + hash(x, 3) * 60 | 0, i++) {
    const X = x - x0, Y = y + TOP + 24 + hash(x, 1) * 26 | 0;
    if (k === 0 && i % 2) cart(g, X, Y, 26, 34, [T.soil[0], T.soil[2], T.soil[3]], T.chip); else if (k < 2) { rect(g, X, Y, 24, 2, T.chip); rect(g, X + 24, Y, 2, 14, T.chip); rect(g, X + 24, Y + 14, 14, 2, T.chip); rect(g, X - 3, Y - 2, 6, 6, INK); rect(g, X - 1, Y, 2, 2, T.light); rect(g, X + 36, Y + 12, 6, 6, INK); rect(g, X + 38, Y + 14, 2, 2, T.light); } else ball(g, X, Y, 4, ['#7a4214', '#d89020', '#ffd84a', '#fffbd0']);
  }
  // 地面の上の飾り。機械や仕掛けのまわりは空けておく
  const busy = x => l.machines.some(m => x > m.a - 72 && x < m.b + 72) || l.scales.some(q => Math.abs(x - q.x) < 56) || l.lever && Math.abs(x - l.lever.x) < 130 || l.stamp && Math.abs(x - l.stamp) < 24;
  for (const [a, b, y] of l.ground) for (let x = a + 12; x < b - 14; x += 9 + hash(x, 8) * 17 | 0) {
    const X = x - x0, Y = y + TOP, q = hash(x, 9);
    if (k === 0) { if (q < .45 || busy(x)) { for (let j = 0; j < 3; j++) { rect(g, X + j * 2, Y - 2 - hash(x, j) * 4, 1, 6, T.top[1 + j % 2]); } } else if (q < .8) { const H = 8 + q * 12 | 0, col = [['#ff5a7a', '#ffc0b8'], ['#ffffff', '#ffe25a'], ['#5a8cff', '#c8ecff']][Math.abs(x) % 3]; rect(g, X, Y - H, 1, H, '#2c8a44'); rect(g, X - 2, Y - H - 3, 5, 5, INK); rect(g, X - 1, Y - H - 2, 3, 3, col[0]); rect(g, X - 1, Y - H - 5, 1, 2, col[1]); rect(g, X + 1, Y - H - 5, 1, 2, col[1]); } else { const r = 10 + q * 7 | 0; ball(g, X, Y - r + 3, r + 1, [INK, INK], 3, x); ball(g, X, Y - r + 3, r, ['#1c6e4c', '#36a050', '#7ed848', '#e0ff86'], 3, x); rect(g, X - r, Y + 1, r * 2, 3, T.top[1]); } }
    if (k === 1 && q > .62 && !busy(x)) { const a2 = 18 + hash(x, 2) * 12 | 0, b2 = 13 + hash(x, 4) * 9 | 0; rect(g, X - 1, Y - b2 - 1, a2 + 2, b2 + 1, INK); const R = [['#d8425a', '#ff8a70', '#8a1e4e'], ['#2c8ea8', '#6ad8d0', '#164e74'], ['#e09a2c', '#ffe07a', '#8a4a1c']][Math.abs(x) % 3]; rect(g, X, Y - b2, a2, b2, R[0]); rect(g, X, Y - b2, a2, 2, R[1]); rect(g, X + a2 - 2, Y - b2, 2, b2, R[2]); rect(g, X + 4, Y - b2 + 5, a2 - 9, b2 - 8, R[2]); rect(g, X + 5, Y - b2 + 6, 4, 2, R[1]); x += a2; }
    if (k === 2 && q > .8 && !busy(x)) { rect(g, X - 1, Y - 34, 4, 34, INK); rect(g, X, Y - 34, 1, 34, T.top[2]); rect(g, X - 4, Y - 42, 10, 10, INK); rect(g, X - 3, Y - 41, 8, 8, '#ffd86a'); rect(g, X - 2, Y - 40, 3, 3, '#ffffff'); x += 40; }
  }
  return { c, x0 };
}

// 文字と光 ───────────────────────
const words = new Map(); export const forget = () => { words.clear(); glyphs.clear(); };
const glyphs = new Map(), GK = 8;
/** DotGothic16 の1文字を8倍で描き、輪郭の集まる位置から格子のずれを求めて、マスの中心だけを読む */
function glyph(ch) {
  if (glyphs.has(ch)) return glyphs.get(ch);
  const K = GK, font = `${16 * K}px DotGothic16, monospace`, [m, q] = canvas(24 * K, 20 * K); q.font = font; const w = Math.round(q.measureText(ch).width / K); q.fillStyle = '#fff'; q.fillText(ch, 2 * K, 15 * K);
  const W = m.width, H = m.height, d = q.getImageData(0, 0, W, H).data, on = (x, y) => d[(y * W + x) * 4 + 3] > 127, ex = new Array(K).fill(0), ey = new Array(K).fill(0);
  for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) { const v = on(x, y); if (v !== on(x - 1, y)) ex[x % K]++; if (v !== on(x, y - 1)) ey[y % K]++; }
  const far = e => { let b = 0, s = Infinity; for (let c = 0; c < K; c++) { let v = 0; e.forEach((n, i) => { const k = Math.abs(i - c), z = Math.min(k, K - k); v += n * (K / 2 - z) ** 2; }); if (v < s) { s = v; b = c; } } return b; }, cx = far(ex), cy = far(ey), bits = [];
  for (let y = 0; y < 18; y++) for (let x = 0; x < w + 1; x++) if (on(Math.min(W - 1, (x + 2) * K + cx - (cx > 4 ? K : 0)), Math.min(H - 1, (y + 1) * K + cy))) bits.push([x, y]);
  const r = { w, bits }; glyphs.set(ch, r); return r;
}
/** ドット絵の文字。数字は読みやすいように太くする */
export function text(str, col = '#ffffff', shadow = null) {
  const key = str + col + shadow; if (words.has(key)) return words.get(key);
  const fat = /^[\d×/＋+→ ?X-]+$/.test(str), set = new Set(); let w = 1; for (const ch of str) { const q = glyph(ch); for (const [x, y] of q.bits) { set.add((x + w) * 32 + y); if (fat) set.add((x + w + 1) * 32 + y); } w += q.w + (fat ? 1 : 0); }
  const C = rgb(col), S = shadow && rgb(shadow), on = (x, y) => y >= 0 && set.has(x * 32 + y), c = paint(w + 2, 19, (x, y) => on(x, y) ? C : S && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) || on(x - 1, y - 1)) ? S : null); words.set(key, c); return c;
}
const lights = new Map();
export function light(col, r) { const k = col + r; if (!lights.has(k)) { const p = rgb(col); lights.set(k, paint(r * 2, r * 2, (x, y) => { const v = 1 - Math.hypot(x - r + .5, y - r + .5) / r; return v > bayer(x, y) * .55 ? [...p, Math.min(1, v * v * 1.1) * 150] : null; })); } return lights.get(k); }

/** 題字。まん中で切られて、ずれたところに「コピー」が重なる */
export function logo() {
  const K = {
    キ: [[[4, 9], [25, 6]], [[2, 18], [28, 14]], [[12, 1], [18, 29]]],
    ラ: [[[6, 4], [24, 4]], [[3, 12], [27, 12]], [[27, 12], [23, 21], [11, 29]]],
    ナ: [[[2, 11], [28, 11]], [[16, 1], [15, 15], [6, 29]]],
    イ: [[[25, 2], [15, 12], [3, 18]], [[16, 12], [16, 30]]],
    デ: [[[5, 5], [19, 5]], [[2, 13], [25, 13]], [[14, 14], [13, 22], [6, 29]], [[22, 1], [24, 5]], [[27, 0], [29, 4]]],
  };
  const Z = 1.32, W = 236, H = 56, [m, q] = canvas(W, H), T = 7; q.fillStyle = '#fff';
  [...'キラナイデ'].forEach((ch, i) => K[ch].forEach((line, li) => { for (let p = 1; p < line.length; p++) { const [a, b] = [line[p - 1], line[p]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 3), t = ch === 'デ' && li > 2 ? 4 : T; for (let k = 0; k <= n; k++) q.fillRect(Math.round(6 + i * 46 + (a[0] + (b[0] - a[0]) * k / n) * Z - t / 2), Math.round(7 + (a[1] + (b[1] - a[1]) * k / n) * Z - t / 2), t, t); } }));
  // 斜めに切って、上下を2ドットずつずらす
  const src = q.getImageData(0, 0, W, H).data, cutY = x => 31 - (x - W / 2) * .07, at = (x, y) => { const d = y - cutY(x), X = x - (d < 0 ? 2 : -2); return Math.abs(d) > .8 && X >= 0 && y >= 0 && X < W && y < H && src[(y * W + X) * 4 + 3] > 0; };
  const near = (x, y, r) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (at(x + a, y + b)) return true; return false; };
  return paint(W + 16, H + 16, (x, y) => {
    const X = x - 4, Y = y - 3, d = Math.abs(Y - cutY(X)); if (d < 1 && X > -3 && X < W - 2) return rgb(hash(X >> 2, 1) > .4 ? '#ffffff' : '#8af0ff');
    if (at(X, Y)) return pick(['#ff7a1e', '#ffb424', '#ffdc3a', '#fff27a', '#ffffff'], 1.02 - Y / H, x, y); if (near(X, Y, 2)) return rgb(INK);
    for (const [i, col] of [[1, '#ff3b5c'], [2, '#28c8c0']]) { const u = X - i * 4, v = Y - i * 4; if (near(u, v, 1)) return rgb(col); if (near(u, v, 2)) return rgb(INK); }
  });
}
