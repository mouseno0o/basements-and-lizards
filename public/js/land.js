// The lie of the land under every town and village, and the streets that follow it.
// Nothing is flattened: a town is a piece of hillside, riverbank or crater, and the houses put up with it.
import {THREE,V3,smooth,clamp,lerp,noise} from './util.js';
import {PLACES as P,ROADS} from './places.js';
const hyp=(a,b)=>Math.sqrt(a*a+b*b),PI=Math.PI,TAU=PI*2;
const bump=(x,z,cx,cz,sx,sz=sx)=>Math.exp(-((x-cx)**2/(2*sx*sx)+(z-cz)**2/(2*sz*sz)));
const level=(h,x,z,cx,cz,r,f,y)=>lerp(y,h,smooth(r,r+f,hyp(x-cx,z-cz)));
export const spline=(p,step=2,closed=false)=>{const c=new THREE.CatmullRomCurve3(p.map(q=>V3(q[0],0,q[1])),closed,'centripetal'),L=c.getLength(),n=Math.max(2,Math.round(L/step));return c.getSpacedPoints(n).slice(0,closed?n:n+1).map(q=>[q.x,q.z])};
const near=(l,x,z)=>{let b=0,bd=1e9;for(let i=0;i<l.length;i++){const d=(l[i][0]-x)**2+(l[i][1]-z)**2;if(d<bd){bd=d;b=i}}return [b,Math.sqrt(bd)]};
// Waywater’s river, in metres from the middle of town. It comes in from the north and leaves for the sea.
export const WAY_RIVER=[[-20,-130],[6,-98],[34,-66],[47,-34],[44,0],[42,34],[48,66],[38,104],[14,150],[-4,200],[-8,262]];
const WR=spline(WAY_RIVER,3);const across=(x,z)=>{const [i,d]=near(WR,x,z),a=WR[Math.max(0,i-1)],b=WR[Math.min(WR.length-1,i+1)];const s=(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);return s>0?-d:d};// west is negative
const basin=(x,z)=>{const t=clamp((x-0)/44);const lx=lerp(0,44,t),lz=lerp(66,68,t);return Math.min(hyp(x+3,z-66)-12.5,hyp(x-lx,z-lz)-4.6)};
const ang=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export const GATES=[.245,1.52,-2.1];
export const GULL=z=>7*Math.sin(z*.036);
export const CHAN=[[[-150,-26],[-90,-20],[-34,-35],[18,-31],[60,-52],[100,-62],[150,-58]],[[-34,-35],[-44,8],[-26,46],[8,92],[14,150]],[[18,-31],[39,12],[24,56],[8,92]]].map(l=>spline(l,3));
export const LAND={
 // A hill with a flat step half way up it, where four roads were too tired to go on.
 vail:{min:15,fall:64,h(x,z){let h=14.5*bump(x,z,-22,-54,27,21)+7*bump(x,z,64,-36,18,20)+3*bump(x,z,-74,34,16)-7.5*smooth(12,92,z*.86+x*.32)-3*smooth(20,90,-x*.9+z*.3)+noise(x*.028+3,z*.028)*2+noise(x*.075,z*.075)*.7;h=level(h,x,z,0,0,21,17,-z*.022+x*.008);return level(h,x,z,-22,-54,10,12,14.4)}},
 // A river mouth: a bluff on one bank, a marsh on the other.
 waywater:{y:3.6,min:3,fall:44,h(x,z){const d=across(x,z);let h=d<0?.2+11.6*bump(x,z,-56,-44,20,19)+4*bump(x,z,-70,40,20,24)-1.4*smooth(10,70,z)+noise(x*.03,z*.03)*1.5+noise(x*.08,z*.08)*.5:-1.6+smooth(24,60,d)*2.6+noise(x*.04,z*.04)*1.5+noise(x*.11,z*.11)*.6;h=level(h,x,z,-56,-46,9,12,11.8);if(d<0)h=level(h,x,z,-2,0,22,14,.1-x*.004);const b=basin(x,z);h=Math.min(h,b<0?-5.6:lerp(-5.6,h,smooth(0,3.2,b)));const q=Math.abs(d),bed=-3.7-3.1*(1-Math.min(1,q/11)**2);return q<11?Math.min(h,bed):Math.min(h,lerp(-3.7,h,smooth(11,d<0?14:21,q)))}},
 // The hole a star made. It came in low from the south-west, so the far wall is the tall one.
 mysteria:{min:12,dy:-7,fall:58,h(x,z){const r=hyp(x,z)+noise(x*.03,z*.03)*5,a=Math.atan2(z,x);const H=9.5+7.5*Math.cos(ang(a,-.72))+noise(Math.cos(a)*2,Math.sin(a)*2)*1.6;let h=H*Math.pow(clamp((r-25)/51),1.15)-Math.max(0,r-82)*.12;let g=0;for(const q of GATES)g=Math.max(g,Math.exp(-((ang(a,q)*r/11)**2)));h=lerp(h,7*clamp((r-22)/62),g)+noise(x*.05+9,z*.05)*1.3*smooth(24,40,r)-1.3*bump(x,z,0,0,3.4);h=level(h,x,z,46,-43,7,8,11.6);return h}},
 // The last slope before the forest; the cottages stand on what the roots left over.
 edge:{min:6,fall:46,h(x,z){let h=-z*.15+3.4*bump(x,z,-22,-12,9)+2.8*bump(x,z,21,8,9)+2*bump(x,z,4,-30,10)+2.2*bump(x,z,-14,22,8)+noise(x*.05,z*.05)*2.2+noise(x*.13,z*.13)*.7;return level(h,x,z,0,2,7,9,0)}},
 // Five knolls and a brook that visits every spring.
 hearth:{min:9,fall:46,knolls:[...Array(7).keys()].map(i=>{const a=i/7*TAU+.3;return [Math.cos(a)*23,Math.sin(a)*23,[2.6,1.4,3.6,2,3,1.2,2.3][i]]}),h(x,z){let h=noise(x*.03+1,z*.03)*2.2+noise(x*.09,z*.09)*.6-x*.03;for(const [a,b,q] of LAND.hearth.knolls)h=Math.max(h,lerp(h,q,smooth(12,5,hyp(x-a,z-b))));return level(h,x,z,0,0,8,8,.2)}},
 // What the wave left: humps, holes and standing water.
 mist:{y:1.5,min:1.5,fall:22,h(x,z){let h=noise(x*.055+4,z*.055)*2.9+noise(x*.14,z*.14)*.9-.35+2.6*bump(x,z,14,-12,9);h=level(h,x,z,1,3,8,7,.55);return Math.max(h,-3.4)}},
 // A ridge that walked out to sea and stopped. One street along the top; everything else hangs off the sides.
 gull:{y:27,fall:46,h(x,z){const u=Math.abs(x-GULL(z)),a=lerp(27,15,smooth(10,-62,z));let h=smooth(24,-66,z)*7-smooth(34,110,z)*9+noise(x*.03,z*.03)*1.4;h-=.4*Math.max(0,u-a)+.004*Math.max(0,u-a)**2+noise(x*.07,z*.07)*smooth(0,20,u-a)*1.2;h=level(h,x,z,0,0,21,12,-z*.012);const e=Math.max(u-lerp(66,40,smooth(0,-66,z)),smooth(60,20,z)>0?-z-79:-9,-99);if(z<70)h=lerp(h,-35,smooth(0,9,e)*smooth(70,40,z));return h}},
 // Low islands in slow water, and two old mounds that somebody else piled up first.
 reed:{y:1.5,min:1.5,fall:50,h(x,z){let h=noise(x*.04+2,z*.04)*2.2-.6+noise(x*.12,z*.12)*.5+10.5*bump(x,z,64,18,13,14)+6.5*bump(x,z,-66,28,13,15)+3.6*bump(x,z,-8,-64,16,11);h=level(h,x,z,0,0,21,8,.35);h=level(h,x,z,64,18,8,8,10);let d=99;for(const l of CHAN)d=Math.min(d,near(l,x,z)[1]);return lerp(-4.1,h,smooth(3.6,9.5,d+noise(x*.09,z*.09)*1.6))}},
 // The wind put the desert here; the rock kept it off. Three shelves of rock, a pool at the bottom.
 sun:{min:11,dy:-3,fall:52,h(x,z){const t=x*.55-z*.835+noise(x*.03+6,z*.03)*7-2;let h=5.2*smooth(25,31,t)+5*smooth(46,52,t)+4.6*smooth(66,72,t)+Math.max(0,t-74)*.5+noise(x*.05,z*.05)*.9+5*bump(x,z,-52,58,24,11)+4*bump(x,z,-74,8,9,26);h-=2.2*bump(x,z,-24,38,17);return level(h,x,z,0,0,21,6,0)}},
 // They cut the stone, and moved into the hole.
 step:{min:18,dy:-11,fall:56,h(x,z){const d=Math.pow(x**4+z**4,.25)+noise(x*.05,z*.05)*2-1,r=hyp(x,z),a=Math.atan2(z,x);let h=5*smooth(27,30,d)+5*smooth(47,50,d)+4.4*smooth(67,70,d)+noise(x*.06,z*.06)*.5+(d>70?(d-70)*.05:0);let g=0;for(const q of [1.01,-1.25])g=Math.max(g,Math.exp(-((ang(a,q)*r/8)**2)));return lerp(h,14.4*clamp((r-22)/58),g*smooth(20,30,r))}},
 cider:{min:12,fall:50,h(x,z){let h=4*bump(x,z,-26,-16,13)+3.2*bump(x,z,24,-20,11)+2.4*bump(x,z,20,24,12)-2*bump(x,z,-18,24,12)+noise(x*.04,z*.04)*1.8-z*.035;return level(h,x,z,0,0,8,8,.2)}},
 frost:{min:14,fall:46,h(x,z){let h=z*.13-x*.05+3*bump(x,z,-20,-22,9)+3.4*bump(x,z,22,-16,10)+2*bump(x,z,14,26,9)+noise(x*.05,z*.05)*2;return level(h,x,z,0,0,8,8,0)}}};
