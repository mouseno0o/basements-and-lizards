// Height-field terrain drawn on the GPU as nested grids, plus GPU-placed grass and water.
import {THREE,U,patch,baseUniforms,clamp,noise,fbm,ridged,rng} from './util.js';
import {surfTex,uSurfN} from './surf.js';

// plain random numbers in a picture: one look-up in place of a page of arithmetic
let WH;const white=()=>{if(WH)return WH;const r=rng(4242),d=new Uint8Array(256*256*4);for(let i=0;i<d.length;i++)d[i]=r()*256;WH=new THREE.DataTexture(d,256,256,THREE.RGBAFormat);WH.wrapS=WH.wrapT=THREE.RepeatWrapping;WH.magFilter=WH.minFilter=THREE.LinearFilter;WH.needsUpdate=true;return WH};
const NG=96; // cells per side of each nested grid
let gridGeo;
function getGrid(){if(gridGeo)return gridGeo;const g=new THREE.BufferGeometry(),p=[],ix=[];for(let j=0;j<=NG;j++)for(let i=0;i<=NG;i++)p.push(i-NG/2,0,j-NG/2);
  for(let j=0;j<NG;j++)for(let i=0;i<NG;i++){const a=j*(NG+1)+i,b=a+1,c=a+NG+1,d=c+1;(i+j)&1?ix.push(a,c,b,b,c,d):ix.push(a,c,d,a,d,b)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3==1?1:0),3));g.setIndex(ix);return gridGeo=g}

