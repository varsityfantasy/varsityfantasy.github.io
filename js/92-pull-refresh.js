
/* pull down to refresh: turned OFF (owner, Nov 6 2026: scrolling up should never refresh). Kept here in case it comes back. */
(()=>{return;
  const el=document.createElement('div');el.id='ptr';el.setAttribute('aria-hidden','true');el.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';document.body.appendChild(el);
  const T=110,blocked=t=>t&&t.closest&&t.closest('#gate,#drawer,#notif,#intro,.dd,.setm,.pk-bg,.cfm,input,select,textarea,.gm-wks,.gm-divs,.dr-tabs,.dr-pos,.tools .chips');
  let y0=null,dy=0,busy=false;
  const reset=()=>{y0=null;dy=0;el.style.transition='transform .2s,opacity .2s';el.style.opacity='0';el.style.transform='translateY(-70px)';el.classList.remove('ready')};
  document.addEventListener('touchstart',e=>{if(busy||e.touches.length!==1||window.scrollY>0||blocked(e.target)){y0=null;return}y0=e.touches[0].clientY;dy=0;el.style.transition='none'},{passive:true});
  document.addEventListener('touchmove',e=>{if(y0==null||busy)return;
    if(window.scrollY>0){reset();return}
    dy=e.touches[0].clientY-y0;if(dy<=0){reset();return}
    if(e.cancelable)e.preventDefault();
    const m=Math.min(dy*.5,80);el.style.opacity=String(Math.min(1,dy/60));el.style.transform='translateY('+(m-70+20)+'px)';el.classList.toggle('ready',dy>=T)},{passive:false});
  const end=()=>{if(y0==null)return;if(dy>=T&&!busy){busy=true;el.classList.add('spin');el.style.transition='transform .2s';el.style.transform='translateY(20px)';el.style.opacity='1';setTimeout(()=>location.reload(),250)}else reset()};
  document.addEventListener('touchend',end,{passive:true});document.addEventListener('touchcancel',reset,{passive:true});
})();

document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('.sport-opt');if(!a||a.classList.contains('on'))return;e.preventDefault();sportCut(a.getAttribute('href'),(a.getAttribute('title')||'').toUpperCase(),{from:a.getBoundingClientRect()})});
/* gear button: a small settings menu that reuses the app's own actions */
(()=>{
  const g0=document.getElementById('gear'),g2=document.getElementById('gear2');let m=null,g=g0;
  const close=()=>{if(m){m.remove();m=null;g.setAttribute('aria-expanded','false')}};
  if(g2)g2.addEventListener('click',e=>{e.stopPropagation();if(m){close();return}g=g2;openMenu()});
  g0.addEventListener('click',e=>{e.stopPropagation();if(m){close();return}g=g0;openMenu()});
  function openMenu(){
    const joined=typeof myProfile==='function'&&!!myProfile();
    m=document.createElement('div');m.className='setm';m.setAttribute('role','menu');
    m.innerHTML='<h4>Settings</h4>'+
      '<a role="menuitem" href="#account">Account information</a>'+
      '<button role="menuitem" data-act="consent">'+(joined?'Edit profile':ME.mode==='guest'?'Log in or create account':'Pick a name')+'</button>'+
      '<button role="menuitem" data-act="ntSettings">Notification settings</button>'+
      '<button role="menuitem" data-act="tutOpen">How Varsity works</button>'+
      (ME.admin?'<a role="menuitem" href="#admin">Admin systems</a><a role="menuitem" href="#controls">Admin controls</a>':'<button role="menuitem" id="sm-admin">Admin log in</button>')+
      '<hr><div class="setv" aria-hidden="true">Version '+APP_BUILD+'</div>'+
      '<a role="menuitem" href="#privacy">Privacy &amp; terms</a>'+
      '<button role="menuitem" data-act="adReport">Report an ad</button>'+
      (safeOn()?'<button role="menuitem" data-blocklist>Blocked users</button>':'')+
      (typeof remMine==='function'&&remMine()?'<button role="menuitem" data-act="remOpen">Remove my player profile</button>':'')+
      (joined||ME.mode==='live'?'<hr><button role="menuitem" class="dz" data-act="delProfile">Delete my account</button>':'')+
      (ME.mode==='live'?'<hr><button role="menuitem" id="sm-out">Log out'+(ME.email?' <small style="opacity:.6;margin-left:auto">'+esc(ME.email)+'</small>':'')+'</button>':'');
    document.body.appendChild(m);g.setAttribute('aria-expanded','true');
    const r=g.getBoundingClientRect();m.style.top=(r.bottom+8)+'px';m.style.right=Math.max(8,innerWidth-r.right)+'px';
    m.addEventListener('click',e=>{if(e.target.closest('[data-blocklist]'))safeBlockedList();if(e.target.closest('#sm-out'))signOut();if(e.target.closest('#sm-admin')){AUTH.mode='admin';AUTH.step=1;AUTH.pin='';AUTH.err='';AUTH.msg='';openAuth()}setTimeout(close,0)});
    const f=m.querySelector('a,button');if(f)f.focus();}
  document.addEventListener('click',e=>{if(m&&!m.contains(e.target)&&e.target!==g)close()});
  document.addEventListener('keydown',e=>{if(m&&e.key==='Escape'){close();g.focus()}});
  addEventListener('resize',close);addEventListener('hashchange',close);
})();
