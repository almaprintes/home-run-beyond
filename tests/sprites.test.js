import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {BatterSprites,BATTER_ASSETS,selectBatterPose,projectToScreen,weaponPlacement,weaponRenderScale,weaponAlphaBounds,WEAPON_REFERENCE_BOUNDS} from '../src/sprites.js';
import {pitcherBallPosition} from '../src/world.js';
import {bakedAssetUrl} from '../src/baked-assets.js';
import {initialSave} from '../src/logic.js';

test('las cinco poses aprobadas se seleccionan a lo largo de la acción',()=>{
 assert.equal(selectBatterPose({state:'ready'}),'ready');
 assert.equal(selectBatterPose({state:'pitching',pitch:.3}),'watch');
 assert.equal(selectBatterPose({state:'pitching',pitch:.88}),'loaded');
 assert.equal(selectBatterPose({state:'aiming',aimAngle:-.65}),'loaded');
 assert.equal(selectBatterPose({state:'aiming',aimAngle:0}),'loaded');
 assert.equal(selectBatterPose({state:'aiming',aimAngle:.65}),'loaded');
 assert.equal(selectBatterPose({state:'swinging',swingElapsed:.04}),'contact');
 assert.equal(selectBatterPose({state:'swinging',swingElapsed:.1}),'follow');
 assert.equal(selectBatterPose({state:'flight'}),null);
 assert.equal(selectBatterPose({state:'rest',ball:{z:120}}),null,'el bateador no sigue la pelota durante el resultado');
 assert.equal(selectBatterPose({state:'rest',ball:null}),'ready','tras un strike el bateador permanece visible');
});
test('todos los recortes originales son WebP locales y legibles',()=>{
 // Validate required sprites explicitly, and every registered image below.
 for(const key of ['ready','watch','loaded','contact','follow','ball','trail','spark','gull','squirrel','balloon'])assert.ok(BATTER_ASSETS[key],'Falta el sprite obligatorio '+key);
 for(const [key,path] of Object.entries(BATTER_ASSETS)){
  const name=new URL('../'+path.split('?')[0].slice(2),import.meta.url);
  assert.ok(existsSync(name),'Falta el sprite '+key);
  const bytes=readFileSync(name);
  assert.ok(bytes.length>2500,'Imagen inválida '+key);
  assert.equal(bytes.toString('ascii',0,4),'RIFF');
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
 }
 for(const name of ['character-sheet','animation-poses','game-assets-sheet']){
  assert.ok(existsSync(new URL('../assets/reference/'+name+'.webp',import.meta.url)));
 }
});
test('el bateador completo y el punto de contacto caben en iPhone vertical',()=>{
 const cam=[-6.7,7.5,-20.5],target=[-.8,3.5,12];
 const width=707,height=1536;
 const foot=projectToScreen(cam,target,[-2.3,.1,-5],width,height);
 const crown=projectToScreen(cam,target,[-2.3,8.2,-5],width,height);
 const pitch=projectToScreen(cam,target,[-4.5,2.5,-4.7],width,height);
 assert.ok(foot&&crown&&pitch);
 assert.ok(foot.x>0&&foot.x<width);
 assert.ok(foot.y>height*.4&&foot.y<height*.94);
 assert.ok(crown.y<foot.y&&pitch.x>foot.x,'la bola debe estar delante del bateador y no a su espalda');
 assert.ok(pitch.y>0&&pitch.y<height);
});
test('la pelota se genera frente al bate y en el punto final del lanzamiento',()=>{
 const game=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
 const world=readFileSync(new URL('../src/world.js',import.meta.url),'utf8');
 assert.match(game,/const b=\{x:-4\.5\+\(hit\.contactOffsetMm\|\|0\)\/1000,y:2\.5,z:-4\.7/);
 assert.ok(Math.abs(pitcherBallPosition(1).z+4.9)<1e-9);
 assert.equal(pitcherBallPosition(1).x,-4.5);
 assert.match(world,/const ball=pitcherBallPosition\(throwProgress\)/);
 assert.match(game,/this\.sprites\?\.draw\(this,zoom\)/);
 assert.match(world,/!!game\.spriteReady/);
 assert.match(world,/game\.sprites\?\.ballLoaded&&game\.sprites\?\.ctx/);
});
test('el canvas 2D es una capa visual no interactiva que se adapta a la pantalla',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const style=readFileSync(new URL('../style.css',import.meta.url),'utf8');
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 assert.match(html,/id="character-overlay"/);
 assert.match(style,/#character-overlay\{[^}]*pointer-events:none/);
 assert.match(html,/assets\/baseball\.webp/);
 assert.doesNotMatch(html,/id="aim-pointer"/);
 assert.doesNotMatch(readFileSync(new URL('../src/sprites.js',import.meta.url),'utf8'),/this\.images\['aim-center'\]/);
 assert.match(sw,/\.\/src\/sprites\.js/);
 assert.match(sw,/\.\/assets\/batter\/follow\.webp/);
 const sprites=new BatterSprites({getContext:()=>null});
 assert.equal(sprites.ready,false);
});

test('las armas completas se renderizan fuera del recorte del personaje, sin perder empuñadura',()=>{
 const sprites=new BatterSprites({getContext:()=>null});
 const original={naturalWidth:512,naturalHeight:720},dressed={naturalWidth:512,naturalHeight:720},
  batless={naturalWidth:512,naturalHeight:720},weapon={naturalWidth:320,naturalHeight:116};
 sprites.images.ready=original;
 sprites.bakedImages.set(bakedAssetUrl('outfit','red','ready'),dressed);
 sprites.bakedImages.set(bakedAssetUrl('outfit','red','ready',true),batless);
 sprites.bakedImages.set(bakedAssetUrl('bat','gold'),weapon);
 const save=initialSave();save.equipped='gold';
 assert.equal(sprites.getStyledPose('ready',save),batless,'se usa imagen sin bate para pintar cuerpo delante');
 const p=weaponPlacement('ready',100,300,270,380);
 assert.ok(p.scale>0);
 assert.ok(Number.isFinite(p.angle));
 const src=readFileSync(new URL('../src/sprites.js',import.meta.url),'utf8');
 const poseSource=src.slice(src.indexOf(' getStyledPose('),src.indexOf(' getStyledBall('));
 assert.doesNotMatch(poseSource,/document\.createElement\('canvas'\)/,'nunca cortar el bate dentro del recorte');
 const render=src.slice(src.indexOf(' draw(game,zoom='),src.indexOf(' if(!game.save?.reducedEffects)game.impactFX',src.indexOf(' draw(game,zoom=')));
 const weaponAt=render.indexOf('ctx.drawImage(weapon,-18,-58)');
 const bodyAt=render.indexOf('ctx.drawImage(sprite,originX,originY,widthPx,heightPx)');
 assert.ok(weaponAt>=0&&bodyAt>weaponAt,'el arma completa va detrás de manos y cuerpo');
 assert.ok(render.includes('weaponPlacement(pose,originX,originY,widthPx,heightPx,selectedOutfit.id,selectedBat.id)'));
});

test('Athletic uses the supplied full poses and its own grip coordinates',()=>{
 const data=JSON.parse(readFileSync(new URL('../assets/approved/outfits/futbol_rojo/anchors.json',import.meta.url),'utf8'));
 for(const [pose,anchor] of Object.entries(data)){
  const p=weaponPlacement(pose,10,20,300,365,'futbol_rojo');
  assert.ok(Math.abs(p.x-(10+anchor.grip[0]*300))<1e-6);
  assert.ok(Math.abs(p.y-(20+anchor.grip[1]*365))<1e-6);
  const source=readFileSync(new URL('../assets/approved/outfits/futbol_rojo/'+pose+'-nobat.webp',import.meta.url));
  assert.equal(source.toString('ascii',8,12),'WEBP');
  const a=readFileSync(new URL('../assets/baked/outfits/futbol_rojo/'+pose+'.webp',import.meta.url));
  const b=readFileSync(new URL('../assets/baked/outfits/futbol_rojo/'+pose+'-nobat.webp',import.meta.url));
  assert.notDeepEqual(a,b);
 }
});

test('Betis shares Athletic registration and has its own complete baked artwork',()=>{
 for(const pose of ['ready','watch','loaded','contact','follow']){
  assert.deepEqual(weaponPlacement(pose,10,20,300,365,'futbol_verde'),weaponPlacement(pose,10,20,300,365,'futbol_rojo'));
  for(const suffix of ['','-nobat']){
   const red=readFileSync(new URL('../assets/baked/outfits/futbol_rojo/'+pose+suffix+'.webp',import.meta.url));
   const green=readFileSync(new URL('../assets/baked/outfits/futbol_verde/'+pose+suffix+'.webp',import.meta.url));
   assert.equal(green.toString('ascii',8,12),'WEBP');
   assert.notDeepEqual(red,green);
  }
 }
 assert.match(bakedAssetUrl('outfit','futbol_verde'),/v=0\.77\.2$/);
});

test('approved basketball, sprinter and Wimbledon each have five full sprites with exact bat registration',()=>{
 for(const id of ['basket_negro','atletismo','tenis_blanco']){
  const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/'+id+'/anchors.json',import.meta.url),'utf8'));
  assert.deepEqual(Object.keys(anchors),['ready','watch','loaded','contact','follow']);
  assert.match(bakedAssetUrl('outfit',id),/v=0\.77\.4$/);
  for(const [pose,anchor] of Object.entries(anchors)){
   const p=weaponPlacement(pose,10,20,300,365,id);
   assert.ok(Math.abs(p.x-(10+anchor.grip[0]*300))<1e-6);
   assert.ok(Math.abs(p.y-(20+anchor.grip[1]*365))<1e-6);
   const read=path=>readFileSync(new URL('../assets/'+path,import.meta.url));
   const source=read('approved/outfits/'+id+'/'+pose+'-nobat.webp');
   const without=read('baked/outfits/'+id+'/'+pose+'-nobat.webp');
   const withBat=read('baked/outfits/'+id+'/'+pose+'.webp');
   for(const bytes of [source,without,withBat])assert.equal(bytes.toString('ascii',8,12),'WEBP');
   assert.notDeepEqual(without,withBat);
   assert.notDeepEqual(without,read('baked/outfits/futbol_rojo/'+pose+'-nobat.webp'));
  }
 }
});


test('approved ice hockey and Baskonia have ten complete frames per outfit and independent grip anchors',()=>{
 for(const id of ['hockey_hielo','basket_rojo']){
  const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/'+id+'/anchors.json',import.meta.url),'utf8'));
  assert.deepEqual(Object.keys(anchors),['ready','watch','loaded','contact','follow']);
  for(const [pose,a] of Object.entries(anchors)){
   const p=weaponPlacement(pose,10,20,300,365,id);
   assert.ok(Math.abs(p.x-(10+a.grip[0]*300))<1e-6);
   assert.ok(Math.abs(p.y-(20+a.grip[1]*365))<1e-6);
   const read=path=>readFileSync(new URL('../assets/'+path,import.meta.url));
   const source=read('approved/outfits/'+id+'/'+pose+'-nobat.webp');
   const without=read('baked/outfits/'+id+'/'+pose+'-nobat.webp');
   const withBat=read('baked/outfits/'+id+'/'+pose+'.webp');
   for(const b of [source,without,withBat]){assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>2500);}
   assert.notDeepEqual(without,withBat);
   assert.notDeepEqual(without,read('baked/outfits/futbol_rojo/'+pose+'-nobat.webp'));
   assert.match(bakedAssetUrl('outfit',id,pose),/v=0\.77\.6$/);
  }
 }
});


