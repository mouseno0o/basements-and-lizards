// Trees, grown at start-up: real bark, leafy twigs, and three levels of detail that share one skeleton.
// The branching follows the idea of ez-tree (MIT, Daniel Greenheck), whose leaf pictures are used; the bark is from Poly Haven and TextureCan (CC0).
import {THREE,U,patch,V3,rng,lerp,clamp} from './util.js';
import {A} from './assets.js';
const TAU=Math.PI*2,Y=V3(0,1,0),t1=V3(),t2=V3(),q1=new THREE.Quaternion();
const base=new URL('../assets/tex/',import.meta.url).href;
const load=(n,srgb,rep)=>new Promise((ok,no)=>new THREE.TextureLoader().load(base+n,t=>{if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;ok(t)},null,()=>no(new Error('picture '+n))));
export const TX={};
export async function loadTreeTex(){const J=[];for(const b of ['birch','pine','oak','willow'])J.push(load(`bark_${b}_c.jpg`,1,1).then(t=>TX[b]=t),load(`bark_${b}_n.jpg`,0,1).then(t=>TX[b+'N']=t));for(const l of ['ash','aspen','oak','pine'])J.push(load(`leaf_${l}.webp`,1).then(t=>TX['l_'+l]=t));await Promise.all(J)}

// ---- materials -------------------------------------------------------------------------------------------------
const WIND=`#ifdef USE_INSTANCING
 {vec3 ip=instanceMatrix[3].xyz;float hh=max(position.y,0.);float gst=.6+.4*sin(uTime*.31+ip.x*.011+ip.z*.017);float sw=sin(uTime*.9+ip.x*.13+ip.z*.17)+.5*sin(uTime*2.1+ip.x*.31);vec2 ww=vec2(.9,.45)*sw*hh*hh*.0009*gst;transformed.xz+=ww*uWind;`;
export function barkMat(k,tint='#ffffff'){const m=new THREE.MeshLambertMaterial({map:TX[k],normalMap:TX[k+'N'],vertexColors:true,color:tint});m.normalScale.set(1.25,1.25);return patch(m,'bark3',sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime,uWind;varying float vHt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvHt=position.y;\n'+WIND+'}\n#endif');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHt;').replace('#include <normal_fragment_maps>',`{vec3 q=texture2D(normalMap,vNormalMapUv).xyz;vec3 mapN=vec3((q.xy*2.-1.)*normalScale,0.);mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);float ao=mix(.5,1.,q.z);
   float up=smoothstep(2.6,.0,vHt+(q.x-.5)*2.);vec3 mossC=vec3(.12,.17,.045)*(.7+q.z*.7);diffuseColor.rgb=mix(diffuseColor.rgb*ao,mossC,up*smoothstep(.45,.75,q.z*.6+(1.-q.y)*.55)*.62);}`)})}
// leaves: lit as one soft crown, glowing where the sun is behind them, keeping their fullness far away
export function foliage(m,key='fol',o={}){m.side=THREE.DoubleSide;m.transparent=false;m.alphaTest=o.cut||.42;m.alphaToCoverage=true;m.vertexColors=true;return patch(m,key,sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime,uWind;').replace('#include <begin_vertex>',o.sway||'#include <begin_vertex>\n'+WIND+`float fl=sin(uTime*3.3+position.x*2.1+position.z*1.7+ip.x)+.6*sin(uTime*5.7+position.y*3.1+ip.z);transformed+=vec3(.018,.012,.016)*fl*min(hh,3.)*.45*gst*uWind;}\n#endif`);
  o.extra?.(sh);sh.fragmentShader=sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
{float cd=length(vViewPosition);if(cd<3.4&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(1.5,3.4,cd))discard;}`)
  .replace('#include <map_fragment>',`#include <map_fragment>\n{vec2 dx=dFdx(vMapUv)*512.,dy=dFdy(vMapUv)*512.;float ml=.5*log2(max(dot(dx,dx),dot(dy,dy))+1e-6);diffuseColor.a*=1.+clamp(ml,0.,5.)*.27;}`)
  .replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
  .replace('#include <opaque_fragment>',`#if defined(USE_FOG)&&(NUM_DIR_LIGHTS>0)
   {vec3 vd=normalize(vFogW-cameraPosition);float tr=pow(max(dot(vd,uSunDir),0.),4.)*.8+max(dot(-normal,directionalLights[0].direction),0.)*.34;outgoingLight+=diffuseColor.rgb*vec3(1.05,1.12,.5)*directionalLights[0].color*tr*(1.-snC)*RECIPROCAL_PI*sunK;}
  #endif
  #include <opaque_fragment>`)})}

