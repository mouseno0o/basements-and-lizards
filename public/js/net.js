// Two to four browsers talking straight to each other. One of them hosts and passes messages along.
// Finding each other goes through a tiny Netlify function (netlify/functions/mp.mjs), or by hand with pasted codes.
const ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},{urls:'stun:stun.cloudflare.com:3478'}];
export const MAX=4,VER=1;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
export class NetErr extends Error{constructor(k,m){super(m||k);this.k=k}}
export const Net={role:null,slot:0,code:null,link:new Map(),st:'off',on:{msg(){},join(){},left(){},end(){},state(){}},_run:0};
const url=()=>Net.url||new URL('/api/mp',location.href).href;
const set=(st,x)=>{Net.st=st;Net.on.state(st,x)};
async function call(op,d={}){let r;const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{r=await fetch(url(),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op,...d}),signal:c.signal})}catch(e){throw new NetErr('offline')}finally{clearTimeout(t)}
  if(!/json/.test(r.headers.get('content-type')||''))throw new NetErr(r.status==429?'busy':'nofn');const j=await r.json().catch(()=>null);if(!j)throw new NetErr('nofn');if(!r.ok)throw new NetErr(j.error||'bad');return j}
// is the room service there at all?
let there=null;export async function rooms(){if(there!=null)return there;try{await call('ping');there=true}catch(e){there=e.k=='busy'}return there}
export const canRTC=()=>typeof RTCPeerConnection=='function';
// ---- one line to one other browser
function line(offerer){const pc=new RTCPeerConnection({iceServers:Net.ice||ICE});const L={pc,r:null,u:null,ok:false,last:performance.now(),slot:-1,q:[]};const up=()=>{if(L.r?.readyState=='open'&&L.u?.readyState=='open'&&!L.ok){L.ok=true;L.last=performance.now();L.open?.(true)}};const ch=c=>{c.onopen=up;c.onmessage=e=>{L.last=performance.now();if(typeof e.data!='string'||e.data.length>6e4)return;let m;try{m=JSON.parse(e.data)}catch(x){return}if(Array.isArray(m)&&m.length)got(L,m,c==L.r)};c.onclose=()=>gone(L);if(c.label=='r')L.r=c;else L.u=c;up()};
  if(offerer){ch(pc.createDataChannel('r',{ordered:true}));ch(pc.createDataChannel('u',{ordered:false,maxRetransmits:0}))}else pc.ondatachannel=e=>ch(e.channel);
  pc.onconnectionstatechange=()=>{if(pc.connectionState=='failed'){L.open?.(false);gone(L)}};return L}
// every address is gathered before the description is handed over, so one message each way is enough
const gather=pc=>new Promise(r=>{if(pc.iceGatheringState=='complete')return r();const t=setTimeout(r,3500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState=='complete'){clearTimeout(t);r()}})});
const opened=(L,ms=20000)=>new Promise(r=>{if(L.ok)return r(true);const t=setTimeout(()=>r(false),ms);L.open=v=>{clearTimeout(t);r(v)}});
const shut=L=>{L.dead=1;try{L.r?.close();L.u?.close();L.pc.close()}catch(e){}};
async function offer(L){await L.pc.setLocalDescription(await L.pc.createOffer());await gather(L.pc);return L.pc.localDescription.sdp}
async function answer(L,sdp){await L.pc.setRemoteDescription({type:'offer',sdp});await L.pc.setLocalDescription(await L.pc.createAnswer());await gather(L.pc);return L.pc.localDescription.sdp}
// ---- messages: [from slot, kind, ...]. The host stamps the sender and passes it on, so nobody can speak for somebody else
function got(L,m,rel){if(L.dead||m[1]=='.')return;if(Net.role=='host'){if(L.slot<0)return;m[0]=L.slot;if(m[1]=='!')return;const to=m[1]=='@'?m[2]:null;if(to!=null){const inner=m[3];if(!Array.isArray(inner))return;if(to==0)Net.on.msg([L.slot,...inner],rel);else{const T=Net.link.get(to);T&&push(T,[L.slot,...inner],rel)}return}for(const T of Net.link.values())if(T!=L&&T.ok)push(T,m,rel);Net.on.msg(m,rel);return}
  if(m[1]=='!'){if(m[0]!==0)return;if(m[2]=='you'){Net.slot=m[3]|0;L.you?.()}else if(m[2]=='left')Net.on.left(m[3]|0);else if(m[2]=='bye')end('hostleft');else if(m[2]=='full'){L.full=1;L.you?.()}return}Net.on.msg(m,rel)}
