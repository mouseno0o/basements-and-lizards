// Earthworks: roads that climb gently, banks nobody can fall off, and water that runs downhill.
import {THREE,smooth,clamp,lerp,noise,rng} from './util.js';
import {inTown} from './land.js';
import {PLACES as P} from './places.js';
const hyp=(a,b)=>Math.sqrt(a*a+b*b),TAU=Math.PI*2,VIL=Object.keys(P).filter(k=>P[k].kind=='village');

// ---- how high each road runs ------------------------------------------------------------------------------------
// Every road keeps close to the land but never steeper than g; roads that meet, meet at the same height.
export function profiles(T,roads,{g=.17,wet,river,padAt}){
  const R=roads.map(rd=>{const c=rd.c,n=c.length,ds=c.map((p,i)=>i?hyp(p[0]-c[i-1][0],p[1]-c[i-1][1]):0);let y=c.map(([x,z])=>T.height(x,z));const w=y.map((h,i)=>wet(...c[i],h)),pin=new Uint8Array(n),fill=new Uint8Array(n);
    for(let i=0;i<n;i++)if(w[i]){let e=i,rv=0;while(e<n&&w[e]){rv|=river(...c[e]);e++}if(rv){const a=Math.max(0,i-2),b=Math.min(n-1,e+1);for(let k=a;k<=b;k++){y[k]=2.1;pin[k]=k==a||k==b?1:2}(rd.over??=[]).push([a,b])}else for(let k=Math.max(0,i-2);k<Math.min(n,e+2);k++){y[k]=Math.max(y[k],1.9);fill[k]=1}i=e}
    y=y.map((h,i)=>pin[i]?h:Math.max(h,1.6));const s14=y.slice();const it=(a,k)=>{for(let q=0;q<k;q++){let p=a[0];for(let i=0;i<n;i++){const v=a[i],m=pin[i]?v:(p+v*2+a[Math.min(n-1,i+1)])/4;p=v;a[i]=m}}return a};it(s14,14);
    for(let i=0;i<n;i++)if(!pin[i]){const [x,z]=c[i];if(inTown(x,z,0)||VIL.some(k=>hyp(x-P[k].x,z-P[k].z)<P[k].r*.8)){y[i]=s14[i];pin[i]=1}else{const h=padAt(x,z);if(h!=null){y[i]=h;pin[i]=1}}}
    it(y,46);return {rd,c,n,ds,y,pin,fill}});
  const J=[];for(let a=0;a<R.length;a++)for(let b=a+1;b<R.length;b++)for(let i=0;i<R[a].n;i++)for(let j=0;j<R[b].n;j++){const p=R[a].c[i],q=R[b].c[j];if(Math.abs(p[0]-q[0])<4&&Math.abs(p[1]-q[1])<4&&hyp(p[0]-q[0],p[1]-q[1])<4)J.push([R[a],i,R[b],j])}
  for(let k=0;k<900;k++){for(const [A,i,B,j] of J){const p=A.pin[i],q=B.pin[j];if(p&&q)continue;const m=p?A.y[i]:q?B.y[j]:(A.y[i]+B.y[j])/2;if(!p)A.y[i]=m;if(!q)B.y[j]=m}
    for(const {n,ds,y,pin} of R){for(let i=1;i<n;i++){const d=y[i]-y[i-1],m=g*ds[i],o=Math.abs(d)-m;if(o>0){const s=Math.sign(d)*o,a=pin[i-1],b=pin[i];if(a&&b)continue;if(a)y[i]-=s;else if(b)y[i-1]+=s;else{y[i]-=s/2;y[i-1]+=s/2}}}
      if(k%6==0)for(let i=1;i<n-1;i++)if(!pin[i])y[i]=(y[i-1]+y[i]*2+y[i+1])/4}}
  for(const q of R){q.rd.y=q.y;q.rd.fill=q.fill;q.rd.pin=q.pin}}

