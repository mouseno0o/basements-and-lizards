// Longshanks Pier, the ship that sails from it, and what happens when she gets to the deep part.
// Nobody but Captain Marrow touches the wheel.
import './quests.js';
import {THREE,V3,U,clamp,lerp,damp,smooth,rng,R,emit,dist2} from './util.js';
import {Builder} from './assets.js';
import {geo} from './build.js';
import {Zone} from './zone.js';
import {G,SET} from './core.js';
import {REALMS} from './sky.js';
import {makeWater} from './water.js';
import {SHIP,CANNON,galleon,shipSolids,halfAt,railY} from './galleon.js';
import {Audio} from './audio.js';
import {cine} from './cine.js';
import {conv,person,party,show} from './scenes.js';
import {area} from './combat.js';
import {stepInk} from './kraken.js';
import {npc} from './npcs.js';
import {PLACES as P} from './places.js';
import {MARROW,CREW} from './crew.js';
const S=Math.sin,C=Math.cos,PI=Math.PI,TAU=PI*2,COL=h=>new THREE.Color(h);
const {main,aft,fore,za,zf}=SHIP;
// ---- things to say ---------------------------------------------------------------------------------------------------------
const F=()=>G.s.flags;
export const TALKS={
 async marrow(n,say,u,more){const sea=G.zone.id=='void_sea',won=!!G.s.done.b_kraken;
   if(sea){await say(won&&G.zone.won?R.pick(['Look at that. Flat as a plate. I am going to be unbearable about this for YEARS.','Thirty out and thirty back. First time ever. Odd will have to find a new joke.']):R.pick(['Eyes on the water. Not that water. The dark bit.','Feel that? No wind, and she is still rocking. Something is holding on.','She likes the deep end. The Kraken, I mean. The ship hates it.']));
     for(;;){const k=await u.ask([{t:won?'Take us home, Captain.':'Turn around. We’re not ready.',v:1},{t:'Can I steer?',v:2},{t:'How do we beat it?',v:3},{t:'Carry on.',v:0}]);if(k==1){await say(won?'Aye. Slowly. I want them to see us come in.':'Aye. There is no shame in it. There is a little shame in it.');G.after=()=>emit('leave');return false}if(k==2){await say(R.pick(['Touch my wheel and you swim home.','No.','I had a passenger who asked that once. Ask me where he is. Ask the fish.','You fight. I drive. That is the whole arrangement.']));continue}if(k==3){await tips(say);continue}return false}}
   if(!F().met_marrow){await say('You are not a sailor. Good. Sailors have sense.');await say('Captain Marrow. That is the Unsinkable Second behind me. We do not talk about the first.')}
   else await say(won?R.pick(['There they are! Everyone on this coast owes you a drink and I owe you a boat ride.','I tell the story every night. In my version I am taller.']):R.pick(['Changed your mind? They usually do. Then they change it back.','Tide is good. Tide is always good if you do not care where you end up.']));
   for(;;){const k=await u.ask([{t:won?'Take us out again.':'Take us out. We’ll kill it.',icon:'quest',v:1},{t:'What’s out there?',v:2},{t:'Can I steer?',v:3},{t:'How do you fight something like that?',v:4},{t:'Not today.',v:0}]);
     if(k==1){if(G.s.lvl<8&&!won){await say('Hm. You are a bit green. It hits harder than you do.');if(!await u.ask([{t:'We’re going anyway.',v:1},{t:'We’ll come back stronger.',v:0}]))return false}await say('Then get aboard and hold on to something that is nailed down.');G.after=sailOut;return false}
     if(k==2){await say('Old Mother Fathom. The Kraken. Eight arms, each one longer than my ship, and a head like a church.');await say('She took eleven ships this year. She does not eat them. She KEEPS them.')}
     else if(k==3)await say('No. You fight, I steer. Touch my wheel and you swim.');else if(k==4)await tips(say);else return false}},
 async salt(n,say,u){const won=!!G.s.done.b_kraken,young=n.id=='salt2',st=G.story,k0='met_'+n.id;
   await say(won?'YOU did that? The Kraken? And I drove you to the pier! Me! I drove you!':!F()[k0]?young?'You look like you have been told about the Kraken by my father. I tell it better.':'You there! You look like somebody with a sword and no plans. Ever been to sea?':'The cart for Longshanks Pier leaves when I say so. I say so quite a lot.');F()[k0]=1;
   for(;;){const q=st.canOffer('kraken'),k=await u.ask([{t:'Take us to the pier.',icon:'mount',v:1},...(won?[]:[{t:'What’s at sea?',icon:q?'quest':'talk',v:2}]),{t:'No thank you.',icon:'bye',v:0}]);
     if(k==1){if(q)st.startSide('kraken');await say('Hop on. Mind the herring.');G.after=ride;return false}if(!k)return false;
     await say('The Kraken. Eight arms, and a beak like a barn door. Pulls ships under the way you would pull off a boot.');await say('There is a captain at Longshanks Pier, on the east coast, who will take ANYONE out to fight it. That is how few people it has left them.');if(q&&await u.ask([{t:'We’ll kill it.',icon:'quest',v:1},{t:'Sounds like the sea’s problem.',v:0}])){st.startSide('kraken');await say('Ha! Good. Pay me now, then. …No? Worth a try.')}}}};
