import test from 'node:test';
import assert from 'node:assert/strict';
import {ruralLandmarkSites,farSolidProps,drawTerrain,traceFarSolidCollision,riverAt,ruralLaneAt} from '../src/world.js';
test('rural landmarks are frequent, close to the usual trajectory and part of the actual world',()=>{
 const sites=ruralLandmarkSites();
 for(const kind of ['mill','barn','house','silo'])assert.ok(sites.filter(p=>p.kind==='far-rural-'+kind).length>=8);
 assert.ok(sites.some(p=>p.kind==='far-rural-mill'&&p.z<1604));
 for(let z=1950;z<5200;z+=350)assert.ok(sites.some(p=>Math.abs(p.z-z)<200&&Math.abs(p.x)<115));
 for(const p of sites){
  assert.ok(farSolidProps(Math.floor(p.z/40)).includes(p));
  assert.ok(!riverAt(p.z,p.x)&&!ruralLaneAt(p.x,p.z));
  assert.ok(traceFarSolidCollision({x:p.x,y:p.y,z:p.z-15-p.d/2},{x:p.x,y:p.y,z:p.z}));
 }
});
test('rural landmarks are actually drawn near the ball with recognisable geometry',()=>{
 const boxes=[],cones=[],r={setLayer(){},setMaterial(){},field(){},add(){},ball(){},pole(){},box(...a){boxes.push(a)},cone(...a){cones.push(a)}};
 drawTerrain(r,2050,0,70,1,null);
 const sites=ruralLandmarkSites().filter(p=>Math.abs(p.z-2050)<340);
 for(const p of sites)assert.ok(boxes.some(a=>a[0]===p.x&&a[1]===p.y&&a[2]===p.z&&a[3]===p.w));
 assert.ok(boxes.some(a=>a[3]===16&&a[4]===.85),'visible rotating mill sails');
 assert.ok(cones.some(a=>a[3]>8),'visible roof');
});