// ---- shape the land around them ---------------------------------------------------------------------------------
// lines: [{p:[[x,z,y|null,fill?]..], w}]. Finds the closest road for every patch of ground and leans the ground towards it.
export function grade(T,lines,{dev,far=150,keep,edge=5,raise=1}){const n=T.res,W=T.size,H=T.H,c=T.cell,X=i=>(i/(n-1)-.5)*W,I=x=>(x/W+.5)*(n-1);
  const F=[];lines.forEach((l,k)=>l.p.forEach((q,i)=>{if(q[2]!=null)F.push([q[0],q[1],q[2],k,i,q[3]||0])}));const N=new Int32Array(n*n).fill(-1),D=new Float32Array(n*n).fill(1e9);
  const tryC=(q,x,z,f)=>{const d=(F[f][0]-x)**2+(F[f][1]-z)**2;if(d<D[q]){D[q]=d;N[q]=f}};F.forEach((f,k)=>{const i=Math.round(I(f[0])),j=Math.round(I(f[1]));for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const u=i+a,v=j+b;if(u>=0&&v>=0&&u<n&&v<n)tryC(v*n+u,X(u),X(v),k)}});
  const f2=far*far,step=(q,x,z,o)=>{const f=N[q+o];if(f>=0&&D[q+o]<f2)tryC(q,x,z,f)};
  for(let j=1;j<n-1;j++){const z=X(j);for(let i=1;i<n-1;i++){const q=j*n+i,x=X(i);step(q,x,z,-1);step(q,x,z,-n);step(q,x,z,-n-1);step(q,x,z,-n+1)}for(let i=n-2;i>0;i--)step(j*n+i,X(i),z,1)}
  for(let j=n-2;j>0;j--){const z=X(j);for(let i=n-2;i>0;i--){const q=j*n+i,x=X(i);step(q,x,z,1);step(q,x,z,n);step(q,x,z,n+1);step(q,x,z,n-1)}for(let i=1;i<n-1;i++)step(j*n+i,X(i),z,-1)}
  const G=H.slice(),out=new Float32Array(n*n).fill(1e9);
  for(let j=0;j<n;j++){const z=X(j);for(let i=0;i<n;i++){const q=j*n+i;if(N[q]<0||D[q]>=f2)continue;const x=X(i),f=F[N[q]],l=lines[f[3]],p=l.p;let bd=Math.sqrt(D[q]),y=f[2],on=1;
      for(const o of [-1,1]){const a=p[f[4]],b=p[f[4]+o];if(!b||b[2]==null)continue;const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz;if(L<1e-6)continue;const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/L),d=hyp(x-a[0]-dx*t,z-a[1]-dz*t);if(d<=bd){bd=d;y=lerp(a[2],b[2],t)}}
      if(!on)continue;const h=H[q],w=l.w,t=bd-w;let v;if(t<=0)v=y;else{const e=dev(t);v=clamp(h,y-e,y+e);if(t<edge)v=lerp(y,v,smooth(0,edge,t))}
      if(v>h&&h<.75&&!f[5]&&(!raise||t>-1.2))v=h;const k=keep?keep(x,z):1;if(k<1){const m=1-smooth(w*.7,w+7,bd);v=lerp(lerp(h,y,m),v,k)}G[q]=v;out[q]=bd}}
  H.set(G);return out}
// a level spot whose edges ease into the hill
export function pad(T,p,r,h,{fall=10,k=.55,skip}={}){const n=T.res,W=T.size,H=T.H,X=i=>(i/(n-1)-.5)*W,R=r+90,ci=(p.x/W+.5)*(n-1),cj=(p.z/W+.5)*(n-1),K=R/T.cell;for(let j=Math.max(0,Math.ceil(cj-K));j<=Math.min(n-1,cj+K);j++)for(let i=Math.max(0,Math.ceil(ci-K));i<=Math.min(n-1,ci+K);i++){const x=X(i),z=X(j),d=hyp(x-p.x,z-p.z);if(d>R)continue;const q=j*n+i;if(skip?.(q))continue;const o=H[q];if(o<.6&&d>r+2)continue;const y=h+noise(x*.04,z*.04)*.18,t=d-r;let v;if(t<=0)v=y;else{const e=k*t+.004*t*t;v=clamp(o,y-e,y+e);v=lerp(y,v,smooth(0,fall,t))}H[q]=v}}
export const mean=(T,p,r)=>{let s=0,n=0;for(let a=0;a<16;a++)for(const q of [.2,.6,1]){s+=T.height(p.x+Math.cos(a/16*TAU)*r*q,p.z+Math.sin(a/16*TAU)*r*q);n++}return s/n};
// a river at sea level, in a valley instead of a trench
export function river(T,all){const lines=all.map(pts=>({w:0,p:pts.map(([x,z])=>[x,z,0])})),n=T.res,H=T.H,G=H.slice();const D=grade(T,lines,{dev:()=>1e9,far:150,raise:1,edge:0});H.set(G);for(let q=0;q<n*n;q++){const d=D[q];if(d>150)continue;const x=((q%n)/(n-1)-.5)*T.size,z=((q/n|0)/(n-1)-.5)*T.size,w=8.5+noise(x*.02,z*.02)*2.5;const t=d-w,v=t<0?-2.6*(1-(d/w)**2)-.1:.1+.2*Math.min(t,8)+.34*Math.max(0,t-8)+.006*Math.max(0,t-8)**2;if(v<H[q])H[q]=v}return D}

