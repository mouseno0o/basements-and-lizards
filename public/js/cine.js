// Cutscenes: a tiny director. Every scene can be skipped; whatever must be true afterwards goes in `end`.
import {THREE,V3,clamp,lerp,damp,smooth,R,dist2,emit} from './util.js';
import {G} from './core.js';
import {Puppet} from './npcs.js';
import {Audio} from './audio.js';
const SKIP={skip:1};
const ease=u=>u*u*(3-2*u);
// eye height of whoever is on screen, sitting down included
const rising=a=>a?.over&&/LayToIdle|Knock|Land/.test(a.over.name);
const eyeOf=b=>{const a=b.actor;if(b.hum&&a?.posed&&!rising(a)&&a.bones?.Head&&b.pos){a.root.updateWorldMatrix(true,false);return clamp(a.world('Head').y+.09*a.scale-b.pos.y,.25,3)}return /Sitting/.test(b.idle||'')?1.16:(b.eye||1.6)*(b.k||1)};
// which way someone's face points, head turn included
const faceYaw=b=>{let y=b.goYaw??b.yaw??0;const l=b.look;if(l&&b.hum){let d=Math.atan2(l.x-b.pos.x,l.z-b.pos.z)-y;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)<1.9)y+=clamp(d,-1,1)*.8}return y};
const RC=new THREE.Raycaster(),SP=new THREE.Sphere(),MX=new THREE.Matrix4();
// everything solid within `rad` of a point, as plain meshes: what could get between a face and the lens
function solids(o,rad){const L=[];const put=(g,mt,m)=>{const q=new THREE.Mesh(g,mt);q.matrixWorld.copy(m);L.push(q)};
  const look=m=>{if(!m.isMesh||m.isSkinnedMesh||m==G.zone.water||m.userData.see)return;const mt=Array.isArray(m.material)?m.material[0]:m.material;if(!mt||mt.depthWrite===false||mt.transparent&&mt.opacity<.75)return;const g=m.geometry;if(!g.attributes.position)return;if(!g.boundingSphere)g.computeBoundingSphere();const bs=g.boundingSphere;if(!(bs.radius<1e5))return;
    if(m.isInstancedMesh){const e=m.instanceMatrix.array;for(let i=0;i<m.count;i++){const k=i*16,sc=Math.hypot(e[k],e[k+1],e[k+2]),r=(bs.radius+bs.center.length())*Math.max(sc,Math.hypot(e[k+4],e[k+5],e[k+6]))+rad,dx=e[k+12]-o.x,dy=e[k+13]-o.y,dz=e[k+14]-o.z;if(dx*dx+dy*dy+dz*dz<r*r&&r-rad>.12)put(g,mt,MX.fromArray(e,k).premultiply(m.matrixWorld))}}
    else{SP.copy(bs).applyMatrix4(m.matrixWorld);if(SP.center.distanceTo(o)<SP.radius+rad)put(g,mt,m.matrixWorld)}};
  G.zone.root.traverseVisible(look);for(const q of G.cine?.temps||[])if(q.obj.isObject3D&&q.obj.visible)q.obj.traverseVisible(look);return L}