test('Baloncesto LA has all five approved poses and distinct bat variants',()=>{
 const id='basket_lila';
 const read=p=>readFileSync(new URL('../assets/'+p,import.meta.url));
 const anchors=JSON.parse(read('approved/outfits/'+id+'/anchors.json').toString());
 assert.deepEqual(Object.keys(anchors),['ready','watch','loaded','contact','follow']);
 for(const [pose,a] of Object.entries(anchors)){
  const p=weaponPlacement(pose,10,20,300,365,id);
  assert.ok(Math.abs(p.x-(10+a.grip[0]*300))<1e-6);
  assert.ok(Math.abs(p.y-(20+a.grip[1]*365))<1e-6);
  const src=read('approved/outfits/'+id+'/'+pose+'-nobat.webp');
  const no=read('baked/outfits/'+id+'/'+pose+'-nobat.webp');
  const bat=read('baked/outfits/'+id+'/'+pose+'.webp');
  for(const b of [src,no,bat]){assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>2500);}
  assert.notDeepEqual(no,bat);
  assert.match(bakedAssetUrl('outfit',id,pose),/v=0\.77\.9$/);
 }
});


test('Lucha libre has all five approved full poses and separate interchangeable bat sprites',()=>{
 const id='luchador';
 const read=p=>readFileSync(new URL('../assets/'+p,import.meta.url));
 const anchors=JSON.parse(read('approved/outfits/'+id+'/anchors.json').toString());
 assert.deepEqual(Object.keys(anchors),['ready','watch','loaded','contact','follow']);
 for(const [pose,a] of Object.entries(anchors)){
  const p=weaponPlacement(pose,10,20,300,365,id);
  assert.ok(Math.abs(p.x-(10+a.grip[0]*300))<1e-6);
  assert.ok(Math.abs(p.y-(20+a.grip[1]*365))<1e-6);
  const src=read('approved/outfits/'+id+'/'+pose+'-nobat.webp');
  const no=read('baked/outfits/'+id+'/'+pose+'-nobat.webp');
  const bat=read('baked/outfits/'+id+'/'+pose+'.webp');
  for(const b of [src,no,bat]){assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>2500);}
  assert.notDeepEqual(no,bat);
  assert.match(bakedAssetUrl('outfit',id,pose),/v=0\.77\.13$/);
 }
});


