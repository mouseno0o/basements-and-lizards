// Sky dome, day-night palettes, lights.
import {THREE,U,V3,lerp,clamp,smooth,baseUniforms} from './util.js';
const C=h=>new THREE.Color(h);
// palettes: top, horizon, sun, sunIntensity, ambientSky, ambientGround, ambientIntensity, fog, sunFog
const K=[ // by sun elevation
 {e:-.35,top:'#070b1a',hor:'#141d33',sun:'#8fa6e0',si:1.5,as:'#5a72b0',ag:'#2a2e44',ai:2.1,fog:'#1c2742',sf:'#33467a',fd:.0011},
 {e:-.08,top:'#16203f',hor:'#53405a',sun:'#9aa8e0',si:.9,as:'#6a74ac',ag:'#3a3444',ai:1.8,fog:'#3c3a52',sf:'#a05a4a',fd:.0014},
 {e:.05,top:'#33507f',hor:'#e09a62',sun:'#ff9a4a',si:2.3,as:'#8a90b8',ag:'#5a4a40',ai:1.15,fog:'#c08a70',sf:'#ffb066',fd:.0015},
 {e:.22,top:'#3f78b8',hor:'#e6cfa4',sun:'#ffd09a',si:3.6,as:'#a9c0e2',ag:'#6b6048',ai:1.25,fog:'#c9bfa8',sf:'#ffdca0',fd:.0011},
 {e:.6,top:'#2f73c4',hor:'#bfd9ea',sun:'#fff0d8',si:4.1,as:'#b4cff0',ag:'#77704f',ai:1.35,fog:'#b4cadb',sf:'#fff0cf',fd:.0008}].map(k=>({...k,top:C(k.top),hor:C(k.hor),sun:C(k.sun),as:C(k.as),ag:C(k.ag),fog:C(k.fog),sf:C(k.sf)}));
export const REALMS={
 shadow:{top:'#0c0518',hor:'#4a1a6a',sun:'#b070ff',si:1.7,as:'#9a72d8',ag:'#4a3070',ai:2.3,fog:'#2a1240',sf:'#8a3ad0',fd:.0042,sunDir:[.4,.42,-.8],kind:1,sat:.9,tint:'#e8d8ff'},
 heaven:{top:'#5a9ae8',hor:'#ffe6c0',sun:'#fff2d0',si:3.7,as:'#e0e8ff',ag:'#d8c8b0',ai:1.5,fog:'#ffeed6',sf:'#fff6e0',fd:.0016,sunDir:[-.4,.55,.6],kind:2,sat:1.05,tint:'#fffaf0'},
 cosmic:{top:'#050214',hor:'#1a1048',sun:'#a0d0ff',si:2.2,as:'#5a5ab0',ag:'#2a1a50',ai:1.6,fog:'#0c0828',sf:'#4040a0',fd:.002,sunDir:[.5,.6,.3],kind:3,sat:1.12,tint:'#f0f0ff'},
 dungeon:{top:'#020203',hor:'#050608',sun:'#8090b0',si:.0,as:'#5a6478',ag:'#3a342e',ai:1.7,fog:'#07080b',sf:'#07080b',fd:.016,sunDir:[.2,1,.1],kind:4,sat:1,tint:'#ffffff'}};
for(const k in REALMS){const r=REALMS[k];for(const p of ['top','hor','sun','as','ag','fog','sf','tint'])r[p]=C(r[p])}

