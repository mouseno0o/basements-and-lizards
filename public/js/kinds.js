// Which animals there are, and what makes each of them itself: antlers, tusks, humps, a bear's shoulders.
import {THREE,V3,R,lerp,noise} from './util.js';
import {geo} from './build.js';
import {G} from './core.js';
import {Animal,headPos,makeHorse} from './creatures.js';
// b: whose body. h: height. r: how wide it stands, l: how far the chest and rump lie from the middle. v: top speed
export const SPEC={
 Deer:{b:'Deer',h:1.5,r:.3,l:.42,v:9.5,hp:2,meat:1,shy:11},Stag:{b:'Deer',h:1.72,r:.34,l:.5,v:9.5,hp:3,meat:1,shy:10,horn:'antler',paint:'#74492c',mix:.5,duel:1},Elk:{b:'Deer',h:2.15,r:.42,l:.62,v:9,hp:4,meat:2,shy:9,horn:'elk',paint:'#5c3d28',duel:1},
 Ibex:{b:'Deer',h:1.2,r:.27,l:.36,v:8.5,hp:2,meat:1,shy:9,horn:'ibex',paint:'#8f8374',duel:1},
 Wolf:{b:'Wolf',h:1,r:.27,l:.42,v:10,hp:2,shy:9,foe:'wolf',howl:1},Arctic:{b:'Wolf',h:1.05,r:.28,l:.44,v:10,hp:2,shy:9,foe:'arcwolf',howl:1,paint:'#d9dcdf'},Jackal:{b:'Wolf',h:.74,r:.21,l:.32,v:9.5,hp:1,shy:11,paint:'#a67c4c',howl:1,pitch:1.45,foe:'jackal'},
 Fox:{b:'Fox',h:.62,r:.17,l:.27,v:9.5,hp:1,shy:11},
 Bear:{b:'Wolf',h:1.45,r:.56,l:.62,v:8,hp:5,shy:0,foe:'bear',paint:'#3f2817',wide:1.62,bear:1},Polar:{b:'Wolf',h:1.6,r:.6,l:.68,v:8,hp:5,shy:0,foe:'polar',paint:'#e4dfd0',wide:1.6,bear:1},
 Boar:{b:'Pig',h:.95,r:.32,l:.36,v:8,hp:2,meat:1,shy:7,foe:'boar',paint:'#33261d',horn:'tusk'},Piglet:{b:'Pig',h:.4,r:.14,l:.15,v:7,hp:1,shy:8,paint:'#8a6444'},
 Bull:{b:'Bull',h:1.6,r:.46,l:.62,v:6,hp:4,meat:2,shy:6,foe:'bison'},Bison:{b:'Bull',h:1.85,r:.56,l:.72,v:7.5,hp:5,meat:3,shy:5,foe:'bison',paint:'#7a4c2c',horn:'hump',duel:1},
 Camel:{b:'Horse',h:2.45,r:.45,l:.85,v:7,hp:9,shy:4,coat:['#a47c4c','#6b4a2c'],horn:'camel'},
 Horse:{b:'Horse',h:2.25,r:.42,l:.95,v:10,hp:99,shy:11},Cow:{b:'Cow',h:1.55,r:.42,l:.62,v:5,hp:99,shy:0},Pig:{b:'Pig',h:.8,r:.28,l:.32,v:5,hp:99,shy:0},Sheep:{b:'Sheep',h:1.05,r:.33,l:.34,v:6,hp:99,shy:0}};
const X=V3(),PQ=new THREE.Quaternion(),DQ=new THREE.Quaternion();
// tips the neck and head: down to graze or drink, up to howl. Laid over whatever the body is doing
const NK={Neck1:.34,Neck2:.3,Neck3:.16,Head:.2};
function nod(a){const k=a.nod||0;if(Math.abs(k)<.01)return;const y=a.root.rotation.y;X.set(Math.cos(y),0,-Math.sin(y));for(const n in NK){const b=a.bones[n];if(!b)continue;b.parent.getWorldQuaternion(PQ).invert();DQ.setFromAxisAngle(X.clone().applyQuaternion(PQ),k*(k<0&&n=='Head'?.55:NK[n]));b.quaternion.premultiply(DQ)}}
// four feet on the slope: the body lies along the ground under it
const TQ=new THREE.Quaternion(),TE=new THREE.Euler(0,0,0,'YXZ');
function lay(a,dt){const Z=G.zone,p=a.root.position,y=a.root.rotation.y,l=a.h*.36;if(!Z?.ground)return;a.laT=(a.laT||0)-1;if(a.laT<0){a.laT=2;const s=Math.sin(y),c=Math.cos(y),g=(d,e)=>Z.ground(p.x+s*d+c*e,p.z+c*d-s*e,p.y+1.2);a.la0=Math.max(-.6,Math.min(.6,-Math.atan2(g(l,0)-g(-l,0),2*l)));a.la1=Math.max(-.35,Math.min(.35,Math.atan2(g(0,l*.5)-g(0,-l*.5),l)*.7))}
  a.q0??=a.model.quaternion.clone();const k=1-Math.exp(-8*dt);a.lx=(a.lx||0)+((a.la0||0)-(a.lx||0))*k;a.lz=(a.lz||0)+((a.la1||0)-(a.lz||0))*k;a.model.quaternion.copy(TQ.setFromEuler(TE.set(a.lx,0,a.lz))).multiply(a.q0)}
