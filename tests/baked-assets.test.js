import {batterOriginY,weaponPlacement,batterFrameHeight,weaponRenderScale,batterRegistration} from '../src/sprites.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BAT_CATALOG,OUTFIT_CATALOG,BALL_CATALOG} from '../src/cosmetic-catalog.js';
import {BAKED_ASSET_COUNT,OUTFIT_POSES,bakedAssetUrl,ballRenderMode,equippedAssetPaths,WEAPON_POSES,OUTFIT_WEAPON_POSES,OUTFIT_RENDER_SCALE,OUTFIT_FRAME_LAYOUT,cosmeticPreviewUrl} from '../src/baked-assets.js';
import {BatterSprites} from '../src/sprites.js';
import {initialSave,calculateShot,coinRewardBreakdown,sanitizeSave,equipCosmetic} from '../src/logic.js';

const abs=path=>new URL('../'+path.slice(2),import.meta.url);
function assertWebP(uri){
 const file=abs(uri);
 assert.ok(existsSync(file),'Falta asset completo '+uri);
 assert.ok(statSync(file).size>200,'Asset vacío '+uri);
 const buffer=readFileSync(file);
 assert.equal(buffer.toString('ascii',0,4),'RIFF',uri);
 assert.equal(buffer.toString('ascii',8,12),'WEBP',uri);
 return createHash('sha256').update(buffer).digest('hex');
}
test('661 imágenes WebP completas publicables, sin generación al renderizar ni overlays',()=>{
 const manifest=JSON.parse(readFileSync(abs('./assets/baked/manifest.json'),'utf8'));
 assert.equal(BAKED_ASSET_COUNT,661);
 assert.equal(manifest.counts.total,661);
 assert.equal(manifest.counts.outfitFrames,572);
 assert.equal(manifest.counts.uniformAlphaValidated,572);
 assert.equal(manifest.counts.bats,53);
 assert.equal(manifest.counts.balls,36);
 assert.equal(manifest.counts.ballsValidated,36);
 assert.equal(manifest.verified,true);
 assert.deepEqual(manifest.poses,OUTFIT_POSES);
 assert.equal(OUTFIT_CATALOG.length,57);
 assert.equal(BAT_CATALOG.length,53);
 assert.equal(BALL_CATALOG.length,36);
 for(const item of OUTFIT_CATALOG){
  for(const pose of OUTFIT_POSES){
   assertWebP(bakedAssetUrl('outfit',item.id,pose));
   assertWebP(bakedAssetUrl('outfit',item.id,pose,true));
  }
 }
 for(const item of BAT_CATALOG)assertWebP(bakedAssetUrl('bat',item.id));
 for(const item of BALL_CATALOG){
  assertWebP(bakedAssetUrl('ball',item.id));
  assert.ok(['baseball','special'].includes(ballRenderMode(item)));
 }
});
test('cinco poses por uniforme y variantes reales de ropa distintas a los originales',()=>{
 for(const pose of OUTFIT_POSES){
  const classic=assertWebP(bakedAssetUrl('outfit','red',pose));
  const blue=assertWebP(bakedAssetUrl('outfit','blue',pose));
  const soccer=assertWebP(bakedAssetUrl('outfit','futbol_azulgrana',pose));
  const astronaut=assertWebP(bakedAssetUrl('outfit','astronauta',pose));
  assert.notEqual(classic,blue,'Azul copia el uniforme rojo en '+pose);
  assert.notEqual(blue,soccer,'Fútbol copia el azul en '+pose);
  assert.notEqual(soccer,astronaut,'Astronauta no lleva uniforme propio en '+pose);
  assert.notEqual(classic,assertWebP(bakedAssetUrl('outfit','red',pose,true)));
 }
 for(const [pose,{grip,tip}] of Object.entries(WEAPON_POSES)){
  assert.ok(OUTFIT_POSES.includes(pose));
  assert.ok(Math.hypot(grip[0]-tip[0],grip[1]-tip[1])>.2);
 }
});
test('bates especiales, mini Luna y mini Sol son imágenes únicas guardadas en archivos',()=>{
 const trout=assertWebP(bakedAssetUrl('bat','trucha'));
 const broom=assertWebP(bakedAssetUrl('bat','escoba'));
 const wire=assertWebP(bakedAssetUrl('bat','alambre'));
 assert.equal(new Set([trout,broom,wire]).size,3);
 const moon=assertWebP(bakedAssetUrl('ball','luna'));
 const sun=assertWebP(bakedAssetUrl('ball','sol'));
 const earth=assertWebP(bakedAssetUrl('ball','tierra'));
 const yellow=assertWebP(bakedAssetUrl('ball','sun'));
 assert.equal(new Set([moon,sun,earth,yellow]).size,4);
});
test('cada selección prepara las poses completas y su propio bate y pelota',()=>{
 const options=equippedAssetPaths('futbol_azulgrana','trucha','luna');
 assert.equal(options.length,12);
 assert.ok(options.includes(bakedAssetUrl('outfit','futbol_azulgrana','follow')));
 assert.ok(options.includes(bakedAssetUrl('outfit','futbol_azulgrana','follow',true)));
 assert.ok(options.includes(bakedAssetUrl('bat','trucha')));
 assert.ok(options.includes(bakedAssetUrl('ball','luna')));
 assert.deepEqual(equippedAssetPaths('red','classic','classic'),[...OUTFIT_POSES.map(pose=>bakedAssetUrl('outfit','red',pose)),...OUTFIT_POSES.map(pose=>bakedAssetUrl('outfit','red',pose,true)),bakedAssetUrl('bat','classic'),bakedAssetUrl('ball','classic')]);
 assert.throws(()=>bakedAssetUrl('outfit','../../bad','ready'));
});
test('el sprite completo se elige por pose, sin volver a pintar el cuerpo encima',()=>{
 const sprite=new BatterSprites({getContext:()=>null});
 const original={naturalWidth:194,naturalHeight:347};
 sprite.images={ready:original,ball:original};
 const save=initialSave();
 save.equippedOutfit='blue';
 const dressed={naturalWidth:194,naturalHeight:347,id:'uniforme-azul-completo'};
 sprite.bakedImages.set(bakedAssetUrl('outfit','blue','ready'),dressed);
 assert.equal(sprite.getStyledPose('ready',save),dressed);
 assert.equal(sprite.getStyledPose('ready',save),dressed);
 const moon={naturalWidth:160,naturalHeight:160,id:'moon-webp'};
 save.equippedBall='luna';
 sprite.bakedImages.set(bakedAssetUrl('ball','luna'),moon);
 assert.equal(sprite.getStyledBall(save),moon);
});
test('compra antigua y habilidad intactas tras la migración visual',()=>{
 const save=sanitizeSave({version:3,coins:5000,levels:{power:49,swing:17,multiplier:9},
  ownedOutfits:['red','blue'],equippedOutfit:'blue',
  owned:['classic','gold'],equipped:'gold',
  ownedBalls:['classic','sun'],equippedBall:'sun'});
 assert.equal(save.equippedOutfit,'blue');
 assert.equal(save.equipped,'gold');
 assert.equal(save.equippedBall,'sun');
 const shot=calculateShot(save.levels,0);
 const earnings=coinRewardBreakdown(965,save.levels);
 const originalCoins=save.coins;
 assert.equal(equipCosmetic(save,'outfit','blue'),'equipped');
 assert.equal(save.coins,originalCoins);
 assert.deepEqual(calculateShot(save.levels,0),shot);
 assert.deepEqual(coinRewardBreakdown(965,save.levels),earnings);
});
test('el código de juego no usa las superposiciones rectangulares anteriores',()=>{
 const game=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
 const sprite=readFileSync(new URL('../src/sprites.js',import.meta.url),'utf8');
 const assets=readFileSync(new URL('../src/baked-assets.js',import.meta.url),'utf8');
 const wf=readFileSync(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8');
 assert.doesNotMatch(game,/makeCosmeticPreview/);
 assert.doesNotMatch(sprite,/composeSpecialPose|overlayOutfit|makeCosmeticCanvas|paintWeapon/);
 assert.match(sprite,/getStyledPose\(pose,save\)/);
 assert.match(sprite,/bakedAssetUrl\('outfit',outfit\.id,pose/);
 assert.match(game,/img\.src=cosmeticPreviewUrl\(this\.shopSection,item\.id\)/);
 assert.match(wf,/python tools\/build_cosmetics\.py/);
 assert.match(assets,/BAKED_ASSET_COUNT=661/);
});

test('0.55: las anclas siguen la mano y la punta del bate de las cinco poses originales',()=>{
 assert.ok(WEAPON_POSES.loaded.grip[0]<.2);assert.ok(WEAPON_POSES.loaded.tip[0]>.4);
 assert.ok(WEAPON_POSES.follow.grip[0]<.4);assert.ok(WEAPON_POSES.contact.tip[0]>.85);
 const generator=readFileSync(new URL('../tools/build_cosmetics.py',import.meta.url),'utf8');
 assert.match(generator,/BAT_FRAME_MASKS/);assert.doesNotMatch(generator,/wood_tone=/);
});

test('las 146 vistas previas son archivos únicos del catálogo, sin emoji sustituto',()=>{
 const entries=[...BAT_CATALOG.map(item=>['bat',item]),...OUTFIT_CATALOG.map(item=>['outfit',item]),...BALL_CATALOG.map(item=>['ball',item])];
 assert.equal(entries.length,146);
 const urls=entries.map(([category,item])=>cosmeticPreviewUrl(category,item.id));
 assert.equal(new Set(urls).size,146);
 urls.forEach(assertWebP);
 const game=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
 assert.match(game,/img\.onload=\(\)=>\{img\.hidden=false;status\.hidden=true\}/);
 assert.doesNotMatch(game,/preview\.textContent=item\.emoji/);
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 assert.match(sw,/previews\.length!==146/);
 const workflow=readFileSync(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8');
 assert.match(workflow,/git add assets\/baked/);
});

test('Dorado campeón usa acabado de oro y tejido negro en las cinco poses',()=>{
 const gen=readFileSync(new URL('../tools/build_cosmetics.py',import.meta.url),'utf8');
 assert.match(gen,/champion_helmet/);assert.match(gen,/champion_cloth/);
 const gold=OUTFIT_CATALOG.find(i=>i.id==='gold');assert.equal(gold.price,2400);
 for(const pose of OUTFIT_POSES){const g=assertWebP(bakedAssetUrl('outfit','gold',pose));assert.notEqual(g,assertWebP(bakedAssetUrl('outfit','red',pose)));assert.notEqual(g,assertWebP(bakedAssetUrl('outfit','blue',pose)));assertWebP(bakedAssetUrl('outfit','gold',pose,true));}
});

test('el uniforme original también usa el fotograma reparado cuando está disponible',()=>{
 const sprites=new BatterSprites({getContext:()=>null});const original={naturalWidth:194,naturalHeight:347},repaired={...original,id:'repaired'};
 sprites.images.ready=original;sprites.bakedImages.set(bakedAssetUrl('outfit','red','ready'),repaired);
 assert.equal(sprites.getStyledPose('ready',initialSave()),repaired);
});


test('escoba and Canary banana use the exact approved full artwork',()=>{
 for(const id of ['escoba','platano']){
  const source=readFileSync(new URL('../assets/approved/bats/'+id+'.webp',import.meta.url));
  const baked=readFileSync(new URL('../assets/baked/bats/'+id+'.webp',import.meta.url));
  assert.equal(source.toString('ascii',8,12),'WEBP');
  assert.ok(source.length>9000);
  assert.deepEqual(baked,source);
  assert.match(bakedAssetUrl('bat',id),/v=0\.77\.5$/);
 }
 assert.equal(BAT_CATALOG.find(x=>x.id==='platano').name,'Plátano de Canarias');
 assert.equal(BAT_CATALOG.find(x=>x.id==='platano').price,3100);
 assert.equal(BAT_CATALOG.find(x=>x.id==='escoba').price,2600);
});


test('approved orange and snowball art survives the bake byte for byte',()=>{
 for(const [id,price] of [['naranja',4800],['nieve',5500]]){
  const approved=readFileSync(new URL('../assets/approved/balls/'+id+'.webp',import.meta.url));
  const baked=readFileSync(new URL('../assets/baked/balls/'+id+'.webp',import.meta.url));
  assert.equal(approved.toString('ascii',8,12),'WEBP');
  assert.deepEqual(baked,approved);
  assert.match(bakedAssetUrl('ball',id),/v=0\.77\.8$/);
  assert.equal(BALL_CATALOG.find(x=>x.id===id).price,price);
 }
});


test('approved thunder hammer artwork is preserved exactly',()=>{
 const approved=readFileSync(new URL('../assets/approved/bats/martillo.webp',import.meta.url));
 const baked=readFileSync(new URL('../assets/baked/bats/martillo.webp',import.meta.url));
 assert.equal(approved.toString('ascii',8,12),'WEBP');
 assert.deepEqual(baked,approved);
 assert.match(bakedAssetUrl('bat','martillo'),/v=0\.77\.10$/);
 assert.equal(BAT_CATALOG.find(x=>x.id==='martillo').price,6500);
});


test('approved beach ball artwork is preserved exactly',()=>{
 const approved=readFileSync(new URL('../assets/approved/balls/playa.webp',import.meta.url));
 const baked=readFileSync(new URL('../assets/baked/balls/playa.webp',import.meta.url));
 assert.equal(approved.toString('ascii',8,12),'WEBP');
 assert.deepEqual(baked,approved);
 assert.match(bakedAssetUrl('ball','playa'),/v=0\.77\.11$/);
 assert.equal(BALL_CATALOG.find(x=>x.id==='playa').price,4100);
});


test('approved trout bat artwork survives the bake',()=>{
 const approved=readFileSync(new URL('../assets/approved/bats/trucha.webp',import.meta.url));
 const baked=readFileSync(new URL('../assets/baked/bats/trucha.webp',import.meta.url));
 assert.equal(approved.toString('ascii',8,12),'WEBP');
 assert.deepEqual(baked,approved);
 assert.match(bakedAssetUrl('bat','trucha'),/v=0\.77\.12$/);
 assert.equal(BAT_CATALOG.find(x=>x.id==='trucha').price,4200);
});


test('approved Mini Sol plasma artwork survives the bake byte for byte',()=>{
 const approved=readFileSync(new URL('../assets/approved/balls/sol.webp',import.meta.url));
 const baked=readFileSync(new URL('../assets/baked/balls/sol.webp',import.meta.url));
 assert.equal(approved.toString('ascii',8,12),'WEBP');
 assert.deepEqual(baked,approved);
 assert.match(bakedAssetUrl('ball','sol'),/v=0\.77\.15$/);
 assert.equal(BALL_CATALOG.find(x=>x.id==='sol').price,4300);
});


test('approved wire bat artwork survives the bake byte for byte',()=>{
 const approved=readFileSync(new URL('../assets/approved/bats/alambre.webp',import.meta.url));
 const baked=readFileSync(new URL('../assets/baked/bats/alambre.webp',import.meta.url));
 assert.equal(approved.toString('ascii',8,12),'WEBP');
 assert.deepEqual(baked,approved);
 assert.match(bakedAssetUrl('bat','alambre'),/v=0\.77\.17$/);
 assert.equal(BAT_CATALOG.find(x=>x.id==='alambre').price,4600);
});


test('approved hockey stick artwork survives the bake byte for byte',()=>{
 const approved=readFileSync(new URL('../assets/approved/bats/hockey.webp',import.meta.url));
 const baked=readFileSync(new URL('../assets/baked/bats/hockey.webp',import.meta.url));
 assert.equal(approved.toString('ascii',8,12),'WEBP');
 assert.deepEqual(baked,approved);
 assert.match(bakedAssetUrl('bat','hockey'),/v=0\.77\.18$/);
 assert.equal(BAT_CATALOG.find(x=>x.id==='hockey').price,4400);
});


test('approved rake artwork survives the bake byte for byte',()=>{
 const approved=readFileSync(new URL('../assets/approved/bats/rastrillo.webp',import.meta.url));
 const baked=readFileSync(new URL('../assets/baked/bats/rastrillo.webp',import.meta.url));
 assert.equal(approved.toString('ascii',8,12),'WEBP');
 assert.deepEqual(baked,approved);
 assert.match(bakedAssetUrl('bat','rastrillo'),/v=0\.77\.20$/);
 assert.equal(BAT_CATALOG.find(x=>x.id==='rastrillo').price,4800);
});

 test('approved pirate peg leg artwork is preserved exactly',()=>{const approved=readFileSync(new URL('../assets/approved/bats/pata_de_palo.webp',import.meta.url));const baked=readFileSync(new URL('../assets/baked/bats/pata_de_palo.webp',import.meta.url));assert.deepEqual(baked,approved);assert.equal(approved.toString('ascii',8,12),'WEBP');assert.match(bakedAssetUrl('bat','pata_de_palo'),/v=0\.77\.21$/);assert.equal(BAT_CATALOG.find(x=>x.id==='pata_de_palo').price,5900);});

 test('Blaugrana usa cinco poses completas de futbolista, con y sin bate, y conserva sus anclas',()=>{
 const item=OUTFIT_CATALOG.find(x=>x.id==='futbol_azulgrana');
 assert.equal(item.name,'Fútbol Blaugrana');assert.equal(item.price,2700);
 assert.deepEqual(OUTFIT_WEAPON_POSES.futbol_azulgrana,OUTFIT_WEAPON_POSES.futbol_rojo);
 for(const pose of OUTFIT_POSES)for(const noBat of [false,true]){
  const url=bakedAssetUrl('outfit',item.id,pose,noBat);assert.match(url,/v=0\.77\.42$/);
  assert.notEqual(assertWebP(url),assertWebP(bakedAssetUrl('outfit','futbol_rojo',pose,noBat)));
 }
 const generator=readFileSync(new URL('../tools/build_cosmetics.py',import.meta.url),'utf8');
 assert.match(generator,/blaugrana_uniform\(baked,pose\)/);
 });

test('Guardameta naranja uses five approved original sprites and matching weapon registration',()=>{
 const item=OUTFIT_CATALOG.find(x=>x.id==='portero');assert.equal(item.price,4800);
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/portero/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES.portero,anchors);
 for(const pose of OUTFIT_POSES){
  const source=readFileSync(new URL('../assets/approved/outfits/portero/'+pose+'-nobat.webp',import.meta.url));
  assert.equal(source.toString('ascii',8,12),'WEBP');
  for(const noBat of [false,true]){
   const url=bakedAssetUrl('outfit',item.id,pose,noBat);assert.match(url,/v=0\.77\.45$/);
   assert.notEqual(assertWebP(url),assertWebP(bakedAssetUrl('outfit','futbol_rojo',pose,noBat)));
  }
 }
 const generator=readFileSync(new URL('../tools/build_cosmetics.py',import.meta.url),'utf8');
 assert.doesNotMatch(generator,/goalkeeper_uniform/);
});

test('Guardameta boots are grounded in every frame and the equipped bat follows the same offset',()=>{
 for(const pose of OUTFIT_POSES){
  const a=OUTFIT_WEAPON_POSES.portero[pose],sole=pose==='follow'?354:353;
  assert.equal(a.footY,sole/384);
  const origin=batterOriginY(700,384,a);
  assert.equal(origin+sole,700);
  const weapon=weaponPlacement(pose,100,origin,384,384,'portero');
  assert.equal(weapon.y,origin+a.grip[1]*384);
 }
 assert.equal(batterOriginY(700,384,null),316);
});

test('Fútbol Merengue has five approved independent sprites, interchangeable bats and grounded soles',()=>{
 const item=OUTFIT_CATALOG.find(x=>x.id==='futbol_blanco');assert.equal(item.name,'Fútbol Merengue');assert.equal(item.price,2600);
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/futbol_blanco/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES.futbol_blanco,anchors);
 for(const pose of OUTFIT_POSES){
  const a=anchors[pose],source=readFileSync(new URL('../assets/approved/outfits/futbol_blanco/'+pose+'-nobat.webp',import.meta.url));
  assert.equal(source.toString('ascii',8,12),'WEBP');
  assert.ok(a.footY>0.8&&a.footY<1);
  const norm=JSON.parse(readFileSync(new URL('../assets/approved/outfits/futbol_blanco/scale-normalized.json',import.meta.url),'utf8'));
  const [w,h]=norm.frames[pose].size,origin=batterOriginY(700,h,a);
  assert.ok(Math.abs(origin+h*a.footY-700)<1e-8);
  const grip=weaponPlacement(pose,0,origin,w,h,'futbol_blanco');
  assert.equal(grip.y,origin+a.grip[1]*h);
  assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));
  assert.ok(norm.after>norm.before);
  for(const noBat of [false,true]){
   const url=bakedAssetUrl('outfit',item.id,pose,noBat);assert.match(url,/v=0\.77\.204$/);
   assert.notEqual(assertWebP(url),assertWebP(bakedAssetUrl('outfit','futbol_rojo',pose,noBat)));
  }
 }
});

