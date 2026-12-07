import numpy as np, glob
from PIL import Image, ImageFilter
def mask_for(frames):
  y0,y1,x0,x1=990,1160,120,600
  st=np.stack([f[y0:y1,x0:x1].mean(-1) for f in frames])
  sd=st.std(0);mn=st.mean(0)
  loc=np.asarray(Image.fromarray(np.clip(mn,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(np.float32)
  m=((sd<22)&(mn>loc+18)).astype(np.uint8)*255
  m=np.asarray(Image.fromarray(m).filter(ImageFilter.MaxFilter(7))).astype(np.float32)/255
  M=np.zeros(frames[0].shape[:2],np.float32);M[y0:y1,x0:x1]=m
  return M
def fill(a,M):
  w=1-M
  im=a*w[...,None]
  out=a.copy()
  num=im;den=w.copy()
  for r in (4,10,24):
    nb=np.stack([np.asarray(Image.fromarray(np.clip(num[...,c]/ (num[...,c].max()+1e-6)*255,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)*(num[...,c].max()+1e-6)/255 for c in range(3)],-1)
    db=np.asarray(Image.fromarray((den*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
    est=nb/np.maximum(db[...,None],1e-3)
    sel=(M>0)&(db>.15)
    out[sel]=est[sel]
    if (db[M>0]>.15).all():break
  return out
def gb(a,r):
  return np.stack([np.asarray(Image.fromarray(np.clip(a[...,c],0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) for c in range(3)],-1)
def fill2(a,M,dy=150):
  base=fill(a,M)
  sh=np.empty_like(a);sh[dy:]=a[:-dy];sh[:dy]=a[:dy]
  hf=sh-gb(sh,8)
  est=base+hf
  Mf=np.asarray(Image.fromarray((M*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32)[...,None]/255
  Mf=np.maximum(Mf,M[...,None])
  return a*(1-Mf)+est*Mf
