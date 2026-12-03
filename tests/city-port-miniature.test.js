import test from 'node:test';
import assert from 'node:assert/strict';
import {buildingAt,miniatureUrbanStyle,miniatureUrbanGround,drawTerrain,farSolidProps,portContainerUnits} from '../src/world.js';
test('city and port miniature styles are deterministic and scoped to their biomes',()=>{
 let city=0,port=0;const palette=new Set();
 for(let j=0;j<=24;j++)for(let i=-4;i<=4;i++){
  const b=buildingAt(i,j);if(!b)continue;const style=miniatureUrbanStyle(b);
  if(b.z<500||b.z>=2000){assert.equal(style,null);continue;}
  assert.deepEqual(style,miniatureUrbanStyle(b));palette.add(style.wall);
  if(b.z<1500)city++;else{port++;assert.equal(style.port,true);}
 }
 assert.ok(city>30&&palette.size>=5);
 assert.equal(miniatureUrbanGround('#659c63','grass',499),'#659c63');
 assert.equal(miniatureUrbanGround('#659c63','grass',2000),'#659c63');
 assert.notEqual(miniatureUrbanGround('#659c63','grass',900),'#659c63');
});
test('port retains shared container dimensions and three original river meshes',()=>{
 const colors=new Set();for(let j=36;j<=50;j++)for(const p of farSolidProps(j))if(p.kind==='far-container'){
  for(const u of portContainerUnits(p)){colors.add(u.color);assert.equal(u.w*(p.columns||1),p.w);assert.equal(u.h*(p.rows||1),p.h);assert.equal(u.d,p.d);}
 }
 assert.ok(colors.size>=3);
 const calls=[];const r={setMaterial(){},setLayer(){},add(...a){calls.push(a)},box(){},field(){},pole(){},ball(){},cone(){}};
 drawTerrain(r,1680,0,60,0,null);
 for(const [name,material] of [['riverWater','water'],['riverValley','grass'],['riverShore','dirt']])
  assert.equal(calls.filter(a=>a[0]===name&&a[11]===material).length,1);
});
