// The big moments of a boss fight: the show of strength before it, the turn when they stop holding back, and the last blow.
import {THREE,V3,clamp,lerp,R,on} from './util.js';
import {G,it} from './core.js';
import {Audio} from './audio.js';
import {strike,endStrike} from './strikes.js';
import {cine} from './cine.js';
import {bowPose} from './units.js';
import {Story} from './story.js';
const PI=Math.PI,sin=Math.sin,cos=Math.cos;
const rel=(x,z,y,r,f)=>[x-cos(y)*r+sin(y)*f,z+sin(y)*r+cos(y)*f];
const gy=(x,z,y)=>G.zone.ground(x,z,y);
const tall=b=>Math.max(b.h||2,1.6);
const slow=(k,t)=>{G.slow=k;G.slowT=t};
// c, c2: colours. t: what their power does where it lands. k: what they call up. p: what is said when they turn, twice
const S_={
 serpent:{c:'#5ab8ff',c2:'#e8f8ff',t:'Erose',k:'water',p:['The pool starts to boil','It has stopped playing with its food']},
 kraken:{c:'#4ab0d8',c2:'#ff5a40',t:'Erose',k:'water',p:['It lets go of the ship, and goes under','It has stopped wanting the ship. It wants you.']},
 warden:{c:'#8ae070',c2:'#e8ffd0',t:'Rough',k:'stone',p:['“Lockdown.”','“No visitors. No appeals.”']},
 bat:{c:'#b060ff',c2:'#ff5070',t:'Necrotic',k:'dark',p:['“One dinner down, two to go.”','The count loses count']},
 skarr:{c:'#e8dcc0',c2:'#b060ff',t:'Necrotic',k:'bone',p:['“I will take the ribs myself.”','Every bone in the hall stands up']},
 silkmother:{c:'#d8f0c0',c2:'#8ad05a',t:'Poison',k:'web',p:['“You woke them.”','Ten thousand small sounds at once']},
 titan:{c:'#ffb050',c2:'#ffe0a0',t:'Rough',k:'stone',p:['“The delivery fights back. Good.”','The den shakes with him']},
 abomination:{c:'#90ff80',c2:'#ff6a50',t:'Lightning',k:'bolt',p:['The stitches begin to spark','“BROTHER… HELP… ME… HIT…”']},
 broodmother:{c:'#ffe890',c2:'#ff90e0',t:'Radiant',k:'holy',p:['Every broken light turns toward her','“Then you will be mended too.”']},
 frostfang:{c:'#9adcff',c2:'#ffffff',t:'Frost',k:'ice',p:['The lake bed freezes under your boots','The water is coming back']},
 incendius:{c:'#ff8a30',c2:'#ffe080',t:'Flame',k:'fire',p:['The mountain answers it','It burns blue at the edges now']},
 lightning:{c:'#ffe860',c2:'#ffffff',t:'Lightning',k:'bolt',p:['The storm picks a side','You can no longer hear yourself think']},
 kingogre:{c:'#ff8a4a',c2:'#ffd0a0',t:'Rough',k:'stone',p:['“BROTHER! IT BITES!”','He has stopped being hungry. He is angry.']},
 highogre:{c:'#ffb04a',c2:'#ffe0b0',t:'Rough',k:'stone',p:['“You hurt my BROTHER.”','“Now nobody shares.”']},
 griffin:{c:'#ffe0a0',c2:'#ffffff',t:'Force',k:'wind',p:['It remembers what it is guarding','One more scar will not stop it']},
 valorhorn:{c:'#ff5a20',c2:'#ffd070',t:'Flame',k:'fire',p:['The summit begins to melt','The Apex Dragon stands to its full height']},
 masked:{c:'#ff5030',c2:'#8a3ae0',t:'Flame',k:'fire',p:['“Better. Get angry.”','“THERE you are.”']},
 zaegurs:{c:'#a040ff',c2:'#ff4a6a',t:'Necrotic',k:'dark',p:['“Straighter.”','“Now I will stand up straight.”']},
 demonking:{c:'#ff3a30',c2:'#a040ff',t:'Necrotic',k:'dark',p:['“I have been called worse by better.”','Every soul he holds begins to scream']},
 archangel:{c:'#ffe8a0',c2:'#ffffff',t:'Radiant',k:'holy',p:['“Might. You have shown me one.”','“Resilience. Two.”']},
 starkeeper:{c:'#a0b8ff',c2:'#ffffff',t:'Radiant',k:'star',p:['“Nine hundred and four. Nine hundred and five…”','“You made me lose my place.”']},
 mirror:{c:'#d0e8ff',c2:'#ffffff',t:'Force',k:'glass',p:['It has learned that one','It knows what you will do next']}};
