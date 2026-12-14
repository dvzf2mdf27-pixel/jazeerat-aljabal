// the survivor ("Realistic Male Character – Survivor" by alveszzf93, Sketchfab) walking and running on the island:
// 43 bones skinned on the GPU, driven by measured human gait curves; drawn by this page's own renderer
(function(){
const H=window.__EXH;if(!H)return;const gl=H.gl,COMMON=H.COMMON,heightAt=H.heightAt;
const oldDraw=H.getDraw(),oldMove=H.getMove();
let chInst=0,dir=null;H.setMove((dx,dz,dt)=>{oldMove(dx,dz,dt);const d=Math.hypot(dx,dz);if(dt>0)chInst=d/dt;if(d>1e-4)dir=Math.atan2(dx,dz);});
// ---------- math ----------
const A=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],S=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],K=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const D=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const Ln=a=>Math.hypot(a[0],a[1],a[2]),N=a=>{const l=Ln(a)||1;return [a[0]/l,a[1]/l,a[2]/l];},cl=(x,a,b)=>Math.min(Math.max(x,a),b);
const ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);},lerp=(a,b,t)=>a+(b-a)*t;
const hex=h=>{const n=parseInt(h.slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];};
const mixc=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const M4={I:()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],
  mul(a,b){const o=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s;}return o;},
  T:(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],Sc:(x,y,z)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1],
  Rx:a=>{const c=Math.cos(a),s=Math.sin(a);return [1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1];},
  Ry:a=>{const c=Math.cos(a),s=Math.sin(a);return [c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1];},
  Rz:a=>{const c=Math.cos(a),s=Math.sin(a);return [c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1];},
  persp(f,a,n,fa){const t=1/Math.tan(f/2);return [t/a,0,0,0,0,t,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0];},
  look(e,c,u){const z=N(S(e,c)),x=N(X(u,z)),y=X(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-D(x,e),-D(y,e),-D(z,e),1];}};
const chain=(...m)=>m.reduce((a,b)=>M4.mul(a,b));

function inv(m){const a=m,o=new Array(16);const b00=a[0]*a[5]-a[1]*a[4],b01=a[0]*a[6]-a[2]*a[4],b02=a[0]*a[7]-a[3]*a[4],b03=a[1]*a[6]-a[2]*a[5],b04=a[1]*a[7]-a[3]*a[5],b05=a[2]*a[7]-a[3]*a[6],
  b06=a[8]*a[13]-a[9]*a[12],b07=a[8]*a[14]-a[10]*a[12],b08=a[8]*a[15]-a[11]*a[12],b09=a[9]*a[14]-a[10]*a[13],b10=a[9]*a[15]-a[11]*a[13],b11=a[10]*a[15]-a[11]*a[14];
  const d=1/(b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06);
  o[0]=(a[5]*b11-a[6]*b10+a[7]*b09)*d;o[1]=(a[2]*b10-a[1]*b11-a[3]*b09)*d;o[2]=(a[13]*b05-a[14]*b04+a[15]*b03)*d;o[3]=(a[10]*b04-a[9]*b05-a[11]*b03)*d;
  o[4]=(a[6]*b08-a[4]*b11-a[7]*b07)*d;o[5]=(a[0]*b11-a[2]*b08+a[3]*b07)*d;o[6]=(a[14]*b02-a[12]*b05-a[15]*b01)*d;o[7]=(a[8]*b05-a[10]*b02+a[11]*b01)*d;
  o[8]=(a[4]*b10-a[5]*b08+a[7]*b06)*d;o[9]=(a[1]*b08-a[0]*b10-a[3]*b06)*d;o[10]=(a[12]*b04-a[13]*b02+a[15]*b00)*d;o[11]=(a[9]*b02-a[8]*b04-a[11]*b00)*d;
  o[12]=(a[5]*b07-a[4]*b09-a[6]*b06)*d;o[13]=(a[0]*b09-a[1]*b07+a[2]*b06)*d;o[14]=(a[13]*b01-a[12]*b03-a[14]*b00)*d;o[15]=(a[8]*b03-a[9]*b01+a[10]*b00)*d;return o;}

const SVCH={ready:false};
function shd(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;}
function mkProg(v,f){const p=gl.createProgram();gl.attachShader(p,shd(gl.VERTEX_SHADER,v));gl.attachShader(p,shd(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={},a={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n.replace('[0]','')]=gl.getUniformLocation(p,n);}
  for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);i++){const n=gl.getActiveAttrib(p,i).name;a[n]=gl.getAttribLocation(p,n);}return {p,u,a};}
