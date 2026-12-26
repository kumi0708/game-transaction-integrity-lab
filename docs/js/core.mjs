// ゲームの規則。描画も音も知らない。1コマ進める step() だけで全部が決まる
import * as TX from './tx.mjs';
import { LEVELS } from './levels.mjs';
export const CAP = 256;                    // 保存データに入る数
export const ENTER = 26;                   // 転送が始まる前に並ぶ時間
const RUN = 1.95, JUMP = 4.35, G = .25, FLY = 62;
export const OFF = { cut: 104, storm: 74, swap: 50 }; // 電源が落ちてから戻るまで。swap で中身が入れ替わる
export const WARN = 70;                    // 雷の予告

export const groundAt = (l, x) => { const g = l.ground.find(q => x >= q[0] && x < q[1]); return g ? g[2] : null; };

export function create(i) {
  const l = LEVELS[i];
  const s = {
    i, l, t: 0, x: l.start, y: 0, vx: 0, vy: 0, ground: true, face: 1, n: l.n, state: 'run', role: 'cut',
    tx: null, m: null, off: null, last: null, bugs: l.bugs.map(x => ({ x, y: groundAt(l, x), vx: 0, wild: true })),
    open: l.scales.map(() => 0), climbed: l.cliffs.map(() => false), climb: null, bolt: 0, strikes: 0, stamp: false,
    cuts: 0, perfect: 0, slips: 0, best: l.n, letters: [], ledger: null, serial: 0, pull: 0, clearAt: 0, ev: [],
    machines: l.machines.map(m => ({ ...m })),
  };
  save(s); return s;
}
const emit = (s, type, o) => s.ev.push({ type, ...o });
const save = s => { s.saved = { x: s.x, y: s.y, n: s.n }; };
/** 転送の進みぐあい。すき間なら 'gap' */
export function phase(s) {
  const t = s.tx, m = s.m; if (!t) return null;
  if (t.kind === 'bank') return t.sealed ? 'apply' : TX.logReady(t) ? 'ready' : 'log';
  return t.step < t.n * TX.BYTES ? 'write' : t.step < t.n * TX.BYTES + t.gap ? 'gap' : 'erase';
}
/** 0〜1 の進みぐあい（帯グラフ用）。[区間の番号, 区間の中の割合] */
export function progress(s) {
  const t = s.tx, B = TX.BYTES; if (!t) return [0, 0];
  if (t.kind === 'bank') return t.sealed ? [2, t.applied / Math.max(1, t.log.length)] : [t.log.length < t.n ? 0 : 1, t.log.length < t.n ? t.log.length / t.n : t.log.length / t.n - 1];
  const w = t.n * B; return t.step < w ? [0, t.step / w] : t.step < w + t.gap ? [1, (t.step - w) / t.gap] : [2, (t.step - w - t.gap) / w];
}

function blackout(s, why, res) { s.state = 'off'; s.off = { t: 0, why, len: why === 'storm' ? OFF.storm : OFF.cut, before: s.n, res, m: s.m, tx: s.tx }; s.vx = s.vy = 0; emit(s, 'off', { why }); }
/** 転送の途中で電源が落ちた。残ったデータから立ち上げ直す */
function crash(s, why) {
  const ph = phase(s), r = TX.recover(s.tx), t = s.tx, m = s.m;
  const res = { ...r, ph, kind: t.kind, total: Math.min(CAP, r.left + r.right), x: r.right ? m.b : m.a - 26 };
  res.lossy = t.kind === 'bank' && res.total !== t.n;                       // 帳簿が合わない
  if (why === 'cut') s.cuts++; if (ph === 'gap') s.perfect++;
  blackout(s, why, res);
}
const wake = s => {                                                          // 暗いあいだに、中身を入れ替える
  const { res, why, m } = s.off;
  if (!res) { Object.assign(s, { x: s.saved.x, y: s.saved.y, n: s.saved.n }); }
  else if (res.lossy) { s.slips++; s.x = m.a - 26; s.y = groundAt(s.l, s.x); }   // 控えから元に戻す
  else {
    s.n = Math.max(1, res.total); s.best = Math.max(s.best, s.n); s.x = res.x; s.y = groundAt(s.l, s.x);
    for (const [k, x] of [[res.brokenLeft, m.a], [res.brokenRight, m.b]]) if (k) s.bugs.push({ x: x + 30, y: groundAt(s.l, x), vx: 0 });
  }
  s.tx = s.m = null; s.last = res ? { ...res, before: s.off.before, why, at: s.t } : { why, at: s.t }; s.vx = s.vy = 0; s.ground = true; save(s); emit(s, 'swap', { res, m, why });
};