export const sig=b=>S_[b.id]||S_.warden;
const head=b=>b.actor.world(b.hum?'Head':'head');
const mid=(b,k=.55)=>V3(b.pos.x,b.pos.y+(b.alt||0)+tall(b)*k,b.pos.z);
// how high the whole of them reaches, and a lens that keeps all of it in the picture. r, k: aside and in front, in shares of the right distance
const reach=b=>b.tp??=Math.max(tall(b),Math.min(tall(b)*2.2,(b.hum?0:head(b).y-b.pos.y-(b.alt||0)+.5)));
const see=(c,b,p)=>{const o=mid(b,.6),q=c.safe(o,p);return q};
const frame=(c,b)=>{const T=reach(b)*(b.hum?1:1.1),d=T*1.75+3.2,L=b.hum?.45:.52;const at=(r,k,u)=>{const [x,z]=rel(b.pos.x,b.pos.z,b.yaw,r*d,k*d);return V3(x,Math.max(gy(x,z,b.pos.y+2)+.45,b.pos.y+u*T),z)};let sd=0;return (r,k,u,lu=0,o={})=>{let p=at(r*(sd||1),k,u),q=see(c,b,p);if(!o.t){sd=1;p=at(r,k,u);q=see(c,b,p);const o_=mid(b,.6),f=q.distanceTo(o_)/p.distanceTo(o_);if(f<.8){const p2=at(-r,k,u),q2=see(c,b,p2);if(q2.distanceTo(o_)/p2.distanceTo(o_)>f+.05){sd=-1;q=q2}}}c.cam(q,[b.pos.x,b.pos.y+(b.alt||0)+T*(L+lu),b.pos.z],{shot:1,...o})}};
// one ring of what they command, r metres out
function call(b,S,r,big=1){const F=G.fx,p=b.pos,n=Math.max(5,Math.round(r*1.5));for(let i=0;i<n;i++){const a=i/n*PI*2+r,x=p.x+sin(a)*r,z=p.z+cos(a)*r,y=gy(x,z,p.y+1.5);if(Math.abs(y-p.y)>4)continue;const q=V3(x,y,z);switch(S.k){
  case 'fire':F.pillar(q,.45*big,S.c,.6,4+big*3,20);for(let j=0;j<4;j++)F.flame(x,y+.2,z,{vy:R.range(3,8)*big,size:R.range(.4,.9)*big,life:R.range(.4,.9)});break;
  case 'water':F.pillar(q,.4*big,S.c,.7,4+big*2,16);F.burst(q,{n:9,c:S.c2,c2:S.c,sp:2.4,up:9*big,grav:14,size:.16,life:1,kind:1,i:1.5});break;
  case 'ice':if(i%2==0)F.teeth(q,.9*big,5,{kind:'ice'});F.burst(q,{n:4,c:'#e8f8ff',sp:2,up:3,size:.4,grow:2,life:1,kind:2,soft:1,a:.4});break;
  case 'bolt':if(i%3==0)F.strike(q,S.c,40);else F.burst(q,{n:5,c:S.c,sp:6,kind:1,size:.07,life:.4,i:3,up:4});break;
  case 'stone':if(i%2)F.teeth(q,.8*big,4,{});F.shards(V3(x,y+.2,z),'#8a7a62',5,{soft:1,sp:4,up:6*big,size:.16,i:1,floor:y+.03});F.dust(q,3,G.zone.dustC||'#a89878',1.2*big);break;
  case 'web':F.vines(q,.7*big,3,3,'#dfe6d8');F.burst(q,{n:5,c:S.c,sp:3,up:4,size:.1,life:.8,kind:4,i:1.6});break;
  case 'bone':if(i%3==0)F.skull(V3(x,y+.8,z),.55*big,S.c2,1.2,{v:V3(0,2.2,0)});F.shards(V3(x,y+.2,z),'#e8dcc0',5,{soft:1,sp:3,up:7*big,size:.14,i:1,floor:y+.03});break;
  case 'wind':F.dust(q,4,'#e8eef4',1.6*big);F.burst(V3(x,y+1,z),{n:5,c:'#fff',sp:1,dx:cos(a)*11,dz:-sin(a)*11,up:2,kind:1,size:.06,life:.5,i:1.8});break;
  case 'star':if(i%2==0){F.beam(V3(x,y+34,z),q,S.c,.14*big,.5);F.impact(V3(x,y+.2,z),'Radiant',S.c,.7)}break;
  case 'holy':F.pillar(q,.35*big,S.c,.9,9+big*4,20);F.burst(q,{n:5,c:'#fff6d0',sp:1.4,up:4,size:.13,life:1,kind:4,i:2.2});break;
  case 'glass':F.shards(V3(x,y+1,z),'#e8f6ff',7,{c2:S.c,sp:5,up:4,size:.17,floor:y+.03});break;
  default:F.smoke(V3(x,y+.4,z),3,'#1a0a2a',1.4*big);F.burst(q,{n:7,c:S.c,c2:S.c2,sp:1.6,up:6*big,size:.13,life:1,kind:4,i:2.2});if(i%4==0)F.skull(V3(x,y+1,z),.6*big,S.c,1.1,{v:V3(0,2.6,0)})}}
  F.light(V3(p.x,p.y+2,p.z),S.c,40*big,r*3+8,.35)}
