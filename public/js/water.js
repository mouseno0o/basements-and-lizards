// Water that goes somewhere: a swell on the sea and the lakes, rivers that carry their ripples and foam downstream,
// creeks that quicken where the ground drops, and the rock every one of them comes out of.
import {THREE,U,V3,baseUniforms,clamp,lerp,smooth,noise,rng} from './util.js';
import {HEIGHT_GLSL} from './terrain.js';
import {RIVERS} from './places.js';
import {Builder} from './assets.js';
const TAU=Math.PI*2,hyp=Math.hypot;
Object.assign(U,{uAmbL:{value:new THREE.Color('#567')},uSunL:{value:new THREE.Color('#fff')},uSunC:{value:new THREE.Color('#fff')}});

// ---- pictures the water is made from -----------------------------------------------------------------------------
const rgba=(d,n,wrap=1)=>{const t=new THREE.DataTexture(d,n,n,THREE.RGBAFormat);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;if(wrap)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true;return t};
let WV,SM=1,WH=null;
// a square of wind-blown water that joins up with itself: slope in r and g, height in b
function waveTex(){if(WV)return WV;const n=256,r=rng(911),h=new Float32Array(n*n),C=[];for(let i=0;i<n;i++)C.push(Math.cos(i/n*TAU));
  for(let k=0;k<54;k++){const m=2+Math.pow(r(),1.7)*24,a=(r()+r()+r()-1.5)*1.25,kx=Math.round(Math.cos(a)*m),ky=Math.round(Math.sin(a)*m),l=hyp(kx,ky);if(l<1.5)continue;const A=Math.pow(l,-1.12),ph=r()*n|0;for(let j=0;j<n;j++)for(let i=0;i<n;i++)h[j*n+i]+=A*C[((kx*i+ky*j+ph)%n+n)%n]}
  let lo=1e9,hi=-1e9;for(const v of h){lo=Math.min(lo,v);hi=Math.max(hi,v)}for(let i=0;i<n*n;i++)h[i]=Math.pow((h[i]-lo)/(hi-lo),1.45); // rounded troughs, narrower crests
  const d=new Uint8Array(n*n*4),g=new Float32Array(n*n*2);let s=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=j*n+i,x=(h[j*n+(i+1)%n]-h[j*n+(i+n-1)%n])*n/2,y=(h[(j+1)%n*n+i]-h[(j+n-1)%n*n+i])*n/2;g[q*2]=x;g[q*2+1]=y;s=Math.max(s,Math.abs(x),Math.abs(y))}
  SM=s;WH=h;for(let q=0;q<n*n;q++){d[q*4]=(g[q*2]/s*.5+.5)*255;d[q*4+1]=(g[q*2+1]/s*.5+.5)*255;d[q*4+2]=h[q]*255;d[q*4+3]=255}return WV=rgba(d,n)}
let FO;
// foam: r a net of bubbles, g fine froth, b smudges, a broad patches
function foamTex(){if(FO)return FO;const n=256,d=new Uint8Array(n*n*4);const web=(m,seed)=>{const r=rng(seed),P=Array.from({length:m*m},()=>[r(),r()]),o=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i/n*m,y=j/n*m,a=x|0,b=y|0;let f=9,g=9;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const p=P[(b+v+m)%m*m+(a+u+m)%m],e=hyp(a+u+p[0]-x,b+v+p[1]-y);if(e<f){g=f;f=e}else if(e<g)g=e}o[j*n+i]=g-f}return o};
  const val=(m,seed)=>{const r=rng(seed),P=Float32Array.from({length:m*m},()=>r());return (i,j)=>{const x=i/n*m,y=j/n*m,a=x|0,b=y|0;let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);const q=(s,t)=>P[(t%m)*m+s%m];return lerp(lerp(q(a,b),q(a+1,b),u),lerp(q(a,b+1),q(a+1,b+1),u),v)}};
  const A=web(9,3),B=web(21,4),D=web(44,5),n1=val(12,6),n2=val(28,7),n3=val(60,8),l1=val(4,9),l2=val(9,10);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=j*n+i,e=(k,w)=>1-smooth(0,w,k);d[q*4]=255*clamp(Math.max(e(A[q],.2),e(B[q],.24)*.8)*.8+e(D[q],.3)*.25);d[q*4+1]=255*clamp(e(D[q],.4)*.6+n3(i,j)*.4);d[q*4+2]=255*clamp(n1(i,j)*.5+n2(i,j)*.35+n3(i,j)*.15);d[q*4+3]=255*clamp(l1(i,j)*.62+l2(i,j)*.38)}
  // spread the values out evenly, so that a threshold of .3 leaves exactly .3 of the water white
  for(const c of [1,2,3]){const H=new Float64Array(257);for(let q=0;q<n*n;q++)H[d[q*4+c]+1]++;for(let i=1;i<257;i++)H[i]+=H[i-1];for(let q=0;q<n*n;q++){const v=d[q*4+c];d[q*4+c]=(H[v]+H[v+1])/2/(n*n)*255}}return FO=rgba(d,n)}