test('Chef de campeonato has all five approved full poses and separate interchangeable bat sprites',()=>{
 const id='chef';
 const read=p=>readFileSync(new URL('../assets/'+p,import.meta.url));
 const anchors=JSON.parse(read('approved/outfits/'+id+'/anchors.json').toString());
 assert.deepEqual(Object.keys(anchors),['ready','watch','loaded','contact','follow']);
 for(const [pose,a] of Object.entries(anchors)){
  const p=weaponPlacement(pose,10,20,300,365,id);
  assert.ok(Math.abs(p.x-(10+a.grip[0]*300))<1e-6);
  assert.ok(Math.abs(p.y-(20+a.grip[1]*365))<1e-6);
  const src=read('approved/outfits/'+id+'/'+pose+'-nobat.webp');
  const no=read('baked/outfits/'+id+'/'+pose+'-nobat.webp');
  const bat=read('baked/outfits/'+id+'/'+pose+'.webp');
  for(const b of [src,no,bat]){assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>2500);}
  assert.notDeepEqual(no,bat);
  assert.match(bakedAssetUrl('outfit',id,pose),/v=0\.77\.14$/);
 }
});


test('Pirata del home retains all five approved peg-leg poses and separate interchangeable bat sprites',()=>{
 const id='pirata';
 const read=p=>readFileSync(new URL('../assets/'+p,import.meta.url));
 const anchors=JSON.parse(read('approved/outfits/'+id+'/anchors.json').toString());
 assert.deepEqual(Object.keys(anchors),['ready','watch','loaded','contact','follow']);
 for(const [pose,a] of Object.entries(anchors)){
  const p=weaponPlacement(pose,10,20,300,365,id);
  assert.ok(Math.abs(p.x-(10+a.grip[0]*300))<1e-6);
  assert.ok(Math.abs(p.y-(20+a.grip[1]*365))<1e-6);
  const src=read('approved/outfits/'+id+'/'+pose+'-nobat.webp');
  const no=read('baked/outfits/'+id+'/'+pose+'-nobat.webp');
  const bat=read('baked/outfits/'+id+'/'+pose+'.webp');
  for(const b of [src,no,bat]){assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>2500);}
  assert.notDeepEqual(no,bat);
  assert.match(bakedAssetUrl('outfit',id,pose),/v=0\.77\.22$/);
 }
});