// ---- growing ----------------------------------------------------------------------------------------------------
const perp=(d,r,o)=>{t2.set(r()-.5,r()-.5,r()-.5);return o.crossVectors(d,t2).normalize()};
// a limb is a line of points with a thickness at each
function limb(o,d,len,r0,r1,n,r,gn,up){const P=[o.clone()],D=[d.clone()],Rd=[r0],dir=d.clone();const ax=V3();for(let i=1;i<=n;i++){const t=i/n;perp(dir,r,ax);dir.applyAxisAngle(ax,(r()-.35)*gn);dir.y+=up/n;dir.normalize();P.push(P[i-1].clone().addScaledVector(dir,len/n));D.push(dir.clone());Rd.push(lerp(r0,r1,t))}return {P,D,R:Rd,len}}
const along=(l,t)=>{const n=l.P.length-1,f=clamp(t,0,.9999)*n,i=f|0,u=f-i;return {p:l.P[i].clone().lerp(l.P[i+1],u),d:l.D[i+1].clone(),r:lerp(l.R[i],l.R[i+1],u)}};
// broad-leaved: a trunk that forks, boughs, twigs, and a spray of leaves on every twig
function broad(o){const r=rng(o.seed),L=[],F=[];const trunk=limb(V3(0,-.35,0),V3(o.lean||0,1,(o.lean||0)*.5).normalize(),o.h*(o.tk||.62),o.r,o.r*(o.tp??.42),o.ns||7,r,o.gn??.16,o.up??.25);trunk.lv=0;L.push(trunk);
  const spray=(p,d,s)=>F.push({p,d:d.clone().add(t1.set(r()-.5,r()*.5-.1,r()-.5).multiplyScalar(.9)).normalize(),s:s*lerp(.72,1.25,r()),k:r()});
  const twig=(par,t,len,rr)=>{const a=along(par,t),d=a.d.applyAxisAngle(perp(a.d,r,V3()),lerp(.5,1.1,r()));d.y+=o.tu??.12;d.normalize();const l=limb(a.p,d,len,rr,rr*.3,3,r,.35,o.droop?-o.droop:.12);l.lv=2;L.push(l);if(!o.leaf)return l;const n=o.nl||7;for(let i=0;i<n;i++){const b=along(l,.22+.78*(i+r()*.6)/n);const dd=b.d.applyAxisAngle(perp(b.d,r,V3()),lerp(.25,1.05,r()));spray(b.p,dd,o.leaf)}spray(l.P.at(-1),l.D.at(-1),o.leaf);return l};
  const nb=o.nb||8;let az=r()*TAU;for(let i=0;i<nb;i++){const u=i/Math.max(1,nb-1),t=lerp(o.b0??.42,.97,u);az+=2.4+r()*.5;const a=along(trunk,t),an=lerp(o.a0??1.25,o.a1??.5,u);const d=V3(Math.cos(az)*Math.sin(an),Math.cos(an),Math.sin(az)*Math.sin(an));const len=o.bl*lerp(o.bs0??1,o.bs1??.62,u)*r.range(.82,1.15);const b=limb(a.p,d,len,a.r*(o.br??.55),a.r*.14,5,r,o.bg??.42,o.bu??.35);b.lv=1;L.push(b);
    for(let j=0;j<(o.nt||6);j++)twig(b,lerp(.24,.98,(j+r()*.7)/(o.nt||6)),len*lerp(.52,.28,j/(o.nt||6))*r.range(.8,1.2),Math.max(.016,b.R[2]*.4))}
  // the leader
  {const a=along(trunk,1),b=limb(a.p,a.d,o.h*(1-(o.tk||.62))*.72,trunk.R.at(-1),.02,4,r,.3,.3);b.lv=1;L.push(b);for(let j=0;j<(o.nt||6)+1;j++)twig(b,lerp(.15,1,(j+r()*.5)/(o.nt||6)),o.bl*.36,.03)}
  return {L,F,seed:o.seed}}
