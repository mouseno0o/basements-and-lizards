// The desert's sand and the north's snow: how thick the air is, what flies in it, the storms, and the white that settles on things.
import {THREE,U,V3,R,clamp,lerp,damp,smooth,noise,emit} from './util.js';
import {biomeAt} from './earth.js';
import {G} from './core.js';
// the wind blows the same way everywhere, the way the trees lean
export const WIND={x:.89,z:.456};
const AIR=256,sun3=V3(),amb3=V3(),tmpC=new THREE.Color();
// a small map of where it is sandy and where it is snowy, for the shaders and for us
export function airMap(zone,T){const d=new Uint8Array(AIR*AIR*4),S=T.size;for(let j=0;j<AIR;j++)for(let i=0;i<AIR;i++){const x=((i+.5)/AIR-.5)*S,z=((j+.5)/AIR-.5)*S,w=biomeAt(x,z,T.height(x,z)),k=(j*AIR+i)*4;d[k]=w[9]*255;d[k+1]=w[5]*(1-w[9])*255;d[k+3]=255}
  const t=new THREE.DataTexture(d,AIR,AIR,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;U.tBio.value=t;
  zone.air=(x,z)=>{const u=clamp((x/S+.5)*AIR-.5,0,AIR-1.001),v=clamp((z/S+.5)*AIR-.5,0,AIR-1.001),i=u|0,j=v|0,f=u-i,g=v-j,q=(a,b,c)=>d[((j+b)*AIR+i+a)*4+c]/255,m=c=>lerp(lerp(q(0,0,c),q(1,0,c),f),lerp(q(0,1,c),q(1,1,c),f),g);return {snow:m(0),sand:m(1)}}}

const FLY_V=`attribute vec4 sd;uniform vec3 uOff,uVel;uniform float uKind,uT,uLen;varying vec2 vU;varying float vA;varying float vS;
void main(){float B=uKind<.5?24.:19.;float ow=.75+sd.w*.5;vec3 p=sd.xyz*B+uOff*ow;
 float sw=uKind<.5?.35:.85;p+=vec3(sin(uT*(.7+sd.w)+sd.y*30.),sin(uT*.8+sd.x*30.)*.5,cos(uT*.6+sd.z*30.))*sw;
 vec3 eye=cameraPosition;p=mod(p-eye,B)-B*.5+eye;vec4 mv=viewMatrix*vec4(p,1.);vec2 a=(viewMatrix*vec4(uVel,0.)).xy;float l=length(a);vec2 e=l>.01?a/l:vec2(0.,1.);
 float big=fract(sd.x*71.3);float s=uKind<.5?mix(.012,.03,big*big):mix(.022,.05,big*big);
 float st=s+min(l*uLen*ow,uKind<.5?.5:.2);vec2 q=e*position.y*st+vec2(-e.y,e.x)*position.x*s;mv.xy+=q;gl_Position=projectionMatrix*mv;
 vU=position.xy;vS=st/s;float d=length(p-eye);vA=(1.-smoothstep(B*.32,B*.5,d))*smoothstep(.5,2.2,d)*(uKind<.5?.75:1.)/(1.+.045*(vS-1.));}`;
const FLY_F=`varying vec2 vU;varying float vA,vS;uniform vec3 uC;uniform float uAl;void main(){float r=max(1.-abs(vU.x),0.)*max(1.-vU.y*vU.y,0.);if(vS<2.)r=pow(max(1.-length(vU),0.),.8);float a=clamp(r*2.2,0.,1.)*vA*uAl;if(a<.012)discard;gl_FragColor=vec4(uC,a);}`;
const N3=`uniform sampler2D tNz;`;
// The stream itself, right in front of your eyes: grains drawn out by their own speed, wrapped in three sleeves around the line of the wind.
// Look across the wind and it tears past sideways; look into it and it all comes at you from one point.
const VEIL_V='varying vec3 vD;void main(){vec4 e=inverse(projectionMatrix)*vec4(position.xy,1.,1.);vD=mat3(inverse(viewMatrix))*(e.xyz/e.w);gl_Position=vec4(position.xy,0.,1.);}';
const VEIL_F=`varying vec3 vD;uniform sampler2D tNz;uniform vec3 uW,uC;uniform float uS,uA,uG,uT,uSnow,uGrit;uniform vec2 uR;
float tx(vec2 p){return textureLod(tNz,p,0.).r;}
void main(){vec3 d=normalize(vD),w=uW,a=normalize(cross(w,vec3(0.,1.,0.))),b=cross(a,w);float c=dot(d,w),s=sqrt(max(1.-c*c,1e-4)),ph=atan(dot(d,b),dot(d,a))*.15915494,ct=c/s;float pole=smoothstep(.1,.8,s);
 float al=0.;for(int i=0;i<3;i++){float f=float(i),r=i==0?.9:i==1?2.2:5.,n=i==0?15.:i==1?31.:58.;float l=r*ct-uS*(1.05-.1*f)+tx(vec2(ph*n*1.3+.2,f*.31))*26.;vec2 p=vec2(ph*n+f*.37+l*.004,l*(i==0?.17:i==1?.15:.1));
  float g=tx(p)*.6+tx(p*vec2(2.,1.6)+.41)*.52;float gust=smoothstep(.30,.66,tx(vec2(ph*1.+f*.21,l*.0085+f*.3))*.75+uG*.24);
  float thr=mix(.69,.555,uA);al+=smoothstep(thr,thr+.13,g)*(.3+.9*gust)*(i==0?.7:i==1?.62:.5);}
 // sheets of it, coming in waves
 float l=3.4*ct-uS*.8+tx(vec2(ph*3.+.7,.6))*30.;float sh=tx(vec2(ph*2.+.13,l*.021))*.6+tx(vec2(ph*4.+.5,l*.05))*.4;al+=smoothstep(.34,.92,sh+uG*.12)*.36*uA;
 al*=pole*.88+.12;al*=mix(.82+.3*smoothstep(.55,-.35,d.y),1.,uSnow);al=1.-exp(-al*uA*1.35);
 // and what sticks to the lens
 if(uGrit>.02){vec2 q=gl_FragCoord.xy/uR.y;float k=floor(uT*.35),e=fract(uT*.35);mat2 M=mat2(.8,.6,-.6,.8);vec2 o=vec2(k*.37,k*.61);float z=tx(q*5.3+o)*.5+tx(M*q*8.7-o)*.5,y=tx(q*5.3+o+vec2(.37,.61))*.5+tx(M*q*8.7-o-vec2(.37,.61))*.5;float sp=mix(smoothstep(.69,.76,z),smoothstep(.69,.76,y),smoothstep(.6,1.,e));al=max(al,sp*uGrit*.6);}
 if(al<.01)discard;gl_FragColor=vec4(uC*(.88+.2*al),al);}`;

export class Climate{
  constructor(scene,sky,cam){Object.assign(this,{scene,sky,cam,sand:0,snow:0,storm:0,want:0,t:45,gust:.5,k:0,off:V3(),vel:V3(),thick:0,wall:null,clock:0,last:V3(1e9,0,0)});this.root=new THREE.Group();scene.add(this.root);
    // things in the air
    {const n=this.N=9000,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const s=new Float32Array(n*4);for(let i=0;i<n*4;i++)s[i]=Math.random();g.setAttribute('sd',new THREE.InstancedBufferAttribute(s,4));g.instanceCount=0;
     const u=this.u={uOff:{value:this.off},uVel:{value:this.vel},uKind:{value:0},uT:U.uTime,uLen:{value:.02},uC:{value:new THREE.Color()},uAl:{value:0}};
     this.fly=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:u,side:THREE.DoubleSide,vertexShader:FLY_V,fragmentShader:FLY_F}));this.fly.frustumCulled=false;this.fly.renderOrder=9;this.fly.visible=false;this.root.add(this.fly)}
    {const g=new THREE.PlaneGeometry(2,2),u=this.vu={tNz:U.tNz,uT:U.uTime,uW:{value:V3(WIND.x,-.06,WIND.z).normalize()},uC:{value:new THREE.Color()},uS:{value:0},uA:{value:0},uG:{value:0},uSnow:{value:0},uGrit:{value:0},uR:{value:new THREE.Vector2(1,1)}};this.veil=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,fog:false,uniforms:u,vertexShader:VEIL_V,fragmentShader:VEIL_F}));this.veil.frustumCulled=false;this.veil.renderOrder=10;this.veil.visible=false;this.veil.onBeforeRender=r=>{const t=r.getRenderTarget();t?u.uR.value.set(t.width,t.height):r.getDrawingBufferSize(u.uR.value)};this.root.add(this.veil)}
    // billows that roll over the ground
    {const n=this.B=34,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);this.bp=new Float32Array(n*4);this.bq=new Float32Array(n*2);this.ba=new THREE.InstancedBufferAttribute(this.bp,4);this.bb=new THREE.InstancedBufferAttribute(this.bq,2);g.setAttribute('ip',this.ba);g.setAttribute('iq',this.bb);
     this.bu={tNz:U.tNz,uT:U.uTime,uC:{value:new THREE.Color()}};this.puffs=[];for(let i=0;i<n;i++)this.puffs.push({t:9,l:0});
     this.roll=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:this.bu,vertexShader:`attribute vec4 ip;attribute vec2 iq;varying vec2 vU;varying vec2 vQ;void main(){vU=position.xy;vQ=iq;vec4 mv=viewMatrix*vec4(ip.xyz,1.);float d=-mv.z;vQ.x*=smoothstep(2.,11.,d)*(1.-smoothstep(40.,62.,d));mv.xy+=vec2(position.x*1.7,position.y*.62)*ip.w;gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`${N3}varying vec2 vU,vQ;uniform vec3 uC;uniform float uT;void main(){float r=1.-smoothstep(.1,1.,length(vU));if(r<=0.||vQ.x<.01)discard;vec2 p=vU*vec2(.17,.075)+vQ.y;float n=texture2D(tNz,p-vec2(uT*.017,0.)).r*.6+texture2D(tNz,p*2.3+vec2(uT*.029,.4)).g*.4;float a=r*smoothstep(.32,.75,n)*vQ.x;if(a<.008)discard;gl_FragColor=vec4(uC*(.86+.3*n),a);}`}));this.roll.frustumCulled=false;this.roll.renderOrder=7;this.roll.visible=false;this.root.add(this.roll)}
    // the front of a storm, seen coming
    {const g=new THREE.CylinderGeometry(330,330,1,64,1,true,-1.25,2.5);g.translate(0,.5,-330);const u=this.wu={tNz:U.tNz,uT:U.uTime,uC:{value:new THREE.Color()},uL:{value:new THREE.Color()},uA:{value:0},uD:{value:.004},uF:{value:new THREE.Color()}};
     this.front=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide,uniforms:u,vertexShader:'varying vec2 vU;varying float vD;void main(){vU=vec2((uv.x-.5)*826.,uv.y*modelMatrix[1].y);vec4 mv=modelViewMatrix*vec4(position,1.);vD=length(mv.xyz);gl_Position=projectionMatrix*mv;}',
      fragmentShader:`${N3}varying vec2 vU;varying float vD;uniform vec3 uC,uL,uF;uniform float uA,uD,uT;
 float f(vec2 p){return texture2D(tNz,p).r*.5+texture2D(tNz,p*2.1+.3).g*.3+texture2D(tNz,p*4.7+.7).r*.2;}
 void main(){vec2 p=vU*vec2(.0021,.0034)+vec2(uT*.006,-uT*.011);p+=(texture2D(tNz,p*.6+.2).rg-.5)*.16;float a=f(p),b=f(p+vec2(.012,.02));float h=vU.y/92.;float top=.52+.6*texture2D(tNz,vec2(vU.x*.0011+uT*.002,.31)).r;float k=(1.-smoothstep(top-.42,top,h+(a-.5)*.75));k*=(1.-smoothstep(250.,413.,abs(vU.x)));vec3 c=mix(uC*.62,uL,clamp((a-b)*3.4+.42+h*.25,0.,1.));float fg=1.-exp(-uD*vD);gl_FragColor=vec4(mix(c,uF,fg),k*uA);if(gl_FragColor.a<.01)discard;}`}));this.front.frustumCulled=false;this.front.renderOrder=6;this.front.visible=false;this.root.add(this.front)}
  }
  // a storm blows up: first the wall of it on the horizon, then you are inside
  begin(){if(this.on)return;this.on=1;this.t=R.range(60,95);const f=this.sand>this.snow;this.wall={d:300,k:0,sand:f};emit('toast',f?'A sandstorm is coming. Watch the horizon.':'The wind is turning. A blizzard is coming.')}
  end(){this.on=0;this.want=0;this.t=R.range(110,230);this.wall=null}
  off_(){this.veil.visible=this.fly.visible=this.roll.visible=this.front.visible=false;U.uBlow.value.w=0;this.storm=this.want=this.k=this.thick=0;this.on=0;this.wall=null;this.sky.haze=null;this.air=0;if(G.post){G.post.murk=0;G.post.mOut.uniforms.key.value=.2}}
  step(dt,p){const z=G.zone;U.uBio.value.set(z.terrain?1/z.terrain.size:1,z.air?1:0,0,0);if(!z.air){this.off_();return}
    const a=z.air(p.x,p.z),jump=this.last.distanceTo(p)>40;this.last.copy(p);const q=jump?1:1-Math.exp(-dt*1.1);this.sand=lerp(this.sand,a.sand,q);this.snow=lerp(this.snow,a.snow,q);const reg=Math.max(this.sand,this.snow),sandy=this.sand>=this.snow;
    if(reg<.02){if(this.k>.001||this.fly.visible)this.off_();return}
    // when it blows, and how hard
    this.clock+=dt;const calm=G.cine||G.boss||G.mode=='title'||G.mode=='create';if(!calm&&reg>.6&&G.mode=='play')this.t-=dt;if(this.on&&(reg<.3||jump))this.end();
    if(this.t<=0)this.on?this.end():this.begin();
    if(this.wall){const w=this.wall;w.d-=dt*19;if(w.d<45)this.want=1;if(w.d<-60)this.wall=null}
    this.storm=damp(this.storm,this.want*(calm?.25:G.safe?.6:1),this.want?.42:.2,dt);const s=this.storm;
    this.gust=.5+.5*noise(this.clock*.11,3.7)*(.7+.3*noise(this.clock*.7,9.1));this.k=reg;
    // how far you can see: a clear stretch never, a storm a few houses
    const show=calm?.45:G.safe?.72:1,puff=.82+.36*this.gust;const thin=sandy?lerp(.0052,.021,s*s*(3-2*s)):lerp(.0105,.05,s*s*(3-2*s));this.thick=thin*puff*show*smooth(.02,.9,reg);
    this.air=clamp(this.thick/(sandy?.026:.05));// 0 clear, 1 nothing to be seen: eyes that hunt you suffer too
    this.sky.haze={d:this.thick,k:clamp(reg*(.86+.2*s)*(calm?.7:1)),s:s*reg,c:sandy?SAND:SNOW};
    if(G.post){G.post.murk=this.thick;G.post.mOut.uniforms.key.value=.2*(1+reg*(sandy?.12:.55))}
    // light in the dust
    const L=(o,c,sk,ak)=>o.setRGB((sun3.x*sk+amb3.x*ak)*c.r,(sun3.y*sk+amb3.y*ak)*c.g,(sun3.z*sk+amb3.z*ak)*c.b);sun3.set(U.uSunL.value.r,U.uSunL.value.g,U.uSunL.value.b);amb3.set(U.uAmbL.value.r,U.uAmbL.value.g,U.uAmbL.value.b);
    // what flies
    const v=sandy?lerp(6.5,21,s)*(.7+.6*this.gust):lerp(1.1,13,s)*(.6+.8*this.gust);this.vel.set(WIND.x*v,sandy?-.35-this.gust*.5:lerp(-1.5,-3.2,s),WIND.z*v);this.off.addScaledVector(this.vel,dt);
    const u=this.u;u.uKind.value=sandy?0:1;u.uLen.value=sandy?.022:.016;u.uAl.value=smooth(.05,.7,reg)*(sandy?.7:1);L(u.uC.value,sandy?SAND_L:SNOW_L,sandy?.5:.42,sandy?.95:1.05);{/* a flake is white against whatever hangs behind it, never pink at dusk or blue at dawn; blown sand stays paler than the murk */const c=u.uC.value,f=this.scene.fog.color,l=.3*c.r+.59*c.g+.11*c.b,fl=.3*f.r+.59*f.g+.11*f.b;if(sandy){const m=Math.max(l,fl*1.3)/Math.max(l,1e-4);c.multiplyScalar(m);c.lerp(tmpC.copy(f).multiplyScalar(1.45),.55)}else{const m=Math.max(l,fl*1.55);c.lerp(tmpC.setRGB(m*.97,m,m*1.06),.88)}}const cnt=Math.round((sandy?lerp(4200,9000,s):lerp(3600,5200,s))*smooth(.05,.7,reg)*(this.q??1));this.fly.geometry.instanceCount=cnt;this.fly.visible=cnt>0;
    {const u=this.vu,A=sandy?lerp(.34,.95,s)*(.55+.6*this.gust)*(calm?.55:G.safe?.75:1):s*.62*(calm?.4:1);this.vf=(this.vf||0)+v*dt*(sandy?1:.8);u.uS.value=this.vf%4000;u.uA.value=damp(u.uA.value,A*smooth(.15,.85,reg),2.5,dt);u.uG.value=this.gust;u.uSnow.value=sandy?0:1;u.uGrit.value=sandy?smooth(.35,.9,s)*reg:0;u.uC.value.copy(this.u.uC.value);if(sandy)u.uC.value.lerp(tmpC.copy(this.scene.fog.color).multiplyScalar(1.22),.35);this.veil.visible=u.uA.value>.03;this.grit=sandy?A*reg:0}
    // sand snaking over the dunes, snow smoking off the drifts
    U.uBlow.value.set(this.off.x*.55,this.off.z*.55,sandy?0:1,(sandy?lerp(.45,1.1,s):lerp(.22,1,s))*(.55+.7*this.gust));
    this.rolls(dt,p,s,sandy,v,L);
    const F=this.front;if(this.wall&&!calm){const w=this.wall,yaw=Math.atan2(WIND.x,WIND.z);F.visible=true;const dd=Math.max(w.d,-60);F.position.set(p.x-WIND.x*dd,Math.min(p.y,z.terrain.height(p.x-WIND.x*Math.max(dd,0),p.z-WIND.z*Math.max(dd,0)))-9,p.z-WIND.z*dd);F.rotation.y=yaw;F.scale.y=lerp(30,104,smooth(300,200,w.d));const W=this.wu;W.uA.value=smooth(300,235,w.d)*smooth(-50,25,w.d)*.97;W.uD.value=this.thick*.62+.0008;L(W.uC.value,w.sand?SAND_L:SNOW_L,.2,.8);L(W.uL.value,w.sand?SAND_L:SNOW_L,.56,.85);W.uF.value.copy(this.scene.fog.color)}else F.visible=false;
  }
  rolls(dt,p,s,sandy,v,L){const z=G.zone,n=this.B,amt=(sandy?lerp(.2,.5,s):lerp(.08,.5,s))*this.k,c=this.cam.position;this.roll.visible=amt>.03;if(!this.roll.visible)return;L(this.bu.uC.value,sandy?SAND_L:SNOW_L,sandy?.42:.36,.95);
    for(let i=0;i<n;i++){const f=this.puffs[i];f.t+=dt;if(f.t>=f.l){const a=R()*6.283,d=12+R()*42;f.x=c.x+Math.cos(a)*d-WIND.x*v*1.5;f.z=c.z+Math.sin(a)*d-WIND.z*v*1.5;f.l=R.range(3.2,6.5);f.t=this.warm?0:R()*f.l;f.s=R.range(3.4,7.5);f.o=R();f.v=R.range(.55,.95);f.y=z.ground(f.x,f.z)}
      f.x+=WIND.x*v*f.v*dt;f.z+=WIND.z*v*f.v*dt;f.y=damp(f.y,z.terrain.height(f.x,f.z),3,dt);const u=f.t/f.l,S=f.s*(.7+u*.7);this.bp[i*4]=f.x;this.bp[i*4+1]=f.y+S*.3;this.bp[i*4+2]=f.z;this.bp[i*4+3]=S;this.bq[i*2]=amt*Math.sin(Math.PI*u);this.bq[i*2+1]=f.o}
    this.warm=1;this.ba.needsUpdate=this.bb.needsUpdate=true}
}
const SAND=new THREE.Color(1.5,1.02,.56),SNOW=new THREE.Color(1.62,1.67,1.74),SAND_L=new THREE.Color(.86,.6,.34),SNOW_L=new THREE.Color(1.2,1.22,1.27);
