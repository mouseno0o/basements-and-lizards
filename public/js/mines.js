// Old workings nobody has claimed: a handful to each new game, somewhere else every time. Bring a pickaxe.
import {THREE,V3,R,rng,clamp,lerp,dist2,smooth,emit} from './util.js';
import {A,Builder} from './assets.js';
import {geo} from './build.js';
import {G,give,have,it,xp,save} from './core.js';
import {WEAPONS} from './data.js';
import {hold,weaponModel} from './weapons.js';
import {Audio} from './audio.js';
import {PLACES as P} from './places.js';
import {DUN} from './dungeons.js';
import {SETS} from './delve.js';
import {forget} from './atlas.js';
import {Menu} from './menus.js';
const PI=Math.PI,TAU=PI*2,S=Math.sin,C=Math.cos,T=4,N=72;
export const MINE={};
// what is in the rock. w: how common, hard: the pick it takes, hp: blows, n: how much comes out
export const ORE={
 copper:{id:'copper_ore',n:'Copper',w:30,hard:1,hp:3,q:[2,3],c:'#c8743a',c2:'#5aa088',mat:'metal',xp:3},
 coal:{id:'coal',n:'Coal',w:24,hard:1,hp:2,q:[2,4],c:'#26242a',c2:'#1a181e',mat:'metal',xp:2},
 iron:{id:'iron_ore',n:'Iron',w:25,hard:1,hp:4,q:[2,3],c:'#a86a50',c2:'#8a8f9a',mat:'metal',xp:4},
 silver:{id:'silver_ore',n:'Silver',w:10,hard:2,hp:5,q:[1,3],c:'#dfe6f0',c2:'#b8c4d4',mat:'metal',xp:9},
 gold:{id:'gold_ore',n:'Gold',w:6,hard:2,hp:5,q:[1,2],c:'#f2bd3c',c2:'#d89a28',mat:'metal',xp:14,rare:1},
 obsidian:{id:'jagged_obsidian',n:'Obsidian',w:3.4,hard:2,hp:6,q:[1,2],c:'#3a2a5a',c2:'#5a3a8a',mat:'crystal',xp:16,rare:1},
 mithral:{id:'mithral_ore',n:'Mithral',w:1.4,hard:3,hp:8,q:[1,2],c:'#a8f4ff',c2:'#d8fbff',mat:'glow',xp:40,rare:2,l:'#8ae8ff'},
 starmetal:{id:'starmetal_ore',n:'Starmetal',w:.4,hard:4,hp:10,q:[1,2],c:'#c090ff',c2:'#ffd0f8',mat:'glow',xp:90,rare:3,l:'#b080ff'}};