const SND={fire:'flame',water:'water',ice:'crit',bolt:'thunder',stone:'stomp',web:'hiss',bone:'rock',wind:'wing',star:'magic',holy:'holy',glass:'crit',dark:'dark'};
async function power(c,b,S,n=4,gap=.26,r0=2.2){const H=tall(b),st=Math.max(1.7,H*.42),F=G.fx;F.crack({...b.pos},H*.9+2,S.c,4,1);F.sigil(b.pos,H*.9+1.6,S.c,2.4,{n:8,m:3,c2:S.c2,spin:2});for(let i=0;i<n;i++){call(b,S,b.r+r0+i*st,.8+i*.16);F.wave(b.pos,b.r+r0+i*st+1,S.c,.5,1.6);Audio.sfx(SND[S.k]||'boom',null,1.1,.8+i*.08);c.shake(.35+i*.16);await c.wait(gap)}}
// arms wide, head back, everything they have
const roar=(b,len=2)=>{if(b.hum){b.actor.play('OverhandThrow',{speed:.55,to:.55,hold:true,fade:.2});if(!/skarr|warden|abom|ogre/.test(b.id))Audio.sfx('dark',null,1)}else b.actor.play('roar',{len})};
const blow=(b,len=1)=>{if(b.hum){b.actor.play('Sword_Attack',{speed:.95,fade:.08});strike(b.actor,'over',{hit:.34,end:.95})}else b.actor.play(b.id=='serpent'||b.id=='silkmother'||b.id=='broodmother'||b.id=='bat'||b.id=='griffin'?'bite':'slam',{len})};
// lens a hand's breadth from the eyes, and something lights up in them
function eyes(c,b,S,k=1){const H=tall(b),q=head(b),s=b.hum?(b.actor.scale||1):1,d=b.hum?1.25*s:H*.62+.7,a=b.yaw+.42;const p=V3(q.x+sin(a)*d,q.y,q.z+cos(a)*d),l=q.clone();c.track((t,dt)=>{l.lerp(head(b),1-Math.exp(-7*dt));const e=d*(1-Math.min(t,1.6)*.13);return {p:V3(l.x+sin(a)*e,Math.max(l.y+(b.hum?.05*s:H*.05),gy(l.x+sin(a)*e,l.z+cos(a)*e,l.y+1)+.25),l.z+cos(a)*e),l:V3(l.x,l.y+(b.hum?.05*s:0),l.z),f:32-Math.min(t,1.6)*4}});const F=G.fx;F.light(p,S.c,14,6,1.2);let t=0;c.prop(new THREE.Group(),dt=>{t+=dt;if(t<1.1&&R()<dt*50){const h=head(b);F.p(h.x+R.range(-.5,.5)*d*.5,h.y+R.range(-.4,.2)*d*.4,h.z+R.range(-.5,.5)*d*.5,{c:S.c,vy:R.range(.3,1.4),size:.05*d*k,life:.6,kind:4,i:2.6})}})}
// from low down in front of the party
function heroes(c,T,b){const m=T.me,a=Math.atan2(b.pos.x-m.pos.x,b.pos.z-m.pos.z),[x,z]=rel(m.pos.x,m.pos.z,a,1.1,2.5),[x2,z2]=rel(m.pos.x,m.pos.z,a,.5,2.1),y=m.pos.y;c.cam([x,y+.45,z],[m.pos.x,y+1.35,m.pos.z],{fov:46});c.cam([x2,y+.6,z2],[m.pos.x,y+1.45,m.pos.z],{fov:38,t:1.1,shot:1});for(const k in T){const p=T[k];if(!p.hum||!p.id)continue;p.goYaw=p.yaw=Math.atan2(b.pos.x-p.pos.x,b.pos.z-p.pos.z);const w=it(p.actor.wid||'fists')?.k||'';if(!/bow|staff|lute/.test(w))p.idle='Sword_Idle'}if(m.actor.wmesh){const q=m.actor.world('hand_r');G.fx.p(q.x,q.y+.3,q.z,{c:'#fff',size:.45,life:.3,kind:4,i:3,grow:1.3})}Audio.sfx('draw',null,1.2);Audio.sfx('clang',null,.35,1.2)}
// they run at each other and meet in the middle. The big ones just bring something down where you were
async function clash(c,T,b,S){const m=T.me,F=G.fx,H=tall(b),p0=m.pos.clone(),b0=b.pos.clone(),dx=b.pos.x-m.pos.x,dz=b.pos.z-m.pos.z,D=Math.hypot(dx,dz)||1,ux=dx/D,uz=dz/D,a=Math.atan2(dx,dz),small=b.hum&&H<4.2&&!b.fixed;if(D<4.5)return;const meet=small?.5:Math.max(.25,1-(b.r+3.4)/D),X=m.pos.x+dx*meet,Z=m.pos.z+dz*meet,gap=.55+(small?b.r*.55:0);const sx=uz,sz=-ux;
  const w=Math.max(3.4,H*1.05);c.cam([X+sx*(w+2.2),gy(X,Z,p0.y+1)+.8,Z+sz*(w+2.2)],[X,gy(X,Z,p0.y+1)+H*.36+.3,Z],{fov:50});m.idle='Sprint_Loop';const T1=.85;let t=0;const kx=X-ux*gap,kz=Z-uz*gap;m.goYaw=m.yaw=a;m.sp=8;
  c.prop(new THREE.Group(),dt=>{if(t>=T1)return;t=Math.min(T1,t+dt);const u=t/T1,e=u*u*(1.6-.6*u);m.pos.x=lerp(p0.x,kx,e);m.pos.z=lerp(p0.z,kz,e);m.pos.y=gy(m.pos.x,m.pos.z,m.pos.y+1);m.actor.speed=9;if(small){b.pos.x=lerp(b0.x,X+ux*gap,e);b.pos.z=lerp(b0.z,Z+uz*gap,e);b.pos.y=gy(b.pos.x,b.pos.z,b.pos.y+1)}if(R()<dt*30)F.dust(m.pos,2,G.zone.dustC||'#b8a68a',.8)});
  Audio.sfx('swing',null,.8);await c.wait(.5);if(small){strike(m.actor,'crash',{hit:.33,end:.95});blow(b)}else{blow(b,.95);Audio.sfx(b.k>1?'roar':'heavy',null,1)}await c.wait(.35);const at=V3(X,gy(X,Z,p0.y+1)+1.35,Z);m.idle='Sword_Idle';
  if(small){G.post.fx.flash=.35;slow(.1,.55);F.hit(at,'Radiant',1);F.shock(at,3.4,S.c,.4);F.burst(at,{n:50,c:'#fff4d0',c2:S.c,sp:13,kind:1,size:.08,life:.7,i:3.6,grav:9});F.light(at,'#ffe8c0',60,14,.3);Audio.sfx('parry',null,1.3);Audio.sfx('clang',null,1);c.shake(.25);const [x,z]=rel(X,Z,a,3.7,-.5);c.cam([x,at.y+.1,z],[X,at.y-.05,Z],{fov:40,shot:1});await c.wait(.16);F.wave(V3(X,at.y-1.3,Z),6,S.c,.6,1.6);c.shove(m,-ux*2.6,-uz*2.6,.5);m.play('Hit_Chest',{speed:.8});Audio.sfx('boom',null,.8);await c.wait(.5)}
  else{const s=1,lx=kx+sx*3.6*s,lz=kz+sz*3.6*s;const j=c.leap(m,lx,lz,1.1,{yaw:a,t:.55});slow(.3,.4);await c.wait(.16);F.explosion(V3(kx+ux*.6,at.y-1.1,kz+uz*.6),3.4,S.c,S.t);F.crack(V3(kx,at.y-1.35,kz),3,S.c,3,1);c.shake(1);Audio.sfx('boom',null,1.3);G.post.fx.flash=.22;await j;m.idle='Sword_Idle';await c.wait(.35)}
  return ()=>{b.pos.copy(b0);m.pos.copy(p0);m.o.fixY=m.o.free=0;m.path=null}}
