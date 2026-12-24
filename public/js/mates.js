// Friends in the same world. Everybody plays their own story in their own browser; what is shared is who is standing where,
// what it looks like when they swing, and one set of foes. Each foe is run by one player at a time, and the others see a copy.
import {THREE,V3,clamp,damp,angDamp,R,dist2,on,emit} from './util.js';
import {A} from './assets.js';
import {CLASSES,RACES,BOSSES,ITEMS} from './data.js';
import {G,SET,it,base} from './core.js';
import {Hero} from './hero.js';
import {Unit,defOf} from './units.js';
import {Boss} from './bosses.js';
import {shoot} from './combat.js';
import {strike,endStrike,tapped,hasMove} from './strikes.js';
import {stow} from './weapons.js';
import {makeMount} from './creatures.js';
import {PLACES as P} from './places.js';
import {ROOMS} from './interiors.js';
import {slotOf} from './npcs.js';
import {dropGroup} from './things.js';
import {Audio} from './audio.js';
import {Net} from './net.js';
// a ship of your own: friends on another one are somewhere else
const ZID=()=>G.zone.solo?G.zone.id+':'+Net.slot:G.zone.id;
export const COL=['#f0c95a','#6fb8ff','#ff93b4','#8ee58c'];
const ST=['free','attack','cast','block','aim','draw','dodge','hurt','dead','climb','slip'];
const r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1000)/1000,num=(v,a,b,d=0)=>typeof v=='number'&&isFinite(v)?clamp(v,a,b):d;
const zoneName=id=>id=='world'?'':P[id]?.n||ROOMS[id]?.n||{shadow:'the Shadow Realm',heaven:'the Heaven Realm'}[id]||'somewhere odd';
// ---- the shared state -------------------------------------------------------------------------------------------
export const N=G.net={n:0,L:new Map(),now:0,out:[],cur:null,seed:null,here:false,asked:new Map(),gone:new Map(),tS:0,tF:0,tQ:0,tT:0,k:0,hello:null,talk:[],
  get list(){return [...N.L.values()]},
  near(){const o=[];for(const m of N.L.values())if(m.here&&!m.busy&&!m.dead&&!m.hidden)o.push(m);return o},
  within(src,f){if(!N.here)return f();const c=N.cur;N.cur=src;try{return f()}finally{N.cur=c}},
  // before a place is torn down, friends step out of it
  away(){for(const m of N.L.values())m.leave()},
  // ---- foes that somebody else is running
  hit(u,d,o){if(o.src?.mate||o.net)return;Net.send(['h',u.nk,r2(d),{t:o.t,c:o.crit?1:0,v:o.heavy?1:0,p:r2(o.poise??1),k:r2(o.kb||0),d:o.dir?[r2(o.dir.x),r2(o.dir.z)]:0,s:o.status||0,o:o.dot?1:0,m:o.mv||0}],true,u.net-1)},
  fwd(u,k,...a){Net.send(['e',u.nk,k,...a],true,u.net-1);return true},
  take(u){if(N.now-(u._tk||-9)<.8)return;u._tk=N.now;N.fwd(u,'A')},
  died(u,o){if(!N.here||u.team!='foe'||o.net==2)return;N.gone.set(key(u),N.now);if(u.net)return;flush();Net.send(['d',ZID(),key(u),o.dir?[r2(o.dir.x),r2(o.dir.z)]:0,o.heavy?1:0])},
  ghost(u,dt){if(N.now-u.nT>1.8||!N.n){u.net=0;if(u.guest){u.remove();return true}u.home.copy(u.pos);u.wait=.6;u.gen=null;u.stun=0;return false}
    const q=u.nq,p=u.pos,age=Math.min(.25,N.now-u.nT),tx=q.x+q.vx*age,tz=q.z+q.vz*age;if(dist2(p.x,p.z,tx,tz)>7){p.x=tx;p.z=tz;p.y=q.y}p.x=damp(p.x,tx,13,dt);p.z=damp(p.z,tz,13,dt);p.y=damp(p.y,q.y,13,dt);u.vel.set(q.vx,0,q.vz);u.yaw=angDamp(u.yaw,q.w,13,dt);u.alt=damp(u.alt,q.a,13,dt);
    const f=q.f,S=u.st;u.state=f&1?'fight':'idle';u.stun=f&2?.3:0;u.under=f&4?1:0;if('under' in u.actor||f&4)u.actor.under=u.under;u.hideMe=f&8?1:0;u.inv=f&16?1:0;u.guard=f&32?.3:0;for(const [b,k] of FL)if(f&b)S[k]=.3;else delete S[k];u.aiming=f&2048?1:0;if(u.boss)u.flying=f&4096?1:0;if(N.now>(u.hpT||0))u.hp=Math.max(1,q.h*u.hpMax);
    if(S.burn&&R()<dt*14)G.fx.fire(V3(p.x+R.range(-.3,.3)*u.r*2,p.y+R.range(.2,u.h*.8),p.z+R.range(-.3,.3)*u.r*2),1,.9);
    u.T=q.T<0?null:q.T==Net.slot?G.hero:N.L.get(q.T)||null;u.dist=u.T?dist2(u.T.pos.x,u.T.pos.z,p.x,p.z):9;u.show(dt,dist2(p.x,p.z,G.cam.position.x,G.cam.position.z),S.freeze||S.sleep);return true},
  shot(p){const s=N.cur;if(!s||!N.here)return;if(s!=G.hero&&s.net)return;const src=s==G.hero?0:key(s);if(p.team=='foe'&&p.refl){const f=p.onHit;p.onHit=(u,...a)=>u.mate?1:f(u,...a)}for(const k of ['onHit','onEnd','onBoom'])if(p[k]){const f=p[k];p[k]=(...a)=>N.within(s,()=>f(...a))}
    const T=p.target;add(src,'q',{f:v3(p.from),d:v3(p.vel.clone().normalize()),s:p.speed,g:p.grav,k:p.kind,t:p.type,c:hex(p.c),z:p.size,r:p.r,l:p.life,h:p.homing?r2(p.homing):0,T:p.homing&&T?(T==G.hero?'@'+Net.slot:T.mate?'@'+T.slot:T.nk):0,x:p.explode||0,e:p.elem?1:0,b:p.burn?1:0,i:p.spin||0,L:p.lit?1:0,n:p.team=='none'?1:0,m:p.team=='foe'&&p.refl?r2(p.refl/2.2):0,S:p.st||0,P:p.pierce?1:0})}};