// needle trees: a straight mast with rings of drooping boughs
function conifer(o){const r=rng(o.seed),L=[],F=[];const T=limb(V3(0,-.35,0),V3(0,1,0),o.h+.2,o.r,.02,8,r,.045,.3);T.lv=0;L.push(T);let az=r()*TAU;const n=o.rings;for(let i=0;i<n;i++){const u=i/(n-1),t=lerp(o.b0,.985,Math.pow(u,.92)),m=u>.93?3:o.per;for(let k=0;k<m;k++){az+=TAU/m+(r()-.5)*.5;const a=along(T,clamp(t+(r()-.5)*.018,.02,.99));const an=lerp(o.a0??1.75,o.a1??.75,Math.pow(u,1.5))+(r()-.5)*.16,len=Math.max(.35,o.bl*Math.pow(1-u,o.pw||.85)*r.range(.76,1.12)*(u<.08?.7:1));const d=V3(Math.cos(az)*Math.sin(an),Math.cos(an),Math.sin(az)*Math.sin(an));const b=limb(a.p,d,len,Math.min(a.r*.45,.075),.01,3,r,.12,.22);b.lv=1;L.push(b);
    const side=V3().crossVectors(d,Y).normalize(),c=Math.max(2,Math.round(len/(o.leaf*.42)));for(let j=0;j<c;j++){const f=(j+.75)/c,e=along(b,lerp(.12,1,f)),s=j%2?1:-1;const dd=e.d.clone().addScaledVector(side,j==c-1?0:s*r.range(.5,.95));dd.y+=(r()-.6)*.25;F.push({p:e.p.addScaledVector(e.d,-o.leaf*.12),d:dd.normalize(),s:o.leaf*lerp(1.05,.72,f)*r.range(.85,1.15),k:r(),up:1})}}}
  F.push({p:T.P.at(-1).clone().addScaledVector(Y,-o.leaf*.5),d:Y.clone(),s:o.leaf*.9,k:.5});return {L,F,seed:o.seed}}
// ---- skeleton to mesh --------------------------------------------------------------------------------------------
function barkGeo(S,o,lod){const P=[],N=[],T=[],C=[],I=[],c=V3(),x=V3(),z=V3();const segs=[[o.sg||11,6,4],[6,4,0],[4,0,0]][lod]||[4,0,0];const step=[1,1,2][lod];
  for(const l of S.L){let sg=segs[l.lv];if(!sg||l.R[0]<[.008,.02,.05][lod])continue;const n=l.P.length-1,b0=P.length/3,rep=Math.max(1,Math.round(l.R[0]*TAU/(o.tile||.95)));let v=0;const idx=[];for(let i=0;i<=n;i+=step)idx.push(i);if(idx.at(-1)!=n)idx.push(n);x.set(1,0,0);let pr=null;
    if(l.lv==0&&lod==0)idx.splice(1,0,.18,.45);
    for(const i of idx){const f=Math.floor(i),u=i-f,p=c.copy(l.P[f]);if(u)p.lerp(l.P[f+1],u);const d=l.D[Math.min(n,f+(u?1:0))],rr=u?lerp(l.R[f],l.R[f+1],u):l.R[f];x.addScaledVector(d,-x.dot(d));if(x.lengthSq()<1e-4)x.set(0,0,1).addScaledVector(d,-d.z);x.normalize();z.crossVectors(d,x);if(pr)v+=pr.distanceTo(p);pr=p.clone();const fl=l.lv==0?(o.flare??.85)*Math.exp(-Math.max(0,p.y+.1)/(o.r*1.5)):0;
      for(let j=0;j<=sg;j++){const a=j/sg*TAU,ca=Math.cos(a),sa=Math.sin(a);const w=rr*(1+fl*(.7+.5*Math.sin(a*(o.lobes||5)+S.seed)))*(l.lv==0?1+(o.knot||.05)*Math.sin(a*3+p.y*2.3):1);const nx=x.x*ca+z.x*sa,ny=x.y*ca+z.y*sa,nz=x.z*ca+z.z*sa;P.push(p.x+nx*w,p.y+ny*w,p.z+nz*w);N.push(nx,ny+fl*.4,nz);T.push(j/sg*rep,v/(o.tile||.95));const s=lerp(.62,1,clamp((p.y+.1)/1.1))*lerp(1,.72,l.lv/2*.8);C.push(s,s,s)}}
    const row=sg+1;for(let i=0;i<idx.length-1;i++)for(let j=0;j<sg;j++){const a=b0+i*row+j,b=a+1,e=a+row,f=e+1;I.push(a,e,b,b,e,f)}}
  return geo(P,N,T,C,I)}