export async function showdown(c,T,B,D,f,H,d){const b=B[0],S=sig(b),F=G.fx,fr=frame(c,b);c.drift=0;
  eyes(c,b,S);Audio.sfx('growl',null,.9,.7);await c.wait(1.25);
  fr(-.38,1.1,.12,.06,{fov:50});fr(-.2,.92,.16,.08,{t:1.9,fov:44});for(const q of B)roar(q,2.2);Audio.sfx('roar',null,1.7);await power(c,b,S);await c.wait(.45);for(const q of B)q.hum&&q.actor.stop(.25);
  if(T.me.actor.root.visible){heroes(c,T,b);await c.wait(1.15);const back=await clash(c,T,b,S);
   back&&back()}
  fr(-.3,.95,.3,0,{fov:46});fr(-.2,.84,.4,.03,{t:2.4,fov:42});F.wave(b.pos,b.r+6,S.c,.6,2);F.shock(mid(b),H,S.c,.42,{a:.6});F.light(mid(b),S.c,12+H*8,H*4,.4);call(b,S,b.r+2,1);c.shake(.45);Audio.sfx('boom',null,1.2);if(!b.hum)b.actor.play('roar',{len:1.8});G.ui.card(D.n,D.title,2.4);await c.wait(1.9);if(T.me.actor.root.visible){c.reveal(T.me,b,H);await c.wait(1.1)}}
