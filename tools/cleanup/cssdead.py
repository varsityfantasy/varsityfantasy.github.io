"""Find dead CSS in index.html.
  A) declarations redefined later by the exact same selector (same or unconditional context, same/greater !important)
  B) whole rules whose selector names a class/id that appears nowhere in the app's HTML/JS (or tools that inject markup)
Writes plan to cssplan.json; with --apply writes the changed css/ files back (v993 split)."""
import re,sys,json,os
import os;ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/';import sys as _s;_s.path.insert(0,ROOT+'tools');import appsrc;src=appsrc.read_app(ROOT)   # v993: the split css/ + js/ files, inlined
# --- scan <style> blocks
blocks=[(m.start(1),m.end(1)) for m in re.finditer(r'<style[^>]*>(.*?)</style>',src,re.S)]
def skip_ws_comments(s,i,end):
    while i<end:
        if s.startswith('/*',i):
            j=s.find('*/',i+2);i=end if j<0 else j+2
        elif s[i].isspace():i+=1
        else:break
    return i
def find_block_end(s,i,end):
    """i at '{'; return index after matching '}' honoring strings/comments/parens"""
    d=0;q=None;par=0
    while i<end:
        c=s[i]
        if q:
            if c=='\\':i+=2;continue
            if c==q:q=None
        elif s.startswith('/*',i):i=s.find('*/',i+2)+2;continue
        elif c in '"\'':q=c
        elif c=='(':par+=1
        elif c==')':par-=1
        elif c=='{' and par==0:d+=1
        elif c=='}' and par==0:
            d-=1
            if d==0:return i+1
        i+=1
    raise Exception('unbalanced')
kfs=[]
rules=[]   # dict(ctx, sel, sel_start, body_start, body_end, decls=[...])
def parse_decls(s,a,b):
    out=[];i=a
    while i<b:
        i=skip_ws_comments(s,i,b)
        if i>=b:break
        st=i;q=None;par=0
        while i<b:
            c=s[i]
            if q:
                if c=='\\':i+=2;continue
                if c==q:q=None
            elif s.startswith('/*',i):i=s.find('*/',i+2)+2;continue
            elif c in '"\'':q=c
            elif c=='(':par+=1
            elif c==')':par-=1
            elif c==';' and par==0:break
            i+=1
        en=i;txt=s[st:en]
        if ':' in txt:
            prop,val=txt.split(':',1);prop=prop.strip().lower()
            imp=bool(re.search(r'!\s*important\s*$',val.strip()))
            out.append(dict(prop=prop,val=val.strip(),imp=imp,start=st,end=min(i+1,b)))
        i+=1
    return out
def walk(s,a,b,ctx):
    i=a
    while i<b:
        i=skip_ws_comments(s,i,b)
        if i>=b:break
        j=s.find('{',i)
        if j<0 or j>=b:break
        head=s[i:j].strip()
        if head.startswith('@') and ';' in head.split('{')[0][:head.find('{') if '{' in head else len(head)] and s.find(';',i)<j:
            i=s.find(';',i)+1;continue   # @import/@charset
        e=find_block_end(s,j,b)
        if head.startswith('@media') or head.startswith('@supports') or head.startswith('@container') or head.startswith('@layer'):
            walk(s,j+1,e-1,ctx+(re.sub(r'\s+',' ',head),))
        elif re.match(r'@(-webkit-)?keyframes\s',head):
            kfs.append((head.split()[1],i,e))
        elif head.startswith('@'):
            pass   # font-face, page: leave alone
        else:
            rules.append(dict(ctx=ctx,sel=re.sub(r'\s+',' ',head),sel_start=i,body_start=j+1,body_end=e-1,end=e,decls=parse_decls(s,j+1,e-1)))
        i=e
for a,b in blocks:walk(src,a,b,())
# --- protected ranges: literal strings make_basketball.py and preview tools look for
prot=[]
for f in ['tools/make_basketball.py','tools/preview/make_previews.py','tools/preview/build_preview.py','tools/preview/make_newuser_preview.py']:
    t=open(ROOT+f).read()
    for m in re.finditer(r"""(?:rep|between|line_replace|replace|count)\(\s*s?\s*,?\s*(['"])((?:\\.|(?!\1).){6,})\1""",t):
        lit=m.group(2)
        try:lit=bytes(lit,'utf-8').decode('unicode_escape').encode('latin-1').decode('utf-8')
        except Exception:pass
        k=0
        while True:
            k=src.find(lit,k)
            if k<0:break
            prot.append((k,k+len(lit)));k+=1
