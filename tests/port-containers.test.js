import test from 'node:test';
import assert from 'node:assert/strict';
import {farSolidProps,portContainerUnits,drawPortContainer,traceFarSolidCollision,surfaceBelowBall,farSolidObscuresPoint,drawTerrain} from '../src/world.js';
import {ROAD_CENTERS} from '../src/traffic.js';
const sites=Array.from({length:20},(_,i)=>farSolidProps(36+i)).flat().filter(p=>p.kind==='far-container');
function capture(p,detail=true){
 const calls=[],r={layer:'opaque',material:'plain',setLayer(v){this.layer=v},setMaterial(v){this.material=v},box(...a){calls.push({a,layer:this.layer,material:this.material})}};
 drawPortContainer(r,p,detail);assert.equal(r.layer,'opaque');return calls;
}
test('port has varied containers, paired and stacked, inside the original footprint',()=>{
 assert.ok(sites.length>3);
 assert.ok(sites.some(p=>p.rows===2));
 assert.ok(sites.some(p=>p.columns===2));
 assert.ok(new Set(sites.map(p=>p.color)).size>=2);
 for(const p of sites){
  assert.ok(ROAD_CENTERS.every(z=>Math.abs(p.z-z)>=14+p.d/2));
  const units=portContainerUnits(p);
  assert.equal(units.length,p.rows*p.columns);
  assert.ok(Math.abs(Math.max(...units.map(u=>u.y+u.h/2))-(p.y+p.h/2))<1e-8);
  assert.ok(Math.abs(Math.min(...units.map(u=>u.x-u.w/2))-(p.x-p.w/2))<1e-8);
  assert.ok(Math.abs(Math.max(...units.map(u=>u.x+u.w/2))-(p.x+p.w/2))<1e-8);
  assert.deepEqual(units,portContainerUnits(p));
 }
});
test('real corrugated walls, door rods and structural details stay opaque and inside collision hull',()=>{
 for(const p of sites){
  const calls=capture(p),low=capture(p,false);
  assert.ok(calls.length>70*portContainerUnits(p).length);
  assert.ok(calls.length<160*portContainerUnits(p).length);
  assert.ok(low.length<calls.length/10);
  assert.ok(calls.every(c=>c.layer==='solid'&&c.material==='metal'));
  assert.ok(calls.filter(c=>c.a[3]===.17&&c.a[5]===.28).length>=30);
  assert.ok(calls.filter(c=>c.a[3]===.13&&c.a[5]===.064).length>=4);
  for(const {a:[x,y,z,w,h,d]} of calls){
   assert.ok(Math.abs(x-p.x)+w/2<=p.w/2+1e-7);
   assert.ok(Math.abs(y-p.y)+h/2<=p.h/2+1e-7);
   assert.ok(Math.abs(z-p.z)+d/2<=p.d/2+1e-7);
  }
 }
});
test('stack roof and body remain solid, and the world actually draws the detailed containers',()=>{
 for(const p of sites){
  const from={x:p.x,y:p.y+p.h/2+12,z:p.z},to={x:p.x,y:p.y,z:p.z};
  const hit=traceFarSolidCollision(from,to);
  assert.ok(hit);assert.equal(hit.normal.y,1);
  assert.ok(surfaceBelowBall(from).y>=p.y+p.h/2-1e-6);
  assert.ok(farSolidObscuresPoint(from,to));
  const calls=[],r={setLayer(){},setMaterial(){},field(){},add(){},ball(){},pole(){},cone(){},box(...a){calls.push(a)}};
  drawTerrain(r,p.z,p.x,55,0,null);
  assert.ok(calls.some(a=>a[3]===.13&&a[5]===.064&&Math.abs(a[0]-p.x)<p.w/2&&Math.abs(a[2]-p.z)<p.d/2));
 }
});
