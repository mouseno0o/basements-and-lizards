// Height-field terrain drawn on the GPU as nested grids, plus GPU-placed grass and water.
import {THREE,U,patch,baseUniforms,clamp,noise,fbm,ridged,rng} from './util.js';
import {surfTex} from './surf.js';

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
    this.u={tH:{value:this.tH},tC:{value:this.tC},tK:{value:this.tK},tN:{value:this.tN},tD:{value:surfTex()},tR:{value:this.tR},uPl:{value:pv.map(p=>new THREE.Vector4(p[0],p[1],p[2],p[3]))},uPc:{value:pv.map(p=>new THREE.Color(p[4]))},uSize:{value:new THREE.Vector2(this.size,r)},uRock:{value:new THREE.Color(this.opt.rock||'#77736b')},uGlowC:{value:new THREE.Color(this.opt.glow||'#000000')}};
    this.levels=[];const n=this.opt.levels||6;
    for(let l=0;l<n;l++){const m=new THREE.MeshStandardMaterial({roughness:.96,metalness:0});const uo={value:new THREE.Vector3()},ui={value:new THREE.Vector3(0,0,-1)};
      patch(m,'terrain',sh=>{Object.assign(sh.uniforms,this.u,{uO:uo,uIn:ui});
        sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>\n${HEIGHT_GLSL}\nuniform vec3 uO;varying vec2 vW;`)
          .replace('#include <begin_vertex>',`vec2 gp=position.xz;float mm=smoothstep(.72,.94,max(abs(gp.x),abs(gp.y))/${(NG/2).toFixed(1)});vec2 od=abs(mod(gp,2.));vec2 wp=uO.xy+(gp-od*mm)*uO.z;vW=wp;vec3 transformed=vec3(wp.x,hAt(wp),wp.y);`);
        sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>\nprecision highp sampler2DArray;varying vec2 vW;uniform vec3 uIn;uniform sampler2D tC,tK,tN,tR;uniform sampler2DArray tD;uniform vec2 uSize;uniform vec3 uRock,uGlowC;uniform float uTime;uniform vec4 uPl[10];uniform vec3 uPc[10];vec3 gN;float gRock,gWet;vec2 kA,kB;float kF;
vec3 H3(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H3(i).x,H3(i+vec2(1,0)).x,f.x),mix(H3(i+vec2(0,1)).x,H3(i+vec2(1,1)).x,f.x),f.y);}
// the same picture laid down with a different shift every few metres, so it never lines up with itself
vec4 sto(float l,vec2 p){vec2 dx=dFdx(p),dy=dFdy(p);vec4 a=textureGrad(tD,vec3(p+kA,l),dx,dy),b=textureGrad(tD,vec3(p.yx*vec2(1.,-1.)+kB,l),vec2(dx.y,-dx.x),vec2(dy.y,-dy.x));return mix(a,b,smoothstep(.25,.75,kF+(b.a-a.a)*.35));}
vec4 dt(float l,vec2 p){vec4 a=sto(l,p*.27);float b=texture(tD,vec3(p.yx*.037+.31,l)).r;return vec4(a.rgb*b*4.,a.a);}
// irregular stones: distance to the joint, an id, and which way the joint lies
void pvV(vec2 p,out float e,out vec3 id,out vec2 dir){vec2 n=floor(p),f=p-n,mg=vec2(0.),mr=vec2(0.);float md=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+.5+(H3(n+g).xy-.5)*.78-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}e=9.;dir=vec2(0.);for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){if(abs(i)+abs(j)==4)continue;vec2 g=mg+vec2(i,j),r=g+.5+(H3(n+g).xy-.5)*.78-f;if(dot(mr-r,mr-r)>1e-4){vec2 q=normalize(r-mr);float d=dot(.5*(mr+r),q);if(d<e){e=d;dir=q;}}}id=H3(n+mg+17.);}
// stones laid in courses; q.x counts stones along the course, q.y counts courses, s is the size of one in metres
void pvS(vec2 q,vec2 s,out float e,out vec3 id,out vec2 dir){float r=floor(q.y);float x=q.x+H3(vec2(r,3.)).x;float c=floor(x),f=x-c;float a=(H3(vec2(c,r)).y-.5)*.34,b=1.+(H3(vec2(c+1.,r)).y-.5)*.34;if(f<a){c-=1.;b=a+0.;f+=1.;b=1.+a;a=(H3(vec2(c,r)).y-.5)*.34;}else if(f>b){c+=1.;f-=1.;a=b-1.;b=1.+(H3(vec2(c+1.,r)).y-.5)*.34;}float y=q.y-r;vec4 d=vec4((f-a)*s.x,(b-f)*s.x,y*s.y,(1.-y)*s.y);e=min(min(d.x,d.y),min(d.z,d.w));dir=e==d.x?vec2(-1,0):e==d.y?vec2(1,0):e==d.z?vec2(0,-1):vec2(0,1);id=H3(vec2(c+31.,r+7.));}
void pvH(vec2 p,out float e,out vec3 id,out vec2 dir){const vec2 s=vec2(1.,1.7320508);vec4 hC=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 h=vec4(p-hC.xy*s,p-(hC.zw+.5)*s);vec4 k=dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,hC.xy):vec4(h.zw,hC.zw+.5);vec2 q=abs(k.xy);float a=q.x,b=dot(q,s*.5);e=.5-max(a,b);dir=sign(k.xy+1e-5)*(a>b?vec2(1,0):s*.5);id=H3(k.zw*2.+5.);}`)
          .replace('#include <map_fragment>',`if(max(abs(vW.x-uIn.x),abs(vW.y-uIn.y))<uIn.z)discard;
 vec2 tuv=vW/uSize.x+.5;tuv=(tuv*(uSize.y-1.)+.5)/uSize.y;vec4 nt=texture2D(tN,tuv),ct=texture2D(tK,tuv);vec3 base=texture2D(tC,tuv).rgb,rr=texture2D(tR,tuv).rgb;
 {float k=vn(vW*.17+3.)*7.;float i=floor(k);kF=k-i;kA=H3(vec2(i,1.)).xy*7.;kB=H3(vec2(i+1.,1.)).yx*7.;if(mod(i,2.)>.5){vec2 t=kA;kA=H3(vec2(i+1.,1.)).yx*7.;kB=H3(vec2(i,1.)).xy*7.;kF=1.-kF;}}
 float far=length(vFogW-cameraPosition),m1=vn(vW*.09),m2=vn(vW*.43+7.),m3=vn(vW*1.7+3.),lum=dot(base,vec3(.33));gWet=0.;
 vec2 nn=nt.rg*2.-1.;gN=normalize(vec3(nn.x,sqrt(max(.02,1.-dot(nn,nn))),nn.y));float sl=1.-gN.y;vec2 pn=vec2(0.);
 vec4 dg=ct.a>.98?dt(4.,vW):ct.a<.02?dt(0.,vW):mix(dt(0.,vW),dt(4.,vW),ct.a),dd=dt(1.,vW*1.15);
 // --- grass, with trodden patches
 dg.rgb=mix(vec3(1.),dg.rgb,mix(1.,.55,smoothstep(.12,.5,lum))*(1.-.6*smoothstep(40.,160.,far)));vec3 soil=mix(vec3(.225,.158,.10),base,.25);
 vec3 c=base*dg.rgb*(.86+.28*m1);float bare=smoothstep(.6,.78,m2*.6+m1*.5+(dd.a-.5)*.25)*(1.-ct.a)*.8;c=mix(c,soil*dd.rgb*1.05,bare);float bh=mix(dg.a,dd.a,bare);
 // --- cliffs: sampled from three sides, with beds of harder and softer stone
 float rk=smoothstep(.2,.36,sl+(dd.a-.5)*.14+(m2-.5)*.07)*(1.-ct.a*.55);
 // --- roads
 float pw=smoothstep(.3,.6,ct.r+(dd.a-.5)*.35+(m2-.5)*.2);float cr=ct.g,gw=0.;vec4 dv=vec4(.5);
 c=mix(c,soil*dd.rgb,pw);bh=mix(bh,dd.a,pw);
 if(nt.a>.02){dv=sto(5.,vW*.62);float v2=texture(tD,vec3(vW.yx*.21+.2,5.)).g*2.;gw=smoothstep(.34,.66,nt.a+(dv.a-.45)*.42+(m2-.5)*.3)*(1.-rk);vec3 gc=mix(vec3(.30,.272,.232),base,.16)*mix(dv.rgb*2.,vec3(.98)*v2,smoothstep(16.,60.,far)*.8)*(.84+.32*m1);c=mix(c,gc,gw);bh=mix(bh,dv.a*1.25,gw);}
 // wheels have worn two tracks into every road, and grass has come back between them
 float rm=rr.g*(1.-smoothstep(.12,.35,cr));if(rm>.3){float sd=(rr.r*2.-1.)*6.+(vn(vW*.21)-.5)*.55,ad=abs(sd);rm=smoothstep(.3,.8,rm);float tr=exp(-pow((ad-.86)/.24,2.))*rm*(.55+.6*m1),mid=smoothstep(.5,.22,ad+(m3-.5)*.35)*rm*smoothstep(.38,.62,m2*.7+m1*.4)*smoothstep(.02,.2,ct.b+.25*step(ct.a,.5));c=mix(c,soil*dd.rgb*.72,tr*.85);c=mix(c,base*dg.rgb*.92,mid*.8);bh=mix(bh,dd.a*.5,tr*.8);bh=mix(bh,dg.a+.35,mid);pn+=vec2(0.);
  float ed=smoothstep(1.35,2.3,ad)*(1.-smoothstep(2.6,3.6,ad))*rm*smoothstep(.5,.72,m3);if(ed>.01){vec4 pb=sto(5.,vW*.34);c=mix(c,vec3(.33,.31,.28)*pb.rgb*2.,ed*step(.5,pb.a));bh=mix(bh,pb.a*1.6,ed*step(.5,pb.a));}
  gWet=max(gWet,smoothstep(.62,.74,m1*.55+m2*.5+tr*.14-.0)*tr*(1.-smoothstep(.02,.06,sl))*(1.-ct.a));}
 // --- paving
 if(cr>.03){int bi=9;float bd=1e9;for(int i=0;i<10;i++){float d=distance(vW,uPl[i].xy)-uPl[i].z*.0;if(d<bd){bd=d;bi=i;}}vec4 pl=uPl[bi];vec3 pc=uPc[bi];float sty=pl.w;vec2 q=vW-pl.xy;vec2 fw=fwidth(vW);float foot=max(fw.x,fw.y),lod=smoothstep(.05,.3,foot);
  float cw=cr+(m2-.5)*.34+(m3-.5)*.14;float e=.2;vec3 id=vec3(.5);vec2 dir=vec2(0.);float rad=length(q);bool rings=rad<pl.z;vec4 dc=sto(3.,vW*.55);
  if(lod<.99){vec2 wq=vW+(vec2(vn(vW*2.3),vn(vW*2.3+9.))-.5)*.07;
   if(rings){float rw=sty>1.5?.46:.4,R=length(wq-pl.xy),ri=floor(R/rw),nS=max(6.,floor(6.2832*(ri+.5)*rw/(mod(ri,7.)<1.?.26:.58)));float an=atan(q.y,q.x)/6.2832+.5;vec2 d2;pvS(vec2(an*nS,R/rw),vec2(6.2832*(ri+.5)*rw/nS,rw),e,id,d2);vec2 er=q/max(rad,.01),et=vec2(-er.y,er.x);dir=et*d2.x+er*d2.y;id=H3(vec2(mod(floor(id.x*977.),977.),ri));if(mod(ri,7.)<1.)pc*=.72;}
   else if(sty<.5){pvV(wq*2.15,e,id,dir);e/=2.15;}
   else if(sty<1.5){vec2 cell=floor(vW/11.+vn(vW*.06)*2.);bool tn=mod(cell.x+cell.y,2.)>.5;vec2 a=vec2(.8,.6);vec2 w2=vec2(dot(wq,a),dot(wq,vec2(-a.y,a.x)));if(tn)w2=vec2(w2.y,-w2.x);vec2 d2;pvS(w2/vec2(.44,.27),vec2(.44,.27),e,id,d2);if(tn)d2=vec2(-d2.y,d2.x);dir=a*d2.x+vec2(-a.y,a.x)*d2.y;}
   else if(sty<2.5){pvH(wq*1.55,e,id,dir);e/=1.55;}
   else{pvV(wq*1.12,e,id,dir);e/=1.12;}}
  float jw=.008+.016*id.x+(sty>2.5?.02:0.),up=smoothstep(jw,jw+.032,e+(dc.a-.5)*.024);float hgt=.5+id.y*.5,fill=1.15-cw*1.25;float gone=step(id.z,sty>2.5?.13:.03+.06*step(.7,m1));up*=1.-gone;float vis=up*smoothstep(-.1,.14,hgt-fill);float pave=smoothstep(.28,.62,cw);
  vec3 sc=pc*(.74+.5*id.y)*mix(vec3(1.09,1.,.88),vec3(.9,.98,1.09),id.x)*mix(vec3(1.),dc.rgb*2.,.85)*(.86+.28*m1);sc*=.8+.24*smoothstep(jw,.17,e);if(id.z>.93)sc*=vec3(1.1,.86,.74);sc=mix(sc,sc*vec3(.62,.78,.42),smoothstep(.62,.86,m2*.55+m1*.5+(1.-smoothstep(.0,.12,e))*.12)*.65);
  float mo=smoothstep(.45,.7,m1*.6+m3*.45);vec3 jc=mix(vec3(.13,.106,.082),vec3(.10,.145,.05),mo)*dd.rgb;c=mix(c,jc,pave*(1.-lod));vec3 avg=pc*(.66+.26*m1)*(.92+.16*m2)*mix(vec3(1.),dc.rgb*2.,.5);c=mix(c,mix(sc,avg,lod),mix(vis,pave,lod));
  bh=mix(bh,mix(dd.a*.4,.8+hgt*.25+dc.a*.22,vis),pave*(1.-lod));gRock=0.;float rim=(1.-smoothstep(jw,jw+.075,e))*up;pn+=(dir*rim*.75+(id.xy-.5)*.17*up)*pave*(1.-lod);
  gWet=max(gWet,(smoothstep(.7,.8,m1*.62+m2*.36+(1.-up)*.1)*(sty>.5&&sty<1.5?1.:.8))*pave*(1.-smoothstep(.015,.05,sl)));gWet=max(gWet,(sty>.5&&sty<1.5?.22:.1)*vis*(1.-dc.a)*1.6*(1.-lod));}
 if(rk>.004){vec3 P=vFogW,b3=pow(abs(gN),vec3(3.));b3/=b3.x+b3.y+b3.z;vec4 dr=sto(2.,P.xz*.12)*b3.y;dr+=sto(2.,P.zy*vec2(.12,.15))*b3.x;dr+=sto(2.,P.xy*vec2(.12,.15)+.4)*b3.z;float m=texture(tD,vec3(vec2(P.x+P.z,P.y)*.023,2.)).r*2.;float bd=vn(vec2(P.y*.75+m1*3.2+vn(P.xz*.2)*.8,2.)),bs=vn(vec2(P.y*3.1+m1*7.,5.));vec3 rc=uRock*dr.rgb*2.*mix(1.,m,.6)*(.74+.42*bd+.16*bs)*mix(vec3(1.05,1.,.93),vec3(.95,1.,1.05),bd);rc=mix(rc,rc*vec3(.62,.76,.42),smoothstep(.55,.8,m2*.6+gN.y*.45)*.6*(1.-ct.a));dr.rgb=rc;c=mix(c,mix(rc,uRock*(.82+.3*bd),.45*smoothstep(80.,300.,far)),rk);bh=mix(bh,dr.a*1.35+bs*.12,rk);gWet*=1.-rk;}gRock=rk;
 // --- wet sand by the water, puddles after rain
 float shore=smoothstep(.75,.16,vFogW.y+(m2-.5)*.4)*step(-.5,vFogW.y)*smoothstep(.3,.8,ct.a);c*=1.-.4*shore;c*=mix(vec3(1.),vec3(.42,.43,.45),gWet);
 diffuseColor.rgb=c*mix(.42,1.,nt.b);
 float wl=clamp(max(cr,gw)*1.2,0.,1.);vec3 dpx=dFdx(vFogW),dpy=dFdy(vFogW);vec2 ftw=fwidth(vW)+fwidth(vFogW.y);float fade=(1.-smoothstep(14.,80.,far))*(1.-smoothstep(.02,.09,max(ftw.x,ftw.y)));vec2 g=clamp(vec2(dFdx(bh),dFdy(bh)),vec2(-.35),vec2(.35))*fade*mix(.07*(1.-.55*smoothstep(.15,.5,lum)),.085,max(wl,rk))*(1.-gWet);
 gN=normalize(gN+vec3(pn.x,0.,pn.y)*(1.-gWet*.95));vec3 r1=cross(dpy,gN),r2=cross(gN,dpx);float det=dot(dpx,r1);gN=normalize(abs(det)*gN-sign(det)*(g.x*r1+g.y*r2));gWet=max(gWet,shore*.4);`)
          .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.13,gWet);')
          .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
          .replace('#include <emissivemap_fragment>',`{float fr=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),4.);totalEmissiveRadiance+=fogColor*gWet*(.05+.75*fr);}`)});
      const mesh=new THREE.Mesh(getGrid(),m);mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.userData={uo,ui};this.group.add(mesh);this.levels.push(mesh)}
    return this}
  update(cam){let c=this.opt.cell||1.4,prev=null;for(const m of this.levels){const s=c*2,ox=Math.round(cam.x/s)*s,oz=Math.round(cam.z/s)*s;m.userData.uo.value.set(ox,oz,c);if(prev)m.userData.ui.value.copy(prev);prev=new THREE.Vector3(ox,oz,c*NG/2-c*.02);c*=2}}
}
export const HEIGHT_GLSL=`precision highp sampler2D;uniform sampler2D tH;uniform vec2 uSize;
float hAt(vec2 w){vec2 f=clamp((w/uSize.x+.5)*(uSize.y-1.),vec2(0.),vec2(uSize.y-1.001));ivec2 i=ivec2(f);vec2 u=f-vec2(i);
 float a=texelFetch(tH,i,0).r,b=texelFetch(tH,i+ivec2(1,0),0).r,c=texelFetch(tH,i+ivec2(0,1),0).r,d=texelFetch(tH,i+ivec2(1,1),0).r;return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}`;

