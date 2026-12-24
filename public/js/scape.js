// What a place sounds like underfoot and all round you; and water cold enough to kill.
import {THREE,V3,R,U,clamp,lerp,damp,smooth,rng,dist2,emit} from './util.js';
import {A} from './assets.js';
import {geo} from './build.js';
import {G} from './core.js';
import {Audio} from './audio.js';
import {PLACES as P} from './places.js';
import {swellAt} from './water.js';
const S=Math.sin,C=Math.cos,TAU=Math.PI*2;
// ---- underfoot ----------------------------------------------------------------------------------------------------------
export function groundSounds(w){w.surface=p=>{const h=w.terrain.height(p.x,p.z);if(p.y>h+.16)return p.y>h+.5&&w.rockAt?.(p)?'stone':'plank';const F=P.frostmere;if(dist2(p.x,p.z,F.x,F.z)<F.r-3)return 'ice';const a=w.air(p.x,p.z);if(a.snow>.42)return 'snow';if(a.sand>.45)return 'dune';const k=near(p);if(k=='town')return 'stone';if(w.levelAt&&w.paveAt?.(p.x,p.z)>.4)return 'gravel';const b=w.biome(p.x,p.z);return b==6||b==7?'gravel':w.terrain.slope(p.x,p.z)>.75?'stone':b==1||b==8||h<1?'step':'grass'}}
let nt=0,nk=null;const near=p=>{if(G.time-nt>.5||G.time<nt){nt=G.time;nk=null;for(const k in P){const q=P[k];if(/town|village/.test(q.kind)&&dist2(q.x,q.z,p.x,p.z)<q.r*(q.kind=='town'?.8:.45)){nk=q.kind=='town'?'town':'village';break}}}return nk};
// ---- the cold ------------------------------------------------------------------------------------------------------------
let floes=null,fz=null,over=null,said=0,shT=0,brT=0;
export function setFloes(w){const r=rng(3301),L=[],F=P.frostmere;const T=w.terrain;
  for(let t=0;t<26000&&L.length<420;t++){const x=r.range(-1600,1600),z=r.range(-1700,1600);if(w.air(x,z).snow<.45||dist2(x,z,F.x,F.z)<F.r+6)continue;const lv=w.sea(x,z),d=lv-T.height(x,z);if(d<.5||d>9)continue;const s=r.range(.5,1)*Math.min(2.1,.55+d*.6);let ok=1;for(let i=0;i<6&&ok;i++)if(lv-T.height(x+S(i*1.05)*s*1.25,z+C(i*1.05)*s*1.25)<.28)ok=0;if(!ok||w.ground(x,z,lv+4)>lv-.2||L.some(q=>dist2(q.x,q.z,x,z)<(q.s+s)*1.15))continue;L.push({x,z,s,lv,a:r()*TAU,k:r()*TAU,y:lv,dx:0,dz:0})}
  const g=new THREE.InstancedMesh((()=>{const g=geo.rough(geo.cyl(1,.9,.34,9),.1,2.2);const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){const y=g.attributes.position.getY(i),k=y>0?1:.55;c[i*3]=.86*k;c[i*3+1]=.95*k;c[i*3+2]=k}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g})(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35,flatShading:true}),Math.max(1,L.length));g.count=L.length;g.receiveShadow=true;g.frustumCulled=false;w.root.add(g);const M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();floes={L,g,M,q,e};fz=w;L.forEach((f,i)=>{put(f,i);f.col=w.circle(f.x,f.z,f.s*.9,f.lv-.6,f.lv+.3,{nocam:1})});g.instanceMatrix.needsUpdate=true}
