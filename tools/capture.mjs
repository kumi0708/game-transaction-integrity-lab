// README 用の画像とGIFを書き出す（playwright-core と Chrome、GIFの組み立てに Pillow を使う）
// 引数 pages / stills / copy / climb / lever / bank / post / lab で分けて実行できる。省略するとすべて
import { mkdtempSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { open } from './browser.mjs';
const out = join(import.meta.dirname, '..', 'docs', 'images'), file = n => join(out, n), raw = b => Buffer.from(b.split(',')[1], 'base64'), want = n => !process.argv[2] || process.argv.slice(2).includes(n), o = await open(), p = o.page;
const gif = (name, frames, ms, scale = 2, colors = 96) => {
  const d = mkdtempSync(join(tmpdir(), 'kira-')); frames.forEach((f, i) => writeFileSync(join(d, String(i).padStart(4, '0') + '.png'), raw(f)));
  execFileSync('python3', ['-c', `
import sys,glob
from PIL import Image
d,out,ms,k,n=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
f=[Image.open(x).convert('RGB') for x in sorted(glob.glob(d+'/*.png'))]
s=Image.new('RGB',(f[0].width,f[0].height*8))
for i in range(8): s.paste(f[i*(len(f)-1)//7],(0,i*f[0].height))
p=s.quantize(n,dither=0); f=[x.quantize(palette=p,dither=0).resize((x.width*k,x.height*k),0) for x in f]
f[0].save(out,save_all=True,append_images=f[1:],duration=[ms]*(len(f)-1)+[1100],loop=0,optimize=False,disposal=1)`, d, file(name), ms, scale, colors]);
};
const ready = async (lang = 'ja') => {
  await p.goto(`${o.url}&lang=${lang}`); await p.waitForTimeout(700);
  await p.evaluate(() => {
    const d = kira; d.hold = true; document.querySelector('#title').hidden = true;
    window.until = (i, f, inp = d.bot) => { d.begin(i); let k = 0; while (!f(d.s) && k++ < 9000) d.tick(inp(d.s)); d.draw(); d.hint(); };
    window.film = (n, every, inp = d.bot) => { const c = document.querySelector('#screen'), r = []; for (let k = 0; k < n; k++) { d.tick(inp(d.s)); if (k % every === 0) { d.draw(); r.push(c.toDataURL()); } } return r; };
    window.big = (k = 3) => { const s = document.querySelector('#screen'), c = document.createElement('canvas'); c.width = s.width * k; c.height = s.height * k; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, c.width, c.height); return c.toDataURL(); };
    window.F = s => new Function('s', 'const kira=window.kira;return ' + s);
  });
};
const at = (i, f) => p.evaluate(([i, f]) => until(i, F(f)), [i, f]), save = async (n, f = () => big()) => writeFileSync(file(n), raw(await p.evaluate(f)));

