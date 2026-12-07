import numpy as np, wave
sr=48000;T=112/30+.6;n=int(sr*T)
L=np.zeros(n);R=np.zeros(n)
rng=np.random.default_rng(11)
def pink(m):
  X=np.fft.rfft(rng.standard_normal(m));f=np.fft.rfftfreq(m,1/sr);f[0]=1;X/=np.sqrt(f);return np.fft.irfft(X,m)
def sweep_noise(dur,cfun,bw=.7,lp=6000):
  # time-varying band-pass via overlap-add STFT on pink noise; cfun(t01)->centre Hz
  m=int(dur*sr);N=2048;hop=512;x=pink(m+N);y=np.zeros(m+N);win=np.hanning(N)
  f=np.fft.rfftfreq(N,1/sr);lf=np.log2(np.maximum(f,1))
  for s in range(0,m,hop):
    c=cfun(min(s/m,1));g=np.exp(-((lf-np.log2(c))/bw)**2)*(f<lp)*(f>60)
    y[s:s+N]+=np.fft.irfft(np.fft.rfft(x[s:s+N]*win)*g,N)*win
  y=y[:m];return y/np.max(np.abs(y)+1e-9)
def add(t,y,pan=0.,amp=1.):
  if np.ndim(pan)==0:pan=np.full(len(y),pan)
  s=int(t*sr)
  if s<0:y=y[-s:];pan=pan[-s:];s=0
  e=min(n,s+len(y));y=y[:e-s]*amp;pan=pan[:len(y)];L[s:e]+=y*np.cos((pan+1)*np.pi/4);R[s:e]+=y*np.sin((pan+1)*np.pi/4)
def env(m,a,r,shape=2.):
  t=np.linspace(0,1,m);pk=a/(a+r);return np.where(t<pk,(t/pk)**shape,((1-t)/(1-pk))**shape)
def whoosh(tc,dur=.42,amp=.55,pan_dir=1):
  m=int(dur*sr);y=sweep_noise(dur,lambda u:350+1800*np.sin(np.pi*u)**1.5,bw=.9,lp=9000)*env(m,.6,.4,2.2)
  pan=np.linspace(-.7*pan_dir,.7*pan_dir,m);add(tc-dur*.6,y,pan,amp)
def sub(t,f0=58,dur=.45,amp=.5,drop=18):
  m=int(dur*sr);tt=np.arange(m)/sr;f=f0+drop*np.exp(-tt*25)
  ph=2*np.pi*np.cumsum(f)/sr;y=(np.sin(ph)+.35*np.sin(2*ph)+.2*np.sin(3*ph))*np.exp(-tt*9)*(1-np.exp(-tt*600));y=np.tanh(2*y)/np.tanh(2);add(t,y,0,amp)  # harmonics so phone speakers can hear it
def thunk(t,amp=.35,pan=0.):
  m=int(.35*sr);tt=np.arange(m)/sr
  body=np.sin(2*np.pi*95*tt)*np.exp(-tt*22)+.5*np.sin(2*np.pi*142*tt)*np.exp(-tt*30)
  click=sweep_noise(.35,lambda u:700,bw=.6,lp=3000)*np.exp(-tt*70)*.35
  add(t,(body+click)*(1-np.exp(-tt*900)),pan,amp)
def riser(t,dur,amp=.25):
  m=int(dur*sr);y=sweep_noise(dur,lambda u:300*2**(u*2.3),bw=.6)*(np.linspace(0,1,m)**2.5)*np.r_[np.ones(m-2000),np.linspace(1,0,2000)]
  add(t,y,0,amp)
def shimmer(t,dur=1.0,amp=.10):
  m=int(dur*sr);tt=np.arange(m)/sr;y=np.zeros(m)
  for k,fr in enumerate([1568,2093,2637,3136]):y+=np.sin(2*np.pi*fr*tt+k)*np.exp(-tt*(3+k))*(1-np.exp(-tt*40))
  add(t,y/4,np.sin(tt*9)*.4,amp)
fps=30
riser(0,.55,.22)
whoosh(.12,.5,.35)
for c,d in ((24,1),(46,-1)):whoosh(c/fps,.42,.55,d);sub(c/fps,62,.3,.22,10)
whoosh(68/fps,.48,.6,0);sub(68/fps,55,.35,.25,12)
for j in range(4):thunk((92+j*1.68)/fps,.32,[-.6,.6,-.35,.35][j])
sub(96/fps,46,.9,.5,22)
shimmer(84/fps,1.4,.08)
# small room reverb
ir_m=int(.7*sr);tt=np.arange(ir_m)/sr;ir=pink(ir_m)*np.exp(-tt*7);ir/=np.sqrt((ir**2).sum());ir[0]=0
def verb(x):
  k=len(x)+ir_m;Fx=np.fft.rfft(x,k);return np.fft.irfft(Fx*np.fft.rfft(ir,k),k)[:len(x)]
L2=L+verb(L)*.18;R2=R+verb(R)*.18
st=np.stack([L2,R2],1)
st=np.tanh(st/np.max(np.abs(st))*1.3)/np.tanh(1.3)*.8
fo=int(.3*sr);st[-fo:]*=np.linspace(1,0,fo)[:,None]
w=wave.open('/tmp/ev/fx2.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((st*32767).astype(np.int16).tobytes());w.close()
print('ok',st.shape)
