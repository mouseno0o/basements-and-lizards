// The shapes of the small animals. Everything is lofted along a line, coloured per corner, and every corner knows which limb it belongs to,
// so that one drawing of a kind can show forty of them, each with its own stride.
import {THREE,U,patch,noise,clamp,lerp} from './util.js';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
const PI=Math.PI,TAU=PI*2,C=h=>new THREE.Color(h);
// part kinds: 0 body, 1 leg (w: when in the stride), 2 neck and head (w: how much it bends), 3 tail, 4 open wing, 5 folded wing, 6 what wriggles
function loft(R,o={}){const n=o.n||10,P=[],K=[],W=[],I=[],L=R.length,pt=o.p||0,pv=o.pv||[0,0],c=o.c,e=[];
  for(let i=0;i<L;i++){const a=R[Math.max(0,i-1)],b=R[Math.min(L-1,i+1)],q=R[i];let ty=b[1]-a[1],tz=b[2]-a[2],l=Math.hypot(ty,tz)||1;ty/=l;tz/=l;e.push([tz,-ty]);
    for(let j=0;j<n;j++){const t=j/n*TAU,cs=Math.cos(t),sn=Math.sin(t);P.push(q[0]+cs*q[3],q[1]+sn*q[4]*tz,q[2]-sn*q[4]*ty);const u=i/(L-1),k=c(u,sn,cs,q);K.push(k.r,k.g,k.b);W.push(pt,pv[0],pv[1],o.w!=null?(typeof o.w=='function'?o.w(u):o.w):1)}}
  for(let i=0;i<L-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;I.push(a,b,a+n,b,b+n,a+n)}
  for(const [i,s] of [[0,1],[L-1,-1]]){const k=P.length/3,q=R[i];P.push(q[0],q[1],q[2]);const x=c(i/(L-1),0,0,q);K.push(x.r,x.g,x.b);W.push(pt,pv[0],pv[1],o.w!=null?(typeof o.w=='function'?o.w(i/(L-1)):o.w):1);for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;s>0?I.push(k,b,a):I.push(k,a,b)}}
  return make(P,K,W,I)}
