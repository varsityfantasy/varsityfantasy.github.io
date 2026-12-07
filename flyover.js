/* State fly-through: a short pre-rendered clip plays when a state is tapped on the US map, then the section map shows.
   Footage: Google Earth Studio (its attribution is burned into the clip, required by Google's terms), graded navy/gold by tools/flyover/.
   FLY.has(st) says if a clip exists; FLY.prime(st) runs inside the tap (unlocks video + sound on iOS); FLY.play(st) shows it.
   Tap skips. If the clip can't start within 700 ms (slow network, missing file) nothing is shown and the app just goes on. */
(function(){
  var CLIPS={CA:'flyover/ca.mp4'};
  var C=window.Capacitor,BASE=C&&C.isNativePlatform&&C.isNativePlatform()&&location.protocol!=='https:'?'https://varsityfantasy.com/':'';/* the iOS app bundles code only: fetch the clip from the site */
  var v=null,ov=null,st0=null;
  function rm(){if(!ov)return;var o=ov;ov=null;o.style.opacity='0';setTimeout(function(){o.remove()},260);if(v){try{v.pause()}catch(_){}}}
  function mk(st){
    v=document.createElement('video');v.src=BASE+CLIPS[st];v.preload='auto';v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');
    v.muted=!!(window.sndOn&&!window.sndOn());v.disablePictureInPicture=true;
    v.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#050C1A';
    st0=st;return v}
  function prime(st){try{if(!CLIPS[st])return;if(!v||st0!==st)mk(st);var p=v.play();if(p&&p.then)p.then(function(){if(!ov){v.pause();v.currentTime=0}}).catch(function(){v.muted=true})}catch(_){}}
  function play(st){
    if(!CLIPS[st])return;if(!v||st0!==st)mk(st);
    ov=document.createElement('div');ov.id='flyov';
    ov.style.cssText='position:fixed;inset:0;z-index:99999;background:#050C1A;opacity:0;transition:opacity .22s;touch-action:none';
    ov.appendChild(v);document.body.appendChild(ov);
    var shown=false,o=ov;
    ov.addEventListener('pointerdown',function(e){e.preventDefault();rm()});
    v.onended=rm;v.onerror=rm;
    v.onplaying=function(){if(o!==ov)return;shown=true;o.style.opacity='1'};
    try{v.currentTime=0}catch(_){}
    var p=v.play();if(p&&p.catch)p.catch(function(){v.muted=true;v.play().catch(rm)});
    setTimeout(function(){if(!shown&&o===ov)rm()},700);
    setTimeout(function(){if(o===ov)rm()},6000);
  }
  try{var c=navigator.connection;if(!(c&&c.saveData))setTimeout(function(){if(!v)mk('CA')},1200)}catch(_){}/* warm the clip while the US map is open */
  window.FLY={has:function(st){return !!CLIPS[st]&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!!document.createElement('video').canPlayType('video/mp4')},
    prime:prime,play:play,skip:rm};
})();
