// Post-processing: ambient occlusion, bloom, sun shafts, depth of field, film grade.
import {THREE,U,V3} from './util.js';
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
  constructor(r){this.r=r;this.scene=new THREE.Scene();this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null);this.quad.frustumCulled=false;this.scene.add(this.quad);this.q={msaa:4,ao:true,rays:true,bloom:true};
    this.fx={sense:0,insane:0,hurt:0,dof:0,focus:6,letter:0,fade:0,sat:1,tint:new THREE.Color('#fff'),exp:1,poison:0,flash:0};
    const mk=(fs,un)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 vUv;\n'+fs,uniforms:un,depthTest:false,depthWrite:false});
    const T=()=>({value:null});
    this.mDown=mk('uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=texture2D(t,vUv+px*vec2(-1,-1)).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb+texture2D(t,vUv+px*vec2(-1,1)).rgb+texture2D(t,vUv+px*vec2(1,1)).rgb;c*=.25;c=min(c,vec3(12.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.2,l);}gl_FragColor=vec4(c,1.);}',{t:T(),px:{value:new THREE.Vector2()},th:{value:0}});
    this.mUp=mk('uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=texture2D(t,vUv+px*vec2(i,j)).rgb*(i==0&&j==0?4.:(i==0||j==0)?2.:1.);gl_FragColor=vec4(c/16.+texture2D(b,vUv).rgb,1.);}',{t:T(),b:T(),px:{value:new THREE.Vector2()}});
    this.mAO=mk(`uniform sampler2D d;uniform vec2 px,nf;uniform float asp,tf;float lz(vec2 u){float z=texture2D(d,u).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
 void main(){float z=lz(vUv);if(z>140.){gl_FragColor=vec4(1.);return;}float o=0.;float a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)*6.28;float R=.85/(z*tf);R=clamp(R,px.x*3.,.09);
 vec2 e=px*1.5;float dx=min(abs(lz(vUv+vec2(e.x,0.))-z),abs(z-lz(vUv-vec2(e.x,0.)))),dy=min(abs(lz(vUv+vec2(0.,e.y))-z),abs(z-lz(vUv-vec2(0.,e.y))));
 for(int i=0;i<10;i++){float fi=(float(i)+.5)/10.;float an=a+float(i)*2.4;vec2 of=vec2(cos(an),sin(an)*asp)*R*fi;float s=lz(vUv+of)+lz(vUv-of);float df=z-s*.5;float bias=.012*z*.1+.01+(dx+dy)*.2;o+=smoothstep(bias,bias+.22,df)*(1.-smoothstep(.5,2.2,df));}
 float k=1.-o/10.*1.15;gl_FragColor=vec4(vec3(mix(clamp(k,0.,1.),1.,smoothstep(70.,140.,z))),1.);}`,{d:T(),px:{value:new THREE.Vector2()},nf:{value:new THREE.Vector2()},asp:{value:1},tf:{value:1}});
    this.mRay=mk(`uniform sampler2D t,d;uniform vec2 s;uniform float k;void main(){vec2 dl=(s-vUv)/22.;vec2 u=vUv;float w=1.;vec3 c=vec3(0.);u+=dl*fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);for(int i=0;i<22;i++){float z=texture2D(d,u).r;vec3 q=min(texture2D(t,u).rgb,vec3(3.));c+=q*step(.99999,z)*w;w*=.94;u+=dl;}gl_FragColor=vec4(c/22.*k*exp(-length((s-vUv)*vec2(1.6,1.))*1.9),1.);}`,{t:T(),d:T(),s:{value:new THREE.Vector2()},k:{value:0}});
    this.mOut=mk(`uniform sampler2D t,b,ao,ry,d;uniform vec2 px,nf,apx;uniform float time,sense,insane,hurt,dof,focus,letter,fade,sat,ex,poison,flash,asp,useAO;uniform vec3 tint;
 float lz(vec2 u){float z=texture2D(d,u).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 vec3 aces(vec3 x){x*=.62;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec2 u=vUv;if(insane>0.){u+=vec2(sin(u.y*9.+time*1.7),cos(u.x*8.+time*1.3))*.006*insane;}
  vec3 c;vec2 cd=u-.5;float r2=dot(cd,cd);
  if(dof>.01){float z=lz(u);float co=clamp(abs(z-focus)/max(focus,1.)*1.1-.12,0.,1.)*dof;if(z<focus)co*=.6;if(z>nf.y*.92)co*=.12;c=vec3(0.);float W=0.;for(int i=0;i<18;i++){float a=float(i)*2.39996,ra=sqrt((float(i)+.5)/18.);vec2 o=vec2(cos(a),sin(a)*asp)*ra*co*.0085;vec3 q=min(texture2D(t,u+o).rgb,vec3(6.));float w=1.+dot(q,vec3(.3))*.6;c+=q*w;W+=w;}c/=W;}
  else{float ca=(.0012*r2+.006*insane*r2+hurt*.004*r2);c=vec3(texture2D(t,u+cd*ca).r,texture2D(t,u).g,texture2D(t,u-cd*ca).b);}
  if(useAO>.5){float a=(texture2D(ao,u+apx*vec2(-1.,-1.)).r+texture2D(ao,u+apx*vec2(1.,-1.)).r+texture2D(ao,u+apx*vec2(-1.,1.)).r+texture2D(ao,u+apx*vec2(1.,1.)).r+texture2D(ao,u).r)*.2;c*=mix(vec3(1.),vec3(a),.8);}
  c+=texture2D(b,u).rgb*.13+texture2D(ry,u).rgb;c*=ex;
  if(sense>0.){float l=dot(c,vec3(.3,.55,.15));vec3 s=vec3(l)*vec3(1.05,.92,.72);s*=1.-smoothstep(.1,.42,r2)*.8;c=mix(c,s,sense*.86);}
  c=aces(c*tint);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat*(1.-insane*.35));c=mix(c,c*c*(3.-2.*c),.22);c=pow(c,vec3(1./2.2));
  c*=1.-smoothstep(.16,.72,r2)*.42;c=mix(c,vec3(.42,.02,.02),smoothstep(.06,.5,r2)*hurt);c=mix(c,vec3(.15,.35,.05),smoothstep(.08,.5,r2)*poison*.6);c+=flash;
  c+=(h(u+fract(time))-.5)*.022;float lb=letter*.105;if(vUv.y<lb||vUv.y>1.-lb)c=vec3(0.);c*=1.-fade;gl_FragColor=vec4(c,1.);}`,
      {t:T(),b:T(),ao:T(),ry:T(),d:T(),px:{value:new THREE.Vector2()},apx:{value:new THREE.Vector2()},nf:{value:new THREE.Vector2()},time:U.uTime,tint:{value:this.fx.tint},asp:{value:1},useAO:{value:1},ex:{value:1},...Object.fromEntries(['sense','insane','hurt','dof','focus','letter','fade','sat','poison','flash'].map(k=>[k,{value:0}]))});
    this.black=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);this.black.needsUpdate=true;this.white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);this.white.needsUpdate=true}
  size(w,h){this.w=w;this.h=h;const o={type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:false};this.dispose();this.main=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:this.q.msaa,generateMipmaps:false});this.main.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
    this.down=[];this.up=[];let a=w,b=h;for(let i=0;i<6;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);this.down.push(new THREE.WebGLRenderTarget(a,b,o));this.up.push(new THREE.WebGLRenderTarget(a,b,o))}
    this.ao=new THREE.WebGLRenderTarget(Math.max(2,w>>1),Math.max(2,h>>1),{depthBuffer:false});this.ray=new THREE.WebGLRenderTarget(Math.max(2,w>>2),Math.max(2,h>>2),o)}
  dispose(){if(!this.main)return;this.main.depthTexture.dispose();for(const t of [this.main,...this.down,...this.up,this.ao,this.ray])t.dispose()}
  pass(m,t){this.quad.material=m;this.r.setRenderTarget(t);this.r.render(this.scene,this.cam)}
  render(scene,cam){const r=this.r,q=this.q,M=this.main;r.setRenderTarget(M);r.render(scene,cam);const nf=[cam.near,cam.far],o=this.mOut.uniforms;
    if(q.bloom){let src=M.texture,w=this.w,h=this.h;this.down.forEach((d,i)=>{const u=this.mDown.uniforms;u.t.value=src;u.px.value.set(.5/w,.5/h).multiplyScalar(i?1:1);u.th.value=i?0:.85;this.pass(this.mDown,d);src=d.texture;w=d.width;h=d.height});
      let up=src;for(let i=4;i>=0;i--){const u=this.mUp.uniforms;u.t.value=up;u.b.value=this.down[i].texture;u.px.value.set(1/this.down[i+1].width,1/this.down[i+1].height);this.pass(this.mUp,this.up[i]);up=this.up[i].texture}o.b.value=up}else o.b.value=this.black;
    if(q.ao){const u=this.mAO.uniforms;u.d.value=M.depthTexture;u.px.value.set(1/this.w,1/this.h);u.nf.value.set(...nf);u.asp.value=this.w/this.h;u.tf.value=Math.tan(cam.fov*Math.PI/360)*2;this.pass(this.mAO,this.ao);o.ao.value=this.ao.texture}else o.ao.value=this.white;o.useAO.value=q.ao?1:0;
    let rk=0;if(q.rays&&this.rayK>0){const s=V3().copy(U.uSunDir.value).multiplyScalar(500).add(cam.position).project(cam);const f=V3();cam.getWorldDirection(f);const fd=f.dot(U.uSunDir.value);if(fd>.05){rk=this.rayK*Math.min(1,fd*2);this.mRay.uniforms.s.value.set(s.x*.5+.5,s.y*.5+.5)}}
    if(rk>0){const u=this.mRay.uniforms;u.t.value=M.texture;u.d.value=M.depthTexture;u.k.value=rk;this.pass(this.mRay,this.ray);o.ry.value=this.ray.texture}else o.ry.value=this.black;
    o.t.value=M.texture;o.d.value=M.depthTexture;o.px.value.set(1/this.w,1/this.h);o.apx.value.set(1.2/(this.w>>1),1.2/(this.h>>1));o.nf.value.set(...nf);o.asp.value=this.w/this.h;for(const k of ['sense','insane','hurt','dof','focus','letter','fade','sat','poison','flash'])o[k].value=this.fx[k];o.ex.value=this.fx.exp;this.pass(this.mOut,null)}
}
