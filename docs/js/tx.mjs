// 転送エンジン。保存データの上で「コピー先に書く」「コピー元を消す」を1バイトずつ進める
// いつ電源が落ちてもよいように、残るのは src / dst / log / sealed だけと決めてある
export const BYTES = 4;   // 1匹の記録の長さ

/** kind: 'copy'（書いてから消す） / 'bank'（先に帳簿へ書き、印を押してから動かす） */
export function begin(kind, n, gap = 0) {
  return {
    kind, n, gap, step: 0, done: false,
    src: new Array(n).fill(BYTES), dst: new Array(n).fill(0),
    log: [], sealed: false, applied: 0,
  };
}

export const logReady = t => t.log.length === t.n * 2;

/** 保存データへの書きこみを1つだけ進める */
export function step(t) {
  if (t.done) return;
  if (t.kind === 'copy') {
    const size = t.n * BYTES, k = t.step++;
    if (k < size) t.dst[k / BYTES | 0]++;                                   // 1. コピー先に書く
    else if (k >= size + t.gap) t.src[t.n - 1 - ((k - size - t.gap) / BYTES | 0)]--; // 3. コピー元を消す
    if (t.step >= size * 2 + t.gap) t.done = true;                          // 2. あいだの gap では何も書かない
    return;
  }
  if (!t.sealed) {                                                          // 帳簿に「引く」「足す」を書く
    const k = t.log.length;
    if (k < t.n * 2) t.log.push(k < t.n ? { op: 'take', i: k } : { op: 'give', i: k - t.n });
    return;
  }
  const r = t.log[t.applied++];                                             // 印のあとで、帳簿どおりに動かす
  if (r) apply(t, r);
  if (t.applied >= t.log.length) t.done = true;
}
const apply = (t, r) => { if (r.op === 'take') t.src[r.i] = 0; else t.dst[r.i] = BYTES; };

/** 印（コミット）。この1つの書きこみで、取引の全部が決まる */
export const seal = t => { if (t.kind === 'bank') t.sealed = true; };

/** 電源を入れ直したときの処理。残ったデータだけを見て決める */
export function recover(t) {
  if (t.kind === 'bank') {
    if (t.sealed) { for (const r of t.log) apply(t, r); }                   // 印あり: 最初からやり直して完了させる
    t.log = [];                                                             // 印なし: 帳簿を捨てれば、何もなかったことになる
  }
  const whole = a => a.filter(b => b === BYTES).length, broken = a => a.filter(b => b > 0 && b < BYTES).length;
  t.done = true;
  return { left: whole(t.src), right: whole(t.dst), brokenLeft: broken(t.src), brokenRight: broken(t.dst), sealed: t.sealed };
}

/** k 回書いたところで電源を切ると、何匹になるか。ラボのグラフとテストで使う */
export function cutAt(kind, n, gap, k) {
  const t = begin(kind, n, gap);
  for (let i = 0; i < k; i++) { if (kind === 'bank' && logReady(t) && !t.sealed) seal(t); else step(t); }
  const r = recover(t);
  return { ...r, total: r.left + r.right, broken: r.brokenLeft + r.brokenRight };
}
export const length = (kind, n, gap) => kind === 'copy' ? n * BYTES * 2 + gap : n * 4 + 1;
