// Catálogo de 146 cosméticos. Bonificaciones únicamente del equipo activo.
// Cada entrada tiene un diseño visible y una identidad visual (no etiquetas vacías).
// Campos: id|nombre|precio|diseño|color principal|acento|emblema
export const RARITY_BONUSES=Object.freeze({
 'COMÚN':Object.freeze({bat:0,outfit:0,ball:0}),
 'POCO COMÚN':Object.freeze({bat:2,outfit:5,ball:5}),
 'RARO':Object.freeze({bat:4,outfit:10,ball:10}),
 'ÉPICO':Object.freeze({bat:7,outfit:15,ball:20}),
 'LEYENDA':Object.freeze({bat:10,outfit:25,ball:35})
});
function parse(rows,category){
 const entries=rows.trim().split('\n').filter(Boolean).map(row=>{
  const [id,name,price,design,color,accent,emoji]=row.split('|');
  if(!id||!name||!Number.isFinite(Number(price)))throw Error('Cosmético incorrecto: '+row);
  const p=Number(price);
  const rarity=p>=12000?'LEYENDA':p>=4200?'ÉPICO':p>=1500?'RARO':p>=500?'POCO COMÚN':'COMÚN';
  const urban=category==='ball'&&id==='tuerca';
  const bonus=urban?8:RARITY_BONUSES[rarity][category];
  const astronautPower=category==='outfit'&&id==='astronauta';
  const label=urban?'monedas por impactos urbanos':astronautPower?'fuerza de bateo (velocidad de salida)':category==='bat'?'velocidad de salida':category==='outfit'?'amplitud del punto dulce':'monedas por batazo';
  return Object.freeze({id,name,price:p,design,color,accent,emoji,rarity,bonus,
   description:bonus?'+'+bonus+'% '+label:'Sin bonificación · equipamiento básico'});
 });
 const ids=new Set(entries.map(x=>x.id));
 if(ids.size!==entries.length)throw Error('ID cosmético repetido en '+category);
 return Object.freeze(entries);
}
export const BAT_CATALOG=parse(`
classic|Bate clásico|0|classic|#e7b56e|#b67941|🏏
gold|Bate dorado|320|wood|#ffc85b|#fff1a1|✨
ocean|Bate oceánico|850|wood|#52d1e5|#b8f4ff|🌊
ruby|Bate rubí|850|wood|#ee5265|#ffbdc4|❤️
nova|Bate Nova|3400|nebula|#ab8dff|#69dafa|🚀
carbono|Fibra de carbono|1100|carbon|#2e3d51|#a8b5c4|🏏
neon|Neón eléctrico|1800|neon|#48f6b6|#152d5b|⚡
titanio|Titanio pulido|2600|metal|#c5d3de|#657a88|🔩
hielo|Bate glaciar|3900|ice|#9be2f6|#e4ffff|❄️
fuego|Bate volcánico|4200|flame|#fa8437|#ffdc5c|🔥
escoba|Escoba de barrendero|2600|broom|#c4985e|#ffd366|🧹
trucha|Trucha gigante|4200|trout|#62a6b8|#d3f3e2|🐟
alambre|Lucille de Negan|4600|wire|#ab8759|#c6c7c9|🪢
baguette|Baguette crujiente|2900|bread|#e9b76e|#fff1bb|🥖
platano|Plátano de Canarias|3100|banana|#f9d84a|#fff09a|🍌
remo|Remo de regata|3300|paddle|#bb8555|#e7ce9a|🚣
guitarra|Guitarra rockera|5900|guitar|#d6647e|#ffe0ac|🎸
llave|Llave inglesa|5400|wrench|#a9bdc9|#e3f0f5|🔧
martillo|Martillo gigante|6500|hammer|#878e98|#e2c392|🔨
hockey|Palo de hockey|4400|hockey|#e8c69b|#26374e|🏒
paraguas|Paraguas cerrado|3500|umbrella|#5c8fce|#c9e8ff|☂️
cactus|Cactus bateador|7100|cactus|#51b77b|#b5e88d|🌵
varita|Varita astral|9200|wand|#9276ce|#fbe3a1|🪄
microfono|Micrófono de concierto|4900|mic|#c6c7d6|#4d6070|🎤
sarten|Sartén antiadherente|5700|pan|#52616c|#e0a86b|🍳
pezespada|Pez espada|9700|swordfish|#628da7|#b1eff3|🐠
piruleta|Piruleta XL|5900|lollipop|#fc6bb0|#ffffff|🍭
espuma|Espada de espuma|6100|foam|#5ebfed|#ffe478|🗡️
tentaculo|Tentáculo alienígena|11000|tentacle|#aa70d5|#7ee8ca|🐙
hueso|Hueso cavernícola|8200|bone|#e5d6a9|#a98f6a|🦴
maza|Maza medieval|12500|mace|#89919b|#e4ab59|⚔️
pala|Pala de jardín|4300|shovel|#92a2a6|#ce8659|🪏
rastrillo|Rastrillo de campo|4800|rake|#b89464|#decb9f|🧹
zanahoria|Zanahoria descomunal|9600|carrot|#f59647|#5cb77b|🥕
antorcha|Antorcha ancestral|15000|torch|#a6784c|#ffc45a|🔥
pata_de_palo|Bate pata de palo|5900|pegleg|#a86c36|#d8a847|🏴‍☠️
baston_estelar|Bastón estelar|7800|circus_cane|#24465d|#eac464|🎪
varita_harry|Varita de Harry|7600|wand|#65412e|#c49b71|🪄
varita_hermione|Varita de Hermione|8000|wand|#845b3b|#caaa6d|🪄
lupa_detective|Lupa de Holmes|7900|magnifier|#935d2f|#caa061|🔎
baston_victoriano|Bastón de Watson|7500|cane|#71502d|#b8bdbd|🦯
baston_dracula|Bastón de Drácula|8500|cane|#40302f|#a82949|🦇
estaca_van_helsing|Estaca de Van Helsing|8200|stake|#ad7846|#e6b46e|🪵
bobina_victor|Bobina de Victor|8700|coil|#b26f36|#67ded9|⚡
electrodo_criatura|Electrodo de la criatura|8900|electrode|#535f60|#e0ad65|⚡
mazo_flamenco|Mazo flamenco|9100|flamingo|#e57c83|#b28b47|🦩
baston_tetera|Bastón tetera|9300|teapot|#b28a58|#72375a|🫖
lanza_quijote|Lanza de Don Quijote|9500|lanza_quijote|#ab5142|#ccaa60|⚔️
cucharon_sancho|Cucharón de Sancho|9400|cucharon_sancho|#81502e|#c3a05b|🥄
flecha_robin|Flecha de Robin Hood|9700|flecha_robin|#47643c|#d2ac61|🏹
baston_little_john|Bastón de Pequeño Juan|9600|baston_little_john|#855231|#b6a076|🌳
excalibur|Excalibur|9900|excalibur|#b4bcc8|#d9b85b|⚔️
baston_merlin|Bastón mágico de Merlín|9800|baston_merlin|#544a83|#bba3ff|🔮
`,'bat');
export const OUTFIT_CATALOG=parse(`
red|Clásico rojo|0|classic|#bd454c|#fff5e9|👕
blue|Clásico azul|350|classic|#3b9fde|#e5f9ff|👕
green|Clásico verde|780|classic|#4dc496|#f1ffe2|👕
purple|Clásico violeta|780|classic|#a785fa|#f9dcff|👕
gold|Dorado campeón|2400|classic|#f3be4c|#fff7db|👕
futbol_azulgrana|Fútbol Blaugrana|2700|stripes|#245ebf|#9d2340|⚽
futbol_blanco|Fútbol Merengue|2600|shoulders|#e9edf2|#cbb77c|⚽
futbol_rojo|Fútbol Athletic|2900|stripes|#e15550|#f7f4e9|⚽
futbol_amarillo|Fútbol árbitro|3000|hoops|#f6c83f|#233b5a|⚽
futbol_verde|Fútbol Betis|3100|stripes|#168346|#f5f5f5|⚽
basket_negro|Baloncesto Canarias|3600|basket|#27303e|#f4c357|🏀
basket_rojo|Baloncesto Baskonia|3800|basket|#d75c54|#f6f3e9|🏀
basket_lila|Baloncesto LA|3900|basket|#9369d3|#ffe39d|🏀
hockey_hielo|Hockey sobre hielo|4400|hockey|#7cc9eb|#1b3455|🏒
tenis_blanco|Tenista Wimbledon|3100|polo|#f7f8ed|#56ba83|🎾
rugby_verde|Rugby verde|4700|hoops|#327a4e|#e9bc74|🏉
ciclismo|Maillot ciclista|4800|cycling|#35bfc2|#f8dd57|🚴
atletismo|Velocista neón|4000|running|#f67f4a|#6cead6|🏃
boxeo|Boxeador rojo|5200|boxing|#c7454e|#f8cf69|🥊
karate|Karateka blanco|5600|kimono|#f4f0e5|#282e3b|🥋
luchador|Lucha libre|6900|wrestling|#df5ab8|#ffe68d|🤼
golfista|Golfista clásico|4700|polo|#a6d7b4|#ffffff|⛳
retro|Béisbol retro|3500|pinstripes|#e6dfcf|#c54d47|⚾
cricket|Críquet crema|4200|polo|#f3ecd6|#b0a37f|🏏
portero|Guardameta naranja|4800|jersey|#f08027|#253f78|🥅
fontanero|Fontanero urbano|5800|plumber|#294e87|#a72f32|🔧
chef|Chef de campeonato|7300|chef|#f5f3e5|#e45750|👨‍🍳
pescador|Pescador del muelle|7900|fisher|#5e9db2|#f8dc92|🎣
pirata|Pirata del home|9100|pirate|#303e54|#d2a365|🏴‍☠️
vaquero|Vaquero del oeste|9700|cowboy|#b98960|#dfba81|🤠
astronauta|Astronauta orbital|13000|astronaut|#dfeaf0|#78b5e0|👨‍🚀
ninja|Ninja del diamante|11200|ninja|#303946|#b85665|🥷
bombero|Bombero valiente|11400|fireman|#d7a142|#f4e7a1|🚒
robot|Jugador robótico|16000|robot|#91bac6|#435b73|🤖
acrobata|Acróbata estelar|8400|circus|#703ba9|#eac464|🎪
arquera_ignea|Katniss Everdeen|8400|rebel_archer|#303036|#cf5335|🏹
panadero_rebelde|Peeta Mellark|7800|rebel_baker|#825338|#e3cfaa|🥖
edward_cullen|Edward Cullen|9400|edward_cullen|#44464c|#bb8561|🧛
bella_swan|Bella Swan|8600|bella_swan|#526044|#73533e|🌙
marty_mcfly|Marty McFly|9800|marty_mcfly|#b83229|#426b94|🛹
doc_brown|Doc Brown|10600|doc_brown|#e5dfcb|#aa9d74|⚡
harry_potter|Harry Potter|9400|harry_potter|#442727|#c6a45e|🧙
hermione_granger|Hermione Granger|9600|hermione_granger|#392e46|#c6a45e|📚
sherlock_holmes|Sherlock Holmes|10200|sherlock_holmes|#765536|#b3925e|🔎
john_watson|John Watson|9400|john_watson|#53543c|#ad8753|🩺
count_dracula|Conde Drácula|11000|count_dracula|#332528|#a52c3b|🦇
abraham_van_helsing|Abraham Van Helsing|10400|abraham_van_helsing|#53543c|#b28a58|🧛
victor_frankenstein|Victor Frankenstein|11200|victor_frankenstein|#592b38|#b58d50|⚡
frankenstein_creature|Criatura de Frankenstein|11600|frankenstein_creature|#4b493c|#aeb47a|⚡
exploradora_fantastica|Exploradora fantástica|11400|exploradora_fantastica|#286b61|#be784b|🧭
maestro_del_te|Maestro del té|11800|maestro_del_te|#68344f|#c6a367|🫖
don_quijote|Don Quijote|11900|don_quijote|#9c473b|#c6ad72|⚔️
sancho_panza|Sancho Panza|11700|sancho_panza|#8b6036|#bda76c|🥄
robin_hood|Robin Hood|11900|robin_hood|#45643c|#bc7943|🏹
little_john|Pequeño Juan|11800|little_john|#735032|#89945c|🌳
rey_arturo|Rey Arturo|12000|rey_arturo|#31538a|#d6b25b|👑
merlin|Merlín|11900|merlin|#514581|#c6a567|🧙
`,'outfit');
export const BALL_CATALOG=parse(`
classic|Pelota clásica|0|baseball|#ffffff|#dd3f45|⚾
sky|Pelota azul|280|baseball|#9cdafa|#e35b52|⚾
sun|Pelota amarilla|620|baseball|#ffd26c|#d65b4d|⚾
mint|Pelota verde menta|620|baseball|#a1f0c4|#d95659|⚾
lilac|Pelota lavanda|620|baseball|#ccb0fc|#d85b6a|⚾
negra|Pelota negra|720|baseball|#343744|#e8a259|⚾
dorada|Pelota dorada|2300|baseball|#d9a52e|#8b5010|⚾
rosa|Pelota rosa|620|baseball|#f5a6cc|#ffffff|⚾
arcoiris|Pelota arcoíris|3500|rainbow|#f7d973|#76dcea|🌈
sol|Mini Sol|4300|sun|#ffb835|#ffea79|☀️
luna|Mini Luna|4900|moon|#c6cbd4|#8a929e|🌕
tierra|Planeta Tierra|5800|earth|#397ecc|#61c489|🌍
marte|Planeta Marte|5900|mars|#cf7963|#a35349|🪐
saturno|Mini Saturno|8100|saturn|#dbc59a|#d9b16a|🪐
billar8|Bola 8 de billar|6700|billiard|#292e37|#ffffff|🎱
tenis|Pelota de tenis|3200|tennis|#c9e64e|#ffffff|🎾
golf|Pelota de golf|3700|golf|#f1f2ec|#aebac2|⛳
playa|Pelota de playa|4100|beach|#f8e7af|#e95152|🏖️
saltarina|Pelota saltarina|12000|bouncy|#eaff18|#ff28bd|🟢
sandia|Sandía redonda|4500|watermelon|#5ab369|#ea5f64|🍉
naranja|Naranja gigante|4800|orange|#f5a037|#417c4c|🍊
ojo|Ojo que todo lo ve|6800|eyeball|#f4ebe5|#4fb8b0|👁️
meteorito|Meteorito|8200|meteor|#847568|#f1a453|☄️
disco|Bola de discoteca|8800|disco|#c1d2e6|#8aa9d0|🪩
bomba|Bomba de dibujos|9500|bomb|#454450|#ffb556|💣
calabaza|Mini calabaza|5600|pumpkin|#e88d38|#4c9f5e|🎃
nieve|Bola de nieve|5500|snow|#eff8ff|#8cbfe1|❄️
bolos|Bola de bolos|7200|bowling|#70499e|#2b253d|🎳
dado|Dado cúbico|7500|dice|#f1e6cb|#d65b4f|🎲
donut|Dónut glaseado|9100|donut|#dc9a6c|#ff99b9|🍩
caramelo|Caramelo redondo|9400|candy|#f980c0|#e8edfa|🍬
cristal|Cristal encantado|12500|crystal|#8bd9ea|#e3ffff|💎
futbol|Balón de fútbol|6800|soccer|#f6f5f0|#26323e|⚽
calavera|Calavera pirata|6500|skull|#e9dfc6|#57483e|💀
tuerca|Tuerca cromada|4800|nut|#c6d6e5|#71899d|🔩
disco_hockey|Disco de hockey|4400|puck|#30343a|#9aa5ae|🏒
`,'ball');
export const ALL_COSMETIC_COUNT=BAT_CATALOG.length+OUTFIT_CATALOG.length+BALL_CATALOG.length;
if(ALL_COSMETIC_COUNT!==146)throw Error('Se esperaban 146 cosméticos, hay '+ALL_COSMETIC_COUNT);
export function cosmeticItem(category,id){
 const list=category==='bat'?BAT_CATALOG:category==='outfit'?OUTFIT_CATALOG:category==='ball'?BALL_CATALOG:null;
 return list?.find(x=>x.id===id)||null;
}