export class Sky{
  constructor(scene){this.scene=scene;this.time=8.2;this.weather=0;this.wTarget=0;this.flash=0;this.cur={top:C(0),hor:C(0),sun:C(0),as:C(0),ag:C(0),fog:C(0),sf:C(0),si:1,ai:1,fd:.001};
    this.sun=new THREE.DirectionalLight('#fff',3);this.sun.castShadow=true;const s=this.sun.shadow;s.mapSize.set(2048,2048);s.camera.near=1;s.camera.far=420;s.bias=-.0004;s.normalBias=.06;this.setShadowRange(62);
    this.hemi=new THREE.HemisphereLight('#fff','#444',1);scene.add(this.sun,this.sun.target,this.hemi);scene.fog=new THREE.FogExp2('#fff',.001);
    const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{uTime:U.uTime,uSunDir:U.uSunDir,uTop:{value:C(0)},uHor:{value:C(0)},uSunC:{value:C(0)},uNight:{value:0},uCloud:{value:.5},uKind:{value:0},uFlash:{value:0}},
      vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader:`varying vec3 vD;uniform float uTime,uNight,uCloud,uFlash;uniform int uKind;uniform vec3 uSunDir,uTop,uHor,uSunC;
 float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.07+13.1;a*=.5;}return s;}
 void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uHor,uTop,pow(smoothstep(-.02,.62,d.y),.62));float sd=max(dot(d,uSunDir),0.);
  if(uKind==4){gl_FragColor=vec4(uHor*.4,1.);return;}
  float st=uKind==0?uNight:uKind==2?0.:1.;
  if(st>.01&&d.y>-.3){vec2 q=vec2(atan(d.z,d.x)*60.,asin(d.y)*95.);vec2 id=floor(q);vec2 f=fract(q)-.5;float r=h1(id);vec2 o=(vec2(h1(id+3.1),h1(id+7.7))-.5)*.6;float tw=.6+.4*sin(uTime*2.+r*60.);c+=st*tw*smoothstep(.09,.0,length(f-o))*step(.86,r)*vec3(.9,.95,1.2)*(uKind==3?2.2:1.2);}
  if(uKind==3){float nb=fb(d.xz*2.4/(1.2+abs(d.y))+uTime*.004),nc=fb(d.zy*3.1+4.+uTime*.003);c+=vec3(.55,.12,.65)*pow(nb,3.)*2.2+vec3(.1,.4,.8)*pow(nc,3.5)*2.6;vec3 pl=normalize(vec3(-.5,.32,-.8));float pd=dot(d,pl);float disc=smoothstep(.962,.965,pd);vec3 pcol=mix(vec3(.7,.35,.25),vec3(.95,.75,.5),fb(vec2(d.y*22.+fb(d.xz*9.)*2.,1.)))*(.25+.9*smoothstep(-.2,.35,dot(normalize(d-pl*pd+pl*.0001),normalize(vec3(.6,.5,.3)))));c=mix(c,pcol,disc);}
  if(uKind==1){float sw=fb(vec2(atan(d.z,d.x)*2.4+uTime*.02,d.y*5.-uTime*.03));c+=vec3(.42,.08,.65)*pow(sw,2.5)*1.6*(1.-y*.6);float a=dot(d,uSunDir);c+=vec3(.7,.25,1.2)*pow(max(a,0.),24.)*1.3;float rim=smoothstep(.9835,.9865,a);c=mix(c,vec3(.0),rim);c+=vec3(1.6,.9,2.4)*(smoothstep(.980,.9845,a)-rim)*1.6;}
  else if(uKind!=3){c+=uSunC*(pow(sd,9.)*.16+pow(sd,90.)*.35);c+=uSunC*smoothstep(.99955,.9998,sd)*(uNight>.5?1.4:14.);
   if(uNight>.5){vec3 mp=d-uSunDir;c-=smoothstep(.99955,.9998,sd)*.25*n(mp.xy*160.);}
   if(d.y>.015){vec2 p=d.xz/(d.y+.12);float cl=fb(p*.75+uTime*.006),c2=fb(p*1.9-uTime*.009+cl);float cv=smoothstep(.72-uCloud*.5,1.02-uCloud*.42,cl*.75+c2*.38);float lt=clamp(fb(p*.75+uSunDir.xz*.18+uTime*.006)-cl+.5,0.,1.);
    vec3 cc=mix(uTop*.55+uHor*.4,uSunC*.95+uHor*.35,1.-lt*.75);cc*=mix(1.,.42,max(uCloud-.6,0.)*2.);if(uKind==2)cc=mix(vec3(1.,.93,.88),vec3(1.05,1.,.95),lt)*1.1;c=mix(c,cc,cv*smoothstep(.015,.16,d.y)*.92);}}
  c+=uFlash*vec3(.7,.8,1.)*.8;
  gl_FragColor=vec4(max(c,0.),1.);}`});
    this.mat=m;this.dome=new THREE.Mesh(new THREE.SphereGeometry(10,32,20),m);this.dome.frustumCulled=false;this.dome.renderOrder=-10;scene.add(this.dome);this.realm=null;this.grade={sat:1,tint:C('#fff')}}
  setShadowRange(r){const c=this.sun.shadow.camera;c.left=-r;c.right=r;c.top=r;c.bottom=-r;c.updateProjectionMatrix();this.range=r}
  get night(){return this.realm?0:this.nightAmt||0}
  isNight(){return !this.realm&&(this.time<5.6||this.time>19.8)}
  update(dt,focus,camDir){const c=this.cur,u=this.mat.uniforms;this.weather=lerp(this.weather,this.wTarget,1-Math.exp(-dt*.12));this.flash=Math.max(0,this.flash-dt*3.5);
    let a,b,t;if(this.realm){a=b=REALMS[this.realm];t=0;U.uSunDir.value.set(...a.sunDir).normalize();u.uKind.value=a.kind;u.uNight.value=0;u.uCloud.value=.55;this.nightAmt=0;this.grade.sat=a.sat;this.grade.tint.copy(a.tint)}
    else{const ang=(this.time-6)/12*Math.PI;let e=Math.sin(ang);const sd=V3(Math.cos(ang)*.85,e,.42);const night=e<-.06;const el=sd.y/sd.length();let i=0;while(i<K.length-2&&el>K[i+1].e)i++;a=K[i];b=K[i+1];t=clamp((el-a.e)/(b.e-a.e));
      this.nightAmt=smooth(.04,-.16,el);if(night){sd.set(-Math.cos(ang)*.6,Math.max(.32,-e),.5)}U.uSunDir.value.copy(sd.normalize());u.uKind.value=0;u.uNight.value=this.nightAmt;u.uCloud.value=.34+this.weather*.66;this.grade.sat=1.02-this.weather*.22;this.grade.tint.set('#ffffff')}
    for(const k of ['top','hor','sun','as','ag','fog','sf'])c[k].copy(a[k]).lerp(b[k],t);for(const k of ['si','ai','fd'])c[k]=lerp(a[k],b[k],t);
    if(!this.realm){const w=this.weather;const gl=.3*c.fog.r+.5*c.fog.g+.2*c.fog.b,g=C().setRGB(gl*.62,gl*.68,gl*.74);c.top.lerp(g,w*.8);c.hor.lerp(g,w*.75);c.fog.lerp(g,w*.8);c.sf.lerp(g,w*.8);c.si*=1-w*.72;c.fd*=1+w*2.4;if(this.localFog)c.fd+=this.localFog}
    // the volcano lights its own country at night
    if(this.glow>0&&this.nightAmt>0){const g=this.glow*this.nightAmt;c.as.lerp(C('#ff8a4a'),g*.7);c.ag.lerp(C('#c84a1a'),g*.8);c.ai+=g*.95;c.hor.lerp(C('#5a2412'),g*.75);c.fog.lerp(C('#3a1a10'),g*.7);c.sf.lerp(C('#8a3a18'),g*.6)}
    U.uSunFog.value.copy(c.sf);U.uFogH.value.set(c.fd,this.realm=='dungeon'?0:.011,0,0);U.uWind.value=this.realm=='dungeon'?0:.55+this.weather*.9;
    this.scene.fog.color.copy(c.fog);u.uTop.value.copy(c.top);u.uHor.value.copy(c.hor);u.uSunC.value.copy(c.sun);u.uFlash.value=this.flash;
    this.sun.color.copy(c.sun);this.sun.intensity=c.si+this.flash*3;this.hemi.color.copy(c.as);this.hemi.groundColor.copy(c.ag);this.hemi.intensity=c.ai+this.flash;this.sun.visible=c.si>.01;
    const tx=this.range*2/2048,f=V3().copy(focus);if(camDir)f.addScaledVector(camDir,this.range*.45);f.x=Math.round(f.x/tx/4)*tx*4;f.z=Math.round(f.z/tx/4)*tx*4;f.y=Math.round(f.y);this.sun.target.position.copy(f);this.sun.position.copy(f).addScaledVector(U.uSunDir.value,210);this.sun.target.updateMatrixWorld()}
}