function build(){
const SV_=window.SURVIVOR;const dec=(s,T)=>{const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return new T(b.buffer);};
const NJ=SV_.joints.length,JI={};SV_.joints.forEach((n,i)=>JI[n]=i);const LR=SV_.L,WR=SV_.Wrest,PAR=SV_.par,IWR=WR.map(m=>inv(m));
const QR=WR.map(m=>{const c=[0,1,2].map(k=>N([m[k*4],m[k*4+1],m[k*4+2]]));return [c[0][0],c[0][1],c[0][2],0,c[1][0],c[1][1],c[1][2],0,c[2][0],c[2][1],c[2][2],0,0,0,0,1];});
const QT=QR.map(q=>[q[0],q[4],q[8],0,q[1],q[5],q[9],0,q[2],q[6],q[10],0,0,0,0,1]);
const RX=a=>M4.Rx(a),RY=a=>M4.Ry(a),RZ=a=>M4.Rz(a);
const ME={ph:0,wb:0,rb:0,headLead:0,turnLean:0,yaw:H.fp.yaw!==undefined?-H.fp.yaw*Math.PI/180+Math.PI:0,y:null,vy:0,air:false,spd:0,lastYaw:0};
const REST=WR.map(m=>[m[12],m[13],m[14]]);
const D2R=Math.PI/180;
function curve(K){const n=K.length;return p=>{p=((p%1)+1)%1*100;let i=0;while(i<n-1&&K[i+1][0]<=p)i++;const a=K[i],b=K[(i+1)%n];const x1=b[0]+(i+1>=n?100:0);const t=(p-a[0])/Math.max(x1-a[0],1e-6);
  const a0=K[(i-1+n)%n][1],b1=K[(i+2)%n][1];const t2=t*t,t3=t2*t;return .5*((2*a[1])+(-a0+b[1])*t+(2*a0-5*a[1]+4*b[1]-b1)*t2+(-a0+3*a[1]-3*b[1]+b1)*t3);};}
const GW={hip:curve([[0,30],[10,26],[20,18],[30,8],[40,-2],[50,-9],[56,-10],[62,-4],[70,9],[80,23],[88,30],[95,31]]),
  knee:curve([[0,4],[6,12],[15,18],[25,12],[35,6],[45,5],[55,14],[62,36],[68,52],[73,60],[80,52],[88,30],[95,8]]),
  ank:curve([[0,0],[7,-6],[15,0],[30,6],[45,10],[52,6],[58,-8],[63,-17],[70,-8],[78,0],[88,3],[95,1]]),
  add:curve([[0,2],[12,6],[30,4],[50,1],[62,-4],[72,-6],[85,-2],[95,1]]),rot:curve([[0,2],[15,5],[40,2],[60,-4],[75,-6],[90,-1]]),
  mtp:curve([[0,10],[7,2],[12,0],[40,0],[48,12],[55,35],[61,48],[66,30],[72,6],[80,0],[90,6],[96,12]]),SF:.62};
const GR={hip:curve([[0,35],[10,28],[20,15],[30,1],[36,-9],[44,-4],[55,13],[70,40],[84,50],[94,42]]),
  knee:curve([[0,20],[14,44],[26,32],[34,20],[44,52],[57,96],[67,112],[79,78],[91,32],[97,22]]),
  ank:curve([[0,6],[14,24],[26,12],[34,-20],[42,-16],[58,-2],[78,8],[94,7]]),
  add:curve([[0,4],[12,8],[30,2],[45,-6],[70,-4],[90,2]]),rot:curve([[0,3],[15,6],[35,0],[55,-6],[80,-3]]),
  mtp:curve([[0,0],[14,0],[24,22],[31,40],[37,18],[46,0],[90,2]]),SF:.34};
const xl=(a,b,t)=>a+(b-a)*t,xcl=(x,a,b)=>Math.min(Math.max(x,a),b);
function pose2(T){const r={};const wb=ME.wb,rb=ME.rb,p=ME.ph;const S_=Math.sin,C_=Math.cos,P2=Math.PI*2;
  const G_=(k,q)=>xl(GW[k](q),GR[k](q),rb);
  // hip: flexion/extension plus the smaller motions that make a walk look human — the thigh drawn in toward the
  // midline under load and out again in swing, turning in at heel strike and out through push-off
  for(const [sd,off,sg] of [['Left',0,1],['Right',.5,-1]]){const q=p+off;const hp=G_('hip',q)*wb,kn=(G_('knee',q)-4)*wb+3,an=G_('ank',q)*wb,ad=G_('add',q)*wb,ro=G_('rot',q)*wb,mt=G_('mtp',q)*wb;
    r[JI[sd+'UpLeg']]=M4.mul(RZ(-sg*(xl(.085,.1,wb)+ad*D2R)),M4.mul(RY(-sg*ro*D2R),RX(-hp*D2R)));r[JI[sd+'Leg']]=RX(kn*D2R);
    // ankle with a slight toe-out; the toes bend up at the ball as the heel rises so they stay on the ground, then flick
    r[JI[sd+'Foot']]=M4.mul(RY(sg*.05),RX(-an*D2R));r[JI[sd+'ToeBase']]=RX(-mt*D2R);}
  // pelvis: forward rotation with the leading leg, the unloaded side dropping, small tilt at twice the step rate
  const pRot=-xl(4,7,rb)*D2R*wb*C_(P2*p),pObl=xl(3.2,5,rb)*D2R*wb*S_(P2*(p+.1)),pTilt=(xl(1.5,2.5,rb)*S_(P2*2*p+1)*wb+xl(1,8,rb)*wb)*D2R;
  const idleObl=(1-wb)*.035*S_(T*.42);
  r[JI.Hips]=M4.mul(RY(pRot+ME.turnLean*.2),M4.mul(RZ(pObl+idleObl+ME.turnLean),RX(pTilt*.4)));
  // spine: the lumbar bends back against the pelvis drop, the chest turns against the pelvis, breathing in the chest
  const breathe=.02*S_(T*1.55)*(1-.5*rb);const lean=xl(1.5,7,rb)*D2R*wb;const tRot=-pRot*xl(1.5,1.9,rb);
  r[JI.Spine]=M4.mul(RY(tRot*.3),M4.mul(RZ(-pObl*.75-idleObl*.7),RX(lean*.35-pTilt*.3)));
  r[JI.Spine1]=M4.mul(RY(tRot*.35+ME.headLead*.15),M4.mul(RZ(-pObl*.2-ME.turnLean*.5),RX(lean*.35+breathe*.6)));
  r[JI.Spine2]=M4.mul(RY(tRot*.35+ME.headLead*.15),RX(lean*.3+breathe*.4-.07*(1-rb)));
  // head: steady on the horizon, turning into curves ahead of the body; idle glances
  const look=(1-wb)*(.38*S_(T*.27)+.18*S_(T*.71));r[JI.Neck]=M4.mul(RY(-tRot*.35+ME.headLead*.3),RX(-lean*.55+.02));r[JI.Head]=M4.mul(RY(-tRot*.35+look+ME.headLead*.4),M4.mul(RZ(-pObl*.3),RX(-lean*.25-.02*S_(P2*2*p)*wb-.07)));
  // arms: hang from the shoulders close to (not on) the body; swing opposite the legs, more forward than back;
  // the elbow bends more as the arm comes forward; running: elbows near 90°, a compact pump
  const arm=(side,sg,q)=>{const sw=C_(P2*(q-.5));const fwd=Math.max(sw,0),bk=Math.max(-sw,0);
    const fl=(xl(2,6,rb)+xl(14,32,rb)*fwd-xl(9,40,rb)*bk)*D2R*wb;
    const el=(xl(13,86,rb)+xl(8,16,rb)*fwd-xl(0,12,rb)*bk)*D2R*wb+(1-wb)*.22;
    const dn=.25;const down=sg*-(dn-.02*rb)+sg*.02*S_(T*1.55)*(1-wb)+sg*.05*fwd*wb*(1-rb);
    r[JI[side+'Shoulder']]=M4.mul(RY(sg*(.1+xl(.05,.08,rb)*sw*wb)),RX(-.03*sw*wb));
    r[JI[side+'Arm']]=M4.mul(RX(-fl+(1-wb)*.035*S_(T*1.5+sg)),M4.mul(RZ(down),RA(SV_.curl[side+'ArmAxis'],sg*.6)));
    const fin=.16;
    r[JI[side+'ForeArm']]=M4.mul(RZ(-sg*fin*(1-rb*.6)),M4.mul(RY(-sg*(xl(.12,.28,rb)*wb+.1*fwd*wb)),RX(-el)));r[JI[side+'Hand']]=M4.mul(RZ(sg*.1),RX(-.08));};
  arm('Left',1,p);arm('Right',-1,p+.5);
  // hands: a relaxed half fist — knuckles and middle joints curled, the thumb resting over the index finger
  const CU=SV_.curl;for(const sd of ['Left','Right']){const k1=xl(.75,.95,rb),k2=xl(.95,1.15,rb);
    for(const f of ['Index','Middle','Ring','Pinky']){const fo={Index:-.12,Middle:0,Ring:.08,Pinky:.16}[f];r[JI[sd+'Hand'+f+'1']]=RA(CU[sd+'Hand'+f+'1'],k1+fo);r[JI[sd+'Hand'+f+'2']]=RA(CU[sd+'Hand'+f+'2'],k2+fo*.5);}
    r[JI[sd+'HandThumb1']]=RA(CU[sd+'HandThumb1'],.3);r[JI[sd+'HandThumb2']]=RA(CU[sd+'HandThumb2'],.45);}
  if(ME.act)actPose(r,ME.act,T);
  if(ME.gp!=null)gpPose(r,ME.gp,T);
  return r;}
const GP={pitch:[[0,-1.5708],[.14,-1.52],[.36,-.38],[.56,.16],[.76,.07],[1,0]],flex:[[0,0],[.14,.06],[.36,.46],[.56,.52],[.76,.2],[1,0]],
  hp:[[0,2],[.16,12],[.36,82],[.56,108],[.76,58],[1,0]],kn:[[0,6],[.16,34],[.36,96],[.56,132],[.76,66],[1,3]],an:[[0,-18],[.36,8],[.56,40],[.76,18],[1,0]],
  fl:[[0,.05],[.2,-.6],[.36,-.4],[.56,.95],[.76,.5],[1,0]],el:[[0,.18],[.2,.12],[.36,.3],[.56,.75],[.76,.45],[1,.22]],dn:[[0,.45],[.2,.35],[.56,.3],[1,.25]],
  head:[[0,-.15],[.14,-.3],[.36,.22],[.6,.1],[1,0]]};
function gpPose(r,p,T){const look=p<.14?Math.sin(T*.6)*.45*(1-p/.14):0;
  for(const [sd,sg] of [['Left',1],['Right',-1]]){const fl=K(GP.fl,p),el=K(GP.el,p),dn=K(GP.dn,p);
    r[JI[sd+'Shoulder']]=RY(sg*.1);r[JI[sd+'Arm']]=M4.mul(RX(-fl),M4.mul(RZ(sg*-dn),RA(SV_.curl[sd+'ArmAxis'],sg*.6)));r[JI[sd+'ForeArm']]=M4.mul(RZ(-sg*.16),RX(-el));
    const off=sd==='Left'?.04:0;const hp=K(GP.hp,Math.min(1,p+off)),kn=K(GP.kn,Math.min(1,p+off)),an=K(GP.an,p);
    r[JI[sd+'UpLeg']]=M4.mul(RZ(-sg*.09),RX(-hp*D2R));r[JI[sd+'Leg']]=RX(kn*D2R);r[JI[sd+'Foot']]=RX(-an*D2R);r[JI[sd+'ToeBase']]=RX(0);}
  const fx=K(GP.flex,p),hd=K(GP.head,p);r[JI.Hips]=RX(0);r[JI.Spine]=RX(fx*.45);r[JI.Spine1]=RX(fx*.33);r[JI.Spine2]=RX(fx*.22);
  r[JI.Neck]=M4.mul(RY(look*.4),RX(hd*.4));r[JI.Head]=M4.mul(RY(look*.6),RX(hd*.6));}
// ---------- actions: chopping with the axe, bending to pick something up, reaching up and pulling a vine ----------
// each is a set of key poses over the action's time; joints are blended in from the idle stance and back out
const K=(keys,t)=>{if(t<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++)if(t<=keys[i][0]){const a=keys[i-1],b=keys[i];const u=(t-a[0])/(b[0]-a[0]);const e=u*u*(3-2*u);return a[1]+(b[1]-a[1])*e;}return keys[keys.length-1][1];};
const ACT={
  chop:{ // two-handed diagonal swing from over the right shoulder into the trunk; knees give at the strike
    twist:[[0,0],[.42,-.55],[.56,.32],[.7,.25],[1,0]],flex:[[0,0],[.42,-.14],[.58,.42],[.75,.3],[1,0]],
    flR:[[0,0],[.42,2.55],[.58,.95],[.75,.9],[1,0]],elR:[[0,.22],[.42,1.95],[.58,.28],[.75,.35],[1,.22]],dnR:[[0,.25],[.42,.55],[.58,.12],[1,.25]],
    flL:[[0,0],[.42,2.35],[.58,1.05],[.75,.95],[1,0]],elL:[[0,.22],[.42,1.7],[.58,.4],[.75,.45],[1,.22]],dnL:[[0,.25],[.42,.15],[.58,-.05],[1,.25]],
    hp:[[0,0],[.42,4],[.58,18],[.75,14],[1,0]],kn:[[0,3],[.42,8],[.58,26],[.75,20],[1,3]],an:[[0,0],[.58,10],[.75,8],[1,0]],head:[[0,0],[.42,-.12],[.58,.18],[1,0]]},
  pick:{ // a deep bend at hips and knees, the right hand reaches the ground, the left rests on the knee
    twist:[[0,0],[1,0]],flex:[[0,0],[.38,.62],[.62,.62],[1,0]],
    flR:[[0,0],[.38,1.35],[.62,1.25],[1,0]],elR:[[0,.22],[.38,.12],[.62,.5],[1,.22]],dnR:[[0,.25],[.38,.32],[1,.25]],
    flL:[[0,0],[.38,.75],[.62,.75],[1,0]],elL:[[0,.22],[.38,1.0],[.62,1.0],[1,.22]],dnL:[[0,.25],[.38,.45],[1,.25]],
    hp:[[0,0],[.38,72],[.62,72],[1,0]],kn:[[0,3],[.38,112],[.62,112],[1,3]],an:[[0,0],[.38,38],[.62,38],[1,0]],head:[[0,0],[.38,.25],[.62,.25],[1,0]]},
  pull:{ // reach high, grip, haul down leaning back; twice
    twist:[[0,0],[1,0]],flex:[[0,0],[.24,-.1],[.46,-.22],[.64,-.06],[.86,-.24],[1,0]],
    flR:[[0,0],[.24,2.8],[.46,1.05],[.64,2.45],[.86,.9],[1,0]],elR:[[0,.22],[.24,.3],[.46,1.55],[.64,.4],[.86,1.6],[1,.22]],dnR:[[0,.25],[.24,.08],[.46,.3],[.64,.1],[.86,.3],[1,.25]],
    flL:[[0,0],[.26,2.65],[.48,1.1],[.66,2.35],[.88,.95],[1,0]],elL:[[0,.22],[.26,.35],[.48,1.5],[.66,.45],[.88,1.55],[1,.22]],dnL:[[0,.25],[.26,.1],[.48,.3],[.66,.12],[.88,.3],[1,.25]],
    hp:[[0,0],[.46,14],[.64,4],[.86,16],[1,0]],kn:[[0,3],[.46,24],[.64,8],[.86,26],[1,3]],an:[[0,0],[.46,12],[.86,14],[1,0]],head:[[0,0],[.24,-.4],[.46,-.15],[.64,-.35],[.86,-.1],[1,0]]}};
ACT.cut=ACT.pick;ACT.swing=ACT.chop;
// one-handed pull: the left hand does the work while the right keeps hold of the axe
ACT.pull1=Object.assign({},ACT.pull,{twist:[[0,0],[.24,.18],[.46,.3],[.64,.18],[.86,.3],[1,0]],flR:[[0,0],[.3,.3],[.7,.35],[1,0]],elR:[[0,.22],[.3,.7],[.7,.7],[1,.22]],dnR:[[0,.25],[.5,.32],[1,.25]],
  flL:[[0,0],[.24,2.85],[.46,1.0],[.64,2.6],[.86,.85],[1,0]],elL:[[0,.22],[.24,.25],[.46,1.6],[.64,.35],[.86,1.65],[1,.22]],dnL:[[0,.25],[.24,.05],[.46,.35],[.64,.08],[.86,.35],[1,.25]]});
// punches: guard up, the hip and chest turn into a straight jab, the arm snaps back
ACT.punchR={twist:[[0,0],[.18,-.18],[.36,.42],[.55,.25],[1,0]],flex:[[0,0],[.36,.12],[1,0]],
  flR:[[0,0],[.18,1.05],[.36,1.58],[.55,1.15],[1,0]],elR:[[0,.22],[.18,2.1],[.36,.12],[.55,1.7],[1,.22]],dnR:[[0,.25],[.18,.45],[.36,-.08],[.55,.35],[1,.25]],
  flL:[[0,0],[.18,1.1],[.55,1.1],[1,0]],elL:[[0,.22],[.18,2.2],[.55,2.2],[1,.22]],dnL:[[0,.25],[.18,.5],[.55,.5],[1,.25]],
  hp:[[0,0],[.36,12],[1,0]],kn:[[0,3],[.36,18],[1,3]],an:[[0,0],[.36,8],[1,0]],head:[[0,0],[.36,.08],[1,0]]};
ACT.punchL=Object.assign({},ACT.punchR,{twist:ACT.punchR.twist.map(([t,v])=>[t,-v]),flR:ACT.punchR.flL,elR:ACT.punchR.elL,dnR:ACT.punchR.dnL,flL:ACT.punchR.flR,elL:ACT.punchR.elR,dnL:ACT.punchR.dnR});
function actPose(r,A,T){const P=ACT[A.type];if(!P)return;const t=Math.min(1,A.t/A.dur);const w=Math.max(0,Math.min(1,A.t/.16,(A.dur-A.t)/.2));
  const L=(a,b)=>a+(b-a)*w;
  for(const [sd,sg] of [['Left',1],['Right',-1]]){const fl=L(0,K(P[sd==='Right'?'flR':'flL'],t)),el=L(.22,K(P[sd==='Right'?'elR':'elL'],t)),dn=L(.25,K(P[sd==='Right'?'dnR':'dnL'],t));
    r[JI[sd+'Shoulder']]=RY(sg*(.1+.12*Math.min(fl,2)/2*w));
    r[JI[sd+'Arm']]=M4.mul(RX(-fl),M4.mul(RZ(sg*-dn),RA(SV_.curl[sd+'ArmAxis'],sg*.6*(1-.5*Math.min(fl/2.5,1)))));
    r[JI[sd+'ForeArm']]=M4.mul(RZ(-sg*.16),RX(-el));r[JI[sd+'Hand']]=M4.mul(RZ(sg*.1),RX(L(-.08,A.type==='chop'||A.type==='swing'?.35:A.type.startsWith('punch')?.05:-.1)));
    const hp=L(0,K(P.hp,t)),kn=L(3,K(P.kn,t)),an=L(0,K(P.an,t));
    r[JI[sd+'UpLeg']]=M4.mul(RZ(-sg*.085),RX(-hp*D2R));r[JI[sd+'Leg']]=RX(kn*D2R);r[JI[sd+'Foot']]=M4.mul(RY(sg*.05),RX(-an*D2R));r[JI[sd+'ToeBase']]=RX(0);}
  const tw=L(0,K(P.twist,t)),fx=L(0,K(P.flex,t)),hd=L(0,K(P.head,t));
  r[JI.Hips]=RY(tw*.25);r[JI.Spine]=M4.mul(RY(tw*.3),RX(fx*.45));r[JI.Spine1]=M4.mul(RY(tw*.3),RX(fx*.33));r[JI.Spine2]=M4.mul(RY(tw*.2),RX(fx*.22-.03));
  r[JI.Neck]=M4.mul(RY(-tw*.35),RX(-fx*.35+hd*.4));r[JI.Head]=M4.mul(RY(-tw*.4),RX(-fx*.25+hd*.6));
  // a tight fist on the haft while chopping and pulling
  if(A.type!=='pick'&&A.type!=='cut'){const CU=SV_.curl;for(const sd of ['Left','Right']){for(const f of ['Index','Middle','Ring','Pinky']){r[JI[sd+'Hand'+f+'1']]=RA(CU[sd+'Hand'+f+'1'],L(.85,1.35));r[JI[sd+'Hand'+f+'2']]=RA(CU[sd+'Hand'+f+'2'],L(1.05,1.5));}
    r[JI[sd+'HandThumb1']]=RA(CU[sd+'HandThumb1'],L(.3,.6));r[JI[sd+'HandThumb2']]=RA(CU[sd+'HandThumb2'],L(.45,.8));}}}
function RA(a,t){const c=Math.cos(t),s=Math.sin(t),C=1-c,[x,y,z]=a;return [c+x*x*C,y*x*C+z*s,z*x*C-y*s,0,x*y*C-z*s,c+y*y*C,z*y*C+x*s,0,x*z*C+y*s,y*z*C-x*s,c+z*z*C,0,0,0,0,1];}
function fk(r,root,yaw){const M=M4.mul(M4.T(root[0],root[1],root[2]),M4.Ry(yaw));const W=new Array(NJ);
  for(let j=0;j<NJ;j++){let L=LR[j];const q=r[j];if(q)L=M4.mul(L,M4.mul(QT[j],M4.mul(q,QR[j])));W[j]=PAR[j]<0?M4.mul(M,L):M4.mul(W[PAR[j]],L);}return W;}
const tp=(W,j,v)=>{const m=W[j];return [m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]];};
// contact points of a foot in world: heel under the ankle, ball under the toe joint (rest-pose offsets carried by the bones)
const HEEL={},BALL={},TIP={};for(const sd of ['Left','Right']){const a=REST[JI[sd+'Foot']],t=REST[JI[sd+'ToeBase']];const iA=IWR[JI[sd+'Foot']],iT=IWR[JI[sd+'ToeBase']];
  const loc=(Mi,v)=>[Mi[0]*v[0]+Mi[4]*v[1]+Mi[8]*v[2]+Mi[12],Mi[1]*v[0]+Mi[5]*v[1]+Mi[9]*v[2]+Mi[13],Mi[2]*v[0]+Mi[6]*v[1]+Mi[10]*v[2]+Mi[14]];
  HEEL[sd]=loc(iA,[a[0],.0,a[2]-.06]);BALL[sd]=loc(iT,[t[0],0,t[2]]);TIP[sd]=loc(iT,[t[0],0,t[2]+.055]);}
