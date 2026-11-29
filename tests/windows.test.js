import test from 'node:test';
import assert from 'node:assert/strict';
import {buildingAt,buildingFacade,traceBuildingCollision,windowAppearance,drawWorld,GLASS_INTERIOR_DISTANCE,drawBrokenWindow} from '../src/world.js';
import {BaseballGame} from '../src/game.js';
import {synthImpulse} from '../src/audio.js';
import {materialEffect} from '../src/impact-fx.js';
const b=buildingAt(0,1);
const pane=buildingFacade(b).windows.find(w=>w.axis==='z'&&w.side===-1);
const center=w=>({x:(w.min[0]+w.max[0])/2,y:(w.min[1]+w.max[1])/2,z:(w.min[2]+w.max[2])/2});
test('ventanas de cuatro fachadas con identificadores únicos y huecos reales',()=>{
 const f=buildingFacade(b);
 assert.equal(new Set(f.windows.map(w=>w.axis+':'+w.side)).size,4);
 assert.equal(new Set(f.windows.map(w=>w.id)).size,f.windows.length);
 for(const w of f.windows){const p=center(w),axis=w.axis;
  const from={...p,[axis]:p[axis]+w.side*6},to={...p,[axis]:p[axis]-w.side*2};
  const h=traceBuildingCollision(from,to,1.45);assert.equal(h?.windowId,w.id,w.id);
  assert.equal(h.kind,'glass');
  assert.equal(traceBuildingCollision(from,to,1.45,new Set([w.id])),null,w.id);
 }
});
test('pilar central sigue siendo muro',()=>{
 const y=center(pane).y,z=b.z-b.d/2;
 const h=traceBuildingCollision({x:b.x,y,z:z-6},{x:b.x,y,z:z+2},1.45);
 assert.equal(h?.kind,'wall');
});
test('bola rompe ventana, conserva dirección y puede salir por la opuesta',()=>{
 const p=center(pane),g=Object.create(BaseballGame.prototype),sounds=[];
 g.state='flight';g.simElapsed=0;g.save={reducedEffects:true};g.audio={impact:m=>sounds.push(m)};g.finishShot=()=>{};
 g.ball={x:p.x,y:p.y,z:p.z-4,vx:0,vy:0,vz:120,bounces:0,maxZ:0};
 for(let i=0;i<50&&g.ball.z<b.z+b.d/2+2;i++)g.simulateStep(.016);
 assert.ok(g.brokenWindows.has(pane.id));assert.ok(g.brokenWindows.size>=2);
 assert.ok(g.ball.z>b.z+b.d/2);assert.ok(g.ball.vz>0&&g.ball.vz<120);
 assert.ok(sounds.filter(s=>s==='glass').length>=2);
});
test('cristal tiene partículas de fragmentos y un timbre propio',()=>{
 assert.equal(materialEffect('glass').kind,'shard');
 const x=synthImpulse('glass',22050),y=synthImpulse('concrete',22050);
 assert.ok(x.every(Number.isFinite));assert.ok(Math.max(...x.map(Math.abs))>.7);
 assert.notDeepEqual(x,y);
});

test('glass has deterministic cold, neutral and warm tones without changing collision boxes',()=>{
 const counts={cool:0,neutral:0,warm:0};let n=0;
 for(let j=0;j<=24;j++)for(let i=-4;i<=4;i++){
  const b=buildingAt(i,j);if(!b)continue;
  for(const w of buildingFacade(b).windows){
   assert.deepEqual(windowAppearance(w.id),{category:w.category,color:w.color});
   counts[w.category]++;n++;
  }
 }
 assert.ok(Math.abs(counts.cool/n-.7)<.04);assert.ok(Math.abs(counts.neutral/n-.2)<.04);assert.ok(Math.abs(counts.warm/n-.1)<.04);
});
test('broken panes remove the whole reflective glass instance',()=>{
 const p=center(pane);
 function capture(brokenWindows){
  let material;const panes=[];
  const r={begin(){},setLayer(){},setMaterial(m){material=m},box(...a){if(material==='glass')panes.push(a)},field(){},ball(){},pole(){},cone(){},add(){}};
  drawWorld(r,[b.x,20,b.z-25],{state:'flight',ball:{...p,vx:0,vy:0,vz:0},brokenWindows,clock:0});
  return panes.filter(a=>Math.abs(a[0]-p.x)<1e-6&&Math.abs(a[1]-p.y)<1e-6&&Math.abs(a[2]-p.z)<1e-6);
 }
 assert.equal(capture(new Set()).length,1);assert.equal(capture(new Set([pane.id])).length,0);
});

test('near-camera windows reveal the hollow shell even before the ball approaches',()=>{
 let material,layer='opaque';const calls=[];
 const r={begin(){},setLayer(l){layer=l},setMaterial(m){material=m},box(...a){calls.push({material,layer,a})},field(){},ball(){},pole(){},cone(){},add(){}};
 drawWorld(r,[b.x,20,b.z-30],{state:'ready',clock:0});
 const p=center(pane);
 assert.equal(GLASS_INTERIOR_DISTANCE,190);
 assert.ok(calls.some(c=>c.layer==='glass'&&c.material==='glass'&&Math.abs(c.a[0]-p.x)<1e-6&&Math.abs(c.a[1]-p.y)<1e-6&&Math.abs(c.a[2]-p.z)<1e-6));
 assert.ok(!calls.some(c=>Math.abs(c.a[0]-b.x)<1e-6&&Math.abs(c.a[2]-b.z)<1e-6&&c.a[3]===b.w&&c.a[4]===b.h&&c.a[5]===b.d),'solid core would block transmission');
});

test('broken pane retains deterministic jagged glass and frame',()=>{
 for(const w of buildingFacade(b).windows){
  const boxes=[],shards=[],layers=[];let material;
  const r={box(...a){boxes.push(a)},add(...a){shards.push(a)},setMaterial(m){material=m},setLayer(l){layers.push(l)}};
  drawBrokenWindow(r,w);assert.equal(boxes.length,4);assert.equal(shards.length,9);
  assert.ok(shards.every(s=>s[0]==='windowShard'&&s.slice(1,7).every(Number.isFinite)));
  assert.ok(layers.includes('glass')&&material==='glass');
  const again=[];drawBrokenWindow({...r,add(...a){again.push(a)}},w);assert.deepEqual(again,shards);
  const p=center(w),axis=w.axis;assert.equal(traceBuildingCollision({...p,[axis]:p[axis]+w.side*6},{...p,[axis]:p[axis]-w.side*2},1.45,new Set([w.id])),null);
 }
});
