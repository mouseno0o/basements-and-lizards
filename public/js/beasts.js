// The larger animals and what they do with each other: herds that graze and bolt together, packs that travel, howl, hunt and fight,
// rivals that lock horns, a bear with wolves on it. Everything with a body takes up room, and nobody stands inside anybody else.
import {THREE,V3,U,R,clamp,lerp,damp,angDamp,angDiff,dist2} from './util.js';
import {G,SET,give} from './core.js';
import {Unit} from './units.js';
import {SPEC,makeWild} from './kinds.js';
import {Audio} from './audio.js';
import {unseen} from './people.js';
import {PLACES as P} from './places.js';
const S=Math.sin,C=Math.cos,PI=Math.PI,at2=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
export class Beast{
  constructor(f){this.f=f;const D=this.d=SPEC[f.k],s=f.s||1;this.k=f.k;this.a=makeWild(f.k,f);this.a.graze=1;this.pos=V3(f.x,G.zone.ground(f.x,f.z),f.z);this.yaw=f.yaw??R()*6.28;this.t=R()*4;this.sp=0;this.h=D.h*s;this.r=D.r*s;this.l=D.l*s;this.hp=f.hp||D.hp;this.tame=f.tame||f.pen&&D.shy==0;this.x=f.x;this.z=f.z;this.nod=0;this.sk=R()*8;G.zone.root.add(this.a.root)}
  sfx(n,v=.7,r){Audio.sfx(n,this.pos,v,r)}
  cry(){const D=this.d;this.sfx(this.k=='Horse'?'neigh':D.b=='Wolf'&&!D.bear?'yelp':D.bear?'roar':D.b=='Pig'?'oink':D.b=='Bull'||this.k=='Cow'?'moo':this.k=='Sheep'?'baa':this.k=='Camel'?'groan':'bleat',.75)}
  smash(){if(this.dead)return;if(this.band?.hit(this))return;if(this.d.hp>8||this.f.pen){this.flee=2.5;this.cry();return}
    if(this.f.net==null&&--this.hp>0){this.flee=5;this.a.play('stagger',{len:.45});this.cry();G.fx.hit?.(V3(this.pos.x,this.pos.y+this.h*.6,this.pos.z),'Slashing',0);return}this.die(1)}
  die(mine){this.dead=this.broken=1;this.dt=0;this.sp=0;this.a.play('death',{len:1,hold:true});this.a.dead=1;this.cry();if(mine){if(this.d.meat)give('roast_leg',this.d.meat);give('leather_scraps',R.int(1,2))}}
  // toward somewhere at some pace; w: a heading
  steer(w,v,turn,dt){this.sp=damp(this.sp,v,v>this.sp?3.2:4.5,dt);if(w!=null)this.yaw=angDamp(this.yaw,w,turn,dt);const p=this.pos,ox=p.x,oz=p.z,Z=G.zone;p.x+=S(this.yaw)*this.sp*dt+(this.kx||0)*dt;p.z+=C(this.yaw)*this.sp*dt+(this.kz||0)*dt;if(this.kx||this.kz){const e=Math.exp(-6*dt);this.kx*=e;this.kz*=e}
    if(this.f.pen){const [cx,cz,hx,hz,ry]=this.f.pen,c=C(ry),q=S(ry),dx=p.x-cx,dz=p.z-cz,lx=dx*c-dz*q,lz=dx*q+dz*c,m=Math.max(0,this.l-.5),mx=clamp(lx,-hx+m,hx-m),mz=clamp(lz,-hz+m,hz-m);if(mx!=lx||mz!=lz){p.x=cx+mx*c+mz*q;p.z=cz-mx*q+mz*c;this.w=Math.atan2(cx-p.x,cz-p.z)+R.range(-.7,.7);this.flee=0}}
    this.block=0;if(this.sp>.05||this.shoved){this.shoved=0;/* chest and rump both have to fit */for(const e of [1,-1]){Q0.set(p.x+S(this.yaw)*this.l*e,p.y,p.z+C(this.yaw)*this.l*e);const a=Q0.x,b=Q0.z;Z.resolve(Q0,this.r,this.h*.8);const x=Q0.x-a,z=Q0.z-b;if(x||z){const m=Math.hypot(x,z),k=Math.min(1,.4/m);p.x+=x*k;p.z+=z*k;if(e>0)this.block=1}}
      if(Z.climb(p,ox,oz,1.05,dt,0)>.5)this.block=2;const y=Z.ground(p.x,p.z,p.y+2);if(y<Z.sea(p.x,p.z)-.3||y<.25&&Z.sea(p.x,p.z)>=0&&y<-.3){p.x=ox;p.z=oz;this.block=3}}
    if(this.block&&this.sp>.4){this.stk=(this.stk||0)+dt;if(this.stk>.25){this.side??=R()<.5?1:-1;this.yaw+=dt*4*this.side;this.w=this.yaw}}else{this.stk=0;this.side=null}
    p.y=damp(p.y,Z.ground(p.x,p.z,p.y+2),14,dt);this.x=p.x;this.z=p.z}
  // the plain life of an animal on its own
  roam(dt){const h=G.hero.pos,p=this.pos,d=dist2(p.x,p.z,h.x,h.z),k=this.k,T=this.tame,b=this.d.shy,scare=T?-1:G.hero.crouch?b*.4:G.hero.sprinting||G.hero.mounted?b*1.5:b;this.t-=dt;
    if((d<scare||this.flee>0)&&G.mode=='play'){if(!(this.flee>0)){this.flee=1.6;if(R()<.4)this.cry()}this.flee-=dt;if(this.flee<=0&&d>scare)this.flee=0;this.nod=0;this.steer(at2(h,p)+S(G.time+this.sk)*.5,this.d.v,5,dt);return}
    if(this.t<0){this.t=R.range(3,9);this.go=R()<(T?.34:.5);this.w=this.home&&dist2(p.x,p.z,...this.home)>10?Math.atan2(this.home[0]-p.x,this.home[1]-p.z):R()*6.28;this.eat=!this.go&&R()<.65;if(d<30&&R()<.12)this.cry()}
    this.nod=this.eat&&!this.go&&this.d.b!='Wolf'?1.75:0;this.steer(this.go?this.w:null,this.go?(this.h<.8?.8:1.25):0,1.6,dt)}
  update(dt){if(this.gone)return true;const p=this.pos;if(this.dead){this.dt+=dt;if(this.dt>(this.keep||6))p.y-=dt*.3;this.a.nod=damp(this.a.nod||0,0,5,dt);this.a.root.position.copy(p);this.a.speed=0;this.show(dt);return this.dt>(this.keep||6)+3}if(!this.band)this.roam(dt);
    this.a.nod=damp(this.a.nod||0,this.a.busy?0:this.nod,2.6,dt);this.a.speed=this.sp;this.a.root.position.copy(p);if(this.lift)this.a.root.position.y+=this.lift;this.a.root.rotation.y=this.yaw;this.show(dt)}
  // drawn and moved as often as it can be told apart
  show(dt){const c=G.cam,p=this.pos,x=p.x-c.position.x,z=p.z-c.position.z,d=Math.hypot(x,z),e=c.matrixWorld.elements,off=d>6+this.h&&(-x*e[8]-z*e[10])/d<.3;this.a.root.visible=d<U.uAct.value.y+18;this.lag=(this.lag||0)+dt;this.fr=(this.fr||0)+1;const n=off?6:d>60?3:d>32?2:1;if(this.fr%n)return;if(this.a.root.visible)this.a.update(this.lag,!off);else this.a.time+=this.lag;this.lag=0}
  remove(){this.gone=1;if(!this.lent){this.a.dispose?.();this.a.root.removeFromParent()}const L=G.zone.breaks||[],i=L.indexOf(this);if(i>=0)L.splice(i,1)}
  // enough of being an animal: from here on it is a fight
  turn(gid){const p=this.pos,Z=G.zone;this.lent=1;this.a.nod=0;this.a.stop?.();this.remove();const u=new Unit(this.d.foe,p.x,p.z,{lv:Math.max(1,Math.min(Z.levelAt(p.x,p.z),(G.s.lvl||1)+3)),group:gid,yaw:this.yaw,y:p.y,actor:this.a});u.nightly=1;u.state='fight';u.wait=R.range(.2,1.4);u.r=Math.max(this.r*1.3,.36);u.h=this.h;return u}
}
const Q0=V3();
// ---- bands ----------------------------------------------------------------------------------------------------------
let bands=[],bT=3,howlT=14,zoneOf=null,BID=0;const MAXB=[2,3,4,5],MAXN=[9,15,22,28];
export const herds=()=>bands;
const add=(B,k,x,z,o={})=>{const b=new Beast({k,x,z,...o});b.band=B;B.L.push(b);(G.zone.breaks??=[]).push(b);return b};
const cen=L=>{let x=0,z=0,n=0;for(const b of L)if(!b.dead){x+=b.pos.x;z+=b.pos.z;n++}return n?{x:x/n,z:z/n,n}:{x:0,z:0,n:0}};
const ok=(x,z,r=1.2)=>{const Z=G.zone,g=Z.terrain.height(x,z);return Z.terrain.inside(x,z)&&g>1&&g>Z.sea(x,z)+.3&&Z.terrain.slope(x,z)<.5&&!Z.blocked(x,z,g+.6,r)};
const town=(x,z,m=24)=>{for(const k in P){const p=P[k];if(/town|village/.test(p.kind||'')&&dist2(x,z,p.x,p.z)<p.r+m)return 1}return 0};
class Band{
  constructor(kind,x,z){this.kind=kind;this.L=[];this.c={x,z,n:1};this.id='band'+(++BID);this.t=0;this.st='rest';this.T=R.range(4,10);this.w=R()*6.28;this.age=0}
  live(k){return this.L.filter(b=>!b.dead&&!b.gone&&(!k||b.role==k))}
  to(s,T){this.st=s;this.t=0;this.T=T}
  hit(b){// the hero struck one of them
    if(b.d.foe&&(b.role!='prey')){this.rouse();return 1}this.scare();return 0}
  scare(){for(const b of this.live())if(b.role!='hunter'){b.flee=R.range(3,5.5)}}
  rouse(){let any=0;for(const b of this.live())if(b.d.foe&&b.role!='prey'){const u=b.turn(this.id);any=1;if(!this.first){this.first=1;Audio.sfx(b.d.bear?'roar':'snarl',u.pos,1);G.fx.text?.(V3(u.pos.x,u.pos.y+u.h+.4,u.pos.z),'!','tag')}}else b.flee=6;this.L=this.L.filter(b=>!b.gone);return any}
  // everyone in place behind whoever leads
  follow(lead,v,dt){const L=this.live().filter(b=>b!=lead);L.forEach((b,i)=>{const row=1+(i>>1),sd=i%2?1:-1,a=lead.yaw,x=lead.pos.x-S(a)*row*1.7+C(a)*sd*(.8+row*.35),z=lead.pos.z-C(a)*row*1.7-S(a)*sd*(.8+row*.35),d=dist2(b.pos.x,b.pos.z,x,z);b.nod=0;b.steer(d>.7?Math.atan2(x-b.pos.x,z-b.pos.z):a,d>.7?clamp(d*1.4,.4,v*1.35):lead.sp*.95,5,dt)})}
  step(dt){this.t+=dt;this.age+=dt;const h=G.hero,hp=h.pos,all=this.live(),c=this.c=cen(all);if(!c.n)return;const hd=this.hd=dist2(c.x,c.z,hp.x,hp.z);let near=1e9;for(const b of all)near=Math.min(near,dist2(b.pos.x,b.pos.z,hp.x,hp.z));this.near=near;this[this.kind](dt,all,near,h)}
  // ---- grazing herds: they look up together and go together
  herd(dt,L,near,h){const D=L[0].d,shy=(h.crouch?.4:h.mounted||h.sprinting?1.5:1)*D.shy,hp=h.pos;if(this.brave&&near<(h.crouch?3:6)&&G.mode=='play'&&!h.mounted){const g=L.find(b=>b.d.foe&&b.k!='Piglet');if(g&&!this.warned){this.warned=1;this.to('warn',1.7);g.cry()}}
    if(this.st=='warn'){let g=null;for(const b of L){if(b.d.foe){g??=b;b.nod=.7;b.steer(at2(b.pos,hp),0,5,dt);if(R()<dt*3)G.fx.dust(b.pos,2)}else b.steer(at2(hp,b.pos),4,5,dt)}if(near>11){this.warned=0;this.to('rest',5)}else if(this.t>this.T){if(near<8&&calm()){this.rouse();return}this.warned=0;this.scare();this.to('rest',5)}return}
    if(near<shy&&G.mode=='play'&&!this.brave&&!(this.run>0)){this.run=R.range(3,5);this.w=Math.atan2(this.c.x-hp.x,this.c.z-hp.z);L[0].cry()}
    if(this.run>0||L.some(b=>b.flee>0)){this.run=Math.max(0,(this.run||0)-dt);const w=near<30?Math.atan2(this.c.x-hp.x,this.c.z-hp.z):this.w;for(const b of L){b.flee=Math.max(0,(b.flee||0)-dt);b.nod=0;const home=at2(b.pos,this.c);b.steer(w+S(G.time*1.3+b.sk)*.35+clamp(angDiff(w,home),-.5,.5)*(dist2(b.pos.x,b.pos.z,this.c.x,this.c.z)>7?1:0),b.d.v*(.88+.12*S(b.sk)),4,dt)}this.home=null;return}
    this.home??={x:this.c.x,z:this.c.z};if(this.t>this.T){this.to('rest',R.range(14,30));const a=R()*6.28,q=R.range(6,16),x=this.c.x+S(a)*q,z=this.c.z+C(a)*q;if(ok(x,z))this.home={x,z}}
    const sp=2+L.length*.55*L[0].h*.7;for(const b of L){b.t-=dt;if(b.mum){const m=b.mum;if(!m.dead&&!m.gone){const d=dist2(b.pos.x,b.pos.z,m.pos.x,m.pos.z);b.nod=0;b.steer(d>1.4?at2(b.pos,m.pos)+S(G.time*2+b.sk)*.3:null,d>1.4?clamp(d*.9,.5,4):0,5,dt);continue}b.mum=null}if(b.t<0){b.t=R.range(3,10);b.go=R()<.45;const a=R()*6.28;b.gx=this.home.x+S(a)*sp*R();b.gz=this.home.z+C(a)*sp*R();b.eat=R()<.72;if(this.hd<34&&R()<.09)b.cry()}const d=b.go?dist2(b.pos.x,b.pos.z,b.gx,b.gz):0;if(d<.6)b.go=0;b.nod=b.eat&&!b.go?1.75:0;b.steer(b.go?Math.atan2(b.gx-b.pos.x,b.gz-b.pos.z):null,b.go?clamp(d,.5,1.2):0,1.8,dt)}}
  // ---- a pack on the move
  pack(dt,L,near,h){const hp=h.pos,lead=L[0],night=G.sky.isNight();if(this.mind(dt,L,near,h))return;
    if(this.st=='howl'){this.sing(dt,L);return}
    if(this.st=='rest'){for(const b of L){b.t-=dt;if(b.t<0){b.t=R.range(2,6);b.nod=R()<.4?1:0}b.steer(null,0,2,dt)}if(this.t>this.T){if(night&&R()<.6)this.to('howl',9);else{this.to('go',R.range(14,26));this.w=this.hd>75?Math.atan2(hp.x-this.c.x,hp.z-this.c.z)+R.range(-.6,.6):this.w+R.range(-1,1)}}return}
    if(lead.block)this.w=lead.yaw+R.range(-.5,.5);lead.nod=0;const v=night?3.4:2.5;lead.steer(this.w+S(G.time*.3+lead.sk)*.4,v,2,dt);if(town(lead.pos.x,lead.pos.z,26))this.w=Math.atan2(lead.pos.x-hp.x,lead.pos.z-hp.z);this.follow(lead,v,dt);if(this.t>this.T)this.to('rest',R.range(5,11))}
  // whether it is you they are looking at now
  mind(dt,L,near,h){const hp=h.pos,D=L[0].d,night=G.sky.isNight(),bold=D.bear||(L.length>=3&&G.s.main>=3&&(night||this.hungry));const rg=(h.crouch?.5:1)*(D.bear?8:night?13:8);
    if(this.st=='flee'){for(const b of L){b.nod=0;b.steer(at2(hp,b.pos)+S(G.time+b.sk)*.4,b.d.v,4,dt)}if(this.t>this.T)this.to('rest',6);return 1}
    if(this.st=='warn'){let i=0;for(const b of L){b.nod=.55;const want=at2(b.pos,hp),d=dist2(b.pos.x,b.pos.z,hp.x,hp.z);/* they spread out while they growl */const sd=i++%2?1:-1;b.steer(d>4.5&&!D.bear&&angDiff(b.yaw,want)<.6?want+sd*.9:want,d>4.5&&!D.bear?1.3:0,5,dt);if(R()<dt*.7)b.sfx(D.bear?'growl':'snarl',.7,D.bear?.7:1)}if(near>rg+7){this.to('rest',4);return 1}if(this.t>this.T){if(calm())this.rouse();else this.to('flee',4)}return 1}
    if(near<rg&&G.mode=='play'&&!h.swim){if(bold&&calm()&&!(h.mounted&&!D.bear&&near>5)){this.to('warn',D.bear?2.2:1.9);L[0].sfx(D.bear?'roar':'snarl',1);if(!G.tipW){G.tipW=1;G.ui?.toast?.(D.bear?'A bear. Back away slowly, or don’t.':'They have seen you. Back away, or stand your ground')}}else if(!D.bear||near<4)this.to('flee',R.range(3,5))}return this.st=='warn'||this.st=='flee'}
  // the leader starts it, and the others cannot help themselves
  sing(dt,L){L.forEach((b,i)=>{b.steer(null,0,2,dt);const s=.4+i*1.15,q=(this.t-s)%6.5,on=this.t>s&&q<3.4;b.nod=on?-1.4:0;if(on&&!b.hw){b.hw=1;Audio.sfx('howl',b.pos,1,(b.d.pitch||1)*R.range(.86,1.12)*(i?1:.9))}else if(!on)b.hw=0});if(this.t>this.T+L.length*1.2){for(const b of L){b.nod=0;b.hw=0}this.to('rest',R.range(3,7))}}
  // ---- wolves after deer
  hunt(dt,L,near,h){const W=this.live('hunter'),Y=this.live('prey'),wc=cen(W),yc=cen(Y);if(!W.length){this.kind='herd';for(const b of Y)b.role=null;return}
    if(this.st=='rest'){this.to('stalk',R.range(5,9))}
    if(!/feast|howl/.test(this.st)&&this.mind2(dt,W,Y,h))return;
    if(this.st=='stalk'){for(const b of Y){b.t-=dt;if(b.t<0){b.t=R.range(2,5);b.eat=R()<.7}b.nod=b.eat?1.75:0;b.steer(null,0,2,dt)}W.forEach((b,i)=>{const a=Math.atan2(wc.x-yc.x,wc.z-yc.z)+(i-(W.length-1)/2)*.45,q=8,x=yc.x+S(a)*q,z=yc.z+C(a)*q,d=dist2(b.pos.x,b.pos.z,x,z);b.nod=.5;b.steer(d>1?Math.atan2(x-b.pos.x,z-b.pos.z):at2(b.pos,yc),d>1?2:0,3,dt)});if(this.t>this.T||dist2(wc.x,wc.z,yc.x,yc.z)<9.5||!Y.length)this.go(Y,W);return}
    if(this.st=='chase'){const v=this.mark;if(!v||v.dead){this.to(v?.dead?'feast':'rest',v?.dead?R.range(22,34):4);return}const wn=near<16?h.pos:null;for(const b of Y){let q=null,bd=1e9;for(const w of W){const d=dist2(b.pos.x,b.pos.z,w.pos.x,w.pos.z);if(d<bd){bd=d;q=w}}b.nod=0;const tired=b==v?lerp(1,.8,clamp((this.t-3)/5)):1.03;let w=q?at2(q.pos,b.pos):b.yaw;if(b==v)w+=S(this.t*2.3+b.sk)*.75;else w+=(b.sk%2>1?.7:-.7);if(wn&&dist2(b.pos.x,b.pos.z,wn.x,wn.z)<9)w=at2(wn,b.pos);b.steer(w,bd<26||b==v?b.d.v*tired*.93:0,5,dt)}
      W.forEach((b,i)=>{const d=dist2(b.pos.x,b.pos.z,v.pos.x,v.pos.z),ld=clamp(d*.09,0,.8),sd=(i-(W.length-1)/2)*clamp(d*.22,0,2.6),x=v.pos.x+S(v.yaw)*v.sp*ld+C(v.yaw)*sd,z=v.pos.z+C(v.yaw)*v.sp*ld-S(v.yaw)*sd;b.nod=0;b.steer(Math.atan2(x-b.pos.x,z-b.pos.z),b.d.v*(d<3?1.04:1),6,dt);b.cd=(b.cd||0)-dt;if(d<b.l+v.l+.55&&b.cd<0){b.cd=1.1;b.a.play('bite',{len:.55});b.sfx('snarl',.8);v.bit=(v.bit||0)+1;G.fx.blood?.(v.pos)??G.fx.dust(v.pos,5);if(v.bit>=2+(v.h>1.6)){v.keep=40;v.die();v.sfx('thump',.8)}else v.cry()}if(R()<dt*.25)b.sfx('bark',.7,R.range(.9,1.1))});
      if(this.t>13){/* it got away */this.mark=null;for(const b of Y){b.role=null;b.flee=4}const N=new Band('herd',yc.x,yc.z);N.L=Y;for(const b of Y)b.band=N;N.run=4;N.w=Math.atan2(yc.x-wc.x,yc.z-wc.z);bands.push(N);this.L=this.L.filter(b=>!Y.includes(b));for(const b of W)b.role=null;this.kind='pack';this.to('rest',8)}return}
    if(this.st=='feast'){const v=this.L.find(b=>b.dead&&b.role=='prey')||this.mark;for(const b of Y){b.nod=0;b.steer(Math.atan2(b.pos.x-wc.x,b.pos.z-wc.z),dist2(b.pos.x,b.pos.z,wc.x,wc.z)<45?b.d.v:0,4,dt)}if(!v||v.gone){this.to('rest',3);this.kind='pack';this.drop(Y);return}W.forEach((b,i)=>{const a=v.yaw+i*6.28/W.length+.5,q=(i%2?v.r:v.l*.8)+b.l+.32,x=v.pos.x+S(a)*q,z=v.pos.z+C(a)*q,d=dist2(b.pos.x,b.pos.z,x,z);b.nod=d<.5?1.5+S(G.time*7+b.sk)*.14:0;b.steer(d>.4?Math.atan2(x-b.pos.x,z-b.pos.z):at2(b.pos,v.pos),d>.4?clamp(d*1.6,.4,3):0,5,dt);if(R()<dt*.12)b.sfx('snarl',.5,.9)});if(near<9){this.hungry=1;this.kind='pack';this.drop(Y);this.to('rest',.1);return}if(this.t>this.T){v.dt=99;this.kind='pack';this.drop(Y);for(const b of W)b.role=null;this.to('howl',9)}}}
  drop(Y){if(!Y.length)return;const c=cen(Y),N=new Band('herd',c.x,c.z);N.L=Y;for(const b of Y){b.band=N;b.role=null}bands.push(N);this.L=this.L.filter(b=>!Y.includes(b));for(const b of this.L)if(b.role=='hunter')b.role=null}
  go(Y,W){this.mark=Y.length?Y.reduce((a,b)=>a.h<=b.h?a:b):null;this.to('chase',0);Y[0]?.cry();W[0]?.sfx('bark',1)}
  mind2(dt,W,Y,h){let n=1e9;for(const b of W)n=Math.min(n,dist2(b.pos.x,b.pos.z,h.pos.x,h.pos.z));if(n<4&&this.st!='chase'){this.go(Y,W)}return 0}
  // ---- two of them settling something
  duel(dt,L,near,h){const [a,b]=L;if(L.length<2){this.kind='herd';return}if(near<(h.crouch?4:7)&&G.mode=='play'){this.kind='herd';this.run=4;return}const d=dist2(a.pos.x,a.pos.z,b.pos.x,b.pos.z),touch=a.l+b.l+.62*(a.h/1.7);
    const face=(q,o,v,n)=>{q.nod=n;q.steer(at2(q.pos,o.pos),v,6,dt)};this.n??=0;this.end??=R.int(4,7);
    if(this.st=='rest'){/* step back, paw the ground */for(const [q,o] of [[a,b],[b,a]]){q.nod=1.1+.25*S(G.time*3+q.sk);const w=at2(o.pos,q.pos);if(d<touch+4.2){q.steer(at2(q.pos,o.pos),0,6,dt);q.pos.x+=S(w)*1.1*dt;q.pos.z+=C(w)*1.1*dt;q.shoved=1;q.sp=.0;q.a.speed=.9}else face(q,o,d>touch+7?2.5:0,q.nod);if(R()<dt*1.4)G.fx.dust(q.pos,3,G.zone.dustC||'#b8a68a',.6)}if(this.t>this.T&&d>touch+2){this.to('charge',0);a.cry()}return}
    if(this.st=='charge'){face(a,b,a.d.v*.75,.95);face(b,a,b.d.v*.75,.95);if(d<touch+.25){this.n++;const m=V3((a.pos.x+b.pos.x)/2,a.pos.y+a.h*.62,(a.pos.z+b.pos.z)/2);Audio.sfx('clack',m,1,1.7/a.h);G.fx.dust(m,10);for(const q of [a,b]){q.sp=0;q.a.play('bite',{len:.7})}this.to('lock',R.range(1.2,2.6));this.push=R()<.5?1:-1}else if(this.t>5)this.to('rest',2);return}
    // heads together, shoving
    {const s=S(this.t*2.4)*.9+this.push*.7,x=b.pos.x-a.pos.x,z=b.pos.z-a.pos.z,m=Math.hypot(x,z)||1;for(const [q,k] of [[a,1],[b,-1]]){q.nod=1.15;q.sp=0;q.steer(at2(q.pos,(k>0?b:a).pos)+S(this.t*5)*.1,0,8,dt);q.shoved=1;const e=(m-touch)*3*k;q.pos.x+=x/m*(s+e)*dt;q.pos.z+=z/m*(s+e)*dt;q.sp=Math.abs(s)*.8;if(R()<dt*4)G.fx.dust(q.pos,2,G.zone.dustC||'#b8a68a',.5)}if(R()<dt*1.5)Audio.sfx('clack',a.pos,.5,2/a.h)}
    if(this.t>this.T){if(this.n>=this.end){const lose=this.push>0?b:a,win=lose==a?b:a;lose.flee=9;win.cry();const N=new Band('herd',lose.pos.x,lose.pos.z);N.L=[lose];lose.band=N;N.run=6;N.w=at2(win.pos,lose.pos);bands.push(N);this.L=[win];this.kind='herd';this.to('rest',12)}else this.to('rest',R.range(1.6,3.2))}}
  // ---- wolves that have found a bear, or the other way round
  brawl(dt,L,near,h){const B=L.find(b=>b.d.bear),W=L.filter(b=>!b.d.bear);if(!B||!W.length){this.kind='pack';this.to('rest',5);return}if(near<7&&G.mode=='play'){/* whatever this was about, it is about you now */this.L=[B];const N=new Band('pack',W[0].pos.x,W[0].pos.z);N.L=W;for(const w of W)w.band=N;N.to('flee',5);bands.push(N);this.kind='pack';this.to('warn',2);return}
    let foe=W[0],bd=1e9;for(const w of W){const d=dist2(w.pos.x,w.pos.z,B.pos.x,B.pos.z)-(w.in?2:0);if(d<bd){bd=d;foe=w}}B.nod=.35;B.cd=(B.cd??1.5)-dt;const real=dist2(foe.pos.x,foe.pos.z,B.pos.x,B.pos.z);B.steer(at2(B.pos,foe.pos),real>B.l+foe.l+1.1?1.2:0,3.4,dt);
    if(B.cd<0&&real<B.l+foe.l+1.3&&Math.abs(angDiff(B.yaw,at2(B.pos,foe.pos)))<.7){B.cd=R.range(1.7,2.9);B.a.play('bite',{len:.75});B.sfx(R()<.5?'roar':'growl',1,.8);B.sp=2.5;const w=foe,a=at2(B.pos,w.pos);w.kx=S(a)*9;w.kz=C(a)*9;w.sfx('yelp',.9);w.a.play('stagger',{len:.5});G.fx.dust(w.pos,8);w.back=1.6;w.hurt=(w.hurt||0)+1}
    W.forEach((w,i)=>{w.back=(w.back||0)-dt;w.cd=(w.cd??R.range(.5,3))-dt;const d=dist2(w.pos.x,w.pos.z,B.pos.x,B.pos.z),ring=B.l+w.l+2.3,a0=at2(B.pos,w.pos);w.nod=.35;if(w.in){w.steer(at2(w.pos,B.pos),w.d.v*.8,9,dt);if(d<B.l+w.l+.45||(w.in-=dt)<=0){if(d<B.l+w.l+.8){w.a.play('bite',{len:.5});w.sfx('snarl',.9);if(R()<.4)B.sfx('growl',.8,.8)}w.in=0;w.back=.9;w.cd=R.range(1.6,4)}}else if(w.back>0)w.steer(at2(B.pos,w.pos),5,6,dt);else{const a=a0+(i%2?.55:-.55),x=B.pos.x+S(a)*ring,z=B.pos.z+C(a)*ring;w.steer(Math.atan2(x-w.pos.x,z-w.pos.z),2.6,5,dt);if(w.cd<0&&!W.some(q=>q.in)){w.in=1.4;w.sfx('bark',.8)}}});
    if(this.age>32||W.reduce((n,w)=>n+(w.hurt||0),0)>=5){B.sfx('roar',1);const N=new Band('pack',W[0].pos.x,W[0].pos.z);N.L=W;for(const w of W)w.band=N;const p=B.pos;N.to('flee',4);N.away=p;bands.push(N);this.L=[B];this.kind='bear';this.to('rest',8)}}
  // ---- a bear and its afternoon
  bear(dt,L,near,h){if(this.mind(dt,L,near,h))return;const b=L[0];if(this.t>this.T){this.to(this.st=='rest'?'go':'rest',R.range(5,12));this.w=b.yaw+R.range(-1.4,1.4);this.eat=R()<.7}if(this.st=='rest'){b.nod=this.eat?1.3+S(G.time*2)*.2:0;b.steer(null,0,2,dt);if(this.hd<40&&R()<dt*.08)b.sfx('growl',.6,.7)}else{if(b.block)this.w=b.yaw;b.nod=.2;b.steer(this.w,1.35,1.4,dt)}for(const c of L.slice(1)){const d=dist2(c.pos.x,c.pos.z,b.pos.x,b.pos.z);c.nod=0;c.steer(d>2.2?at2(c.pos,b.pos):null,d>2.2?clamp(d*.7,.6,4):0,4,dt)}}
}
const calm=()=>!G.boss&&!G.safe&&!G.deed&&!G.ev&&!G.story?.busy&&!(G.combat>0)&&!G.hero.dead&&!G.hero.swim;
// ---- who is about ----------------------------------------------------------------------------------------------------
// [what, how likely by day, by night, how many, ...kinds]
const deer=['herd',['Deer','Deer','Deer','Stag'],3,6],elk=['herd',['Elk','Deer','Deer'],2,4],wolves=['pack',['Wolf'],3,6],boar=['herd',['Boar','Piglet','Piglet','Piglet'],1,4,1],bison=['herd',['Bison'],3,7],foxes=['herd',['Fox'],1,3],bear=['bear',['Bear'],1,1];
const LIFE={
 0:[[4,2,...deer],[1.6,4,...wolves],[1.6,.8,...boar],[1.2,2,...foxes],[1.7,.4,'duel',['Stag'],2,2],[1.8,2.4,'hunt',['Wolf','Deer'],3,5],[1,1,...bear],[.8,.9,'brawl',['Bear','Wolf'],3,4]],
 1:[[2.6,1.4,...deer],[2.2,1,...elk],[2.6,5,...wolves],[2,1.6,...bear],[1.6,.4,'duel',['Elk'],2,2],[2.3,3,'hunt',['Wolf','Deer'],3,5],[1.4,1.4,'brawl',['Bear','Wolf'],3,5],[1,.5,...boar]],
 2:[[3.6,2.4,...bison],[2.4,1,...deer],[1.4,3,...wolves],[1.5,.4,'duel',['Bison'],2,2],[1.7,2,'hunt',['Wolf','Deer'],3,5],[1,1.6,...foxes]],
 3:[[3.4,1.6,...deer],[2.6,1.4,...boar],[1.8,4,...wolves],[1.7,.4,'duel',['Stag'],2,2],[1.6,2.2,'hunt',['Wolf','Deer'],3,5],[1.1,1,...bear],[1.2,1.8,...foxes]],
 4:[[5,3,...deer],[2,2.4,...foxes],[1.3,.4,'duel',['Stag'],2,2],[.8,2.2,...wolves],[1,.6,...boar]],
 5:[[4,2.4,'herd',['Camel'],2,5],[2.4,5,'pack',['Jackal'],3,6],[1.6,1.2,'herd',['Ibex'],2,5],[1.1,1.6,'hunt',['Jackal','Ibex'],3,4]],
 6:[[2,4,'pack',['Jackal'],3,5]],
 8:[[4,3,'herd',['Deer','Deer','Stag'],2,5,0,'#c9d8ef'],[1.4,3,...wolves],[1.4,.8,'duel',['Stag'],2,2]],
 9:[[2.6,5,'pack',['Arctic'],3,6],[2.4,1.2,'herd',['Ibex'],3,6],[1.6,1,'herd',['Elk','Deer'],2,4],[1.7,1.4,'bear',['Polar'],1,1],[2,2.6,'hunt',['Arctic','Ibex'],3,5],[1.2,1.2,'brawl',['Polar','Arctic'],3,4],[1.2,.3,'duel',['Ibex'],2,2]]};
