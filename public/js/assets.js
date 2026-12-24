// Loads the packed models and turns them into reusable merged geometry.
import {THREE,U,patch,baseUniforms,canvasTex} from './util.js';
import {foliage} from './trees.js';
import {grainUV,grained,grainedTri,weathered} from './surf.js';
import {GLTFLoader} from '../lib/GLTFLoader.js';
import {mergeGeometries,mergeVertices} from '../lib/BufferGeometryUtils.js';
export const A={piece:{},mats:{},clips:{},animals:{},char:null};
const FILES={chars:2.43,anims:5.11,animals:1.6,farm:.69,nature:.6,village:1.51,props:1.72};

// Convert any attribute to plain floats so pieces from different files can be merged.
export function plain(g,mtx,extra){const o=new THREE.BufferGeometry(),n=g.attributes.position.count;const f=(a,k)=>{const r=new Float32Array(n*k);for(let i=0;i<n;i++)for(let j=0;j<k;j++)r[i*k+j]=a.getComponent(i,j);return r};
  o.setAttribute('position',new THREE.BufferAttribute(f(g.attributes.position,3),3));o.setAttribute('normal',new THREE.BufferAttribute(g.attributes.normal?f(g.attributes.normal,3):new Float32Array(n*3),3));o.setAttribute('uv',new THREE.BufferAttribute(g.attributes.uv?f(g.attributes.uv,2):new Float32Array(n*2),2));
  if(extra?.color){const c=new Float32Array(n*3);const s=g.attributes.color;for(let i=0;i<n;i++)for(let j=0;j<3;j++)c[i*3+j]=(s?s.getComponent(i,j):1)*extra.color[j];o.setAttribute('color',new THREE.BufferAttribute(c,3))}
  o.setIndex(g.index?Array.from(g.index.array):[...Array(n).keys()]);if(mtx)o.applyMatrix4(mtx);if(mtx&&mtx.determinant()<0){const ix=o.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}}return o}

export async function loadAssets(progress){const got={};let total=Object.values(FILES).reduce((a,b)=>a+b);const L=new GLTFLoader();const out={};
  const base=new URL('../assets/',import.meta.url).href;
  await Promise.all(Object.keys(FILES).map(async k=>{const res=await fetch(base+k+'.glb');if(!res.ok)throw new Error(k+' '+res.status);let buf;if(res.body){const rd=res.body.getReader(),ch=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;ch.push(value);n+=value.length;got[k]=n/1e6;progress(Math.min(1,Object.values(got).reduce((a,b)=>a+b,0)/total))}const u=new Uint8Array(n);let o=0;for(const c of ch){u.set(c,o);o+=c.length}buf=u.buffer}else buf=await res.arrayBuffer();out[k]=await L.parseAsync(buf,base)}));
  // static pieces: name -> [{geo,mat}]
  for(const f of ['nature','village','props']){const g=out[f],js=g.parser.json;g.scene.updateMatrixWorld(true);for(let i=0;i<js.nodes.length;i++){const jn=js.nodes[i];if(!jn.name||jn.mesh==null&&!(/__\d+$/.test(jn.name)&&jn.children))continue;const o=await g.parser.getDependency('node',i);const nm=jn.name;const parts=[];o.traverse(m=>{if(m.isMesh&&(jn.mesh!=null||!g.parser.associations.has(m)||!js.nodes[g.parser.associations.get(m).nodes]?.name)){m.updateWorldMatrix(true,false);const mt=m.material;const key=f+':'+(mt.name||mt.color.getHexString()+mt.metalness);A.mats[key]??=prepMat(mt,f);parts.push({geo:plain(m.geometry,m.matrixWorld,{color:f=='props'&&!mt.map?mt.color.toArray():[1,1,1]}),mat:key})}});(A.piece[nm.split('__')[0]]??=[]).push(...parts)}}
  for(const n in A.piece)if(n.startsWith('W_'))A.piece[n]=normWeapon(n,A.piece[n]);
  // animation clips
  for(const c of out.anims.animations)A.clips[c.name]=c;
  A.char=out.chars;A.charNodes={};{const js=out.chars.parser.json;for(let i=0;i<js.nodes.length;i++)if(js.nodes[i].mesh!=null){const o=await out.chars.parser.getDependency('node',i);A.charNodes[js.nodes[i].name]=o}}
  for(const f of ['animals','farm']){const g=out[f],js=g.parser.json;for(let i=0;i<js.nodes.length;i++)if(js.nodes[i].mesh!=null){const o=await g.parser.getDependency('node',i);A.animals[js.nodes[i].name]={node:o,clips:{}}}for(const c of g.animations){const [n,k]=c.name.split('|');A.animals[n].clips[k]=c}}
  return A}

