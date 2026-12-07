const CACHE='hrb-v77-20261125-baguette-art-approved-sports-257-creature-electrode-art';
const ASSETS=['./','./index.html','./style.css','./manifest.webmanifest','./src/main.js','./src/world-studio.js','./src/gulls.js','./src/pitcher.js','./src/perfect-focus.js','./src/champion-statue.js','./src/champion-figure.js','./src/engine.js','./src/world.js','./src/biomes.js','./src/game.js','./src/logic.js','./src/audio.js','./src/rewarded.js','./src/aiming.js','./src/sprites.js','./src/traffic.js','./src/discoveries.js','./src/cosmetic-render.js','./src/cosmetic-catalog.js','./src/cosmetic-art.js','./src/baked-assets.js','./assets/baked/manifest.json','./src/impact-fx.js','./src/ball-visuals.js','./src/ball-spin.js','./assets/materials-atlas-v2.png','./assets/environment/grass-original-v1.png','./assets/environment/grass-original-v1.png?v=0.77.257','./assets/environment/dirt-original-v1.png','./assets/environment/dirt-original-v1.png?v=0.77.257','./assets/environment/stone-original-v1.png','./assets/environment/stone-original-v1.png?v=0.77.257','./assets/environment/asphalt-original-v1.png','./assets/environment/asphalt-original-v1.png?v=0.77.257','./assets/environment/wood-original-v1.png','./assets/environment/wood-original-v1.png?v=0.77.257','./assets/environment/roof-original-v1.png','./assets/environment/roof-original-v1.png?v=0.77.257','./assets/environment/brick-original-v1.png','./assets/environment/brick-original-v1.png?v=0.77.257','./assets/environment/plaster-original-v1.png','./assets/environment/plaster-original-v1.png?v=0.77.257','./assets/environment/paving-original-v1.png','./assets/environment/paving-original-v1.png?v=0.77.257',
 './src/balloon-event.js','./src/balloon-event.js?v=0.77.257','./assets/environment/balloon-premium.webp?v=0.77.257','./assets/environment/gull-flight.webp?v=0.77.88','./assets/environment/squirrel-premium.webp?v=0.77.257','./assets/environment/momentum-sculpted.webp','./assets/environment/momentum-sculpted.webp?v=0.77.257','./assets/strike.mp3','./assets/audio/bat-cgeffex.wav','./assets/baseball.webp',
 './assets/bat.webp','./assets/hit-spark.webp','./assets/swing-trail.webp',
 './assets/batter/ready.webp','./assets/batter/watch.webp','./assets/batter/loaded.webp',
 
 './assets/pitcher/personal-atlas.webp?v=0.77.88','./assets/batter/contact.webp','./assets/batter/follow.webp',
 './icons/icon-32.png','./icons/icon-180.png','./icons/icon-192.png','./icons/icon-512.png',
 './icons/icon-32.png?v=0.77.0','./icons/icon-180.png?v=0.77.0','./icons/icon-192.png?v=0.77.0','./icons/icon-512.png?v=0.77.0',
 './manifest.webmanifest?v=0.77.0','./style.css?v=0.77.257','./src/main.js?v=0.77.257','./src/world-studio.js?v=0.77.257','./src/game.js?v=0.77.257','./src/ball-settle.js?v=0.77.257','./src/tunnel-challenge.js?v=0.77.102','./src/champion-statue.js?v=0.77.257','./src/champion-figure.js?v=0.77.88','./assets/environment/champion-bronze.webp?v=0.77.88',
 './src/gulls.js?v=0.77.88','./src/pitcher.js?v=0.77.88','./src/perfect-focus.js?v=0.77.257','./src/world.js?v=0.77.257','./src/rural-roads.js?v=0.77.257','./src/biomes.js?v=0.77.257','./src/engine.js?v=0.77.257','./src/river-valley.js?v=0.77.257','./src/logic.js?v=0.77.257',
 './src/audio.js?v=0.77.88','./src/rewarded.js?v=0.77.88','./src/aiming.js?v=0.77.257',
 './src/sprites.js?v=0.77.257','./src/bowling-volume.js?v=0.77.109','./src/football-volume.js?v=0.77.104','./src/pirate-skull.js?v=0.77.105','./src/traffic.js?v=0.77.88','./src/discoveries.js?v=0.77.257','./src/cosmetic-render.js?v=0.77.88','./src/cosmetic-catalog.js?v=0.77.257','./src/cosmetic-art.js?v=0.77.257','./src/baked-assets.js?v=0.77.257','./src/impact-fx.js?v=0.77.257','./src/ball-visuals.js?v=0.77.88','./src/ball-spin.js?v=0.77.88','./src/ball-shapes.js?v=0.77.257','./assets/materials-atlas-v2.png?v=0.77.0','./assets/strike.mp3?v=0.77.0','./assets/audio/bat-cgeffex.wav?v=0.77.0'];
