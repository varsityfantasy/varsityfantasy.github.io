#!/usr/bin/env python3
"""Adds VB_DATA.sched (each school's real 2026 football schedule from games.js) to vb-data.js.
Run after make_vbdata.py (it calls this) or on its own: python3 tools/gridiron/vb_sched.py
sched[school] = [[week, 'YYYY-MM-DD', opponent, home 1/0, playoff 1/0], ...] sorted by date; opponent uses the Bowl's school name when it has one."""
import json,os,re
D=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.join(D,'..','..')
ALIAS={'Army and Navy Academy':'Army-Navy','Central Union':'Central','Christian High':'Christian','Mount Carmel':'Mt. Carmel','San Diego High':'San Diego',
       'Southwest San Diego':'Southwest SD','Southwest (El Centro)':'Southwest EC',"O'Farrell":"O'Farrell Charter"}
def align(d):
    """VB_DATA.lg[school] = [conference, league, division 1-6] from the real 2026 CIF San Diego Section alignment (data/sections/san-diego.json).
    Conference = the part before ' - ' (North County, Metro, City, Coastal, Grossmont, Frontier, Southeastern); a league with no hyphen is its own conference.
    Only the Bowl's schools are kept, so small leagues are folded into a sibling league of the same conference (never below 3 teams), and
    conferences too small to play a league schedule become Independents. Division 5AA = 6."""
    S=json.load(open(os.path.join(ROOT,'data','sections','san-diego.json')))['schools'];V=set(d['schools']);info={}
    for x in S:
        if x['name'] in V:info[x['name']]=(x.get('league') or '',x.get('division') or '')
    for n in V:info.setdefault(n,('',''))
    def dv(t):
        m=re.match(r'Division (\d)(AA)?',t or '');return 3 if not m else (6 if m.group(2) else int(m.group(1)))
    conf={}
    for n,(lg,dn) in info.items():
        c,l=(lg.split(' - ',1)+[lg])[:2] if ' - ' in lg else (lg,lg)
        conf.setdefault(c or 'Independent',{}).setdefault(l or 'Independent',[]).append((n,dv(dn)))
    out={}
    for c,L in sorted(conf.items()):
        while len(L)>1 and min(len(v) for v in L.values())<3:
            small=min(L,key=lambda k:len(L[k]));mem=L.pop(small)
            tgt=min(L,key=lambda k:len(L[k]));L[tgt]=L[tgt]+mem
        tot=sum(len(v) for v in L.values())
        for l,mem in L.items():
            for n,dd in mem:out[n]=['Independent','Independent',dd] if tot<3 else [c,l,dd]
    d['lg']=out;return out
def main():
    p=os.path.join(D,'vb-data.js');s=open(p).read();d=json.loads(s[s.index('{'):s.rindex('}')+1])
    g=open(os.path.join(ROOT,'games.js')).read();G=json.loads(g[g.index('{'):g.rindex('}')+1])['games']
    V=set(d['schools']);nm=lambda n:ALIAS.get(n,n);S={}
    for x in sorted(G,key=lambda x:x['d']):
        h,a=nm(x['h']),nm(x['a'])
        for me,op,hm in ((h,a,1),(a,h,0)):
            if me in V:S.setdefault(me,[]).append([x['w'],x['d'],op,hm,1 if x.get('k')=='P' else 0])
    d['sched']=S;align(d);open(p,'w').write('window.VB_DATA='+json.dumps(d,separators=(',',':'))+';\n')
    print('sched for',len(S),'of',len(V),'schools')
if __name__=='__main__':main()
