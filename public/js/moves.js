// Combos and counters: strings of light and heavy blows that end in a named finisher, a counter after a parry,
// and the flow that builds while you keep hitting and nobody hits you.
import {THREE,V3,clamp,R,dist2,emit,$,el,esc} from './util.js';
import {G} from './core.js';
import {Audio} from './audio.js';
import {around} from './combat.js';
import {PATHC,pathOfUps} from './styles.js';
const A=['Sword_Regular_A',.02,.22,.5],B=['Sword_Regular_B',.02,.23,.55],K=['Sword_Attack',.1,.34,1.0],X=['Punch_Cross',0,.17,.5],H=['Melee_Hook',0,.23,.6],D=['Sword_Dash_RM',.04,.3,.85],I=['Sword_Idle',0,.3,.7];
// f: what the finisher does besides its damage. up: off their feet, wave: a ring that staggers, pull: draws them in, dash: carries you through
const F=(n,m,c,hit,end,reach,arc,k,x,f={})=>({n,m,c,hit,end,reach,arc,k,x,f});
export const STR={
 blade:{LH:F('Rising Fang','rise',A,.24,.66,.25,1.3,2.1,{again:0},{up:1}),LLH:F('Cyclone','whirl',B,.3,.8,.7,3.2,2.2,{whirl:2},{kb:9}),LLLH:F('Earthbreaker','crash',K,.42,1.02,.5,1.3,3.1,{slam:2},{wave:4.6}),HH:F('Twin Judgement','cruci',B,.28,.95,.4,1.5,1.55,{again:[.5],cross:1.4},{})},
 great:{LH:F('Millstone','gL',B,.36,.86,.6,3.2,2.2,{whirl:2},{kb:10}),LLH:F('Mountain Fall','gO',K,.46,1.1,.6,1.2,3.2,{slam:2.4},{wave:5.6}),HH:F('Second Thunder','leap',K,.5,1.15,.8,1.2,2.9,{slam:2},{wave:4.4})},
 pole:{LH:F('Long Thrust','pike',D,.3,.8,1.6,.6,2.3,{dash:1},{dash:1}),LLH:F('Windmill','gL',B,.34,.86,.8,3.2,2.3,{whirl:2},{kb:9}),LLLH:F('Skyfall','gO',K,.42,1.02,.7,1.2,3.0,{slam:1.8},{wave:4.6}),HH:F('Harvest','reap',K,.36,.92,.8,1.4,2.7,{slam:.8},{pull:1})},
 knife:{LH:F('Scissor','dX',A,.2,.52,.4,1.4,2.1,{ghost:1},{dash:1}),LLH:F('Viper Coil','dSpin',H,.25,.64,.5,3.2,2.3,{whirl:2,ghost:1},{}),LLLH:F('Nightfall','dLeap',K,.4,.95,.9,1.1,3.3,{leap:1,ghost:1},{dash:1}),HH:F('Red Rain','flurry',X,.22,.86,.5,.8,1.0,{again:[.36,.7],ghost:1},{})},
 rapier:{LH:F('Needle Rain','flurry',X,.2,.84,.6,.6,.95,{again:[.36,.7]},{}),LLH:F('Heart Line','thrust',D,.28,.78,1.6,.6,2.6,{dash:1,ghost:1},{dash:1}),LLLH:F('Last Word','thrust',D,.34,.9,1.8,.7,3.3,{dash:1,ghost:1},{dash:1,wave:2.6}),HH:F('Crossed Hearts','cruci',B,.26,.9,.4,1.4,1.5,{again:[.5],cross:1},{})},
 fist:{LH:F('Rising Dragon','upper',H,.22,.6,.3,1.2,2.2,{},{up:1}),LLH:F('Crescent Kick','kick',I,.3,.72,.9,3.2,2.3,{whirl:-1,kick:1},{kb:9}),LLLH:F('Thunder Palm','palm',X,.38,.95,1.3,1.2,3.2,{palm:1},{wave:3.6}),HH:F('Hundred Fists','flurry',X,.18,.86,.4,.9,1.0,{again:[.25,.5,.75]},{})}};