test('Fútbol árbitro has five approved helmet-free referee sprites and grounded soles',()=>{
 const item=OUTFIT_CATALOG.find(x=>x.id==='futbol_amarillo');assert.equal(item.name,'Fútbol árbitro');assert.equal(item.price,3000);
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/futbol_amarillo/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES.futbol_amarillo,anchors);
 const hashes=new Set();
 for(const pose of OUTFIT_POSES){
  const source=readFileSync(new URL('../assets/approved/outfits/futbol_amarillo/'+pose+'-nobat.webp',import.meta.url));
  assert.equal(source.toString('ascii',8,12),'WEBP');
  hashes.add(createHash('sha256').update(source).digest('hex'));
  const a=anchors[pose];assert.equal(a.footY,365/384);
  assert.equal(batterOriginY(700,384,a)+365,700);
  const grip=weaponPlacement(pose,0,335,480,384,item.id);assert.equal(grip.y,335+a.grip[1]*384);
  for(const noBat of [false,true]){
   const url=bakedAssetUrl('outfit',item.id,pose,noBat);assert.match(url,/v=0\.77\.55$/);
   assert.notEqual(assertWebP(url),assertWebP(bakedAssetUrl('outfit','futbol_rojo',pose,noBat)));
  }
 }
 assert.equal(hashes.size,5);
});

