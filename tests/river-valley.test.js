import test from 'node:test';
import assert from 'node:assert/strict';
import {riverValleyMeshes,riverValleyHeight,riverBanks,riverChannels,RIVER_MOUTH_LEFT,RIVER_MOUTH_RIGHT,RIVER_TIP_X,riverAt,riverValleyGradient,riverValleyObscuresPoint,RIVER_WATER_Y,RIVER_HALF_WIDTH,VALLEY_START,VALLEY_END} from '../src/river-valley.js';
import {ruralBranchBounds,ruralBranchAt,ruralRoadMeshes,BRANCH_FORK,BRANCH_END_A,BRANCH_END_B} from '../src/rural-roads.js';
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
 for(const x of [-250,-200,-100,-60]){
  const [a,b]=riverBanks(x),mid=(a+b)/2;
  assert.equal(groundAt(x,mid).y,RIVER_WATER_Y);
  const z=b+(VALLEY_END-b)*.5;
  assert.ok(groundAt(x,z).y>5);
  assert.ok(Math.abs(groundAt(x,z).y-riverValleyHeight(x,z))<1e-9);
  assert.equal(riverValleyHeight(x,VALLEY_START),0);assert.equal(riverValleyHeight(x,VALLEY_END),0);
  const slope=riverValleyGradient(x,b+(VALLEY_END-b)*.25);
  assert.ok(slope.z>0);
 }
 assert.ok(riverValleyObscuresPoint([-200,2,1849],{x:-200,y:1,z:1730}));
 assert.equal(riverValleyObscuresPoint([-200,60,1849],{x:-200,y:50,z:1730}),false);
});

test('river turns into a longitudinal fork with dry passage on its right',()=>{
 assert.equal(RIVER_HALF_WIDTH,WORLD_HALF_WIDTH);
 const left=WORLD_CENTER_X-WORLD_HALF_WIDTH,right=WORLD_CENTER_X+WORLD_HALF_WIDTH;
 const water=riverValleyMeshes().riverWater;
 let min=Infinity,max=-Infinity;
 for(let i=0;i<water.length;i+=6){min=Math.min(min,water[i]);max=Math.max(max,water[i]);}
 assert.ok(Math.abs(min-left)<.001);assert.ok(Math.abs(max-RIVER_TIP_X)<.001);assert.ok(max<right-150);
 for(let z=1605;z<1850;z+=5)assert.equal(groundAt(right-20,z).type==='water',false);
 const x=(RIVER_MOUTH_LEFT+RIVER_MOUTH_RIGHT)/2;
 assert.ok(riverAt(1849.99,x)&&ruralBranchAt(x,1850));
 assert.equal(groundAt(x,1865).type,'road');
 assert.equal(riverValleyObscuresPoint([x,2,1849],{x,y:1,z:1730}),false,'the longitudinal opening has no crest across the mouth');
 assert.equal(groundAt(x,1880).type,'water');
 for(const z of [2000,2100,2300,2500,2700,2900,3000]){
  const p=ruralBranchBounds(z);
  for(const [a,b] of [[p[0],p[1]],[p[2],p[3]]])if(b-a>.01)assert.equal(groundAt((a+b)/2,z).type,'water');
  if(p[2]>p[1]+1)assert.notEqual(groundAt((p[1]+p[2])/2,z).type,'water');
 }
 assert.ok(ruralBranchBounds(2500)[2]>ruralBranchBounds(2500)[1]+15);
 assert.ok(ruralBranchBounds(2850)[0]===ruralBranchBounds(2850)[1]);
 assert.ok(ruralBranchBounds(3000)[3]>ruralBranchBounds(3000)[2]);
 assert.equal(ruralBranchAt(x,BRANCH_END_B+1),false);
 const mesh=ruralRoadMeshes().ruralRiver;
 for(let i=0;i<mesh.length;i+=18){const [a,b,c]=[0,6,12].map(j=>[mesh[i+j],mesh[i+j+2]]);const x=(a[0]+b[0]+c[0])/3,z=(a[1]+b[1]+c[1])/3;if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))>1e-6)assert.equal(groundAt(x,z).type,'water');}
});