const cells=(T,x,z,R,f)=>{const n=T.res,W=T.size,ci=(x/W+.5)*(n-1),cj=(z/W+.5)*(n-1),k=R/T.cell;for(let j=Math.max(0,Math.ceil(cj-k));j<=Math.min(n-1,cj+k);j++)for(let i=Math.max(0,Math.ceil(ci-k));i<=Math.min(n-1,ci+k);i++){const px=(i/(n-1)-.5)*W,pz=(j/(n-1)-.5)*W,d=hyp(px-x,pz-z);if(d<R)f(j*n+i,px,pz,d)}};
export {cells};
export function landform(T,k){const c=P[k],Q=LAND[k],R=c.r,F=Q.fall;let s=0,n=0;for(let a=0;a<16;a++)for(const q of [.1,.5,1]){s+=T.height(c.x+Math.cos(a/16*TAU)*R*q,c.z+Math.sin(a/16*TAU)*R*q);n++}const Y=Q.y??Math.max(Q.min,s/n)+(Q.dy||0);cells(T,c.x,c.z,R+F,(q,x,z,d)=>{T.H[q]=lerp(T.H[q],Y+Q.h(x-c.x,z-c.z),1-smooth(R*.92,R+F,d))});return Y}
// is this point inside a town, where streets are laid by hand?
export const TOWNS=Object.keys(P).filter(k=>P[k].kind=='town');
export const inTown=(x,z,m=4)=>TOWNS.find(k=>hyp(x-P[k].x,z-P[k].z)<P[k].r+m);