function make(P,K,W,I){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setAttribute('aP',new THREE.Float32BufferAttribute(W,4));g.setIndex(I);g.computeVertexNormals();return g}
// a flat vane of feathers: outline points [x,y,z], first one is the root
function vane(L,c,p,pv,w){const P=[],K=[],W=[],I=[];L.forEach((q,i)=>{P.push(...q);const k=c(i/(L.length-1),q);K.push(k.r,k.g,k.b);W.push(p,pv[0],pv[1],w?w(q):1)});for(let i=1;i<L.length-1;i++)I.push(0,i,i+1);return make(P,K,W,I)}
const mir=g=>{const h=g.clone(),p=h.attributes.position,i=h.index.array;for(let k=0;k<p.count;k++)p.setX(k,-p.getX(k));for(let k=0;k<i.length;k+=3){const t=i[k];i[k]=i[k+1];i[k+1]=t}h.computeVertexNormals();return h};
const ball=(x,y,z,r,c,o={})=>loft([[x,y,z-r,r*.12,r*.12],[x,y,z-r*.75,r*.66,r*.66],[x,y,z,r,r],[x,y,z+r*.75,r*.66,r*.66],[x,y,z+r,r*.12,r*.12]],{n:o.n||7,c:()=>c,...o});
// coat: back colour, flank, belly; darker and lighter hairs
const coat=(b,f,v,k=.16)=>{b=C(b);f=C(f);v=C(v);const o=C(0);return (u,s,c,q)=>{const n=noise(q[2]*60+c*3,q[1]*60+s*4);o.copy(s>0?f:f).lerp(b,clamp(s*1.2));if(s<0)o.lerp(v,clamp(-s*1.7-.35));return o.multiplyScalar(1+n*k+s*.08)}};
const both=(f,a)=>[f(1,0),f(-1,a)];
// ---- furred ----
function squirrel(p){const c=coat(p[0],p[1],p[2]),G=[];
  G.push(loft([[0,.075,-.115,.012,.012],[0,.082,-.1,.036,.038],[0,.088,-.06,.052,.058],[0,.09,0,.045,.05],[0,.096,.05,.038,.043],[0,.108,.085,.03,.034],[0,.12,.1,.022,.026]],{n:12,c}));
  G.push(loft([[0,.112,.075,.02,.022],[0,.126,.105,.03,.031],[0,.134,.135,.034,.033],[0,.13,.165,.026,.024],[0,.122,.19,.013,.012],[0,.12,.198,.004,.004]],{n:10,c,p:2,pv:[.11,.08]}));
  for(const s of [1,-1]){G.push(ball(s*.027,.143,.156,.0068,C('#0a0705'),{n:6,p:2,pv:[.11,.08]}));G.push(loft([[s*.022,.156,.128,.011,.006],[s*.027,.174,.124,.008,.005],[s*.03,.196,.118,.0015,.0015]],{n:6,c:u=>C(p[0]).multiplyScalar(lerp(1,.6,u)),p:2,pv:[.11,.08]}))}
  G.push(ball(0,.123,.2,.005,C('#1a0f0c'),{n:5,p:2,pv:[.11,.08]}));
  for(const s of [1,-1]){G.push(loft([[s*.028,.09,.055,.014,.016],[s*.03,.05,.062,.009,.01],[s*.03,.014,.068,.007,.008],[s*.03,.005,.085,.008,.005],[s*.03,.004,.098,.003,.002]],{n:7,c,p:1,pv:[.085,.055],w:s>0?0:.5}));
    G.push(loft([[s*.034,.085,-.06,.022,.034],[s*.042,.05,-.05,.018,.028],[s*.042,.02,-.07,.009,.012],[s*.042,.006,-.055,.008,.006],[s*.042,.005,-.015,.007,.004]],{n:7,c,p:1,pv:[.08,-.065],w:s>0?3.3:3.8}))}
  const tl=C(p[3]),tp=C(p[4]);G.push(loft([[0,.085,-.108,.012,.012],[0,.1,-.14,.03,.026],[0,.15,-.172,.046,.036],[0,.21,-.178,.052,.042],[0,.265,-.168,.05,.042],[0,.302,-.178,.042,.036],[0,.31,-.215,.026,.026],[0,.295,-.238,.006,.008]],{n:10,p:3,pv:[.09,-.11],w:u=>u,c:(u,s,cs,q)=>tl.clone().lerp(tp,Math.pow(Math.abs(cs),2)*.8+.12*(noise(q[1]*90,s*7)+1))}));
  return mergeGeometries(G)}
function rabbit(p){const c=coat(p[0],p[1],p[2],.13),G=[],H={p:2,pv:[.17,.1]};
  G.push(loft([[0,.11,-.19,.02,.02],[0,.12,-.17,.065,.07],[0,.135,-.1,.09,.1],[0,.135,-.01,.08,.09],[0,.145,.07,.062,.07],[0,.165,.115,.045,.05],[0,.175,.13,.03,.034]],{n:12,c}));
  G.push(loft([[0,.17,.09,.03,.035],[0,.2,.13,.05,.05],[0,.208,.17,.052,.05],[0,.198,.21,.036,.036],[0,.19,.24,.02,.02],[0,.188,.25,.005,.005]],{n:10,c,...H}));
  for(const s of [1,-1]){G.push(ball(s*.043,.215,.185,.0095,C(p[4]||'#120a06'),{n:6,...H}));const e=C(p[0]),t=C(p[3]);G.push(loft([[s*.02,.245,.145,.014,.009],[s*.028,.3,.125,.021,.008],[s*.034,.36,.1,.019,.007],[s*.036,.405,.082,.003,.002]],{n:7,c:(u,sn)=>e.clone().lerp(t,sn<-.2?.55:u>.8?.4:0),...H}));
    G.push(loft([[s*.04,.14,.09,.02,.026],[s*.042,.075,.1,.014,.016],[s*.042,.02,.105,.012,.013],[s*.042,.01,.135,.012,.008],[s*.042,.008,.15,.004,.003]],{n:7,c,p:1,pv:[.13,.09],w:s>0?0:.35}));
    G.push(loft([[s*.06,.13,-.1,.036,.062],[s*.074,.075,-.08,.03,.048],[s*.072,.025,-.1,.014,.016],[s*.072,.012,-.06,.014,.01],[s*.072,.009,.02,.012,.006]],{n:8,c,p:1,pv:[.12,-.1],w:s>0?3.3:3.6}))}
  G.push(ball(0,.14,-.2,.034,C('#f4efe6'),{n:7}));G.push(ball(0,.192,.25,.007,C('#c08a80'),{n:5,...H}));return mergeGeometries(G)}
