// One list of everything worth walking to. The compass, the small map and the big map all read from here.
import {mineRec,MINE} from './mines.js';
import {G} from './core.js';
import {PLACES as P} from './places.js';
import {dist2} from './util.js';
export const HUE={ink:'#efe7d4',boss:'#f08a2c',dungeon:'#e0523c',delve:'#c99a68',way:'#8fd3ff',wild:'#cfc7ae',myst:'#c7a2ff',deed:'#ffcf62',quest:'#ff6f45',pin:'#ffffff',done:'#7f8f86'};
const POI={house:['house','House'],bandit:['swords','Bandit camp'],grave:['ghost','Graves'],nest:['beast','Nest'],way:['way','Waystone'],ruin:['fort','Ruin'],caravan:['wagon','Caravan'],standing:['seal','Standing stones'],wtower:['tower','Watchtower'],shadow:['gate','Shadow Gate'],oasis:['plant','Oasis']};
// what each layer of the map is called, and which points belong to it
export const LAYERS=[['place','Towns and farms','town',HUE.ink],['fight','Bosses and dungeons','skull',HUE.boss],['way','Waystones','way',HUE.way],['wild','Wild places','house',HUE.wild],['myst','Mysteries','what',HUE.myst],['deed','Things to do','trophy',HUE.deed]];
const BEAT={d_water:'serpent',d_skull:'skarr',d_fist:'abomination',d_cosmic:'broodmother',d_silk:'silkmother',d_crypt:'warden',d_belfry:'bat',d_lizard:'titan',frostmere:'frostfang',cinder:'incendius',valorhorn:'valorhorn',ogres:'ogres',castle:'masked',storm:'lightning',landing:'kraken'};
export const beaten=k=>!!G.s.done['b_'+(BEAT[k]||'?')]||!!G.s.done[k];
let all=null;
export const forget=()=>{all=null};
export function points(){if(all)return all;const w=G.zones.world;if(!w||!w.pois)return [];all=[];const S=()=>G.s;
  for(const k in P){const p=P[k];if(p.kind=='lake'||p.kind=='region')continue;const fight=/boss|dungeon|delve/.test(p.kind);all.push({id:k,k,x:p.door?p.door[0]:p.x,z:p.door?p.door[1]:p.z,n:p.n,sub:p.sub,lv:p.lv,kind:p.kind,layer:fight?'fight':'place',icon:p.kind=='boss'?'skull':p.kind=='dungeon'?'gate':p.kind=='delve'?'cave':p.kind=='town'?'town':p.kind=='village'?'house':p.kind=='farm'?'plant':'star',c:p.kind=='boss'?HUE.boss:p.kind=='dungeon'?HUE.dungeon:p.kind=='delve'?HUE.delve:HUE.ink,
    seen:()=>p.hide?!!S().flags.bolts:/town|boss|dungeon/.test(p.kind)||!!S().seen[k],near:()=>!p.hide,done:()=>fight&&beaten(k),go:()=>(p.kind=='town'||p.kind=='village'||k=='hut'||k=='foot')&&!!S().seen[k],pri:{town:0,boss:1,dungeon:2,village:3,farm:4}[p.kind]??4})}
  for(const p of w.pois){const q=POI[p.type]||['diamond',''],way=p.type=='way';all.push({id:p.id,k:p.id,x:p.x,z:p.z,n:p.n||q[1],kind:way?'way':'poi',type:p.type,layer:way?'way':'wild',icon:q[0],c:way?HUE.way:HUE.wild,seen:()=>!!(S().seen[p.id]||S().ways[p.id]),near:()=>p.type!='shadow',done:()=>false,go:()=>way&&!!S().ways[p.id],pri:way?5:7})}
  for(const m of w.sites||[])all.push({id:m.id,k:m.id,x:m.x,z:m.z,n:m.n,sub:m.sub,kind:'myst',layer:'myst',icon:m.icon||'what',c:HUE.myst,seen:()=>!!S().myst?.[m.id],near:()=>!m.quiet,done:()=>S().myst?.[m.id]==2,go:()=>false,pri:6,site:m});
  for(const d of w.deeds||[])all.push({id:d.id,k:d.id,x:d.x,z:d.z,n:d.n,sub:d.sub,kind:'deed',layer:'deed',icon:d.icon,c:HUE.deed,seen:()=>!!S().seen[d.id],near:()=>!d.quiet,done:()=>!!d.done?.(),go:()=>false,pri:6,deed:d});
  for(const m of Object.values(MINE))all.push({id:m.id,k:m.id,x:m.x,z:m.z,n:m.n,sub:'Abandoned mine · level '+m.lv,lv:m.lv,kind:'mine',layer:'wild',icon:'pick',c:HUE.delve,seen:()=>!!mineRec().seen[m.id],near:()=>false,done:()=>false,go:()=>false,pri:6});
  return all}
// what is close enough to feel. Things nobody has found yet come back too, marked new.
export function around(x,z,r,out=[]){out.length=0;for(const p of points()){const d=dist2(p.x,p.z,x,z);if(d>r)continue;const s=p.seen();if(!s&&!(p.near()&&d<150))continue;out.push({p,d,s})}return out}
export const count=layer=>{let a=0,b=0;for(const p of points())if(p.layer==layer){b++;if(layer=='myst'?p.done():layer=='fight'?p.done():layer=='deed'?p.done():p.seen())a++}return [a,b]};