Object.defineProperty(G,'mates',{get:()=>N.list});
const FL=[[64,'burn'],[128,'poison'],[256,'slow'],[512,'freeze'],[1024,'sleep']];
const v3=p=>[r2(p.x),r2(p.y),r2(p.z)],hex=c=>typeof c=='string'?c:c?.isColor?'#'+c.getHexString():'#ffffff';
// one name for the same foe in everybody's world
function key(u){if(u.nk)return u.nk;if(u.boss)return u.nk='boss:'+u.id;if(u.id=='mimic'&&u.home)return u.nk='mim:'+Math.round(u.home.x)+','+Math.round(u.home.z);if(u.group){let i=0;for(const f of G.foes)if(f!=u&&f.group==u.group&&f.uid<u.uid)i++;return u.nk=u.group+'|'+i}return u.nk='@'+Net.slot+':'+u.uid}
const find=k=>G.foes.find(u=>key(u)==k&&!u.gone);
// ---- noticing what our own hero and our own foes do ---------------------------------------------------------------
function add(src,...e){N.out.push([src,...e]);if(N.out.length>26)flush()}
function flush(){if(!N.out.length)return;Net.send(['x',ZID(),N.out]);N.out=[]}
const pick=(o,K)=>{const q={};for(const k of K)if(o[k]!=null)q[k]=typeof o[k]=='number'?r3(o[k]):o[k]===true?1:o[k];return q};
const PK=['speed','from','to','fade','out','hold','loop','len'],SK=['hit','end','wind','arms','left'];
function tap(a,u){if(a._net===u)return;a._net=u;const play=a.play,stop=a.stop;if(play)a.play=function(n,o={}){if(N.here&&!u.net&&live(u))add(u==G.hero?0:key(u),'a',n,pick(o,PK));return play.call(this,n,o)};if(stop)a.stop=function(o=.15){if(N.here&&!u.net&&live(u)&&this.over)add(u==G.hero?0:key(u),'z',r2(o));return stop.call(this,o)}}
const live=u=>u==G.hero||!u.dead&&N.k>0&&u._far!==1;
tapped.on=(a,m,o)=>{const u=a._net;if(!N.here||!u||u.net||!live(u))return;const s=u==G.hero?0:key(u);if(m==null){add(s,'e',o?1:0);return}const mv=u==G.hero&&u.state=='attack'&&u.mv?{...pick(u.mv,['m','hit','to','sp','k','heavy','shot','arc','reach']),x:u.mv.x?plain(u.mv.x):0}:0;add(s,'s',m,pick(o,SK),mv)};
const plain=o=>{const q={};for(const k in o)if(/number|string|boolean/.test(typeof o[k]))q[k]=o[k];return q};
// effects: whatever is drawn while one of ours is acting is drawn at the friends' places as well
const FXN='burst hit dust smoke fire heal ring wave sphere pillar strike beam tele dome light sigil crack stain shock wall ghost cut shafts skull bolt slashArc gather impact explosion teeth vines shards flame boom'.split(' ');
const enc=(v,s,d=0)=>{if(v==null||typeof v=='boolean')return v?1:0;if(typeof v=='number')return isFinite(v)?r3(v):0;if(typeof v=='string')return v.slice(0,40);if(v.isVector3)return {v:v3(v)};if(v.isColor)return hex(v);if(typeof v=='function'){let p;try{p=v()}catch(e){return 0}if(!p?.isVector3)return 0;const q=s.pos,c=Math.cos(s.yaw),n=Math.sin(s.yaw),x=p.x-q.x,z=p.z-q.z;return {w:[r2(x*c-z*n),r2(p.y-q.y),r2(x*n+z*c)]}}if(v.actor||v.armature)return v==s||v==s.actor?{a:v.actor?1:2}:undefined;if(d>1||v.isObject3D)return undefined;if(Array.isArray(v))return v.slice(0,12).map(q=>enc(q,s,d+1));const o={};for(const k in v){const q=enc(v[k],s,d+1);if(q!==undefined&&v[k]!=null)o[k]=q}return {o}};
let wired=0,budget=0;
function wire(){if(wired)return;wired=1;const F=G.fx;for(const m of FXN){const f=F[m];if(typeof f!='function')continue;F[m]=function(...a){const c=N.cur;if(!c||!N.here)return f.apply(this,a);if(!c.net&&budget-->0){const q=a.map(v=>enc(v,c));if(!q.includes(undefined))add(c==G.hero?0:key(c),'f',m,q)}N.cur=null;try{return f.apply(this,a)}finally{N.cur=c}}}
  const p=F.p;F.p=function(x,y,z,o={}){const c=N.cur;if(c&&N.here&&!c.net&&o.kind==4&&o.size>=.5&&budget-->0)add(c==G.hero?0:key(c),'f','p',[r2(x),r2(y),r2(z),enc(o,c)]);return p.call(this,x,y,z,o)};
  const s=Audio.sfx;Audio.sfx=function(n,q,v,r){const c=N.cur;if(c&&N.here&&!c.net&&budget-->0)add(c==G.hero?0:key(c),'y',n,v3(q||c.pos),r2(v??1),r?r2(r):0);return s.call(this,n,q,v,r)}}
