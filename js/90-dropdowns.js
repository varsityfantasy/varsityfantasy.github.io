
/* Themed dropdowns. The real <select> stays in place for forms, keyboard and screen readers;
   a pointer press (or Enter/Space/Alt+Down) opens a styled option panel instead of the browser's plain list. */
(()=>{
  let dd=null,sel=null,items=[],act=-1;
  const close=()=>{if(dd){dd.remove();dd=null}if(sel)sel.classList.remove('dd-open');sel=null};
  const pick=i=>{const it=items[i];if(!it||it.o.disabled)return;const s=sel;close();
    if(s&&s.value!==it.o.value){s.value=it.o.value;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))}
    if(s&&s.isConnected)s.focus({preventScroll:true})};
  const paint=()=>{items.forEach((it,i)=>it.li.classList.toggle('act',i===act));const a=items[act];if(a&&!a.li.hidden)a.li.scrollIntoView({block:'nearest'})};
  const vis=()=>items.map((it,i)=>it.li.hidden?-1:i).filter(i=>i>=0);
  const place=()=>{if(!dd||!sel)return;const r=sel.getBoundingClientRect(),vw=innerWidth,vh=innerHeight;
    const w=Math.min(Math.max(r.width,220),vw-16),below=vh-r.bottom-12,above=r.top-12,up=below<220&&above>below;
    dd.style.width=w+'px';dd.style.left=Math.max(8,Math.min(r.left,vw-w-8))+'px';
    dd.style.maxHeight=Math.max(160,Math.min(360,up?above:below))+'px';
    if(up){dd.style.top='';dd.style.bottom=(vh-r.top+6)+'px'}else{dd.style.bottom='';dd.style.top=(r.bottom+6)+'px'}};
  const open=s=>{close();if(s.disabled)return;sel=s;s.classList.add('dd-open');
    dd=document.createElement('div');dd.className='dd';dd.setAttribute('role','presentation');
    const opts=[...s.options],q=opts.length>10?document.createElement('input'):null;
    if(q){q.type='search';q.placeholder='Search';q.setAttribute('aria-label','Search options');dd.appendChild(q)}
    const ul=document.createElement('ul');ul.setAttribute('role','listbox');dd.appendChild(ul);
    const none=document.createElement('div');none.className='dd-none';none.textContent='No matches';none.hidden=true;dd.appendChild(none);
    items=opts.map((o,i)=>{const li=document.createElement('li');li.setAttribute('role','option');li.textContent=o.textContent;
      li.setAttribute('aria-selected',String(i===s.selectedIndex));if(o.disabled)li.setAttribute('aria-disabled','true');
      li.addEventListener('mousedown',e=>e.preventDefault());li.addEventListener('click',()=>pick(i));
      li.addEventListener('mousemove',()=>{if(act!==i){act=i;items.forEach((it,k)=>it.li.classList.toggle('act',k===i))}});ul.appendChild(li);return{o,li}});
    act=Math.max(0,s.selectedIndex);document.body.appendChild(dd);place();paint();
    if(q){q.addEventListener('input',()=>{const v=q.value.trim().toLowerCase();items.forEach(it=>it.li.hidden=!!v&&!it.o.textContent.toLowerCase().includes(v));
        const vv=vis();none.hidden=vv.length>0;act=vv.length?vv[0]:-1;paint()});
      q.addEventListener('keydown',key);if(matchMedia('(pointer:fine)').matches)q.focus()}};
  const key=e=>{if(!dd)return;const vv=vis(),p=vv.indexOf(act);
    if(e.key==='ArrowDown'){e.preventDefault();act=vv[Math.min(vv.length-1,p+1)]??act;paint()}
    else if(e.key==='ArrowUp'){e.preventDefault();act=vv[Math.max(0,p-1)]??act;paint()}
    else if(e.key==='Enter'){e.preventDefault();pick(act)}
    else if(e.key==='Escape'||e.key==='Tab'){if(e.key==='Escape')e.preventDefault();const s=sel;close();if(s&&e.key==='Escape')s.focus()}};
  /* The native <select> never gets a pointer press at all (CSS turns its pointer events off), so the system picker cannot open
     on top of the themed one. Presses land on whatever is behind it; we find the select under the finger and open the themed panel. */
  const hit=(x,y,t)=>[...document.querySelectorAll('select')].find(s=>{if(s.multiple||s.size>1||!s.offsetParent)return false;const r=s.getBoundingClientRect();
    return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom&&(t===s||t.contains(s)||(t.closest&&t.closest('label')&&t.closest('label').contains(s)))});
  let was=null;
  document.addEventListener('pointerdown',e=>{const h=hit(e.clientX,e.clientY,e.target);was=h&&sel===h?h:null;if(dd&&!dd.contains(e.target)&&!h)close()},true);
  document.addEventListener('click',e=>{if(dd&&dd.contains(e.target))return;const h=hit(e.clientX,e.clientY,e.target);if(!h||h.disabled)return;
    e.preventDefault();e.stopPropagation();if(was===h){close();was=null;return}h.focus({preventScroll:true});open(h)},true);
  document.addEventListener('keydown',e=>{const s=e.target;
    if(dd&&(s===sel||dd.contains(s))){key(e);return}
    if(s&&s.tagName==='SELECT'&&!s.multiple&&(e.key==='Enter'||e.key===' '||(e.altKey&&e.key==='ArrowDown'))){e.preventDefault();open(s)}},true);
  addEventListener('resize',()=>{if(dd)place()});addEventListener('scroll',e=>{if(dd&&!dd.contains(e.target))place()},true);   /* v412: on phones the keyboard hiding resizes the window, which used to close the list before the tap landed */
  new MutationObserver(()=>{if(sel&&!sel.isConnected)close()}).observe(document.body,{childList:true,subtree:true});
})();