// Never grant bonuses for inventory alone, or for an unowned equipped ID.
export function equipmentBonuses(save){
 const active=(category,owned,id)=>Array.isArray(owned)&&owned.includes(id)?(cosmeticItem(category,id)?.bonus||0)/100:0;
 const pack=activeEquipmentPack(save);
 const outfitBonus=active('outfit',save?.ownedOutfits,save?.equippedOutfit),astronaut=save?.equippedOutfit==='astronauta';
 const bonuses={power:active('bat',save?.owned,save?.equipped),precision:astronaut?0:outfitBonus,coins:save?.equippedBall==='tuerca'?0:active('ball',save?.ownedBalls,save?.equippedBall)};
 if(astronaut&&outfitBonus>0)bonuses.outfitPower=outfitBonus;
 if(pack?.scope==='precision')bonuses.precision+=pack.bonus;
 if(pack?.scope==='power')bonuses.packPower=pack.bonus;
 return bonuses;
}

export const EQUIPMENT_PACKS=Object.freeze([
 {id:'pirate',name:'Pirata',icon:'🏴‍☠️',outfit:'pirata',bat:'pata_de_palo',ball:'calavera',bonus:.10},
 {id:'hockey',name:'Hockey',icon:'🏒',outfit:'hockey_hielo',bat:'hockey',ball:'disco_hockey',bonus:.10},
 {id:'chef',name:'Chef',icon:'👨‍🍳',outfit:'chef',bat:'sarten',ball:'donut',bonus:.10},
 {id:'plumber',name:'Fontanero',icon:'🔧',outfit:'fontanero',bat:'llave',ball:'tuerca',bonus:.12,scope:'urban'},
 {id:'space',name:'Astronauta',icon:'🚀',outfit:'astronauta',bat:'nova',ball:'tierra',bonus:.10},
 {id:'golf',name:'Golfista',icon:'⛳',outfit:'golfista',bat:'carbono',ball:'golf',bonus:.20,scope:'aim'},
 {id:'ninja',name:'Ninja',icon:'🥷',outfit:'ninja',bat:'espuma',ball:'negra',bonus:.05,scope:'precision'},
 {id:'robot',name:'Robótico',icon:'🤖',outfit:'robot',bat:'titanio',ball:'tuerca',bonus:.05,scope:'power'},
 {id:'fisher',name:'Pescador',icon:'🎣',outfit:'pescador',bat:'trucha',ball:'playa',bonus:.50,scope:'gull'},
 {id:'gold',name:'Campeón dorado',icon:'🏆',outfit:'gold',bat:'gold',ball:'dorada',bonus:.20,scope:'record'},
 {id:'balloon-hunter',name:'Cazaglobos',icon:'🎈',outfit:'vaquero',bat:'paraguas',ball:'playa',bonus:.50,chanceBonus:1,scope:'balloon'},
 {id:'fire',name:'Bombero',icon:'🚒',outfit:'bombero',bat:'fuego',ball:'sol',bonus:.25,scope:'water'}
].map(Object.freeze));
export function packPieces(pack,save){
 return [['outfit',pack.outfit,'ownedOutfits','equippedOutfit'],['bat',pack.bat,'owned','equipped'],['ball',pack.ball,'ownedBalls','equippedBall']].map(([category,id,inventory,equipped])=>({category,id,owned:Array.isArray(save?.[inventory])&&save[inventory].includes(id),equipped:save?.[equipped]===id}));
}
export function activeEquipmentPack(save){
 return EQUIPMENT_PACKS.find(p=>p.outfit===save?.equippedOutfit&&p.bat===save?.equipped&&p.ball===save?.equippedBall&&Array.isArray(save.ownedOutfits)&&save.ownedOutfits.includes(p.outfit)&&Array.isArray(save.owned)&&save.owned.includes(p.bat)&&Array.isArray(save.ownedBalls)&&save.ownedBalls.includes(p.ball))||null;
}

