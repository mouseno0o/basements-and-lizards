// The shape of Advendesora before anybody builds on it: hills, peaks, rivers, roads, creeks.
import {THREE,noise,fbm,ridged,rng,smooth,clamp,lerp,dist2} from './util.js';
import {WORLD,PLACES as P,ROADS,RIVERS} from './places.js';
import {landform,inTown,LAND} from './land.js';
import * as G from './ground.js';
const PI=Math.PI,hyp=(a,b)=>Math.sqrt(a*a+b*b);

export const BIOME={green:0,pine:1,plains:2,autumn:3,cherry:4,desert:5,waste:6,volcanic:7,enchanted:8,snow:9};
export const COL=['#5f7f33','#4c6a35','#b39a45','#8f7a35','#7a9a4c','#d0a465','#75706a','#2d2726','#245238','#e9eff5'].map(h=>new THREE.Color(h).convertLinearToSRGB());
export const GRASSD=[.85,.7,.95,.8,.9,.03,.1,0,.85,.03];
// blend of regions at a point; returns weights painted in order
export function biomeAt(x,z,h){const n=noise(x*.006,z*.006)*34+noise(x*.021,z*.021)*11,d=(p,r)=>hyp(x-p.x,z-p.z)+n-r;const w=[1,0,0,0,0,0,0,0,0,0];
  w[1]=smooth(-.1,.25,noise(x*.0017+5,z*.0017)+(z<-150?.35:-.1)+(x<-300?.15:-.05));w[2]=Math.max(smooth(30,-25,d(P.storm,245)),smooth(30,-30,hyp(x-470,z-460)+n-190),smooth(40,-30,hyp(x-560,z-930)+n-210));
  w[3]=smooth(45,-45,d(P.vail,360));w[4]=smooth(30,-30,d(P.lake,300));w[5]=smooth(40,-30,d(P.desert,395));w[6]=smooth(40,-30,d(P.waste,340));w[7]=smooth(40,-30,d(P.cinder,350));w[8]=smooth(35,-25,d(P.enchanted,640))*smooth(150,110,h);w[9]=Math.max(smooth(112,140,h+n*.4)*smooth(330,420,hyp(x-P.cinder.x,z-P.cinder.z)),smooth(25,-20,d(P.frostmere,165)),smooth(40,-40,d(P.frost,230)));w[5]=Math.max(w[5],smooth(40,-30,d(P.sun,260)));return w}
export const biomeId=w=>{for(let i=9;i>0;i--)if(w[i]>.5)return i;return 0};

const catmull=(p,step=3)=>{const o=[];for(let i=0;i<p.length-1;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)],n=Math.max(1,Math.round(hyp(c[0]-b[0],c[1]-b[1])/step));for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3)))}}o.push(p.at(-1).slice());return o};
// spiral trails up the two great peaks
export function spiral(c,r0,r1,h0,h1,turns,a0){const p=[];const n=Math.ceil(turns*150);for(let i=0;i<=n;i++){const t=i/n,a=a0+t*turns*PI*2,r=lerp(r0,r1,Math.pow(t,.8));p.push([c.x+Math.cos(a)*r,c.z+Math.sin(a)*r,lerp(h0,h1,t)])}return p}
export const TRAILS={};

