// Longshanks Pier, on the east coast, with the Unsinkable Second tied up beside it.
import {THREE,rng,lerp,clamp} from './util.js';
import {Builder} from './assets.js';
import {geo} from './build.js';
import {G} from './core.js';
import {SHIP,shipParts,halfAt,railY} from './galleon.js';
const S=Math.sin,C=Math.cos,PI=Math.PI;
// ---- the pier in the real world ------------------------------------------------------------------------------------------------------------
export const PIER={x:1614,z:402,a:1.3265,y:2.25};
export function buildLanding({zone,S:Sc,at,light}){const {x:X,z:Z,a,y:Y}=PIER,s=S(a),c=C(a),w=(u,v)=>[X+s*u+c*v,Z+c*u-s*v];const b=new Builder(),r=rng(77),L=66,U0=-7;const WD=['#8a7050','#7d6446','#94795a'];
  // boards across, beams along, posts down to the bed
  for(let u=U0;u<L;u+=.36)b.geo(geo.rough(geo.box(5+r.range(-.12,.12),.09,.33),.008,2),'flat',r.range(-.05,.05),Y-.045,u,r.range(-.008,.008),1,{color:r.pick(WD)});for(const v of [-2.1,0,2.1])b.geo(geo.box(.24,.34,L-U0),'flat',v,Y-.27,(L+U0)/2,0,1,{color:'#5a4630'});
  for(let u=U0+3;u<=L;u+=4.5)for(const v of [-2.3,2.3]){const [x,z]=w(u,v),g=Math.min(at(x,z),Y-.5)-1.2,top=Y+(u>4&&v<0||u>62?1.15:.42),h=top-g;b.geo(geo.cyl(.17,.2,h,10),'flat',v,g+h/2,u,0,1,{color:'#5e4a34'}).geo(geo.cyl(.2,.2,.07,10),'flat',v,top,u,0,1,{color:'#3e3022'}).geo(geo.tor(.21,.035,12).rotateX(PI/2),'cloth',v,Y+.2,u,0,1,{color:'#b89c68'});if(g<-1.4)b.geo(geo.cyl(.215,.225,1.5,10),'flat',v,-.35,u,0,1,{color:'#2e3a2a'});zone.circle(x,z,.24,-9,top,{nocam:1})}
  // a rail on the side without a ship
  for(const h of [.55,1.02])b.geo(geo.tube(Array.from({length:12},(_,i)=>[-2.3,Y+h,5+i*(L-5.5)/11]),.045,7),'flat',0,0,0,0,1,{color:'#6a5238'});{const [x,z]=w((L+5)/2,-2.42);zone.box(x,z,.06,(L-5)/2,a,-9,Y+1.05,{nocam:1})}{const [x,z]=w(L-.05,0);zone.box(x,z,2.5,.06,a,-9,Y+1.05,{nocam:1});b.geo(geo.box(4.8,.09,.12),'flat',0,Y+1.02,L-.1,0,1,{color:'#6a5238'}).geo(geo.box(4.8,.08,.08),'flat',0,Y+.55,L-.1,0,1,{color:'#6a5238'})}
  {const [x,z]=w((L+U0)/2,0);zone.plat(x,z,2.5,(L-U0)/2,a,Y)}{const [x,z]=w(U0-1.6,0),g=at(...w(U0-3.2,0));if(g<Y-.05){zone.plat(x,z,2.5,1.65,a,(Y+g)/2,Y-g);for(let i=0;i<9;i++)b.geo(geo.box(4.9,.09,.38),'flat',0,lerp(g,Y,(i+.5)/9)-.04,U0-3.2+(i+.5)*.356,0,1,{color:WD[i%3]})}}
  // lamps, bollards, and what people leave on piers
  const deckBox=(u,v,hx,hz,h,ry=0)=>{const [x,z]=w(u,v);zone.box(x,z,hx,hz,a+ry,Y-.3,Y+h,{nocam:1})};
  for(const u of [3,19,35,58]){b.geo(geo.cyl(.055,.07,2.7,8),'flat',-2.05,Y+1.35,u,0,1,{color:'#4a3a28'}).geo(geo.tube([[-2.05,Y+2.6,u],[-1.8,Y+2.78,u],[-1.5,Y+2.7,u]],.035,6),'metal',0,0,0,0,1,{color:'#3a3a3a'}).geo(geo.cyl(.1,.08,.26,8),'glow',-1.5,Y+2.42,u,0,1,{color:'#ffb85a'}).geo(geo.cone(.16,.14,8),'metal',-1.5,Y+2.61,u,0,1,{color:'#3a3a3a'}).geo(geo.cyl(.11,.11,.04,8),'metal',-1.5,Y+2.27,u,0,1,{color:'#3a3a3a'});const [x,z]=w(u,-1.5);light(x,Y+2.35,z,'#ffb868',20,13)}
  for(const u of [23,33,49,58])b.geo(new THREE.LatheGeometry([[.16,0],[.12,.1],[.11,.34],[.19,.42],[.19,.5],[0,.54]].map(p=>new THREE.Vector2(...p)),12),'metal',2.15,Y,u,0,1,{color:'#2e3032'});
  const crate=(u,v,q,ry)=>{b.geo(geo.rough(geo.box(q,q,q),.015,3),'flat',v,Y+q/2,u,ry,1,{color:'#8a6a42'});for(const k of [.14,.86])b.geo(geo.box(q*1.04,.07,q*1.04),'flat',v,Y+q*k,u,ry,1,{color:'#5a3c22'});deckBox(u,v,q/2,q/2,q,ry)};crate(9,-1.6,.85,.2);crate(10,-1.75,.7,-.1);crate(41,-1.6,.95,.3);crate(62,1.4,.8,.1);
  for(const [u,v] of [[7.4,-1.8],[40,-1.85],[63.2,1.6],[63,.7]]){b.geo(new THREE.LatheGeometry([[0,0],[.3,0],[.37,.28],[.385,.5],[.37,.72],[.3,1],[0,1]].map(p=>new THREE.Vector2(...p)),14),'flat',v,Y,u,0,1,{color:'#7c5630'}).geo(geo.tor(.365,.02,16).rotateX(PI/2),'metal',v,Y+.26,u,0,1,{color:'#4a4a48'}).geo(geo.tor(.365,.02,16).rotateX(PI/2),'metal',v,Y+.74,u,0,1,{color:'#4a4a48'});const [x,z]=w(u,v);zone.circle(x,z,.4,Y-.3,Y+1,{nocam:1})}
  for(const [u,v] of [[14,-1.7],[33.5,-1.7]])for(let i=0;i<4;i++)b.geo(geo.tor(.34-i*.012,.045,16).rotateX(PI/2),'cloth',v,Y+.045+i*.075,u,i,1,{color:i%2?'#b89c68':'#a88c58'});
  // the ship, tied up, her side a step away from the boards
  const V=2.75+SHIP.W/2+.35,U1=41;const [sx,sz]=w(U1,V);const P_=shipParts();
  Sc.type('galleon',[{parts:[...P_.parts,...P_.rolled],max:900,shadow:true}],{rad:34});Sc.add('galleon',sx,0,sz,a);zone.box(sx,sz,SHIP.W/2-.1,22.4,a,-9,7.2);{const [x,z]=w(U1+27,V);zone.box(x,z,.6,6,a,4,11,{nocam:1})}
  const RY=t=>railY(t);const gp=U1+2;{const y1=RY(2)+.12,v0=1.5,v1=V-SHIP.W/2+.15,n=9,al=Math.atan2(y1-Y,v1-v0),ln=Math.hypot(y1-Y,v1-v0);b.geo(geo.rough(geo.box(ln+.3,.08,1.15),.008,2),'flat',(v0+v1)/2,(Y+y1)/2+.02,gp,0,1,{color:'#977549',rz:al});for(let i=1;i<n;i++){const t=i/n;b.geo(geo.box(.06,.05,1.1),'flat',lerp(v0,v1,t),lerp(Y,y1,t)+.08,gp,0,1,{color:'#5a3c22',rz:al})}deckBox(gp,2.1,.55,.6,1.6)}
  for(const [u,q] of [[23,-20.5],[33,-7],[49,9],[58,20]]){const zz=clamp(q,-21,20);b.geo(geo.tube((()=>{const p=[2.15,Y+.4,u],e=[V-halfAt(zz)-.05,RY(zz)-.35,U1+zz];return [0,.25,.5,.75,1].map(t=>[lerp(p[0],e[0],t),lerp(p[1],e[1],t)-S(t*PI)*.35,lerp(p[2],e[2],t)])})(),.045,6),'cloth',0,0,0,0,1,{color:'#c8b48a'})}
  Sc.type('pier',[{parts:b.parts(),max:700,shadow:true}],{rad:36});Sc.add('pier',X,0,Z,a);
  const [ix,iz]=w(gp-.9,1.3);(zone.landItems??=[]).push([ix,iz,Y]);zone.landing={x:ix,z:iz};
  zone.items.push({x:ix,z:iz,y:Y,r:2.3,icon:'boat',label:'Go aboard the Unsinkable Second',act(){const n=G.npcs.find(q=>q.id=='marrow');if(!G.s.flags.met_marrow&&n){G.ui.bark('Captain Marrow','Oi! Nobody boards without talking to me first!');return}G.after=G.sail}});
  // a shed for rope and arguments
  return {w,Y}}
