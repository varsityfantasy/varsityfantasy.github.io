"""python3 diff2.py <base> <base2> <after>: like diff.py but noise-aware. base and base2 are two runs of the SAME build;
a screen counts as changed only if `after` differs from both baselines by more than anti-aliasing noise
(more than NOISE_PX pixels whose channel difference exceeds NOISE_LV). Prints every changed screen with its box."""
import sys,os,json
from PIL import Image,ImageChops
NOISE_LV,NOISE_PX=24,40
def cmp(x,y):
    if not os.path.exists(y):return 'missing'
    A=Image.open(x).convert('RGB');B=Image.open(y).convert('RGB')
    if A.size!=B.size:return 'size %s %s'%(A.size,B.size)
    d=ImageChops.difference(A,B).convert('L').point(lambda v:255 if v>NOISE_LV else 0)
    n=d.histogram()[255]
    return None if n<=NOISE_PX else 'diff %d px box %s'%(n,d.getbbox())
a,a2,b=sys.argv[1:4];bad=[];flaky=0;names=sorted(f for f in os.listdir(a) if f.endswith('.png'))
for f in names:
    r1=cmp(f'{a}/{f}',f'{b}/{f}')
    if r1 is None:continue
    r2=cmp(f'{a2}/{f}',f'{b}/{f}')
    if r2 is None:flaky+=1;continue
    bad.append((f,r1,r2))
la=json.load(open(f'{a}/log.json'));lb=json.load(open(f'{b}/log.json'))
print('compared',len(names),'matched a baseline only within noise or the other run:',flaky,'CHANGED',len(bad))
for x in bad:print(' ',x)
print('new errors',json.dumps({k:v for k,v in lb.items() if v and v!=la.get(k)})[:800])