const HIT=[];const cast=(L,a,b)=>{const d=b.clone().sub(a),n=d.length();RC.set(a,d.normalize());RC.near=.02;RC.far=n;HIT.length=0;for(const m of L)m.raycast(RC,HIT);let q=n;for(const h of HIT)if(h.distance<q)q=h.distance;return q/n};
const quiet=p=>{p.catch(()=>{});return p};
const HL=V3();
export class Cine{
  constructor(){this.props=[];this.waits=[];this.done=false;this.t=0;this.view=null;this.temps=[]}
  _p(){return new Promise((ok,no)=>{if(this.skipped)return no(SKIP);this.waits.push({ok,no})})}
  // wait game seconds
  wait(t){if(this.skipped)return quiet(Promise.reject(SKIP));return quiet(new Promise((ok,no)=>this.waits.push({t,ok,no})))}
  // how much of the way from a face to the lens is clear (1 = all of it): props, walls, ground and other people
  clear(o,p,L,skip=[]){let q=1;const d=p.clone().sub(o),n=d.length();const r=V3(d.z,0,-d.x).normalize();for(const [s,u] of [[0,0],[.2,0],[-.2,0],[0,-.14]]){const e=p.clone().addScaledVector(r,s);e.y+=u;q=Math.min(q,cast(L,o,e));if(q<.4)return q}
    for(const f of G.zone.lights)if(f.fire&&Math.hypot(f.x-o.x,f.z-o.z)<n+1){const ax=p.x-o.x,az=p.z-o.z,t=clamp(((f.x-o.x)*ax+(f.z-o.z)*az)/(ax*ax+az*az||1),0,1);if(Math.hypot(o.x+ax*t-f.x,o.z+az*t-f.z)<.8&&o.y+(p.y-o.y)*t<f.y+1.3)q=Math.min(q,Math.max(.1,t-.5/n))}
    for(const b of this.crowd()){if(skip.includes(b)||b.pos.distanceTo(o)>n+2)continue;const h=b.pos.y+eyeOf(b)+.2,rr=.36*(b.actor?.scale||b.k||1);const ax=p.x-o.x,az=p.z-o.z,aa=ax*ax+az*az||1;const t=clamp(((b.pos.x-o.x)*ax+(b.pos.z-o.z)*az)/aa,0,1);if(t<.12)continue;const dx=o.x+ax*t-b.pos.x,dz=o.z+az*t-b.pos.z,y=o.y+(p.y-o.y)*t;if(dx*dx+dz*dz<rr*rr&&y<h+.12&&y>b.pos.y)q=Math.min(q,Math.max(.05,t-.3/n))}
    return q}
  // is there something big right beside the lens? 1 = open
  open(p,l,S,fov=34){const d=l.clone().sub(p).normalize(),r=V3(-d.z,0,d.x).normalize(),h=Math.tan(fov*.5*Math.PI/180),w=h*Math.min(G.cam.aspect||1.7,2.2);let q=1;for(const [a,b] of [[-.8,0],[.8,0],[-.45,.4],[.45,.4],[0,.6],[-.5,-.5],[.5,-.5]]){const e=p.clone().addScaledVector(d,1.5).addScaledVector(r,a*w*1.5);e.y+=b*h*1.5;const k=cast(S,p,e);if(k<1)q-=.09+.1*(1-k)}return q}
  // clear the stage: nobody but the players within r
  hush(x,z,r){for(const n of G.npcs)if(Math.hypot(n.pos.x-x,n.pos.z-z)<r)n.cut=1}
  crowd(){const L=[];for(const p of this.props)if(p.hum&&!p.gone&&p.actor.root.visible)L.push(p);for(const n of G.npcs)if(n.actor.root.visible&&!n.cut)L.push(n);return L}
  // bystanders standing inside a player, or in front of the lens, step out of the picture
  tidy(){const v=this.view;for(const n of G.npcs){if(n.cut)continue;let c=v&&Math.hypot(n.pos.x-v.p.x,n.pos.z-v.p.z)<1.1&&Math.abs(n.pos.y+1-v.p.y)<2;if(!c)for(const p of this.props)if(p.hum&&!p.gone&&Math.hypot(n.pos.x-p.pos.x,n.pos.z-p.pos.z)<.95&&Math.abs(n.pos.y-p.pos.y)<1.6){c=true;break}if(c){n.cut=1;n.actor.root.visible=false}}}
  // knocked back by (dx,dz)
  shove(p,dx,dz,T=.55){const x=p.pos.x,z=p.pos.z;p.path=null;let t=0;this.prop(new THREE.Group(),dt=>{if(t>=T)return;t=Math.min(T,t+dt);const u=1-(1-t/T)**2;p.pos.x=x+dx*u;p.pos.z=z+dz*u})}
  // a throw or a jump: from where they are to (x,z), h metres up on the way. splash: ends in water
  leap(p,x,z,h,o={}){const a=p.pos.clone(),y1=o.y??G.zone.ground(x,z),T=o.t||Math.max(.5,Math.sqrt(h*2/9.8)*2);p.path=null;p.o.fixY=p.o.free=1;p.goYaw=o.yaw??Math.atan2(x-a.x,z-a.z);p.play('Jump_Start',{speed:1.5,to:.4,fade:.05,out:.1});p.idle='Jump_Loop';return new Promise(ok=>{let t=0,q;q=this.prop(new THREE.Group(),dt=>{if(t>=T)return;t+=dt;const u=clamp(t/T);p.pos.set(lerp(a.x,x,u),lerp(a.y,y1,u)+4*h*u*(1-u),lerp(a.z,z,u));if(o.flail)p.actor.flail=u*o.flail;if(o.spin)p.tilt=u*o.spin;if(u>=1){p.actor.flail=0;p.tilt=0;if(o.splash){Audio.sfx('splash',null,1.6);G.fx.burst(V3(x,y1+.2,z),{n:40,c:'#d8f0ff',sp:6,size:.16,grav:12,life:1.1,up:1});G.fx.wave?.(V3(x,y1+.1,z),3,'#bfe6ff',.8,.4);p.actor.root.visible=false}else{p.o.fixY=0;p.idle='Idle_Loop';p.play('Jump_Land',{speed:1.3,to:.5,fade:.05})}ok()}})})}
  // cut to, or glide to, a camera pose. p, l: [x,y,z] or Vector3
  cam(p,l,o={}){this.foll=null;const P=Array.isArray(p)?V3(...p):p.clone(),L=Array.isArray(l)?V3(...l):l.clone();if(!o.raw){this.dry(P,L);const n=P.distanceTo(L);if(n<16&&!o.shot)this.unblock(P,L,n)}const from=o.t&&this.view?{p:this.view.p.clone(),l:this.view.l.clone(),f:this.view.f}:o.from?{p:V3(...o.from[0]),l:V3(...o.from[1]),f:o.from[2]||o.fov||45}:null;const f=o.fov||45;this.move={from,p:P,l:L,f,t:0,len:o.t||0,ease:o.ease!==false};if(!from){this.view={p:P.clone(),l:L.clone(),f};this.move=null}this.drift=o.drift||0;this.fn=null;if(o.dof!=null){G.post.fx.dof=o.dof;}return o.t&&o.wait?this.wait(o.t):Promise.resolve()}
  dry(p,l){const w=G.zone.waterY;if(w!=null&&!G.hole&&p.y<w+.45&&(l.y>w-.2)&&G.zone.ground(p.x,p.z)<w+.3)p.y=w+.45}
  // the near half of a wide shot must be open; swing around the subject until it is
  unblock(P,L,n){const S=solids(P,n*.62);const ok=p=>{const e=p.clone().lerp(L,.55);return cast(S,p,e)>=1&&cast(S,e,p)>=1};if(ok(P))return;const d=P.clone().sub(L),r=Math.hypot(d.x,d.z),a=Math.atan2(d.x,d.z);for(const [da,k,u] of [[.3,1,0],[-.3,1,0],[0,.75,.3],[.6,1,.2],[-.6,1,.2],[.3,.7,.5],[-.3,.7,.5],[.9,.9,.4],[-.9,.9,.4],[0,.55,.9]]){const p=V3(L.x+Math.sin(a+da)*r*k,L.y+d.y*k+u,L.z+Math.cos(a+da)*r*k);const g=G.zone.ground(p.x,p.z,p.y+1)+.35;if(p.y<g)p.y=g;this.dry(p,L);if(ok(p)){P.copy(p);return}}}
  // camera driven every frame: fn(t)->{p,l,f}
  track(fn){this.foll=null;this.fn=fn;this.fnT=0;this.move=null}
  // a camera that frames someone's face from another's shoulder
  over(a,b,o={}){const A=a.pos,B=b.pos,dx=B.x-A.x,dz=B.z-A.z,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d,s0=o.side||1,ha=eyeOf(a),hb=eyeOf(b);const bk=o.back??1.5,far=d>9;const head=V3(A.x,A.y+ha,A.z);let best=null,bq=-1;const S=solids(head,bk+1.5);for(const [s,u,k] of [[s0,0,1],[-s0,0,1],[s0,.45,1],[-s0,.45,1],[s0*1.5,.1,.75],[-s0*1.5,.1,.75],[s0,.9,.8]]){const p=V3(A.x-ux*bk*k+uz*s*.75,A.y+ha+(o.up||.12)+u,A.z-uz*bk*k-ux*s*.75);const g=G.zone.ground(p.x,p.z,p.y+1)+.35;if(p.y<g)p.y=g;this.dry(p,head);const to=far?p.clone().lerp(V3(B.x,B.y+hb,B.z),Math.min(1,3/d)):V3(B.x,B.y+hb,B.z);const q=Math.min(this.clear(head.clone().addScaledVector(V3(uz*s,0,-ux*s),.42),p,S,[a,b]),cast(S,p,to),this.clear(to,p,S,[a,b]))*this.open(p,V3(B.x,B.y+hb-.1,B.z),S,o.fov);if(q>bq+.03){bq=q;best=p}if(q>=.99)break}this.cam(best,V3(B.x+(o.lx||0),B.y+hb-.1,B.z),{fov:o.fov||34,...o,shot:1})}
  // from just behind the party: the hero on one side, what they are about to fight straight ahead
  reveal(a,b,H=2){const A=a.pos,B=b.pos,dx=B.x-A.x,dz=B.z-A.z,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d,S=solids(V3(A.x,A.y+1.6,A.z),4);let best=null,bq=-1;for(const [s,k] of [[.68,4.4],[-.68,4.4],[.68,3.5],[-.68,3.5],[.68,2.6],[-.68,2.6],[2,3],[-2,3],[.6,1.5],[-.6,1.5]]){const p=V3(A.x-ux*k+uz*s,A.y+1.75,A.z-uz*k-ux*s);const g=G.zone.ground(p.x,p.z,p.y+1)+.4;if(p.y<g)p.y=g;const e=p.clone().add(V3(ux*4,.1,uz*4));const q=cast(S,V3(A.x,A.y+1.7,A.z),p)*cast(S,p,e)*this.open(p,e,S,50)*this.clear(e,p,S);if(q>bq+.04){bq=q;best=p}if(q>=.98)break}this.cam(best,V3(B.x,Math.max(A.y+1.5,Math.min(B.y+(b.alt||0)+H*.5,A.y+1.5+d*.28)),B.z),{fov:50,shot:1});this.cam(best.clone().add(V3(ux*.5,0,uz*.5)),this.view.l.clone(),{fov:46,t:2,shot:1})}
  // close on one face
  close(b,o={}){const d=o.d||1.9,h=eyeOf(b);let hx=b.pos.x,hz=b.pos.z;if(b.hum&&b.actor?.posed){const w=b.actor.world('Head');if(Math.hypot(w.x-hx,w.z-hz)<2.2){hx=w.x;hz=w.z}}const head=V3(hx,b.pos.y+h,hz),a0=o.ang??.45,s=a0<0?-1:1,m=Math.abs(a0),fy=b.hum?faceYaw(b):b.yaw||0;const S=solids(head,d+.6);let best=null,bq=-1;
    for(const [a,u,k] of [[a0,0,1],[-a0,0,1],[s*(m+.35),0,1],[-s*(m+.35),0,1],[a0,.22,1],[-a0,.22,1],[s*(m+.7),.1,1],[-s*(m+.7),.1,1],[a0,.1,.72],[-a0,.1,.72],[s*(m+.4),.45,.85],[-s*(m+.4),.45,.85],[0,.55,.9],[s*(m+1.05),.2,.9],[-s*(m+1.05),.2,.9]]){const y=fy+a,p=head.clone().addScaledVector(V3(Math.sin(y),((o.up??.02)-(b.brim||0))/d+u,Math.cos(y)).normalize(),d*k);const g=G.zone.ground(p.x,p.z,p.y+1)+.35;if(p.y<g)p.y=g;this.dry(p,head);const q=Math.min(this.clear(head,p,S,[b]),G.zone.ceil&&p.y>G.zone.ceil(p.x,p.z)-.25?.6:1)*(1-u*.12)*this.open(p,head,S,o.fov);if(q>bq+.03){bq=q;best=p}if(q>=.97)break}
    if(bq<.8)best.lerpVectors(head,best,Math.max(bq-.12,.42));const g=G.zone.ground(best.x,best.z,best.y+1)+.3;if(best.y<g)best.y=g;this.cam(best,V3(hx,b.pos.y+h-.06,hz),{fov:(o.fov||34)*(bq<.8?1.15:1),...o,...(bq<.8?{fov:(o.fov||34)*1.2}:{}),shot:1});this.fh=b.hum&&b.actor?.posed&&!rising(b.actor)?{b,y:b.actor.world('Head').y,v:this.view}:null;if(b.path)this.foll={b,x:b.pos.x,y:b.pos.y,z:b.pos.z}}
  safe(o,p){const d=p.clone().sub(o),L=d.length();d.normalize();const q=G.zone.ray(o,d,L,true);const r=o.clone().addScaledVector(d,Math.max(.7,q));const g=G.zone.ground(r.x,r.z,r.y+1)+.35;if(r.y<g)r.y=g;return r}
  actor(a,x,z,yaw=0,o={}){const p=new Puppet(a,x,z,yaw,o);this.props.push(p);return p}
  // anything 3D that lives only during this scene. step(dt,t)
  prop(obj,step,o={}){G.scene.add(obj);const q={obj,step,t:0,keep:o.keep};this.temps.push(q);return q}
  say(n,t,o){if(this.skipped)return quiet(Promise.reject(SKIP));return quiet(new Promise((ok,no)=>{const w={ok,no};this.waits.push(w);G.ui.say(n,t,{cine:1,...o}).then(()=>{const i=this.waits.indexOf(w);if(i>=0)this.waits.splice(i,1);ok()})}))}
  ask(L){G.ui.ask;return G.ui.ask(L)}
  walk(p,x,z,sp){if(this.skipped)return quiet(Promise.reject(SKIP));const w=p.walk(x,z,sp);return quiet(new Promise((ok,no)=>{const q={ok,no};this.waits.push(q);w.then(()=>{const i=this.waits.indexOf(q);if(i>=0)this.waits.splice(i,1);ok()})}))}
  fade(k,t=.5){G.ui.fade(k,t);return this.wait(t)}
  card(a,b,t=3.4){G.ui.card(a,b,t);return this.wait(t)}
  mood(m){Audio.setMood(m);G.moodLock=1}
  shake(k){G.fx.shake(k)}
  skip(){if(this.skipped)return;this.skipped=true;const W=this.waits;this.waits=[];for(const w of W)w.no(SKIP);G.ui.hush()}
  update(dt){this.t+=dt;for(const w of this.waits.slice())if(w.t!=null&&(w.t-=dt)<=0){this.waits.splice(this.waits.indexOf(w),1);w.ok()}this.tidy();for(const p of this.props)p.update(dt);for(const q of this.temps){q.t+=dt;q.step&&q.step(dt,q.t)}
    if(this.fn){this.fnT+=dt;const v=this.fn(this.fnT,dt);if(v)this.view={p:Array.isArray(v.p)?V3(...v.p):v.p,l:Array.isArray(v.l)?V3(...v.l):v.l,f:v.f||45}}else if(this.move){const m=this.move;m.t+=dt;const u=clamp(m.t/m.len),e=m.ease?ease(u):u;this.view={p:m.from.p.clone().lerp(m.p,e),l:m.from.l.clone().lerp(m.l,e),f:lerp(m.from.f,m.f,e)};if(u>=1)this.move=null}else if(this.view&&this.drift){const v=this.view,d=v.l.clone().sub(v.p),s=V3(d.z,0,-d.x).normalize();v.p.addScaledVector(s,this.drift*dt)}
    if(this.foll&&this.view){const f=this.foll,q=f.b.pos,dx=q.x-f.x,dy=q.y-f.y,dz=q.z-f.z;f.x=q.x;f.y=q.y;f.z=q.z;for(const v of [this.view.p,this.view.l]){v.x+=dx;v.y+=dy;v.z+=dz}}
    if(this.fh){const f=this.fh;if(this.fn||this.move||f.v!=this.view||f.b.gone)this.fh=null;else{const k=clamp((f.b.actor.world('Head').y-f.y),-.6,.6)*(1-Math.exp(-3*dt));f.y+=k;if(!this.foll){this.view.p.y+=k;this.view.l.y+=k}}}
    if(this.view){const c=G.cam,s=G.fx.shakeOff;c.position.copy(this.view.p).add(s);const T=this.t,hk=Math.min(.016,this.view.p.distanceTo(this.view.l)*.0035);HL.copy(this.view.l);HL.x+=(Math.sin(T*.9)+Math.sin(T*1.7+2)*.5)*hk;HL.y+=(Math.sin(T*1.1+1)+Math.sin(T*2.1)*.4)*hk;HL.z+=Math.sin(T*.8+3)*hk;c.lookAt(HL);if(this.view.f!=c.fov){c.fov=this.view.f;c.updateProjectionMatrix()}G.post.fx.focus=damp(G.post.fx.focus,this.view.p.distanceTo(this.view.l),8,dt)}}
  close_(){G.npcHide=0;for(const n of G.npcs)n.cut=0;for(const p of this.props)if(!p.gone)p.remove();for(const q of this.temps)if(!q.keep)q.obj.removeFromParent();this.done=true}
}
// run a scene. fn(c) stages it, end() makes the result true even if it was skipped.
export async function cine(fn,end,o={}){while(G.cine)await new Promise(r=>setTimeout(r,30));const h=G.hero,c=G.cine=new Cine();const mode=G.mode;G.mode='cine';h.lock=null;h.crouch=false;h.state=='block'&&h.endBlock();h.vel.set(0,0,0);if(h.mounted)h.dismount();const wasHidden=h.hidden;G.ui.letter(true,o.noskip);G.post.fx.dof=o.dof??.55;for(const p of h.trail?[h.trail]:[])p.on=false;if(o.sheathe!==false&&h.actor.wmesh)h.actor.wmesh.visible=false;
  try{if(G.test&&!G.testCine){c.skip()}await fn(c)}catch(e){if(e!==SKIP)console.error('cine',e.message,e.stack)}
  const skipped=c.skipped;if(skipped&&!G.test){G.ui.fade(1,.22);await new Promise(r=>setTimeout(r,240))}try{end&&await end(c)}catch(e){console.error('cine end',e.message,e.stack)}
  c.close_();G.cine=null;G.mode=mode=='cine'?'play':mode;G.moodLock=0;h.hidden=o.hide?h.hidden:wasHidden&&h.hidden;if(h.actor.wmesh)h.actor.wmesh.visible=true;G.post.fx.dof=0;G.ui.letter(false);if(skipped)G.ui.fade(0,.35);G.camSnap=1;return skipped?0:1}