function push(L,m,rel){const c=rel?L.r:L.u;if(!c||c.readyState!='open'||!rel&&c.bufferedAmount>1.2e5)return;try{c.send(JSON.stringify(m))}catch(e){}}
// tell everybody, or with to: one player
Net.send=(m,rel=true,to=null)=>{if(!Net.role)return;if(Net.role=='host'){if(to!=null){const T=Net.link.get(to);T&&push(T,[0,...m],rel)}else for(const T of Net.link.values())if(T.ok)push(T,[0,...m],rel)}else{const H=Net.link.get(0);if(H)push(H,to!=null?[Net.slot,'@',to,m]:[Net.slot,...m],rel)}};
function gone(L){if(L.dead)return;shut(L);if(Net.role=='host'){if(L.slot>0&&Net.link.get(L.slot)==L){Net.link.delete(L.slot);for(const T of Net.link.values())push(T,[0,'!','left',L.slot],true);Net.on.left(L.slot)}}else if(Net.role=='guest'&&Net.link.get(0)==L)end('lost')}
function seat(L){for(let i=1;i<MAX;i++)if(!Net.link.has(i)){L.slot=i;Net.link.set(i,L);push(L,[0,'!','you',i],true);Net.on.join(i);return i}push(L,[0,'!','full'],true);setTimeout(()=>shut(L),600);return 0}
// ---- hosting with a room code
let key=null;
export async function host(){const run=++Net._run;set('busy');const j=await call('host',{v:VER}).catch(e=>{if(Net._run==run)set('off');throw e});if(Net._run!=run)return;Net.role='host';Net.slot=0;Net.code=j.code;key=j.key;set('host');poll(run);return j.code}
async function poll(run){const seen=new Set();let n=0,bad=0;while(Net._run==run&&Net.role=='host'&&Net.code){try{const j=await call('poll',{code:Net.code,key,n:Net.link.size+1});bad=0;for(const g of j.joins||[]){if(seen.has(g.gid))continue;seen.add(g.gid);n=0;letIn(g,run)}}catch(e){if(e.k=='gone'){Net.code=null;Net.on.state('host','closed');break}if(++bad>8){Net.on.state('host','unreach');bad=0}}
    // quick while people are arriving, slower once the party has settled
    n++;await wait(document.hidden?9000:n<90?2000:Net.link.size?6000:4000)}}