const PICKN=['','a pickaxe','an iron pickaxe','an obsidian pickaxe','a mithral pickaxe'];
export const bestPick=()=>{let b=null;for(const k in WEAPONS){const p=WEAPONS[k].fx.pick;if(p&&(have(k)||G.s.eq.w1==k||G.s.eq.w2==k)&&(!b||p>WEAPONS[b].fx.pick))b=k}return b};
const NAMES=['Widow’s Cut','Hopeful Number Nine','The Long Shift','Copperthroat','Last Lamp Diggings','The Paymaster’s Hole','Drip Level','Saint Somebody’s Adit','The Quiet Lode','Knocker’s Gallery','Bottom Dollar','The Unsigned Claim'];
const NOTES=['“Seam good. Roof bad. Wages worse.”','“The canary has been promoted. It is now in charge.”','“Heard singing past the third prop. Joined in. Wish I had not.”','“If you find my hat, leave it. It knows what it did.”','“Struck something that shone. Foreman said put it back.”','“Day 40. Found a rock. Day 41. Found the rest of it.”'];
const Rm=(n,p,o={})=>({n,p,...o});
const SETM=()=>({start:[Rm('The Mouth','props crates')],champ:[Rm('The Deep Seam','props crystals',{l:'#ffb070'})],treasure:[Rm('The Pay Shed','gold crates',{l:'#ffe0a0'}),Rm('A Blind Heading','crystals rubble',{l:'#c0d8ff'})],any:[Rm('The Haulage Way','props carts',{l:'#ffc070'}),Rm('The Crib Room','mess props',{l:'#ffb870'}),Rm('The Glittering Drift','props crystals',{l:'#d8e0ff'}),Rm('The Rockfall','rubble props',{l:'#ffcf90'}),Rm('The Flooded Stope','flood props',{l:'#90d0ff'}),Rm('The Store','crates sacks props')]});
const MOB=lv=>lv<5?['goblin','spider','goblin']:lv<9?['skele','spider','goblin']:lv<13?['skele','ember','spider']:['ember','ghoul','skele'];
const FACE=[['#7a6656','#4a3c30','#5a4a3c'],['#6a6c70','#3e4046','#4c4e52'],['#866450','#4c342a','#5e4436'],['#5c6462','#363e3e','#444c4a']];
// ---- where they are this time ------------------------------------------------------------------------------------------
let built=null,world=null,rootG=null;
const hsh=(a,b=0,c=0)=>{let h=(a^Math.imul(b+1,374761393)^Math.imul(c+7,668265263))>>>0;h=Math.imul(h^h>>>13,1274126177)>>>0;return ((h^h>>>16)>>>0)/4294967296};
export const mineList=()=>Object.values(MINE);
const dropMine=k=>{const z=G.zones[k];if(!z)return;if(G.zone!=z)z.root.removeFromParent();delete G.zones[k]};
// this save's own diggings; in somebody else's room, the ones on their map
export const mineRec=()=>{const s=G.s,own=s.mine??={seed:1+Math.floor(Math.random()*1e8),dug:{},seen:{}},h=G.net?.mine;return !h||h==own.seed?own:s.mineG?.seed==h?s.mineG:s.mineG={seed:h,dug:{},seen:{}}};
// ore grows back: a mine left alone for days is laid out afresh
export function freshMine(id){const z=G.zones[id];if(MINE[id]&&z&&z.veins.some(v=>v.dead&&G.s.day-(mineRec().dug[id]?.[v.j]??G.s.day)>=3))dropMine(id)}
export function prepMines(w=G.zones?.world){const s=G.s;if(!s||!w||!w.terrain)return;const m=mineRec();if(built==m.seed&&world==w)return;built=m.seed;world=w;for(const k in MINE){dropMine(k);delete MINE[k];delete DUN[k];delete SETS[k]}if(rootG){rootG.removeFromParent();rootG.traverse(o=>o.isMesh&&o.geometry.dispose())}if(w.mineBits){for(const k of ['items','lights'])w[k]=w[k].filter(i=>!w.mineBits.has(i));for(const c of w.mineCol)c.off=1}w.mineBits=new Set();w.mineCol=[];rootG=new THREE.Group();w.root.add(rootG);
  const r=rng(m.seed),L=[],H=(x,z)=>w.terrain.height(x,z),nm=NAMES.slice();for(let i=nm.length-1;i>0;i--){const j=r.int(0,i);[nm[i],nm[j]]=[nm[j],nm[i]]}
  const clash=(x,z)=>Object.values(P).some(q=>q.kind!='region'&&dist2(q.x,q.z,x,z)<(q.r||20)+42)||w.pois.some(q=>dist2(q.x,q.z,x,z)<34)||(w.sites||[]).some(q=>dist2(q.x,q.z,x,z)<38)||(w.deeds||[]).some(q=>dist2(q.x,q.z,x,z)<38)||(w.farms||[]).some(q=>dist2(q.x,q.z,x,z)<95);
  for(let t=0;t<9000&&L.length<5;t++){const lim=t<5000?1:.7,a=r()*TAU,q=Math.sqrt(r())*1450,x=S(a)*q,z=C(a)*q,h=H(x,z);if(!w.terrain.inside(x,z)||h<4||h>130)continue;const far=L.length?340*lim:0;if(L.some(o=>dist2(o.x,o.z,x,z)<far)||Math.hypot(x,z)<260||clash(x,z))continue;
    // somewhere the ground climbs behind it and is level in front
    let up=0,ba=0;for(let i=0;i<12;i++){const b=i/12*TAU,d=H(x+S(b)*11,z+C(b)*11)-h;if(d>up){up=d;ba=b}}if(up<1.6*lim||up>8)continue;const ry=ba+PI,fx=S(ry),fz=C(ry);let lo=h,hi=h;for(const u of [-2.6,0,2.6])for(const v of [-.5,2,4.5,7]){const y=H(x+C(ry)*u+fx*v,z-S(ry)*u+fz*v);lo=Math.min(lo,y);hi=Math.max(hi,y)}if(hi-lo>(t<5000?.8:1.3))continue;
    if(w.sea(x,z)>h-1||w.waters?.level?.(x+fx*4,z+fz*4)>0||w.waters?.level?.(x,z)>0||w.blocked(x,z,h+1,5.5)||w.blocked(x+fx*5,z+fz*5,h+1,2.5))continue;let tr=0;for(let i=-1;i<=1&&!tr;i++)for(let j=-1;j<=1&&!tr;j++)for(const k of w.trunks?.get((Math.floor(x/16)+i)*4096+Math.floor(z/16)+j)||[]){const dx=k[0]-x,dz=k[1]-z,v=dx*fx+dz*fz,u=dx*C(ry)-dz*S(ry);if(Math.abs(u)<5&&v>-7&&v<9){tr=1;break}}if(tr)continue;
    const i=L.length,id='m_'+i;L.push({id,x,z,ry,y:lo,n:nm[i],lv:Math.max(2,Math.round(w.levelAt(x,z))),seed:m.seed+i*977})}
  for(const o of L){MINE[o.id]=o;const f=FACE[Math.floor(hsh(o.seed,3)*FACE.length)];DUN[o.id]={n:4,mini:1,mine:1,mobs:MOB(o.lv),champ:[o.lv<6?'ogre':'troll',['Old Nobody','The Night Foreman','Cave-In Kate','The Claim Jumper','Mister Pitprop'][+o.id[2]]],col:f,brick:0,l:'#ffb060',fog:'#0e0a08',amb:'#74604c',ore:'#8a5a3a',prop:['crates_stacked','barrel_large','Rock_Medium_1'],chest:o.lv>9?'rare':'warrior',note:['A miner’s tally book',NOTES[Math.floor(hsh(o.seed,5)*NOTES.length)]]};SETS[o.id]=SETM();mouth(w,o)}forget()}