const OPTIONAL_AUDIO=[
 './assets/audio/bat-cgeffex.mp3?v=0.77.0',
 './assets/audio/asphalt-ball.mp3?v=0.77.0',
 './assets/audio/wall-ball.mp3?v=0.77.0'
];
// Las grabaciones CC0 no deben impedir la instalación si Freesound
// falla durante la compilación; los originales de PCM sí son obligatorios.
self.addEventListener('install',e=>e.waitUntil(
 caches.open(CACHE).then(async cache=>{
  await cache.addAll(ASSETS.map(path=>new Request(path,{cache:'reload'})));
  await Promise.allSettled(OPTIONAL_AUDIO.map(path=>cache.add(path)));
  // Las 146 miniaturas reales también están disponibles sin red.
  const manifestResponse=await cache.match('./assets/baked/manifest.json');
  const manifest=await manifestResponse.json();
  const previews=[
   ...manifest.bats.map(id=>'./assets/baked/bats/'+id+'.webp'),
   ...manifest.outfits.map(id=>'./assets/baked/outfits/'+id+'/ready.webp'),
   ...manifest.balls.map(id=>'./assets/baked/balls/'+id+'.webp')
  ];
  if(previews.length!==146)throw Error('Catálogo incompleto');
  for(let i=0;i<previews.length;i+=12)await cache.addAll(previews.slice(i,i+12).map(p=>p+(p.includes('/bats/electrodo_criatura.webp')?'?v=0.77.257':p.includes('/bats/bobina_victor.webp')?'?v=0.77.256':(p.includes('/outfits/rey_arturo/')||p.includes('/outfits/merlin/')||p.includes('/bats/excalibur.webp')||p.includes('/bats/baston_merlin.webp'))?'?v=0.77.252':(p.includes('/outfits/robin_hood/')||p.includes('/outfits/little_john/')||p.includes('/bats/flecha_robin.webp')||p.includes('/bats/baston_little_john.webp'))?'?v=0.77.251':(p.includes('/outfits/don_quijote/')||p.includes('/outfits/sancho_panza/')||p.includes('/bats/lanza_quijote.webp')||p.includes('/bats/cucharon_sancho.webp'))?'?v=0.77.250':(p.includes('/outfits/exploradora_fantastica/')||p.includes('/outfits/maestro_del_te/')||p.includes('/bats/mazo_flamenco.webp')||p.includes('/bats/baston_tetera.webp'))?'?v=0.77.243':(p.includes('/outfits/victor_frankenstein/')||p.includes('/outfits/frankenstein_creature/')||p.includes('/bats/bobina_victor.webp')||p.includes('/bats/electrodo_criatura.webp'))?'?v=0.77.242':(p.includes('/outfits/count_dracula/')||p.includes('/outfits/abraham_van_helsing/')||p.includes('/bats/baston_dracula.webp')||p.includes('/bats/estaca_van_helsing.webp'))?'?v=0.77.239':(p.includes('/outfits/sherlock_holmes/')||p.includes('/outfits/john_watson/')||p.includes('/bats/lupa_detective.webp')||p.includes('/bats/baston_victoriano.webp'))?'?v=0.77.238':(p.includes('/outfits/harry_potter/')||p.includes('/outfits/hermione_granger/')||p.includes('/bats/varita_harry.webp')||p.includes('/bats/varita_hermione.webp'))?'?v=0.77.237':(p.includes('/outfits/marty_mcfly/')||p.includes('/outfits/doc_brown/'))?'?v=0.77.233':(p.includes('/outfits/edward_cullen/')||p.includes('/outfits/bella_swan/'))?'?v=0.77.240':(p.includes('/outfits/arquera_ignea/')||p.includes('/outfits/panadero_rebelde/'))?'?v=0.77.228':p.includes('/bats/baston_estelar.webp')?'?v=0.77.227':p.includes('/outfits/acrobata/')?'?v=0.77.226':p.includes('/balls/caramelo.webp')?'?v=0.77.218':p.includes('/balls/ojo.webp')?'?v=0.77.217':p.includes('/outfits/retro/')?'?v=0.77.210':p.includes('/outfits/purple/')?'?v=0.77.210':p.includes('/outfits/green/')?'?v=0.77.210':p.includes('/outfits/blue/')?'?v=0.77.210':p.includes('/outfits/red/')?'?v=0.77.210':p.includes('/outfits/futbol_blanco/')?'?v=0.77.204':p.includes('/bats/fuego.webp')?'?v=0.77.203':p.includes('/bats/piruleta.webp')?'?v=0.77.202':p.includes('/outfits/gold/')?'?v=0.77.211':p.includes('/bats/varita.webp')?'?v=0.77.199':p.includes('/bats/hueso.webp')?'?v=0.77.198':p.includes('/outfits/boxeo/')?'?v=0.77.212':p.includes('/outfits/golfista/')?'?v=0.77.187':p.includes('/bats/hielo.webp')?'?v=0.77.171':p.includes('/balls/donut.webp')?'?v=0.77.169':p.includes('/outfits/ciclismo/')?'?v=0.77.168':p.includes('/bats/pala.webp')?'?v=0.77.165':p.includes('/balls/golf.webp')?'?v=0.77.219':p.includes('/balls/tuerca.webp')?'?v=0.77.127':p.includes('/outfits/fontanero/')?'?v=0.77.125':/\/bats\/titanio\.webp$/.test(p)?'?v=0.77.124':/\/bats\/pezespada\.webp$/.test(p)?'?v=0.77.123':/\/bats\/zanahoria\.webp$/.test(p)?'?v=0.77.120':/\/balls\/disco\.webp$/.test(p)?'?v=0.77.118':p.includes('/outfits/pescador/')?'?v=0.77.188':/\/balls\/bolos\.webp$/.test(p)?'?v=0.77.109':/\/balls\/futbol\.webp$/.test(p)?'?v=0.77.104':/\/balls\/calavera\.webp$/.test(p)?'?v=0.77.101':/\/balls\/disco_hockey\.webp$/.test(p)?'?v=0.77.96':p.includes('/outfits/cricket/')?'?v=0.77.92':/\/balls\/sandia\.webp$/.test(p)?'?v=0.77.92':/\/bats\/remo\.webp$/.test(p)?'?v=0.77.90':/\/balls\/calabaza\.webp$/.test(p)?'?v=0.77.92':/\/balls\/billar8\.webp$/.test(p)?'?v=0.77.72':/\/bats\/(?:llave|sarten|guitarra|microfono)\.webp$/.test(p)?'?v=0.77.88':/\/outfits\/futbol_azulgrana\/ready\.webp$/.test(p)?'?v=0.77.29':/\/outfits\/rugby_verde\/ready\.webp$/.test(p)?'?v=0.77.24':/\/outfits\/ninja\/ready\.webp$/.test(p)?'?v=0.77.23':/\/outfits\/pirata\/ready\.webp$/.test(p)?'?v=0.77.22':/\/bats\/pata_de_palo\.webp$/.test(p)?'?v=0.77.21':/\/bats\/rastrillo\.webp$/.test(p)?'?v=0.77.20':/\/bats\/hockey\.webp$/.test(p)?'?v=0.77.18':/\/bats\/alambre\.webp$/.test(p)?'?v=0.77.17':/\/balls\/sol\.webp$/.test(p)?'?v=0.77.15':/\/outfits\/chef\/ready\.webp$/.test(p)?'?v=0.77.14':/\/outfits\/luchador\/ready\.webp$/.test(p)?'?v=0.77.13':/\/bats\/trucha\.webp$/.test(p)?'?v=0.77.12':/\/balls\/playa\.webp$/.test(p)?'?v=0.77.11':/\/bats\/martillo\.webp$/.test(p)?'?v=0.77.10':/\/outfits\/basket_lila\/ready\.webp$/.test(p)?'?v=0.77.9':/\/balls\/(?:naranja|nieve)\.webp$/.test(p)?'?v=0.77.8':/\/outfits\/(?:hockey_hielo|basket_rojo)\/ready\.webp$/.test(p)?'?v=0.77.6':/\/bats\/(?:escoba|platano)\.webp$/.test(p)?'?v=0.77.5':/\/outfits\/(?:basket_negro|atletismo|tenis_blanco)\/ready\.webp$/.test(p)?'?v=0.77.4':/\/(?:balls\/(?:tenis|arcoiris)\.webp|bats\/(?:nova|paraguas)\.webp)$/.test(p)?'?v=0.77.3':p.includes('/outfits/futbol_verde/')?'?v=0.77.2':p.includes('/outfits/futbol_rojo/')?'?v=0.77.1':'?v=0.77.0')));
  const normalizedPreviews=manifest.outfits.map(id=>'./assets/baked/outfits/'+id+'/preview.webp?v=0.77.257');
  if(normalizedPreviews.length!==manifest.counts.previewFrames)throw Error('Miniaturas incompletas');
  for(let i=0;i<normalizedPreviews.length;i+=12)await cache.addAll(normalizedPreviews.slice(i,i+12));
 }).then(()=>self.skipWaiting())
));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Red primero PARA TODOS LOS ASSETS: una PWA instalada nunca debe mezclar
// HTML v12 con CSS/JS de v10. La copia precargada sigue funcionando sin conexión.
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
 event.respondWith((async()=>{
  try{
   const response=await fetch(request,{cache:'no-store'});
   if(response.ok){
    const copy=response.clone();
    event.waitUntil(caches.open(CACHE).then(cache=>cache.put(request,copy)));
   }
   if(!response.ok){const cached=await caches.match(request);if(cached)return cached;}
   return response;
  }catch(err){
   const cached=await caches.match(request);
   if(cached)return cached;
   if(request.mode==='navigate'){
    const offline=await caches.match('./index.html');
    if(offline)return offline;
   }
   return Response.error();
  }
 })());
});