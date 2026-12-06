import test from 'node:test';
import assert from 'node:assert/strict';
import {initialSave,sanitizeSave,calculateShot,coinRewardBreakdown,settleShot,upgradeCost,pitchTimingGuide,pitchTimingDeltaMs} from '../src/logic.js';
import {BAT_CATALOG,OUTFIT_CATALOG,BALL_CATALOG,RARITY_BONUSES,equipmentBonuses} from '../src/cosmetic-catalog.js';
import {COLLECTIONS,DISCOVERY_RULES,discoveryRegion,unlockEligible,recordDiscoveryShot,isDiscovered} from '../src/discoveries.js';
import {preciseAim,aimSweepPeriod} from '../src/aiming.js';

test('all 146 cosmetics have a real region or an explicit long-distance goal',()=>{
 let total=0;
 for(const [category,items] of Object.entries(COLLECTIONS))for(const item of items){
  const region=discoveryRegion(category,item.id);
  assert.ok(region.label&&Number.isFinite(region.at)&&region.at>=0);
  if(item.rarity==='LEYENDA')assert.ok(region.at>=12000);
  assert.equal(item.bonus,item.id==='tuerca'?8:RARITY_BONUSES[item.rarity][category]);
  total++;
 }
 assert.equal(total,146);
 assert.equal(discoveryRegion('outfit','rey_arturo').id,'distance');
 assert.equal(discoveryRegion('outfit','rey_arturo').at,12000);
 assert.equal(discoveryRegion('ball','saltarina').id,'volcano');
 assert.equal(discoveryRegion('ball','saltarina').at,12000);
 assert.equal(discoveryRegion('outfit','pirata').id,'port');
 assert.equal(discoveryRegion('bat','trucha').id,'port');
 assert.equal(discoveryRegion('bat','pata_de_palo').at,1500);
 assert.equal(discoveryRegion('outfit','ninja').at,5200);
 assert.equal(discoveryRegion('ball','sol').id,'distance');
});
test('equipped and owned rarity bonuses are independent, not inventory stacking',()=>{
 const s=initialSave(),levels=s.levels,base=calculateShot(levels,0);
 assert.deepEqual(equipmentBonuses(s),{power:0,precision:0,coins:0});
 s.owned.push('maza','fuego');s.ownedOutfits.push('robot');s.ownedBalls.push('cristal');
 assert.deepEqual(equipmentBonuses(s),{power:0,precision:0,coins:0});
 s.equipped='maza';s.equippedOutfit='robot';s.equippedBall='cristal';
 const b=equipmentBonuses(s);assert.deepEqual(b,{power:.10,precision:.25,coins:.35});
 assert.ok(Math.abs(calculateShot(levels,0,b).initialSpeed/base.initialSpeed-1.10)<1e-10);
 assert.equal(calculateShot(levels,80).quality,'excellent');
 assert.equal(calculateShot(levels,80,b).quality,'perfect');
 // Outfit precision still improves batting timing (above), not the selected heading.
 for(let i=0;i<=104;i++){
  const t=aimSweepPeriod(levels.swing)*i/208;
  assert.equal(preciseAim(t,levels.swing,'momentum',levels.power,b.precision),preciseAim(t,levels.swing,'momentum',levels.power));
 }
 const guide=pitchTimingGuide(1,1.3,b.precision);
 assert.equal(guide.quality,calculateShot(levels,pitchTimingDeltaMs(1,1.3),b).quality);
 const reward=settleShot(s,1000);assert.equal(reward.coins,1012);
 assert.equal(coinRewardBreakdown(1000,{multiplier:51},.35).total,3037);
 s.equipped='antorcha';assert.equal(equipmentBonuses(s).power,0,'unowned id has no bonus');
});
test('reduced upgrade cost and owned equipment survive the save migration',()=>{
 const s=initialSave();s.coins=4541;s.levels.power=17;s.best=591;s.shots=116;
 s.owned.push('maza');s.equipped='maza';s.discovered.push('outfit:pirata');
 assert.equal(upgradeCost(17,'power'),1745);
 const migrated=sanitizeSave(s);
 assert.equal(migrated.coins,4541);assert.equal(migrated.levels.power,17);
 assert.equal(migrated.furthestZ,591);assert.equal(equipmentBonuses(migrated).power,.10);
 assert.ok(isDiscovered(migrated,'outfit','pirata'));
});
test('biome gate uses actual furthest reached even if the ball rolls back',()=>{
 const s=initialSave();s.coins=1e6;s.earnedCoins=1e6;s.shots=1000;s.best=1499;
 s.discoveryStats={perfectHits:10000,preciseHits:10000,goodStreak:100,bestGoodStreak:100,recordBreaks:1000};
 s.discoveryFlags=['road','roof','river','water','district','harbor','forest','mountains','orbit','swamp'];
 unlockEligible(s);
 assert.equal(isDiscovered(s,'bat','pata_de_palo'),false);
 assert.equal(isDiscovered(s,'outfit','pirata'),false);
 recordDiscoveryShot(s,{peakZ:1500});unlockEligible(s);
 assert.equal(s.furthestZ,1500);assert.ok(isDiscovered(s,'bat','pata_de_palo'));
 assert.equal(isDiscovered(s,'ball','sol'),false);
 assert.equal(sanitizeSave(s).furthestZ,1500);
});
test('paced discoveries cannot show a continuous queue of epic items',()=>{
 const s=initialSave();s.earnedCoins=1e8;s.shots=1000;s.best=190000;
 s.discoveryStats={perfectHits:10000,preciseHits:10000,goodStreak:100,bestGoodStreak:100,recordBreaks:1000};
 s.discoveryFlags=['road','roof','river','water','district','harbor','forest','mountains','orbit','swamp'];
 const early=unlockEligible(s).filter(x=>x.item.rarity!=='ÉPICO'&&x.item.rarity!=='LEYENDA');
 // Simulate a player who has already collected every lower tier.
 s.discovered=[...new Set([...s.discovered.filter(k=>{const [cat,id]=k.split(':');return !['ÉPICO','LEYENDA'].includes(COLLECTIONS[cat].find(x=>x.id===id).rarity)} )])];
 s.lastDiscoveryShot=s.shots;
 assert.equal(recordDiscoveryShot(s).length,0);
 s.shots+=17;assert.equal(recordDiscoveryShot(s).length,0);
 s.shots++;const unlocked=recordDiscoveryShot(s);assert.equal(unlocked.length,1);
 assert.equal(unlocked[0].item.rarity,'ÉPICO');
 s.shots++;assert.equal(recordDiscoveryShot(s).length,0);
});

