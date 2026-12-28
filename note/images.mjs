// 表紙と、noteに貼れない SVG を PNG にする
import { readFileSync, copyFileSync } from 'node:fs'; import { join } from 'node:path'; import { open } from '../tools/browser.mjs';
const D = join(import.meta.dirname, '../docs/images/'), O = join(import.meta.dirname, 'images/');
for (const a of ['copy.gif', 'climb.gif', 'lever.gif', 'bank.gif', 'post.gif', 'lab-hill.gif', 'layers.png', 'sprites.png']) copyFileSync(D + a, O + a);
const cover = async () => {
  const o = await open({ viewport: { width: 1280, height: 670 } }), p = o.page, ring = [[6, 0], [-6, 0], [0, 6], [0, -6], [5, 5], [-5, 5], [5, -5], [-5, -5], [10, 10]].map(([x, y]) => `${x}px ${y}px #1b0f3a`).join();
  await p.evaluate(async () => {
    const k = kira, v = k.view, src = document.querySelector('#screen'); k.hold = true;
    const c = document.createElement('canvas'); c.width = 366; c.height = 192; const g = c.getContext('2d');
    // 斜めに分ける。左はふえるゲーム機、右はふえない銀行
    const part = (i, f, x, left) => { k.begin(i); while (!f(k.s)) k.tick(k.bot(k.s)); v.resize(1281, 787); Object.assign(v, { cx: x, shake: 0, flash: 0, parts: [], pops: [], boltAt: -99 }); k.s.bolt = 400; v.draw(k.s, { hud: false }); const w = src.width; g.save(); g.beginPath(); for (let y = 0; y < 192; y++) { const m = Math.round(206 - y * .2); left ? g.rect(0, y, m, 1) : g.rect(m, y, 366 - m, 1); } g.clip(); g.drawImage(src, 0, -12); g.restore(); };
    part(1, s => k.phase(s) === 'gap' && s.n === 64, 1955, true); part(2, s => s.stamp && s.state === 'send' && s.sendT > 20, 90, false);
    g.fillStyle = '#ffdc3a'; for (let y = 0; y < 192; y++) g.fillRect(Math.round(206 - y * .2) - 1, y, 3, 1); c.className = 'cv scene'; document.body.append(c);
    const el = (t, cls, h) => { const e = document.createElement(t); e.className = 'cv ' + cls; e.innerHTML = h; document.body.append(e); return e.textContent; };
    const s = el('h1', '', 'なぜ<b>お金</b>は<b>コピー</b>できない？') + el('p', 'a', '電源を切ると、ふえる') + el('p', 'b', '切られても、10のまま'); await document.fonts.load('88px DotGothic16', s);
  });
  await p.addStyleTag({ content: `body>*:not(.cv){visibility:hidden!important}.cv{position:fixed;z-index:9;white-space:nowrap;margin:0;font-family:DotGothic16;font-weight:400;image-rendering:pixelated}
.scene{left:0;top:0;width:1281px;height:672px}h1.cv{left:0;width:1280px;text-align:center;top:22px;font-size:90px;line-height:1.3;color:#fff;text-shadow:${ring}}h1.cv b{font-weight:400;color:#ffdc3a}
p.cv{top:586px;border:4px solid #1b0f3a;padding:6px 20px;font-size:32px;line-height:1.5}p.a{left:110px;background:#ffdc3a;color:#1b0f3a;box-shadow:7px 7px 0 #ff3b5c}p.b{right:96px;background:#fff6dc;color:#1b0f3a;box-shadow:7px 7px 0 #5a78e0}` });
  await p.waitForTimeout(300); await p.screenshot({ path: O + 'cover.png' }); if (o.errors.length) console.log(o.errors); await o.close();
};
const figs = async () => {
  const o = await open(), p = o.page, W = 1260;
  for (const n of ['gap', 'ledger', 'parcel', 'packet', 'id']) { const s = readFileSync(`${D}fig-${n}-ja.svg`, 'utf8'), [, w, h] = s.match(/viewBox="0 0 (\d+) (\d+)"/); await p.setViewportSize({ width: W, height: Math.round(h * W / w) }); await p.setContent(`<style>body{margin:0}body>svg{display:block;width:${W}px;height:auto}</style>${s}`); await p.waitForTimeout(100); await p.screenshot({ path: `${O}${n}.png` }); }
  // 仕組みを1つずつ外した結果を、1枚に並べる
  const names = ['全部あり', '番号なし', '誤り検出なし', '受信確認と再送なし'], sub = { pic: ['64個すべて同じ', '116個届いてずれる', '14個が壊れたまま', '34個しか届かない'], wave: ['一致度 100％', '一致度 0％', '一致度 95％', '一致度 66％'] };
  for (const k of ['pic', 'wave']) { await p.setViewportSize({ width: W, height: 412 }); await p.setContent(`<style>body{margin:0;background:#1b0f3a;color:#fff;font-family:"Hiragino Kaku Gothic ProN",sans-serif;display:grid;grid-template-columns:repeat(4,1fr);gap:14px;padding:22px;box-sizing:border-box;text-align:center}b{display:block;font-size:24px;margin-bottom:12px}img{width:100%;image-rendering:pixelated;display:block}span{display:block;margin-top:12px;font-size:21px;color:#ffdc3a}</style>${names.map((n, i) => `<div><b>${n}</b><img src="data:image/png;base64,${readFileSync(`${D}net-${k}-${i}.png`).toString('base64')}"><span>${sub[k][i]}</span></div>`).join('')}`); await p.waitForTimeout(150); await p.screenshot({ path: `${O}net-${k}.png` }); }
  await o.close();
};
await Promise.all(process.argv[2] === 'cover' ? [cover()] : [cover(), figs()]);
