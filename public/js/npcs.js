// People: puppets that can be directed, and the townsfolk who live around the map.
import {U,THREE,V3,clamp,lerp,damp,angDiff,angDamp,R,dist2,emit,rng} from './util.js';
import {A} from './assets.js';
import {G,SET} from './core.js';
import {makeNpc,traveler,makeMob,makeElf} from './looks.js';
import {hold} from './weapons.js';
import {PLACES as P} from './places.js';
import {ROOMS} from './interiors.js';
import {LANDFOLK,CARTERS} from './crew.js';
import {FOLK2,ROOMFOLK2} from './towns2.js';
const PI=Math.PI;
// filled in by people.js: families, crowds and the folk inside rooms
export const hooks={room:()=>[],step(){},enter(){}};
// A body that can be told where to walk and what to do. Used by townsfolk and by cutscenes.
export class Puppet{
  constructor(actor,x,z,yaw=0,o={}){this.pup=1;this.actor=actor;this.pos=V3(x,o.y??G.zone.ground(x,z),z);this.yaw=yaw;this.goYaw=yaw;this.h=1.8;this.r=.4;this.idle=o.idle||'Idle_Loop';this.sp=0;this.o=o;this.hum=!!actor.armature||!!actor.bones?.pelvis;this.vel=V3();G.zone.root.add(actor.root);this.sync();if(this.hum)actor.loop(this.idle,.01)}
  sync(){this.actor.root.position.set(this.pos.x,this.pos.y+(this.lift||0),this.pos.z);const r=this.actor.root.rotation;if(this.tilt||this.roll){r.order='YXZ';r.x=this.tilt||0;r.z=this.roll||0}else if(r.x||r.z)r.x=r.z=0;r.y=this.yaw}
  face(t){const p=t.pos||t;this.goYaw=Math.atan2(p.x-this.pos.x,p.z-this.pos.z)}
  walk(x,z,sp=1.45){this.path={x,z,sp};return new Promise(r=>{this.arrive?.();this.arrive=r})}
  play(clip,o){return this.actor.play(clip,o)}
  loop(c){this.idle=c}
  update(dt){const p=this.pos;let v=0;if(this.path){const {x,z,sp}=this.path,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<Math.max(.18,sp*dt*1.2)){this.path=null;const a=this.arrive;this.arrive=null;a&&a()}else{this.goYaw=Math.atan2(dx,dz);v=Math.min(sp,d*3+.4);const k=clamp(1-Math.abs(angDiff(this.yaw,this.goYaw))*.6,.1,1);p.x+=dx/d*v*k*dt;p.z+=dz/d*v*k*dt;if(!this.o.free)G.zone.resolve(p,.36,1.7)}}{const q=angDiff(this.yaw,this.goYaw)*(1-Math.exp(-7*dt)),m=(v>1?9:4.6)*dt;this.yaw+=clamp(q,-m,m)}if(!this.o.fixY){const g=G.zone.ground(p.x,p.z,p.y+1);p.y=damp(p.y,g,14,dt)}this.sp=damp(this.sp,v,v?9:14,dt);const a=this.actor;a.speed=this.sp;if(this.hum){const tn=Math.abs(angDiff(this.yaw,this.goYaw));this.tn=tn>(this.tn?.12:.4)&&!/Sitting|Dance|Crouch/.test(this.idle);if(this.seat)a.loop('Driving_Loop',.2);else if(this.sp>.25)a.gait(this.sp);else if(this.tn)a.gait(.9,{turn:1});else a.loop(this.idle,.3);a.gnd=this.o.fixY||this.far||this.seat?null:this.gnd??=(x,z)=>G.zone.ground(x,z,this.pos.y+1);a.look=this.look||null}this.sync();a.update(dt,true)}
  skip(){if(this.path){this.pos.x=this.path.x;this.pos.z=this.path.z;this.path=null;const a=this.arrive;this.arrive=null;a&&a()}}
  remove(){this.gone=1;this.actor.dispose?.();this.actor.root.removeFromParent();const a=this.arrive;this.arrive=null;a&&a()}
}
// id, name, look, where, lines. at: slot name | [dx,dz] from town centre. b: walks about
const N=(id,n,o,at,lines=[],x={})=>({id,n,o,at,lines,...x});
export const FOLK={
 // the wardens of the Ancient Tree
 tree:[
  N('thalien','Thalien, Warden of the Root',{g:'M',kind:'ward',seed:3,hair:'#f2eee2',cape:'#2a6a5a',gem:'#7af0ff',scale:1.08},[-16.4,-9.6],[],{mk:'elf',icon:'lore',w:'elven_longlance',idle:'Idle_Loop',yaw:-2.4}),
  N('maerith','Maerith the Eldest',{g:'F',kind:'elder',seed:4,hair:'#ffffff',c:'#e8e4d4',grad:'#5a8a9a',cape:'#c8d8d0',antler:1},[-9.6,-7.8],[],{mk:'elf',icon:'lore',idle:'Idle_Talking_Loop',yaw:-2.6}),
  N('caelwyn','Caelwyn the Rootsinger',{g:'F',kind:'sing',seed:6,hair:'#8a4a2a',c:'#bfe0d8',grad:'#3a7a9a'},[-16.6,1.6],['You are standing on the loudest place in the world. Shh. There. Did you hear it?','I sing it one line a day. It answers one line a year. We are nearly at the chorus.','Mana is only the tree humming. You have been casting spells with somebody else’s tune.'],{mk:'elf',idle:'Dance_Loop'}),
  N('fenn','Fenn, Warden in Training',{g:'M',kind:'ward',seed:8,hair:'#e8dca0',cut:'SimpleParted',scale:.98},[5.5,18.5],['I am only a hundred and twelve. They will not let me hold the sharp end yet.','Someone fell out of the sky last week. Best shift I ever had.','If you hit your head on it, apologise. Everyone does. I do not know why. It works.'],{mk:'elf',b:1}),
  N('rootg1','Root Warden',{g:'F',kind:'ward',seed:12,cape:'#2a5a4a'},[-22.6,-13.2],['Hands off the bark. Eyes are fine.','You may walk here. You may not carve your name here. The last one who did grew a branch.'],{mk:'elf',w:'elven_longlance',yaw:-2.2}),
  N('rootg2','Root Warden',{g:'M',kind:'ward',seed:14,cape:'#2a5a4a'},[-18.2,-18.8],['We have guarded this gate for four hundred years. It has been opened politely twice.','No axes. If you have an axe, hum, so it knows you are friendly.'],{mk:'elf',w:'elven_longlance',yaw:-2.6}),
  N('rootg3','Root Warden',{g:'F',kind:'ward',seed:17,cape:'#2a5a4a'},[21,11],['The east side is quiet. The east side has always been quiet. I do not trust it.','At night the roots glow under the grass. Follow one and see how far it goes. I have. Eleven days.'],{mk:'elf',w:'elven_bow',b:1}),
  N('sorrel','Sorrel, High Lookout',{g:'M',kind:'ward',seed:21,hair:'#b8c8d8',cape:'#3a5a7a'},[-6.4,-6.1],['From up here I saw you coming before you decided to.','That is Vail, west. That is Frostmere, east. That is my lunch, do not lean on it.'],{mk:'elf',w:'elven_bow',yaw:-1.9,idle:'Idle_FoldArms_Loop'})],
 vail:[
  N('arnold','Arnold the Shopkeeper',{g:'M',role:'noble',c:'#7a5a2a',seed:11},'shop',['Everything has a price. Most of it is on the label.'],{shop:'shop',icon:'shop'}),
  N('benjamin','Benjamin the Blacksmith',{g:'M',role:'smith',c:'#5a4636',seed:12},'smith',['If it bends, bring it back. If you bend, see Christopher.'],{shop:'smith',craft:1,icon:'smith',idle:'Idle_FoldArms_Loop'}),
  N('adrian','Adrian the Apothecary',{g:'M',role:'apoth',c:'#4a6a4a',seed:13},'apoth',['Drink the red one when bleeding. Drink the green one when brave.'],{shop:'apoth',icon:'potion'}),
  N('elias','Elias the Enchanter',{g:'M',role:'enchanter',c:'#4a3a8a',seed:14},'bank',['Relics, curios, one mildly haunted spoon.'],{shop:'relic',icon:'relic'}),
  N('julian','Julian the Justiciar',{g:'M',role:'justiciar',c:'#8a3a2a',seed:15,cape:'#7a2a22'},'appr',['Feet first. Then the blade. Then the talking.'],{icon:'train',master:1,idle:'Idle_FoldArms_Loop'}),
  N('christopher','Christopher the Cleric',{g:'M',role:'cleric',c:'#d8ccb0',seed:16},'mend',[],{icon:'heal'}),
  N('hudson','Hudson the Stable Boy',{g:'M',role:'',c:'#6a5a3a',seed:17,noBeard:1,scale:.9},'stable',[],{icon:'mount',stable:1}),
  N('luca','Luca the Loremaster',{g:'F',role:'lore',c:'#6a3a5a',seed:18},'lore',[],{icon:'lore'}),
  N('barry','Barry Dinglenut',{g:'M',role:'',c:'#5a4a3a',seed:19},[-15,-9],[],{idle:'Sitting_Idle_Loop'}),
  N('sebastian','Sebastian the Baker',{g:'M',role:'baker',c:'#c8b08a',seed:20},'bakery',['Smell that? That is the smell of being right about yeast.','Rowan’s wheat, Owen’s flour, my genius.']),
  N('miles','Miles the Minstrel',{g:'M',role:'noble',c:'#a83a5a',seed:21},'lute',['♪ Three fell from the mountain, tra-la, and got up… ♪','I am working on a rhyme for “Valorhorn”. So far: “Forlorn”. “Popcorn”.'],{idle:'Dance_Loop'}),
  N('roman','Roman the Ranger',{g:'M',role:'merc',c:'#3a5a3a',seed:22},'lodge',['Wolves run from you. Eagle Horn Cats run AT you. Learn the difference early.','Use your senses. Tracks glow if you know how to look.'],{b:1}),
  N('santiago','Santiago the Sellsword',{g:'M',role:'sellsword',c:'#7a2a2a',seed:23},[-20,3],['I charge by the hour. The hour is very expensive.','Parry late. Not too late.'],{idle:'Idle_FoldArms_Loop'}),
  N('andrea','Andrew the Archer',{g:'M',role:'lancer',c:'#4a6a3a',seed:24},[23,6],['Draw fully. Breathe. Then do not breathe.'],{b:1}),
  N('rowan','Rowan the Farmer',{g:'F',role:'farmer',c:'#8a6a3a',seed:25},'farm',['Goblins in the wheat again. They do not even eat it. They just stand in it.'],{b:1}),
  N('owen','Owen the Miller',{g:'M',role:'farmer',c:'#8a8a7a',seed:26},'mill',['Wheel turns, stone turns, stomach turns. That is milling.'],{b:1}),
  N('wyatt','Wyatt the Tailor',{g:'M',role:'noble',c:'#3a5a7a',seed:27},'tailor',['That tunic says “I fell off a mountain.” Correct?'],{b:1}),
  N('carter','Carter the Carpenter',{g:'M',role:'',c:'#7a5a3a',seed:28},'carp',['Measure twice. Blame the wood once.'],{idle:'Fixing_Kneeling'}),
  N('dylan','Dylan the Fisherman',{g:'M',role:'fisher',c:'#4a6a7a',seed:29},'tackle',['Something big took my line in the lake. And my rod. And my cousin’s boat.'],{b:1}),
  N('annabel','Annabel the Archer',{g:'F',role:'lancer',c:'#6a3a3a',seed:30},[11,21],['The Three Warriors? They say they left years ago. Up the mountain. Funny, you have the look.'],{b:1}),
  N('iris','Iris the Innkeep’s Sister',{g:'F',role:'cook',c:'#9a4a4a',seed:31},[-12,-17],['Theo waters the ale. You did not hear it from me. You heard it from everyone.'],{b:1}),
  N('vguard1','Town Guard',{g:'M',role:'guard',c:'#3a5a8a',seed:32},[30,11],['Move along. Or do not. It is a nice square.'],{idle:'Idle_FoldArms_Loop'}),
  N('vguard2','Town Guard',{g:'F',role:'guard',c:'#3a5a8a',seed:33},[-25,-4],['Dead things walk after dark. Stay near the lamps.'],{idle:'Idle_Loop'})],
 waywater:[
  N('ysolde','Captain Ysolde',{g:'F',role:'guardian',c:'#2a5a7a',seed:55,cape:'#1e4a6a'},'appr',['Sea legs first. Land is just a very slow boat.','Fight like the floor is moving. Sooner or later it will be.'],{icon:'train',master:1,idle:'Idle_FoldArms_Loop'}),
  N('geremy','Geremy the Blacksmith',{g:'M',role:'smith',c:'#4a5a6a',seed:41},'smith',['Salt air eats steel. So I sell more steel. Beautiful, really.'],{shop:'smith',craft:1,icon:'smith'}),
  N('lyle','Lyle the Shopkeeper',{g:'M',role:'noble',c:'#3a6a7a',seed:42},'shop',['Fresh off the boat! The boat sank, but the goods are fine!'],{shop:'shop',icon:'shop'}),
  N('ophelia','Ophelia the Fishmonger',{g:'F',role:'fisher',c:'#5a7a8a',seed:43},'fish',['Looked at me funny, so I sold it.'],{shop:'fish',icon:'shop'}),
  N('mayor_w','Mayor of Waywater',{g:'F',role:'mayor',c:'#2a5a7a',seed:44},'hall',['The harbour is open, the dungeon is not. In that order, please.'],{icon:'mayor'}),
  N('quan','Quan the Metal Dealer',{g:'M',role:'merc',c:'#6a6a7a',seed:45},'metal',[],{shop:'smith',icon:'smith'}),
  N('demetries','Demetries, Shady Potion Dealer',{g:'M',role:'noble',c:'#3a2a4a',seed:46},'potion',['Psst. Casino potions. Fell off a wagon. The wagon was also mine.'],{shop:'dealer',icon:'potion',idle:'Idle_FoldArms_Loop'}),
  N('daniela','Daniel the Druid',{g:'M',role:'druid',c:'#3a6a5a',seed:47},'temple',['The lake forgives. The river remembers. The sea charges interest.']),
  N('samuel','Samuel the Squire',{g:'M',role:'',c:'#7a7a8a',seed:48,noBeard:1},'squire',['One day I will be a Knight! One day I will also find my left boot!'],{b:1}),
  N('joseph','Joseph the Jester',{g:'M',role:'noble',c:'#c83a6a',seed:49},'stage',['Why did the skeleton skip the dungeon? No guts! …Tough harbour.'],{idle:'Dance_Loop'}),
  N('thomasina','Thomasina the Troubadour',{g:'F',role:'noble',c:'#8a5a2a',seed:50},[-14,6],['I collect sad songs. This town gave me eleven.'],{b:1}),
  N('oliver','Oliver the Dockhand',{g:'M',role:'fisher',c:'#6a5a4a',seed:51},'boat',['Heave. Then ho. People always want to start with ho.'],{idle:'Walk_Carry_Loop'}),
  N('eliza','Eliza the Netmaker',{g:'F',role:'',c:'#5a6a8a',seed:52},'nets',['A net is just a lot of holes that agreed on something.'],{idle:'Fixing_Kneeling'}),
  N('mateo','Mateo the Deckhand',{g:'M',role:'',c:'#3a5a6a',seed:53},[-20,14],['East of town there is a blue door in the rock. We do not knock.'],{b:1}),
  N('wguard1','Harbour Guard',{g:'M',role:'guard',c:'#2a6a7a',seed:54},[-27,-2],['Keep your blade sheathed and your boots dry.'],{idle:'Idle_FoldArms_Loop'})],
 mysteria:[
  N('thorne','Magister Thorne',{g:'M',role:'stave',c:'#5a2a7a',seed:76,cape:'#3a1f5a'},'appr',['You are not learning to be stronger. You are remembering that you were.','There are four of you in there. Let us wake the next one.'],{icon:'train',master:1,idle:'Idle_FoldArms_Loop'}),
  N('emmet','Emmet the Blacksmith',{g:'M',role:'smith',c:'#5a3a5a',seed:61},'smith',['I am everyone’s favourite blacksmith. I took a poll. I was the poll.'],{shop:'smith',craft:1,icon:'smith'}),
  N('alexandra','Alexander the Alchemist',{g:'M',role:'stave',c:'#5a3a9a',seed:62},'stave',['Do not touch the staves. Do not let the staves touch you.'],{shop:'stave',icon:'relic'}),
  N('charles','Charles the Cartographer',{g:'M',role:'lore',c:'#6a5a3a',seed:63},'map',['A map is a promise that a place will still be there.'],{icon:'lore'}),
  N('isaiah','Isaiah the Merchant',{g:'M',role:'noble',c:'#7a3a6a',seed:64},'shop',['Moonlight discount! It is a normal price, but at night.'],{shop:'shop',icon:'shop'}),
  N('mayor_m','Mayor of Mysteria',{g:'M',role:'mayor',c:'#4a2a6a',seed:65},'hall',['Whispers and starlight, traveler. Mostly whispers. Mostly about you.'],{icon:'mayor'}),
  N('maverick','Maverick the Town Drunk',{g:'M',role:'',c:'#6a4a3a',seed:66},[-12,-9],['I saw the Traveler walk through fire once. Or I was on fire. One of us was on fire.'],{idle:'Sitting_Talking_Loop'}),
  N('lincoln','Lincoln the Town Crier',{g:'M',role:'noble',c:'#8a2a2a',seed:67},[4,11],['HEAR YE! NOTHING HAPPENED TODAY! HEAR YE!','HEAR YE! THE THREE WARRIORS ARE BACK! ALLEGEDLY!']),
  N('ethan','Ethan the Woodcutter',{g:'M',role:'',c:'#5a6a3a',seed:68},'timber',['I only cut trees that do not cut back.'],{idle:'TreeChopping_Loop'}),
  N('weston','Weston the Stonemason',{g:'M',role:'',c:'#7a7a72',seed:69},'mason',['Stone listens. That is why I am careful what I say to it.'],{idle:'Fixing_Kneeling'}),
  N('benna','Bennett the Chandler',{g:'F',role:'cook',c:'#c8a05a',seed:70},'candle',['Candles for the living, two coins. For the dead, they bring their own.'],{b:1}),
  N('isa','Isaac the Weaver',{g:'F',role:'noble',c:'#6a3a7a',seed:71},'loom',['Silk from the Hollow is the best. Getting it is the worst.'],{b:1}),
  N('micah','Micah the Cook',{g:'M',role:'cook',c:'#a8804a',seed:72},'cook',['Marlboro steak. Two tons. Feeds a village or one Torren.'],{b:1}),
  N('nolan','Nolan the Scribe',{g:'M',role:'lore',c:'#4a5a6a',seed:73},'archive',['I wrote down everything the mayor said. It is mostly “hmm”.'],{b:1}),
  N('axel','Axel the Miner',{g:'M',role:'smith',c:'#5a5048',seed:74},'assay',['Cinderhorn ore sings when you hit it. Then the ghouls sing back.'],{idle:'Idle_FoldArms_Loop'}),
  N('mguard1','Star Guard',{g:'F',role:'guard',c:'#5a3a8a',seed:75},[-28,-1],['Everything here is watched. Not by us. We just say it.'],{idle:'Idle_Loop'})],
 mist:[N('anselm','Brother Anselm',{g:'M',role:'cleric',c:'#6a7a86',seed:85},'appr',['Everything I owned is in the sea. My lessons float.','A staff is a stick that listened.'],{icon:'train',master:1}),
  N('dredag','Mayor Dredag',{g:'M',role:'mayor',c:'#4a6a72',seed:81},[2,3],['We are still counting. We have been counting for days.'],{icon:'mayor'}),
  N('mist1','Mourning Widow',{g:'F',role:'priest',c:'#3a3a44',seed:82},[-8,6],['The wave was cold. Colder than water gets.'],{idle:'Idle_FoldArms_Loop'}),
  N('mist2','Salvaging Villager',{g:'M',role:'fisher',c:'#5a6a6a',seed:83},[9,-7],['I found my door. No house. Just the door. Opens fine.'],{idle:'Fixing_Kneeling'}),
  N('mist3','Child of the Mist',{g:'F',role:'',c:'#8a6a5a',seed:84,scale:.68},[-4,-9],['The dragon looked at me. It looked sad. Then it looked hungry.'])],
 edge:[N('sylva','Warden Sylva',{g:'F',role:'druid',c:'#3a6a3a',seed:95,cape:'#2a4a2a'},'appr',['The trees will teach you. I just translate.','Quiet feet. Quieter head.'],{icon:'train',master:1,idle:'Idle_FoldArms_Loop'}),N('granny1','Granny Maud',{g:'F',role:'old',c:'#8a5a7a',seed:91},[3,5],['TORREN! COME HERE AND LET ME LOOK AT YOU!']),N('granny2','Granny Elspeth',{g:'F',role:'old',c:'#5a7a8a',seed:92},[-4,6],['CALEEN! YOU HAVE NOT BEEN EATING!']),
  N('grandpa','Grandpa Bertram',{g:'M',role:'old',c:'#7a6a4a',seed:93,scale:1.06},[0,9],['Strong back, soft heart, loud knees.']),N('edge1','Hedge Witch Wren',{g:'F',role:'mage',c:'#3a5a3a',seed:94},[-11,-6],['Trees in there have names. Do not learn them. They learn yours back.'],{shop:'apoth',icon:'potion'})],
 hearth:[N('brun','Sergeant Brun',{g:'M',role:'guard',c:'#6a3a24',seed:105},'appr',['I taught you three to hold a stick. Look at you. Still holding it wrong.','Again. No. AGAIN.'],{icon:'train',master:1,idle:'Idle_FoldArms_Loop'}),N('mum','Mother Orla',{g:'F',role:'cook',c:'#a86a5a',seed:101},[2,3],[]),N('dad','Father Bram',{g:'M',role:'farmer',c:'#6a6a4a',seed:102},[-3,4],[]),N('hearth1','Old Neighbour Pim',{g:'M',role:'old',c:'#7a7a6a',seed:103},[9,-5],['Three little terrors, you were. Climbed everything. No wonder you tried the mountain.'],{b:1}),N('hearth2','Lara the Shepherd',{g:'F',role:'shepherd',c:'#6a8a5a',seed:104},[-10,-7],['Sheep are fine. Sheep are always fine. That is the trouble with sheep.'],{b:1})],
 hut:[N('traveler','The Old Traveler',null,[2,3.4],[],{icon:'talk',mk:'traveler',idle:'Idle_Loop'})],
 castle:[],foot:[N('footguard','Guild Scout Waylon',{g:'M',role:'guard',c:'#6a5a3a',seed:111},[4,2],['Last lamp before the mountain. Rest here. People who skip resting here stop needing to.'],{icon:'talk'})],
 gerald:[],lake:[],d_water:[N('wd_guard','Panicked Guard',{g:'M',role:'guard',c:'#2a6a7a',seed:121},[5,5],['Thank god you’re here.']),N('wd_vil','Worried Villager',{g:'F',role:'',c:'#7a5a4a',seed:122},[7,7],['He was so kind. He gave my boy his hat.'])]};