// ---- boxes on the ground -------------------------------------------------------------------------------------
export const obb=(x,z,ry,hx,hz)=>({x,z,ry,c:Math.cos(ry),s:Math.sin(ry),hx,hz});
export const dist=(b,x,z)=>{const dx=x-b.x,dz=z-b.z,u=Math.abs(dx*b.c-dz*b.s)-b.hx,v=Math.abs(dx*b.s+dz*b.c)-b.hz;return u>0&&v>0?hyp(u,v):Math.max(u,v)};
export const pt=(b,lx,lz)=>[b.x+b.c*lx+b.s*lz,b.z-b.s*lx+b.c*lz];
export const hits=(a,b,m=0)=>{const dx=b.x-a.x,dz=b.z-a.z,k=Math.abs(a.c*b.c+a.s*b.s),l=Math.abs(a.c*b.s-a.s*b.c);return Math.abs(dx*a.c-dz*a.s)<a.hx+b.hx*k+b.hz*l+m&&Math.abs(dx*a.s+dz*a.c)<a.hz+b.hx*l+b.hz*k+m&&Math.abs(dx*b.c-dz*b.s)<b.hx+a.hx*k+a.hz*l+m&&Math.abs(dx*b.s+dz*b.c)<b.hz+a.hx*l+a.hz*k+m};
const corners=b=>[[1,1],[1,-1],[-1,-1],[-1,1],[0,1],[0,-1],[1,0],[-1,0]].map(([u,v])=>pt(b,u*b.hx,v*b.hz));

