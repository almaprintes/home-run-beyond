import {TUNNEL_REWARD,sanitizeTunnels} from './tunnel-challenge.js?v=0.77.102';
import {BAT_CATALOG,OUTFIT_CATALOG,BALL_CATALOG,equipmentBonuses,EQUIPMENT_PACKS,packPieces,activeEquipmentPack} from './cosmetic-catalog.js?v=0.77.245';
import {STARTER_DISCOVERIES,INITIAL_DISCOVERY_STATS,sanitizeDiscovery,isDiscovered} from './discoveries.js?v=0.77.245';
export const SAVE_KEY='hrb-v1-progress';
export const MAX_LEVEL=10000;
export const MULTIPLIER_MAX_LEVEL=51;
export function skillMaxLevel(key){return key==='multiplier'?MULTIPLIER_MAX_LEVEL:MAX_LEVEL}
export const BONUS_EVERY=5;
// New counters start at zero on migration; existing career totals remain intact.
const CAREER_KEYS=['hits','strikes','bounces','maxBounces','cars','gulls','glass','glassCoins','water','roof','road','swamp','squirrel','balloon','balloonMeters','maxCoins','maxFlightMs','maxRetreat','maxSpeedKmh'];
const careerNumber=n=>Number.isFinite(n)?Math.max(0,Math.min(2e12,Math.floor(n))):0;
export function initialCareerStats(){return {...Object.fromEntries(CAREER_KEYS.map(k=>[k,0])),equipment:{bat:{},outfit:{},ball:{}},bestBall:{}}}
const careerCatalog={bat:BAT_CATALOG,outfit:OUTFIT_CATALOG,ball:BALL_CATALOG};
export function sanitizeCareerStats(raw){
 const s=initialCareerStats();if(!raw||typeof raw!=='object')return s;
 for(const k of CAREER_KEYS)s[k]=careerNumber(raw[k]);
 for(const [category,items] of Object.entries(careerCatalog))for(const item of items){
  const n=Math.min(s.hits,careerNumber(raw.equipment?.[category]?.[item.id]));if(n)s.equipment[category][item.id]=n;
 }
 for(const item of BALL_CATALOG){const n=careerNumber(raw.bestBall?.[item.id]);if(n&&s.equipment.ball[item.id])s.bestBall[item.id]=n}
 return s;
}
export function recordCareerStrike(save){const s=save.careerStats??=initialCareerStats();s.strikes=careerNumber(s.strikes+1)}
export function recordCareerHit(save,reward,meta={}){
 const s=save.careerStats??=initialCareerStats(),add=(k,n)=>{s[k]=careerNumber(s[k]+careerNumber(n))},max=(k,n)=>{s[k]=Math.max(s[k],careerNumber(n))};
 add('hits',1);add('cars',reward.carCount);add('gulls',reward.gullCount);add('glass',reward.glassCount);add('glassCoins',reward.glassDeduction);
 add('bounces',meta.bounces);max('maxBounces',meta.bounces);max('maxCoins',reward.coins);max('maxFlightMs',Math.round((meta.seconds||0)*1000));
 max('maxRetreat',Math.max(0,(meta.peakZ||0)-reward.meters));max('maxSpeedKmh',(meta.initialSpeed||0)*3.6);
 for(const k of ['water','roof','road','swamp','squirrel','balloon'])if(meta[k])add(k,1);
 add('balloonMeters',meta.balloonMeters);
 for(const [category,id] of [['bat',save.equipped],['outfit',save.equippedOutfit],['ball',save.equippedBall]]){
  if(!careerCatalog[category].some(x=>x.id===id))continue;
  const counts=s.equipment[category];counts[id]=careerNumber((counts[id]||0)+1);
  if(category==='ball'&&reward.meters>0)s.bestBall[id]=Math.max(s.bestBall[id]||0,careerNumber(reward.meters));
 }
}
export const ASTRAL_DISTANCES=Object.freeze([
 {name:'Altitud de la órbita de la EEI',km:400,icon:'🛰️',note:'Altitud aproximada, no trayectoria orbital'},
 {name:'Una vuelta al ecuador terrestre',km:40075,icon:'🌍',note:'Circunferencia ecuatorial aproximada'},
 {name:'De la Tierra a la Luna',km:384400,icon:'🌕',note:'Distancia media'},
 {name:'De la Tierra al Sol',km:149597870.7,icon:'☀️',note:'Una unidad astronómica'}
]);
export function astralProgress(meters){const km=careerNumber(meters)/1000;return ASTRAL_DISTANCES.map(a=>({...a,ratio:km/a.km}))}
export function careerSummary(save){
 const s=sanitizeCareerStats(save.careerStats),favorites={};
 for(const [category,items] of Object.entries(careerCatalog)){
  const ranked=items.filter(x=>s.equipment[category][x.id]>0).map(x=>({name:x.name,count:s.equipment[category][x.id]})).sort((a,b)=>b.count-a.count);
  favorites[category]=ranked.length?{...ranked[0],ties:ranked.filter(x=>x.count===ranked[0].count).length}:null;
 }
 const balls=BALL_CATALOG.filter(x=>s.equipment.ball[x.id]>0).map(x=>({name:x.name,count:s.equipment.ball[x.id],best:s.bestBall[x.id]||0})).sort((a,b)=>b.best-a.best||b.count-a.count);
 const shots=careerNumber(save.shots),meters=careerNumber(save.totalMeters);
 return {tracked:s,shots,meters,best:careerNumber(save.best),furthest:Math.max(careerNumber(save.best),careerNumber(save.furthestZ)),average:shots?Math.round(meters/shots):0,perfect:careerNumber(save.discoveryStats?.perfectHits),precise:careerNumber(save.discoveryStats?.preciseHits),streak:careerNumber(save.discoveryStats?.bestGoodStreak),records:careerNumber(save.discoveryStats?.recordBreaks),tunnels:save.completedTunnels?.length||0,owned:(save.owned?.length||0)+(save.ownedOutfits?.length||0)+(save.ownedBalls?.length||0),catalogSize:BAT_CATALOG.length+OUTFIT_CATALOG.length+BALL_CATALOG.length,favorites,balls,astral:astralProgress(meters)};
}
export const DEFAULT_SAVE=Object.freeze({version:3,coins:170,best:0,shots:0,totalMeters:0,earnedCoins:0,furthestZ:0,lastDiscoveryShot:0,levels:{power:1,swing:1,multiplier:1},owned:['classic'],equipped:'classic',ownedOutfits:['red'],equippedOutfit:'red',ownedBalls:['classic'],equippedBall:'classic',sound:true,music:false,voice:true,vibration:true,reducedEffects:false,cinematicCamera:true,showHints:true,battingControl:'momentum',graphics:'auto',batterySaver:false,seenIntro:false,achievements:[],completedTunnels:[],squirrelMisses:0,discovered:[...STARTER_DISCOVERIES],discoveryStats:{...INITIAL_DISCOVERY_STATS},discoveryFlags:[],paidUpgrades:0,bonusClaims:0,pendingLegacyBonuses:0,careerStats:initialCareerStats()});
export function clamp(n,a,b){return Math.max(a,Math.min(b,n))}
export function initialSave(){return JSON.parse(JSON.stringify(DEFAULT_SAVE))}
export function sanitizeSave(raw){
 const s=initialSave();if(!raw||typeof raw!=='object')return s;
 for(const k of ['coins','best','shots','totalMeters']){const n=Number(raw[k]);if(Number.isFinite(n))s[k]=clamp(Math.floor(n),0,2e12)}
 // Legacy games did not store gross rewards. Use a conservative, provable
 // baseline (each shot floors metres*.75), never invent multiplier benefits.
 // Already bought/discovered items remain intact regardless of this estimate.
 const legacyEarnings=Math.max(0,Math.floor(s.totalMeters*.75)-s.shots);
 const storedEarnings=Number(raw.earnedCoins);
 s.earnedCoins=Number.isFinite(storedEarnings)&&storedEarnings>=0
  ?clamp(Math.floor(storedEarnings),0,2e12):legacyEarnings;
 for(const k of ['power','swing','multiplier']){
  const n=Number(k==='multiplier'?raw.levels?.multiplier??raw.levels?.reflex:raw.levels?.[k]);
  if(Number.isFinite(n)&&n>=1&&n<=MAX_LEVEL)s.levels[k]=Math.floor(n);
 }
 s.owned=Array.isArray(raw.owned)?[...new Set(['classic',...raw.owned.filter(x=>typeof x==='string'&&x.length<60)])]:['classic'];
 s.equipped=s.owned.includes(raw.equipped)?raw.equipped:'classic';
 // Guardados anteriores conservan el bate y reciben el uniforme y pelota base.
 const safeOwned=(value,allowed,base)=>Array.isArray(value)?
  [...new Set([base,...value.filter(id=>typeof id==='string'&&allowed.some(item=>item.id===id))])]:[base];
 s.ownedOutfits=safeOwned(raw.ownedOutfits,OUTFITS,'red');
 s.equippedOutfit=s.ownedOutfits.includes(raw.equippedOutfit)?raw.equippedOutfit:'red';
 s.ownedBalls=safeOwned(raw.ownedBalls,BALL_STYLES,'classic');
 s.equippedBall=s.ownedBalls.includes(raw.equippedBall)?raw.equippedBall:'classic';
 s.sound=raw.sound!==false;
 s.music=raw.music===true;
 s.voice=raw.voice!==false;
 s.vibration=raw.vibration!==false;
 s.reducedEffects=raw.reducedEffects===true;
 s.cinematicCamera=raw.cinematicCamera!==false;
 s.showHints=raw.showHints!==false;
 s.battingControl=raw.battingControl==='classic'?'classic':'momentum';
 s.graphics=['auto','high','low'].includes(raw.graphics)?raw.graphics:'auto';
 s.batterySaver=raw.batterySaver===true;
 s.seenIntro=Boolean(raw.seenIntro);
 s.achievements=Array.isArray(raw.achievements)?raw.achievements.filter(x=>typeof x==='string').slice(0,100):[];
 const earned=s.levels.power+s.levels.swing+s.levels.multiplier-3;
 s.paidUpgrades=Number.isSafeInteger(raw.paidUpgrades)?clamp(raw.paidUpgrades,0,30000):earned;
 const oldClaims=Number.isSafeInteger(raw.bonusClaims)?clamp(raw.bonusClaims,0,30000):0;
 if(raw.version===2||raw.version===3){
  s.bonusClaims=oldClaims;
  s.pendingLegacyBonuses=Number.isSafeInteger(raw.pendingLegacyBonuses)?clamp(raw.pendingLegacyBonuses,0,10000):0;
 }else{
  // Los bonos antiguos (cada 4 compras) no desaparecen. Los nuevos son cada 5.
  const pending=Math.max(0,Math.floor(s.paidUpgrades/4)-oldClaims);
  const earnedNew=Math.floor(s.paidUpgrades/BONUS_EVERY);
  s.bonusClaims=Math.max(0,earnedNew-Math.min(earnedNew,pending));
  s.pendingLegacyBonuses=Math.max(0,pending-earnedNew);
 }
 s.completedTunnels=sanitizeTunnels(raw.completedTunnels);
 s.squirrelMisses=Number.isSafeInteger(raw.squirrelMisses)?clamp(raw.squirrelMisses,0,9):0;
 sanitizeDiscovery(s,raw);
 s.careerStats=sanitizeCareerStats(raw.careerStats);
 return s;
}
export const formatInt=n=>Math.round(n).toLocaleString('es-ES');
export function forwardDistance(ball){
 const z=Number(ball?.z);
 return Number.isFinite(z)?Math.max(0,z):0;
}
// Curva de mejoras reducida hasta nivel 50. A partir de 51 la subida deja de ser
// cuadrática y sigue una potencia sublineal: dificultad sostenida, sin que
// llegar a los biomas lejanos requiera decenas de miles de batazos.
export function upgradeCost(level,key){
 const bases={power:160,swing:180,multiplier:290};
 if(!(key in bases))throw Error('Unknown skill');
 if(level>=skillMaxLevel(key))return Infinity;
 const base=bases[key],n=clamp(level,1,MAX_LEVEL)-1;
 if(level<=50)return Math.floor(base*(1+.30*n+.02*n*n)/5)*5;
 const priceAt50=base*(1+.30*49+.02*49*49);
 const extra=key==='power'?70*Math.pow(level-50,1.32):120*(base/160)*Math.pow(level-50,.65);
 return Math.floor((priceAt50+extra)/5)*5;
}
export function upgrade(save,key){
 if(!(key in save.levels)||save.levels[key]>=skillMaxLevel(key))return false;
 const price=upgradeCost(save.levels[key],key);
 if(save.coins<price)return false;
 save.coins-=price;save.levels[key]++;save.paidUpgrades=(save.paidUpgrades||0)+1;return true;
}
export function bonusCredits(save){return Math.max(0,Math.floor((save.paidUpgrades||0)/BONUS_EVERY)-(save.bonusClaims||0))+(save.pendingLegacyBonuses||0)}
export function bonusProgress(save){return (save.paidUpgrades||0)%BONUS_EVERY}
export function claimBonus(save,key){
 if(!(key in save.levels)||save.levels[key]>=skillMaxLevel(key)||bonusCredits(save)<1)return false;
 save.levels[key]++;if(save.pendingLegacyBonuses>0)save.pendingLegacyBonuses--;else save.bonusClaims=(save.bonusClaims||0)+1;return true;
}
// Swing improves the perfect contact window, with diminishing returns.
// Accessible early timing; balanced skill investment keeps a generous window.
// High-power deficits retain the established advanced difficulty.
export function swingPerfectHalfMs(level=1,control='momentum',power=1){
 const n=clamp(Number(level)||1,1,MAX_LEVEL),p=clamp(Number(power)||1,1,MAX_LEVEL);
 const legacy=control==='classic'?Math.min(120,9+10.2*Math.log2(1+(n-1)/5)):Math.min(108,9+9*Math.log2(1+(n-1)/5));
 // Preserve the familiar early game; at higher power both modes converge.
 const blend=clamp((p-50)/100,0,1),base=legacy*(1-blend)+Math.min(108,9+9*Math.log2(1+(n-1)/5))*blend;
 const beginnerBonus=15*Math.pow(1+(n-1)/25,-.65)*(1-clamp((p-20)/80,0,1));
 const accessibleBase=base+beginnerBonus;
 const deficit=Math.max(0,p-Math.max(50,2*n));
 const pressure=1+Math.pow(deficit/80,1.55);
 // A highly unbalanced loadout can have a sub-frame timing window.
 // Fade the minimum down only in the advanced game.
 const floor=9-5*clamp((p-60)/140,0,1);
 return Math.max(Math.min(accessibleBase,floor),accessibleBase/pressure);
}
export function perfectHalfMs(level=1,precision=0,control='momentum',power=1){
 return swingPerfectHalfMs(level,control,power)*(1+clamp(Number(precision)||0,0,.25));
}
export const TIMING_LIMITS=Object.freeze({excellent:132,good:280,weak:490});
export function timingQuality(deltaMs,options={}){
 const ms=Math.abs(deltaMs)/(1+Math.max(0,Math.min(.25,options?.precision||0))),perfect=swingPerfectHalfMs(options?.swingLevel,options?.control,options?.power),excellent=TIMING_LIMITS.excellent,good=TIMING_LIMITS.good;
 if(ms<=perfect)return 'perfect';
 if(ms<=excellent)return 'excellent';
 if(ms<=good)return 'good';
 if(ms<=TIMING_LIMITS.weak)return 'weak';
 return 'miss';
}
export const qualityNames={perfect:'¡PERFECTO!',excellent:'¡EXCELENTE!',good:'¡BUEN GOLPE!',weak:'GOLPE FLOJO',miss:'¡FUERA DE TIEMPO!' };
export const qualityFactor={perfect:1.24,excellent:1.06,good:.87,weak:.61,miss:.38};
export function batSpeedMs(){return 165}
// El indicador y la calidad consultan exactamente el mismo reloj de contacto.
export function pitchTimingDeltaMs(elapsed,duration){
 // Canonicalize floating point noise at the shared visual/scoring boundary.
 return Math.round((elapsed+batSpeedMs()/1000-.91*duration)*1e12)/1e9;
}
export function pitchTimingGuide(elapsed,duration,precision=0,swingLevel=1,control='momentum',power=1){
 precision=clamp(precision||0,0,.25);
 const deltaMs=pitchTimingDeltaMs(elapsed,duration),quality=timingQuality(deltaMs,{precision,swingLevel,control,power});
 const center=.91*duration-batSpeedMs()/1000,half=perfectHalfMs(swingLevel,precision,control,power)/1000;
 return {deltaMs,quality,phase:quality==='perfect'?'perfect':deltaMs>0?'late':quality==='excellent'?'ready':'wait',progress:clamp(elapsed/duration,0,1),start:clamp((center-half)/duration,0,1),end:clamp((center+half)/duration,0,1)};
}
export function speedForSkills(levels){return 24+3.5*Math.pow(levels.power,.68)}
export function calculateShot(levels,timingMs,bonuses={},control='momentum'){
 const ms=Number.isFinite(timingMs)?timingMs:999;
 const precision=Math.max(0,Math.min(.25,bonuses.precision||0));
 const swingLevel=levels.swing||1,perfect=swingPerfectHalfMs(swingLevel,control,levels.power);
 const quality=timingQuality(ms,{precision,swingLevel,control,power:levels.power}),factor=qualityFactor[quality],base=speedForSkills(levels)*(1+Math.max(0,Math.min(.10,bonuses.power||0)))*(1+clamp(Number(bonuses.outfitPower)||0,0,.25))*(1+clamp(Number(bonuses.packPower)||0,0,.05));
 const bounds={perfect:[0,perfect],excellent:[perfect,TIMING_LIMITS.excellent],good:[TIMING_LIMITS.excellent,TIMING_LIMITS.good],weak:[TIMING_LIMITS.good,TIMING_LIMITS.weak],miss:[TIMING_LIMITS.weak,999]};
 const [lo,hi]=bounds[quality],error=clamp((Math.abs(ms)/(1+precision)-lo)/(hi-lo),0,1);
 const speed=base*factor*(1-.02*error*error);
 const angle=(34+(quality==='perfect'?5:quality==='excellent'?3:0)+1.8*clamp(ms/132,-1,1))*Math.PI/180;
 const slice=clamp(ms/850,-.3,.3);
 const contactOffsetMm=5*clamp(ms/132,-1,1);
 const vx=speed*slice*.19,vy=speed*Math.sin(angle),vz=Math.sqrt(Math.max(0,speed*speed-vy*vy-vx*vx));
 return {quality,initialSpeed:speed,vx,vy,vz,angle,contactOffsetMm,ratedDistance:speed*speed*Math.sin(2*angle)/9.81};
}
// Front-load the return on investment without raising the established x3 cap.
export function coinMultiplier(level=1){
 const n=Math.min(50,Math.max(0,level-1));
 return (100+6*Math.min(20,n)+4*Math.min(10,Math.max(0,n-20))+2*Math.max(0,n-30))/100;
}
export function coinRewardBreakdown(meters,levels,ballBonus=0,packBonus=0){
 const distance=Math.max(0,Math.floor(Number(meters)||0));
 const base=Math.floor(distance*.75),multiplier=coinMultiplier(levels.multiplier||1)*(1+Math.max(0,Math.min(.35,ballBonus)))*(1+Math.max(0,Math.min(.10,packBonus)));
 const total=Math.floor(base*multiplier);
 return {base,bonus:total-base,multiplier,total};
}
export function rewardForMeters(meters,levels){return coinRewardBreakdown(meters,levels).total}
export const GULL_REWARD=1000;
export const CAR_REWARD=50;
export const GLASS_COST=2;
export const GULL_ACHIEVEMENT='ENCUENTRO CON GAVIOTA';
export function settleShot(save,distance,{gull=false,gulls=0,cars=0,glass=0,tunnels=[],urbanHit=false,waterHit=false}={}){
 const pack=activeEquipmentPack(save),meters=Math.max(0,Math.floor(distance));
 const record=meters>save.best,ballBonus=equipmentBonuses(save).coins;
 const baseReward=coinRewardBreakdown(meters,save.levels,ballBonus);
 const reward=coinRewardBreakdown(meters,save.levels,ballBonus,pack&&!pack.scope?pack.bonus:0);
 const gullCount=Math.max(gull===true?1:0,Number.isSafeInteger(gulls)?Math.min(27,Math.max(0,gulls)):0);
 const eventCoins=gullCount*GULL_REWARD;
 const carCount=Number.isSafeInteger(cars)?Math.max(0,Math.min(54,cars)):0;
 const known=sanitizeTunnels(save.completedTunnels),newTunnels=sanitizeTunnels(tunnels).filter(id=>!known.includes(id));
 save.completedTunnels=[...known,...newTunnels];
 const tunnelCoins=newTunnels.length*TUNNEL_REWARD;
 const carCoins=carCount*CAR_REWARD;
 const glassCount=Number.isSafeInteger(glass)?Math.max(0,Math.min(Math.floor(Number.MAX_SAFE_INTEGER/GLASS_COST),glass)):0;
 // Urban bonus applies once per qualifying shot to positive shot, vehicle and tunnel rewards; glass remains a penalty.
 const urbanBase=(urbanHit||carCount||glassCount||newTunnels.length)?reward.total+carCoins+tunnelCoins:0;
 const nutBonusCoins=save.equippedBall==='tuerca'&&save.ownedBalls?.includes('tuerca')?Math.floor(urbanBase*.08):0;
 const urbanPackCoins=pack?.scope==='urban'?Math.floor(urbanBase*pack.bonus):0;
 const conditionalPackCoins=Math.floor((pack?.scope==='gull'?eventCoins:pack?.scope==='record'&&record?baseReward.total:pack?.scope==='water'&&waterHit?baseReward.total:0)*(pack?.bonus||0));
 const packBonusCoins=reward.total-baseReward.total+urbanPackCoins+conditionalPackCoins;
 const gross=reward.total+eventCoins+carCoins+tunnelCoins+nutBonusCoins+urbanPackCoins+conditionalPackCoins;
 const glassCost=glassCount*GLASS_COST,glassDeduction=Math.min(gross,glassCost),total=gross-glassDeduction;
 if(eventCoins){
  save.achievements??=[];
  if(!save.achievements.includes(GULL_ACHIEVEMENT))save.achievements.push(GULL_ACHIEVEMENT);
 }
 save.coins+=total;
 save.earnedCoins=Math.max(0,Math.floor(Number(save.earnedCoins)||0))+total;
 save.shots++;save.totalMeters+=meters;
 if(record)save.best=meters;
 return {meters,coins:total,baseCoins:reward.base,bonusCoins:reward.bonus,multiplier:reward.multiplier,record,...(pack?{packName:pack.name,packBonusCoins}:{}),...(nutBonusCoins?{nutBonusCoins}:{}),...(eventCoins?{eventCoins,gullCount}: {}),...(carCoins?{carCoins,carCount}:{}),...(tunnelCoins?{tunnelCoins,tunnelCount:newTunnels.length}:{}),...(glassCount?{glassCount,glassCost,glassDeduction}:{})};
}
export const MILESTONES=[{at:100,label:'FUERA DEL ESTADIO'},{at:250,label:'PRIMER BARRIO'},{at:500,label:'SOBRE LA AUTOPISTA'},{at:1000,label:'UN KILÓMETRO'},{at:1650,label:'RÍO A LA VISTA'},{at:3000,label:'TRES KILÓMETROS'},{at:10000,label:'DIEZ KILÓMETROS'},{at:50000,label:'CINCUENTA KILÓMETROS'}];
// Todos los cosméticos están en un catálogo versionado con diseño procedural.
export const COSMETICS=BAT_CATALOG;
export const OUTFITS=OUTFIT_CATALOG;
export const BALL_STYLES=BALL_CATALOG;
export const SHOP_SECTIONS=Object.freeze({
 bat:{label:'Bates',items:COSMETICS,owned:'owned',equipped:'equipped'},
 outfit:{label:'Ropa',items:OUTFITS,owned:'ownedOutfits',equipped:'equippedOutfit'},
 ball:{label:'Pelotas',items:BALL_STYLES,owned:'ownedBalls',equipped:'equippedBall'}
});
// A disposable copy for testing art, never the player's actual saved progress.
export function createCatalogTestSave(realSave){
 const test=JSON.parse(JSON.stringify(realSave));
 const discovered=new Set(test.discovered||[]);
 for(const [category,section] of Object.entries(SHOP_SECTIONS)){
  test[section.owned]=section.items.map(item=>item.id);
  for(const item of section.items)discovered.add(category+':'+item.id);
 }
 test.discovered=[...discovered];
 return test;
}
export function equipCosmetic(save,section,id,{equip=true}={}){
 const catalog=SHOP_SECTIONS[section];
 const item=catalog?.items.find(x=>x.id===id);
 if(!catalog||!item)return 'invalid';
 if(!save[catalog.owned].includes(id)&&!isDiscovered(save,section,id))return 'locked';
 if(!save[catalog.owned].includes(id)){
  if(save.coins<item.price)return 'insufficient';
  save.coins-=item.price;
  save[catalog.owned].push(id);
  if(!Array.isArray(save.discovered))save.discovered=[...STARTER_DISCOVERIES];
  if(!save.discovered.includes(section+':'+id))save.discovered.push(section+':'+id);
  if(equip)save[catalog.equipped]=id;
  return 'purchased';
 }
 if(!equip)return 'owned';
 save[catalog.equipped]=id;
 return 'equipped';
}

export function equipPack(save,id){
 const pack=EQUIPMENT_PACKS.find(p=>p.id===id);
 if(!pack||!packPieces(pack,save).every(x=>x.owned))return false;
 save.equippedOutfit=pack.outfit;save.equipped=pack.bat;save.equippedBall=pack.ball;return true;
}
