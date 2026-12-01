import test from 'node:test';
import assert from 'node:assert/strict';
import {BIOMES,biomeAt} from '../src/biomes.js';
import {highlandHeight,highlandMeshes,HIGHLAND_BANDS,valleyCreekBounds,valleyCreekAt,CREEK_Y,ruralHillHeight} from '../src/rural-roads.js';
import {groundAt,farSolidProps,freezeWaterAt,drawTerrain} from '../src/world.js';
test('the valley is 1600 m and the forest starts 800 m earlier',()=>{
 assert.equal(BIOMES.find(b=>b.id==='valley').end,5200);
 assert.equal(biomeAt(5199).id,'valley');assert.equal(biomeAt(5200).id,'pines');
});
test('varied continuous terrain shares collision heights and contains a real stream',()=>{
 const mesh=highlandMeshes();let max=0,vertices=0;
 for(const band of HIGHLAND_BANDS){const a=mesh[band.name];vertices+=a.length/6;
  for(let i=0;i<a.length;i+=6){max=Math.max(max,a[i+1]);assert.ok(Math.abs(highlandHeight(a[i],a[i+2])-a[i+1]-.06)<.01);}
 }
 assert.ok(max>25&&vertices<60000);assert.ok(ruralHillHeight(76,2300)>20);
 const z=4200,b=valleyCreekBounds(z),x=(b[0]+b[1])/2;
 assert.ok(valleyCreekAt(x,z));assert.deepEqual(groundAt(x,z),{y:CREEK_Y,type:'water'});
 assert.ok(mesh.valleyCreek.length>1000);assert.ok(freezeWaterAt({x,z}));
 assert.ok(farSolidProps(Math.floor(4140/40)).some(p=>p.kind==='far-bridge'));
 const names=[],r={setLayer(){},setMaterial(){},field(){},box(){},ball(){},pole(){},cone(){},add(n){names.push(n);}};
 drawTerrain(r,4300,0,60);assert.ok(names.includes('valleyCreek'));assert.ok(names.some(n=>n.startsWith('highlandGround')));
});