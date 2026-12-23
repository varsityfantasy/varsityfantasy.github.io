
/* School and team pickers are search boxes: type a few letters and matching schools pop up. No long dropdown lists. */
(()=>{
  const SEL='#nm-school,#me-school,#g-school,#school,#grade,#scope1,select[data-act="gschool"],select[data-act="scope"]';
  let pop=null,cur=null,list=[],act=0;
  const isDef=o=>!o||o.value===''||o.value==='ALL';
  const closePop=()=>{if(pop){pop.remove();pop=null}cur=null;list=[]};
  const place=()=>{if(!pop||!cur)return;const r=cur.inp.getBoundingClientRect(),vw=innerWidth,vh=innerHeight,w=Math.min(Math.max(r.width,240),vw-16),below=vh-r.bottom-12,above=r.top-12,up=below<200&&above>below;
    pop.style.width=w+'px';pop.style.left=Math.max(8,Math.min(r.left,vw-w-8))+'px';pop.style.maxHeight=Math.max(140,Math.min(320,up?above:below))+'px';
    if(up){pop.style.top='';pop.style.bottom=(vh-r.top+6)+'px'}else{pop.style.bottom='';pop.style.top=(r.bottom+6)+'px'}};
  const paint=()=>[...pop.querySelectorAll('li')].forEach((li,i)=>{li.classList.toggle('act',i===act);if(i===act)li.scrollIntoView({block:'nearest'})});
  const pick=o=>{const c=cur;closePop();if(!c)return;const s=c.s;c.picked=true;c.inp.value=isDef(o)?'':o.textContent;
    let i=[...s.options].indexOf(o);if(i<0)i=[...s.options].findIndex(x=>x.value===o.value&&x.dataset.sec===o.dataset.sec);if(i>=0&&s.selectedIndex!==i){s.selectedIndex=i;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))}};
  const show=c=>{const cur0=c.s.options[c.s.selectedIndex],sameAsPicked=!!cur0&&c.inp.value.trim().toLowerCase()===cur0.textContent.trim().toLowerCase();
    const q=sameAsPicked?'':c.inp.value.trim().toLowerCase();
    if(c.inp.disabled){closePop();return}
    cur=c;list=[...c.s.options].filter(o=>!o.disabled&&(!q||o.textContent.toLowerCase().includes(q))).slice(0,q?40:200);
    if(!pop){pop=document.createElement('div');pop.className='dd sdd';document.body.appendChild(pop)}
    pop.innerHTML='';const ul=document.createElement('ul');ul.setAttribute('role','listbox');pop.appendChild(ul);
    if(!list.length){const n=document.createElement('div');n.className='dd-none';n.textContent='No schools match';pop.appendChild(n)}
    list.forEach((o,i)=>{const li=document.createElement('li');li.setAttribute('role','option');li.textContent=o.textContent;
      li.addEventListener('mousedown',e=>e.preventDefault());li.addEventListener('click',()=>pick(o));
      li.addEventListener('mousemove',()=>{act=i;[...ul.children].forEach((x,k)=>x.classList.toggle('act',k===i))});ul.appendChild(li)});
    act=Math.max(0,list.indexOf(c.s.options[c.s.selectedIndex]));place();if(list.length)paint()};
  function enhance(s){
    if(s.dataset.sx)return;s.dataset.sx='1';
    const o=s.options[s.selectedIndex],inp=document.createElement('input');
    inp.type='search';inp.className='sch-in';inp.autocomplete='off';inp.spellcheck=false;inp.setAttribute('aria-label','Search schools');
    inp.value=isDef(o)?'':(o?o.textContent:'');inp.placeholder=isDef(o)&&o?(/^all /i.test(o.textContent)?'Search '+o.textContent.toLowerCase():o.textContent):'Search schools';   /* short enough not to cut off on phones */
    s.style.display='none';s.after(inp);const c={s,inp,picked:false};
    inp.disabled=!!s.disabled;
    s.addEventListener('refill',()=>{if(pop&&cur===c)show(c);else if(document.activeElement!==inp){const o1=s.options[s.selectedIndex];inp.value=isDef(o1)?'':o1.textContent}});
    inp.addEventListener('input',()=>show(c));
    /* tapping or clicking a filter opens the full list straight away; typing narrows it */
    inp.addEventListener('focus',()=>{inp.select();show(c)});
    inp.addEventListener('click',()=>{if(!pop||cur!==c)show(c)});
    inp.addEventListener('keydown',e=>{if(!pop||cur!==c)return;
      if(e.key==='ArrowDown'){e.preventDefault();act=Math.min(list.length-1,act+1);paint()}
      else if(e.key==='ArrowUp'){e.preventDefault();act=Math.max(0,act-1);paint()}
      else if(e.key==='Enter'){e.preventDefault();if(list[act])pick(list[act])}
      else if(e.key==='Escape'){e.preventDefault();closePop()}});
    inp.addEventListener('blur',()=>setTimeout(()=>{if(cur===c)closePop();if(c.picked||!c.s.isConnected)return;
      const o2=c.s.options[c.s.selectedIndex],t=inp.value.trim().toLowerCase();
      if(!t){const d=[...c.s.options].find(isDef);if(d&&c.s.value!==d.value){c.s.value=d.value;c.s.dispatchEvent(new Event('input',{bubbles:true}));c.s.dispatchEvent(new Event('change',{bubbles:true}))}else inp.value=''}
      else inp.value=isDef(o2)?'':o2.textContent},160));
  }
  const scan=()=>document.querySelectorAll(SEL).forEach(enhance);
  new MutationObserver(()=>{scan();if(cur&&!cur.inp.isConnected)closePop()}).observe(document.body,{childList:true,subtree:true});
  scan();
  addEventListener('resize',()=>{if(pop)place()});addEventListener('scroll',e=>{if(pop&&!pop.contains(e.target))place()},true);
})();
