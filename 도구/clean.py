import sys
import numpy as np
from PIL import Image, ImageFilter
from collections import deque

src, out_png, out_black = sys.argv[1:4]
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(np.int16)
H, W, _ = a.shape
mx, mn = a.max(axis=2), a.min(axis=2)
sat = (mx - mn)
# 연기: 색이 거의 없는(회색 · 검정) 픽셀. 캐릭터의 노랑 빛 · 갈색 갑옷 · 피부는 색기가 있어서 남는다
neutral = sat < 14
seen = np.zeros((H, W), bool)
dq = deque()
for x in range(W):
    for y in (0, H - 1):
        if neutral[y, x] and not seen[y, x]: seen[y, x] = True; dq.append((y, x))
for y in range(H):
    for x in (0, W - 1):
        if neutral[y, x] and not seen[y, x]: seen[y, x] = True; dq.append((y, x))
while dq:
    y, x = dq.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < H and 0 <= nx < W and neutral[ny, nx] and not seen[ny, nx]:
            seen[ny, nx] = True; dq.append((ny, nx))
bgmask = seen
# 작은 구멍(캐릭터 안쪽에 갇힌 연기)도 같은 방식으로: 색기 없는 큰 덩어리 중 밝기가 있는 것만 (검정 외곽선은 보존)
# 캐릭터 실루엣: 색기 있는 픽셀을 모아 크게 메운 뒤(안쪽 검정 갑옷이 지워지지 않게) 바깥 연기만 지운다
core = Image.fromarray(np.where(~neutral, 255, 0).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
closed = core.filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.MinFilter(31))
cl = np.asarray(closed) > 127
outside = np.zeros((H, W), bool); dq = deque()
for x in range(W):
    for y in (0, H - 1):
        if not cl[y, x] and not outside[y, x]: outside[y, x] = True; dq.append((y, x))
for y in range(H):
    for x in (0, W - 1):
        if not cl[y, x] and not outside[y, x]: outside[y, x] = True; dq.append((y, x))
while dq:
    y, x = dq.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < H and 0 <= nx < W and not cl[ny, nx] and not outside[ny, nx]:
            outside[ny, nx] = True; dq.append((ny, nx))
sil = ~outside
sil_img = Image.fromarray(np.where(sil, 255, 0).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))   # 검정 외곽선 몇 픽셀 보존
alpha = np.asarray(sil_img)
al = Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(1.2))
rgba = im.convert('RGBA'); rgba.putalpha(al)
rgba.save(out_png)
black = Image.new('RGBA', im.size, (0, 0, 0, 255)); black.alpha_composite(rgba)
black.convert('RGB').save(out_black)
print(int((~sil).sum()) * 100 // (H * W), '% removed')
