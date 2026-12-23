/* Varsity Bowl ads (App Store build only). Does nothing on the website or inside Varsity Fantasy.
   Interstitial after a finished game: never after the first game of a session, at most one every 3 minutes.
   Non-personalised, teen-rated ads. Test ids until you put your real ones in bowl-app/ADS.md steps. */
(function(){
  /* inside the Varsity Fantasy app the game opens with ?embed=1: no ads there. This line used to be missing: the test ad and Apple's tracking question loaded in the wrong app */
  if(/[?&]embed=1/.test(location.search))return;
  var T=window;try{if(window.top&&window.top!==window&&window.top.Capacitor)T=window.top}catch(_){}var C=T.Capacitor;if(!C||!C.isNativePlatform||!C.isNativePlatform())return;
  var AM=C.Plugins&&C.Plugins.AdMob;if(!AM)return;
  var CFG={test:true,ios:'ca-app-pub-3940256099942544/4411468910'};/* swap for your real iOS interstitial id and set test:false */
  var games=0,last=0,ready=false,busy=false;
  function prep(){AM.prepareInterstitial({adId:CFG.ios,isTesting:CFG.test,npa:true}).then(function(){ready=true}).catch(function(){ready=false})}
  AM.initialize({initializeForTesting:CFG.test,maxAdContentRating:'T',tagForUnderAgeOfConsent:true}).then(function(){
    var p=AM.requestTrackingAuthorization?AM.requestTrackingAuthorization().catch(function(){}):Promise.resolve();
    return p}).then(prep).catch(function(){});
  window.VBADS={end:function(){
    games++;if(games<2||!ready||busy||Date.now()-last<180000)return;
    busy=true;setTimeout(function(){AM.showInterstitial().then(function(){last=Date.now()}).catch(function(){}).then(function(){busy=false;ready=false;prep()})},1800)}};
})();
