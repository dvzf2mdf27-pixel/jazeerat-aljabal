// boot: device tier, loading screen with progress, one start tap that unlocks every sound with a soft fade-in,
// sound that pauses when the game is hidden and returns when it comes back, and recovery if the GPU drops the scene.
(function(){
var ua=navigator.userAgent||'';
var MOB=/iPhone|iPad|iPod|Android|Mobile/i.test(ua)||(navigator.maxTouchPoints>1&&/Macintosh/.test(ua))||matchMedia('(pointer:coarse)').matches;
window.__MOB=MOB;window.__TEX=MOB?'tex/m/':'tex/';
window.__resetIntro=1; // the opening scene plays on every launch (progress is kept)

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
var css='#boot{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:radial-gradient(ellipse at 50% 35%,#2f4a3a,#0e1712 75%);color:#f3efe4;font:600 16px system-ui,-apple-system,sans-serif;direction:rtl;text-align:center;transition:opacity .9s}'+
'#boot h1{margin:0;font-size:30px;letter-spacing:0;text-shadow:0 2px 12px rgba(0,0,0,.5)}#boot .bar{width:min(70vw,340px);height:10px;border-radius:6px;background:rgba(255,255,255,.15);overflow:hidden}'+
'#boot .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#e8b04a,#f6d27a);transition:width .3s}#boot .pc{font-variant-numeric:tabular-nums;opacity:.85;font-size:14px}'+
'#boot button{display:none;border:0;border-radius:30px;padding:16px 54px;font:700 20px system-ui,-apple-system,sans-serif;background:#e8b04a;color:#1d1405;box-shadow:0 6px 24px rgba(0,0,0,.4);cursor:pointer;touch-action:manipulation}'+
'#boot small{opacity:.6;font-weight:400;font-size:12px;max-width:80vw}#load{display:none!important}'+
'#skipI{position:fixed;z-index:40;left:14px;bottom:18px;display:none;border:0;border-radius:20px;padding:10px 18px;font:600 14px system-ui,-apple-system,sans-serif;background:rgba(20,24,28,.6);color:#fff;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}'+
'#glx{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(10,14,12,.9);color:#fff;font:600 17px system-ui,-apple-system,sans-serif;text-align:center;padding:20px}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
var B,bar,pc,go;
function mk(){if(B)return;B=document.createElement('div');B.id='boot';
  B.innerHTML='<h1>جزيرة الجبل الشاهق</h1><div class="bar"><i></i></div><div class="pc">جاري التحميل… 0٪</div><button type="button">ابدأ</button><small>'+(MOB?'للأفضل: أدر الجوال بالعرض واستخدم سماعة':'للأفضل: استخدم سماعة')+'</small>';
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