// ---- they stop holding back -----------------------------------------------------------------------------------------
let wait_=null;
on('phase',(b,n)=>{if(n>0&&b.boss)wait_={b,n}});
export function stepEpic(dt){const B=G.boss;if(!B){wait_=null;return}for(const b of B)if(b.phase>0&&!b.dead&&!b.hideMe&&!b.under&&!b.inv){const S=sig(b),H=tall(b);if(R()<dt*(10+b.phase*14)){const a=R()*6.28,r=b.r*(.5+R()*.8);G.fx.p(b.pos.x+sin(a)*r,b.pos.y+(b.alt||0)+R()*H*.8,b.pos.z+cos(a)*r,{c:R()<.6?S.c:S.c2,vy:R.range(.8,2.6),size:R.range(.07,.17)*(H>4?1.6:1),life:R.range(.5,1),kind:4,i:2.2})}}
  const q=wait_;if(!q)return;const b=q.b;if(b.dead||b.gone){wait_=null;return}if(G.mode!='play'||G.cine||b.flying||b.phaseLock||b.hideMe||b.under||b.inv||b.alt>.6||G.hero.dead||G.hero.air)return;wait_=null;turn(b,q.n)}
function hush(){for(const s of G.shots)if(s.team!='hero')s.dead=1;for(const a of G.areas)if(a.team!='hero')a.life=0}
async function turn(b,n){if(b.onTurn)return b.onTurn(n);const S=sig(b);if(G.net?.n||G.test&&!G.testCine){G.ui.toast(S.p[n-1]);G.fx.wave(b.pos,9,S.c,.6,2);G.fx.boom(mid(b),tall(b)*1.4,S.c);Audio.sfx('roar',b.pos,1.4);G.fx.shake(.6);return}
  const h=G.hero,B=G.boss,H=tall(b),d=H*1.9+4,F=G.fx,lock=h.lock;for(const q of B){q.cancel(.6);q.st0=q.state;q.state='script';q.inv=1}hush();b.yaw=Math.atan2(h.pos.x-b.pos.x,h.pos.z-b.pos.z);
  await cine(async c=>{const fr=frame(c,b),rr=reach(b);
    slow(.35,.3);Audio.sfx('heavy',null,.8,.6);if(n==1)eyes(c,b,S,1.4);else{fr(.35,.8,.1,.05,{fov:46});fr(.25,.7,.12,.08,{fov:40,t:1})}b.hum?b.actor.play('Hit_Chest',{speed:.6}):b.actor.play('stagger',{len:.8});let u=0;c.prop(new THREE.Group(),dt=>{u+=dt;if(u<1&&R()<dt*90)F.gather(()=>mid(b,.6),S.c,.3,{n:3,r:H*.9,big:.8})});await c.wait(n==1?.85:1);
    roar(b,2);Audio.sfx('roar',null,1.8,n==2?.8:1);if(n==2){let a=b.yaw-.9;c.track((t,dt)=>{a+=dt*1.15;const r=rr*1.55+2.6,x=b.pos.x+sin(a)*r,z=b.pos.z+cos(a)*r;return {p:see(c,b,V3(x,Math.max(gy(x,z,b.pos.y+2)+.5,b.pos.y+.9),z)),l:V3(b.pos.x,b.pos.y+rr*.5,b.pos.z),f:50}})}else{fr(-.4,1.02,.12,.05,{fov:50});fr(-.25,.86,.16,.08,{fov:44,t:1.6})}
    G.post.fx.flash=.2;F.shock(mid(b),H*1.2,S.c,.42,{a:.6});F.light(mid(b),S.c,12+H*8,H*4,.4);G.ui.card(b.name||b.def?.n||'',S.p[n-1],2.2);const q=h.pos,k=Math.hypot(q.x-b.pos.x,q.z-b.pos.z)||1;let s=0;const dx=(q.x-b.pos.x)/k,dz=(q.z-b.pos.z)/k;c.prop(new THREE.Group(),dt=>{s+=dt;if(s>.2&&s<.65&&k<b.r+9){h.pos.x+=dx*dt*9*(1-(s-.2)/.45);h.pos.z+=dz*dt*9*(1-(s-.2)/.45);G.zone.resolve(h.pos,.42,1.8)}});h.actor.play('Hit_Head',{speed:.7});await power(c,b,S,n==2?5:3,n==2?.3:.24);await c.wait(n==2?.6:.45)
  },()=>{for(const q of B){q.state=q.st0=='script'?'fight':q.st0||'fight';q.inv=0;q.wait=.7}b.hum&&b.actor.stop(.2);h.inv=Math.max(h.inv,1);h.lock=lock&&!lock.dead?lock:null;G.combat=3},{sheathe:false,dof:.35})}