// ---- feathered ----
// o: L half length, r girth, y height of the middle, colours by where, neck [height, forward], beak [length, width, colour], wing span
function bird(o){const G=[],{L,r,y}=o,cb=C(o.back),cv=C(o.belly),cc=C(o.breast||o.belly),t=C(0);const body=(u,s,c,q)=>{const n=noise(q[2]*(9/L)+c*2,s*3+q[1]*(5/L));t.copy(cv).lerp(cb,clamp(s*1.5+.45));if(u>.62)t.lerp(cc,clamp((u-.62)*4)*clamp(1-s*.9));return t.multiplyScalar(1+n*(o.fleck??.1))};
  const up=o.rise||0;G.push(loft([[0,y+r*.35-up*.6,-L,r*.14,r*.12],[0,y+r*.2-up*.45,-L*.78,r*.5,r*.42],[0,y-up*.2,-L*.35,r*.9,r*.86],[0,y,L*.1,r,r],[0,y+r*.12+up*.4,L*.5,r*.82,r*.86],[0,y+r*.42+up*.7,L*.78,r*.5,r*.54],[0,y+r*.6+up,L*.86,r*.2,r*.22]],{n:12,c:body}));
  const [nh,nf]=o.neck,hr=o.head,by=y+r*.45+up*.7,bz=L*.7,hy=by+nh,hz=bz+nf,H={p:2,pv:[by,bz]},hc=C(o.hood||o.back),nc=C(o.nape||o.hood||o.back),rc=o.ring&&C(o.ring);
  G.push(loft([[0,by-r*.15,bz-r*.1,r*.52,r*.5],[0,lerp(by,hy,.33),lerp(bz,hz,.2),lerp(r*.4,hr,.5),lerp(r*.42,hr,.5)],[0,lerp(by,hy,.62),lerp(bz,hz,.42),hr*.82,hr*.8],[0,lerp(by,hy,.86),lerp(bz,hz,.66),hr*.9,hr*.9],[0,hy,hz-hr*.1,hr,hr*1.02],[0,hy+hr*.05,hz+hr*.6,hr*.8,hr*.78],[0,hy-hr*.08,hz+hr*1.02,hr*.36,hr*.36]],{n:10,...H,w:u=>clamp(u*1.5),c:(u,s,c,q)=>rc&&u>.14&&u<.36?rc:(u<.36?t.copy(cc).lerp(nc,u*2):t.copy(hc)).multiplyScalar(1+.12*s+noise(q[1]*80,c*3)*.07)}));
  const [bl,bw,bc]=o.beak,kc=C(bc),bd=o.flat?.35:.8;G.push(loft([[0,hy-hr*.1,hz+hr*.8,bw,bw*(o.flat?.7:.95)],[0,hy-hr*.16,hz+hr*.95+bl*.5,bw*(o.flat?1:.6),bw*bd*.6],[0,hy-hr*(o.hook?.42:.2),hz+hr*.95+bl,bw*(o.flat?.8:.12),bw*.14]],{n:7,...H,c:u=>t.copy(kc).multiplyScalar(1-u*.15)}));
  for(const s of [1,-1])G.push(ball(s*hr*.8,hy+hr*.18,hz+hr*.4,hr*.17,C(o.eye||'#0c0806'),{n:5,...H}));
  // tail
  const tc=C(o.tail||o.back),tl=o.tl||L*.6,tw=o.tw||r*.6;for(const s of [1,-1])G.push(vane([[0,y+r*.3-up*.6,-L*.8],[0,y+r*.35-up*.6-tl*.12,-L-tl],[s*tw*.7,y+r*.3-up*.6-tl*.14,-L-tl*.92],[s*tw*.6,y+r*.25-up*.5,-L*.82]],(u)=>t.copy(tc).multiplyScalar(1-.3*u).clone(),3,[y+r*.3,-L*.8],()=>.8));
  // wings shut
  const wc=C(o.wing||o.back),wt=C(o.tip||o.wing||o.back),bar=o.bar&&C(o.bar);const fold=loft([[r*.72,y+r*.5+up*.35,L*.52,r*.1,r*.25],[r*.96,y+r*.28+up*.2,L*.2,r*.16,r*.68],[r*.9,y+r*.22-up*.2,-L*.35,r*.15,r*.6],[r*.55,y+r*.32-up*.5,-L*.9,r*.09,r*.28],[r*.24,y+r*.4-up*.7,-L*1.2,r*.03,r*.06]],{n:8,p:5,pv:[y,0],c:(u,s,cs,q)=>(bar&&u>.35&&u<.6&&s<-.15?t.copy(bar):t.copy(wc).lerp(wt,smooth01(u*1.1-.2))).multiplyScalar(1+noise(q[2]*(26/L),s*3)*.14)});G.push(fold,mir(fold));
  // wings open: an arm with a trailing edge of quills
  const S=o.span,ch=o.chord||S*.42,sy=y+r*.55,sz=L*.3,E=[];const N=7;for(const [a,b,k] of [[0,.45,0],[.45,1,1]]){const P=[],K=[],W=[],I=[];for(let i=0;i<=N;i++){const u=lerp(a,b,i/N),x=r*.6+u*S,lead=sz+Math.sin(u*PI*.8)*ch*.18-(u>.5?(u-.5)*ch*.55:0),wd=ch*(1-Math.pow(u,2.6)*.82)*(1+(i%2)*.06*k);for(const [f,z] of [[0,lead],[.45,lead-wd*.45],[1,lead-wd]]){P.push(x,sy+Math.sin(u*2.2)*S*.05-f*f*S*.015,z);t.copy(wc).lerp(wt,clamp(f*.55+u*u*.75)).multiplyScalar(1+(i%2?.05:-.05)*f);if(bar&&u<.5&&f>.4&&f<1)t.copy(bar);K.push(t.r,t.g,t.b);W.push(4,sy,r*.4,u)}}for(let i=0;i<N;i++)for(let j=0;j<2;j++){const q=i*3+j;I.push(q,q+3,q+1,q+1,q+3,q+4)}E.push(make(P,K,W,I))}
  for(const e of E)G.push(e,mir(e));
  // legs
  if(o.leg){const lc=C(o.legc||'#4a4038'),h=o.leg,w=h*.09+.0015;for(const s of [1,-1]){G.push(loft([[s*r*.38,y-r*.5,-L*.05,w*1.8,w*1.8],[s*r*.4,h*.45,-L*.1,w,w],[s*r*.4,w,0,w,w]],{n:5,c:()=>lc,p:1,pv:[y-r*.5,-L*.05],w:s>0?0:PI}));const f=o.web?h*.55:h*.5;G.push(vane(o.web?[[s*r*.4,w*.6,-w],[s*r*.4-f*.5,w*.5,f],[s*r*.4,w*.5,f*1.15],[s*r*.4+f*.5,w*.5,f]]:[[s*r*.4,w,-f*.6],[s*r*.4-f*.4,w*.5,f*.7],[s*r*.4,w,f*.1],[s*r*.4,w*.5,f],[s*r*.4+f*.05,w,f*.1],[s*r*.4+f*.4,w*.5,f*.7]],()=>lc,1,[y-r*.5,-L*.05],()=>s>0?0:PI))}}
  return mergeGeometries(G)}
