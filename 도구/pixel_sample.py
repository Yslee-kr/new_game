"""도트 샘플 생성기: 주인공(화염 포수)과 용암 슬라임을 코드로 찍어 스프라이트 시트(PNG)로 저장.
사용: python3 도구/pixel_sample.py   → game/pixel/hero_fire.png, mob_slime_fire.png"""
import os
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'pixel')
P = dict(K=(26, 15, 20), R=(224, 69, 58), r=(160, 40, 48), h=(255, 128, 92), S=(246, 201, 166), s=(214, 150, 122),
         E=(255, 205, 74), W=(255, 255, 255), A=(54, 44, 56), a=(88, 70, 88), b=(128, 106, 128), O=(255, 150, 46),
         Y=(255, 214, 74), C=(184, 50, 46), c=(122, 31, 38), G=(74, 58, 58), g=(140, 106, 90), F=(255, 122, 26),
         f=(255, 224, 138), M=(120, 120, 130), L=(255, 110, 40), l=(200, 60, 30), d=(110, 30, 30))


class Spr:
    def __init__(s, w, h): s.w, s.h = w, h; s.p = {}
    def px(s, x, y, k):
        if 0 <= x < s.w and 0 <= y < s.h: s.p[(x, y)] = k
    def rect(s, x0, y0, x1, y1, k):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): s.px(x, y, k)
    def ell(s, cx, cy, rx, ry, k):
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0: s.px(x, y, k)
    def outline(s, k='K'):
        add = {}
        for (x, y) in s.p:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (x + dx, y + dy)
                if q not in s.p and 0 <= q[0] < s.w and 0 <= q[1] < s.h: add[q] = k
        s.p.update(add)
    def img(s):
        im = Image.new('RGBA', (s.w, s.h), (0, 0, 0, 0))
        for (x, y), k in s.p.items(): im.putpixel((x, y), P[k] + (255,))
        return im