function mouth(w,o){const {x,z,ry}=o,b=new Builder(),r=rng(o.seed),tim='#5e452e',tim2='#4a3522',H=(u,v)=>w.terrain.height(x+C(ry)*u+S(ry)*v,z-S(ry)*u+C(ry)*v)-o.y;
  // the cut into the hill: a short passage going black
  for(const s of [-1,1])b.geo(geo.rough(geo.box(.5,3.6,4),.12,1.4),'flatShade',s*1.75,1.2,-2,0,1,{color:'#5e564c'});b.geo(geo.rough(geo.box(4,.6,4),.12,1.4),'flatShade',0,3.15,-2,0,1,{color:'#575046'}).geo(geo.box(3.4,3.6,.1),'flat',0,1.2,-3.6,0,1,{color:'#050403'}).geo(geo.box(3.4,.3,4),'flat',0,-.13,-2,0,1,{color:'#2e261e'});for(let i=0;i<3;i++)b.geo(geo.box(3.2,3.2,.02),'flat',0,1.2,-2.5-i*.35,0,1,{color:'#0c0906'});
  for(const [v,h,k] of [[.1,2.75,1],[-1.6,2.6,.9]]){for(const s of [-1,1])b.geo(geo.rough(geo.box(.34*k,h+.9,.36*k),.02,2),'flat',s*1.35,h/2-.45,v,s*.03,1,{color:tim,rz:s*.035});b.geo(geo.rough(geo.box(3.5,.38*k,.42*k),.02,2),'flat',0,h+.12,v,0,1,{color:tim2,rz:v>0?.03:-.02})}for(const s of [-1,1])b.geo(geo.box(.16,.95,.16),'flat',s*1.02,2.4,.1,0,1,{color:tim2,rz:s*.8});
  // the hill comes down around it
  for(const [u,v,q,h] of [[-3.7,-1.7,1.7,0],[3.8,-2,1.8,0],[-3.1,-4.3,2.2,.6],[3.2,-4.5,2.2,.5],[0,-5.9,2.7,.9],[-4.9,-3.9,2,-.4],[5.1,-4.3,1.9,-.4],[0,-2.6,1.4,4],[-1.9,-1.8,1,3.5],[2,-1.9,1.05,3.45]]){b.add(r.pick(['Rock_Big_1','Rock_Big_2']),u,Math.max(H(u,v),0)*.7+h-q*.35,v,r()*6,q*.66)}
  // rails running out, and what they left on them
  for(const s of [-.42,.42])b.geo(geo.tube([-3,-1,1,3,5,6.6].map(v=>[s,Math.max(H(s,v),-.02)+.13,v]),.045,5),'metal',0,0,0,0,1,{color:'#6e5a4c'});for(let i=0;i<9;i++){const v=-2.4+i;b.geo(geo.rough(geo.box(1.35,.1,.24),.015,3),'flat',r.range(-.05,.05),Math.max(H(0,v),-.02)+.06,v,r.range(-.05,.05),1,{color:tim})}
  {const v=5.2,y=H(0,v)+.2,W='#5c4c40';b.geo(geo.box(1.1,.08,1.5),'metal',0,y+.3,v,0,1,{color:W});for(const s of [-1,1])b.geo(geo.box(.07,.62,1.6),'metal',s*.56,y+.62,v,0,1,{color:W,rz:-s*.16}).geo(geo.box(1.1,.62,.07),'metal',0,y+.62,v+s*.77,0,1,{color:W,rx:s*.12});for(const s of [-1,1])for(const t of [-1,1])b.geo(geo.cyl(.17,.17,.08,12),'metal',s*.44,y+.1,v+t*.5,0,1,{color:'#3e3834',rz:PI/2});for(let i=0;i<14;i++)b.geo(geo.rough(geo.ico(r.range(.12,.24),1),.3,3),i%4?'flatShade':'metal',r.range(-.38,.38),y+.82+r()*.14,v+r.range(-.55,.55),r()*6,1,{color:i%4?'#6e675c':r.pick(['#c8743a','#a86a50'])});o.cart=[0,v]}
  // spoil, a lantern, a sign
  for(const [u,v,q] of [[-4.4,3.6,1.5],[4.6,2.6,1.2],[-5.4,1,1.1]])for(let i=0;i<20;i++){const a=r()*TAU,d=Math.sqrt(r())*q;b.geo(geo.rough(geo.ico(r.range(.16,.42),1),.3,2),'flatShade',u+S(a)*d,H(u+S(a)*d,v+C(a)*d)+(q-d)*.42,v+C(a)*d,r()*6,1,{color:r.pick(['#6e675c','#7d7466','#5c554b'])})}
  b.add('lantern_hanging',1.05,2.25,.36,0,.9);{const u=-3.1,v=2.6,y=H(u,v);b.geo(geo.box(.14,2,.14),'flat',u,y+.8,v,0,1,{color:tim2}).geo(geo.rough(geo.box(1.5,.5,.08),.01,3),'flat',u,y+1.5,v+.09,.1,1,{color:'#7a5e3e',rz:-.07});for(let i=0;i<2;i++)b.geo(geo.box(1.1-i*.3,.06,.02),'flat',u-.03,y+1.6-i*.17,v+.14,.1,1,{color:'#e8dcb4',rz:-.07})}
  const g=b.group(true);g.position.set(x,o.y,z);g.rotation.y=ry;g.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true}});rootG.add(g);o.g=g;
  const at=(u,v)=>[x+C(ry)*u+S(ry)*v,z-S(ry)*u+C(ry)*v],col=c=>w.mineCol.push(c),add=i=>{w.items.push(i);w.mineBits.add(i)};
  for(const [u,v,hx,hz] of [[-3.3,-2.4,1.7,2.2],[3.3,-2.4,1.7,2.2],[0,-4.4,4,1.2]])col(w.box(...at(u,v),hx,hz,ry,o.y-3,o.y+5));col(w.circle(...at(...o.cart),.95,o.y-1,o.y+1.4,{nocam:1}));for(const [u,v,q] of [[-4.4,3.6,1.2],[4.6,2.6,1]])col(w.circle(...at(u,v),q,o.y-2,o.y+1.1,{nocam:1}));
  const l={x:at(1.05,.7)[0],z:at(1.05,.7)[1],y:o.y+2.1,c:'#ffb060',i:15,r:12};w.lights.push(l);w.mineBits.add(l);const [ix,iz]=at(0,1.3);add({x:ix,z:iz,y:o.y,r:2.9,label:'Go down into '+o.n,icon:'door',act:()=>{o.door=[ix,iz];mineRec().seen[o.id]=1;Audio.sfx('stone');G.go(o.id)}});const [sx,sz]=at(-3.1,3.3);add({x:sx,z:sz,y:w.terrain.height(sx,sz),r:1.9,label:'Read the claim board',icon:'read',act:()=>emit('read',o.n,'Claim open. Keep what you dig. Bring your own light. Do not whistle.')})}
