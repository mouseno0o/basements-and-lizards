// How a horse (or a cow) moves. Hooves are set down where they land and stay there until they lift; everything else follows from that.
import {THREE,V3,clamp,lerp,damp,angDiff} from './util.js';
import {G} from './core.js';
import {Audio} from './audio.js';
const PI=Math.PI,TAU=PI*2,sin=Math.sin,cos=Math.cos,fr=x=>x-Math.floor(x),sm=x=>{x=clamp(x);return x*x*(3-2*x)};
const Q=()=>new THREE.Quaternion(),E=new THREE.Euler(),q1=Q(),q2=Q(),q3=Q(),v1=V3(),v2=V3(),v3=V3(),m1=new THREE.Matrix4();
const LEGS=['BackL','FrontL','BackR','FrontR'];
// one column each for walk, trot, canter, gallop
const at=(t,g)=>{const i=Math.min(2,g|0),f=clamp(g-i);return lerp(t[i],t[i+1],f)};
const OFF=[[0,0,0,0],[.25,.5,.33,.42],[.5,.5,.33,.12],[.75,1,.64,.56]];               // when in the stride each hoof lands
const REACH=[1.02,1.05,1.14,1.2],DUTY=[.62,.42,.3,.22],LIFTF=[.13,.3,.36,.4],LIFTB=[.1,.2,.3,.42];
const W2=[.012,.042,.008,0],P2=[.06,.2,.2,.2],W1=[0,0,.065,.06],P1=[.45,.45,.45,.37],ROCK=[0,0,.085,.06],NOD=[.075,.022,0,0],SINK=[.015,.03,.05,.085],FLEX=[.0,.01,.07,.15];
const stride=(v,g)=>at([1.25+.35*v,1.2+.4*v,1+.4*v,2.2+.29*v],g);

