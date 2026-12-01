import test from 'node:test';
import assert from 'node:assert/strict';
import {EQUIPMENT_PACKS,activeEquipmentPack,equipmentBonuses,cosmeticItem} from '../src/cosmetic-catalog.js';
import {initialSave,equipCosmetic,equipPack,settleShot,coinRewardBreakdown,formatInt} from '../src/logic.js';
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

import {BaseballGame} from '../src/game.js';
test('pack pieces can be bought without equipping, double charging or bypassing discovery',()=>{
 const s=initialSave(),p=EQUIPMENT_PACKS.find(x=>x.id==='plumber'),item=cosmeticItem('ball',p.ball);
 s.coins=item.price;
 assert.equal(equipCosmetic(s,'ball',p.ball,{equip:false}),'locked');
 s.discovered.push('ball:'+p.ball);s.coins=item.price-1;
 assert.equal(equipCosmetic(s,'ball',p.ball,{equip:false}),'insufficient');
 s.coins=item.price;
 assert.equal(equipCosmetic(s,'ball',p.ball,{equip:false}),'purchased');
 assert.equal(s.coins,0);assert.equal(s.equippedBall,'classic');assert.ok(s.ownedBalls.includes(p.ball));
 assert.equal(equipCosmetic(s,'ball',p.ball,{equip:false}),'owned');assert.equal(s.coins,0);
 assert.equal(equipPack(s,p.id),false);
 s.owned.push(p.bat);s.ownedOutfits.push(p.outfit);
 assert.equal(equipPack(s,p.id),true);assert.equal(activeEquipmentPack(s).id,p.id);
});
test('pack window shows direct purchase buttons only on discovered unowned pieces and updates the same tab',()=>{
 const before=globalThis.document,nodes=new Map();
 function node(tag){return {tag,children:[],className:'',hidden:false,disabled:false,textContent:'',events:{},append(...a){this.children.push(...a)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v},addEventListener(k,v){this.events[k]=v}}}
 globalThis.document={createElement:node,getElementById(id){if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)}};
 try{
  const g=Object.create(BaseballGame.prototype),s=initialSave(),p=EQUIPMENT_PACKS.find(x=>x.id==='plumber');
  const ball=cosmeticItem('ball',p.ball),bat=cosmeticItem('bat',p.bat);
  s.ownedOutfits.push(p.outfit);s.discovered.push('ball:'+p.ball);s.coins=ball.price-1;
  let writes=0,draws=0,cash=0;
  Object.assign(g,{save:s,shopSection:'pack',persist(){writes++},drawUI(){draws++},renderShop(){this.renderPacks()},audio:{cash(){cash++}}});
  const card=()=>nodes.get('shop-items').children.find(c=>c.children[0].textContent.includes(p.name));
  const parts=()=>card().children[2].children;
  const buy=i=>parts()[i].children.find(n=>n.className.includes('pack-piece-buy'));
  g.renderPacks();
  assert.ok(!buy(0));assert.ok(!buy(1));assert.ok(buy(2).disabled);
  assert.equal(buy(2).textContent,'✦ '+formatInt(ball.price));
  s.coins=ball.price+bat.price;s.discovered.push('bat:'+p.bat);g.renderPacks();
  assert.equal(buy(2).disabled,false);const handler=buy(2).events.click;
  handler({stopPropagation(){}});handler({stopPropagation(){}});
  assert.equal(s.coins,bat.price);assert.equal(s.equippedBall,'classic');assert.equal(writes,1);assert.equal(draws,1);assert.equal(cash,1);
  assert.equal(g.shopSection,'pack');assert.ok(card().children[0].textContent.endsWith('2/3'));assert.ok(!buy(2));assert.equal(card().children[3].disabled,true);
  buy(1).events.click({stopPropagation(){}});
  assert.equal(s.coins,0);assert.equal(s.equipped,'classic');assert.equal(card().children[3].disabled,false);
  card().children[3].events.click();
  assert.equal(activeEquipmentPack(s).id,p.id);assert.equal(card().children[3].textContent,'PACK ACTIVO');
 }finally{if(before===undefined)delete globalThis.document;else globalThis.document=before;}
});