// ---- the seams ----------------------------------------------------------------------------------------------------------
const PARTS={};
function rock(k,v){return PARTS[k+v]??=(()=>{const b=new Builder(),O=ORE[k],r=rng(k.length*31+v*7+k.charCodeAt(1));const lumps=[[0,.38,0,.85],[.62,.2,.15,.55],[-.58,.24,.1,.6],[.1,.95,-.25,.62],[-.2,.12,.55,.42]];for(const [x,y,z,s] of lumps)b.geo(geo.rough(geo.ico(1,2),.3,1.8),'flatShade',x,y,z,r()*6,[s,s*.9,s*.85],{color:r.pick(['#6a625a','#5c554e','#746a60'])});
  const n=O.rare?26:34;for(let i=0;i<n;i++){const L=lumps[i%4],a=r.range(-1.5,1.5),e=r.range(-.1,1.15),R_=L[3]*.9,x=L[0]+S(a)*C(e)*R_,y=L[1]+S(e)*R_*.9,z=L[2]+C(a)*C(e)*R_*.85,q=r.range(.12,.25)*(O.rare?1.1:1);if(y<.04)continue;const c=r()<.7?O.c:O.c2;if(O.rare>=1&&k!='gold')b.geo(geo.cone(q*.55,q*2.6,5),O.mat,x,y,z,a,1,{color:c,rx:PI/2-e+r.range(-.4,.4)});else b.geo(geo.rough(geo.ico(q,1),.25,4),O.mat,x,y,z,r()*6,[1.3,.8,1],{color:c})}
  return b.parts()})()}
