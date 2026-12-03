import test from 'node:test';
import assert from 'node:assert/strict';
import {drawStadium,stadiumContainers,stadiumContainerParts,stadiumFenceParts} from '../src/world.js';
function render(cam){
 const calls=[];let layer='opaque';
 const r={setMaterial(){},setLayer(v){layer=v}};
 for(const kind of ['field','box','pole','add','ball','cone'])r[kind]=(...a)=>calls.push({kind,a,layer});
 drawStadium(r,cam);return calls;
}
test('miniature stadium uses deterministic instanced geometry and a bounded detail budget',()=>{
 const near=render([0,20,0]),far=render([0,240,350]);
 assert.deepEqual(near,render([0,20,0]));
 assert.ok(near.length<1050&&far.length<400);
 assert.ok(near.length>far.length);
 assert.ok(near.some(c=>c.kind==='field'&&c.a[5]==='#75ae40'));
 assert.ok(near.some(c=>c.kind==='box'&&c.a[6]==='#dc343c'));
 assert.ok(near.some(c=>c.kind==='box'&&c.a[6]==='#28652d'));
 const seats=near.filter(c=>c.kind==='box'&&['#dc343c','#bd2330'].includes(c.a[6]));
 assert.ok(new Set(seats.map(c=>c.a[1])).size>=4);
 assert.ok(near.every(c=>c.a.every(x=>typeof x!=='number'||Number.isFinite(x))));
});
test('all registered fence and container parts are retained at all stadium detail levels',()=>{
 for(const cam of [[0,20,0],[0,240,350]]){
  const calls=render(cam),solid=calls.filter(c=>c.layer==='solid');
  for(const c of stadiumContainers())for(const p of stadiumContainerParts()){
   assert.ok(solid.some(q=>q.kind==='box'&&[c.x,p.y,c.z,p.w,p.h,p.d,p.color,c.yaw].every((v,i)=>q.a[i]===v)));
  }
  for(const p of stadiumFenceParts()){
   const kind=p.kind==='stadium-fence-post'?'pole':'box';
   const expected=kind==='pole'?[p.x,p.y,p.z,p.w/2,p.h,p.color]:[p.x,p.y,p.z,p.w,p.h,p.d,p.color,p.yaw];
   assert.ok(solid.some(q=>q.kind===kind&&expected.every((v,i)=>q.a[i]===v)));
  }
 }
});