test('llave inglesa, sartén, guitarra y micrófono conservan el arte gráfico real en ambos catálogos',()=>{
 const hashes={llave:'99ab2e8698d9646829b361b0cebbec957cd0590c',sarten:'b2e707ccfd6de2de47506cf98c7559d4f7b794a4',guitarra:'5cae050b7ae7459c5b7aa8c4cddc947a3978a13e',microfono:'ade2945f71f38f961e3c1a704e9a64f9d76688a5'};
 for(const [id,hash] of Object.entries(hashes)){
  const uri=bakedAssetUrl('bat',id);
  assert.ok(uri.endsWith('?v=0.77.88'));
  const bytes=readFileSync(abs(uri.split('?')[0]));
  assert.ok(bytes.length>9000);
  assert.deepEqual(bytes,readFileSync(abs('./assets/approved/bats/'+id+'.webp')));
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),hash);
 }
});

test('epic weapons grow around the same grip in every batting pose',()=>{
 const factors={llave:1.22,sarten:1.28,guitarra:1.32,microfono:1.28};
 for(const outfit of OUTFIT_CATALOG)for(const pose of OUTFIT_POSES){
  const base=weaponPlacement(pose,100,200,300,400,outfit.id);
  for(const [id,factor] of Object.entries(factors)){
   const grown=weaponPlacement(pose,100,200,300,400,outfit.id,id);
   assert.equal(grown.x,base.x);assert.equal(grown.y,base.y);assert.equal(grown.angle,base.angle);
   assert.ok(Math.abs(grown.scale/base.scale-factor)<1e-9);
  }
  assert.deepEqual(weaponPlacement(pose,100,200,300,400,outfit.id,'gold'),base);
 }
});

