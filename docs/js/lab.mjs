// ラボ。ゲームと同じ tx.mjs / net.mjs を、部品ごとに動かして確かめる
import * as A from './art.mjs'; import { L } from './i18n.mjs'; import { cutAt, length, BYTES } from './tx.mjs'; import { Link, Teller } from './net.mjs';
const { INK, text } = A, $ = q => document.querySelector(q); let on = false, raf = 0, last = 0, acc = 0, n = 0, parts = []; export const debug = {};
const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const mid = (g, str, x, y, col = '#ffffff', k = 1, sh = null) => { const c = text(str, col, sh); g.drawImage(c, Math.round(x - c.width * k / 2), Math.round(y - 9 * k), c.width * k, c.height * k); };
const left = (g, str, x, y, col = '#ffffff') => g.drawImage(text(str, col, INK), Math.round(x), Math.round(y - 9));
const setup = (id, w, h) => { const c = $('#c' + id); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return g; };
const pochi = (g, x, y, i = 0, kind = 'hero') => g.drawImage(A.pochi(kind, 0, (n + i * 31) % 170 < 5, 1), Math.round(x - 6), Math.round(y - 13));
const wide = () => innerWidth > 720;

/** 1. どこで切るか。全部の切りかたを試した結果を、山の形で並べる */
function mountain() {
  const W = wide() ? 400 : 260, H = 220, g = setup(1, W, H), N = 16, GAP = 26; let kind = 'copy', at = .3, res = null, wait = 0, all, len, hill;
  const calc = () => { len = length(kind, N, kind === 'copy' ? GAP : 0); all = Array.from({ length: len + 1 }, (_, k) => cutAt(kind, N, GAP, k)); hill = draw(); };
  const sky = A.sky(1, W, H), x0 = 14, x1 = W - 14, base = H - 40, Y = v => base - v * 3.7;
  const draw = () => A.paint(W, H, (x, y) => { if (x < x0 || x >= x1 || y >= base) return; const r = all[Math.round((x - x0) / (x1 - x0) * len)], d = y - Math.round(Y(r.total)); if (r.broken && (d === -4 || d === -3)) return [255, 59, 208]; if (d < -1) return; if (d < 0) return A.rgb(INK); return A.pick(kind === 'copy' ? ['#fffbd0', '#ffdc3a', '#ff8258', '#a62c86', '#5a1f7c'] : ['#ffffff', '#cdd2f2', '#8b94cc', '#4c5494', '#262c60'], d / 80, x, y); });
  calc();
  const cut = () => { res = all[Math.round(at * len)]; wait = 46; }, say = () => { const k = Math.round(at * len), r = all[k], w = N * BYTES; $('#s1').innerHTML = kind === 'copy' ? (k < w ? L(`${r.right}匹まで書けた。元の16匹もまだいる。いま切ると <b>${r.total}匹</b>${r.broken ? 'と、書きかけのバグが1匹' : ''}`, `${r.right} written, all 16 originals still there. Cut now: <b>${r.total}</b>${r.broken ? ' plus one half-written bug' : ''}`) : k <= w + GAP ? L('全部書けて、まだ1匹も消えていない。いま切ると <b>ちょうど2倍の32匹</b>', 'Everything written, nothing erased. Cut now: <b>exactly double, 32</b>') : L(`元を消しはじめた。いま切ると <b>${r.total}匹</b>${r.broken ? 'と、消しかけのバグが1匹' : ''}`, `Erasing has begun. Cut now: <b>${r.total}</b>${r.broken ? ' plus one half-erased bug' : ''}`)) : r.right ? L('印を押したあと。いま切っても、帳簿からやり直して <b>右に16匹</b>', 'Sealed. Cut now and the ledger is replayed: <b>16 on the right</b>') : L('印がまだない。いま切ると、帳簿ごと捨てて <b>左に16匹</b>', 'Not sealed. Cut now and the ledger is thrown away: <b>16 on the left</b>'); };
  $('#p1').oninput = e => { at = +e.target.value; res = null; say(); }; $('#x1').onclick = cut; document.querySelectorAll('[data-k1]').forEach(b => b.onclick = () => { kind = b.dataset.k1; document.querySelectorAll('[data-k1]').forEach(q => q.setAttribute('aria-pressed', q === b)); calc(); res = null; say(); });
  const c = g.canvas, drag = e => { const r = c.getBoundingClientRect(); at = Math.max(0, Math.min(1, ((e.clientX - r.left) / r.width * W - x0) / (x1 - x0))); $('#p1').value = at; res = null; say(); }; c.onpointerdown = e => { c.setPointerCapture(e.pointerId); drag(e); }; c.onpointermove = e => e.buttons && drag(e); say();
  debug.cut = (k, v) => { at = v; kind = k; calc(); $('#p1').value = v; say(); };
  return () => {
    if (wait > 0) wait--; g.drawImage(sky, 0, 0); const xw = x1 - x0; g.drawImage(hill, 0, 0);
    box(g, 0, base, W, H - base, INK); for (let x = x0; x < x1; x += 4) box(g, x, Y(16), 2, 1, '#ffffff'); left(g, '16', x0, Y(16) - 8, '#ffffff'); if (kind === 'copy') { for (let x = x0; x < x1; x += 4) box(g, x, Y(32), 2, 1, '#ffffff'); left(g, '32', x0, Y(32) - 8, '#ffffff'); }
    const seg = kind === 'copy' ? [[0, 64 / len, '#2cc0b8', L('書く', 'write')], [64 / len, (64 + GAP) / len, '#ffdc3a', L('間', 'gap')], [(64 + GAP) / len, 1, '#ff3b5c', L('消す', 'erase')]] : [[0, .5, '#8b94cc', L('帳簿に書く', 'ledger')], [.5, .52, '#ff3b5c', ''], [.52, 1, '#ffdc3a', L('動かす', 'apply')]];
    for (const [a, b, col, s] of seg) { box(g, x0 + a * xw, base + 6, (b - a) * xw - 1, 20, col); if (s) mid(g, s, x0 + (a + b) / 2 * xw, base + 17, INK); }
    const X = x0 + at * xw, r = all[Math.round(at * len)], top = Y(r.total); box(g, X - 1, 30, 3, base, INK); box(g, X, 30, 1, base, '#ffffff'); pochi(g, X, top - Math.abs(Math.sin(n * .1)) * 5); mid(g, String(r.total), Math.max(30, Math.min(W - 30, X)), 22, '#ffdc3a', 2, INK);
    if (wait > 0) { g.globalAlpha = Math.min(1, wait / 14); box(g, 0, 0, W, H, '#0a0518'); g.globalAlpha = 1; const m = Math.min(1, (46 - wait) / 8); if (wait > 8) for (let i = 0; i < res.total * m; i++) { const R = i >= res.left, k = R ? i - res.left : i; g.drawImage(A.pochi('dark', 0, false, 1), (R ? W * .72 : W * .22) - 24 + k % 5 * 10 | 0, base - 30 - (k / 5 | 0) * 9); } }
  };
}

