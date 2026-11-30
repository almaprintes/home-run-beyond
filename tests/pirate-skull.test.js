import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {shadePirateSkull,skullVisibleRadius} from '../src/pirate-skull.js';
import {shadeSolidEquipment} from '../src/sprites.js';
import {BALL_CATALOG,EQUIPMENT_PACKS} from '../src/cosmetic-catalog.js';
import {bakedAssetUrl} from '../src/baked-assets.js';
const n=80,target=[0,0,0],front=[0,0,-6],identity=[0,0,0,1];
const render=(camera=front,q=identity)=>shadePirateSkull({orientation:q},camera,target,new Uint8ClampedArray(n*n*4),n);
const count=(f,p)=>{let k=0;for(let i=0;i<f.length;i+=4)if(f[i+3]&&p(f[i],f[i+1],f[i+2]))k++;return k;};
test('pirate skull has actual recessed eyes, gold tooth, natural shading and changing silhouette',()=>{
 const a=render(),back=render([0,0,6]),side=render([6,0,0]);
 assert.ok(count(a,r=>r<85)>count(back,r=>r<85)+200);
 assert.ok(count(a,(r,g,b)=>r>125&&g<r*.8&&b<r*.4)>0);
 assert.ok(count(a,r=>r>190)>500);
 assert.notDeepEqual(a.filter((_,i)=>i%4===3),side.filter((_,i)=>i%4===3));
 assert.deepEqual(a,shadeSolidEquipment({orientation:identity},front,target,new Uint8ClampedArray(n*n*4),n,'skull'));
 for(const q of [identity,[Math.sin(.7),0,0,Math.cos(.7)],[0,0,1,0]]){
  const f=render(front,q);let bottom=0;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(f[(y*n+x)*4+3])bottom=y;
  assert.ok(Math.abs(bottom-(n*(.5+skullVisibleRadius({orientation:q},front,target))-.5))<2);
 }
});
test('shop uses the same model and keeps pirate economy intact',()=>{
 const item=BALL_CATALOG.find(x=>x.id==='calavera');
 assert.equal(item.price,6500);assert.equal(item.bonus,.20);
 assert.ok(EQUIPMENT_PACKS.some(p=>p.id==='pirate'&&p.ball===item.id&&p.bonus===.10));
 assert.match(bakedAssetUrl('ball',item.id),/v=0\.77\.101$/);
 assert.match(readFileSync(new URL('../tools/render_skull.mjs',import.meta.url),'utf8'),/shadePirateSkull/);
 const asset=readFileSync(new URL('../assets/baked/balls/calavera.webp',import.meta.url));
 assert.equal(asset.toString('ascii',8,12),'WEBP');assert.ok(asset.length>3000);
});
