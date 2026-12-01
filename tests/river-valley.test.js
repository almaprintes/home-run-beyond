import test from 'node:test';
import assert from 'node:assert/strict';
import {riverValleyMeshes,riverValleyHeight,riverBanks,riverAt,riverValleyGradient,riverValleyObscuresPoint,RIVER_WATER_Y,RIVER_HALF_WIDTH,VALLEY_START,VALLEY_END} from '../src/river-valley.js';
import {groundAt,drawTerrain} from '../src/world.js';
import {WORLD_CENTER_X,WORLD_HALF_WIDTH} from '../src/biomes.js';

test('the river surface is level, but the surrounding valley has continuous rolling elevations',()=>{
 const meshes=riverValleyMeshes();
 assert.ok(meshes.riverValley.length>1000&&meshes.riverShore.length>1000&&meshes.riverWater.length>1000);
 let peak=0;
 for(let i=0;i<meshes.riverValley.length;i+=6){
  const [x,y,z]=meshes.riverValley.slice(i,i+3);peak=Math.max(peak,y);
  assert.ok(Math.abs(y-riverValleyHeight(x,z))<.002);
  assert.ok(Math.abs(x-WORLD_CENTER_X)<=300.001);
 }
 assert.ok(peak>20);
 for(let i=0;i<meshes.riverWater.length;i+=6){
  const [x,y,z]=meshes.riverWater.slice(i,i+3);
  assert.equal(y,RIVER_WATER_Y);
  const [a,b]=riverBanks(x);
  assert.ok(z>=a-.002&&z<=b+.002&&Math.abs(x-WORLD_CENTER_X)<=RIVER_HALF_WIDTH+.002);
 }
 for(const x of [-200,-100,0,100,200]){
  const [a,b]=riverBanks(x),mid=(a+b)/2;
  assert.equal(groundAt(x,mid).y,RIVER_WATER_Y);
  const z=b+(VALLEY_END-b)*.5;
  assert.ok(groundAt(x,z).y>5);
  assert.ok(Math.abs(groundAt(x,z).y-riverValleyHeight(x,z))<1e-9);
  assert.equal(riverValleyHeight(x,VALLEY_START),0);assert.equal(riverValleyHeight(x,VALLEY_END),0);
  const slope=riverValleyGradient(x,b+(VALLEY_END-b)*.25);
  assert.ok(slope.z>0);
 }
 assert.ok(riverValleyObscuresPoint([0,2,1849],{x:0,y:1,z:1730}));
 assert.equal(riverValleyObscuresPoint([0,60,1849],{x:0,y:50,z:1730}),false);
});

test('river reaches both lateral walls, with no dry bypass and no gap in the water mesh',()=>{
 assert.equal(RIVER_HALF_WIDTH,WORLD_HALF_WIDTH);
 const left=WORLD_CENTER_X-WORLD_HALF_WIDTH,right=WORLD_CENTER_X+WORLD_HALF_WIDTH;
 const water=riverValleyMeshes().riverWater;
 let min=Infinity,max=-Infinity;
 for(let i=0;i<water.length;i+=6){min=Math.min(min,water[i]);max=Math.max(max,water[i]);}
 assert.ok(Math.abs(min-left)<.001);assert.ok(Math.abs(max-right)<.001);
 for(const side of [-1,1])for(const offset of [0,.01,1.45,5,10,19.99,20,25]){
  const x=WORLD_CENTER_X+side*(WORLD_HALF_WIDTH-offset),[a,b]=riverBanks(x);
  for(const z of [a+.01,(a+b)/2,b-.01]){
   assert.ok(riverAt(z,x));assert.equal(groundAt(x,z).type,'water');
   assert.equal(riverValleyHeight(x,z),RIVER_WATER_Y);
  }
  assert.equal(riverAt(a-1,x),false);assert.equal(riverAt(b+1,x),false);
 }
 for(const x of [left-1,right+1])assert.equal(riverAt(1710,x),false);
});
