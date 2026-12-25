"""Turns one recorded running stride into a true stride at any speed, 3 to 9.5 m/s.

Why: nobody in the CMU library runs faster than about 5 m/s (11 mph). Speeding a jog up makes a jogger in fast forward.
How legs change with speed comes from Clark et al. 2020, Biology Open 9(10) bio053546 (154 runs, 3.1 to 10 m/s).

X: one looping stride, frames x 49, in the moves.bin layout. Only these unit vectors are touched (x right, y forward, z up):
   19 upper arm, 22 forearm, 25 upper arm, 28 forearm, 31 thigh, 34 shin, 37 thigh, 40 shin, 43 and 46 feet.
   X[:,0] (hip height) is NOT solved here: run your own hips()/footlow() on the result.
"""
import numpy as np
THIGH,SHIN=.405,.435          # metres, a 5'9" man
MID=-.03                      # the middle of the step is a little behind his hips: lands about .4 m ahead, leaves about .56 m behind
def law(v):
    """steps a second, thigh forward and back (radians), metres covered while a foot is down"""
    return .31*v+1.58,.102*v+.273,.020*v+.367,.97
def _rot(v,a):
    c,s=np.cos(a),np.sin(a);o=v.copy();o[:,1]=c*v[:,1]-s*v[:,2];o[:,2]=s*v[:,1]+c*v[:,2];return o
_ang=lambda v:np.unwrap(np.arctan2(v[:,1],-v[:,2]))
_foot=lambda X,k:np.stack([THIGH*X[:,k+1]+SHIN*X[:,k+4],THIGH*X[:,k+2]+SHIN*X[:,k+5]],1)   # ankle from hip: forward, up
def _at(X,p):
    n=len(X);p=np.mod(p,n);i=p.astype(int)%n;f=(p-np.floor(p))[:,None];return X[i]*(1-f)+X[(i+1)%n]*f
def _norm(X):
    for k in(19,22,25,28,31,34,37,40,43,46):X[:,k:k+3]/=np.linalg.norm(X[:,k:k+3],axis=1,keepdims=True)
    return X
def real_run(X,v,fps=60):
    """-> (stride at speed v, fps, metres in one full stride)"""
    sr,fl,ex,lc=law(v);F=480;X=_norm(_at(X,np.arange(F)*len(X)/F));Y=X.copy();T=2/sr
    for k,ft in((31,43),(37,46)):                                    # 1. open the thighs to what that speed needs, knees kept as recorded
        a=_ang(X[:,k:k+3]);lo,hi=a.min(),a.max();d=(a-lo)/(hi-lo)*(fl+ex)-ex-a
        for q,w in((k,1),(k+3,1),(ft,.8)):Y[:,q:q+3]=_rot(X[:,q:q+3],d*w)
        g=(fl+ex)/(hi-lo)
    for k in(19,25):                                                 # 2. arms drive with the legs, less than one for one
        a=_ang(X[:,k:k+3]);d=(a-a.mean())*(g-1)*.6
        for q in(k,k+3):Y[:,q:q+3]=_rot(X[:,q:q+3],d)
    # 3. gentle new timing: the leg swings back quicker than it recovers, with no sudden change of pace
    vx=np.zeros(F)
    for k in(31,37):
        y=_foot(Y,k);b=np.maximum(0,y[:,0]-np.roll(y[:,0],-1))*(1/(1+np.exp((y[:,1]-y[:,1].min()-.10)/.02)));vx+=b
    dt=.35*T/F+vx/v*.65;K=np.hanning(F//5|1);K/=K.sum();q=len(K)//2;dt=np.convolve(np.concatenate([dt[-q:],dt,dt[:q]]),K,'valid');dt*=T/dt.sum()
    M=max(8,int(round(T*fps)));t=np.concatenate([[0],np.cumsum(dt)]);Y=_norm(_at(Y,np.interp(np.arange(M)*T/M,t,np.arange(F+1))))
    # 4. while a foot is down it goes back at exactly v; the knee takes up the difference
    tm=np.arange(M)*T/M;tc=lc/v
    for k,ft in((31,43),(37,46)):
        p=_foot(Y,k);y=p[:,0];low=p[:,1].min();c=[]
        for j in range(M):
            a,b=y[j],y[(j+1)%M]
            if a>=MID>b and p[j,1]<low+.16:c.append((p[j,1],tm[j]+(a-MID)/(a-b)*T/M))
        t0=min(c)[1];u=(tm-t0+T/2)%T-T/2                         # seconds from the middle of the step
        over=np.maximum(0,np.abs(u)-tc/2);w=np.where(over<.055,.5+.5*np.cos(np.pi*np.minimum(1,over/.055)),0)
        x=y+(MID-v*np.clip(u,-tc/2-.02,tc/2+.02)-y)*w;z=p[:,1].copy()
        A,B=THIGH*np.hypot(Y[:,k+1],Y[:,k+2]),SHIN*np.hypot(Y[:,k+4],Y[:,k+5]);r=np.hypot(x,z);m=.997*(A+B);z=np.where(r>m,-np.sqrt(np.maximum(1e-6,m*m-np.minimum(np.abs(x),.95*m)**2)),z);r=np.minimum(np.hypot(x,z),m)
        th=np.arctan2(x,-z)+np.arccos(np.clip((A*A+r*r-B*B)/(2*A*r),-1,1));kx,kz=A*np.sin(th),-A*np.cos(th)
        o=np.arctan2(Y[:,k+4],-Y[:,k+5])
        Y[:,k+1],Y[:,k+2]=kx/THIGH,kz/THIGH;Y[:,k+4],Y[:,k+5]=(x-kx)/SHIN,(z-kz)/SHIN
        Y[:,ft:ft+3]=_rot(Y[:,ft:ft+3],((np.arctan2(Y[:,k+4],-Y[:,k+5])-o+np.pi)%(2*np.pi)-np.pi)*.5)
    q=[c for k in(31,34,37,40,43,46) for c in range(k,k+3)];Z=Y[:,q];Y[:,q]=(np.roll(Z,1,0)+2*Z+np.roll(Z,-1,0))/4
    return _norm(Y),M/T,v*T
