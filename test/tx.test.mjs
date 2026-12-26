import test from 'node:test'; import assert from 'node:assert/strict';
import { cutAt, length, begin, step, seal, recover, logReady } from '../docs/js/tx.mjs';
import { Link, Teller, crc16 } from '../docs/js/net.mjs';

test('書いてから消す方式は、どこで切っても減らず、すき間でちょうど2倍になる', () => {
  for (const n of [1, 8, 64]) {
    const gap = 10, all = Array.from({ length: length('copy', n, gap) + 1 }, (_, k) => cutAt('copy', n, gap, k));
    assert.equal(all[0].total, n); assert.equal(all.at(-1).total, n);
    assert.equal(Math.max(...all.map(r => r.total)), n * 2);
    for (let k = n * 4; k <= n * 4 + gap; k++) assert.deepEqual([all[k].total, all[k].broken], [n * 2, 0]);
    assert.ok(all.every(r => r.total + r.broken >= n && r.broken <= 1));
    assert.ok(all.some(r => r.broken === 1), '1匹の途中で切れば壊れる');
  }
});
test('帳簿方式は、どの1手で切っても合計が変わらず、壊れたものも出ない', () => {
  for (const n of [1, 10, 64]) for (let k = 0; k <= length('bank', n, 0) + 3; k++) {
    const r = cutAt('bank', n, 0, k); assert.equal(r.total, n); assert.equal(r.broken, 0); assert.ok(r.left === 0 || r.right === 0, '全部か、なしか');
  }
});
test('復旧の途中でまた切れても、もう一度やり直せば同じ結果になる', () => {
  const t = begin('bank', 10); while (!logReady(t)) step(t); seal(t); step(t); step(t); step(t);
  const log = t.log; assert.equal(recover(t).right, 10); t.log = log; assert.equal(recover(t).right, 10);
});
test('帳簿を書き終える前に印を押すと、お金が消える', () => {
  const t = begin('bank', 10); for (let i = 0; i < 14; i++) step(t); seal(t); const r = recover(t); assert.equal(r.left + r.right, 4);
});
const data = Array.from({ length: 64 }, (_, i) => Uint8Array.from({ length: 8 }, (_, k) => i * 31 + k * 7 & 255));
const run = o => { const l = new Link(data, o); for (let i = 0; i < 40000 && !l.done; i++) l.tick(); return l; };
test('番号・誤り検出・確認と再送がそろえば、ひどい嵐でも完全に届く', () => {
  for (let seed = 1; seed < 9; seed++) { const l = run({ loss: .4, noise: .3, seed }); assert.ok(l.done); assert.deepEqual(l.got.map(b => [...b]), data.map(b => [...b])); assert.ok(l.count.resent > 0); }
});
test('どれか1つ欠けると、正しく届かない', () => {
  assert.ok(run({ number: false }).got.length > 64, '重複を見分けられない');
  assert.ok(run({ ack: false }).got.some(b => !b), '抜けたまま');
  assert.ok(run({ check: false }).got.some((b, i) => b.some((v, k) => v !== data[i][k])), '壊れたまま');
});
test('CRC-16/CCITT の検査値', () => assert.equal(crc16([...'123456789'].map(c => c.charCodeAt(0))), 0x29b1));
test('同じ取引番号なら、何度送っても1回', () => {
  const t = new Teller(10000, 0); for (let i = 0; i < 20; i++) t.handle(7, 1000); assert.deepEqual([t.a, t.b], [9000, 1000]);
  const f = new Teller(10000, 0, false); for (let i = 0; i < 5; i++) f.handle(7, 1000); assert.deepEqual([f.a, f.b], [5000, 5000]);
});