const geo=(P,N,T,C,I)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);return g};
export function leafGeo(F,o,lod){const P=[],N=[],T=[],C=[],I=[],s=V3(),n=V3(),m=V3(),e=V3();const bb=new THREE.Box3();for(const f of F)bb.expandByPoint(f.p);const mid=bb.getCenter(V3()),hs=bb.getSize(V3()).multiplyScalar(.5).addScalar(.4);const keep=[1,o.k1??(o.con?.56:.42),.16][lod],gr=[1,o.g1??(o.con?1.62:1.66),2.3][lod],hue=V3(...(o.hue||[1,1,1])),h2=V3(...(o.hue2||o.hue||[1,1,1]));const r=rng(5);
  for(const f of F){if(f.k>keep)continue;const S=f.s*gr,w=S*(o.lw||.86);e.copy(f.p).addScaledVector(f.d,S*.5);const q=m.set((e.x-mid.x)/hs.x,(e.y-mid.y)/hs.y,(e.z-mid.z)/hs.z),dep=clamp(q.length());const ao=lerp(o.dark??.42,1.08,Math.pow(dep,1.7))*lerp(.78,1.1,clamp(q.y*.5+.5));const out=q.clone();out.y+=.35;out.normalize();const k2=r(),c=[0,1,2].map(i=>lerp(hue.getComponent(i),h2.getComponent(i),k2*k2)*ao*lerp(.86,1.12,r()));
    const cards=lod==0&&!o.single?2:1;let a0=r()*TAU;for(let a=0;a<cards;a++){if(f.up){s.crossVectors(f.d,Y);if(s.lengthSq()<.01)s.set(1,0,0);s.normalize().applyAxisAngle(f.d,lod?(f.k*977%1<.5?.62:-.62)+(r()-.5)*.3:(a?1.35:.12)+(r()-.5)*.4)}else{perp(f.d,r,s);if(a)s.crossVectors(f.d,e.copy(s)).normalize()}
      n.crossVectors(s,f.d).normalize();if(n.dot(out)<0)n.negate();const nn=n.multiplyScalar(.35).add(out).normalize();const b=P.length/3,W=a?w*.92:w;for(const [i,j] of [[-.5,0],[.5,0],[.5,1],[-.5,1]]){const dr=j*j*S*(o.sag||0);P.push(f.p.x+s.x*i*W+f.d.x*j*S,f.p.y+s.y*i*W+f.d.y*j*S-dr,f.p.z+s.z*i*W+f.d.z*j*S);const kx=nn.x+s.x*i*.35,ky=nn.y+s.y*i*.35,kz=nn.z+s.z*i*.35,kl=Math.hypot(kx,ky,kz);N.push(kx/kl,ky/kl,kz/kl);T.push(i+.5,j);C.push(...c.map(v=>v*lerp(.8,1.06,j)))}I.push(b,b+1,b+2,b,b+2,b+3)}}
  return geo(P,N,T,C,I)}

