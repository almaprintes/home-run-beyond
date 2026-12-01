import test from 'node:test';
import assert from 'node:assert/strict';
import {EQUIPMENT_PACKS,activeEquipmentPack,equipmentBonuses} from '../src/cosmetic-catalog.js';
import {initialSave,equipPack,settleShot,coinRewardBreakdown} from '../src/logic.js';
import {shadeSolidEquipment} from '../src/sprites.js';
test('full packs grant an independent extra 10% only for three owned and equipped pieces',()=>{
 for(const p of EQUIPMENT_PACKS.filter(p=>p.scope!=='urban')){
  const s=initialSave();assert.equal(equipPack(s,p.id),false);
  s.owned.push(p.bat);s.ownedOutfits.push(p.outfit);s.ownedBalls.push(p.ball);
  assert.equal(activeEquipmentPack(s),null);assert.ok(equipPack(s,p.id));assert.equal(activeEquipmentPack(s).id,p.id);
  const base=coinRewardBreakdown(1000,s.levels,equipmentBonuses(s).coins),reward=settleShot(s,1000);
  assert.equal(reward.coins,Math.floor(base.base*base.multiplier*1.1));assert.equal(reward.packBonusCoins,reward.coins-base.total);
  s.equipped='classic';assert.equal(activeEquipmentPack(s),null);
  s.equipped=p.bat;s.ownedBalls=['classic'];assert.equal(activeEquipmentPack(s),null);
 }
});
test('skull and puck use quaternion-driven volume, not screen angle',()=>{
 for(const kind of ['skull','puck','donut']){
  const render=q=>shadeSolidEquipment({orientation:q},[0,0,40],[0,0,0],new Uint8ClampedArray(48*48*4),48,kind);
  const a=render([0,0,0,1]),b=render([Math.sin(.7),0,0,Math.cos(.7)]);
  assert.ok(a.some((v,i)=>i%4===3&&v===255));assert.notDeepEqual(a,b);
  assert.notDeepEqual(a.filter((v,i)=>i%4===3),b.filter((v,i)=>i%4===3));
 }
});
