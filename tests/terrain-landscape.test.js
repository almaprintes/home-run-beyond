import test from 'node:test';
import assert from 'node:assert/strict';
import {forestMixAt,woodlandTreeProfile,drawTerrain,terrainBaseColor,terrainPatchMaterial,riverBanks,riverAt,groundAt,RIVER_HALF_WIDTH,RIVER_START,RIVER_END,RIVER_CENTER} from '../src/world.js';
import {WORLD_CENTER_X,WORLD_WIDTH,BIOMES,biomeColorAt,biomeTransitionAt} from '../src/biomes.js';
function snapshot(z=700,y=60,x=0){
 const fields=[],meshes=[],stats={detail:0};
 const r={setLayer(){},setMaterial(){},
  field(x,y,z,w,d,color,ry=0,material='grass'){fields.push({x,y,z,w,d,color,material,ry})},
  add(...a){stats.detail++;meshes.push(a)},box(){stats.detail++},pole(){stats.detail++},ball(){stats.detail++},cone(){stats.detail++}};
 drawTerrain(r,z,x,y,0,null);
 return {fields,meshes,detail:stats.detail};
}
const inside=(p,x,z)=>Math.abs(x-p.x)<=p.w/2&&Math.abs(z-p.z)<=p.d/2;
test('una sola base opaca de 600 metros anclada al centro del bateador',()=>{
 for(const [x,y,z] of [[0,25,427],[0,80,704],[260,120,1350],[-260,400,3600]]){
  const {fields}=snapshot(z,y,x);
  const underlay=fields.filter(p=>p.w===WORLD_WIDTH&&p.d>=9000);
  assert.equal(underlay.length,1);
  assert.equal(underlay[0].x,WORLD_CENTER_X);
  for(const zz of [z-2500,z-800,z,z+1500,z+3700])
   assert.ok(underlay.some(p=>inside(p,WORLD_CENTER_X,zz)),'suelo vacío en '+zz);
 }
});
test('el cauce y sus orillas no se salen del ancho disponible',()=>{
 const {meshes}=snapshot(704,50,0);
 assert.equal(meshes.filter(p=>p[0]==='riverWater').length,1);
 assert.equal(meshes.filter(p=>p[0]==='riverShore').length,1);
 assert.equal(meshes.filter(p=>p[0]==='riverValley').length,1);
 assert.equal(groundAt(0,1680).type,'water');
 assert.equal(groundAt(WORLD_CENTER_X-281,1680).type,'water');
 assert.equal(groundAt(WORLD_CENTER_X+281,1680).type,'grass');
 assert.equal(riverAt(1680,WORLD_CENTER_X+281),false);
 assert.equal(snapshot(2500,50,0).meshes.filter(p=>p[0]==='ruralRiver').length,1);
});
test('ciudad contiene diferentes materiales sin exceder corredor ni FPS',()=>{
 const {fields,detail}=snapshot(700,55,0);
 const types=new Set(fields.filter(p=>p.z>230&&p.z<1300).map(p=>p.material));
 for(const mat of ['grass','dirt','paving'])assert.ok(types.has(mat));
 assert.ok(fields.length<800&&detail<12000);
 assert.ok(fields.every(p=>p.w<=600));
});
test('colores de bioma deterministicos; mezcla progresiva en cada transición',()=>{
 for(const z of [704,5000,8600,13000,19000,27000,37000,47000]){
  assert.equal(terrainBaseColor(z),terrainBaseColor(z));
  assert.equal(terrainBaseColor(z),biomeColorAt(z));
 }
 assert.equal(terrainBaseColor(700),'#659c63');
 assert.equal(terrainBaseColor(5000),'#759a68');
 for(let i=1;i<BIOMES.length;i++){
  const edge=BIOMES[i].start;
  assert.equal(biomeTransitionAt(edge).active,true);
  assert.equal(biomeTransitionAt(edge).t,.5);
 }
 for(let i=-4;i<=4;i++)assert.ok(['grass','paving','dirt'].includes(terrainPatchMaterial(4,i)));
});

test('mixed woodland enters smoothly and varies pine height, density and silhouette',()=>{
 assert.equal(forestMixAt(4950),0);assert.equal(forestMixAt(5200),.5);assert.equal(forestMixAt(5450),1);
 assert.ok(forestMixAt(5201)>forestMixAt(5200));
 const profiles=z=>Array.from({length:200},(_,i)=>woodlandTreeProfile(i*3-300,z,i+100));
 const early=profiles(4950),middle=profiles(5200),late=profiles(5500);
 assert.ok(early.filter(p=>p.pine).length<middle.filter(p=>p.pine).length);
 assert.ok(middle.filter(p=>p.pine).length<late.filter(p=>p.pine).length);
 assert.ok(new Set(late.map(p=>p.height)).size>100);
 assert.ok(new Set(late.map(p=>p.density)).size>100);
 for(const z of [5050,5200,5500,7000]){const a=snapshot(z,60),b=snapshot(z,60);assert.equal(a.detail,b.detail);assert.ok(a.detail<6000);}
});
