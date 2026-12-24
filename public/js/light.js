// Light for the whole country: hills, woods and clouds throw shade as far as the eye can see,
// clouds are marched a strip at a time into a picture of the sky, and that sky is what shiny things reflect.
import {THREE,U,V3,rng,clamp} from './util.js';
const C=THREE.ShaderChunk;
Object.assign(U,{tShade:{value:null},uShade:{value:new THREE.Vector4(1,0,0,0)},uShN:{value:new THREE.Vector4(0,0,62,0)},tNz:{value:null},uCl:{value:new THREE.Vector4(.4,0,0,0)},tSky:{value:null},tSky2:{value:null},uSkyK:{value:0},tLamp:{value:null},uLamp:{value:new THREE.Vector4(0,0,1,0)},uTopC:{value:new THREE.Color()},uHorC:{value:new THREE.Color()}});
// a soft tiling cloud of noise used by shade, water and sky
export function noiseTex(){const S=256,d=new Uint8Array(S*S*4),r=rng(77);const lay=(n,sd)=>{const g=new Float32Array(n*n);const q=rng(sd);for(let i=0;i<g.length;i++)g[i]=q();return (x,y)=>{x*=n;y*=n;const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=(i%n)+(j%n)*n,b=((i+1)%n)+(j%n)*n,c=(i%n)+((j+1)%n)*n,e=((i+1)%n)+((j+1)%n)*n;return (g[a]*(1-u)+g[b]*u)*(1-v)+(g[c]*(1-u)+g[e]*u)*v}};
  for(let c=0;c<4;c++){const O=[0,1,2,3,4,5].map(i=>lay([4,6,8,5][c]<<i,900+c*31+i));let lo=9,hi=-9;const f=new Float32Array(S*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){let a=.5,s=0;for(let i=0;i<5;i++){s+=a*O[i](x/S,y/S);a*=.5}f[y*S+x]=s;lo=Math.min(lo,s);hi=Math.max(hi,s)}for(let i=0;i<f.length;i++)d[i*4+c]=(f[i]-lo)/(hi-lo)*255}
  const t=new THREE.DataTexture(d,S,S,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return U.tNz.value=t}

// give every lit material the wide shade
C.lights_pars_begin=C.lights_pars_begin+`\nfloat sunK=1.;`;
{const a='directLight.color *= ( directLight.visible && receiveShadow ) ?';const i=C.lights_fragment_begin.indexOf('#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )');if(i<0)console.warn('light chunk changed');
 const j=C.lights_fragment_begin.indexOf('#endif',i);const blk=C.lights_fragment_begin.slice(i,j+6);
 C.lights_fragment_begin=C.lights_fragment_begin.replace(blk,`
 #if UNROLLED_LOOP_INDEX == 0
 {sunK=1.;
 #if defined(USE_FOG)
 vec2 sd=vFogW.xz-uShN.xy;float nr=1.-smoothstep(uShN.z*.72,uShN.z*.96,max(abs(sd.x),abs(sd.y)));
 #else
 float nr=1.;
 #endif
 #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
  directionalLightShadow = directionalLightShadows[ i ];
  if(receiveShadow&&directLight.visible&&nr>0.)sunK=mix(1.,getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ),nr);
 #endif
 #if defined(USE_FOG)
  sunK*=landShade(vFogW,nr);
 #endif
  directLight.color*=sunK;}
 #endif`)}
C.lights_fragment_begin+=`\n#if defined(RE_IndirectDiffuse)&&defined(USE_FOG)\nirradiance+=lampAt(vFogW,inverseTransformDirection(geometryNormal,viewMatrix).y);\n#endif\n`;
// reflections only: the soft fill comes from the sky and ground lights already, so skip the second lookup
C.lights_fragment_maps=C.lights_fragment_maps.replace(/iblIrradiance \+= getIBLIrradiance\([^;]*;/,'').replace('radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );','if(material.roughness<.93)radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness )*(.45+.55*sunK);');

const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Light{
  constructor(r){this.r=r;this.scene=new THREE.Scene();this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.scene.add(this.quad);if(!U.tNz.value)noiseTex();
    this.k=0;this.sky=[0,1,2].map(()=>new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,minFilter:THREE.LinearFilter,generateMipmaps:false}));this.si=0;this.strip=0;this.dirA=V3();this.dirB=V3(9,9,9);this.envT=0;this.pm=new THREE.PMREMGenerator(r)}
  // T: terrain; can: how tall whatever stands on each square is (0-255 = 0-40 m)
  land(T,can,q){const S=q>=2?2048:1024;this.T=T;const n=Math.sqrt(can.length);this.can=new THREE.DataTexture(can,n,n,THREE.RedFormat);this.can.magFilter=this.can.minFilter=THREE.LinearFilter;this.can.needsUpdate=true;
    this.sh=[0,1].map(()=>new THREE.WebGLRenderTarget(S,S,{type:THREE.HalfFloatType,format:THREE.RGFormat,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false}));this.S=S;
    this.mSh=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:VS,uniforms:{tH:{value:T.tH},tCn:{value:this.can},uSize:{value:new THREE.Vector2(T.size,T.res)},L:{value:V3()}},
      fragmentShader:`precision highp sampler2D;varying vec2 vUv;uniform sampler2D tH,tCn;uniform vec2 uSize;uniform vec3 L;
 float hA(vec2 uv){ivec2 i=ivec2(clamp(uv*(uSize.y-1.)+.5,vec2(0.),vec2(uSize.y-1.)));return texelFetch(tH,i,0).r;}
 float hS(vec2 uv){vec2 p=clamp(uv*(uSize.y-1.),vec2(0.),vec2(uSize.y-1.001)),f=fract(p);ivec2 i=ivec2(p);return mix(mix(texelFetch(tH,i,0).r,texelFetch(tH,i+ivec2(1,0),0).r,f.x),mix(texelFetch(tH,i+ivec2(0,1),0).r,texelFetch(tH,i+ivec2(1,1),0).r,f.x),f.y);}
 void main(){vec2 d=normalize(L.xz+1e-5);float tn=max(L.y,.03)/max(length(L.xz),.02);float a=-60.,b=-60.;float t=0.,s=2.4;float h0=hS(vUv);b=h0+texture2D(tCn,vUv).r*40.*.55-2.;
 for(int i=0;i<34;i++){t+=s;s*=1.115;vec2 u=vUv+d*t/uSize.x;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;float h=max(i<9?hS(u):hA(u),0.)-t*tn;/* a slope must not shade itself */a=max(a,h-.3-2.4*exp(-t*.075));b=max(b,h-2.*exp(-t*.075)+texture2D(tCn,u).r*40.*.9);}
 gl_FragColor=vec4(a,max(a,b),0.,1.);}`});
    this.fi=0;this.row=0;this.full=true}
  draw(m,t){this.quad.material=m;const o=this.r.getRenderTarget(),au=this.r.autoClear;this.r.autoClear=false;this.r.setRenderTarget(t);this.r.render(this.scene,this.cam);this.r.setRenderTarget(o);this.r.autoClear=au}
  // strips keep the cost of each frame tiny
  shadeStep(on){U.uShade.value.set(this.T?.size||1,on&&this.T?1:0,0,0);if(!on||!this.T)return;const sd=U.uSunDir.value;if(sd.distanceTo(this.dirB)>.12&&!this.full){this.full=true;this.busy=0;this.fresh=3;this.strip=0}if(this.full||this.busy||sd.distanceTo(this.dirB)>.012){if(!this.busy){this.busy=1;this.row=0;this.dirB.copy(sd)}const n=this.full?1:48,h=Math.ceil(this.S/n),t=this.sh[1-this.fi];this.mSh.uniforms.L.value.copy(this.dirB);t.scissorTest=true;t.scissor.set(0,this.row*h,this.S,h);this.draw(this.mSh,t);if(++this.row>=n){this.busy=0;this.full=false;this.fi=1-this.fi;U.tShade.value=t.texture}}}
  lamps(z,k){const w=z.id=='world',L=z.lights;U.uLamp.value.w=k;if(z===this.lz&&L.length===this.ln)return;this.lz=z;this.ln=L.length;const l=L.filter(q=>!q.off&&!q.mv&&q.i>0&&(!w||q.night));for(const q of L)q.map=l.includes(q)?1:0;if(!l.length){this.ln=L.length;U.uLamp.value.z=1;U.uLamp.value.x=1e7;return}
    let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const q of l){a=Math.min(a,q.x-q.r);b=Math.max(b,q.x+q.r);c=Math.min(c,q.z-q.r);d=Math.max(d,q.z+q.r)}const S=Math.max(b-a,d-c,20),cx=(a+b)/2,cz=(c+d)/2,R=S>900?2048:S>300?1024:512;if(this.lt?.width!=R){this.lt?.dispose();this.lt=new THREE.WebGLRenderTarget(R,R,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter})}
    const g=new THREE.InstancedBufferGeometry(),pq=this.quad.geometry;g.index=pq.index;g.setAttribute('position',pq.attributes.position);const P=new Float32Array(l.length*4),Q=new Float32Array(l.length*3),k0=new THREE.Color();l.forEach((q,i)=>{P.set([(q.x-cx)/S*2,(q.z-cz)/S*2,q.r*1.25/S*2,q.y],i*4);k0.set(q.c);{const m=Math.max(k0.r,k0.g,k0.b)*.22;k0.r+=m;k0.g+=m;k0.b+=m}Q.set([k0.r*q.i,k0.g*q.i,k0.b*q.i],i*3)});g.setAttribute('aP',new THREE.InstancedBufferAttribute(P,4));g.setAttribute('aC',new THREE.InstancedBufferAttribute(Q,3));g.instanceCount=l.length;
    this.mL??=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,vertexShader:'attribute vec4 aP;attribute vec3 aC;varying vec2 q;varying vec3 c;varying vec2 h;void main(){q=position.xy;c=aC;h=vec2(aP.w,aP.z);gl_Position=vec4(aP.xy+position.xy*aP.z,0.,1.);}',fragmentShader:'varying vec2 q;varying vec3 c;varying vec2 h;uniform float S;void main(){float r=length(q);if(r>1.)discard;float d=r*h.y*S*.5;float w=(1.-r*r);vec3 e=c*1.5*w*w/(d*d+5.);gl_FragColor=vec4(e,dot(e,vec3(1.))*h.x);}',uniforms:{S:{value:1}}});this.mL.uniforms.S.value=S;
    const o=this.quad.geometry,cc=this.r.getClearColor(new THREE.Color()),ca=this.r.getClearAlpha(),rt=this.r.getRenderTarget();this.r.setClearColor(0,0);this.r.setRenderTarget(this.lt);this.r.clear();this.r.setRenderTarget(rt);this.r.setClearColor(cc,ca);this.quad.geometry=g;this.draw(this.mL,this.lt);this.quad.geometry=o;g.index=null;g.dispose();U.tLamp.value=this.lt.texture;U.uLamp.value.set(cx,cz,S,k)}
  skySize(S){for(const t of this.sky)t.setSize(S,S);this.SS=S;this.fresh=3;
    this.mSky??=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:VS,uniforms:{tNz:U.tNz,uSunDir:U.uSunDir,uC:{value:.4},uT:{value:0},uO:{value:new THREE.Vector2()}},fragmentShader:`precision highp float;varying vec2 vUv;uniform sampler2D tNz;uniform vec3 uSunDir;uniform float uC,uT;uniform vec2 uO;
 float n3(vec3 p){float z=p.z*8.,i=floor(z),f=z-i;f=f*f*(3.-2.*f);vec2 a=p.xy+i*vec2(.137,.291),b=a+vec2(.137,.291);return mix(texture2D(tNz,a).b,texture2D(tNz,b).b,f);}
 float dens(vec3 p,bool fine){float h=clamp((p.y-1.3)/1.5,0.,1.);vec2 q=p.xz*.052+uO;float cov=texture2D(tNz,q).r*.62+texture2D(tNz,q*2.7+.3).g*.38;float lo=.66-uC*.42;float c=smoothstep(lo,lo+.3,cov);c*=smoothstep(0.,.12,h)*(1.-smoothstep(.28+.6*c,.5+.6*c,h));if(c<.01)return 0.;float d=n3(vec3(p.xz*.21+uO*3.,h*.55+uT*.004));if(fine)d=d*.7+n3(vec3(p.xz*.83-uO*4.,h*1.7))*.3;return clamp(c-(1.-d)*.62,0.,1.)*1.9;}
 void main(){vec2 q=vUv*2.-1.;float r2=dot(q,q);if(r2>1.08){gl_FragColor=vec4(0.,0.,0.,1.);return;}vec3 d=normalize(vec3(2.*q.x,max(1.-r2,.012),2.*q.y));
  float t0=1.3/(d.y+.045),t1=2.8/(d.y+.045);const int N=40;float st=(t1-t0)/float(N);float jit=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uT*3.7)*43758.5);float T=1.,sl=0.,am=0.;float mu=dot(d,uSunDir);float ph=.55+.75*pow(max(mu,0.),6.)+1.5*pow(max(mu,0.),40.);
  for(int i=0;i<N;i++){vec3 p=d*(t0+st*(float(i)+jit));p.y=1.3+1.5*(float(i)+jit)/float(N);float k=dens(p,true);if(k>.004){float s=0.;for(int j=1;j<=4;j++)s+=dens(p+uSunDir*float(j*j)*.055,false)*float(j)*.09;float li=exp(-s*3.4)*.86+exp(-s*.7)*.14;li*=1.-.45*exp(-k*5.);float a=1.-exp(-k*min(st,.34)*7.5);float hh=(p.y-1.3)/1.5;sl+=T*a*li*ph;am+=T*a*(.45+.55*hh);T*=1.-a;if(T<.02)break;}}
  float hz=smoothstep(0.,.085,d.y);gl_FragColor=vec4(sl/2.,am,0.,mix(1.,T,hz));gl_FragColor.xy*=hz;}`})}
  skyStep(cov,on){if(!on||!this.SS)return;const n=this.fresh?1:40,h=Math.ceil(this.SS/n),t=this.sky[(this.si+2)%3];const u=this.mSky.uniforms;if(this.strip==0){u.uC.value=cov;u.uT.value=U.uTime.value;u.uO.value.set(U.uTime.value*.00011,U.uTime.value*.00006)}t.scissorTest=true;t.scissor.set(0,this.strip*h,this.SS,h);this.draw(this.mSky,t);if(++this.strip>=n){this.strip=0;this.si=(this.si+1)%3;if(this.fresh)this.fresh--;U.tSky.value=this.sky[this.si].texture;U.tSky2.value=this.sky[(this.si+1)%3].texture}
    /* old picture fades into the new one while the next is drawn */U.uSkyK.value=this.fresh?1:clamp(this.strip/n)}
  // what metal, glass and wet stone see around them
  env(scene,dome,mat,key,dt){this.envT-=dt;if(this.envK==key||this.envT>0&&this.envK!=null)return;this.envK=key;this.envT=2.5;const s=this.es??=new THREE.Scene(),d=this.ed??=new THREE.Mesh(dome.geometry,mat);if(!d.parent)s.add(d);const o=this.rt;mat.uniforms.uEnv.value=1;const au=this.r.autoClear;this.rt=this.pm.fromScene(s,.02,.1,100);this.r.autoClear=au;mat.uniforms.uEnv.value=0;scene.environment=this.rt.texture;o?.dispose()}
}