// Pack bonuses are independent of individual item rarity and only active on complete sets.
export function packAimFactor(save){const p=activeEquipmentPack(save);return p?.scope==='aim'?1+p.bonus:1;}
export function packBalloonFactor(save){const p=activeEquipmentPack(save);return p?.scope==='balloon'?1+p.bonus:1;}
export function packBalloonChanceFactor(save){const p=activeEquipmentPack(save);return p?.scope==='balloon'?1+p.chanceBonus:1;}
export function packBonusLabel(pack){
 const pct=Math.round(pack.bonus*100);
 switch(pack.scope){
  case 'urban':return '+'+pct+'% MONEDAS POR IMPACTOS URBANOS';
  case 'aim':return '+'+pct+'% TIEMPO DEL CICLO DE BRÚJULA';
  case 'precision':return '+'+pct+' PUNTOS PORCENTUALES DE PRECISIÓN';
  case 'power':return '+'+pct+'% VELOCIDAD DE SALIDA EXTRA';
  case 'gull':return '+'+pct+'% PREMIO POR GAVIOTA';
  case 'record':return '+'+pct+'% MONEDAS DE DISTANCIA AL BATIR RÉCORD';
  case 'balloon':return '+'+pct+'% RADIO · PROBABILIDAD DE GLOBOS ×'+(1+pack.chanceBonus);
  case 'water':return '+'+pct+'% MONEDAS DE DISTANCIA AL TOCAR AGUA';
  default:return '+'+pct+'% MONEDAS POR BATAZO';
 }
}