const contacts=(W,sd)=>{const h=tp(W,JI[sd+'Foot'],HEEL[sd]),b=tp(W,JI[sd+'ToeBase'],BALL[sd]),e=tp(W,JI[sd+'ToeBase'],TIP[sd]);return {h,b,e,mid:[(h[0]+b[0])/2,(h[1]+b[1])/2,(h[2]+b[2])/2]};};

// distance covered by one stride cycle at a given run blend, measured by walking the pose with the weight-bearing foot locked
function strideLen(rb){const save=[ME.wb,ME.rb,ME.ph];ME.wb=1;ME.rb=rb;const SF=xl(GW.SF,GR.SF,rb);let z=0,lk=null,lf=null,lkk=null,v=0,last=null,grounded=0;
  const n=240;for(let k=0;k<=2*n;k++){ME.ph=(k/n)%1;const W=fk(pose2(0),[0,0,z],0);const uL=ME.ph,uR=(ME.ph+.5)%1;const sup=uL<SF?'Left':uR<SF?'Right':null;
    if(sup){const c=contacts(W,sup);const u=sup==='Left'?uL:uR;const kind=(rb<.5&&u<.08*SF/.62)?'h':u<.7*SF?'mid':'b';const pt=c[kind];if(lf!==sup||lkk!==kind){lf=sup;lkk=kind;lk=pt[2];}z+=lk-pt[2];}
    else{lf=null;z+=v;}if(last!==null&&sup)v=xl(v,z-last,.3);last=z;if(k===n)grounded=z;}
  [ME.wb,ME.rb,ME.ph]=save;return z-grounded;}
const LT=[0,.25,.5,.75,1].map(strideLen);const Lof=rb=>{const f=Math.min(rb,.9999)*4,i=Math.floor(f);return xl(LT[i],LT[i+1],f-i);};
SVCH.LT=LT;
const vs=`attribute vec3 aP,aN;attribute vec2 aU;attribute vec4 aJ,aW;uniform mat4 uB[43];uniform mat4 uM,uVP;uniform vec3 uMn,uMx;varying vec3 vW,vN;varying vec2 vU;
void main(){vec3 p=uMn+aP*(uMx-uMn);vec4 w=aW/max(aW.x+aW.y+aW.z+aW.w,.001);mat4 S=uB[int(aJ.x)]*w.x+uB[int(aJ.y)]*w.y+uB[int(aJ.z)]*w.z+uB[int(aJ.w)]*w.w;
  vec4 q=uM*S*vec4(p,1.);vW=q.xyz;vN=mat3(uM[0].xyz,uM[1].xyz,uM[2].xyz)*mat3(S[0].xyz,S[1].xyz,S[2].xyz)*aN;vU=aU;gl_Position=uVP*q;}`;
const fs=`precision highp float;uniform sampler2D uTx;uniform float uEyeM;varying vec3 vW,vN;varying vec2 vU;${COMMON}
void main(){vec3 tc=texture2D(uTx,vU).rgb,tb=texture2D(uTx,vU,2.).rgb;tc=clamp(tc+(tc-tb)*.4,0.,1.);vec3 alb=pow(tc,vec3(2.2));vec3 n=normalize(vN),v=normalize(uCam-vW);if(dot(n,v)<0.)n=-n;
  float dif=max(dot(n,uSun),0.),fr=pow(1.-max(dot(n,v),0.),3.);vec3 hv=normalize(uSun+v);float sp=pow(max(dot(n,hv),0.),uEyeM>.5?80.:20.)*(uEyeM>.5?.6:.07);
  vec3 lit=alb*(vec3(1.25,1.18,1.05)*dif*1.55+vec3(.3,.38,.5)*(.6+.4*n.y))+vec3(1.,.96,.9)*sp*dif+vec3(.4,.46,.55)*fr*.06;
  gl_FragColor=vec4(haze(tonemap(lit),vW),1.);}`;