const smooth01=x=>{x=clamp(x);return x*x*(3-2*x)};
function penguin(){const G=[],bk=C('#1c2430'),wh=C('#f2f0ea'),yl=C('#f0a828'),t=C(0),H={p:2,pv:[.62,.02]};
  G.push(loft([[0,.04,-.02,.05,.05],[0,.1,-.01,.13,.12],[0,.24,.01,.165,.16],[0,.4,.02,.155,.15],[0,.54,.02,.115,.115],[0,.63,.02,.08,.085]],{n:14,c:(u,s,c)=>t.copy(-s>.12+Math.abs(c)*.25?wh:bk).lerp(yl,u>.86&&-s>.2?.6:0)}));
  G.push(loft([[0,.6,.02,.08,.084],[0,.68,.03,.078,.08],[0,.76,.04,.082,.086],[0,.82,.04,.055,.06],[0,.845,.035,.012,.012]],{n:12,...H,c:(u,s,c)=>t.copy(bk).lerp(yl,u>.05&&u<.4&&Math.abs(c)>.6&&-s>-.3?.85:0)}));
  G.push(loft([[0,.755,.115,.022,.018],[0,.75,.16,.013,.011],[0,.738,.2,.003,.003]],{n:6,...H,c:u=>C(u>.4?'#2a2420':'#e08a3a')}));for(const s of [1,-1]){G.push(ball(s*.06,.778,.09,.009,C('#f8f4ea'),{n:5,...H}));G.push(ball(s*.063,.779,.094,.006,C('#080606'),{n:5,...H}));
   const w=loft([[s*.14,.54,.01,.012,.04],[s*.19,.42,0,.014,.05],[s*.215,.3,-.01,.012,.042],[s*.215,.2,-.015,.004,.012]],{n:8,p:4,pv:[.54,.13],w:.4,c:()=>bk});G.push(w);
   G.push(loft([[s*.06,.05,-.02,.03,.03],[s*.065,.02,.03,.04,.02],[s*.07,.012,.11,.045,.01],[s*.07,.01,.13,.02,.004]],{n:7,p:1,pv:[.08,-.02],w:s>0?0:PI,c:()=>C('#d88a3a')}))}return mergeGeometries(G)}