const catm=(P,n)=>new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(p[0],0,p[1])),false,'centripetal').getSpacedPoints(n);
const HEAD=[1,4,5,6,7]; // the rivers that rise out of a hillside; the others leave a lake or split off another
// which way the rivers run: r,g metres a second, b how much of a river it is here, a broken water
function flowTex(S){const n=1024,W=new Float32Array(n*n),X=new Float32Array(n*n),Y=new Float32Array(n*n),D=new Float32Array(n*n).fill(99),F=new Float32Array(n*n),c=S/n;
  RIVERS.forEach((rv,ri)=>{let L=0;for(let i=1;i<rv.length;i++)L+=hyp(rv[i][0]-rv[i-1][0],rv[i][1]-rv[i-1][1]);const p=catm(rv,Math.round(L/3));for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],l=hyp(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/l,tz=(b.z-a.z)/l,x=(p[i].x/S+.5)*n-.5,y=(p[i].z/S+.5)*n-.5,R=26/c;const hd=HEAD.includes(ri)?Math.exp(-i*3/10)*.85:0;
      for(let v=Math.max(0,Math.ceil(y-R));v<=Math.min(n-1,y+R);v++)for(let u=Math.max(0,Math.ceil(x-R));u<=Math.min(n-1,x+R);u++){const d=hyp(u-x,v-y)*c,w=Math.max(0,1-d/26)**3,q=v*n+u;W[q]+=w;X[q]+=tx*w;Y[q]+=tz*w;D[q]=Math.min(D[q],d);F[q]=Math.max(F[q],hd*(1-smooth(3,10,d)))}}});
  const o=new Uint8Array(n*n*4);for(let q=0;q<n*n;q++){let x=0,y=0,b=0;if(W[q]>1e-4){const l=hyp(X[q],Y[q])||1,v=1.25*(1-.6*smooth(2,10,D[q]))*(1-smooth(12,25,D[q]));b=1-smooth(11,24,D[q]);x=X[q]/l*v;y=Y[q]/l*v}o[q*4]=(x/4+.5)*255+.5;o[q*4+1]=(y/4+.5)*255+.5;o[q*4+2]=b*255;o[q*4+3]=F[q]*255}
  const t=rgba(o,n,0);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.at=(x,z)=>{const u=Math.floor((x/S+.5)*n),v=Math.floor((z/S+.5)*n);if(u<0||v<0||u>=n||v>=n)return [0,0,0];const q=(v*n+u)*4;return [(o[q]/255-.5)*4,(o[q+1]/255-.5)*4,o[q+2]/255]};return t}

// ---- shapes -------------------------------------------------------------------------------------------------------
// rings round the camera, close together near by and wide apart far off
function rings(R){const N=144,p=[],ix=[];let r=.3,k=0;p.push(0,0,0);while(r<R){for(let i=0;i<N;i++){const a=(i+(k%2)*.5)/N*TAU;p.push(Math.cos(a)*r,0,Math.sin(a)*r)}if(!k)for(let i=0;i<N;i++)ix.push(0,1+(i+1)%N,1+i);else{const a=1+(k-1)*N,b=1+k*N,o=k%2;for(let i=0;i<N;i++){const j=(i+1)%N;o?ix.push(a+i,a+j,b+i,a+j,b+j,b+i):ix.push(a+i,b+j,b+i,a+i,a+j,b+j)}}r+=.45+r*.06;k++}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);return g}
// a strip of running water. P: [x,z,y,half width,hidden,free], from the top down. aF: across, seconds since the top, fall per metre, half width; aD: which way it runs, and whether its edge hangs in the air
export function ribbon(P,o={}){const Q=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[i+1];Q.push(a);if(b&&!a[4]&&!b[4]&&hyp(b[0]-a[0],b[1]-a[1])>1.4)Q.push([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,(a[3]+b[3])/2,0,Math.min(a[5]||0,b[5]||0),((a[6]??1)+(b[6]??1))/2])}
  const L=Q.length,p=[],f=[],d=[],ix=[],sl=[];let tm=o.t0||0,al=0,prev=0;for(let i=0;i<L;i++){const a=Q[Math.max(0,i-1)],b=Q[Math.min(L-1,i+1)];sl.push(clamp((a[2]-b[2])/(hyp(b[0]-a[0],b[1]-a[1])||1),0,4))}
  const E=[-1,-.62,-.24,.24,.62,1],K=E.length;for(let i=0;i<L;i++){const q=Q[i],a=Q[Math.max(0,i-1)],b=Q[Math.min(L-1,i+1)],l=hyp(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,s=i&&i<L-1?(sl[i-1]+sl[i]*2+sl[i+1])/4:sl[i];if(i){const ds=hyp(q[0]-a[0],q[1]-a[1],q[2]-a[2]);al+=ds;tm+=ds/(.75+2.6*Math.sqrt(s))}
    if(q[4]||q[2]<=(o.min??.02)&&!q[5]){prev=0;continue}const w=q[3]+(q[5]?0:o.pad??1.75)*(q[6]??1);for(const e of E){p.push(q[0]+tz*e*w,q[2],q[1]-tx*e*w);f.push(e,tm,s,w);d.push(tx,tz,q[5]||0)}const c=p.length/3-K;if(prev)for(let k=0;k<K-1;k++){const u=c+k;ix.push(u-K,u,u-K+1,u-K+1,u,u+1)}prev=1}
  return finish(p,f,d,ix)}
