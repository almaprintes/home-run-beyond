import test from 'node:test';
import assert from 'node:assert/strict';
import {BaseballGame,SNOW_TICK} from '../src/game.js';
import {initialSave,settleShot,forwardDistance} from '../src/logic.js';
import {groundAt} from '../src/world.js';
import {initBallSpin,freezeBallSpin} from '../src/ball-spin.js';

test('holding a fresh flight pointer doubles playback, only the matching release or cancellation resets it',()=>{
 const g=Object.create(BaseballGame.prototype);
 Object.assign(g,{state:'pitching',ball:{},save:{equippedBall:'classic'},flightPointer:null,activePointer:8});
 const pointer=(id,button=0,target=null)=>({pointerId:id,button,pointerType:'touch',target,preventDefault(){},currentTarget:{setPointerCapture(){}}});
 assert.equal(g.beginFlightHold(pointer(1)),false);
 g.state='flight';
 assert.equal(g.beginFlightHold(pointer(1,0,{closest:()=>({})})),false);
 assert.equal(g.beginFlightHold(pointer(2)),true);
 assert.equal(g.flightPlaybackRate(),2);assert.equal(g.flightPlaybackDelta(.02),.04);
 assert.equal(g.beginFlightHold(pointer(3)),false);
 assert.equal(g.endFlightHold(pointer(3)),false);assert.equal(g.flightPlaybackRate(),2);
 assert.equal(g.endFlightHold(pointer(2)),true);assert.equal(g.flightPlaybackRate(),1);
 assert.equal(g.flightPlaybackDelta(.02),.02);assert.equal(g.activePointer,8);
 assert.equal(g.beginFlightHold(pointer(4)),true);g.endFlightHold();
 assert.equal(g.flightPlaybackRate(),1);
 g.beginFlightHold(pointer(5));g.state='orbit';assert.equal(g.flightPlaybackRate(),1);
 assert.equal(g.flightPlaybackDelta(.02),.02);
});

test('same fixed tick and moving-traffic timestamps at 1x, 2x and mixed playback',()=>{
 function run(dt,mode){
  const g=Object.create(BaseballGame.prototype),ticks=[];
  Object.assign(g,{state:'flight',clock:42,liveSeconds:0,save:{equippedBall:'classic'},launchCamera:{},ball:{vx:350,vz:55,flightTickClock:42,flightTickElapsed:0,flightDeparture:true},flightPointer:null});
  g.simulateStep=(h,start,end)=>{ticks.push([h,start,end]);g.ball.vx*=.999;if(ticks.length===1200)g.state='rest';};
  let wall=0,frames=0;
  while(g.state==='flight'&&wall<100){
   g.flightPointer=mode==='fast'||(mode==='mixed'&&frames%11<5)?1:null;
   g.advanceFlight(g.flightPlaybackDelta(dt));wall+=dt;frames++;
  }
  assert.equal(g.state,'rest');return {ticks,wall,live:g.liveSeconds};
 }
 const a=run(1/60,'normal'),b=run(1/60,'fast'),c=run(1/30,'mixed'),d=run(1/120,'normal');
 assert.deepEqual(b.ticks,a.ticks);assert.deepEqual(c.ticks,a.ticks);assert.deepEqual(d.ticks,a.ticks);
 assert.equal(b.live,a.live);assert.ok(Math.abs(b.wall/a.wall-.5)<.015);
 assert.ok(c.wall<a.wall);
});

function realShot(id,position,velocity,dt,mode){
 const g=Object.create(BaseballGame.prototype),save=initialSave();
 if(id!=='classic')save.ownedBalls.push(id);save.equippedBall=id;
 save.reducedEffects=false;save.cinematicCamera=false;
 const b={...position,...velocity,bounces:0,maxZ:position.z,encounters:{},flightTickClock:10,flightTickElapsed:0,flightDeparture:false,squirrelRoll:.99};
 initBallSpin(b);
 Object.assign(g,{state:'flight',save,ball:b,clock:10,simElapsed:0,liveSeconds:0,flightPointer:null,brokenWindows:new Set(),gullHits:new Map(),audio:{impact(){}}});
 g.finishShot=()=>{freezeBallSpin(b);g.state='rest';g.reward=settleShot(save,forwardDistance(b),{gulls:b.hitGulls?.size||0,cars:b.hitCars?.size||0,glass:g.brokenWindows.size,tunnels:b.tunnelEntry?[b.tunnelEntry.id]:[],urbanHit:!!b.encounters?.urban})};
 let frames=0,wall=0;
 while(g.state==='flight'&&wall<150){
  g.flightPointer=mode==='fast'||(mode==='mixed'&&frames%9<4)?1:null;
  g.advanceFlight(g.flightPlaybackDelta(dt));g.clock=b.flightTickClock;frames++;wall+=dt;
 }
 assert.equal(g.state,'rest',id+' must finish');
 return {wall,result:{xyz:[b.x,b.y,b.z],maxZ:b.maxZ,bounces:b.bounces,sim:g.simElapsed,live:g.liveSeconds,orientation:b.spin.orientation,visual:b.spin.visualOrientation,ice:b.iceTiles?.size||0,encounters:b.encounters,tunnel:b.tunnelEntry,reward:g.reward,coins:save.coins,best:save.best,glass:[...g.brokenWindows],cars:[...(b.hitCars||[])],gulls:[...(b.hitGulls||[])]}};
}
test('real shots preserve exact coordinates, collisions, rest orientation and rewards at all playback rates',()=>{
 const scenarios=[
  ['classic',{x:0,y:55,z:80},{vx:9,vy:34,vz:145}],
  ['tuerca',{x:0,y:groundAt(0,2680).y+1.50,z:2680},{vx:.2,vy:-.3,vz:3}],
  ['nieve',{x:0,y:1.52,z:1670},{vx:0,vy:-12,vz:18}],
  ['playa',{x:0,y:1.52,z:1670},{vx:0,vy:-12,vz:18}]
 ];
 for(const [id,p,v] of scenarios){
  const normal=realShot(id,p,v,1/60,'normal');
  for(const [dt,mode] of [[1/60,'fast'],[1/30,'mixed'],[1/120,'normal']]){
   const accelerated=realShot(id,p,v,dt,mode);
   assert.deepEqual(accelerated.result,normal.result,id+' '+mode+' '+dt);
   if(mode==='fast')assert.ok(Math.abs(accelerated.wall/normal.wall-.5)<.04,id);
  }
 }
});