// Grass: a fixed pool of tufts wrapped around the camera by the vertex shader.
export class Grass{
  constructor(terrain,count=26000,patchSize=92){this.count=count;const g=new THREE.InstancedBufferGeometry(),p=[],uv=[],ix=[];const r=rng(9);
    for(let b=0;b<9;b++){const a=r()*6.28,ox=r.range(-.36,.36),oz=r.range(-.36,.36),h=r.range(.45,1.1),w=r.range(.016,.032),bend=r.range(.12,.42),ca=Math.cos(a),sa=Math.sin(a),k=p.length/3;
      [[-1,0],[1,0],[-.75,.5],[.75,.5],[0,1]].forEach(([s,t])=>{const bx=bend*t*t;p.push(ox+ca*s*w+sa*bx,t*h,oz-sa*s*w+ca*bx);uv.push(b/6,t)});ix.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)}
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(p.map((_,i)=>i%3==1?1:0),3));g.setIndex(ix);
    const o=new Float32Array(count*4);for(let i=0;i<count;i++){o[i*4]=r();o[i*4+1]=r();o[i*4+2]=r();o[i*4+3]=r()}g.setAttribute('aO',new THREE.InstancedBufferAttribute(o,4));g.instanceCount=count;
    const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});this.uP={value:patchSize};
    patch(m,'grass',sh=>{Object.assign(sh.uniforms,terrain.u,{uP:this.uP});
      sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>\n${HEIGHT_GLSL}\nattribute vec4 aO;uniform sampler2D tC,tK,tN;uniform float uP,uTime,uWind;uniform vec3 uHero;varying vec3 vCol;`)
        .replace('#include <beginnormal_vertex>',`vec2 wp=cameraPosition.xz+(fract(aO.xy-cameraPosition.xz/uP)-.5)*uP;vec2 tuv=wp/uSize.x+.5;vec4 ct=textureLod(tK,tuv,0.);vec4 nt=textureLod(tN,tuv,0.);vec2 nn=nt.rg*2.-1.;vec3 objectNormal=normalize(vec3(nn.x,1.,nn.y));`)
        .replace('#include <begin_vertex>',`float dd=length(wp-cameraPosition.xz)/(uP*.5);float gs=smoothstep(aO.z*.8+.1,aO.z*.8+.28,ct.b)*(1.-smoothstep(.72,1.,dd));gs*=step(.02,gs)*(.65+aO.w*.75)*(1.-smoothstep(.12,.3,1.-objectNormal.y))*smoothstep(.7,1.9,distance(cameraPosition,vec3(wp.x,hAt(wp)+.45,wp.y)));
 float an=aO.w*40.;mat2 rm=mat2(cos(an),sin(an),-sin(an),cos(an));vec3 q=position;q.xz=rm*q.xz*(.9+gs*.3);q.y*=.62*gs;float t2=uv.y*uv.y;
 float wv=sin(uTime*1.7+wp.x*.16+wp.y*.11)+.6*sin(uTime*3.1+wp.x*.5-wp.y*.37);q.xz+=vec2(.9,.45)*wv*.085*uWind*t2*gs;
 vec2 hd=wp-uHero.xz;float hl=length(hd);float ps=(1.-smoothstep(.2,1.1,hl))*step(abs(uHero.y-hAt(wp)),1.5);q.xz+=hd/max(hl,.05)*ps*.45*uv.y;q.y*=1.-ps*.55;
 vec3 transformed=vec3(wp.x+q.x,hAt(wp)+q.y-.02,wp.y+q.z);if(gs<.02)transformed=vec3(0.,-9999.,0.);
 vec3 gc=textureLod(tC,tuv,0.).rgb;vCol=gc*mix(.55,1.75+aO.z*.5,uv.y)*mix(.6,1.,nt.b);`);
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCol;').replace('#include <map_fragment>','diffuseColor.rgb=vCol;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')});
    this.mesh=new THREE.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.receiveShadow=true}
  setDensity(f){this.mesh.geometry.instanceCount=Math.floor(this.count*f);this.mesh.visible=f>0}
}

export function makeWater(terrain,opt={}){const g=opt.geo||new THREE.PlaneGeometry(opt.size||terrain.size*2.4,opt.size||terrain.size*2.4,1,1);if(!opt.geo)g.rotateX(-Math.PI/2);
  const m=new THREE.ShaderMaterial({side:opt.geo?THREE.DoubleSide:THREE.FrontSide,transparent:true,fog:true,uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),tH:{value:terrain.tH},uSize:{value:new THREE.Vector2(terrain.size,terrain.res)},uShallow:{value:new THREE.Color(opt.shallow||'#3d8f8a')},uDeep:{value:new THREE.Color(opt.deep||'#0b2f42')},uSky:{value:new THREE.Color('#9fc4e8')},uSunC:{value:new THREE.Color('#fff')},uLevel:{value:opt.level||0},uIce:{value:new THREE.Vector4(9e9,0,1,0)},uHole:{value:new THREE.Vector3(0,0,-1)}},
    vertexShader:`${HEIGHT_GLSL}\nvarying vec3 vP;varying vec3 vFogW;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vFogW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`${HEIGHT_GLSL}\nuniform vec3 uShallow,uDeep,uSky,uSunC;uniform float uLevel,uTime;uniform vec4 uIce;uniform vec3 uHole;varying vec3 vP;
 #include <fog_pars_fragment>
 float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  #define h(q) fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453)
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float w(vec2 p){float t=uTime;return n2(p*.55+t*vec2(.35,.2))*.5+n2(p*1.3-t*vec2(.3,.55))*.3+n2(p*3.1+t*vec2(.7,-.4))*.14+n2(p*.09+t*.05)*.8;}
 void main(){float gh=abs(vP.x)<uSize.x*.5&&abs(vP.z)<uSize.x*.5?hAt(vP.xz):-30.;float dep=${opt.geo?'vP.y':'uLevel'}-gh;if(dep<-.05||length(vP.xz-uHole.xy)<uHole.z)discard;vec3 V=cameraPosition-vP;float D=length(V);V/=D;
  float e=.12+D*.004;float a=w(vP.xz),bx=w(vP.xz+vec2(e,0.)),bz=w(vP.xz+vec2(0.,e));float st=.5/(1.+D*.012);vec3 N=normalize(vec3((a-bx)/e*st,1.,(a-bz)/e*st));
  float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 body=mix(uShallow,uDeep,1.-exp(-dep*.42));float lit=.25+.75*clamp(uSunDir.y*2.+.2,0.,1.);body*=lit*mix(vec3(1.),uSky*1.3,.35);
  vec3 col=mix(body,uSky*(.7+.3*N.y),fr*.85);vec3 Hh=normalize(V+uSunDir);col+=uSunC*pow(max(dot(N,Hh),0.),340.)*3.;
  float fo=smoothstep(.75,.0,dep+(n2(vP.xz*1.6+uTime*.35)-.5)*.8);col=mix(col,vec3(.85,.93,.95)*lit,fo*.6*step(.3,n2(vP.xz*3.+uTime*.2)));
  float al=clamp(dep*1.4,0.,1.)*mix(.72,.97,1.-exp(-dep*.5));al=max(al,fo*.5*clamp(dep*4.,0.,1.));
  float ic=1.-smoothstep(uIce.z*.86,uIce.z,length(vP.xz-uIce.xy)+n2(vP.xz*.2)*14.);if(ic>.01){float ck=smoothstep(.06,.0,abs(n2(vP.xz*.28)-.5))+smoothstep(.04,.0,abs(n2(vP.xz*.11+9.)-.5));vec3 ice=mix(vec3(.55,.76,.86),vec3(.92,.98,1.),n2(vP.xz*.6)*.6+ck*.5)*lit;ice=mix(ice,uSky,fr*.5);col=mix(col,ice,ic*uIce.w);al=mix(al,.97,ic*uIce.w);}
  gl_FragColor=vec4(applyFog(col,vP),al);}`});
  m.onBeforeCompile=sh=>baseUniforms(sh);const w=new THREE.Mesh(g,m);w.position.y=opt.level||0;w.renderOrder=2;return w}