const finish=(p,f,d,ix)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aF',new THREE.Float32BufferAttribute(f,4));g.setAttribute('aD',new THREE.Float32BufferAttribute(d,3));g.setIndex(ix);g.computeBoundingSphere();return g};
export function pond(o,rim){const p=[o.x,o.y,o.z],f=[0,0,0,0],d=[0,0,0],ix=[],N=36,K=4;for(let k=1;k<=K;k++)for(let i=0;i<N;i++){const a=i/N*TAU,x=Math.cos(a),z=Math.sin(a),R=(rim(o,o.x+x,o.z+z)+1)*k/K;p.push(o.x+x*R,o.y,o.z+z*R);f.push(0,0,0,0);d.push(0,0,0);const j=(i+1)%N,c=1+(k-1)*N;if(k==1)ix.push(0,1+j,1+i);else ix.push(c-N+i,c-N+j,c+i,c-N+j,c+j,c+i)}return finish(p,f,d,ix)}

// ---- the look -----------------------------------------------------------------------------------------------------
const WAVE=()=>`uniform sampler2D tWv;const float WS=${SM.toFixed(3)};
vec3 wl(vec2 p,float L,float a,vec2 v,float l){float c=cos(a),s=sin(a);vec2 q=(vec2(c*p.x+s*p.y,c*p.y-s*p.x)-v*uTime)/L;vec4 t=WT(tWv,q,l);vec2 g=(t.xy*2.-1.)*WS/L;return vec3(c*g.x-s*g.y,s*g.x+c*g.y,t.z-.4);}
vec3 swell(vec2 p,float dep,float r){float ice=1.-smoothstep(uIce.z*.8,uIce.z,length(p-uIce.xy))*1.;ice=1.-ice*uIce.w;float op=smoothstep(1.5,15.,dep),k=(1.+.7*(uWind-.55))*ice;float A=(.07+.75*op)*k*smoothstep(.0,1.6,dep),B=(.045+.3*op)*k*smoothstep(.0,1.,dep);return wl(p,49.,.35,vec2(2.5,0.),log2(max(1.,r*.31)))*A+wl(p+17.,19.,1.75,vec2(1.6,.2),log2(max(1.,r*.8)))*B;}`;
// the same swell worked out here, for whatever floats on it
const wh=(px,pz,L,a,vx,vy,t)=>{const c=Math.cos(a),s=Math.sin(a),n=256;let u=((c*px+s*pz-vx*t)/L*n-.5)%n,v=((c*pz-s*px-vy*t)/L*n-.5)%n;if(u<0)u+=n;if(v<0)v+=n;const i=u|0,j=v|0,f=u-i,g=v-j,i1=(i+1)%n,j1=(j+1)%n;return lerp(lerp(WH[j%n*n+i%n],WH[j%n*n+i1],f),lerp(WH[j1*n+i%n],WH[j1*n+i1],f),g)-.4};
export function swellAt(x,z,dep,D=0){if(!WH||dep<=0)return 0;const t=U.uTime.value,op=smooth(1.5,15,dep),k=1+.7*(U.uWind.value-.55);return (wh(x,z,49,.35,2.5,0,t)*(.07+.75*op)*k*smooth(0,1.6,dep)+wh(x+17,z+17,19,1.75,1.6,.2,t)*(.045+.3*op)*k*smooth(0,1,dep))*(1-smooth(150,420,D))}
export function makeWater(T,opt={}){waveTex();const geo=opt.geo,sea=!geo,voy=opt.voy;const u={...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),tH:{value:T.tH},tC:{value:T.tC},uSize:{value:new THREE.Vector2(T.size,T.res)},tWv:{value:waveTex()},tFo:{value:foamTex()},tFl:{value:sea&&!voy?T.flow??=flowTex(T.size):null},uIce:{value:new THREE.Vector4(9e9,0,1,0)},uHole:{value:new THREE.Vector3(0,0,-1)},...voy};
  const m=new THREE.ShaderMaterial({defines:voy?{VOY:1}:{},side:geo?THREE.DoubleSide:THREE.FrontSide,transparent:true,depthWrite:true,fog:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor,uniforms:u,
    vertexShader:`${HEIGHT_GLSL}\nuniform float uTime,uWind;uniform vec4 uIce;\n#define WT(t,q,l) textureLod(t,q,l)\n${WAVE()}\nvarying vec3 vP,vFogW;varying float vH;
#ifdef VOY
uniform vec2 uOff;uniform vec3 uTilt;uniform float uRough;
#endif
${geo?'attribute vec4 aF;attribute vec3 aD;varying vec4 vF;varying vec3 vD;':''}
void main(){vec3 w=position;float D;vH=0.;
${geo?`vF=aF;vD=aD;D=distance(w,cameraPosition);float ww=smoothstep(.1,.7,aF.z);vec2 q=vec2((aF.y-uTime)*.9,aF.x*aF.w);float sp=step(.01,dot(aD.xy,aD.xy));if(sp>.5){float a=textureLod(tWv,q/3.1,0.).z,b=textureLod(tWv,q.yx/1.7+.3,0.).z;vH=(a+b*.6-.6);w.y+=vH*(.05+.2*ww)*(1.-aF.x*aF.x*.7);if(aD.z<.01&&aF.z>.1)w.y=max(w.y,hAt(w.xz)+.14*(1.-aF.x*aF.x)*step(abs(aF.x),.7));}`
:`w.xz+=cameraPosition.xz;D=length(position.xz);float gh=abs(w.x)<uSize.x*.5&&abs(w.z)<uSize.x*.5?hAt(w.xz):-30.;
#ifdef VOY
vec3 s=swell(w.xz+uOff,30.,D)*uRough;vH=s.z*(1.-smoothstep(300.,900.,D));w.y=vH;vH/=uRough;w.y+=dot(w.xz,uTilt.xy)+uTilt.z;
#else
vec3 s=swell(w.xz,-gh,D);vH=s.z*(1.-smoothstep(150.,420.,D));w.y=vH;
#endif
`}
 vP=w;vFogW=w;
 // far off the land is drawn in bigger pieces than the water knows about: lean towards the eye a little, so that it never sinks into them
 vec3 e=cameraPosition+(w-cameraPosition)*(1.-${geo?'.016*smoothstep(50.,220.,D)':'.003*smoothstep(200.,900.,D)'});gl_Position=projectionMatrix*viewMatrix*vec4(e,1.);}`,
    fragmentShader:`${HEIGHT_GLSL}\nuniform vec3 uSunC,uSunL,uAmbL,uTopC,uHorC;uniform float uTime,uWind,uSkyK;uniform vec4 uIce;uniform vec3 uHole;uniform sampler2D tC,tSky,tSky2,tFo,tFl;varying vec3 vP;varying float vH;${geo?'varying vec4 vF;varying vec3 vD;':''}
#ifdef VOY
uniform vec2 uOff;uniform vec3 uTilt;uniform float uRough,uGo;
float hullW(float z){return z<0.?6.8*(1.-.5*pow(-z,3.3)):6.8*max(0.,1.-pow(z,2.7));}
#endif
#define WT(t,q,l) texture2D(t,q)
float cov(float n,float m){return smoothstep(1.-m,1.32-m,n);}float wide(float n,float k){return (n-.5)*k+.5;}
${WAVE()}
 #include <fog_pars_fragment>
 vec3 skyAt(vec3 d){d.y=max(d.y,.004);vec3 c=mix(uHorC,uTopC,pow(smoothstep(-.02,.75,d.y),.52));vec2 q=d.xz/(1.+d.y)*.5+.5;vec4 cl=mix(texture2D(tSky,q),texture2D(tSky2,q),uSkyK);return c*cl.a+uSunC*(cl.r*1.5)+mix(uTopC,uHorC,.45)*cl.g+uSunC*pow(max(dot(d,uSunDir),0.),8.)*.22;}
 void main(){vec2 p=vP.xz;float gh=abs(p.x)<uSize.x*.5&&abs(p.y)<uSize.x*.5?hAt(p):-30.;float dep=vP.y-gh;${geo?'float fre=vD.z;if(fre>.01)dep=mix(dep,.35,fre);':'float fre=0.;'}
  ${geo?'dep=mix(min(max(dep,.13*smoothstep(.1,.3,vF.z)*(1.-vF.x*vF.x)),(1.-abs(vF.x))*vF.w*.45),dep,max(fre,1.-step(.01,dot(vD.xy,vD.xy))));':''}
  if(dep<-.03||length(p-uHole.xy)<uHole.z)discard;
#ifdef VOY
p+=uOff;dep=30.;
#endif
vec3 V=cameraPosition-vP;float D=length(V);V/=D;float t=uTime,n1=1.-smoothstep(18.,95.,D),n2=1.-smoothstep(6.,38.,D);
  float foam=0.,run=0.,calm=1.;vec2 g=vec2(0.);vec3 body;vec4 br=texture2D(tFo,p*.017+t*.0016);
${geo?`  // running water: everything is measured along the stream, in the time it takes to get there, so ripples hurry where it falls
  float sl=vF.z,ww=smoothstep(.1,.85,sl)*(1.-.22*fre),mv=step(.01,dot(vD.xy,vD.xy));
  if(mv>.5){vec2 q=vec2((vF.y-t)*.95,vF.x*vF.w);vec2 qs=vec2(vF.y*.95,q.y);vec4 a=texture2D(tWv,q/2.9),b=texture2D(tWv,q/vec2(1.5,.8)+.37),s=texture2D(tWv,qs/4.3+vec2(t*.012,.1));vec2 gl=((a.xy*2.-1.)*.55+(b.xy*2.-1.)*.4*n2+(s.xy*2.-1.)*.35)*(.42+.6*ww);gl.x-=min(sl,2.5)*.7;g=vec2(vD.x*gl.x+vD.y*gl.y,vD.y*gl.x-vD.x*gl.y);
   // foam drawn out into threads; more of it the steeper it gets, and a skirt round anything that stands in the way
   vec4 f1=texture2D(tFo,q*vec2(.16,.62)),f2=texture2D(tFo,q*vec2(.42,.95)+.4),f3=texture2D(tFo,q*vec2(.9,1.1));vec4 f4=texture2D(tFo,q*vec2(.055,.3)+.2);float th=wide(f1.b*.34+f2.b*.3+f4.b*.2+f3.b*.16,1.75);foam=smoothstep(.92-.72*ww,1.5-.8*ww,th+(f3.g-.5)*.22)*(.35+.65*mix(f3.r,f3.g,.45+.4*ww));
   float eg=1.-smoothstep(.02,.2,dep);foam=max(foam,eg*cov(wide(f1.b*.5+f3.b*.5,1.4),.42)*.55*(1.-fre));run=1.;}
  else{vec3 a=wl(p,7.,.4,vec2(.5,.1),0.),b=wl(p,2.6,2.1,vec2(.35,0.),0.);g=a.xy*.045*n1+b.xy*.016*n2;}
  body=vec3(.036,.056,.042);float k=1.25;`
:`  vec4 fl=abs(p.x)<uSize.x*.5&&abs(p.y)<uSize.x*.5?texture2D(tFl,p/uSize.x+.5):vec4(.5,.5,0.,0.);vec2 fv=(fl.xy-.5)*4.;float rv=fl.b;
  g=swell(p,dep,0.).xy*(1.-.55*smoothstep(120.,900.,D));
#ifdef VOY
g*=uRough;
#endif

  if(rv>.01){ // a river: two copies of the surface carried downstream by turns, one fading in while the other starts again
   const float TT=2.6;float ph=t/TT+br.a*.45,a0=fract(ph),a1=fract(ph+.5),w=abs(1.-2.*a0);vec2 dn=normalize(fv+1e-4),pp=vec2(-dn.y,dn.x),p0=p-fv*(a0-.5)*TT*1.3,p1=p-fv*(a1-.5)*TT*1.3+vec2(5.3,2.7);float sp=length(fv);
   vec2 gg=mix(wl(p0,6.1,.9,vec2(0.),0.).xy,wl(p1,6.1,.9,vec2(0.),0.).xy,w)*.1*n1+mix(wl(p0,1.9,2.3,vec2(0.),0.).xy,wl(p1,1.9,2.3,vec2(0.),0.).xy,w)*.036*n2;g+=gg*rv*(.45+.75*sp)*(1.+2.2*fl.a);
   // threads of foam: the same smudge averaged along the current comes out as a streak
   float s0=0.,s1=0.;for(int i=0;i<7;i++){vec2 o=dn*(float(i)-3.)*.95;s0+=texture2D(tFo,(p0+o)*.15).b;s1+=texture2D(tFo,(p1+o)*.15).b;}float st=wide(mix(s0,s1,w)/7.,2.3);vec4 lc=mix(texture2D(tFo,p0*.62),texture2D(tFo,p1*.62),w),bf=mix(texture2D(tFo,p0*.21),texture2D(tFo,p1*.21),w);
   foam=cov(st+(br.a-.5)*.5,.13)*(.2+.35*lc.r+.3*lc.g)*smoothstep(.15,.7,sp)*rv*(1.-smoothstep(120.,260.,D));foam=max(foam,cov(wide(bf.b*.62+lc.g*.38,1.4),.8*fl.a)*smoothstep(.02,.3,fl.a)*(.5+.3*lc.g+.2*lc.r));run=rv;}
  float cal=1.-rv;if(cal>.01){vec3 a=wl(p,7.3,1.1,vec2(.9,0.),0.),b=wl(p+3.,2.7,-.5,vec2(.65,.1),0.);g+=(a.xy*.075*n1+b.xy*.021*n2)*cal*(.6+.6*uWind);}
  // on the beach the water breathes in and out, and leaves a line of lace where it turns
  {float sw=sin(t*.62+br.a*9.+p.x*.03)*.5+.5,e=dep-.04-sw*.22;float lc=texture2D(tFo,p*.3+g*.6-vec2(0.,t*.012)).r,fz=texture2D(tFo,p*.13+t*.004).b;float ln=(1.-smoothstep(.0,.1,abs(e)))*.8+(1.-smoothstep(.0,.42,abs(e+.05)))*.35;foam=max(foam,smoothstep(.62,1.15,ln*(.45+lc*.6)+fz*.42)*.75*(1.-smoothstep(90.,240.,D))*mix(1.,.45,rv));}
  // white horses, out where it is deep and blowing
  float cr=smoothstep(.2,.42,vH)*smoothstep(4.,12.,dep)*smoothstep(.75,1.3,uWind);foam=max(foam,cr*smoothstep(.35,.7,texture2D(tFo,p*.16).r)*.8);
#ifdef VOY
{vec2 s=vP.xz;float z=s.y/23.,ax=abs(s.x),d=abs(z)<1.05?ax-hullW(clamp(z,-1.,1.)):99.;vec4 a1=texture2D(tFo,p*.21),a2=texture2D(tFo,p*.055+.3);float fr1=a1.b*.5+a2.b*.5;
 float skirt=smoothstep(mix(.7,2.6,uGo*smoothstep(-.2,.9,z)),-.1,d)*(.35+.65*uGo);
 float back=-s.y-21.,wk=back>0.?smoothstep(6.4+back*.09,4.+back*.05,ax)*exp(-back*.012)*uGo:0.;
 float arm=22.-s.y,ln=ax-1.5-arm*.36,va=arm>0.?smoothstep(2.6+arm*.03,0.,abs(ln))*exp(-arm*.02)*uGo*.75:0.;
 float k=max(skirt,max(wk*.85,va));foam=max(foam,smoothstep(.98-k*.85,1.25-k*.55,fr1+a1.r*.25)*min(1.,k*1.8)*(.6+.4*a1.g));}
#endif

  body=mix(mix(vec3(.05,.125,.115),vec3(.012,.046,.06),smoothstep(.8,9.,dep)),vec3(.032,.058,.046),rv*.85);body+=vec3(.02,.07,.06)*clamp(vH*1.6,0.,1.)*(1.-rv);float k=mix(.62,.85,rv);`}
  g*=1.-.35*smoothstep(200.,1200.,D);body*=clamp(1.-dot(g,uSunDir.xz)*2.6*(1.-smoothstep(30.,140.,D)),.45,1.8);vec3 N=normalize(vec3(-g.x,1.,-g.y));float nv=max(dot(N,V),0.),fr=.02+.98*pow(1.-nv,5.);fr*=mix(1.,.72,smoothstep(40.,500.,D));
  float sh=landShade(vP+vec3(0.,2.8,0.),0.);vec3 E=uAmbL+uSunL*sh*max(uSunDir.y,0.);
  float a=1.-exp(-max(dep,0.)*k/max(V.y,.22));vec3 C=body*E*2.1*a;
  // light gathered on the bed by the ripples overhead
  {vec2 cq=p*.31+g*1.1${geo?'-vD.xy*t*.12':''};float ca=pow(1.-abs(texture2D(tWv,cq+t*.017).z-texture2D(tWv,cq.yx*.83-t*.014).z),9.);C+=texture2D(tC,p/uSize.x+.5).rgb*uSunL*sh*max(uSunDir.y,0.)*ca*.55*(1.-a)*smoothstep(.03,.3,dep)*n1;}
  // the mirror: walk the reflected ray over the land
  vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 rc=skyAt(R);
  {float s=${geo?'1.2':'3.'},d=0.,hit=0.;vec3 hc=vec3(0.);vec3 r=normalize(vec3(R.x,max(R.y,.015),R.z));for(int i=0;i<${geo?8:15};i++){d+=s;s*=${geo?'1.5':'1.34'};vec3 q=vP+r*d;if(abs(q.x)>uSize.x*.5||abs(q.z)>uSize.x*.5)break;float h=hAt(q.xz);float tr=clamp((texture2D(tShade,q.xz/uShade.x+.5).g-texture2D(tShade,q.xz/uShade.x+.5).r)*.8,0.,9.)*step(.5,uShade.y);if(q.y<h+tr){vec3 kk=texture2D(tC,q.xz/uSize.x+.5).rgb;hc=mix(kk,vec3(.035,.06,.022),step(h,q.y))*(uAmbL+uSunL*.55*max(uSunDir.y,0.));hc=applyFog(hc,q);hit=1.;break;}}rc=mix(rc,hc,hit*.92);}
#ifdef VOY
{ // the ship, standing on her head
 vec3 r=vec3(R.x,max(R.y,.02),R.z),lo=(vec3(-6.4,-2.,-21.5)-vP)/r,hi=(vec3(6.4,4.6,21.5)-vP)/r,a=min(lo,hi),b=max(lo,hi);float n=max(max(a.x,a.y),a.z),f=min(min(b.x,b.y),b.z);if(f>max(n,0.)){vec3 q=vP+r*max(n,0.);rc=mix(rc,vec3(.09,.055,.03)*(uAmbL+uSunL*.4)*(.6+.4*step(.5,fract(q.y*1.7))),.9);}
 lo=(vec3(-7.5,11.5,-1.)-vP)/r;hi=(vec3(7.5,27.,3.)-vP)/r;a=min(lo,hi);b=max(lo,hi);n=max(max(a.x,a.y),a.z);f=min(min(b.x,b.y),b.z);if(f>max(n,0.))rc=mix(rc,vec3(.5,.46,.38)*(uAmbL+uSunL*.5),.6);}
#endif

  C=mix(C,rc,fr);a=mix(a,1.,fr);
  vec3 Hh=normalize(V+uSunDir);float sp=pow(max(dot(N,Hh),0.),mix(700.,140.,smoothstep(15.,300.,D)));C+=uSunL*sp*mix(7.,1.5,smoothstep(15.,300.,D))*sh*step(.02,uSunDir.y);
  foam=clamp(foam,0.,1.);C=mix(C,vec3(.62,.68,.70)*(.72+.4*texture2D(tFo,p*.9+vP.y).g)*E*1.1,foam*.86);a=mix(a,1.,foam*.86);
  float ic=${geo?'0.':'(1.-smoothstep(uIce.z*.86,uIce.z,length(p-uIce.xy)+br.b*14.))*uIce.w'};if(ic>.01){float q1=texture2D(tNz,p*.0117).r*1.25-.12,q2=texture2D(tNz,p*.0046+.37).r*1.25-.12;float ck=smoothstep(.05,.0,abs(q1-.5))+smoothstep(.035,.0,abs(q2-.5));float fz=texture2D(tNz,p*.025).r*1.25-.12;vec3 I=mix(vec3(.26,.46,.56),vec3(.86,.93,.96),smoothstep(.35,.8,fz)*.75+ck*.4)*E*1.1;I=mix(I,skyAt(reflect(-V,normalize(vec3(-g.x*.12,1.,-g.y*.12)))),fr*.7+.06);I+=uSunL*pow(max(dot(vec3(0.,1.,0.),Hh),0.),400.)*.8*sh;C=mix(C,I,ic);a=mix(a,.98,ic);}
  float ed=smoothstep(.0,.07,dep);${geo?'ed*=mix(1.,smoothstep(1.,.72,abs(vF.x)+(texture2D(tFo,vec2(vF.y-t,vF.x)*.4).b-.5)*.3),fre);':''}
  C=applyFog(C/max(a,.01),vP)*a;gl_FragColor=vec4(C,a)*ed;}`});
  m.onBeforeCompile=sh=>{baseUniforms(sh);Object.assign(sh.uniforms,{tSky:U.tSky,tSky2:U.tSky2,uSkyK:U.uSkyK,uTopC:U.uTopC,uHorC:U.uHorC,uSunC:U.uSunC,uSunL:U.uSunL,uAmbL:U.uAmbL})};m.customProgramCacheKey=()=>voy?'voy':sea?'sea':'brook';
  const w=new THREE.Mesh(sea?rings(opt.R||T.size*1.2):geo,opt.mat||m);w.frustumCulled=!sea;w.renderOrder=sea?2:3;return w}

