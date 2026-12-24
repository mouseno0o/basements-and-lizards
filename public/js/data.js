// Every weapon, armour, monster, class and recipe from the Basements & Lizards book.
export const DT={Slashing:'#d8dde6',Piercing:'#e8d8a8',Bludgeoning:'#d0b090',Force:'#a0c8ff',Flame:'#ff8a30',Frost:'#8ae0ff',Lightning:'#ffe860',Thunder:'#c8b0ff',Erose:'#40a8ff',Rough:'#b08a50',Acid:'#a8ff40',Poison:'#70d050',Necrotic:'#a050e0',Radiant:'#fff0a0',Psychic:'#ff70d8'};
export const ST={S:'Strength',D:'Dexterity',W:'Wisdom',I:'Intelligence',C:'Charisma'};
const row=(s,f)=>Object.fromEntries(s.trim().split('\n').map(l=>{const p=l.split('|').map(x=>x.trim());const o=f(p);return [o.id,o]}));
const slug=n=>n.toLowerCase().replace(/[’'.,]/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
// name | kind | dice | type | stat | price | tier | effects | description
const eff=s=>Object.fromEntries((s||'').split(',').filter(Boolean).map(e=>{const [k,v]=e.trim().split(':');return [k,v==null?1:isNaN(v)?v:+v]}));
export const WEAPONS=row(`
Fists|fist|1d4|Bludgeoning|S|0|0||Always with you.
Training Sword|sword|1d4|Slashing|S|2|0||Notched, blunt, loyal.
Shortsword|sword|1d6|Slashing|S|9|1||Normal, everyday, dependable.
Rapier|rapier|1d6|Piercing|D|16|1|speed:1|Finds the gap in the plates.
Katana|sword|1d6|Slashing|S|15|1|stealth:1,crit:5|A single clean stroke.
Longsword|sword|1d8|Slashing|S|15|2|speed:-1,C:1|A knight’s first real blade.
Lance|spear|1d8|Piercing|S|20|2|reach:1|Two metres of bad news.
Claymore|great|1d10|Slashing|S|25|3|speed:-1|Can parry almost anything.
Elven Longlance|spear|1d10|Slashing|S|17|2|speed:-1,ally:1,elven:1|Grants every ally near you confidence.
Miner’s Pickaxe|axe|1d4|Piercing|S|3|1|pick:1,speed:-1|Somebody carved their initials in the handle. Then crossed them out. Breaks copper, coal and iron.
Iron Pickaxe|axe|1d6|Piercing|S|14|1|pick:2,speed:-1|Bites silver, gold and obsidian. Forged for miners.
Obsidian Pickaxe|axe|1d8|Piercing|S|34|3|pick:3|Black, sharp and brittle-looking. It is not brittle. Cuts mithral. Forged for miners.
Mithral Pickaxe|axe|1d10|Piercing|S|90|4|pick:4,speed:1|Light enough to forget you are working. Cuts starmetal. Forged for miners.
Starmetal Pickaxe|axe|1d12|Piercing|S|180|5|pick:5,speed:1,add:Radiant|It hums when there is something in the wall. Forged for miners.
Copper Cleaver|axe|1d6|Slashing|S|8|1|speed:1|Bright as a new coin. Forged from mined ore.
Silver Longsword|sword|1d10|Slashing|S|42|4|undead:1|The dead remember silver. Forged from mined ore.
Gilded Maul|hammer|1d10|Bludgeoning|S|58|4|gold:20,C:1|Vulgar. Effective. Forged from mined ore.
Starfall|great|1d12|Slashing|S|190|5|add:Radiant,crit:8,S:1|It was a falling star. Now it is somebody else’s problem. Forged from mined ore.
Hatchet|axe|1d4|Slashing|D|12|1|speed:1,stealth:1|Light, quick, honest.
Poleaxe|spear|1d10|Piercing|S|24|3|speed:-1,I:1|The three-metre argument.
Double-Headed Harvester|axe|1d8|Slashing|S|13|2||Wheat or wolves, it does not mind.
Battle Axe|greataxe|1d12|Slashing|S|22|3|speed:-1,C:1|Heavy, loud, effective.
Great Axe|greataxe|1d12|Slashing|S|19|3|speed:-2,C:1|You swing it, or it swings you.
Shortbow|bow|1d6|Piercing|D|5|1|speed:1|Quick to draw.
Elven Bow|bow|1d6|Piercing|D|10|2|ally:1,elven:1|Sung out of living elven wood.
Recurve Bow|bow|1d8|Piercing|D|12|2|speed:1|Bends twice, bites once.
Longbow|bow|1d10|Piercing|D|14|2|speed:-1,range:1|Ten metres further than they expect.
Heavy Longbow|bow|1d12|Piercing|D|18|3|speed:-2,range:1|Takes a strong back.
Arcane Shortbow|bow|1d10|Piercing|D|24|4|W:1,add:Force|The arrows hum.
Death’s Drawback|bow|1d10|Piercing|D|30|5|add:Necrotic,shadow:1,void:1|Only the Shadow Compelled can draw it.
Crossbow|xbow|1d10|Piercing|D|14|2|speed:-1|Point, click, regret nothing.
Steel Spire|staff|1d6|Force|W|8|1||A smith’s stave induced with magic.
Warpwood|staff|1d6|Force|W|6|1||The grain moves when you look away.
Obi Stick|staff|1d6|Psychic|W|4|1||It thinks it is funny.
Honed Briarwood|staff|1d6|Force|W|8|1||Thorns kept on for good luck.
Glintstone Staff|staff|1d8|Force|W|14|3||Starlight caught in rock.
Stormcaller’s Stave|staff|1d10|Lightning|W|20|4|chain:1|The sky leans in to listen.
Arcane Staff|staff|1d8|Force|W|16|3||For those who read the footnotes.
Hexblood Channel|staff|1d8|Poison|W|18|3|dot:Poison|Warm to the touch. Always.
Nyx’s Magic Channel|staff|1d12|Necrotic|W|28|5|void:1|Voided. It guides you.
Elven Wood Wand|staff|1d6|Psychic|W|10|2|speed:1,elven:1|Light as a promise.
Wither Staff|staff|1d10|Necrotic|W|25|4|dot:Necrotic|It turns the heart they have to black.
Ashwood Branch|staff|1d6|Rough|W|6|1||Fell from the Ancient Tree. Politely.
Moss Weaver|staff|1d8|Rough|W|12|2|heal:1|Grows back whatever you break.
Watermaul Wand|staff|1d10|Erose|W|18|3|knock:1|A river in a stick.
Hand of Ragnarok|staff|1d12|Flame|W|30|5|dot:Flame|A fist of cooled magma, still angry.
Staff of Youth|staff|1d6|Radiant|I|6|1|heal:1|Your knees feel great.
Balm of Mercy|staff|1d8|Radiant|I|14|2|heal:2|Soft light, hard lesson.
Covenant|mace|1d8|Radiant|I|18|3|heal:1|A promise with weight behind it.
Empathy’s Warhammer|hammer|1d10|Radiant|I|26|4|heal:2|It hurts it as much as it hurts you.
Elven Guitar|lute|1d8|Psychic|I|20|3|ally:1,elven:1|Plays best before a fight.
Dagger|dagger|1d4|Slashing|D|4|1|speed:1|Small. Enough.
Karambit|dagger|1d6|Slashing|D|7|1|stealth:1|A claw for people without claws.
Dual-Edged Dagger|dagger|1d6|Slashing|D|10|2|speed:1|One in each hand.
Yellow Sapphire Dagger|dagger|1d8|Slashing|D|15|3|speed:1,C:1|Pretty enough to lie for.
Lemmon Sapphire Dagger|dagger|1d8|Piercing|D|0|3|speed:1,dragon:1,quest:1|Ren’s late mother gave it to her the day they left. It has tasted Valorhorn.
Psychic Throwing Knife|dagger|1d6|Psychic|D|10|2|stealth:1|It comes back because it misses you.
Harvesters’ Scythe|scythe|1d6|Slashing|S|8|1|reach:1|Classic, heavy, thorough.
Sickle Blade|dagger|1d4|Slashing|D|5|1||Half a scythe, all the attitude.
Elven’s Silver Harvester|scythe|1d6|Slashing|S|16|2|elven:1|Stronger inside The Enchanted.
Gravesinger|scythe|1d12|Slashing|S|24|4|undead:1|It hums for the undead.
Storm Curve|scythe|1d10|Slashing|S|28|5|speed:1,add:Lightning|A bolt, bent and sharpened.
Reaper’s Hook|scythe|1d8|Slashing|S|26|4|add:Necrotic,shadow:1,void:1|Voided. For the Shadow Compelled only.
Mace|mace|1d8|Bludgeoning|S|12|1||The original argument settler.
Morning Star|mace|1d10|Bludgeoning|S|20|3||Rises when you do.
Sledge One|hammer|1d10|Bludgeoning|S|14|2|speed:-1|It was a tool once.
Warhammer|hammer|1d20|Bludgeoning|S|22|4|speed:-2,C:1|Bring it down. Watch it matter.
Oak’s Anvil|hammer|1d12|Bludgeoning|S|30|4|speed:-1,root:1|Roots answer when it strikes the ground.
Steel Gauntlets|fist|1d8|Bludgeoning|S|9|1|speed:1|A handshake, reinforced.
Bo Staff|bo|1d6|Bludgeoning|S|7|1|speed:1|The monk’s straight answer.
Shadow Bladed Gauntlets|fist|1d12|Necrotic|S|26|4|void:1|Knuckles from somewhere darker.
The Blood-Tax|sword|1d10|Slashing|S|42|5|leech:8|Cannot be sheathed until it tastes blood.
Scream|sword|1d10|Slashing|S|40|5|fear:1|Silent. The echo never leaves.
The Heart-Eater|great|1d12|Slashing|S|48|5|leech:6|Grows warm near living things.
Vile|sword|1d8|Slashing|S|34|4|dot:Poison|Grass dies beside it.
The Pale Horse|rapier|1d10|Piercing|D|44|5|dot:Necrotic|An invitation to expire.
The World-Ender|great|2d10|Slashing|S|90|6|knock:1,speed:-2|A shard of a dead planet.
Event Horizon|sword|2d8|Slashing|S|88|6|add:Necrotic,void:1|Looking at it feels like falling.
The Final Verse|sword|2d8|Slashing|S|95|6|crit:15|No sequels. No mercy.
Oblivion|great|2d10|Necrotic|S|92|6|dot:Necrotic|It does not cut. It erases.
The Stardust Shard|sword|2d6|Radiant|S|80|6|add:Frost|Humming with the pressure of deep space.
Ruin|great|1d20|Slashing|S|70|5||It has one purpose.
The God-Buryer|hammer|2d12|Bludgeoning|S|98|6|speed:-2,boss:1|Forged to put immortals in the dirt.
The Iron Tyrant|great|1d20|Piercing|S|66|5|S:1|Demands submission. Mostly from you.
Ashes|sword|1d12|Flame|S|52|5|dot:Flame|Leaves a trail of cold soot.
The Scourge|great|1d12|Slashing|S|50|5|fear:1|Not built for a clean kill.
Abyssal Anchor|greataxe|1d12|Slashing|S|36|4|slow:1|Forged from ship wreckage.
Brine-Bite|axe|1d8|Slashing|D|24|3|dot:Acid|Salt in every wound.
Leviathan’s Rib|greataxe|1d12|Slashing|S|44|5|boss:1|Made for things larger than you.
Riptide|axe|1d10|Slashing|S|28|4|knock:1|Pushes them back out to sea.
Nebula’s Edge|greataxe|1d12|Psychic|S|46|5||Cuts the thought before the bone.
Eclipse|greataxe|1d12|Slashing|S|45|5|rage:1|Stronger the closer you are to the end.
Will-O’-Wisp|axe|1d6|Radiant|D|20|3|speed:1|Glows near secrets.
The Harpooner|xbow|1d12|Piercing|D|28|3|slow:1|Pins them where they stand.
Gale-Force|xbow|1d10|Piercing|D|26|3|knock:1|A brass crank and a grudge.
Star-Spindle|xbow|1d8|Piercing|D|40|5|multi:3,add:Radiant|Three glowing bolts at once.
The Dream-Catcher|xbow|1d10|Psychic|D|38|4|sleep:1|Good night.
Gloom-Bolt|xbow|1d12|Necrotic|D|42|5|void:1|Solid shadow for ammunition.
The Leviathan Tooth|dagger|1d10|Piercing|D|34|4|pierce:1|Slips straight past armour.
Marrow-Sip|dagger|1d8|Necrotic|D|32|4|leech:10|A small sip, on the house.
Night-Stitch|dagger|1d8|Necrotic|D|36|4|root:1|Pins their shadow to the floor.
Mirage Point|dagger|1d8|Psychic|D|30|4|dodge:1|Leaves you behind as a decoy.
The Soul-Reaper|scythe|2d8|Necrotic|S|90|6|leech:8,void:1|The Demon King’s own scythe.
Astral Eclipse|scythe|1d12|Radiant|S|48|5|fear:1|A crescent with stardust behind it.
Hell’s Fang|scythe|1d12|Flame|S|46|5|dot:Flame|Summoned straight from Hell.
Rune Sword|sword|1d8|Force|S|20|3|rune:1|You are the Chosen. Probably.
Seraph’s Longsword|sword|1d12|Radiant|S|60|5|light:1|A Light weapon. It sings at dawn.
Dawnbreaker Maul|hammer|1d20|Radiant|S|66|5|light:1,speed:-1|A Light weapon. Morning, delivered by hand.
Halo Bow|bow|1d12|Radiant|D|62|5|light:1,range:1|A Light weapon. Never seems to miss home.
Cherub’s Needle|dagger|1d10|Radiant|D|56|5|light:1,speed:1|A Light weapon. Cherubs are not gentle.
Lantern of Saints|staff|1d12|Radiant|W|64|5|light:1,heal:2|A Light weapon. Warm in the hand.
Valorhorn Tooth Staff|staff|2d8|Flame|W|0|6|dot:Flame,quest:1|The Masked Warrior’s staff, set with dragon teeth.
Reedcutter|sword|2d6|Slashing|S|110|5|speed:1,crit:6|Pulled out of a stone that was not there last year.
The Foreman|hammer|2d8|Bludgeoning|S|115|5|speed:-1,slow:1|It has never once been asked twice.
Cold Moon|bow|2d6|Frost|D|110|5|range:1,slow:1|Strung with something that used to be a reflection.
Splinter|dagger|2d4|Force|D|105|5|speed:1,crit:12|A twig from the glass tree. It is still ringing.
Harpoon of the Honest Lamp|spear|1d12|Radiant|S|46|4|reach:1|Forged from an old lamp bracket. It only points at true things. Sold in Gullwatch.
Punter’s Pole|bo|1d10|Bludgeoning|S|24|3|reach:1|Four metres of ash. Pushes boats, and people. Sold in Reedmere.
Noon Blade|sword|1d10|Flame|S|52|4|dot:Flame|Left on a roof in Sunwell for forty summers. It has not cooled down.
Stonebreaker|hammer|1d12|Bludgeoning|S|42|4|slow:1|Every hall you have ever liked began with this. Made in Deepstep.
Frostbite|axe|1d10|Frost|D|44|4|slow:1|Last Chimney splits its firewood with it. The firewood complains.
`,p=>({id:slug(p[0]),n:p[0],k:p[1],dice:p[2],t:p[3],st:p[4],price:+p[5],tier:+p[6],fx:eff(p[7]),d:p[8],type:'weapon'}));
export const TWOH={great:1,greataxe:1,spear:1,scythe:1,hammer:1,bow:1,xbow:1,staff:1,bo:1,lute:1};
export const RANGED={bow:1,xbow:1,staff:1,lute:1};
export const NOPARRY={bow:1,xbow:1,dagger:1,lute:1};
// name | weight | AC | price | look | fx | description
export const ARMOURS=row(`
Worn Clothes|light|2|0|cloth||What the fall left you.
Full Leather|light|9|4|leather||Smells like a barn. A tough barn.
Bolted Leather|light|10|6|leather2||Bolts where it counts.
Woven Leather|light|11|8|leather3|D:1|Quiet and supple.
Cloaked Leather|light|11|15|leather3|stealth:2,D:1|Mimic hide and shroud. Nobody saw you.
Plated Assassin Robe|light|12|12|assassin|stealth:2,D:1|Plates under silk.
Furious Helm|light|12|32|fury|S:2|Ares left the rage inside.
Elven Chain|light|10|18|elven|prb:1,D:1|Woven from elven wood.
Rusted Chainmail|medium|12|6|chain0||It was someone’s once.
Rusted Iron Armor|medium|13|8|chain0||Orange is a colour.
Copper Plates|medium|13|10|copper||Shiny for one afternoon.
Chainmail|medium|13|14|chain||Rings on rings on rings.
Iron Chest|medium|14|14|iron||Straight, square, sturdy.
Coldforge Harness|medium|14|22|cold|res:Frost|Never warms up.
Rusted Iron Bolted Plates|heavy|14|10|chain0|speed:-1|Creaks like a door.
Iron Bolted Plates|heavy|15|18|plate|speed:-1|Bolted, riveted, stubborn.
Shadow-Bane Tactical|heavy|15|39|bane|res:Necrotic|Built to walk into the dark.
Ironclad Valkyrie|heavy|15|26|valk|speed:-1,S:1|Wings on the helm, iron on the rest.
Grand King’s Protector|xheavy|16|32|king|speed:-1,C:1|Someone’s crown jewels.
Shadow Stalker’s Shroud|xheavy|16|34|stalker|stealth:2|Heavy as night.
Overworld Vanguard|xheavy|16|60|vanguard|S:1,W:1|First through every gate.
Elysian Ironclad|xheavy|16|48|elysian|C:1,S:1|Polished by better people.
Mithral Armour|xheavy|17|65|mithral|speed:1,stealth:1|Weighs nothing. Forgives everything.
Dragon Scale Mail|boss|17|75|dragon|D:2,S:2,W:2,res:Flame|Three dragons, one coat.
Griffin-Wing Battleguard|boss|17|60|griffin|guard:12|Feathers over bone.
Lightning Tooth Scale Armour|boss|17|65|storm|imm:Lightning,imm2:Thunder,speed:2|Takes lightning like cookies.
Archangel Regalia Unit|boss|17|85|angel|imm:Necrotic,imm2:Psychic,regen:2|Might, resilience, honesty.
Valorhorn Scale Armor|boss|18|95|valor|novuln:1,S:1,D:1|The Apex Dragon, worn.
Hatchling Mail|medium|17|120|dragon|hp:40,res:Flame|Shed scales from the oldest nest. Warm on the inside.
Silverguard Mail|heavy|15|46|silver|res:Necrotic,hp:12|Cold, clean, and hated by anything that crawled out of a grave. Forged from mined ore.
Gilded Aegis|xheavy|16|78|gilded|gold:25,C:1|You will be overcharged everywhere, and you will deserve it. Forged from mined ore.
Starmetal Plate|xheavy|18|210|starmetal|hp:35,S:1,C:1,res:Force|There are perhaps three people alive who own enough of it. Forged from mined ore.
Quarryman’s Harness|heavy|16|46|bane|S:1,hp:15|Rated for falling rocks. Goblins count as falling rocks. Sold in Deepstep.
Road Captain’s Coat|medium|15|42|cold|res:Frost,hp:20|Issued to keep a road open. Nobody ever asked for it back. Sold in Last Chimney.
`,p=>({id:slug(p[0]),n:p[0],w:p[1],ac:+p[2],price:+p[3],look:p[4],fx:eff(p[5]),d:p[6],type:'armour'}));
// relic: name | slot | price | fx | description
export const RELICS=row(`
Lantern of the Unseen Path|hip|40|sense:2|Its flame reveals chests, footprints and hidden doors further away.
Compass of True Desire|hip|35|compass:1|Spins toward the nearest unopened chest.
Cloak of the Whispering Woods|back|45|stealth:3|Dark green leaves and spider silk.
Cloak of the Second Shadow|back|55|dodge:1,stealth:1|Your second shadow takes the first hit.
Ring of the Second Breath|ring|40|breath:1,res:Poison|One more lungful when it matters.
Boots of the Mountain Goat|feet|40|climb:1|Steep slopes are only opinions.
Boots of the Quiet Roof|feet|38|stealth:2|Not one tile will tell on you.
Anchor Boot|feet|30|poise:1|Nothing knocks you back.
Coin of the Silver Tongue|ring|35|C:3|Flip it before you speak.
Skaar’s Skull Necklace|neck|60|leech:4,S:1|The Bone Collector’s favourite piece.
Amulet of the Grumpy Owl|neck|45|W:2|It judges you, and shares what it knows.
Gloves of the Iron Grip|ring|42|S:2|Let go when you decide to.
Spectacles of the Linguist|head|30|I:2|Reads the small print of the world.
Spyglass of Fading Trails|hip|30|sense:1,range:1|Old trails, new light.
Die of Loaded Luck|ring|50|luck:1|Natural 20s come easier.
Pocket Hearthstone|hip|38|regen:1|A warm hearth you can carry.
Bag of Shared Weight|hip|25|sta:20|Somebody else is carrying half.
Hourglass of Borrowed Time|hip|70|slowtime:1|A perfect dodge freezes the world longer.
Bell of Quiet Thresholds|hip|28|stealth:1|Rings only for you.
Seraph’s Halo|head|90|C:1,light:1,regen:1|A small ring of morning.
Horn of the Valorhorn|head|100|dragon:1,S:2|A splinter of the cracked horn.
Antlers of the Old Leshy|head|55|W:1,heal:1|They bloom in spring.
Mask of the Traveler|head|80|D:2,crit:5|You know whose face was under it.
Rider’s Cup Buckle|hip|60|speed:3,sta:20|Four cups, melted down. Rattles at a gallop.
Bullseye Charm|ring|60|range:2,crit:4|A single straw, dipped in gold.
Comet Anklets|feet|64|speed:4,sta:30|The light gave up chasing you.
Pit Champion’s Belt|hip|70|S:2,hp:30|Too big for anybody. That is the point.
Bounty Hunter’s Scarf|neck|66|crit:4,gold:20|Ten notches along the hem.
Angler’s Lucky Hat|head|58|W:1,luck:1,regen:1|The hooks are decorative. Mostly.
Cartographer’s Ring|ring|62|sense:2,loot:15|It always points a little to the left of home.
Star in a Jar|hip|120|magic:15,sense:1,luck:1,light:1|It fell for you. Keep the lid on.
Pallid Crown|head|95|W:2,void:1|The Demon King will want it back.
Feather of the Archangel|neck|85|res:Necrotic,C:1|Weightless. So are you, almost.
Key of Nowhere|hip|120|dodge:1,speed:3,crit:5|It opens one door, and you have already been through it.
Whalesong Boots|feet|120|speed:4,climb:1,sta:20|You can walk up anything. A whale did.
Pip of the First Tree|neck|120|hp:40,regen:1,healing:20|Plant it and you will have somewhere to come back to.
Eye of the Deep|neck|120|S:2,W:2,sense:1|A black pearl as big as a fist. Now and then it blinks.
Fathom’s Grip|ring|95|S:2,sta:20,luck:1|A sucker ring. It does not come off. You have stopped minding.
Crown That Waits|head|130|C:2,S:1,gold:25,luck:1|It fits you. It has never fitted anybody.
Lantern of Everybody|hip|130|magic:18,sense:2,light:1|One light for each person who ever got home.
Map With No Edges|ring|160|speed:3,sense:3,loot:25,luck:1|Folded very small. Do not unfold it indoors.
Kite-Silk Cloak|back|54|speed:2,dodge:1|It wants to be up. Sold in Gullwatch.
Gull-Feather Cap|head|44|D:1,sta:10|Bribery, mostly. Sold in Gullwatch.
Frog-Skin Boots|feet|46|speed:2,res:Poison|No frogs were harmed. They leave them lying about. Sold in Reedmere.
Eelskin Gloves|ring|44|twice:7|Everything slips a little. Sold in Reedmere.
Shade Shawl|neck|46|res:Flame,sta:15|Woven at noon, in the dark. Sold in Sunwell.
Sun-Glass Spectacles|head|48|crit:6|You see the gap in everything. Sold in Sunwell.
Third-Best Ruby|ring|50|magic:8,C:1|Honestly labelled. Sold in Deepstep.
Ember in a Tin|hip|46|regen:1,res:Frost|One log from the last chimney. Do not open it. Sold in Last Chimney.
`,p=>({id:slug(p[0]),n:p[0],slot:p[1],price:+p[2],fx:eff(p[3]),d:p[4],type:'relic'}));
export const POTIONS=row(`
Draught of Swift Mending|6|heal:.45|Heals 45% of your health.
Flash Potion|7|flash:1|Blinds and stuns everything near you.
Casino Potion|6|casino:1|Roll a d20. Anything can happen.
Ares’s Gift|12|rage:20|+40% damage for 20 seconds.
Bottle Breeze|8|haste:20|Faster feet and endless stamina for 20 seconds.
Stoneskin Paste|14|stone:25|Halves the damage you take for 25 seconds.
Draught of Iron Stomach|6|clean:1|Cures and prevents poison and burning.
Peppermint Wake-Up Snuff|5|mana:.6|Restores 60% of your mana.
Tonic of Steady Hands|10|steady:30|More critical hits for 30 seconds.
Bottled Whisper|15|sane:1|Restores sanity in the Shadow Realm.
Cider No. Seventeen|10|rage:30|+40% damage for 30 seconds. The good one, according to Russet.
Cider No. Twenty-Two|10|stone:35|Halves the damage you take for 35 seconds. The good one, according to Bramley.
Pippin Pie|11|heal:.75|Heals 75% of your health. Peeled. Do not ask.
`,p=>({id:slug(p[0]),n:p[0],price:+p[1],fx:eff(p[2]),d:p[3],type:'potion'}));
export const MATS=row(`
Leather Scraps|1|#8a5a34
Metal Scraps|2|#8a8f98
Bolt|2|#b8bcc4
Coal|1|#4a4850
Copper Ore|1|#d08048
Iron Ore|2|#b07860
Silver Ore|5|#dfe6f0
Gold Ore|9|#f2bd3c
Mithral Ore|24|#a8f4ff
Starmetal Ore|50|#c090ff
Copper Ingot|3|#d08850
Silver Ingot|12|#e4eaf4
Gold Ingot|21|#ffd050
Starmetal Ingot|120|#c8a0ff
Arrow|1|#c8b088
Iron Ingot|4|#a8adb8
Overworked Iron|6|#5a6070
Iron Plate|5|#9aa2b0
Jagged Obsidian|5|#2a2438
Overworked Obsidian Bolt|10|#4a3a68
Coldforge Iron|10|#90d0f0
Magma Shapure|6|#ff6a30
Orichalcum|12|#e0a040
Silk|2|#f0f0f4
Elven Wood|4|#7ac08a
Twig|1|#8a6a44
Shrouded Substrate|6|#6a3a90
Mimic Hide|6|#7a4a30
Dead Flesh|2|#7a8a5a
Bonez|1|#e8e0c8
Spider Eye|3|#c03a5a
Tooth|3|#f0ead8
Crawler Scale|4|#c09a60
Tusk|10|#f0e4c8
Behemoth Hide|12|#7a6a5a
Eagle Feather|2|#c8a070
Talon|3|#3a3230
Ghoul Tongue|3|#a04a5a
Banana Tooth|4|#f0d860
Lightning Tooth Scale|20|#ffe860
Incendius Wing-Leather|20|#e0502a
Frost Fang Scale|20|#90d8f0
Griffin Feather|15|#d8b070
Eternity Bone|50|#d0f0ff
Mithral Iron|45|#d8f0f0
Valorhorn Scale|35|#c02a2a
Dragon Scale|15|#d06a3a
Frefant Metal|30|#70e0d0
Rune Shard|14|#80a0ff
Bag of Coins|0|#f0c040
Apple|1|#d03a2a
Bread|2|#d0a060
Roast Leg|4|#a0602a
Fish|2|#90b0c0
Corn|1|#f0c040
Cabbage|1|#8ac070
Pumpkin|3|#e08020
Seeds|1|#4a4038
`,p=>({id:slug(p[0]),n:p[0],price:+p[1],c:p[2],type:/^(Apple|Bread|Roast Leg|Fish|Corn|Cabbage|Pumpkin|Seeds)$/.test(p[0])?'food':'mat'}));
export const FOOD={apple:8,bread:14,roast_leg:28,fish:12,corn:10,cabbage:9,pumpkin:18,seeds:6};
export const ITEMS={...WEAPONS,...ARMOURS,...RELICS,...POTIONS,...MATS};
for(const k in ITEMS)ITEMS[k].id=k;
// out | qty | coins | materials
export const RECIPES=`
Bolted Leather|1|10|Leather Scraps:4,Bolt:2,Metal Scraps:1
Cloaked Leather|1|15|Mimic Hide:1,Leather Scraps:3,Shrouded Substrate:1
Furious Helm|1|32|Iron Ingot:2,Tusk:2
Plated Assassin Robe|1|10|Leather Scraps:4,Metal Scraps:3
Elven Chain|1|8|Elven Wood:2
Chainmail|1|14|Metal Scraps:5,Bolt:2
Iron Chest|1|14|Metal Scraps:4,Bolt:3
Coldforge Harness|1|22|Metal Scraps:4,Bolt:2,Coldforge Iron:1
Iron Bolted Plates|1|18|Iron Ingot:3,Iron Plate:2,Bolt:4
Shadow-Bane Tactical|1|39|Iron Ingot:4,Iron Plate:2,Leather Scraps:1,Mimic Hide:1,Shrouded Substrate:1
Shadow Stalker’s Shroud|1|29|Iron Ingot:3,Iron Plate:1,Mimic Hide:1,Shrouded Substrate:1
Overworld Vanguard|1|60|Mithral Iron:3,Eternity Bone:1,Shrouded Substrate:2
Mithral Armour|1|65|Eternity Bone:4,Overworked Iron:1,Shrouded Substrate:1
Dragon Scale Mail|1|62|Lightning Tooth Scale:1,Incendius Wing-Leather:1,Frost Fang Scale:1,Overworked Iron:1
Griffin-Wing Battleguard|1|46|Griffin Feather:2,Talon:2,Iron Ingot:1,Leather Scraps:2,Bolt:2
Lightning Tooth Scale Armour|1|62|Lightning Tooth Scale:3,Overworked Obsidian Bolt:2
Valorhorn Scale Armor|1|90|Valorhorn Scale:3,Overworked Obsidian Bolt:2,Overworked Iron:1
Shortsword|1|9|Metal Scraps:2,Iron Ingot:1,Leather Scraps:1
Katana|1|15|Iron Ingot:3,Overworked Iron:1,Leather Scraps:1
Elven Longlance|1|17|Iron Ingot:1,Leather Scraps:1,Elven Wood:3
Battle Axe|1|22|Iron Ingot:4,Overworked Iron:1,Bolt:1,Leather Scraps:2
Elven Bow|1|10|Elven Wood:2,Silk:1
Shortbow|1|3|Twig:1,Silk:1
Longbow|1|6|Iron Ingot:1,Silk:1
Steel Spire|1|14|Iron Ingot:3,Metal Scraps:1
Dagger|1|10|Iron Ingot:2,Metal Scraps:1
Karambit|1|5|Iron Ingot:1,Leather Scraps:1
Warhammer|1|16|Overworked Iron:4,Metal Scraps:3,Leather Scraps:2
Claymore|1|24|Iron Ingot:4,Frefant Metal:1,Leather Scraps:2
Morning Star|1|18|Iron Ingot:3,Frefant Metal:1
Ruin|1|60|Frefant Metal:1,Overworked Obsidian Bolt:2,Dragon Scale:2
Hand of Ragnarok|1|40|Magma Shapure:3,Incendius Wing-Leather:1
The Stardust Shard|1|80|Mithral Iron:1,Rune Shard:4,Frefant Metal:1
Iron Ingot|1|4|Metal Scraps:2
Iron Ingot|1|1|Iron Ore:2,Coal:1
Copper Ingot|1|1|Copper Ore:2,Coal:1
Silver Ingot|1|3|Silver Ore:2,Coal:1
Gold Ingot|1|5|Gold Ore:2,Coal:1
Mithral Iron|1|10|Mithral Ore:2,Coal:2
Starmetal Ingot|1|20|Starmetal Ore:2,Coal:3
Iron Pickaxe|1|5|Iron Ingot:3,Twig:1
Obsidian Pickaxe|1|14|Jagged Obsidian:3,Iron Ingot:2,Leather Scraps:1
Mithral Pickaxe|1|35|Mithral Iron:2,Gold Ingot:1
Starmetal Pickaxe|1|80|Starmetal Ingot:1,Mithral Iron:1
Copper Cleaver|1|4|Copper Ingot:2,Leather Scraps:1
Silver Longsword|1|20|Silver Ingot:3,Leather Scraps:1
Gilded Maul|1|28|Gold Ingot:3,Iron Ingot:2
Starfall|1|90|Starmetal Ingot:2,Gold Ingot:1
Copper Plates|1|5|Copper Ingot:4,Leather Scraps:1
Silverguard Mail|1|24|Silver Ingot:4,Leather Scraps:2
Gilded Aegis|1|36|Gold Ingot:4,Iron Plate:2
Starmetal Plate|1|120|Starmetal Ingot:3,Mithral Iron:2
Overworked Iron|1|2|Iron Ingot:1
Iron Plate|1|4|Iron Ingot:1
Bolt|2|2|Iron Ingot:1
Overworked Obsidian Bolt|1|8|Jagged Obsidian:1
Draught of Swift Mending|1|2|Spider Eye:1,Twig:1
Flash Potion|1|3|Magma Shapure:1,Twig:1
Stoneskin Paste|1|5|Crawler Scale:2,Bonez:2
Ares’s Gift|1|5|Tusk:1,Ghoul Tongue:1
`.trim().split('\n').map(l=>{const [a,q,c,m]=l.split('|');return {out:slug(a),q:+q,cost:+c,m:m.split(',').map(x=>{const [n,k]=x.split(':');return [slug(n),+k]})}});
// ---- spells and arts -----------------------------------------------------------------------------
// id | name | kind | cost | dice | type | radius/range | duration | text
export const SPELLS=row(`
Basic Cast|bolt|1|1d6|Force|1.2|0|A quick bolt of raw force.
Chain Lightning|chain|4|1d10|Lightning|11|0|Leaps between up to four enemies.
Fireball|bolt|2|1d12|Flame|3.6|0|Explodes and sets things alight.
Blessing of Frostfire|ward|2|0|Frost|0|18|You and allies take half Flame and Frost damage, and a little less of the rest.
Fury of Honor|ward|4|0|Psychic|0|20|All spell damage is dulled for the whole party.
Arcane Stop|stop|4|0|Force|18|5|Time stops for everyone but you.
Haunt|curse|3|1d8|Psychic|3|8|The target stumbles, hits weaker and takes more damage.
Poison Salvo|bolt|2|1d6|Acid|3|8|A volley that keeps eating at them.
Hexblood Brew|might|3|0|Necrotic|0|14|Drink. Every weapon obeys you.
Chaos Hail|rain|3|1d10|Necrotic|5.5|4|Frost and necrotic hail hammers an area.
Pitfall|trap|4|2d8|Piercing|3.2|12|The ground opens under the next thing that steps on it.
Cloudkill|cloud|4|1d8|Acid|5|7|A deadly cloud that stays.
Crown of Madness|mad|3|0|Psychic|14|9|The target turns on its friends.
Bless|bless|2|0|Radiant|0|12|Heals the party a little and sharpens every blade.
Life Force Barter|drain|4|2d6|Radiant|14|0|Take their health. Keep it.
Words of Radiance|nova|3|2d6|Radiant|7|0|A burst of holy light. Heals allies inside it.
Song of the Swamp|might|3|0|Thunder|0|16|Everyone hits harder. Nobody can be haunted.
Menders’ Song|regen|2|0|Radiant|0|14|The party heals over time.
Spirits Talk|summon|3|1d8|Force|0|22|Three spirits fight beside you.
Words Have Power|bolt|4|4d8|Psychic|3|6|You speak. They break.
Raised Ground|wall|2|1d8|Rough|4|7|Stone teeth burst up in a line.
Entangle|rootz|3|1d6|Rough|6|5|Roots and vines hold everything in place.
Dream Jump|curse|3|1d10|Psychic|3|9|Nightmares for them, sweet dreams for you.
Sleeper|sleep|2|0|Psychic|6|7|Everything near the target falls asleep.
Elementals|multi|4|1d10|Flame|12|0|Fire, water, stone and thunder, all at once.
WaterWall|nova|3|1d10|Erose|7|0|A ring of water throws enemies back.
Tidal Protect|stone|3|0|Erose|0|9|Tide armour soaks nearly all damage.
Skyfall|meteor|4|6d8|Bludgeoning|7|0|Pull the moon down on their heads.
Singe|cone|2|1d6|Flame|5|5|Keeps burning.
Flamethrower|cone|3|2d8|Flame|8|3|A long breath of fire.
Meteor Shower|rain|4|2d10|Flame|8|5|A rift opens. It rains rocks.
Phantom Step|blink|2|1d8|Necrotic|11|0|Dissolve, and arrive somewhere worse for them.
Devil’s Mend|heal|2|2d8|Necrotic|0|0|A big heal with a small price.
Shadow Cleave|cleave|3|3d8|Necrotic|4.4|0|A crescent of night.
Volley|rain|3|1d10|Piercing|5|2.6|Arrows blot out the sun for a moment.
Triple Shot|fan|2|1d10|Piercing|20|0|Three arrows, one breath.
Can’t Hit What You Can’t See|vanish|3|0|Force|0|7|Vanish. Your next hit is critical.
Battle Cry|might|2|0|Thunder|0|14|AR AR ER AR AHHHHH! Damage up, enemies stagger.
Whirlwind|nova|3|2d8|Slashing|4.4|0|Everything around you regrets it.
Echo Step|blink|2|1d10|Force|10|0|Your echo cuts through and you follow.
Judgement|meteor|4|4d8|Radiant|5|0|A blade of light falls from the sky.
Between the Bonez|cleave|2|2d6|Bludgeoning|3|0|A single strike that stuns.
Dragon’s Breath|cone|3|2d6|Flame|9|3|Flame, lightning, frost. Your pick was all of them.
Inner Peace|heal|2|2d6|Radiant|0|0|Breathe. Better.
Knife Fan|fan|2|1d8|Piercing|14|0|Five knives, all at once.
Smoke & Vanish|vanish|2|0|Force|0|8|Gone. The next strike lands from behind.
Fire Inferno|cloud|3|1d8|Flame|4.5|7|A burning circle around your target.
Raise the Graveyard|summon|3|1d6|Necrotic|0|20|The dead owe you a favour.
Moon’s Blessing|bless|2|0|Erose|0|14|Healing moonlight on the party.
`,p=>({id:slug(p[0]),n:p[0],k:p[1],cost:+p[2],dice:p[3],t:p[4],r:+p[5],dur:+p[6],d:p[7]}));
const sp=(...n)=>n.map(x=>{const [a,l]=x.split('@');return [slug(a),+(l||1)]});
// ---- classes ---------------------------------------------------------------------------------------
export const CLASSES={
 archer:{n:'Archer',icon:'bow',res:'mana',c:'#5a8a4a',d:'Keeps their distance and never wastes an arrow.',hp:20,s:[-1,3,2,0,1],sta:80,spd:1,stealth:1,vul:['Bludgeoning'],w:['shortbow','dagger'],prof:['bow','xbow','dagger'],sp:sp('Triple Shot@1','Volley@3','Can’t Hit What You Can’t See@6'),up:['sniper'],shadow:'nyx',
  sub:{open_hand:['Open Hand','10% chance to strike twice.',{D:1,twice:10,speed:1}],scout:['Scout','Fast feet, sharp eyes.',{D:2,I:1,speed:1}],gunslinger:['Gunslinger','Wild West: arrows fly faster.',{D:2,haste:12}],phantom:['Phantom','+20% damage from stealth.',{D:3,stealth:2}]}},
 swordsman:{n:'Swordsman',icon:'sword',res:'mana',c:'#a8442e',d:'First in, last out, loudest throughout.',hp:30,s:[3,1,0,-1,3],sta:100,spd:0,stealth:0,vul:['Piercing'],resist:['Slashing'],w:['shortsword','mace'],prof:['sword','great','greataxe','axe','mace','hammer','spear','rapier'],sp:sp('Battle Cry@1','Whirlwind@3','Echo Step@6'),up:['knight','paladin'],
  sub:{juggernaut:['Juggernaut','+25 health, heavier hits, slower feet.',{S:2,hp:25,speed:-1}],samurai:['Samurai','+8% critical chance.',{S:1,D:1,W:1,crit:8}],totem:['Totem Warrior','Never Back Down: rise once per fight.',{S:1,revive:1}],eldritch:['Eldritch Knight','You are Shadow Consistent.',{S:1,W:1,shadow:1}]}},
 mage:{n:'Mage',icon:'staff',res:'mana',c:'#5a4ab8',d:'Small, fragile and terrifying.',hp:22,s:[-2,2,4,2,-2],sta:60,spd:0,stealth:0,vul:['Bludgeoning','Flame'],w:['warpwood','dagger'],prof:['staff'],sp:sp('Basic Cast@1','Fireball@2','Chain Lightning@4'),up:['sorcerer','witch'],shadow:'darkmage',
  sub:{pyromancer:['Pyromancer','Learn Fire Inferno. Flame hits harder.',{W:1,boost:'Flame',learn:'fire_inferno'}],undead:['The Undead','Learn Raise the Graveyard.',{learn:'raise_the_graveyard',guard:6}],storm:['Storm Sorcery','Lightning hits harder.',{D:2,I:1,boost:'Lightning'}],divine:['Divine Soul','Glancing hits are rerolled.',{W:2,reroll:1}]}},
 monk:{n:'Monk',icon:'fist',res:'zen',c:'#d08a2a',d:'Hits build Zen. Zen builds problems for others.',hp:25,s:[2,2,3,-2,-2],sta:110,spd:1,stealth:0,resist:['Bludgeoning'],w:['steel_gauntlets','bo_staff'],prof:['fist','bo'],sp:sp('Between the Bonez@1','Inner Peace@3','Dragon’s Breath@6'),up:['drunken','kensei'],shadow:'crawler',
  sub:{draconic:['Draconic Bloodline','Scale armour against flame, frost and lightning.',{S:1,guard:5,res:'Flame',res2:'Frost'}],longdeath:['Long Death','Kills restore health.',{S:1,killheal:8}],bully:['Bully','Locker Shove: hits push people around.',{S:3,knock:1}],focus:['Focus Point','Zen builds faster.',{D:1,W:2,zen:1}]}},
 cleric:{n:'Cleric',icon:'holy',res:'mana',c:'#e8d8a0',d:'Heals friends, hurts everyone else, jokes throughout.',hp:20,s:[-3,2,-2,3,1],sta:90,spd:1,stealth:0,vul:['Slashing','Necrotic'],w:['staff_of_youth','mace'],prof:['staff','mace','hammer','lute'],sp:sp('Bless@1','Life Force Barter@2','Words of Radiance@5'),up:['priest','bard'],
  sub:{life:['Life Domain','Healing is 35% stronger.',{D:1,healing:35}],spirits:['Spirits','+1 speed, silver tongue.',{C:2,speed:1}],valor:['Valor','Daddy’s Rich: twice the coins.',{gold:100}],soul:['Soul Stealer','Hits steal a little health.',{leech:4}]}},
 rogue:{n:'Rogue',icon:'dagger',res:'mana',c:'#3a3a48',d:'You will not see Ren coming. That is the point.',hp:18,s:[0,3,-1,2,0],sta:140,spd:1,stealth:3,vul:['Necrotic'],w:['dagger','rapier'],prof:['dagger','rapier','sword','xbow'],sp:sp('Smoke & Vanish@1','Knife Fan@2','Shadow Cleave@7'),up:['assassin'],shadow:'monarch',
  sub:{phantom:['Phantom','Perfect dodges come easier.',{D:3,dodge:1,stealth:2}],soulknife:['Soulknife','Every kill sharpens the knife.',{grow:1}],mastermind:['Mastermind','+3 Intelligence, more loot.',{I:3,loot:20}],swash:['Swashbuckler','+15% speed in a fight.',{D:1,speed:1,C:1}]}},
 druid:{n:'Druid',icon:'leaf',res:'mana',c:'#4a7a3a',d:'The forest sends its regards.',hp:20,s:[-2,2,3,-2,2],sta:80,spd:0,stealth:0,vul:['Slashing'],resist:['Rough'],w:['ashwood_branch','sickle_blade'],prof:['staff','hammer','scythe'],sp:sp('Raised Ground@1','Entangle@3','Moon’s Blessing@5'),up:['dream','elemental'],shadow:'stalker',
  sub:{alchemist:['Alchemist','Potions last longer; crafting sometimes returns materials.',{craft:25,potion:50}],land:['Land Circle','Stone Plating: take 10% less damage.',{guard:10}],bear:['Animal Circle: Bear','+15% melee damage, +15 health.',{S:3,hp:15}],wolf:['Animal Circle: Wolf','Stronger with friends beside you.',{pack:6,stealth:2}]}}};
// tier 2, tier 3 and shadow upgrades: name, from, health bonus (doc x5), stat changes, new spells, look, text
export const UPGRADES={
 sniper:{n:'Sniper',of:'archer',t:2,hp:25,add:{D:2,W:1,range:1,crit:6},sp:sp('Volley@1'),c:'#4a6a5a',d:'+3 stealth beyond ten metres. Arrows hit far harder.'},nyx:{n:'Nyx’s Arch Bowsman',of:'archer',t:3,shadow:1,hp:15,add:{S:2,D:1,W:1,stealth:2,crit:6},sp:sp('Phantom Step@1','Chaos Hail@1'),c:'#3a2a5a',res:['Psychic'],imm:['Necrotic'],vul:['Radiant'],d:'The night holds the bow with you.'},
 knight:{n:'Knight',of:'swordsman',t:2,hp:20,add:{S:1,D:1,W:1,guard:6},sp:sp('Judgement@1'),c:'#7a8090',up:'royal',d:'Takes the killing blow for a friend. Steel and patience.'},paladin:{n:'Paladin',of:'swordsman',t:2,hp:35,add:{S:2,C:1,healing:15},sp:sp('Judgement@1','Bless@1'),c:'#d8c070',up:'crusader',d:'Radiant judgement in heavy boots.'},
 royal:{n:'Royal Guard',of:'swordsman',t:3,hp:25,add:{S:2,D:1,guard:8},sp:sp('Fury of Honor@1'),res:['Piercing'],c:'#a03a3a',d:'The wall that walks.'},crusader:{n:'Crusader',of:'swordsman',t:3,hp:45,add:{S:3,crit:5},sp:sp('Words of Radiance@1'),res:['Piercing'],c:'#f0e0b0',d:'+Damage against people who had it coming.'},
 sorcerer:{n:'Sorcerer',of:'mage',t:2,hp:15,add:{W:2,I:1},sp:sp('Blessing of Frostfire@1','Skyfall@1'),res:['Force'],c:'#3a6ac8',up:'supreme',d:'Victory Barrier: every kill shields you for a moment.'},witch:{n:'Witch',of:'mage',t:2,hp:20,add:{W:1,C:3},sp:sp('Haunt@1','Poison Salvo@1'),res:['Acid','Poison'],c:'#5a3a6a',up:'hexblood',d:'Curses, poisons and better hats.'},
 supreme:{n:'Arcane Supreme Sorcerer',of:'mage',t:3,hp:15,add:{W:2,I:2,D:1},sp:sp('Arcane Stop@1','Meteor Shower@1'),res:['Force'],c:'#2a4ae0',d:'Take a second. Take all of them.'},hexblood:{n:'Hexblood Master',of:'mage',t:3,hp:20,add:{W:2,I:1,C:2,leech:3},sp:sp('Hexblood Brew@1','Cloudkill@1'),c:'#8a1a3a',d:'Every kill is an ingredient.'},
 darkmage:{n:'Dark Mage',of:'mage',t:3,shadow:1,hp:25,add:{S:2,D:1,W:2},sp:sp('Chaos Hail@1','Pitfall@1','Crown of Madness@1','Cloudkill@1'),imm:['Necrotic'],vul:['Radiant'],c:'#2a1a3a',d:'Necrotic magic, doubled in the Shadow Realm.'},
 drunken:{n:'Drunken Master',of:'monk',t:2,hp:20,add:{S:2,C:2,twice:8},sp:sp('Whirlwind@1'),imm:['Poison','Frost'],c:'#b06a2a',d:'They cannot predict you. Neither can you.'},kensei:{n:'Kensei',of:'monk',t:2,hp:15,add:{S:1,D:2,W:1,speed:1},sp:sp('Echo Step@1'),res:['Psychic'],c:'#c8c8d0',d:'The weapon is a sentence. You are the full stop.'},
 crawler:{n:'Shadow Crawler',of:'monk',t:3,shadow:1,hp:20,add:{S:2,D:2,I:2,stealth:2},sp:sp('Phantom Step@1','Shadow Cleave@1'),c:'#3a2a4a',d:'Fists from the wrong side of the wall.'},
 priest:{n:'Priest',of:'cleric',t:2,hp:15,add:{I:2,C:1,healing:25},sp:sp('Menders’ Song@1','Judgement@1'),imm:['Radiant'],c:'#fff4d0',d:'Nullifies the unclean. Heals the rest.'},bard:{n:'Bard',of:'cleric',t:2,hp:20,add:{I:1,C:2,S:1},sp:sp('Song of the Swamp@1','Menders’ Song@1'),c:'#c86a9a',up:'talker',d:'Comes with a soundtrack.'},
 talker:{n:'Spirit Talker Bard',of:'cleric',t:3,hp:20,add:{I:2,C:2},sp:sp('Spirits Talk@1','Words Have Power@1'),res:['Psychic'],c:'#8ad0c8',d:'The dead love an encore.'},
 assassin:{n:'Assassin',of:'rogue',t:2,hp:15,add:{S:1,D:2,W:1,stealth:1,crit:8,speed:1},sp:sp('Night Pin@1','Can’t Hit What You Can’t See@1').filter(x=>SPELLS[x[0]]),c:'#2a2a34',d:'A brutal apprenticeship, survived.'},monarch:{n:'Shadow Monarch',of:'rogue',t:3,shadow:1,hp:20,add:{S:2,D:1,C:2,stealth:2,crit:5},sp:sp('Phantom Step@1','Shadow Cleave@1','Raise the Graveyard@1'),imm:['Necrotic'],vul:['Radiant'],c:'#1a1030',d:'Arise.'},
 dream:{n:'Dream Weaver',of:'druid',t:2,hp:15,add:{W:1,I:2,C:1},sp:sp('Dream Jump@1','Sleeper@1'),res:['Psychic'],c:'#9a7ac8',d:'They were tired anyway.'},elemental:{n:'Elemental Apprentice',of:'druid',t:2,hp:15,add:{W:1,S:1},sp:sp('Elementals@1'),res:['Flame','Erose','Rough'],c:'#3aa08a',up:'flint',up2:'seawraith',d:'Four elements, one stick.'},
 flint:{n:'Flintstone Druid',of:'druid',t:3,hp:20,add:{S:4,I:3},sp:sp('Flamethrower@1','Meteor Shower@1','Fireball@1'),imm:['Flame'],res:['Frost'],vul:['Erose'],c:'#e0602a',d:'The mountain’s temper.'},seawraith:{n:'Sea Wraith Druid',of:'druid',t:3,hp:15,add:{W:2,C:2},sp:sp('WaterWall@1','Tidal Protect@1','Skyfall@1'),imm:['Erose'],res:['Flame','Rough','Thunder'],vul:['Lightning'],c:'#2a7ab0',d:'The tide keeps its promises.'},
 stalker:{n:'Shadow Stalker',of:'druid',t:3,shadow:1,hp:20,add:{S:3,W:1,C:2,stealth:2},sp:sp('Phantom Step@1','Devil’s Mend@1','Shadow Cleave@1'),imm:['Necrotic'],vul:['Radiant'],c:'#24382a',d:'The forest has a back door.'}};
export const RACES={human:{n:'Human',r:'1–10',d:'Nothing special, my friend. And I meant NOTHING special.',fx:{}},dwarven:{n:'Dwarven',r:'11–13',d:'+10 health, resists Rough, Flame and Frost, heavy weapon and armour mastery. Slower, worse at magic.',fx:{hp:10,S:1,I:1,res:'Rough',res2:'Flame',res3:'Frost',heavy:1,speed:-1,stealth:-2,C:-2,magic:-15}},
 elven:{n:'Elven',r:'14–16',d:'Faster, dodges better, gifted with magic. Fragile.',fx:{hp:-15,D:1,speed:1,dodge:1,magic:12,melee:-5}},demon:{n:'Demon',r:'17–18',d:'Shadow Compelled. Necrotic, poison and psychic attacks burn brighter. Heaven will not have you.',fx:{shadow:1,res:'Flame',imm:'Necrotic',vul:'Radiant',stealth:2,C:-2,boost:'Necrotic',boost2:'Psychic',boost3:'Poison'}},
 angel:{n:'Angel',r:'19–20',d:'Radiance, lightning and flame hit harder, healing is stronger. The Shadow Realm refuses you.',fx:{imm:'Radiant',res:'Psychic',vul:'Necrotic',C:2,healing:20,boost:'Radiant',boost2:'Lightning',boost3:'Flame',heaven:1}}};
export const raceOf=r=>r<=10?'human':r<=13?'dwarven':r<=16?'elven':r<=18?'demon':'angel';
// ---- monsters: health and dice are the book's; 'kit' is the real-time move set ----------------------
export const MOBS={
 wolf:{n:'Wolf',hp:15,xp:8,sp:6.4,at:[['bite','1d6','Piercing'],['wpounce','1d8','Piercing']],drop:[['leather_scraps',.8],['tooth',.6]],lore:'One is a warning. Five is a decision they already made.'},
 arcwolf:{n:'Snow Wolf',hp:20,xp:13,sp:6.6,at:[['bite','1d6+1','Piercing'],['wpounce','1d8+1','Piercing']],res:['Frost'],vul:['Flame'],drop:[['leather_scraps',.9],['tooth',.6]],lore:'You will see the eyes first. Then you will see the other eyes.'},
 jackal:{n:'Dune Jackal',hp:10,xp:7,sp:6.4,at:[['bite','1d4+1','Piercing']],drop:[['leather_scraps',.6],['tooth',.5]],lore:'Laughs at its own jokes. Nobody else is left to.'},
 bear:{n:'Brown Bear',hp:44,xp:30,sp:5,at:[['bite','1d8+2','Piercing'],['smash','1d10+2','Slashing'],['charge','1d8+2','Bludgeoning']],poise:4,big:1,drop:[['leather_scraps',1],['roast_leg',.8],['tooth',.8]],lore:'It was here first. It has been very patient about it.'},
 polar:{n:'White Bear',hp:54,xp:40,sp:5.2,at:[['bite','1d10+2','Piercing'],['smash','1d12+2','Slashing'],['charge','1d10+2','Bludgeoning']],res:['Frost'],vul:['Flame'],poise:5,big:1,drop:[['leather_scraps',1],['roast_leg',.8],['tooth',.8]],lore:'If you can see its nose, that is all you were ever going to see.'},
 boar:{n:'Wild Boar',hp:20,xp:11,sp:5.4,at:[['bite','1d6','Piercing'],['charge','1d8','Piercing']],poise:2,drop:[['roast_leg',.9],['tusk',.25],['leather_scraps',.5]],lore:'All shoulder, no brakes.'},
 bison:{n:'Bison',hp:40,xp:22,sp:5,at:[['charge','1d10+2','Bludgeoning'],['smash','1d8+2','Bludgeoning']],poise:5,big:1,drop:[['roast_leg',1],['leather_scraps',1]],lore:'You did not need to hit it. You both know that.'},
 goblin:{n:'Goblin',hp:20,xp:9,sp:4.4,at:[['slash','1d4+1','Slashing']],fam:'small',drop:[['metal_scraps',.35],['leather_scraps',.3],['apple',.15],['tooth',.25]],lore:'Growls to look bigger. It works a little.'},
 spider:{n:'Giant Spider',hp:15,xp:9,sp:5.2,at:[['bite','1d4+1','Piercing','poison'],['web','1d4','Necrotic']],res:['Poison'],vul:['Bludgeoning'],drop:[['silk',.7],['spider_eye',.4]],lore:'Like a pinch with fatal side effects.'},
 ogre:{n:'Ogre',hp:32,xp:18,sp:3.1,at:[['smash','1d10+3','Bludgeoning'],['swing','1d8+3','Bludgeoning']],drop:[['bonez',.5],['tooth',.5],['iron_ingot',.3],['leather_scraps',.5]],poise:3,lore:'Scary. It hits you with such force.'},
 cogre:{n:'Commanding Ogre',hp:42,xp:28,sp:3.3,at:[['smash','1d10+4','Bludgeoning'],['charge','1d8+4','Bludgeoning'],['rage']],res:['Poison'],drop:[['tooth',.8],['iron_ingot',.6],['tusk',.3]],poise:4,lore:'A seven-foot brute that should not be able to run like that.'},
 myst:{n:'Myst',hp:14,xp:26,sp:3.4,at:[['haunt','1d6+2','Psychic'],['mist','1d4','Necrotic']],vul:['Radiant'],imm:['Necrotic'],ghost:1,drop:[['shrouded_substrate',.5]],lore:'You feel watched. Someone is talking, and no one is there.'},
 sandcrawler:{n:'Sandcrawler',hp:35,xp:26,sp:4,at:[['burrow','1d10+3','Piercing'],['quake','1d8+2','Rough']],res:['Flame'],vul:['Erose'],imm:['Poison'],drop:[['crawler_scale',.9],['tooth',.4]],poise:4,lore:'The ground rumbles, and you realise.'},
 lizardling:{n:'Dune Lizardfolk',hp:20,xp:10,sp:4.8,at:[['stab','1d6+1','Piercing']],drop:[['crawler_scale',.4],['bolt',.3],['fish',.2]],lore:'Titan’s Fang’s eager little cousins.'},
 zombie:{n:'Zombie',hp:25,xp:9,sp:1.9,at:[['claw','1d6+1','Slashing'],['bite','1d4+1','Piercing']],imm:['Poison'],undead:1,drop:[['dead_flesh',.6],['bonez',.4]],lore:'You are its dinner. It has been waiting.'},
 sprinter:{n:'Sprinter',hp:15,xp:10,sp:6.6,at:[['claw','1d4+2','Slashing'],['lunge','1d6+1','Piercing']],imm:['Poison'],undead:1,drop:[['dead_flesh',.6]],lore:'You know you cannot outrun it.'},
 ghoul:{n:'Ghoul',hp:18,xp:12,sp:4.6,at:[['claw','1d4+2','Slashing'],['ritual','1d6','Necrotic']],undead:1,drop:[['ghoul_tongue',.5],['dead_flesh',.5]],lore:'If it starts a ritual, your gut says run.'},
 cat:{n:'Eagle Horn Cat',hp:25,xp:20,sp:6,at:[['bite','1d6+1','Piercing'],['pounce','1d8+1','Bludgeoning']],vul:['Frost'],imm:['Rough'],drop:[['eagle_feather',.7],['talon',.6]],lore:'Favourite food: mice-cream cones. According to Caleen.'},
 dweller:{n:'Shroud Dweller',hp:18,xp:20,sp:3.2,at:[['cast','1d6+2','Force'],['hail','1d8','Necrotic']],vul:['Radiant'],imm:['Necrotic'],drop:[['shrouded_substrate',.6],['peppermint_wake_up_snuff',.15]],lore:'It ambushes you, and it casts.'},
 wraith:{n:'Wraith',hp:20,xp:26,sp:4.2,at:[['reap','1d8+2','Slashing'],['wind','1d6','Necrotic']],vul:['Radiant'],imm:['Necrotic'],ghost:1,drop:[['shrouded_substrate',.6]],lore:'Hollow wind. It does not need air to breathe. You do.'},
 troll:{n:'Mountain Troll',hp:40,xp:30,sp:3,at:[['smash','1d12+2','Bludgeoning'],['swing','1d10+2','Bludgeoning']],res:['Poison'],poise:4,regen:1,drop:[['overworked_iron',.4],['tooth',.7],['leather_scraps',.6]],lore:'There is a wrecking ball hung from its back.'},
 mimic:{n:'Mimic',hp:28,xp:30,sp:4,at:[['bite','1d8+1','Piercing'],['lunge','1d8+2','Piercing']],vul:['Acid'],drop:[['mimic_hide',1],['bag_of_coins',.5]],lore:'Funny. I thought you were safe.'},
 dealer:{n:'Elven Dealer',hp:22,xp:18,sp:4.4,at:[['shoot','1d6+2','Piercing'],['heal']],res:['Force'],drop:[['elven_wood',.9],['twig',.6]],lore:'The wood swirls, and a weapon plops into its ally’s hands.'},
 skele:{n:'Skele Bonez',hp:20,xp:11,sp:3.6,at:[['shoot','1d8','Piercing']],res:['Necrotic','Poison','Slashing','Piercing'],vul:['Bludgeoning','Radiant'],undead:1,drop:[['bonez',.9],['arrow',.6],['bolt',.3]],lore:'It loads its bow and fires. It whistles in the air.'},
 marlboro:{n:'Marlboro',hp:55,xp:55,sp:4.6,at:[['bite','1d12+2','Piercing'],['charge','1d12+3','Bludgeoning'],['quake','1d8+2','Rough']],res:['Slashing'],vul:['Bludgeoning','Force'],poise:6,big:1,drop:[['roast_leg',1],['tusk',.6],['banana_tooth',.6]],lore:'Two tons, shark teeth, no patience.'},
 behemoth:{n:'Behemoth',hp:62,xp:60,sp:4.4,at:[['bite','1d12+3','Piercing'],['charge','1d20+2','Piercing'],['quake','1d8+2','Rough']],res:['Slashing'],vul:['Bludgeoning','Force'],poise:6,big:1,drop:[['behemoth_hide',1],['tusk',.9]],lore:'Your gut says run. Your brain says RUN.'},
 shrike:{n:'Shrike',hp:26,xp:32,sp:6.2,at:[['flurry','2d8','Bludgeoning'],['tele']],res:['Force','Bludgeoning','Slashing'],vul:['Necrotic','Psychic'],imm:['Flame'],drop:[['iron_ingot',.6],['magma_shapure',.3]],lore:'Four arms, and all of them raised.'},
 ember:{n:'Ember Ghoul',hp:22,xp:16,sp:4.8,at:[['claw','1d6+2','Flame','burn']],imm:['Flame'],vul:['Erose','Frost'],undead:1,drop:[['magma_shapure',.35],['jagged_obsidian',.2]],lore:'Cinderhorn does not let its dead rest.'},
 leshy:{n:'Leshy',hp:45,xp:40,sp:3.2,at:[['roots','1d8+2','Rough'],['swing','1d10+2','Slashing']],vul:['Flame'],poise:4,regen:1,drop:[['elven_wood',1],['twig',1]],lore:'The oldest thing in the forest that still gets angry.'},
 ironclad:{n:'Ironclad',hp:32,xp:18,sp:3.6,at:[['slash','1d8+2','Slashing'],['heavy','1d10+3','Slashing'],['block']],res:['Slashing','Piercing'],vul:['Acid','Lightning'],human:1,poise:2,drop:[['iron_ingot',.45],['metal_scraps',.8],['bolt',.4],['bread',.3]],lore:'A troubled bandit in somebody else’s armour.'},
 silent:{n:'The Silent',hp:20,xp:14,sp:5.2,at:[['stab','1d6+2','Piercing'],['shoot','1d8','Piercing'],['dodge']],res:['Necrotic'],vul:['Bludgeoning'],human:1,drop:[['leather_scraps',.6],['draught_of_swift_mending',.18],['arrow',.4]],lore:'“Don’t forget why you deserve this.”'},
 wisdom:{n:'Ole Wisdom',hp:22,xp:18,sp:3,at:[['cast','1d6+3','Force'],['pulse','1d8+3','Force']],res:['Necrotic','Force'],vul:['Bludgeoning'],human:1,drop:[['rune_shard',.4],['peppermint_wake_up_snuff',.3]],lore:'The goatee sways in the wind.'},
 necro:{n:'Necrobinder',hp:26,xp:30,sp:2.8,at:[['cast','1d8+2','Necrotic'],['raise'],['hail','1d8+1','Necrotic']],res:['Necrotic','Force'],vul:['Bludgeoning','Radiant'],drop:[['shrouded_substrate',.8],['rune_shard',.4]],lore:'Raises its staff with everything it has left.'},
 regent:{n:'The Regent',hp:24,xp:28,sp:3.2,at:[['cast','1d8+2','Radiant'],['heal']],res:['Psychic','Radiant'],vul:['Necrotic'],angel:1,drop:[['rune_shard',.6]],lore:'One great ally to have. Shame.'},
 solar:{n:'Solar',hp:36,xp:36,sp:4.6,at:[['slash','1d10+3','Radiant'],['charge','1d8+3','Radiant']],res:['Radiant'],vul:['Necrotic'],angel:1,poise:2,drop:[['griffin_feather',.2],['rune_shard',.4]],lore:'A guardian of the Circle with a very long sword.'},
 empyrean:{n:'Empyrean',hp:58,xp:70,sp:4.2,at:[['heavy','1d12+4','Radiant'],['cast','1d10+2','Radiant'],['pulse','1d10','Thunder']],res:['Radiant'],vul:['Necrotic'],angel:1,poise:5,elite:1,drop:[['mithral_iron',.5],['eternity_bone',.35]],lore:'Elite of the Hall of Heroes.'},
 biblical:{n:'Biblical Angel',hp:44,xp:50,sp:3.4,at:[['beam','1d10+2','Radiant'],['pulse','1d8+2','Psychic']],res:['Radiant'],vul:['Necrotic'],angel:1,ghost:1,drop:[['eternity_bone',.3],['rune_shard',.6]],lore:'Be not afraid. (You will be.)'}};
// ---- bosses ---------------------------------------------------------------------------------------
export const BOSSES={
 griffin:{n:'Battle-Scarred Griffin',title:'Last guard of the summit',hp:75,xp:260,lv:15,res:[],vul:['Flame','Erose'],win:'The scarred wings fold for the last time. The way to the summit is open.',lose:'Beak, talon, sky. In that order.',loot:[['griffin_feather',3],['eagle_feather',4],['talon',3]]},
 frostfang:{n:'Frost Fang',title:'Drowner of the Mist',hp:100,xp:240,lv:7,res:['Frost'],vul:['Bludgeoning','Flame'],imm:['Erose'],win:'The water falls, rushing in like kids to food. The Frost Fang’s body goes limp.',lose:'The walls of water close. It is very quiet down here.',loot:[['frost_fang_scale',3],['dragon_scale',2],['coldforge_iron',3]]},
 incendius:{n:'Incendius',title:'The Ash that Rises',hp:125,xp:320,lv:10,res:['Frost'],vul:['Rough','Erose'],imm:['Flame'],win:'It dies like a phoenix, into ashes. This time, it stays there.',lose:'When the dragon bites down, there won’t be skin.',loot:[['incendius_wing_leather',3],['dragon_scale',3],['magma_shapure',4],['jagged_obsidian',4]]},
 lightning:{n:'Lightning Tooth',title:'Breaker of the Sound Barrier',hp:110,xp:380,lv:12,vul:['Rough'],imm:['Lightning'],win:'The thunder stops. Somewhere far off, it starts to rain normally.',lose:'It dashes so fast it leaves lightning where it was. You were also where it was.',loot:[['lightning_tooth_scale',4],['dragon_scale',3]]},
 ogres:{n:'King Ogre & High Ogre',title:'The Ogre Brothers',hp:95,xp:380,lv:13,win:'The brothers fall side by side. The forest exhales.',lose:'They will argue about who hit you harder.',loot:[['oaks_anvil',1],['tusk',3],['overworked_iron',4]]},
 valorhorn:{n:'The Valorhorn Dragon',title:'The Apex Dragon',hp:260,xp:900,lv:17,res:['Frost','Flame','Lightning','Rough'],win:'The Apex Dragon falls. Four lives over thousands. Three small dragons watch you go.',lose:'The mountain keeps its dragon. Get up. Again.',loot:[['valorhorn_scale',5],['dragon_scale',5],['horn_of_the_valorhorn',1]]},
 masked:{n:'The Masked Warrior',title:'He had a kind face once',hp:190,xp:900,lv:19,win:'The mask cracks. Under it, the old traveler smiles like he is offering you dinner.',lose:'“You were always going to be slow, young man.”',loot:[['valorhorn_tooth_staff',1],['mask_of_the_traveler',1]]},
 serpent:{n:'The Sea Serpentine',title:'Boss of the Water Accolade',hp:78,xp:180,lv:5,res:['Erose'],vul:['Lightning'],win:'The head thuds down, its own weight dragging it down to the depths. You can feel victorious. For now.',lose:'Your battle ends with a roar, drowning out the clang of weapons. Then it ends with a thud.',loot:[['banana_tooth',3],['crawler_scale',4],['watermaul_wand',1]]},
 skarr:{n:'Skarr, the Bone Collector',title:'Boss of Skull Mountain',hp:115,xp:300,lv:10,res:['Necrotic','Piercing'],vul:['Bludgeoning','Radiant'],undead:1,win:'The skulls crash and clank. Someone’s children. You feel so little remorse it seems inhumane.',lose:'Three more for the collection. No different.',loot:[['skaars_skull_necklace',1],['bonez',10],['gravesinger',1]]},
 abomination:{n:'The Abomination',title:'The Ogre Brothers, stitched together',hp:165,xp:420,lv:14,res:['Poison'],vul:['Flame','Radiant'],undead:1,win:'They fall once more, together. The spirits pour out, afraid of what you’ll do to them next.',lose:'The brothers stand tall as one. Brothers’ love is something that can’t be created artificially.',loot:[['antlers_of_the_old_leshy',1],['elven_wood',6],['overworked_iron',4]]},
 broodmother:{n:'The Radiant Broodmother',title:'Boss of the Cosmic Wasteyard',hp:180,xp:480,lv:17,res:['Radiant'],vul:['Necrotic'],win:'The light pours out. But why did you do it?',lose:'It defends the cosmos. Why fight it? It has done nothing but good.',loot:[['mithral_iron',3],['star_spindle',1],['silk',8]]},
 kraken:{n:'The Kraken',title:'Old Mother Fathom',hp:150,xp:520,lv:12,res:['Erose','Frost'],vul:['Lightning','Slashing'],win:'It lets go of the ship one arm at a time, like somebody leaving a party. Then the sea closes over it, and is flat.',lose:'The last thing you hear is wood, and then water, and then nothing at all.',loot:[['eye_of_the_deep',1],['fathoms_grip',1],['banana_tooth',4],['rune_shard',2]]},
 titan:{n:'Titan’s Fang',title:'Lord of the Lizards',hp:95,xp:260,lv:12,res:['Slashing'],vul:['Frost'],win:'The den goes still. Even the sand holds its breath.',lose:'Cold blood, warm dinner.',loot:[['crawler_scale',8],['banana_tooth',3],['brine_bite',1]]},
 warden:{n:'The Zombie Warden',title:'Keeper of the Crypt',hp:72,xp:170,lv:6,imm:['Poison'],vul:['Radiant'],undead:1,win:'His keys hit the floor before he does.',lose:'You have been assigned a cell.',loot:[['iron_ingot',5],['morning_star',1]]},
 bat:{n:'The Vampire Bat',title:'Horror of the Belfry',hp:80,xp:200,lv:8,vul:['Radiant','Thunder'],win:'The bells ring once, all by themselves.',lose:'Drained. Slightly flattered.',loot:[['marrow_sip',1],['ghoul_tongue',4]]},
 silkmother:{n:'The Silkmother',title:'Weaver under the wood',hp:98,xp:270,lv:11,res:['Poison'],vul:['Flame','Bludgeoning'],win:'Ten thousand threads go slack.',lose:'Wrapped, labelled, saved for winter.',loot:[['silk',12],['spider_eye',6],['cloak_of_the_whispering_woods',1]]},
 zaegurs:{n:'Zaegurs',title:'Demon Commander Knight',hp:180,xp:600,lv:18,res:['Necrotic','Flame'],vul:['Radiant'],win:'The Commander kneels, for the first time in nine hundred years.',lose:'“Stand up. I was told you were interesting.”',loot:[['shadow_stalkers_shroud',1],['event_horizon',1],['shrouded_substrate',6]]},
 demonking:{n:'The Demon King',title:'Soul Gatherer · Hades · Kronos',hp:300,xp:2000,lv:22,res:['Flame','Slashing'],imm:['Necrotic'],vul:['Radiant'],win:'The Soul Gatherer comes apart into every soul he ever gathered. One of them says thank you.',lose:'“Another one for the shelf.”',loot:[['the_soul_reaper',1],['pallid_crown',1]]},
 archangel:{n:'The Archangel',title:'Guardian of Heaven’s Gate',hp:200,xp:800,lv:19,res:['Radiant'],vul:['Necrotic'],win:'“Might. Resilience. Honesty.” The Guardian lowers its blade, and the Gate opens.',lose:'“Not yet, traveler. Not like this.”',loot:[['archangel_regalia_unit',1],['feather_of_the_archangel',1]]},
 starkeeper:{n:'The Starkeeper',title:'He counts the ones that fell',hp:170,xp:900,lv:16,res:['Radiant','Psychic'],vul:['Necrotic','Bludgeoning'],win:'The rings slow, and stop. Far above the hill, one after another, the missing stars come back on.',lose:'“And that makes ten.”',loot:[['star_in_a_jar',1],['eternity_bone',1],['mithral_iron',2]]},
 mirror:{n:'Champion of the Hall',title:'Hall of Heroes',hp:150,xp:500,lv:20,res:[],vul:[],win:'The hall applauds. All of them.',lose:'The hall is quiet, and patient.',loot:[['eternity_bone',2],['mithral_iron',2]]}};
export const WINLINES=['The dust settles, and you remain standing. The field is yours.','With one final strike, the clash ends in your favor.','Your blade lowers as silence returns to the battlefield.','Against the odds, your resolve held stronger than your foe’s.','Victory is yours, though the cost lingers in the air.','Your enemy falls, leaving only quiet and the weight of survival.','The threat is ended, and the road ahead remains unforgiving.','That’s a wrap! Your party strikes a victorious pose.','Another hard-fought win in the books!'];
export const LOSELINES=['I’m not done yet. I just need one more opening.','You lost this round. Keep your guard up next time.','Alright, alright, you got lucky. Best two out of three?','Don’t celebrate yet. I was testing your reach.','The battle ends not with a roar, but with the quiet clatter of your fallen shield.','Your strength fades, leaving the outcome of this clash in your enemy’s hands.','Defeat stings, but you survived. And survival means another chance.'];
// guild ranks F to S with the renown needed
export const RANKS=[['F',0],['E',60],['D',140],['C',320],['B',620],['A',1100],['S',2000]];
// things that come from one place only, and never out of an ordinary chest
export const ONLY=new Set(Object.values(ITEMS).filter(i=>/Sold in |Made in Deepstep|Chimney splits|Forged f|Breaks copper/.test(i.d||'')).map(i=>i.id).concat(['reedcutter','the_foreman','cold_moon','splinter','hatchling_mail','noon_blade','key_of_nowhere','whalesong_boots','pip_of_the_first_tree','crown_that_waits','eye_of_the_deep','fathoms_grip','lantern_of_everybody','map_with_no_edges']));
export {slug};
