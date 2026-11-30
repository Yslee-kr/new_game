"""흰 배경 적 그림 → 투명 PNG(외곽 잘라냄). 사용: python3 cut_mob.py 입력.png 출력.png [최대높이]"""
import sys
import numpy as np
from PIL import Image
from collections import deque

src, out = sys.argv[1], sys.argv[2]
maxh = int(sys.argv[3]) if len(sys.argv) > 3 else 700
im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(np.int16)
H, W, _ = a.shape
white = a.min(axis=2) >= 244          # 거의 흰색
bg = np.zeros((H, W), bool); dq = deque()
for x in range(W):
    for y in (0, H - 1):
        if white[y, x] and not bg[y, x]: bg[y, x] = True; dq.append((y, x))
for y in range(H):
    for x in (0, W - 1):
        if white[y, x] and not bg[y, x]: bg[y, x] = True; dq.append((y, x))
while dq:
    y, x = dq.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < H and 0 <= nx < W and white[ny, nx] and not bg[ny, nx]:
            bg[ny, nx] = True; dq.append((ny, nx))
alpha = np.where(bg, 0, 255).astype(np.float32)
# 경계 2픽셀은 흰 정도에 따라 부드럽게
near = bg.copy()
for _ in range(2):
    n = near.copy(); n[1:] |= near[:-1]; n[:-1] |= near[1:]; n[:, 1:] |= near[:, :-1]; n[:, :-1] |= near[:, 1:]; near = n
edge = near & ~bg
soft = np.clip((255 - a.min(axis=2)) * 10, 0, 255)
alpha[edge] = np.minimum(alpha[edge], soft[edge])
rgba = np.dstack([a.astype(np.uint8), alpha.astype(np.uint8)])
img = Image.fromarray(rgba, 'RGBA'); img = img.crop(img.getbbox())
if img.height > maxh: img = img.resize((round(img.width * maxh / img.height), maxh), Image.LANCZOS)
img.save(out, optimize=True); print(out, img.size)