// ---- cold-blooded ----
function lizard(){const c=coat('#a8763e','#c89858','#ecd8ac',.4),G=[],W=[];const L=[[0,.028,-.3,.002,.002],[0,.03,-.22,.006,.006],[0,.034,-.14,.012,.011],[0,.038,-.08,.021,.017],[0,.042,-.02,.03,.022],[0,.043,.04,.03,.022],[0,.046,.08,.02,.017],[0,.05,.105,.026,.018],[0,.048,.135,.019,.013],[0,.044,.158,.004,.004]];
  G.push(loft(L,{n:9,p:6,pv:[0,0],w:u=>1-u*.8,c:(u,s,cs,q)=>{const k=c(u,s,cs,q);return s>.3&&Math.sin(q[2]*150)>.45?k.multiplyScalar(.55):k}}));
  for(const s of [1,-1]){G.push(ball(s*.02,.062,.115,.006,C('#140c08'),{n:5}));for(const [z,ph,b] of [[.06,s>0?0:PI,1],[-.045,s>0?PI:0,-1]])G.push(loft([[s*.022,.036,z,.009,.009],[s*.05,.038,z+b*.012,.006,.007],[s*.062,.012,z+b*.03,.005,.005],[s*.07,.004,z+b*.03+.012,.007,.002]],{n:5,c,p:1,pv:[.036,z],w:ph}))}
  return mergeGeometries(G)}
function tortoise(){const G=[],sk=coat('#7a6a48','#8a7a54','#b0a078',.25),a=C('#6a5228'),b=C('#b8944e'),t=C(0);
  {const P=[],K=[],W=[],I=[],n=20,m=7;for(let i=0;i<=m;i++){const u=i/m*PI*.5,r=Math.cos(u),h=Math.pow(Math.sin(u),.8);for(let j=0;j<n;j++){const q=j/n*TAU;P.push(Math.cos(q)*r*.15,.075+h*.115-(i==0?.02:0),Math.sin(q)*r*.19);const sc=noise(Math.cos(q)*r*2.6+9,Math.sin(q)*r*3.2);t.copy(a).lerp(b,smooth01(.5+sc*1.4)*(i==0?.3:1));K.push(t.r,t.g,t.b);W.push(0,0,0,0)}}for(let i=0;i<m;i++)for(let j=0;j<n;j++){const x=i*n+j,y=i*n+(j+1)%n;I.push(x,x+n,y,y,x+n,y+n)}G.push(make(P,K,W,I))}
  G.push(loft([[0,.055,-.17,.02,.01],[0,.05,-.1,.12,.02],[0,.05,.1,.12,.02],[0,.055,.17,.02,.01]],{n:10,c:()=>C('#a8905c')}));
  const H={p:2,pv:[.07,.15]};G.push(loft([[0,.075,.12,.026,.024],[0,.09,.18,.022,.021],[0,.11,.215,.027,.025],[0,.108,.25,.021,.019],[0,.1,.265,.004,.004]],{n:8,c:sk,...H}));for(const s of [1,-1]){G.push(ball(s*.023,.118,.23,.006,C('#0c0806'),{n:5,...H}));for(const [z,ph] of [[.11,s>0?0:PI],[-.12,s>0?PI:0]])G.push(loft([[s*.1,.07,z,.03,.032],[s*.13,.035,z+.01,.028,.03],[s*.135,.004,z+.015,.03,.034]],{n:7,c:sk,p:1,pv:[.07,z],w:ph}))}return mergeGeometries(G)}
