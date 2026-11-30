import numpy as np, sys
from PIL import Image, ImageFilter
from collections import deque
SRC='/root/.claude/uploads/f7935543-2f1e-59ee-bfbd-5bc34643fdbf/9fa1899d-image.png'
OUT='/tmp/claude-0/-home-user-rpg1/f7935543-2f1e-59ee-bfbd-5bc34643fdbf/scratchpad/fire/'
im=Image.open(SRC).convert('RGB')
def cut(name,box,thr=16,close=9,scale=2):
    c=im.crop(box); a=np.asarray(c).astype(np.int16); H,W,_=a.shape
    edge=np.concatenate([a[0],a[-1],a[:,0],a[:,-1]]); bg=np.median(edge,axis=0)
    d=np.abs(a-bg).max(axis=2)
    solid=Image.fromarray(np.where(d>thr,255,0).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
    cl=np.asarray(solid.filter(ImageFilter.MaxFilter(close)).filter(ImageFilter.MinFilter(close)))>127
    out=np.zeros((H,W),bool);dq=deque()
    for x in range(W):
        for y in (0,H-1):
            if not cl[y,x] and not out[y,x]: out[y,x]=True;dq.append((y,x))
    for y in range(H):
        for x in (0,W-1):
            if not cl[y,x] and not out[y,x]: out[y,x]=True;dq.append((y,x))
    while dq:
        y,x=dq.popleft()
        for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
            ny,nx=y+dy,x+dx
            if 0<=ny<H and 0<=nx<W and not cl[ny,nx] and not out[ny,nx]: out[ny,nx]=True;dq.append((ny,nx))
    keep=~out; lab=np.zeros((H,W),int); best=(0,0); n=0
    for y0 in range(H):
        for x0 in range(W):
            if keep[y0,x0] and not lab[y0,x0]:
                n+=1;comp=[(y0,x0)];lab[y0,x0]=n;i=0
                while i<len(comp):
                    y,x=comp[i];i+=1
                    for dy,dx in((1,0),(-1,0),(0,1),(0,-1)):
                        ny,nx=y+dy,x+dx
                        if 0<=ny<H and 0<=nx<W and keep[ny,nx] and not lab[ny,nx]: lab[ny,nx]=n;comp.append((ny,nx))
                if len(comp)>best[1]: best=(n,len(comp))
    m=lab==best[0]
    al=Image.fromarray(np.where(m,255,0).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
    rgba=c.convert('RGBA');rgba.putalpha(al)
    bb=al.point(lambda v:255 if v>20 else 0).getbbox();rgba=rgba.crop(bb)
    rgba=rgba.resize((rgba.width*scale,rgba.height*scale),Image.LANCZOS)
    rgba.save(OUT+f'p_{name}.png');return rgba.size
BOX={'head':(14,488,116,622),'hair':(224,488,326,622),'torso':(384,480,522,628),'lower':(78,668,308,908),
 'legL':(376,670,448,910),'legR':(448,670,520,910),'armL':(986,482,1042,624),'armR':(1160,482,1214,624),
 'cape':(584,668,752,908),'cannon':(924,664,1296,786)}
if __name__=='__main__':
    s={k:cut(k,b) for k,b in BOX.items()};print(s)
    ims=[Image.open(OUT+f'p_{k}.png') for k in BOX]
    W=sum(i.width for i in ims)+10*len(ims);H=max(i.height for i in ims)
    sh=Image.new('RGBA',(W,H+10),(90,160,70,255));x=0
    for i in ims: sh.alpha_composite(i,(x,5));x+=i.width+10
    sh.convert('RGB').save(OUT+'sheet.png')