export function band(e,x,z){const [,,kind,ks,lo,hi,brave,paint]=e,B=new Band(kind,x,z),n=R.int(lo,hi),put=(k,r,o)=>{for(let i=0;i<12;i++){const a=R()*6.28,q=R()*r+i*.25,px=x+S(a)*q,pz=z+C(a)*q;if(!ok(px,pz,.7)||B.L.some(b=>dist2(b.pos.x,b.pos.z,px,pz)<b.l+SPEC[k].l+.5))continue;return add(B,k,px,pz,{s:R.range(.92,1.07),...o})}return null};
  const coat=()=>R.pick([null,null,'#8a7d70','#4a4540','#a8957c']);
  if(kind=='hunt'){const a=R()*6.28;for(let i=0;i<R.int(3,5);i++){const b=put(ks[1]=='Deer'&&i==0?'Stag':ks[1],3.5,i>1?{s:.8}:{});if(b)b.role='prey'}for(let i=0;i<n;i++){const b=(()=>{const q=17,ox=x,oz=z;x=ox+S(a)*q;z=oz+C(a)*q;const r=put(ks[0],3.5,{paint:ks[0]=='Wolf'?coat():null});x=ox;z=oz;return r})();if(b)b.role='hunter'}if(!B.live('hunter').length)for(const b of B.L)b.role=null}
  else if(kind=='duel'){const a=R()*6.28,q=SPEC[ks[0]].l+3.4;for(const s of [1,-1]){const px=x+S(a)*q*s,pz=z+C(a)*q*s;if(!ok(px,pz,.7))return null;add(B,ks[0],px,pz,{s:R.range(1,1.08),yaw:a+(s>0?PI:0)})}}
  else if(kind=='brawl'){put(ks[0],.5);for(let i=0;i<n;i++)put(ks[1],5,{paint:ks[1]=='Wolf'?coat():null})}
  else if(ks.includes('Piglet')){const m=put('Boar',1);for(let i=1;i<n;i++){const c=put('Piglet',2.4);if(c)c.mum=m}B.brave=1}
  else{for(let i=0;i<n;i++){const k=i<1&&ks.length>1&&/Stag|Elk/.test(ks.join())?ks.find(q=>/Stag|Elk/.test(q)):R.pick(ks.filter(q=>q!='Stag'&&q!='Elk').length?ks.filter(q=>!/Stag|Elk/.test(q)||i<1):ks);put(k,2+n*.6,{paint:paint||(k=='Wolf'?coat():k=='Bear'?R.pick([null,'#2a1c14','#5c4028']):null),s:R.range(.9,1.06)*(kind=='pack'&&!i?1.12:1)})}if(kind=='bear'&&R()<.3){put(ks[0],3,{s:.45});put(ks[0],3,{s:.42})}B.brave=ks[0]=='Bison'||ks[0]=='Bear'}
  if(!B.L.length)return null;B.hungry=R()<.3;bands.push(B);return B}