// loose earth: anything steeper than lim slides until it is not
export function talus(T,{lim,n:N,on,more=[]}){const n=T.res,H=T.H,c=T.cell,W=T.size,L=[],F=new Uint8Array(n*n);for(let q=n;q<n*n-n;q++)if(on(q))F[q]=1;for(const [x,z,r0,r1] of more){const ci=(x/W+.5)*(n-1),cj=(z/W+.5)*(n-1),k=r1/c;for(let j=Math.max(1,Math.ceil(cj-k));j<=Math.min(n-2,cj+k);j++)for(let i=Math.max(1,Math.ceil(ci-k));i<=Math.min(n-2,ci+k);i++){const d=hyp(i-ci,j-cj)*c;if(d<r1&&d>r0&&H[j*n+i]>.3)F[j*n+i]=1}}for(let q=0;q<n*n;q++)if(F[q])L.push(q);const m=lim*c;
  for(let k=0;k<N;k++){for(let u=0;u<L.length;u++){const q=k&1?L[L.length-1-u]:L[u];for(const o of [1,n,-1,-n]){const d=H[q]-H[q+o],e=Math.abs(d)-m;if(e<=0)continue;const s=d>0?e:-e;if(F[q+o]){H[q]-=s*.5;H[q+o]+=s*.5}else H[q]-=s}}}}