test('dock fisherman has all five bespoke oilskin poses and independent bat versions',()=>{
 const item=OUTFIT_CATALOG.find(x=>x.id==='pescador');assert.equal(item.price,7900);assert.equal(item.bonus,15);
 const hashes=new Set();
 for(const pose of OUTFIT_POSES){
  const uri=bakedAssetUrl('outfit','pescador',pose);assert.match(uri,/v=0\.77\.188$/);
  const a=assertWebP(uri),b=assertWebP(bakedAssetUrl('outfit','pescador',pose,true));
  assert.notEqual(a,b);assert.notEqual(a,assertWebP(bakedAssetUrl('outfit','red',pose)));hashes.add(a);hashes.add(b);
 }
 assert.equal(hashes.size,10);
 assert.match(readFileSync(new URL('../tools/build_cosmetics.py',import.meta.url),'utf8'),/base=fisherman\(original,pose\)/);
});

test('carrot has independent sculpted baked artwork and a fresh cache key',()=>{
 const uri=bakedAssetUrl('bat','zanahoria');
 assert.match(uri,/zanahoria\.webp\?v=0\.77\.120$/);
 assertWebP(uri);
 assert.ok(statSync(abs(uri)).size>2000);
 const generator=readFileSync(new URL('../tools/build_cosmetics.py',import.meta.url),'utf8');
 assert.match(generator,/def carrot_bat\(\):/);
 assert.match(generator,/if item\["id"\]=="zanahoria":return carrot_bat\(\)/);
 assert.equal(BAT_CATALOG.find(x=>x.id==='zanahoria').price,9600);
});

test('swordfish uses distinctive sculpted artwork and preserves the price and grip dimensions',()=>{
 const uri=bakedAssetUrl('bat','pezespada');
 assert.match(uri,/pezespada\.webp\?v=0\.77\.123$/);
 assert.notEqual(assertWebP(uri),assertWebP(bakedAssetUrl('bat','trucha')));
 assert.ok(statSync(abs(uri)).size>2000);
 const generator=readFileSync(new URL('../tools/build_cosmetics.py',import.meta.url),'utf8');
 assert.match(generator,/def swordfish_bat\(\):/);
 assert.match(generator,/if item\["id"\]=="pezespada":return swordfish_bat\(\)/);
 assert.equal(BAT_CATALOG.find(x=>x.id==='pezespada').price,9700);
});

test('polished titanium has a unique baked metallic finish and unchanged catalog price',()=>{
 const uri=bakedAssetUrl('bat','titanio');
 assert.match(uri,/titanio\.webp\?v=0\.77\.124$/);
 assert.notEqual(assertWebP(uri),assertWebP(bakedAssetUrl('bat','classic')));
 assert.ok(statSync(abs(uri)).size>2000);
 const generator=readFileSync(new URL('../tools/build_cosmetics.py',import.meta.url),'utf8');
 assert.match(generator,/def titanium_bat\(\):/);
 assert.match(generator,/if item\["id"\]=="titanio":return titanium_bat\(\)/);
 assert.equal(BAT_CATALOG.find(x=>x.id==='titanio').price,2600);
});

test('urban plumber has ten independent registered WebP poses and uses the existing wrench',()=>{
 const item=OUTFIT_CATALOG.find(x=>x.id==='fontanero');assert.equal(item.price,5800);assert.equal(item.bonus,15);assert.equal(item.rarity,'ÉPICO');
 const hashes=new Set();for(const pose of OUTFIT_POSES){for(const noBat of [false,true]){const uri=bakedAssetUrl('outfit','fontanero',pose,noBat);assert.match(uri,/v=0\.77\.125$/);hashes.add(assertWebP(uri));assert.notEqual(assertWebP(uri),assertWebP(bakedAssetUrl('outfit','red',pose,noBat)));}const {grip,tip}=WEAPON_POSES[pose],dx=(tip[0]-grip[0])*300,dy=(tip[1]-grip[1])*400;assert.deepEqual(weaponPlacement(pose,100,200,300,400,'fontanero','llave'),{x:100+grip[0]*300,y:200+grip[1]*400,angle:Math.atan2(dy,dx),scale:Math.hypot(dx,dy)/292*1.22});}
 assert.equal(hashes.size,10);assert.ok(equippedAssetPaths('fontanero','llave','classic').includes(bakedAssetUrl('bat','llave')));
});

 test('approved golfer uses its five original transparent poses and aligned interchangeable bats',()=>{
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/golfista/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES.golfista,anchors);
 for(const pose of OUTFIT_POSES){
  const a=anchors[pose];assert.equal(a.footY,.95);
  assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));
  const withBat=bakedAssetUrl('outfit','golfista',pose),without=bakedAssetUrl('outfit','golfista',pose,true);
  assert.match(withBat,/v=0\.77\.187$/);assert.match(without,/v=0\.77\.187$/);
  assert.notEqual(assertWebP(withBat),assertWebP(without));
  assert.notEqual(assertWebP(without),assertWebP(bakedAssetUrl('outfit','red',pose,true)));
  const p=weaponPlacement(pose,0,0,560,480,'golfista','classic');assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);
 }
});

test('approved dock fisherman has aligned five-pose artwork and weapon registration',()=>{
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/pescador/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES.pescador,anchors);
 for(const pose of OUTFIT_POSES){const a=anchors[pose];assert.equal(a.footY,.95);assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));assert.notEqual(assertWebP(bakedAssetUrl('outfit','pescador',pose)),assertWebP(bakedAssetUrl('outfit','pescador',pose,true)));const p=weaponPlacement(pose,0,0,560,480,'pescador','classic');assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}
});

test('red boxer has five independent original transparent poses, compatible with every bat',()=>{
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/boxeo/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES.boxeo,anchors);
 const item=OUTFIT_CATALOG.find(x=>x.id==='boxeo');assert.equal(item.price,5200);assert.equal(item.bonus,15);
 const hashes=new Set();
 for(const pose of OUTFIT_POSES){
  const a=anchors[pose];assert.equal(a.footY,.95);
  assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));
  const source=readFileSync(new URL('../assets/approved/outfits/boxeo/'+pose+'-nobat.webp',import.meta.url));
  assert.equal(source.toString('ascii',8,12),'WEBP');
  for(const noBat of [false,true]){const uri=bakedAssetUrl('outfit','boxeo',pose,noBat);assert.match(uri,/v=0\.77\.212$/);hashes.add(assertWebP(uri));assert.notEqual(assertWebP(uri),assertWebP(bakedAssetUrl('outfit','red',pose,noBat)));}
  for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,'boxeo',bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}
 }
 assert.equal(hashes.size,10);
});

test('caveman bone uses original approved artwork, keeping its price and launch bonus',()=>{
 const item=BAT_CATALOG.find(x=>x.id==='hueso');
 assert.equal(item.price,8200);assert.equal(item.bonus,7);
 const uri=bakedAssetUrl('bat','hueso');assert.match(uri,/v=0\.77\.198$/);
 const original=readFileSync(new URL('../assets/approved/bats/hueso.webp',import.meta.url));
 const baked=readFileSync(abs(uri));
 assert.equal(original.toString('ascii',8,12),'WEBP');assert.deepEqual(baked,original);
 assert.notEqual(assertWebP(uri),assertWebP(bakedAssetUrl('bat','classic')));
});

test('astral wand uses original approved artwork and retains its catalogue bonus',()=>{
 const item=BAT_CATALOG.find(x=>x.id==='varita');
 assert.equal(item.price,9200);assert.equal(item.bonus,7);
 const uri=bakedAssetUrl('bat','varita');assert.match(uri,/v=0\.77\.199$/);
 const original=readFileSync(new URL('../assets/approved/bats/varita.webp',import.meta.url));
 const baked=readFileSync(abs(uri));
 assert.equal(original.toString('ascii',8,12),'WEBP');assert.deepEqual(baked,original);
 assert.notEqual(assertWebP(uri),assertWebP(bakedAssetUrl('bat','classic')));
});

