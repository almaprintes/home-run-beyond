import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cosmeticItem,EQUIPMENT_PACKS,equipmentBonuses,activeEquipmentPack} from '../src/cosmetic-catalog.js';
import {initialSave,equipPack,settleShot} from '../src/logic.js';
import {discoveryRegion,DISCOVERY_RULES} from '../src/discoveries.js';
import {ballShapeProfile} from '../src/ball-shapes.js';
import {equipmentSupport,shadeSolidEquipment,nutGroundedScreenY} from '../src/sprites.js';
import {planBallRest,restEnergy,restTravel,advanceNutGroundRoll,NUT_TIP_SPEED} from '../src/ball-settle.js';
import {bakedAssetUrl} from '../src/baked-assets.js';
test('chrome nut is a real approved transparent asset with a solid metal body and a through hole',()=>{
 const a=readFileSync(new URL('../assets/approved/balls/tuerca.webp',import.meta.url));
 const b=readFileSync(new URL('../assets/baked/balls/tuerca.webp',import.meta.url));
 assert.deepEqual(a,b);assert.ok(a.length>8000);assert.match(bakedAssetUrl('ball','tuerca'),/tuerca\.webp\?v=0\.77\.127$/);
 const item=cosmeticItem('ball','tuerca');assert.equal(item.price,4800);assert.equal(item.bonus,8);assert.equal(item.rarity,'ÉPICO');
 assert.equal(discoveryRegion('ball','tuerca').id,'city');assert.ok(DISCOVERY_RULES['ball:tuerca']);
 assert.equal(ballShapeProfile(item).renderMode,'volume');
 const size=64,q=[0,0,0,1],render=(cam,orientation=q)=>shadeSolidEquipment({orientation},cam,[0,0,0],new Uint8ClampedArray(size*size*4),size,'nut');
 const top=render([0,40,.01]),edge=render([0,0,40]);
 assert.equal(top[(32*size+32)*4+3],0,'real hole when seen face on');
 assert.equal(top[(32*size+47)*4+3],255,'solid ring');
 assert.equal(edge[(32*size+32)*4+3],255,'side is solid');
 assert.notDeepEqual(edge,render([0,0,40],[Math.sin(.6),0,0,Math.cos(.6)]));
 assert.ok(Math.abs(equipmentSupport('nut',[0,1,0])-.34)<1e-8);
 assert.ok(equipmentSupport('nut',[1,0,0])>.8);
 const tilted=[Math.sin(.45),0,0,Math.cos(.45)],p=planBallRest('nut',tilted,equipmentSupport,[0,1,0],.1);
 assert.ok(p.energy<=restEnergy('nut',tilted,equipmentSupport)+1e-8);
});
test('plumber set grants urban bonuses only for owned and equipped items; ordinary shots and other packs unchanged',()=>{
 const p=EQUIPMENT_PACKS.find(x=>x.id==='plumber');assert.equal(p.bonus,.12);
 const s=initialSave();assert.equal(equipPack(s,p.id),false);
 s.ownedBalls.push('tuerca');s.equippedBall='tuerca';
 assert.equal(equipmentBonuses(s).coins,0);
 const noHit=settleShot(s,1000);assert.equal(noHit.coins,750);
 const nut=settleShot(s,1000,{cars:1});assert.equal(nut.nutBonusCoins,64);assert.equal(nut.coins,864);
 s.owned.push('llave');s.ownedOutfits.push('fontanero');assert.ok(equipPack(s,p.id));assert.equal(activeEquipmentPack(s).id,p.id);
 const ordinary=settleShot(s,1000);assert.equal(ordinary.coins,750);assert.equal(ordinary.packBonusCoins,0);
 const urban=settleShot(s,1000,{urbanHit:true,cars:1,glass:2,gulls:1});
 assert.equal(urban.nutBonusCoins,64);assert.equal(urban.packBonusCoins,96);assert.equal(urban.glassDeduction,4);assert.equal(urban.coins,1956);
 s.equipped='classic';assert.equal(activeEquipmentPack(s),null);
 assert.equal(settleShot(s,1000,{urbanHit:true}).coins,810);
});

