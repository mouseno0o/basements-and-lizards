// Sky dome, day-night palettes, lights.
import {THREE,U,V3,lerp,clamp,smooth,baseUniforms} from './util.js';
import {Light} from './light.js';
const C=h=>new THREE.Color(h);
// palettes: top, horizon, sun, sunIntensity, ambientSky, ambientGround, ambientIntensity, fog, sunFog
const K=[ // by sun elevation
 {e:-.35,top:'#060a18',hor:'#141e36',sun:'#9db4ee',si:2.1,as:'#5d76b0',ag:'#343c56',ai:2.7,fog:'#17223a',sf:'#2c3e6c',fd:.0011},
 {e:-.08,top:'#15224a',hor:'#5a4660',sun:'#a2aee0',si:1.5,as:'#7683ba',ag:'#4a4458',ai:2.5,fog:'#3a3b55',sf:'#a86050',fd:.0014},
 {e:.05,top:'#30548f',hor:'#e8a068',sun:'#ff9440',si:3.4,as:'#98a5cc',ag:'#74604e',ai:1.9,fog:'#b98c78',sf:'#ffb468',fd:.0014},
 {e:.22,top:'#336fb8',hor:'#d9cdb4',sun:'#ffce94',si:4.5,as:'#a6c0e6',ag:'#7a6b4e',ai:1.7,fog:'#b9bbb4',sf:'#ffdca4',fd:.00095},
 {e:.6,top:'#1f62b8',hor:'#b2d0e8',sun:'#fff1dc',si:5.2,as:'#aecbf2',ag:'#857a58',ai:1.8,fog:'#a6c0d8',sf:'#f6ead0',fd:.0007}].map(k=>({...k,top:C(k.top),hor:C(k.hor),sun:C(k.sun),as:C(k.as),ag:C(k.ag),fog:C(k.fog),sf:C(k.sf)}));
export const REALMS={
 shadow:{top:'#0c0518',hor:'#4a1a6a',sun:'#d0a8ff',si:2.4,as:'#a088c8',ag:'#5a4468',ai:2.3,fog:'#2a1240',sf:'#8a3ad0',fd:.0042,sunDir:[.4,.42,-.8],kind:1,sat:.9,tint:'#e8d8ff'},
 heaven:{top:'#3f88e8',hor:'#ffe9cc',sun:'#fff2d0',si:3.7,as:'#e0e8ff',ag:'#d8c8b0',ai:1.5,fog:'#ffeed6',sf:'#fff6e0',fd:.0016,sunDir:[-.4,.55,.6],kind:2,sat:1.05,tint:'#fffaf0'},
 cosmic:{top:'#050214',hor:'#1a1048',sun:'#a0d0ff',si:2.2,as:'#5a5ab0',ag:'#2a1a50',ai:1.6,fog:'#0c0828',sf:'#4040a0',fd:.002,sunDir:[.5,.6,.3],kind:3,sat:1.12,tint:'#f0f0ff'},
 // the open sea is mixed afresh by voyage.js, minute by minute
 sea:{top:'#2a66b0',hor:'#e8cfa8',sun:'#ffd8a0',si:4.4,as:'#a8c0e4',ag:'#6a6a60',ai:1.8,fog:'#c4bcae',sf:'#ffdca0',fd:.0009,sunDir:[-.62,.36,.5],kind:0,sat:1.08,tint:'#ffffff',cloud:.42,wind:.6,key:0},
 dungeon:{top:'#020203',hor:'#050608',sun:'#8090b0',si:.0,as:'#5a6478',ag:'#3a342e',ai:1.7,fog:'#07080b',sf:'#07080b',fd:.016,sunDir:[.2,1,.1],kind:4,sat:1,tint:'#ffffff'}};
for(const k in REALMS){const r=REALMS[k];for(const p of ['top','hor','sun','as','ag','fog','sf','tint'])r[p]=C(r[p])}

