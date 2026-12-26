import test from 'node:test'; import assert from 'node:assert/strict';
import { create, step, phase } from '../docs/js/core.mjs'; import { bot } from '../docs/js/bot.mjs';
const play = (i, f, max = 12000) => { const s = create(i); while (s.state !== 'clear' && s.t < max) step(s, f(s)); return s; };
test('自動操縦で3ステージとも最後まで遊べる', () => {
  const want = [8, 128, 10];
  for (const i of [0, 1, 2]) { const s = play(i, bot); console.log(`  ${i + 1}面: ${(s.t / 60).toFixed(1)}秒 ${s.n}匹 切った回数${s.cuts} 雷${s.strikes}`); assert.equal(s.state, 'clear'); assert.ok(s.n >= want[i] * .75 && s.n <= want[i]); }
});
test('切らなければ増えず、最初の門で止まる', () => { const s = play(0, z => ({ ...bot(z), press: false }), 3000); assert.equal(s.n, 1); assert.ok(s.x <= 551); });
test('銀行では、いつ切っても10のまま', () => {
  for (let k = 1; k < 230; k += 3) { const s = create(2); while (s.state !== 'send') step(s, { x: 1 }); for (let i = 0; i < k && s.state === 'send'; i++) step(s); const cut = s.state === 'send'; step(s, { press: cut }); for (let i = 0; i < 110; i++) { step(s); assert.equal(s.n, 10); } if (cut) assert.equal(s.cuts, 1); }
});
test('はんこが早すぎると、控えから元に戻る', () => {
  const s = create(2); while (!(s.state === 'send' && !s.m.auto)) step(s, { ...bot(s), press: false }); while (s.tx.log.length < 13) step(s); step(s, { press: true });
  assert.equal(s.state, 'off'); while (s.state === 'off') step(s); assert.equal(s.n, 10); assert.equal(s.slips, 1); assert.ok(s.x < s.l.machines[1].a);
});
test('転送していないときに切ると、保存した場所へ戻るだけ', () => { const s = create(0); for (let i = 0; i < 60; i++) step(s, { x: 1 }); step(s, { press: true }); while (s.state === 'off') step(s); assert.equal(s.x, 40); assert.equal(s.n, 1); });
test('自由は256匹まで増える', () => { const s = create(3); while (s.n < 256 && s.t < 9000) step(s, bot(s)); assert.equal(s.n, 256); });