const waste=()=>PARTS.w??=(()=>{const b=new Builder(),r=rng(9);for(let i=0;i<16;i++){const a=r()*TAU,d=Math.sqrt(r())*.95;b.geo(geo.rough(geo.ico(r.range(.1,.3),1),.3,2.4),'flatShade',S(a)*d,.07,C(a)*d,r()*6,1,{color:r.pick(['#5c554e','#6a625a','#4c4640'])})}return b.parts()})();
const mesh=(g,L)=>{for(const m of g.children.slice())g.remove(m);for(const p of L){p.geo.userData.keep=1;const m=new THREE.Mesh(p.geo,A.mats[p.mat]||p.mat);m.castShadow=m.receiveShadow=true;g.add(m)}};
const roll=(seed,i,d,deep)=>{let t=0;const W=Object.keys(ORE).map(k=>{const O=ORE[k],w=O.w*(O.rare?deep:1);t+=w;return [k,w]});let q=hsh(seed,i,d)*t;for(const [k,w] of W)if((q-=w)<=0)return k;return 'copper'};
// called while the mine is being laid out: claims its places on the walls before the furniture does
export function seams(z,o){const {rooms,wallSpots,taken}=o,id=z.id0||z.id,m=MINE[id],r=rng(m.seed+5),V=z.veins=[],dug=(mineRec().dug[id]??={}),day=G.s.day;let i=0;z.breaks??=[];
  for(const q of rooms){if(q.kind=='boss')continue;const deep=q.kind=='treasure'?2.4:q.kind=='champ'?2.8:q.from?.kind=='start'?1:1.5,F=wallSpots(q),n=q.kind=='start'?2:Math.min(6,2+Math.round(q.w*q.h/11));for(let k=0,t=0;k<n&&t<40;t++){const w=r.pick(F),x=w[0]+S(w[2])*1.02,c=w[1]+C(w[2])*1.02;if(taken.some(t=>Math.hypot(t[0]-x,t[1]-c)<t[2]+1.3))continue;taken.push([x,c,1.3]);k++;const j=i++,was=dug[j],gone=was!=null&&day-was<3,kind=roll(m.seed,j,was??0,deep),O=ORE[kind],g=new THREE.Group();g.position.set(x,0,c);g.rotation.y=w[2]+r.range(-.25,.25);const s=r.range(.9,1.15)*(O.rare>1?1.15:1);g.scale.setScalar(s);z.root.add(g);const v={j,x,z:c,g,kind,O,s,hp:O.hp,dead:gone,wob:0,deep,get broken(){return v.dead},smash(){const w=G.hero.w;if(v.cd>G.time)return;v.cd=G.time+.25;if(w?.fx?.pick)blow(v,w.fx.pick);else{Audio.sfx('clang',g.position,.5,1.3);G.fx.burst(V3(v.x,.8,v.z),{n:5,c:'#ffd890',sp:3,size:.05,grav:9})}}};mesh(g,gone?waste():rock(kind,j%3));v.col=z.circle(x,c,.8*s,-9,1.6,{nocam:1});if(gone)v.col.off=1;if(O.l&&!gone){v.l={x:x+S(w[2])*.9,y:1.1,z:c+C(w[2])*.9,c:O.l,i:9,r:7};z.lights.push(v.l)}V.push(v);z.breaks.push(v);z.items.push(v.it={x:x+S(w[2])*.3,z:c+C(w[2])*.3,y:0,r:2.6,icon:'pick',on:()=>!v.dead&&!(G.combat>0),label:()=>'Mine the '+O.n.toLowerCase(),why:()=>{const p=bestPick();if(!p)return 'You need a pickaxe. There is one by the way in.';if(WEAPONS[p].fx.pick<O.hard)return O.n+' needs '+PICKN[O.hard];return null},act:()=>start(v)})}}
  // one was left behind in a block of wood by the way in
  const st=rooms[0],x0=(st.x-N/2)*T+5.6,z0=st.cz+2.6;{const b=new Builder();b.geo(geo.rough(geo.cyl(.42,.5,.6,10),.03,3),'flat',0,.3,0,0,1,{color:'#6a4c30'}).geo(geo.cyl(.38,.38,.02,14),'flat',0,.605,0,0,1,{color:'#a88458'});const g=b.group(true);g.position.set(x0,0,z0);z.root.add(g);z.circle(x0,z0,.5,-9,1,{nocam:1});taken.push([x0,z0,1]);const pk=new THREE.Group();{const w=weaponModel('miners_pickaxe');w.rotation.set(0,0,2.35);w.position.set(.36,1.02,0);pk.add(w)}g.add(pk);pk.visible=!bestPick();z.items.push({x:x0,z:z0,y:0,r:2.5,label:'Take the pickaxe',icon:'pick',on:()=>!bestPick(),act(){pk.visible=false;give('miners_pickaxe',1);Audio.sfx('clang',g.position,.5,1.2);G.ui?.toast('Look for ore in the walls. Swing when the rock flashes.')}});z.lights.push({x:x0,y:1.6,z:z0,c:'#ffc880',i:14,r:8});taken.push([x0,z0,1.2])}
  // and a furnace that still draws
  {const x=x0+4.4,q=(st.y+st.h-N/2)*T-1.9,b=new Builder();b.geo(geo.rough(geo.cyl(.75,1.05,1.9,10),.07,2),'flatShade',0,.9,0,0,1,{color:'#5e564e'}).geo(geo.rough(geo.cyl(.4,.6,1.4,9),.05,2),'flatShade',0,2.4,0,0,1,{color:'#544c45'}).geo(geo.box(.7,.62,.3),'glow',0,.62,-.86,0,1,{color:'#ff6a20'});for(const s of [-1,1])b.geo(geo.box(.18,.8,.36),'flatShade',s*.45,.66,-.92,0,1,{color:'#4a423c'});b.geo(geo.box(1.1,.2,.4),'flatShade',0,1.14,-.9,0,1,{color:'#4a423c'}).add('anvil'in A.piece?'anvil':'Rock_Medium_1',1.7,0,-.5,.5,'anvil'in A.piece?1:.35);const g=b.group(true);g.position.set(x,0,q);z.root.add(g);z.circle(x,q,1.1,-9,3,{nocam:1});taken.push([x,q,2.4]);z.lights.push({x,y:1.1,z:q-1.5,c:'#ff8038',i:26,r:11,fire:1,fy:.2,fs:.6});z.items.push({x,z:q-1,y:0,r:2.7,label:'Use the old furnace',icon:'craft',act:()=>Menu.craft('The Old Furnace')})}}