async function letIn(g,run){const L=line(false);try{if(Net.link.size>=MAX-1){await call('answer',{code:Net.code,key,gid:g.gid,full:1});shut(L);return}const a=await answer(L,g.sdp);await call('answer',{code:Net.code,key,gid:g.gid,sdp:a});if(await opened(L)&&Net._run==run)seat(L);else shut(L)}catch(e){shut(L)}}
export async function join(code){const run=++Net._run;set('busy');const L=line(true);try{const sdp=await offer(L);const j=await call('join',{code,sdp,v:VER});let a=null;for(let i=0;i<22&&!a&&Net._run==run;i++){await wait(i<10?1000:2000);const w=await call('wait',{code,gid:j.gid,key:j.key});if(w.full)throw new NetErr('full');a=w.sdp}if(Net._run!=run)throw new NetErr('stop');if(!a)throw new NetErr('noanswer');await L.pc.setRemoteDescription({type:'answer',sdp:a});await guest(L,run);Net.code=code}catch(e){shut(L);if(Net._run==run){Net.role=null;Net.link.clear();set('off')}throw e instanceof NetErr?e:new NetErr('bad')}}
async function guest(L,run,ms){Net.role='guest';Net.link.clear();Net.link.set(0,L);const y=new Promise(r=>L.you=r);if(!await opened(L,ms))throw new NetErr('blocked');await Promise.race([y,wait(9000)]);if(L.full)throw new NetErr('full');if(Net._run!=run)throw new NetErr('stop');if(!Net.slot)throw new NetErr('blocked');L.slot=0;set('guest')}
// ---- without the room service: a code there, a code back
const b64=u=>{let s='';for(const c of u)s+=String.fromCharCode(c);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const pump=async(u,S)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
export const pack=async(t,sdp)=>'BL'+t+b64(await pump(new TextEncoder().encode(sdp),new CompressionStream('deflate-raw')));
export const unpack=async(t,s)=>{s=String(s).replace(/\s/g,'');const m=/BL([OA])([\w-]{60,6000})/.exec(s);if(!m)throw new NetErr('notcode');if(m[1]!=t)throw new NetErr(t=='O'?'wantinvite':'wantreply');try{return new TextDecoder().decode(await pump(un64(m[2]),new DecompressionStream('deflate-raw')))}catch(e){throw new NetErr('notcode')}};
let inv=null;
export async function invite(){if(Net.role=='guest')throw new NetErr('bad');if(!Net.role){++Net._run;Net.role='host';Net.slot=0;Net.code=null;set('host')}if(Net.link.size>=MAX-1)throw new NetErr('full');if(inv&&!inv.used)shut(inv);inv=line(true);inv.txt=await pack('O',await offer(inv));return inv.txt}
export async function reply(s){if(!inv||inv.used)throw new NetErr('wantinvite');const L=inv,sdp=await unpack('A',s);try{await L.pc.setRemoteDescription({type:'answer',sdp})}catch(e){throw new NetErr('notcode')}L.used=1;if(await opened(L,25000)){inv=null;seat(L)}else{inv=null;shut(L);throw new NetErr('blocked')}}
export async function enter(s,show){const sdp=await unpack('O',s);const run=++Net._run;set('busy');const L=line(false);try{const a=await pack('A',await answer(L,sdp));show(a);await guest(L,run,6e5)}catch(e){shut(L);if(Net._run==run){Net.role=null;Net.link.clear();set('off')}throw e instanceof NetErr?e:new NetErr('notcode')}}
// ---- leaving
function end(why){const r=Net.role;++Net._run;for(const L of Net.link.values())shut(L);Net.link.clear();Net.role=null;Net.slot=0;Net.code=null;key=null;if(inv){shut(inv);inv=null}set('off');if(r)Net.on.end(why)}
export function leave(){if(Net.role=='host'){for(const L of Net.link.values())push(L,[0,'!','bye'],true);if(Net.code)call('close',{code:Net.code,key}).catch(()=>{})}const links=[...Net.link.values()],r=Net.role;setTimeout(()=>links.forEach(shut),150);Net.link=new Map();Net.role=null;++Net._run;Net.slot=0;Net.code=null;key=null;if(inv){shut(inv);inv=null}set('off');if(r)Net.on.end('left')}
addEventListener('pagehide',()=>{if(Net.role=='host'){for(const L of Net.link.values())push(L,[0,'!','bye'],true);if(Net.code)try{navigator.sendBeacon(url(),new Blob([JSON.stringify({op:'close',code:Net.code,key})],{type:'application/json'}))}catch(e){}}});
// somebody whose browser went away without saying so
setInterval(()=>{if(!Net.role)return;const t=performance.now();for(const L of Net.link.values()){if(L.ok){push(L,[Net.slot,'.'],true);if(t-L.last>16000)gone(L)}}},2000);