test('gold champion uses a grounded rear finish and preserves its rarity bonus',()=>{
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/gold/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES.gold,anchors);
 const item=OUTFIT_CATALOG.find(x=>x.id==='gold');assert.equal(item.price,2400);assert.equal(item.bonus,10);
 const hashes=new Set();
 for(const pose of OUTFIT_POSES){
  const a=anchors[pose];assert.equal(a.footY,.95);
  assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));
  const source=readFileSync(new URL('../assets/approved/outfits/gold/'+pose+'-nobat.webp',import.meta.url));
  assert.equal(source.toString('ascii',8,12),'WEBP');
  for(const noBat of [false,true]){const uri=bakedAssetUrl('outfit','gold',pose,noBat);assert.match(uri,/v=0\.77\.211$/);hashes.add(assertWebP(uri));assert.notEqual(assertWebP(uri),assertWebP(bakedAssetUrl('outfit','red',pose,noBat)));}
  for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,'gold',bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}
 }
 assert.equal(hashes.size,10);
});

test('XL lollipop uses original approved artwork and preserves its price and launch bonus',()=>{
 const item=BAT_CATALOG.find(x=>x.id==='piruleta');assert.equal(item.price,5900);assert.equal(item.bonus,7);
 const uri=bakedAssetUrl('bat','piruleta');assert.match(uri,/v=0\.77\.202$/);
 const original=readFileSync(new URL('../assets/approved/bats/piruleta.webp',import.meta.url));
 const baked=readFileSync(abs(uri));assert.equal(original.toString('ascii',8,12),'WEBP');assert.deepEqual(baked,original);
 assert.notEqual(assertWebP(uri),assertWebP(bakedAssetUrl('bat','classic')));
});

test('volcanic bat uses original approved lava artwork and preserves catalogue stats',()=>{
 const item=BAT_CATALOG.find(x=>x.id==='fuego');assert.equal(item.price,4200);assert.equal(item.bonus,7);
 const uri=bakedAssetUrl('bat','fuego');assert.match(uri,/v=0\.77\.203$/);
 const original=readFileSync(new URL('../assets/approved/bats/fuego.webp',import.meta.url));
 const baked=readFileSync(abs(uri));assert.equal(original.toString('ascii',8,12),'WEBP');assert.deepEqual(baked,original);
 assert.notEqual(assertWebP(uri),assertWebP(bakedAssetUrl('bat','classic')));
});

test('classic red uses five modern approved poses with grounded soles and independent bat anchors',()=>{
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/red/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES.red,anchors);
 assert.equal(OUTFIT_CATALOG.find(x=>x.id==='red').price,0);
 const hashes=new Set();
 for(const pose of OUTFIT_POSES){
  const a=anchors[pose];assert.equal(a.footY,.95);
  assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));
  assert.equal(batterOriginY(700,480,a)+456,700);
  for(const noBat of [false,true]){const uri=bakedAssetUrl('outfit','red',pose,noBat);assert.match(uri,/v=0\.77\.210$/);hashes.add(assertWebP(uri));}
  for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,'red',bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}
 }
 assert.equal(hashes.size,10);
});

test('classic blue shares the modern red anatomy but has its own uniform and cache revision',()=>{
 const item=OUTFIT_CATALOG.find(x=>x.id==='blue');assert.equal(item.price,350);
 assert.deepEqual(OUTFIT_WEAPON_POSES.blue,OUTFIT_WEAPON_POSES.red);
 const hashes=new Set();
 for(const pose of OUTFIT_POSES){
  for(const noBat of [false,true]){
   const uri=bakedAssetUrl('outfit','blue',pose,noBat);assert.match(uri,/v=0\.77\.210$/);
   const hash=assertWebP(uri);hashes.add(hash);
   assert.notEqual(hash,assertWebP(bakedAssetUrl('outfit','red',pose,noBat)));
  }
  for(const bat of BAT_CATALOG)assert.deepEqual(weaponPlacement(pose,0,0,560,480,'blue',bat.id),weaponPlacement(pose,0,0,560,480,'red',bat.id));
 }
 assert.equal(hashes.size,10);
});

test('classic green shares the modern anatomy, keeps its price and has distinct art',()=>{
 const item=OUTFIT_CATALOG.find(x=>x.id==='green');assert.equal(item.price,780);
 assert.deepEqual(OUTFIT_WEAPON_POSES.green,OUTFIT_WEAPON_POSES.red);
 const hashes=new Set();
 for(const pose of OUTFIT_POSES){
  for(const noBat of [false,true]){
   const uri=bakedAssetUrl('outfit','green',pose,noBat);assert.match(uri,/v=0\.77\.210$/);
   const hash=assertWebP(uri);hashes.add(hash);
   for(const id of ['red','blue'])assert.notEqual(hash,assertWebP(bakedAssetUrl('outfit',id,pose,noBat)));
  }
  for(const bat of BAT_CATALOG)assert.deepEqual(weaponPlacement(pose,0,0,560,480,'green',bat.id),weaponPlacement(pose,0,0,560,480,'red',bat.id));
 }
 assert.equal(hashes.size,10);
});

test('classic purple shares the modern anatomy, keeps its price and has distinct art',()=>{
 const item=OUTFIT_CATALOG.find(x=>x.id==='purple');assert.equal(item.price,780);
 assert.deepEqual(OUTFIT_WEAPON_POSES.purple,OUTFIT_WEAPON_POSES.red);
 const hashes=new Set();
 for(const pose of OUTFIT_POSES){
  for(const noBat of [false,true]){
   const uri=bakedAssetUrl('outfit','purple',pose,noBat);assert.match(uri,/v=0\.77\.210$/);
   const hash=assertWebP(uri);hashes.add(hash);
   for(const id of ['red','blue','green'])assert.notEqual(hash,assertWebP(bakedAssetUrl('outfit',id,pose,noBat)));
  }
  for(const bat of BAT_CATALOG)assert.deepEqual(weaponPlacement(pose,0,0,560,480,'purple',bat.id),weaponPlacement(pose,0,0,560,480,'red',bat.id));
 }
 assert.equal(hashes.size,10);
});

test('retro baseball has five independent modern approved poses and interchangeable bats',()=>{
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/retro/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES.retro,anchors);
 assert.equal(OUTFIT_CATALOG.find(x=>x.id==='retro').price,3500);
 const hashes=new Set();
 for(const pose of OUTFIT_POSES){
  const a=anchors[pose];assert.equal(a.footY,.95);
  assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));
  assert.equal(batterOriginY(700,480,a)+456,700);
  for(const noBat of [false,true]){const uri=bakedAssetUrl('outfit','retro',pose,noBat);assert.match(uri,/v=0\.77\.210$/);const hash=assertWebP(uri);hashes.add(hash);for(const id of ['red','blue','green','purple'])assert.notEqual(hash,assertWebP(bakedAssetUrl('outfit',id,pose,noBat)));}
  for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,'retro',bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}
 }
 assert.equal(hashes.size,10);
});