const P=mkProg(vs,fs);const uB=gl.getUniformLocation(P.p,'uB');
const SP=mkProg(`attribute vec2 aQ;uniform mat4 uVP;uniform vec3 uC;uniform vec2 uR;uniform float uY;varying vec2 vQ;
void main(){vQ=aQ;float c=cos(uY),s=sin(uY);vec2 q=vec2(aQ.x*uR.x,aQ.y*uR.y);gl_Position=uVP*vec4(uC+vec3(q.x*c+q.y*s,0.,-q.x*s+q.y*c),1.);}`,
`precision highp float;uniform float uA;varying vec2 vQ;void main(){gl_FragColor=vec4(0.,0.,0.,uA*(1.-smoothstep(.3,1.,length(vQ))));}`);
const mk=(d,ty)=>{const b=gl.createBuffer();gl.bindBuffer(ty||gl.ARRAY_BUFFER,b);gl.bufferData(ty||gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return b;};
const Q=mk(new Float32Array([-1,-1,1,-1,-1,1,1,1]));
const CM={};for(const k of ['body','eyes']){const d=SV_[k];const I=dec(d.i,Uint32Array);let mx=0;for(let i=0;i<I.length;i++)if(I[i]>mx)mx=I[i];const small=mx<65536;
  CM[k]={p:mk(dec(d.p,Uint16Array)),n:mk(dec(d.nr,Int8Array)),u:mk(dec(d.u,Uint16Array)),j:mk(dec(d.j,Uint8Array)),w:mk(dec(d.w,Uint8Array)),i:mk(small?Uint16Array.from(I):I,gl.ELEMENT_ARRAY_BUFFER),it:small?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,t:d.t,mn:d.mn,mx:d.mx};
  if(!small&&!gl.getExtension('OES_element_index_uint'))throw new Error('no uint index');}
const TX={};let left=2;const texLoad=(src,cb)=>{const im=new Image();im.onload=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  // on a phone the 2K skin is drawn at 1K: a quarter of the memory, the same look at play distance
  let srcIm=im;if(matchMedia('(pointer:coarse)').matches&&im.width>1024){const c=document.createElement('canvas');c.width=c.height=1024;c.getContext('2d').drawImage(im,0,0,1024,1024);srcIm=c;}
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,srcIm);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const ax=gl.getExtension('EXT_texture_filter_anisotropic');if(ax)gl.texParameterf(gl.TEXTURE_2D,ax.TEXTURE_MAX_ANISOTROPY_EXT,4);cb(t);if(--left===0)SVCH.ready=true;};im.src=src;};
texLoad(SV_.tex,t=>TX.body=t);texLoad(SV_.etex,t=>TX.eye=t);
// ================= swimming in the sea around the island (from the swimming sample) =================
// front crawl with breathing every three strokes, breaststroke, backstroke, treading water and floating on the back;
// the strokes themselves drive the body through the water; the underwater part of the body is drawn again after the sea
const TAU=Math.PI*2,CU=SV_.curl;const W0=fk({},[0,0,0],0),HY=W0[JI.Hips][13];
function hc(keys,wrap){const n=keys.length;wrap=wrap||0;
 const get=j=>{const k=Math.floor(j/n),m=((j%n)+n)%n;return [keys[m][0]+100*k,keys[m][1]+wrap*k];};
 return q=>{const p=((q%1)+1)%1*100;let i=n-1;while(i>0&&keys[i][0]>p)i--;
  const a=get(i-1),b=get(i),c=get(i+1),d=get(i+2);const h=c[0]-b[0],t=(p-b[0])/h;
  const m1=(c[1]-a[1])/(c[0]-a[0])*h,m2=(d[1]-b[1])/(d[0]-b[0])*h;const t2=t*t,t3=t2*t;
  return (2*t3-3*t2+1)*b[1]+(t3-2*t2+t)*m1+(-2*t3+3*t2)*c[1]+(t3-t2)*m2;};}
const bump=(x,c,w)=>Math.exp(-Math.pow((x-c)/w,2));
function armSet(r,sd,sg,fl,dn,el,shY,hz,hx,tw){r[JI[sd+'Shoulder']]=RY(sg*shY);
 r[JI[sd+'Arm']]=M4.mul(RX(-fl),M4.mul(RZ(sg*-dn),RA(CU[sd+'ArmAxis'],sg*(.6+(tw||0)))));
 r[JI[sd+'ForeArm']]=M4.mul(RZ(-sg*.16),RX(-el));r[JI[sd+'Hand']]=M4.mul(RZ(sg*(hz||0)),RX(hx===undefined?-.12:hx));}
function legSet(r,sd,sg,hp,kn,an,ab,ro){r[JI[sd+'UpLeg']]=M4.mul(RZ(-sg*ab),M4.mul(RY(-sg*ro),RX(-hp*D2R)));r[JI[sd+'Leg']]=RX(kn*D2R);r[JI[sd+'Foot']]=RX(-an*D2R);r[JI[sd+'ToeBase']]=RX(0);}
// hands: fingers together and nearly flat for a good paddle, thumb along the index finger
function hands(r,k,th){for(const sd of ['Left','Right']){for(const f of ['Index','Middle','Ring','Pinky']){const fo={Index:-.04,Middle:0,Ring:.03,Pinky:.06}[f];r[JI[sd+'Hand'+f+'1']]=RA(CU[sd+'Hand'+f+'1'],k+fo);r[JI[sd+'Hand'+f+'2']]=RA(CU[sd+'Hand'+f+'2'],(k+fo)*1.2);}
 r[JI[sd+'HandThumb1']]=RA(CU[sd+'HandThumb1'],th===undefined?.12:th);r[JI[sd+'HandThumb2']]=RA(CU[sd+'HandThumb2'],.15);}}
function flutter(r,p,beats,amp,back){for(const [sd,sg] of [['Left',1],['Right',-1]]){const ph=TAU*beats*p+(sg>0?0:Math.PI);
 const hp=(back?-2:3)+amp*12*Math.sin(ph),kn=7+amp*30*Math.max(0,Math.sin(ph+1.25)),an=-62+9*Math.sin(ph+.7);legSet(r,sd,sg,hp,kn,an,.035,back?.02:.1);}}
function spineRoll(r,roll,k){r[JI.Hips]=RY(roll*k*.2);r[JI.Spine]=RY(roll*k*.25);r[JI.Spine1]=M4.mul(RY(roll*k*.3),RX(-.03));r[JI.Spine2]=M4.mul(RY(roll*k*.25),RX(-.04));}

// ---------- front crawl ----------
// per arm: entry and reach, catch with a high elbow, pull under the chest, push past the hip, relaxed elbow-led recovery
const CR={fl:hc([[0,2.75],[12,3.0],[24,2.5],[34,1.8],[44,.95],[52,.6],[60,.25],[67,.02],[76,-.85],[86,-1.95],[94,-2.85]],-TAU),
 dn:hc([[0,.1],[12,.15],[24,0],[34,-.35],[44,-.62],[52,-.35],[60,.1],[67,.28],[76,-.75],[86,-.85],[94,-.3]]),
 el:hc([[0,.35],[12,.05],[24,1.0],[34,1.5],[44,1.55],[52,1.3],[60,.6],[67,.32],[76,1.4],[86,1.5],[94,.7]]),
 tw:hc([[0,.1],[12,.2],[24,.9],[34,1.0],[44,.9],[52,.7],[60,.3],[67,0],[80,-.15],[94,0]]),
 sh:hc([[0,.26],[12,.33],[38,.16],[60,.06],[80,.12],[94,.22]]),
 hx:hc([[0,-.12],[24,-.32],[50,-.25],[62,0],[72,.35],[90,.18]])};
const SGN={roll:1,head:1,tw:1};
function crawl(p,brSide,br){const r={};
 for(const [sd,sg,off] of [['Left',1,0],['Right',-1,.5]]){let q=(p+off)%1;
  // the leading arm waits a moment longer in front while the head is turned to breathe
  const hold=br*(sg===-brSide?.06:0);const qq=q<.24?q*(1-hold*2):q;
  armSet(r,sd,sg,CR.fl(qq),CR.dn(qq),CR.el(qq),CR.sh(qq),0,CR.hx(qq),SGN.tw*CR.tw(qq));}
 flutter(r,p,3,1,false);
 const roll=SGN.roll*(.62*Math.cos(TAU*(p-.14))+brSide*.14*br);
 spineRoll(r,roll,.55);
 const turn=SGN.head*brSide*br;
 r[JI.Neck]=M4.mul(RY(.5*turn),RX(-.12));r[JI.Head]=M4.mul(RY(.62*turn),RX(-.06-.06*br));
 hands(r,.1);
 const thr=bump(p,.45,.12)+bump(p,.95,.12)+bump(p,-.05,.12)+.35;
 return {r,pit:1.53+.02*Math.sin(TAU*2*p),roll:roll*.45,y:-.13,thr:thr*1.05};}

// ---------- breaststroke at the surface: pull, breathe, kick, glide ----------
const BR={fl:hc([[0,3.05],[12,3.04],[22,2.88],[32,2.55],[40,1.95],[46,1.45],[52,1.7],[58,2.6],[64,3.04],[80,3.05]]),
 dn:hc([[0,.55],[12,.5],[22,-.2],[32,-.48],[40,-.1],[46,.48],[52,.58],[58,.55],[64,.55],[80,.55]]),
 el:hc([[0,.05],[12,.05],[22,.2],[32,.55],[40,1.45],[46,2.0],[52,1.9],[58,.9],[64,.08],[80,.05]]),
 tw:hc([[0,0],[12,-.3],[32,.2],[40,.6],[46,.5],[58,.1],[64,0],[80,0]]),
 hx:hc([[0,-.1],[22,.2],[32,-.3],[40,-.5],[46,-.2],[58,0],[80,-.1]]),
 hp:hc([[0,0],[42,0],[50,22],[58,42],[64,30],[70,6],[78,0]]),kn:hc([[0,4],[42,4],[50,68],[58,116],[64,84],[70,20],[78,4]]),
 an:hc([[0,-62],[44,-56],[52,4],[58,22],[63,18],[69,-36],[78,-62]]),ab:hc([[0,.03],[44,-.04],[52,-.2],[58,-.3],[64,-.55],[70,-.25],[78,.03]]),
 ro:hc([[0,0],[46,0],[55,-.35],[62,-.45],[68,-.2],[78,0]]),
 pit:hc([[0,1.5],[24,1.46],[36,1.22],[44,1.02],[52,1.12],[60,1.42],[70,1.52],[85,1.5]])};
