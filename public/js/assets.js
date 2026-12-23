// Loads the packed models and turns them into reusable merged geometry.
import {THREE,U,patch,baseUniforms,canvasTex} from './util.js';
import {grainUV,grained,grainedTri,weathered} from './surf.js';
import {GLTFLoader} from '../lib/GLTFLoader.js';
import {mergeGeometries,mergeVertices} from '../lib/BufferGeometryUtils.js';
export const A={piece:{},mats:{},clips:{},animals:{},char:null};
const FILES={chars:2.43,anims:5.11,animals:1.6,farm:.69,nature:6.67,village:1.51,props:1.72};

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
function prepMat(m,f){if(f=='nature'&&TINT[m.name]&&m.map)m.map=recolor(m.map,...TINT[m.name]);const n=m.name||'';m.vertexColors=true;m.metalness=Math.min(m.metalness,.75);if(/Leaves|Leaf|Vine|Grass/.test(n)){leafMat(m)}else if(/Flowers|Mushrooms/.test(n)){m.side=THREE.DoubleSide;m.alphaTest=.4;m.transparent=false;leafMat(m)}
  else if(/Glass/.test(n)){m.color.set('#2a3038');m.emissive=new THREE.Color('#ffb45a');m.emissiveIntensity=0;m.roughness=.25;m.transparent=false;A.glass=m}
  else if(/^Bark|Rock/.test(n)){m.roughness=.92;grainedTri(m,/Bark/.test(n)?'bark':'rock',/Bark/.test(n)?{layer:6,amt:.7,bump:.03}:{layer:2,scale:.22,amt:.8,bump:.05})}
  else if(f=='props'){m.roughness=.8;if(!/glass|light|glow|flame|candle/i.test(n))grainedTri(m,'prop');if(m.map)m.map.anisotropy=4}else{m.roughness=.9;if(f=='village')weathered(m,n)}
  if(m.map)m.map.anisotropy=4;return m}
// wind sway + light glowing through leaves
export function leafMat(m){m.side=THREE.DoubleSide;m.alphaTest=m.alphaTest||.45;m.transparent=false;m.roughness=.85;m.metalness=0;
  patch(m,'leaf2',sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime,uWind;').replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  {vec3 ip=instanceMatrix[3].xyz;float hh=max(position.y,0.);float sw=sin(uTime*1.1+ip.x*.13+ip.z*.17)+.5*sin(uTime*2.3+ip.x*.31);float fl=sin(uTime*3.7+position.x*2.1+position.z*1.7+ip.x);transformed.x+=(sw*.012*hh+fl*.022*min(hh,3.))*uWind;transformed.z+=(sw*.007*hh+fl*.018*min(hh,3.))*uWind;}
  #endif`);
   /* leaves right in front of the lens melt away */sh.fragmentShader=sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
{float cd=length(vViewPosition);if(cd<3.4&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(1.5,3.4,cd))discard;}`).replace('#include <opaque_fragment>',`#if defined(USE_FOG)&&(NUM_DIR_LIGHTS>0)
   {float tr=pow(max(dot(normalize(vFogW-cameraPosition),uSunDir),0.),3.);outgoingLight+=diffuseColor.rgb*directionalLights[0].color*tr*.3;}
   #endif
#include <opaque_fragment>`)});
  return m}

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
  S('flat',{roughness:.85,side:THREE.DoubleSide});S('flatShade',{roughness:.9,flatShading:true});S('metal',{roughness:.5,metalness:.55,side:THREE.DoubleSide});S('weapon',{roughness:.42,metalness:.55});S('cloth',{roughness:.95,side:THREE.DoubleSide});
  grained(A.mats.flat,'flat',{amt:.9,bump:.014,rough:.35});grained(A.mats.flatShade,'shade',{amt:.9,bump:.016,rough:.2});grained(A.mats.cloth,'cloth',{layer:7,scale:2.2,amt:.8,bump:.004});grained(A.mats.metal,'metal',{layer:3,scale:1.6,amt:.55,bump:.003,rough:.5});
  S('glow',{roughness:.5,emissive:'#ffffff',emissiveIntensity:1});patch(A.mats.glow,'glow',sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance=vColor.rgb*2.6;')});
  S('crystal',{roughness:.15,metalness:.1,flatShading:true,transparent:true,opacity:.92});patch(A.mats.crystal,'crystal',sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance=vColor.rgb*(.55+.9*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.));')});
  // re-tinted roofs for the other towns
  const roof=Object.keys(A.mats).find(k=>/RoundTiles/.test(k));A.roofKey=roof;const grey=recolor(A.mats[roof].map,0,0,1.9);grey.wrapS=grey.wrapT=THREE.RepeatWrapping;
  for(const [k,c] of [['roofBlue','#5d87a8'],['roofPurple','#74599c'],['roofMoss','#6f7a4c'],['roofGrey','#6c6a70'],['roofGold','#e8c678'],['roofTeal','#4f9a9c'],['roofReed','#b09a5a']]){const m=A.mats[roof].clone();m.map=grey;m.color.set(c);m.name=k;weathered(m,k);A.mats[k]=m}
  const pl=Object.keys(A.mats).find(k=>/MI_Plaster/.test(k));A.plasterKey=pl;const w=A.mats[pl].clone(),chalk=recolor(w.map,0,0,1.75);chalk.wrapS=chalk.wrapT=THREE.RepeatWrapping;w.map=chalk;w.color.set('#fbf3e2');w.name='plasterWhite';weathered(w,'pw');A.mats.plasterWhite=w;const w2=A.mats[pl].clone();w2.map=chalk;w2.color.set('#f0cf98');w2.name='plasterSand';weathered(w2,'ps');A.mats.plasterSand=w2;
}
