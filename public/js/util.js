// Shared helpers: maths, random numbers, noise, events, DOM.
import * as THREE from 'three';
export {THREE};
export const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const angDiff=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
export const angDamp=(a,b,k,dt)=>a+angDiff(a,b)*(1-Math.exp(-k*dt));
export const dist2=(ax,az,bx,bz)=>Math.sqrt((ax-bx)*(ax-bx)+(az-bz)*(az-bz));
export function rng(seed){let s=seed>>>0;const f=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  f.range=(a,b)=>a+f()*(b-a);f.int=(a,b)=>Math.floor(a+f()*(b-a+1));f.pick=a=>a[Math.floor(f()*a.length)];f.chance=p=>f()<p;return f}
export const R=rng(Date.now()&0xffffff);
export const die=(n,s)=>{let t=0;for(let i=0;i<n;i++)t+=1+Math.floor(Math.random()*s);return t};
export const rollDice=str=>{const m=/(\d+)d(\d+)/i.exec(str);return m?die(+m[1],+m[2]):+str||0};
export const avgDice=str=>{const m=/(\d+)d(\d+)/i.exec(str);return m?+m[1]*(+m[2]+1)/2:+str||0};

// 2D simplex noise
const P=new Uint8Array(512);{const r=rng(1337),p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)P[i]=p[i&255]}
const GX=[1,-1,1,-1,1.4,-1.4,0,0],GY=[1,1,-1,-1,0,0,1.4,-1.4],F2=.5*(Math.sqrt(3)-1),G2=(3-Math.sqrt(3))/6;
export function noise(x,y){const s=(x+y)*F2,i=Math.floor(x+s),j=Math.floor(y+s),t=(i+j)*G2,x0=x-i+t,y0=y-j+t,i1=x0>y0?1:0,j1=1-i1,x1=x0-i1+G2,y1=y0-j1+G2,x2=x0-1+2*G2,y2=y0-1+2*G2,ii=i&255,jj=j&255;let n=0,k;
  k=.5-x0*x0-y0*y0;if(k>0){const g=P[ii+P[jj]]&7;k*=k;n+=k*k*(GX[g]*x0+GY[g]*y0)}
  k=.5-x1*x1-y1*y1;if(k>0){const g=P[ii+i1+P[jj+j1]]&7;k*=k;n+=k*k*(GX[g]*x1+GY[g]*y1)}
  k=.5-x2*x2-y2*y2;if(k>0){const g=P[ii+1+P[jj+1]]&7;k*=k;n+=k*k*(GX[g]*x2+GY[g]*y2)}
  return 70*n}
export function fbm(x,y,o=4){let a=.5,s=0;for(let i=0;i<o;i++){s+=a*noise(x,y);x=x*2.03+17.1;y=y*2.03-9.7;a*=.5}return s}
export function ridged(x,y,o=4){let a=.5,s=0;for(let i=0;i<o;i++){const n=1-Math.abs(noise(x,y));s+=a*n*n;x=x*2.05+31;y=y*2.05-12;a*=.5}return s}

// Tiny event bus
const H={};export const on=(e,f)=>{(H[e]??=[]).push(f)};export const emit=(e,...a)=>{for(const f of H[e]||[])f(...a)};