function breast(p){const r={};const br=ss(.3,.42,p)*(1-ss(.52,.6,p));
 for(const [sd,sg] of [['Left',1],['Right',-1]]){armSet(r,sd,sg,BR.fl(p),BR.dn(p),BR.el(p),.2,0,BR.hx(p),SGN.tw*BR.tw(p));
  legSet(r,sd,sg,BR.hp(p),BR.kn(p),BR.an(p),BR.ab(p),SGN.ro*BR.ro(p));}
 r[JI.Spine]=RX(.08*br);r[JI.Spine1]=RX(.12*br-.02);r[JI.Spine2]=RX(.06*br-.03);
 r[JI.Neck]=RX(-.1+SGN.neck*.32*br);r[JI.Head]=RX(-.05+SGN.neck*.2*br);hands(r,.1);
 const thr=1.7*bump(p,.42,.07)+2.6*bump(p,.7,.07)+.25;
 return {r,pit:BR.pit(p),roll:0,y:-.24+.06*br,thr,br};}
SGN.neck=-1;SGN.ro=1;

// ---------- backstroke: straight-arm recovery over the face, bent-arm pull beside the body, body rolling with each pull ----------
const BK={fl:hc([[0,-3.1],[14,-2.65],[28,-1.95],[42,-.85],[54,.02],[62,.7],[76,1.75],[90,2.7]],TAU),
 el:hc([[0,.05],[14,.6],[28,1.65],[40,1.3],[52,.3],[58,.05],[90,.05]]),
 dn:hc([[0,.1],[14,-.6],[28,-1.0],[42,-.5],[54,.22],[70,.18],[90,.06]]),
 tw:hc([[0,.9],[14,.4],[30,.05],[54,-.1],[66,-.3],[80,.4],[92,.9]]),
 hx:hc([[0,0],[28,-.35],[50,-.2],[60,0],[90,0]])};
function back(p){const r={};
 for(const [sd,sg,off] of [['Left',1,0],['Right',-1,.5]]){const q=(p+off)%1;armSet(r,sd,sg,BK.fl(q),BK.dn(q),BK.el(q),.18,0,BK.hx(q),SGN.btw*BK.tw(q));}
 flutter(r,p,3,.9,true);const roll=SGN.broll*.58*Math.cos(TAU*(p-.28));spineRoll(r,roll,.5);
 r[JI.Neck]=RX(SGN.bneck*.18);r[JI.Head]=RX(SGN.bneck*.08);hands(r,.08);
 const thr=bump(p,.3,.12)+bump(p,.8,.12)+bump(p,-.2,.12)+.3;
 return {r,pit:1.52,roll:Math.PI+roll*.45,y:-.13,thr:thr*.95};}
SGN.btw=1;SGN.broll=1;SGN.bneck=1;

// ---------- floating on the back, sculling with flat hands ----------
function floatBack(T){const r={};const ph=T*TAU*.7;
 for(const [sd,sg] of [['Left',1],['Right',-1]]){const a=ph+(sg>0?0:.3);armSet(r,sd,sg,.25+.1*Math.sin(a),-.75+.08*Math.sin(a*2),.35,.1,.35*Math.sin(a),-.05);
  legSet(r,sd,sg,6+3*Math.sin(T*.6+sg),10+4*Math.sin(T*.7),-50,-.16-.03*Math.sin(T*.5),.05);}
 r[JI.Spine1]=RX(.04*Math.sin(T*1.4));r[JI.Neck]=RX(SGN.bneck*.12);r[JI.Head]=M4.mul(RY(.25*Math.sin(T*.3)),RX(SGN.bneck*.05));hands(r,.15);
 return {r,pit:1.28,roll:Math.PI,y:-.12+.02*Math.sin(T*1.4),thr:0};}

// ---------- treading water: upright, egg-beater legs, hands sculling in figure-eights ----------
function tread(T){const r={};const ph=T*TAU*.8;
 // egg-beater: sitting position, knees wide, each shin sweeping a circle, the two legs half a turn apart
 for(const [sd,sg] of [['Left',1],['Right',-1]]){const b=ph+(sg>0?0:Math.PI);
  legSet(r,sd,sg,TR.hp+6*Math.sin(b),TR.kn+22*Math.cos(b),TR.an+10*Math.sin(b+1),TR.ab+.08*Math.sin(b),TR.ro+TR.rs*Math.cos(b));
  // sculling: forearms level in front of the chest, flat hands sweeping out and in, pitched like a propeller each way
  const a=ph*1.15+(sg>0?0:.25),sw=Math.sin(a);
  armSet(r,sd,sg,TR.fl+.06*Math.cos(a),TR.dn+.12*sw,TR.el-.12*sw,.12,TR.hz*sw,-.05,TR.tw+TR.ts*sw);}
 r[JI.Hips]=RX(0);r[JI.Spine]=RX(-.04);r[JI.Spine1]=RX(-.02);r[JI.Spine2]=RX(.02);
 r[JI.Neck]=M4.mul(RY(.3*Math.sin(T*.37)),RX(.05));r[JI.Head]=M4.mul(RY(.3*Math.sin(T*.37+.4)),RX(.03+.04*Math.sin(T*.5)));hands(r,.12,.2);
 return {r,pit:.1,roll:0,y:-.62+.03*Math.sin(ph*2),thr:0};}
const TR={hp:80,kn:95,an:10,ab:-.52,ro:-.25,rs:.45,fl:1.0,dn:-.65,el:1.35,hz:.35,tw:.85,ts:.35};

function rootW(r,x,y,z,yaw,pit,roll){const R=M4.mul(M4.T(x,y,z),M4.mul(M4.Ry(yaw),M4.mul(M4.T(0,HY,0),M4.mul(M4.Rx(pit),M4.mul(M4.Ry(roll),M4.T(0,-HY,0))))));
 return fk(r,[0,0,0],0).map(m=>M4.mul(R,m));}
// whole-body blending by joint: rotations as quaternions (sign-aligned, normalised), positions averaged, bone scale kept
function m2q(m){const a=m[0],b=m[1],c=m[2],d=m[4],e=m[5],f=m[6],g=m[8],h=m[9],i=m[10];const t=a+e+i;let x,y,z,w;
 if(t>0){const s=Math.sqrt(t+1)*2;w=.25*s;x=(f-h)/s;y=(g-c)/s;z=(b-d)/s;}
 else if(a>e&&a>i){const s=Math.sqrt(1+a-e-i)*2;w=(f-h)/s;x=.25*s;y=(d+b)/s;z=(g+c)/s;}
 else if(e>i){const s=Math.sqrt(1+e-a-i)*2;w=(g-c)/s;x=(d+b)/s;y=.25*s;z=(h+f)/s;}
 else{const s=Math.sqrt(1+i-a-e)*2;w=(b-d)/s;x=(g+c)/s;y=(h+f)/s;z=.25*s;}return [x,y,z,w];}
function blendW(list){if(list.length===1)return list[0][0];let tw=0;for(const [,w] of list)tw+=w;const out=[];
 for(let j=0;j<NJ;j++){const q=[0,0,0,0],t=[0,0,0],L=[0,0,0];let q0=null;
  for(const [W,w0] of list){const w=w0/tw,a=W[j];const l=[0,1,2].map(c=>Math.hypot(a[c*4],a[c*4+1],a[c*4+2]));
   const n=[a[0]/l[0],a[1]/l[0],a[2]/l[0],0,a[4]/l[1],a[5]/l[1],a[6]/l[1],0,a[8]/l[2],a[9]/l[2],a[10]/l[2]];let qq=m2q(n);
   if(!q0)q0=qq;else if(qq[0]*q0[0]+qq[1]*q0[1]+qq[2]*q0[2]+qq[3]*q0[3]<0)qq=qq.map(v=>-v);
   for(let k=0;k<4;k++)q[k]+=qq[k]*w;for(let k=0;k<3;k++){t[k]+=a[12+k]*w;L[k]+=l[k]*w;}}
  const ql=Math.hypot(q[0],q[1],q[2],q[3])||1;const [x,y,z,w]=q.map(v=>v/ql);
  out.push([(1-2*(y*y+z*z))*L[0],2*(x*y+z*w)*L[0],2*(x*z-y*w)*L[0],0,2*(x*y-z*w)*L[1],(1-2*(x*x+z*z))*L[1],2*(y*z+x*w)*L[1],0,2*(x*z+y*w)*L[2],2*(y*z-x*w)*L[2],(1-2*(x*x+y*y))*L[2],0,t[0],t[1],t[2],1]);}
 return out;}


const SW={sh:0,shc:0,on:false,w:0,yaw:0,v:0,cw:0,stroke:'crawl',sCr:1,sBr:0,sBk:0,cP:0,bP:0,kP:0,br:0,brSide:0,brT:0,turn:0,lastQ:{},rip:0,W:null,ui:null};
const thrC=p=>(bump(p,.45,.12)+bump(p,.95,.12)+bump(p,-.05,.12)+.35)*1.05,thrB=p=>1.7*bump(p,.42,.07)+2.6*bump(p,.7,.07)+.25,thrK=p=>(bump(p,.3,.12)+bump(p,.8,.12)+bump(p,-.2,.12)+.3)*.95;
// ---- sound: made live, no recordings ----
let AU=null;function auInit(){if(AU)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;AU=new C();const len=AU.sampleRate*2,b=AU.createBuffer(1,len,AU.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;AU.noise=b;AU.out=AU.createGain();AU.out.gain.value=.8;AU.out.connect(AU.destination);}catch(e){AU=null;}}
addEventListener('pointerdown',auInit,{passive:true});addEventListener('keydown',auInit);
function sfx(kind,amt){if(!AU)return;try{if(AU.state!=='running')AU.resume();const t=AU.currentTime,n=AU.createBufferSource();n.buffer=AU.noise;const f=AU.createBiquadFilter(),g=AU.createGain();n.connect(f);f.connect(g);g.connect(AU.out);
 if(kind==='splash'){f.type='bandpass';f.frequency.value=1700+Math.random()*900;f.Q.value=.8;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.28*amt,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.35);}
 else{f.type='bandpass';f.frequency.value=900;f.Q.value=1.4;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12*amt,t+.12);g.gain.exponentialRampToValueAtTime(.0001,t+.45);}
 n.start(t,Math.random()*1.2);n.stop(t+.8);}catch(e){}}