/** 2. 嵐の通信路。64包みの絵を送る */
const PIC = ['................', '.......rr.......', '.......rR.......', '.....kkkkkk.....', '...kkyyyyyykk...', '..kywwyyyyyyyk..', '..kywyyyyyyyyk..', '.kyyyyyyyyyyyyk.', '.kyyykyyyykyyyk.', '.kyyykyyyykyyyk.', '.kypyyyyyyyypyk.', '.kooyyykkyyyook.', '..kooyyyyyyook..', '..kkooooooookk..', '...kk......kk...', '................'];
const PAL = { '.': [70, 188, 214], r: [255, 59, 92], R: [168, 20, 68], k: [27, 15, 58], y: [255, 220, 58], w: [255, 251, 216], o: [243, 154, 30], p: [255, 125, 98], ' ': [255, 220, 58] };
function picture() { return Array.from({ length: 64 }, (_, i) => Uint8Array.from([0, 1, 2, 3].flatMap(k => PAL[PIC[(i >> 3) * 2 + (k >> 1)][(i & 7) * 2 + (k & 1)]]))); }
/** 合体する星からの重力波に似せた波。振動がしだいに速く、強くなる */
export const WAVE = Array.from({ length: 512 }, (_, i) => { const t = i / 512, tau = Math.max(.02, 1 - t * 1.03); return i > 500 ? 0 : Math.sin(46 * (1 - tau ** .625) * 2.2) * .22 * tau ** -.25 * (.4 + t * 1.2); });
function waveform() { return Array.from({ length: 64 }, (_, i) => Uint8Array.from({ length: 8 }, (_, k) => Math.round(127 + WAVE[i * 8 + k] * 118))); }
/** 予想の波との一致度（相関係数） */
export function match(got) { const a = WAVE.map(v => Math.round(127 + v * 118) - 127), b = WAVE.map((_, i) => (got[i >> 3]?.[i & 7] ?? 127) - 127); let s = 0, p = 0, q = 0; a.forEach((v, i) => { s += v * b[i]; p += v * v; q += b[i] * b[i]; }); return Math.max(0, s / Math.sqrt(p * q || 1)); }
function storm() {
  const W = wide() ? 400 : 260, H = 236, g = setup(2, W, H), back = A.sky(2, W, H); let o = { number: true, check: true, ack: true }, loss = .3, what = 'pic', link, seed = 3, boom = [];
  const start = () => { link = new Link(what === 'pic' ? picture() : waveform(), { ...o, loss, noise: loss * .5, seed, window: 7, wait: 84 }); boom = []; }; start(); debug.link = () => link; debug.set = (a, b) => { Object.assign(o, a); if (b) what = b; start(); };
  document.querySelectorAll('[data-t2]').forEach(b => b.onclick = () => { const k = b.dataset.t2; o[k] = !o[k]; b.setAttribute('aria-pressed', o[k]); start(); }); document.querySelectorAll('[data-w2]').forEach(b => b.onclick = () => { what = b.dataset.w2; document.querySelectorAll('[data-w2]').forEach(q => q.setAttribute('aria-pressed', q === b)); start(); });
  $('#p2').oninput = e => { loss = +e.target.value; $('#o2').textContent = Math.round(loss * 100) + '%'; start(); }; $('#x2').onclick = () => { seed++; start(); };
  const S = wide() ? 96 : 72, xa = 10, xb = W - S - 10, y0 = 62, draw = (data, x, sent) => {
    box(g, x - 4, y0 - 4, S + 8, S + 8, INK); box(g, x - 2, y0 - 2, S + 4, S + 4, '#6c62a0'); box(g, x, y0, S, S, '#0a0820'); const z = S / 16;
    if (what === 'pic') for (let i = 0; i < 64; i++) { const b = data[i]; if (!b) continue; for (let k = 0; k < 4; k++) box(g, x + ((i & 7) * 2 + (k & 1)) * z, y0 + ((i >> 3) * 2 + (k >> 1)) * z, z + .4, z + .4, `rgb(${b[k * 3]},${b[k * 3 + 1]},${b[k * 3 + 2]})`); }
    else { box(g, x, y0 + S / 2, S, 1, '#2c4a8a'); for (let c = 0; c < S; c++) { let lo = 999, hi = -1; for (let i = Math.floor(c / S * 512); i <= Math.min(511, (c + 1) / S * 512); i++) { const v = data[i >> 3]?.[i & 7]; if (v === undefined) continue; lo = Math.min(lo, v); hi = Math.max(hi, v); } if (hi >= 0) box(g, x + c, y0 + S / 2 - (hi - 127) / 128 * S * .48, 1, Math.max(1, (hi - lo) / 128 * S * .48), '#8af0ff'); } } };
  return () => {
    link.tick(); g.drawImage(back, 0, 0); for (let i = 0; i < 60 * loss * 2; i++) { const y = (A.hash(i, 2) * H + n * (5 + i % 4)) % H; box(g, (A.hash(i, 3) * W - y * .3 + W) % W, y, 1, 6, '#6890d0'); } if (link.log.includes('lost') && loss > .3 && n % 3 === 0) box(g, 0, 0, W, 40, '#ffffff33');
    draw(link.data, xa); draw(link.got, xb); mid(g, L('観測所', 'SENDER'), xa + S / 2, y0 - 16, '#ffd86a', 1, INK); mid(g, L('研究室', 'RECEIVER'), xb + S / 2, y0 - 16, '#ffd86a', 1, INK);
    const px = xa + S + 6, qx = xb - 6; for (const p of link.air) { const u = p.dir > 0 ? p.t / link.flight : 1 - p.t / link.flight, x = px + (qx - px) * u, y = y0 + (p.dir > 0 ? 4 : S * .56) + p.lane * S * .38 - Math.sin(u * Math.PI) * 9; if (p.dir > 0) { box(g, x - 7, y - 5, 14, 11, INK); box(g, x - 6, y - 4, 12, 9, p.hit ? '#ff3bd0' : '#ffffff'); if (o.number) for (let k = 0; k < 6; k++) box(g, x - 5 + k * 2, y - 2, 1, (p.i >> k & 1) ? 5 : 2, INK); } else { box(g, x - 5, y - 4, 10, 9, INK); box(g, x - 4, y - 3, 8, 7, '#5ce0a0'); } if (p.lost && p.t / link.flight > p.die - .05) boom.push({ x, y, t: 0 }); }
    for (const b of boom) { b.t++; for (let i = 0; i < 6; i++) box(g, b.x + Math.cos(i) * b.t, b.y + Math.sin(i) * b.t + b.t * b.t * .04, 2, 2, i & 1 ? '#ff8a3c' : '#ffdc3a'); } boom = boom.filter(b => b.t < 14);
    const c = link.count, cells = [[L('送った', 'sent'), c.sent + c.resent, '#ffffff'], [L('消えた', 'lost'), c.lost, '#ff8a3c'], [L('壊れた', 'broken'), c.broken, '#ff7ae0'], [L('重複', 'twice'), c.double, '#5ce0a0']]; cells.forEach(([k, v, col], i) => { const x = W * (i + .5) / 4; mid(g, k, x, H - 42, '#ffffff', 1, INK); mid(g, String(v), x, H - 20, col, 1, INK); });
    const got = link.got.filter(Boolean).length, same = link.data.filter((d, i) => link.got[i] && d.every((v, k) => v === link.got[i][k])).length;
    if (n % 6 === 0) $('#s2').innerHTML = (link.done ? (same === 64 && link.got.length === 64 ? L('<b>64個すべて、元と同じ。</b>', '<b>All 64 identical to the original.</b>') : !o.number ? L(`<b>${got}個届いた。</b>番号がないので、二重も順番ちがいも見分けられず、ずれていく。`, `<b>${got} arrived.</b> Without numbers, repeats and swaps cannot be told apart.`) : !o.ack ? L(`<b>${got}個しか届いていない。</b>送った側は、抜けたことを知らない。`, `<b>Only ${got} arrived,</b> and the sender does not know.`) : L(`<b>${64 - same}個が、壊れたまま。</b>確かめないので、受けとってしまう。`, `<b>${64 - same} are corrupted</b> and were accepted unchecked.`)) : L(`${got} / 64`, `${got} / 64`)) + (what === 'wave' ? L(` 予想の波との一致度 <b>${Math.round(match(link.got) * 100)}%</b>`, ` Match with the expected wave: <b>${Math.round(match(link.got) * 100)}%</b>`) : '');
  };
}