// ---- where it comes from --------------------------------------------------------------------------------------------
// a mouth in the rock with water running out of it. Local z runs downstream, the water lands at 0,0,0. k: how big
function mouth(k,h,seed){const b=new Builder(),r=rng(seed),j=(n,x,y,z,ry,s)=>b.add(n,x*k,y*k,z*k,ry+r.range(-.25,.25),(Array.isArray(s)?s:[s,s,s]).map(v=>v*k*r.range(.93,1.07))),H=h/k;
  j('Rock_Big_1',.1,-.5,-3.05,.4,[.62,.62,.5]);j('Rock_Big_2',-1.75,-.45,-1.75,1.1,[.42,.66,.42]);j('Rock_Big_1',1.85,-.5,-1.8,2.6,[.4,.5,.42]);j('Rock_Medium_4',-1.35,-.35,-.35,.5,[.45,.55,.42]);j('Rock_Medium_3',1.35,-.35,-.25,2.2,[.42,.5,.42]);
  j('Rock_Medium_1',0,H-.5,-1.68,0,[.62,.2,.5]);j('Rock_Medium_3',.1,H+.36,-1.75,1.5,[.45,.42,.66]);j('Rock_Medium_1',-.9,H+.1,-1.7,.8,[.42,.5,.42]);j('Rock_Medium_4',.95,H-.05,-1.75,2,[.4,.55,.4]);
  b.geo(new THREE.SphereGeometry(1,12,8),'flat',0,H*.62*k,-2.1*k,0,[1.05*k,H*.62*k,.5*k],{color:'#040504'});
  for(let i=0;i<9;i++){const s=i%2?1:-1,z=r.range(-.4,2.2);j(r.pick(['Rock_Medium_1','Rock_Medium_3','Rock_Medium_4']),s*r.range(1.05,1.9),-.16,z,r()*6,r.range(.1,.26))}
  return b}