// ordinary talk: the camera frames speaker and hero, no letterbox lock-out
export async function talk(n,fn){const h=G.hero;if(G.talking)return;G.talking=n;const mode=G.mode;G.mode='talk';n.talking=1;h.vel.set(0,0,0);if(h.mounted)h.dismount();h.crouch=false;h.lock=null;const dx=n.pos.x-h.pos.x,dz=n.pos.z-h.pos.z,d=Math.hypot(dx,dz)||1;h.goYaw=Math.atan2(dx,dz);if(d<1.6){h.pos.x=n.pos.x-dx/d*1.7;h.pos.z=n.pos.z-dz/d*1.7;G.zone.resolve(h.pos,.4,1.8)}G.talk=V3(n.pos.x,n.pos.y+1.6*(n.actor.scale||1),n.pos.z);G.talkSide=R()<.5?1:-1;if(h.actor.wmesh)h.actor.wmesh.visible=false;G.ui.talkMode(true);try{await fn(n)}catch(e){if(e!==SKIP)console.error('talk',e.message,e.stack)}n.talking=0;G.talk=null;G.talking=null;if(G.mode=='talk')G.mode='play';if(h.actor.wmesh)h.actor.wmesh.visible=true;G.ui.talkMode(false);G.camSnap=0}
export {SKIP};