export const ROOMFOLK={
 inn_vail:[N('theo','Theo the Innkeeper',{g:'M',role:'cook',c:'#8a4a2a',seed:201},'keeper',['Bed, bread, or brew?'],{shop:'inn',icon:'inn'}),N('timmy','Timmy at the Bar',{g:'M',role:'',c:'#5a6a5a',seed:202},[-4,-2.4],['Been here since breakfast. Not today’s.'],{idle:'Idle_Rail_Loop',yaw:PI}),N('noah','Noah, Random at Bar',{g:'M',role:'',c:'#6a5a7a',seed:203},[-6.2,-2.4],['I am not important. That is what they call me. “Random”. It is Noah.'],{idle:'Idle_Rail_Loop',yaw:PI}),N('dicer','Diggity the Dungeon Fan',{g:'M',role:'noble',c:'#3a7a4a',seed:204},'dice',['I love dungeons. I have never been in one. Dice?'],{icon:'dice',dice:1,idle:'Sitting_Talking_Loop'})],
 inn_waywater:[N('jack','Jack the Innkeeper',{g:'M',role:'cook',c:'#3a5a7a',seed:211},'keeper',['Salt on the rim, salt in the beds. It is a theme.'],{shop:'inn',icon:'inn'}),N('dicer2','Liam, Random on Street',{g:'M',role:'',c:'#7a6a4a',seed:212},'dice',['I am usually on the street. It rained. Dice?'],{icon:'dice',dice:1,idle:'Sitting_Talking_Loop'}),N('kiera','Kiera the Captain',{g:'F',role:'merc',c:'#7a2a3a',seed:213},[-4,-2.6],['Lost a ship to the serpent. Lost a better hat.'],{idle:'Idle_Rail_Loop',yaw:PI})],
 inn_mysteria:[N('beau','Beau the Barkeep',{g:'M',role:'cook',c:'#6a3a6a',seed:221},'keeper',['The usual? You do not have a usual. We will find you one.'],{shop:'inn',icon:'inn'}),N('dicer3','Clavicle the Gardener',{g:'M',role:'farmer',c:'#5a8a3a',seed:222},'dice',['Soybeans pay for the dice. The dice pay for nothing. Play?'],{icon:'dice',dice:1,idle:'Sitting_Talking_Loop'}),N('vesna','Vesna the Fortune Teller',{g:'F',role:'mage',c:'#4a2a6a',seed:223},[-4,-2.6],['I see… a tall dark stranger. Oh. It is a dragon. Sorry.'],{idle:'Idle_Rail_Loop',yaw:PI})],
 guild:[N('gabriel','Gabriel the Guardian',{g:'M',role:'guardian',c:'#8a2a2a',seed:231,cape:'#7a1f1a'},'keeper',[],{icon:'guild',idle:'Idle_FoldArms_Loop'}),N('leona','Leo the Lancer',{g:'F',role:'lancer',c:'#3a6a8a',seed:232},[4.6,3.8],['Rank C. Two years. Do NOT ask how.'],{idle:'Sitting_Talking_Loop'}),N('matt','Matthew the Mercenary',{g:'M',role:'merc',c:'#5a5a5a',seed:233},[-5.6,4],['Contracts on the board. Read the small print. I did not. I am married now.'],{idle:'Idle_FoldArms_Loop'})],
 hall:[N('mayor_v','Mayor of Vail',{g:'M',role:'mayor',c:'#7a2a2a',seed:241},'keeper',['Vail stands because someone always stood up. Today it seems to be you.'],{icon:'mayor'})]};
