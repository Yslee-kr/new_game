import json, math, sys
from PIL import Image

P = '/tmp/claude-0/-home-user-rpg1/f7935543-2f1e-59ee-bfbd-5bc34643fdbf/scratchpad/parts/'
SHEET = '/root/.claude/uploads/f7935543-2f1e-59ee-bfbd-5bc34643fdbf/00555980-image.png'
W, H = 520, 900          # 정면 그림(2배 확대)과 같은 기준 좌표
L = json.load(open(P + 'layout.json'))

def place(canvas, name, spec):
    im = Image.open(P + f'p_{name}.png').convert('RGBA')
    w, h = spec['w'], spec['h']
    im = im.resize((int(w), int(h)), Image.LANCZOS)
    px, py = spec['pivot']                     # 파츠 안의 회전 중심 (0~1 비율)
    dx, dy = spec['at']                        # 캔버스에서 그 중심이 놓일 자리
    ang = spec.get('rot', 0)                   # 반시계 도
    flip = spec.get('flip', False)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT); px = 1 - px
    # 회전 중심을 이미지 중앙으로 옮기도록 패딩한 뒤 회전
    cx, cy = px * im.width, py * im.height
    R = int(math.hypot(im.width, im.height)) + 4
    pad = Image.new('RGBA', (2 * R, 2 * R), (0, 0, 0, 0))
    pad.alpha_composite(im, (int(R - cx), int(R - cy)))
    pad = pad.rotate(ang, resample=Image.BICUBIC)
    canvas.alpha_composite(pad, (int(dx - R), int(dy - R)))

def build(out):
    c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for name in L['order']:
        if name in L['parts']: place(c, name, L['parts'][name])
    c.save(out)
    return c

if __name__ == '__main__':
    c = build(P + 'assembled.png')
    ref = Image.open(SHEET).convert('RGB').crop((380, 20, 640, 470)).resize((W, H))
    bg = Image.new('RGBA', (W, H), (40, 44, 48, 255)); bg.alpha_composite(c)
    sheet = Image.new('RGB', (W * 2 + 10, H), (20, 20, 20)); sheet.paste(ref, (0, 0)); sheet.paste(bg.convert('RGB'), (W + 10, 0))
    sheet.save(P + 'compare.png')
