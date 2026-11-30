"""캐릭터 시트의 SD 칸에서 SD 캐릭터 한 명을 배경 제거해 잘라낸다.
사용: python3 cut_sd.py 시트이미지 출력.png x0,y0,x1,y1 [오차=40] [지울상자 x0,y0,x1,y1 ...]
 x0,y0,x1,y1 = 캐릭터 한 명을 감싸는 원본 좌표 상자. 가장자리 배경색(중앙값)과 비슷하면서 가장자리와 이어진 부분을 투명으로."""
import sys
import numpy as np
from PIL import Image
from collections import deque

src, out, box = sys.argv[1], sys.argv[2], tuple(map(int, sys.argv[3].split(',')))
tol = float(sys.argv[4]) if len(sys.argv) > 4 else 40
erase = [tuple(map(int, b.split(','))) for b in sys.argv[5:]]
im = Image.open(src).convert('RGB').crop(box)
a = np.asarray(im).astype(np.float32); H, W, _ = a.shape
edge = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
bgc = np.median(edge, axis=0)
dist = np.sqrt(((a - bgc) ** 2).sum(axis=2))
cand = dist <= tol
for x0, y0, x1, y1 in erase:           # 지울 상자(원본 좌표)는 배경 취급
    cand[max(0, y0 - box[1]):max(0, y1 - box[1]), max(0, x0 - box[0]):max(0, x1 - box[0])] = True
def dil(m, r):
    o = m.copy()
    for _ in range(r):
        n = o.copy(); n[1:] |= o[:-1]; n[:-1] |= o[1:]; n[:, 1:] |= o[:, :-1]; n[:, :-1] |= o[:, 1:]; o = n
    return o
def ero(m, r): return ~dil(~m, r)
fg = ~cand                                  # 배경색과 충분히 다른 픽셀(밝은 머리카락·장식 등)
import os
R = int(os.environ.get("CLOSE", "5"))
closed = dil(fg, R)                         # 틈을 메운 뒤
out_ = np.zeros((H, W), bool); dq = deque()  # 바깥 배경만 flood fill (안쪽의 어두운 갑옷은 남김)
free = ~closed
for y in range(H):
    for x in (0, W - 1):
        if free[y, x] and not out_[y, x]: out_[y, x] = True; dq.append((y, x))
for x in range(W):
    for y in (0, H - 1):
        if free[y, x] and not out_[y, x]: out_[y, x] = True; dq.append((y, x))
while dq:
    cy, cx = dq.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = cy + dy, cx + dx
        if 0 <= ny < H and 0 <= nx < W and free[ny, nx] and not out_[ny, nx]: out_[ny, nx] = True; dq.append((ny, nx))
filled = ~out_
filled = ero(filled, max(0, R - 2)) if R > 2 else filled
alpha = np.where(filled, 255, 0).astype(np.uint8)
m = alpha > 0; lab = np.zeros((H, W), np.int32); best = (0, 0)
for y in range(H):
    for x in range(W):
        if m[y, x] and not lab[y, x]:
            k = lab.max() + 1; lab[y, x] = k; dq = deque([(y, x)]); c = 0
            while dq:
                cy, cx = dq.popleft(); c += 1
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < H and 0 <= nx < W and m[ny, nx] and not lab[ny, nx]: lab[ny, nx] = k; dq.append((ny, nx))
            if c > best[0]: best = (c, k)
alpha[lab != best[1]] = 0
img = Image.fromarray(np.dstack([a.astype(np.uint8), alpha]), 'RGBA'); img = img.crop(img.getbbox()); img.save(out, optimize=True)
print(out, img.size, 'bg', bgc.astype(int))