// ---- swinging -------------------------------------------------------------------------------------------------------------
const SW=.98,HIT=.46,WIND=.68;let dig=null;
function start(v){const h=G.hero,p=bestPick();if(!p||h.state!='free')return;const a=Math.atan2(h.pos.x-v.x,h.pos.z-v.z),r=.8*v.s+h.r+.06;dig={v,p,t:0,hit:0,n:0,pos:[v.x+S(a)*r,v.z+C(a)*r]};h.state='mine';h.t=0;h.awayT=6;h.arms();h.actor.wmesh2&&(h.actor.wmesh2.visible=false);hold(h.actor,p);if(h.actor.shield)h.actor.shield.visible=false;const d=h.actor.act('TreeChopping_Loop').getClip().duration;h.actor.play('TreeChopping_Loop',{speed:d/SW,from:WIND/SW*d,loop:true,fade:.12});swing()}
const swing=()=>{dig.t-=dig.n?SW:0;dig.hit=0;dig.tap=0};
// pressing at the flash strikes clean
export const digTap=()=>{if(!dig||dig.tap)return;const e=Math.abs(dig.t-HIT);dig.tap=e<.15?2:1;if(dig.tap==1)Audio.sfx('ui',null,.3,.7)};
export function stopDig(){if(!dig)return;const h=G.hero;dig=null;h.actor.stop(.15);h.arm();if(h.state=='mine')h.state='free'}
export const digging=()=>dig;
function blow(v,pw,clean){if(v.dead)return;const p=V3(v.x,.8*v.s,v.z),h=G.hero,O=v.O;if(pw<O.hard){Audio.sfx('clang',p,.8,1.5);G.fx.burst(p,{n:6,c:'#ffe0a0',sp:4,size:.05,grav:9});G.ui?.toast(O.n+' needs '+PICKN[O.hard]);return}
  const d=(1+(pw-O.hard)*.5)*(clean?2:1);v.hp-=d;v.wob=1;const dx=h.pos.x-v.x,dz=h.pos.z-v.z,l=Math.hypot(dx,dz)||1,at=V3(v.x+dx/l*.7,.8*v.s,v.z+dz/l*.75);Audio.sfx('pick',at,clean?1.15:.9,R.range(.93,1.07)*(clean?1.12:1));G.fx.burst(at,{n:clean?16:8,c:'#ffd890',sp:clean?6:4,size:.05,grav:10,up:1.5});G.fx.burst(at,{n:8,c:'#6e665c',sp:3.4,size:.1,grav:13,kind:5,soft:1,life:.8,spin:3,up:1.6});G.fx.dust(at,3,'#8a8076',.6);G.fx.shake?.(clean?.12:.06);if(clean){G.fx.text(V3(v.x,2.1,v.z),'CLEAN STRIKE','tag');v.bonus=(v.bonus||0)+1}
  if(v.hp<=0)burst(v)}