// the ash that rises: watch it happen
on('rebirth',b=>{if(G.net?.n||G.test&&!G.testCine)return;const h=G.hero,H=tall(b);h.god=1;cine(async c=>{let a=b.yaw+.6;c.track((t,dt)=>{a+=dt*.5;const r=H*1.5+4,x=b.pos.x+sin(a)*r,z=b.pos.z+cos(a)*r;return {p:V3(x,Math.max(gy(x,z)+.5,b.pos.y+1.1),z),l:V3(b.pos.x,b.pos.y+H*.25+t*.6,b.pos.z),f:48}});await c.wait(1.1);G.ui.card('Incendius','It was only ash. Ash is where it starts.',2.4);await c.wait(2.3);G.post.fx.flash=.6;c.shake(1);await c.wait(.8)},()=>{h.god=0;h.inv=1.4},{sheathe:false})});
// ---- the last blow --------------------------------------------------------------------------------------------------
const drop=(c,T)=>{for(const p of new Set(Object.values(T)))if(p.pup){p.remove();const i=c.props.indexOf(p);if(i>=0)c.props.splice(i,1)}};
export async function lastBlow(c,b,party){const h=G.hero,S=sig(b),F=G.fx,H=tall(b),A=G.arenaLast;let a=Math.atan2(h.pos.x-b.pos.x,h.pos.z-b.pos.z);const n=b.r+8.5;let [x,z]=rel(b.pos.x,b.pos.z,a,0,n);if(A&&Math.hypot(x-A.x,z-A.z)>A.r-1.5){a=Math.atan2(A.x-b.pos.x,A.z-b.pos.z);[x,z]=rel(b.pos.x,b.pos.z,a,0,n)}if(Math.abs(gy(x,z,b.pos.y+1.5)-b.pos.y)>3.5)return;
  b.keep=1;b.yaw=a;c.prop(new THREE.Group(),()=>{b.dieT=0});const T=party(c,x,z,a+PI,{armed:1}),m=T.me,k=it(m.actor.wid||'fists')?.k||'fist',shot=/bow/.test(k),mag=/staff|lute/.test(k),y0=b.pos.y,ux=-sin(a),uz=-cos(a);
  if(b.hum){b.actor.play('Hit_Chest',{speed:.3,hold:true});strike(b.actor,'daze',{wind:.1,hit:.6,end:4})}else b.actor.play('stagger',{len:3.4});
  // face to face: it is nearly done, and still standing
  {const [cx,cz]=rel(b.pos.x,b.pos.z,a,H*.45+1.2,-H*.55-2);c.cam([cx,Math.max(gy(cx,cz,y0+2)+.6,y0+H*.7),cz],[x,y0+1.2,z],{fov:44});c.drift=.25}Audio.sfx('growl',null,.8,.7);await c.wait(.95);c.drift=0;
  const at=mid(b,.5);
  if(shot||mag){const [px,pz]=rel(m.pos.x,m.pos.z,a+PI,1.5,1.2);c.cam([px,m.pos.y+1.1,pz],[m.pos.x,m.pos.y+1.45,m.pos.z],{fov:40});c.cam([px-ux*.3,m.pos.y+1.3,pz-uz*.3],[m.pos.x,m.pos.y+1.5,m.pos.z],{fov:32,t:1,shot:1});F.sigil(m.pos,1.8,S.c2,1.6,{n:8,m:3});if(mag){m.play('Sword_Regular_C',{speed:.7,hold:true,to:.9});strike(m.actor,'mCharge',{hit:.95,end:1.5,wind:.7})}else{const A=m.actor,o0=A.post;let on=1;A.post=function(dt){o0?.call(this,dt);bowPose(this,dt,on,{})};c.prop(new THREE.Group(),(dt,t)=>{on=t<1.5?1:0})}c.prop(new THREE.Group(),(dt,t)=>{if(t<.95)F.gather(()=>m.actor.world(mag?'hand_r':'hand_l'),S.c2,.25,{n:2,r:1.2})});Audio.sfx(mag?'magic':'draw',null,1);await c.wait(1);
   const s=m.actor.world(mag?'hand_r':'hand_l'),q=s.clone(),T1=.62;let t=0;Audio.sfx(mag?'cast':'bow',null,1.2);const cm=F.comet(()=>q,mag?.5:.16,mag?'#c8d8ff':'#fff0c0',.35);c.prop(new THREE.Group(),dt=>{if(t>=T1)return;t=Math.min(T1,t+dt);q.lerpVectors(s,at,t/T1);F.p(q.x,q.y,q.z,{c:S.c2,size:mag?.8:.4,life:.12,kind:4,i:3});F.light(q,'#ffe8c0',20,8,.1)});c.track(()=>({p:V3(q.x-ux*2.6-uz*.7,q.y+.35,q.z-uz*2.6+ux*.7),l:V3(at.x,lerp(q.y,at.y,.7),at.z),f:62}));slow(.45,.9);await c.wait(T1);F.endTrail(cm)}
  else{const L=b.r+2.6,tx=b.pos.x-ux*L,tz=b.pos.z-uz*L;m.idle='Sprint_Loop';let t=0;const T1=.75,p0=m.pos.clone();Audio.sfx('swing',null,.6);c.prop(new THREE.Group(),dt=>{if(t>=T1)return;t=Math.min(T1,t+dt);const u=t/T1;m.pos.x=lerp(p0.x,tx,u);m.pos.z=lerp(p0.z,tz,u);m.actor.speed=9;if(R()<dt*30)F.dust(m.pos,2,G.zone.dustC||'#b8a68a',.8)});c.track(()=>({p:V3(m.pos.x-uz*2.6-ux*.4,m.pos.y+.7,m.pos.z+ux*2.6-uz*.4),l:V3(m.pos.x+ux*1.4,m.pos.y+1.3,m.pos.z+uz*1.4),f:54}));await c.wait(T1);
   const up=Math.min(H*.55,3.2)+.8,J=.8;strike(m.actor,'leap',{hit:J*.86,end:J+.6});const j=c.leap(m,b.pos.x-ux*(b.r+.7),b.pos.z-uz*(b.r+.7),up,{t:J,yaw:a+PI});strike(m.actor,'leap',{hit:J*.86,end:J+.6});c.track(()=>({p:V3(tx-ux*2.2+uz*2.4,y0+.5,tz-uz*2.2-ux*2.4),l:V3(m.pos.x,m.pos.y+1.1,m.pos.z),f:56}));slow(.4,.95);const c3=F.comet(()=>m.actor.world('hand_r',V3(0,.7,0)),.4,S.c2,.4);await c.wait(J*.84);F.endTrail(c3);j.catch?.(()=>{})}
  // contact: everything stops
  G.post.fx.flash=.7;slow(.06,.6);F.hit(at,S.t,1);F.shock(at,H*1.1,S.c2,.4,{a:.5});for(let i=0;i<3;i++){const q=(i-1)*.9+a+PI/2;F.cut(at,V3(sin(q)*.9,(i-1)*.6+.25,cos(q)*.9),H*(.9+i*.2),i==1?'#fff':S.c2,{t:.5})}Audio.sfx('crit',null,1.6);Audio.sfx('heavy',null,1.4);c.shake(1);
  {const [px,pz]=rel(b.pos.x,b.pos.z,a,-H*.8-1.6,H*.9+b.r+2.4);c.cam([px,Math.max(gy(px,pz,y0+2)+.5,y0+.8),pz],[b.pos.x,y0+H*.5,b.pos.z],{fov:50,shot:1})}await c.wait(.1);
  // light breaks out of it
  if(!b.hum)b.actor.play('roar',{len:1.6});let t=0;c.prop(new THREE.Group(),dt=>{t+=dt;if(t<1.1&&R()<dt*(8+t*26)){const g=R()*6.28,e=R.range(-.3,1),q=mid(b,R.range(.35,.75)),r=H*R.range(1.2,2.4);F.beam(q,V3(q.x+sin(g)*r,q.y+e*r,q.z+cos(g)*r),R()<.5?S.c2:S.c,.018*H+.02,.28);F.light(q,S.c2,9+H*2,H*3,.2)}});Audio.sfx('roar',null,1.7,.75);await c.wait(1.15);
  endStrike(b.actor,1);b.actor.dead=1;if(b.hum){b.actor.stop(0);b.actor.play('Death01',{hold:true,fade:.1,speed:.95})}else b.actor.play('death',{len:1.5,hold:true});F.explosion(mid(b,.45),H*.95,S.c,S.t);F.shock(mid(b),H*1.5,S.c2,.5,{a:.35});F.light(mid(b),S.c,14+H*8,H*5,.5);call(b,S,b.r+1.6,1.1);F.wave(b.pos,b.r+9,S.c,.8,2.4);G.post.fx.flash=.3;c.shake(.5);Audio.sfx('boom',null,1.7);
  // they do not look back
  for(const k in T)if(T[k]!=m)T[k].actor.root.visible=false;  m.path=null;m.o.fixY=0;m.o.free=0;m.idle=shot?'Idle_Loop':'Sword_Idle';m.actor.stop(.1);endStrike(m.actor,1);{const q=rel(b.pos.x,b.pos.z,a,.9,b.r+3.4+H);m.pos.set(q[0],gy(q[0],q[1],y0+1),q[1]);m.yaw=m.goYaw=a;const [px,pz]=rel(m.pos.x,m.pos.z,a,-.75,2.5);c.cam([px,m.pos.y+1.05,pz],[lerp(m.pos.x,b.pos.x,.25),m.pos.y+1.5,lerp(m.pos.z,b.pos.z,.25)],{fov:44,shot:1});c.cam([px-ux*.6,m.pos.y+1.15,pz-uz*.6],[lerp(m.pos.x,b.pos.x,.25),m.pos.y+1.5,lerp(m.pos.z,b.pos.z,.25)],{fov:40,t:2.4,shot:1})}
  slow(.55,.9);await c.wait(.75);Audio.sfx('stomp',null,1);F.dust(b.pos,26,G.zone.dustC||'#b8a68a',H*.5);c.shake(.5);await c.wait(1.15);drop(c,T);G.hero.hidden=false;for(const q of G.allies)q.actor.root.visible=true}
// until the scene starts it only sways: the fall belongs to the last blow
export const sway=b=>{if(G.test&&!G.testCine||G.net?.n)return;b.actor.dead=0;if(b.hum){b.actor.stop(0);b.actor.play('Hit_Chest',{speed:.35,hold:true});strike(b.actor,'daze',{wind:.12,hit:.5,end:4})}else b.actor.play('stagger',{len:3})};
export const fallen=b=>{if(b.actor.dead)return;endStrike(b.actor,1);b.actor.dead=1;if(b.hum){b.actor.stop(0);b.actor.play('Death01',{hold:true,from:1.6,speed:1.4})}else b.actor.play('death',{len:.3,hold:true})};