function frog(){const c=coat('#4c7a2a','#6a9a3a','#e0dca8',.3),G=[];G.push(loft([[0,.03,-.055,.012,.01],[0,.036,-.035,.03,.024],[0,.045,0,.036,.03],[0,.052,.03,.032,.024],[0,.05,.052,.018,.012],[0,.048,.06,.004,.004]],{n:10,c}));
  for(const s of [1,-1]){G.push(ball(s*.02,.074,.028,.0095,C('#c8a03a'),{n:6}));G.push(ball(s*.026,.075,.031,.006,C('#0a0806'),{n:5}));G.push(loft([[s*.028,.04,.02,.01,.01],[s*.042,.018,.03,.006,.006],[s*.044,.003,.044,.009,.002]],{n:5,c,p:1,pv:[.04,.02],w:0}));G.push(loft([[s*.028,.036,-.03,.013,.016],[s*.056,.034,.0,.012,.014],[s*.05,.012,-.036,.007,.008],[s*.058,.003,.006,.011,.002]],{n:6,c,p:1,pv:[.036,-.03],w:3.1}))}return mergeGeometries(G)}
function butterfly(){const G=[],w=C('#ffffff'),d=C('#2a1c18');G.push(loft([[0,0,-.02,.002,.002],[0,0,0,.004,.004],[0,.001,.018,.002,.002]],{n:5,c:()=>d}));const up=[[0,.002,.01],[.03,.002,.035],[.05,.002,.028],[.046,.002,.008],[.02,.002,-.002]],lo=[[0,.002,.0],[.022,.002,-.003],[.036,.002,-.014],[.024,.002,-.034],[.004,.002,-.018]];for(const L of [up,lo]){const v=vane(L,(u,q)=>q[0]>.035?d.clone().lerp(w,.35):w,4,[.002,0],q=>q[0]*8);G.push(v,mir(v))}return mergeGeometries(G)}

const DUCK={L:.2,r:.088,y:.1,rise:.012,neck:[.1,.045],head:.036,beak:[.052,.018],flat:1,span:.36,chord:.15,leg:.05,legc:'#d8782a',web:1,tl:.06};
const FINCH={L:.062,r:.03,y:.052,rise:.012,neck:[.026,.01],head:.0205,beak:[.014,.006,'#5a4a3a'],span:.1,chord:.055,leg:.028,legc:'#6a5040',tl:.045,tw:.022,fleck:.12};
export const KIND={
 squirrel:()=>squirrel(['#7a4528','#96593a','#eadfcd','#7c4a2c','#c89268']),grey:()=>squirrel(['#6a6660','#857f76','#eae6de','#6a6660','#d4cec4']),
 rabbit:()=>rabbit(['#7a6044','#94785a','#ddd0bc','#c89888']),hare:()=>rabbit(['#eef2f6','#f4f6f8','#ffffff','#3a3638']),
 drake:()=>bird({...DUCK,back:'#8a8478',belly:'#b8b4aa',breast:'#4e2a1c',hood:'#0f5a3a',ring:'#f4f2ea',beak:[.052,.018,'#d8b438'],wing:'#7a7264',tip:'#4a443c',bar:'#2a4a9a',tail:'#e8e4da',fleck:.06}),
 hen:()=>bird({...DUCK,back:'#6a4c30',belly:'#b09068',breast:'#8a6844',hood:'#86663f',beak:[.05,.017,'#b8743a'],wing:'#5e4630',tip:'#3a2c20',bar:'#2a4a9a',tail:'#8a6c4a',fleck:.34}),
 duckling:()=>bird({L:.075,r:.04,y:.045,neck:[.04,.018],head:.024,beak:[.02,.009,'#7a5a3a'],flat:1,back:'#8a6a30',belly:'#f0d060',breast:'#f4d868',hood:'#e8c850',wing:'#8a6c34',span:.04,chord:.03,leg:.022,legc:'#8a6a3a',web:1,tl:.015,fleck:.2}),
 robin:()=>bird({...FINCH,back:'#6e5a42',belly:'#ece4d6',breast:'#d8622a',hood:'#7a5c40',wing:'#665240',tip:'#3e3228'}),
 tit:()=>bird({...FINCH,back:'#5a7a8a',belly:'#e8d868',breast:'#ecd85a',hood:'#4a74a8',ring:'#f0f0ec',wing:'#4e78a0',tip:'#2e4258',bar:'#e8e8e4'}),
 finch:()=>bird({...FINCH,back:'#8a6a4a',belly:'#d8ccb8',breast:'#b89c7c',hood:'#6e5238',ring:'#d8cfc0',wing:'#7a5a3c',tip:'#42301f',bar:'#e0d6c4',fleck:.3}),
 crow:()=>bird({L:.16,r:.066,y:.125,rise:.02,neck:[.05,.03],head:.04,beak:[.055,.013,'#1a1a1e'],back:'#262a34',belly:'#2a2d36',wing:'#20242e',tip:'#14161c',span:.42,chord:.18,leg:.07,legc:'#18181c',tl:.11,tw:.06,fleck:.2}),
 gull:()=>bird({L:.17,r:.062,y:.13,rise:.012,neck:[.05,.035],head:.038,beak:[.045,.011,'#e8b030'],hook:1,back:'#98a4ae',belly:'#f8f8f6',breast:'#fafaf8',hood:'#fbfbf9',wing:'#98a4ae',tip:'#20242a',tail:'#f4f4f2',span:.6,chord:.16,leg:.08,legc:'#d89a7a',web:1,tl:.08,tw:.05,fleck:.03}),
 vulture:()=>bird({L:.3,r:.13,y:.28,rise:.03,neck:[.12,.1],head:.05,beak:[.075,.019,'#d8c8a0'],hook:1,back:'#3a2c22',belly:'#5a4634',breast:'#d8ccb8',hood:'#c87a6a',wing:'#3e2f24',tip:'#17120f',span:1.25,chord:.5,leg:.16,legc:'#8a7a6a',tl:.2,tw:.14,fleck:.2}),
 penguin,lizard,tortoise,frog,butterfly};