def hero(bx=0, hy=0, gx=0, flash=0, smoke=False, step=0):
    s = Spr(40, 34)
    # 망토(뒤)
    s.rect(7 + bx, 16, 11 + bx, 28, 'C'); s.rect(7 + bx, 16, 8 + bx, 28, 'c'); s.px(8 + bx, 29, 'c'); s.px(10 + bx, 29, 'C')
    # 뒷다리
    s.rect(11 + bx - step, 24, 13 + bx - step, 29, 'A'); s.rect(10 + bx - step, 30, 14 + bx - step, 31, 'a'); s.px(12 + bx - step, 27, 'O')
    # 몸통
    s.rect(11 + bx, 15, 19 + bx, 24, 'a'); s.rect(11 + bx, 15, 19 + bx, 15, 'b'); s.rect(11 + bx, 22, 19 + bx, 23, 'A')
    s.px(15 + bx, 19, 'O'); s.px(15 + bx, 18, 'Y'); s.rect(10 + bx, 14, 14 + bx, 17, 'b'); s.px(12 + bx, 15, 'O')
    # 앞다리
    s.rect(15 + bx + step, 24, 18 + bx + step, 29, 'A'); s.rect(15 + bx + step, 30, 20 + bx + step, 31, 'a'); s.px(16 + bx + step, 27, 'O')
    # 머리
    s.ell(16 + bx, 9 + hy, 7, 6, 'S'); s.rect(11 + bx, 13 + hy, 20 + bx, 13 + hy, 's')
    # 머리카락(뾰족)
    s.rect(9 + bx, 3 + hy, 22 + bx, 7 + hy, 'R'); s.rect(8 + bx, 5 + hy, 11 + bx, 12 + hy, 'R'); s.rect(8 + bx, 9 + hy, 10 + bx, 12 + hy, 'r')
    for x, y in ((10, 2), (13, 1), (16, 1), (19, 2), (22, 3), (8, 4), (23, 5)): s.px(x + bx, y + hy, 'R')
    s.rect(17 + bx, 8 + hy, 22 + bx, 8 + hy, 'R'); s.px(21 + bx, 9 + hy, 'R'); s.px(14 + bx, 3 + hy, 'h'); s.px(15 + bx, 3 + hy, 'h'); s.px(18 + bx, 5 + hy, 'h')
    # 눈
    s.rect(18 + bx, 9 + hy, 19 + bx, 9 + hy, 'K'); s.rect(18 + bx, 10 + hy, 19 + bx, 11 + hy, 'E'); s.px(19 + bx, 10 + hy, 'W'); s.px(18 + bx, 11 + hy, 'K')
    s.px(19 + bx, 13 + hy, 'K')
    # 팔 + 대포
    s.rect(14 + bx, 17, 16 + bx, 21, 'A'); s.px(15 + bx, 19, 'b')
    s.rect(15 + gx + bx, 18, 26 + gx + bx, 21, 'G'); s.rect(15 + gx + bx, 18, 26 + gx + bx, 18, 'g')
    s.rect(24 + gx + bx, 17, 28 + gx + bx, 22, 'g'); s.rect(28 + gx + bx, 16, 29 + gx + bx, 23, 'b')
    s.px(18 + gx + bx, 19, 'O'); s.px(21 + gx + bx, 19, 'O'); s.px(18 + gx + bx, 20, 'F'); s.px(21 + gx + bx, 20, 'F')
    s.rect(13 + gx + bx, 19, 14 + gx + bx, 21, 'G')
    s.rect(16 + bx, 19, 17 + bx, 21, 'S')   # 손
    s.outline()
    if flash:
        s.ell(31 + gx + bx + flash, 19, 2 + flash, 2 + flash, 'F'); s.ell(31 + gx + bx + flash, 19, 1 + flash // 2, 1 + flash // 2, 'f')
        for x, y in ((35, 15), (36, 23), (37, 19), (34, 13)): s.px(x + gx + bx, y, 'Y')
    if smoke:
        for x, y in ((30, 17), (32, 15), (33, 18), (31, 21)): s.px(x + gx + bx, y, 'M')
    return s.img()


def slime(sq=0, flash=False, dying=0):
    s = Spr(26, 22)
    ry = 8 - sq if not dying else (5 if dying == 1 else 2)
    rx = 10 + sq if not dying else (11 if dying == 1 else 12)
    cy = 17 - ry // 2 + (1 if dying else 0)
    base = 18
    s.ell(13, base - ry + 1, rx, ry, 'L'); s.rect(13 - rx, base - ry // 2, 13 + rx, base, 'L')
    s.rect(13 - rx, base - 1, 13 + rx, base, 'l'); s.rect(13 - rx + 1, base - 2, 13 + rx - 1, base - 2, 'l')
    # 용암 금과 하이라이트
    top = base - ry
    for x, y in ((8, 3), (9, 2), (10, 3)): s.px(x + 0, top + y - 1, 'Y')
    s.px(17, top + 3, 'Y'); s.px(18, top + 4, 'Y'); s.px(7, top + 6, 'Y'); s.px(19, top + 7, 'Y')
    # 뿔(식은 돌)
    s.px(8, top, 'd'); s.px(8, top - 1, 'd'); s.px(18, top, 'd'); s.px(18, top - 1, 'd')
    if not dying:
        ey = base - ry // 2 - 1
        for ex in (8, 14):
            s.rect(ex, ey, ex + 3, ey + 3, 'W'); s.rect(ex, ey + 1, ex + 1, ey + 2, 'K')
        s.rect(10, ey + 6, 14, ey + 6, 'K'); s.px(9, ey + 5, 'K'); s.px(15, ey + 5, 'K')
    else:
        ey = base - 4
        for ex in (8, 14): s.rect(ex, ey, ex + 3, ey, 'K')
    s.outline()
    im = s.img()
    if flash:
        for y in range(im.height):
            for x in range(im.width):
                r, g, b, a = im.getpixel((x, y))
                if a and (r, g, b) != P['K']: im.putpixel((x, y), (255, 255, 255, 255))
    return im


def sheet(frames):
    w, h = frames[0].size
    im = Image.new('RGBA', (w * len(frames), h), (0, 0, 0, 0))
    for i, f in enumerate(frames): im.alpha_composite(f, (i * w, 0))
    return im


os.makedirs(OUT, exist_ok=True)
H = [hero(), hero(hy=1), hero(bx=-1, gx=-1), hero(bx=0, gx=1, flash=3), hero(bx=-2, gx=-2, hy=1, flash=1, smoke=True)]
sheet(H).save(os.path.join(OUT, 'hero_fire.png'))      # 대기0, 대기1, 준비, 발사, 반동 (프레임 40×34)
M = [slime(), slime(sq=1), slime(flash=True), slime(dying=1), slime(dying=2)]
sheet(M).save(os.path.join(OUT, 'mob_slime_fire.png'))  # 대기0, 대기1, 피격, 소멸1, 소멸2 (프레임 26×22)
print('ok')
