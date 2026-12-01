import test from 'node:test';
import assert from 'node:assert/strict';
import {CHAMPION_STATUE,CHAMPION_FORMS,CHAMPION_COLLIDERS,drawChampionStatue} from '../src/champion-statue.js';
import {FOUNTAIN,groundAt,surfaceBelowBall,traceChampionStatueCollision,championStatueObscuresPoint} from '../src/world.js';
import {BaseballGame} from '../src/game.js';
import {ImpactEffects} from '../src/impact-fx.js';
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