function settle(h){const Z=G.zone,q=SET.quality??2,far=U.uAct.value.y;let n=0;for(const b of bands)n+=b.L.length;if(bands.length>=MAXB[q]||n>=MAXN[q]||(G.clim?.storm||0)>.6)return;
  for(let i=0;i<10;i++){const a=R()*6.28,d=R.range(38,Math.max(60,far*.86)),x=h.x+S(a)*d,z=h.z+C(a)*d;if(!ok(x,z,2.5)||town(x,z)||Z.terrain.slope(x,z)>.32||!unseen({x,z})&&d<far-6)continue;if(bands.some(b=>dist2(b.c.x,b.c.z,x,z)<34)||G.foes.some(f=>!f.dead&&dist2(f.pos.x,f.pos.z,x,z)<18)||(Z.farms||[]).some(f=>f.x!=null&&dist2(f.x,f.z,x,z)<(f.r||40)+8))continue;const T=LIFE[Z.biome(x,z)];if(!T)continue;const nt=G.sky.isNight()?1:0;let s=0;for(const e of T)s+=e[nt];let k=R()*s,e=T[0];for(const c of T)if((k-=c[nt])<=0){e=c;break}if(G.combat>0&&/pack|bear/.test(e[2]))continue;if(band(e,x,z))return}}
