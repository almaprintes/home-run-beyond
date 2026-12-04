import test from 'node:test';
import assert from 'node:assert/strict';
import {sheepFlockAt,sheepPastureClear,drawSheepFlocks} from '../src/world.js';
test('both valley flocks move, graze independently and remain in safe pasture',()=>{
 for(let group=0;group<2;group++){
  const start=sheepFlockAt(group,0);assert.ok(start.length>=3&&start.length<=6);
  const states=new Set();let mixed=false,moved=false;
  for(let t=0;t<=144;t+=.25){
   const flock=sheepFlockAt(group,t);assert.equal(flock.length,start.length);
   for(const [i,p] of flock.entries()){
    states.add(p.state);assert.ok(sheepPastureClear(p.x,p.z));assert.ok(Number.isFinite(p.y));
    if(Math.hypot(p.x-start[i].x,p.z-start[i].z)>2)moved=true;
    for(const q of flock.slice(i+1))assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>2,'sheep overlap');
   }
   if(new Set(flock.map(p=>p.state)).size>1)mixed=true;
  }
  assert.ok(moved&&mixed&&states.has('graze')&&states.has('walk'));
 }
});
test('flock routes are deterministic and continuous across camera and loop changes',()=>{
 for(let group=0;group<2;group++){
  assert.deepEqual(sheepFlockAt(group,13),sheepFlockAt(group,13));
  for(let t=0;t<72;t+=.2){
   const a=sheepFlockAt(group,t),b=sheepFlockAt(group,t+.05);
   for(const [i,p] of a.entries())assert.ok(Math.hypot(p.x-b[i].x,p.z-b[i].z)<.18);
  }
 }
});
test('sheep render with extra detail nearby and no work outside visibility',()=>{
 let calls=0;const r={setMaterial(){},add(){calls++},box(){calls++}};
 const p=sheepFlockAt(0,0)[0];assert.ok(p);
 drawSheepFlocks(r,p.x,p.z,10,5,220);const close=calls;assert.ok(close>0);
 calls=0;drawSheepFlocks(r,p.x,p.z,160,5,220);assert.ok(calls>0&&calls<close);
 calls=0;drawSheepFlocks(r,0,0,10,5,220);assert.equal(calls,0);
});
