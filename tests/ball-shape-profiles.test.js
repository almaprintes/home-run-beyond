import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BALL_CATALOG} from '../src/cosmetic-catalog.js';
import {BALL_SHAPE_PROFILES,ballShapeProfile,ballSlopeBarrier} from '../src/ball-shapes.js';
import {shadeSolidEquipment,shadeSnowVolume,pumpkinVisibleRadius,BatterSprites} from '../src/sprites.js';
import {terrainRollAcceleration,terrainSlopeAt} from '../src/game.js';
import {groundAt} from '../src/world.js';
const cam=[0,5,-30],target=[0,0,0],n=64;
test('every catalog ball has explicit 3D shape, weight and rendering policy',()=>{
 for(const item of BALL_CATALOG){
  const p=ballShapeProfile(item);assert.ok(p.weight>0);
  assert.ok(['sphere','volume'].includes(p.renderMode));
  assert.equal(p.shape==='sphere',p.renderMode==='sphere');
  assert.equal(p.shape==='sphere',p.pin===0);
 }
 assert.throws(()=>ballShapeProfile({design:'unknown'}));
 assert.throws(()=>shadeSolidEquipment(null,cam,target,new Uint8ClampedArray(n*n*4),n,'unknown'));
 const source=readFileSync(new URL('../src/sprites.js',import.meta.url),'utf8');
 const draw=source.slice(source.indexOf(' drawEquippedBall('),source.indexOf(' resize(){'));
 assert.doesNotMatch(draw,/ctx\.rotate\(spin/);
});
test('all irregular objects have orientation-driven silhouettes and finite rendered pixels',()=>{
 for(const kind of Object.keys(BALL_SHAPE_PROFILES).filter(k=>BALL_SHAPE_PROFILES[k].renderMode==='volume')){
  const render=q=>shadeSolidEquipment({orientation:q},cam,target,new Uint8ClampedArray(n*n*4),n,kind);
  const a=render([0,0,0,1]),b=render([.48,.24,.16,Math.sqrt(1-.48**2-.24**2-.16**2)]);
  const alpha=f=>f.filter((_,i)=>i%4===3);
  assert.ok(alpha(a).some(v=>v===255),kind);
  assert.notDeepEqual(a,b,kind);
  assert.notDeepEqual(alpha(a),alpha(b),kind+' must change silhouette');
 }
 const snow=shadeSnowVolume({orientation:[0,0,0,1]},cam,target,new Uint8ClampedArray(n*n*4),n);
 assert.ok(snow.some((v,i)=>i%4===2&&v>220));
 assert.ok(pumpkinVisibleRadius({orientation:[0,0,0,1]},cam,target,'snow')>.3);
});
test('heavy sphere accelerates farther down same slope and irregular shapes can catch at low speed',()=>{
 let sample=null;
 for(let z=2300;z<3500&&!sample;z+=2)for(let x=-25;x<=25;x+=2){
  const g=groundAt(x,z),s=terrainSlopeAt(x,z,g),grade=Math.hypot(s.x,s.z);
  if(g.type==='grass'&&grade>.040&&grade<.058){sample={x,z,g};break;}
 }
 assert.ok(sample);const {x,z,g}=sample;
 const accel=(design,speed=0,spin=null)=>terrainRollAcceleration(x,z,g,null,ballShapeProfile({design}),spin,speed);
 const mag=a=>Math.hypot(a.x,a.z);
 assert.ok(mag(accel('bowling'))>mag(accel('baseball')));
 assert.ok(mag(accel('baseball'))>mag(accel('beach')));
 assert.equal(mag(accel('snow')),0);assert.ok(mag(accel('snow',1))>0);
 assert.ok(ballSlopeBarrier(ballShapeProfile({design:'dice'}),null,0)>0);
 const b=accel('baseball'),h=accel('bowling');
 assert.ok(b.x*h.x+b.z*h.z>0);
});