export function makeWild(k,o={}){const S=SPEC[k],s=o.s||1,h=S.h*s;let a;if(S.b=='Horse'&&!S.coat)a=makeHorse(o.coat||'bay',{gear:0});else a=new Animal(S.b,{h,tint:o.tint,paint:o.paint||S.paint,coat:S.coat,shape:S.bear?'Bear':k});a.wild=k;a.scale=h;const u=h;
  if(S.horn||S.bear){const hp=headPos(a),T=(p,r,n=7)=>geo.tube(p.map(q=>[hp.x+q[0]*u,hp.y+q[1]*u,hp.z+q[2]*u]),t=>r(t)*u,n),at=(b,g,m,c)=>a.attach(b,g,m,c),bone='#cdb896',dark='#5a4a3a';
    for(const s of [-1,1]){
      if(S.horn=='antler'||S.horn=='elk'){const L=S.horn=='elk'?1.5:1,m=(p,r)=>at('Head',T(p.map(q=>[s*(.03+q[0]*L),.085+q[1]*L,-.01+q[2]*L]),r),'flat',S.horn=='elk'?'#b89a72':bone);m([[0,0,0],[.06,.09,-.05],[.13,.2,-.07],[.14,.32,-.01],[.1,.42,.05]],t=>lerp(.014,.004,t));m([[.02,.03,-.015],[.05,.08,.05],[.05,.16,.1]],t=>lerp(.01,.003,t));m([[.1,.15,-.065],[.15,.2,.01],[.15,.28,.06]],t=>lerp(.009,.003,t));m([[.14,.28,-.035],[.2,.33,-.08],[.2,.41,-.09]],t=>lerp(.008,.003,t))}
      else if(S.horn=='ibex')at('Head',T([[s*.03,.08,.02],[s*.04,.16,0],[s*.052,.22,-.05],[s*.065,.225,-.13],[s*.078,.17,-.19],[s*.085,.12,-.2]],t=>lerp(.019,.005,t),9),'flat','#4a3c2e');
      else if(S.horn=='tusk')at('Head',T([[s*.08,-.12,.27],[s*.14,-.12,.31],[s*.155,-.04,.33],[s*.14,.02,.31]],t=>lerp(.018,.005,t)),'flat','#efe6cf');
    }
    if(S.horn=='tusk')for(let i=0;i<30;i++){const t=i/29,q=(i*7%5-2)*.006;at(t<.3?'Neck':'Torso',geo.cone(.007*u,.1*u*(1-Math.abs(t-.4)*.8),4).rotateX(-1.05).translate(q*u,lerp(1.02,.99,t)*u,lerp(.32,-.24,t)*u),'flat','#1a120c')}
    if(S.horn=='hump'){const hair='#2a1a10';at('Head',geo.rough(geo.cone(.07*u,.2*u,9),.12,6).rotateX(PI_).translate(hp.x,hp.y-.17*u,hp.z+.06*u),'cloth',hair)}
  }
  if(S.bear){const B=a.bones,sc=(n,x,y,z)=>B[n]&&B[n].scale.set(x,y??x,z??x);a.model.scale.x*=S.wide;a.model.scale.z*=.94;a.hooks.push(()=>{for(const e of 'LR'){sc('Ear1'+e,.62)}sc('Tail1',.3);sc('Neck1',1.12);sc('Head',.94)})}
  a.hooks.push(nod);if(!a.gait)a.hooks.push(lay);return a}
const PI_=Math.PI;