test('Ninja del diamante has five approved full poses and separate interchangeable bat sprites',()=>{
 const id='ninja';
 const read=p=>readFileSync(new URL('../assets/'+p,import.meta.url));
 const anchors=JSON.parse(read('approved/outfits/'+id+'/anchors.json').toString());
 assert.deepEqual(Object.keys(anchors),['ready','watch','loaded','contact','follow']);
 for(const [pose,a] of Object.entries(anchors)){
  const p=weaponPlacement(pose,10,20,300,365,id);
  assert.ok(Math.abs(p.x-(10+a.grip[0]*300))<1e-6);
  assert.ok(Math.abs(p.y-(20+a.grip[1]*365))<1e-6);
  const src=read('approved/outfits/'+id+'/'+pose+'-nobat.webp');
  const no=read('baked/outfits/'+id+'/'+pose+'-nobat.webp');
  const bat=read('baked/outfits/'+id+'/'+pose+'.webp');
  for(const b of [src,no,bat]){assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>2500);}
  assert.notDeepEqual(no,bat);
  assert.match(bakedAssetUrl('outfit',id,pose),/v=0\.77\.23$/);
 }
});


test('Rugby verde has five approved full poses and separate interchangeable bat sprites',()=>{
 const id='rugby_verde';
 const read=p=>readFileSync(new URL('../assets/'+p,import.meta.url));
 const anchors=JSON.parse(read('approved/outfits/'+id+'/anchors.json').toString());
 assert.deepEqual(Object.keys(anchors),['ready','watch','loaded','contact','follow']);
 for(const [pose,a] of Object.entries(anchors)){
  const p=weaponPlacement(pose,10,20,300,365,id);
  assert.ok(Math.abs(p.x-(10+a.grip[0]*300))<1e-6);
  assert.ok(Math.abs(p.y-(20+a.grip[1]*365))<1e-6);
  const src=read('approved/outfits/'+id+'/'+pose+'-nobat.webp');
  const no=read('baked/outfits/'+id+'/'+pose+'-nobat.webp');
  const bat=read('baked/outfits/'+id+'/'+pose+'.webp');
  for(const b of [src,no,bat]){assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>2500);}
  assert.notDeepEqual(no,bat);
  assert.match(bakedAssetUrl('outfit',id,pose),/v=0\.77\.24$/);
 }
});


