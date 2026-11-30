"""옆모습 시트(v_side) 정리: 옅은 번짐 제거 · 본체와 떨어진 조각 제거 · (선택) 영역 지우기.
사용: python3 prep_side.py 입력.png 출력.png [x0,y0,x1,y1 ...지울 상자]"""
import sys
import numpy as np
from PIL import Image
from collections import deque

src, out = sys.argv[1], sys.argv[2]
boxes = [tuple(map(int, b.split(','))) for b in sys.argv[3:]]
im = Image.open(src).convert('RGBA'); a = np.array(im)
a[a[..., 3] < 200, 3] = 0
for x0, y0, x1, y1 in boxes: a[y0:y1, x0:x1, 3] = 0
m = a[..., 3] > 0; H, W = m.shape
lab = np.zeros((H, W), np.int32); sizes = {}; n = 0
for y in range(0, H):
    for x in range(0, W):
        if m[y, x] and not lab[y, x]:
            n += 1; lab[y, x] = n; dq = deque([(y, x)]); c = 0
            while dq:
                cy, cx = dq.popleft(); c += 1
                for dy in (-2, -1, 0, 1, 2):
                    for dx in (-2, -1, 0, 1, 2):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < H and 0 <= nx < W and m[ny, nx] and not lab[ny, nx]: lab[ny, nx] = n; dq.append((ny, nx))
            sizes[n] = c
big = max(sizes.values())
for k, s in sizes.items():
    if s < big * 0.04: a[lab == k, 3] = 0
img = Image.fromarray(a, 'RGBA'); img = img.crop(img.getbbox()); img.save(out, optimize=True); print(out, img.size, 'components', len(sizes))