export class Gait{
  constructor(a){this.a=a;const B=a.bones,R=this.R={};a.root.updateMatrixWorld(true);const inv=a.root.matrixWorld.clone().invert();this.k=a.akind=='Horse'?a.h/2.25:a.h/1.7;
    for(const n in B){const b=B[n],m=inv.clone().multiply(b.matrixWorld),pm=inv.clone().multiply(b.parent.matrixWorld),o=R[n]={b,p:b.position.clone(),q:b.quaternion.clone(),o:V3(),w:Q(),pw:Q(),pi:pm.clone().invert(),mi:m.clone().invert()};m.decompose(o.o,o.w,v1);pm.decompose(v2,o.pw,v1);o.pwi=o.pw.clone().invert()}
    this.legs=LEGS.map((n,i)=>{const s=n.slice(0,-1),e=n.at(-1),u=R[s+'UpLeg'+e],l=R[s+'LowLeg'+e],f=R[s+'Foot'+e];return {i,front:s=='Front',top:R[s+'Leg'+e],u,l,f,l1:u.o.distanceTo(l.o),l2:l.o.distanceTo(f.o),d1:l.o.clone().sub(u.o).normalize(),d2:f.o.clone().sub(l.o).normalize(),home:f.o.clone(),at:V3(),from:V3(),sw:0,s0:0,step:-1,pt:0}});
    this.ph=Math.random();this.drop=0;this.v=0;this.g=0;this.gt=0;this.yr=0;this.t=Math.random()*20;this.mt=2+Math.random()*4;this.mood='';this.mw=0;this.tail=[0,0,0,0];this.s={};this.mv=0;this.airW=0;this.set=0;this.sad=new THREE.Matrix4();this.neck=new THREE.Matrix4()}
  d(k,v,r,dt){return this.s[k]=damp(this.s[k]??v,v,r,dt)}
  // turn a bone about the horse's own axes (x: nose down, y: to its left, z: roll), or move it, both measured from the rest pose
  rot(n,x,y=0,z=0){const o=this.R[n];if(!o)return;q1.setFromEuler(E.set(x,y,z,'YXZ'));o.b.quaternion.copy(o.pwi).multiply(q1).multiply(o.pw).multiply(o.q)}
  put(o,p){o.b.position.copy(v1.copy(p).applyMatrix4(o.pi))}
  far(){const c=G.tools?.cam?.();return c?c.position.distanceToSquared(this.a.root.position):0}
  update(dt){const a=this.a,r=a.root,k=this.k,T=this.t+=dt,R=this.R,p=r.position,yaw=r.rotation.y;dt=Math.max(dt,1e-4);
    // real speed and turn, from where it actually went
    if(!this.set||this.lp.distanceToSquared(p)>9){this.lp=p.clone();this.ly=yaw;this.set=1;this.v=0;this.plant=1}
    const mx=p.x-this.lp.x,mz=p.z-this.lp.z,raw=Math.min(17,Math.hypot(mx,mz)/dt);this.lp.copy(p);const pv=this.v;this.v=damp(this.v,raw,14,dt);this.yr=damp(this.yr,clamp(angDiff(this.ly,yaw)/dt,-3,3),7,dt);this.ly=yaw;
    const v=this.v/k,air=this.airW=damp(this.airW,a.air?1:0,a.air?11:14,dt),go=v>.22;this.acc=damp(this.acc||0,clamp((this.v-pv)/dt,-9,9),4,dt);
    // each gait holds on a little past its limit, so it never dithers between two
    const lim=[2.35,5,9.6];let gt=this.gt;while(gt<3&&v>lim[gt]*1.06)gt++;while(gt>0&&v<lim[gt-1]*.9)gt--;if(a.akind!='Horse')gt=Math.min(gt,2);this.gt=gt;this.g=damp(this.g,gt,6,dt);if(!go&&v<.1)this.g=0;const g=this.g,m=this.mv=damp(this.mv,go?1:0,go?9:7,dt);
    const L=stride(Math.max(v,.35),g),A=Math.min(at(REACH,g),L*at(DUTY,g)),duty=A/L;if(go&&!a.air)this.ph=fr(this.ph+v/L*dt);const ph=this.ph;
    const S=sin(yaw),C=cos(yaw),near=this.far()<3600,z=G.zone,gy=(x,q)=>near&&z?.ground?z.ground(x,q,p.y+.7):p.y,W=(o,x,y,q)=>o.set(p.x+x*C+q*S,y,p.z-x*S+q*C);
    // ---- the hooves
    let standing=0;for(const l of this.legs)if(l.step>=0)standing++;
    const slope=near&&!a.air?clamp((gy(p.x+S*.8*k,p.z+C*.8*k)-gy(p.x-S*.8*k,p.z-C*.8*k))/(1.6*k),-1.1,1.1):0;const sl=this.d('sl',slope,9,dt);
    for(const l of this.legs){const h=l.home,hz=h.z+(l.front?at([0,.02,.06,.1],g):at([.07,.07,.1,.12],g))*k*m,ry=h.y;let lift=0,pitch=0;
      if(this.plant||a.air&&air>.6){W(l.at,h.x,0,hz+(this.plant?0:A*.3*k));l.at.y=gy(l.at.x,l.at.z)+ry;l.sw=0;l.step=-1}
      if(go){l.step=-1;const f=fr(ph-at(OFF[l.i],g)+2);
        if(f<duty){if(l.sw){l.sw=0;W(l.at,h.x*.96,0,hz+(A*.5-f*L)*k);l.at.y=gy(l.at.x,l.at.z)+ry;if(near&&!a.air)this.beat(l,v)}
          // left behind (it was out of sight, or was pushed): slide it back under rather than stretch
          W(v3,h.x*.96,l.at.y,hz+(A*.5-f*L)*k);if(Math.hypot(v3.x-l.at.x,v3.z-l.at.z)>.26*k)l.at.lerp(v3,1-Math.exp(-14*dt));
          const u=f/duty;pitch=sm((u-.72)/.28)*.62;lift=sm((u-.72)/.28)*.05*k;l.cur=(l.cur||V3()).copy(l.at)}
        else{let s=(f-duty)/(1-duty);if(!l.sw){l.sw=1;const c=l.cur||l.at,dx=c.x-p.x,dz=c.z-p.z;l.from.set(dx*C-dz*S,c.y-p.y,dx*S+dz*C);l.s0=s>.35?s:0}s=clamp((s-l.s0)/(1-l.s0));
          // the leg folds and trails for a moment, then swings through and opens to land
          const e=sm(Math.pow(s,1+g*.12));W(l.cur??=V3(),lerp(l.from.x,h.x*.96,e),0,lerp(l.from.z,hz+A*.5*k,e)-sin(PI*Math.min(1,s*2.2))*.05*g*k*(l.front?.6:1.3)+sin(PI*s)*sm(s*2-1)*.05*g*k);l.cur.y=p.y+lerp(l.from.y,gy(W(v3,h.x,0,hz+A*.5*k).x,v3.z)+ry-p.y,sm(s));
          l.cur.y=Math.max(l.cur.y,gy(l.cur.x,l.cur.z)+ry);lift=at(l.front?LIFTF:LIFTB,g)*k*Math.pow(sin(PI*Math.pow(s,l.front?.66:.7)),.9)+(1-sm(s/.25))*.05*k;pitch=l.front?lerp(.62,-.12,sm(s*1.15)):lerp(.62,-.08,sm(s));l.pt=1-s}}
      else{ // standing: a hoof left in an awkward place is picked up and put right, one at a time
        if(l.sw){l.sw=0;l.step=0;l.from.copy(l.cur||l.at)}W(v3,h.x,0,h.z);const off=Math.hypot(l.at.x-v3.x,l.at.z-v3.z);if(l.step<0&&off>.13*k&&(!standing||off>.5*k)){l.step=0;standing++;l.from.copy(l.at)}
        if(l.step>=0){l.step=Math.min(1,l.step+dt/.42);const s=l.step;v3.y=gy(v3.x,v3.z)+ry;l.at.lerpVectors(l.from,v3,sm(s));lift=sin(PI*s)*.1*k;pitch=sin(PI*s)*.4;if(s>=1){l.step=-1;if(near)this.beat(l,.6)}}
        (l.cur??=V3()).copy(l.at)}
      if(l.at.distanceToSquared(p)>9*k*k)W(l.at,h.x,p.y+ry,h.z);l.lift=lift;l.pitch=pitch}
    this.plant=0;this.idle(dt,go||a.air);
    // ---- the body
    const w=ph*TAU,md=this.mood,mw=this.mw,gz=md=='graze'?mw:0,br=sin(T*1.7);
    const heave=(-at(W2,g)*cos(2*w-at(P2,g)*2*TAU)-at(W1,g)*cos(w-at(P1,g)*TAU)-at(SINK,g))*m,rock=-at(ROCK,g)*cos(w-.1*TAU)*m,fx=at(FLEX,g)*cos(w-.42*TAU)*m;
    const lean=this.d('ln',clamp(-this.yr*this.v*.035,-.2,.2),6,dt),sway=sin(w)*(1-clamp(g))*m,tilt=-Math.atan(sl)*.92+clamp(-this.acc*.012,-.08,.08)*(1-air)+(a.air?clamp(-(a.vy||0)*.055,-.36,.36):0)*air;
    const rx=rock+tilt+gz*.075+(md=='paw'?-.02*mw:0),ry=-sway*.025,rz=lean+sway*.022+(this.rest?.02*this.rw*(this.rest==1?1:-1):0);
    for(const n in R){const o=R[n];o.b.quaternion.copy(o.q);o.b.position.copy(o.p)}
    q1.setFromEuler(E.set(rx,ry,rz,'YXZ'));v2.set(0,1.1*k,-.05*k);const B=R.Body;v3.copy(B.o).sub(v2).applyQuaternion(q1).add(v2);v3.y+=heave*k-gz*.05*k-this.drop;v3.x+=sway*.02*k;this.rot('Body',rx,ry,rz);this.put(B,v3);
    // back rounds as the hind legs come under, hollows as they drive
    this.rot('Back',-fx*.55,-sway*.05,sway*.04);this.rot('Hips',fx*.35-rock*.15,sway*.03);this.rot('Torso',br*.006*(1-m)-fx*.3);
    const ls=this.look(dt,go),nod=at(NOD,g)*sin(2*w-.6*TAU)*m,st=at([.02,-.02,.1,.3],g)*m;
    const sh=md=='shake'?mw*sin(T*26)*.34:0,ns=-rock*.75-tilt*.55,bend=clamp(this.yr*.16,-.3,.3)*m;
    this.rot('Shoulders',nod*.35+st*.35+ns*.4+gz*(a.akind=='Horse'?.98:.7)+br*.008,ls[0]*.22+bend*.3-sway*.02);
    this.rot('Neck',nod*.8+st*.6+ns*.5+gz*(a.akind=='Horse'?1.02:.9)+ls[1]*.4+(md=='toss'?-.35*mw*sin(Math.min(1,this.mq/.9)*PI*3):0)+air*-.12,ls[0]*.4+bend*.5+sh*.3,sh*.5);
    this.rot('Head',-nod*.5+st*.1-ns*.2+gz*(-.72+sin(T*5.2)*.05*(sin(T*.7)>-.2?1:0))+ls[1]*.6+(md=='toss'?.5*mw*sin(Math.min(1,this.mq/.9)*PI*3+.8):0)+(md=='snort'?.18*mw+sin(T*21)*.02*mw:0),ls[0]*.38+bend*.3,sh);
    // tail: hangs, streams out behind at speed, swishes at flies
    const tx=clamp(v/12)*clamp(g-.2)+air*.4,sw=md=='swish'||gz>.5?sin(T*5.4)*.5*(md=='swish'?mw:Math.max(0,sin(T*.9))):sway*.12-this.yr*.12;for(let i=0;i<4;i++){const u=this.tail;const lag=[9,7,5.5,4.5][i];u[i]=damp(u[i],i?u[i-1]*1.05:sw,lag*1.6,dt);this.rot('Tail'+(i+1),tx*[.12,.34,.3,.12][i]-heave*[.4,1.2,1.6,1.8][i]*(1-tx*.4)+sin(T*2.1-i*.8)*.02,i?0:u[0]*.5,i?-u[i]*.75:0)}
    // ---- the legs reach for their hooves
    r.updateMatrixWorld(true);const inv=m1.copy(r.matrixWorld).invert(),ri=q3.copy(r.quaternion).invert();
    let need=-9;for(const l of this.legs){const F=l.F=(l.F||V3()).copy(l.cur).applyMatrix4(inv);F.z=clamp(F.z,l.home.z-.68*k,l.home.z+.76*k);F.x=clamp(F.x,l.home.x-.3*k,l.home.x+.3*k);let pt=l.pitch,lf=l.lift;
      if(md=='paw'&&l.i==(this.side?1:3)){const s=sin(this.mq*7.5);F.z+=(.2+s*.2)*k*mw;lf+=(.16+.1*cos(this.mq*7.5))*k*mw;pt+=.5*mw}
      if(this.rest&&l.i==(this.rest==1?0:2)){lf+=.055*k*this.rw;F.z+=.09*k*this.rw;pt+=.75*this.rw}
      F.y+=lf;if(air>.02){const up=clamp((a.vy||0)*.12,-1,1),tx=l.front?V3(l.home.x,(.62-.1*l.i*.3)*k,(.86+.2*(1-up)*.5)*k):V3(l.home.x,(.34+.12*(1-up))*k,(-1.12+.42*(1-up))*k);F.lerp(tx,sm(air));pt=lerp(pt,l.front?1.1:.9,air)}
      const hip=v2.setFromMatrixPosition(l.u.b.matrixWorld).applyMatrix4(inv),D=v3.copy(F).sub(hip);let len=D.length();const mxl=(l.l1+l.l2)*.995;if(!l.sw&&l.step<0)need=Math.max(need,hip.y-F.y-Math.sqrt(Math.max(.05,mxl*mxl-D.x*D.x-D.z*D.z)));
      // the shoulder and haunch swing with the leg, which is where the last bit of reach comes from
      const g0=(F.z-l.home.z)*.16*m;const o=l.top,sft=V3(0,0,g0);v1.copy(hip).add(sft);D.copy(F).sub(v1);len=D.length();if(len>mxl)sft.addScaledVector(D.normalize(),len-mxl);
      {const pw=q1.copy(ri).multiply(o.b.parent.getWorldQuaternion(q2)).invert(),sc=o.b.parent.getWorldScale(v1).x;o.b.position.add(v1.copy(sft).applyQuaternion(pw).divideScalar(sc))}
      const H=hip.add(sft);D.copy(F).sub(H);len=clamp(D.length(),Math.abs(l.l1-l.l2)+.02,mxl+.001);D.normalize();
      const pz=l.front?1:-1,ca=clamp((l.l1*l.l1+len*len-l.l2*l.l2)/(2*l.l1*len),-1,1),sa=Math.sqrt(1-ca*ca),pole=V3(0,0,pz);pole.addScaledVector(D,-pole.dot(D)).normalize();
      const K=V3().copy(H).addScaledVector(D,ca*l.l1).addScaledVector(pole,sa*l.l1),d1=K.clone().sub(H).normalize(),d2=F.clone().sub(K).normalize();
      q1.setFromUnitVectors(l.d1,d1).multiply(l.u.w);const pu=Q().copy(ri).multiply(o.b.getWorldQuaternion(q2));l.u.b.quaternion.copy(pu.invert()).multiply(q1);
      q2.setFromUnitVectors(l.d2,d2).multiply(l.l.w);l.l.b.quaternion.copy(q1.invert()).multiply(q2);
      // off the ground the hoof hangs in line with the cannon bone, on it it lies flat to the slope
      const can=Math.atan2(-d2.z,-d2.y)-Math.atan2(-l.d2.z,-l.d2.y),off=clamp(lf/(.12*k));this.put(l.f,F);const o2=l.f,px=lerp(-Math.atan(sl),can*.85,off)+pt;q1.setFromEuler(E.set(px,0,0,'YXZ'));o2.b.quaternion.copy(o2.pwi).multiply(q1).multiply(o2.pw).multiply(o2.q)}
    // on a crest or a steep bank the body comes down until every hoof can reach the ground
    this.drop=damp(this.drop,near&&!a.air?clamp(this.drop+Math.max(need-.07*k,-this.drop),0,.42*k):0,12,dt);
    r.updateMatrixWorld(true);if(R.Torso){this.sad.multiplyMatrices(R.Torso.b.matrixWorld,R.Torso.mi);this.neck.multiplyMatrices(R.Neck.b.matrixWorld,R.Neck.mi)}}
  beat(l,v){const a=this.a;if(a.quiet)return;const s=G.zone?.surface?.(l.at)||'step',d=this.far();if(d<900)Audio.sfx(/stone|wood/.test(s)?'clop':s=='step'?'hoof':s,l.at,clamp(.22+v*.05,.2,.8));if(v>4&&d<1600&&G.fx)G.fx.dust(l.at,v>8?3:1,G.zone.dustC||'#b8a68a',v>8?.9:.6)}
  // small things a horse does with its time
  idle(dt,busy){const a=this.a;this.mq=(this.mq||0)+dt;if(busy){this.mood=this.mw<.05?'':this.mood;this.mw=damp(this.mw,0,9,dt);this.rw=damp(this.rw||0,0,10,dt);if(this.rw<.05)this.rest=0;this.mt=1+Math.random()*3;return}
    this.mt-=dt;const on=this.mood&&this.mt>0;this.mw=damp(this.mw,on?1:0,this.mood=='graze'?2.4:8,dt);this.rw=damp(this.rw||0,this.rest&&!this.stand?1:0,4,dt);
    if(this.mt<-1.2){const c=Math.random();this.mq=0;this.side=Math.random()<.5;const gr=a.graze&&c<.62;this.mood=gr?'graze':['swish','swish','snort','shake','toss','paw','swish',''][Math.random()*8|0];if(a.akind!='Horse'&&/paw|toss/.test(this.mood))this.mood='swish';this.mt={graze:6+Math.random()*9,swish:2.4,snort:.8,shake:.75,toss:.9,paw:2.4}[this.mood]??1.5;if(this.mood=='snort'&&!a.quiet&&this.far()<400)Audio.sfx('snort',a.root.position,.5);this.rest=Math.random()<.35&&this.mood!='paw'?1+(Math.random()*2|0):0}}
  // an eye on whoever comes near
  look(dt,go){const h=G.hero,p=this.a.root.position;let y=0,x=0;if(!go&&h&&!this.a.ridden&&this.mood!='graze'){const dx=h.pos.x-p.x,dz=h.pos.z-p.z,d=dx*dx+dz*dz;if(d<49&&d>.5){const q=angDiff(this.a.root.rotation.y,Math.atan2(dx,dz));if(Math.abs(q)<2){y=clamp(q,-1.1,1.1);x=.12}}if(!y)y=sin(this.t*.31)*sin(this.t*.17+2)*.5}else if(!go&&this.a.ridden)y=sin(this.t*.4)*.22;return [this.d('ly',y,3.2,dt),this.d('lx',x,3,dt)]}
}