def protected(a,b):return any(a<pe and b>ps for ps,pe in prot)
RISKY=re.compile(r'dvh|svh|lvh|env\(|clamp\(|\bmin\(|\bmax\(|color-mix|-webkit-|-moz-|oklch|lch\(|@supports|fit-content|dynamic',re.I)
# v986: browser-specific support (the app also runs in iOS Safari / WKWebView): never let these be the winning declaration
RISKY2=re.compile(r'text-wrap|aspect-ratio|inset|accent-color|overscroll|scrollbar|backdrop|mask|appearance|hyphens|user-select|\d(lh|cq\w+|rlh)\b|round\(|light-dark|anchor|field-sizing|contain|content-visibility|translate|scale|rotate|font-variant|text-decoration-thickness|text-underline-offset|scroll-|zoom',re.I)
BADSEL=re.compile(r':has\(|:focus-visible|:where\(|:is\(|::?-webkit|::?-moz|:modal|:popover|:user-|:nth-child\([^)]* of ',re.I)
INVALID=set()
if os.environ.get('CSSINVALID'):INVALID={tuple(x) for x in json.load(open(os.environ['CSSINVALID']))['bd']}
_R=RISKY
class _Risk:
    @staticmethod
    def search(v):return _R.search(v) or RISKY2.search(v)
def winner_ok(d2,r2):
    v=re.sub(r'\s*!\s*important\s*$','',d2['val'])
    return not _Risk.search(v) and not RISKY2.search(d2['prop']) and (d2['prop'],v) not in INVALID and not BADSEL.search(r2['sel'])
# A) overridden declarations
dead=set()
for ri,r in enumerate(rules):
    for d in r['decls']:
        for r2 in rules[ri+1:]:
            if r2['sel']!=r['sel']:continue
            if not(r2['ctx']==() or r2['ctx']==r['ctx']):continue
            hit=[d2 for d2 in r2['decls'] if d2['prop']==d['prop'] and (d2['imp'] or not d['imp']) and winner_ok(d2,r2) and not protected(r2['sel_start'],r2['end'])]
            if hit:dead.add((ri,d['start']));break
# C) (v986) declarations beaten everywhere by a later/!important rule whose selector matches a SUPERSET of the elements
#    (S2's compounds are a subsequence of S1's, each a subset of the simple selectors; descendant combinators only in S2).
TOK=re.compile(r'::?[\w-]+(?:\((?:[^()]|\([^()]*\))*\))?|\[[^\]]*\]|[.#][\w-]+|\*|[A-Za-z][\w-]*')
def split_top(sel,chars):
    out=[];d=0;cur=''
    for c in sel:
        if c in '([':d+=1
        elif c in ')]':d-=1
        if d==0 and c in chars:out.append(cur);cur='';continue
        cur+=c
    out.append(cur);return out
import functools
@functools.lru_cache(None)
def compounds(part,allow_child):
    p=re.sub(r'\s*>\s*',' > ',part.strip())
    if re.search(r'[+~]',re.sub(r'\([^)]*\)|\[[^\]]*\]','',p)):return None
    cs=[]
    for c in split_top(p,' '):
        if not c or c=='>':
            if c=='>' and not allow_child:return None
            continue
        toks=TOK.findall(c)
        if ''.join(toks)!=c:return None
        cs.append(frozenset(toks))
    return tuple(cs)
def pe(c):return {t for t in c if t.startswith('::') or t in (':before',':after',':first-line',':first-letter',':placeholder')}
@functools.lru_cache(None)
def superset(s2,s1):
    """every element matched by selector part s1 is matched by s2"""
    a=compounds(s2,False);b=compounds(s1,True)
    if not a or not b:return False
    if any(pe(c) for c in a[:-1]) or any(pe(c) for c in b[:-1]):return False
    if pe(a[-1])!=pe(b[-1]) or not a[-1]<=b[-1]:return False
    j=len(b)-2
    for c in reversed(a[:-1]):
        while j>=0 and not c<=b[j]:j-=1
        if j<0:return False
        j-=1
    return True
crossdead=set()
byprop={}
for rj,r2 in enumerate(rules):
    if protected(r2['sel_start'],r2['end']):continue
    parts2=tuple(x.strip() for x in split_top(r2['sel'],','))
    for d2 in r2['decls']:
        if d2['imp'] and winner_ok(d2,r2):byprop.setdefault(d2['prop'],[]).append((rj,r2['ctx'],parts2))
for ri,r in enumerate(rules):
    parts1=[x.strip() for x in split_top(r['sel'],',')]
    for d in r['decls']:
        if d['imp'] or (ri,d['start']) in dead or d['prop'] not in byprop:continue
        ok=True
        for p1 in parts1:
            if not any(rj!=ri and (c2==() or c2==r['ctx']) and any(superset(p2,p1) for p2 in parts2) for rj,c2,parts2 in byprop[d['prop']]):ok=False;break
        if ok:crossdead.add((ri,d['start']))
dead|=crossdead
print('cross-selector overridden decls',len(crossdead))
# within one rule: duplicate property later in the same rule
for ri,r in enumerate(rules):
    ds=r['decls']
    for k,d in enumerate(ds):
        if any(d2['prop']==d['prop'] and (d2['imp'] or not d['imp']) and winner_ok(d2,r) and not RISKY.search(d['val']) for d2 in ds[k+1:]):
            dead.add((ri,d['start']))
