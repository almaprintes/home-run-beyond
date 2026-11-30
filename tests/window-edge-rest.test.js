import test from 'node:test';
import assert from 'node:assert/strict';
import {BaseballGame} from '../src/game.js';
import {buildingAt,buildingFacade,buildingCollisionParts,traceBuildingCollision,groundAt} from '../src/world.js';
const r=1.45,b=buildingAt(0,1),pane=buildingFacade(b).windows.find(w=>w.axis==='z'&&w.side===-1&&w.id.split(':').at(-2)==='0');
const x=(pane.min[0]+pane.max[0])/2,zFace=b.z-b.d/2,top=pane.min[1],broken=new Set([pane.id]);
test('broken glass is not a collider and a rounded window sill has no invisible square corner',()=>{
 assert.ok(!buildingCollisionParts(b,broken).some(p=>p.id===pane.id||p.kind==='windowShard'||p.kind==='glassShard'));
 const p={x,y:top+r-.03,z:zFace-r+.03};
 const hit=traceBuildingCollision(p,{...p,y:p.y-.02},r,broken);
 assert.equal(hit,null);
});
test('slow ball on the outside edge of a broken window slides off instead of bouncing forever',()=>{
 for(const dt of [1/60,1/120,1/240]){
  const z=zFace-1.10,y=top+Math.sqrt(r*r-1.1**2)+.015;
  const g=Object.create(BaseballGame.prototype);
  Object.assign(g,{state:'flight',ball:{x,y,z,vx:0,vy:-.08,vz:0,bounces:0,maxZ:z},brokenWindows:new Set(broken),simElapsed:0,save:{equippedBall:'nieve',reducedEffects:true},audio:{impact(){}}});
  g.finishShot=()=>{g.state='rest'};
  for(let i=0;i<Math.ceil(12/dt)&&g.state==='flight';i++)g.simulateStep(dt);
  assert.equal(g.state,'rest','endless edge contact at '+dt);
  assert.ok(g.ball.z<z-.03||g.ball.y<y-.03);
  assert.ok(g.ball.bounces<12);
 }
});
