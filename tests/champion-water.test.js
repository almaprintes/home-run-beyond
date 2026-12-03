import test from 'node:test';
import assert from 'node:assert/strict';
import {CHAMPION_STATUE,CHAMPION_FORMS,CHAMPION_COLLIDERS,drawChampionStatue} from '../src/champion-statue.js';
import {FOUNTAIN,groundAt,surfaceBelowBall,traceChampionStatueCollision,championStatueObscuresPoint} from '../src/world.js';
import {BaseballGame} from '../src/game.js';
import {ImpactEffects} from '../src/impact-fx.js';
import {BALL_CATALOG} from '../src/cosmetic-catalog.js';
import {ballShapeProfile} from '../src/ball-shapes.js';
test('Champion is fixed in the paved plaza with a volumetric opaque pedestal and figure',()=>{
 const {x,z}=CHAMPION_STATUE;
 assert.equal(groundAt(x,z).type,'paving');
 assert.equal(Math.hypot(x-FOUNTAIN.x,z-FOUNTAIN.z),30);
 assert.equal(CHAMPION_STATUE.height,32.4);assert.ok(CHAMPION_FORMS.length>100&&CHAMPION_COLLIDERS.length>20);
 const calls=[],r={layer:'opaque',setLayer(v){this.layer=v},setMaterial(){},add(...a){calls.push([this.layer,...a])}};
 drawChampionStatue(r);assert.equal(calls.length,CHAMPION_FORMS.filter(p=>p.y<=4.46).length+1);assert.equal(calls.filter(c=>c[1]==='championFigure').length,1);
 assert.deepEqual(calls.find(c=>c[1]==='championFigure').slice(5,8),[2,2,2]);assert.ok(calls.every(c=>c[0]==='solid'));assert.equal(r.layer,'opaque');
 assert.ok(traceChampionStatueCollision({x,y:1,z:z-20},{x,y:1,z}));
 assert.ok(traceChampionStatueCollision({x,y:14,z:z-20},{x,y:14,z}));
 assert.equal(traceChampionStatueCollision({x,y:46,z:z-30},{x,y:46,z}),null);
 assert.ok(surfaceBelowBall({x,y:40,z}).y>30);
 assert.equal(championStatueObscuresPoint([x,1,z-20],{x,y:1,z:z+15}),true);
});
function flight(id){
 const g=Object.create(BaseballGame.prototype);g.state='flight';g.simElapsed=0;g.save={equippedBall:id};g.audio={impact(){}};g.impactFX=new ImpactEffects();
 g.finishShot=()=>{g.state='rest'};
 g.ball={x:0,y:1.52,z:1670,vx:0,vy:-12,vz:18,bounces:0,maxZ:1670};
 return g;
}
test('beach ball rebounds on deep water, drifts and floats at rest',()=>{
 const g=flight('playa');g.simulateStep(1/60);
 assert.ok(g.ball.vy>5&&g.ball.vz>12);assert.equal(g.ball.bounces,1);assert.equal(g.ball.waterState,undefined);
 for(let i=0;i<1200&&g.state==='flight';i++)g.simulateStep(1/120);
 assert.equal(g.state,'rest');assert.equal(g.ball.waterState.mode,'float');assert.ok(g.ball.y>0&&g.ball.y<1.45);assert.equal(g.ball.waterState.submerged,false);
});
test('compact balls decelerate and sink before finishing; solar adds steam without flames',()=>{
 for(const id of ['classic','tenis','sol']){
  const g=flight(id);g.simulateStep(1/60);assert.equal(g.ball.waterState.mode,'sink');assert.ok(g.ball.vz<1);assert.equal(g.ball.y,0);assert.equal(g.state,'flight');
  assert.ok(g.impactFX.particles.filter(p=>p.kind==='splash').length>=26);assert.ok(g.impactFX.rings.length>=2);
  for(let i=0;i<20;i++)g.simulateStep(1/60);
  assert.equal(g.ball.y,0,'half submerged while the splash rises');
  for(let i=20;i<60;i++)g.simulateStep(1/60);
  assert.equal(g.state,'flight');assert.ok(g.ball.y<.3);assert.equal(g.ball.waterState.submerged,false);
  for(let i=0;i<240&&g.state==='flight';i++)g.simulateStep(1/120);
  assert.equal(g.state,'rest');assert.equal(g.ball.waterState.submerged,true);
  assert.equal(g.impactFX.particles.some(p=>p.kind==='steam'),id==='sol');assert.ok(!g.impactFX.particles.some(p=>p.kind==='flame'));
 }
});