export function sources(zone,S,at){const wt=zone.waters,H=zone.heads=[];const T=zone.terrain;
  const place=(k,h,x,z,dx,dz,y,ns)=>{const L=hyp(dx,dz)||1;dx/=L;dz/=L;const ry=Math.atan2(dx,dz),n='mouth'+k+(H.length%3);if(k>2){if(!S.types[n]){S.type(n,[{parts:mouth(k,h,77+H.length%3).parts(),max:k>2?1000:460,shadow:true}],{rad:6*k})}S.add(n,x,y,z,ry,1)}
    const W=(a,b)=>[x+dz*a*k+dx*b*k,z-dx*a*k+dz*b*k];if(k<2)spring(S,at,W,y,h,ry,rng(H.length*13+7));for(const [a,b,q] of [[0,-3,1.5],[-1.75,-1.75,1],[1.85,-1.8,1],[-1.35,-.35,.7],[1.35,-.25,.7]]){const c=W(a,b);zone.circle(c[0],c[1],q*k,y-3,y+h+2.2*k,{rock:1})}
    H.push({x,y,z,dx,dz,k,h,r:3.6*k});
    // ferns and long grass where the spray reaches
    const r=rng(H.length*31+5);for(let i=0;i<ns;i++){const s=i%2?1:-1,c=W(s*r.range(1.5,2.9),r.range(-2.6,2.2)),y0=at(c[0],c[1]);if(y0<y-.2)continue;S.add(r.pick(['Fern_1','Fern_1','Plant_1_Big','Grass_Wheat']),c[0],y0-.08,c[1],r()*6,r.range(.45,.85))}
    // the water itself: along the floor of the cave, over the lip, and down
    const w=.36*k,q=(b,yy,ww)=>[x+dx*b*k,z+dz*b*k,y+yy,ww,0,1];return [q(-2,h+.02*k,w*.9),q(-1.5,h,w),q(-1.05,h-.04*k,w*1.05),q(-.8,h-.13*k,w*1.1),q(-.62,h*.68,w*1.15),q(-.5,h*.36,w*1.22),q(-.42,.06*h,w*1.3)]};
  zone.falls=[];const G=zone.brooks??=[];
  for(const c of wt.creeks){const p=c.p,a=p[0],b=p[Math.min(5,p.length-1)];const h=ribH(at,a,b),up=place(1,h,a[0],a[1],b[0]-a[0],b[1]-a[1],a[2],7);const s=p.map((q,i)=>[q[0],q[1],q[2],q[3]*lerp(.62,1,smooth(0,9,i)),q[4]&&p[i-2]?.[4]&&p[i+2]?.[4]?1:0,0,lerp(.12,1,smooth(0,10,i))]);
    // the last of it slides in under whatever it joins
    G.push(ribbon([...up,...s]));for(let i=3;i<p.length-3;i++){const d=p[i-2][2]-p[i+2][2];if(d>1.5&&!zone.falls.some(f=>hyp(f.x-p[i][0],f.z-p[i][1])<14)){zone.falls.push({x:p[i+1][0],z:p[i+1][1],y:p[i+1][2],h:d,k:1});const r=rng(i*7+zone.falls.length),q=p[i],e=p[i+2],l=hyp(e[0]-q[0],e[1]-q[1])||1,tx=(e[0]-q[0])/l,tz=(e[1]-q[1])/l;for(let m=0;m<11;m++){const s=m%2?1:-1,mid=m>8,o=mid?r.range(-.5,.5)*q[3]:s*(q[3]+r.range(.2,1.3)),b=r.range(-2.5,4.5),x=q[0]+tz*o+tx*b,z=q[1]-tx*o+tz*b,v=mid?r.range(.16,.28):r.range(.22,.62);S.add(r.pick(['Rock_Medium_1','Rock_Medium_3','Rock_Medium_4']),x,Math.min(at(x,z),at(x+tx*v,z+tz*v))-.25*v,z,r()*6,v);if(v>.45)zone.circle(x,z,v*1.1,-99,at(x,z)+v*1.6,{rock:1})}}}}
  for(const i of HEAD){const rv=RIVERS[i],[x,z]=rv[0],dx=rv[1][0]-x,dz=rv[1][1]-z,L=hyp(dx,dz);const up=place(3.2,3.5,x-dx/L*5.4,z-dz/L*5.4,dx,dz,0,16);G.push(ribbon(up.map((q,n)=>n==up.length-1?[q[0],q[1],-.1,q[3],0,1]:q)))}
  for(const h of H)zone.falls.push({x:h.x,y:h.y,z:h.z,h:h.h,k:h.k,src:1});
  for(const o of wt.pool)G.push(pond(o,wt.rim))}