function burst(v){const O=v.O,s=G.s,id=G.zone.id;v.dead=1;v.col.off=1;const n=R.int(...O.q)+(v.bonus>=2?1:0)+(R()<(it(bestPick()||'')?.fx.pick||1)*.07?1:0);give(O.id,n);xp(O.xp);(mineRec().dug[id]??={})[v.j]=s.day;mineRec().n=(mineRec().n||0)+1;const p=V3(v.x,.7,v.z);Audio.sfx('rock',p,1);G.fx.burst(p,{n:22,c:O.c,sp:5,size:.11,grav:11,kind:5,soft:O.mat!='glow',life:1,spin:3,up:2.4});G.fx.dust(p,12,'#8a8076',1.1);if(O.rare>1){Audio.sting('new');G.fx.ring(p,3.4,O.l,.8);G.ui?.banner?.(O.n+'!',O.rare==3?'Most miners go their whole lives without seeing it.':'It weighs almost nothing.')}else if(O.rare)Audio.sfx('glint',p);if(v.l)v.l.i=0;mesh(v.g,waste());if(R()<.08)give('coins',R.int(4,14));const gem=R();if(gem<.02)give('rune_shard',1);if(G.zone.veins.every(v=>v.dead))G.ui?.toast('Worked out. Give it a few days.');save(true)}
export function stepMines(dt){if(G.zone.id=='world'){prepMines(G.zone);const h=G.hero.pos;for(const k in MINE){const o=MINE[k],d=dist2(o.x,o.z,G.cam.position.x,G.cam.position.z);o.g.visible=d<620;if(!mineRec().seen[k]&&dist2(o.x,o.z,h.x,h.z)<38){mineRec().seen[k]=1;forget();Audio.sting('new');G.ui?.toast('Abandoned mine: '+o.n)}}}
  for(const v of G.zone.veins||[])if(v.wob>0){v.wob=Math.max(0,v.wob-dt*4.5);const q=v.wob*v.wob;v.g.rotation.z=S(v.wob*22)*.035*q;v.g.scale.setScalar(v.s*(1-.05*q)*lerp(.86,1,clamp(v.hp/v.O.hp)))}
  if(!dig)return;const h=G.hero,v=dig.v,I=G.input;if(h.state!='mine'||G.zone.veins?.indexOf(v)<0||G.combat>0||I&&I.mag>.35&&dig.n>0||v.dead&&dig.t>HIT+.2){stopDig();return}
  h.goYaw=Math.atan2(v.x-h.pos.x,v.z-h.pos.z);h.pos.x+=clamp(dig.pos[0]-h.pos.x,-dt*2.4,dt*2.4);h.pos.z+=clamp(dig.pos[1]-h.pos.z,-dt*2.4,dt*2.4);const was=dig.t;dig.t+=dt;
  if(was<HIT-.17&&dig.t>=HIT-.17){G.fx.p?.(v.x+(h.pos.x-v.x)*.55,1.05*v.s,v.z+(h.pos.z-v.z)*.55,{c:'#fff4d0',size:.55,grow:.4,life:.2,i:2.2});Audio.sfx('glint',V3(v.x,1,v.z),.28,1.5)}
  if(!dig.hit&&dig.t>=HIT){dig.hit=1;dig.wait=.13}if(dig.hit==1&&((dig.wait-=dt)<=0||dig.tap)){dig.hit=2;blow(v,WEAPONS[dig.p].fx.pick,dig.tap==2)}
  if(dig&&dig.t>=SW){dig.n++;if(v.dead){stopDig();return}swing()}}
// both hands on the handle
export function minePose(h,a){if(!a.wmesh||!dig)return;a.wmesh.updateWorldMatrix(true,false);a.reach('l',V3(0,-.24,0).applyMatrix4(a.wmesh.matrixWorld),smooth(0,.15,h.t))}