TALKS.salt2=TALKS.salt;
const tips=async say=>{await say('When she slaps an arm on the deck, it sticks. Cut it. Cut enough of them and she drops her head on my rail, and then you hit THAT.');await say('An arm coming along the deck: jump. The sea coming over the side: up the stairs. Ink: do not stand in it. And she hates lightning.');await say('There are four guns. Point is at the end with the hole.')};
const ride=()=>{G.s.seen.landing=1;return G.travel({x:P.landing.x-1,z:P.landing.z-1})};
// ---- setting sail ------------------------------------------------------------------------------------------------------------
export async function sailOut(){const st=G.story;st.busy=true;G.s.seen.landing=1;try{await G.go('void_sea',null,{quiet:!G.test});await castOff()}finally{st.busy=false;G.ui.fade(0,.5)}}
const folkShow=v=>{for(const n of G.npcs)n.actor.root.visible=!!v;G.npcHide=!v};
const castOff=()=>{const first=!F().sailed,again=!!G.s.done.b_kraken;F().sailed=1;return cine(async c=>{const z=G.zone;c.mood('plains');folkShow(0);G.ui.fade(1,0);const T=party(c,0,-13.5,PI);T.m=person(c,MARROW.o,0,-18.7,0,{idle:'Idle_Loop'});const pg=person(c,CREW.peg.o,2.9,-14.1,-2.6,{idle:'Idle_FoldArms_Loop'});
   c.cam([-31,3,40],[0,11,2],{fov:50});c.cam([-26,4.6,31],[0,12,0],{t:7,fov:47});G.ui.fade(0,1.1);Audio.sfx('bell',null,.8);await c.wait(1);G.ui.card('The Unsinkable Second','Bound for the deep water',3.4);await c.wait(3.6);
   if(again){c.cam([3.4,8.2,-13.2],[0,7.4,-18],{fov:42});await conv(c,{...T,m:T.m},[['m',R.pick(['Back again! Some people collect stamps.','She has grown some of those arms back. Thought you would want to know.']),{n:'Captain Marrow'}]].concat(T.caleen?[['caleen','I’m starting to think WE’RE the monster.']]:[]));return}
   c.cam([5.4,8.8,-11.4],[0,7.2,-18],{fov:44});c.drift=.2;await conv(c,{...T,m:T.m},[['m','Welcome aboard. Do not lean on anything. Do not name anything.',{n:'Captain Marrow'}],['caleen','Can I steer?'],['torren','Can I steer?'],['m','Nobody steers but me. You are here to hit things.',{n:'Captain Marrow',clip:'Hit_Head'}],['ren','Finally. A captain who gets it.'],['m','Walk about. Meet the crew. When the birds stop, come and stand somewhere sensible.',{n:'Captain Marrow'}]].filter(l=>T[l[0]]));
   c.cam([-8,12.5,-30],[1,6,8],{fov:54});c.cam([-7,11,-27],[1,7,14],{t:4,fov:50});await c.wait(2.6)},()=>{show();folkShow(1);const h=G.hero;h.place(0,-7.6,0);G.camYaw=0;G.camPitch=.16;G.camSnap=1;G.allies.forEach(a=>a.warp());if(first)G.ui.toast('Look around the ship. Ring the bell by the foredeck when you are ready')})};