test('heavy catalog balls sink continuously without a pause and finish within .4 seconds',()=>{
 const heavy=BALL_CATALOG.filter(item=>ballShapeProfile(item).weight>=1.30);
 assert.equal(heavy.length,10);
 assert.ok(heavy.some(item=>item.id==='tuerca')&&heavy.some(item=>item.id==='bolos'));
 for(const item of heavy)for(const dt of [1/60,1/120]){
  const g=flight(item.id);g.simulateStep(dt);
  const b=g.ball;assert.equal(b.waterState.mode,'sink',item.id);assert.equal(b.waterState.fastSink,true);
  assert.ok(b.waterState.sinkDuration>=.22&&b.waterState.sinkDuration<=.36);
  assert.ok(b.vz<1);assert.equal(b.bounces,0);assert.ok(g.impactFX.particles.some(p=>p.kind==='splash'));
  const entryY=b.y;g.simulateStep(dt);assert.ok(b.y<entryY,'immediate penetration '+item.id);
  let t=dt;
  for(let i=0;i<120&&g.state==='flight';i++){
   const prev=b.y;g.simulateStep(dt);t+=dt;assert.ok(b.y<=prev+1e-8);
  }
  assert.equal(g.state,'rest');assert.equal(b.waterState.submerged,true);assert.ok(t<=.4+1e-8);
 }
});
test('a fast glancing contact skips once with 72 percent horizontal speed loss, then sinks',()=>{
 for(const id of ['classic','tuerca','bolos','sol']){
  const g=flight(id),b=g.ball;b.y=1.46;b.vy=-2.5;b.vz=36;
  g.simulateStep(1/120);
  assert.equal(b.waterSkipped,true,id);assert.equal(b.waterState,undefined);assert.equal(b.bounces,1);
  assert.ok(Math.abs(b.vz-36*.28)<1e-8);assert.ok(b.vy>0&&b.vy<=3.2);
  assert.equal(b.encounters.water,true);assert.ok(g.impactFX.particles.some(p=>p.kind==='splash'));
  for(let i=0;i<240&& !b.waterState;i++)g.simulateStep(1/120);
  assert.equal(b.bounces,1);assert.equal(b.waterState.mode,'sink');
  assert.equal(b.waterState.fastSink,['tuerca','bolos'].includes(id));
 }
});
test('steep, slow and already-skipped contacts cannot trigger a new skip',()=>{
 for(const [vx,vy,vz,used] of [[0,-12,36,false],[0,-.8,8,false],[0,-1.2,36,true]]){
  const g=flight('tuerca');Object.assign(g.ball,{vx,vy,vz,waterSkipped:used});
  g.enterDeepWater(groundAt(g.ball.x,g.ball.z),1/120,Math.hypot(vx,vy,vz));
  assert.equal(g.ball.waterState.mode,'sink');assert.equal(g.ball.waterState.fastSink,true);
  assert.equal(g.ball.bounces,0);
 }
});

test('golf ball sinks immediately on ordinary steep or slow impacts, without a pause',()=>{
 for(const [vy,vz] of [[-12,18],[-.8,8]])for(const dt of [1/60,1/120,1/240]){
  const g=flight('golf'),b=g.ball;Object.assign(b,{y:1.46,vy,vz});
  g.enterDeepWater(groundAt(b.x,b.z),dt,Math.hypot(vy,vz));
  assert.equal(b.waterState.mode,'sink');assert.equal(b.waterState.fastSink,true);
  assert.equal(b.waterState.sinkDuration,.25);assert.equal(b.bounces,0);assert.ok(!b.waterSkipped);
  assert.ok(g.impactFX.particles.some(p=>p.kind==='splash'));
  const entry=b.y;g.advanceWaterBall(dt);assert.ok(b.y<entry);
  for(let i=0;i<Math.ceil(.30/dt)&&g.state==='flight';i++){
   const prev=b.y;g.advanceWaterBall(dt);assert.ok(b.y<=prev);
  }
  assert.equal(g.state,'rest');assert.equal(b.waterState.submerged,true);
  assert.equal(b.vx,0);assert.equal(b.vz,0);
 }
});

test('fast shallow golf impact makes one low skip, then penetrates while advancing',()=>{
 for(const dt of [1/60,1/120,1/240]){
  const g=flight('golf'),b=g.ball;Object.assign(b,{y:1.46,vy:-2.5,vz:36});
  g.simulateStep(dt);
  assert.equal(b.waterSkipped,true);assert.equal(b.bounces,1);
  assert.ok(b.vz>15&&b.vz<36);assert.ok(b.vy>0&&b.vy<=2.2);
  assert.ok(!b.waterState);
  for(let i=0;i<Math.ceil(2/dt)&&!b.waterState;i++)g.simulateStep(dt);
  assert.equal(b.waterState.mode,'sink');assert.equal(b.bounces,1);
  assert.ok(b.vz>1,'retains forward momentum entering the water');
  const z=b.z,y=b.y;
  g.advanceWaterBall(dt);assert.ok(b.z>z&&b.y<y);
  for(let i=0;i<Math.ceil(.5/dt)&&g.state==='flight';i++)g.simulateStep(dt);
  assert.equal(g.state,'rest');assert.equal(b.waterState.submerged,true);
 }
});
test('golf penetrates obliquely without a skip while retaining forward movement',()=>{
 for(const dt of [1/60,1/120,1/240]){
  const g=flight('golf'),b=g.ball;Object.assign(b,{y:1.46,vy:-7,vz:36});
  g.simulateStep(dt);assert.equal(b.waterState.mode,'sink');assert.equal(b.bounces,0);
  assert.ok(b.vz>8&&b.vz<36);
  const z=b.z,y=b.y;g.advanceWaterBall(dt);
  assert.ok(b.z>z&&b.y<y);
  for(let i=0;i<Math.ceil(.5/dt)&&g.state==='flight';i++)g.simulateStep(dt);
  assert.equal(g.state,'rest');assert.equal(b.waterState.submerged,true);
  assert.ok(b.z-z>1);
 }
});

test('beach ball finishes its slow floating tail promptly without sinking',()=>{
 for(const dt of [1/60,1/120,1/240]){
  const g=flight('playa'),b=g.ball;
  Object.assign(b,{y:.9,z:1670,vx:0,vy:0,vz:.65,waterState:{mode:'float',surface:0,age:1,submerged:false}});
  for(let i=0;i<Math.ceil(.4/dt)&&g.state==='flight';i++)g.advanceWaterBall(dt);
  assert.equal(g.state,'rest');assert.equal(b.waterState.submerged,false);
  assert.ok(b.z>1670&&b.z<1670.3);assert.equal(b.vz,0);
 }
});
