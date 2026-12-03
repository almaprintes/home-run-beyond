import test from 'node:test';
import assert from 'node:assert/strict';
import {BIOMES,WORLD_CENTER_X,WORLD_HALF_WIDTH,WORLD_WIDTH,biomeAt,biomeTransitionAt,
 biomeColorAt,boundaryProfileAt,traceSideBoundary,worldHalfWidthAt,worldEdgeAt,worldHalfWidthSlopeAt} from '../src/biomes.js';
import {drawTerrain,drawSideBoundaries,terrainBaseColor,groundAt,areaAt} from '../src/world.js';
import {BaseballGame} from '../src/game.js';
import {RURAL_BANDS,HIGHLAND_BANDS,PINE_GROUND_BANDS} from '../src/rural-roads.js';
const terrainBands=[...RURAL_BANDS,...HIGHLAND_BANDS,...PINE_GROUND_BANDS];
const terrainBandNames=new Set(terrainBands.map(b=>b.name));

const color=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const maxDelta=(a,b)=>Math.max(...color(a).map((c,i)=>Math.abs(c-color(b)[i])));

test('13 biomas consecutivos sin huecos, solapamientos ni retrocesos',()=>{
 assert.equal(BIOMES.length,13);
 assert.equal(BIOMES[0].start,0);
 assert.equal(BIOMES.at(-1).end,Infinity);
 for(let i=1;i<BIOMES.length;i++){
  assert.equal(BIOMES[i].start,BIOMES[i-1].end);
  assert.ok(BIOMES[i].transition>=30&&BIOMES[i].transition<=150);
  assert.equal(biomeAt(BIOMES[i].start).id,BIOMES[i].id);
 }
 assert.equal(areaAt(0),'ESTADIO');
 assert.equal(areaAt(900),'CIUDAD');
 assert.equal(areaAt(13000),'REGIÓN VOLCÁNICA');
 assert.equal(areaAt(42000),'GLACIAR');
 assert.equal(groundAt(10,20000).type,'sand');
 assert.equal(groundAt(10,43000).type,'snow');
});
test('el ancho jugable total es 600 m exactos centrados en home hasta el km 2',()=>{
 assert.equal(WORLD_WIDTH,600);assert.equal(WORLD_HALF_WIDTH,300);
 assert.equal(WORLD_CENTER_X,-2.3);
 assert.ok([-100,0,800,1865,1999,2000].every(z=>worldHalfWidthAt(z)===300));
 const right=WORLD_CENTER_X+300,left=WORLD_CENTER_X-300;
 assert.equal(traceSideBoundary({x:0,y:10,z:800},{x:100,y:10,z:800}),null);
 for(const [from,to,expected,norm] of [
  [{x:275,y:15,z:800},{x:450,y:15,z:850},right-1.45,-1],
  [{x:-285,y:15,z:800},{x:-450,y:15,z:850},left+1.45,1]
 ]){
  const hit=traceSideBoundary(from,to,1.45);
  assert.ok(hit);assert.equal(hit.kind,'side-boundary');assert.equal(hit.point.x,expected);
  assert.equal(hit.normal.x,norm);assert.ok(hit.t>=0&&hit.t<=1);
  assert.ok(hit.obstacle&&hit.biome);
 }
});
test('cada bioma mantiene obstáculos a ambos lados, incluso en vuelo de 500 m',()=>{
 for(const b of BIOMES){
  const z=Number.isFinite(b.end)?(b.start+b.end)/2:b.start+500;
  const left=boundaryProfileAt(z,-1),right=boundaryProfileAt(z,1);
  for(const profile of [left,right]){
   assert.ok(profile.kind&&profile.height>=25&&profile.thickness>=15);
   assert.ok(/^#[0-9a-f]{6}$/i.test(profile.color));
  }
  for(const side of [-1,1]){
   const edge=worldEdgeAt(z,side),hit=traceSideBoundary({x:edge-side*10,y:500,z},{x:edge+side*200,y:500,z},1.45);
   assert.ok(hit,'se atravesó una pared al volar sobre '+b.name);
   assert.equal(hit.biome,b.id);
  }
 }
});
test('transiciones continuas y suaves en TODOS los cambios de bioma',()=>{
 for(let i=1;i<BIOMES.length;i++){
  const border=BIOMES[i].start,half=BIOMES[i].transition/2;
  const t1=biomeTransitionAt(border-half),tm=biomeTransitionAt(border),t2=biomeTransitionAt(border+half);
  assert.ok(t1.active&&t2.active&&tm.active);
  assert.ok(t1.t<=.000001&&t2.t>=.999999);
  assert.ok(Math.abs(tm.t-.5)<1e-9);
  // No hay salto de color, ni en el suelo ni en las paredes de ambos lados.
  assert.ok(maxDelta(biomeColorAt(border-.01),biomeColorAt(border+.01))<2,border+'m: suelo');
  for(const side of [-1,1]){
   const a=boundaryProfileAt(border-.01,side),b=boundaryProfileAt(border+.01,side);
   assert.ok(maxDelta(a.color,b.color)<2,border+'m: pared');
   assert.ok(Math.abs(a.height-b.height)<.25,border+'m: altura');
  }
  assert.ok(maxDelta(terrainBaseColor(border-.01),terrainBaseColor(border+.01))<2);
 }
});
function snap(z,y=85){
 const fields=[],boxes=[],meshes=[],n={pieces:0};
 const renderer={
  field(x,yy,zz,w,d,c,rot=0,material='grass'){fields.push({x,y:yy,z:zz,w,d,c,material})},
  box(x,yy,zz,w,h,d,c){boxes.push({x,y:yy,z:zz,w,h,d,c});n.pieces++},
  ball(){n.pieces++},pole(){n.pieces++},cone(){n.pieces++},
  add(name){n.pieces++;meshes.push(name)},setMaterial(){},setLayer(){}
 };
 drawTerrain(renderer,z,0,y,0,null);
 return {fields,boxes,meshes,pieces:n.pieces};
}
test('todos los planos de suelo, río, carreteras y parcelas respetan el corredor de cada tramo',()=>{
 for(const z of [40,700,1700,3200,7200,10000,14000,19000,26000,33000,44000]){
  const scene=snap(z);
  const activeBands=scene.meshes.filter(name=>terrainBandNames.has(name));
  assert.ok(scene.fields.length+activeBands.length>9,'no se pintó terreno en '+z);
  for(const band of terrainBands.filter(b=>z>=b.z0&&z<b.z1))assert.ok(activeBands.includes(band.name),'falta malla del terreno en '+z);
  assert.equal(new Set(activeBands).size,activeBands.length,'malla duplicada en '+z);
  for(const f of scene.fields){
   assert.ok(f.x-f.w/2>=worldEdgeAt(f.z+f.d/2,-1)-.01,'suelo desborda izquierda en '+z);
   assert.ok(f.x+f.w/2<=worldEdgeAt(f.z+f.d/2,1)+.01,'suelo desborda derecha en '+z);
  }
  assert.ok(scene.pieces<6000,'demasiada geometría a '+z+' m');
 }
});
test('las barreras laterales son visibles y su altura cambia paulatinamente',()=>{
 const calls=[],foliage=[],r={box(...a){calls.push(a)},setMaterial(){},pole(){},cone(){},ball(){},add(...a){foliage.push(a)}};
 drawSideBoundaries(r,8500,50);
 assert.ok(foliage.some(a=>a[0]==='ball'),'new broadleaf trees must also render on boundaries');
 assert.ok(foliage.flat().filter(v=>typeof v==='number').every(Number.isFinite));
 const walls=calls.filter(a=>a[4]>=25&&a[5]>=32&&a[3]>=15);
 assert.ok(walls.length>20);
 assert.ok(walls.some(a=>a[0]>WORLD_CENTER_X+290));
 assert.ok(walls.some(a=>a[0]<WORLD_CENTER_X-290));
 assert.ok(walls.length<300);
});
test('choque rápido contra ambos bordes rebota hacia el interior sin atravesar el mundo',()=>{
 for(const side of [-1,1]){
  const game=Object.create(BaseballGame.prototype);
  game.state='flight';game.simElapsed=0;game.audio={impact(){}};
  game.ball={x:worldEdgeAt(8600,side)-side*15,y:500,z:8600,
   vx:side*2100,vy:0,vz:40,bounces:0,maxZ:8600};
  game.finishShot=()=>{game.state='rest'};
  game.simulateStep(.02);
  assert.ok(game.ball.x>=worldEdgeAt(game.ball.z,-1)+1.45-1e-6);
  assert.ok(game.ball.x<=worldEdgeAt(game.ball.z,1)-1.45+1e-6);
  assert.ok(game.ball.vx*side<0,'no rebotó hacia dentro');
  assert.ok(Math.abs(game.ball.vx)<2100,'el choque añadió energía');
  assert.equal(game.ball.bounces,1);
  assert.equal(game.state,'flight');
 }
});


test('long, nearly straight shots do not hit a wall merely because of distance',()=>{
 const heading=3*Math.PI/180;
 assert.equal(worldHalfWidthAt(5000),425);
 assert.equal(worldHalfWidthAt(20000),1175);
 assert.equal(worldHalfWidthAt(40000),2175);
 assert.equal(worldHalfWidthSlopeAt(2000),0);
 for(const side of [-1,1]){
  const launch={x:WORLD_CENTER_X,y:3,z:0};
  const point=z=>({x:WORLD_CENTER_X+side*z*Math.tan(heading),y:200,z});
  assert.equal(traceSideBoundary(launch,point(40000)),null);
  const oldEdge={x:WORLD_CENTER_X+side*450,y:200,z:12000};
  assert.equal(traceSideBoundary({...oldEdge,x:WORLD_CENTER_X+side*290},oldEdge),null);
  const hard={x:WORLD_CENTER_X+side*1100,y:500,z:5000};
  const hit=traceSideBoundary(launch,hard);
  assert.equal(hit.side,side);
  assert.ok(Math.abs(hit.point.x-worldEdgeAt(hit.point.z,side)+side*1.45)<1e-9);
  assert.ok(Math.abs(hit.normal.x**2+hit.normal.z**2-1)<1e-9);
 }
});

test('sweep finds a contact inside the curved transition, even with both endpoints inside',()=>{
 const p=(x,z)=>({x:WORLD_CENTER_X+x,y:500,z});
 const hit=traceSideBoundary(p(299,2000),p(324,3000),0);
 assert.ok(hit&&hit.t>0&&hit.t<.5);
 assert.ok(hit.normal.z>0);
});

test('the drawn wall face follows the collision edge and ground reaches it',()=>{
 for(const z of [1900,2450,12000,40000]){
  const scene=snap(z);
  const calls=[],r={box(...a){calls.push(a)},setMaterial(){},setLayer(){},add(){},pole(){},cone(){},ball(){}};
  drawSideBoundaries(r,z);
  for(const side of [-1,1]){
   const p=calls.find(a=>a[4]>=25&&a[5]>=32&&a[3]>=15&&Math.abs(a[2]-z)<35&&Math.sign(a[0]-WORLD_CENTER_X)===side);
   assert.ok(p);
   const yaw=p[7]||0,fx=p[0]-side*p[3]/2*Math.cos(yaw),fz=p[2]+side*p[3]/2*Math.sin(yaw);
   assert.ok(Math.abs(fx-worldEdgeAt(fz,side))<.01);
   if(z>5350)assert.ok(scene.fields.some(f=>Math.abs(f.z-z)<=f.d/2+1e-8&&Math.abs(f.x-worldEdgeAt(z,side))<=f.w/2+1e-8));
  }
 }
});