import {BaseballGame} from '../src/game.js';
import {rotateQuaternion,initBallSpin,spinQuaternion} from '../src/ball-spin.js';
import {lookAt} from '../src/engine.js';
test('heavy nut always slams onto a broad face, even from exact edge balance',()=>{
 for(const normal of [[0,1,0],[.12,Math.sqrt(1-.12**2),0]])for(const angle of [0,.02,.4,Math.PI/2,2.1,Math.PI]){
  const holder={orientation:[0,0,0,1]};spinQuaternion(holder,[1,0,0],angle);
  const p=planBallRest('nut',holder.orientation,equipmentSupport,normal),q=p.path.at(-1).q;
  const face=rotateQuaternion(q,[0,1,0]);assert.ok(Math.abs(face.reduce((sum,v,i)=>sum+v*normal[i],0))>1-1e-8);
  assert.ok(p.duration<=.30);
  if(p.total>1e-8){assert.ok(restTravel(p,p.duration*.5)<p.total*.30);assert.ok(restTravel(p,p.duration)-restTravel(p,p.duration*.9)>p.total*.17);assert.ok(p.timeline.at(-1).speed>0);}
 }
 const g=Object.create(BaseballGame.prototype),ball={x:0,y:1.45,z:80,vx:0,vy:0,vz:0,bounces:0};
 initBallSpin(ball);ball.spin.visualOrientation=[Math.SQRT1_2,0,0,Math.SQRT1_2];
 const sounds=[];Object.assign(g,{state:'flight',ball,save:{equippedBall:'tuerca'},simElapsed:0,audio:{impact(...a){sounds.push(a)}},finishShot(){this.state='rest'}});
 g.simulateStep(1/120);assert.ok(ball.shapeRest?.hardLanding);
 for(let i=0;i<42&&g.state==='flight';i++)g.simulateStep(1/120);
 assert.equal(g.state,'rest');assert.equal(ball.z,80);assert.equal(ball.y,1.45);
 assert.equal(sounds.filter(a=>a[0]==='metal').length,1);assert.equal(ball.spin.visualRate,0);
 assert.ok(Math.abs(rotateQuaternion(ball.spin.orientation,[0,1,0])[1])>1-1e-8);
});
test('flat nut is placed at its true support height rather than floating over its shadow',()=>{
 const spin={orientation:[0,0,0,1]},target=[0,0,0];
 for(const camera of [[0,20,30],[0,60,.01],[30,10,-10]]){
  const y=nutGroundedScreenY(60,100,44,0,spin,camera,target);
  assert.ok(Math.abs(y-(100-44/2.14*.34*lookAt(camera,target)[5]))<1e-8);
  const side={orientation:[Math.SQRT1_2,0,0,Math.SQRT1_2]};
  assert.ok(nutGroundedScreenY(60,100,44,0,side,camera,target)<y);
  assert.equal(nutGroundedScreenY(60,100,44,5,spin,camera,target),60);
 }
});

test('hex nut rolls on its six straight sides, with six distinct support-height cycles per turn',()=>{
 const b={x:0,y:1.45,z:0,vx:0,vy:0,vz:6};initBallSpin(b);
 const upright={orientation:[0,0,0,1]};spinQuaternion(upright,[0,0,1],-Math.PI/2);
 b.spin.visualOrientation=upright.orientation.slice();b.spin.orientation=upright.orientation.slice();
 const heights=[];
 for(let i=0;i<240;i++){
  const prev={x:b.x,z:b.z};b.z+=6/120;advanceNutGroundRoll(b,prev,1/120,equipmentSupport);
  const q=b.spin.visualOrientation,face=rotateQuaternion(q,[0,1,0]);
  assert.ok(Math.abs(face[0])>1-1e-8,'bore stays the axle');
  const local=rotateQuaternion([-q[0],-q[1],-q[2],q[3]],[0,1,0]);
  heights.push(equipmentSupport('nut',local));
 }
 assert.ok(Math.min(...heights)<.824);assert.ok(Math.max(...heights)>.944);
 const q=upright.orientation,values=[];
 for(let i=0;i<=6;i++){
  const h={orientation:q};spinQuaternion(h,[1,0,0],i*Math.PI/3);
  const r=h.orientation;values.push(equipmentSupport('nut',rotateQuaternion([-r[0],-r[1],-r[2],r[3]],[0,1,0])));
 }
 for(const v of values)assert.ok(Math.abs(v-values[0])<1e-8,'sixfold rim symmetry');
});
test('nut tips before its slow crawl and stays airborne when not actually supported',()=>{
 const make=(y,speed)=>{const ball={x:0,y,z:80,vx:0,vy:0,vz:speed,bounces:0,maxZ:80};initBallSpin(ball);
  ball.spin.visualOrientation=[0,0,-Math.SQRT1_2,Math.SQRT1_2];
  const g=Object.create(BaseballGame.prototype);Object.assign(g,{state:'flight',ball,save:{equippedBall:'tuerca'},simElapsed:0,audio:{impact(){}},finishShot(){this.state='rest'}});return g;};
 const g=make(1.45,NUT_TIP_SPEED*.85);
 g.simulateStep(1/120);assert.ok(g.ball.shapeRest?.hardLanding,'starts while still rolling');
 for(let i=0;i<40&&g.state==='flight';i++)g.simulateStep(1/120);
 assert.equal(g.state,'rest');assert.ok(Math.abs(rotateQuaternion(g.ball.spin.orientation,[0,1,0])[1])>1-1e-8);
 const airborne=make(8,.8);airborne.simulateStep(1/120);assert.equal(airborne.state,'flight');assert.ok(!airborne.ball.shapeRest);assert.ok(!airborne.ball.nutRolling);
});
