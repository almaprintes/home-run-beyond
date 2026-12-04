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

import {pineGroundMeshes,PINE_GROUND_BANDS,PINE_GROUND_START,PINE_GROUND_END,pineGroundHeight} from '../src/rural-roads.js';
import {worldEdgeAt} from '../src/biomes.js';

test('pine and highland terrain are mesh-owned: no rectangular coplanar ground or decorative patches',()=>{
 for(const z of [5150,5350,5600,6500,7800,8400]){
  const {fields,meshes}=snapshot(z,65);
  const overlapping=fields.filter(p=>p.d<9000&&p.z+p.d/2>5200+1e-6&&p.z-p.d/2<PINE_GROUND_END-1e-6);
  assert.deepEqual(overlapping,[], 'overlapping fields at '+z);
  assert.ok(meshes.some(p=>p[0].startsWith('pineGround')));
  assert.equal(new Set(meshes.filter(p=>p[0].startsWith('pineGround')).map(p=>p[0])).size,meshes.filter(p=>p[0].startsWith('pineGround')).length);
 }
});
test('pine mesh covers the widening corridor with shared boundary rows and existing physics heights',()=>{
 const meshes=pineGroundMeshes();
 const edge=(vertices,z)=>{const a=new Set();for(let i=0;i<vertices.length;i+=6)if(Math.abs(vertices[i+2]-z)<.001)a.add(vertices[i].toFixed(4)+','+vertices[i+1].toFixed(4));return [...a].sort()};
 let vertices=0;
 for(let j=0;j<PINE_GROUND_BANDS.length;j++){
  const band=PINE_GROUND_BANDS[j],m=meshes[band.name];vertices+=m.length/6;
  for(let i=0;i<m.length;i+=6){
   const x=m[i],y=m[i+1],z=m[i+2];
   assert.ok(x>=worldEdgeAt(z,-1)-.001&&x<=worldEdgeAt(z,1)+.001);
   assert.ok(Math.abs(y+.06-pineGroundHeight(x,z))<.001);
   assert.ok(Math.abs(groundAt(x,z).y-pineGroundHeight(x,z))<.001);
  }
  if(j>0)assert.deepEqual(edge(m,band.z0),edge(meshes[PINE_GROUND_BANDS[j-1].name],band.z0));
 }
 assert.equal(PINE_GROUND_START,5350);assert.equal(PINE_GROUND_END,8500);
 assert.ok(vertices<80000);
});


import {WORLD_RENDER_ORDER} from '../src/engine.js';
import {RURAL_BANDS,HIGHLAND_BANDS} from '../src/rural-roads.js';
import {readFileSync} from 'node:fs';
test('all terrain bands submitted by the world are in the actual GPU render order',()=>{
 const all=[...RURAL_BANDS,...HIGHLAND_BANDS,...PINE_GROUND_BANDS];
 const names=new Set(WORLD_RENDER_ORDER);
 assert.equal(names.size,WORLD_RENDER_ORDER.length);
 for(const b of all)assert.ok(names.has(b.name),'not rendered: '+b.name);
 for(const z of [5100,5200,5350,5600,7000,8400]){
  const {meshes}=snapshot(z,65);
  for(const [name] of meshes)if(all.some(b=>b.name===name))assert.ok(names.has(name),name);
 }
 assert.ok(WORLD_RENDER_ORDER.indexOf('field')<WORLD_RENDER_ORDER.indexOf(PINE_GROUND_BANDS[0].name));
 const engine=readFileSync(new URL('../src/engine.js',import.meta.url),'utf8');
 assert.match(engine,/const order=WORLD_RENDER_ORDER;/);
 assert.match(engine,/for\(const name of order\)/);
 assert.match(engine,/pineBlend=smoothstep\(5100\.,5300\.,front\)/);
 assert.match(engine,/base=groundTint\*modulation/);
});
