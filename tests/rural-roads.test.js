import test from 'node:test';
import assert from 'node:assert/strict';
import {RURAL_START,RURAL_END,RURAL_BANDS,RURAL_GRAVEL_START,RURAL_DIRT_START,ruralLaneBounds,ruralLaneAt,ruralHeight,ruralRoadMeshes} from '../src/rural-roads.js';
import {drawTerrain,groundAt} from '../src/world.js';
import {ROAD_CENTERS} from '../src/traffic.js';
test('each road has a continuous boundary and the asphalt uses the same geometry as physics',()=>{
 for(let z=RURAL_START+.1;z<RURAL_END;z+=.73)for(let i=0;i<2;i++){
  const [a,b]=ruralLaneBounds(z,i),[c,d]=ruralLaneBounds(z+.01,i);
  assert.ok(Math.abs(a-c)<.01&&Math.abs(b-d)<.01);
  assert.ok(ruralLaneAt(a+.001,z)&&ruralLaneAt(b-.001,z));
  assert.ok(!ruralLaneAt(a-.001,z)&&!ruralLaneAt(b+.001,z));
  assert.equal(ruralHeight(a+.001,z),0);
 }
 const mesh=ruralRoadMeshes(),road=mesh.ruralAsphalt;
 assert.ok(road.length>10000&&road.length<100000);
 for(let i=0;i<road.length;i+=6){
  const x=road[i],z=road[i+2];
  const edges=[...ruralLaneBounds(z,0),...ruralLaneBounds(z,1)];
  assert.ok(edges.some(v=>Math.abs(v-x)<.0001));
  assert.ok(Math.abs(road[i+1]-.08)<1e-6);
  assert.ok(road[i+4]>.99);
  assert.ok(!ROAD_CENTERS.some(c=>Math.abs(z-c)<14-.001));
 }
 for(const band of RURAL_BANDS){assert.ok(mesh[band.name].length>0);assert.ok(band.z1-band.z0<=50);}
 assert.ok(Object.entries(mesh).filter(([k])=>k!=='ruralAsphalt'&&k!=='ruralRiver').reduce((n,[,v])=>n+v.length/6,0)<150000,'mobile vertex budget');
});
test('world draws continuous rural surfaces, not rectangular asphalt sections',()=>{
 const adds=[],boxes=[],fields=[],r={setLayer(){},setMaterial(){},add(...a){adds.push(a)},box(...a){boxes.push(a)},field(...a){fields.push(a)},ball(){},pole(){},cone(){}};
 drawTerrain(r,2500,0,40);
 assert.equal(adds.filter(a=>a[0]==='ruralAsphalt').length,1);
 assert.ok(adds.filter(a=>/^ruralGround/.test(a[0])).length>10);
 assert.ok(!boxes.some(a=>a[6]==='#364f5c'&&a[3]<50&&a[4]===.09&&a[5]<=20));
 for(const [x,y,z,w,d] of fields)if(w===600&&d<100)assert.ok(z+d/2<=RURAL_START+.001||z-d/2>=RURAL_END-.001);
 for(const z of [1900,2050,2300,2600,3100])for(let i=0;i<2;i++){
  const [a,b]=ruralLaneBounds(z,i);assert.equal(groundAt((a+b)/2,z).type,'road');
 }
});

test('rural road endings taper continuously into dirt, with shared mesh and physics',()=>{
 const meshes=ruralRoadMeshes();
 for(let lane=0;lane<2;lane++){
  let last=Infinity;
  for(let z=3110;z<RURAL_END;z+=2){
   const [a,b]=ruralLaneBounds(z,lane),x=(a+b)/2;
   assert.ok(b>a);
   if(z>=3150)assert.ok(b-a<=last+.2);
   last=b-a;
   assert.equal(groundAt(x,z).type,z<RURAL_GRAVEL_START?'road':'dirt');
   assert.equal(groundAt(x,z).y,0);
  }
  const [a,b]=ruralLaneBounds(RURAL_END,lane);assert.equal(a,b);
  assert.equal(groundAt(a,RURAL_END).type,'grass');
 }
 for(const [name,start,end] of [['ruralAsphalt',RURAL_START,RURAL_GRAVEL_START],['ruralGravel',RURAL_GRAVEL_START,RURAL_DIRT_START],['ruralDirt',RURAL_DIRT_START,RURAL_END]]){
  const mesh=meshes[name];assert.ok(mesh.length>0);
  for(let i=0;i<mesh.length;i+=6){
   const [x,y,z]=mesh.slice(i,i+3);
   assert.ok(z>=start-.001&&z<=end+.001);
   assert.ok([...ruralLaneBounds(z,0),...ruralLaneBounds(z,1)].some(v=>Math.abs(v-x)<.0001));
   assert.ok(Math.abs(y-.08)<1e-6&&mesh[i+4]>.99);
  }
 }
 const adds=[],r={setLayer(){},setMaterial(){},box(){},field(){},pole(){},ball(){},cone(){},add(...a){adds.push(a)}};
 drawTerrain(r,3180,0,60);
 assert.equal(adds.filter(a=>a[0]==='ruralAsphalt'&&a[11]==='wornRoad').length,1);
 assert.equal(adds.filter(a=>a[0]==='ruralGravel'&&a[11]==='wornRoad').length,1);
 assert.equal(adds.filter(a=>a[0]==='ruralDirt'&&a[11]==='wornRoad').length,1);
});