const ACTS=['attack','land','castBolt','fire','cast','spell','dodge','startBlock','guard','breakGuard','potion','mount','dismount','jump','stagger'];
function wireHero(h){tap(h.actor,h);if(h._w)return;h._w=1;for(const k of ACTS){const f=h[k];h[k]=(...a)=>N.within(h,()=>f.apply(h,a))}}
// ---- a friend's body ------------------------------------------------------------------------------------------------
const EQ={w1:'weapon',w2:'weapon',armour:'armour',head:'relic',neck:'relic',back:'relic',ring:'relic',feet:'relic',hip:'relic'};
export const cleanName=s=>String(s??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202f\u2066-\u206f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,16);
const own=(o,k)=>typeof k=='string'&&Object.prototype.hasOwnProperty.call(o,k);
function cleanLook(o){if(!o||typeof o!='object')return null;const L={hero:/^(torren|caleen|ren)$/.test(o.hero)?o.hero:'torren',cls:own(CLASSES,o.cls)?o.cls:'swordsman',race:own(RACES,o.race)?o.race:'human',ups:Array.isArray(o.ups)?o.ups.filter(u=>/^[a-z_]{1,24}$/.test(u)).slice(0,5):[],helm:!!o.helm,lvl:Math.round(num(o.lvl,1,99,1)),cur:o.cur=='w2'?'w2':'w1',mount:/^(cat|horse:[a-z]{2,12})$/.test(o.mount)?o.mount:'horse:bay',name:cleanName(o.name)||'Friend',eq:{}};for(const k in EQ){const v=o.eq?.[k];L.eq[k]=typeof v=='string'&&v.length<48&&own(ITEMS,base(v))&&it(v).type==EQ[k]?v:null}L.eq.armour??='worn_clothes';if(!it(L.eq.armour))L.eq.armour='worn_clothes';return L}
export class Mate extends Hero{
  constructor(slot,L){super();this.slot=slot;this.mate=1;this.c=COL[slot]||'#fff';this.zoneId=null;this.here=false;this.busy=false;this.q=null;this.at=-9;this.hf=1;this.tx=0;this.tz=0;this.map=null;this.pin=null;this.say=null;this.setLook(L)}
  look(){return this.L||null}
  get hp(){return (this.hf??1)*100}set hp(v){}get hpMax(){return 100}get wid(){return this.L?.eq[this.L.cur]||'fists'}get lv(){return this.L?.lvl||1}
  // what our own healing and shielding arts do to a friend
  heal(n){if(!this.here||!(n>.4))return;Net.send(['b','heal',r2(n)],true,this.slot)}
  set ward(v){if(v>0)Net.send(['b','ward',r2(v)],true,this.slot)}get ward(){return 0}
  set regenT(v){if(v>1)Net.send(['b','regen',r2(v)],true,this.slot)}get regenT(){return 0}
  setLook(L){this.L=L;this.name=L.name;if(this.mountKind!=L.mount&&this.horse){this.horse.root.removeFromParent();this.horse=null}this.mountKind=L.mount;try{this.build()}catch(e){console.warn('look',e.message);this.L={...L,eq:{armour:'worn_clothes',w1:null,w2:null},ups:[]};this.build()}}
  footfall(){const v=Math.hypot(this.vel.x,this.vel.z);if(v<.6||this.air||this.swim||this.mounted||this.state=='dodge')return;Audio.sfx(this.surf(),this.pos,this.crouch?.2:v>6?.6:.35)}
  leave(){this.here=false;this.actor.root.removeFromParent();this.horse?.root.removeFromParent();this.trail&&(this.trail.on=false);this.trail2&&(this.trail2.on=false)}
  // a blow from one of our foes: their browser decides what it does
  hurt(d,o={}){if(this.dead||!this.here||this.busy)return 0;if(this.state=='dodge'&&this.t<.4&&!o.dot)return 0;const s=o.src;Net.send(['H',s&&s.pos&&s.team!='hero'?key(s):0,r2(d),{t:o.t,s:o.status||0,k:r2(o.kb||0),v:o.heavy?1:0,u:o.unblock?1:0,d:o.dir?[r2(o.dir.x),r2(o.dir.z)]:0,o:o.dot?1:0,h:o.shot?1:0}],true,this.slot);if(o.dir&&!o.dot)this.actor.jolt(o.dir.x,o.dir.z,o.heavy?1.2:.7);return 1}
  status(s){if(this.here)Net.send(['b','st',s],true,this.slot)}
  stagger(){}knock(){}die(){}breakGuard(){}
  got(m){const [,z,x,y,zz,w,vx,vz,st,f,aw,ap,hf,hv,mx,mz]=m;const q={x:num(x,-9e3,9e3),y:num(y,-500,2500),z:num(zz,-9e3,9e3),w:num(w,-1e4,1e4),vx:num(vx,-40,40),vz:num(vz,-40,40)};const zid=typeof z=='string'?z.slice(0,40):null,hop=zid!=this.zoneId||!this.q;this.zoneId=zid;this.q=q;this.at=N.now;this.hf=num(hf,0,1,1);this.map=[num(mx,-3e3,3e3),num(mz,-3e3,3e3)];const F=this.f=f|0;this.hv=num(hv,0,30);this.aimYaw=num(aw,-1e4,1e4);this.aimPitch=num(ap,-1.5,1.5);
    const s=ST[st|0]||'free';if(s!=this.state){if(s=='attack'&&!(this.mvT>N.now-.3))this.mv={m:'cutR',hit:.3,to:.6,sp:1,arc:1,reach:.5,k:1};this.state=s;this.t=0;if(s!='attack')this.trails(false)}
    this.air=!!(F&1);this.swim=!!(F&2);this.crouch=!!(F&4);const mo=!!(F&8);this.sprinting=!!(F&32);this.combatIdle=!!(F&64);this.lock=F&128?this:null;this.vanish=F&256?1:0;this.busy=!!(F&512);this.gate=!!(F&1024);this.shootT=F&2048?Math.max(this.shootT||0,.1):this.shootT;this.hidden=!!(F&4096);
    if(mo!=this.mounted)this.saddle(mo);if(hop)this.pos.set(q.x,q.y,q.z),this.yaw=q.w}
  saddle(on){this.mounted=on;const a=this.actor;if(on){try{this.horse??=makeMount(this.mountKind)}catch(e){this.horse=makeMount('horse:bay')}this.mk=0;this.from=null;G.zone.root.add(this.horse.root);this.horse.root.visible=true;a.stop(0)}else{a.seat=null;a.root.rotation.set(0,this.yaw,0);a.root.scale.setScalar(a.scale);this.horse?.root.removeFromParent()}if(a.wmesh)a.wmesh.visible=!on;if(a.shield)a.shield.visible=!on}
  update(dt){const q=this.q,here=!!q&&this.zoneId==ZID()&&!G.moving&&G.mode!='title';if(!here){if(this.here)this.leave();return}const p=this.pos,a=this.actor;if(!this.here){this.here=true;p.set(q.x,q.y,q.z);this.yaw=q.w;if(this.mounted&&this.horse)G.zone.root.add(this.horse.root)}if(a.root.parent!=G.zone.root)G.zone.root.add(a.root);
    this.t+=dt;for(const k of ['shootT','inv'])if(this[k]>0)this[k]-=dt;const old=N.now-this.at,age=Math.min(.22,old);if(old>2.5){q.vx=q.vz=0;this.busy=true}
    const tx=q.x+q.vx*age,tz=q.z+q.vz*age,far=dist2(p.x,p.z,tx,tz);if(far>9)p.set(tx,q.y,tz);p.x=damp(p.x,tx,12,dt);p.z=damp(p.z,tz,12,dt);p.y=damp(p.y,q.y,14,dt);this.vel.x=damp(this.vel.x,q.vx,14,dt);this.vel.z=damp(this.vel.z,q.vz,14,dt);this.yaw=angDamp(this.yaw,q.w,15,dt);this.vy=this.air?-3:0;
    const v=Math.hypot(this.vel.x,this.vel.z),cd=dist2(p.x,p.z,G.cam.position.x,G.cam.position.z);if(!!(this.f&16)!=!!a.stowed)stow(a,!!(this.f&16));if(this.state=='attack'&&this.mv){const m=this.mv;this.trails(this.t>m.hit*.5&&this.t<m.hit+.15&&!m.shot)}
    const cl=this.state=='climb'||this.state=='slip';a.speed=this.mounted?this.hv*1.2:cl?0:v;this.sync();const show=!this.hidden&&G.mode!='cine'&&cd<230;
    if(this.mounted&&this.horse){const m=this.horse;m.root.position.copy(p);m.root.rotation.y=this.yaw;m.root.visible=show;m.air=this.air;m.vy=0;m.ridden=1;m.speed=this.hv;m.update(dt);this.rideOn(dt);a.loop('Driving_Loop',.2)}else this.locomote(v,dt);
    a.gnd=this.air||this.swim||this.mounted||cl||this.state=='dodge'?null:this.gnd??=(x,z)=>G.zone.ground(x,z,this.pos.y+.6);a.root.visible=show;a.pitch=this.sprinting?.12:0;if(this.state!='dead'&&a.over?.name=='Death01')a.stop(.1);if(this.vanish&&R()<dt*20)G.fx.smoke(V3(p.x,p.y+R.range(.3,1.4),p.z),1,'#2a2a3a',.6);a.update(dt,cd<90)}
  remove(){this.leave();if(this.trail)G.fx.dropTrail(this.trail);if(this.trail2)G.fx.dropTrail(this.trail2);this.trail=this.trail2=null;this.actor.dispose()}}
