import numpy as np, glob, math, random, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H=720,1280
S='/tmp/ev/s/'
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp/ev/out'
os.makedirs(OUT,exist_ok=True)
F9=lambda s:ImageFont.truetype('/tmp/ev/bc900.ttf',s)
F7=lambda s:ImageFont.truetype('/tmp/ev/bc700.ttf',s)
NAVY=np.array([7,16,36.]);MID=np.array([30,62,112.]);GOLD=np.array([255,200,70.]);CREAM=np.array([255,240,200.])

sys.path.insert(0,'/tmp/ev');from detext import mask_for,fill2
def load(d):
  fs=[np.asarray(Image.open(f).convert('RGB')).astype(np.float32) for f in sorted(glob.glob(S+d+'/*.png'))]
  M=mask_for(fs);return [fill2(a,M) for a in fs]   # paint out the burned-in credit (Ari has permission, Dec 7)
SH={'A':load('FA'),'B':load('FB'),'C':load('FC'),'D':load('FD')}
def gblur(a,r):
  return np.stack([np.asarray(Image.fromarray(np.clip(a[...,c],0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) for c in range(3)],-1)

from PIL import ImageFilter as _IF
NV=np.array([8,20,48.]);GD=np.array([255,196,80.])
def sky(a):
  L=(a[...,0]*.3+a[...,1]*.55+a[...,2]*.15)/255.
  m0=np.clip((L-.38)/.15,0,1)*np.clip((a[...,2]-a[...,0]+5)/25,0,1)
  rows=m0.mean(1);idx=np.where(rows>.5)[0]
  if len(idx)==0 or idx[0]>H*.1:return a
  hz=(idx[-1]+1)/H
  yy=np.arange(H)[:,None]/H
  m=m0*np.clip((hz+.03-yy)/.05,0,1)
  m=np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(_IF.GaussianBlur(3))).astype(np.float32)[...,None]/255
  t=np.clip(yy/hz,0,1)[...,None]
  top=np.array([10,24,60.]);mid=np.array([40,60,120.]);low=np.array([255,180,80.]);hor=np.array([255,225,150.])
  grad=np.where(t<.55,top+(mid-top)*(t/.55),np.where(t<.9,mid+(low-mid)*((t-.55)/.35),low+(hor-low)*((t-.9)/.1)))
  return a*(1-.85*m)+np.broadcast_to(grad,(H,W,3))*.85*m
def grade(a):
  a=sky(a)
  L=(a[...,0]*.3+a[...,1]*.55+a[...,2]*.15)/255.
  t=L[...,None]
  sh=np.clip(1-t/.55,0,1)**1.2; hi=np.clip((t-.45)/.55,0,1)**1.3
  o=a*(1-.55*sh)+NV*.55*sh
  o=o*(1-.35*hi)+GD*(.35*hi)*np.clip(o.mean(-1,keepdims=True)/150,0.6,1.4)
  o[...,2]=o[...,2]*1.06+6; o[...,0]*=0.97
  o=(o-128)*1.12+128
  return np.clip(o,0,255)
def grade_old(a):
  L=(a[...,0]*.3+a[...,1]*.55+a[...,2]*.15)/255.
  L=np.clip((L-.04)/.8,0,1)
  t=L[...,None]
  m=np.where(t<.45,NAVY+(MID-NAVY)*(t/.45),np.where(t<.8,MID+(GOLD-MID)*((t-.45)/.35),GOLD+(CREAM-GOLD)*((t-.8)/.2)))
  o=a*.38+m*.62
  return np.clip(o,0,255)

def blur(a,k,axis):
  k=int(k)
  if k<2:return a
  c=np.cumsum(np.pad(a,[(k,k) if i==axis else (0,0) for i in range(3)],mode='edge'),axis=axis)
  sl=lambda s,e:tuple(slice(s,e) if i==axis else slice(None) for i in range(3))
  n=a.shape[axis]
  return (c[sl(2*k,2*k+n)]-c[sl(0,n)])/(2*k)

def shift(a,dx,dy):
  dx,dy=int(dx),int(dy)
  ix=np.clip(np.arange(W)-dx,0,W-1);iy=np.clip(np.arange(H)-dy,0,H-1)
  return a[iy][:,ix]

def zoom(a,s,cx=.5,cy=.5):
  if abs(s-1)<1e-3:return a
  im=Image.fromarray(a.astype(np.uint8));w,h=W/s,H/s;x0=cx*W-w/2;y0=cy*H-h/2
  return np.asarray(im.transform((W,H),Image.EXTENT,(x0,y0,x0+w,y0+h),Image.BILINEAR)).astype(np.float32)

ease=lambda p:p*p*(3-2*p)
eo=lambda p:1-(1-p)**3
# timeline: (shot, out_start, out_len, src_start, src_end, zoom0, zoom1)
TL=[('A',0,24,4,30,1.0,1.08),('B',24,22,0,44,1.0,1.06),('C',46,22,8,44,1.02,1.08),('D',68,30,0,36,1.0,1.0)]
T_END=112
WH=[(24,'x',1),(46,'x',1),(68,'y',1)]  # whip cut points
WL=8
def shot_frame(i,f):
  s,o,n,a,b,z0,z1=TL[i];p=np.clip((f-o)/(n-1),0,1.2)
  fr=SH[s];src=a+(b-a)*min(p,1)
  img=fr[min(int(round(src)),len(fr)-1)]
  if s=='D' and f>o+n-1:img=fr[-1]
  if s=='D':  # never show the real field sharp: heavy blur, darkened toward navy
    img=gblur(img,16)*.55+NV*.25
  return grade(img),z0+(z1-z0)*p
def base(f):
  idx=max(i for i,t in enumerate(TL) if f>=t[1]) if f>=0 else 0
  img,z=shot_frame(idx,f)
  img=zoom(img,z)
  for c,ax,_ in WH:
    if c-WL//2<=f<c+WL//2:
      p=(f-(c-WL//2)+.5)/WL
      if f<c:  # outgoing accelerating
        q=ease(p*2);k=4+q*90
        img=blur(img,k,1 if ax=='x' else 0)
        d=-q*W*.45 if ax=='x' else -q*H*.35
        img=shift(img,d if ax=='x' else 0,d if ax=='y' else 0)
      else:
        q=1-eo((p-.5)*2);k=4+q*90
        img=blur(img,k,1 if ax=='x' else 0)
        d=q*W*.45 if ax=='x' else q*H*.35
        img=shift(img,d if ax=='x' else 0,d if ax=='y' else 0)
      flash=1-abs(p-.5)*2
      img=img*(1-.25*flash)+GOLD*.25*flash
  return img

# ---- vector field (end) ----
FCX,FCY,YD=334,628,7.7
def draw_field(scale=1.0):
  sc=2;im=Image.new('RGBA',(W*sc,H*sc),(0,0,0,0));d=ImageDraw.Draw(im)
  Y=YD*sc;cx=FCX*sc;cy=FCY*sc;hw=26.67*Y;hl=60*Y
  turf=(18,58,40);turf2=(22,68,46)
  d.rectangle([cx-hw-6*Y,cy-hl-6*Y,cx+hw+6*Y,cy+hl+6*Y],fill=(14,46,32))
  for k in range(-6,6):
    d.rectangle([cx-hw,cy+k*10*Y,cx+hw,cy+(k+1)*10*Y],fill=turf if k%2 else turf2)
  for e in(-1,1):
    y0=cy+e*50*Y;y1=cy+e*60*Y
    d.rectangle([cx-hw,min(y0,y1),cx+hw,max(y0,y1)],fill=(11,23,48))
  wl=(235,240,245)
  d.rectangle([cx-hw,cy-hl,cx+hw,cy+hl],outline=wl,width=int(.5*Y))
  for k in range(-50,51,5):
    d.line([cx-hw,cy+k*Y,cx+hw,cy+k*Y],fill=wl,width=max(2,int(.28*Y)) if k%10 else max(3,int(.38*Y)))
  for k in range(-49,50):
    for x in(cx-hw+.6*Y*3,cx-3*Y,cx+3*Y,cx+hw-.6*Y*3):
      d.line([x-.6*Y,cy+k*Y,x+.6*Y,cy+k*Y],fill=wl,width=2)
  fn=F7(int(4.2*Y))
  for k in range(-40,41,10):
    n=50-abs(k);t=str(n)
    for x,rot in((cx-hw+8*Y,90),(cx+hw-8*Y,-90)):
      ti=Image.new('RGBA',(int(10*Y),int(6*Y)),(0,0,0,0));ImageDraw.Draw(ti).text((5*Y,3*Y),t,font=fn,fill=wl,anchor='mm')
      ti=ti.rotate(rot,expand=True);im.alpha_composite(ti,(int(x-ti.width/2),int(cy+k*Y-ti.height/2)))
  return im,(cx,cy,hw,hl,Y)
FIELD,FG=draw_field()
def endzone_text(p):
  cx,cy,hw,hl,Y=FG;sc=2
  im=Image.new('RGBA',(W*sc,H*sc),(0,0,0,0))
  fn=F9(int(8.2*Y));word='VARSITY'
  for e,rot in((-1,0),(1,0)):
    ti=Image.new('RGBA',(int(52*Y),int(10*Y)),(0,0,0,0));td=ImageDraw.Draw(ti)
    # letter stagger reveal
    tw=td.textlength(word,font=fn);x=ti.width/2-tw/2
    for j,ch in enumerate(word):
      q=np.clip(p*1.6-j*.09,0,1);q=eo(q)
      if q<=0: x+=td.textlength(ch,font=fn);continue
      a=int(255*q);yo=(1-q)*3*Y
      td.text((x,ti.height/2+yo),ch,font=fn,fill=(255,194,61,a),anchor='lm',stroke_width=int(.35*Y),stroke_fill=(5,12,26,a))
      x+=td.textlength(ch,font=fn)
    ti=ti.rotate(rot)
    im.alpha_composite(ti,(int(cx-ti.width/2),int(cy+e*55*Y-ti.height/2)))
  # midfield V
  q=eo(np.clip(p*1.4-.2,0,1))
  if q>0:
    r=int(9*Y*(.6+.4*q));L=Image.new('RGBA',(r*2+8,r*2+8),(0,0,0,0));ld=ImageDraw.Draw(L)
    ld.ellipse([4,4,4+2*r,4+2*r],fill=(11,23,48,int(240*q)),outline=(255,194,61,int(255*q)),width=int(.6*Y))
    ld.text((4+r,4+r),'V',font=F9(int(r*1.35)),fill=(255,194,61,int(255*q)),anchor='mm')
    im.alpha_composite(L,(int(cx-r-4),int(cy-r-4)))
  return im

def lights(p,f):
  # four stadium light banks clunk on in sequence
  im=Image.new('RGBA',(W,H),(0,0,0,0))
  pts=[(60,120),(660,120),(60,1160),(660,1160)]
  arr=np.zeros((H,W),np.float32)
  yy,xx=np.mgrid[0:H,0:W]
  for j,(x,y) in enumerate(pts):
    q=np.clip((p-j*.12)*5,0,1)
    if q<=0:continue
    fl=q*(.85+.15*math.sin(f*1.7+j))
    d2=((xx-x)**2+(yy-y)**2)
    dx=np.abs(xx-x);dy=np.abs(yy-y)
    star=np.exp(-dy**2/8)*np.exp(-dx/140)+np.exp(-dx**2/8)*np.exp(-dy/140)
    arr+=fl*(np.exp(-d2/(2*16**2))*2.2+np.exp(-d2/(2*70**2))*.7+np.exp(-d2/(2*420**2))*.28+star*.9)
  return arr

random.seed(7)
SP=[[random.uniform(0,W),random.uniform(0,H),random.uniform(1.2,3.2),random.uniform(-.6,.6),random.uniform(2,6),random.random()*6] for _ in range(46)]
def sparks(d,f,alpha):
  for x,y,r,vx,vy,ph in SP:
    yy=(y-f*vy*2.2)%H;xx=(x+f*vx*3+math.sin(f*.2+ph)*6)%W
    tw=.5+.5*math.sin(f*.5+ph)
    a=int(alpha*200*tw)
    if a<8:continue
    d.ellipse([xx-r*2.2,yy-r*2.2,xx+r*2.2,yy+r*2.2],fill=(255,190,60,a//4))
    d.ellipse([xx-r,yy-r,xx+r,yy+r],fill=(255,230,150,a))

TITLE='CALIFORNIA'
def title_layer(f):
  im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im)
  out=np.clip((f-62)/6,0,1)  # fades before field
  if out>=1:return im
  fn=F9(118);tw=d.textlength(TITLE,font=fn);x=W/2-tw/2;y=170
  for j,ch in enumerate(TITLE):
    q=np.clip((f-2-j*1.1)/7,0,1)
    if q<=0:x+=d.textlength(ch,font=fn);continue
    q2=eo(q);a=int(255*q2*(1-out));yo=(1-q2)*60-out*40
    sx=x+(1-q2)*0
    d.text((sx+4,y+yo+6),ch,font=fn,fill=(3,8,22,int(a*.7)),anchor='ls')
    d.text((sx,y+yo),ch,font=fn,fill=(255,194,61,a),anchor='ls',stroke_width=3,stroke_fill=(5,12,26,a))
    x+=d.textlength(ch,font=fn)
  # underline sweep
  q=eo(np.clip((f-10)/9,0,1))
  if q>0:
    a=int(255*(1-out));x0=W/2-tw/2;x1=x0+tw*q
    d.rectangle([x0,y+16,x1,y+24],fill=(255,194,61,a))
    d.rectangle([x1-30,y+16,x1,y+24],fill=(255,245,210,a))
  # location chip
  chips=[(0,24,'GOLDEN GATE BRIDGE','SAN FRANCISCO'),(24,46,'HOLLYWOOD SIGN','LOS ANGELES'),(46,68,'SANTA MONICA PIER','THE COAST')]
  for s,e,t1,t2 in chips:
    if not(s<=f<e):continue
    pin=eo(np.clip((f-s-(8 if s==0 else 2))/6,0,1));pout=ease(np.clip((f-(e-4))/4,0,1))
    if pin<=0:continue
    a=int(255*pin*(1-pout)*(1-out));fx=F7(30);fy=F7(20)
    w1=d.textlength(t1,font=fx)+44;cx=W/2+(1-pin)*-80+pout*80
    y0=y+46
    d.rounded_rectangle([cx-w1/2,y0,cx+w1/2,y0+50],radius=10,fill=(5,12,26,int(a*.86)),outline=(255,194,61,a),width=2)
    d.text((cx,y0+25),t1,font=fx,fill=(255,255,255,a),anchor='mm')
    d.text((cx,y0+70),t2,font=fy,fill=(255,214,120,int(a*.9)),anchor='mm')
  return im

def zoom_lines(f,amt):
  im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);rnd=random.Random(f)
  for _ in range(int(40*amt)):
    ang=rnd.uniform(0,2*math.pi);r0=rnd.uniform(380,520);r1=r0+rnd.uniform(140,420)
    c=(255,215,110,int(rnd.uniform(60,160)*amt))
    d.line([W/2+math.cos(ang)*r0,H/2+math.sin(ang)*r0,W/2+math.cos(ang)*r1,H/2+math.sin(ang)*r1],fill=c,width=rnd.choice([1,2,2,3]))
  return im
def streaks(f,ax,p):
  im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);rnd=random.Random(f*3+1)
  a=1-abs(p-.5)*2
  for _ in range(22):
    if ax=='x':
      y=rnd.uniform(0,H);x=rnd.uniform(-200,W);l=rnd.uniform(200,700)
      d.line([x,y,x+l,y],fill=(255,210,90,int(200*a*rnd.random())),width=rnd.choice([2,3,5]))
    else:
      x=rnd.uniform(0,W);y=rnd.uniform(-200,H);l=rnd.uniform(300,900)
      d.line([x,y,x,y+l],fill=(255,210,90,int(200*a*rnd.random())),width=rnd.choice([2,3,5]))
  return im.filter(ImageFilter.GaussianBlur(1.2))

VIG=None
def vignette():
  yy,xx=np.mgrid[0:H,0:W];r=np.sqrt(((xx-W/2)/(W*.7))**2+((yy-H/2)/(H*.62))**2)
  return np.clip(1-(r-.55)*.9,0.45,1)[...,None]
VIG=vignette()

def dsrc(f):
  s,o,n,a,b,_,_=TL[3];return a+(b-a)*np.clip((f-o)/(n-1),0,1)
def rzoom(im,sc):
  w,h=W/sc,H/sc;x0=W/2-w/2;y0=H/2-h/2
  return im.transform((W,H),Image.EXTENT,(x0,y0,x0+w,y0+h),Image.BILINEAR)
FLD=FIELD.resize((W,H),Image.LANCZOS)
for f in range(T_END):
  img=base(f)
  push=1+.08*ease(np.clip((f-97)/(T_END-97),0,1))
  if f>=68:
    alt=1100+(540-1100)*dsrc(f)/36;sc=540/alt
    p=ease(np.clip((f-69)/10,0,1))
    lay=FLD.copy()
    ep=np.clip((f-82)/14,0,1)
    if ep>0:lay.alpha_composite(endzone_text(ep).resize((W,H),Image.LANCZOS))
    fa=np.asarray(rzoom(lay,sc)).astype(np.float32);al=fa[...,3:4]/255*p
    img=img*(1-al)+fa[...,:3]*al
    lp=np.clip((f-92)/14,0,1)
    if lp>0:
      g=lights(lp,f)[...,None]
      img=img+g*np.array([255,225,150])*.55
    img=zoom(np.clip(img,0,255),push)
  img=img*VIG
  im=Image.fromarray(np.clip(img,0,255).astype(np.uint8)).convert('RGBA')
  for c,ax,_ in WH:
    if c-WL//2<=f<c+WL//2:
      im.alpha_composite(streaks(f,ax,(f-(c-WL//2)+.5)/WL))
  sl=Image.new('RGBA',(W,H),(0,0,0,0));sparks(ImageDraw.Draw(sl),f,1.0 if f<86 else 1.0)
  im.alpha_composite(sl)
  im.alpha_composite(title_layer(f))
  # landing flash
  if 94<=f<100:
    q=1-abs(f-96)/3;fl=Image.new('RGBA',(W,H),(255,236,190,int(55*max(q,0))));im.alpha_composite(fl)
  im.convert('RGB').save(f'{OUT}/{f:03d}.png')
print('done',T_END)