// ---- the ship and the sea round her ------------------------------------------------------------------------------------------------
const SK=(o)=>{const q={};for(const k in o)q[k]=/^#/.test(o[k])?COL(o[k]):o[k];return q};
const CALM=SK({top:'#2a66b0',hor:'#e8cfa8',sun:'#ffd6a0',as:'#a8c0e4',ag:'#7a7464',fog:'#c8bda8',sf:'#ffdca0',tint:'#ffffff',si:4.4,ai:1.75,fd:.0009,sat:1.08,cloud:.4,wind:.62}),
 STORM=SK({top:'#17222c',hor:'#4a5a5e',sun:'#a8bcd0',as:'#7f98ae',ag:'#4a5458',fog:'#3e4c52',sf:'#66787a',tint:'#eef6ff',si:1.55,ai:2.35,fd:.0052,sat:.9,cloud:.97,wind:1.75}),
 AFTER=SK({top:'#4a6ab0',hor:'#ffb87a',sun:'#ffb070',as:'#b8b0d0',ag:'#8a7260',fog:'#e0a888',sf:'#ffc890',tint:'#fff8f0',si:4.6,ai:1.9,fd:.0007,sat:1.14,cloud:.36,wind:.5});
const SDA=V3(-.62,.36,.5).normalize(),SDB=V3(-.5,.62,.42).normalize(),SDC=V3(.35,.2,.86).normalize();
function sea(z){const n=4,h=new Float32Array(n*n*4).fill(-30),t=new THREE.DataTexture(h,n,n,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;const c=new THREE.DataTexture(new Uint8Array(n*n*4).fill(40),n,n);c.needsUpdate=true;const off=new THREE.Vector2(R()*900,R()*900),tilt=new THREE.Vector3(),rough={value:1},go={value:1};const w=makeWater({size:1,res:n,tH:t,tC:c},{R:1700,voy:{uOff:{value:off},uTilt:{value:tilt},uRough:rough,uGo:go}});w.castShadow=false;z.root.add(w);return {w,off,tilt,rough,go}}
// dolphins, for the good part of the trip
function dolphin(){const b=new Builder(),c='#5a7484',g=new THREE.SphereGeometry(1,20,14),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getZ(i),r=t>0?Math.pow(1-t*t*.98,.62):Math.pow(1-t*t*.98,.9);const l=Math.hypot(p.getX(i),p.getY(i))||1;p.setXYZ(i,p.getX(i)/l*r*.27,p.getY(i)/l*r*.3+(t<0?-t*t*.12:0),t*1.15)}g.computeVertexNormals();b.geo(g,'metal',0,0,0,0,1,{color:c}).geo(geo.cone(.09,.42,10),'metal',0,-.03,1.2,0,[1,1,.7],{color:c,rx:PI/2}).geo(geo.cone(.2,.42,8),'metal',0,.34,-.12,0,[.22,1,1],{color:c,rx:-.6});for(const s of [-1,1])b.geo(geo.cone(.13,.5,8),'metal',s*.32,-.16,.35,0,[1,1,.25],{color:c,rx:-.5,rz:s*2.1}).geo(geo.cone(.15,.52,8),'metal',s*.2,-.12,-1.22,0,[1,1,.22],{color:c,rx:-1.4,rz:s*1.0});return b.group()}
export function voyage(){const z=new Zone('void_sea','The Open Sea');z.sub='East of everything';z.realm='sea';z.lv=12;z.solo=1;z.chests=[];z.fallY=-20;z.surface=()=>'step';z.dustC='#cfdde2';z.amb={kind:4,amt:0,c:'#c8d8e0'};z.mood='plains';z.start={x:0,z:-7.6,yaw:0};
  const s=galleon();z.root.add(s.g);shipSolids(z);const W=sea(z);z.arena={x:0,z:1,r:30};
  for(const [x,y,q,i] of [[-1.35,main+1.95,za+.4,18],[1.35,main+1.95,za+.4,18],[-1.1,main+1.4,zf-.4,16],[0,aft+1.2,-15.1,8]])z.lights.push({x,y,z:q,c:'#ffb868',i,r:13});for(const x of [-3.6,0,3.6])z.lights.push({x,y:8.6,z:-23.6,c:'#ffb868',i:16,r:14});
  // the bell
  {const b=new Builder();b.geo(geo.tube([[0,1.35,0],[0,1.5,-.25],[0,1.42,-.5]],.035,7),'metal',0,0,0,0,1,{color:'#4a4640'}).geo(new THREE.LatheGeometry([[0,.42],[.07,.41],[.12,.34],[.14,.18],[.17,.06],[.215,0],[.2,-.01],[.15,.06]].map(p=>new THREE.Vector2(...p)),20),'metal',0,.9,-.5,0,1,{color:'#d0a040'}).geo(geo.sph(.045,8),'metal',0,.86,-.5,0,1,{color:'#5a4a2a'}).geo(geo.cyl(.012,.012,.42,5),'cloth',0,.64,-.5,0,1,{color:'#d8c8a0'});const g=b.group();g.position.set(-2.1,main+.42,zf-.02);z.root.add(g);z.bell=g}
  const st=z.st={t:0,g:0,w:0,rl:0,rv:0,pt:0,fl:3,go:1};const fighting=()=>!!G.boss||!!z.calling;
  const call=async()=>{if(fighting()||G.story.busy)return;z.calling=1;Audio.sfx('bell',null,1.3);z.ring=1;G.ui.bark?.('Captain Marrow',G.s.done.b_kraken?'Again? You people are not well.':'Well. She will have heard THAT.');G.story.busy=true;try{await new Promise(r=>{z.wait=r;z.waitT=G.test?.2:3.2});await fight(z)}finally{z.calling=0;G.story.busy=false}};z.call=call;
  z.items.push({x:-2.1,z:zf-.9,y:main,r:2.1,icon:'bell',get label(){return G.s.done.b_kraken?'Ring the bell and fight her again':'Ring the bell and call the Kraken'},on:()=>!fighting(),act:call});
  z.items.push({x:.95,z:-17.5,y:aft,r:1.5,icon:'what',label:'Take the wheel',on:()=>!fighting(),act(){const n=npc('marrow');Audio.sfx('nope');G.ui.bark('Captain Marrow',R.pick(['HANDS. OFF.','Touch my wheel and you swim.','I steer. You stab. We talked about this.','That is not a toy. It is not even a good wheel.']));n?.actor.play('Hit_Head',{speed:.9})}});
  z.grog=4;z.items.push({x:-3.0,z:-10.5,y:main,r:1.9,icon:'potion',fight:1,get label(){return 'Drink some grog ('+z.grog+' left)'},on:()=>z.grog>0&&G.s.hp<G.st.hpMax*.98,act(){z.grog--;const h=G.hero;Audio.sfx('drink');h.actor.play('Consume:u',{speed:1.7,to:1.1});h.heal(G.st.hpMax*.4);G.fx.heal(h.pos)}});
  // guns
  z.guns=CANNON.map(([sd,q],i)=>{const g={sd,z:q,x:sd*(halfAt(q)-1.02),load:0,m:s.guns[i],rec:0};z.items.push({x:g.x-sd*.7,z:q,y:main,r:1.9,icon:'fire',fight:1,label:'Fire the cannon!',on:()=>!!G.boss&&!!z.kr&&!z.kr.down&&z.kr.alt>-3&&z.kr.side==sd&&g.load<=0,act:()=>fire(z,g)});return g});
  z.folk=[{d:MARROW,at:[0,-18.75,0,aft]},{d:CREW.peg,at:[1.7,17.6,PI,fore]},{d:CREW.nell,at:[-.95,SHIP.mast+.1,.4,20.85]},{d:CREW.hob,at:[4.7,-1.9,-2,main],on:()=>!fighting()&&!z.hush},{d:CREW.tam,at:[-4.6,8.6,2.2,main],on:()=>!fighting()&&!z.hush}];
  z.chests.push({id:'sea1',kind:'rare',safe:1,x:-1.7,z:19.2,y:fore,ry:PI});
  const D3=[0,1,2].map(i=>{const g=dolphin();g.visible=false;z.root.add(g);return {g,o:i*1.7,x:-13-i*1.6,z:9-i*4.5}});
  z.jolt=k=>{st.rv+=k*.055};G.tide={rise,turn:turnTide,sink:sinkIt};
  const M=REALMS.sea,skc=['top','hor','sun','as','ag','fog','sf','tint'],skn=['si','ai','fd','sat','cloud','wind'],sd=V3();
  z.sound=a=>{a.wind=.25+st.g*.75;a.rain=st.g>.5?(st.g-.4)*1.2:0;a.water=.35+st.g*.3;a.fire=0;a.rum=st.g*.25;a.bird=0};
  z.update=dt=>{const fx=G.fx,k=z.kr,on=fighting();if(z.wait&&(z.waitT-=dt)<=0){const r=z.wait;z.wait=null;r()}
    if(z.hush&&!G.cine&&!G.boss)z.hush=0;if(G.mode=='play'&&!on)st.t+=dt;if(on)z.won=0;
    // the light goes as she gets to the deep part, and comes back afterwards
    const want=on?1:z.won?0:G.s.done.b_kraken?.12:smooth(8,55,st.t)*.62;st.g=damp(st.g,want,on?.9:z.won?.35:.6,dt);st.w=damp(st.w,z.won?1:0,.4,dt);const g=st.g,w=st.w;
    for(const q of skc)M[q].copy(CALM[q]).lerp(AFTER[q],w).lerp(STORM[q],g);for(const q of skn)M[q]=lerp(lerp(CALM[q],AFTER[q],w),STORM[q],g);sd.copy(SDA).lerp(SDC,w).lerp(SDB,g).normalize();M.sunDir[0]=sd.x;M.sunDir[1]=sd.y;M.sunDir[2]=sd.z;M.key='s'+Math.round(g*5)+Math.round(w*4);
    z.amb.kind=g>.45?0:4;z.amb.amt=g>.45?(g-.4)*1.5:0;z.mood=z.won?'town':g>.35?'forest':'plains';
    // underway, until something takes hold of the keel
    st.go=damp(st.go,on?.06:1,.7,dt);W.off.y+=dt*st.go*(5.2+g*2);W.go.value=st.go;W.rough.value=.75+g*1.25;
    const t=G.time,am=.35+g*1.15;st.rv+=(-st.rl*5.5-st.rv*1.1)*dt;st.rl+=st.rv*dt;const roll=(S(t*.52)*.016+S(t*.83+1)*.007)*am+st.rl,pit=(S(t*.61+2)*.010+S(t*.37)*.006)*am,hv=S(t*.61+.9)*.32*am;W.tilt.set(roll,pit,hv-.05);if(G.zone==z)G.sky.dome.rotation.set(-pit,0,roll);
    // canvas, colours, wheel, bell
    s.cloth.scale.z=1;s.flags.forEach((f,i)=>{f.rotation.y=S(t*(2.1+g*2)+i)*.16*(1+g)+S(t*5.3+i*2)*.05;f.children.forEach(m=>m.rotation.x=S(t*3.7+i)*.07)});s.wheel.rotation.z=S(t*.4)*.5+S(t*1.1)*.12*(1+g)-st.rl*3;if(z.ring>0){z.ring-=dt*.4;z.bell.rotation.x=S(t*13)*.35*z.ring}else z.bell.rotation.x=roll*1.5;
    for(const q of z.guns){if(q.load>0&&(q.load-=dt)<=0){Audio.sfx('clack',V3(q.x,main,q.z),1);if(G.boss)fx.text(V3(q.x,main+1.9,q.z),'LOADED','tag')}q.rec=damp(q.rec,q.load>1?.55:0,q.load>1?22:1.6,dt);q.m.position.x=q.x-q.sd*q.rec}
    // spray over the bow
    if(st.go>.4&&R()<dt*(5+g*26))fx.p(R.range(-3,3)*1.2,R.range(.6,2)+g,R.range(20,23.5),{c:'#eef6f8',vx:R.range(-2.5,2.5),vy:R.range(1.5,4+g*4),vz:-R.range(2,6),grav:7,size:R.range(.25,.7),grow:1.6,life:1.1,kind:2,soft:1,a:.28});
    if(g>.55&&R()<dt*3){const e=R()<.5?1:-1,q=R.range(-18,16);for(let i=0;i<9;i++)fx.p(e*(halfAt(q)+.4),railY(q)-R.range(0,1),q+R.range(-1.4,1.4),{c:'#e6f0f4',vx:-e*R.range(1,4),vy:R.range(2,5),vz:-1,grav:9,size:R.range(.12,.4),life:.9,kind:2,soft:1,a:.4})}
    if(g>.6&&(st.fl-=dt)<0){st.fl=R.range(4,11);G.sky.flash=R.range(.5,1);const a=R()*TAU;fx.strike?.(V3(S(a)*170,0,C(a)*170),'#cfe0ff',90);setTimeout(()=>Audio.sfx('thunder',null,.5),500)}
    if((st.cr=(st.cr||0)-dt)<0){st.cr=R.range(3,8)/(1+g);Audio.sfx('creak',V3(R.range(-5,5),main+2,R.range(-10,10)),.35+g*.3)}
    // friends alongside
    for(const d of D3){const v=g<.3&&!on;d.k=damp(d.k||0,v?1:0,1,dt);d.g.visible=d.k>.05;if(!d.g.visible)continue;const u=((t*.42+d.o)%2.6)/1.5,h=S(clamp(u)*PI);d.g.position.set(d.x-(1-d.k)*8,u<1?-1.1+h*2.9*d.k:-2.2,d.z+u*3.2);d.g.rotation.x=u<1?-C(u*PI)*.95:.6;if(u<1&&(u>.93||u<.12)&&R()<dt*50)fx.p(d.g.position.x+R.range(-.4,.4),.1,d.g.position.z+R.range(-.8,.8),{c:'#eef6f8',vy:R.range(1,3),vx:R.range(-1,1),grav:8,size:.3,life:.7,kind:2,soft:1,a:.5})}
    // nobody needs a bell in the end
    if(!G.test&&G.mode=='play'&&!on&&!G.story.busy&&!G.s.done.b_kraken){if(st.t>30&&!z.s1){z.s1=1;G.ui.bark('Spyglass Nell','Captain! The birds have gone!')}if(st.t>52&&!z.s2){z.s2=1;G.ui.bark('Bosun Peg','We have stopped. Why have we stopped?')}if(st.t>60)call()}
    k?.step(dt);stepInk(dt)};
  return z}
// a gun goes off, and somebody else does the reloading
function fire(z,g){const h=G.hero,b=G.boss?.[0],k=z.kr;if(!b||!k)return;g.load=15;g.rec=0;const F=G.fx,a=V3(g.x+g.sd*1.9,main+.85,g.z),yaw=g.sd*PI/2;h.yaw=h.goYaw=yaw;h.actor.play('Interact',{speed:1.6});F.burst(a,{n:26,c:'#fff0c0',c2:'#ff7a20',sp:7,dx:g.sd*14,kind:1,size:.16,life:.35,i:3});for(let i=0;i<16;i++)F.p(a.x,a.y,a.z+R.range(-.2,.2),{c:'#c8c8c4',vx:g.sd*R.range(2,10),vy:R.range(.3,1.8),vz:R.range(-1.4,1.4),drag:2.2,size:R.range(.5,1.1),grow:2.4,life:2.2,kind:2,soft:1,a:.55});F.light(a,'#ffc070',60,16,.25);F.shake(.55);z.jolt(-g.sd*.8);Audio.sfx('boom',a,1.7,1.25);Audio.sfx('heavy',a,1);
  const to=b.actor.world('head');to.y-=1.2;const d=to.clone().sub(a),T=.22;const bl=new THREE.Mesh(geo.sph(.16,10),new THREE.MeshStandardMaterial({color:'#1c1c20',roughness:.5}));F.temp(bl,T,(m,u)=>{m.position.copy(a).addScaledVector(d,u);m.position.y+=S(u*PI)*.4;F.p(m.position.x,m.position.y,m.position.z,{c:'#d8d8d4',size:.35,life:.5,kind:2,soft:1,a:.35})});
  area({team:'hero',x:0,z:0,r:0,life:T,tick:1e9,end:()=>{if(b.dead||b.gone||k.down)return;F.explosion(to,2.6,'#ffb060','Bludgeoning');F.burst(to,{n:26,c:'#241648',sp:8,up:3,grav:12,size:.22,life:.8,soft:1,kind:0,a:.95});b.poise+=b.poiseMax*.2;b.hurt(b.hpMax*.022,{t:'Bludgeoning',src:h,heavy:1,poise:b.poiseMax*.12,at:to,dir:V3(g.sd,0,0)});if(!b.stun&&!b.dead&&!b.gen)b.actor.play('hurt',{len:1});Audio.sfx('growl',to,1.4,.7)}})}
const fight=z=>{const h=G.hero;return G.story.bossFight({ids:['kraken'],arena:{x:0,z:1,r:30,c:'#4ab0d8',trail:1},at:[[12.3,1.2]],enter:[-2.4,3.6],end:()=>{for(const q of z.guns)q.load=0;z.grog=Math.max(z.grog,3);z.st.t=Math.min(z.st.t,20);z.s1=z.s2=0}},{ok:async()=>{z.won=1;(await import('./core.js')).renown(140);G.ui.banner?.('The Kraken is gone','Talk to Captain Marrow when you want to go home')}})};
// ---- how it arrives -----------------------------------------------------------------------------------------------------------------
const eyesAt=b=>b.actor.world('head',V3(0,.4,-.4));
async function rise(c,T,B){const b=B[0],k=b.kr,F_=G.fx,m=T.me;b.actor.root.visible=true;k.side=1;k.z=1.2;
  c.cam([-5.6,main+2.2,9.6],[1.5,main+1.1,3.2],{fov:46});c.drift=.25;G.ui.fade(0,.8);await c.wait(1);
  await conv(c,T,[['ren','It’s gone very quiet.'],['caleen','I liked the dolphins. Where did the dolphins go?'],['torren','We’re not moving.']].filter(l=>T[l[0]]));
  // from under the water, looking up at the keel
  c.cam([20,-0+1.2,24],[2,3,0],{fov:42});await c.say('Spyglass Nell','Captain… the sea is LOOKING at us.');
  Audio.sfx('stomp',null,1.6,.6);Audio.sfx('creak',null,1.4,.7);c.shake(.9);G.zone.jolt(1.6);for(const q in T)if(T[q].hum&&T[q].id)T[q].play?.('Hit_Head',{speed:.8});await c.wait(.9);
  // the arms, one side and then the other
  const L=k.arms.filter(a=>a.sd>0),O=k.arms.filter(a=>a.sd<0);c.cam([-4.4,main+.75,-6.2],[5.5,main+8,2.4],{fov:62});c.cam([-4.9,main+.6,-6.8],[4.5,main+10,2.6],{t:3.4,fov:66});for(const a of L){a.k=2.2;a.tz=a.z0;a.do(rise_(a,a.i*.32))}Audio.sfx('groanw',null,1.6,.6);for(let i=0;i<4;i++){splashAt(L[i]);Audio.sfx('splash',null,1.2,.7+i*.08);c.shake(.35);await c.wait(.42)}await c.wait(.9);
  for(const a of O){a.k=2.6;a.do(rise_(a,(a.i-4)*.12))}c.cam([5.2,main+1.1,8.2],[-6.4,main+6.5,0],{fov:60});c.cam([5.0,main+1.2,7.4],[-6.4,main+7.5,0],{t:1.8,fov:56,shot:1});Audio.sfx('splash',null,1.6,.6);c.shake(.6);for(const a of O)splashAt(a);await c.wait(1.5);
  await conv(c,T,[['torren','That’s… a lot of arms.'],['caleen','That’s SEVERAL animals’ worth of arms!']].filter(l=>T[l[0]]).slice(0,G.allies.length?2:1));
  // the head
  k.rise();c.cam([1.4,main+1.0,-5.4],[11.5,main+2.6,1.2],{fov:56});c.track(t=>({p:V3(1.4-t*.25,main+1.1+t*.1,-5.4-t*.15),l:V3(11.5,clamp(k.alt+7.5,2.5,8.2),1.2),f:58}));Audio.sfx('water',null,2,.6);c.shake(.5);await c.wait(1.5);Audio.sfx('groanw',null,2,.5);c.shake(.7);await c.wait(1.5);
  // it looks at you
  {const e=eyesAt(b);c.cam([e.x-4.4,e.y+.2,e.z-3.2],[e.x+.6,e.y-.1,e.z-.8],{fov:36});c.cam([e.x-3.6,e.y+.1,e.z-2.7],[e.x+.6,e.y-.1,e.z-.8],{t:1.6,fov:30,shot:1});await c.wait(1.5)}
  // and says so
  b.actor.play('roar',{len:3});c.cam([-3.8,main+.9,6.6],[10,main+4.2,.8],{fov:58});c.drift=0;await c.wait(.55);Audio.sfx('roar',null,2.2,.62);Audio.sfx('groanw',null,2,.8);Audio.sfx('horn',null,1,.5);G.post.fx.flash=.25;G.sky.flash=1;c.shake(1);F_.shock(b.actor.world('head',V3(0,-2.4,1.4)),9,'#cfeaf4',.5,{a:.55});for(let i=0;i<60;i++){const q=b.actor.world('head',V3(R.range(-1,1),-2.4,1.4));F_.p(q.x,q.y,q.z,{c:'#e4f0f4',vx:-R.range(8,20),vy:R.range(-3,4),vz:R.range(-7,7),grav:7,size:R.range(.15,.5),life:.9,kind:2,soft:1,a:.5})}G.ui.card('The Kraken','Old Mother Fathom',3);await c.wait(1.9);
  // the three of them, and an arm that comes down between
  const [px,pz]=[m.pos.x,m.pos.z];c.cam([px+2.7,main+.5,pz-1.5],[px,main+1.35,pz],{fov:44});c.cam([px+2.3,main+.6,pz-1.2],[px,main+1.45,pz],{fov:38,t:1,shot:1});for(const q in T){const p=T[q];if(p.hum&&p.id){p.goYaw=p.yaw=PI/2;p.idle='Sword_Idle'}}Audio.sfx('draw',null,1.2);await c.wait(1.05);
  const a=L[2];c.cam([-5.2,main+2.6,11.6],[1.5,main+2.4,1.5],{fov:58});a.g=null;a.do(a.slam(6.9,{t:.8,stay:1.1}));await c.wait(.86);G.slow=.3;G.slowT=.4;c.shake(1);m.pos.z-=.01;for(const q in T)if(T[q].hum&&T[q].id&&T[q].play)T[q].play('Hit_Head',{speed:.8});await c.wait(1.25)}
function* rise_(a,d){a.pose='under';yield d;a.pose='raise';yield 60}
const splashAt=a=>{const x=a.sd*10.5;for(let i=0;i<22;i++)G.fx.p(x+R.range(-1.6,1.6),.2,a.z0+R.range(-1.6,1.6),{c:'#e4f2f6',vx:R.range(-3,3),vz:R.range(-3,3),vy:R.range(5,14),grav:15,size:R.range(.25,.7),life:1.5,kind:2,soft:1,a:.65})};
// ---- when it changes its mind ----------------------------------------------------------------------------------------------------------
export function turnTide(b,n){const k=b.kr,h=G.hero,F_=G.fx,quiet=G.net?.n||G.test&&!G.testCine;for(const s of G.shots)if(s.team!='hero')s.dead=1;for(const a of G.areas)if(a.team!='hero')a.life=0;b.cancel(.6);b.stun=0;
  const settle=()=>{for(const a of k.arms){a.g=null;a.off();if(!(a.maim>0))a.pose=a.nest()}};
  if(quiet){G.ui.toast(n==1?'It has gone under the ship!':'It is furious!');k.sink();b.inv=1;area({team:'foe',x:0,z:0,r:0,life:2.6,tick:1e9,end:()=>{if(b.dead)return;k.side*=-1;k.z=R.range(-3,4);k.rise();b.wait=1.8}});return}
  const lock=h.lock;b.st0=b.state;b.state='script';b.inv=1;k.lock=1;h.god=1;const sd=k.side;
  return cine(async c=>{const X=sd*12.3;b.actor.play('roar',{len:1.5});G.slow=.4;G.slowT=.3;c.cam([-sd*3.6,main+1.2,k.z-6],[X,main+3.5,k.z],{fov:54});Audio.sfx('roar',null,1.7,.75);c.shake(.7);await c.wait(1.1);k.sink();Audio.sfx('splash',null,1.8,.7);await c.wait(1.1);G.ui.card('The Kraken',n==1?'It has let go of the ship. Where is it?':'It has stopped wanting the ship. It wants you.',2.6);
     // under the keel
     c.cam([0,24.5,-9],[0,main,3],{fov:58});await c.wait(.8);Audio.sfx('stomp',null,1.6,.5);c.shake(1);G.zone.jolt(-sd*2.6);Audio.sfx('creak',null,1.6,.6);await c.wait(1);
     k.side=-sd;k.z=n==1?2.4:.2;settle();k.rise();c.cam([sd*3.4,main+1,k.z+6.2],[-X*.92,main+2,k.z],{fov:58});c.track(t=>({p:V3(sd*(3.4-t*.3),main+1+t*.12,k.z+6.2-t*.5),l:V3(-X*.92,clamp(k.alt+7.4,2,8),k.z),f:58-t*2}));Audio.sfx('groanw',null,2,.6);await c.wait(1.7);
     if(n==2)for(let i=0;i<3;i++){G.sky.flash=1.1;F_.strike(V3(-X*1.5,0,k.z-9+i*9),'#cfe0ff',60);Audio.sfx('thunder',null,1.1);c.shake(.4);await c.wait(.2)}
     b.actor.play('roar',{len:2.4});await c.wait(.4);Audio.sfx('roar',null,2.2,n==2?.58:.7);G.post.fx.flash=.2;c.shake(1);F_.shock(b.actor.world('head',V3(0,-2.4,1.4)),9,n==2?'#ff8a6a':'#cfeaf4',.5,{a:.55});await c.wait(1.3)},()=>{k.lock=0;k.side=-sd;k.down=0;k.alt=0;settle();b.state='fight';b.inv=0;b.wait=1.2;h.god=0;h.inv=Math.max(h.inv,1.2);h.lock=lock==b?b:null;G.combat=3;show()},{sheathe:false,dof:.35})}
// ---- and how it goes ---------------------------------------------------------------------------------------------------------------------
export async function sinkIt(c,b,win){const k=b.kr,sd=k.side,X=sd*12.3,F_=G.fx,Z=G.zone;c.mood('sad');Z.hush=1;b.keep=1;b.sinkK=0;c.prop(new THREE.Group(),()=>{b.dieT=0});let hold=1;c.prop(new THREE.Group(),()=>{if(hold)b.sinkK=Math.min(b.sinkK,.4)});b.actor.dead=1;
  G.slow=.35;G.slowT=.5;Audio.sfx('roar',null,1.6,.5);G.post.fx.flash=.3;const T=party(c,-sd*1.6,3.4,sd*PI/2,{armed:1});c.cam([-sd*4.6,main+1.1,9.2],[X*.9,main+3.6,k.z],{fov:52});c.drift=.3;await c.wait(1.7);
  await c.say('','It lets go of the ship one arm at a time, like somebody leaving a party.');hold=0;b.sinkK=1.1;Audio.sfx('groanw',null,1.8,.45);c.cam([-sd*3.2,main+2.8,-6.4],[X,main+1,k.z],{fov:50});await c.wait(2.2);k.splash(1.2);c.shake(.5);Z.jolt(sd*2.2);
  c.cam([-sd*9,26,-15],[X*.7,0,3],{fov:52});Z.won=1;Z.calling=0;await c.wait(1.8);await c.say('','Then the sea closes over it, and is flat.');
  c.mood('town');for(const q in T)if(T[q].hum&&T[q].id){T[q].idle='Idle_Loop';}
  c.cam([-sd*5,main+1.5,7.6],[-sd*1,main+1.2,3],{fov:46});T.m=person(c,MARROW.o,-sd*3.5,.2,.6,{idle:'Idle_Loop'});await conv(c,{...T,m:T.m},[['m','I… had a speech ready for if we LOST.',{n:'Captain Marrow'}],['caleen','Eight arms, and not one of them would shake hands.'],['ren','Four. By the end.'],['torren','So. Now can I steer?'],['m','No.',{n:'Captain Marrow'}]].filter(l=>T[l[0]]))}
G.sail=sailOut;
