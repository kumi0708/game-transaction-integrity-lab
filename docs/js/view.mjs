// 画面。規則（core）の状態を読んで描くだけで、書きかえない
import * as A from './art.mjs';
import { L } from './i18n.mjs';
import { BYTES } from './tx.mjs';
import { groundAt, phase, progress, nextNeed, OFF, WARN, ENTER, flight } from './core.mjs';
const { INK, text } = A, PX = 9, PY = 8;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export class View {
  constructor(el) { this.el = el; this.g = el.getContext('2d'); this.w = 400; this.h = 225; this.maps = new Map(); this.art = new Map(); this.snap = document.createElement('canvas'); }
  resize(W, H) {
    const k = Math.min(H / 225, W / 262), w = Math.ceil(W / k), h = Math.ceil(H / k); Object.assign(this.el.style, { width: w * k + 'px', height: h * k + 'px' });
    if (w === this.w && h === this.h && this.sky) return; this.w = this.el.width = w; this.h = this.el.height = h; this.g.imageSmoothingEnabled = false; this.scene();
  }
  lift = 0;   // タッチ操作のボタンに隠れないよう、下の表示を持ち上げる量
  get(key, f) { if (!this.art.has(key)) this.art.set(key, f()); return this.art.get(key); }
  scene() { if (!this.l) return; const k = this.l.theme; this.sky = A.sky(k, this.w, this.h); this.dawn = k === 2 ? A.sky(k, this.w, this.h, true) : null; this.far = this.get('f' + k, () => A.layer(k, 0, 420, 150)); this.near = this.get('n' + k, () => A.layer(k, 1, 560, 130)); }
  set(s) {
    const same = this.l === s.l; this.l = s.l; if (!this.maps.has(s.l)) this.maps.set(s.l, A.terrain(s.l)); this.map = this.maps.get(s.l); if (!same || !this.sky) this.scene();
    Object.assign(this, { n: 0, parts: [], pops: [], cx: s.x, cy: 0, ax: .42, shake: 0, flash: 0, bump: 0, shown: s.n, dawnT: 0, papers: [], boltPath: null, note: null, pull: 0 });
    this.pad = Math.min(...s.l.machines.map(m => m.b - m.a)); this.trailFrom(s.x, s.y); this.pop = Array.from({ length: this.crowd(s) }, () => ({ x: s.x - 20, y: s.y })); this.settle(s);
  }
  crowd(s) { return s.l.gold ? s.n : s.n - 1; }
  trailFrom(x, y) { this.trail = Array.from({ length: 400 }, (_, k) => [x - k, y]); }
  cols(n) { return clamp(Math.ceil(Math.sqrt(n * 2.6)), 1, Math.max(8, Math.min(Math.floor(this.pad / PX) - 1, Math.floor(this.w * .4 / PX)))); }
  /** 並びかた。i 番目が、中心から何列目・何段目に立つか */
  spot(i, n, x, y) { const c = this.cols(n), r = Math.floor(i / c), inRow = Math.min(c, n - r * c); return [x + (i % c - (inRow - 1) / 2) * PX, y - r * PY]; }
  follow(i, n) { const c = Math.max(1, Math.ceil(this.cols(n) * .8)), col = i % c, r = Math.floor(i / c), p = this.trail[Math.min(399, 13 + col * PX + (r & 1) * 4)]; return [p[0], p[1] - r * PY]; }
  target(s, i, n) {
    if (s.state === 'climb') { const c = s.climb, H = Math.ceil((c.y0 - c.y1) / PY); let col = 0, k = i; for (; col < 30; col++) { const tall = Math.max(1, H - 1 - col * 2); if (k < tall) break; k -= tall; } if (c.t < 44) return [c.x1 - 21 - col * PX, c.y0 - k * PY]; }
    if (s.state === 'pull' || s.state === 'clear' && s.l.lever) { const c = 18, r = Math.floor(i / c); return [s.x - 12 - (i % c) * PX - this.pull * 26 + Math.sin(this.n * .5 + i) * 1.2, s.y - r * PY]; }
    if (s.state === 'send' || s.state === 'post') return this.spot(s.l.gold ? i : i + 1, s.n, s.m.a, groundAt(s.l, s.m.a));
    return this.follow(i, n);
  }
  settle(s) { this.pop.forEach((q, i) => { [q.x, q.y] = this.target(s, i, this.pop.length); }); }

  tick(s, title) {
    const n = ++this.n; this.title = title;
    if (s.state !== 'off' && s.state !== 'send' && s.state !== 'post') { let [x, y] = this.trail[0]; const d = Math.hypot(s.x - x, s.y - y), k = Math.floor(d); for (let i = 1; i <= k; i++) this.trail.unshift([lerp(x, s.x, i / d), lerp(y, s.y, i / d)]); this.trail.length = 400; }
    const want = this.crowd(s); if (s.state !== 'off') { while (this.pop.length > want) { const q = this.pop.pop(); this.burst(q.x, q.y - 6, 6, '#ff3bd0', 2); } while (this.pop.length < want) this.pop.push({ x: s.x - 10, y: s.y }); }
    if (s.state === 'pull') this.pull = s.pull / 150;
    this.pop.forEach((q, i) => { const [x, y] = this.target(s, i, this.pop.length), dx = clamp((x - q.x) * .26, -4.4, 4.4), dy = clamp((y - q.y) * .3, -5, 6); q.v = Math.abs(dx); q.d = dx < -.25 ? -1 : dx > .25 ? 1 : q.d ?? 1; q.x += dx; q.y += dy; });
    const send = s.state === 'send' || s.state === 'post', mid = send || s.state === 'off' && s.off.m ? s.state === 'off' ? (s.off.m.a + s.off.m.b) / 2 : (s.m.a + s.m.b) / 2 : null;
    const pan = s.state === 'post' && this.w < 300 ? (s.m.a + s.m.b) / 2 + Math.sin(n * .03) * 60 : mid;
    const gx = title ? 316 : pan ?? s.x + s.face * 18 + (s.state === 'pull' || s.state === 'clear' && s.l.lever ? 30 : 0), gax = title ? (this.w > 330 ? .73 : .5) : mid !== null ? .5 : s.state === 'clear' && !s.l.lever && this.w > 330 ? .3 : .44;
    this.cx += (gx - this.cx) * (mid !== null ? .09 : .12); this.ax += (gax - this.ax) * .08;
    const gy = s.state === 'climb' ? s.climb.y1 : s.ground ? s.y : Math.min(s.y, this.lastG ?? 0); if (s.ground) this.lastG = s.y; this.cy += (gy - this.cy) * .07;
    this.shake *= .86; this.flash *= .84; this.bump *= .88; this.shown += (s.n - this.shown) * .2; if (Math.abs(this.shown - s.n) < .6) this.shown = s.n;
    if (s.state === 'clear' && s.l.gold) this.dawnT = Math.min(1, this.dawnT + .008);
    for (const p of this.parts) { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.n--; } this.parts = this.parts.filter(p => p.n > 0);
    for (const p of this.pops) { p.t++; } this.pops = this.pops.filter(p => p.t < p.life);
  }
  burst(x, y, n, col, sp = 2, g = .06, life = 34) { for (let i = 0; i < n && this.parts.length < 700; i++) { const a = Math.random() * 6.3, r = Math.random() * sp; this.parts.push({ x, y, vx: Math.cos(a) * r, vy: Math.sin(a) * r - sp * .3, g, col: Array.isArray(col) ? col[i % col.length] : col, n: life * (.5 + Math.random() * .5) }); } }
  say(x, y, str, col = '#ffdc3a', big = 1, life = 80) { this.pops.push({ x, y, str, col, big, life, t: 0 }); }

  event(e, s) {
    const { type: t } = e, m = s.m ?? s.off?.m;
    if (t === 'off') { this.shake = 6; const c = this.snap; c.width = this.w; c.height = this.h; c.getContext('2d').drawImage(this.el, 0, 0); this.before = this.eyes(s, true); }
    if (t === 'swap') {
      const r = e.res, M = e.m; if (r && !r.lossy) {
        const all = []; for (let i = 0; i < r.right; i++) all.push(this.spot(i, r.right, M.b, groundAt(s.l, M.b))); for (let i = 0; i < r.left; i++) all.push(this.spot(i, r.left, M.a, groundAt(s.l, M.a)));
        if (!s.l.gold) all.shift(); this.pop = all.slice(0, this.crowd(s)).map(([x, y]) => ({ x, y, d: 1 }));
      } else { this.trailFrom(s.x, s.y); this.pop.length = Math.min(this.pop.length, this.crowd(s)); while (this.pop.length < this.crowd(s)) this.pop.push({ x: 0, y: 0 }); this.settle(s); }
      this.trailFrom(s.x, s.y); this.after = this.eyes(s); this.lastG = s.y; this.cy = s.y;
      if (r) { this.cx = (M.a + M.b) / 2; this.ax = this.title ? this.ax : .5; } else { this.cx = s.x; this.ax = .44; }
    }
    if (t === 'boot' && s.last && !this.title) {
      const r = s.last, x = s.x, y = s.y - 74, S = (ja, en, c, b) => this.say(x, y, L(ja, en), c, b, 66);
      if (r.kind === 'copy') { if (r.ph === 'gap') { S('ぴったり ×2', 'PERFECT ×2', '#ffdc3a', 2); this.confetti(x, s.y - 40); this.bump = 1; } else if (r.total > r.before) { S(`＋${r.total - r.before}`, `+${r.total - r.before}`, '#8af0ff', 2); this.bump = .6; } else S('まだ書かれていなかった', 'Nothing was written yet', '#ffffff'); }
      if (r.kind === 'bank' && !r.lossy) S(r.sealed ? '印あり → 最後まで完了' : '印なし → 全部とりけし', r.sealed ? 'Sealed → finished' : 'No seal → undone', '#ffffff');
      if (r.lossy) S('帳簿が合わない! 控えから復元', 'Books do not balance! Restored', '#ff8a9a');
    }
    if (t === 'enter') this.burst(m.a, s.y - 20, 12, '#ffffff', 2); if (t === 'write') { const [x, y] = this.spot(e.k - 1, s.tx.n, m.b, groundAt(s.l, m.b)); this.burst(x, y - 6, s.tx.n > 24 ? 1 : 5, '#8af0ff', 1.3); }
    if (t === 'erase') { const [x, y] = this.spot(s.tx.n - (e.k - s.tx.n - Math.round(s.tx.gap / BYTES)), s.tx.n, m.a, groundAt(s.l, m.a)); this.burst(x, y - 6, 3, '#ff5a7a', 1.6, -.02); }
    if (t === 'phase' && (e.ph === 'gap' || e.ph === 'ready')) this.bump = .5;
    if (t === 'leave') { const M = e.m; this.pop.forEach((q, i) => { [q.x, q.y] = this.spot(s.l.gold ? i : i + 1, s.n, M.b, s.y); }); this.trailFrom(s.x, s.y); if (!this.title && s.role === 'cut') this.say(M.b, s.y - 74, s.l.gold ? L('10のまま、となりへ', 'Still 10, moved over') : L('移っただけ', 'Just moved'), '#ffffff'); }
    if (t === 'bite') { this.shake = 5; this.say(s.x, s.y - 26, '-' + e.lost, '#ff5ad0', 2, 60); this.burst(s.x, s.y - 8, 30, ['#ff3bd0', '#29f0ff'], 3); } if (t === 'stomp') { this.burst(e.b.x, e.b.y - 6, 26, ['#ff3bd0', '#29f0ff', '#ffffff'], 3); this.shake = 3; }
    if (t === 'open') { this.say(e.q.x, s.y - 92, String(e.q.need) + '!', '#ffdc3a', 2, 70); this.shake = 3; } if (t === 'stamp') { this.burst(s.x, s.y - 14, 40, ['#ff3b5c', '#ffd84a', '#ffffff'], 3); this.shake = 3; }
    if (t === 'seal') { this.shake = 7; this.sealAt = this.n; } if (t === 'land') this.burst(s.x, s.y, 4, '#ffffff', 1); if (t === 'burn') this.papers.push({ ...e.p, at: this.n });
    if (t === 'strike') { this.flash = 1; this.shake = 8; this.boltAt = this.n; const x = s.m ? s.m.b : this.cx + this.w * .2; this.boltX = x; } if (t === 'moved') { this.confetti(s.m.b, groundAt(s.l, s.m.b) - 50); this.say(s.m.b, -80, L('1回目: 実行', '1st: done'), '#ffdc3a', 1, 60); } if (t === 'again') this.say(s.m.b + (s.again * 17 % 40) - 20, -126, L('#7 もう済み', '#7 already done'), '#ffffff', 1, 50);
    if (t === 'clear') { this.confetti(s.x, s.y - 60, 150); this.shake = 6; }
  }
  confetti(x, y, n = 70) { this.burst(x, y, n, ['#ffdc3a', '#ff3b5c', '#28c8c0', '#ffffff', '#ff8ac8'], 4.4, .07, 80); }
  /** 暗闇で光る目の場所 */
  eyes(s, old) {
    const r = []; if (old && s.off.tx && s.off.res) { const { tx, m } = s.off; tx.src.forEach((b, i) => b === BYTES && r.push(this.spot(i, tx.n, m.a, groundAt(s.l, m.a)))); return r; }
    r.push([s.x, s.y]); for (const q of this.pop) r.push([q.x, q.y]); return r;
  }

  draw(s, o = {}) {
    if (s.state === 'off') return this.dark(s, o); this.world(s, o); if (s.l.lever && s.state === 'clear') { const u = clamp((this.n - (this.fadeAt ??= this.n)) / 50); this.veil(u); if (u > .5) this.glowEyes(this.eyes(s), 1); } else this.fadeAt = undefined;
  }
  veil(u) { const { g, w, h } = this, k = Math.round(u * 16); if (!k) return; const v = this.get('v' + k, () => A.paint(64, 64, (x, y) => A.bayer(x, y) < k / 16 ? [10, 5, 24] : null)); g.fillStyle = g.createPattern(v, 'repeat'); g.fillRect(0, 0, w, h); }
  /** 停電。画面が線につぶれ、暗闇で目だけが光り、数が入れ替わって、起動する */
  dark(s, o) {
    const { g, w, h } = this, f = s.off, t = f.t, end = f.len;
    if (t > end - 22) { this.world(s, o); this.veil((end - t) / 22); return; }
    g.fillStyle = '#0a0518'; g.fillRect(0, 0, w, h);
    if (t < 9) { const k = Math.max(2, h * (1 - t / 9) ** 2); g.drawImage(this.snap, 0, 0, w, h, 0, (h - k) / 2, w, k); g.globalAlpha = .25 + t / 14; g.fillStyle = '#fff'; g.fillRect(0, (h - k) / 2, w, k); g.globalAlpha = 1; return; }
    if (t < 16) { const k = w * (1 - (t - 9) / 7) ** 2; g.fillStyle = '#ffffff'; g.fillRect((w - k) / 2, h / 2 - 1, k, 2); return; }
    const swapped = t >= OFF.swap, eyes = swapped ? this.after : this.before, open = swapped ? clamp((t - OFF.swap) / 8) : t < OFF.swap - 5 ? clamp((t - 20) / 6) : 0; this.glowEyes(eyes ?? [], open);
    const r = f.res; if (r && !this.title) { const a = String(f.before), str = swapped ? `${a} → ${r.lossy ? '?' : r.total}` : a, c = text(str, swapped && r.total > f.before ? '#ffdc3a' : '#ffffff'); this.big(c, w / 2, h * .2, swapped && r.total > f.before ? 2 : 1); }
    else if (!r && !this.title) this.big(text(f.why === 'fall' ? L('おちた', 'You fell') : L('保存したところから', 'Back to the last save'), '#8a80c0'), w / 2, h * .2, 1);
    if (swapped && Math.floor(t / 4) % 2) { g.fillStyle = '#ff3b5c'; g.fillRect(w - 14, h - 14, 5, 5); }
  }
  glowEyes(list, open) {
    if (open <= 0) return; const { g } = this, X = this.X(), Y = this.Y(); for (let i = list.length - 1; i >= 0; i--) { const [x, y] = list[i], shut = open < .6 || (this.n + i * 13) % 97 < 4; g.drawImage(A.pochi('dark', 0, shut, 1), Math.round(X(x)) - 6, Math.round(Y(y)) - 13); }
  }
  X() { const c = Math.round(this.cx - this.w * this.ax); return x => x - c; }
  Y() { const portrait = this.h > 300, b = Math.round(this.h * (portrait ? this.title ? .95 : .56 : .75) - this.cy); return y => y + b; }
  big(c, x, y, k = 1) { this.g.drawImage(c, Math.round(x - c.width * k / 2), Math.round(y - c.height * k / 2), c.width * k, c.height * k); }
  glow(x, y, r, col, a = 1) { const { g } = this; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(A.light(col, r), Math.round(x - r), Math.round(y - r)); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  box(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  panel(x, y, w, h, line = '#6c62a0', fill = INK) { this.box(x - 1, y - 2, w + 2, h + 4, INK); this.box(x - 2, y - 1, w + 4, h + 2, INK); this.box(x, y, w, h, line); this.box(x + 1, y + 1, w - 2, h - 2, fill); }

  world(s, o = {}) {
    const { g, w, h, l, n } = this, sh = Math.sin(n * 2.1) * this.shake, X0 = this.X(), Y0 = this.Y(), X = x => Math.round(X0(x) + sh), Y = y => Math.round(Y0(y) + sh * .6), cam = this.cx - w * this.ax, T = A.THEMES[l.theme], lay = o.layer ?? 9;
    g.drawImage(this.sky, 0, 0); if (this.dawnT) { g.globalAlpha = this.dawnT; g.drawImage(this.dawn, 0, 0); g.globalAlpha = 1; }
    const hz = Y(0) + this.cy * .75, para = (img, k, y) => { let x = -((cam * k) % img.width + img.width) % img.width; for (; x < w; x += img.width) g.drawImage(img, Math.round(x), Math.round(y)); };
    para(this.far, .12, hz - 138); this.box(0, hz + 12, w, h, T.far[0]); para(this.near, .3, hz - 96); this.box(0, hz + 34, w, h, T.mid[0]); if (this.dawnT) { g.globalAlpha = this.dawnT * .3; this.box(0, 0, w, h, '#ff9c84'); g.globalAlpha = 1; }
    if (lay < 1) return;
    for (let i = 1; i < l.ground.length; i++) { const a = X(l.ground[i - 1][1]), b = X(l.ground[i][0]); if (b > a && b > 0 && a < w) this.pit(a, b, Y(Math.max(l.ground[i - 1][2], l.ground[i][2])) + 16, h); }
    s.machines.forEach(m => this.machineAt(s, m, X, Y)); if (l.lever) this.leverAt(s, X, Y);
    g.drawImage(this.map.c, X(this.map.x0), Y(-A.TOP));
    l.scales.forEach((q, i) => this.scaleAt(s, q, s.open[i], X, Y)); l.cliffs.forEach(q => this.sign(s, q, X(q.x) - 52, Y(groundAt(l, q.x - 2)), s.x > q.x));
    if (l.stamp && !s.stamp) { const x = X(l.stamp), y = Y(0) - 22 + Math.sin(n * .08) * 3; this.glow(x, y, 30, '#ff3b5c', .9); this.stampIcon(x, y, 2); } if (l.goal) this.flag(X(l.goal + 34), Y(groundAt(l, l.goal)));
    if (lay < 2) return;
    this.actors(s, X, Y);
    for (const p of this.parts) this.box(X(p.x), Y(p.y), p.n > 14 ? 2 : 1, p.n > 14 ? 2 : 1, p.col);
    if (l.theme === 2) this.storm(s, X, Y);
    for (const p of this.pops) { const u = p.t / p.life, k = p.t < 6 ? (p.t % 4 < 2 ? p.big + (p.big > 1 ? 1 : 0) : p.big) : p.big; if (u > .75 && p.t % 4 < 2) continue; this.big(text(p.str, p.col, INK), clamp(X(p.x), text(p.str, p.col, INK).width * p.big / 2 + 6, w - text(p.str, p.col, INK).width * p.big / 2 - 6), Math.max(46, Y(p.y) - Math.min(14, p.t * .8)), k); }
    if (o.hud !== false && !this.title && s.state !== 'clear') this.hud(s, X, Y);
    if (this.title && w > 330) this.titleShade();
  }
  titleShade() { const { g, w, h } = this, N = Math.round(w * .5); g.drawImage(this.get('ts' + w + h, () => A.paint(N, h, (x, y) => { const v = (N - x) / 44; return v > A.bayer(x, y) ? [27, 15, 58] : null; })), 0, 0); }
  pit(a, b, y, h) { const { g, n } = this; if (this.l.theme === 2) { this.box(a, y + 4, b - a, h, '#0a1538'); for (let k = 0; k < 7; k++) for (let x = a - 12; x < b; x += 22) { const q = x + (n * .2 * (k % 2 ? 1 : -1) + k * 13) % 22; const x0 = Math.max(a, q), x1 = Math.min(b, q + 12 - k); if (x1 > x0) this.box(x0, y + 5 + k * k * 1.6, x1 - x0, 1, k < 2 ? '#8fb4e8' : '#2c4a8a'); } this.box(a, y + 4, b - a, 1, '#c8e0ff'); return; } for (let k = 0; k < 8; k++) { g.globalAlpha = .16; this.box(a, y + k * 9, b - a, h, INK); } g.globalAlpha = 1; for (let i = 0; i < 6; i++) { const u = (n * .012 + i / 6) % 1; this.box(lerp(a, b, A.hash(i, 3)), y + 70 - u * 60, 1, 2, u > .6 ? this.l.theme ? '#ffd070' : '#ffffff' : '#ff3bd0'); } }

  /** 1匹。書きこみの途中なら、書けたぶんだけ下から見える */
  one(kind, x, y, f, dir, fill = BYTES, seed = 0) {
    const { g, n } = this, c = A.pochi(kind, f, (n + seed * 31) % 173 < 5, dir); if (fill >= BYTES) return g.drawImage(c, x - 6, y - 13);
    const k = Math.round(13 * fill / BYTES); g.globalAlpha = .28; this.box(x - 5, y - 11, 10, 10, '#8af0ff'); g.globalAlpha = 1; for (let r = 13 - k; r < 13; r++) g.drawImage(c, 0, r, 12, 1, x - 6 + Math.round((A.hash(r, n >> 1) - .5) * 5), y - 13 + r, 12, 1);
  }
  tone(i, gold) { return gold ? 'gold' : ['hero', 'mid', 'hero', 'back', 'mid'][(i * 7 + (i >> 3)) % 5]; }
  actors(s, X, Y) {
    const { n } = this, l = s.l, gold = l.gold;
    if (s.state === 'send' && s.sendT >= ENTER) {
      const t = s.tx, m = s.m, ga = groundAt(l, m.a), gb = groundAt(l, m.b), hop = i => Math.abs(Math.sin(n * .12 + i * .7)) * 1.6;
      for (const [arr, x, y] of [[t.src, m.a, ga], [t.dst, m.b, gb]]) for (let i = 0; i < t.n; i++) if (arr[i]) { const [a, b] = this.spot(i, t.n, x, y); this.one(!gold && i === 0 ? 'hero' : this.tone(i, gold), X(a), Y(b - hop(i)), 0, 1, arr[i], i); }
      if (gold) { const right = t.sealed; this.leader(s, X(right ? m.b - 34 : m.a - 34), Y(ga), 0, 1); } else if (t.src[0] === BYTES) this.scarf(X(this.spot(0, t.n, m.a, ga)[0]), Y(ga), 1);
    } else if (s.state === 'post') {
      const m = s.m, moved = !!s.ledger; for (let i = 0; i < s.n; i++) { const [a, b] = this.spot(i, s.n, moved ? m.b : m.a, 0); this.one('gold', X(a), Y(b - Math.abs(Math.sin(n * .12 + i)) * 2), 0, 1, BYTES, i); } this.leader(s, X(s.acked ? m.b - 32 : m.a - 32), Y(0), 0, 1); this.letters(s, X, Y);
    } else {
      for (let i = this.pop.length - 1; i >= 0; i--) { const q = this.pop[i], x = X(q.x), y = Y(q.y); if (x < -12 || x > this.w + 12) continue; const f = q.v > .5 ? (n >> 2) + i & 1 ? 2 : 1 : 0; this.one(this.tone(i, gold), x, y - (q.v > .5 ? Math.abs(Math.sin(n * .3 + i * 1.3)) * 3 : Math.abs(Math.sin(n * .07 + i * .9)) * 1.4), f, q.d ?? 1, BYTES, i + 1); }
      if (s.state === 'pull' || s.state === 'clear' && l.lever) this.leader(s, X(s.x - this.pull * 26), Y(s.y), n >> 2 & 1 ? 1 : 2, 1); else this.leader(s, X(s.x), Y(s.y), s.ground && Math.abs(s.vx) > .4 ? (n >> 2) % 2 + 1 : s.ground ? 0 : 3, s.face);
    }
    for (const b of s.bugs) { const x = X(b.x), y = Y(b.y); this.glow(x, y - 7, 22, '#ff3bd0', .6); this.g.drawImage(A.bug(n >> 2 & 7), x - 9, y - 13 - Math.abs(Math.sin(n * .15 + b.x)) * 3); if (A.hash(n >> 2, 4) > .6) this.box(x - 14 + A.hash(n >> 2, 5) * 20, y - 4 - A.hash(n >> 2, 6) * 12, 8, 2, '#29f0ff'); }
  }
  scarf(x, y, dir) { const { n } = this; this.box(x - 5, y - 5, 10, 2, '#1e8cff'); for (let i = 0; i < 5; i++) this.box(x - dir * (5 + i * 2) - 1, y - 5 + Math.sin(n * .3 - i * .8) * 1.4 * (i / 3), 2, 2, i % 2 ? '#1e8cff' : '#7ad0ff'); }
  leader(s, x, y, f, dir) { this.glow(x, y - 7, 20, '#ffdc3a', .35); this.one('hero', x, y, f, dir, BYTES, 0); this.scarf(x, y, dir); }

  machineAt(s, m, X, Y) {
    const { g, n } = this, xa = X(m.a), xb = X(m.b); if (xb < -80 || xa > this.w + 80) return; const active = s.m === m, t = active ? s.tx : null, ph = active ? phase(s) : null, ya = Y(groundAt(s.l, m.a)), yb = Y(groundAt(s.l, m.b)), stone = m.kind === 'bank' || m.kind === 'post';
    // つなぐ線
    const px = xa + 44, qx = xb - 44, sag = k => Math.sin(k * Math.PI) * 13; for (let i = 0; i <= qx - px; i++) { const k = i / (qx - px), y = ya - 34 + sag(k); this.box(px + i, y - 1, 1, 6, INK); this.box(px + i, y, 1, 4, i % 6 < 2 ? '#8a80c0' : '#5a5290'); this.box(px + i, y, 1, 1, '#c0b8ee'); }
    if (ph === 'write' || ph === 'log' || ph === 'apply') for (let i = 0; i < 7; i++) { const k = (n * .035 + i / 7) % 1, x = lerp(px, qx, k), y = ya - 32 + sag(k); this.glow(x, y, 9, '#8af0ff', .9); this.box(x - 2, y - 2, 4, 4, '#ffffff'); }
    if (ph === 'gap' && n % 6 < 3) for (let i = 0; i < 5; i++) { const k = (i + .5) / 5; this.box(lerp(px, qx, k) - 2, ya - 34 + sag(k), 4, 4, '#ffdc3a'); }
    for (const side of [0, 1]) {
      const x = side ? xb : xa, y = side ? yb : ya, img = this.get(m.kind + side, () => stone ? A.bank(side) : A.machine(m.kind === 'box' ? 'box' : 'cable', side)); g.drawImage(img, x - A.MW / 2, y - img.height + 2);
      const S = stone ? A.BANKSCREEN : A.SCREEN, sx = x - A.MW / 2 + S[0] + (stone ? 1 : 0), sy = y - img.height + 2 + S[1] + (stone ? 15 : 0), sw = S[2] - (stone ? 2 : 0), shh = S[3] - (stone ? 2 : 0);
      const count = t ? (side ? t.dst : t.src).filter(b => b === BYTES).length : active && m.kind === 'post' ? (side === +!!s.ledger ? s.n : 0) : side ? '' : s.n, hot = ph === 'gap' || ph === 'ready', lcd = stone ? ['#14214e', '#ffd86a'] : hot ? ['#ffdc3a', INK] : m.kind === 'box' ? ['#2a1c50', '#ffe07a'] : ['#c8f08a', '#1c4a3a'];
      this.box(sx, sy, sw, shh, lcd[0]); g.globalAlpha = .12; for (let k = 0; k < shh; k += 2) this.box(sx, sy + k, sw, 1, lcd[1]); g.globalAlpha = 1;
      if (count === '') this.big(text('?', lcd[1]), sx + sw / 2, sy + shh / 2, 2); else this.big(text(String(count), lcd[1]), sx + sw / 2, sy + shh / 2 + 1, String(count).length > 2 && sw < 60 ? 1 : 2);
      if (active && !stone) { const lab = side ? (ph === 'write' ? '▼' : '') : ph === 'erase' ? '×' : ''; if (lab && n % 16 < 10) this.big(text(lab, lcd[1]), sx + sw - 7, sy + 9, 1); }
      if (!stone) { this.box(x + 34, y - MHt(img) + 5, 3, 3, active ? n % 10 < 5 ? '#ff3b5c' : '#ffffff' : '#6c1048'); if (hot) this.glow(x, sy + 22, 62, '#ffdc3a', .5); } else if (active) this.glow(x, sy + 20, 46, '#ffd86a', .35);
    }
  }
  scaleAt(s, q, open, X, Y) {
    const { g } = this, gy = groundAt(s.l, q.x), x = X(q.x), y = Y(gy); if (x < -90 || x > this.w + 90) return; const T = this.get('gate', () => A.gate()), on = Math.abs(s.x - q.x) < 31 && s.y > gy - 4 && s.y < gy + 4 && (s.state === 'run'), dip = on ? 2 : 0;
    const e = open * open * (3 - 2 * open), H = Math.round(120 * (1 - e)); if (H > 0) { this.box(x + 36, y - 124, 30, 6, INK); this.box(x + 37, y - 123, 28, 4, '#ffdc3a'); g.drawImage(T, 0, 120 - H, 26, H, x + 38, y - 120, 26, H); }
    this.box(x - 32, y - 5 + dip, 65, 6, INK); for (let i = 0; i < 63; i++) this.box(x - 31 + i, y - 4 + dip, 1, 3, (i >> 3) % 2 ? '#ffdc3a' : '#f0405a'); this.box(x - 31, y - 4 + dip, 63, 1, '#fff6c8');
    const ok = q.exact ? s.n === q.need : s.n >= q.need; this.plate(x - 4, y - 104, `${on || s.n > 1 ? s.n : s.n}/${q.need}`, open > 0 || ok, y - 6, q.exact);
  }
  sign(s, q, x, y, passed) { if (x < -60 || x > this.w + 60 || passed) return; this.plate(x, y - 78, `${s.n}/${q.need}`, s.n >= q.need, y); for (let i = 0; i < 3; i++) { const k = (this.n * .5 + i * 14) % 42; this.box(x + 22, y - 12 - k, 5, 2, '#ffdc3a'); this.box(x + 24, y - 14 - k, 1, 2, '#ffdc3a'); } }
  plate(x, y, str, ok, foot, exact) { const c = text(str, ok ? INK : '#ffffff'), w = c.width + 12; this.box(x - 2, y + 20, 4, foot - y - 20, INK); this.box(x - 1, y + 20, 1, foot - y - 20, '#c0b8ee'); this.panel(x - w / 2, y, w, 22, ok ? '#fff6b0' : '#ff8a9a', ok ? '#ffdc3a' : '#c02850'); this.g.drawImage(c, Math.round(x - c.width / 2), y + 2); if (exact) this.big(text(L('ぴったり', 'exactly'), '#ffdc3a', INK), x, y - 8, 1); }
  leverAt(s, X, Y) {
    const { g } = this, q = s.l.lever, y = Y(groundAt(s.l, q.x)), x = X(q.x) + 20; if (x > this.w + 80 || x < -140) return; g.drawImage(this.get('lever', A.lever), x, y - 148); const u = this.pull, e = u * u * (3 - 2 * u), a = lerp(.75, -.75, e) - Math.PI / 2 + (u > 0 && u < 1 ? Math.sin(this.n) * .02 : 0), bx = x + 61, by = y - 48;
    for (let k = 0; k < 92; k++) { const px = bx + Math.cos(a) * k, py = by + Math.sin(a) * k; this.box(px - 5, py - 5, 10, 10, INK); } for (let k = 0; k < 92; k++) { const px = bx + Math.cos(a) * k, py = by + Math.sin(a) * k; this.box(px - 3, py - 3, 7, 7, k % 14 < 7 ? '#c0c6e8' : '#8a90bc'); this.box(px - 3, py - 3, 2, 2, '#ffffff'); }
    const tx = bx + Math.cos(a) * 98, ty = by + Math.sin(a) * 98; g.drawImage(this.get('knob', () => { const [c, k] = A.canvas(36, 36); k.drawImage(A.paint(36, 36, (i, j) => { const d = Math.hypot(i - 17.5, j - 17.5); return d > 17 ? null : d > 15 ? A.rgb(INK) : A.pick(['#a81444', '#ff3b5c', '#ff8a8a', '#ffffff'], .55 - (i + j - 35) / 56, i, j); }), 0, 0); return c; }), Math.round(tx - 18), Math.round(ty - 18)); this.glow(tx, ty, 50, '#ff3b5c', .5);
    if (u > 0) { const ex = X(s.x - 40 - u * 26), ey = Y(s.y) - 30; for (let k = 0; k <= 60; k++) { const v = k / 60; this.box(lerp(tx, ex, v), lerp(ty, ey, v) + Math.sin(v * 3.14) * 5, 3, 2, k % 4 < 2 ? '#fff2c0' : '#c89a5a'); } }
    this.big(text(L('まちの電源', 'CITY POWER'), '#ffdc3a', INK), bx, y - 28, 1); this.plate(x - 34, y - 112, `${s.n}/${q.need}`, s.n >= q.need, y);
  }
  flag(x, y) { const { n } = this; this.box(x - 2, y - 92, 5, 92, INK); this.box(x - 1, y - 92, 2, 92, '#ffffff'); for (let i = 0; i < 44; i++) { const d = Math.round(Math.sin(n * .09 - i * .16) * (i / 12)); this.box(x + 3 + i, y - 91 + d, 1, 30, INK); this.box(x + 3 + i, y - 90 + d, 1, 28, '#ff3b5c'); this.box(x + 3 + i, y - 90 + d, 1, 2, '#ff9a9a'); const u = i - 22, p = r => Math.abs(Math.abs(Math.sqrt(Math.max(0, 81 - u * u))) - r); if (Math.abs(u) < 9) for (let j = -9; j < 9; j++) { const q = Math.hypot(u, j); if ((q > 6 && q < 9 && !(Math.abs(u) < 4 && j < 0)) || (Math.abs(u) < 1.5 && j < 1)) this.box(x + 3 + i, y - 75 + j + d, 1, 1, '#ffffff'); } } }

  letters(s, X, Y) {
    const at = (p, u) => { const v = p.dir > 0 ? u : 1 - u; return [X(lerp(s.m.a, s.m.b, v)), Y(-96 - Math.sin(v * Math.PI) * (34 + p.lane * 26)) + (p.dir < 0 ? 26 : 0)]; };
    for (const p of s.letters) { const [x, y] = at(p, p.t / flight); this.paper(x, y, p.dir); }
    this.papers = this.papers.filter(p => this.n - p.at < 26); for (const p of this.papers) { const [x, y] = at(p, p.t / flight), k = this.n - p.at; for (let i = 0; i < 6; i++) this.box(x + Math.cos(i * 1.05) * k * .8, y + Math.sin(i * 1.05) * k * .5 + k * k * .04, 3, 3, i % 2 ? '#ff8a3c' : '#5a3a4a'); }
  }
  paper(x, y, dir) { const c = dir > 0 ? ['#ffffff', '#ff3b5c'] : ['#8af0ff', '#1766b4']; this.glow(x, y, 20, c[0], .5); this.box(x - 11, y - 8, 22, 16, INK); this.box(x - 10, y - 7, 20, 14, c[0]); for (let i = 0; i < 9; i++) { this.box(x - 10 + i, y - 7 + i * .6, 1, 1, c[1]); this.box(x + 9 - i, y - 7 + i * .6, 1, 1, c[1]); } this.big(dir > 0 ? text('7', c[1]) : text('✓', c[1]), x + 1, y + 2, 1); }
  storm(s, X, Y) {
    const { g, w, h, n } = this, wet = 1 - this.dawnT; if (s.bolt || s.state === 'off' || s.role === 'seal') { g.globalAlpha = .5 * wet; for (let i = 0; i < 90 * wet; i++) { const v = 5 + A.hash(i, 1) * 5, y = (A.hash(i, 2) * h + n * v) % (h + 20) - 10, x = ((A.hash(i, 3) * w - y * .35 - n * .6) % w + w) % w; this.box(x, y, 1, 4 + v * .5, '#a8c8ff'); this.box(x - 1, y + 4, 1, 3, '#6890d0'); } g.globalAlpha = 1; }
    if (s.bolt && s.bolt < WARN) { const u = 1 - s.bolt / WARN; if (n % 6 < 3) g.drawImage(this.get('warn' + w + (u * 4 | 0), () => A.paint(w, 70, (x, y) => (u * 4 | 0) / 4 * .5 + .12 - y / 120 + (A.fbm(x / 30, y / 12) - .5) * .5 > A.bayer(x, y) ? [255, 226, 130, 200] : null)), 0, 0); }
    const age = n - (this.boltAt ?? -99); if (age < 14) { let x = X(this.boltX), y = 0; const end = Y(-110); while (y < end) { const nx = x + (A.hash(y, this.boltAt) - .5) * 26, ny = y + 9; for (let k = 0; k < 9; k++) { const q = lerp(x, nx, k / 9); this.box(q - 3, y + k, 8, 1, '#8ab0ff'); this.box(q - 1, y + k, 4, 1, '#ffffff'); } x = nx; y = ny; } }
    if (this.flash > .05) { g.globalAlpha = Math.min(.85, this.flash); this.box(0, 0, w, h, '#f4f4ff'); g.globalAlpha = 1; }
  }
  stampIcon(x, y, k = 1) { const b = (a, c, d, e, f) => this.box(x + a * k, y + c * k, d * k, e * k, f); b(-5, -8, 10, 16, INK); b(-7, 3, 14, 7, INK); b(-4, -7, 8, 11, '#d89a5a'); b(-4, -7, 3, 11, '#ffd8a0'); b(-6, 4, 12, 3, '#8a4a2c'); b(-6, 7, 12, 2, '#ff3b5c'); }

  hud(s, X, Y) {
    const { g, w, h, n, l } = this, gold = l.gold; const icon = A.pochi(gold ? 'gold' : 'hero', 0, false, 1), k = this.bump > .2 ? 2 : 1, num = text('×' + Math.round(this.shown), '#ffdc3a'); this.panel(8, 8, 40 + num.width + 6, 24, '#ffdc3a'); g.drawImage(icon, 13, 5 - (n % 40 < 6 ? 2 : 0), 24, 26); this.big(num, 40 + num.width / 2, 20, 1); if (k > 1) this.glow(30, 20, 44, '#ffdc3a', this.bump);
    if (!l.free) { const a = Math.min(92, w - 150), x0 = w - a - 16, end = l.goal ?? l.lever.x, u = x => x0 + clamp((x - l.start) / (end - l.start)) * a; this.panel(x0 - 6, 8, a + 14, 14); this.box(x0, 14, a, 2, '#6c62a0'); for (const m of s.machines) this.box(u(m.a) - 2, 11, 5, 8, m.kind === 'box' ? '#ffc83a' : gold ? '#c4caee' : '#2cc0b8'); for (const q of [...l.scales, ...l.cliffs]) this.box(u(q.x), 11, 2, 8, '#ff5a7a'); this.box(u(s.x) - 2, 12, 5, 5, '#ffdc3a'); this.box(u(s.x) - 1, 11, 3, 1, '#ff3b5c'); }
    if (s.bolt) { const a = 64, x0 = w - a - 20, u = 1 - Math.min(1, s.bolt / 230), hot = s.bolt < WARN; this.panel(x0 - 14, 28, a + 24, 12, hot && n % 8 < 4 ? '#ffdc3a' : '#6c62a0'); this.box(x0 - 9, 30, 4, 4, '#ffdc3a'); this.box(x0 - 11, 33, 4, 2, '#ffdc3a'); this.box(x0 - 11, 35, 3, 4, '#ffdc3a'); this.box(x0, 32, a, 4, '#322a5c'); this.box(x0, 32, a * u, 4, hot ? '#ff3b5c' : '#ffdc3a'); }
    if (s.state === 'send') s.tx.kind === 'bank' ? this.ledger(s, X, Y) : this.timeline(s); if (s.state === 'post') this.receipt(s, X, Y); this.button(s);
  }
  /** 電源スイッチ。はんこを拾うと、はんこに替わる */
  button(s) { const { h, n } = this, hot = ['gap', 'ready'].includes(phase(s)) && !(s.m?.auto), x = 26, y = h - 26, seal = s.role === 'seal'; if (this.lift || seal && s.state === 'run') return; if (hot) this.glow(x, y, 40, '#ffdc3a', n % 8 < 4 ? 1 : .5); const c = this.get('btn', () => A.paint(36, 36, (i, j) => { const d = Math.hypot(i - 17.5, j - 17.5); return d > 17 ? null : d > 15 ? A.rgb(INK) : d > 13 ? A.rgb('#ffffff') : A.pick(['#8a1040', '#d8244e', '#ff4a66', '#ff9a9a'], .6 - (i + j - 35) / 60, i, j); })); this.g.drawImage(c, x - 18, y - 18); if (seal) this.stampIcon(x, y, 1); else { for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, up = Math.abs(a - 4.712) < .7; if (!up) this.box(x + Math.cos(a) * 6.5 - 1, y + Math.sin(a) * 6.5, 2, 2, '#ffffff'); } this.box(x - 1, y - 9, 2, 8, '#ffffff'); } this.big(text('X', '#ffdc3a', INK), x + 17, y + 12, 1); }
  timeline(s) {
    const { w, h, n } = this, a = Math.min(w - (this.lift ? 20 : 76), 290), x = (w - a) / 2 + (this.lift ? 0 : 18), y = h - 38 - this.lift, W = [.41, .18, .41], C = [['#1f9fb0', '#5ce0e0'], ['#8a6a10', '#ffdc3a'], ['#9a2050', '#ff5a7a']], lab = [L('さきに書く', 'write copy'), L('いま!', 'NOW'), L('もとを消す', 'erase original')], [seg, u] = s.sendT < ENTER ? [0, 0] : progress(s); this.panel(x - 4, y - 4, a + 8, 30, seg === 1 ? '#ffdc3a' : '#6c62a0'); let p = x;
    W.forEach((v, i) => { const b = a * v, on = i < seg ? 1 : i === seg ? u : 0; this.box(p, y, b - 2, 22, C[i][0]); this.box(p, y, (b - 2) * on, 22, C[i][1]); if (i === 1 && seg === 1 && n % 6 < 3) this.box(p, y, b - 2, 22, '#ffffff'); this.big(text(lab[i], (i === seg ? u > .5 || i === 1 : i < seg) ? INK : i === 1 ? '#ffdc3a' : '#ffffff'), p + b / 2, y + 11, 1); if (i === seg) { const m = p + (b - 2) * u; this.box(m - 2, y - 7, 5, 36, INK); this.box(m - 1, y - 6, 3, 34, '#ffffff'); } p += b; });
  }
  /** 銀行の帳簿。2行とも書けてから、印を押す */
  ledger(s, X, Y) {
    const { g, w, h, n } = this, t = s.tx, x = clamp(X((s.m.a + s.m.b) / 2) - 68, 4, w - 140), y = this.h > 300 ? Y(-178) : 34, a = Math.min(t.n, t.log.length), b = Math.max(0, t.log.length - t.n), rdy = phase(s) === 'ready'; this.box(x + 3, y + 3, 136, 84, '#00000055'); this.box(x - 1, y - 1, 138, 86, INK); this.box(x, y, 136, 84, '#fff6dc'); this.box(x, y, 136, 18, '#22366e'); this.big(text(L('帳簿', 'LEDGER'), '#ffd86a'), x + 68, y + 10, 1); for (const k of [38, 58]) this.box(x + 6, y + k - 1, 124, 1, '#d8b890');
    [[L('左から引く', 'take left'), a, '#ff5a7a', 19], [L('右に足す', 'give right'), b, '#1f9fb0', 39]].forEach(([str, v, c, dy]) => { g.drawImage(text(str, '#3a2a5c'), Math.round(x + 5), Math.round(y + dy)); for (let i = 0; i < t.n; i++) this.box(x + 92 + (i % 5) * 8, y + dy + 3 + (i / 5 | 0) * 7, 6, 5, i < v ? c : '#ead8b8'); });
    if (t.sealed) { const k = Math.min(1, (n - (this.sealAt ?? 0)) / 6), r = lerp(24, 13, k); for (let i = 0; i < 80; i++) this.box(x + 68 + Math.cos(i / 80 * 6.283) * r - 1, y + 70 + Math.sin(i / 80 * 6.283) * r - 1, 3, 3, '#e0244e'); this.big(text(L('済', 'OK'), '#e0244e'), x + 68, y + 70, 1); } else if (rdy && !s.m.auto) this.big(text(L('いま、はんこ!', 'STAMP NOW'), n % 10 < 5 ? '#e0244e' : '#22366e'), x + 68, y + 70, 1); else this.big(text(L('印はまだ', 'no seal yet'), '#b8a080'), x + 68, y + 70, 1);
  }
  receipt(s, X, Y) { const { w } = this, x = clamp(w / 2 - 78, 4, w), y = this.h - 40 - this.lift; this.panel(x, y, 156, 28, s.ledger ? '#ffdc3a' : '#6c62a0'); this.big(text(s.acked ? L('返事がとどいた!', 'Receipt arrived!') : s.ledger ? L('済んだ。返事がまだ', 'Done, no receipt') : L('#7 を送れ! 連打OK', 'Send #7! Mash it'), s.ledger ? '#ffdc3a' : '#ffffff'), x + 78, y + 14, 1); }
}
const MHt = img => img.height - 2;
