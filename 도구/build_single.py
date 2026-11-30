"""game/ 폴더를 한 개의 HTML 파일(dist/game.html)로 묶는다. 이미지는 base64로 넣고, 큰 파츠는 줄여서 넣는다.
사용: python3 도구/build_single.py"""
import base64, io, json, os, re
from PIL import Image

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
g = os.path.join(root, 'game')
data = {}
for f in sorted(os.listdir(os.path.join(g, 'img'))):
    im = Image.open(os.path.join(g, 'img', f)).convert('RGBA')
    m = max(im.size)
    if m > 560:
        k = 560 / m
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True)
    data[f[:-4]] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()

html = open(os.path.join(g, 'index.html'), encoding='utf-8').read()
core = open(os.path.join(g, 'core.js'), encoding='utf-8').read()
game = open(os.path.join(g, 'game.js'), encoding='utf-8').read()
html = html.replace('<script src="core.js"></script>', '<script>window.IMG_DATA=' + json.dumps(data) + ';</script>\n<script>' + core + '</script>')
html = html.replace('<script src="game.js"></script>', '<script>' + game + '</script>')
os.makedirs(os.path.join(root, 'dist'), exist_ok=True)
out = os.path.join(root, 'dist', 'game.html')
open(out, 'w', encoding='utf-8').write(html)
print(out, round(os.path.getsize(out) / 1e6, 2), 'MB')

# 아티팩트(본문만 있는 페이지) 버전도 함께 만든다
import re as _re
_h = open(out, encoding='utf-8').read()
_style = _re.search(r'<style>(.*?)</style>', _h, _re.S).group(1)
_body = _re.search(r'<body>(.*?)</body>', _h, _re.S).group(1)
open(os.path.join(root, 'dist', 'artifact.html'), 'w', encoding='utf-8').write(
    '<title>속성 영웅 방치 RPG</title>\n<style>\n:root{color-scheme:dark}\n' + _style + '</style>\n' + _body)