// ---- what grows here ---------------------------------------------------------------------------------------------
const OAK={r:.27,bl:3,nb:9,nt:6,nl:6,leaf:.92,a0:1.3,a1:.45,b0:.34,bark:'oak',tile:.9,lf:'oak',hue:[.92,1,.86],hue2:[1.12,1.02,.62]};
const SP={
 CommonTree_1:{...OAK,seed:11,h:7.3,bl:2.7,nb:9},CommonTree_3:{...OAK,seed:32,h:9.6,bl:2.9,nb:11,b0:.3,r:.3},
 CommonTree_4:{...OAK,seed:47,h:9.6,bl:2.5,nb:11,r:.24,lf:'ash',leaf:1,a0:1.05,hue:[.98,1.02,.9],hue2:[1.2,1.08,.7],bark:'willow'},
 Birch_1:{seed:5,h:13.2,tk:.86,r:.2,tp:.2,bl:2.8,nb:15,nt:5,nl:6,leaf:.86,a0:1.05,a1:.4,b0:.36,bs0:1,bs1:.4,gn:.09,bu:-.1,droop:.45,tu:-.1,bark:'birch',tile:.8,lf:'aspen',hue:[.92,.95,.62],hue2:[1.08,.86,.42],flare:.4},
 Birch_3:{seed:19,h:12.8,tk:.86,r:.19,tp:.2,bl:3,nb:14,nt:5,nl:6,leaf:.86,a0:1.1,a1:.4,b0:.4,bs0:1,bs1:.4,gn:.11,lean:.07,bu:-.1,droop:.45,tu:-.1,bark:'birch',tile:.8,lf:'aspen',hue:[1,.86,.46],hue2:[1.02,.66,.3],flare:.4},
 Birch_5:{seed:23,h:13.4,tk:.88,r:.17,tp:.2,bl:2.5,nb:15,nt:5,nl:5,leaf:.82,a0:1,a1:.4,b0:.45,bs0:1,bs1:.4,gn:.12,lean:-.12,bu:-.1,droop:.45,tu:-.1,bark:'birch',tile:.8,lf:'aspen',hue:[.78,.95,.66],hue2:[1.05,.9,.45],flare:.4},
 CherryBlossom_2:{seed:61,h:10.4,tk:.5,r:.42,tp:.5,bl:5.6,nb:9,nt:8,nl:7,leaf:.95,a0:1.25,a1:.62,b0:.42,gn:.3,lean:.2,bu:.5,bg:.6,bark:'willow',btint:'#8a7468',tile:1,lf:'aspen',lmat:'Blossom',hue:[1,1,1],hue2:[1.05,.82,.9],dark:.6,lobes:4},
 CherryBlossom_4:{seed:77,h:11.4,tk:.5,r:.46,tp:.5,bl:5.4,nb:9,nt:8,nl:7,leaf:.95,a0:1.2,a1:.6,b0:.4,gn:.34,lean:-.16,bu:.5,bg:.6,bark:'willow',btint:'#8a7468',tile:1,lf:'aspen',lmat:'Blossom',hue:[1,1,1],hue2:[1.05,.82,.9],dark:.6,lobes:4},
 TallThick_2:{seed:83,h:15.4,tk:.74,r:.55,tp:.36,bl:4.2,nb:12,nt:7,nl:6,leaf:1.25,a0:1.35,a1:.5,b0:.4,gn:.1,bark:'oak',btint:'#b8aa98',tile:1.3,lf:'oak',hue:[.62,.86,.78],hue2:[.86,.98,.62],flare:1.3,lobes:6,knot:.09},
 TallThick_5:{seed:97,h:19,tk:.76,r:.6,tp:.34,bl:4.4,nb:14,nt:7,nl:6,leaf:1.3,a0:1.35,a1:.5,b0:.42,gn:.12,bark:'oak',btint:'#b8aa98',tile:1.3,lf:'ash',hue:[.66,.9,.72],hue2:[.9,1,.6],flare:1.35,lobes:6,knot:.09},
 TwistedTree_1:{seed:101,h:16,tk:.55,r:.62,tp:.45,bl:7.4,nb:9,nt:8,nl:7,leaf:1.3,a0:1.4,a1:.6,b0:.36,gn:.5,lean:.32,bu:.7,bg:.85,bark:'willow',btint:'#a89a88',tile:1.3,lf:'oak',hue:[.62,.84,.62],hue2:[.92,.95,.5],flare:1.5,lobes:5,knot:.14,ns:10},
 TwistedTree_4:{seed:131,h:18,tk:.55,r:.66,tp:.45,bl:7,nb:10,nt:8,nl:7,leaf:1.3,a0:1.35,a1:.55,b0:.34,gn:.55,lean:-.24,bu:.7,bg:.85,bark:'willow',btint:'#a89a88',tile:1.3,lf:'oak',hue:[.6,.84,.66],hue2:[.9,.98,.52],flare:1.5,lobes:5,knot:.14,ns:10},
 Pine_1:{con:1,seed:7,h:7.4,r:.17,rings:15,per:5,b0:.12,bl:2.3,leaf:1,bark:'pine',lf:'pine',hue:[.78,.92,.86]},Pine_4:{con:1,seed:8,h:10.3,r:.21,rings:19,per:5,b0:.13,bl:2.6,leaf:1.08,bark:'pine',lf:'pine',hue:[.72,.9,.84]},Pine_5:{con:1,seed:9,h:8.8,r:.2,rings:15,per:5,b0:.2,bl:2.8,leaf:1.1,pw:.7,bark:'pine',lf:'pine',hue:[.84,.95,.78]},
 GiantPine_1:{con:1,seed:15,h:17.6,r:.42,rings:24,per:6,b0:.16,bl:4.8,leaf:1.7,bark:'pine',tile:1.2,lf:'pine',hue:[.68,.86,.8],flare:1},GiantPine_4:{con:1,seed:16,h:17,r:.45,rings:20,per:6,b0:.26,bl:6,leaf:1.9,pw:.7,bark:'pine',tile:1.2,lf:'pine',hue:[.62,.84,.8],flare:1},
 DeadTree_1:{seed:201,h:9,tk:.6,r:.36,tp:.4,bl:3.6,nb:8,nt:5,a0:1.2,a1:.5,b0:.4,gn:.35,bg:.9,bark:'willow',btint:'#8f8880',lean:.14,flare:1.2},DeadTree_3:{seed:203,h:12.6,tk:.66,r:.4,tp:.36,bl:3.6,nb:9,nt:5,a0:1.3,a1:.45,b0:.38,gn:.28,bg:.8,bark:'willow',btint:'#8f8880',lean:-.12,flare:1.2},DeadTree_5:{seed:207,h:15.8,tk:.7,r:.46,tp:.34,bl:4.6,nb:10,nt:5,a0:1.3,a1:.45,b0:.36,gn:.3,bg:.8,bark:'willow',btint:'#8f8880',lean:.08,flare:1.2}};