/** 3. 送金ボタンの連打 */
function mash() {
  const W = wide() ? 400 : 260, H = 210, g = setup(3, W, H), back = A.sky(2, W, H, true); let teller, id = true, fly = [], burst = [], sent = 0, shake = 0; const reset = () => { teller = new Teller(10000, 0, id); fly = []; sent = 0; }; reset();
  const send = () => { if (fly.length < 30) { fly.push({ t: 0, k: sent++, lane: A.hash(sent, 4) }); } }; $('#x3').onclick = send; $('#r3').onclick = reset; $('#i3').onclick = e => { id = !id; e.currentTarget.setAttribute('aria-pressed', id); reset(); }; debug.send = send; debug.id = v => { id = v; $('#i3').setAttribute('aria-pressed', v); reset(); };
  const imgs = [A.bank(0), A.bank(1)], xa = wide() ? 62 : 50, xb = W - xa, gy = H - 26;
  return () => {
    for (const f of fly) { f.t++; if (f.t === 46) { const r = teller.handle(7, 1000); f.again = r.again; f.ok = r.ok; shake = r.again ? 0 : 4; burst.push({ x: xb, y: 60, t: 0, again: r.again, ok: r.ok }); } } fly = fly.filter(f => f.t < 46); shake *= .8;
    g.drawImage(back, 0, 0); box(g, 0, gy, W, 30, INK); box(g, 0, gy, W, 4, '#cdd2f2'); imgs.forEach((im, i) => { const x = (i ? xb : xa) + (i ? Math.sin(n) * shake : 0); g.drawImage(im, Math.round(x - A.MW / 2), gy - im.height + 2); mid(g, i ? 'B' : 'A', x, gy - im.height + 54, '#c4caee'); mid(g, String(i ? teller.b : teller.a), x, gy - im.height + 72, '#ffd86a'); });
    for (let i = 0; i < teller.a / 1000; i++) pochi(g, xa - 18 + i % 5 * 9, gy - (i / 5 | 0) * 9 + 1, i, 'gold'); for (let i = 0; i < teller.b / 1000; i++) pochi(g, xb - 18 + i % 5 * 9, gy - (i / 5 | 0) * 9 + 1, i, 'gold');
    for (const f of fly) { const u = f.t / 46, x = xa + (xb - xa) * u, y = 70 - Math.sin(u * Math.PI) * (26 + f.lane * 26); box(g, x - 11, y - 8, 22, 17, INK); box(g, x - 10, y - 7, 20, 15, '#ffffff'); mid(g, id ? '7' : '?', x + 1, y + 1, '#ff3b5c'); }
    for (const b of burst) { b.t++; mid(g, b.again ? L('済み', 'done') : b.ok ? '1000' : '×', b.x, b.y - b.t * .8, b.again ? '#ffffff' : '#ffdc3a', 1, INK); } burst = burst.filter(b => b.t < 34);
    if (n % 6 === 0) $('#s3').innerHTML = sent === 0 ? L('1000円の送金ボタン。返事が来ないつもりで、何度も押してみる。', 'A button that sends 1000 yen. Pretend no reply came, and press it again and again.') : id ? L(`${sent}回送って、動いたのは <b>1回だけ</b>。受付が #7 を覚えていて、2回目からは前の返事を返す。`, `Sent ${sent} times, moved <b>once</b>. The teller remembers #7 and repeats its first answer.`) : L(`${sent}回送って、<b>${teller.b / 1000}回</b>動いた。受付には、別々の送金に見えている。`, `Sent ${sent} times, moved <b>${teller.b / 1000} times</b>. Each one looks like a new payment.`);
  };
}