if (want('pages')) for (const l of ['ja', 'en']) {
  const e = l === 'ja' ? '' : '-en'; await p.goto(`${o.url}&lang=${l}`); await p.waitForTimeout(700);
  await p.evaluate(() => { kira.hold = true; for (let k = 0; k < 6000 && !(kira.phase(kira.s) === 'gap' && kira.s.n === 32); k++) kira.tick(); kira.draw(); }); await p.screenshot({ path: file(`hero${e}.png`) });
  await ready(l); await at(2, 's.clearAt&&s.t-s.clearAt>150'); await p.waitForTimeout(200); await p.screenshot({ path: file(`clear${e}.png`) });
}
if (want('stills')) for (const l of ['ja', 'en']) {
  const e = l === 'ja' ? '' : '-en'; await ready(l);
  await at(0, "kira.phase(s)==='gap'&&s.n===4"); await save(`stage1${e}.png`); await at(1, "kira.phase(s)==='gap'&&s.n===64&&s.tx.step-256>8"); await save(`stage2${e}.png`); await at(2, "s.stamp&&kira.phase(s)==='ready'"); await save(`stage3${e}.png`);
  await at(1, "s.state==='off'&&s.off.t>66&&s.n>=128"); await save(`dark${e}.png`);
  if (l === 'en') continue;
  await save('layers.png', () => { until(1, s => s.n >= 32 && s.x > 1040); const s = document.querySelector('#screen'), w = s.width, h = s.height, c = document.createElement('canvas'); c.width = w * 4 + 8; c.height = h * 4 + 8; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#ffdc3a'; g.fillRect(0, 0, c.width, c.height); [0, 1, 9, 9].forEach((layer, i) => { kira.draw({ layer, hud: i === 3 }); g.drawImage(s, i % 2 * (w * 2 + 8), (i >> 1) * (h * 2 + 8), w * 2, h * 2); }); return c.toDataURL(); });
  await save('sprites.png', async () => { const a = await import('./js/art.mjs'), K = 5, [c, g] = a.canvas(236 * K, 34 * K); g.setTransform(K, 0, 0, K, 0, 0); g.fillStyle = '#5a2076'; g.fillRect(0, 0, 236, 34); [['hero', 0], ['hero', 1], ['hero', 2], ['hero', 3], ['hero', 0, true], ['mid', 0], ['back', 0], ['gold', 0], ['dark', 0]].forEach(([k, f, b], i) => g.drawImage(a.pochi(k, f, !!b, 1), 8 + i * 19, 12)); [0, 3, 5].forEach((f, i) => g.drawImage(a.bug(f), 180 + i * 18, 12)); return c.toDataURL(); });
}
if (want('copy')) { await ready(); await at(1, "s.state==='send'&&s.n===16&&s.sendT>14"); gif('copy.gif', await p.evaluate(() => film(312, 3)), 50, 2, 128); }
if (want('climb')) { await ready(); await at(1, 's.x>1505&&s.n>=64'); gif('climb.gif', await p.evaluate(() => film(156, 3)), 50, 2, 112); }
if (want('lever')) { await ready(); await at(1, 's.x>2150'); gif('lever.gif', await p.evaluate(() => film(280, 4)), 66, 2, 112); }
if (want('bank')) {   // 1回目は印の前に落雷、2回目は印の直後に落雷
  await ready(); await at(2, 's.stamp&&s.x>660');
  gif('bank.gif', await p.evaluate(() => { let tries = 0, was = ''; return film(560, 4, s => { if (s.state !== was) { if (s.state === 'send') tries++; was = s.state; } if (s.state === 'send') { if (tries === 1) { if (s.tx.log.length === 13 && s.bolt > 2) s.bolt = 2; return {}; } if (kira.phase(s) === 'ready') { s.bolt = 16; return { press: true }; } if (s.bolt < 100 && !s.tx.sealed) s.bolt = 150; return {}; } return kira.bot(s); }); }), 66, 2, 112);
}
if (want('post')) { await ready(); await at(2, "s.state==='post'"); gif('post.gif', await p.evaluate(() => film(400, 4, s => s.state === 'post' ? { press: s.sendT > 14 && s.sendT % 13 === 0 } : kira.bot(s))), 66, 2, 112); }
if (want('mobile')) { const q = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), m = q.page, shots = []; shots.push(await m.screenshot()); for (const [i, f] of [[1, "kira.phase(s)==='gap'&&s.n>20&&s.tx.step-s.n*4>6"], [2, "s.stamp&&kira.phase(s)==='ready'"]]) { await m.evaluate(([i, f]) => { const g = new Function('s', 'return ' + f); kira.hold = true; kira.begin(i); while (!g(kira.s)) kira.tick(kira.bot(kira.s)); kira.draw(); kira.hint(); }, [i, f]); shots.push(await m.screenshot()); } await q.close(); const d = mkdtempSync(join(tmpdir(), 'kira-')); shots.forEach((b, i) => writeFileSync(join(d, i + '.png'), b)); execFileSync('python3', ['-c', `
import sys
from PIL import Image
f=[Image.open(sys.argv[1]+'/%d.png'%i).convert('RGB') for i in range(3)]
s=Image.new('RGB',(780*3+40,1688),(255,220,58))
for i,x in enumerate(f): s.paste(x,(i*800,0))
s.resize((1190,844),1).save(sys.argv[2],optimize=True)`, d, file('mobile.png')]); }
if (want('lab')) {
  await p.goto(o.url + '#/lab'); await p.reload(); await p.waitForTimeout(700); const grab = q => p.evaluate(q => new Promise(k => requestAnimationFrame(() => k(document.querySelector(q).toDataURL()))), q);
  let r = []; for (const kind of ['copy', 'bank']) for (let i = 0; i <= 40; i++) { await p.evaluate(([k, v]) => kira.lab.cut(k, v), [kind, i / 40]); r.push(await grab('#c1')); } gif('lab-hill.gif', r, 70, 2, 96);
  // 仕組みを1つずつ外して、同じ嵐に通す
  for (const what of ['pic', 'wave']) { const s = []; for (const off of [null, 'number', 'check', 'ack']) { await p.evaluate(([off, what]) => { const q = document.querySelector('#p2'); q.value = .4; q.oninput({ target: q }); kira.lab.set({ number: off !== 'number', check: off !== 'check', ack: off !== 'ack' }, what); const l = kira.lab.link(); while (!l.done) l.tick(); }, [off, what]); await p.waitForTimeout(250); s.push(await p.evaluate(() => { const c = document.querySelector('#c2'), S = 104, d = document.createElement('canvas'); d.width = d.height = S * 3; const g = d.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, c.width - 110, 58, S, S, 0, 0, S * 3, S * 3); return d.toDataURL(); })); console.log(what, off, await p.textContent('#s2')); } for (const [i, b] of s.entries()) writeFileSync(file(`net-${what}-${i}.png`), raw(b)); }
}
if (o.errors.length) console.log(o.errors.slice(0, 3)); await o.close();