export function stepHerds(dt){const Z=G.zone;if(Z!=zoneOf){for(const B of bands)for(const b of B.L)b.remove();bands=[];zoneOf=Z;bT=2}if(Z.id!='world')return;const h=G.hero.pos;bT-=dt;if(bT<0){bT=1.4;if(!G.noWild&&!G.cine){settle(h);if(bands.length<2)settle(h)}}
  const far=U.uAct.value.y+26;for(let i=bands.length-1;i>=0;i--){const B=bands[i];B.step(dt);for(let k=B.L.length-1;k>=0;k--){const b=B.L[k];if(b.gone){B.L.splice(k,1);continue}if(b.update(dt)){b.remove();B.L.splice(k,1)}}if(!B.L.length||B.live().length&&(B.near>far||B.near>62&&B.age>150&&unseen(B.c))||!B.live().length&&B.hd>40){for(const b of B.L)b.remove();bands.splice(i,1)}}
  // somewhere out there, on a clear night, even when you see none of them
  if(G.sky.isNight()&&!G.noWild){howlT-=dt;if(howlT<0){howlT=R.range(24,58);const P_=bands.find(B=>B.kind=='pack'&&B.st!='howl'&&B.st!='warn'&&B.st!='flee'&&B.L[0]?.d.howl);const b=Z.biome(h.x,h.z);if(P_)P_.to('howl',9);else if(b!=7&&b!=6){const a=R()*6.28,q=R.range(46,70),p=V3(h.x+S(a)*q,h.y+4,h.z+C(a)*q),n=R.int(1,4);for(let i=0;i<n;i++)setTimeout(()=>G.zone==Z&&Audio.sfx('howl',V3(p.x+R.range(-9,9),p.y,p.z+R.range(-9,9)),.8,(b==5?1.45:1)*R.range(.85,1.15)),i*900+R()*500)}}}else howlT=Math.min(howlT,12)}