const v3=V3(),s3=V3();function put(f,i){const {M,q,e,g}=floes;e.set(S(f.k*1.3)*.05,f.a,C(f.k)*.05);q.setFromEuler(e);M.compose(v3.set(f.x+f.dx,f.y-.12,f.z+f.dz),q,s3.set(f.s,1,f.s*.86));g.setMatrixAt(i,M)}
let fi=0;function stepFloes(dt){const F=floes,p=G.cam.position;let ch=0;for(let i=0;i<F.L.length;i++){const f=F.L[i],d=dist2(f.x,f.z,p.x,p.z);if(d>130&&(i+fi)%40)continue;if(d>420)continue;f.k+=dt*.9;const y=f.lv+(d<130?swellAt(f.x,f.z,f.lv-fz.terrain.height(f.x,f.z),d)*.8:0);f.y=damp(f.y,y,4,dt);f.a+=dt*.02*S(f.k*.2);put(f,i);ch=1}fi++;if(ch)F.g.instanceMatrix.needsUpdate=true}
export const cold=()=>G.hero?.cold||0;
function freeze(dt){const h=G.hero,w=G.zone,p=h.pos;let c=h.cold||0;const a=w.air?w.air(p.x,p.z).snow:0,lv=w.sea?w.sea(p.x,p.z):-99,deep=h.swim?1:lv>-50&&p.y<lv-.25&&!h.air?clamp((lv-p.y)/1.1)*.55:0,icy=smooth(.25,.5,a);
  const fire=c>0&&(w.lights||[]).some(l=>l.fire&&dist2(l.x,l.z,p.x,p.z)<6);const res=G.st.imm?.has?.('Frost')?0:G.st.res?.has?.('Frost')?.45:1;
  if(icy>0&&deep>0&&G.mode=='play'&&!h.dead){c+=dt*icy*deep*res/10;if(!said){said=1;emit('toast','The water is freezing. Get out and get to a fire.')}if(h.swim&&!h.wasCold)Audio.sfx('gasp',null,.8);h.wasCold=1}else{c-=dt/(fire?3.5:near(p)?9:a>.4?30:14);h.wasCold=0}
  c=clamp(c,0,1.02);if(c<=0)said=0;h.cold=c;
  if(c>.3&&(shT-=dt)<0){shT=lerp(5,1.6,c);Audio.sfx('shiver',null,.35+c*.4)}
  if(c>=1&&!h.dead&&G.mode=='play'){h.frT=(h.frT||0)-dt;if(h.frT<0){h.frT=.9;h.hurt(G.st.hpMax*.05+2,{t:'Frost',dot:1});if(R()<.3)emit('toast','You are freezing to death')}}
  // breath on the air
  if((a>.4||c>.2)&&!h.swim&&(brT-=dt)<0&&!h.dead&&G.mode!='menu'){brT=h.sprinting?1.1:2.9;const q=h.actor.world?.('Head')||V3(p.x,p.y+1.6,p.z);G.fx.p(q.x+S(h.yaw)*.18,q.y+.03,q.z+C(h.yaw)*.18,{c:'#dfe8f0',size:.16,grow:2.6,life:1.1,i:.35,soft:1,vx:S(h.yaw)*.5,vy:.15,vz:C(h.yaw)*.5})}
  // ice creeping in at the edge of sight
  if(c>.02||over?.on){if(!over){over=document.createElement('div');over.id='rime';over.setAttribute('aria-hidden','true');{const c=document.querySelector('#gl')||document.querySelector('canvas');c.after(over)}}const o=G.mode=='play'||G.mode=='talk'?smooth(.04,1,c)*(c>=1?.9+.1*S(G.time*7):1):0;if(Math.abs(o-(over.o??-1))>.008){over.o=o;over.style.opacity=o.toFixed(3)}over.on=o>0}}
// ---- all round ---------------------------------------------------------------------------------------------------------
let T=[0,0,0,0,0,0,0,0];const every=(i,dt,a,b)=>{if((T[i]-=dt)<0){T[i]=R.range(a,b);return T[i]&&(T['x'+i]?1:(T['x'+i]=1,0))}return 0};
const round=(d0,d1,up=2)=>{const p=G.hero.pos,a=R()*TAU,d=R.range(d0,d1);return V3(p.x+S(a)*d,p.y+up,p.z+C(a)*d)};
function shore(p){const w=G.zone;for(let i=0;i<7;i++){const a=R()*TAU,d=R.range(8,42),x=p.x+S(a)*d,z=p.z+C(a)*d,h=w.terrain.height(x,z);if(h<0&&h>-3&&w.sea(x,z)<.2)return V3(x,.2,z)}return null}
export function stepScape(dt,clim){const z=G.zone,A_=Audio.amb,p=G.hero.pos;if(z.id=='world'){if(fz!=z){groundSounds(z);setFloes(z)}stepFloes(dt)}freeze(dt);if(!A_)return;const cine=G.cine||G.mode!='play';
  if(z.id!='world'){A_.grit=A_.howl=0;if(z.realm=='dungeon'&&!z.inside&&!cine){if(every(0,dt,14,34))Audio.sfx(R.pick(z.dun?.mine?['groanw','rock','groanw','chain']:z.dun?.brick?['chain','groanw','stone','creak']:['rock','groanw','stone']),round(12,24,1),R.range(.25,.6),R.range(.7,1))}return}
  const a=z.air(p.x,p.z),b=z.biome(p.x,p.z),night=G.sky.isNight(),st=clim.storm,tw=near(p),wood=b==0||b==1||b==3||b==4||b==8;
  A_.grit=a.sand*(.35+1.4*st)*(.5+.8*clim.gust);A_.howl=Math.max(a.sand*st,a.snow*(.18+.9*st))*(.4+.8*clim.gust);if(cine)return;
  if(a.sand>.5&&clim.gust>.55&&every(1,dt,3.5,9))Audio.sfx('grit',null,.3+.5*st);
  if((a.snow>.4||p.y>70)&&every(2,dt,7,17))Audio.sfx('gust',round(10,26,4),.6+.4*st,R.range(.75,1.2));
  if(wood&&a.sand<.3&&every(3,dt,5,13))Audio.sfx('rustle',round(6,16,4),.5,R.range(.8,1.15));
  if(night&&wood&&!tw&&every(4,dt,18,46))Audio.sfx('hoot',round(16,34,6),.55,R.range(.88,1.1));
  if(!night&&wood&&!tw&&a.snow<.4&&every(4,dt,20,50))Audio.sfx('knock',round(16,32,6),.5,R.range(.85,1.15));
  if(!night&&(b==2||b==5&&st<.2)&&every(5,dt,8,19))Audio.sfx('cicada',round(8,22,.5),.35,R.range(.9,1.08));
  if(every(6,dt,3.2,6)){const q=shore(p);if(q)Audio.sfx('wave',q,.75,R.range(.75,1.15))}
  if(tw&&every(7,dt,night?14:4,night?34:10))Audio.sfx(night?R.pick(['bark','shut','bark']):R.pick(['murmur','murmur','shut','clang','murmur']),round(9,20,1),night?.3:.34,R.range(.85,1.2));
  if(a.snow>.55&&!tw&&every(0,dt,24,60))Audio.sfx('crack',round(22,44,0),.6,R.range(.6,1))}