// a small spring on a slope: every stone sits on the ground under it
function spring(S,at,W,y,h,ry,r){const j=(n,a,b,s,t=0,top=null)=>{const c=W(a,b);let g=1e9;for(const [u,v] of [[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]]){const e=W(a+u*s[0]*2,b+v*s[2]*2);g=Math.min(g,at(e[0],e[1]))}const yy=top??Math.min(g-.12*s[1],y+h+1.2);S.add(n,c[0],yy,c[1],ry+t+r.range(-.2,.2),s.map(v=>v*r.range(.92,1.08)))};
  j('Rock_Medium_1',0,-1.6,[.62,.24,.5],0,y+h-.56);j('Rock_Big_1',.15,-3.3,[.6,.6,.5],.4,Math.max(y+h-.9,Math.min(at(...W(0,-3.6))-.7,y+h+.4)));j('Rock_Medium_3',.1,-2.1,[.5,.42,.62],1.5,y+h+.42);
  j('Rock_Big_2',-1.55,-1.9,[.36,.62,.36],1.1,y-.75);j('Rock_Big_1',1.6,-1.9,[.34,.52,.36],2.6,y-.8);j('Rock_Medium_4',-1.05,-.75,[.42,.6,.42],.5,y-.6);j('Rock_Medium_3',1.05,-.75,[.4,.58,.42],2.2,y-.6);
  for(let i=0;i<9;i++)j(r.pick(['Rock_Medium_1','Rock_Medium_3','Rock_Medium_4']),(i%2?1:-1)*r.range(.75,1.7),r.range(-.3,3.4),[1,1,1].map(()=>r.range(.12,.3)),r()*6)}
