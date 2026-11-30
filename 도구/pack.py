import sys, os
import numpy as np
from PIL import Image, ImageFilter
from collections import deque

# 검은(또는 연기) 배경 → 투명. 캐릭터 실루엣: 밝기가 있는 픽셀을 모아 크게 메운 뒤(안쪽 검정 갑옷은 남도록) 바깥만 지운다.
# 연기 배경(번개)은 '색기 없는(회색)' 픽셀도 배경으로 본다.
UP = '/root/.claude/uploads/f7935543-2f1e-59ee-bfbd-5bc34643fdbf/'
JOBS = {  # 속성: (파일, 연기 배경 여부)
    'dark': ('8b67b7f5-image.png', False), 'physical': ('2312c318-image.png', False), 'lightning': ('16f6973c-image.png', True),
    'fire': ('f5c2265f-image.png', False), 'light': ('4822e3e8-image.png', False), 'ice': ('1ecd7eba-image.png', False), 'nature': ('235e66c3-image.png', False),
}
out = sys.argv[1]
os.makedirs(out, exist_ok=True)

def silhouette(im, smoky):
    a = np.asarray(im).astype(np.int16)
    H, W, _ = a.shape
    mx, mn = a.max(axis=2), a.min(axis=2)
    if smoky:
        solid = (mx - mn) >= 14            # 연기는 회색 — 색기 있는 픽셀만 캐릭터로
    else:
        solid = mx > 46                    # 검은 배경 — 어느 정도 밝은 픽셀이 캐릭터
    core = Image.fromarray(np.where(solid, 255, 0).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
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
    sil = Image.fromarray(np.where(~outside, 255, 0).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))
    # 활 안쪽 · 망토 틈처럼 실루엣 안에 갇힌 '순검정' 큰 덩어리는 배경이므로 뚫는다 (검정 갑옷은 더 밝고 무늬가 있어 남는다)
    tight = (mx < 16) & (np.asarray(sil) > 127)
    lab = np.zeros((H, W), bool); holes = np.zeros((H, W), bool)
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
                if len(comp) > 1200:
                    for y, x in comp: holes[y, x] = True
    arr = np.asarray(sil).copy(); arr[holes] = 0
    return Image.fromarray(arr).filter(ImageFilter.GaussianBlur(1.0))

for name, (f, smoky) in JOBS.items():
    im = Image.open(UP + f).convert('RGB')
    al = silhouette(im, smoky)
    rgba = im.convert('RGBA'); rgba.putalpha(al)
    bb = rgba.getchannel('A').point(lambda v: 255 if v > 14 else 0).getbbox()
    rgba = rgba.crop(bb)
    # 게임에서 쓰는 크기로 줄인다 (높이 480)
    h = 480; w = round(rgba.width * h / rgba.height)
    rgba = rgba.resize((w, h), Image.LANCZOS)
    rgba.save(f'{out}/hero_{name}.png', optimize=True)
    print(name, rgba.size, os.path.getsize(f'{out}/hero_{name}.png') // 1024, 'KB')
