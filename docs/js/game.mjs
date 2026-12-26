// 進行と操作
import { create, step, phase, nextNeed, CAP } from './core.mjs'; import { LEVELS, FREE, TITLE } from './levels.mjs'; import { bot } from './bot.mjs'; import { View } from './view.mjs'; import * as audio from './audio.mjs'; import { L } from './i18n.mjs';
const $ = q => document.querySelector(q), key = 'kiranaide-best', best = () => JSON.parse(localStorage.getItem(key) ?? '{}');
let view, s, mode = 'title', live = false, last = 0, acc = 0, keys = {}, edge = {}, resultAt = 0; export const debug = { hold: false };
const NAMES = () => [L('あいだで切る', 'Cut in between'), L('100匹のレバー', 'The lever of 100'), L('銀行はふやせない', 'The bank says no')];
const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'j', ArrowUp: 'j', KeyW: 'j', KeyX: 'p', Enter: 'p' };

export function begin(i, m = 'play') { s = create(i); mode = m; edge = {}; acc = 0; view.set(s); resultAt = 0; $('#title').hidden = m !== 'title'; $('#result').hidden = true; $('#touch').hidden = m === 'title'; $('#tools').hidden = !s.l.free || m === 'title'; if (m === 'title') { for (let k = 0; k < 1000; k++) once(); } paint(); }
function input() { if (mode === 'title') return bot(s); const i = { x: (keys.r ? 1 : 0) - (keys.l ? 1 : 0), jump: edge.j, hold: keys.j, press: edge.p }; edge = {}; return i; }
function once(inp = input()) {
  step(s, inp); const quiet = mode === 'title';
  for (const e of [...s.ev]) { view.event(e, s); if (!quiet) { audio.play(e.type === 'phase' ? e.ph : e.type === 'swap' ? (e.res && e.res.total > s.last.before ? 'twin' : '') : e.type, e.k); if (e.type === 'clear') resultAt = s.t + (s.l.gold ? 150 : 90); } }
  view.tick(s, quiet); if (quiet && s.n > 60 && s.state === 'run' && s.x > 440) { s = create(TITLE); view.set(s); }
  if (resultAt && s.t === resultAt) result(); if (!quiet && !debug.hold) { hint(); audio.music(s.l.theme, Math.log2(Math.max(1, s.n)) / 7, s.state === 'off' || s.state === 'clear'); }
}
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(100, now - last); last = now; if (!live || debug.hold) return; acc += dt; let k = 0; while (acc >= 1000 / 60 && k++ < 6) { once(); acc -= 1000 / 60; } if (k > 6) acc = 0; view.draw(s); }