// ---- stroke buttons, shown only in the water ----
function swUI(show){if(!SW.ui){const d=document.createElement('div');d.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(64px + env(safe-area-inset-bottom));display:none;flex-direction:row;gap:8px;z-index:6';
  const mk=(k,t)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.className='btn glass';b.style.cssText='position:static;min-width:72px;min-height:46px';
   b.addEventListener('pointerdown',e=>{e.stopPropagation();auInit();SW.stroke=k;paint();});d.appendChild(b);return [k,b];};
  const bs=[mk('crawl','حرة'),mk('breast','صدر'),mk('back','ظهر')];const paint=()=>{for(const [k,b] of bs){b.style.background=k===SW.stroke?'#1f8fb8':'';b.style.color=k===SW.stroke?'#fff':'';}};paint();
  document.body.appendChild(d);SW.ui=d;}SW.ui.style.display=show?'flex':'none';}
// ---- movement in the water: called by the walker each frame; true = the swimmer handled it ----
const waterAt=(x,z)=>{const L=window.__LAKE;return L&&L.dist(x,z)<0?L.wl:0;};SW.shT=0;SW.pT=-9;SW.pv=0;
window.__SWIM=(ix,iz,run,dt)=>{const fp=H.fp;if(!(dt>0))return SW.on;const wl=waterAt(fp.x,fp.z),dep=wl-heightAt(fp.x,fp.z);SW.lake=wl>0;
 // the swell under him: measured from the sea's own waves a few times a second (not every frame), eased in between
 if(!SW.lake&&window.__SEAH&&dep>.15){const now=performance.now()/1000;if(now-SW.pT>.25){SW.pT=now;const h=window.__SEAH(fp.x,fp.z,now,[fp.x,fp.y+2,fp.z+4]);if(isFinite(h))SW.pv=xcl(h,-3,3);}}else if(!SW.lake)SW.pv*=.9;
 SW.shT=SW.lake?wl:SW.pv;
 if(!SW.on){if(dep<1.35)return false;SW.on=true;SW.yaw=ME.yaw;SW.v=Math.min(ME.spd,1.3)*.6;SW.cw=Math.min(1,ME.spd);swUI(true);sfx('splash',.8);ripAt(fp.x,fp.z,1.2);}
 const y=fp.yaw*Math.PI/180,fx=-Math.sin(y),fz=-Math.cos(y),rx=Math.cos(y),rz=-Math.sin(y);const mx=rx*ix-fx*iz,mz=rz*ix-fz*iz,mag=Math.min(1,Math.hypot(ix,iz));
 if(mag>.08){const d=angDiff(Math.atan2(mx,mz)-SW.yaw),rate=SW.stroke==='breast'?1.3:1.7;SW.yaw+=xcl(d,-rate*dt,rate*dt);SW.turn=xcl(d,-1,1);}else SW.turn*=Math.max(0,1-dt*2);
 const er=Math.min(1,dt*1.6);SW.sCr+=((SW.stroke==='crawl'?1:0)-SW.sCr)*er;SW.sBr+=((SW.stroke==='breast'?1:0)-SW.sBr)*er;SW.sBk+=((SW.stroke==='back'?1:0)-SW.sBk)*er;
 SW.cw+=((mag>.08?1:0)-SW.cw)*Math.min(1,dt*(mag>.08?1.4:.9));
 const k=(.55+.45*mag)*(run?1.2:1);SW.cP+=.6*k*dt*SW.cw*Math.max(SW.sCr,.02);SW.bP+=.66*k*dt*SW.cw*Math.max(SW.sBr,.02);SW.kP+=.56*k*dt*SW.cw*Math.max(SW.sBk,.02);
 const thr=SW.cw*(SW.sCr*thrC(SW.cP%1)+SW.sBr*thrB(SW.bP%1)+SW.sBk*thrK(SW.kP%1))*(run?1.25:1);
 SW.v+=(thr*1.35-1.5*SW.v*Math.abs(SW.v)-.25*SW.v)*dt;
 // breathing in the crawl: alternate sides every three strokes, the head turning as that arm finishes its push
 {const P=SW.cP-.05,kk=Math.floor(P/1.5),u=P-1.5*kk,b=ss(0,.1,u)*(1-ss(.27,.4,u));SW.br=b*SW.cw;if(u<.4)SW.brSide=kk%2===0?-1:1;
  if(SW.sCr>.5&&SW.cw>.5){if(b>.8&&!SW.brT){SW.brT=1;sfx('breath',.5);}if(b<.2)SW.brT=0;}}
 const nx=fp.x+Math.sin(SW.yaw)*SW.v*dt,nz=fp.z+Math.cos(SW.yaw)*SW.v*dt;if(Math.hypot(nx,nz)<400){fp.x=nx;fp.z=nz;}else SW.v*=.3;
 if(waterAt(fp.x,fp.z)-heightAt(fp.x,fp.z)<1.05){SW.on=false;swUI(false);fp.y=heightAt(fp.x,fp.z)+H.EYE;fp.vy=0;fp.ground=true;ME.yaw=SW.yaw;ME.y=null;return true;}
 fp.y=wl+H.EYE-1.25;fp.vy=0;fp.ground=true;return true;};
// ---- drops, rings and white water ----
const PART=[],RIP=[];let NOWT=0;
const ripAt=(x,z,a)=>{RIP.push([x,z,NOWT,a]);if(RIP.length>14)RIP.shift();};
const drops=(p,n,up,spread)=>{for(let i=0;i<n;i++)PART.push({x:p[0]+(Math.random()-.5)*.1,y:Math.max(p[1],SW.sh+.03),z:p[2]+(Math.random()-.5)*.1,vx:(Math.random()-.5)*spread,vy:up*(.5+Math.random()),vz:(Math.random()-.5)*spread,s:.012+Math.random()*.02,t:0});if(PART.length>300)PART.splice(0,PART.length-300);};
function swimBlend(Wl,T,dt){NOWT=T;SW.sh+=(SW.shT-SW.sh)*Math.min(1,dt*5);SW.shc+=(SW.sh-SW.shc)*Math.min(1,dt*3);SW.w+=((SW.on?1:0)-SW.w)*Math.min(1,dt*2.4);if(SW.w<.01){SW.W=null;return Wl;}
 const fp=H.fp,cr=crawl(SW.cP%1,SW.brSide,SW.br),brs=breast(SW.bP%1),bk=back(SW.kP%1);cr.dr=SW.turn*.18;brs.dr=SW.turn*.18;bk.dr=-SW.turn*.18;
 const bob=SW.sh+.015*Math.sin(T*1.3),sub=[],idle=1-SW.cw;
 const add=(o,w)=>{if(w>.01)sub.push([rootW(o.r,fp.x,o.y-HY+bob,fp.z,SW.yaw,o.pit,o.roll+(o.dr||0)),w]);};
 add(cr,SW.cw*SW.sCr);add(brs,SW.cw*SW.sBr);add(bk,SW.cw*SW.sBk);add(tread(T),idle*(1-SW.sBk));add(floatBack(T),idle*SW.sBk);
 const Ws=blendW(sub);SW.W=Ws;
 if(SW.on&&SW.cw>.4){for(const sd of ['Left','Right']){const h=tp(Ws,JI[sd+'Hand'],[0,0,0]),inW=h[1]<SW.sh+.02,lq=SW.lastQ[sd];
   if(lq!==undefined&&lq!==inW){drops(h,inW?12:7,inW?.85:1.5,1.1);ripAt(h[0],h[2],inW?.9:.5);if(inW)sfx('splash',.45);}SW.lastQ[sd]=inW;}
  for(const sd of ['Left','Right']){const f=tp(Ws,JI[sd+'ToeBase'],[0,0,0]);if(f[1]>SW.sh-.06&&Math.random()<dt*14)drops(f,2,1.2,.8);}}
 SW.rip-=dt;if(SW.on&&SW.rip<0){SW.rip=Math.abs(SW.v)>.25?.45:1.3;ripAt(fp.x,fp.z,Math.abs(SW.v)>.25?.9:.45);}
 for(let i=PART.length-1;i>=0;i--){const p=PART[i];p.t+=dt;p.vy-=9.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<SW.sh&&p.vy<0||p.t>2)PART.splice(i,1);}
 return SW.w>.99?Ws:blendW([[Wl,1-SW.w],[Ws,SW.w]]);}
// ---- drawn after the sea: the body under the surface (seen through the clear water), rings, white water and drops ----
const UFS=`precision highp float;uniform sampler2D uTx;uniform float uEyeM,uWL;varying vec3 vW,vN;varying vec2 vU;${COMMON}
void main(){if(vW.y>uWL-.03)discard;vec3 alb=pow(texture2D(uTx,vU).rgb,vec3(2.2));vec3 n=normalize(vN),v=normalize(uCam-vW);if(dot(n,v)<0.)n=-n;
  float dif=max(dot(n,uSun),0.);vec3 col=alb*(vec3(1.2,1.15,1.05)*dif*1.3+vec3(.3,.4,.5));float dep=uWL-vW.y;float path=dep+dep/max(abs(v.y),.15);
  col=col*exp(-vec3(.45,.12,.09)*path*.75)+vec3(.05,.33,.38)*(1.-exp(-path*.45))*.55;float a=clamp(.92*exp(-path*.22),0.,.9);
  gl_FragColor=vec4(haze(tonemap(col),vW),a);}`;
const PU=mkProg(vs,UFS),uBU=gl.getUniformLocation(PU.p,'uB');
const RP=mkProg(`attribute vec2 aQ;uniform mat4 uVP;uniform vec3 uC;uniform float uR;varying vec2 vQ;void main(){vQ=aQ;gl_Position=uVP*vec4(uC+vec3(aQ.x*uR,0.,aQ.y*uR),1.);}`,
 `precision highp float;uniform float uAge,uAmp,uR,uT;uniform vec3 uC;varying vec2 vQ;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float l=length(vQ)*uR;float fr=.2+uAge*.85;float a;
  if(uAge<0.){vec2 w=vQ*uR+uC.xz;float fn=vn(w*7.+uT*1.3)*.6+vn(w*17.-uT*.9)*.4;a=smoothstep(1.,.3,length(vQ))*smoothstep(.55,.85,fn)*uAmp;}
  else a=exp(-pow((l-fr)*3.2,2.))*uAmp*exp(-uAge*1.1)*.55;if(a<.004)discard;gl_FragColor=vec4(vec3(.93,.97,1.),a);}`);
const DP=mkProg(`attribute vec4 aP;uniform mat4 uVP;uniform float uH;void main(){vec4 q=uVP*vec4(aP.xyz,1.);gl_Position=q;gl_PointSize=clamp(aP.w*uH/q.w,1.5,30.);}`,
 `precision highp float;void main(){vec2 c=gl_PointCoord*2.-1.;float r=dot(c,c);if(r>1.)discard;gl_FragColor=vec4(.95,.98,1.,smoothstep(1.,.2,r)*.8);}`);
