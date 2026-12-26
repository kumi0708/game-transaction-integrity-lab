// 自動操縦。タイトル画面の背景と、「最後まで遊べる」ことのテストに使う
import { groundAt, phase } from './core.mjs';
import { logReady } from './tx.mjs';
export function bot(s) {
  const { l } = s;
  if (s.state === 'send') {
    const p = phase(s);
    if (s.m.kind === 'bank' && !s.m.auto) return { press: p === 'ready' && !s.tx.sealed };
    if (s.m.kind === 'bank') return { press: p === 'log' && logReady(s.tx) === false && s.tx.log.length > s.n * 1.6 && !s.cuts };
    return { press: p === 'gap' && s.tx.step - s.tx.n * 4 > s.m.gap * .4 };
  }
  if (s.state === 'post') return { press: s.sendT > 20 && s.sendT % 24 === 0 };
  if (s.state !== 'run') return {};
  if (l.free) { if (s.x > l.machines[0].b - 60) s.back = true; if (s.x < l.machines[0].a - 40) s.back = false; if (s.n >= 256) return { x: s.x < 560 ? 1 : 0 }; return { x: s.back ? -1 : 1 }; }
  const here = groundAt(l, s.x), a = groundAt(l, s.x + 12);
  const hole = a === null, up = a !== null && here !== null && a < here - 2 && a > here - 30, bug = s.bugs.some(b => b.x > s.x && b.x - s.x < 34 && Math.abs(b.y - s.y) < 10);
  return { x: 1, jump: s.ground && (hole || up || bug), hold: true };
}