# B) unused selectors
others=src
import glob
for f in ['tools/make_basketball.py','tools/preview/make_newuser_preview.py','tools/preview/make_previews.py','tools/preview/build_preview.py']+sorted(glob.glob(ROOT+'*.js'))+sorted(glob.glob(ROOT+'native/*.html')):
    if f.endswith('stats.js') or f.endswith('ovr.js'):continue   # pure data
    others+=open(f if f.startswith('/') else ROOT+f).read()
# text outside style blocks only
nost=re.sub(r'<style[^>]*>.*?</style>','',src,flags=re.S)+others[len(src):]
def token_used(t):
    if re.search(r'ads|goog|sb-|supabase|capacitor|ios|android|pwa|standalone',t,re.I):return True   # injected by ads/vendors/native shells
    if re.search(r'(?<![\w-])'+re.escape(t)+r'(?![\w-])',nost):return True
    # dynamic class built from a prefix: rar-${r}, 'pos '+x, "x-"+y
    for k in range(1,len(t)):
        p=t[:k]
        if re.search(r'(?<![\w-])'+re.escape(p)+r"""(\$\{|'\s*\+|"\s*\+|`\s*\+)""",nost):return True
    return False
deadrules=set();deadparts={}
for ri,r in enumerate(rules):
    parts=[x.strip() for x in re.split(r',(?![^(]*\))',r['sel'])]
    def part_dead(p):
        toks=re.findall(r'[.#]([A-Za-z_][\w-]*)',re.sub(r':not\([^)]*\)|:is\([^)]*\)|:where\([^)]*\)|\[[^\]]*\]','',p))
        return any(not token_used(t) for t in toks)
    if parts and all(part_dead(p) for p in parts):deadrules.add(ri)
    elif len(parts)>1 and not re.search(r'-moz-|-ms-|::-webkit-|:-webkit-',r['sel']) and any(part_dead(p) for p in parts):
        deadparts[ri]=[p for p in parts if not part_dead(p)]
# --- plan edits
edits=[]
for ri,r in enumerate(rules):
    if protected(r['sel_start'],r['end']):
        continue
    if ri in deadrules:edits.append((r['sel_start'],r['end'],'rule',r['sel'][:60]));continue
    if ri in deadparts:edits.append((r['sel_start'],r['body_start']-1,'sel:'+','.join(deadparts[ri]),r['sel'][:60]))
    keep=[d for d in r['decls'] if (ri,d['start']) not in dead]
    if len(keep)<len(r['decls']):
        if not keep:edits.append((r['sel_start'],r['end'],'empty',r['sel'][:60]))
        else:
            for d in r['decls']:
                if (ri,d['start']) in dead:edits.append((d['start'],d['end'],'decl',r['sel'][:40]+' '+d['prop']))
for name,a,b in kfs:
    if protected(a,b):continue
    rest=src[:a]+src[b:]
    if not re.search(r'(?<![\w-])'+re.escape(name)+r'(?![\w-])',rest+open(ROOT+'tools/make_basketball.py').read()):edits.append((a,b,'keyframes',name))
emp=[(a,b) for a,b,k,_ in edits if k in('empty','rule')]
edits=[e for e in edits if not(e[2].startswith('sel:') and any(a<=e[0] and e[1]<=b for a,b in emp))]
edits.sort()
saved=sum(b-a-(len(k)-4 if k.startswith('sel:') else 0) for a,b,k,_ in edits)
from collections import Counter
print('rules',len(rules),'dead decls',len(dead),'dead rules',len(deadrules),'edits',len(edits),'saves %d KB'%(saved//1024),Counter(e[2][:4] for e in edits))
json.dump(edits,open(os.environ.get('CSSPLAN','/tmp/cssplan.json'),'w'))
if '--apply' in sys.argv:
    out=src
    for a,b,k,_ in sorted(edits,reverse=True):out=out[:a]+(k[4:] if k.startswith('sel:') else '')+out[b:]
    appsrc.write_back(ROOT,out);print('applied',len(src)//1024,'->',len(out)//1024,'KB')
if '--why' in sys.argv:
    import random;random.seed(1)
    for ri,st in random.sample(sorted(crossdead),12):
        r=rules[ri];d=[x for x in r['decls'] if x['start']==st][0]
        p1=[x.strip() for x in split_top(r['sel'],',')]
        w=[(rules[rj]['sel'][:70]) for rj,c2,parts2 in byprop[d['prop']] if any(superset(p2,q) for q in p1 for p2 in parts2)][:2]
        print(r['sel'][:60],r['ctx'],'|',d['prop'],d['val'][:30],'<=',w)
if '--export' in sys.argv:
    json.dump({'sels':sorted({r['sel'] for r in rules}),'decls':sorted({(d['prop'],re.sub(r'\s*!\s*important\s*$','',d['val'])) for r in rules for d in r['decls']})},open(sys.argv[sys.argv.index('--export')+1],'w'))