// Recolour a texture: hue rotation (degrees), saturation, brightness. Works without canvas filters (Safari).
export function recolor(tex,hue=0,sat=1,bri=1){const im=tex.image,w=im.width,h=im.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,w,h).data,a=hue*Math.PI/180,C=Math.cos(a),S=Math.sin(a);
  const M=[.213+C*.787-S*.213,.715-C*.715-S*.715,.072-C*.072+S*.928,.213-C*.213+S*.143,.715+C*.285+S*.14,.072-C*.072-S*.283,.213-C*.213-S*.787,.715-C*.715+S*.715,.072+C*.928+S*.072];const o=new Uint8Array(d.length);let R=0,G=0,B=0,n=0;
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];let p=M[0]*r+M[1]*g+M[2]*b,q=M[3]*r+M[4]*g+M[5]*b,s=M[6]*r+M[7]*g+M[8]*b;const l=.213*p+.715*q+.072*s;p=(l+(p-l)*sat)*bri;q=(l+(q-l)*sat)*bri;s=(l+(s-l)*sat)*bri;o[i]=p<0?0:p>255?255:p;o[i+1]=q<0?0:q>255?255:q;o[i+2]=s<0?0:s>255?255:s;o[i+3]=d[i+3];if(d[i+3]>200){R+=o[i];G+=o[i+1];B+=o[i+2];n++}}
  if(n)for(let i=0;i<o.length;i+=4)if(o[i+3]<24){o[i]=R/n;o[i+1]=G/n;o[i+2]=B/n}
  const t=new THREE.DataTexture(o,w,h,THREE.RGBAFormat);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=tex.wrapS;t.wrapT=tex.wrapT;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