let shown = null, role = null;
function hint() {
  const ph = phase(s), pw = matchMedia('(pointer:coarse)').matches ? L('電源ボタン', 'the power button') : 'X', st = matchMedia('(pointer:coarse)').matches ? L('はんこ', 'the stamp') : 'X', need = nextNeed(s); let t = '';
  if (s.state === 'send' && s.i < 2 && !s.cuts) t = ph === 'gap' ? L(`いま! ${pw} で電源を切る`, `Now! Hit ${pw} to cut the power`) : ph === 'write' ? L('黄色のすき間で、電源を切る', 'Cut the power in the yellow gap') : L('消され終わる前なら、まだ間に合う', 'Not fully erased yet: still time');
  else if (s.i === 0 && s.state === 'run' && s.x < 240 && s.t < 700) t = L('むこうのゲーム機へ、転送してみよう', 'Walk into the machine to be transferred');
  else if (s.state === 'run' && !s.l.gold && need && Math.abs(need.x - s.x) < 60 && s.n < need.need) t = L(`あと${need.need - s.n}匹。もどって、もう一度ふやそう`, `${need.need - s.n} more needed. Go back and copy again`);
  else if (s.l.gold && s.machines[0] === s.m && !s.tx?.sealed) t = L(`ここは銀行。${pw} で切って、ふやせるか試そう`, `This is a bank. Cut with ${pw}: can you copy gold?`);
  else if (s.l.gold && s.state === 'run' && !s.stamp && s.x > 330) t = L('ふえない。こんどは、きみが守る番だ', 'No copies. Now it is your turn to protect it');
  else if (s.stamp && s.m === s.machines[1] && s.state === 'send') t = ph === 'ready' ? L(`2行そろった! ${st} で確定`, `Both lines written! Seal it with ${st}`) : ph === 'log' ? L('2行とも書けるまで、押さずに待つ', 'Wait until both lines are written') : '';
  else if (s.stamp && s.state === 'run' && s.x < 700) t = L('雷がくる。帳簿がそろったら、はんこを押せ', 'Lightning is coming. Seal once the ledger is full');
  else if (s.state === 'post' && !s.acked) t = s.ledger ? L('同じ番号なら、何度送っても1回だけ', 'Same number, so it only counts once') : L(`${st} を連打! 手紙は雷で燃える`, `Mash ${st}! Lightning burns the letters`);
  else if (s.l.free && s.state === 'run' && s.n >= CAP) t = L('256匹。保存データが、いっぱい', '256. The save file is full');
  if (s.role !== role) { role = s.role; $('#tp').textContent = role === 'seal' ? L('はんこ', 'Seal') : L('電源', 'Power'); }
  if (t === shown) return; shown = t; $('#hint').hidden = !t; $('#hint').textContent = t;
}
function result() {
  const i = s.i, sec = (s.t / 60).toFixed(1), b = best(), old = b[i]; if (!old || s.t < old.t) { b[i] = { t: s.t, n: s.n }; localStorage.setItem(key, JSON.stringify(b)); }
  const T = [
    [L('門が開いた', 'The gate is open'), L('転送は「さきに書く」「もとを消す」の2回に分かれている。そのあいだで切ると、両方が残る。きみは1匹から8匹になった。', 'A transfer is two writes: write the copy, then erase the original. Cut in between and both remain. One of you became eight.')],
    [L('まちが、消えた', 'The city went dark'), L('増えすぎた群れが、まちの電源まで切ってしまった。書きかけで切ると、壊れた記録（バグ）も生まれる。つぎは、切られても壊れない仕組みの中へ。', 'The crowd pulled the plug on the whole city. Cutting mid-write also leaves broken records: bugs. Next, a system that survives being cut.')],
    [L('10は、10のまま', 'Ten stayed ten'), L(`雷が${s.strikes}回落ちても、金は1匹も増えず、減らなかった。先に帳簿へ書き、印を押した瞬間に全部が決まる。印がなければ、全部なかったことになる。`, `Lightning struck ${s.strikes} times, yet no gold was gained or lost. Write the ledger first; one seal decides everything. No seal, and none of it happened.`)],
  ][i];
  const st = i < 2 ? [[L('匹', 'copies'), s.n], [L('切った回数', 'cuts'), s.cuts], [L('ぴったり', 'perfect'), s.perfect], [L('秒', 'sec'), sec]] : [[L('金', 'gold'), s.n], [L('雷', 'strikes'), s.strikes], [L('二重の手紙', 'duplicates'), s.again ?? 0], [L('秒', 'sec'), sec]];
  const el = $('#result'); el.className = 's' + i; el.innerHTML = `<h2 id="rt">${T[0]}</h2><dl>${st.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><p>${T[1]}</p><div class="row"><button class="go" data-n="${i < 2 ? i + 1 : FREE}"><i></i><span>${i < 2 ? NAMES()[i + 1] : L('自由にふやす', 'Copy freely')}</span></button><button data-n="${i}">${L('もう一度', 'Again')}</button><button data-t>${L('タイトル', 'Title')}</button></div>`; el.hidden = false; $('#hint').hidden = true; shown = null;
  el.querySelectorAll('[data-n]').forEach(q => q.onclick = () => begin(+q.dataset.n)); el.querySelector('[data-t]').onclick = () => begin(TITLE, 'title'); if (!debug.hold) el.querySelector('.go').focus({ preventScroll: true });
}
export function paint() {
  if (!s) return; const b = best(); $('#tag').textContent = L('電源を切らないでください。\n切ると、ふえるから。', 'Do not turn off the power.\nOr there will be two of you.'); $('#lead').textContent = L('転送は「書いて、消す」。そのすき間で切ると、1匹が2匹、2匹が4匹。でも、銀行だけはふやせない。', 'A transfer writes, then erases. Cut the power in between: 1 becomes 2, 2 become 4. Except at the bank.');
  $('#go span').textContent = L('電源を入れる', 'Power on'); $('#keys').innerHTML = L('<b>← →</b> 歩く　<b>スペース</b> ジャンプ　<b>X</b> 電源を切る', '<b>← →</b> walk　<b>Space</b> jump　<b>X</b> cut the power');
  $('#stages').innerHTML = NAMES().map((q, i) => `<button data-i="${i}"><span>${i + 1} ${q}</span><small>${b[i] ? `×${b[i].n}　${(b[i].t / 60).toFixed(1)}${L('秒', 's')}` : '-'}</small></button>`).join('') + `<button data-i="${FREE}"><span>∞ ${L('自由にふやす', 'Copy freely')}</span><small>${L('256匹まで', 'up to 256')}</small></button>`; $('#stages').querySelectorAll('button').forEach(q => q.onclick = () => { audio.unlock(); begin(+q.dataset.i); });
  $('#tj').textContent = L('ジャンプ', 'Jump'); $('#tp').textContent = L('電源', 'Power'); $('#kind').textContent = s.machines[0].kind === 'bank' ? L('方式: 帳簿（銀行）', 'Method: ledger (bank)') : L('方式: 書いて消す', 'Method: write, erase'); $('#exit').textContent = L('タイトルへ', 'Title'); shown = role = null; if (mode === 'title') $('#hint').hidden = true;
}
export function show(v) { live = v; $('#game').hidden = !v; if (v) size(); }
const size = () => { const r = $('#game').getBoundingClientRect(); if (r.width && r.height) { view.resize(r.width, r.height); view.lift = matchMedia('(pointer:coarse)').matches ? 112 * view.h / r.height : 0; if (s) view.draw(s); } };
export function init() {
  view = new View($('#screen')); begin(TITLE, 'title'); addEventListener('resize', size); $('#go').onclick = () => { audio.unlock(); $('#go').classList.add('on'); setTimeout(() => { $('#go').classList.remove('on'); begin(0); }, debug.hold ? 0 : 260); };
  $('#kind').onclick = e => { const m = s.machines[0]; if (s.state !== 'run') return; const bank = m.kind !== 'bank'; Object.assign(m, { kind: bank ? 'bank' : 'cable', auto: bank }); e.currentTarget.blur(); paint(); }; $('#exit').onclick = () => begin(TITLE, 'title');
  addEventListener('keydown', e => { if (!live || mode === 'title') return; if (e.code === 'Escape') return begin(TITLE, 'title'); if (e.code === 'KeyR') return begin(s.i); const k = KEY[e.code]; if (!k || !$('#result').hidden) return; e.preventDefault(); audio.unlock(); if (!e.repeat) edge[k] = true; keys[k] = true; }); addEventListener('keyup', e => { const k = KEY[e.code]; if (k) keys[k] = false; }); addEventListener('blur', () => { keys = {}; });
  document.querySelectorAll('#touch button').forEach(b => { const k = b.dataset.k, up = () => { keys[k] = false; b.classList.remove('on'); }; b.onpointerdown = e => { e.preventDefault(); audio.unlock(); b.setPointerCapture(e.pointerId); keys[k] = edge[k] = true; b.classList.add('on'); }; b.onpointerup = b.onpointercancel = up; }); $('#screen').onpointerdown = () => audio.unlock();
  Object.assign(debug, { begin, create, bot, LEVELS, phase, get s() { return s; }, get view() { return view; }, tick: once, draw: o => view.draw(s, o), hint }); Object.defineProperties(debug, { s: { get: () => s }, view: { get: () => view } }); requestAnimationFrame(loop);
}
