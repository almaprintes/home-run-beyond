import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BatterSprites,BATTER_ASSETS} from '../src/sprites.js';
const VERSION=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;
const versioned=(path)=>path+'?v='+VERSION;

test('v0.50 evita mezclar versiones de CSS, JS, WebAudio y PWA en caché',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
 assert.ok(html.includes(versioned("style.css")));
 assert.ok(html.includes(versioned("src/main.js")));
 assert.ok(main.includes(versioned("game.js")));
 for(const src of ['main.js','logic.js','engine.js','game.js','world.js','sprites.js','traffic.js','discoveries.js','cosmetic-render.js','cosmetic-catalog.js','cosmetic-art.js','baked-assets.js','impact-fx.js','river-valley.js','ball-shapes.js','world-studio.js','perfect-focus.js','pirate-skull.js','tunnel-challenge.js','football-volume.js','ball-settle.js','bowling-volume.js','rural-roads.js','balloon-event.js']){
  const code=readFileSync(new URL('../src/'+src,import.meta.url),'utf8');
  for(const [,path] of code.matchAll(/from '(\.\/[^']+\.js(?:\?[^']+)?)'/g)){
   assert.ok(path.endsWith(['./biomes.js','./balloon-event.js','./aiming.js','./game.js','./sprites.js','./world.js','./world-studio.js','./impact-fx.js','./engine.js','./rural-roads.js','./cosmetic-art.js','./champion-statue.js','./perfect-focus.js','./logic.js','./discoveries.js','./cosmetic-catalog.js','./ball-shapes.js','./ball-settle.js'].includes(path.split('?')[0])?'?v='+VERSION:path.startsWith('./baked-assets.js?')?'?v='+VERSION:path.startsWith('./bowling-volume.js?')?'?v=0.77.109':path.startsWith('./ball-settle.js?')?'?v=0.77.108':['./pirate-skull.js'].includes(path.split('?')[0])?'?v=0.77.105':['./football-volume.js'].includes(path.split('?')[0])?'?v=0.77.104':['./tunnel-challenge.js'].includes(path.split('?')[0])?'?v=0.77.102':path.startsWith('./ball-shapes.js?')?'?v=0.77.99':['./discoveries.js','./cosmetic-catalog.js'].includes(path.split('?')[0])?'?v=0.77.96':['./river-valley.js'].includes(path.split('?')[0])?'?v='+VERSION:'?v=0.77.88'),src+' importa módulo sin versión: '+path);
  }
 }
 assert.match(sw,/hrb-v77-20261125-baguette-art/);
 assert.match(sw,/fetch\(request,\{cache:'no-store'\}\)/);
 assert.match(sw,/caches\.match\(request\)/);
 assert.match(sw,/clients\.claim/);
 assert.match(sw,/\.\/assets\/strike\.mp3/);
 assert.ok(sw.includes(versioned('./src/biomes.js')));
 assert.match(sw,/\.\/src\/cosmetic-render\.js\?v=0\.77\.88/);
 assert.ok(sw.includes(versioned("./src/cosmetic-catalog.js")));
 assert.ok(sw.includes(versioned("./src/cosmetic-art.js")));
 assert.ok(sw.includes(versioned("./src/baked-assets.js")));
 assert.match(sw,/\.\/assets\/baked\/manifest\.json/);
 assert.match(sw,/\.\/src\/traffic\.js\?v=0\.77\.88/);
 assert.ok(sw.includes(versioned("./src/discoveries.js")));
 assert.ok(sw.includes(versioned('./src/aiming.js')));
 assert.ok(sw.includes(versioned('./assets/environment/momentum-sculpted.webp')));
 assert.doesNotMatch(sw,/assets\/traffic\//);
});

test('la interfaz muestra nuevo multiplicador, brújula de dirección y desglose de premios',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/Versión 0\.77/);
 assert.match(html,/id="aim-compass"/);
 assert.match(html,/id="aim-needle"/);
 assert.doesNotMatch(html,/id="aim-sweet-zone"/);
 assert.match(html,/id="up-multiplier"/);
 assert.match(html,/id="main-menu"/);
 assert.match(html,/id="menu-play"/);
 assert.match(html,/id="settings"/);
 assert.match(html,/id="shop-tab-ball"/);
 assert.match(html,/id="coin-breakdown"/);
 assert.match(html,/id="multiplier-current"/);
 assert.match(html,/id="multiplier-next"/);
 assert.match(html,/MEJORA EXTRA CADA 5 COMPRAS/);
 assert.doesNotMatch(html,/id="up-reflex"/);
 assert.match(html,/class="brand-baseball"[^>]+width="34" height="34"[^>]+max-width:34px/);
 assert.match(html,/id="character-overlay"[^>]+position:absolute;inset:0;width:100%;height:100%/);
});

