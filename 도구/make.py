import sys, colorsys
import numpy as np
from PIL import Image, ImageFilter
from collections import deque

src, outdir = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(np.int16)
H, W, _ = a.shape

# 1) 배경 제거: 가장자리에서 시작해 배경색(어두운 적갈색)과 비슷한 픽셀만 번져 나가며 지운다 (몸 안쪽 어두운 갑옷은 막혀서 남는다)
bg = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)]), axis=0)
dist = np.abs(a - bg).sum(axis=2)
cand = dist < 40
seen = np.zeros((H, W), bool)
dq = deque()
for x in range(W):
    for y in (0, H - 1):
        if cand[y, x] and not seen[y, x]: seen[y, x] = True; dq.append((y, x))
for y in range(H):
    for x in (0, W - 1):
        if cand[y, x] and not seen[y, x]: seen[y, x] = True; dq.append((y, x))
while dq:
    y, x = dq.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < H and 0 <= nx < W and cand[ny, nx] and not seen[ny, nx]:
            seen[ny, nx] = True; dq.append((ny, nx))
# 활 안쪽처럼 가장자리와 이어지지 않은 배경 조각도 지운다: 배경색과 거의 똑같은 픽셀 덩어리 중 큰 것만
tight = (dist < 14) & ~seen
lab = np.zeros((H, W), bool)
for y0 in range(H):
    for x0 in range(W):
        if tight[y0, x0] and not lab[y0, x0]:
            comp = [(y0, x0)]; lab[y0, x0] = True; i = 0
            while i < len(comp):
                y, x = comp[i]; i += 1
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < H and 0 <= nx < W and tight[ny, nx] and not lab[ny, nx]:
                        lab[ny, nx] = True; comp.append((ny, nx))
            if len(comp) > 600:
                for y, x in comp: seen[y, x] = True
alpha = np.where(seen, 0, 255).astype(np.uint8)
al = Image.fromarray(alpha).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))   # 가장자리 한 겹 깎고 부드럽게
rgba = im.copy().convert('RGBA'); rgba.putalpha(al)
bbox = rgba.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()
rgba = rgba.crop(bbox)
rgba.save(f'{outdir}/hero_fire.png')

# 2) 속성별 변형: 색이 진한 부분(불꽃 · 머리 · 보석 · 눈)만 색상을 돌리고, 어두운 갑옷은 그대로 둔다
arr = np.asarray(rgba).astype(np.float32) / 255.0
rgb, A = arr[..., :3], arr[..., 3]
mx, mn = rgb.max(axis=2), rgb.min(axis=2)
v = mx
s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
d = mx - mn
h = np.zeros_like(mx)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
m = d > 1e-6
rm = m & (mx == r); gm = m & (mx == g) & ~rm; bm = m & ~rm & ~gm
h[rm] = ((g - b)[rm] / d[rm]) % 6
h[gm] = (b - r)[gm] / d[gm] + 2
h[bm] = (r - g)[bm] / d[bm] + 4
h = (h / 6.0) % 1.0
mask = np.clip((s - 0.22) / 0.25, 0, 1) * np.clip((v - 0.25) / 0.2, 0, 1)   # 진하고 밝은 부분만 1에 가깝다

def hsv2rgb(h, s, v):
    i = np.floor(h * 6).astype(int) % 6; f = h * 6 - np.floor(h * 6)
    p, q, t = v * (1 - s), v * (1 - f * s), v * (1 - (1 - f) * s)
    out = np.zeros(h.shape + (3,), np.float32)
    for k, (rr, gg, bb) in enumerate([(v, t, p), (q, v, p), (p, v, t), (p, q, v), (t, p, v), (v, p, q)]):
        sel = i == k
        out[sel, 0], out[sel, 1], out[sel, 2] = rr[sel], gg[sel], bb[sel]
    return out

# (이름, 색상°, 선명함 배율, 밝기 배율, 무채색 쪽으로 섞는 비율)
VAR = [('ice', 196, 0.95, 1.05, 0), ('lightning', 52, 1.0, 1.1, 0), ('light', 50, 0.45, 1.25, 0), ('dark', 272, 0.9, 0.85, 0),
       ('physical', 215, 0.14, 1.0, 0), ('nature', 125, 0.95, 0.98, 0)]
for name, hue, sm, vm, _ in VAR:
    nh = np.where(mask > 0, hue / 360.0, h)
    ns = np.clip(s * sm, 0, 1)
    nv = np.clip(v * vm, 0, 1)
    new = hsv2rgb(nh, ns, nv)
    out = rgb * (1 - mask[..., None]) + new * mask[..., None]
    res = np.dstack([out, A])
    Image.fromarray((res * 255).astype(np.uint8), 'RGBA').save(f'{outdir}/hero_{name}.png')
print(rgba.size)