// DOM
export const $=s=>document.querySelector(s);
export const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Uniforms shared by every material in the scene (fog, wind, time)
export const U={uTime:{value:0},uSunDir:{value:V3(0,1,0)},uSunFog:{value:new THREE.Color('#ffd9a0')},uFogH:{value:new THREE.Vector4(.0014,.012,0,0)},uAct:{value:new THREE.Vector2(100,120)},uWind:{value:.6},uHero:{value:V3()},uGlow:{value:0},tBio:{value:null},uBio:{value:new THREE.Vector4(1,0,0,0)},uBlow:{value:new THREE.Vector4()}};
const C=THREE.ShaderChunk;
// aLod: between which distances a thing appears (x,y) and goes (z,w). It dissolves dot by dot, and whatever takes over fills in exactly the dots it leaves.
C.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vFogW;flat varying vec2 vLod;varying float vSnw;uniform sampler2D tBio;uniform vec4 uBio;\n#ifdef USE_INSTANCING\nattribute vec4 aLod;\n#endif\n#endif';
C.fog_vertex='#ifdef USE_FOG\nvFogW=transpose(mat3(viewMatrix))*mvPosition.xyz+cameraPosition;vLod=vec2(1.,0.);vSnw=0.;\n#if !defined(USE_SKINNING)&&!defined(NO_SNOW)\n/* only what stands upright and still: nothing that is worn, held or thrown */if(uBio.y>.5&&modelMatrix[1].y>.9999&&modelMatrix[1].y<1.0001)vSnw=textureLod(tBio,vFogW.xz*uBio.x+.5,0.).r;\n#endif\n#ifdef USE_INSTANCING\nif(aLod.z>0.){float ld=distance(instanceMatrix[3].xyz,cameraPosition);/* the newcomer is all there before the old one starts to go, so nothing is ever see-through */vLod=vec2(aLod.y>0.?clamp((ld-aLod.x)/(aLod.y-aLod.x)*2.,0.,1.):1.,clamp((ld-aLod.z)/(aLod.w-aLod.z)*2.-1.,0.,1.));}\n#endif\n#endif';
C.clipping_planes_fragment+='\n#ifdef USE_FOG\nif(vLod.x<1.||vLod.y>0.){float ig=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));\n#ifdef USE_ALPHATEST\n/* foliage goes a sprig at a time, not in dots */{vec3 lc=floor(vFogW*2.6);ig=fract(sin(dot(lc,vec3(12.9898,78.233,37.719)))*43758.5453)*.9+ig*.1;}\n#endif\nif(ig>=vLod.x||ig<vLod.y)discard;}\n#endif\n';
C.emissivemap_fragment+=`
#if defined(USE_FOG)&&!defined(NO_SNOW)
// snow lies on whatever faces up, and thinner the steeper it gets
if(vSnw>.03){vec3 wn=normalize(normal*mat3(viewMatrix));vec2 sp=vFogW.xz+vFogW.y*.37;float n1=texture2D(tNz,sp*.19).r,n2=texture2D(tNz,sp*.83+.4).g;
#ifdef USE_ALPHATEST
snC=smoothstep(.36,.7,wn.y*.3+.42+(n1-.5)*.45+(n2-.5)*.95);
#else
snC=smoothstep(.3,.55,wn.y+(n1-.5)*.35+(n2-.5)*.3);
#endif
snC*=smoothstep(.12,.6,vSnw);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.92)*(.9+.2*n2),snC*.94);}
#endif
`;
C.fog_pars_fragment=`#ifdef USE_FOG
varying float vSnw;float snC=0.;
uniform vec3 fogColor;uniform float fogDensity;varying vec3 vFogW;flat varying vec2 vLod;uniform vec3 uSunDir;uniform vec3 uSunFog;uniform vec4 uFogH;
uniform sampler2D tShade,tNz,tLamp;uniform vec4 uShade,uShN,uCl,uLamp;uniform float uTimeF;
// every lamp and torch in the place, in one picture: colour, and how high up the light hangs
vec3 lampAt(vec3 w,float ny){if(uLamp.w<.01)return vec3(0.);vec2 uv=(w.xz-uLamp.xy)/uLamp.z+.5;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return vec3(0.);vec4 l=texture2D(tLamp,uv);float s=dot(l.rgb,vec3(1.));if(s<.004)return vec3(0.);float h=l.a/s-w.y;float v=h<0.?1./(1.+h*h*.5):1./(1.+pow(max(h-3.,0.),2.)*.12);float nd=.62+.38*ny*clamp(h*.6,-1.,1.);return l.rgb*v*nd*uLamp.w*(.94+.09*sin(uTimeF*9.+w.x*.05+sin(uTimeF*5.3)*2.));}
float cloudShade(vec3 w){vec2 p=(w.xz-uSunDir.xz/max(uSunDir.y,.22)*(420.-w.y))*.00052+uCl.yz;float n=texture2D(tNz,p).r*.62+texture2D(tNz,p*2.7+.3).g*.38;return 1.-smoothstep(.62-uCl.x*.34,.86-uCl.x*.3,n)*.72*uCl.w;}
float landShade(vec3 w,float near){vec2 uv=w.xz/uShade.x+.5;if(uShade.y<.5||uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return 1.;vec2 h=texture2D(tShade,uv).rg;float a=smoothstep(-1.6,2.2,w.y-h.r),b=smoothstep(-2.4,2.8,w.y-h.g);return mix(b,a,near)*cloudShade(w);}
vec3 applyFog(vec3 col,vec3 w){vec3 d=w-cameraPosition;float L=length(d);vec3 rd=d/max(L,.001);float b=uFogH.y,y=rd.y;
 float t=abs(y*b*L)<1e-3?L:(1.-exp(-L*y*b))/(y*b);float f=1.-exp(-uFogH.x*exp(-max(cameraPosition.y,0.)*b)*t-uFogH.z*L);
 float s=pow(max(dot(rd,uSunDir),0.),6.);return mix(col,mix(fogColor,uSunFog,s*.75),clamp(f,0.,1.));}
#endif`;
C.fog_fragment='#ifdef USE_FOG\ngl_FragColor.rgb=applyFog(gl_FragColor.rgb,vFogW);\n#endif';
export const baseUniforms=sh=>{Object.assign(sh.uniforms,{uTime:U.uTime,uSunDir:U.uSunDir,uSunFog:U.uSunFog,uFogH:U.uFogH,uWind:U.uWind,uHero:U.uHero,tShade:U.tShade,uShade:U.uShade,uShN:U.uShN,tNz:U.tNz,uCl:U.uCl,tLamp:U.tLamp,uLamp:U.uLamp,uTimeF:U.uTime,tBio:U.tBio,uBio:U.uBio,uBlow:U.uBlow})};
THREE.Material.prototype.onBeforeCompile=baseUniforms;
export const patch=(mat,key,fn)=>{mat.onBeforeCompile=sh=>{baseUniforms(sh);fn(sh)};mat.customProgramCacheKey=()=>key;return mat};

// Small canvas-made textures
export function canvasTex(w,h,draw,opt={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=opt.linear?THREE.NoColorSpace:THREE.SRGBColorSpace;if(opt.repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
