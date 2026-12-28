"""article.md を note のエディタに貼り付ける HTML に変換する（画像は ［画像:ファイル名］ の目印にする）"""
import re, html, json, sys
from pathlib import Path
src = Path(__file__).with_name("article.md").read_text().splitlines()

def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r"`([^`]+)`", r"<code>\1</code>", t)
    t = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"(https?://[^\s）]+)", r'<a href="\1">\1</a>', t)
    return t

out, i, title, imgs = [], 0, None, []
while i < len(src):
    l = src[i]
    if l.startswith("# "): title = l[2:].strip(); i += 1; continue
    if l.startswith("<!--") or not l.strip(): i += 1; continue
    if l.startswith("```"):
        j = i + 1; buf = []
        while not src[j].startswith("```"): buf.append(src[j]); j += 1
        out.append("<pre><code>" + html.escape("\n".join(buf), quote=False) + "</code></pre>"); i = j + 1; continue
    if l.startswith("## "): out.append(f"<h2>{inline(l[3:])}</h2>"); i += 1; continue
    if l.startswith("### "): out.append(f"<h3>{inline(l[4:])}</h3>"); i += 1; continue
    m = re.match(r"!\[\]\(images/(.+)\)", l)
    if m: out.append(f"<p>［画像:{m.group(1)}］</p>"); imgs.append(m.group(1)); i += 1; continue
    if re.match(r"- ", l):
        items = []
        while i < len(src) and src[i].startswith("- "): items.append(f"<li>{inline(src[i][2:])}</li>"); i += 1
        out.append("<ul>" + "".join(items) + "</ul>"); continue
    if re.match(r"\d+\. ", l):
        items = []
        while i < len(src) and re.match(r"\d+\. ", src[i]): items.append("<li>" + inline(re.sub(r"^\d+\. ", "", src[i])) + "</li>"); i += 1
        out.append("<ol>" + "".join(items) + "</ol>"); continue
    out.append(f"<p>{inline(l)}</p>"); i += 1

json.dump({"title": title, "html": "".join(out), "imgs": imgs}, open(Path(__file__).with_name("article.json"), "w"), ensure_ascii=False)
print(title); print(len("".join(out)), "chars,", len(imgs), "images:", imgs)