export class Sky{
  constructor(scene){this.scene=scene;this.time=8.2;this.weather=0;this.wTarget=0;this.flash=0;this.cur={top:C(0),hor:C(0),sun:C(0),as:C(0),ag:C(0),fog:C(0),sf:C(0),si:1,ai:1,fd:.001};
    this.sun=new THREE.DirectionalLight('#fff',3);this.sun.castShadow=true;const s=this.sun.shadow;s.mapSize.set(2048,2048);s.camera.near=1;s.camera.far=420;s.bias=-.0004;s.normalBias=.06;this.setShadowRange(62);
    this.hemi=new THREE.HemisphereLight('#fff','#444',1);scene.add(this.sun,this.sun.target,this.hemi);scene.fog=new THREE.FogExp2('#fff',.001);
    const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{uTime:U.uTime,uSunDir:U.uSunDir,uTop:{value:C(0)},uHor:{value:C(0)},uSunC:{value:C(0)},uNight:{value:0},uCloud:{value:.5},uKind:{value:0},uFlash:{value:0},uEnv:{value:0},uHz:{value:new THREE.Vector4()},uFg:{value:C(0)},uSf:{value:C(0)},uGround:{value:C('#6a6450')},tSky:U.tSky,tSky2:U.tSky2,uSkyK:U.uSkyK,tNz:U.tNz},
      vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader:`varying vec3 vD;uniform float uTime,uNight,uCloud,uFlash,uEnv,uSkyK;uniform sampler2D tSky,tSky2,tNz;uniform vec3 uGround,uFg,uSf;uniform vec4 uHz;uniform int uKind;uniform vec3 uSunDir,uTop,uHor,uSunC;
 float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.07+13.1;a*=.5;}return s;}
 vec4 skT(vec2 q){vec2 e=.9/vec2(textureSize(tSky,0));vec4 a=texture2D(tSky,q+e*vec2(1.,.4))+texture2D(tSky,q+e*vec2(-.4,1.))+texture2D(tSky,q-e*vec2(1.,.4))+texture2D(tSky,q-e*vec2(-.4,1.)),b=texture2D(tSky2,q+e*vec2(1.,.4))+texture2D(tSky2,q+e*vec2(-.4,1.))+texture2D(tSky2,q-e*vec2(1.,.4))+texture2D(tSky2,q-e*vec2(-.4,1.));return mix(a,b,uSkyK)*.25;}
 void main(){vec3 d=normalize(vD);float y=max(d.y,0.);float sd=max(dot(d,uSunDir),0.);vec3 c=mix(uHor,uTop,pow(smoothstep(-.02,.75,d.y),.52));c+=uHor*exp(-abs(d.y)*14.)*.16;
  if(uKind==4){gl_FragColor=vec4(uEnv>.5?mix(uGround*.5,vec3(.10,.10,.12),smoothstep(-.4,.6,d.y))+vec3(1.6,.8,.3)*pow(max(dot(d,normalize(vec3(.6,.25,.5))),0.),40.)+vec3(.9,.5,.22)*pow(max(dot(d,normalize(vec3(-.7,.15,-.4))),0.),30.):uHor*.4,1.);return;}
  float st=uKind==0?uNight:uKind==2?0.:1.;
  if(st>.01&&d.y>-.3){vec2 q=vec2(atan(d.z,d.x)*60.,asin(d.y)*95.);vec2 id=floor(q);vec2 f=fract(q)-.5;float r=h1(id);vec2 o=(vec2(h1(id+3.1),h1(id+7.7))-.5)*.6;float tw=.6+.4*sin(uTime*2.+r*60.);c+=st*tw*smoothstep(.09,.0,length(f-o))*step(.86,r)*vec3(.9,.95,1.2)*(uKind==3?2.2:1.2);if(uKind==0){float mw=dot(d,normalize(vec3(.5,.35,-.8)));float bd=exp(-mw*mw*16.);float mn=texture2D(tNz,d.xy*.9+d.z*.4).r*texture2D(tNz,d.zy*2.1).g;c+=st*bd*mn*vec3(.16,.17,.26)*1.5;}}
  if(uKind==3){float nb=fb(d.xz*2.4/(1.2+abs(d.y))+uTime*.004),nc=fb(d.zy*3.1+4.+uTime*.003);c+=vec3(.55,.12,.65)*pow(nb,3.)*2.2+vec3(.1,.4,.8)*pow(nc,3.5)*2.6;vec3 pl=normalize(vec3(-.5,.32,-.8));float pd=dot(d,pl);float disc=smoothstep(.962,.965,pd);vec3 pcol=mix(vec3(.7,.35,.25),vec3(.95,.75,.5),fb(vec2(d.y*22.+fb(d.xz*9.)*2.,1.)))*(.25+.9*smoothstep(-.2,.35,dot(normalize(d-pl*pd+pl*.0001),normalize(vec3(.6,.5,.3)))));c=mix(c,pcol,disc);}
  if(uKind==1){float sw=fb(vec2(atan(d.z,d.x)*2.4+uTime*.02,d.y*5.-uTime*.03));c+=vec3(.42,.08,.65)*pow(sw,2.5)*1.6*(1.-y*.6);float a=dot(d,uSunDir);c+=vec3(.7,.25,1.2)*pow(max(a,0.),24.)*1.3;float rim=smoothstep(.9835,.9865,a);c=mix(c,vec3(.0),rim);c+=vec3(1.6,.9,2.4)*(smoothstep(.980,.9845,a)-rim)*1.6;}
  else if(uKind!=3){c+=uSunC*(pow(sd,7.)*.13+pow(sd,60.)*.3+pow(sd,600.)*.9)*(1.-uEnv*.3);if(uEnv<.5)c+=uSunC*smoothstep(.99955,.9998,sd)*(uNight>.5?1.4:22.);
   if(uNight>.5){vec3 mp=d-uSunDir;c-=smoothstep(.99955,.9998,sd)*.25*n(mp.xy*160.);}
   if(uKind==2){if(d.y>.015){vec2 p=d.xz/(d.y+.12);float cl=fb(p*.75+uTime*.006),c2=fb(p*1.9-uTime*.009+cl);float cv=smoothstep(.45,.79,cl*.75+c2*.38);float lt=clamp(fb(p*.75+uSunDir.xz*.18+uTime*.006)-cl+.5,0.,1.);c=mix(c,mix(vec3(1.25,1.12,1.05),vec3(2.5,2.3,2.05),lt),cv*smoothstep(.015,.16,d.y)*.92);}}
   else if(d.y>.003){vec2 q=d.xz/(1.+d.y)*.5+.5;vec4 cl=skT(q);float day=1.-uNight;vec3 lit=uSunC*(.62+.5*day)*mix(1.,.5,uCloud*uCloud)*mix(.3,1.,day),shd=mix(uTop,uHor,.45)*mix(.75,1.02,day);vec3 cc=lit*cl.r*2.+shd*cl.g*1.1;float haze=exp(-max(d.y,.0)*9.);cc=mix(cc,uHor*(1.-cl.a),haze*.6);c=c*cl.a+cc;c+=uSunC*(pow(sd,40.)*.25)*(1.-cl.a)*cl.a*2.*day;}}
  if(d.y<0.&&uEnv>.5)c=mix(uHor*.7,uGround,smoothstep(0.,-.18,d.y));
  if(uHz.x>0.&&uEnv<.5){/* the same murk that hides the hills hides the sky, a little less overhead */float f=1.-exp(-uHz.x*mix(620.,95.,smoothstep(.0,.8,y)));vec3 fc=mix(uFg,uSf,pow(sd,6.)*.75);c=mix(c,fc+uSunC*pow(sd,900.)*1.4*exp(-uHz.x*60.),f);}
  c+=uFlash*vec3(.7,.8,1.)*.8;
  gl_FragColor=vec4(max(c,0.),1.);}`});
    this.mat=m;this.dome=new THREE.Mesh(new THREE.SphereGeometry(10,32,20),m);this.dome.frustumCulled=false;this.dome.renderOrder=-10;scene.add(this.dome);this.realm=null;this.L=null;this.grade={sat:1,tint:C('#fff')}}
  setShadowRange(r){const c=this.sun.shadow.camera;c.left=-r;c.right=r;c.top=r;c.bottom=-r;c.updateProjectionMatrix();this.range=r}
  get night(){return this.realm?0:this.nightAmt||0}
  isNight(){return !this.realm&&(this.time<5.6||this.time>19.8)}
  update(dt,focus,camDir){const c=this.cur,u=this.mat.uniforms;this.weather=lerp(this.weather,this.wTarget,1-Math.exp(-dt*.12));this.flash=Math.max(0,this.flash-dt*3.5);
    let a,b,t;if(this.realm){a=b=REALMS[this.realm];t=0;U.uSunDir.value.set(...a.sunDir).normalize();u.uKind.value=a.kind;u.uNight.value=0;u.uCloud.value=a.cloud??.55;this.nightAmt=0;this.grade.sat=a.sat;this.grade.tint.copy(a.tint)}
    else{const ang=(this.time-6)/12*Math.PI;let e=Math.sin(ang);const sd=V3(Math.cos(ang)*.85,e,.42);const night=e<-.06;const el=sd.y/sd.length();let i=0;while(i<K.length-2&&el>K[i+1].e)i++;a=K[i];b=K[i+1];t=clamp((el-a.e)/(b.e-a.e));
      this.nightAmt=smooth(.04,-.16,el);if(night){sd.set(-Math.cos(ang)*.6,Math.max(.32,-e),.5)}U.uSunDir.value.copy(sd.normalize());u.uKind.value=0;u.uNight.value=this.nightAmt;u.uCloud.value=.34+this.weather*.66;this.grade.sat=1.09-this.weather*.24;this.grade.tint.set('#ffffff')}
    for(const k of ['top','hor','sun','as','ag','fog','sf'])c[k].copy(a[k]).lerp(b[k],t);for(const k of ['si','ai','fd'])c[k]=lerp(a[k],b[k],t);
    if(!this.realm){const w=this.weather;const gl=.3*c.fog.r+.5*c.fog.g+.2*c.fog.b,g=C().setRGB(gl*.62,gl*.68,gl*.74);c.top.lerp(g,w*.8);c.hor.lerp(g,w*.75);c.fog.lerp(g,w*.8);c.sf.lerp(g,w*.8);c.si*=1-w*.72;c.fd*=1+w*2.4;if(this.localFog)c.fd+=this.localFog}
    const Z=this.realm?null:this.haze;if(Z){/* sand or snow in the air takes the colour of the day and spreads it everywhere */const gl=.3*c.fog.r+.5*c.fog.g+.2*c.fog.b,g=C().copy(Z.c).multiplyScalar(gl*(1-.12*Z.s));c.fog.lerp(g,Z.k);c.hor.lerp(g,Z.k*.9);c.sf.lerp(C().copy(g).lerp(c.sf,.35).multiplyScalar(1.08),Z.k);c.as.lerp(C().copy(Z.c).multiplyScalar(.3*c.as.r+.5*c.as.g+.2*c.as.b),Z.k*.45);c.si*=1-Z.k*(.12+.62*Z.s);c.ai*=1+Z.k*.16*Z.s}
    // the volcano lights its own country at night
    if(this.glow>0&&this.nightAmt>0){const g=this.glow*this.nightAmt;c.as.lerp(C('#ff8a4a'),g*.7);c.ag.lerp(C('#c84a1a'),g*.8);c.ai+=g*.95;c.hor.lerp(C('#5a2412'),g*.75);c.fog.lerp(C('#3a1a10'),g*.7);c.sf.lerp(C('#8a3a18'),g*.6)}
    U.uSunFog.value.copy(c.sf);const hd=Z?Z.d:0;U.uFogH.value.set(c.fd+hd*.35,this.realm=='dungeon'?0:.011,hd*.65,0);u.uHz.value.set(hd,0,0,0);u.uFg.value.copy(c.fog);u.uSf.value.copy(c.sf);U.uWind.value=this.realm=='dungeon'?0:this.realm&&REALMS[this.realm].wind!=null?REALMS[this.realm].wind:.55+this.weather*.9+(Z?Z.s*1.5:0);
    this.scene.fog.color.copy(c.fog);U.uSunC.value.copy(c.sun);U.uSunL.value.copy(c.sun).multiplyScalar((c.si+this.flash*3)/Math.PI);U.uAmbL.value.copy(c.as).multiplyScalar((c.ai+this.flash)/Math.PI);U.uTopC.value.copy(c.top);U.uHorC.value.copy(c.hor);u.uTop.value.copy(c.top);u.uHor.value.copy(c.hor);u.uSunC.value.copy(c.sun);u.uFlash.value=this.flash;
    if(this.L){const L=this.L,out=!this.realm;L.shadeStep(out);L.skyStep(u.uCloud.value,out||this.realm=='sea');U.uCl.value.set(u.uCloud.value,U.uTime.value*.00011*1,U.uTime.value*.00006,(1-this.nightAmt*.6)*(1-clamp(this.weather*1.6-.5)));const Lm=c.ag;u.uGround.value.copy(Lm).multiplyScalar(.35*Math.min(1.4,.25+c.si*.25));const key=(this.realm?this.realm+(REALMS[this.realm].key||''):Math.round(this.time*5)+'/'+Math.round(this.weather*4));if(this.envOn!==false)L.env(this.scene,this.dome,this.mat,key,dt);this.scene.environmentIntensity=this.realm=='dungeon'?.8:.62}
    this.sun.color.copy(c.sun);this.sun.intensity=c.si+this.flash*3;this.hemi.color.copy(c.as);this.hemi.groundColor.copy(c.ag);this.hemi.intensity=c.ai+this.flash;this.sun.visible=c.si>.01;
    const tx=this.range*2/this.sun.shadow.mapSize.x,f=V3().copy(focus);if(camDir)f.addScaledVector(camDir,this.range*.45);f.x=Math.round(f.x/tx/4)*tx*4;f.z=Math.round(f.z/tx/4)*tx*4;f.y=Math.round(f.y);U.uShN.value.set(f.x,f.z,this.range,0);this.sun.target.position.copy(f);this.sun.position.copy(f).addScaledVector(U.uSunDir.value,210);this.sun.target.updateMatrixWorld()}
}