const VERT=`attribute vec4 aP,aA;uniform float uTime;
void bend(inout vec3 p,inout vec3 n,vec2 pv,float a){float c=cos(a),s=sin(a);vec2 q=p.yz-pv;p.yz=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+pv;n.yz=vec2(c*n.y-s*n.z,s*n.y+c*n.z);}
void limb(inout vec3 p,inout vec3 n){float k=aP.x;if(k<.5)return;float sd=p.x<0.?-1.:1.;
 if(k<1.5){float t=clamp(aA.w-1.,0.,1.);/* feet tucked under the tail in flight */bend(p,n,aP.yz,sin(aA.x+aP.w)*aA.y*(1.-t)+t*1.35);}
 else if(k<2.5)bend(p,n,aP.yz,aA.z*aP.w);
 else if(k<3.5)bend(p,n,aP.yz,(sin(aA.x-.6)*.32*aA.y+.07*sin(uTime*1.7+instanceMatrix[3].x*3.))*aP.w);
 else if(k<4.5){float o=smoothstep(0.,1.,aA.w),a=(sin(aA.x)*aA.y+.1)*(.55+aP.w*.6)*sd;vec2 c0=vec2(aP.z*sd,aP.y);vec2 q=(p.xy-c0);p.z*=mix(.3,1.,o);q*=o;float c=cos(a),s=sin(a);p.xy=vec2(c*q.x-s*q.y,s*q.x+c*q.y)+c0;n.xy=vec2(c*n.x-s*n.y,s*n.x+c*n.y);if(o<.02)p=vec3(0.,aP.y,0.);}
 else if(k<5.5){float o=1.-smoothstep(.0,.4,aA.w);p=mix(vec3(0.,aP.y,p.z*.5),p,o);}
 else p.x+=sin(aA.x+p.z*22.)*.035*aA.y*aP.w;}`;
const inject=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+VERT)};
let mats=null;
export function faunaMats(){if(mats)return mats;const m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});m.defines={NO_SNOW:1};patch(m,'fauna',sh=>{inject(sh);sh.vertexShader=sh.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=normal,lp=position;limb(lp,objectNormal);').replace('#include <begin_vertex>','vec3 transformed=lp;')});
  const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});d.onBeforeCompile=sh=>{sh.uniforms.uTime=U.uTime;inject(sh);sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','vec3 lp=position,ln=vec3(0.,1.,0.);limb(lp,ln);vec3 transformed=lp;')};d.customProgramCacheKey=()=>'faunaD';return mats={m,d}}
