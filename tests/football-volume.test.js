import test from 'node:test';
import assert from 'node:assert/strict';
import {FOOTBALL_PANELS,footballPanel,shadeFootball} from '../src/football-volume.js';
import {BatterSprites} from '../src/sprites.js';
import {bakedAssetUrl} from '../src/baked-assets.js';
import {BALL_CATALOG} from '../src/cosmetic-catalog.js';
import {readFileSync} from 'node:fs';
test('traditional football has exactly twelve pentagons and twenty hexagons',()=>{
 assert.equal(FOOTBALL_PANELS.length,32);
 assert.equal(FOOTBALL_PANELS.filter(p=>p.black).length,12);
 assert.equal(FOOTBALL_PANELS.filter(p=>!p.black).length,20);
 for(const p of FOOTBALL_PANELS)assert.equal(footballPanel(p.n).id,p.id);
});
test('football rotates on a stable spherical silhouette with lighting and seams',()=>{
 const n=80,cam=[.35,.2,-6],target=[0,0,0],render=q=>shadeFootball({orientation:q},cam,target,new Uint8ClampedArray(n*n*4),n);
 const a=render([0,0,0,1]),b=render([0,Math.sin(.7),0,Math.cos(.7)]);
 assert.notDeepEqual(a,b);assert.deepEqual(a.filter((_,i)=>i%4===3),b.filter((_,i)=>i%4===3));
 assert.equal(a[(40*n+40)*4+3],255);
 assert.ok(a.some((v,i)=>i%4===0&&v>220));
 assert.ok(a.some((v,i)=>i%4===0&&a[i+3]===255&&v<45));
});
test('shop and actual game share the new football, preserving the economy',()=>{
 const item=BALL_CATALOG.find(p=>p.id==='futbol');assert.equal(item.price,6800);assert.equal(item.bonus,20);
 assert.match(bakedAssetUrl('ball','futbol'),/v=0\.77\.104$/);
 assert.match(readFileSync(new URL('../tools/render_football.mjs',import.meta.url),'utf8'),/shadeFootball/);
 const old=globalThis.document;let flat=0,painted=0,frame;
 const ctx={createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(f){frame=f}};
 globalThis.document={createElement(){return {getContext(){return ctx}}}};
 try{
  const sprite=new BatterSprites({getContext(){return null}});sprite.getStyledBall=()=>({width:160,height:160});
  sprite.drawEquippedBall({drawImage(){painted++},rotate(){flat++}},{save:{equippedBall:'futbol'}},32,{orientation:[0,0,0,1]},[.35,.2,-6],[0,0,0]);
  assert.equal(painted,1);assert.equal(flat,0);assert.ok(frame.data.some(v=>v===255));
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
});
