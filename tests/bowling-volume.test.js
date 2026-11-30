import test from 'node:test';
import assert from 'node:assert/strict';
import {BOWLING_BORES,bowlingSurface,shadeBowling} from '../src/bowling-volume.js';
import {BatterSprites} from '../src/sprites.js';
import {bakedAssetUrl} from '../src/baked-assets.js';
import {BALL_CATALOG} from '../src/cosmetic-catalog.js';
test('three drilled cavities have real depth and an unperforated opposite hemisphere',()=>{
 assert.equal(BOWLING_BORES.length,3);
 for(const h of BOWLING_BORES){
  const s=bowlingSurface(h.axis,h.axis.map(v=>-v));
  assert.ok(s.bore&&Math.abs(s.depth-(1-h.base))<1e-8);
  assert.equal(bowlingSurface(h.axis.map(v=>-v),h.axis).bore,undefined);
 }
});
test('polished bowling sphere keeps its silhouette but rotates its holes and marbling',()=>{
 const n=80,render=q=>shadeBowling({orientation:q},[.12,.05,-6],[0,0,0],new Uint8ClampedArray(n*n*4),n);
 const a=render([0,0,0,1]),b=render([0,1,0,0]);
 assert.deepEqual(a.filter((_,i)=>i%4===3),b.filter((_,i)=>i%4===3));
 assert.notDeepEqual(a,b);
 const dark=f=>f.filter((v,i)=>i%4===0&&f[i+3]===255&&v<28&&f[i+2]<55).length;
 assert.ok(dark(a)>dark(b)+100);
 assert.ok(a.some((v,i)=>i%4===2&&v>220));
});
test('equipped bowling ball uses geometry and retains economy',()=>{
 const item=BALL_CATALOG.find(x=>x.id==='bolos');assert.equal(item.price,7200);assert.equal(item.bonus,20);
 assert.match(bakedAssetUrl('ball','bolos'),/v=0\.77\.109$/);
 let frame,drawn=0;const old=globalThis.document;
 globalThis.document={createElement(){return {getContext(){return {createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(f){frame=f}}}}}};
 try{
  const sprite=new BatterSprites({getContext(){return null}});sprite.getStyledBall=()=>({width:160,height:160});
  sprite.drawEquippedBall({drawImage(){drawn++}},{save:{equippedBall:'bolos'}},32,null,[0,0,-6],[0,0,0]);
  assert.equal(drawn,1);assert.ok(frame.data.some(v=>v===255));
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
});