test('all equipped bats use normalized proportions without moving the grip or rotation',async()=>{
 const {BAT_CATALOG,OUTFIT_CATALOG}=await import('../src/cosmetic-catalog.js');
 const {OUTFIT_POSES,CRICKET_POSES,OUTFIT_WEAPON_POSES,WEAPON_POSES}=await import('../src/baked-assets.js');
 for(const outfit of OUTFIT_CATALOG)for(const pose of (outfit.id==='cricket'?CRICKET_POSES:OUTFIT_POSES))for(const bat of BAT_CATALOG){
  const p=weaponPlacement(pose,42,100,300,400,outfit.id,bat.id),a=OUTFIT_WEAPON_POSES[outfit.id]?.[pose]||WEAPON_POSES[pose]||WEAPON_POSES.ready;
  const grown=weaponRenderScale(p,400,bat.id,pose,outfit.id);
  assert.equal(p.x,42+a.grip[0]*300);assert.equal(p.y,100+a.grip[1]*400);
  assert.equal(p.angle,Math.atan2((a.tip[1]-a.grip[1])*400,(a.tip[0]-a.grip[0])*300));
  assert.ok(grown.x>0&&Number.isFinite(grown.x));assert.equal(grown.x,grown.y);assert.ok(grown.x*292<=400*.64+1e-8);
 }
 const code=readFileSync(new URL('../src/sprites.js',import.meta.url),'utf8');
 assert.match(code,/ctx.translate\(p.x,p.y\);ctx.rotate\(p.angle\)/);
 assert.match(code,/ctx.scale\(size.x,size.y\)/);assert.match(code,/ctx.drawImage\(weapon,-18,-58\)/);
});
test('classic bat uses independent layer when loaded, complete art otherwise',()=>{
 const sprites=new BatterSprites({getContext:()=>null});const original={id:'original'},dressed={id:'dressed'},batless={id:'batless'},weapon={id:'classic'};
 sprites.images.ready=original;const save=initialSave();
 sprites.bakedImages.set(bakedAssetUrl('outfit','red','ready'),dressed);
 assert.equal(sprites.getStyledPose('ready',save),dressed);
 sprites.bakedImages.set(bakedAssetUrl('outfit','red','ready',true),batless);
 sprites.bakedImages.set(bakedAssetUrl('bat','classic'),weapon);
 assert.equal(sprites.getStyledPose('ready',save),batless);
});