const TINT={Leaves_Birch:[30,.85,1.25],Leaves_TwistedTree:[128,.55,1.15],Leaves_TallThick:[-72,.6,1],Leaves_CherryBlossom:[18,.7,1.12],Leaves_GiantPine:[0,.85,1.05]};
function prepMat(m,f){if(f=='nature'&&TINT[m.name]&&m.map)m.map=recolor(m.map,...TINT[m.name]);const n=m.name||'';m.vertexColors=true;m.metalness=Math.min(m.metalness,.75);if(/Leaves|Leaf|Vine|Grass/.test(n)){leafMat(m);if(/MI_Vine/.test(n))m.color.set('#8f9a62')}else if(/Flowers|Mushrooms/.test(n)){m.side=THREE.DoubleSide;m.alphaTest=.4;m.transparent=false;leafMat(m)}
  else if(/Glass/.test(n)){m.color.set('#2a3038');m.emissive=new THREE.Color('#ffb45a');m.emissiveIntensity=0;m.roughness=.25;m.transparent=false;A.glass=m;/* most windows have somebody at home after dark */patch(m,'glass',sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#ifdef USE_FOG
  {vec3 q=floor(vFogW/vec3(2.6,3.1,2.6)+.5);float h=fract(sin(dot(q,vec3(12.99,78.23,37.72)))*43758.5),h2=fract(h*57.3);float on=step(.3,h)*uLamp.w*step(900.,uLamp.z);float fl=.93+.07*sin(uTimeF*(3.+h*4.)+h*40.);totalEmissiveRadiance=mix(vec3(1.,.36,.07),vec3(1.,.52,.17),h2)*on*fl*(.75+.8*h2)*(.75+.5*texture2D(tNz,vFogW.xy*.2+vFogW.zy*.2).r);}
  #endif`)})}
  else if(/^Bark|Rock/.test(n)){m.roughness=.92;grainedTri(m,/Bark/.test(n)?'bark':'rock',/Bark/.test(n)?{layer:6,amt:.7,bump:.03}:{layer:2,scale:.22,amt:.8,bump:.05})}
  else if(f=='props'){m.roughness=.8;if(!/glass|light|glow|flame|candle/i.test(n))grainedTri(m,'prop');if(m.map)m.map.anisotropy=4}else{m.roughness=.9;if(f=='village')weathered(m,n)}
  if(m.map)m.map.anisotropy=4;return m}
// wind sway + light glowing through leaves
export const leafMat=m=>foliage(m,'fol',{cut:m.alphaTest||.42});

// Weapons: recentre so that the grip is at the origin and the blade points up +Y
function normWeapon(n,parts){const g=mergeGeometries(parts.map(p=>p.geo));g.computeBoundingBox();const b=g.boundingBox,s=b.getSize(new THREE.Vector3());A.wdim??={};A.wdim[n]=s.toArray().map(x=>+x.toFixed(2)).concat(b.min.toArray().map(x=>+x.toFixed(2)));return [{geo:g,mat:'weapon'}]}

const GRAIN=new Set(['flat','flatShade','cloth','metal']);
// Collects pieces and merges them per material
export class Builder{
  constructor(){this.b={};this.m=new THREE.Matrix4();this.stack=[]}
  add(name,x=0,y=0,z=0,ry=0,s=1,o={}){const ps=A.piece[name];if(!ps){console.warn('missing piece',name);return this}
    const m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx||0,ry,o.rz||0,'YXZ')),Array.isArray(s)?new THREE.Vector3(...s):new THREE.Vector3(s,s,s));m.premultiply(this.m);
    for(const p of ps){if(o.only&&!o.only.test(p.mat))continue;const g=p.geo.clone();if(o.tint){const c=g.attributes.color,t=new THREE.Color(o.tint);for(let i=0;i<c.count;i++)c.setXYZ(i,c.getX(i)*t.r,c.getY(i)*t.g,c.getZ(i)*t.b)}g.applyMatrix4(m);if(m.determinant()<0){const ix=g.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}}(this.b[(o.mat||{})[p.mat]||p.mat]??=[]).push(g)}return this}
  geo(g,mat,x=0,y=0,z=0,ry=0,s=1,o={}){const c=new THREE.Color(o.color||'#fff');const q=plain(g,null,{color:c.toArray()});if(GRAIN.has(mat)){const k=Array.isArray(s)?s:[s,s,s];q.setAttribute('uv',new THREE.BufferAttribute(grainUV(g,...k.map(Math.abs)),2))}const m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx||0,ry,o.rz||0,'YXZ')),Array.isArray(s)?new THREE.Vector3(...s):new THREE.Vector3(s,s,s));q.applyMatrix4(m.premultiply(this.m));(this.b[mat]??=[]).push(q);return this}
  parts(){const out=[];for(const k in this.b){const g=mergeGeometries(this.b[k]);g.computeBoundingSphere();g.computeBoundingBox();out.push({geo:g,mat:A.mats[k]||k,key:k})}return out}
  group(shadow=true){const G=new THREE.Group();for(const p of this.parts()){const m=new THREE.Mesh(p.geo,p.mat);m.castShadow=m.receiveShadow=shadow;G.add(m)}return G}
}
// Simple materials used by code-made geometry
export function makeMats(){const S=(k,o)=>A.mats[k]=new THREE.MeshStandardMaterial({vertexColors:true,...o});
  S('flat',{roughness:.85,side:THREE.DoubleSide});S('flatShade',{roughness:.9,flatShading:true});S('metal',{roughness:.4,metalness:.82,side:THREE.DoubleSide});S('weapon',{roughness:.3,metalness:.88});S('cloth',{roughness:.95,side:THREE.DoubleSide});
  grained(A.mats.flat,'flat',{amt:.9,bump:.014,rough:.35});grained(A.mats.flatShade,'shade',{amt:.9,bump:.016,rough:.2});grained(A.mats.cloth,'cloth',{layer:7,scale:2.2,amt:.8,bump:.004});grained(A.mats.metal,'metal',{layer:6,scale:2.4,amt:.22,bump:0,rough:.35});
  S('glow',{roughness:.5,emissive:'#ffffff',emissiveIntensity:1});patch(A.mats.glow,'glow',sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance=vColor.rgb*2.6;')});
  S('crystal',{roughness:.15,metalness:.1,flatShading:true,transparent:true,opacity:.92});patch(A.mats.crystal,'crystal',sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','float cf=1.-abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance=vColor.rgb*vColor.rgb*(.22+1.25*cf*cf);')});
  // still water in a basin, and water falling from a spout
  S('pool',{roughness:.06,metalness:0});patch(A.mats.pool,'pool',sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
 #ifdef USE_FOG
 {vec2 p=vFogW.xz;float t=uTimeF,e=.004;vec4 a=texture2D(tNz,p*.23+t*.021),b=texture2D(tNz,p.yx*.51-t*.033);vec2 g=vec2(texture2D(tNz,p*.23+t*.021+vec2(e,0.)).g-a.g+texture2D(tNz,p.yx*.51-t*.033+vec2(0.,e)).g-b.g,texture2D(tNz,p*.23+t*.021+vec2(0.,e)).g-a.g+texture2D(tNz,p.yx*.51-t*.033+vec2(e,0.)).g-b.g);normal=normalize(normal+(viewMatrix*vec4(-g.x,0.,-g.y,0.)).xyz*1.6);diffuseColor.rgb*=.7+.8*a.b*b.r;}
 #endif`)});
  S('pour',{roughness:.12,metalness:0,transparent:true,opacity:.62,depthWrite:false});patch(A.mats.pour,'pour',sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 #ifdef USE_FOG
 {float t=uTimeF,q=vFogW.x*3.1+vFogW.z*2.3;float s=texture2D(tNz,vec2(q*.55,vFogW.y*.16+t*.62)).r*.6+texture2D(tNz,vec2(q*1.4+.4,vFogW.y*.45+t*1.15)).g*.4;diffuseColor.a*=smoothstep(.22,.62,s)*1.25+.18;diffuseColor.rgb*=.75+.55*s;}
 #endif`)});
  // re-tinted roofs for the other towns
  const roof=Object.keys(A.mats).find(k=>/RoundTiles/.test(k));A.roofKey=roof;const grey=recolor(A.mats[roof].map,0,0,1.9);grey.wrapS=grey.wrapT=THREE.RepeatWrapping;
  for(const [k,c] of [['roofBlue','#5d87a8'],['roofPurple','#74599c'],['roofMoss','#6f7a4c'],['roofGrey','#6c6a70'],['roofGold','#e8c678'],['roofTeal','#4f9a9c'],['roofReed','#b09a5a']]){const m=A.mats[roof].clone();m.map=grey;m.color.set(c);m.name=k;weathered(m,k);A.mats[k]=m}
  const pl=Object.keys(A.mats).find(k=>/MI_Plaster/.test(k));A.plasterKey=pl;const w=A.mats[pl].clone(),chalk=recolor(w.map,0,0,1.75);chalk.wrapS=chalk.wrapT=THREE.RepeatWrapping;w.map=chalk;w.color.set('#fbf3e2');w.name='plasterWhite';weathered(w,'pw');A.mats.plasterWhite=w;const w2=A.mats[pl].clone();w2.map=chalk;w2.color.set('#f0cf98');w2.name='plasterSand';weathered(w2,'ps');A.mats.plasterSand=w2;
}