export function show(el) {
  hide(); el.innerHTML = `
<section><h2>${L('切る場所で、数が変わる', 'Where you cut decides how many')}</h2><p>${L('16匹を転送する。山の高さは、その瞬間に電源を切ったとき、保存データに残る数。横にすべらせて切ってみる。', 'Transfer 16. The height is how many remain in the save data if the power is cut at that moment. Slide, then cut.')}</p><div class="stage"><canvas id="c1"></canvas></div><div class="bar"><button data-k1="copy" aria-pressed="true">${L('書いて、消す', 'Write, erase')}</button><button data-k1="bank" aria-pressed="false">${L('帳簿と印（銀行）', 'Ledger and seal (bank)')}</button><label>${L('切る場所', 'Cut at')}<input id="p1" type="range" min="0" max="1" step=".002" value=".3"></label><button id="x1">${L('電源を切る', 'Cut the power')}</button></div><p class="say" id="s1"></p></section>
<section><h2>${L('嵐の中を、64個にわけて送る', 'Sixty-four parcels through a storm')}</h2><p>${L('絵か、重力波に似せた波を送る。3つのしくみを1つずつ外すと、それぞれ別の壊れかたをする。', 'Send a picture, or a wave shaped like a gravitational-wave signal. Remove each safeguard and it breaks in its own way.')}</p><div class="stage"><canvas id="c2"></canvas></div><div class="bar"><button data-t2="number" aria-pressed="true">${L('番号', 'Numbers')}</button><button data-t2="check" aria-pressed="true">${L('誤り検出', 'Checksum')}</button><button data-t2="ack" aria-pressed="true">${L('受信確認と再送', 'ACK and resend')}</button><label>${L('嵐', 'Storm')}<input id="p2" type="range" min="0" max=".6" step=".05" value=".3"><output id="o2">30%</output></label></div><div class="bar"><button data-w2="pic" aria-pressed="true">${L('絵', 'Picture')}</button><button data-w2="wave" aria-pressed="false">${L('重力波', 'Gravitational wave')}</button><button id="x2">${L('もう一度送る', 'Send again')}</button></div><p class="say" id="s2"></p></section>
<section><h2>${L('連打しても、1回だけ', 'Mash it. It counts once')}</h2><p>${L('返事が来ないとき、届いていないのか、返事だけが消えたのかは区別できない。だから、同じ取引番号で送り直す。', 'When no reply comes, you cannot tell whether the request or only the reply was lost. So you resend with the same transaction ID.')}</p><div class="stage"><canvas id="c3"></canvas></div><div class="bar"><button id="x3">${L('1000円を送る', 'Send 1000 yen')}</button><button id="i3" aria-pressed="true">${L('取引番号 #7', 'Transaction ID #7')}</button><button id="r3">${L('最初から', 'Reset')}</button></div><p class="say" id="s3"></p></section>`;
  parts = [mountain(), storm(), mash()]; on = true; last = performance.now(); const loop = now => { if (!on) return; raf = requestAnimationFrame(loop); acc += Math.min(100, now - last); last = now; let k = 0; while (acc >= 1000 / 60 && k++ < 4) { acc -= 1000 / 60; n++; parts.forEach(f => f()); } }; raf = requestAnimationFrame(loop);
}
export const hide = () => { on = false; cancelAnimationFrame(raf); };