const DB=gl.createBuffer();
// ---- the lake in the south-east lowland: still fresh water, clear at the edges, deep green in the middle ----
let LK=null;
function lakeInit(){const L=window.__LAKE;if(!L)return false;const R=L.r*1.3,NR=36,NA=96,v=[];
 for(let i=0;i<=NR;i++){const rr=R*Math.pow(i/NR,.85);for(let a=0;a<NA;a++){const t=a/NA*Math.PI*2;v.push(L.x+Math.cos(t)*rr,L.z+Math.sin(t)*rr);}}
 const idx=[];for(let i=0;i<NR;i++)for(let a=0;a<NA;a++){const p=i*NA+a,q=i*NA+(a+1)%NA;idx.push(p,p+NA,q,q,p+NA,q+NA);}
 // depth of the water below every point, baked once into a small texture
 const S=128,D=new Uint8Array(S*S),x0=L.x-R,z0=L.z-R,sz=2*R;for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=x0+(i+.5)/S*sz,z=z0+(j+.5)/S*sz;D[j*S+i]=Math.round(xcl((L.wl-heightAt(x,z))/5,0,1)*255);}
 const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,S,S,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,D);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const P=mkProg(`attribute vec2 aP;uniform mat4 uVP;uniform float uWL,uT;varying vec3 vW;void main(){float w=.012*sin(aP.x*.9+uT*1.1)+.01*sin(aP.y*1.3-uT*.9);vW=vec3(aP.x,uWL+w,aP.y);gl_Position=uVP*vec4(vW,1.);}`,
 `precision highp float;uniform sampler2D uD;uniform vec4 uBox,uRip[12];uniform float uT,uWL;varying vec3 vW;${COMMON}
 float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 uv=(vW.xz-uBox.xy)/uBox.z;float d=texture2D(uD,uv).r*5.;if(d<.004)discard;
  vec2 p=vW.xz;vec2 g=vec2(0.);
  g+=vec2(.6,.8)*.05*cos(dot(p,vec2(.6,.8))*1.6-uT*1.3)+vec2(-.7,.5)*.035*cos(dot(p,vec2(-.7,.5))*2.7-uT*1.7);
  g+=(vec2(vn(p*2.2+uT*.25),vn(p*2.2-uT*.2+7.))-.5)*.09+(vec2(vn(p*7.+uT*.6),vn(p*7.3-uT*.5+3.))-.5)*.05;
  float foam=0.;for(int i=0;i<12;i++){vec4 r=uRip[i];float age=uT-r.z;if(age<0.||age>5.||r.w<=0.)continue;vec2 q=p-r.xy;float l=length(q)+1e-4;float fr=.2+age*.85;
   float e=exp(-pow((l-fr)*2.6,2.))*r.w*exp(-age*.9);g+=q/l*e*sin((l-fr)*18.)*.5;foam+=e*exp(-age*2.2)*.6;}
  vec3 n=normalize(vec3(-g.x,1.,-g.y)),v=normalize(uCam-vW);float day=clamp(uSun.y*2.5+.12,.05,1.);
  float fr=.02+.98*pow(1.-max(dot(n,v),0.),5.);vec3 r=reflect(-v,n);
  vec3 sky=mix(vec3(.72,.82,.9),vec3(.3,.5,.78),pow(max(r.y,0.),.5))*day;
  // the jungle around the shore shows in the water at low angles
  sky=mix(sky,vec3(.07,.13,.06)*day,smoothstep(.28,.03,r.y)*.85);
  vec3 hv=normalize(uSun+v);float sp=pow(max(dot(n,hv),0.),500.)*6.*step(0.,uSun.y);
  vec3 body=mix(vec3(.16,.34,.26),vec3(.02,.1,.11),1.-exp(-d*.55))*day*.8;
  float a=clamp(1.-exp(-d*1.25),.08,.93);
  vec3 col=mix(body,sky,fr)+vec3(1.,.95,.85)*sp;float sh=smoothstep(.12,.0,d)*(.4+.6*vn(p*5.+uT*.3));
  col+=vec3(.85)*(foam+sh*.35)*day;a=max(a,fr*.9);a=clamp(a+foam+sh*.3,0.,1.);
  gl_FragColor=vec4(haze(tonemap(col),vW),a);}`);
 LK={L,P,v:mk(new Float32Array(v)),i:mk(new Uint16Array(idx),gl.ELEMENT_ARRAY_BUFFER),n:idx.length,tx,box:[x0,z0,sz,0],ru:new Float32Array(48)};return true;}
function drawLake(vp,eye,T){if(LK===null){try{if(!lakeInit())LK=false;}catch(e){console.warn('lake',e);LK=false;}}if(!LK)return;const L=LK.L;
 if(Math.hypot(eye[0]-L.x,eye[2]-L.z)>900)return;
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.useProgram(LK.P.p);gl.uniformMatrix4fv(LK.P.u.uVP,false,vp);gl.uniform3fv(LK.P.u.uSun,H.SUN);gl.uniform3fv(LK.P.u.uCam,eye);
 gl.uniform1f(LK.P.u.uT,T);gl.uniform1f(LK.P.u.uWL,L.wl);gl.uniform4fv(LK.P.u.uBox,LK.box);
 for(let i=0;i<12;i++){const r=RIP[RIP.length-1-i];if(r&&SW.lake){LK.ru.set([r[0],r[1],r[2],r[3]],i*4);}else LK.ru[i*4+3]=0;}gl.uniform4fv(LK.P.u.uRip,LK.ru);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,LK.tx);gl.uniform1i(LK.P.u.uD,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,LK.v);gl.enableVertexAttribArray(LK.P.a.aP);gl.vertexAttribPointer(LK.P.a.aP,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,LK.i);gl.drawElements(gl.TRIANGLES,LK.n,gl.UNSIGNED_SHORT,0);
 gl.disableVertexAttribArray(LK.P.a.aP);gl.depthMask(true);gl.disable(gl.BLEND);}