// ---- creeks and ponds up in the hills ------------------------------------------------------------------------------
class Heap{constructor(){this.k=[];this.v=[]}push(k,v){const K=this.k,V=this.v;let i=K.length;K.push(k);V.push(v);while(i){const p=(i-1)>>1;if(K[p]<=k)break;K[i]=K[p];V[i]=V[p];i=p}K[i]=k;V[i]=v}pop(){const K=this.k,V=this.v,r=V[0],k=K.pop(),v=V.pop(),n=K.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=k)break;K[i]=K[c];V[i]=V[c];i=c}K[i]=k;V[i]=v}return r}get n(){return this.k.length}}
export function waters(T,{rw,avoid,roads,want=24,ponds=30,seed=4417}){
  const n=T.res,W=T.size,H=T.H,st=3,m=Math.floor((n-1)/st)+1,X=i=>(i*st/(n-1)-.5)*W,r=rng(seed),h=new Float32Array(m*m),fl=new Float32Array(m*m).fill(1e9),up=new Int32Array(m*m).fill(-2);
  const roadNear=(i,j,k=2)=>{for(let b=-k;b<=k;b++)for(let a=-k;a<=k;a++){const u=i*st+a,v=j*st+b;if(u>=0&&v>=0&&u<n&&v<n&&rw[v*n+u]>.05)return true}return false};
  const hp=new Heap();for(let j=0;j<m;j++)for(let i=0;i<m;i++){const q=j*m+i,y=H[j*st*n+i*st];h[q]=y+(y>0?avoid(X(i),X(j))+(roadNear(i,j)?4:0)+noise(X(i)*.02,X(j)*.02)*2:0);if(y<-.15||!i||!j||i==m-1||j==m-1){fl[q]=y;up[q]=-1;hp.push(y,q)}}
  while(hp.n){const q=hp.pop(),i=q%m,j=q/m|0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){if(!a&&!b)continue;const u=i+a,v=j+b;if(u<0||v<0||u>=m||v>=m)continue;const p=v*m+u;if(up[p]!=-2)continue;fl[p]=Math.max(h[p],fl[q]+.002);up[p]=q;hp.push(fl[p]+(a&&b?.012:0),p)}}
  const at=(x,z)=>T.height(x,z),owned=new Map(),creeks=[],C=[];
  for(let k=0;k<1500;k++){const i=r.int(8,m-9),j=r.int(8,m-9);let q=j*m+i;if(H[j*st*n+i*st]<9||avoid(X(i),X(j))||roadNear(i,j,6))continue;const p=[];let bad=0,mn=1e9,dig=0;while(q>=0&&p.length<200){const x=X(q%m),z=X(q/m|0);p.push([x,z,q]);const y=at(x,z);if(y<-.15)break;if(avoid(x,z)>20)bad=1;if(!roadNear(q%m,q/m|0)){dig=Math.max(dig,y-mn);mn=Math.min(mn,y)}q=up[q]}const L=p.length*W/m;if(bad||dig>2.6||L<150||p.length>=200)continue;C.push({p,L,s:Math.min(L,620)/620+(H[j*st*n+i*st]>22?.25:0)-dig*.12+r()*.35})}
  C.sort((a,b)=>b.s-a.s);
  for(const c of C){if(creeks.length>=want)break;const p=c.p;if(creeks.some(o=>hyp(o.p[0][0]-p[0][0],o.p[0][1]-p[0][1])<230))continue;let e=p.findIndex(q=>owned.has(q[2])),join=null;if(e>=0){if(e<16)continue;join=owned.get(p[e][2])}else e=p.length;
    // too close alongside another one
    if(p.slice(0,Math.max(0,e-8)).filter((q,i)=>i%4==0&&creeks.some(o=>o.p.some(w=>hyp(w[0]-q[0],w[1]-q[1])<60))).length>2)continue;
    let s=p.slice(0,e+1).map(q=>[q[0],q[1]]);if(join)s[s.length-1]=[join[0],join[1]];for(let k=0;k<3;k++)s=s.map((q,i)=>i&&i<s.length-1?[(s[i-1][0]+q[0]*2+s[i+1][0])/4,(s[i-1][1]+q[1]*2+s[i+1][1])/4]:q);
    const f=new THREE.CatmullRomCurve3(s.map(q=>new THREE.Vector3(q[0],0,q[1])),false,'centripetal');s=f.getSpacedPoints(Math.round(f.getLength()/2.2)).map(q=>[q.x+Math.sin(q.z*.07+q.x*.05)*1.6,q.z+Math.cos(q.x*.08)*1.4]);
    const K={p:s,join};creeks.push(K);p.slice(0,e).forEach((q,i)=>{const w=s[Math.min(s.length-1,Math.round(i/Math.max(1,e)*(s.length-1)))];owned.set(q[2],w)})}
  // levels: always falling, always a little below the grass, and well below a road
  const near=[];for(const K of creeks){let y=1e9;const s=K.p,L=s.length;s.forEach((q,i)=>{const g=at(q[0],q[1]);let d=.42;for(const [a,b] of [[0,0],[3,0],[-3,0],[0,3],[0,-3]])if(rw[T.idx(clamp(q[0]+a,-W/2+3,W/2-3),clamp(q[1]+b,-W/2+3,W/2-3))]>.3)d=1.5;y=Math.min(y-.006,Math.max(g,-.2)-d);q[2]=Math.max(y,.0);q[3]=lerp(.7,1.75,smooth(0,.55,i/L))});if(K.join){const e=K.join[2]??0;for(let i=L-1;i>=0&&s[i][2]<e;i--)s[i][2]=e;s[L-1][2]=e}/* ease the steps: long pools and short falls */const o=s.map(q=>q[2]);for(let k=0;k<4;k++)for(let i=1;i<L-1;i++)o[i]=Math.min(o[i],(o[i-1]+o[i]*2+o[i+1])/4);for(let i=1;i<L;i++)o[i]=Math.min(o[i],o[i-1]);s.forEach((q,i)=>q[2]=o[i])}
  // ponds: some hang on the creeks like beads, some lie on their own
  const pool=[],okP=(x,z,R)=>Math.abs(x)<W/2-60&&Math.abs(z)<W/2-60&&!avoid(x,z,R+4)&&pool.every(o=>hyp(o.x-x,o.z-z)>o.r+R+40)&&(()=>{for(let a=0;a<12;a++)for(const e of [.5,1,1.5]){const u=x+Math.cos(a/12*TAU)*(R*e+4),v=z+Math.sin(a/12*TAU)*(R*e+4);if(rw[T.idx(u,v)]>.02)return false}return true})();
  for(const K of creeks){const s=K.p;let last=-99,cnt=0;for(let i=22;i<s.length-26&&cnt<3;i+=3){if(i-last<70)continue;const R=9+r()*8,k=Math.round(R/2.2),[x,z,y]=s[i];if(y<1.2||s[Math.max(0,i-k)][2]-s[Math.min(s.length-1,i+k)][2]>1.6||T.slope(x,z)>.3)continue;let lo=1e9;for(let a=0;a<12;a++)lo=Math.min(lo,at(x+Math.cos(a/12*TAU)*R*1.2,z+Math.sin(a/12*TAU)*R*1.2));if(y-lo>1.5||!okP(x,z,R))continue;const o={x,z,r:R,y:s[Math.min(s.length-1,i+k)][2]+.02,s:r()*9,on:K};for(let q=Math.max(0,i-k-2);q<=Math.min(s.length-1,i+k+2);q++)if(hyp(s[q][0]-x,s[q][1]-z)<R+1){s[q][2]=o.y-.02;s[q][4]=1}for(let q=i-k-3;q>=0&&s[q][2]<o.y;q--)s[q][2]=o.y;pool.push(o);last=i;cnt++}}
  const nOn=pool.length;for(let k=0;k<6000&&pool.length<nOn+ponds;k++){const x=r.range(-W/2+140,W/2-140),z=r.range(-W/2+140,W/2-140),R=7+r()*r()*17,y0=at(x,z);if(y0<2.4||y0>120||T.slope(x,z)>.16||!okP(x,z,R))continue;let lo=1e9,hi=-1e9;for(let a=0;a<14;a++){const v=at(x+Math.cos(a/14*TAU)*R*1.25,z+Math.sin(a/14*TAU)*R*1.25);lo=Math.min(lo,v);hi=Math.max(hi,v)}if(hi-lo>2.4||lo<1.6||creeks.some(K=>K.p.some((q,i)=>i%5==0&&hyp(q[0]-x,q[1]-z)<R+26)))continue;pool.push({x,z,r:R,y:lo-.3,s:r()*9})}
  const X1=i=>(i/(n-1)-.5)*W,cells=(x,z,R,f)=>{const ci=(x/W+.5)*(n-1),cj=(z/W+.5)*(n-1),k=R/T.cell;for(let j=Math.max(0,Math.ceil(cj-k));j<=Math.min(n-1,cj+k);j++)for(let i=Math.max(0,Math.ceil(ci-k));i<=Math.min(n-1,ci+k);i++){const px=X1(i),pz=X1(j),d=hyp(px-x,pz-z);if(d<R)f(j*n+i,px,pz,d)}};
  const rim=(o,x,z)=>{const a=Math.atan2(z-o.z,x-o.x);return o.r*(1+.16*Math.sin(a*2+o.s)+.09*Math.sin(a*3+o.s*2.3)+.05*Math.sin(a*5-o.s))};
  for(const o of pool)cells(o.x,o.z,o.r*1.4+26,(q,x,z,d)=>{const R=rim(o,x,z),t=d-R;if(t<0){H[q]=Math.min(H[q],o.y-.25-Math.min(2.1,o.r*.17)*(1-(d/R)**2))}else{let v=Math.min(H[q],o.y+.22+t*.42+t*t*.012);if(t<4.5)v=Math.max(v,o.y+.22);else if(t<14)v=Math.max(v,o.y+.22-(t-4.5)*.45);if(rw[q]>.1)v=H[q];H[q]=v}});
  // the beds: two passes, so that bends never leave a tooth of ground standing in the water
  for(const K of creeks){const m2=new Map();K.p.forEach(([x,z,y,w])=>{cells(x,z,w+15,(q,px,pz,d)=>{const t=d-w-.9;const v=t<0?y-.55*(1-(d/(w+.9))**2)-.12:y+.1+t*.5+t*t*.016,o=m2.get(q);if(o==null||v<o)m2.set(q,v)})});for(const [q,v] of m2)if(v<H[q])H[q]=v}
  // and where one hangs on a slope, a lip of earth holds it in
  {const m3=new Map();for(const K of creeks)K.p.forEach((c,i)=>{if(c[4]||c[2]<.3)return;cells(c[0],c[1],c[3]+7,(q,px,pz,d)=>{const e=d-c[3],o=m3.get(q);if(!o||e<o[0])m3.set(q,[e,c[2]])})});for(const [q,[e,y]] of m3){if(e<.95||rw[q]>.3||H[q]>=y+.14)continue;const x=X1(q%n),z=X1(q/n|0);if(pool.some(o=>Math.abs(o.x-x)<30&&Math.abs(o.z-z)<30&&hyp(o.x-x,o.z-z)<rim(o,x,z)+1))continue;H[q]=Math.max(H[q],e<4.6?y+.16:y+.16-(e-4.6)*.6)}}
  // little bridges where a road goes over
  const bridges=[];roads.forEach((rd,ri)=>{const c=rd.c;for(let i=2;i<c.length-2;i++){let b=null;const cx=c[i][0],cz=c[i][1];for(const K of creeks)for(let k=0;k<K.p.length;k++){const q=K.p[k];if(Math.abs(q[0]-cx)>2.2||Math.abs(q[1]-cz)>2.2)continue;const d=hyp(q[0]-cx,q[1]-cz);if(d<2.2&&(!b||d<b[0]))b=[d,q,K]}if(!b)continue;const y=rd.y?.[i]??at(...c[i]);let a=i,e=i;while(a>0&&at(...c[a])<(rd.y?.[a]??1e9)-.16&&i-a<7)a--;while(e<c.length-1&&at(...c[e])<(rd.y?.[e]??1e9)-.16&&e-i<7)e++;if(e-a>=2)bridges.push([c[a],c[e],ri,1]);i=e+2}});
  // where is the water, and how high
  const G=new Map(),key=(x,z)=>Math.floor(x/16)*4096+Math.floor(z/16),put=(x0,z0,R,o)=>{for(let i=Math.floor((x0-R)/16);i<=Math.floor((x0+R)/16);i++)for(let j=Math.floor((z0-R)/16);j<=Math.floor((z0+R)/16);j++){const k=i*4096+j;let l=G.get(k);if(!l)G.set(k,l=[]);l.push(o)}};
  for(const o of pool)put(o.x,o.z,o.r*1.35,o);for(const K of creeks)for(const q of K.p)if(!q[4])put(q[0],q[1],q[3]+2,q);
  const level=(x,z)=>{const l=G.get(key(x,z));if(!l)return 0;let v=0;for(const o of l)if(o.r){if(hyp(x-o.x,z-o.z)<rim(o,x,z)+1.2)v=Math.max(v,o.y)}else if(hyp(x-o[0],z-o[1])<o[3]+1.3)v=Math.max(v,o[2]);return v};
  return {creeks,pool,bridges,level,rim,mesh(){const p=[],ix=[];for(const K of creeks){const s=K.p,L=s.length;let o=p.length/3,prev=false;for(let i=0;i<L;i++){const a=s[Math.max(0,i-1)],b=s[Math.min(L-1,i+1)],l=hyp(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l,q=s[i];const hide=q[4]&&s[i-2]?.[4]&&s[i+2]?.[4]||q[2]<=.02;if(hide){prev=false;continue}const w=q[3]+1.75;for(const e of [-1,0,1])p.push(q[0]+nx*e*w,q[2],q[1]+nz*e*w);const c=p.length/3-3;if(prev)for(let k=0;k<2;k++){const u=c+k;ix.push(u-3,u,u-2,u-2,u,u+1)}prev=true}}
    for(const o of pool){const c=p.length/3;p.push(o.x,o.y,o.z);for(let i=0;i<=28;i++){const a=i/28*TAU,x=Math.cos(a),z=Math.sin(a),R=rim(o,o.x+x,o.z+z)+1;p.push(o.x+x*R,o.y,o.z+z*R);if(i)ix.push(c,c+i+1,c+i)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);return g}}}
