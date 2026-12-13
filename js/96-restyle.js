
/* ---------- restyle preview (Dec 13): motion that answers the player ----------
   The app redraws #main with innerHTML, so motion can't live on the old nodes. After each redraw this file compares
   what is on screen with what was there before (same tab, same spot) and animates only what changed:
   scores roll like a scoreboard, a player whose points went up flashes with a +N chip, the projected bar glides,
   segmented controls slide their thumb from the old option to the new one, and the tab bar highlight slides.
   Nothing animates on first load. Everything is skipped under prefers-reduced-motion. */
(()=>{
  const RM=matchMedia('(prefers-reduced-motion: reduce)');
  /* one spring system (SPEC.md 6): a real damped spring turned into a CSS linear() easing */
  const LIN=CSS.supports('animation-timing-function','linear(0, 1)');
  function spring(k,c){let x=0,v=0,t=0;const dt=1/240,p=[0];
    while(t<4){const a=-k*(x-1)-c*v;v+=a*dt;x+=v*dt;t+=dt;p.push(x);if(Math.abs(x-1)<6e-4&&Math.abs(v)<6e-3)break}
    const n=48,o=[];for(let i=0;i<=n;i++)o.push(+p[Math.round(i/n*(p.length-1))].toFixed(4));o[n]=1;
    return {ease:LIN?`linear(${o.join(',')})`:'cubic-bezier(.2,.9,.25,1.12)',dur:Math.round(t*1000)}}
  const SP={snappy:spring(420,32),bouncy:spring(260,17),gentle:spring(170,24),soft:spring(120,20)};
  document.documentElement.style.setProperty('--spr',SP.bouncy.ease);
  document.documentElement.style.setProperty('--spr-d',SP.bouncy.dur+'ms');
  window.RS_SP=SP;
  /* headline blur-in: split by word, then letter, 28 ms apart */
  function blurIn(el){const txt=el.textContent;if(!txt.trim())return;
    if(el.dataset.rsSplit!==txt){el.innerHTML=txt.split(/(\s+)/).map(w=>/^\s+$/.test(w)?w:'<span class="w">'+[...w].map(c=>'<span>'+c.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</span>').join('')+'</span>').join('');el.dataset.rsSplit=txt}
    el.querySelectorAll('.w>span').forEach((s,i)=>s.animate([{opacity:0,filter:'blur(14px)',transform:'translateY(.18em) skewX(-8deg)'},{opacity:1,filter:'blur(0)',transform:'none'}],{duration:700,easing:'cubic-bezier(.16,1,.3,1)',fill:'both',delay:i*28}))}
  const main=document.getElementById('main');if(!main)return;
  const last=new Map(),segPos=new Map();
  let view=location.hash,fresh=true;
  const num=t=>{const m=String(t).replace(/,/g,'').match(/-?\d+(\.\d+)?/);return m?parseFloat(m[0]):NaN};
  const valOf=el=>el.dataset.rsv!=null?el.dataset.rsv:el.textContent.trim();

  /* rolling digits: each digit column slides from its old digit to its new one, right-most first */
  function roll(el,from,to){
    const ch=[...to],old=[...from].reverse();
    el.classList.add('rs-has');el.dataset.rsv=to;el.setAttribute('aria-label',to);
    el.innerHTML=`<span class="rs-odo" aria-hidden="true">${ch.map(c=>/\d/.test(c)?'<span class="c"><span>'+'0123456789'.split('').map(d=>'<i>'+d+'</i>').join('')+'</span></span>':'<span>'+c+'</span>').join('')}</span>`;
    const cols=[...el.querySelectorAll('.c>span')],n=cols.length;
    let k=0;const rev=ch.slice().reverse();let oi=0;const starts=[];
    for(const c of rev){if(/\d/.test(c)){let od=old[oi];starts.push(/\d/.test(od||'')?+od:0)}oi++}
    starts.reverse();
    cols.forEach((s,i)=>{s.style.transition='none';s.style.transform=`translateY(${-starts[i]}em)`});
    void el.offsetWidth;
    ch.filter(c=>/\d/.test(c)).forEach((d,i)=>{const s=cols[i];s.style.transition=`transform ${SP.gentle.dur+300}ms ${SP.gentle.ease}`;s.style.transitionDelay=(n-1-i)*70+'ms';s.style.transform=`translateY(${-d}em)`});
  }
  const bump=el=>{el.classList.remove('rs-bump');void el.offsetWidth;el.classList.add('rs-bump')};

  const ROLL='.fz-tm .fz-n, .sx-n, .me5-st b';
  const BUMP='.t2-tm>b, .fz-pj';
  function sweep(){
    const v=location.hash||'#';
    if(v!==view){view=v;fresh=true;enter()}
    const anim=!fresh&&!RM.matches;
    /* scores */
    main.querySelectorAll(ROLL).forEach((el,i)=>{const k=v+'|r|'+i,t=valOf(el),o=last.get(k);
      if(anim&&o!=null&&o!==t&&!isNaN(num(o))&&!isNaN(num(t)))roll(el,o,t);last.set(k,t)});
    main.querySelectorAll(BUMP).forEach((el,i)=>{const row=el.closest('.fz-row,.t2-gm'),id=row&&(row.dataset.id||row.textContent.slice(0,24));
      const k=v+'|b|'+(id||i),t=num(el.firstChild?el.firstChild.textContent:el.textContent),o=last.get(k);
      if(anim&&o!=null&&!isNaN(t)&&t!==o){bump(el);
        if(t>o&&el.classList.contains('fz-pj')&&row){row.classList.remove('rs-flash');void row.offsetWidth;row.classList.add('rs-flash');
          const c=document.createElement('span');c.className='rs-chip';c.textContent='+'+(Math.round((t-o)*10)/10).toFixed(1);row.appendChild(c);setTimeout(()=>c.remove(),1300)}}
      if(!isNaN(t))last.set(k,t)});
    /* projected bar glides from where it was */
    main.querySelectorAll('.fz-pb i').forEach((el,i)=>{const k=v+'|pb|'+i,t=el.style.width,o=last.get(k);
      if(anim&&o&&o!==t)el.animate([{width:o},{width:t}],{duration:SP.soft.dur,easing:SP.soft.ease});last.set(k,t)});
    /* live games get a breathing dot */
    main.querySelectorAll('.t2-mt b.up').forEach(b=>{if(/^(Q[1-4]|OT|Half|Live|\d+(st|nd|rd|th))/i.test(b.textContent.trim()))b.classList.add('rs-live')});
    segs(anim);
    fresh=false;
  }

  /* segmented controls: one thumb that slides from the last selected option */
  const SEG='.t2-tabs,.t2-pos,.t2-wks,.pksc,.lk-seg,.wks';
  const isOn=b=>b.getAttribute('aria-pressed')==='true'||b.getAttribute('aria-selected')==='true'||b.classList.contains('on');
  function segs(anim){
    document.querySelectorAll(SEG).forEach((box,i)=>{
      const on=[...box.children].find(b=>b.tagName==='BUTTON'&&isOn(b));if(!on)return;
      box.classList.add('rs-seg');
      let th=box.querySelector(':scope>.rs-th');if(!th){th=document.createElement('i');th.className='rs-th';th.setAttribute('aria-hidden','true');box.prepend(th)}
      const p={x:on.offsetLeft,y:on.offsetTop,w:on.offsetWidth,h:on.offsetHeight},k=location.hash+'|s|'+(box.className.split(' ')[0])+'|'+i,o=segPos.get(k);
      const set=q=>{th.style.width=q.w+'px';th.style.height=q.h+'px';th.style.transform=`translate(${q.x}px,${q.y}px)`};
      if(anim&&o&&(o.x!==p.x||o.w!==p.w)){th.style.transition='none';set(o);void th.offsetWidth;th.style.transition='';set(p)}
      else{th.style.transition='none';set(p);void th.offsetWidth;th.style.transition=''}
      segPos.set(k,p);
    });
  }

  /* tab change: headline sharpens in, cards rise in */
  function enter(){
    if(RM.matches)return;
    const t=document.querySelector('.mast-ttl');if(t)requestAnimationFrame(()=>blurIn(t));
    main.classList.remove('rs-rise');void main.offsetWidth;main.classList.add('rs-rise');
    clearTimeout(enter.h);enter.h=setTimeout(()=>main.classList.remove('rs-rise'),700);
    tabbar();
  }

  /* bottom tab bar: a highlight that slides to the current tab */
  function tabbar(){
    const nav=document.querySelector('nav.tabs');if(!nav)return;
    const cur=nav.querySelector('a[aria-current="page"]');
    let tp=nav.querySelector(':scope>.rs-tp');
    if(!tp){tp=document.createElement('span');tp.className='rs-tp';tp.setAttribute('aria-hidden','true');nav.prepend(tp);nav.classList.add('rs-tb');tp.style.transition='none'}
    if(!cur||cur.classList.contains('tab-play')||getComputedStyle(nav).position!=='fixed'){tp.style.opacity=0;return}
    tp.style.opacity=1;tp.style.width=(cur.offsetWidth-8)+'px';tp.style.left='4px';tp.style.transform=`translateX(${cur.offsetLeft}px)`;
    requestAnimationFrame(()=>{tp.style.transition=''});
  }

  let q=0;const later=()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;try{sweep()}catch(_){}})};
  new MutationObserver(later).observe(main,{childList:true,subtree:true,characterData:true});
  const nav=document.querySelector('nav.tabs');
  if(nav)new MutationObserver(()=>requestAnimationFrame(tabbar)).observe(nav,{attributes:true,subtree:true,attributeFilter:['aria-current','class']});
  addEventListener('resize',()=>{segs(false);tabbar()});
  later();setTimeout(tabbar,400);
  window.rsSkeleton=(el,n=4)=>{if(el)el.innerHTML='<span class="rs-sk"></span>'.repeat(n)};   /* utility for loading states */
})();
