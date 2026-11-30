import test from 'node:test';
import assert from 'node:assert/strict';
import {drawSideBoundaries,drawRoadTunnel,tunnelWallSections,orbitBoundaryFade,drawWorld} from '../src/world.js';
import {WORLD_CENTER_X,WORLD_HALF_WIDTH,traceSideBoundary} from '../src/biomes.js';
import {ROAD_CENTERS,TUNNEL_HEIGHT,TUNNEL_HALF_WIDTH,TUNNEL_DEPTH} from '../src/traffic.js';
import {createShotOrbit,shotOrbitPose,SHOT_ORBIT_SECONDS} from '../src/game.js';
function capture(){
 const calls=[],r={layer:'opaque',begin(){},setLayer(l){this.layer=l},setMaterial(){},field(){},add(){},pole(){},cone(){},ball(){},box(...a){calls.push({layer:this.layer,a})}};
 return {r,calls};
}
test('tunnel aperture segments meet without overlaps and interior lining is not coplanar with the boundary',()=>{
 for(const z of ROAD_CENTERS)for(const side of [-1,1]){
  const edge=WORLD_CENTER_X+side*WORLD_HALF_WIDTH;
  const {r,calls}=capture();drawRoadTunnel(r,z,side);
  const solids=calls.filter(c=>c.layer==='solid').map(c=>c.a);
  const roof=solids.find(a=>a[1]>TUNNEL_HEIGHT&&Math.abs(a[5]-TUNNEL_HALF_WIDTH*2)<.2);
  assert.ok(roof);
  const ceiling=roof[1]-roof[4]/2;assert.ok(ceiling<TUNNEL_HEIGHT);
  const walls=solids.filter(a=>a[6]==='#47545b');assert.equal(walls.length,2);
  for(const a of walls){assert.ok(Math.abs(a[2]-z)-a[5]/2<TUNNEL_HALF_WIDTH-.3);assert.ok(a[1]+a[4]/2<ceiling);}
  const rear=solids.find(a=>a[6]==='#141b22');assert.ok(rear[5]<TUNNEL_HALF_WIDTH*2-1);
  const all=[];for(let j=Math.floor(z/32)-2;j<=Math.floor(z/32)+2;j++)all.push(...tunnelWallSections(j*32+16));
  for(let i=1;i<all.length;i++)assert.ok(Math.abs(all[i-1].z+all[i-1].d/2-(all[i].z-all[i].d/2))<1e-8);
  assert.equal(traceSideBoundary({x:edge-side*10,y:2,z},{x:edge+side*5,y:2,z}).kind,'side-boundary');
 }
});
test('360 camera fades only the local obstructing side, including its tunnel shell',()=>{
 for(const side of [-1,1]){
  const edge=WORLD_CENTER_X+side*WORLD_HALF_WIDTH,ball={x:edge-side*2,y:1.45,z:665};
  const o=createShotOrbit(ball,[ball.x-side*15,24,630],[ball.x,2,665]);let faded=0,opaque=0;
  for(let i=0;i<=48;i++){
   const cam=shotOrbitPose(o,SHOT_ORBIT_SECONDS*i/48).camera;
   const yes=orbitBoundaryFade(cam,ball,side,665);
   assert.equal(orbitBoundaryFade(cam,ball,-side,665),false);
   assert.equal(orbitBoundaryFade(cam,ball,side,965),false);
   if(yes)faded++;else opaque++;
   if(i%8===0){
    const {r,calls}=capture();drawSideBoundaries(r,cam[2],cam[1],{cam,ball});
    const tunnel=calls.filter(c=>c.a[6]==='#303e46'&&Math.abs(c.a[0]-(edge+side*TUNNEL_DEPTH/2))<1e-7&&c.a[2]===665);
    assert.equal(tunnel.length,1);assert.equal(tunnel[0].layer,yes?'ghost':'solid');
    const other=calls.filter(c=>c.layer==='ghost'&&side*(c.a[0]-WORLD_CENTER_X)<0);assert.equal(other.length,0);
    assert.equal(r.layer,'opaque');
   }
  }
  assert.ok(faded>8&&opaque>8);
  const {r,calls}=capture();drawWorld(r,[edge+side*30,24,665],{state:'orbit',ball,clock:0,sprites:{ballLoaded:true}});
  assert.ok(calls.some(c=>c.layer==='ghost'&&c.a[6]==='#303e46'));
  const normal=capture();drawWorld(normal.r,[edge+side*30,24,665],{state:'flight',ball,clock:0,sprites:{ballLoaded:true}});
  assert.ok(!normal.calls.some(c=>c.layer==='ghost'&&c.a[6]==='#303e46'));
 }
});