function afterSea(vp,eye,T){if(!SVCH.B)return;try{drawLake(vp,eye,T);}catch(er){console.warn('lake',er);LK=false;}const fp=H.fp,wet=waterAt(fp.x,fp.z)===0&&heightAt(fp.x,fp.z)<-.15;if(!wet&&!PART.length&&!RIP.length)return;
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
 if(wet){gl.depthFunc(gl.ALWAYS);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.useProgram(PU.p);gl.uniformMatrix4fv(PU.u.uVP,false,vp);gl.uniformMatrix4fv(PU.u.uM,false,M4.I());gl.uniformMatrix4fv(uBU,false,SVCH.B);
  gl.uniform3fv(PU.u.uSun,H.SUN);gl.uniform1f(PU.u.uWL,SW.sh);gl.uniform3fv(PU.u.uCam,eye);gl.activeTexture(gl.TEXTURE0);const m=CM.body;gl.uniform3fv(PU.u.uMn,m.mn);gl.uniform3fv(PU.u.uMx,m.mx);gl.bindTexture(gl.TEXTURE_2D,TX.body);gl.uniform1i(PU.u.uTx,0);
  for(const [n,b,s,t,nm] of [['aP',m.p,3,gl.UNSIGNED_SHORT,true],['aN',m.n,3,gl.BYTE,true],['aU',m.u,2,gl.UNSIGNED_SHORT,true],['aJ',m.j,4,gl.UNSIGNED_BYTE,false],['aW',m.w,4,gl.UNSIGNED_BYTE,true]]){const l=PU.a[n];if(l===undefined||l<0)continue;gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,t,nm,n==='aN'?4:0,0);}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.i);gl.drawElements(gl.TRIANGLES,m.t*3,m.it,0);for(const k in PU.a)gl.disableVertexAttribArray(PU.a[k]);gl.disable(gl.CULL_FACE);gl.depthFunc(gl.LESS);}
 gl.useProgram(RP.p);gl.uniformMatrix4fv(RP.u.uVP,false,vp);gl.uniform1f(RP.u.uT,T);gl.bindBuffer(gl.ARRAY_BUFFER,Q);gl.enableVertexAttribArray(RP.a.aQ);gl.vertexAttribPointer(RP.a.aQ,2,gl.FLOAT,false,0,0);
 for(let i=RIP.length-1;i>=0;i--){const r=RIP[i],age=T-r[2];if(age>4.5){RIP.splice(i,1);continue;}gl.uniform3f(RP.u.uC,r[0],SW.sh+.05,r[1]);gl.uniform1f(RP.u.uR,.4+age*.95);gl.uniform1f(RP.u.uAge,age);gl.uniform1f(RP.u.uAmp,r[3]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
 if(SW.W&&SW.w>.3){const a=tp(SW.W,JI.Head,[0,0,0]),b=tp(SW.W,JI.Hips,[0,0,0]);const k=SW.w*(.3+.7*SW.cw*Math.min(1,Math.abs(SW.v)/1.1));
  gl.uniform3f(RP.u.uC,(a[0]+b[0])/2,SW.sh+.06,(a[2]+b[2])/2);gl.uniform1f(RP.u.uR,1.1);gl.uniform1f(RP.u.uAge,-1);gl.uniform1f(RP.u.uAmp,.22*k);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
 gl.disableVertexAttribArray(RP.a.aQ);
 if(PART.length){const d=new Float32Array(PART.length*4);PART.forEach((p,i)=>d.set([p.x,p.y,p.z,p.s*2],i*4));gl.useProgram(DP.p);gl.uniformMatrix4fv(DP.u.uVP,false,vp);
  const vpH=gl.getParameter(gl.VIEWPORT)[3];gl.uniform1f(DP.u.uH,vpH*1.2);gl.bindBuffer(gl.ARRAY_BUFFER,DB);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(DP.a.aP);gl.vertexAttribPointer(DP.a.aP,4,gl.FLOAT,false,0,0);gl.drawArrays(gl.POINTS,0,PART.length);gl.disableVertexAttribArray(DP.a.aP);}
 gl.depthMask(true);gl.disable(gl.BLEND);}
window.__AFTERSEA=(vp,eye,T)=>{if(SVCH.ready)afterSea(vp,eye,T);};
// ---- the camera in the water: looks at the swimmer at the surface and stays above the waves ----
let camPrev=null;const camHook=(eye,tg,fp)=>{let o=camPrev?camPrev(eye,tg,fp):null;let e=o?o[0]:eye,t=o?o[1]:tg;
 if(SW.w>.02){const k=SW.w;t=[t[0],lerp(t[1],SW.shc+.25,k),t[2]];e=[e[0],Math.max(e[1],lerp(e[1],SW.shc+1.0,k*.6),SW.shc+.8),e[2]];}return o||SW.w>.02?[e,t]:null;};
const camKeep=()=>{if(window.__CAM!==camHook){camPrev=window.__CAM||null;window.__CAM=camHook;}};
window.__swim=SW;

// ---- per frame: speed and heading from the walker's own motion, gait phase advanced by distance so the feet don't slide ----
function animate(T,dt){const fp=H.fp;if(SW.on){ME.yaw=SW.yaw;chInst=0;}
  if(ME.act){const A=ME.act;A.t+=dt;if(!A.fired&&A.t>=A.hit*A.dur){A.fired=1;try{A.cb&&A.cb();}catch(e){console.warn(e);}}if(A.t>=A.dur){ME.act=null;}
    if(A.face){const d=angDiff(Math.atan2(A.face[0]-fp.x,A.face[1]-fp.z)-ME.yaw);ME.yaw+=xcl(d,-6*dt,6*dt);}chInst=0;}
  if(ME.hold){ /* the arm carrying the axe stays a little bent */ }
  ME.spd+=(chInst-ME.spd)*Math.min(dt*8,1);chInst=0;const spd=ME.spd;
  const tw=ss(.12,.7,spd),trb=ss(2.5,4.6,spd);ME.wb+=(tw-ME.wb)*Math.min(1,dt*(tw>ME.wb?3:3.5));ME.rb+=(trb-ME.rb)*Math.min(1,dt*2.2);
  if(dir!==null&&spd>.05){const d=angDiff(dir-ME.yaw);const rate=xl(4,6,ME.rb);ME.yaw+=xcl(d,-rate*dt,rate*dt);ME.headLead+=(xcl(d*.9,-.5,.5)*ME.wb-ME.headLead)*Math.min(1,dt*3);}
  else ME.headLead*=Math.max(0,1-dt*3);
  const yr=angDiff(ME.yaw-ME.lastYaw)/Math.max(dt,1e-3);ME.lastYaw=ME.yaw;
  ME.turnLean+=(-xcl(yr,-2.5,2.5)*xl(.02,.08,ME.rb)*ME.wb-ME.turnLean)*Math.min(1,dt*3);
  if(ME.wb>.02){const L=Lof(ME.rb);let rate=spd/Math.max(L*xl(1,1.22,ME.rb),.3);if(ME.wb<.6)rate=Math.max(rate,ME.wb*.6);if(!fp.ground)rate*=.25;ME.ph=(ME.ph+rate*dt)%1;}
  const r=pose2(T);let W=fk(r,[0,0,0],ME.yaw);
  const base=fp.y-H.EYE,g0=heightAt(fp.x,fp.z);const gAt=(x,z)=>base+xcl(heightAt(fp.x+x,fp.z+z)-g0,-.35,.35);
  const SF=xl(GW.SF,GR.SF,ME.rb);const uL=ME.ph,uR=(ME.ph+.5)%1;const still=ME.wb<.05;const stL=uL<SF||still,stR=uR<SF||still;
  let need=-1e9;for(const sd of ['Left','Right']){if(!(sd==='Left'?stL:stR))continue;const c=contacts(W,sd);
    for(const q of [c.h,c.b,c.e])need=Math.max(need,gAt(q[0],q[2])-q[1]);}
  if(!fp.ground){if(ME.y===null)ME.y=base;ME.y=base+xl(ME.y-base,0,Math.min(1,dt*6));let low=1e9;for(const sd of ['Left','Right']){const c=contacts(W,sd);for(const q of [c.h,c.b,c.e])low=Math.min(low,q[1]);}ME.y=Math.max(ME.y,base-low);ME.air=false;}
  else if(need>-1e8){ME.y=need;ME.air=false;ME.vy=0;}
  else{if(!ME.air){ME.air=true;ME.vy=xl(.6,1.25,ME.rb);}ME.vy-=9.8*dt;ME.y+=ME.vy*dt;let low=1e9;for(const sd of ['Left','Right']){const c=contacts(W,sd);for(const q of [c.h,c.b,c.e])low=Math.min(low,q[1]+ME.y-gAt(q[0],q[2]));}if(low<0)ME.y-=low;}
  if(ME.gp!=null){const pit=K(GP.pitch,ME.gp),hy=LR[JI.Hips][13];const R1=M4.mul(M4.Ry(ME.yaw),M4.mul(M4.T(0,hy,0),M4.mul(M4.Rx(pit),M4.T(0,-hy,0))));
    const Wl=fk(r,[0,0,0],0).map(m=>M4.mul(R1,m));let mn=1e9;for(const m of Wl)mn=Math.min(mn,m[13]);
    const g=heightAt(fp.x,fp.z);const pad=xl(.09,.0,ss(.5,.62,ME.gp));ME.y=g-mn+pad;W=Wl.map(m=>M4.mul(M4.T(fp.x,ME.y,fp.z),m));}
  else W=fk(r,[fp.x,ME.y,fp.z],ME.yaw);W=swimBlend(W,T,dt);const B=new Float32Array(NJ*16);for(let j=0;j<NJ;j++)B.set(M4.mul(W[j],IWR[j]),j*16);SVCH.B=B;SVCH.W=W;SVCH.JI=JI;{const hb=JI.Head*16,m=B.subarray(hb,hb+16),e=REST[JI.Head];const ep=[e[0],e[1]+.075,e[2]+.1];
    SVCH.eye={p:[m[0]*ep[0]+m[4]*ep[1]+m[8]*ep[2]+m[12],m[1]*ep[0]+m[5]*ep[1]+m[9]*ep[2]+m[13],m[2]*ep[0]+m[6]*ep[1]+m[10]*ep[2]+m[14]],f:[m[8],m[9],m[10]],u:[m[4],m[5],m[6]]};}return [B,W];}
const angDiff=a=>Math.atan2(Math.sin(a),Math.cos(a));
SVCH.draw=(vp,eye,T,dt)=>{camKeep();const [B,W]=animate(T,Math.max(dt,1e-3));
  gl.useProgram(P.p);gl.uniformMatrix4fv(P.u.uVP,false,vp);gl.uniformMatrix4fv(P.u.uM,false,M4.I());gl.uniformMatrix4fv(uB,false,B);gl.uniform3fv(P.u.uSun,H.SUN);gl.uniform3fv(P.u.uCam,eye);gl.activeTexture(gl.TEXTURE0);
  for(const [m,tx,ey] of [[CM.body,TX.body,0],[CM.eyes,TX.eye,1]]){gl.uniform3fv(P.u.uMn,m.mn);gl.uniform3fv(P.u.uMx,m.mx);gl.bindTexture(gl.TEXTURE_2D,tx);gl.uniform1i(P.u.uTx,0);if(P.u.uEyeM)gl.uniform1f(P.u.uEyeM,ey);
    for(const [n,b,s,t,nm] of [['aP',m.p,3,gl.UNSIGNED_SHORT,true],['aN',m.n,3,gl.BYTE,true],['aU',m.u,2,gl.UNSIGNED_SHORT,true],['aJ',m.j,4,gl.UNSIGNED_BYTE,false],['aW',m.w,4,gl.UNSIGNED_BYTE,true]]){const l=P.a[n];if(l===undefined||l<0)continue;gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,t,nm,n==='aN'?4:0,0);}
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.i);gl.drawElements(gl.TRIANGLES,m.t*3,m.it,0);}
  for(const k in P.a)gl.disableVertexAttribArray(P.a[k]);
  // soft contact shadows: one under the body, one under each foot fading as it lifts
  if(SW.w>.3||heightAt(H.fp.x,H.fp.z)<-.6)return;
  const fp=H.fp,g=heightAt(fp.x,fp.z),base=fp.y-H.EYE,air=Math.max(base-g,0);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-2,-8);
  gl.useProgram(SP.p);gl.uniformMatrix4fv(SP.u.uVP,false,vp);gl.bindBuffer(gl.ARRAY_BUFFER,Q);gl.enableVertexAttribArray(SP.a.aQ);gl.vertexAttribPointer(SP.a.aQ,2,gl.FLOAT,false,0,0);gl.uniform1f(SP.u.uY,ME.yaw);
  gl.uniform3f(SP.u.uC,fp.x,g+.03,fp.z);gl.uniform2f(SP.u.uR,.4+air*.15,.4+air*.15);gl.uniform1f(SP.u.uA,.32/(1+air*1.5));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  for(const sd of ['Left','Right']){const c=contacts(W,sd);const x=c.mid[0],z=c.mid[2],gh=heightAt(x,z),h=Math.max(0,Math.min(c.h[1],c.b[1])-(base+gh-g));
    gl.uniform3f(SP.u.uC,x,gh+.035,z);gl.uniform2f(SP.u.uR,.09*(1+h*2),.17*(1+h*2));gl.uniform1f(SP.u.uA,.5*Math.max(0,1-h*6)/(1+air*2));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
  gl.disableVertexAttribArray(SP.a.aQ);gl.disable(gl.POLYGON_OFFSET_FILL);gl.depthMask(true);gl.disable(gl.BLEND);};
window.__sv={ME,SVCH,gp:p=>{ME.gp=p;},act:(type,dur,hit,cb,face)=>{ME.act={type,t:0,dur,hit,cb,face,fired:0};},busy:()=>!!ME.act};}
let svFail=0,svHold=0;window.__svStat=()=>SVCH.ready?(svFail?'الشخصية: أخطاء '+svFail+' ('+(window.__svErr||'')+')':'الشخصية: جاهزة'):(window.__svErr?'الشخصية: خطأ ('+window.__svErr+')':'الشخصية: تحميل…');
H.setDraw((vp,eye,T,dt)=>{if(SVCH.ready&&T>=svHold){try{SVCH.draw(vp,eye,T,dt);return;}catch(e){console.warn('survivor draw',e);window.__svErr=String(e&&e.message||e).slice(0,60);svFail++;svHold=T+1;if(svFail>8)SVCH.ready=false;}}oldDraw(vp,eye,T,dt);});
if(window.SURVIVOR){try{build();}catch(e){window.__svErr=String(e&&e.message||e).slice(0,60);console.warn('survivor build failed',e);}}else{const s=document.createElement('script');s.src='survivor_data.js?v=21';s.onload=()=>{try{build();}catch(e){window.__svErr=String(e&&e.message||e).slice(0,60);console.warn('survivor build failed',e);}};s.onerror=()=>{window.__svErr='ملف الشخصية لم يُحمَّل';};document.head.appendChild(s);}
})();
