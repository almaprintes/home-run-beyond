import test from 'node:test';
import assert from 'node:assert/strict';
import {planBallRest,advanceBallRest,restTravel,restEnergy,REST_CENTRES,buildRestTiming,REST_MAX_RATE} from '../src/ball-settle.js';
import {equipmentSupport} from '../src/sprites.js';
import {spinQuaternion,initBallSpin,rotateQuaternion} from '../src/ball-spin.js';
import {BaseballGame} from '../src/game.js';
import {BALL_SHAPE_PROFILES} from '../src/ball-shapes.js';
const q=[.48,.24,.16,Math.sqrt(1-.48**2-.24**2-.16**2)];
const turn=(q,axis,a)=>{const s={orientation:q};spinQuaternion(s,axis,a);return s.orientation;};
const energy=(k,q)=>restEnergy(k,q,equipmentSupport);
test('each irregular model settles downhill in energy and cannot improve significantly by tipping',()=>{
 for(const [k,p] of Object.entries(BALL_SHAPE_PROFILES))if(p.renderMode==='volume'){
  assert.ok(REST_CENTRES[k]);
  for(const initial of [q,[0,0,0,1],turn([0,0,0,1],[1,0,0],Math.PI/2)]){
   const plan=planBallRest(k,initial,equipmentSupport),last=plan.path.at(-1).q;
   assert.ok(energy(k,last)<=energy(k,initial)+1e-7,k);
   for(let i=1;i<plan.path.length;i++)assert.ok(energy(k,plan.path[i].q)<=energy(k,plan.path[i-1].q)+1e-7,k);
   for(let i=0;i<32;i++){const a=i*Math.PI/16;assert.ok(energy(k,turn(last,[Math.cos(a),0,Math.sin(a)],.015))>=energy(k,last)-.001,k);}
  }
 }
});
test('cube lands on a face and puck and donut lie flat, not on their rims',()=>{
 for(const k of ['dice','puck','donut']){
  const plan=planBallRest(k,q,equipmentSupport),last=plan.path.at(-1).q;
  const up=rotateQuaternion([-last[0],-last[1],-last[2],last[3]],[0,1,0]);
  assert.ok((k==='dice'?Math.max(...up.map(Math.abs)):Math.abs(up[1]))>.999,k);
 }
});
test('gravity pose animates smoothly then stops; the actual game waits for it',()=>{
 for(const dt of [1/60,1/120,1/240]){
  const game=Object.create(BaseballGame.prototype),ball={x:0,y:1.45,z:80,vx:0,vy:0,vz:0,bounces:0};
  initBallSpin(ball);ball.spin.visualOrientation=q.slice();
  Object.assign(game,{state:'flight',ball,save:{equippedBall:'calavera'},simElapsed:0});
  game.finishShot=()=>{game.state='rest';};
  game.simulateStep(dt);assert.equal(game.state,'flight');assert.ok(ball.shapeRest);
  const target=ball.shapeRest.path.at(-1).q.slice();
  const duration=ball.shapeRest.duration;
  for(let i=0;i<Math.ceil((duration+.1)/dt)&&game.state==='flight';i++)game.simulateStep(dt);
  assert.equal(game.state,'rest');assert.deepEqual(ball.spin.visualOrientation,target);
  assert.deepEqual(ball.spin.orientation,target);assert.equal(ball.z,80);assert.equal(ball.vy,0);
 }
});

test('gravity settling changes speed with centre-of-mass drop, with gentle endpoints',()=>{
 for(const kind of Object.keys(REST_CENTRES).filter(k=>k!=='nut')){
  for(const reference of [0,.22,.29,.8]){
   const p=planBallRest(kind,q,equipmentSupport,[0,1,0],reference);
   assert.ok(p.maxRate<=REST_MAX_RATE+1e-10);
   assert.equal(restTravel(p,0),0);assert.ok(Math.abs(restTravel(p,p.duration)-p.total)<1e-10);
   assert.equal(p.timeline[0].speed,0);assert.equal(p.timeline.at(-1).speed,0);
   assert.ok(p.duration<12,kind);
   for(const dt of [1/30,1/60,1/120]){
    let prior=0;
    for(let time=dt;time<p.duration+dt;time+=dt){
     const next=restTravel(p,time);
     assert.ok(next>=prior-1e-9);assert.ok(next-prior<=REST_MAX_RATE*dt+1e-9);
     prior=next;
    }
    assert.ok(restTravel(p,dt)/dt<.10);
    assert.ok((p.total-restTravel(p,p.duration-dt))/dt<.10);
   }
  }
 }
 const skull=planBallRest('skull',q,equipmentSupport);
 assert.ok(skull.duration<3.6&&skull.duration>.5);
});
test('a steep fall of the centre of mass accelerates faster than a shallow one',()=>{
 const make=grade=>Array.from({length:101},(_,i)=>({angle:i/100,energy:1-grade*i/100}));
 const gentle=buildRestTiming(make(.025)),steep=buildRestTiming(make(.40));
 assert.ok(steep.maxRate>gentle.maxRate*1.5);
 assert.ok(steep.duration<gentle.duration);
 const changing=buildRestTiming(Array.from({length:101},(_,i)=>({angle:i/100,energy:1-.025*Math.min(i/100,.35)-.40*Math.max(0,i/100-.35)})));
 assert.ok(changing.timeline[65].speed>changing.timeline[25].speed*1.5);
 assert.equal(changing.timeline.at(-1).speed,0);
});
