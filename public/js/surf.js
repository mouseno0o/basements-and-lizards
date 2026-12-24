// Surface detail painted by the graphics card once at start-up: soil, rock, stone, sand, gravel, wood, cloth.
// Every code-made thing in the world wears these, and the ground mixes them so that no patch repeats.
import {THREE,patch} from './util.js';
export const SURF={turf:0,earth:1,rock:2,stone:3,sand:4,gravel:5,wood:6,cloth:7,moss:8,litter:9,snow:10};
// scanned ground (ambientCG and cc0textures.com, CC0) stands in for the painted layers of the same number
const PHOTO={0:'turf',1:'dirt',2:'rock',4:'sand',5:'stones',8:'moss',9:'litter'};
const NOISE=`
vec3 H(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float N(vec2 p,vec2 r){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(H(mod(i,r)).x,H(mod(i+vec2(1,0),r)).x,f.x),mix(H(mod(i+vec2(0,1),r)).x,H(mod(i+vec2(1,1),r)).x,f.x),f.y);}
float F(vec2 p,vec2 r){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*N(p,r);p=p*2.+vec2(0.);r*=2.;a*=.5;}return s/.97;}
float Rg(vec2 p,vec2 r){float a=.5,s=0.;for(int i=0;i<6;i++){float n=1.-abs(N(p,r)*2.-1.);s+=a*n*n;p*=2.;r*=2.;a*=.5;}return s;}
vec4 Vo(vec2 p,vec2 r,float j){vec2 n=floor(p),f=p-n,mr=vec2(0.),mg=vec2(0.);float md=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=.5+(H(mod(n+g,r)).xy-.5)*j,d=g+o-f;float q=dot(d,d);if(q<md){md=q;mr=d;mg=g;}}float e=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=mg+vec2(x,y),o=.5+(H(mod(n+g,r)).xy-.5)*j,d=g+o-f;if(dot(mr-d,mr-d)>1e-4)e=min(e,dot(.5*(mr+d),normalize(d-mr)));}vec2 c=mod(n+mg,r);return vec4(e,sqrt(md),c);}`;
const LAYERS=[
// turf: short strokes lying every way over crumbly soil
`float b=0.;for(int i=0;i<4;i++){float a=float(i);vec2 q=i==0?u:i==1?u.yx:i==2?vec2(u.x+u.y,u.y-u.x):vec2(u.x+2.*u.y,u.y*1.-2.*u.x);b=max(b,N(q*vec2(96.,16.)+a*7.,vec2(96.,16.))*(.7+.3*N(q*24.,vec2(24.))));}float f=F(u*7.,vec2(7.));v=vec3(.62+b*.52+(f-.5)*.5);h=b*.75+f*.25;`,
// earth: clods, small stones, hairline cracks
`float f=F(u*6.,vec2(6.)),g=F(u*34.,vec2(34.));vec4 k=Vo(u*26.,vec2(26.),.9);vec3 id=H(k.zw+3.);float p=step(.72,id.x)*smoothstep(.06,.3,k.x)*(1.-smoothstep(.3,.5,k.y));vec4 k2=Vo(u*5.+f*.6,vec2(5.),1.);float cr=smoothstep(.03,.0,k2.x)*smoothstep(.5,.62,f);v=vec3(.62+f*.55+(g-.5)*.5);v=mix(v,vec3(1.05,1.03,1.)*(.75+id.y*.7),p);v*=1.-cr*.45;h=.25+f*.35+g*.2+p*.4-cr*.3;`,
// rock: ridges, planes and cracks
`float w=F(u*4.,vec2(4.));float r=Rg(u*3.,vec2(3.)),r2=Rg(u*11.,vec2(11.));vec4 k=Vo(u*4.+w*.9,vec2(4.),1.);vec4 k3=Vo(u*13.+w*2.,vec2(13.),1.);float cr=smoothstep(.045,.0,k.x),c3=smoothstep(.04,.0,k3.x);vec3 id=H(k3.zw);v=vec3(.45+r*.5+(r2-.4)*.35+(id.x-.5)*.16);v*=1.-cr*.5-c3*.18;h=r*.7+r2*.25-cr*.5-c3*.2+id.x*.12;`,
// stone: pitted, speckled, close up
`float f=F(u*5.,vec2(5.)),g=N(u*170.,vec2(170.)),g2=N(u*90.,vec2(90.));vec4 k=Vo(u*30.,vec2(30.),1.);vec3 id=H(k.zw+9.);float pit=step(.62,id.x)*smoothstep(.34*id.y+.05,.0,k.y);vec4 k2=Vo(u*3.+f*1.2,vec2(3.),1.);float cr=smoothstep(.016,.0,k2.x)*smoothstep(.42,.6,F(u*4.+3.,vec2(4.)));v=vec3(.8+(f-.5)*.55+(g-.5)*.24+(g2-.5)*.16);v*=1.-pit*.35-cr*.45;h=.55+(f-.5)*.4+(g-.5)*.12-pit*.45-cr*.5;`,
// sand: wind ripples and grains
`float f=F(u*4.,vec2(4.)),g=N(u*220.,vec2(220.));float s=sin(6.2832*(u.y*13.+f*2.6+sin(6.2832*u.x*2.)*.22));s=s*.5+.5;float amp=smoothstep(.25,.7,N(u*3.+5.,vec2(3.)));v=vec3(.9+(s-.5)*.2*amp+(g-.5)*.2+(f-.5)*.22);h=.4+s*.4*amp+g*.12;`,
// gravel: three sizes of stone, each its own colour
`vec4 a=Vo(u*13.,vec2(13.),.95),b=Vo(u*27.+3.,vec2(27.),.95),d=Vo(u*60.,vec2(60.),1.);vec3 ia=H(a.zw+1.),ib=H(b.zw+5.),id=H(d.zw+8.);float hd=smoothstep(.0,.22,d.x)*.35,hb=smoothstep(.0,.25,b.x)*(.35+.25*ib.y),ha=step(.5,ia.z)*smoothstep(.02,.3,a.x)*(.7+.3*ia.y);vec3 t1=mix(vec3(1.1,.98,.86),vec3(.9,.98,1.08),id.x)*(.55+id.y*.6)*(.35+.65*smoothstep(.0,.16,d.x)),t2=mix(vec3(1.12,.99,.85),vec3(.88,.97,1.08),ib.x)*(.6+ib.z*.65),t3=mix(vec3(1.1,1.,.88),vec3(.92,.98,1.05),ia.x)*(.7+ia.y*.6);h=hd;v=t1;if(hb>h){v=t2*(.6+.4*smoothstep(.0,.2,b.x));h=hb;}if(ha>h){v=t3*(.55+.45*smoothstep(.0,.25,a.x));h=ha;}float g=N(u*200.,vec2(200.));v*=.9+g*.2;`,
// wood: long grain, pores, a knot here and there
`float w=F(u*vec2(3.,5.),vec2(3.,5.));vec4 k=Vo(u*vec2(2.,4.),vec2(2.,4.),.8);float kn=exp(-k.y*k.y*26.);float y=u.y+w*.035+kn*.03;float g=N(vec2(u.x*5.,y*46.),vec2(5.,46.)),g2=N(vec2(u.x*9.,y*120.),vec2(9.,120.)),p=N(vec2(u.x*22.,u.y*230.),vec2(22.,230.));float ring=sin(k.y*70.)*.5+.5;v=vec3(.66+g*.38+(g2-.5)*.34+(w-.5)*.35)*vec3(1.,.99,.97);v*=1.-smoothstep(.72,.9,p)*.3;v=mix(v,vec3(.62,.58,.54)*(.75+ring*.4),smoothstep(.35,.8,kn));float ck=smoothstep(.93,1.,N(vec2(u.x*3.,y*30.)+4.,vec2(3.,30.)));v*=1.-ck*.5;h=.3+g*.45+g2*.25-ck*.5;`,
// cloth: warp and weft
`vec2 q=u*56.;float ck=mod(floor(q.x)+floor(q.y),2.);vec2 f=fract(q)-.5;float a=1.-pow(abs(f.x)*2.,3.),b=1.-pow(abs(f.y)*2.,3.);float t=ck>.5?a:b;float f2=F(u*6.,vec2(6.)),s=N(u*vec2(56.,7.),vec2(56.,7.)),s2=N(u*vec2(7.,56.),vec2(7.,56.));v=vec3(.72+t*.24+(f2-.5)*.32+(s-.5)*.14+(s2-.5)*.14);h=.2+t*.6+f2*.2;`,
`v=vec3(1.);`,`v=vec3(1.);`,
// snow: soft drifts, a crust with sparkling grain
`float f=F(u*3.,vec2(3.)),g=F(u*22.,vec2(22.)),k=N(u*240.,vec2(240.)),d=F(vec2(u.x*3.+f*1.4,u.y*9.),vec2(3.,9.));v=vec3(.94+(f-.5)*.1+(g-.5)*.08+(k-.5)*.07);h=.3+f*.35+d*.3+g*.14;`];
let tex=null;
const picture=n=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('picture '+n));i.src=new URL('../assets/tex/'+n,import.meta.url).href});
export async function makeSurf(ren,S=1024){if(tex)return tex;const L=LAYERS.length,d=new Uint8Array(S*S*4*L),nd=new Uint8Array(S*S*4*L),cv=document.createElement('canvas');cv.width=cv.height=S;const cx=cv.getContext('2d',{willReadFrequently:true}),px=i=>{cx.drawImage(i,0,0,S,S);return cx.getImageData(0,0,S,S).data};
  const pics=await Promise.all(Object.entries(PHOTO).map(async([i,n])=>[+i,await picture(n+'_c.jpg'),await picture(n+'_n.jpg')])),got=new Set(pics.map(p=>p[0]));
  // every layer averages to exactly 1 so that it only adds texture and never changes the colour
  const level=(b,i)=>{const av=[0,0,0];for(let k=0;k<b.length;k+=16)for(let c=0;c<3;c++)av[c]+=b[k+c];const f=av.map(a=>127.5/Math.max(1,a/(S*S/4)));for(let k=0;k<b.length;k+=4)for(let c=0;c<3;c++){const v=b[k+c]*f[c];b[k+c]=v>255?255:v}d.set(b,i*S*S*4)};
  for(const [i,c,n] of pics){const a=new Uint8Array(px(c)),q=px(n),o=i*S*S*4;for(let k=0;k<a.length;k+=4){a[k+3]=q[k+2];nd[o+k]=q[k];nd[o+k+1]=255-q[k+1];nd[o+k+2]=q[k+2];nd[o+k+3]=255}level(a,i)}
  const rt=new THREE.WebGLRenderTarget(S,S,{depthBuffer:false,generateMipmaps:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});const sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));q.frustumCulled=false;sc.add(q);const old=ren.getRenderTarget();
  LAYERS.forEach((src,i)=>{if(got.has(i))return;const m=q.material=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,vertexShader:'in vec3 position;out vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;in vec2 vU;out vec4 o;${NOISE}\nvoid main(){vec2 u=vU;vec3 v=vec3(1.);float h=.5;${src}\no=vec4(clamp(v*.5,0.,1.),clamp(h,0.,1.));}`});ren.setRenderTarget(rt);ren.render(sc,cam);const b=new Uint8Array(S*S*4);ren.readRenderTargetPixels(rt,0,0,S,S,b);level(b,i);m.dispose();
    const o=i*S*S*4,M=S-1,K=S/1024*5;for(let y=0;y<S;y++)for(let x=0;x<S;x++){const a=(yy,xx)=>b[((yy&M)*S+(xx&M))*4+3]/255;const dx=(a(y,x-1)-a(y,x+1))*K,dy=(a(y-1,x)-a(y+1,x))*K,l=1/Math.sqrt(1+dx*dx+dy*dy),k=o+(y*S+x)*4;nd[k]=dx*l*127+128;nd[k+1]=dy*l*127+128;nd[k+2]=b[(y*S+x)*4+3];nd[k+3]=255}});
  ren.setRenderTarget(old);rt.dispose();q.geometry.dispose();const mk=a=>{const t=new THREE.DataArrayTexture(a,S,S,L);t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(S>=1024?8:S>=512?4:2,ren.capabilities.getMaxAnisotropy());t.needsUpdate=true;t.onUpdate=()=>{t.image={data:null,width:S,height:S,depth:L};t.onUpdate=null};return t};tex=mk(d);uSurf.value=tex;uSurfN.value=mk(nd);return tex}