export const SKYFOLK=[N('cassiel','Cassiel',{g:'F',role:'priest',c:'#f4ecd8',seed:301},[2,-14,-6],['You are early. Everyone says that. You are EARLY early.']),N('raziel','Raziel',{g:'M',role:'lore',c:'#f0e8f8',seed:302},[2,14,-4],['I keep the secrets. I would tell you which ones, but.']),N('uriel','Uriel',{g:'M',role:'justiciar',c:'#e8d8a0',seed:303},[2,6,18],['The Circle turns for anyone brave enough to spin it. Try the wheels.']),N('zadkiel','Zadkiel',{g:'M',role:'priest',c:'#d8e8f8',seed:304},[3,6,10],['Mercy is heavier than any hammer. Lift with your knees.']),N('betty','Betty',{g:'F',role:'old',c:'#e8a8b8',seed:305},[2,-6,20],['Hello dear. I run the bake sale. Yes, here too.']),N('steven','Steven',{g:'M',role:'',c:'#a8c8e8',seed:306},[2,-10,14],['I slipped on a grape. Do not make a statue of it.']),N('selene','Selene',{g:'F',role:'mage',c:'#c8c8f8',seed:307},[4,6,8],['The moon is on loan. I am very particular about returns.']),N('vespera','Vespera',{g:'F',role:'noble',c:'#e8c8f0',seed:308},[5,-14,24],['The Hall remembers your name before you give it.']),N('glenn','Glenn',{g:'M',role:'farmer',c:'#c8e0b0',seed:309},[1,8,14],['Glenn. Just Glenn. I water the clouds.'])];
export class Npc extends Puppet{
  constructor(d,x,z,yaw,o={}){const a=d.mk=='traveler'?traveler():d.mk=='elf'?makeElf(d.o):makeNpc({...d.o});super(a,x,z,yaw,{idle:d.idle,...o});this.d=d;if(d.w)hold(a,d.w);this.id=d.id;this.name=d.n;this.home=[x,z,yaw];this.t=R.range(2,8);G.npcs.push(this)}
  update(dt,far){const h=G.hero.pos,d=dist2(this.pos.x,this.pos.z,h.x,h.z);if(d>U.uAct.value.y){this.actor.root.visible=false;return}this.actor.root.visible=!(G.cine&&(this.cut||G.npcHide));{const c=d<[16,24,34,46][SET.quality??2]||!!G.cine;if(this._sh!==c){this._sh=c;for(const m of this.actor.meshes)m.castShadow=c&&!(m.geometry.index&&m.geometry.index.count<300)}}if(this.talking){this.look=this._l=(this._l||V3()).set(h.x,h.y+1.6,h.z);if(!/Sitting/.test(this.idle))this.face(G.hero)}else{this.look=d<5&&G.mode=='play'&&!/Sitting|Dance/.test(this.idle)?this._l=(this._l||V3()).set(h.x,h.y+1.55,h.z):null;if(this.d.b&&!this.path&&!this.lock){this.t-=dt;if(this.t<0){this.t=R.range(5,14);const a=R()*6.28,q=R.range(3,11);let x=this.home[0]+Math.cos(a)*q,z=this.home[1]+Math.sin(a)*q;if(!G.zone.blocked(x,z,this.pos.y+.6,.6))this.walk(x,z,1.25)}}else if(!this.path&&!this.lock)this.goYaw=this.home[2]}this.far=d>26;if(d>38){const k=d>65?6:3;this.skipF=(this.skipF||0)+1;if(this.skipF%k)return;dt*=k}super.update(dt);if(d<1&&!this.lock&&Math.abs(this.pos.y-h.y)<1.7){const k=(1-d)/2;this.pos.x+=(this.pos.x-h.x)*k;this.pos.z+=(this.pos.z-h.z)*k}}
  remove(){super.remove();const i=G.npcs.indexOf(this);if(i>=0)G.npcs.splice(i,1)}
}
export const npc=id=>G.npcs.find(n=>n.id==id);
const hide={};export const setHidden=(id,v)=>{G.s.gone??={};if(v)G.s.gone[id]=1;else delete G.s.gone[id];const n=npc(id);if(v&&n)n.remove();G.npcT=0};
Object.assign(FOLK,FOLK2);FOLK.landing=LANDFOLK;for(const k in CARTERS)FOLK[k].push(CARTERS[k]);Object.assign(ROOMFOLK,ROOMFOLK2);
export const NAMES={};for(const L of [...Object.values(FOLK),...Object.values(ROOMFOLK),SKYFOLK])for(const d of L)NAMES[d.id]=d;
export function whereIs(id){for(const k in ROOMFOLK)if(ROOMFOLK[k].some(d=>d.id==id)){const s=slotOf(k);return {zone:k,x:s?.door[0],z:s?.door[1]}}for(const k in FOLK){const d=FOLK[k].find(d=>d.id==id);if(d){const p=place(k,d);return {zone:'world',x:p[0],z:p[1]}}}return null}
export const slotOf=room=>{const q=ROOMS[room];return q&&G.zones.world?.slots[q.town]?.[q.slot]};
const place=(t,d)=>{const w=G.zones.world,c=P[t];if(typeof d.at=='string'){const s=w.slots[t]?.[d.at];if(s)return [s.stand[0],s.stand[1],s.ry];console.warn('no place for',d.id,d.at);return [c.x+4,c.z+6,0]}const x=c.x+d.at[0],z=c.z+d.at[1];return [x,z,d.yaw??Math.atan2(c.x-x,c.z-z)]};
export function clearNpcs(){for(const n of G.npcs.slice())n.remove();for(const t of townOn)townOn.delete(t)}
const townOn=new Set();
export function stepNpcs(dt){G.npcT=(G.npcT||0)-dt;const z=G.zone,h=G.hero.pos,gone=G.s.gone||{};if(G.npcT<=0){G.npcT=.6;if(z.id=='world'){for(const t in FOLK){const c=P[t],d=dist2(c.x,c.z,h.x,h.z),R1=c.r+U.uAct.value.y+22;if(d<R1){for(const f of FOLK[t])if(!gone[f.id]&&!npc(f.id)){const p=place(t,f);const q=V3(p[0],0,p[1]);z.resolve(q,.5,1.7);new Npc(f,q.x,q.z,p[2]).town=t;G.npcT=.05;break}}else if(d>R1+30)for(const n of G.npcs.slice())if(n.town==t)n.remove()}}
   else if(ROOMS[z.id])for(const {d:f,at:p} of hooks.room(z))if(!gone[f.id]&&!npc(f.id)){const y=z.ground(p[0],p[1],(z.lofty||0)>0&&!f.up?1.2:1e9);new Npc(f,p[0],p[1],p[2]??0,{y})}
   if(z.folk&&!ROOMS[z.id])for(const f of z.folk){const n=npc(f.d.id),on=!f.on||f.on();if(on&&!n)new Npc(f.d,f.at[0],f.at[1],f.at[2]??0,{y:f.at[3]});else if(!on&&n)n.remove()}
   if(z.id=='heaven'&&G.s.flags.gateOpen)for(const f of SKYFOLK)if(!npc(f.id)){const i=z.isl[f.at[0]],x=i.x+f.at[1],q=i.z+f.at[2];new Npc(f,x,q,Math.atan2(-f.at[1],-f.at[2]))}}
  hooks.step(dt);for(const n of G.npcs.slice())n.update(dt)}
