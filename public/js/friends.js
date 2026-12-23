// The Friends page, the party list on screen, and the chat line.
import {esc,on,emit,$,el,dist2} from './util.js';
import {G,SET,saveSet,hasSave} from './core.js';
import {CLASSES} from './data.js';
import {PLACES as P} from './places.js';
import {svg} from './icons.js';
import {Audio} from './audio.js';
import {Net,host,join,leave,rooms,invite,reply,enter,canRTC,MAX} from './net.js';
import {N,COL,GEST,cleanName,myName,speak,zoneName} from './mates.js';
const Q=new URLSearchParams(location.search);const asCode=s=>String(s||'').toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,5);
// this copy lives in a page that may not talk to anybody
const boxed=location.origin=='null'||/(^|\.)claude(usercontent)?\.(ai|com)$/.test(location.hostname)||Q.has('boxed');
const F={code:asCode(Q.get('join')),err:'',busy:'',svc:null,inv:'',rep:'',mode:''};
if(F.code)N.want=1;
const ERR={offline:'Could not reach the room service. Check your connection and try again.',nofn:'This copy of the game has no room service, so use invite codes below.',gone:'No open room has that code. Check it with your friend; rooms close when the host leaves.',full:'That party is full. Four is the limit.',blocked:'Your browsers could not reach each other. Some school, work and mobile networks block this, so try another network.',noanswer:'The host did not answer. Is their game open and on screen?',version:'You two have different versions of the game. Reload both pages.',busy:'Too many tries at once. Wait a minute.',notcode:'That is not an invite code. Copy all of it, from the first letter to the last.',wantinvite:'That is a reply code. An invite is needed here.',wantreply:'That is an invite code. Their reply is needed here.',bad:'That did not work. Try again.'};
const btn=(k,t,c='',x='')=>`<button type="button" class="btn ${c}" data-do="${k}" ${x}>${t}</button>`;
const redraw=()=>import('./menus.js').then(m=>m.Menu.redraw('friends'));
const fail=e=>{F.busy='';F.err=e.k=='stop'?'':ERR[e.k]||ERR.bad;redraw()};
const nameBox=()=>`<label class="fl" for="fname"><span>Your name</span><input id="fname" type="text" maxlength="16" autocomplete="off" spellcheck="false" value="${esc(SET.name||'')}" placeholder="${esc(myName())}"></label>`;
const how=`<ul class="how"><li>You share the world: the same foes, fights, dungeons and time of day. Tougher bosses, too.</li><li>Your story, loot and level stay your own, and everybody earns from a kill.</li><li>If a friend falls, stand by them and help them up.</li></ul>`;
export function friendsView(solo){
  if(boxed)return `<div class="fr"><p class="lead">Playing together needs the copy of the game on your own site, because this page is not allowed to connect to other players.</p><p>Put the game’s site folder on Netlify, open it there, and this page will have a room code to share.</p>${how}</div>`;
  if(!canRTC())return `<div class="fr"><p class="lead">This browser cannot connect to other players. Try a recent Chrome, Edge, Firefox or Safari.</p></div>`;
  if(solo||!G.s||G.mode=='title'){const c=F.code?`<p class="inv">You are invited to room <b>${F.code}</b></p>`:'';return `<div class="fr">${c}<p class="lead">Up to four of you can walk the same world, each with your own hero.</p>${how}${hasSave()?btn('fgo',F.code?'Continue and join':'Continue your story','pri'):`<p>Start a story first. Friends opens once you have landed at the foot of the mountain.</p>${btn('new','New story','pri')}`}</div>`}
  if(G.s.main<2)return `<div class="fr"><p class="lead">Finish the fall first. Friends opens once you reach the ground and find your feet.</p>${how}</div>`;
  if(F.svc==null)rooms().then(v=>{F.svc=v;redraw()});
  const er=F.err?`<p class="err" role="alert">${esc(F.err)}</p>`:'';
  if(Net.role)return `<div class="fr on">${er}${Net.role=='host'?hostBox():Net.code?`<p>You are in room <b class="rcd">${Net.code}</b></p>`:''}${roster()}<div class="row">${btn('fend',Net.role=='host'?'Close the party':'Leave the party','ghost')}</div>${talkBox()}</div>`;
  if(F.busy)return `<div class="fr">${er}<p class="lead busy">${esc(F.busy)}</p>${F.rep?codeOut('frep','Send this reply back to the host',F.rep):''}${btn('fstop','Cancel','ghost')}</div>`;
  const byHand=`<details class="hand" ${F.svc===false||F.mode=='hand'?'open':''}><summary>${F.svc===false?'Invite codes':'Use invite codes instead'}</summary><p>The host makes an invite and sends it to a friend. The friend pastes it here and sends the reply back.</p><div class="row">${btn('finv','Make an invite')}</div><label for="fpaste">Got an invite? Paste it here</label><textarea id="fpaste" rows="3" spellcheck="false" autocomplete="off"></textarea><div class="row">${btn('fenter','Answer it')}</div></details>`;
  const room=F.svc===false?'<p class="note">Room codes are not set up on this site, so use invite codes.</p>':`<div class="duo"><section><h3>Host</h3><p>Open a room and share its code. Keep your game open while friends play.</p>${btn('fhost','Open a room','pri')}</section><section><h3>Join</h3><label for="fcode">Room code</label><input id="fcode" class="rcd" type="text" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="K7PQ2" value="${F.code}">${btn('fjoin','Join','pri')}</section></div>`;
  return `<div class="fr">${er}${nameBox()}${room}${byHand}${how}</div>`}
