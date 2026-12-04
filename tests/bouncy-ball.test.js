import test from 'node:test';
import assert from 'node:assert/strict';
import {bouncyImpactCoefficients,bouncyGroundBounce,BaseballGame} from '../src/game.js';
import {cosmeticItem} from '../src/cosmetic-catalog.js';
import {ballShapeProfile} from '../src/ball-shapes.js';
import {ballBounceCompression} from '../src/ball-visuals.js';
import {shadeBouncySphere} from '../src/sprites.js';
import {forwardDistance} from '../src/logic.js';
import {DISCOVERY_RULES} from '../src/discoveries.js';
import {readFileSync} from 'node:fs';
test('saltarina has a unique catalog entry, opaque spherical art and real rotation',()=>{
 const item=cosmeticItem('ball','saltarina');
 assert.equal(item.price,12000);assert.equal(ballShapeProfile(item).renderMode,'sphere');
 assert.equal(DISCOVERY_RULES['ball:saltarina'].target,12000);
 assert.equal(ballBounceCompression('saltarina',1),1);
 const n=64,a=new Uint8ClampedArray(n*n*4),b=new Uint8ClampedArray(a.length);
 shadeBouncySphere({orientation:[0,0,0,1]},[0,24,40],[0,0,0],a,n);
 shadeBouncySphere({orientation:[.6,0,0,.8]},[0,24,40],[0,0,0],b,n);
 assert.notDeepEqual(a,b);assert.equal(a[3],0);assert.equal(a[(32*n+32)*4+3],255);
 assert.deepEqual(a.filter((_,i)=>i%4===3),b.filter((_,i)=>i%4===3));
 assert.equal(readFileSync(new URL('../assets/baked/balls/saltarina.webp',import.meta.url)).subarray(8,12).toString(),'WEBP');
});
test('strong bounces can reverse a long shot while always dissipating energy',()=>{
 const n={x:0,y:1,z:0},v={x:0,y:-35,z:80};let reversals=0;
 for(let i=0;i<100;i++){
  const p={x:i*3,z:6000+i*13,bounces:1},a=bouncyGroundBounce(v,n,'road',p);
  assert.ok(a.y>30);assert.ok(Math.hypot(a.x,a.y,a.z)<Math.hypot(v.x,v.y,v.z));
  if(a.z< -40){reversals++;assert.equal(forwardDistance({z:1500,maxZ:8000}),1500);}
  assert.deepEqual(a,bouncyGroundBounce(v,n,'road',p));
 }
 assert.ok(reversals>5&&reversals<40);
 assert.ok(bouncyImpactCoefficients('road').restitution>bouncyImpactCoefficients('grass').restitution);
 assert.ok(bouncyImpactCoefficients('road',100).restitution<bouncyImpactCoefficients('road').restitution);
 const gentle=bouncyGroundBounce({x:0,y:-.5,z:.2},n,'road',{x:0,z:100,bounces:99});
 assert.ok(gentle.z>0&&gentle.z<.2);
});
test('slow saltarina settles on real flat terrain without an artificial bounce',()=>{
 const g=Object.create(BaseballGame.prototype);
 Object.assign(g,{state:'flight',ball:{x:0,y:1.45,z:80,vx:0,vy:0,vz:.1,bounces:0,maxZ:80},simElapsed:0,save:{equippedBall:'saltarina',reducedEffects:true},audio:{impact(){}}});
 g.finishShot=()=>{g.state='rest'};
 for(let i=0;i<120&&g.state==='flight';i++)g.simulateStep(1/120);
 assert.equal(g.state,'rest');assert.equal(g.ball.bounces,0);
});
