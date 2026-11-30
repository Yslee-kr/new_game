"""어두운 배경 위의 그림에서 '가장자리와 이어진 어두운 부분'만 투명하게 만든다(캐릭터 안쪽의 검은 갑옷은 남김).
사용: python3 cut_dark.py 입력.png 출력.png [밝기기준=70] [위쪽자를비율=0]"""
import sys
import numpy as np
from PIL import Image
from collections import deque

src, out = sys.argv[1], sys.argv[2]
thr = float(sys.argv[3]) if len(sys.argv) > 3 else 70
top = float(sys.argv[4]) if len(sys.argv) > 4 else 0
im = Image.open(src).convert('RGB')
im = im.crop((0, int(im.height * top), im.width, im.height))
a = np.asarray(im).astype(np.float32); H, W, _ = a.shape
lum = a @ np.array([0.299, 0.587, 0.114], np.float32)
R = int(__import__('os').environ.get('CLOSE', '3'))
fg = ~(lum < thr)
for _ in range(R):                      # 밝은 부분(윤곽선·머리카락)을 부풀려 틈으로 어두운 안쪽까지 지워지는 것을 막는다
    n = fg.copy(); n[1:] |= fg[:-1]; n[:-1] |= fg[1:]; n[:, 1:] |= fg[:, :-1]; n[:, :-1] |= fg[:, 1:]; fg = n
dark = ~fg
bg = np.zeros((H, W), bool); dq = deque()
for y in range(H):
    for x in (0, W - 1):
        if dark[y, x] and not bg[y, x]: bg[y, x] = True; dq.append((y, x))
for x in range(W):
    for y in (0, H - 1):
        if dark[y, x] and not bg[y, x]: bg[y, x] = True; dq.append((y, x))
while dq:
    cy, cx = dq.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = cy + dy, cx + dx
        if 0 <= ny < H and 0 <= nx < W and dark[ny, nx] and not bg[ny, nx]: bg[ny, nx] = True; dq.append((ny, nx))
alpha = np.where(bg, 0, 255).astype(np.float32)
# 경계 1~2픽셀 부드럽게
near = bg.copy()
for _ in range(2):
    n = near.copy(); n[1:] |= near[:-1]; n[:-1] |= near[1:]; n[:, 1:] |= near[:, :-1]; n[:, :-1] |= near[:, 1:]; near = n
edge = near & ~bg; alpha[edge] = np.clip((lum[edge] - thr * 0.6) * 255 / (thr * 0.8), 0, 255)
# 가장 큰 덩어리만
m = alpha > 0; lab = np.zeros((H, W), np.int32); best = (0, 0); k = 0
for y in range(H):
    for x in range(W):
        if m[y, x] and not lab[y, x]:
            k += 1; lab[y, x] = k; dq = deque([(y, x)]); c = 0
            while dq:
                cy, cx = dq.popleft(); c += 1
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < H and 0 <= nx < W and m[ny, nx] and not lab[ny, nx]: lab[ny, nx] = k; dq.append((ny, nx))
            if c > best[0]: best = (c, k)
alpha[lab != best[1]] = 0
img = Image.fromarray(np.dstack([a.astype(np.uint8), alpha.astype(np.uint8)]), 'RGBA'); img = img.crop(img.getbbox()); img.save(out, optimize=True); print(out, img.size)
