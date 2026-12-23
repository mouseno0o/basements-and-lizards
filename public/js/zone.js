// A playable space: ground, colliders, things you can use, spawn points, light sources.
import {THREE,V3,clamp,smooth} from './util.js';
const HC=8;
export class Zone{
  constructor(id,name){this.id=id;this.name=name;this.root=new THREE.Group();this.hash=new Map();this.plats=[];this.phash=new Map();this.items=[];this.spawns=[];this.lights=[];this.anim=[];this.terrain=null;this.bossRoom=null;this.markers=[]}
  _put(map,o,x0,z0,x1,z1){for(let i=Math.floor(x0/HC);i<=Math.floor(x1/HC);i++)for(let j=Math.floor(z0/HC);j<=Math.floor(z1/HC);j++){const k=i*73856093^j*19349663;let a=map.get(k);if(!a)map.set(k,a=[]);a.push(o)}}
  circle(x,z,r,y0=-99,y1=999,o={}){const c={t:0,x,z,r,y0,y1,...o};this._put(this.hash,c,x-r-1,z-r-1,x+r+1,z+r+1);return c}
  box(x,z,hx,hz,ry=0,y0=-99,y1=999,o={}){const c={t:1,x,z,hx,hz,c:Math.cos(ry),s:Math.sin(ry),y0,y1,...o},R=Math.hypot(hx,hz)+1;this._put(this.hash,c,x-R,z-R,x+R,z+R);return c}
  // walkable platform; y at centre, slope: rise from -hz to +hz along local z
  plat(x,z,hx,hz,ry,y,rise=0,arc=0){const c={x,z,hx,hz,c:Math.cos(ry),s:Math.sin(ry),y,rise,arc},R=Math.hypot(hx,hz);this._put(this.phash,c,x-R,z-R,x+R,z+R);return c}
  near(x,z){return this.hash.get(Math.floor(x/HC)*73856093^Math.floor(z/HC)*19349663)||[]}
  ground(x,z,y=1e9){let h=this.terrain?this.terrain.height(x,z):0;const l=this.phash.get(Math.floor(x/HC)*73856093^Math.floor(z/HC)*19349663);if(l)for(const p of l){const dx=x-p.x,dz=z-p.z,lx=dx*p.c-dz*p.s,lz=dx*p.s+dz*p.c;if(Math.abs(lx)<=p.hx&&Math.abs(lz)<=p.hz){const t=lz/p.hz,py=p.y+t*p.rise*.5+(p.arc?Math.cos(t*Math.PI/2)*p.arc:0);if(py>h&&py<y+.9)h=py}}return h}
  // push a circle out of everything solid; returns true if it touched something
  resolve(p,r,h=1.7){let hit=false;for(let it=0;it<2;it++)for(const c of this.near(p.x,p.z)){if(c.off||p.y>c.y1-.25||p.y+h<c.y0)continue;const dx=p.x-c.x,dz=p.z-c.z;if(c.t==0){const d=Math.hypot(dx,dz),m=c.r+r;if(d<m&&d>1e-4){p.x=c.x+dx/d*m;p.z=c.z+dz/d*m;hit=true}}
      else{const lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c,qx=clamp(lx,-c.hx,c.hx),qz=clamp(lz,-c.hz,c.hz);let ex=lx-qx,ez=lz-qz,d=Math.hypot(ex,ez);if(d>=r)continue;let nx,nz;if(d>1e-4){nx=qx+ex/d*r;nz=qz+ez/d*r}else{const ax=c.hx-Math.abs(lx),az=c.hz-Math.abs(lz);if(ax<az){nx=Math.sign(lx||1)*(c.hx+r);nz=lz}else{nx=lx;nz=Math.sign(lz||1)*(c.hz+r)}}p.x=c.x+nx*c.c+nz*c.s;p.z=c.z-nx*c.s+nz*c.c;hit=true}}
    return hit}
  // the water's surface here: sea level, or a pond's or creek's own
  sea(x,z){return this.waters?.level(x,z)||0}
  // which way is up, and how steep, over a stride or so of open ground
  incline(x,z,e=1.2){const T=this.terrain,gx=(T.height(x+e,z)-T.height(x-e,z))/(2*e),gz=(T.height(x,z+e)-T.height(x,z-e))/(2*e),g=Math.hypot(gx,gz);return {g,x:g?gx/g:0,z:g?gz/g:0}}
  // hills have a limit: whatever part of the step from (ox,oz) goes up something too steep is taken back, and past that you slip. Returns how much was refused, 0 to 1
  climb(p,ox,oz,lim,dt,slip=1){const T=this.terrain;if(!T||!this.steep)return 0;const h=T.height(p.x,p.z);if(p.y>h+.8||h<this.sea(p.x,p.z)+.5||this.ground(p.x,p.z,p.y+.6)>h+.05)return 0;const s=this.incline(p.x,p.z);if(s.g<lim*.86)return 0;const dx=p.x-ox,dz=p.z-oz,up=dx*s.x+dz*s.z,k=smooth(lim*.86,lim,s.g);let b=0;if(up>0){p.x-=s.x*up*k;p.z-=s.z*up*k;b=k*up/Math.max(1e-5,Math.hypot(dx,dz))}if(slip&&s.g>lim+.45){const v=Math.min(6.5,(s.g-lim-.35)*5)*dt;p.x-=s.x*v;p.z-=s.z*v}return b}
  blocked(x,z,y,r=.1,camOnly){for(const c of this.near(x,z)){if(c.off||(camOnly&&c.nocam)||y>c.y1||y<c.y0)continue;const dx=x-c.x,dz=z-c.z;if(c.t==0){if(!camOnly&&Math.hypot(dx,dz)<c.r+r)return c}else{const lx=dx*c.c-dz*c.s,lz=dx*c.s+dz*c.c;if(Math.abs(lx)<c.hx+r&&Math.abs(lz)<c.hz+r)return c}}return null}
  // distance along a ray before hitting ground or walls (for the camera and arrows)
  ray(o,d,max,cam=true){const n=Math.ceil(max/.3);for(let i=1;i<=n;i++){const t=i/n*max,x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t;if(this.ceil&&y>this.ceil(x,z)-.25)return t-.3;if(y<this.ground(x,z,y+.2)+.22||this.blocked(x,z,y,cam?.22:.05,cam))return Math.max(.4,t-.3)}return max}
  enter(){}leave(){}update(){}
}