function strike(s) {
  s.strikes++; emit(s, 'strike', {}); s.bolt = s.state === 'post' ? 130 : 230 + (s.strikes * 53) % 60;
  if (s.state === 'send') crash(s, 'storm');
  if (s.state === 'post') for (const p of s.letters) if (p.t > 8 && p.t < FLY - 8) { p.dead = true; emit(s, 'burn', { p }); }
}

function enter(s, m) {
  s.m = m; s.x = m.a; s.vx = 0; s.sendT = 0;
  if (m.kind === 'post') { s.state = 'post'; s.letters = []; s.ledger = null; s.acked = false; emit(s, 'enter', { m }); return; }
  s.state = 'send'; s.tx = TX.begin(m.kind === 'bank' ? 'bank' : 'copy', s.n, 1); s.tx.gap = m.gap;
  s.acc = 0; s.hold = 0; emit(s, 'enter', { m });
}
function leave(s) { s.x = s.m.b; s.y = groundAt(s.l, s.x); s.state = 'run'; s.last = { why: 'done', at: s.t, m: s.m }; emit(s, 'leave', { m: s.m }); s.m = s.tx = null; save(s); }

function sending(s, press) {
  const { tx: t, m } = s; if (++s.sendT < ENTER) { if (press && s.role === 'cut') crash(s, 'cut'); return; }
  const ph = phase(s), stampable = t.kind === 'bank' && !m.auto;
  if (press) {
    if (!stampable) return crash(s, 'cut');
    if (!t.sealed) { const early = !TX.logReady(t); TX.seal(t); emit(s, 'seal', { early }); if (early) return crash(s, 'early'); }
  }
  // 1コマに何バイト書くか。数が増えても、かかる時間は同じ
  if (ph === 'gap') TX.step(t);
  else if (ph === 'ready') { if (m.auto && ++s.hold > m.gap) { TX.seal(t); emit(s, 'seal', {}); } }
  else {
    const size = t.kind === 'bank' ? t.n * 2 : t.n * TX.BYTES; s.acc += size / (ph === 'write' || ph === 'log' ? m.write : m.erase);
    while (s.acc >= 1 && !t.done && phase(s) === ph) { TX.step(t); s.acc--; if (t.kind === 'copy' && t.step % TX.BYTES === 0) emit(s, ph, { k: t.step / TX.BYTES }); if (ph === 'log') emit(s, 'log', {}); }
    if (phase(s) !== ph) { s.acc = 0; emit(s, 'phase', { ph: phase(s) }); }
  }
  if (t.done) leave(s);
}

function posting(s, press) {                                                 // 同じ取引番号の手紙。何通届いても、動くのは1回
  s.sendT++;
  if (press && s.letters.length < 24) { const k = s.serial++; s.letters.push({ dir: 1, t: 0, k, lost: (k * 7 + s.strikes) % 3 === 1, lane: k * .37 % 1 }); emit(s, 'post', {}); }
  for (const p of s.letters) {
    p.t++;
    if (p.lost && p.t > FLY * .55) { p.dead = true; emit(s, 'burn', { p }); }
    else if (p.t >= FLY) {
      p.dead = true;
      if (p.dir > 0) {
        const again = !!s.ledger; if (!again) s.ledger = { id: 7, at: s.t };
        emit(s, again ? 'again' : 'moved', {}); s.again = (s.again ?? 0) + again;
        const k = s.serial++; s.letters.push({ dir: -1, t: 0, k, lost: k % 4 === 0, lane: k * .37 % 1 });
      } else if (!s.acked) { s.acked = true; s.ackAt = s.t; emit(s, 'ack', {}); }
    }
  }
  s.letters = s.letters.filter(p => !p.dead);
  if (s.acked && s.t - s.ackAt > 40) { s.letters = []; leave(s); }
}
export const flight = FLY;

function moveBugs(s) {
  for (const b of s.bugs) {
    const d = s.x - b.x, near = Math.abs(d) < 170; b.vx += ((near ? Math.sign(d) * .75 : Math.sin(s.t * .02 + b.x) * .4) - b.vx) * .08;
    const nx = b.x + b.vx, g = groundAt(s.l, nx); if (g === b.y) b.x = nx; else b.vx *= -1;
    if (Math.abs(d) < 10 && Math.abs(s.y - b.y) < 13) {
      b.dead = true;
      if (s.vy > .4 && s.y < b.y - 1) { s.vy = -3.4; emit(s, 'stomp', { b }); }
      else { const lost = Math.min(s.n - 1, Math.max(1, s.n >> 3)); s.n -= lost; emit(s, 'bite', { b, lost }); }
    }
  }
  s.bugs = s.bugs.filter(b => !b.dead);
}

