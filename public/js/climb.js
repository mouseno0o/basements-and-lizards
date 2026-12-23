// Going up what cannot be walked up: hands and feet find holds in the slope, and the arms only last so long.
import {THREE,V3,clamp,lerp,damp,angDamp,smooth,R,emit} from './util.js';
import {G} from './core.js';
import {Audio} from './audio.js';
import {endStrike} from './strikes.js';
import {stow} from './weapons.js';
const PI=Math.PI,LIM=.96,OUT=.8;
export const gripTime=()=>12+(G.s.lvl-1)*.2+(G.s.tal.tough||0)*1.5+(G.st.fl.climb?12:0);
// is there something worth grabbing right in front?
export function tryClimb(h,b,wx,wz,dt){const Z=G.zone,p=h.pos;if(b<.55||h.state!='free'||h.mounted||h.air||h.swim||h.lock||G.combat>0||(h.gripOut||0)>0){h.push=0;return false}const s=Z.incline(p.x+wx*.35,p.z+wz*.35);if(wx*s.x+wz*s.z<.55||s.g<LIM){h.push=0;return false}h.push=(h.push||0)+dt;if(h.push<.16)return false;h.push=0;if((h.grip??1)<.2){if(G.time>(h.gripTip||0)){h.gripTip=G.time+4;emit('toast','Your arms need a rest first')}return false}
  h.state='climb';h.t=0;h.cv=0;h.leapT=0;h.crouch=false;h.sprinting=false;h.hold=null;h.vel.set(0,0,0);h.trails(false);endStrike(h.actor,1);h.actor.stop(.1);stow(h.actor,true);h.awayT=-1;Audio.sfx('roll',null,.3);emit('tip','climb');return true}
export function letGo(h,tired){h.state='slip';h.t=0;h.sv=1.5;h.gripOut=tired?2.2:.5;if(tired){emit('toast','Your arms give out');Audio.sfx('hurt',null,.5)}}
export function leapUp(h){if(h.state!='climb'||h.leapT>0||(h.grip??1)<.16)return;h.leapT=.36;h.grip-=.12;Audio.sfx('roll',null,.45);G.fx.dust(h.pos,6,G.zone.dustC||'#b8a68a',.7);for(const q of h.hold||[])q.t=0}
// one frame of climbing; wx, wz is where the player wants to go
export function stepClimb(h,wx,wz,mag,fast,dt){const Z=G.zone,p=h.pos,s=Z.incline(p.x,p.z,.9),T=gripTime();let u=(wx*s.x+wz*s.z)*mag,v=(wx*-s.z+wz*s.x)*mag;const k=1/Math.hypot(1,s.g);
  if(h.leapT>0){h.leapT-=dt;u=Math.max(u,.4);}
  const sp=h.leapT>0?5.6:fast?3.3:2.3;h.cu=damp(h.cu||0,u*sp,h.leapT>0?22:9,dt);h.cs=damp(h.cs||0,v*sp*.8,9,dt);
  h.grip=Math.max(0,(h.grip??1)-dt/T*(Math.abs(u)+Math.abs(v)>.1?fast?1.75:1:.45));
  const ox=p.x,oz=p.z;p.x+=(s.x*h.cu*k-s.z*h.cs)*dt;p.z+=(s.z*h.cu*k+s.x*h.cs)*dt;Z.resolve(p,h.r,h.h);h.vel.set((p.x-ox)/dt,0,(p.z-oz)/dt);
  h.goYaw=Math.atan2(s.x,s.z);h.yaw=angDamp(h.yaw,h.goYaw,9,dt);
  if(h.grip<=0){letGo(h,1);return}
  const up=Z.incline(p.x+s.x*.55,p.z+s.z*.55,.9);
  if(h.t>.25&&(s.g<OUT||up.g<.62&&u>0)){h.state='free';h.t=0;h.hold=null;h.vel.set(s.x*2.2,0,s.z*2.2);h.actor.play('Jump_Land',{speed:1.7,to:.45,fade:.12});Audio.sfx(h.surf(),null,.8)}
  else if(Z.ground(p.x,p.z,p.y+.6)<Z.sea(p.x,p.z)-.4){h.state='free';h.hold=null}}
// down again, faster than you went up
export function stepSlip(h,wx,wz,mag,dt){const Z=G.zone,p=h.pos,s=Z.incline(p.x,p.z,.9);h.sv=Math.min(8.5,h.sv+dt*(4+s.g*5));const k=1/Math.hypot(1,s.g),sd=(wx*-s.z+wz*s.x)*mag*1.6;h.vel.set(-s.x*h.sv*k-s.z*sd,0,-s.z*h.sv*k+s.x*sd);p.x+=h.vel.x*dt;p.z+=h.vel.z*dt;Z.resolve(p,h.r,h.h);h.goYaw=Math.atan2(-s.x,-s.z);h.yaw=angDamp(h.yaw,h.goYaw,10,dt);if(R()<dt*22)G.fx.dust(p,2,Z.dustC||'#b8a68a',.8);if(R()<dt*3)Audio.sfx('step',null,.6);
  if(s.g<.72&&h.t>.2||h.t>9||Z.ground(p.x,p.z,p.y+.6)<Z.sea(p.x,p.z)-.8){h.state='free';h.t=0;h.vel.multiplyScalar(.45);h.actor.play('Jump_Land',{speed:1.4,to:.5,fade:.1});G.fx.dust(p,8)}}