export const uSurfN={value:null};
export const uSurf={value:null};
export const surfTex=()=>tex;

// uv in metres, u along the longest side: planks get their grain the right way round
let salt=0;
export function grainUV(g,sx=1,sy=1,sz=1){const p=g.attributes.position,n=g.attributes.normal,c=p.count,u=new Float32Array(c*2);g.computeBoundingBox();const b=g.boundingBox,S=[(b.max.x-b.min.x)*sx,(b.max.y-b.min.y)*sy,(b.max.z-b.min.z)*sz],L=S[0]>=S[1]&&S[0]>=S[2]?0:S[1]>=S[2]?1:2,s=[sx,sy,sz],o1=(salt=(salt*16807+11)%2147483647)/2147483647*7,o2=(salt=(salt*16807+11)%2147483647)/2147483647*7;const round=/Cylinder|Cone|Lathe|Capsule|Tube/.test(g.type)&&g.attributes.uv,q=g.attributes.uv,per=round?Math.PI*Math.max(S[0],S[2]):0;
  for(let i=0;i<c;i++){const P=[p.getX(i)*s[0],p.getY(i)*s[1],p.getZ(i)*s[2]],A=[Math.abs(n?n.getX(i):0),Math.abs(n?n.getY(i):1),Math.abs(n?n.getZ(i):0)];let a,v;if(round&&A[1]<.8){a=P[1];v=q.getX(i)*per}else{const m=A[0]>A[1]&&A[0]>=A[2]?0:A[1]>=A[2]?1:2;const k=[0,1,2].filter(j=>j!=m);if(k[0]==L){a=P[k[0]];v=P[k[1]]}else if(k[1]==L){a=P[k[1]];v=P[k[0]]}else{a=P[k[0]];v=P[k[1]]}}u[i*2]=a+o1;u[i*2+1]=v+o2}return u}