function running(s, inp) {
  const { l } = s;
  if (inp.press && s.role === 'cut' && !l.gold) return blackout(s, 'reload', null);
  s.vx += ((inp.x || 0) * RUN - s.vx) * .22; if (inp.x) s.face = Math.sign(inp.x);
  if (inp.jump && s.ground) { s.vy = -JUMP; s.ground = false; emit(s, 'jump', {}); }
  if (!inp.hold && s.vy < -1.6) s.vy += .22;
  const px = s.x; let nx = Math.max(l.start - 110, Math.min(l.end, s.x + s.vx));
  l.scales.forEach((q, i) => { if (s.open[i] < 1 && s.x <= q.x + 30 && nx > q.x + 30) { nx = q.x + 30; s.vx = 0; } });
  if (l.lever && nx > l.lever.x) { nx = l.lever.x; s.vx = 0; }
  const g = groundAt(l, nx + Math.sign(s.vx) * 4);
  if (g !== null && g < s.y - 2) {                                           // 段差
    s.vx = 0;
    const k = l.cliffs.findIndex(c => Math.abs(c.x - nx) < 9 && g < s.y - 40);
    if (k >= 0 && s.ground) { s.wall = l.cliffs[k]; if (s.n >= l.cliffs[k].need) { s.state = 'climb'; s.climb = { t: 0, x0: s.x, y0: s.y, x1: l.cliffs[k].x + 14, y1: g }; emit(s, 'climb', {}); return; } }
  } else s.x = nx;
  s.vy += G; s.y += s.vy; const f = groundAt(l, s.x);
  if (f !== null && s.y >= f && s.y - s.vy <= f + 3) { if (!s.ground && s.vy > 2) emit(s, 'land', {}); s.y = f; s.vy = 0; s.ground = true; } else if (s.vy > G * 3) s.ground = false;
  if (s.y > 130) return blackout(s, 'fall', null);
  // はかり
  l.scales.forEach((q, i) => {
    if (s.ground && Math.abs(s.x - q.x) < 31 && !s.open[i] && (q.exact ? s.n === q.need : s.n >= q.need)) { emit(s, 'open', { q }); s.open[i] = .001; }
    if (s.open[i] > 0 && s.open[i] < 1) { s.open[i] = Math.min(1, s.open[i] + 1 / 46); if (s.open[i] === 1) save(s); }
  });
  if (l.stamp && !s.stamp && Math.abs(s.x - l.stamp) < 12) { s.stamp = true; s.role = 'seal'; s.bolt = 260; save(s); emit(s, 'stamp', {}); }
  if (l.lever && s.x >= l.lever.x - 1 && s.n >= l.lever.need) { s.state = 'pull'; emit(s, 'pull', {}); return; }
  if (l.goal && s.x > l.goal) { s.state = 'clear'; s.clearAt = s.t; emit(s, 'clear', {}); return; }
  const m = s.machines.find(q => px < q.a && s.x >= q.a && s.ground); if (m) enter(s, m);
}

/** inp: { x: -1〜1, jump: 押した瞬間, hold: 押し続け, press: 電源／はんこを押した瞬間 } */
export function step(s, inp = {}) {
  s.t++; s.ev.length = 0; s.wall = null;
  if (s.bolt > 0 && s.state !== 'off' && s.state !== 'clear' && --s.bolt === 0) strike(s);
  if (s.bolt === WARN && s.state !== 'off') emit(s, 'warn', {});
  if (s.state === 'run') { running(s, inp); if (s.state === 'run') moveBugs(s); }
  else if (s.state === 'send') sending(s, inp.press);
  else if (s.state === 'post') posting(s, inp.press);
  else if (s.state === 'climb') { const c = s.climb, u = Math.min(1, ++c.t / 58), e = u * u * (3 - 2 * u); s.y = c.y0 + (c.y1 - c.y0) * Math.min(1, e * 1.25) - (u > .75 ? Math.sin((u - .75) * 12.6) * 8 : 0); s.x = c.x0 + (c.x1 - c.x0) * Math.max(0, (u - .7) / .3); if (u >= 1) { s.y = c.y1; s.state = 'run'; s.climb = null; s.ground = true; s.vy = 0; save(s); } }
  else if (s.state === 'pull') { if (++s.pull >= 150) { s.state = 'clear'; s.clearAt = s.t; emit(s, 'clear', {}); } }
  else if (s.state === 'off') { const o = s.off; o.t++; if (o.t === OFF.swap) wake(s); if (o.t >= o.len) { s.state = 'run'; s.off = null; emit(s, 'boot', {}); } }
  return s;
}
/** つぎの門に必要な数 */
export function nextNeed(s) {
  const { l } = s, a = [...l.scales.map((q, i) => ({ ...q, ok: s.open[i] >= 1 })), ...l.cliffs.map(c => ({ ...c, ok: s.x > c.x })), ...(l.lever ? [l.lever] : [])].filter(q => !q.ok && q.x > s.x - 40);
  return a.sort((p, q) => p.x - q.x)[0] ?? null;
}