test('classic and vintage finish use a new rear-facing source with leftward bat and grounded feet',()=>{
 const ids=['red','blue','green','purple','retro'];
 for(const id of ids){
  const a=OUTFIT_WEAPON_POSES[id].follow;
  assert.ok(a.grip[0]>a.tip[0]);assert.ok(a.grip[1]>a.tip[1]);
  assert.equal(a.footY,.95);
  assert.ok(a.grip[0]<.35&&a.grip[1]>.37);
  for(const pose of OUTFIT_POSES)assert.match(bakedAssetUrl('outfit',id,pose),/v=0\.77\.210$/);
 }
 for(const [id,expected] of [['red','63fd138ee12f7b13aded2513f8abb7198a2bfb7a'],['retro','1e836e874c5cf04ad5e9d74fd499e9fc6e3a7cac']]){
  const source=readFileSync(new URL('../assets/approved/outfits/'+id+'/follow-nobat.webp',import.meta.url));
  assert.equal(createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex'),expected);
 }
});


test('gold champion rear finish matches the grounded classic anchors and replaces the old frame',()=>{
 const a=OUTFIT_WEAPON_POSES.gold.follow;
 assert.deepEqual(a,OUTFIT_WEAPON_POSES.red.follow);
 assert.ok(a.grip[0]>a.tip[0]&&a.grip[1]>a.tip[1]);
 assert.equal(a.footY,.95);
 const old=readFileSync(new URL('../assets/approved/outfits/gold/follow-nobat.webp',import.meta.url));
 const baked=readFileSync(abs(bakedAssetUrl('outfit','gold','follow',true)));
 assert.notDeepEqual(baked,old);
 assert.notEqual(assertWebP(bakedAssetUrl('outfit','gold','follow',true)),assertWebP(bakedAssetUrl('outfit','red','follow',true)));
});


test('boxer uses a new grounded rear-facing follow pose with leftward interchangeable bat',()=>{
 const a=OUTFIT_WEAPON_POSES.boxeo.follow;
 assert.ok(a.grip[0]>a.tip[0]&&a.grip[1]>a.tip[1]);
 assert.equal(a.footY,.95);
 const source=readFileSync(new URL('../assets/approved/outfits/boxeo/follow-nobat.webp',import.meta.url));
 assert.equal(createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex'),'4ee48359951acf543157eb1965adb1b7aabff5e2');
 assert.match(bakedAssetUrl('outfit','boxeo','follow',true),/v=0\.77\.212$/);
});

test('Acróbata estelar uses five registered original poses with every bat',()=>{
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/acrobata/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES.acrobata,anchors);
 const item=OUTFIT_CATALOG.find(x=>x.id==='acrobata');
 assert.equal(item.name,'Acróbata estelar');assert.equal(item.price,8400);assert.equal(item.rarity,'ÉPICO');assert.equal(item.bonus,15);
 const hashes=new Set();
 for(const pose of OUTFIT_POSES){
  const a=anchors[pose];assert.equal(a.foot,.5);assert.equal(a.footY,.95);
  assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));
  assert.equal(batterOriginY(700,480,a)+456,700);
  const source=readFileSync(new URL('../assets/approved/outfits/acrobata/'+pose+'-nobat.webp',import.meta.url));
  assert.equal(source.toString('ascii',8,12),'WEBP');hashes.add(createHash('sha256').update(source).digest('hex'));
  assert.notEqual(assertWebP(bakedAssetUrl('outfit','acrobata',pose)),assertWebP(bakedAssetUrl('outfit','acrobata',pose,true)));
  assert.match(bakedAssetUrl('outfit','acrobata',pose),/v=0\.77\.226$/);
  for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,'acrobata',bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}
 }
 assert.equal(hashes.size,5);
});

test('Bastón estelar: real baked asset, standard grip and independent epic bonus',()=>{
 const item=BAT_CATALOG.find(x=>x.id==='baston_estelar');
 assert.equal(item.price,7800);assert.equal(item.rarity,'ÉPICO');assert.equal(item.bonus,7);
 const uri=bakedAssetUrl('bat',item.id);assert.match(uri,/v=0\.77\.227$/);
 assert.notEqual(assertWebP(uri),assertWebP(bakedAssetUrl('bat','varita')));
 for(const pose of OUTFIT_POSES)assert.deepEqual(weaponPlacement(pose,0,0,560,480,'acrobata',item.id),weaponPlacement(pose,0,0,560,480,'acrobata','classic'));
});

test('Rebel duo: five unique approved poses per character, all bats and matching registration',()=>{
 for(const id of ['arquera_ignea','panadero_rebelde']){
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/'+id+'/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES[id],anchors);
 const hashes=new Set();for(const pose of OUTFIT_POSES){const a=anchors[pose];assert.equal(a.footY,.95);assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));const uri=bakedAssetUrl('outfit',id,pose,true);assert.match(uri,/v=0\.77\.228$/);hashes.add(assertWebP(uri));assert.notEqual(assertWebP(bakedAssetUrl('outfit',id,pose)),assertWebP(uri));for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,id,bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}}assert.equal(hashes.size,5);
 const item=OUTFIT_CATALOG.find(x=>x.id===id);assert.equal(item.rarity,'ÉPICO');assert.equal(item.bonus,15);
 }
});

test('Twilight duo: five unique approved poses per character, all bats and matching registration',()=>{
 for(const id of ['edward_cullen','bella_swan']){
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/'+id+'/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES[id],anchors);
 const hashes=new Set();for(const pose of OUTFIT_POSES){const a=anchors[pose];assert.ok(a.footY>0&&a.footY<1);assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));const uri=bakedAssetUrl('outfit',id,pose,true);assert.match(uri,/v=0\.77\.240$/);hashes.add(assertWebP(uri));assert.notEqual(assertWebP(bakedAssetUrl('outfit',id,pose)),assertWebP(uri));for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,id,bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}}assert.equal(hashes.size,5);
 const item=OUTFIT_CATALOG.find(x=>x.id===id);assert.equal(item.rarity,'ÉPICO');assert.equal(item.bonus,15);
 }
});

test('Time travel duo: five unique approved poses per character, all bats and matching registration',()=>{
 for(const id of ['marty_mcfly','doc_brown']){
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/'+id+'/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES[id],anchors);
 const hashes=new Set();for(const pose of OUTFIT_POSES){const a=anchors[pose];assert.equal(a.footY,.95);assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));const uri=bakedAssetUrl('outfit',id,pose,true);assert.match(uri,/v=0\.77\.233$/);hashes.add(assertWebP(uri));assert.notEqual(assertWebP(bakedAssetUrl('outfit',id,pose)),assertWebP(uri));for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,id,bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}}assert.equal(hashes.size,5);
 const item=OUTFIT_CATALOG.find(x=>x.id===id);assert.equal(item.rarity,'ÉPICO');assert.equal(item.bonus,15);
 }
});

test('Magic academy duo: five unique approved poses per character, all bats and matching registration',()=>{
 for(const id of ['harry_potter','hermione_granger']){
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/'+id+'/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES[id],anchors);
 const hashes=new Set();for(const pose of OUTFIT_POSES){const a=anchors[pose];assert.equal(a.footY,.95);assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));const uri=bakedAssetUrl('outfit',id,pose,true);assert.match(uri,/v=0\.77\.237$/);hashes.add(assertWebP(uri));assert.notEqual(assertWebP(bakedAssetUrl('outfit',id,pose)),assertWebP(uri));for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,id,bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}}assert.equal(hashes.size,5);
 const item=OUTFIT_CATALOG.find(x=>x.id===id);assert.equal(item.rarity,'ÉPICO');assert.equal(item.bonus,15);
 }
});


test('two distinct school wands are baked and independently equipped',()=>{
 const ids=['varita_harry','varita_hermione'];
 const hashes=ids.map(id=>{const item=BAT_CATALOG.find(x=>x.id===id);assert.ok(item);assert.equal(item.design,'wand');const url=bakedAssetUrl('bat',id);assert.match(url,/v=0\.77\.237$/);return assertWebP(url);});
 assert.notEqual(hashes[0],hashes[1]);assert.notEqual(hashes[0],assertWebP(bakedAssetUrl('bat','varita')));
});

test('Victorian detective duo: five unique approved poses per character, all bats and matching registration',()=>{
 for(const id of ['sherlock_holmes','john_watson']){
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/'+id+'/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES[id],anchors);
 const hashes=new Set();for(const pose of OUTFIT_POSES){const a=anchors[pose];assert.equal(a.footY,.95);assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));const uri=bakedAssetUrl('outfit',id,pose,true);assert.match(uri,/v=0\.77\.238$/);hashes.add(assertWebP(uri));assert.notEqual(assertWebP(bakedAssetUrl('outfit',id,pose)),assertWebP(uri));for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,id,bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}}assert.equal(hashes.size,5);
 const item=OUTFIT_CATALOG.find(x=>x.id===id);assert.equal(item.rarity,'ÉPICO');assert.equal(item.bonus,15);
 }
});