const ribH=(at,a,b)=>clamp(1.05,.8,1.4);
// spray, and what it sounds like
export function stepWater(zone,dt,G){zone.wT=(zone.wT||0)-dt;if(zone.wT>0||!zone.falls)return;zone.wT=.11;const c=G.cam.position,fx=G.fx;let s=0;for(const f of zone.falls){const d=hyp(f.x-c.x,f.y-c.y,f.z-c.z);if(d>90*Math.sqrt(f.k))continue;s=Math.max(s,(1-d/(26*Math.sqrt(f.k)+10))*Math.min(1,.35+f.h*.2));if(d<55*Math.sqrt(f.k)&&fx){const k=f.k,R=Math.random;fx.p(f.x+(R()-.5)*1.3*k,f.y+.1*k,f.z+(R()-.5)*1.3*k,{c:'#dfe9ec',size:.42*k,grow:2.6,life:1.5,kind:2,soft:1,a:.13,vy:.45*Math.sqrt(k),vx:(R()-.5)*.5,vz:(R()-.5)*.5,drag:.6,in:.25});for(let i=0;i<2&&d<24*k;i++)fx.p(f.x+(R()-.5)*.8*k,f.y+.08,f.z+(R()-.5)*.8*k,{c:'#eef6f8',size:.03*Math.sqrt(k),life:.5,kind:0,soft:1,a:.7,vy:1.3*Math.sqrt(k)*(.5+R()),vx:(R()-.5)*1.7,vz:(R()-.5)*1.7,grav:6,drag:.3})}}
  const fl=zone.terrain.flow?.at(c.x,c.z)?.[2]||0;const lv=zone.waters?.level(c.x,c.z)>0?.35:0;zone.wS=clamp(Math.max(s,fl*.4*clamp(1.4-c.y/14),lv))}