// low bushes: twigs from one root, leaves all over
function bush(o){const r=rng(o.seed),F=[];for(let i=0;i<o.n;i++){const u=r(),a=i*2.4,el=Math.acos(1-u*.98),rr=Math.pow(r(),.4),d=V3(Math.cos(a)*Math.sin(el),Math.cos(el)*.9+.05,Math.sin(a)*Math.sin(el));const p=V3(d.x*o.w*rr,Math.max(.02,d.y*o.h*rr),d.z*o.w*rr).addScaledVector(d,-o.leaf*.45);p.y=Math.max(0,p.y);d.y+=.35;F.push({p,d:d.normalize().clone(),s:o.leaf*r.range(.8,1.2),k:r()})}return F}
const BU={Bush_Common:{seed:3,n:64,w:.95,h:1.2,leaf:.62,lf:'ash',hue:[.84,.96,.82],hue2:[1.1,1.05,.6]},Bush_Common_Flowers:{seed:4,n:64,w:.95,h:1.2,leaf:.62,lf:'oak',hue:[.86,1,.8],hue2:[1.1,1.05,.6]},Bush_Large:{seed:6,n:110,w:1.7,h:2.5,leaf:.95,lf:'oak',hue:[.72,.9,.72],hue2:[1,1,.55]}};
export function growTrees(recolor){const M=A.mats,leaf=(k,map,o)=>M[k]??=foliage(new THREE.MeshLambertMaterial({map}),'fol',o);
  const pink=recolor(TX.l_aspen,-62,.62,1.5);
  const lm=o=>{const k='nature:Leaves_'+(o.lmat||o.lf);leaf(k,o.lmat=='Blossom'?pink:TX['l_'+o.lf]);return k},bm=o=>{const k='nature:Bark_'+o.bark+(o.btint||'');M[k]??=barkMat(o.bark,o.btint);return k};
  for(const n in SP){const o=SP[n],S=o.con?conifer(o):broad(o);S.lods=[];(A.trunk??={})[n]={P:S.L[0].P,R:S.L[0].R};for(let l=0;l<2;l++){const parts=[{geo:barkGeo(S,o,l),mat:bm(o)}];if(S.F.length&&o.lf)parts.push({geo:leafGeo(S.F,o,l),mat:lm(o)});A.piece[n+'@'+l]=parts}}
  for(const n in BU){const o=BU[n],F=bush(o),old=(A.piece[n]||[]).filter(p=>/Flower/.test(p.mat));A.piece[n]=[{geo:leafGeo(F,{...o,single:0,dark:.34},0),mat:lm(o)},...old]}}
