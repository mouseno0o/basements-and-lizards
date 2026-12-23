// What the three of them say to each other between fights.
import {R,dist2} from './util.js';
import {G} from './core.js';
import {UI} from './ui.js';
const T='Torren',C='Caleen',N='Ren';
const ANY=[
[[C,'What do you call a goblin with a plan?'],[N,'Dead.'],[C,'I was going to say “lost”, but yours is good too.']],
[[C,'I used to be a baker. Couldn’t make enough dough.'],[T,'You were never a baker.'],[C,'We don’t KNOW that!']],
[[T,'Anybody else dream about falling?'],[N,'Every night.'],[C,'Oh good. I thought it was the soup.']],
[[C,'Knock knock.'],[N,'No.']],
[[N,'You hum when you walk.'],[T,'I do not hum.'],[C,'It’s a nice hum. Very marchy.']],
[[C,'If we die, I want my boots buried with me.'],[T,'You hate those boots.'],[C,'Exactly. They’re not getting away with it.']],
[[T,'That statue in Vail. The one in the middle.'],[N,'What about it.'],[T,'…It has my nose.']],
[[C,'What’s a dragon’s favourite day?'],[T,'What?'],[C,'Fry-day.'],[N,'I am going to walk over there now.']],
[[N,'My dagger’s got a chip in it. From something hard. Like a claw.'],[C,'Maybe you stabbed a chicken.'],[N,'That is not what I stabbed.']],
[[T,'We should name the party.'],[C,'The Sons of Vail!'],[N,'I’m not a son.'],[C,'The… Sums of Vail. We do maths.']],
[[C,'How many ribs is normal?'],[N,'Stop counting them.']],
[[T,'I like it out here. Nobody asking for things.'],[C,'Hey Torren, can you hold my—'],[T,'And there it is.']],
[[C,'Do you think lizards know they’re lizards?'],[N,'Do you?']]];
const AT={5:[[[C,'I have sand in places I did not know were places.'],[T,'Drink something.'],[C,'It’s ALSO sand.']],[[N,'Watch the ground. If it ripples, move.']]],7:[[[C,'The floor is lava.'],[N,'The floor is actually lava.'],[C,'That’s what I SAID.']]],8:[[[T,'Did that tree just say my name?'],[N,'They all did.']],[[C,'It’s pretty in here.'],[N,'That’s how it gets you.']]],9:[[[C,'What do you get when you cross a snowman and a vampire?'],[N,'Frostbite.'],[C,'…You KNEW it?!']]],6:[[[T,'Nothing grows here.'],[N,'Nothing wants to.']]]};
const NIGHT=[[[T,'Something’s digging. Over there.'],[C,'Up or down?'],[N,'Up.']],[[C,'I’m not scared of the dark. I’m scared of what’s renting it.']]];
let q=[],t=35,nx=0;const used=new Set();
export const banter=L=>{q=L.slice();nx=0};
export function stepBanter(dt){if(G.test)return;if(q.length){nx-=dt;if(G.combat>0){q=[];return}if(nx<0){const [n,l]=q.shift();UI.bark(n,l);nx=2+l.length*.045}return}const s=G.s;if(G.combat>0||G.boss||s.main<8&&s.main!=1||G.allies.filter(a=>a.pid).length<2)return;t-=dt;if(t>0)return;t=R.range(55,110);const z=G.zone,b=z.id=='world'?z.biome(G.hero.pos.x,G.hero.pos.z):-1;let L=[...ANY];if(AT[b])L=[...AT[b],...AT[b],...L.slice(0,4)];else if(G.sky.isNight()&&R()<.4)L=NIGHT;L=L.filter(x=>!used.has(x));if(!L.length){used.clear();return}const p=R.pick(L);used.add(p);q=p.slice();nx=0}
