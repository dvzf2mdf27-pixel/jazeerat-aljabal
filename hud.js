// HUD: portrait with health and stamina, fixed joystick, fist / run / jump buttons, settings, round minimap frame,
// the mission card that slides away after 15 s of play, fall damage, death and respawn at the cabin.
(function(){
var touch=matchMedia('(pointer:coarse)').matches||window.__MOB;
window.__JOYFIX=true;
var css=`
.card,#perf,#hint,#rfver,#mode{display:none!important}
#hudTop{position:fixed;left:10px;top:10px;z-index:9;display:flex;align-items:center;gap:8px;direction:ltr;pointer-events:none;transition:opacity 1.2s}
#hudPor{position:relative;width:58px;height:58px;border-radius:50%;border:3px solid #c9a46a;box-shadow:0 3px 12px #0008;background:#2a2018 url(portrait.webp) center/cover}
#hudBars{display:flex;flex-direction:column;gap:6px}
.hb{display:flex;align-items:center;gap:5px}.hb svg{width:20px;height:20px;filter:drop-shadow(0 1px 2px #000a)}
.hbT{width:min(30vw,190px);height:13px;border-radius:7px;background:rgba(10,10,10,.55);border:1.5px solid rgba(255,255,255,.35);overflow:hidden;box-shadow:0 2px 6px #0006}
.hbT i{display:block;height:100%;width:100%;transition:width .25s}
#hpF{background:linear-gradient(#ff6a5a,#d11f1f 60%,#a50f0f)}#stF{background:linear-gradient(#6fc8ff,#1f8fe0 60%,#1065b0)}
#hpF.low{animation:hpl .7s infinite alternate}@keyframes hpl{to{filter:brightness(1.6)}}
#bagBtn{top:78px!important;left:12px!important;width:54px!important;height:54px!important;border-radius:16px!important}
#hand{top:84px!important;left:74px!important}
#misBtn{position:fixed;left:12px;top:140px;width:54px;height:44px;border-radius:14px;border:2px solid #c99a5c;background:radial-gradient(circle at 35% 30%,#5a3c22,#2c1b0e);z-index:3;display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;box-shadow:0 4px 14px #0007;transition:opacity 1.2s}
#misBtn svg{width:28px;height:28px}
#gMis{left:74px!important;top:120px!important;max-width:min(44vw,320px)!important;padding:0!important;border-radius:16px!important;overflow:hidden;
  background:linear-gradient(135deg,rgba(52,36,18,.86),rgba(28,20,10,.82))!important;border:1.5px solid #d9ae6a!important;box-shadow:0 8px 24px #0009,inset 0 1px 0 #ffffff1f;
  transition:transform .6s cubic-bezier(.3,1.3,.5,1),opacity .5s!important;transform-origin:left top}
#gMis.hid{transform:translateX(-30px) scale(.92);opacity:0!important;pointer-events:none}
#gMis .mh{display:flex;align-items:center;gap:8px;padding:7px 12px 6px;background:linear-gradient(90deg,#c8923e,#e9bd6c);color:#2a1806}
#gMis .mh b{color:#2a1806!important;font:800 14px system-ui,-apple-system,sans-serif}
#gMis .mn{width:22px;height:22px;border-radius:50%;background:#2a1806;color:#f6d58e;display:flex;align-items:center;justify-content:center;font:800 13px system-ui}
#gMis .mb{padding:8px 10px 9px;display:flex;flex-wrap:wrap;gap:5px;font:600 12.5px system-ui,-apple-system,sans-serif;color:#f3e7c8}
#gMis .mc{padding:3px 8px;border-radius:10px;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.14)}
#gMis .mc i{font-style:normal;color:#f0c56a;font-variant-numeric:tabular-nums}
#gMis .mc.ok{background:rgba(120,190,90,.25);border-color:#8fd06a}#gMis .mc.ok i{color:#b8f08e}
#gMis .mt{width:100%;line-height:1.5}
#gMap{display:block!important;top:10px!important;right:10px!important;width:min(150px,30vh)!important;height:min(150px,30vh)!important;border:4px solid #c9a46a!important;
  box-shadow:0 4px 18px #0009,inset 0 0 0 2px #00000055!important;background:#1d4f6b!important}
#gMapD{display:block!important;top:calc(min(150px,30vh) + 20px)!important;right:10px!important;width:min(150px,30vh)!important}
#mapN{position:fixed;top:4px;right:calc(10px + min(150px,30vh)/2 - 12px);width:24px;height:24px;border-radius:50%;background:#2a1a0c;border:2px solid #c9a46a;color:#f6d58e;font:800 12px system-ui;display:flex;align-items:center;justify-content:center;z-index:9;pointer-events:none;transition:opacity 1.2s}
#gear{position:fixed;top:12px;right:calc(22px + min(150px,30vh));width:42px;height:42px;border-radius:50%;border:2px solid rgba(255,255,255,.5);background:rgba(20,24,28,.55);z-index:9;display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);transition:opacity 1.2s}
#gear svg{width:24px;height:24px}
#gearM{position:fixed;top:60px;right:calc(22px + min(150px,30vh));z-index:22;display:none;flex-direction:column;gap:6px;padding:10px;border-radius:14px;background:rgba(20,24,28,.85);border:1px solid #ffffff33;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
#gearM button{border:0;border-radius:10px;padding:10px 16px;font:600 14px system-ui,-apple-system,sans-serif;background:rgba(255,255,255,.12);color:#fff;text-align:right;cursor:pointer;min-width:150px}
#joy{width:110px!important;height:110px!important;margin:-55px 0 0 -55px!important;left:max(86px,12vw)!important;top:calc(100% - max(82px,14vh))!important;display:none;border:3px solid rgba(255,255,255,.55)!important;background:rgba(255,255,255,.10) url("data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150"><g fill="rgba(255,255,255,.8)"><path d="M75 10 l9 12 h-18z"/><path d="M75 140 l9 -12 h-18z"/><path d="M10 75 l12 9 v-18z"/><path d="M140 75 l-12 9 v-18z"/></g><circle cx="75" cy="75" r="55" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="2"/></svg>')}") center/100% no-repeat!important;box-shadow:0 4px 18px #0006}
#knob{width:44px!important;height:44px!important;margin:-22px 0 0 -22px!important;background:radial-gradient(circle at 40% 35%,#fff,#d8dde2 60%,#aab2ba)!important;box-shadow:0 3px 10px #0008}
#gAtk{right:24px!important;bottom:max(84px,15vh)!important;width:86px!important;height:86px!important;border:3px solid rgba(140,225,255,.85)!important;background:radial-gradient(circle,rgba(30,40,48,.6),rgba(10,16,22,.75))!important;
  box-shadow:0 0 0 4px rgba(90,200,255,.25),0 0 22px rgba(90,200,255,.55),0 6px 16px #0008!important}
#runBtn{position:fixed;right:118px;bottom:18px;width:64px;height:64px;border-radius:50%;border:3px solid rgba(255,255,255,.6);background:radial-gradient(circle,rgba(30,40,48,.55),rgba(10,16,22,.7));z-index:8;display:none;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;box-shadow:0 6px 16px #0008;transition:opacity 1.2s}
#runBtn svg{width:36px;height:36px}#runBtn.on{border-color:#8fe0ff;box-shadow:0 0 0 4px rgba(90,200,255,.3),0 0 18px rgba(90,200,255,.6)}
html body #jump{right:122px!important;bottom:calc(max(84px,15vh) + 8px)!important;min-width:58px!important;min-height:58px!important;width:58px;height:58px;padding:0!important;border-radius:50%!important;border:3px solid rgba(255,255,255,.6)!important;background:radial-gradient(circle,rgba(30,40,48,.55),rgba(10,16,22,.7))!important;color:#fff!important;font:700 13px system-ui!important}
#gAct{right:196px!important;bottom:22px!important}
#hint1{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:9;padding:5px 14px;border-radius:14px;background:rgba(20,16,10,.62);border:1px solid #d9ae6a88;color:#f6e3b4;font:700 13px system-ui,-apple-system,sans-serif;white-space:nowrap;pointer-events:none;display:none;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
body.gIntro #hint1{display:none!important}
#hurt{position:fixed;inset:0;pointer-events:none;z-index:25;opacity:0;transition:opacity .5s;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(190,0,0,.65))}
#dead{position:fixed;inset:0;z-index:35;display:none;align-items:center;justify-content:center;flex-direction:column;gap:10px;background:rgba(40,0,0,.0);transition:background 1.2s;color:#fff;font:800 28px system-ui,-apple-system,sans-serif;text-shadow:0 2px 10px #000}
#dead small{font:600 15px system-ui;opacity:.85}
body.gIntro #hudTop,body.gIntro #misBtn,body.gIntro #runBtn,body.gIntro #gear,body.gIntro #mapN,body.gIntro #joy{opacity:0!important;pointer-events:none!important}
@media (max-height:430px){#hudPor{width:50px;height:50px}.hbT{height:11px}#bagBtn{top:72px!important;width:46px!important;height:46px!important}#misBtn{top:126px;width:46px;height:38px}#gMis{top:72px!important;left:66px!important;max-width:min(40vw,280px)!important}#gMis .mb{font-size:11.5px;padding:6px 8px}#gMis .mh{padding:5px 10px}#hand{top:74px!important;left:66px!important}#gAtk{width:76px!important;height:76px!important}}
`;
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
var ICO={heart:'<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z" fill="#ff3b3b" stroke="#fff" stroke-width="1.5"/></svg>',
  bolt:'<svg viewBox="0 0 24 24"><path d="M13 2 4 14h6l-1 8 9-12h-6z" fill="#2fa8ff" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  run:'<svg viewBox="0 0 48 48" fill="#fff"><circle cx="30" cy="8" r="4.5"/><path d="M27 14l-9 3-4 8 3.5 1.6 3-6 4-1.2-4 9.6 7 6-2.5 9.5 4 1 3.4-11.6-5.3-5.2 2.6-6.6 2.4 4.3 7.3 2.4 1.1-3.6-5.6-1.9-3.4-6.6c-.8-1.6-2.3-2.4-4.1-1.8z"/><path d="M19 30l-3 6-8 .3.2 3.9 10.5-.5 3.7-6.5z"/></svg>',
  gear:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>',
  scroll:'<svg viewBox="0 0 32 32"><path d="M8 6h16a3 3 0 0 1 0 6h-2v14a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-1h12" fill="#e9d6a8" stroke="#2a1a0c" stroke-width="2" stroke-linejoin="round"/><path d="M10 12h8M10 16h8M10 20h6" stroke="#7a5230" stroke-width="2"/><circle cx="24" cy="9" r="1.6" fill="#2a1a0c"/></svg>'};
function el(h){var d=document.createElement('div');d.innerHTML=h;return d.firstChild;}
var top=el('<div id="hudTop"><div id="hudPor"></div><div id="hudBars"><div class="hb">'+ICO.heart+'<div class="hbT"><i id="hpF"></i></div></div><div class="hb">'+ICO.bolt+'<div class="hbT"><i id="stF"></i></div></div></div></div>');
var run=el('<button id="runBtn" type="button" aria-label="جري">'+ICO.run+'</button>');
var gear=el('<button id="gear" type="button" aria-label="الإعدادات">'+ICO.gear+'</button>');
var gm=el('<div id="gearM"><button type="button" id="gmCam"></button><button type="button" id="gmSnd"></button></div>');
var mb=el('<button id="misBtn" type="button" aria-label="المهمة">'+ICO.scroll+'</button>');
var mn=el('<div id="mapN">ش</div>');var hint1=el('<div id="hint1">الموارد في كل مكان بالغابة — ابحث حولك</div>');var hurt=el('<div id="hurt"></div>');var dead=el('<div id="dead"><span>سقطت سقطة قاتلة</span><small>تعود عند الكوخ…</small></div>');
function mount(){[top,run,gear,gm,mb,mn,hint1,hurt,dead].forEach(function(n){document.body.appendChild(n);});}
if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount);

// ---- health and stamina ----
var HP=100,STA=100,lastHit=-99,tired=false,isDead=false,now=function(){return performance.now()/1000;};
function bars(){var h=document.getElementById('hpF'),s=document.getElementById('stF');if(!h)return;h.style.width=Math.max(0,HP)+'%';h.classList.toggle('low',HP<30);s.style.width=Math.max(0,STA)+'%';s.style.opacity=tired?.5:1;}
// stamina: a full bar lasts 60 s of running; when it runs out the pace eases down to a walk over ~4 s;
// whenever he is not running it refills from empty in 10 s, walking included
var RF=0,want=false;
window.__RUNOK=function(r,dt){want=r&&!isDead;if(want&&!tired){STA-=100/60*dt;if(STA<=0){STA=0;tired=true;window.__RUNOFF&&window.__RUNOFF();}}else{STA=Math.min(100,STA+10*dt);if(tired&&STA>=35)tired=false;}
  var tg=want&&!tired?1:0;if(tg>RF)RF=Math.min(1,RF+dt*2.5);else if(tg<RF)RF=Math.max(0,RF-dt*(want?.25:3));return RF>.5;};
window.__RUNSP=function(walk,runSp){return walk+(runSp-walk)*RF;};
window.__LAND=function(v){if(isDead||v<9.5)return;var dmg=Math.round((v-9.5)*12);hit(dmg);};
function hit(d){HP-=d;lastHit=now();hurt.style.transition='none';hurt.style.opacity=Math.min(1,.4+d/50);requestAnimationFrame(function(){hurt.style.transition='opacity 1.4s';hurt.style.opacity=0;});
  try{if(navigator.vibrate)navigator.vibrate(Math.min(400,60+d*4));}catch(e){}if(HP<=0){HP=0;die();}bars();}
window.__hurt=hit;
function die(){isDead=true;dead.style.display='flex';requestAnimationFrame(function(){dead.style.background='rgba(40,0,0,.78)';});
  setTimeout(function(){var g=window.__g;try{g.goto(g.HX,g.HZ+4.5);var fp=window.__EXH.fp;fp.vy=0;}catch(e){}
    HP=100;STA=100;tired=false;bars();dead.style.background='rgba(40,0,0,0)';setTimeout(function(){dead.style.display='none';isDead=false;},1200);},3200);}

// ---- buttons ----
// run is a toggle on the button only; it switches itself off when he stops moving or runs out of stamina
window.__RUNOFF=function(){window.__RUNON=false;run.classList.remove('on');};
run.addEventListener('pointerdown',function(e){e.stopPropagation();e.preventDefault();window.__RUNON=!window.__RUNON;run.classList.toggle('on',!!window.__RUNON);});
run.addEventListener('click',function(e){e.stopPropagation();e.preventDefault();});
var mode=function(){var b=document.getElementById('mode');return b&&b.textContent==='كاميرا حرة'?'fp':'orbit';};
function gearTxt(){document.getElementById('gmCam').textContent=mode()==='fp'?'كاميرا حرة (منظر الجزيرة)':'العودة للمشي';document.getElementById('gmSnd').textContent=window.__MUTED?'تشغيل الصوت':'كتم الصوت';}
gear.addEventListener('click',function(){var o=gm.style.display==='flex';if(!o)gearTxt();gm.style.display=o?'none':'flex';});
gm.addEventListener('click',function(e){var t=e.target.id;if(t==='gmCam'){var b=document.getElementById('mode');b&&b.click();}if(t==='gmSnd'&&window.__setMute)window.__setMute(!window.__MUTED);gm.style.display='none';});

// ---- the mission card: shown 15 s of play, then slides away; the scroll button brings it back ----
var playT=0,showUntil=15,lastTitle='';
mb.addEventListener('click',function(){var m=document.getElementById('gMis');if(!m)return;if(m.classList.contains('hid'))showUntil=playT+15;else showUntil=playT;});

// ---- per-frame upkeep ----
var lastF=now();
function loop(){var t=now(),dt=Math.min(1,t-lastF);lastF=t;var g=window.__g,state=g&&g.state?g.state():'';
  if(state==='play'&&!isDead){playT+=dt;if(t-lastHit>6&&HP<100){HP=Math.min(100,HP+2*dt);}}
  if(state&&!loop.wrapped&&window.__FREEZE){var f0=window.__FREEZE;window.__FREEZE=function(){return isDead||f0();};loop.wrapped=true;}
  var m=document.getElementById('gMis');if(m){var b=m.querySelector('b'),tt=b?b.textContent:'';if(tt&&tt!==lastTitle){if(lastTitle)showUntil=playT+15;lastTitle=tt;}m.classList.toggle('hid',playT>showUntil);}
  var fp=mode()==='fp',joy=document.getElementById('joy');if(joy&&touch&&state==='play')joy.style.display=fp?'block':'none';
  run.style.display=(touch&&fp&&state==='play')?'flex':'none';
  try{var inv=g&&g.mis&&g.mis();hint1.style.display=(state==='play'&&inv&&(inv.mis||1)===1)?'block':'none';}catch(e){}
  bars();requestAnimationFrame(loop);}
requestAnimationFrame(loop);
})();
