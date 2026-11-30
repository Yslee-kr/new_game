import numpy as np
from PIL import Image, ImageFilter
from collections import deque

SHEET = '/root/.claude/uploads/f7935543-2f1e-59ee-bfbd-5bc34643fdbf/00555980-image.png'
OUT = '/tmp/claude-0/-home-user-rpg1/f7935543-2f1e-59ee-bfbd-5bc34643fdbf/scratchpad/parts/'
im = Image.open(SHEET).convert('RGB')

# 시트 좌표 (x0, y0, x1, y1)
BOX = {
    'head': (24, 512, 136, 610), 'hair': (143, 512, 270, 733), 'torso': (366, 518, 508, 738),
    'armL': (660, 518, 724, 672), 'armR': (748, 518, 810, 682),
    'legL': (845, 522, 910, 742), 'legR': (958, 522, 1015, 742),
    'cape': (1052, 520, 1198, 738), 'bow': (1238, 515, 1308, 738), 'quiver': (1338, 528, 1402, 698),
}

def cut(name, box, thr_mx=70, thr_sat=26, scale=3):
    c = im.crop(box)
    a = np.asarray(c).astype(np.int16)
    mx, mn = a.max(axis=2), a.min(axis=2)
    solid = (mx > thr_mx) | ((mx - mn) > thr_sat)          # 어두운 패널 배경보다 밝거나 색이 있는 것
    core = Image.fromarray(np.where(solid, 255, 0).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
    closed = core.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
    cl = np.asarray(closed) > 127
    H, W = cl.shape
    outside = np.zeros((H, W), bool); dq = deque()
    for x in range(W):
        for y in (0, H - 1):
            if not cl[y, x]: outside[y, x] = True; dq.append((y, x))
    for y in range(H):
        for x in (0, W - 1):
            if not cl[y, x] and not outside[y, x]: outside[y, x] = True; dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W and not cl[ny, nx] and not outside[ny, nx]:
                outside[ny, nx] = True; dq.append((ny, nx))
    # 가장 큰 덩어리만 (패널 글자 · 조각 잡티 제거)
    keep = ~outside
    lab = np.zeros((H, W), int); best = (0, 0); n = 0
    for y0 in range(H):
        for x0 in range(W):
            if keep[y0, x0] and not lab[y0, x0]:
                n += 1; comp = [(y0, x0)]; lab[y0, x0] = n; i = 0
                while i < len(comp):
                    y, x = comp[i]; i += 1
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = y + dy, x + dx
                        if 0 <= ny < H and 0 <= nx < W and keep[ny, nx] and not lab[ny, nx]:
                            lab[ny, nx] = n; comp.append((ny, nx))
                if len(comp) > best[1]: best = (n, len(comp))
    m = lab == best[0]
    al = Image.fromarray(np.where(m, 255, 0).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
    rgba = c.convert('RGBA'); rgba.putalpha(al)
    bb = al.point(lambda v: 255 if v > 20 else 0).getbbox()
    rgba = rgba.crop(bb)
    # 작은 그림을 크게 쓸 수 있게 3배로 늘린다 (부드럽게)
    rgba = rgba.resize((rgba.width * scale, rgba.height * scale), Image.LANCZOS)
    rgba.save(OUT + f'p_{name}.png')
    return rgba.size

if __name__ == '__main__':
    sizes = {k: cut(k, b) for k, b in BOX.items()}
    print(sizes)
    ims = [Image.open(OUT + f'p_{k}.png') for k in BOX]
    W = sum(i.width for i in ims) + 10 * len(ims); H = max(i.height for i in ims)
    sheet = Image.new('RGBA', (W, H + 10), (255, 0, 255, 255)); x = 0
    for i in ims: sheet.alpha_composite(i, (x, 5)); x += i.width + 10
    sheet.convert('RGB').save(OUT + 'sheet.png')
