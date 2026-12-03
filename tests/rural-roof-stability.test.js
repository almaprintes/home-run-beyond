import test from 'node:test';
import assert from 'node:assert/strict';
import {farSolidProps,drawTerrain,traceFarSolidCollision} from '../src/world.js';
import {ruralGableRoofMesh} from '../src/engine.js';
test('flat rural roofs replace the top of the wall rather than duplicate its surface',()=>{
 const sites=[];for(let j=60;j<=88;j++)sites.push(...farSolidProps(j).filter(p=>p.kind==='far-building'));
 assert.ok(sites.length>0);
 for(const p of sites){
  const boxes=[];let material;
  const r={setLayer(){},setMaterial(m){material=m},field(){},add(){},ball(){},pole(){},cone(){},box(...a){boxes.push({a,material})}};
  drawTerrain(r,p.z,p.x,60,0,null);
  const local=boxes.filter(q=>q.a[0]===p.x&&q.a[2]===p.z);
  const wall=local.find(q=>q.a[3]===p.w&&Math.abs(q.a[4]-(p.h-.4))<1e-8);
  const roof=local.find(q=>q.a[6]==='#a65f4b');
  assert.ok(wall&&roof);
  assert.equal(roof.material,'roof');
  assert.ok(Math.abs((wall.a[1]+wall.a[4]/2)-(roof.a[1]-roof.a[4]/2))<1e-8);
  assert.ok(Math.abs(roof.a[1]+roof.a[4]/2-(p.y+p.h/2))<1e-8);
  assert.ok(!local.some(q=>q.a[3]===p.w&&q.a[4]===p.h));
  assert.ok(traceFarSolidCollision({x:p.x,y:p.y+p.h/2+8,z:p.z},{x:p.x,y:p.y,z:p.z}));
 }
});
test('gable mesh has two non-overlapping slopes and two end triangles, no duplicated triangles',()=>{
 const mesh=ruralGableRoofMesh();
 assert.equal(mesh.length,6*3*6);
 const triangles=new Set();
 for(let i=0;i<mesh.length;i+=18){
  const vertices=[0,6,12].map(j=>Array.from(mesh.slice(i+j,i+j+3)).join(',')).sort();
  const key=vertices.join('|');assert.ok(!triangles.has(key));triangles.add(key);
  assert.ok(Math.abs(Math.hypot(...mesh.slice(i+3,i+6))-1)<1e-6);
 }
 const roofs=[],r={setLayer(){},setMaterial(){},field(){},box(){},ball(){},pole(){},cone(){},add(...a){if(a[0]==='ruralGableRoof')roofs.push(a)}};
 drawTerrain(r,3000,0,60,0,null);
 assert.ok(roofs.length>0);
 assert.equal(new Set(roofs.map(a=>a[1]+':'+a[3])).size,roofs.length);
});
