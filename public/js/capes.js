// A cloak on horseback. On foot the cape is part of the body and swings on three bones; in the saddle it is real cloth:
// a net of points that hangs from the shoulders and rests on the rider's back and legs, the saddle and the horse.
import {THREE,V3,clamp,lerp,noise} from './util.js';
import {A} from './assets.js';
const NX=10,NY=12,N=(NX+1)*(NY+1),H=1/60,a3=V3(),b3=V3(),M=new THREE.Matrix4(),q=V3(),C=h=>new THREE.Color(h);
const id=(i,j)=>j*(NX+1)+i;
// distance of a point from a segment; push it out to r
function cap(P,k,a,b,r){const x=P[k]-a.x,y=P[k+1]-a.y,z=P[k+2]-a.z,X=b.x-a.x,Y=b.y-a.y,Z=b.z-a.z,t=clamp((x*X+y*Y+z*Z)/(X*X+Y*Y+Z*Z||1)),dx=x-X*t,dy=y-Y*t,dz=z-Z*t,d2=dx*dx+dy*dy+dz*dz;if(d2>=r*r)return;const d=Math.sqrt(d2)||1e-4,s=r/d;P[k]=a.x+X*t+dx*s;P[k+1]=a.y+Y*t+dy*s;P[k+2]=a.z+Z*t+dz*s}
class Cloak{
  constructor(a){const I=a.capeI;this.a=a;this.P=new Float32Array(N*3);this.O=new Float32Array(N*3);const g=this.g=new THREE.BufferGeometry(),K=new Float32Array(N*3),ix=[],c1=C(I.c),c0=C(I.grad||I.c),t=C(0);
    const sp=V3().setFromMatrixPosition(M.copy(a.skel.boneInverses[a.skel.bones.indexOf(a.bones.spine_03)]));this.top=[];M.copy(a.skel.boneInverses[a.skel.bones.indexOf(a.bones.spine_03)]);
    for(let i=0;i<=NX;i++){const u=i/NX*(I.row.length-1),k=Math.min(I.row.length-2,u|0),f=u-k,A_=I.row[k],B_=I.row[k+1];this.top.push(V3(lerp(A_[0],B_[0],f),lerp(A_[1],B_[1],f)+.004,lerp(A_[2],B_[2],f)-.012).applyMatrix4(M))}
    for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){t.copy(c0).lerp(c1,1-j/NY).multiplyScalar(1+noise(i*3.1,j*2.7)*.05);K.set([t.r,t.g,t.b],id(i,j)*3);if(i<NX&&j<NY){const p=id(i,j);ix.push(p,p+1,p+NX+1,p+1,p+NX+2,p+NX+1)}}
    g.setAttribute('position',this.pa=new THREE.BufferAttribute(this.P,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('color',new THREE.BufferAttribute(K,3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N*3),3));g.setIndex(ix);
    const m=this.m=new THREE.Mesh(g,A.mats.cloth);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.matrixAutoUpdate=false;
    // springs: along, across, both diagonals, and long ones that keep it from folding up
    const w0=Math.abs(I.row.at(-1)[0]-I.row[0][0]),L=(I.len||1.12)*.94,S=[],put=(a,b,d,k)=>S.push([a*3,b*3,d,k]),wd=j=>lerp(w0,(I.w1||.62)*.98,Math.pow(j/NY,1.05))/NX,dy=L/NY;for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){if(i<NX)put(id(i,j),id(i+1,j),wd(j),1);if(j<NY)put(id(i,j),id(i,j+1),dy,1);if(i<NX&&j<NY){const d=Math.hypot(wd(j),dy);put(id(i,j),id(i+1,j+1),d,.5);put(id(i+1,j),id(i,j+1),d,.5)}if(j<NY-1)put(id(i,j),id(i,j+2),dy*2,.35);if(i<NX-1)put(id(i,j),id(i+2,j),wd(j)*2,.18)}this.S=S;this.L=L;this.w1=I.w1||.62;this.acc=0;this.t=0}
  // straight down the back to begin with, then let go
  reset(){const {P,O}=this,a=this.a,yw=a.root.rotation.y,s=Math.sin(yw),c=Math.cos(yw);for(let i=0;i<=NX;i++){q.copy(this.top[i]).multiplyScalar(1).applyMatrix4(a.bones.spine_03.matrixWorld);for(let j=0;j<=NY;j++){const k=id(i,j)*3,b=j/NY*this.L*a.scale,o=(i/NX-.5)*(this.w1-.3)*j/NY;P[k]=O[k]=q.x-s*b*.8+c*o;P[k+1]=O[k+1]=q.y-b*.32+.02;P[k+2]=O[k+2]=q.z-c*b*.8-s*o}}this.fresh=24}
  step(m,dt,yaw,v){const a=this.a,{P,O,S}=this,B=a.bones,sc=a.scale;a.root.updateMatrixWorld(true);const s3=B.spine_03.matrixWorld;const jump=this.last&&this.last.distanceTo(a.root.position)>4;if(!this.last||jump)this.reset();(this.last??=V3()).copy(a.root.position);
    const W=n=>V3().setFromMatrixPosition(B[n].matrixWorld),pel=W('pelvis'),chest=W('spine_03'),nk=W('neck_01'),bk=V3(-Math.sin(yaw),0,-Math.cos(yaw)),legs=['l','r'].map(e=>[W('thigh_'+e),W('calf_'+e),W('foot_'+e)]),arms=['l','r'].map(e=>[W('upperarm_'+e),W('lowerarm_'+e)]);
    const u=m.h/2.25,horse=!!m.gait,J=horse?m.gait.sad:m.root.matrixWorld,Ji=this.Ji??=new THREE.Matrix4();Ji.copy(J).invert();
    // the animal, in its own space: a barrel, wider at the rump
    const RX=horse?.35:.225*m.h/u,RY=horse?.42:.2*m.h/u,CY=horse?1.262:.5*m.h/u;
    this.acc=Math.min(this.acc+dt,H*3);let n=this.fresh>0?this.fresh:0;this.fresh=0;while(this.acc>=H){this.acc-=H;n++}const air=Math.min(v,15);
    for(;n>0;n--){this.t+=H;const T=this.t;for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const k=id(i,j)*3;if(j==0){q.copy(this.top[i]).applyMatrix4(s3);P[k]=O[k]=q.x;P[k+1]=O[k+1]=q.y;P[k+2]=O[k+2]=q.z;continue}
        const fl=noise(T*(1.4+air*.25)+j*.22,i*.35+5)*(.6+air*.42),x=P[k],y=P[k+1],z=P[k+2],dr=.984;P[k]=x+(x-O[k])*dr+(bk.x*air*.12+bk.z*fl)*H*H;P[k+1]=y+(y-O[k+1])*dr+(-9.8+air*.16+fl*1.5)*H*H;P[k+2]=z+(z-O[k+2])*dr+(bk.z*air*.12-bk.x*fl)*H*H;O[k]=x;O[k+1]=y;O[k+2]=z}
      for(let it=0;it<5;it++){for(const [p,r,d,w] of S){const dx=P[r]-P[p],dy=P[r+1]-P[p+1],dz=P[r+2]-P[p+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-4,D=d*sc,e=(l-D)/l*w*(l>D?1:.4),pt=p<(NX+1)*3,rt=r<(NX+1)*3,f=pt?rt?0:1:rt?0:.5,g=pt?0:rt?1:.5;if(pt&&rt)continue;P[r]-=dx*e*f;P[r+1]-=dy*e*f;P[r+2]-=dz*e*f;P[p]+=dx*e*g;P[p+1]+=dy*e*g;P[p+2]+=dz*e*g}
        if(it<3&&it%2)continue;for(let k=(NX+1)*3;k<N*3;k+=3){cap(P,k,pel,chest,.215*sc);cap(P,k,chest,nk,.165*sc);for(const [t,c,f] of legs){cap(P,k,t,c,.145*sc);cap(P,k,c,f,.11*sc)}for(const [t,c] of arms)cap(P,k,t,c,.07*sc);
          q.set(P[k],P[k+1],P[k+2]).applyMatrix4(Ji).multiplyScalar(1/u);const zz=q.z;if(zz>-1.25&&zz<.8){const ru=horse?1+.07*clamp((-zz-.35)*2):1,end=zz<-.72?Math.sqrt(Math.max(.02,1-((-.72-zz)/.5)**2)):1,ax=RX*ru*end,ay=RY*ru*end,ex=q.x/ax,ey=(q.y-CY)/ay,d=Math.hypot(ex,ey);let hit=0;if(d<1){const f=1/Math.max(d,.05);q.x*=f;q.y=CY+(q.y-CY)*f;if(d<.05)q.y=CY+ay;hit=1}
            // the seat and its high back
            const sx=q.x/.26,sy=(q.y-(horse?1.6:CY+RY*.8))/.29,sz=(zz+.16)/.31,sd=Math.sqrt(sx*sx+sy*sy+sz*sz);if(sd<1&&horse){const f=1/Math.max(sd,.1);q.x*=f;q.y=1.6+(q.y-1.6)*f;q.z=-.16+(zz+.16)*f;hit=1}
            if(hit){q.multiplyScalar(u).applyMatrix4(J);P[k]=q.x;P[k+1]=q.y;P[k+2]=q.z;/* cloth grips hide */const G=.35;O[k]+=(P[k]-O[k])*G*.2;O[k+2]+=(P[k+2]-O[k+2])*G*.2}}}}}
    this.pa.needsUpdate=true;this.g.computeVertexNormals();this.g.attributes.normal.needsUpdate=true}
}
export function rideCape(a,m,yaw,v=m.speed||0){if(!a.capeI||!a.bones.cape1)return;let k=a.cloak;if(!k)k=a.cloak=new Cloak(a);const R=m.root.parent;if(!R)return;if(k.m.parent!=R){R.add(k.m);k.last=null}k.m.visible=a.root.visible;k.at=a.time;const dt=clamp(a.time-(k.pt??a.time-H),0,.05);k.pt=a.time;for(const n of ['cape1','cape2','cape3'])a.bones[n].scale.setScalar(.001);if(dt>0||!k.last)k.step(m,dt,yaw,v)}
// back on foot: the ordinary cape again
export function offCape(a){const k=a.cloak;if(!k||!k.m.parent)return;k.m.removeFromParent();k.last=null;for(const n of ['cape1','cape2','cape3'])a.bones[n].scale.setScalar(1)}