test('visible weapon length is independent of old tip distance and legacy mic multiplier',()=>{
 const bounds={left:0,top:30,right:310,bottom:86},height=400;
 for(const outfit of ['red','edward_cullen','bella_swan','acrobata','futbol_blanco']){
  const p=weaponPlacement('ready',0,0,560,480,outfit,'gold');
  const q=weaponPlacement('ready',0,0,560,480,outfit,'microfono');
  const normal=weaponRenderScale(p,height,'gold','ready',outfit,bounds);
  const mic=weaponRenderScale(q,height,'microfono','ready',outfit,bounds);
  assert.ok(Math.abs(normal.x*292-height*.64)<1e-8);
  assert.ok(Math.abs(mic.x*292-height*.50)<1e-8);
  assert.ok(mic.x<normal.x);
 }
 const p=weaponPlacement('ready',0,0,560,480,'cricket','classic');
 const size=weaponRenderScale(p,480,'classic','ready','cricket',bounds);
 const a=weaponPlacement('ready',0,0,560,480,'cricket','classic');
 const down=Math.max(...[bounds.left-18,bounds.right-18].flatMap(x=>[bounds.top-58,bounds.bottom-58].map(y=>x*Math.sin(a.angle)+y*Math.cos(a.angle))));
 assert.ok(p.y+down*size.x<=480*.950521);
});
test('actual alpha bounds exclude transparent padding and keep one uniform scale',()=>{
 const w=320,h=116,data=new Uint8ClampedArray(w*h*4);
 for(let y=25;y<90;y++)for(let x=8;x<250;x++)data[(y*w+x)*4+3]=255;
 const b=weaponAlphaBounds(data,w,h);assert.deepEqual(b,{left:8,top:25,right:250,bottom:90});
 const p=weaponPlacement('ready',0,0,560,480,'red','gold');
 const s=weaponRenderScale(p,400,'gold','ready','red',b);
 assert.equal(s.x,s.y);assert.ok(Math.abs(s.x*(250-18)-256)<1e-8);
 assert.deepEqual(weaponAlphaBounds(new Uint8ClampedArray(w*h*4),w,h),WEAPON_REFERENCE_BOUNDS);
});
