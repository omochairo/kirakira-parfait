"""公開用の 1 枚の HTML を作る: src/*.js を script に埋め込み、head に noindex を入れる。
使い方: python tools/build_single.py 出力先.html（リポジトリの直下で、マージ後の main から作る）"""
import sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text(encoding='utf-8')
for name in ('physics.js', 'game-logic.js'):
    tag = f'<script src="src/{name}"></script>'
    assert html.count(tag) == 1, tag
    js = (root / 'src' / name).read_text(encoding='utf-8')
    assert '</script' not in js.lower(), name
    html = html.replace(tag, '<script>\n' + js + '\n  </script>')
meta = '<meta name="robots" content="noindex">'
if meta not in html:
    anchor = '<meta charset="UTF-8">'
    assert html.count(anchor) == 1
    html = html.replace(anchor, anchor + '\n  ' + meta, 1)
assert 'src="src/' not in html
out = Path(sys.argv[1])
out.write_text(html, encoding='utf-8', newline='')
print(out, len(html.encode('utf-8')), 'bytes')
