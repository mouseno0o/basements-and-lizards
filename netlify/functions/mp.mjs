// Room codes for playing with friends. It only introduces browsers to each other: the game itself never passes through here.
// Kept in Netlify Blobs: room/CODE, j/CODE/guest (their offer), a/CODE/guest (the host's answer). All of it expires.
import {getStore} from '@netlify/blobs';
export const config={path:'/api/mp',rateLimit:{windowLimit:150,windowSize:60,aggregateBy:['ip','domain']}};
const AZ='ABCDEFGHJKMNPQRSTUVWXYZ23456789',IDLE=6*60e3,LIFE=8*3600e3,JOIN=3*60e3,MAX=4;
const rnd=(n,az=AZ)=>{const u=new Uint32Array(n);crypto.getRandomValues(u);return [...u].map(v=>az[v%az.length]).join('')};
const out=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
const bad=(e,s=400)=>out({error:e},s);
const code=c=>typeof c=='string'&&/^[A-Z2-9]{5}$/.test(c)?c:null,id=s=>typeof s=='string'&&/^[A-Z2-9]{10}$/.test(s)?s:null,sdp=s=>typeof s=='string'&&s.length>40&&s.length<12000&&s.startsWith('v=0')?s:null;
const wipe=async(S,c)=>{for(const p of [`j/${c}/`,`a/${c}/`])for(const b of (await S.list({prefix:p})).blobs)await S.delete(b.key);await S.delete('room/'+c)};
// a few old rooms are swept out each time somebody opens a new one
const sweep=async S=>{const L=(await S.list({prefix:'room/'})).blobs.slice(0,60),now=Date.now();let n=0;for(const b of L){if(n>7)break;const r=await S.get(b.key,{type:'json'});if(!r||now-r.at>IDLE||now-r.made>LIFE){n++;await wipe(S,b.key.slice(5))}}};
export default async req=>{
  if(req.method=='GET')return out({ok:1});if(req.method!='POST')return bad('method',405);
  const from=req.headers.get('origin');if(from){let h=null;try{h=new URL(from).host}catch(e){}if(h!=new URL(req.url).host)return bad('origin',403)}
  const t=await req.text();if(t.length>16000)return bad('big',413);let q;try{q=JSON.parse(t)}catch(e){return bad('json')}if(!q||typeof q!='object')return bad('json');
  if(q.op=='ping')return out({ok:1});
  const S=getStore({name:'rooms',consistency:'strong'}),now=Date.now();
  if(q.op=='host'){await sweep(S).catch(()=>{});for(let i=0;i<6;i++){const c=rnd(5),key=rnd(24);const r=await S.setJSON('room/'+c,{key,made:now,at:now,n:1,v:q.v|0},{onlyIfNew:true});if(r?.modified!==false)return out({code:c,key})}return bad('busy',503)}
  const c=code(q.code);if(!c)return bad('code');const R=await S.get('room/'+c,{type:'json'});
  if(!R||now-R.at>IDLE||now-R.made>LIFE)return bad('gone',404);
  if(q.op=='join'){const o=sdp(q.sdp);if(!o)return bad('sdp');if((q.v|0)!=R.v)return bad('version',409);if(R.n>=MAX)return bad('full',409);const L=(await S.list({prefix:`j/${c}/`})).blobs;if(L.length>12)return bad('busy',429);const gid=rnd(10),key=rnd(24);await S.setJSON(`j/${c}/${gid}`,{sdp:o,key,at:now});return out({gid,key})}
  if(q.op=='wait'){const g=id(q.gid);if(!g)return bad('gid');const j=await S.get(`j/${c}/${g}`,{type:'json'});if(!j||j.key!==q.key)return bad('gid',403);const a=await S.get(`a/${c}/${g}`,{type:'json'});if(!a)return out({});await S.delete(`a/${c}/${g}`);await S.delete(`j/${c}/${g}`);return out(a)}
  // the rest is for the host alone
  if(typeof q.key!='string'||q.key!==R.key)return bad('key',403);
  if(q.op=='poll'){const n=Math.min(MAX,Math.max(1,q.n|0));if(now-R.at>40e3||n!=R.n)await S.setJSON('room/'+c,{...R,at:now,n});const joins=[];for(const b of (await S.list({prefix:`j/${c}/`})).blobs.slice(0,8)){const j=await S.get(b.key,{type:'json'});if(!j)continue;if(now-j.at>JOIN){await S.delete(b.key);continue}joins.push({gid:b.key.split('/')[2],sdp:j.sdp})}return out({joins})}
  if(q.op=='answer'){const g=id(q.gid);if(!g)return bad('gid');const a=q.full?null:sdp(q.sdp);if(!a&&!q.full)return bad('sdp');if(!await S.get(`j/${c}/${g}`,{type:'json'}))return bad('gid',404);await S.setJSON(`a/${c}/${g}`,a?{sdp:a}:{full:1});return out({ok:1})}
  if(q.op=='close'){await wipe(S,c);return out({ok:1})}
  return bad('op')};
