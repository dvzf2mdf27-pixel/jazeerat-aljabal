// boot: device tier, loading screen with progress, one start tap that unlocks every sound with a soft fade-in,
// sound that pauses when the game is hidden and returns when it comes back, and recovery if the GPU drops the scene.
(function(){
var ua=navigator.userAgent||'';
var MOB=/iPhone|iPad|iPod|Android|Mobile/i.test(ua)||(navigator.maxTouchPoints>1&&/Macintosh/.test(ua))||matchMedia('(pointer:coarse)').matches;
window.__MOB=MOB;window.__TEX=MOB?'tex/m/':'tex/';
window.__resetIntro=0; // the opening scene plays only the first time the game is played on this device

// ---- sound: every AudioContext the game makes goes through one master gain we control ----
var AC0=window.AudioContext||window.webkitAudioContext,CTX=window.__ACX=[],unlocked=false,FADE=2.2;
try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(e){}
if(AC0){
  var realDest=Object.getOwnPropertyDescriptor((window.BaseAudioContext||AC0).prototype,'destination');
  var Wrapped=function(o){var c=o?new AC0(o):new AC0();var g=c.createGain();g.gain.value=0;g.connect(realDest?realDest.get.call(c):c.destination);
    try{Object.defineProperty(c,'destination',{get:function(){return g;}});}catch(e){}
    c.__mg=g;CTX.push(c);if(unlocked&&!document.hidden)fadeIn(c,.4);return c;};
  Wrapped.prototype=AC0.prototype;
  window.AudioContext=Wrapped;window.webkitAudioContext=Wrapped;
}
function fadeIn(c,sec){try{if(c.state!=='running')c.resume();var t=c.currentTime,p=c.__mg.gain;p.cancelScheduledValues(t);p.setValueAtTime(Math.max(p.value,0.0001),t);p.linearRampToValueAtTime(window.__MUTED?0:1,t+(sec||FADE));}catch(e){}}
window.__MUTED=(function(){try{return localStorage.getItem('island.mute')==='1';}catch(e){return false;}})();
window.__setMute=function(m){window.__MUTED=!!m;try{localStorage.setItem('island.mute',m?'1':'0');}catch(e){}CTX.forEach(function(c){fadeIn(c,.3);});};
function fadeOut(c){try{var t=c.currentTime,p=c.__mg.gain;p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(0,t+.15);}catch(e){}}
function wake(){if(!unlocked||document.hidden)return;CTX.forEach(function(c){if(c.state!=='running'||(c.__mg.gain.value<.01&&!window.__MUTED))fadeIn(c,1.2);});}
function sleep(){CTX.forEach(function(c){fadeOut(c);setTimeout(function(){try{if(document.hidden)c.suspend();}catch(e){}},200);});}
document.addEventListener('visibilitychange',function(){document.hidden?sleep():wake();});
addEventListener('pagehide',sleep);addEventListener('pageshow',wake);addEventListener('focus',wake);
['pointerdown','touchend','keydown'].forEach(function(ev){addEventListener(ev,wake,{passive:true,capture:true});});
window.__audioUnlock=function(){unlocked=true;
  // touch every sound system inside this tap so the browser lets them play
  try{var e=new PointerEvent('pointerdown',{bubbles:true});dispatchEvent(e);}catch(_){}
  try{dispatchEvent(new KeyboardEvent('keydown',{key:'Shift'}));}catch(_){}
  CTX.forEach(function(c){fadeIn(c,FADE);});};

// ---- loading screen ----
var BGIMG='data:image/webp;base64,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';
var css='#boot{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:linear-gradient(rgba(8,14,10,.25),rgba(8,14,10,.65)),url('+BGIMG+') center/cover no-repeat,#1b2a22;color:#f3efe4;font:600 16px system-ui,-apple-system,sans-serif;direction:rtl;text-align:center;transition:opacity .9s}'+
'#boot h1{margin:0;font-size:30px;letter-spacing:0;text-shadow:0 2px 12px rgba(0,0,0,.5)}#boot .bar{width:min(70vw,340px);height:10px;border-radius:6px;background:rgba(255,255,255,.15);overflow:hidden}'+
'#boot .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#e8b04a,#f6d27a);transition:width .3s}#boot .pc{font-variant-numeric:tabular-nums;opacity:.85;font-size:14px}'+
'#boot button{display:none;border:0;border-radius:30px;padding:16px 54px;font:700 20px system-ui,-apple-system,sans-serif;background:#e8b04a;color:#1d1405;box-shadow:0 6px 24px rgba(0,0,0,.4);cursor:pointer;touch-action:manipulation}'+
'#boot .cr{position:absolute;left:0;right:0;bottom:8px;padding:0 12px;direction:ltr;font:400 10px/1.5 system-ui,-apple-system,sans-serif;opacity:.6;text-shadow:0 1px 2px #000}#boot small{opacity:.6;font-weight:400;font-size:12px;max-width:80vw}#load{display:none!important}'+
'#skipI{position:fixed;z-index:40;left:14px;bottom:18px;display:none;border:0;border-radius:20px;padding:10px 18px;font:600 14px system-ui,-apple-system,sans-serif;background:rgba(20,24,28,.6);color:#fff;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}'+
'#glx{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(10,14,12,.9);color:#fff;font:600 17px system-ui,-apple-system,sans-serif;text-align:center;padding:20px}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
var B,bar,pc,go;
function mk(){if(B)return;B=document.createElement('div');B.id='boot';
  B.innerHTML='<h1>جزيرة الجبل الشاهق</h1><div class="bar"><i></i></div><div class="pc">جاري التحميل… 0٪</div><button type="button">ابدأ</button><small>'+(MOB?'للأفضل: أدر الجوال بالعرض واستخدم سماعة':'للأفضل: استخدم سماعة')+'</small>'+'<div class="cr">Trees: "Low-Poly And Realistic Trees For Tropical Areas" by Chenuka Wijesundara · Macaw: "Scarlet Macaw in Flight" by Pigcraft · Forest floor: "Forest Floor Scan" by romullus (CC-BY-SA-4.0), "Forest Floor" by stuff scanner · Survivor by alveszzf93 · Fern: ffish.asia / floraZia (CC0) — Sketchfab, CC-BY-4.0 unless noted, modified</div>';
  document.body.appendChild(B);bar=B.querySelector('i');pc=B.querySelector('.pc');go=B.querySelector('button');
  go.addEventListener('click',start);}
var EXP=46,done=0,ready=false,shown=0;
function pct(){var n=0;try{n=performance.getEntriesByType('resource').length;}catch(e){}var p=Math.min(95,Math.round(n/EXP*95));if(ready)p=100;if(p<shown)p=shown;shown=p;
  if(bar){bar.style.width=p+'%';pc.textContent=ready?'الجزيرة جاهزة':(p<95?'جاري التحميل… ':'جاري بناء الجزيرة… ')+p+'٪';}}
var iv=setInterval(function(){mk();pct();var l=document.getElementById('load');
  if(!ready&&document.readyState!=='loading'&&!l&&window.__g){ready=true;pct();go.style.display='block';}
  if(l&&/خطأ|لا يدعم/.test(l.textContent)){pc.textContent=l.textContent;}},200);
document.addEventListener('DOMContentLoaded',mk);
function start(){window.__audioUnlock();clearInterval(iv);
  try{var g=window.__g;if(g&&g.restart)g.restart();}catch(e){}
  B.style.opacity=0;setTimeout(function(){B.remove();},900);skipLoop();
  try{if(MOB&&screen.orientation&&screen.orientation.lock)screen.orientation.lock('landscape').catch(function(){});}catch(e){}}
// skip button during the opening scene
var sk;function skipLoop(){sk=document.createElement('button');sk.id='skipI';sk.type='button';sk.textContent='تخطي المقدمة';document.body.appendChild(sk);
  sk.addEventListener('click',function(){try{window.__g.skip();}catch(e){}sk.remove();});
  var t=setInterval(function(){var s=window.__g&&window.__g.state&&window.__g.state();if(s==='lie'||s==='pull')sk.style.display='block';else{sk.remove();clearInterval(t);}},250);}

// ---- if the phone drops the 3D scene (memory pressure), offer a reload; progress is saved ----
document.addEventListener('DOMContentLoaded',function(){var c=document.getElementById('c');if(!c)return;
  c.addEventListener('webglcontextlost',function(e){e.preventDefault();var d=document.getElementById('glx');
    if(!d){d=document.createElement('div');d.id='glx';d.innerHTML='الجهاز أوقف عرض المشهد مؤقتاً.<br>المس الشاشة لإعادة التشغيل — تقدّمك محفوظ.';document.body.appendChild(d);d.addEventListener('click',function(){location.reload();});}
    d.style.display='flex';},false);
  c.addEventListener('webglcontextrestored',function(){location.reload();},false);});
})();