const codeOut=(id,t,v)=>`<label for="${id}">${t}</label><textarea id="${id}" rows="4" readonly spellcheck="false">${esc(v)}</textarea><div class="row">${btn('fcopy:'+id,'Copy')}</div>`;
const hostBox=()=>{const full=Net.link.size>=MAX-1;if(Net.code)return `<div class="room"><span>Room code</span><b class="rcd">${Net.code}</b><div class="row">${btn('flink','Copy link','pri')}${btn('fcc','Copy code')}</div><p>${full?'The party is full.':'Friends open the link, or type the code on their Friends page.'}</p></div>`;return full?'':`<div class="hand">${F.inv?codeOut('finvt','1. Send this invite to one friend',F.inv)+`<label for="freply">2. Paste the reply they send back</label><textarea id="freply" rows="3" spellcheck="false" autocomplete="off"></textarea><div class="row">${btn('flet','Let them in','pri')}</div>`:`<div class="row">${btn('finv',Net.link.size?'Invite another friend':'Make an invite','pri')}</div>`}</div>`};
const place=m=>!m.zoneId?'Arriving':m.zoneId==G.zone.id?(m.state=='dead'?'Down, '+Math.round(dist2(m.pos.x,m.pos.z,G.hero.pos.x,G.hero.pos.z))+' m away':Math.round(dist2(m.pos.x,m.pos.z,G.hero.pos.x,G.hero.pos.z))+' m away'):m.zoneId=='world'?'Out in the world':'In '+zoneName(m.zoneId).replace(/^The /,'the ');
const roster=()=>`<h3>Party</h3><ul class="ros"><li style="--c:${COL[Net.slot]}"><i>${esc(myName()[0])}</i><span><b>${esc(myName())}</b><small>You, level ${G.s.lvl} ${CLASSES[G.s.cls].n}</small></span></li>${N.list.map(m=>`<li style="--c:${m.c}"><i>${esc(m.name[0])}</i><span><b>${esc(m.name)}</b><small>Level ${m.L.lvl} ${CLASSES[m.L.cls].n}. ${esc(place(m))}</small></span>${btn('fto:'+m.slot,'Go to them','','')}</li>`).join('')}${N.n?'':'<li class="wait"><span>Nobody else yet</span></li>'}</ul>`;
const talkBox=()=>N.n?`<h3>Talk</h3><div class="log" id="flog">${N.talk.slice(-12).map(([n,x,c])=>`<p><b style="color:${c}">${esc(n)}</b> ${esc(x)}</p>`).join('')||'<p class="note">Say something.</p>'}</div><form class="row say" id="fsay"><input type="text" maxlength="160" aria-label="Message" autocomplete="off" placeholder="Message"><button class="btn" type="submit">Send</button></form><div class="row ges">${GEST.map((g,i)=>btn('fges:'+i,g[0],'ghost')).join('')}</div>`:'';
export function friendsAfter(pn=document){const g=i=>pn.querySelector?.('#'+i)||document.getElementById(i);const n=g('fname');if(n)n.oninput=()=>{SET.name=cleanName(n.value);saveSet()};const c=g('fcode');if(c){c.oninput=()=>{F.code=c.value=asCode(c.value)};c.onkeydown=e=>{if(e.key=='Enter')FDO.fjoin()}}const f=g('fsay');if(f)f.onsubmit=e=>{e.preventDefault();const i=f.querySelector('input');speak(i.value);i.value=''};const l=g('flog');if(l)l.scrollTop=1e6}
const val=id=>document.getElementById(id)?.value||'';
const copy=(t,id)=>{const say=x=>emit('toast',x);const sel=()=>{const e=id&&document.getElementById(id);e?.select?.();say('Select it and copy it')};try{navigator.clipboard.writeText(t).then(()=>say('Copied'),sel)}catch(e){sel()}};
const busy=t=>{F.err='';F.rep='';F.busy=t;redraw()};
export const FDO={
  fgo(){N.want=1;G.continueGame()},
  fhost(){busy('Opening a room…');host().then(()=>{F.busy='';redraw()},fail)},
  fjoin(){if(F.code.length!=5){F.err='A room code has five letters and numbers.';redraw();return}busy('Knocking on room '+F.code+'…');join(F.code).then(()=>{F.busy='';redraw()},fail)},
  fstop(){F.busy=F.rep='';leave();redraw()},fend(){F.inv='';leave();redraw()},
  finv(){F.err='';F.mode='hand';invite().then(t=>{F.inv=t;redraw()},fail)},
  flet(){const t=val('freply');F.err='';emit('toast','Letting them in…');reply(t).then(()=>{F.inv='';redraw()},e=>{if(!/want|notcode/.test(e.k))F.inv='';fail(e)})},
  fenter(){const t=val('fpaste');F.mode='hand';busy('Reading the invite…');enter(t,r=>{F.rep=r;F.busy='Waiting for the host to let you in…';redraw()}).then(()=>{F.busy=F.rep='';redraw()},fail)},
  fcopy(id){copy(val(id),id)},fcc(){copy(Net.code)},flink(){copy(location.origin+location.pathname+'?join='+Net.code)},
  // to the friend's side, or to the door of wherever they are
  fto(i){const m=N.L.get(+i),h=G.hero;if(!m?.map)return;if(G.combat>0||G.boss){emit('toast','Not in the middle of a fight');return}if(h.dead)return;if(m.zoneId==G.zone.id&&m.here){emit('closemenu');const a=m.yaw+2.6;h.mounted&&h.dismount();h.place(m.pos.x+Math.sin(a)*1.8,m.pos.z+Math.cos(a)*1.8,m.yaw,m.pos.y);G.zone.resolve(h.pos,h.r,h.h);G.camSnap=1;for(const a of G.allies)a.warp();return}if(!/^(world)$/.test(m.zoneId)&&!P[m.zoneId]?.door&&!/^\w+$/.test(m.zoneId))return;if(/^(shadow|heaven)$/.test(m.zoneId)||/^void|^v_/.test(m.zoneId)){emit('toast','You will have to find your own way there');return}emit('closemenu');const [x,z]=m.map;if(G.zone.id!='world')G.go('world',[x+2,z+2,0]);else G.travel({x,z})},
  fges(i){emit('closemenu');emit('dogest',+i)}};
