import test from 'node:test';
import assert from 'node:assert/strict';
import {EQUIPMENT_PACKS,activeEquipmentPack,equipmentBonuses,cosmeticItem,packAimFactor,packBalloonFactor,packBalloonChanceFactor,packBonusLabel} from '../src/cosmetic-catalog.js';
import {initialSave,equipPack,calculateShot,coinRewardBreakdown,settleShot,GULL_REWARD} from '../src/logic.js';
import {BaseballGame} from '../src/game.js';
const equip=id=>{const p=EQUIPMENT_PACKS.find(x=>x.id===id),s=initialSave();s.owned.push(p.bat);s.ownedOutfits.push(p.outfit);s.ownedBalls.push(p.ball);assert.equal(equipPack(s,id),true);return s;};
const base=(s,d=1000)=>coinRewardBreakdown(d,s.levels,equipmentBonuses(s).coins).total;
test('six new sets use existing cosmetic IDs and unique complete loadouts',()=>{
 assert.equal(EQUIPMENT_PACKS.length,12);
 assert.equal(new Set(EQUIPMENT_PACKS.map(p=>p.id)).size,12);
 assert.equal(new Set(EQUIPMENT_PACKS.map(p=>[p.bat,p.outfit,p.ball].join('/'))).size,12);
 for(const p of EQUIPMENT_PACKS){
  assert.ok(cosmeticItem('bat',p.bat));assert.ok(cosmeticItem('outfit',p.outfit));assert.ok(cosmeticItem('ball',p.ball));
  assert.ok(packBonusLabel(p).startsWith('+'));
  const s=equip(p.id);assert.equal(activeEquipmentPack(s).id,p.id);
  s.ownedBalls=s.ownedBalls.filter(x=>x!==p.ball);assert.equal(activeEquipmentPack(s),null);
 }
});
test('golf compass has 20% more time in both modes and only with the full set',()=>{
 const s=equip('golf');assert.equal(packAimFactor(s),1.2);
 for(const control of ['classic','momentum']){
  s.battingControl=control;assert.equal(packAimFactor(s),1.2);
 }
 const b=base(s);assert.equal(settleShot(s,1000).coins,b);
 s.equipped='classic';assert.equal(packAimFactor(s),1);
});
test('ninja adds five precision points and robot adds five percent launch speed',()=>{
 const n=equip('ninja');assert.ok(Math.abs(equipmentBonuses(n).precision-.20)<1e-12);
 n.equippedBall='classic';assert.equal(equipmentBonuses(n).precision,.15);
 const r=equip('robot'),bonus=equipmentBonuses(r);
 for(const control of ['classic','momentum']){
  const a=calculateShot(r.levels,0,bonus,control),b=calculateShot(r.levels,0,{...bonus,packPower:0},control);
  assert.ok(Math.abs(a.initialSpeed/b.initialSpeed-1.05)<1e-10);
 }
 r.equippedBall='classic';assert.equal(equipmentBonuses(r).packPower,undefined);
});
test('fisher bonus is limited to gull rewards, not ordinary distance',()=>{
 const s=equip('fisher');const b=base(s);assert.equal(settleShot(s,1000).coins,b);
 const hit=settleShot(s,1000,{gulls:2});assert.equal(hit.packBonusCoins,GULL_REWARD);assert.equal(hit.coins,b+3*GULL_REWARD);
});
test('gold only rewards a new personal record, fire only rewards actual water contact',()=>{
 const s=equip('gold');const b=base(s);
 assert.equal(settleShot(s,1000).packBonusCoins,Math.floor(b*.2));
 assert.equal(settleShot(s,1000).packBonusCoins,0);
 const f=equip('fire');const fb=base(f);
 assert.equal(settleShot(f,1000).packBonusCoins,0);
 const wet=settleShot(f,1000,{waterHit:true});assert.equal(wet.packBonusCoins,Math.floor(fb*.25));
 assert.equal(wet.coins,fb+wet.packBonusCoins);
 f.equipped='classic';assert.equal(settleShot(f,1000,{waterHit:true}).packBonusCoins,undefined);
});

test('balloon hunter grants the capture factor only with three owned equipped pieces',()=>{
 const s=equip('balloon-hunter');assert.equal(packBalloonFactor(s),1.5);assert.equal(packBalloonChanceFactor(s),2);
 assert.match(packBonusLabel(activeEquipmentPack(s)),/×2/);
 const b=base(s);assert.equal(settleShot(s,1000).coins,b);
 s.equipped='classic';assert.equal(packBalloonFactor(s),1);assert.equal(packBalloonChanceFactor(s),1);
 s.equipped='paraguas';s.ownedBalls=['classic'];assert.equal(packBalloonFactor(s),1);assert.equal(packBalloonChanceFactor(s),1);
});