test('detective equipment preserves exact independent illustrated assets',()=>{
 for(const id of ['lupa_detective','baston_victoriano']){
  const item=BAT_CATALOG.find(x=>x.id===id);assert.ok(item);assert.equal(item.bonus,7);
  const url=bakedAssetUrl('bat',id);assert.match(url,/v=0\.77\.238$/);assertWebP(url);
  assert.deepEqual(readFileSync(abs('./assets/baked/bats/'+id+'.webp')),readFileSync(abs('./assets/approved/bats/'+id+'.webp')));
 }
 assert.notEqual(assertWebP(bakedAssetUrl('bat','lupa_detective')),assertWebP(bakedAssetUrl('bat','baston_victoriano')));
});

test('Gothic literary duo: five unique approved poses per character, all bats and matching registration',()=>{
 for(const id of ['count_dracula','abraham_van_helsing']){
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/'+id+'/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES[id],anchors);
 const hashes=new Set();for(const pose of OUTFIT_POSES){const a=anchors[pose];assert.equal(a.footY,.95);assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));const uri=bakedAssetUrl('outfit',id,pose,true);assert.match(uri,/v=0\.77\.239$/);hashes.add(assertWebP(uri));assert.notEqual(assertWebP(bakedAssetUrl('outfit',id,pose)),assertWebP(uri));for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,id,bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}}assert.equal(hashes.size,5);
 const item=OUTFIT_CATALOG.find(x=>x.id===id);assert.equal(item.rarity,'ÉPICO');assert.equal(item.bonus,15);
 }
});

test('Gothic equipment preserves exact independent illustrated assets',()=>{
 for(const id of ['baston_dracula','estaca_van_helsing']){
  const item=BAT_CATALOG.find(x=>x.id===id);assert.ok(item);assert.equal(item.bonus,7);
  const url=bakedAssetUrl('bat',id);assert.match(url,/v=0\.77\.239$/);assertWebP(url);
  assert.deepEqual(readFileSync(abs('./assets/baked/bats/'+id+'.webp')),readFileSync(abs('./assets/approved/bats/'+id+'.webp')));
 }
 assert.notEqual(assertWebP(bakedAssetUrl('bat','baston_dracula')),assertWebP(bakedAssetUrl('bat','estaca_van_helsing')));
});


test('Twilight body scale matches Athletic without changing pose scale, foot or bat reference',()=>{
 for(const id of ['edward_cullen','bella_swan']){
  const report=JSON.parse(readFileSync(new URL('../assets/approved/outfits/'+id+'/scale-normalized.json',import.meta.url),'utf8'));
  assert.equal(report.reference,'futbol_rojo');
  assert.ok(Math.abs(OUTFIT_RENDER_SCALE[id]-report.factor)<1e-8);
  assert.ok(Math.abs(report.after*report.factor-report.referenceFraction)<1e-9);
  const heights=new Set(OUTFIT_POSES.map(p=>report.frames[p].size[1]));assert.equal(heights.size,1);
  for(const pose of OUTFIT_POSES){
   const a=OUTFIT_WEAPON_POSES[id][pose],frame=report.frames[pose],h=batterFrameHeight(300,id,a),w=h*frame.size[0]/frame.size[1];
   const origin=batterOriginY(500,h,a);assert.ok(Math.abs(origin+h*a.footY-500)<1e-9);
   const placement=weaponPlacement(pose,0,origin,w,h,id,'classic');
   assert.ok(Math.abs(placement.y-(origin+h*a.grip[1]))<1e-9);
   const size=weaponRenderScale(placement,h,'classic',pose,id,undefined,300);
   assert.ok(size.x<=300*.64/292+1e-9);assert.equal(size.x,size.y);
  }
  assert.equal(batterFrameHeight(300,id,null),300);
 }
 assert.equal(batterFrameHeight(300,'futbol_rojo',OUTFIT_WEAPON_POSES.futbol_rojo.ready),300);
});


test('all 57 characters follow the Athletic scale standard, with grounded soles and normalized preview files',()=>{
 const report=JSON.parse(readFileSync(abs('./assets/baked/outfit-scale.json'),'utf8'));
 const manifest=JSON.parse(readFileSync(abs('./assets/baked/manifest.json'),'utf8'));
 assert.equal(report.reference,'futbol_rojo');assert.equal(report.poseTolerance,.03);
 assert.equal(Object.keys(report.characters).length,OUTFIT_CATALOG.length);
 assert.equal(Object.keys(OUTFIT_RENDER_SCALE).length,OUTFIT_CATALOG.length);
 assert.equal(Object.keys(OUTFIT_FRAME_LAYOUT).length,OUTFIT_CATALOG.length);
 assert.equal(manifest.counts.previewFrames,OUTFIT_CATALOG.length);
 assert.equal(manifest.counts.totalWithPreviews,BAKED_ASSET_COUNT+OUTFIT_CATALOG.length);
 const hashes=new Set();let frames=0;
 for(const item of OUTFIT_CATALOG){
  const id=item.id,entry=report.characters[id];assert.ok(entry);
  assert.ok(Math.abs(entry.poses.ready.finalRatio-1)<1e-9,id);
  assert.equal(OUTFIT_RENDER_SCALE[id],entry.baseScale);
  const poses=id==='cricket'?[...OUTFIT_POSES,'sweep']:OUTFIT_POSES;
  for(const pose of poses){
   frames++;const m=entry.poses[pose],layout=OUTFIT_FRAME_LAYOUT[id][pose];assert.ok(m&&layout);
   assert.ok(Math.abs(m.finalRatio-1)<=.03+1e-8,id+' '+pose);
   assert.equal(layout.scale,m.scale);
   const a=batterRegistration(id,pose,true),h=batterFrameHeight(300,id,a,pose),w=h*m.size[0]/m.size[1];
   const y=batterOriginY(500,h,a);assert.ok(Math.abs(y+h*m.bbox[3]/m.size[1]-500)<1e-8,id+' '+pose);
   assert.ok(Math.abs(h*m.height-300*report.referenceHeights[pose]*m.finalRatio)<1e-8);
   const p=weaponPlacement(pose,0,y,w,h,id,'classic');assert.equal(p.x,w*a.grip[0]);assert.equal(p.y,y+h*a.grip[1]);
   for(const bat of ['classic','microfono']){
    const size=weaponRenderScale(p,h,bat,pose,id,undefined,300,a.footY);
    assert.ok(size.x>0&&size.x<=300*(bat==='classic'?.64:.50)/292+1e-8);assert.equal(size.x,size.y);
   }
  }
  assert.equal(batterRegistration(id,'ready',false),null);assert.equal(batterFrameHeight(300,id,null),300);
  const preview=cosmeticPreviewUrl('outfit',id);assert.equal(preview,'./assets/baked/outfits/'+id+'/preview.webp?v='+JSON.parse(readFileSync(abs('./package.json'),'utf8')).version);hashes.add(assertWebP(preview));
  assert.ok(Math.abs(entry.preview.bodyHeight-report.preview.bodyHeight)<=2);
  assert.ok(Math.abs(entry.preview.sole-report.preview.baseline)<=2);
  assert.ok(entry.preview.bounds[0]>=2&&entry.preview.bounds[1]>=2&&entry.preview.bounds[2]<=report.preview.size-2&&entry.preview.bounds[3]<=report.preview.size-2);
 }
 assert.equal(frames,OUTFIT_CATALOG.length*5+1);assert.equal(hashes.size,OUTFIT_CATALOG.length);
 assert.equal(cosmeticPreviewUrl('bat','classic'),bakedAssetUrl('bat','classic'));
 assert.equal(cosmeticPreviewUrl('ball','classic'),bakedAssetUrl('ball','classic'));
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');assert.match(sw,/normalizedPreviews\.slice/);
});

test('Frankenstein literary duo: five unique approved poses per character, all bats and matching registration',()=>{
 for(const id of ['victor_frankenstein','frankenstein_creature']){
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/'+id+'/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES[id],anchors);
 const hashes=new Set();for(const pose of OUTFIT_POSES){const a=anchors[pose];assert.equal(a.footY,.95);assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));const uri=bakedAssetUrl('outfit',id,pose,true);assert.match(uri,/v=0\.77\.242$/);hashes.add(assertWebP(uri));assert.notEqual(assertWebP(bakedAssetUrl('outfit',id,pose)),assertWebP(uri));for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,id,bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}}assert.equal(hashes.size,5);
 const item=OUTFIT_CATALOG.find(x=>x.id===id);assert.equal(item.rarity,'ÉPICO');assert.equal(item.bonus,15);
 }
});