const GRAIN_V=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vGr;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGr=uv;')};
// slopes come from the small-to-large copies of the relief picture, so stone far away or seen edge-on stays calm
const BUMP=`vec2 slo(vec4 t){vec2 n=(t.xy*255.-128.)/127.;return -102.4*n/sqrt(max(1.-dot(n,n),.05));}vec3 bumpN(vec3 vp,vec3 n,vec2 dh,float fd){vec3 a=normalize(dFdx(vp)),b=normalize(dFdy(vp));vec3 sx=dFdx(vp),sy=dFdy(vp);vec3 r1=cross(sy,n),r2=cross(n,sx);float dt=dot(sx,r1)*fd;vec3 g=sign(dt)*(dh.x*r1+dh.y*r2);return normalize(abs(dt)*n-g);}`;
// kind: 'any' reads the colour (browns become timber, everything else stone), or a fixed layer
export function grained(mat,key,{layer=null,scale=1,amt=1,bump=.012,rough=0}={}){return patch(mat,'grain-'+key,sh=>{sh.uniforms.tSurf=uSurf;sh.uniforms.tSurfN=uSurfN;GRAIN_V(sh);
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray tSurf,tSurfN;varying vec2 vGr;float gH;vec3 gU;\n${BUMP}`)
   .replace('#include <color_fragment>',`#include <color_fragment>\n{vec4 g;${layer==null?`float mx=max(vColor.r,max(vColor.g,vColor.b)),mn=min(vColor.r,min(vColor.g,vColor.b));float wd=step(vColor.g*1.04,vColor.r)*step(vColor.b,vColor.g)*step(.5,(mx-mn)/max(mx,.001));gU=wd>.5?vec3(vGr*vec2(.42,.9),6.):vec3(vGr*.62,3.);g=wd>.5?texture(tSurf,vec3(vGr*vec2(.42,.9),6.)):texture(tSurf,vec3(vGr*.62,3.));`:`gU=vec3(vGr*${scale.toFixed(3)},${layer}.);g=texture(tSurf,gU);`}diffuseColor.rgb*=mix(vec3(1.),g.rgb*2.,${amt.toFixed(2)}${layer==7?'*(1.-smoothstep(.006,.02,max(fwidth(vGr.x),fwidth(vGr.y))))':''});gH=g.a;}`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(.5-gH)*${rough.toFixed(2)},.05,1.);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n{float fd=smoothstep(26.,5.,length(vViewPosition));vec2 ux=dFdx(vGr),uy=dFdy(vGr),gk=gU.z>5.5&&gU.z<6.5&&${layer==null}?vec2(.42,.9):vec2(${layer==null?'.62':scale.toFixed(3)});if(fd>0.){vec2 sl=slo(textureGrad(tSurfN,gU,ux*gk,uy*gk));normal=bumpN(-vViewPosition,normal,vec2(dot(sl,ux*gk),dot(sl,uy*gk))*${bump.toFixed(4)}*fd${layer==7?'*(1.-smoothstep(.004,.014,max(fwidth(vGr.x),fwidth(vGr.y))))':''},faceDirection);}}`)})}
// the same for models that only carry a colour picture: laid on from three sides, in metres
export function grainedTri(mat,key,{layer=null,scale=.7,amt=.75,bump=.012}={}){return patch(mat,'gtri-'+key,sh=>{sh.uniforms.tSurf=uSurf;sh.uniforms.tSurfN=uSurfN;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP,vON;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vON=normal;\n#ifdef USE_INSTANCING\nvOP*=length(instanceMatrix[0].xyz);vOP+=fract(instanceMatrix[3].xzx*.37)*3.;\n#endif');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray tSurf,tSurfN;varying vec3 vOP,vON;float gH,gL;vec2 gK;vec3 gB;\n${BUMP}\nvec2 triS(vec2 p,float w,vec2 x,vec2 y){if(w<.02)return vec2(0.);vec2 s=slo(textureGrad(tSurfN,vec3(p,gL),x,y))*w;return vec2(dot(s,x),dot(s,y));}`)
   .replace('#include <color_fragment>',`#include <color_fragment>\n{vec3 b=pow(abs(normalize(vON)),vec3(4.));b/=b.x+b.y+b.z;vec3 cc=diffuseColor.rgb,P=vOP;float mx=max(cc.r,max(cc.g,cc.b)),mn=min(cc.r,min(cc.g,cc.b)),L=${layer==null?'step(cc.g*1.04,cc.r)*step(cc.b,cc.g)*step(.45,(mx-mn)/max(mx,.001))>.5?6.:3.':layer+'.'};vec2 k=L>5.5?vec2(.45,1.05):vec2(${scale.toFixed(2)});vec4 g=texture(tSurf,vec3((L>5.5?P.yx:P.xy)*k,L))*b.z+texture(tSurf,vec3((L>5.5?P.yz:P.zy)*k,L))*b.x+texture(tSurf,vec3(P.xz*k,L))*b.y;diffuseColor.rgb*=mix(vec3(1.),g.rgb*2.,${amt.toFixed(2)});gH=g.a;gL=L;gK=k;gB=b;}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n{float fd=smoothstep(30.,6.,length(vViewPosition));vec3 Px=dFdx(vOP),Py=dFdy(vOP);if(fd>0.){bool wd=gL>5.5;vec2 dh=triS((wd?vOP.yx:vOP.xy)*gK,gB.z,(wd?Px.yx:Px.xy)*gK,(wd?Py.yx:Py.xy)*gK)+triS((wd?vOP.yz:vOP.zy)*gK,gB.x,(wd?Px.yz:Px.zy)*gK,(wd?Py.yz:Py.zy)*gK)+triS(vOP.xz*gK,gB.y,Px.xz*gK,Py.xz*gK);normal=bumpN(-vViewPosition,normal,dh*${bump.toFixed(4)}*fd,faceDirection);}}`)})}
// weather on walls: broad stains, runs under sills, damp and moss where they meet the ground
export function weathered(mat,key){mat.userData.weather=1;return patch(mat,'weather',sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec4 vWe;').replace('#include <project_vertex>',`#include <project_vertex>\n{vec4 q=vec4(transformed,1.);vec3 o=modelMatrix[3].xyz;\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;o=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;\n#endif\nq=modelMatrix*q;
#ifdef USE_INSTANCING
vWe=vec4(q.xyz,q.y-o.y);
#else
vWe=vec4(q.xyz,99.);
#endif
}`);
  sh.uniforms.tSurf=uSurf;sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray tSurf;varying vec4 vWe;')
   .replace('#include <color_fragment>',`#include <color_fragment>\n{vec3 W=vWe.xyz;float a=texture(tSurf,vec3(vec2(W.x+W.z*.83,W.y*.8)*.043,2.)).a,b=texture(tSurf,vec3(vec2(W.x-W.z*.9,W.y*.12)*.31,1.)).a,d=texture(tSurf,vec3(vec2(W.x+W.z,W.y)*.45,3.)).r*2.;float st=smoothstep(.42,.75,b);diffuseColor.rgb*=(.8+.42*a)*(1.-.16*st)*mix(1.,d,.55);float lo=1.-smoothstep(-.1,1.1+a*.9,vWe.w);lo*=step(-3.,vWe.w);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.62,.42),lo*.65);}`)})}
