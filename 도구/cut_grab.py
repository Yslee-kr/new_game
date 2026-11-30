"""GrabCut으로 어두운 배경 그림에서 캐릭터를 분리한다(크로마키가 안 되는 그림용).
사용: python3 cut_grab.py 입력.png 출력.png [위쪽자를비율]"""
import sys
import numpy as np, cv2
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; top = float(sys.argv[3]) if len(sys.argv) > 3 else 0
im = cv2.imread(src); im = im[int(im.shape[0] * top):]; H, W = im.shape[:2]
lum = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32)
mask = np.full((H, W), cv2.GC_PR_FGD, np.uint8)
mask[lum < 55] = cv2.GC_PR_BGD                      # 어두운 곳은 아마 배경
mask[lum > 140] = cv2.GC_FGD                        # 밝은 곳은 확실히 캐릭터/이펙트
b = 6; mask[:b] = mask[-b:] = cv2.GC_BGD; mask[:, :b] = mask[:, -b:] = cv2.GC_BGD
bg = np.zeros((1, 65)); fg = np.zeros((1, 65))
cv2.grabCut(im, mask, None, bg, fg, 6, cv2.GC_INIT_WITH_MASK)
m = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(m); k = 1 + int(np.argmax(st[1:, 4])); m = (lab == k).astype(np.uint8)
alpha = cv2.GaussianBlur(m * 255, (3, 3), 0)
rgba = np.dstack([cv2.cvtColor(im, cv2.COLOR_BGR2RGB), alpha]); img = Image.fromarray(rgba, 'RGBA'); img = img.crop(img.getbbox()); img.save(out, optimize=True); print(out, img.size)