test('Electrical equipment preserves exact independent illustrated assets',()=>{
 for(const id of ['bobina_victor','electrodo_criatura']){
  const item=BAT_CATALOG.find(x=>x.id===id);assert.ok(item);assert.equal(item.bonus,7);
  const url=bakedAssetUrl('bat',id);assert.match(url,id==='bobina_victor'?/v=0\.77\.256$/:/v=0\.77\.257$/);assertWebP(url);
  assert.deepEqual(readFileSync(abs('./assets/baked/bats/'+id+'.webp')),readFileSync(abs('./assets/approved/bats/'+id+'.webp')));
 }
 assert.notEqual(assertWebP(bakedAssetUrl('bat','bobina_victor')),assertWebP(bakedAssetUrl('bat','electrodo_criatura')));
 const coil=readFileSync(abs('./assets/approved/bats/bobina_victor.webp'));
 assert.equal(createHash('sha1').update('blob '+coil.length+String.fromCharCode(0)).update(coil).digest('hex'),'3b51bd88701607494f9e29765aff93800f92fbc1');
 const electrode=readFileSync(abs('./assets/approved/bats/electrodo_criatura.webp'));
 assert.equal(createHash('sha1').update('blob '+electrode.length+String.fromCharCode(0)).update(electrode).digest('hex'),'a5c4c7455a0e6cbe31c03cda464542ecdffcf211');
});

test('Original fantasy duo: five unique approved poses per character, all bats and matching registration',()=>{
 for(const id of ['exploradora_fantastica','maestro_del_te']){
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/'+id+'/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES[id],anchors);
 const hashes=new Set();for(const pose of OUTFIT_POSES){const a=anchors[pose];assert.equal(a.footY,.95);assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));const uri=bakedAssetUrl('outfit',id,pose,true);assert.match(uri,/v=0\.77\.243$/);hashes.add(assertWebP(uri));assert.notEqual(assertWebP(bakedAssetUrl('outfit',id,pose)),assertWebP(uri));for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,id,bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}}assert.equal(hashes.size,5);
 const item=OUTFIT_CATALOG.find(x=>x.id===id);assert.equal(item.rarity,'ÉPICO');assert.equal(item.bonus,15);
 }
});

test('Tea party equipment preserves exact independent illustrated assets',()=>{
 for(const id of ['mazo_flamenco','baston_tetera']){
  const item=BAT_CATALOG.find(x=>x.id===id);assert.ok(item);assert.equal(item.bonus,7);
  const url=bakedAssetUrl('bat',id);assert.match(url,/v=0\.77\.243$/);assertWebP(url);
  assert.deepEqual(readFileSync(abs('./assets/baked/bats/'+id+'.webp')),readFileSync(abs('./assets/approved/bats/'+id+'.webp')));
 }
 assert.notEqual(assertWebP(bakedAssetUrl('bat','mazo_flamenco')),assertWebP(bakedAssetUrl('bat','baston_tetera')));
});

test('Quixote literary duo: five unique approved poses per character, all bats and matching registration',()=>{
 for(const id of ['don_quijote','sancho_panza']){
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/'+id+'/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES[id],anchors);
 const hashes=new Set();for(const pose of OUTFIT_POSES){const a=anchors[pose];assert.equal(a.footY,.95);assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));const uri=bakedAssetUrl('outfit',id,pose,true);assert.match(uri,/v=0\.77\.250$/);hashes.add(assertWebP(uri));assert.notEqual(assertWebP(bakedAssetUrl('outfit',id,pose)),assertWebP(uri));for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,id,bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}}assert.equal(hashes.size,5);
 const item=OUTFIT_CATALOG.find(x=>x.id===id);assert.equal(item.rarity,'ÉPICO');assert.equal(item.bonus,15);
 }
});

test('Quixote equipment preserves exact independent illustrated assets',()=>{
 for(const id of ['lanza_quijote','cucharon_sancho']){
  const item=BAT_CATALOG.find(x=>x.id===id);assert.ok(item);assert.equal(item.bonus,7);
  const url=bakedAssetUrl('bat',id);assert.match(url,/v=0\.77\.250$/);assertWebP(url);
  assert.deepEqual(readFileSync(abs('./assets/baked/bats/'+id+'.webp')),readFileSync(abs('./assets/approved/bats/'+id+'.webp')));
 }
 assert.notEqual(assertWebP(bakedAssetUrl('bat','lanza_quijote')),assertWebP(bakedAssetUrl('bat','cucharon_sancho')));
});

test('Sherwood literary duo: five unique approved poses per character, all bats and matching registration',()=>{
 for(const id of ['robin_hood','little_john']){
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/'+id+'/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES[id],anchors);
 const hashes=new Set();for(const pose of OUTFIT_POSES){const a=anchors[pose];assert.equal(a.footY,.95);assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));const uri=bakedAssetUrl('outfit',id,pose,true);assert.match(uri,/v=0\.77\.251$/);hashes.add(assertWebP(uri));assert.notEqual(assertWebP(bakedAssetUrl('outfit',id,pose)),assertWebP(uri));for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,id,bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}}assert.equal(hashes.size,5);
 const item=OUTFIT_CATALOG.find(x=>x.id===id);assert.equal(item.rarity,'ÉPICO');assert.equal(item.bonus,15);
 }
});

test('Sherwood equipment preserves exact independent illustrated assets',()=>{
 for(const id of ['flecha_robin','baston_little_john']){
  const item=BAT_CATALOG.find(x=>x.id===id);assert.ok(item);assert.equal(item.bonus,7);
  const url=bakedAssetUrl('bat',id);assert.match(url,/v=0\.77\.251$/);assertWebP(url);
  assert.deepEqual(readFileSync(abs('./assets/baked/bats/'+id+'.webp')),readFileSync(abs('./assets/approved/bats/'+id+'.webp')));
 }
 assert.notEqual(assertWebP(bakedAssetUrl('bat','flecha_robin')),assertWebP(bakedAssetUrl('bat','baston_little_john')));
});

test('Arthurian literary duo: five unique approved poses per character, all bats and matching registration',()=>{
 for(const id of ['rey_arturo','merlin']){
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/'+id+'/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES[id],anchors);
 const hashes=new Set();for(const pose of OUTFIT_POSES){const a=anchors[pose];assert.equal(a.footY,.95);assert.ok([...a.grip,...a.tip].every(v=>v>0&&v<1));const uri=bakedAssetUrl('outfit',id,pose,true);assert.match(uri,/v=0\.77\.252$/);hashes.add(assertWebP(uri));assert.notEqual(assertWebP(bakedAssetUrl('outfit',id,pose)),assertWebP(uri));for(const bat of BAT_CATALOG){const p=weaponPlacement(pose,0,0,560,480,id,bat.id);assert.equal(p.x,a.grip[0]*560);assert.equal(p.y,a.grip[1]*480);assert.ok(p.scale>0);}}assert.equal(hashes.size,5);
 const item=OUTFIT_CATALOG.find(x=>x.id===id);assert.equal(item.rarity,id==='rey_arturo'?'LEYENDA':'ÉPICO');assert.equal(item.bonus,id==='rey_arturo'?25:15);
 }
});

test('Arthurian equipment preserves exact independent illustrated assets',()=>{
 for(const id of ['excalibur','baston_merlin']){
  const item=BAT_CATALOG.find(x=>x.id===id);assert.ok(item);assert.equal(item.bonus,7);
  const url=bakedAssetUrl('bat',id);assert.match(url,/v=0\.77\.252$/);assertWebP(url);
  assert.deepEqual(readFileSync(abs('./assets/baked/bats/'+id+'.webp')),readFileSync(abs('./assets/approved/bats/'+id+'.webp')));
 }
 assert.notEqual(assertWebP(bakedAssetUrl('bat','excalibur')),assertWebP(bakedAssetUrl('bat','baston_merlin')));
});