const KIND={sword:'blade',axe:'blade',mace:'blade',great:'great',greataxe:'great',hammer:'great',spear:'pole',bo:'pole',scythe:'pole',dagger:'knife',rapier:'rapier',fist:'fist'};
export const stringsOf=k=>STR[KIND[k]];
// the counter that follows a parry
const COUNTER={blade:F('Riposte','over',K,.19,.62,.7,1.1,2.5,{slam:.8}),great:F('Riposte','gO',K,.26,.8,.7,1.2,2.7,{slam:1.4}),pole:F('Riposte','pike',X,.17,.6,1.3,.7,2.5,{dash:1}),knife:F('Riposte','dX',A,.15,.5,.6,1.3,2.5,{ghost:1}),rapier:F('Riposte','thrust',X,.14,.5,1.2,.6,2.6,{dash:1,ghost:1}),fist:F('Riposte','palm',X,.17,.62,.8,1.1,2.5,{palm:1})};
const WORD=[[5,'Good'],[10,'Fierce'],[18,'Savage'],[28,'Unstoppable'],[45,'Legend of the North']];
const rank=n=>{let r=0;for(const [k] of WORD)if(n>=k)r++;return r};
let box;
const S={hits:0,t:0,seq:'',show:0,last:''};export const Flow=S;
export const flowMul=()=>1+Math.min(S.hits,30)*.01;
// which move the next press gives: a finisher when the string is one, otherwise nothing
export function nextMove(h,k,heavy){const L=STR[KIND[k]];if(!L)return null;const live=h.comboT>0||h.state=='attack';h.seq=(live?h.seq||'':'')+(heavy?'H':'L');if(h.ripoU&&h.ripoW>0&&!h.ripoU.dead&&dist2(h.ripoU.pos.x,h.ripoU.pos.z,h.pos.x,h.pos.z)<7+h.ripoU.r){const u=h.ripoU,m=COUNTER[KIND[k]];h.ripoU=null;h.seq='';return {...m,counter:u}}
  if(!heavy){if(h.seq.length>3||/H/.test(h.seq))h.seq='L';S.seq=h.seq;draw();return null}const s=h.seq=='HH'?'HH':h.seq.replace(/^.*(L{3}H)$/,'$1'),m=L[s]||(/^L+H$/.test(s)?L.LLLH||L.LLH:null);if(m){S.seq=s;S.show=1.4;h.seq='';draw(m.n);return {...m,fin:1}}h.seq='H';S.seq='H';draw();return null}
// what a finisher adds when it lands
export function finish(h,mv,L){const q=mv.fx;if(!q||mv.did)return;mv.did=1;const c=PATHC[pathOfUps(G.s.ups)]||h.tc||'#ffd070',p=h.pos,F_=G.fx,y=h.yaw;if(q.f?.wave){const r=q.f.wave,at=V3(p.x+Math.sin(y)*1.2,p.y,p.z+Math.cos(y)*1.2);F_.wave(at,r,c,.45,1.2);F_.shock(V3(at.x,at.y+.3,at.z),r,c,.4,{flat:.1});F_.shake(.5);Audio.sfx('boom',null,.55);for(const u of around('hero',at.x,at.z,r,{y:p.y}))if(!u.boss){if(!L.includes(u))h.hit(u,.9,{poise:3,heavy:1});u.dead||u.stagger?.(1.2)}else u.poise+=u.poiseMax*.16}
  for(const u of L){if(u.dead||u.boss)continue;const d=V3(u.pos.x-p.x,0,u.pos.z-p.z).normalize();if(q.f?.up){if(u.hum&&!u.net)u.knock(d);else u.stagger?.(1.4);F_.burst(V3(u.pos.x,u.pos.y+.4,u.pos.z),{n:18,c,c2:'#fff',sp:2,up:8,kind:1,size:.08,life:.5,i:3})}if(q.f?.kb)u.kb?.addScaledVector(d,q.f.kb);if(q.f?.pull){u.kb?.addScaledVector(d,-9);u.stagger?.(1)}}
  if(q.counter){G.slow=.2;G.slowT=.34;F_.shake(.4)}else if(L.length){G.slow=.45;G.slowT=.2}
  if(L.length)G.kick=.09}