test('sprites aprobados persisten durante apuntado, sin dibujar la flecha antigua',async()=>{
 const previousImage=globalThis.Image,previousWindow=globalThis.window;
 const calls=[];
 const ctx={setTransform(){},clearRect(){},save(){},restore(){},beginPath(){},ellipse(){},fill(){},
  translate(){},rotate(){},scale(){},drawImage(...args){calls.push(args)},imageSmoothingEnabled:true,imageSmoothingQuality:'high'};
 const canvas={clientWidth:430,clientHeight:930,width:0,height:0,getContext:()=>ctx};
 class FakeImage{
  constructor(){this.naturalWidth=194;this.naturalHeight=347}
  set src(s){this._src=s;this.onload?.()}
  get src(){return this._src}
 }
 globalThis.Image=FakeImage;globalThis.window={devicePixelRatio:1,innerWidth:430,innerHeight:930};
 try{
  const sprites=new BatterSprites(canvas);
  assert.equal(await sprites.load(),true);
  assert.equal(sprites.ballLoaded,true);
  const game={state:'pitching',pitch:.40,camera:[-6.7,7.5,-20.5],target:[-.8,3.5,12],ball:null,clock:0};
  sprites.draw(game,62);
  assert.ok(calls.some(([img])=>img.src===BATTER_ASSETS.watch));
  calls.length=0;game.state='aiming';
  sprites.draw(game,62);
  assert.ok(calls.some(([img])=>img.src===BATTER_ASSETS.loaded));
  assert.ok(!Object.keys(BATTER_ASSETS).some(key=>key.startsWith('aim-')));
  assert.ok(canvas.width===430&&canvas.height===930);
 }finally{
  if(previousImage===undefined)delete globalThis.Image;else globalThis.Image=previousImage;
  if(previousWindow===undefined)delete globalThis.window;else globalThis.window=previousWindow;
 }
});

 test('Baskonia name is identical in the versioned catalog and discovery',async()=>{
 const {OUTFIT_CATALOG}=await import(versioned('../src/cosmetic-catalog.js'));
 const item=OUTFIT_CATALOG.find(x=>x.id==='basket_rojo');
 assert.equal(item.name,'Baloncesto Baskonia');
 assert.equal(item.price,3800);
 });

 test('flight telemetry stays near the top and quality feedback expires',()=>{
 const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
 assert.match(css,/\.run-info\{top:calc\(64px \+ env\(safe-area-inset-top\)\);left:auto;right:/);
 assert.match(css,/\.run-info \.distance\{font-size:clamp\(23px,7vw,34px\)/);
 assert.match(css,/\.run-info \.impact\{[^}]*animation:flight-quality-out \.8s/);
 assert.match(css,/@keyframes flight-quality-out\{0%,60%\{opacity:1\}100%\{opacity:0\}\}/);
 assert.match(css,/\.encounter-pop\{top:calc\(99px \+ env\(safe-area-inset-top\)\)/);
 });

test('persistent biome banner tracks actual world position, including backwards crossings and final orbit',async()=>{
 const {BaseballGame}=await import('../src/game.js');
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
 assert.match(html,/id="biome-banner"/);assert.match(html,/id="biome-name"/);
 assert.match(css,/\.biome-banner\{[^}]*background:rgba\(8,27,42,\.58\)/);
 const previous=globalThis.document,banner={hidden:true},name={textContent:'ESTADIO'};
 globalThis.document={getElementById:id=>id==='biome-banner'?banner:id==='biome-name'?name:null};
 try{
  const g=Object.create(BaseballGame.prototype);
  g.state='menu';g.updateBiomeIndicator();assert.equal(banner.hidden,true);
  g.state='pitching';g.updateBiomeIndicator();assert.equal(banner.hidden,false);assert.equal(name.textContent,'ESTADIO');
  g.state='flight';g.ball={z:2000.1,maxZ:5300};g.distance=5300;g.updateBiomeIndicator();assert.equal(name.textContent,'COLINAS VERDES');
  g.ball.z=1999.9;g.updateBiomeIndicator();assert.equal(name.textContent,'RÍO Y PUERTO');
  for(const state of ['balloon','squirrel','orbit','rest']){g.state=state;g.ball.z=5201;g.updateBiomeIndicator();assert.equal(name.textContent,'PINAR');assert.equal(banner.hidden,false);}
  g.state='menu';g.updateBiomeIndicator();assert.equal(banner.hidden,true);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