// ---- streets ---------------------------------------------------------------------------------------------------
// k: road cobble lane stair board ring. Every sample knows its height, direction and whether it is over water.
export class Streets{
  constructor(T,key,base){this.T=T;this.key=key;this.base=base;this.c=P[key];this.l=[];this.by={};this.brook=null}
  at(x,z){return this.T.height(x,z)}
  carve(p){const c=this.c,s=spline(p.map(q=>[q[0]+c.x,q[1]+c.z]),2);let y=1e9;const o=s.map(([x,z],i)=>{y=Math.min(y-.015,this.at(x,z)-.5);return [x,z,y]});this.brook=o;this.dig(6.5);return o}
  dig(R){const H=this.T.H;for(const [x,z,y] of this.brook)cells(this.T,x,z,R,(q,px,pz,d)=>{const t=d<2.3?y-.75+(d/2.3)**2*.6:lerp(y+.05,H[q],smooth(2.3,R,d));if(t<H[q])H[q]=t})}
  wet(x,z){return this.at(x,z)<.75||!!this.brook&&near(this.brook,x,z)[1]<3}
  add(d){const c=this.c,ring=!!d.ring;let p=d.world?d.p:ring?[...Array(Math.round(d.ring[2]*TAU/2)).keys()].map((_,i,a)=>{const t=i/a.length*TAU;return [c.x+d.ring[0]+Math.cos(t)*d.ring[2],c.z+d.ring[1]+Math.sin(t)*d.ring[2]]}):spline(d.p.map(q=>[q[0]+c.x,q[1]+c.z]),2);
    const n=p.length,g=i=>p[ring?(i+n)%n:clamp(i,0,n-1)];const st={...d,ring:d.ring,w:d.w??2.4,s:p.map(([x,z],i)=>{const a=g(i-1),b=g(i+1),L=hyp(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/L,tz=(b[1]-a[1])/L;return {x,z,tx,tz,nx:tz,nz:-tx,wet:d.k=='board'||this.wet(x,z)}})};
    const S=st.s,pin=S.map(q=>{let b=null,bd=1e9;for(const o of this.l)for(const e of o.s){const D=hyp(e.x-q.x,e.z-q.z);if(D<Math.min(o.w,2.6)+.9&&D<bd){bd=D;b=e.y}}return b});
    let y=S.map((q,i)=>pin[i]??(q.wet?null:Math.max(this.min||1.3,this.at(q.x,q.z))));if(d.y!=null)y=y.map((v,i)=>pin[i]??d.y+this.base);
    for(let i=0;i<n;i++)if(y[i]==null){let e=i;while(e<n&&y[e]==null)e++;const a=i?y[i-1]:null,b=e<n?y[e]:null;for(let k=i;k<e;k++)y[k]=a==null?b??2.4:b==null?a:lerp(a,b,(k-i+1)/(e-i+1));i=e}
    const it=d.k=='stair'?500:d.k=='board'?60:d.smooth??34,raw=y.slice();for(let k=0;k<it;k++)y=y.map((v,i)=>pin[i]!=null?v:ring?(y[(i+n-1)%n]+v*2+y[(i+1)%n])/4:i==0||i==n-1?v:(y[i-1]+v*2+y[i+1])/4);
    S.forEach((q,i)=>{q.y=y[i];if(pin[i]!=null)q.pin=1});
    // over water: from bank to bank in one go
    if(d.k!='board')for(let i=0;i<n;i++)if(S[i].wet){let e=i;while(e<n&&S[e].wet)e++;const a=Math.max(0,i-1),b=Math.min(n-1,e);(st.over??=[]).push([a,b]);const big=(b-a)*2>12,ya=S[a].y,yb=S[b].y,rise=big?Math.min(2.6,(b-a)*2*.085):.35;for(let k=a;k<=b;k++){const t=(k-a)/(b-a);S[k].y=lerp(ya,yb,t)+Math.sin(t*PI)*rise;if(k>a&&k<b)S[k].wet=true}i=e}
    this.l.push(st);this.by[d.id||d.n]=st;if(d.k!='board')this.stamp(st);return st}
  stamp(st){const H=this.T.H,F=st.k=='stair'?3:st.ring?5:4.6,m=new Map(),dy=st.k=='stair'?-.45:0;for(const q of st.s)if(!q.wet)cells(this.T,q.x,q.z,st.w+F,(i,x,z,d)=>{const k=1-smooth(st.w*.85,st.w+F,d),o=m.get(i);if(!o||k>o[0])m.set(i,[k,q.y+(q.pin?-.04:dy)])});for(const [i,[k,y]] of m)H[i]=lerp(H[i],y,k)}
  // the parts of the long roads that run through town
  through(names){const c=this.c;let k=0;for(const rd of ROADS){const s=rd.c.filter(([x,z])=>{const d=hyp(x-c.x,z-c.z);return d<c.r+3&&d>21});if(s.length<8||!rd.c.some(([x,z])=>hyp(x-c.x,z-c.z)<9))continue;if(hyp(s[0][0]-c.x,s[0][1]-c.z)>hyp(s.at(-1)[0]-c.x,s.at(-1)[1]-c.z))s.reverse();this.add({n:names[k]||'The Road',id:'r'+k,k:'road',w:3,world:1,p:spline(s,2),smooth:44});k++}}
}
export class Lots{
  constructor(S,o={}){this.S=S;this.l=[];this.keep=[];this.o=o}
  // may a building stand on side `side` of sample i? returns its place or null
  try(st,i,side,o){const S=this.S,p=st.s[i],c=S.c;if(!p||p.wet&&st.k!='board'||st.k=='stair'&&!o.tower&&o.w>6)return null;const nx=p.nx*side,nz=p.nz*side,ry=Math.atan2(-nx,-nz),fw=o.tower?.6:1.7,sit=(this.o.stilt?.(p.x+nx*7-c.x,p.z+nz*7-c.z)||st.k=='board')?1:0;let run=0,y=p.y,x,z,hn;for(let k=0;k<3;k++){const D=st.w+.3+run+fw+o.d/2;x=p.x+nx*D;z=p.z+nz*D;hn=S.at(x,z);y=p.y+(st.k=='board'?.02:clamp((hn-p.y)*.62,.1,o.tower?.8:2)+(sit&&p.y<4?.5:0));run=y-p.y<.32?0:(y-p.y)*1.3}
    const body=obb(x,z,ry,o.w/2+.4,o.d/2+.4),fl=run+fw,front=obb(p.x+nx*(st.w+.3+fl/2),p.z+nz*(st.w+.3+fl/2),ry,Math.max(1.5,o.w/2-.2),fl/2);let lo=1e9,hi=-1e9;for(const [a,b] of corners(body)){if(hyp(a-c.x,b-c.z)>c.r*.985)return null;const h=S.at(a,b);lo=Math.min(lo,h);hi=Math.max(hi,h)}
    if(hi-y>4.4||y-lo>(sit?7:6.2)||!sit&&lo<1)return null;for(const q of S.l)if(q.ring)for(const [a,b] of corners(body))if(hyp(a-c.x-q.ring[0],b-c.z-q.ring[1])<q.ring[2])return null;for(const l of this.l)if(hits(body,l.body,.5)||hits(front,l.body,.1)||hits(body,l.front,.1)||hits(front,l.front,-.2))return null;for(const k of this.keep)if(hits(body,k,.4)||hits(front,k,.1))return null;
    for(const q of S.l)for(let j=0;j<q.s.length;j++){const e=q.s[j];if(q==st&&Math.abs(j-i)<2)continue;if(Math.abs(e.x-x)>18||Math.abs(e.z-z)>18)continue;if(dist(body,e.x,e.z)<q.w+.3||q!=st&&dist(front,e.x,e.z)<q.w-.6)return null}
    if(S.brook&&!sit)for(const [a,b] of S.brook)if(Math.abs(a-x)<14&&Math.abs(b-z)<14&&(dist(body,a,b)<3||dist(front,a,b)<2.4))return null;
    return {x,z,ry,y,o,body,front,run,fw,hs:p.y,lo,hi,stilt:sit,st,i,side,dn:hn<p.y-.6,up:hn>p.y+.6}}
  take(l){this.l.push(l);return l}
  // as near as possible to where it was asked for
  put(o,id,t,side){const st=this.S.by[id];if(!st){console.warn('no street',id);return this.any(o)}const n=st.s.length,i0=st.ring?((Math.round(t/TAU*n)%n)+n)%n:Math.round(clamp(t)*(n-1)),sd=st.ring?[-1,1].filter(s=>{const q=st.s[i0],c=this.S.c;return (q.nx*s*(q.x-c.x-st.ring[0])+q.nz*s*(q.z-c.z-st.ring[1]))>0}):side?[side,-side]:[1,-1];for(const s of sd)for(let k=0;k<n;k++)for(const e of k?[-1,1]:[1]){let i=i0+k*e;if(st.ring)i=(i%n+n)%n;if(i<0||i>=n||st.ring&&k>n/2)continue;if(k>(s==sd[0]?14:n)&&!st.ring)continue;const l=this.try(st,i,s,o);if(l)return this.take(l)}return this.any(o)}
  any(o){for(const st of this.S.l)if(st.k!='stair')for(let i=2;i<st.s.length-1;i+=1)for(const s of [1,-1]){const l=this.try(st,i,s,o);if(l)return this.take(l)}return null}
  // cut each plot into the slope; what is missing below gets a foundation
  cut(){for(const l of this.l)level_(this.S.T,l)}
}
export function level_(T,l){const b=l.body,y=l.y-.18,R=hyp(b.hx,b.hz)+5;if(!l.stilt)cells(T,b.x,b.z,R,(q,x,z)=>{const d=dist(b,x,z),m=1-smooth(.4,4.2,d);if(m>0&&T.H[q]>y)T.H[q]=lerp(T.H[q],y,m)});else cells(T,b.x,b.z,R,(q,x,z)=>{const d=dist(b,x,z);if(d<2&&T.H[q]>y-.4)T.H[q]=y-.4});l.lo2=Math.min(...corners(b).map(([a,c])=>T.height(a,c)))}
