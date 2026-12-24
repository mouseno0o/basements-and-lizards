// The people of Longshanks Pier and of the Unsinkable Second.
import {THREE} from './util.js';
import {geo} from './build.js';
const S=Math.sin,C=Math.cos,PI=Math.PI,TAU=PI*2;
// ---- the people ------------------------------------------------------------------------------------------------------
const hat=(c,f)=>(b)=>{const q=b.p('Head'),y=q.y+(b.g=='F'?.19:.195),z=q.z+.02;const P_=[];for(let i=0;i<=24;i++){const a=i/24*TAU,w=1+.0*a,up=.055+.075*Math.pow(Math.abs(S(a*1.5)),1.6);P_.push([S(a)*.225*w,y+up-.045,z+C(a)*.24])}
  b.add(new THREE.LatheGeometry([[0,.13],[.07,.128],[.108,.1],[.118,.03],[.122,-.012]].map(p=>new THREE.Vector2(...p)),20),'cloth','Head',0,y,z,0,[1,1,1.12],{color:c});
  const g=new THREE.BufferGeometry(),V=[],I=[];for(let i=0;i<=24;i++){const a=i/24*TAU;V.push(S(a)*.115,y-.005,z+C(a)*.13,...P_[i])}for(let i=0;i<24;i++){const k=i*2;I.push(k,k+1,k+2,k+1,k+3,k+2,k,k+2,k+1,k+1,k+2,k+3)}g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setIndex(I);g.computeVertexNormals();b.add(g,'cloth','Head',0,0,0,0,1,{color:c});
  b.add(geo.tube(P_,.008,6),'metal','Head',0,0,0,0,1,{color:'#d8a840'});if(f)b.add(geo.tube([[.1,y+.05,z-.06],[.17,y+.2,z-.12],[.14,y+.33,z-.26],[.06,y+.36,z-.4]],t=>.012+.045*S(t*PI)*(1-t*.4),8),'cloth','Head',0,0,0,0,1,{color:f})};
const scarf=c=>b=>{const q=b.p('Head'),y=q.y+(b.g=='F'?.135:.14),z=q.z+.02;b.add(new THREE.SphereGeometry(.132,18,9,0,TAU,0,PI*.5),'cloth','Head',0,y,z,0,[.95,.92,1.1],{color:c});b.add(geo.sph(.03,8),'cloth','Head',.0,y+.0,z-.15,0,1,{color:c}).add(geo.tube([[0,y,z-.15],[.03,y-.08,z-.19],[.05,y-.18,z-.2]],t=>.022-.012*t,6),'cloth','Head',0,0,0,0,1,{color:c})};
const D=(id,n,o,lines,x={})=>({id,n,o,lines,...x});
export const MARROW=D('marrow','Captain Marrow',{g:'M',role:'merc',c:'#4a3a34',seed:412,cape:'#7a2420',scale:1.06,extra:hat('#241a18','#c8402c')},[],{icon:'talk',idle:'Idle_FoldArms_Loop'});
export const CREW={peg:D('peg','Bosun Peg',{g:'F',role:'',c:'#3a5a6a',seed:418,extra:scarf('#b83a2a')},['Rule one: one hand for yourself, one for the ship. Rule two: duck.','If the captain says WAVE, you go UP the stairs. Do not look for the wave. It will find you.','The guns are loaded. If it puts its head up, you may as well use them. We will do the reloading.'],{icon:'talk',idle:'Idle_FoldArms_Loop'}),
 hob:D('hob','Hob the Deckhand',{g:'M',role:'',c:'#7a6a4a',seed:421,extra:scarf('#3a5a8a')},['They call her the Unsinkable Second. Nobody will tell me what happened to the first.','You can chop at the arms, you know. When one of them slaps the deck it gets stuck. Big, but not bright.'],{}),
 tam:D('tam','Tam the Cook',{g:'M',role:'cook',c:'#8a7a5a',seed:424},['Squid. Every night, squid. I would very much like to cook something that does not look back.','There is grog in the barrel by the cabin. It heals you. That is not a recommendation.'],{}),
 nell:D('nell','Spyglass Nell',{g:'F',role:'',c:'#5a6a4a',seed:427,extra:scarf('#d0a040')},[],{idle:'Idle_Loop'})};
export const LANDFOLK=[Object.assign({...MARROW},{at:[4.2,-3.6]}),{id:'odd',n:'Odd the Rope Seller',o:{g:'M',role:'fisher',c:'#6a7a8a',seed:431},at:[-3.4,4.6],lines:['Best rope on the coast. It is also the only rope on the coast.','Marrow sails out with thirty and comes back with twenty-eight. Every time. It is always the same twenty-eight.','That ship? She has never sunk. The other one had never sunk either.'],b:1},{id:'nan',n:'Nan Longshanks',o:{g:'F',role:'old',c:'#7a5a6a',seed:433},at:[-6.5,-2.2],lines:['My grandfather built this pier. He was very tall. That is all there is to the name.','You see the marks on the third post? Round ones, in two rows? Those were not there last week.']}];
// carters who know the way to the pier
const cart=(id,n,seed,c,at)=>D(id,n,{g:'M',role:'fisher',c,seed},[],{at,icon:'mount',idle:'Idle_FoldArms_Loop'});
export const CARTERS={vail:cart('salt','Old Salt the Carter',441,'#4a6a7a',[10.5,19]),waywater:cart('salt2','Young Salt the Carter',443,'#7a5a4a',[12,14])};
