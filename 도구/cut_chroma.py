"""크로마키 배경(단색 초록/자홍)을 투명하게 바꾼다. 가장자리 번짐(색 물든 테두리)도 제거.
사용: python3 cut_chroma.py 입력.png 출력.png [green|magenta|#RRGGBB] [오차=70]
 - 키 색과 비슷한 픽셀은 투명, 경계는 부드럽게, 남은 테두리의 키 색 성분은 중화(despill)."""
import sys
import numpy as np
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
key = sys.argv[3] if len(sys.argv) > 3 else 'green'
tol = float(sys.argv[4]) if len(sys.argv) > 4 else 70
K = {'green': (0, 255, 0), 'magenta': (255, 0, 255), 'blue': (0, 80, 255)}.get(key)
if K is None: K = tuple(int(key.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4))
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
d = np.sqrt(((a - np.array(K, np.float32)) ** 2).sum(axis=2))
alpha = np.clip((d - tol) / (tol * 0.6), 0, 1)             # tol 이하는 완전 투명, 그 위로 부드럽게 불투명
rgb = a.copy()
ki = int(np.argmax(K)) if key != 'magenta' and K[0] != K[2] else None
if K == (255, 0, 255):                                     # 자홍: R·B가 G보다 튀는 만큼 줄임
    sp = np.clip(np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1], 0, None); rgb[..., 0] -= sp; rgb[..., 2] -= sp
else:                                                      # 초록 등: 키 채널이 나머지 최대값보다 튀는 만큼 줄임
    ch = int(np.argmax(K)); others = [i for i in range(3) if i != ch]
    sp = np.clip(rgb[..., ch] - np.maximum(rgb[..., others[0]], rgb[..., others[1]]), 0, None) * (alpha < 1)
    rgb[..., ch] -= sp
img = Image.fromarray(np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), (alpha * 255).astype(np.uint8)]), 'RGBA')
img = img.crop(img.getbbox()); img.save(out, optimize=True); print(out, img.size)