// ---- room for everybody -----------------------------------------------------------------------------------------------
// each body is one or two upright cylinders: [x,z,r]. w: how hard it is to shift
const N0=[],K3=[1,0,-1],K1=[0];let nb=0;const body=(o,p,r,h,l,yaw,w,mv)=>{const b=N0[nb]??={};nb++;b.o=o;b.p=p;b.r=r;b.h=h;b.l=l;b.s=S(yaw)*l;b.c=C(yaw)*l;b.w=w;b.mv=mv;b.k=l?K3:K1;return b};
export function stepBodies(){const H=G.hero,h=H.pos,Z=G.zone;nb=0;if(!H.dead&&!H.hidden)H.mounted?body(H,h,.44,2.2,.95,H.yaw,4,1):body(H,h,H.r||.42,1.8,0,0,2,1);if(H.horse?.away&&H.horse.root.parent)body(H.horse,H.horse.root.position,.44,2.2,.9,H.horse.root.rotation.y,6,2);
  for(const a of G.allies)if(!a.gone&&!a.down)body(a,a.pos,a.r*.9,a.h,0,0,1.5,1);for(const u of G.foes)if(!u.dead&&!u.ghost&&!u.under&&(u.alt||0)<1.2)body(u,u.pos,u.r*.92,u.h,0,0,u.boss?99:u.r*4,1);
  for(const n of G.npcs)if(n.pos&&dist2(n.pos.x,n.pos.z,h.x,h.z)<75&&n.actor?.root.visible!==false&&!n.inside){if(n.horse&&n.d?.horse)body(n,n.pos,.44,2.2,.95,n.yaw??0,30,0);else body(n,n.pos,.34,1.75,0,0,n.w&&!n.sat?8:40,n.w&&!n.sat&&!n.talking?1:0)}
  for(const B of bands)for(const b of B.L)if(!b.dead)body(b,b.pos,b.r,b.h,b.l,b.yaw,b.h*b.h*2,2);if(Z.fauna)for(const f of Z.fauna)if(f.o&&!f.o.dead)body(f.o,f.o.pos,f.o.r,f.o.h,f.o.l,f.o.yaw,f.o.h*f.o.h*2,2);if(Z.bodies)for(const f of Z.bodies)f(body);
  for(let i=0;i<nb;i++){const a=N0[i];for(let j=i+1;j<nb;j++){const b=N0[j];if(a.w>=30&&b.w>=30)continue;const R_=a.r+b.r+a.l+b.l,x0=b.p.x-a.p.x,z0=b.p.z-a.p.z;if(x0>R_||x0<-R_||z0>R_||z0<-R_||a.p.y>b.p.y+b.h||b.p.y>a.p.y+a.h)continue;if(a.o.team&&b.o.team&&a.o.team==b.o.team&&a.o.team=='foe'||a.o==H&&b.o.team=='foe'||a.o.team=='hero'&&b.o==H)continue;
    for(const e of a.k)for(const f of b.k){let x=b.p.x+b.s*f-a.p.x-a.s*e,z=b.p.z+b.c*f-a.p.z-a.c*e;const m=a.r+b.r,d2=x*x+z*z;if(d2>=m*m)continue;let d=Math.sqrt(d2);if(d<1e-3){x=.01;z=.01;d=.014}const q=(m-d)*.9,k=a.w/(a.w+b.w),ka=a.mv?(b.mv?1-k:1):0,kb=b.mv?(a.mv?k:1):0;x/=d;z/=d;if(ka){a.p.x-=x*q*ka;a.p.z-=z*q*ka;a.o.shoved=1}if(kb){b.p.x+=x*q*kb;b.p.z+=z*q*kb;b.o.shoved=1}}}}
  // nobody is pushed into a wall
  for(let i=0;i<nb;i++){const a=N0[i];if(a.o.shoved&&a.mv==1){a.o.shoved=0;Z.resolve(a.p,a.r,a.h)}}}