function baseHeight(x,z){
  const cn=noise(x*.0022,z*.0022)*75+noise(x*.008,z*.008)*22,rc=hyp(x*1.0,z*1.02)+cn;let land=smooth(1742,1590,rc);{const u=Math.abs(x-P.gull.x),v=z-P.gull.z;if(u<330&&v<40)land*=1-smooth(6,-26,v+noise(x*.03,z*.03)*16)*smooth(330,230,u)}
  if(land<=0)return -16;let h=9+fbm(x*.0021+3,z*.0021,4)*30+fbm(x*.011,z*.011,3)*6;
  h+=ridged(x*.0032+9,z*.0032,4)*70*smooth(.05,.5,noise(x*.0013-3,z*.0013+7)+(-.15+.35*smooth(-430,-560,x)*smooth(50,-70,z)))*smooth(200,420,Math.min(hyp(x-P.mysteria.x,z-P.mysteria.z)+120,hyp(x-P.storm.x,z-P.storm.z)));
  h=Math.max(h,4+noise(x*.01,z*.01)*1.5);
  {const d=hyp(x-P.storm.x,z-P.storm.z);h=lerp(h,9+noise(x*.008,z*.008)*3+22*Math.exp(-((x+860)**2+(z-440)**2)/1400),smooth(300,190,d))}
  {const d=hyp(x-P.desert.x,z-P.desert.z);const w=smooth(430,330,d);if(w>0){const u=x*.02+z*.008+noise(x*.006,z*.006)*2.2;h=lerp(h,9+Math.pow(1-Math.abs(Math.sin(u)),1.5)*9*(.5+.5*noise(x*.004,z*.004+4))+noise(x*.03,z*.03)*.8,w)}}
  {const d=hyp(x-P.waste.x,z-P.waste.z);h=lerp(h,12+noise(x*.01,z*.01)*2.4+Math.max(0,noise(x*.03,z*.03)-.5)*5,smooth(390,280,d))}
  {const d=hyp(x-P.valorhorn.x,z-P.valorhorn.z),t=clamp(1-d/360);if(t>0){const rg=ridged(x*.009,z*.009,4);h=lerp(h,20,smooth(0,.25,t)*.6)+Math.pow(t,1.35)*250*(.82+rg*.3)+rg*22*smooth(0,.3,t)*smooth(1,.8,t)}}
  {const d=hyp(x-P.cinder.x,z-P.cinder.z),t=clamp(1-d/300);if(t>0){const rg=ridged(x*.011+4,z*.011,3);h=lerp(h,18,smooth(0,.25,t)*.6)+Math.pow(Math.min(t,.8),1.25)*190*(.9+rg*.18)}}
  {const d=hyp(x-P.crater.x,z-P.crater.z)+noise(x*.03,z*.03)*7;h=lerp(h,12,smooth(230,140,d)*.8);h+=16*Math.exp(-(((d-128)/24)**2))-smooth(125,55,d)*22+4.6*Math.exp(-(((x-P.crater.x-6)**2+(z-P.crater.z+4)**2)/420))}
  {const d=hyp(x-P.reed.x,z-P.reed.z)+noise(x*.01,z*.01)*50;h=lerp(h,noise(x*.018,z*.018)*4.6-.9+noise(x*.05,z*.05),smooth(300,190,d))}
  h=lerp(-16,h,land);return h}