// ---- messages in ------------------------------------------------------------------------------------------------------
const mateOf=s=>N.L.get(s);const dir=d=>Array.isArray(d)?V3(num(d[0],-1,1),0,num(d[1],-1,1)):null;
const IN={
  L(s,o,v){const L=cleanLook(o);if(!L)return;let m=mateOf(s);const fresh=!m;if(m)m.setLook(L);else{m=new Mate(s,L);N.L.set(s,m);N.n=N.L.size;start();emit('toast',L.name+' joined');Audio.sting('new');Net.send(['L',myLook()],true,s);N.tS=0}N.ui=1;if(fresh)emit('party')},
  s(s,...m){mateOf(s)?.got([s,...m])},
  t(s,x){const m=mateOf(s);x=String(x??'').slice(0,160).trim();if(!m||!x)return;m.sT=(m.sT||[]).filter(t=>N.now-t<6);if(m.sT.length>6)return;m.sT.push(N.now);heard(m,x)},
  i(s,x,z){const m=mateOf(s);if(!m)return;m.pin=typeof x=='number'?[num(x,-3e3,3e3),num(z,-3e3,3e3)]:null;if(m.pin)emit('toast',m.name+' marked a place on the map');N.ui=1},
  T(s,t,q){if(s===0&&Number.isInteger(q)&&q>0&&q<2e8)N.mine=q;if(s===0&&typeof t=='number'&&G.zone&&G.mode!='title'){const k=G.sky;let d=((num(t,0,24)-k.time)%24+36)%24-12;if(Math.abs(d)>.04)k.time=(k.time+(Math.abs(d)>1.5?d:d*.25)+24)%24}},
  f(s,z,list){if(z!==ZID()||G.moving||!Array.isArray(list)||!mateOf(s)?.here)return;for(const r of list.slice(0,40))if(Array.isArray(r))row(s,r)},
  '?'(s,z,k){if(z!==ZID()||typeof k!='string')return;const u=find(k);if(u&&!u.net&&!u.dead)Net.send(['n',z,k,{i:u.id,l:u.lv,e:u.elite&&!u.def.elite?1:0,n:u.elite?u.name:0,b:u.boss?1:0,x:r2(u.pos.x),z:r2(u.pos.z),v:typeof u.o.v=='string'?u.o.v:0}],true,s)},
  n(s,z,k,o){if(z!==ZID()||G.moving||typeof k!='string'||k.length>70||!o||find(k)||G.foes.length>70)return;const x=num(o.x,-9e3,9e3),zz=num(o.z,-9e3,9e3);if(dist2(x,zz,G.hero.pos.x,G.hero.pos.z)>140)return;let u;try{if(o.b){if(!own(BOSSES,o.i)&&!/ogre$/.test(o.i)||o.i=='mirror')return;u=new Boss(o.i,x,zz,{yaw:0})}else{if(!own(Object(defOf(o.i)||{}),'hp'))return;u=new Unit(o.i,x,zz,{lv:Math.round(num(o.l,1,80,1)),elite:!!o.e,name:o.n?cleanName(o.n).slice(0,40):undefined,v:typeof o.v=='string'?o.v:undefined})}}catch(e){console.warn('foe',o.i,e.message);return}u.nk=k;u.guest=1;u.net=s+1;u.nT=N.now;u.nq={x,y:u.pos.y,z:zz,w:0,vx:0,vz:0,h:1,f:0,a:0,T:-1};tap(u.actor,u)},
  d(s,z,k,d,v){if(z!==ZID()||typeof k!='string')return;N.gone.set(k,N.now);const u=find(k);if(!u||u.dead)return;u.net=0;u.reborn=1;u.inv=0;const m=mateOf(s);u.die({net:2,dir:dir(d)||undefined,heavy:!!v,src:m});if(u.boss&&u.guest&&!G.boss){G.ui.bossBar(null);N.bb=null}},
  o(s,z,k){if(z!==ZID())return;const u=find(k);if(u&&u.net==s+1){u.net=0;u.nT=N.now;u.home.copy(u.pos);u.state='fight';u.wait=.3}},
  h(s,k,d,o){const u=find(k),m=mateOf(s);if(!u||!m||u.dead||u.net||!o)return;u.hurt(num(d,0,4e4),{t:own(DTY,o.t)?o.t:'Force',crit:!!o.c,heavy:!!o.v,poise:num(o.p,0,6,1),kb:num(o.k,0,16),dir:dir(o.d)||undefined,status:typeof o.s=='string'?o.s:null,dot:o.o?1:0,mv:typeof o.m=='string'?o.m:undefined,src:m,net:1})},
  e(s,k,w,a,b){const u=find(k),m=mateOf(s);if(!u||!m||u.dead||u.net)return;if(w=='S'&&typeof a=='string')u.status(a,typeof b=='number'?num(b,.1,12):undefined);else if(w=='G')u.stagger(num(a,.1,4,1));else if(w=='A')u.aggro(m);else if(w=='P')u.parried()},
  H(s,k,d,o){const h=G.hero,m=mateOf(s);if(!m?.here||!o||h.dead)return;const u=k?find(k):null,t=own(DTY,o.t)?o.t:'Force';const r=h.hurt(num(d,0,G.st.hpMax*1.6),{t,src:u||undefined,status:typeof o.s=='string'?o.s:null,kb:num(o.k,0,16),heavy:!!o.v,unblock:!!o.u,dir:dir(o.d)||undefined,dot:o.o?1:0,shot:o.h?1:0});if(r=='parry'&&u?.net)N.fwd(u,'P')},
  b(s,k,v){const h=G.hero,m=mateOf(s);if(!m?.here||h.dead)return;if(k=='heal'){h.heal(G.st.hpMax*num(v,0,60)/100);G.fx.heal(h.pos);if(N.now-(m.hT||-9)>4){m.hT=N.now;emit('toast',m.name+' heals you')}}else if(k=='ward'||k=='regen'){h.buff[k]=Math.max(h.buff[k]||0,num(v,0,40));emit('toast',m.name+(k=='ward'?' shields you':' lends you strength'))}else if(k=='st'&&typeof v=='string')h.status(v)},
  r(s){const h=G.hero,m=mateOf(s);if(!h.dead||!m)return;G.dying=0;G.slowT=0;G.slow=1;emit('raised');h.revive();G.s.hp=G.st.hpMax*.45;h.inv=2;h.actor.play('LayToIdle',{speed:1.3});G.fx.heal(h.pos,'#ffe0a0');Audio.sfx('heal');emit('toast',m.name+' got you back on your feet')},
  g(s,i){const m=mateOf(s);if(m?.here)pose(m,i|0)},
  x(s,z,L){const m=mateOf(s);if(!m?.here||z!==ZID()||G.moving||!Array.isArray(L))return;if(document.hidden)return;m.bud=Math.min(120,(m.bud??60)+(N.now-(m.bT||0))*300);m.bT=N.now;for(const e of L.slice(0,40)){if(!Array.isArray(e)||m.bud--<0)break;const u=e[0]===0?m:find(e[0]);if(!u||u!=m&&u.net!=s+1)continue;try{DO[e[1]]?.(u,e,m)}catch(x){}}}};