// ---- on screen -------------------------------------------------------------------------------------------------------
let box=null,log=null,tm=0,kk='';
N.hud=dt=>{if((tm-=dt)>0)return;tm=.2;if(N.want&&G.mode=='play'&&G.s?.main>=2&&!G.moving&&!G.talking&&!G.combat){N.want=0;import('./menus.js').then(m=>m.Menu.open('friends'))}
  if(!box){const p=$('#pals');if(!p)return;box=el('div');box.id='mates';p.after(box);log=el('div');log.id='talk';log.setAttribute('aria-live','polite');$('#hud').append(log)}
  const pl=$('#pals');box.style.top=pl.offsetTop+pl.offsetHeight+(pl.children.length?10:0)+'px';const c=document.querySelector('[data-m="chat"]');if(c)c.hidden=!N.n;const k=N.list.map(m=>m.slot+m.name+m.L.lvl+m.state.length*(m.state=='dead')).join();if(k!=kk){kk=k;box.innerHTML='';for(const m of N.list){const e=el('div',m.state=='dead'?'dn':'',`<i style="background:${m.c}">${esc(m.name[0])}</i><span><b>${esc(m.name)}</b><i class="bar"><i></i></i></span>`);e.m=m;box.append(e)}}for(const e of box.children){e.querySelector('.bar i').style.transform=`scaleX(${e.m.hf})`;e.classList.toggle('far',!e.m.here)}
  for(const e of [...log.children])if(e.t<N.now)e.remove()};
on('chat',(n,x,c)=>{if(log){const e=el('p','',`<b style="color:${c}">${esc(n)}</b> ${esc(x)}`);e.t=N.now+11;log.append(e);while(log.children.length>5)log.firstChild.remove();Audio.sfx('ui',null,.4)}const l=document.getElementById('flog');if(l){l.querySelector('.note')?.remove();l.insertAdjacentHTML('beforeend',`<p><b style="color:${c}">${esc(n)}</b> ${esc(x)}</p>`);l.scrollTop=1e6}});
on('party',redraw);on('netstate',(st,x)=>{if(x=='closed')F.err='The room code ran out. Friends already here can stay; close the party and open a new room for others.';redraw()});
on('netend',(w,had)=>{F.busy=F.inv=F.rep='';const t={hostleft:'The host closed the party.',lost:'The connection to the host was lost.'}[w];if(t){F.err=t;emit('toast',t)}redraw()});
// the chat line
export function openChat(){if(!N.n||G.mode!='play'||document.getElementById('chat'))return;G.typing=1;G.freePointer();const f=el('form');f.id='chat';f.innerHTML=`<input type="text" maxlength="160" aria-label="Message to your party" autocomplete="off" enterkeyhint="send" placeholder="Say something"><button type="submit" aria-label="Send">${svg('talk')}</button>`;$('#ui').append(f);const i=f.firstChild;let shut=0;const close=()=>{if(shut)return;shut=1;f.remove();G.typing=0;if(!G.touch&&G.mode=='play')G.grabPointer()};f.onsubmit=e=>{e.preventDefault();speak(i.value);close()};i.onkeydown=e=>{e.stopPropagation();if(e.key=='Escape'){e.preventDefault();close()}};i.onblur=()=>setTimeout(close,150);i.focus()}
