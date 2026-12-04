import {WORLD_RENDER_ORDER} from '../src/engine.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {WORLD_CENTER_X,WORLD_HALF_WIDTH,WORLD_WIDTH,traceSideBoundary} from '../src/biomes.js';
import {ROAD_CENTERS,TUNNEL_DEPTH,TUNNEL_HEIGHT,TUNNEL_HALF_WIDTH,TRAFFIC_HALF_SPAN,trafficInTunnelRange,roadTraffic} from '../src/traffic.js';
import {drawTerrain,drawRoadTunnel,tunnelWallSections,groundAt} from '../src/world.js';
import {CHAMPION_FORMS,CHAMPION_COLLIDERS} from '../src/champion-statue.js';
test('all eight roads reach both walls, with actual portal openings but continuous ball collisions',()=>{
 for(const z of ROAD_CENTERS){
  const boxes=[],r={box(...a){boxes.push(a)},field(){},add(){},ball(){},pole(){},cone(){},setLayer(){},setMaterial(){}};
  drawTerrain(r,z,0,70,0,null);
  assert.ok(boxes.some(a=>a[0]===WORLD_CENTER_X&&a[2]===z&&a[3]===WORLD_WIDTH&&a[5]===28));
  for(const side of [-1,1]){
   const edge=WORLD_CENTER_X+side*WORLD_HALF_WIDTH;
   const portal=boxes.filter(a=>Math.abs(a[0]-(edge+side*TUNNEL_DEPTH/2))<1e-8&&a[2]===z);
   assert.ok(portal.some(a=>a[3]===TUNNEL_DEPTH&&a[5]===28));
   assert.ok(portal.some(a=>a[1]>TUNNEL_HEIGHT&&Math.abs(a[5]-TUNNEL_HALF_WIDTH*2)<.2));
   const hit=traceSideBoundary({x:edge-side*10,y:2,z},{x:edge+side*20,y:2,z});
   assert.equal(hit.kind,'side-boundary');assert.equal(hit.normal.x,-side);
   for(const lane of [-5.5,5.5]){
    for(let j=Math.floor((z+lane)/32)-1;j<=Math.floor((z+lane)/32)+1;j++)
     for(const p of tunnelWallSections(j*32+16))if(Math.abs(p.z-z-lane)<p.d/2-1e-8)assert.equal(p.bottom,TUNNEL_HEIGHT);
   }
   assert.equal(groundAt(edge-side*.1,z).type,'road');
  }
 }
});
test('traffic travels through both portals and recycles only beyond the hidden corridor',()=>{
 for(const z of ROAD_CENTERS){
  const car=roadTraffic(z,0)[0];
  for(const side of [-1,1]){
   const edge=WORLD_CENTER_X+side*WORLD_HALF_WIDTH;
   assert.ok(trafficInTunnelRange({...car,x:edge+side*3}));
   assert.ok(trafficInTunnelRange({...car,x:edge+side*TUNNEL_DEPTH}));
   assert.equal(trafficInTunnelRange({...car,x:WORLD_CENTER_X+side*(TRAFFIC_HALF_SPAN-.1)}),false);
  }
 }
});
test('Champion pedestal has overlapping tiers and is registered in the actual renderer draw order',()=>{
 const rings=CHAMPION_FORMS.filter(p=>p.shape==='monumentRing').sort((a,b)=>a.y-b.y);
 assert.equal(rings.length,6);assert.ok(rings[0].y-rings[0].h/2<=-.18);
 for(let i=1;i<rings.length;i++)assert.ok(rings[i].y-rings[i].h/2<=rings[i-1].y+rings[i-1].h/2+1e-8);
 const boots=CHAMPION_FORMS.filter(p=>p.y===5.32);assert.ok(boots.every(p=>p.y-p.h/2<=rings.at(-1).y+rings.at(-1).h/2));
 assert.ok(CHAMPION_COLLIDERS.some(p=>p.min[1]<=-.18));
 const source=readFileSync(new URL('../src/engine.js',import.meta.url),'utf8');
 assert.match(source,/monumentRing:prism\(32\)/);
 assert.ok(WORLD_RENDER_ORDER.includes('monumentRing'));
 assert.match(source,/const order=WORLD_RENDER_ORDER;/);
});