const DTY={Slashing:1,Piercing:1,Bludgeoning:1,Flame:1,Frost:1,Lightning:1,Thunder:1,Necrotic:1,Psychic:1,Radiant:1,Erose:1,Acid:1,Poison:1,Rough:1,Force:1};
const nums=(o,K,a,b)=>{const q={};for(const k of K)if(o?.[k]!=null)q[k]=num(+o[k],a,b);return q};
const dec=(v,u,k,d=0)=>{if(typeof v=='number')return /^(n|m)$/.test(k)?num(v,0,48):num(v,-9e3,9e3);if(typeof v=='string')return /^[\w #.:-]{0,40}$/.test(v)?v:'#ffffff';if(!v||typeof v!='object')return 0;if(Array.isArray(v.v))return V3(...[0,1,2].map(i=>num(v.v[i],-9e3,9e3)));if(Array.isArray(v.w)){const w=[0,1,2].map(i=>num(v.w[i],-60,60));return ()=>{const c=Math.cos(u.yaw),n=Math.sin(u.yaw),p=u.pos;return V3(p.x+w[0]*c+w[2]*n,p.y+w[1],p.z-w[0]*n+w[2]*c)}}if(v.a)return v.a==2?u.actor:u;if(d>2)return 0;if(Array.isArray(v))return v.slice(0,12).map(q=>dec(q,u,k,d+1));const o={};if(v.o)for(const k in v.o)if(/^\w{1,8}$/.test(k)&&k!='__proto__')o[k]=dec(v.o[k],u,k,d+1);return o};
// how many of a thing an effect may ask for, by place in its arguments
const CNT={dust:[1,44],smoke:[1,40],fire:[1,12],teeth:[2,24],vines:[2,28],shards:[2,40]},SHOT={arrow:1,orb:1,rock:1,ice:1,moon:1,knife:1};
const DO={
  a(u,e){const n=e[2],a=u.actor;if(typeof n!='string'||u.hum!==false&&a.clip&&!A.clips[n.replace(/:u$/,'')])return;const o=e[3]||{};a.play(n,{...nums(o,['speed'],.05,6),...nums(o,['from','to','fade','out','len'],0,8),hold:!!o.hold,loop:!!o.loop});if(u.mate&&/Consume|Interact|PickUp/.test(n))u.state=='attack'&&(u.state='free')},
  z(u,e){u.actor.stop(num(e[2],0,1,.15))},
  s(u,e){const m=e[2];if(!hasMove(m))return;const v=e[4];if(u.mate&&v&&hasMove(v.m)){u.mv={m:v.m,...nums(v,['hit','to'],.02,4),...nums(v,['sp','k','arc','reach'],0,8),heavy:v.heavy?1:0,shot:v.shot?1:0,x:v.x&&typeof v.x=='object'?plain(v.x):undefined};u.mvT=N.now;u.state='attack';u.t=0}if(m=='loose'&&u.mate)u.shootT=.45;strike(u.actor,m,{hit:.2,end:.6,...nums(e[3],SK,0,6)});if(!u.mate&&u.hum&&u.actor.wmesh)u.trail??=G.fx.trail(()=>u.tip(),'#ff9a80',.15)},
  e(u,e){endStrike(u.actor,e[2])},
  f(u,e){const m=e[2];if(m!='p'&&!FXN.includes(m)||!Array.isArray(e[3]))return;if(dist2(u.pos.x,u.pos.z,G.hero.pos.x,G.hero.pos.z)>90)return;const a=e[3].slice(0,8).map(v=>dec(v,u));const c=CNT[m];if(c&&typeof a[c[0]]=='number')a[c[0]]=clamp(a[c[0]],0,c[1]);if(m=='tele'&&a[2]&&!(a[2].r<30||a[2].len<60))return;G.fx[m](...a)},
  y(u,e){if(typeof e[2]=='string'&&Array.isArray(e[3]))Audio.sfx(e[2],V3(...[0,1,2].map(i=>num(e[3][i],-9e3,9e3))),num(e[4],0,1.6,1)*.85,e[5]?num(e[5],.3,3,1):undefined)},
  q(u,e,m){const q=e[2];if(!q||!own(SHOT,q.k))return;const tg=q.T?(q.T=='@'+Net.slot?G.hero:q.T[0]=='@'?mateOf(+q.T[1]):find(q.T)):null,foe=!u.mate,dm=foe?num(q.m,0,G.st.hpMax*1.6):0,t=own(DTY,q.t)?q.t:'Force';shoot({from:V3(...[0,1,2].map(i=>num(q.f?.[i],-9e3,9e3))),dir:V3(...[0,1,2].map(i=>num(q.d?.[i],-1,1))),speed:num(q.s,1,70,20),grav:num(q.g,0,30),kind:q.k,type:t,c:/^#[0-9a-f]{3,6}$/i.test(q.c)?q.c:'#ffffff',size:q.z?num(q.z,.03,4,.16):undefined,r:num(q.r,.05,2,.25),life:num(q.l,.1,8,3),homing:tg?num(q.h,0,9):0,target:tg,explode:num(q.x,0,10),elem:!!q.e,burn:q.b?1:0,spin:num(q.i,0,9),lit:q.L?1:0,pierce:!!q.P,src:u,team:q.n?'none':foe?'foe':'hero',refl:dm*2.2,onHit:(v,k=1)=>{if(!dm||v.mate)return 1;const r=v.hurt(dm*k,{t,src:u,status:typeof q.S=='string'?q.S:null,kb:2,shot:1,dir:V3(v.pos.x-u.pos.x,0,v.pos.z-u.pos.z).normalize()});if(r=='parry')return 'reflect'}})}};
// one line about one foe
function row(s,r){const [k,x,y,z,w,h,f,a,T,vx,vz]=r;if(typeof k!='string')return;const g=N.gone.get(k);if(g!=null&&N.now-g<9)return;let u=find(k);const X=num(x,-9e3,9e3),Z=num(z,-9e3,9e3);if(!u){if(dist2(X,Z,G.hero.pos.x,G.hero.pos.z)>115)return;const t=N.asked.get(k);if(t!=null&&N.now-t<1.2)return;N.asked.set(k,N.now);Net.send(['?',ZID(),k],true,s);return}if(u.dead)return;
  if(!u.net){const mf=u.state=='fight'?1:0,tf=f&1;if(!(tf>mf||tf==mf&&s<Net.slot||N.paused))return;yieldTo(u,s)}else if(u.net!=s+1){if(!(s+1<u.net||N.now-u.nT>.7))return;u.net=s+1}
  const q=u.nq??={};q.x=X;q.y=num(y,-500,2500);q.z=Z;q.w=num(w,-1e4,1e4);if(q.h!=null&&h<q.h)u.hpT=0;q.h=num(h,0,1,1);q.f=f|0;q.a=num(a,-5,80);q.T=T|0;q.vx=num(vx,-30,30);q.vz=num(vz,-30,30);u.nT=N.now}
function yieldTo(u,s){u.cancel(0);u.busyT=0;u.stun=0;u.tok=0;u.net=s+1;u.nT=N.now;u.nq??={x:u.pos.x,y:u.pos.y,z:u.pos.z,w:u.yaw,vx:0,vz:0,h:u.hp/u.hpMax,f:0,a:0,T:-1};if(u.state=='mimic')u.wake()}
// ---- messages out -----------------------------------------------------------------------------------------------------
export const myName=()=>cleanName(SET.name)||{torren:'Torren',caleen:'Caleen',ren:'Ren'}[G.s?.hero]||'Friend';
const myLook=()=>{const s=G.s;return {hero:s.hero,cls:s.cls,race:s.race,ups:s.ups,helm:s.helm,lvl:s.lvl,cur:s.cur,mount:s.mount||'horse:bay',eq:s.eq,name:myName()}};
const spotOf=()=>{const h=G.hero.pos,id=G.zone.id;if(id=='world')return [h.x,h.z];const d=ROOMS[id]&&slotOf(id);const o=d?d.stand||d.door:P[id]?.door||G.s.out||[0,80];return [o[0],o[1]]};
function me(){const h=G.hero,s=G.s,z=G.zone,a=h.actor;const f=(h.air?1:0)|(h.swim?2:0)|(h.crouch?4:0)|(h.mounted?8:0)|(a.stowed?16:0)|(h.sprinting?32:0)|(h.combatIdle?64:0)|(h.lock?128:0)|(h.vanish>0?256:0)|(!/^(play|dead)$/.test(G.mode)?512:0)|(z.gateOpen?1024:0)|(h.shootT>0?2048:0)|(h.hidden?4096:0),[mx,mz]=spotOf();const v=h.mounted?[Math.sin(h.yaw)*h.hv,Math.cos(h.yaw)*h.hv]:h.state=='dodge'?[Math.sin(h.dodgeYaw)*8,Math.cos(h.dodgeYaw)*8]:[h.vel.x,h.vel.z];
  return ['s',z.id,r2(h.pos.x),r2(h.pos.y),r2(h.pos.z),r2(h.yaw%6.2832),r2(v[0]),r2(v[1]),ST.indexOf(h.state),f,r2((h.aimYaw??h.yaw)%6.2832),r2(h.aimPitch||0),r3(s.hp/G.st.hpMax),r2(h.hv||0),r2(mx),r2(mz)]}
function foes(slow){const h=G.hero.pos,near=N.near(),L=[];for(const u of G.foes.slice()){u._far=1;if(u.dead||u.gone||u.net||u.state=='mimic'||u.state=='script')continue;let d=1e9,b=null;for(const m of N.L.values())if(m.here){const q=dist2(m.pos.x,m.pos.z,u.pos.x,u.pos.z);if(q<d){d=q;b=m}}if(d>110)continue;u._far=0;tap(u.actor,u);const fight=u.state=='fight';if(!fight&&slow)continue;
    // somebody else is much closer: let them run it
    if(fight&&!u.gen&&!(G.boss?.includes(u))&&b&&near.includes(b)&&d<45&&dist2(h.x,h.z,u.pos.x,u.pos.z)>75){flush();Net.send(['o',ZID(),key(u)],true,b.slot);yieldTo(u,b.slot);continue}L.push([fight?d:d+200,u])}
  L.sort((a,b)=>a[0]-b[0]);const out=L.slice(0,26).map(([,u])=>{const S=u.st,p=u.pos,T=u.T;let f=(u.state=='fight'?1:0)|(u.stun>0?2:0)|(u.under?4:0)|(u.hideMe?8:0)|(u.inv?16:0)|(u.guard>0?32:0)|(u.aiming?2048:0)|(u.flying?4096:0);for(const [b,k] of FL)if(S[k]>0)f|=b;const v=u.dashT>0?[Math.sin(u.yaw)*u.dashV,Math.cos(u.yaw)*u.dashV]:[u.vel.x,u.vel.z];return [key(u),r2(p.x),r2(p.y),r2(p.z),r2(u.yaw%6.2832),r3(u.hp/u.hpMax),f,r2(u.alt||0),T==G.hero?Net.slot:T?.mate?T.slot:-1,r2(v[0]),r2(v[1])]});for(let i=0;i<out.length;i+=13)Net.send(['f',ZID(),out.slice(i,i+13)],false)}
// ---- every frame --------------------------------------------------------------------------------------------------------
export function stepNet(dt){N.now+=dt;N.hud?.(dt);if(!Net.role||!N.n)return;if(!G.s||G.mode=='title'||G.mode=='create')return;const h=G.hero;wireHero(h);budget=Math.min(40,budget+dt*260);
  let here=false;for(const m of N.L.values()){m.update(dt);if(m.here)here=true}N.here=here;if(!here){N.out.length=0;N.cur=null}
  N.paused=G.mode!='play';
  // the way we look, when it changes
  if((N.tQ-=dt)<0){N.tQ=.6;const L=myLook(),k=JSON.stringify(L);if(k!=N.hello){N.hello=k;Net.send(['L',L])}for(const [k,t] of N.gone)if(N.now-t>30)N.gone.delete(k);const p=JSON.stringify(G.s.pin||null);if(p!=N.pinK){N.pinK=p;Net.send(G.s.pin?['i',r2(G.s.pin[0]),r2(G.s.pin[1])]:['i',null])}for(const m of N.L.values())if(m.here&&m.gate&&G.zone.openGate&&!G.zone.gateOpen&&!G.boss&&G.mode=='play'){G.zone.openGate();for(const q of G.zone.seals||[])q.done=true}helpBoss()}
  if((N.tS-=dt)<0){const m=me(),k=m.join();if(k!=N.meK||(N.idle=(N.idle||0)+1)>5){N.meK=k;N.idle=0;Net.send(m,false)}N.tS=here?.075:.4}
  if(here&&!N.paused&&(N.tF-=dt)<0){N.tF=.1;N.k++;foes(N.k%4)}
  if((N.tO=(N.tO||0)-dt)<0){N.tO=.045;flush()}
  if(Net.role=='host'&&(N.tT-=dt)<0){N.tT=4;Net.send(['T',r3(G.sky.time),G.s.mine?.seed|0])}}
// a friend's boss gets its name across the top of our screen too
function helpBoss(){if(G.boss){N.bb=null;return}const B=G.foes.filter(u=>u.boss&&u.guest&&!u.dead&&u.state=='fight'&&dist2(u.pos.x,u.pos.z,G.hero.pos.x,G.hero.pos.z)<60),k=B.map(b=>b.uid).join();if(k==(N.bb||''))return;N.bb=k;G.ui.bossBar(B.length?B:null)}
// somebody lying on the ground
export function netUse(f){for(const m of N.L.values())if(m.here&&m.state=='dead')f(m.pos.x,m.pos.z,2.8,{label:'Help '+m.name+' up',icon:'heal',x:m.pos.x,z:m.pos.z,act(){G.hero.actor.play('Interact',{speed:1.2});Net.send(['r'],true,m.slot);G.fx.heal(m.pos,'#ffe0a0');Audio.sfx('heal',m.pos)}},m.pos.y)}
// ---- talking with your hands ----------------------------------------------------------------------------------------------
export const GEST=[['Nod','Yes',{speed:1}],['Dance','Dance_Loop',{loop:true}],['Sit','Sitting_Idle_Loop',{loop:true}],['Fold arms','Idle_FoldArms_Loop',{loop:true}],['Wave them over','Idle_Torch_Loop',{loop:true,to:0}],['Warm hands','Fixing_Kneeling',{loop:true}]];
function pose(u,i){const g=GEST[i];if(g)u.actor.play(g[1],{...g[2],fade:.2})}
let gi=-1;export function gesture(i){const h=G.hero;if(G.mode!='play'||h.state!='free'||h.mounted||h.swim||h.air||h.inCombat)return;if(i==null){if(h.gest!=null&&gi==GEST.length-1){h.actor.stop(.2);h.gest=null;gi=-1;return}i=gi=(gi+1)%GEST.length}else gi=i;if(!h.actor.stowed)stow(h.actor,true);h.awayT=-1;pose(h,i);h.gest=i;emit('gesture',GEST[i][0])}
export function heard(m,x){m.say=x;m.sayT=N.now+6;N.talk.push([m.name,x,m.c]);if(N.talk.length>30)N.talk.shift();emit('chat',m.name,x,m.c)}
export function speak(x){x=String(x||'').slice(0,160).trim();if(!x||!N.n)return;Net.send(['t',x]);N.talk.push([myName(),x,COL[Net.slot]]);emit('chat',myName(),x,COL[Net.slot])}
// ---- coming and going -------------------------------------------------------------------------------------------------------
function start(){wire();if(N.seed==null){N.seed=7;if(!(G.combat>0)&&G.zone?.spawns)for(const sp of G.zone.spawns)if(sp.on&&sp.units&&!sp.units.some(u=>u.state=='fight'))dropGroup(sp)}}
function drop(s,why){const m=N.L.get(s);if(!m)return;for(const u of G.foes.slice())if(u.net==s+1)u.nT=-99;m.remove();N.L.delete(s);N.n=N.L.size;if(!N.n)over();N.ui=1;emit('toast',m.name+(why||' left'));emit('party')}
function over(){N.here=false;N.out.length=0;N.cur=null;N.seed=null;N.asked.clear();N.gone.clear();N.hello=N.meK=N.pinK=null;N.mine=0}
export function quitNet(){if(Net.role){import('./net.js').then(m=>m.leave())}}
Net.on.msg=m=>{const [s,k,...a]=m;if(!G.s||!G.hero||typeof s!='number'||s==Net.slot||s<0||s>3||!own(IN,k))return;if(k!='L'&&!N.L.has(s))return;try{IN[k](s,...a)}catch(e){console.warn('net',k,e.message)}};
Net.on.join=()=>{if(G.s)Net.send(['L',myLook()]);N.ui=1};
Net.on.left=s=>drop(s);
Net.on.end=w=>{const had=N.n;for(const m of N.list){for(const u of G.foes.slice())if(u.net==m.slot+1)u.nT=-99;m.remove()}N.L.clear();N.n=0;over();N.ui=1;emit('netend',w,had);emit('party')};
Net.on.state=(st,x)=>{N.ui=1;if(st=='guest'&&G.s)Net.send(['L',myLook()]);emit('netstate',st,x)};
export {zoneName};