export class Terrain{
  // size: metres per side; res: samples per side; H: Float32Array heights
  constructor(size,res,opt={}){this.size=size;this.res=res;this.cell=size/(res-1);this.H=new Float32Array(res*res);this.col=new Uint8Array(res*res*4);this.ctl=new Uint8Array(res*res*4);this.nrm=new Uint8Array(res*res*4);this.opt=opt;this.group=new THREE.Group()}
  idx(x,z){return Math.round((z/this.size+.5)*(this.res-1))*this.res+Math.round((x/this.size+.5)*(this.res-1))}
  inside(x,z){return Math.abs(x)<this.size/2-2&&Math.abs(z)<this.size/2-2}
  height(x,z){const r=this.res,fx=clamp((x/this.size+.5)*(r-1),0,r-1.001),fz=clamp((z/this.size+.5)*(r-1),0,r-1.001),i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=j*r+i,H=this.H;return (H[k]*(1-u)+H[k+1]*u)*(1-v)+(H[k+r]*(1-u)+H[k+r+1]*u)*v}
  normal(x,z,o=new THREE.Vector3()){const e=1.5;return o.set(this.height(x-e,z)-this.height(x+e,z),2*e,this.height(x,z-e)-this.height(x,z+e)).normalize()}
  slope(x,z){const e=2;return Math.hypot(this.height(x+e,z)-this.height(x-e,z),this.height(x,z+e)-this.height(x,z-e))/(2*e)}
  finalize(){const r=this.res,H=this.H,c=this.cell*2,N=this.nrm;for(let j=0;j<r;j++)for(let i=0;i<r;i++){const k=j*r+i,l=H[i?k-1:k],q=H[i<r-1?k+1:k],u=H[j?k-r:k],d=H[j<r-1?k+r:k];let nx=(l-q)/c,nz=(u-d)/c;const m=1/Math.hypot(nx,1,nz);N[k*4]=nx*m*127+128;N[k*4+1]=nz*m*127+128;if(!N[k*4+2])N[k*4+2]=255;N[k*4+3]=this.grv?this.grv[k]:0}}
  shade(x,z,rad,amt){const r=this.res,ci=(x/this.size+.5)*(r-1),cj=(z/this.size+.5)*(r-1),R=rad/this.cell;for(let j=Math.max(0,Math.ceil(cj-R));j<=Math.min(r-1,cj+R);j++)for(let i=Math.max(0,Math.ceil(ci-R));i<=Math.min(r-1,ci+R);i++){const d=Math.hypot(i-ci,j-cj)/R;if(d<1){const k=(j*r+i)*4+2;this.nrm[k]=Math.max(70,(this.nrm[k]||255)-amt*(1-d)*255)}}}
  build(){const r=this.res,tex=(a,fmt,type,lin,srgb)=>{const t=new THREE.DataTexture(a,r,r,fmt,type);t.magFilter=t.minFilter=lin?THREE.LinearFilter:THREE.NearestFilter;if(lin){t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4}if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
    this.tH=tex(this.H,THREE.RedFormat,THREE.FloatType,false);this.tC=tex(this.col,THREE.RGBAFormat,THREE.UnsignedByteType,true,true);this.tK=tex(this.ctl,THREE.RGBAFormat,THREE.UnsignedByteType,true);this.tN=tex(this.nrm,THREE.RGBAFormat,THREE.UnsignedByteType,true);
    /* r: signed distance from the middle of a road, g: is there a road */const rt=this.rut||new Uint8Array(4);this.tR=new THREE.DataTexture(rt,this.rut?r:1,this.rut?r:1,THREE.RGBAFormat);this.tR.magFilter=this.tR.minFilter=THREE.LinearFilter;this.tR.needsUpdate=true;const pv=[...(this.opt.pave||[])];while(pv.length<10)pv.push([1e6,1e6,0,3,'#77736b']);
    this.u={tH:{value:this.tH},tC:{value:this.tC},tK:{value:this.tK},tN:{value:this.tN},tD:{value:surfTex()},tDn:uSurfN,tWh:{value:white()},tR:{value:this.tR},uPl:{value:pv.map(p=>new THREE.Vector4(p[0],p[1],p[2],p[3]))},uPc:{value:pv.map(p=>new THREE.Color(p[4]))},uSize:{value:new THREE.Vector2(this.size,r)},uRock:{value:new THREE.Color(this.opt.rock||'#77736b')},uGlowC:{value:new THREE.Color(this.opt.glow||'#000000')}};
    this.levels=[];const n=this.opt.levels||6;
    for(let l=0;l<n;l++){const m=new THREE.MeshStandardMaterial({roughness:.96,metalness:0});m.defines.NO_SNOW=1;const uo={value:new THREE.Vector3()},ui={value:new THREE.Vector3(0,0,-1)};
      patch(m,'terrain',sh=>{Object.assign(sh.uniforms,this.u,{uO:uo,uIn:ui});
        sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>\n${HEIGHT_GLSL}\nuniform vec3 uO;varying vec2 vW;`)
          .replace('#include <begin_vertex>',`vec2 gp=position.xz;float mm=smoothstep(.72,.94,max(abs(gp.x),abs(gp.y))/${(NG/2).toFixed(1)});vec2 od=abs(mod(gp,2.));vec2 wp=uO.xy+(gp-od*mm)*uO.z;vW=wp;vec3 transformed=vec3(wp.x,hAt(wp),wp.y);`);
        sh.fragmentShader='#undef USE_ENVMAP\n'+sh.fragmentShader.replace('#include <common>',`#include <common>\nprecision highp sampler2DArray;varying vec2 vW;uniform vec3 uIn;uniform sampler2D tC,tK,tN,tR,tWh;uniform sampler2DArray tD,tDn;uniform vec2 uSize;uniform vec3 uRock,uGlowC;uniform float uTime;uniform vec4 uBlow;uniform vec4 uPl[10];uniform vec3 uPc[10];vec3 gN;float gRock,gWet;vec2 kA,kB;float kF,gK=0.;
vec3 H3(vec2 p){return texelFetch(tWh,ivec2(floor(p+.5))&255,0).xyz;}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(tWh,(i+f+.5)/256.,0.).x;}
// the same picture laid down with a different shift every few metres, so it never lines up with itself
vec4 sto(float l,vec2 p){vec2 dx=dFdx(p),dy=dFdy(p);if(kF<.2)return textureGrad(tD,vec3(p+kA,l),dx,dy);if(kF>.8)return textureGrad(tD,vec3(p.yx*vec2(1.,-1.)+kB,l),vec2(dx.y,-dx.x),vec2(dy.y,-dy.x));vec4 a=textureGrad(tD,vec3(p+kA,l),dx,dy),b=textureGrad(tD,vec3(p.yx*vec2(1.,-1.)+kB,l),vec2(dx.y,-dx.x),vec2(dy.y,-dy.x));return mix(a,b,smoothstep(.2,.8,kF+(b.a-a.a)*.35*(1.-abs(kF*2.-1.))));}
vec2 nto(float l,vec2 p){vec2 dx=dFdx(p),dy=dFdy(p);if(kF<.22)return textureGrad(tDn,vec3(p+kA,l),dx,dy).rg*2.-1.;vec2 a=textureGrad(tDn,vec3(p+kA,l),dx,dy).rg*2.-1.,b=textureGrad(tDn,vec3(p.yx*vec2(1.,-1.)+kB,l),vec2(dx.y,-dx.x),vec2(dy.y,-dy.x)).rg*2.-1.;return mix(a,vec2(-b.y,b.x),smoothstep(.25,.75,kF));}
vec4 dt(float l,vec2 p){vec4 a=sto(l,p*.27);float b=gK<1.?mix(texture(tD,vec3(p.yx*.037+.31,l)).r,.5,gK):.5;return vec4(a.rgb*b*4.,a.a);}
// irregular stones: distance to the joint, an id, and which way the joint lies
void pvV(vec2 p,out float e,out vec3 id,out vec2 dir){vec2 n=floor(p),f=p-n,mg=vec2(0.),mr=vec2(0.);float md=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+.5+(H3(n+g).xy-.5)*.78-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}e=9.;dir=vec2(0.);for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){if(abs(i)+abs(j)==4)continue;vec2 g=mg+vec2(i,j),r=g+.5+(H3(n+g).xy-.5)*.78-f;if(dot(mr-r,mr-r)>1e-4){vec2 q=normalize(r-mr);float d=dot(.5*(mr+r),q);if(d<e){e=d;dir=q;}}}id=H3(n+mg+17.);}
// stones laid in courses; q.x counts stones along the course, q.y counts courses, s is the size of one in metres
void pvS(vec2 q,vec2 s,out float e,out vec3 id,out vec2 dir){float r=floor(q.y);float x=q.x+H3(vec2(r,3.)).x;float c=floor(x),f=x-c;float a=(H3(vec2(c,r)).y-.5)*.34,b=1.+(H3(vec2(c+1.,r)).y-.5)*.34;if(f<a){c-=1.;b=a+0.;f+=1.;b=1.+a;a=(H3(vec2(c,r)).y-.5)*.34;}else if(f>b){c+=1.;f-=1.;a=b-1.;b=1.+(H3(vec2(c+1.,r)).y-.5)*.34;}float y=q.y-r;vec4 d=vec4((f-a)*s.x,(b-f)*s.x,y*s.y,(1.-y)*s.y);e=min(min(d.x,d.y),min(d.z,d.w));dir=e==d.x?vec2(-1,0):e==d.y?vec2(1,0):e==d.z?vec2(0,-1):vec2(0,1);id=H3(vec2(c+31.,r+7.));}
void pvH(vec2 p,out float e,out vec3 id,out vec2 dir){const vec2 s=vec2(1.,1.7320508);vec4 hC=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 h=vec4(p-hC.xy*s,p-(hC.zw+.5)*s);vec4 k=dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,hC.xy):vec4(h.zw,hC.zw+.5);vec2 q=abs(k.xy);float a=q.x,b=dot(q,s*.5);e=.5-max(a,b);dir=sign(k.xy+1e-5)*(a>b?vec2(1,0):s*.5);id=H3(k.zw*2.+5.);}`)
          .replace('#include <map_fragment>',`if(max(abs(vW.x-uIn.x),abs(vW.y-uIn.y))<uIn.z)discard;
 vec2 tuv=vW/uSize.x+.5;tuv=(tuv*(uSize.y-1.)+.5)/uSize.y;vec4 nt=texture2D(tN,tuv),ct=texture2D(tK,tuv);vec3 base=texture2D(tC,tuv).rgb,rr=texture2D(tR,tuv).rgb;
 {float k=vn(vW*.17+3.)*7.;float i=floor(k);kF=k-i;kA=H3(vec2(i,1.)).xy*7.;kB=H3(vec2(i+1.,1.)).yx*7.;if(mod(i,2.)>.5){vec2 t=kA;kA=H3(vec2(i+1.,1.)).yx*7.;kB=H3(vec2(i,1.)).xy*7.;kF=1.-kF;}}
 float far=length(vFogW-cameraPosition);gK=smoothstep(110.,380.,far);float m1=vn(vW*.09),m2=vn(vW*.43+7.),m3=vn(vW*1.7+3.),lum=dot(base,vec3(.33));gWet=0.;
 vec2 nn=nt.rg*2.-1.;gN=normalize(vec3(nn.x,sqrt(max(.02,1.-dot(nn,nn))),nn.y));float sl=1.-gN.y;vec2 pn=vec2(0.);
 float cr0=ct.g,snow=smoothstep(.5,.68,lum)*ct.a,sL=snow>.5?10.:4.,gM=smoothstep(.49,.61,m1*.6+m2*.5),gL=gM>.5?8.:0.,near=1.-smoothstep(30.,58.,far),lit=smoothstep(.93,.6,nt.b+(m2-.5)*.22)*(1.-ct.a);
 vec4 dg=vec4(1.);if(ct.a<.98){dg=dt(gL,vW);if(gM>.02&&gM<.98)dg=mix(dg,dt(8.-gL,vW),gL>4.?1.-gM:gM);}if(ct.a>.02){vec4 dx=dt(sL,vW);/* sand runs into snow over a stride or two */if(snow>.03&&snow<.97)dx=mix(dt(sL>5.?4.:10.,vW),dx,sL>5.?snow:1.-snow);dg=mix(dg,dx,ct.a);}vec4 dd=vec4(vec3(1.),dg.a);if(m2*.6+m1*.5>.46&&ct.a<.98||ct.r>.015||cr0>.03)dd=dt(1.,vW*1.15);
 // --- grass, with trodden patches
 dg.rgb=mix(vec3(1.),dg.rgb,mix(1.,.55,smoothstep(.12,.5,lum))*(1.-.6*smoothstep(40.,160.,far)));vec3 soil=mix(vec3(.225,.158,.10),base,.25);
 vec3 c=base*dg.rgb*(.86+.28*m1);float lw=0.;if(lit>.01){vec4 dl=dt(9.,vW*1.1);lw=smoothstep(.25,.7,lit*.9+(dl.a-.5)*.7);c=mix(c,mix(vec3(.17,.125,.075),base,.22)*dl.rgb*1.15,lw*.85);dg.a=mix(dg.a,dl.a,lw);}float bare=smoothstep(.6,.78,m2*.6+m1*.5+(dd.a-.5)*.25)*(1.-ct.a)*.8;c=mix(c,soil*dd.rgb*1.05,bare);float bh=mix(dg.a,dd.a,bare);
 // --- cliffs: sampled from three sides, with beds of harder and softer stone
 float rk=smoothstep(.2,.36,sl+(dg.a-.5)*.14+(m2-.5)*.07)*(1.-ct.a*.55);
 // --- roads
 float pw=smoothstep(.3,.6,ct.r+(dd.a-.5)*.35+(m2-.5)*.2);float cr=ct.g,gw=0.,pave0=smoothstep(.2,.55,cr);vec4 dv=vec4(.5);
 c=mix(c,soil*dd.rgb,pw);bh=mix(bh,dd.a,pw);
 if(nt.a>.02){dv=sto(5.,vW*.34);float v2=texture(tD,vec3(vW.yx*.11+.2,5.)).g*2.;gw=smoothstep(.34,.66,nt.a+(dv.a-.45)*.42+(m2-.5)*.3)*(1.-rk);vec3 gc=mix(vec3(.30,.272,.232),base,.16)*mix(dv.rgb*2.,vec3(.98)*v2,smoothstep(26.,90.,far)*.7)*(.84+.32*m1);c=mix(c,gc,gw);bh=mix(bh,dv.a*1.25,gw);}
 // wheels have worn two tracks into every road, and grass has come back between them
 float rm=rr.g*(1.-smoothstep(.12,.35,cr));if(rm>.3){float sd=(rr.r*2.-1.)*6.+(vn(vW*.21)-.5)*.55,ad=abs(sd);rm=smoothstep(.3,.8,rm);float tr=exp(-pow((ad-.86)/.24,2.))*rm*(.55+.6*m1),mid=smoothstep(.5,.22,ad+(m3-.5)*.35)*rm*smoothstep(.38,.62,m2*.7+m1*.4)*smoothstep(.02,.2,ct.b+.25*step(ct.a,.5));c=mix(c,soil*dd.rgb*.72,tr*.85);c=mix(c,base*dg.rgb*.92,mid*.8);bh=mix(bh,dd.a*.5,tr*.8);bh=mix(bh,dg.a+.35,mid);pn+=vec2(0.);
  float ed=smoothstep(1.35,2.3,ad)*(1.-smoothstep(2.6,3.6,ad))*rm*smoothstep(.5,.72,m3);if(ed>.01){vec4 pb=sto(5.,vW*.24);c=mix(c,vec3(.33,.31,.28)*pb.rgb*2.,ed*step(.5,pb.a));bh=mix(bh,pb.a*1.6,ed*step(.5,pb.a));}
  gWet=max(gWet,smoothstep(.62,.74,m1*.55+m2*.5+tr*.14-.0)*tr*(1.-smoothstep(.02,.06,sl))*(1.-ct.a));}
 // --- paving
 if(cr>.03){int bi=9;float bd=1e9;for(int i=0;i<10;i++){float d=distance(vW,uPl[i].xy)-uPl[i].z*.0;if(d<bd){bd=d;bi=i;}}vec4 pl=uPl[bi];vec3 pc=uPc[bi];float sty=pl.w;vec2 q=vW-pl.xy;vec2 fw=fwidth(vW);float foot=max(fw.x,fw.y),lod=smoothstep(.05,.3,foot);
  float cw=cr+(m2-.5)*.34+(m3-.5)*.14;float e=.2;vec3 id=vec3(.5);vec2 dir=vec2(0.);float rad=length(q);bool rings=rad<pl.z;vec4 dc=sto(3.,vW*.55);
  if(lod<.99){vec2 wq=vW+(vec2(vn(vW*2.3),vn(vW*2.3+9.))-.5)*.07;
   if(rings){float rw=sty>1.5?.46:.4,R=length(wq-pl.xy),ri=floor(R/rw),nS=max(6.,floor(6.2832*(ri+.5)*rw/(mod(ri,7.)<1.?.26:.58)));float an=atan(q.y,q.x)/6.2832+.5;vec2 d2;pvS(vec2(an*nS,R/rw),vec2(6.2832*(ri+.5)*rw/nS,rw),e,id,d2);vec2 er=q/max(rad,.01),et=vec2(-er.y,er.x);dir=et*d2.x+er*d2.y;id=H3(vec2(mod(floor(id.x*977.),977.),ri));if(mod(ri,7.)<1.)pc*=.72;}
   else if(sty<.5){pvV(wq*2.15,e,id,dir);e/=2.15;}
   else if(sty<1.5){vec2 cell=floor(vW/11.+vn(vW*.06)*2.);bool tn=false;vec2 a=vec2(.8,.6);vec2 w2=vec2(dot(wq,a),dot(wq,vec2(-a.y,a.x)));if(tn)w2=vec2(w2.y,-w2.x);vec2 d2;pvS(w2/vec2(.44,.27),vec2(.44,.27),e,id,d2);if(tn)d2=vec2(-d2.y,d2.x);dir=a*d2.x+vec2(-a.y,a.x)*d2.y;}
   else if(sty<2.5){pvH(wq*1.55,e,id,dir);e/=1.55;}
   else{pvV(wq*1.12,e,id,dir);e/=1.12;}}
  float jw=.008+.016*id.x+(sty>2.5?.02:0.),px=min(foot*.75,.05),up=smoothstep(jw-px*.5,jw+.032+px,e+(dc.a-.5)*.024);float hgt=.5+id.y*.5,fill=1.15-cw*1.25;float gone=step(id.z,sty>2.5?.13:.03+.06*step(.7,m1));up*=1.-gone;float vis=up*smoothstep(-.1,.14,hgt-fill);float pave=smoothstep(.28,.62,cw);
  vec3 sc=pc*(.74+.5*id.y)*mix(vec3(1.09,1.,.88),vec3(.9,.98,1.09),id.x)*mix(vec3(1.),dc.rgb*2.,.85)*(.86+.28*m1);sc*=.8+.24*smoothstep(jw,.17,e);if(id.z>.93)sc*=vec3(1.1,.86,.74);sc=mix(sc,sc*vec3(.62,.78,.42),smoothstep(.62,.86,m2*.55+m1*.5+(1.-smoothstep(.0,.12,e))*.12)*.65);
  float mo=smoothstep(.45,.7,m1*.6+m3*.45);vec3 jc=mix(vec3(.13,.106,.082),vec3(.10,.145,.05),mo)*dd.rgb;c=mix(c,jc,pave*(1.-lod));vec3 avg=pc*(.66+.26*m1)*(.92+.16*m2)*mix(vec3(1.),dc.rgb*2.,.5);c=mix(c,mix(sc,avg,lod),mix(vis,pave,lod));
  bh=mix(bh,mix(dd.a*.4,.8+hgt*.25+dc.a*.22,vis),pave*(1.-lod));gRock=0.;float rim=(1.-smoothstep(jw,jw+.085+px,e))*up*(1.-smoothstep(.02,.07,foot)*.7);{vec2 sn=near>.01?nto(3.,vW*.55):vec2(0.);pn+=(dir*rim*.62+(id.xy-.5)*.2*up+sn*.8*up*near)*pave*(1.-lod);}
  gWet=max(gWet,(smoothstep(.7,.8,m1*.62+m2*.36+(1.-up)*.1)*(sty>.5&&sty<1.5?1.:.8))*pave*(1.-smoothstep(.015,.05,sl)));gWet=max(gWet,(sty>.5&&sty<1.5?.22:.1)*vis*(1.-dc.a)*1.6*(1.-lod));}
 if(rk>.004){vec3 P=vFogW,b3=pow(abs(gN),vec3(4.));b3/=b3.x+b3.y+b3.z;b3=max(b3-.05,0.);b3/=b3.x+b3.y+b3.z;vec4 dr=vec4(0.);if(b3.y>0.)dr+=sto(2.,P.xz*.12)*b3.y;if(b3.x>0.)dr+=sto(2.,P.zy*vec2(.12,.15))*b3.x;if(b3.z>0.)dr+=sto(2.,P.xy*vec2(.12,.15)+.4)*b3.z;float m=texture(tD,vec3(vec2(P.x+P.z,P.y)*.023,2.)).r*2.;m=mix(m,1.,gK*.8);float bd=vn(vec2(P.y*.75+m1*3.2+vn(P.xz*.2)*.8,2.)),bs=vn(vec2(P.y*3.1+m1*7.,5.));vec3 rc=uRock*dr.rgb*2.*mix(1.,m,.6)*(.74+.42*bd+.16*bs)*mix(vec3(1.05,1.,.93),vec3(.95,1.,1.05),bd);rc=mix(rc,rc*vec3(.62,.76,.42),smoothstep(.55,.8,m2*.6+gN.y*.45)*.6*(1.-ct.a));dr.rgb=rc;c=mix(c,mix(rc,uRock*(.82+.3*bd),.45*smoothstep(80.,300.,far)),rk);bh=mix(bh,dr.a*1.35+bs*.12,rk);gWet*=1.-rk;if(near>.01){vec2 nx=texture(tDn,vec3(P.zy*vec2(.12,.15),2.)).rg*2.-1.,nz=texture(tDn,vec3(P.xy*vec2(.12,.15)+.4,2.)).rg*2.-1.,ny=texture(tDn,vec3(P.xz*.12,2.)).rg*2.-1.;vec3 rn=vec3(0.,nx.y,nx.x)*b3.x+vec3(nz.x,nz.y,0.)*b3.z+vec3(ny.x,0.,ny.y)*b3.y;gN=normalize(gN+rn*rk*near*1.1);}}gRock=rk;
 if(near>.01&&rk<.97){vec2 q=vec2(0.);float bw=max(bare,pw)*(1.-cr);if(pave0<.98){if(bw<.98){if(ct.a<.98)q=lw<.98?nto(gL,vW*.27):vec2(0.);if(lw>.02)q=mix(q,nto(9.,vW*.297),lw);if(ct.a>.02)q=mix(q,nto(sL,vW*.27)*(snow>.03&&snow<.97?abs(snow-.5)*2.:1.),ct.a);}if(bw>.02)q=mix(q,nto(1.,vW*.31),bw);}if(gw>.01)q=mix(q,nto(5.,vW*.34)*1.25,gw);pn+=q*near*(1.-rk)*(1.-pave0)*.85;}
 // --- wet sand by the water, puddles after rain
 float shore=smoothstep(.75,.16,vFogW.y+(m2-.5)*.4)*step(-.5,vFogW.y)*smoothstep(.3,.8,ct.a);c*=1.-.4*shore;c*=mix(vec3(1.),vec3(.42,.43,.45),gWet);
 // from far off the pictures would line up into a weave: broad drifts of light and dark take over
 if(gK>0.)c*=1.+gK*.62*(vn(vW*.024+5.)*.6+vn(vW*.0071)*.4-.5+(rk>.01?(vn(vec2(vFogW.x+vFogW.z,vFogW.y*2.6)*.06)-.5)*.55*rk:0.));
 // loose sand and powder snow snake along the ground with the wind
 if(uBlow.w>.01&&ct.a>.05&&far<130.){vec2 wd=vec2(.89,.456),q=vW-uBlow.xy;float al=dot(q,wd),ac=dot(q,vec2(-wd.y,wd.x))+vn(vW*.11)*3.;float a1=texture2D(tNz,vec2(al*.011,ac*.075)).r,a2=texture2D(tNz,vec2(al*.029+.3,ac*.21)).g;float bl=smoothstep(.5,.86,a1*.62+a2*.5)*smoothstep(130.,50.,far)*ct.a*uBlow.w*(1.-rk*.8);c=mix(c,uBlow.z>.5?vec3(.86,.9,.95):vec3(.78,.58,.35),clamp(bl,0.,.8));}
 diffuseColor.rgb=c*mix(.42,1.,nt.b);
 gN=normalize(gN+vec3(pn.x,0.,pn.y)*(1.-gWet*.95));gWet=max(gWet,shore*.4);`)
          .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.13,gWet);')
          .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
          .replace('#include <emissivemap_fragment>',`{float fr=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),4.);totalEmissiveRadiance+=fogColor*gWet*(.05+.75*fr);}`)});
      const mesh=new THREE.Mesh(getGrid(),m);mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=1+l*.01;/* after what stands on it, so hidden ground costs nothing */mesh.userData={uo,ui};this.group.add(mesh);this.levels.push(mesh)}
    return this}
  update(cam){let c=this.opt.cell||1.4,prev=null;for(const m of this.levels){const s=c*2,ox=Math.round(cam.x/s)*s,oz=Math.round(cam.z/s)*s;m.userData.uo.value.set(ox,oz,c);if(prev)m.userData.ui.value.copy(prev);prev=new THREE.Vector3(ox,oz,c*NG/2-c*.6);c*=2}}
}
export const HEIGHT_GLSL=`precision highp sampler2D;uniform sampler2D tH;uniform vec2 uSize;
float hAt(vec2 w){vec2 f=clamp((w/uSize.x+.5)*(uSize.y-1.),vec2(0.),vec2(uSize.y-1.001));ivec2 i=ivec2(f);vec2 u=f-vec2(i);
 float a=texelFetch(tH,i,0).r,b=texelFetch(tH,i+ivec2(1,0),0).r,c=texelFetch(tH,i+ivec2(0,1),0).r,d=texelFetch(tH,i+ivec2(1,1),0).r;return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}`;

// Grass: squares of the map near the camera, thick up close and thin far off. Only squares in view that grow grass are drawn.
const GC=8,NC=112,GF=16; // GF: the squares of the thinnest, farthest grass
export class Grass{
  constructor(terrain,count=26000){this.T=terrain;this.q=1;this.group=this.mesh=new THREE.Group();const k=count/26000;this.sets=[this.mk(8,4,Math.round(400*k),.0115,.5),this.mk(5,2,Math.round(150*k),.03,.62),this.mk(4,1,Math.round(230*k),.085,1.5)];this.fr=new THREE.Frustum();this.sp=new THREE.Sphere(new THREE.Vector3(),8);this.pm=new THREE.Matrix4();
    // which squares grow anything at all
    const n=this.n=Math.ceil(terrain.size/GC),D=this.has=new Uint8Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){let m=0;for(let b=0;b<=3&&!m;b++)for(let a=0;a<=3;a++){const x=(i+a/3)*GC-terrain.size/2,z=(j+b/3)*GC-terrain.size/2;if(terrain.inside(x,z)&&terrain.ctl[terrain.idx(x,z)*4+2]>24){m=1;break}}D[j*n+i]=m}}
  mk(blades,secs,M,wd,spread){const g=new THREE.InstancedBufferGeometry(),p=[],uv=[],ix=[],r=rng(9+blades);for(let b=0;b<blades;b++){const a=r()*6.28,q=Math.sqrt(r())*spread*.55,o=r()*6.28,h=r.range(.5,1.12),bend=r.range(.1,.5),k=p.length/3;for(let i=0;i<=secs;i++){const t=i/secs,w=wd*(1-t*t*.92);for(const s of i==secs?[0]:[-1,1]){p.push(Math.cos(o)*q+Math.cos(a)*s*w+Math.sin(a)*bend*t*t*h,t*h*(1-bend*t*.35),Math.sin(o)*q-Math.sin(a)*s*w+Math.cos(a)*bend*t*t*h);uv.push(b+s*.45+.5,t)}if(i<secs){const c=k+i*2;i==secs-1?ix.push(c,c+1,c+2):ix.push(c,c+1,c+2,c+1,c+3,c+2)}}}
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3==1?1:0),3));g.setIndex(ix);g.instanceCount=0;
    const cells={value:Array.from({length:NC},()=>new THREE.Vector4())},uM={value:M},terrain=this.T,far=secs==2,vf=secs<2,gc=vf?GF:GC;const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});
    patch(m,'grass'+secs,sh=>{Object.assign(sh.uniforms,terrain.u,{uCe:cells,uM});
      sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>\n${HEIGHT_GLSL}\nuniform vec4 uCe[${NC}];uniform int uM;uniform sampler2D tC,tK,tN,tNz;uniform float uTime,uWind;uniform vec3 uHero;varying vec3 vCol;varying vec3 vGN;varying float vT;
vec3 hh3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}`)
        .replace('#include <beginnormal_vertex>',`int ci=gl_InstanceID/uM,ti=gl_InstanceID-ci*uM;vec4 ce=uCe[ci];vec3 r1=hh3(vec3(float(ti)*1.37,ce.x*.713+7.,ce.y*.377+3.)),r2=hh3(vec3(ce.y*.519+1.,float(ti)*2.11+5.,ce.x*.291));vec2 wp=ce.xy+r1.xy*${gc.toFixed(1)};
 vec2 tuv=wp/uSize.x+.5;vec4 ct=textureLod(tK,tuv,0.);vec4 nt=textureLod(tN,tuv,0.);vec2 nn=nt.rg*2.-1.;vec3 gn=normalize(vec3(nn.x,1.,nn.y));vec3 objectNormal=gn;`)
        .replace('#include <begin_vertex>',`float hg=hAt(wp);float dc=length(wp-cameraPosition.xz);vec4 nz=textureLod(tNz,wp*.013,0.),nf=textureLod(tNz,wp*.057+.3,0.);
 float gs=smoothstep(r1.z*.78+.06,r1.z*.78+.24,ct.b);${vf?'gs*=smoothstep(56.,74.,dc+r2.x*8.)*(1.-smoothstep(112.,176.,dc+r2.x*16.));':far?'gs*=smoothstep(17.,24.,dc)*(1.-smoothstep(62.,84.,dc+r2.x*14.));':'gs*=1.-smoothstep(19.,27.,dc+r2.x*3.);'}
 gs*=step(.02,gs)*(1.-smoothstep(.12,.32,1.-gn.y))*smoothstep(.6,1.7,distance(cameraPosition,vec3(wp.x,hg+.4,wp.y)));
 float tall=(.42+.75*r2.y)*(.55+.95*nz.r)*(.8+.5*nf.g);float an=r2.z*6.2832;mat2 rm=mat2(cos(an),sin(an),-sin(an),cos(an));vec3 q=position;${far||vf?'q.xz*=1.+dc*.012;':''}q.xz=rm*q.xz*(.85+gs*.35);q.y*=.66*gs*tall;float t2=uv.y*uv.y;
 float gu=textureLod(tNz,wp*.006-uTime*vec2(.045,.022),0.).r;float wv=sin(uTime*1.6+wp.x*.21+wp.y*.13)*.45+sin(uTime*3.4+wp.x*.7-wp.y*.47+r2.x*3.)*.22+(gu-.35)*2.6;q.xz+=vec2(.9,.45)*wv*.17*uWind*t2*gs*tall;q.y-=abs(wv)*.035*t2*uWind*gs;
 vec2 hd=wp-uHero.xz;float hl=length(hd);float ps=(1.-smoothstep(.2,1.1,hl))*step(abs(uHero.y-hg),1.5);q.xz+=hd/max(hl,.05)*ps*.45*uv.y;q.y*=1.-ps*.55;
 vec3 transformed=vec3(wp.x+q.x,hg+q.y-.02,wp.y+q.z);if(gs<.02)transformed=vec3(0.,-9999.,0.);
 vec3 gc=textureLod(tC,tuv,0.).rgb;float dry=smoothstep(.55,.8,nf.r*.7+r2.x*.42);vec3 tip=mix(gc*vec3(1.62,1.56,1.18),vec3(dot(gc,vec3(.4,.5,.1)))*vec3(2.1,1.75,.95),dry*.6);vCol=mix(gc*.42,tip*(.82+.36*r2.y),smoothstep(0.,.95,uv.y))*mix(.62,1.,nt.b);
 vec3 bn=normalize(vec3(sin(an+floor(uv.x)*2.4),0.,cos(an+floor(uv.x)*2.4)));vGN=normalize(gn*1.5+bn*(fract(uv.x)-.5)*1.1+vec3(q.x,0.,q.z)*.5);vT=uv.y;`);
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCol,vGN;varying float vT;').replace('#include <map_fragment>','diffuseColor.rgb=vCol;').replace('#include <normal_fragment_begin>','vec3 gW=normalize(vGN);vec3 normal=normalize((viewMatrix*vec4(gW,0.)).xyz);vec3 nonPerturbedNormal=normal;')
       .replace('#include <opaque_fragment>',`#if NUM_DIR_LIGHTS>0
  {vec3 vd=normalize(vFogW-cameraPosition);float tr=pow(max(dot(vd,uSunDir),0.),3.)*1.1+.12;vec3 H=normalize(uSunDir-vd);outgoingLight+=directionalLights[0].color*sunK*RECIPROCAL_PI*vT*(diffuseColor.rgb*vec3(1.1,1.1,.55)*tr+vec3(.05)*pow(max(dot(gW,H),0.),24.));}
  #endif
  #include <opaque_fragment>`)});
    const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.receiveShadow=true;this.group.add(o);return {g,cells,M,uM,o,far,vf}}
  update(p,cam){if(!this.q||!cam){return}this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const T=this.T,L=[],R=88,S=T.size/2,n=this.n,i0=Math.floor((p.x+S-R)/GC),j0=Math.floor((p.z+S-R)/GC),k=Math.ceil(R*2/GC);
    for(let j=j0;j<=j0+k;j++)for(let i=i0;i<=i0+k;i++){if(i<0||j<0||i>=n||j>=n||!this.has[j*n+i])continue;const x=i*GC-S,z=j*GC-S,cx=x+GC/2,cz=z+GC/2,d=Math.hypot(cx-p.x,cz-p.z);if(d>R)continue;this.sp.center.set(cx,T.height(cx,cz)+.4,cz);this.sp.radius=8.5;if(!this.fr.intersectsSphere(this.sp))continue;L.push([d,x,z])}
    const F=[],RF=178,m2=Math.ceil(n/2),a0=Math.floor((p.x+S-RF)/GF),b0=Math.floor((p.z+S-RF)/GF),kf=Math.ceil(RF*2/GF);for(let j=b0;j<=b0+kf;j++)for(let i=a0;i<=a0+kf;i++){if(i<0||j<0||i>=m2||j>=m2)continue;const q=j*2*n+i*2;if(!(this.has[q]||this.has[q+1]||this.has[q+n]||this.has[q+n+1]))continue;const x=i*GF-S,z=j*GF-S,cx=x+8,cz=z+8,d=Math.hypot(cx-p.x,cz-p.z);if(d>RF+4||d<50)continue;this.sp.center.set(cx,T.height(cx,cz)+.4,cz);this.sp.radius=15;if(!this.fr.intersectsSphere(this.sp))continue;F.push([d,x,z])}F.sort((a,b)=>a[0]-b[0]);
    L.sort((a,b)=>a[0]-b[0]);for(const s of this.sets){const l=s.vf?F:s.far?L.filter(c=>c[0]>11&&c[0]<86):L.filter(c=>c[0]<33),m=Math.min(NC,l.length);for(let i=0;i<m;i++)s.cells.value[i].set(l[i][1],l[i][2],0,0);s.g.instanceCount=m*s.M;s.o.visible=m>0}}
  setDensity(f){this.q=f;this.mesh.visible=f>0;for(const s of this.sets){s.M0??=s.M;s.M=Math.max(8,Math.round(s.M0*f));s.uM.value=s.M}}
}