export function restGrip(h,dt){if(h.gripOut>0)h.gripOut-=dt;if(h.state!='climb'&&h.state!='slip'&&(h.grip??1)<1)h.grip=Math.min(1,h.grip+dt/4.5)}
// ---- how the body hangs on it: four holds, one let go at a time
const LB=[['r',.27,1.42,0],['l',.27,1.42,0],['r',.17,.02,1],['l',.17,.02,1]],tn=V3(),tu=V3(),tr=V3(),tq=V3(),tp=V3();
export function climbPose(h,a,dt){const Z=G.zone;if(!Z.terrain)return;const p=h.pos,s=Z.incline(p.x,p.z,1),k=1/Math.hypot(1,s.g),on=h.state=='climb';h.cw=damp(h.cw||0,on?1:0,on?9:12,dt);if(!on){h.hold=null;return}const W=h.cw,sc=a.scale||1;
  tn.set(-s.x*s.g*k,k,-s.z*s.g*k);tu.set(s.x*k,s.g*k,s.z*k);tr.set(-s.z,0,s.x);
  const V=h.vel,uv=(V.x*s.x+V.z*s.z)/k,sv=V.x*tr.x+V.z*tr.z;const H=h.hold??=LB.map(()=>({p:null,t:0,a:V3(),b:V3()}));
  const want=(i,o)=>{const L=LB[i],sd=(L[0]=='r'?1:-1)*L[1];const l=(L[3]?-.02:L[2]*.86)+clamp(uv*.16,-.2,.34)+(i==0||i==3?.09:-.09);tq.set(p.x,0,p.z).addScaledVector(tr,(sd+clamp(sv*.13,-.16,.16))*sc).addScaledVector(tu,l*sc);tq.y=Z.terrain.height(tq.x,tq.z);return o.copy(tq).addScaledVector(tn,(L[3]?.1:.05)*sc)};
  const busy=H.map(q=>q.t>0);for(let i=0;i<4;i++){const q=H[i];want(i,tp);if(!q.p){q.p=tp.clone();q.a.copy(tp);q.b.copy(tp);continue}
    if(q.t<=0&&q.p.distanceTo(tp)>(LB[i][3]?.3:.36)*sc&&!busy[LB[i][3]?5-i:1-i]){q.t=1;q.a.copy(q.p);busy[i]=true}
    if(q.p.distanceTo(tp)>1.1*sc){q.p.copy(tp);q.t=0}
    if(q.t>0){q.t-=dt/clamp(.3-Math.hypot(uv,sv)*.035,.13,.28);q.b.copy(tp);const e=smooth(0,1,1-Math.max(0,q.t));q.p.copy(q.a).lerp(q.b,e).addScaledVector(tn,Math.sin(e*PI)*.17*sc);if(q.t<=0){q.t=0;if(!LB[i][3]&&h==G.hero){Audio.sfx('step',null,.35)}if(R()<.5)G.fx.dust(q.p,2,Z.dustC||'#b8a68a',.45)}}}
  a.root.updateWorldMatrix(true,true);
  tp.copy(tr).addScaledVector(tn,.25).addScaledVector(tu,-.8).normalize();a.reach('r',H[0].p,W,tp.clone());tp.copy(tr).multiplyScalar(-1).addScaledVector(tn,.25).addScaledVector(tu,-.8).normalize();a.reach('l',H[1].p,W,tp.clone());
  tp.copy(tr).multiplyScalar(.75).addScaledVector(tu,.7).addScaledVector(tn,.35).normalize();a.reachLeg('r',H[2].p,W,tp.clone());tp.copy(tr).multiplyScalar(-.75).addScaledVector(tu,.7).addScaledVector(tn,.35).normalize();a.reachLeg('l',H[3].p,W,tp.clone())}
// the whole body leans in; called when the root is placed
export function climbRoot(h){const a=h.actor,W=h.cw||0,r=a.root;if(h.state!='climb'&&W<.01){if(h.leaned){h.leaned=0;r.rotation.set(0,h.yaw,0)}return}h.leaned=1;const s=G.zone.incline(h.pos.x,h.pos.z,1),th=Math.atan(s.g),k=1/Math.hypot(1,s.g);const sw=h.hold?((h.hold[0].t>0?-1:0)+(h.hold[1].t>0?1:0))*.05:0;h.csw=damp(h.csw||0,sw,8,.016);r.rotation.order='YXZ';r.rotation.set((PI/2-th)*.82*W,h.yaw,h.csw*W);
  // hang back from the face, hips low, so knees have room
  const o=.3*W*(a.scale||1);r.position.set(h.pos.x-s.x*s.g*k*o,h.pos.y+(k*.62-.2)*o,h.pos.z-s.z*s.g*k*o)}
