import test from 'node:test';
import assert from 'node:assert/strict';
import {BaseballGame,snowPresentationDelta,ICE_SLOW_SECONDS,ICE_SLOW_RATE} from '../src/game.js';
import {ImpactEffects} from '../src/impact-fx.js';
import {groundAt,freezeWaterAt,drawFrozenWater,FOUNTAIN,riverBanks,RIVER_START,RIVER_END,RIVER_HALF_WIDTH} from '../src/world.js';
import {ruralBranchBounds} from '../src/rural-roads.js';
import {WORLD_CENTER_X} from '../src/biomes.js';
function flight(slow=true,id='nieve'){
 const g=Object.create(BaseballGame.prototype);
 Object.assign(g,{state:'flight',clock:0,simElapsed:0,save:{equippedBall:id,reducedEffects:!slow},ball:{x:0,y:1.52,z:1670,vx:0,vy:-12,vz:18,bounces:0,maxZ:1670},impactFX:new ImpactEffects(),audio:{impact(){}},finishShot(){this.state='rest'}});
 return g;
}
test('snowball freezes at first contact and uses exactly the asphalt bounce, not water damping',()=>{
 const g=flight();g.simulateStep(1/60);
 assert.equal(g.ball.vy,(12+9.81/60)*.78);
 assert.equal(g.ball.vz,18*.92);
 assert.equal(g.ball.bounces,1);
 assert.equal(g.ball.waterState,undefined);
 assert.equal(g.ball.iceSlowRemaining,ICE_SLOW_SECONDS);
 assert.equal(g.ball.encounters.water,true);
 assert.notEqual(g.ball.encounters.road,true);
 assert.ok(g.ball.iceTiles.size>0);
 assert.ok(g.impactFX.particles.some(p=>p.material==='ice'));
 assert.ok(!g.impactFX.particles.some(p=>p.kind==='splash'));
});
test('two seconds of slow motion leave the exact same fixed physics result at multiple frame rates',()=>{
 function run(slow,dt){
  const g=flight(slow);let wall=0,slowTime=0;
  while(g.state==='flight'&&wall<90){
   const t=snowPresentationDelta(g.ball,dt,slow);
   slowTime+=(dt-t)/(1-ICE_SLOW_RATE);
   g.clock+=t;g.advanceSnowFlight(t);wall+=dt;
  }
  assert.equal(g.state,'rest');
  if(slow)assert.ok(Math.abs(slowTime-2)<1e-8);
  return [g.ball.x,g.ball.y,g.ball.z,g.ball.maxZ,g.ball.bounces,g.simElapsed,g.ball.iceTiles.size];
 }
 const normal=run(false,1/60);
 for(const dt of [1/30,1/60,1/120])assert.deepEqual(run(true,dt),normal);
});
test('ice geometry is restricted to water, persists for the shot, and does not mutate groundAt',()=>{
 const left=WORLD_CENTER_X-RIVER_HALF_WIDTH+1,right=WORLD_CENTER_X+RIVER_HALF_WIDTH-1;
 const [a,b,c,d]=ruralBranchBounds(2500);
 assert.equal(freezeWaterAt({x:right,z:1680}),false,'dry lateral corridor');
 assert.equal(freezeWaterAt({x:(b+c)/2,z:2500}),false,'dry land between branches');
 for(const p of [{x:left,z:riverBanks(left)[0]+1},{x:0,z:riverBanks(0)[1]-1},{x:(a+b)/2,z:2500},{x:(c+d)/2,z:2500},{x:FOUNTAIN.x+5,z:FOUNTAIN.z+5}]){
  const b={...p};const original=groundAt(p.x,p.z);
  assert.equal(freezeWaterAt(b),true);assert.ok(b.iceTiles.size>0);
  assert.equal(freezeWaterAt(b),false);
  assert.deepEqual(groundAt(p.x,p.z),original);
  const fields=[];drawFrozenWater({setLayer(){},setMaterial(){},field(...a){fields.push(a)},box(){}},b,[p.x,15,p.z]);
  assert.equal(fields.length,b.iceTiles.size);
  assert.ok(fields.every(a=>groundAt(a[0],a[2]).type===original.type));
  if(p.z===2500)for(const tile of b.iceTiles.values())for(const dx of [-tile.w/2,tile.w/2])for(const dz of [-tile.d/2,tile.d/2])assert.equal(groundAt(tile.x+dx,tile.z+dz).type,'water');
 }
});
test('snow particles draw six branched crystal arms and solar steam has a larger plume',()=>{
 const fx=new ImpactEffects();fx.addSnowParticle({x:0,y:5,z:40,size:3});
 let lines=0,strokes=0;
 const ctx={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){lines++},stroke(){strokes++},fill(){},arc(){}};
 fx.draw(ctx,[0,8,-20],[0,5,40],390,844,58);
 assert.equal(strokes,1);assert.equal(lines,18);
 fx.clear();fx.spawnSteam({x:0,y:0,z:40,strength:20});
 assert.ok(fx.particles.length>=20&&fx.particles.length<=90);
 assert.ok(fx.particles.every(p=>p.kind==='steam'&&p.life>=1.65&&p.size>=2.5));
});
