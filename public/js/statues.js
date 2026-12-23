// Statues cast from the people themselves: the same bodies, clothes and weapons, held in one pose and turned to bronze.
import {THREE,V3,noise,clamp} from './util.js';
import {makeHero} from './looks.js';
import {hold,shieldOn} from './weapons.js';
import {hands} from './strikes.js';
import {geo} from './build.js';
import {Builder} from './assets.js';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
const PI=Math.PI;
// what each of them would have wanted to be remembered doing
const POSE={
 torren:{cls:'swordsman',look:'iron',ups:[],w:'longsword',sh:'W_Shield_Round',clip:'Idle_Loop',r:[.26,2.08,.12],l:[-.2,.98,.3],aim:[-.08,1,.06],p:-.12},
 caleen:{cls:'cleric',look:'cloth',ups:[],w:'mace',clip:'Idle_FoldArms_Loop',r:[.34,1.34,-.06],l:[-.3,1.02,.06],aim:[.35,.75,-.6],p:-.08},
 ren:{cls:'rogue',look:'leather',ups:[],w:'lemmon_sapphire_dagger',clip:'Sword_Idle',r:[.3,1.02,.42],l:[-.16,1.42,.42],aim:[.1,.35,1],aim2:[-.5,.8,.35],p:.1}};
const bakeSkin=m=>{const g=m.geometry,P=g.attributes.position,N=g.attributes.normal,n=P.count,p=new Float32Array(n*3),q=new Float32Array(n*3),a=V3(),b=V3();for(let i=0;i<n;i++){a.fromBufferAttribute(P,i);b.fromBufferAttribute(N,i).multiplyScalar(.01).add(a);m.applyBoneTransform(i,a);m.applyBoneTransform(i,b);a.applyMatrix4(m.matrixWorld);b.applyMatrix4(m.matrixWorld);b.sub(a).normalize();p.set([a.x,a.y,a.z],i*3);q.set([b.x,b.y,b.z],i*3)}return [p,q,g.index]};
const bakeStill=m=>{const g=m.geometry,P=g.attributes.position,N=g.attributes.normal,n=P.count,p=new Float32Array(n*3),q=new Float32Array(n*3),a=V3(),nm=new THREE.Matrix3().getNormalMatrix(m.matrixWorld);for(let i=0;i<n;i++){a.fromBufferAttribute(P,i).applyMatrix4(m.matrixWorld);p.set([a.x,a.y,a.z],i*3);a.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();q.set([a.x,a.y,a.z],i*3)}return [p,q,g.index]};
// brown bronze where hands and weather rub it, green where the rain sits
const A0=new THREE.Color('#a87840'),A1=new THREE.Color('#8accb4'),A2=new THREE.Color('#ecba70');
function bronze([p,q,ix]){const n=p.length/3,c=new Float32Array(n*3),u=new Float32Array(n*2),C=new THREE.Color();for(let i=0;i<n;i++){const x=p[i*3],y=p[i*3+1],z=p[i*3+2],k=clamp(.42+noise(x*2.3+y*1.7,z*2.3-y*1.1)*.75+q[i*3+1]*.22);C.copy(A0).lerp(A1,k);if(k<.3)C.lerp(A2,(.3-k)*1.6);c.set([C.r,C.g,C.b],i*3);u[i*2]=x+z;u[i*2+1]=y}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(q,3));g.setAttribute('uv',new THREE.BufferAttribute(u,2));g.setAttribute('color',new THREE.BufferAttribute(c,3));if(ix)g.setIndex(Array.from(ix.array));else g.setIndex([...Array(n).keys()]);return g}
export function statue(id){const D=POSE[id],a=makeHero({id,cls:D.cls,ups:D.ups,race:'human',look:D.look,relics:{}});hold(a,D.w,{});if(D.sh)shieldOn(a,D.sh);a.shM='show';a.custom=(dt,a)=>hands(a,{r:[D.r,1],l:[D.l,1],aim:[D.aim,1],aim2:D.aim2&&[D.aim2,1]});a.loop(D.clip,.01);a.stylePitch=D.p;for(let i=0;i<24;i++){a.stylePitch=D.p;a.update(.05,true)}a.root.updateMatrixWorld(true);a.skel.update();
  const L=[];a.root.traverse(m=>{if(m.isMesh&&m.visible)L.push(bronze(m.isSkinnedMesh?bakeSkin(m):bakeStill(m)))});a.dispose();return mergeGeometries(L)}
// the fountain in Vail: two basins, a stone drum, and the Three Warriors with their backs to one another
export function fountain(){const b=new Builder(),S='#8a857c',S2='#a19b90',S3='#77736b';
  b.geo(geo.cyl(3.4,3.6,.7,28),'flat',0,.35,0,0,1,{color:S}).geo(geo.cyl(3.05,3.05,.1,28),'glow',0,.66,0,0,1,{color:'#0a2630'}).geo(geo.tor(3.3,.2,36),'flat',0,.72,0,0,1,{color:S2,rx:PI/2});
  for(let i=0;i<12;i++){const a=i/12*PI*2;b.geo(geo.box(.34,.62,.16),'flat',Math.sin(a)*3.56,.32,Math.cos(a)*3.56,a,1,{color:S3})}
  b.geo(geo.cyl(1.05,1.25,.5,12),'flat',0,.75,0,0,1,{color:S3}).geo(geo.cyl(.82,.98,1.1,12),'flat',0,1.5,0,0,1,{color:S}).geo(geo.cyl(1.7,.95,.34,24),'flat',0,2.12,0,0,1,{color:S2}).geo(geo.tor(1.68,.08,36),'flat',0,2.3,0,0,1,{color:S2,rx:PI/2}).geo(geo.cyl(1.56,1.56,.06,24),'glow',0,2.27,0,0,1,{color:'#0c2e3a'}).geo(geo.cyl(1.16,1.26,.5,24),'flat',0,2.48,0,0,1,{color:S}).geo(geo.cyl(1.22,1.22,.09,24),'flat',0,2.76,0,0,1,{color:S2});
  // three bronze spouts and their plates
  for(let i=0;i<3;i++){const a=i/3*PI*2,s=Math.sin(a),c=Math.cos(a);b.geo(geo.box(.62,.24,.04),'metal',s*1.23,2.52,c*1.23,a,1,{color:'#a8803e'});const m=a+PI/3,s2=Math.sin(m),c2=Math.cos(m);b.geo(geo.cyl(.05,.08,.34,8),'metal',s2*1.74,2.2,c2*1.74,m,1,{color:'#8a6a3a',rx:PI/2-.3});b.geo(geo.tube([[s2*1.86,2.16,c2*1.86],[s2*2.12,1.95,c2*2.12],[s2*2.3,1.4,c2*2.3],[s2*2.36,.7,c2*2.36]],t=>.035+t*.035,6),'crystal',0,0,0,0,1,{color:'#9adcf0'})}
  ['torren','ren','caleen'].forEach((id,i)=>{const a=i/3*PI*2;const q=statue(id);b.geo(q,'metal',Math.sin(a)*.62,2.8,Math.cos(a)*.62,a,1.32);b.b.metal.at(-1).setAttribute('color',q.attributes.color)});return b}