export async function layLand(T,zone,tick){const res=T.res,H=T.H,cell=T.cell,X=i=>(i/(res-1)-.5)*WORLD;
  for(let j=0;j<res;j++){const z=X(j);for(let i=0;i<res;i++)H[j*res+i]=baseHeight(X(i),z);if(j%128==0)await tick(j/res*.35)}
  // peaks: flat arenas on top
  const at=(x,z)=>T.height(x,z);
  const stampDisc=(x,z,r,fall,h)=>{const R=r+fall,ci=(x/WORLD+.5)*(res-1),cj=(z/WORLD+.5)*(res-1),k=R/cell;for(let j=Math.max(0,Math.floor(cj-k));j<=Math.min(res-1,cj+k);j++)for(let i=Math.max(0,Math.floor(ci-k));i<=Math.min(res-1,ci+k);i++){const d=hyp(X(i)-x,X(j)-z);if(d<R){const q=j*res+i;H[q]=lerp(H[q],typeof h=='function'?h(X(i),X(j),d,H[q]):h,1-smooth(r,R,d))}}};
  const V=P.valorhorn,C=P.cinder;
  stampDisc(V.x,V.z,46,34,(x,z,d)=>247+noise(x*.05,z*.05)*.7+smooth(34,46,d)*3);zone.summitY=247;
  // Cinderhorn: crater bowl with a lava lake ringed by a ledge
  stampDisc(C.x,C.z,78,16,(x,z,d)=>112+noise(x*.05,z*.05)*.8+smooth(56,74,d)*34-smooth(26,20,d)*9);zone.lavaY=109.4;
  // trails
  TRAILS.valor=spiral(V,322,50,27,247.3,1.85,1.22);TRAILS.cinder=spiral(C,262,74,24,138,1.35,1.1);
  {const a=TRAILS.cinder,l=a.at(-1);for(let i=1;i<=40;i++){const t=i/40,an=Math.atan2(l[1]-C.z,l[0]-C.x)+t*1.75,r=lerp(74,44,t);a.push([C.x+Math.cos(an)*r,C.z+Math.sin(an)*r,lerp(138,112.4,t)])}}
  {const f=P.foot,s=TRAILS.valor[0];const n=10;for(let i=n;i>0;i--)TRAILS.valor.unshift([lerp(s[0],f.x,i/n),lerp(s[1],f.z,i/n),null]);const c0=TRAILS.cinder[0],e=[-790,-500];for(let i=n;i>0;i--)TRAILS.cinder.unshift([lerp(c0[0],e[0],i/n),lerp(c0[1],e[1],i/n),null])}
  // lakes and rivers
  const lake=(p,r,dep)=>{const R=r*1.6,ci=(p.x/WORLD+.5)*(res-1),cj=(p.z/WORLD+.5)*(res-1),k=R/cell;for(let j=Math.floor(cj-k);j<=cj+k;j++)for(let i=Math.floor(ci-k);i<=ci+k;i++){const x=X(i),z=X(j),d=hyp(x-p.x,z-p.z)+noise(x*.014,z*.014)*r*.17+noise(x*.05,z*.05)*4,q=j*res+i;const t=d/r;if(t<1.45){const sh=t<1?-dep*(1-t*t*t):smooth(1,1.45,t)*Math.max(3,H[q])+.35;H[q]=t<1?Math.min(H[q],sh):Math.min(H[q],lerp(Math.max(.5,sh),H[q],smooth(1.05,1.45,t)))}}};
  lake(P.lake,P.lake.r,13);lake(P.frostmere,P.frostmere.r,9);lake(P.otter,P.otter.r,7);lake(P.mirror,P.mirror.r,8);
  G.river(T,RIVERS.map(rv=>catmull(rv,5)));
  await tick(.42);
  // flatten towns and named places
  const flat={};const flatten=(p,r,fall,min=3.4,y)=>{const h=y??Math.max(min,G.mean(T,p,r));G.pad(T,p,r,h,{fall:Math.min(fall,14)});p.pad=h;return h};
  for(const k in LAND)flat[k]=landform(T,k);flatten(P.hut,12,14,1.6);flatten(P.foot,20,14,3.4,25);flatten(P.ogres,30,22);flatten(P.tree,30,26);flat.castle=flatten(P.castle,52,30);flatten(P.gerald,10,16);flatten(P.landing,9,14,2.4,2.4);
  for(const k in P)if(/^[da]_/.test(k))flatten(P[k],k[0]=='a'?8:P[k].r,k[0]=='a'?9:18);for(const k of ['bolt1','bolt2','bolt3'])flatten(P[k],13,12);const EC=[-790,-500];flatten({x:EC[0],z:EC[1]},7,8,3,22);
  // points of interest scattered across the wild
  const r=rng(20240),pois=[],far=(x,z,d)=>pois.every(q=>dist2(q.x,q.z,x,z)>d)&&Object.values(P).every(q=>q.kind=='region'||q.kind=='lake'||dist2(q.x,q.z,x,z)>q.r+d*.55);
  const roadPts=[];for(const rd of ROADS){rd.c=catmull(rd.p);for(const c of rd.c)roadPts.push(c)}const roadD=(x,z)=>{let m=1e9;for(let i=0;i<roadPts.length;i+=3){const q=roadPts[i],d=(q[0]-x)**2+(q[1]-z)**2;if(d<m)m=d}return Math.sqrt(m)};
  const want={house:34,bandit:11,grave:7,nest:16,way:15,ruin:9,caravan:7,standing:6,wtower:5,shadow:9,oasis:3};
  for(const type in want){let n=0;for(let tr=0;tr<900&&n<want[type];tr++){let x=r.range(-1250,1250),z=r.range(-1250,1250);if(type=='oasis'){const a=r()*6.28;x=P.desert.x+Math.cos(a)*r.range(80,300);z=P.desert.z+Math.sin(a)*r.range(80,300)}const h=at(x,z);if(h<2.6||T.slope(x,z)>.34||!far(x,z,type=='way'?120:92))continue;const rd=roadD(x,z);if(type=='way'?(rd<9||rd>30):rd<16)continue;if(type=='shadow'&&hyp(x-V.x,z-V.z)<660)continue;const b=biomeId(biomeAt(x,z,h));if(h>105&&type!='nest')continue;pois.push({type,x,z,b,seed:r.int(1,1e6),ry:r()*6.28});flatten({x,z},type=='ruin'?11:7,9);n++}}
  // and round the outer road, where hardly anybody goes
  {const r=rng(77113),want={house:17,bandit:7,grave:4,nest:11,way:9,ruin:7,caravan:4,standing:5,wtower:4};for(const type in want){let n=0;for(let tr=0;tr<1400&&n<want[type];tr++){const a=r()*6.28,q=r.range(1130,1660),x=Math.cos(a)*q,z=Math.sin(a)*q,h=at(x,z);if(h<2.6||T.slope(x,z)>.34||!far(x,z,type=='way'?120:92))continue;const rd=roadD(x,z);if(type=='way'?(rd<9||rd>30):rd<16)continue;const b=biomeId(biomeAt(x,z,h));if(h>105&&type!='nest')continue;pois.push({type,x,z,b,seed:r.int(1,1e6),ry:r()*6.28,out:1});flatten({x,z},type=='ruin'?11:7,9);n++}}}
  // the long quiet stretch between Old Hearth and Vail
  for(const [type,x,z,seed] of [['caravan',-151,622,4177],['standing',-228,741,5120],['wtower',-172,846,6093]])if(far(x,z,60)){pois.push({type,x,z,b:biomeId(biomeAt(x,z,at(x,z))),seed,ry:seed%6});flatten({x,z},7,9)}
  zone.pois=pois;await tick(.48);
  // roads: smooth heights and stamp; short gaps over water become bridges
  const rw=new Float32Array(res*res),bridges=[],RV=RIVERS.flatMap(rv=>catmull(rv,6));
  const river=(x,z)=>RV.some(q=>dist2(q[0],q[1],x,z)<13),VIL=Object.keys(LAND).filter(k=>P[k].kind=='village'),padAt=(x,z)=>{for(const k in P){const p=P[k];if(p.pad!=null&&dist2(x,z,p.x,p.z)<p.r*.8)return p.pad}return dist2(x,z,...EC)<8?22:null};
  G.profiles(T,ROADS,{wet:(x,z,h)=>h<.9,river,padAt});
  const settled=(x,z)=>{let k=1;for(const t in LAND){const p=P[t],d=dist2(x,z,p.x,p.z);if(d<p.r+16)k=Math.min(k,smooth(p.r*.86,p.r+16,d))}return k};const RL=[];
  for(const rd of ROADS){const c=rd.c;let p=[];for(let i=0;i<c.length;i++){const o=rd.over?.find(([a,b])=>i>a&&i<b);if(o){if(i==o[0]+1){RL.push({w:3.5,p});p=[];if(!inTown(...c[i],6))bridges.push([c[o[0]],c[o[1]],ROADS.indexOf(rd)])}continue}p.push([...c[i],rd.y[i],rd.fill[i]])}RL.push({w:3.5,p})}
  const near=G.grade(T,RL,{dev:t=>.42*t+.0045*t*t,far:150,keep:settled});for(let q=0;q<res*res;q++)if(near[q]<5)rw[q]=1-smooth(3.2*.55,3.2*1.25,near[q]);
  // camps and ruins beside a road sit at a height you can walk down from
  for(const p of pois){const r0=p.type=='ruin'?11:7;G.pad(T,p,r0,Math.max(3,G.mean(T,p,r0)),{fall:9,k:.5,skip:q=>rw[q]>.02||near[q]<4.5})}
  // the two mountain trails, ledges with the slope leaning away above and below
  {const TL=[];for(const k of ['valor','cinder']){const t=TRAILS[k];const e=t.findIndex(p=>p[2]!=null)+(k=='valor'?16:10),h0=k=='valor'?P.foot.pad:22,h1=t[e][2];let L=0;const l=[0];for(let i=1;i<=e;i++)l.push(L+=hyp(t[i][0]-t[i-1][0],t[i][1]-t[i-1][1]));for(let i=0;i<e;i++)t[i][2]=lerp(h0,h1,smooth(0,1,l[i]/L)*.4+l[i]/L*.6);const c=[];for(let i=0;i<t.length-1;i++){const a=t[i],b=t[i+1],n=Math.max(1,Math.ceil(hyp(a[0]-b[0],a[1]-b[1])/2.5));for(let m=0;m<n;m++)c.push([0,1,2].map(j=>lerp(a[j],b[j],m/n)))}c.push(t.at(-1).slice());TL.push({w:4.6,p:c})}
    const keep=(x,z)=>Math.min(smooth(44,50,dist2(x,z,V.x,V.z)),smooth(39,45,dist2(x,z,C.x,C.z)),smooth(15,21,dist2(x,z,P.foot.x,P.foot.z)));const G0=H.slice(),d=G.grade(T,TL,{dev:t=>.9*t+.004*t*t,far:130,keep,edge:3});for(let q=0;q<res*res;q++){if(near[q]<9&&near[q]<d[q])H[q]=G0[q];if(d[q]<8)rw[q]=Math.max(rw[q],(1-smooth(6.2*.55,6.2*1.25,d[q]))*.8)}G.talus(T,{lim:1.3,n:30,on:q=>d[q]<34&&d[q]>4.8&&near[q]>9})}
  G.talus(T,{lim:.8,n:36,on:q=>near[q]<42&&rw[q]<.02&&H[q]>.3,more:pois.map(p=>[p.x,p.z,12,40])});
  // creeks and ponds
  const AV=Object.keys(P).filter(k=>P[k].kind!='region'&&P[k].kind!='lake').map(k=>[P[k].x,P[k].z,k=='valorhorn'?300:k=='cinder'?270:k=='frostmere'?P[k].r*1.4:/town|village/.test(P[k].kind)?P[k].r+14:P[k].r+10]);
  const wt=zone.waters=G.waters(T,{rw,roads:ROADS,want:34,ponds:34,avoid:(x,z,m=0)=>{for(const [a,b,q] of AV)if(Math.abs(a-x)<q+m&&Math.abs(b-z)<q+m&&hyp(a-x,b-z)<q+m)return 40;for(const p of pois)if(Math.abs(p.x-x)<13+m&&Math.abs(p.z-z)<13+m)return 40;return 0}});bridges.push(...wt.bridges);
  // the hill each spring-fed river comes out of
  for(const i of [1,4,5,6,7]){const [x0,z0]=RIVERS[i][0],l=hyp(RIVERS[i][1][0]-x0,RIVERS[i][1][1]-z0),ux=(x0-RIVERS[i][1][0])/l,uz=(z0-RIVERS[i][1][1])/l,x1=x0+ux*19,z1=z0+uz*19,I=v=>Math.round((v/WORLD+.5)*(res-1)),k=Math.ceil(30/WORLD*(res-1));
    for(let j=I(z1)-k;j<=I(z1)+k;j++)for(let e=I(x1)-k;e<=I(x1)+k;e++){const q=j*res+e;if(q<0||q>=res*res||rw[q]>.01)continue;const x=(e/(res-1)-.5)*WORLD-x0,z=(j/(res-1)-.5)*WORLD-z0;if(wt.level(x+x0,z+z0)>0)continue;const b=x*ux+z*uz,a=Math.abs(x*uz-z*ux),n=noise(x*.13+i*9,z*.13)*1.6;const s=smooth(9.5,15,b+a*.35+n),h=(6.6+n)*(1-smooth(5,19,a+n))*(1-smooth(24,40,b));if(h>H[q])H[q]=lerp(H[q],h,s)}}
  return {rw,bridges,pois,flat,r,roadD,stampDisc}}