export function landed(){S.hits++;S.t=3.6;const r=rank(S.hits);if(r>(S.r||0)){S.r=r;Audio.sfx('sense',null,.35,1+r*.08);if(r>1){G.hero.sta=Math.min(G.st.staMax,G.hero.sta+25);G.fx.ring(G.hero.pos,1.2+r*.3,'#ffd070',.4)}}draw()}
export function broken(){if(S.hits>4)S.lost=1;S.hits=0;S.r=0;S.t=0;draw()}
export function parryGood(h,src,shot){S.pr=(G.time-(S.pt||-9)<6?S.pr:0)+1;S.pt=G.time;S.t=Math.max(S.t,3.6);if(!shot&&src?.pos&&src.team!='hero'){h.ripoU=src;h.ripoW=1.35;const w=KIND[h.w.k];if(w){emit('tip','riposte')}}h.parryT=.16;return S.pr>1?'PARRY x'+S.pr:'PARRY'}
let shown='';
function draw(name){if(!G.test||G.showFlow)paint(name)}
function paint(name){if(!box){box=el('div');box.id='flow';$('#hud')?.append(box)}if(name)S.name=name;const r=rank(S.hits),L=stringsOf(G.hero?.w?.k),q=S.seq;const pips=[...q].map(c=>`<i class="${c}"></i>`).join('');const nm=S.show>0&&S.name?S.name:q&&L?(L[q+'H']&&q!='H'?`<small>heavy: ${esc(L[q+'H'].n)}</small>`:q=='H'?`<small>heavy: ${esc(L.HH.n)}</small>`:''):'';const h=(S.hits>1?`<b class="r${r}">${S.hits}</b><span>${r?WORD[r-1][1]:'hits'}</span>`:'')+(q||S.show>0?`<p>${pips}${nm}</p>`:'');if(h!=shown){shown=h;box.innerHTML=h;if(S.show>0&&name){box.classList.remove('pop');box.offsetWidth;box.classList.add('pop')}}box.hidden=!h}
export function stepFlow(dt){const h=G.hero;if(!h)return;if(h.ripoW>0)h.ripoW-=dt;let ch=0;if(S.t>0&&(S.t-=dt)<=0){S.hits=0;S.r=0;ch=1}if(S.show>0&&(S.show-=dt)<=0){S.seq='';S.name='';ch=1}if(S.seq&&!(S.show>0)&&!(h.comboT>0)&&h.state!='attack'){S.seq='';h.seq='';ch=1}if(h.combo&&!(h.comboT>0)&&h.state=='free')h.combo=0;if(ch)draw()}
// a last-moment flash on the foe: raise the guard now
export function cue(f){const T=f.T;if(T!=G.hero||f.team!='foe'||f.net)return;const d=dist2(f.pos.x,f.pos.z,T.pos.x,T.pos.z)-f.r;if(d>5)return;f.cueT=G.time;const q=f.hum?f.actor.world('hand_r'):f.actor.world('head');G.fx.p(q.x,q.y,q.z,{c:'#fff',size:1.1,life:.2,kind:4,i:3.4,grow:1.6});G.fx.p(q.x,q.y,q.z,{c:'#ffd060',size:.6,life:.28,kind:4,i:3,grow:2.4});Audio.sfx('glint',q,.35)}
export function movesPage(k,touch){const L=STR[KIND[k]],g=s=>`<span class="seq">${[...s].map(c=>`<i class="${c}"></i>`).join('')}</span>`;if(!L)return k=='bow'||k=='xbow'?'<li><span class="seq"><i class="L"></i><i class="L"></i><i class="H"></i></span><b>Snap Shot</b><small class="mut">A power shot that is ready at once</small></li>':'<li><span class="seq"><i class="L"></i><i class="L"></i><i class="H"></i></span><b>Threefold</b><small class="mut">Three bolts in a fan, at once</small></li>';const w=f=>f.up?'Knocks them down':f.wave?'Shakes the ground and staggers everyone close':f.pull?'Drags them in':f.dash?'Carries you through':f.kb?'Hits all round and throws them back':'Several cuts in one';return Object.entries(L).map(([s,m])=>`<li>${g(s)}<b>${esc(m.n)}</b><small class="mut">${w(m.f)}</small></li>`).join('')+`<li><span class="seq"><em>parry</em><i class="L"></i></span><b>Riposte</b><small class="mut">Strike right after a parry. Always critical</small></li>`}