test('fontanero is discovered in city, has outfit precision, and can wield the wrench',()=>{
 const s=initialSave();s.earnedCoins=1e6;s.best=0;unlockEligible(s);assert.equal(isDiscovered(s,'outfit','fontanero'),false);
 assert.equal(discoveryRegion('outfit','fontanero').id,'city');s.best=1499;s.discoveryFlags=['district'];unlockEligible(s);assert.equal(isDiscovered(s,'outfit','fontanero'),true);
 s.ownedOutfits.push('fontanero');s.equippedOutfit='fontanero';s.owned.push('llave');s.equipped='llave';assert.deepEqual(equipmentBonuses(s),{power:.07,precision:.15,coins:0});
});

test('orbital astronaut trades sweet spot bonus for 25 percent launch power, only when owned and equipped',()=>{
 const s=initialSave(),item=OUTFIT_CATALOG.find(x=>x.id==='astronauta');
 assert.equal(item.price,13000);assert.equal(item.bonus,25);assert.equal(item.description,'+25% fuerza de bateo (velocidad de salida)');
 const baseline=equipmentBonuses(s);s.ownedOutfits.push('astronauta');
 assert.deepEqual(equipmentBonuses(s),baseline);
 s.equippedOutfit='astronauta';const bonus=equipmentBonuses(s);
 assert.deepEqual(bonus,{power:0,precision:0,coins:0,outfitPower:.25});
 for(const power of [1,60,100])for(const control of ['classic','momentum']){
  const levels={...s.levels,power};
  const a=calculateShot(levels,0,baseline,control),b=calculateShot(levels,0,bonus,control);
  assert.ok(Math.abs(b.initialSpeed/a.initialSpeed-1.25)<1e-10);
  assert.equal(a.quality,b.quality);
  assert.ok(Math.abs(Math.hypot(b.vx,b.vy,b.vz)/Math.hypot(a.vx,a.vy,a.vz)-1.25)<1e-10);
 }
 s.owned.push('nova');s.equipped='nova';const stacked=equipmentBonuses(s);
 assert.equal(stacked.power,.04);assert.equal(stacked.outfitPower,.25);
 assert.ok(Math.abs(calculateShot(s.levels,0,stacked).initialSpeed/calculateShot(s.levels,0,baseline).initialSpeed-1.25*1.04)<1e-10);
 s.ownedOutfits=['red'];assert.equal(equipmentBonuses(s).outfitPower,undefined);
 assert.equal(equipmentBonuses(s).precision,0);
});
