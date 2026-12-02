import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {OUTFIT_POSES,OUTFIT_WEAPON_POSES,bakedAssetUrl} from '../src/baked-assets.js';
import {OUTFIT_CATALOG} from '../src/cosmetic-catalog.js';
import {weaponPlacement,batterOriginY} from '../src/sprites.js';
test('approved cyclist frames retain original art, consistent foot registration and independent bat anchors',()=>{
 const anchors=JSON.parse(readFileSync(new URL('../assets/approved/outfits/ciclismo/anchors.json',import.meta.url),'utf8'));
 assert.deepEqual(OUTFIT_WEAPON_POSES.ciclismo,anchors);
 const hashes=['d809a67c86a49d22c314de36e3193ac3d45b032c','d3e006d6d8f96230cc201e98365999cd1def81fb','4951790f3cc78eb3fee7a6890a34ac316b34fcab','eb3b7ec85bc46e602919db7ee948648ffb7de0d9','47873d840829677880e797c06af10515133b4a5e'];
 for(const [i,pose] of OUTFIT_POSES.entries()){
  const source=readFileSync(new URL('../assets/approved/outfits/ciclismo/'+pose+'-nobat.webp',import.meta.url));
  assert.equal(createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex'),hashes[i]);
  assert.equal(source.toString('ascii',8,12),'WEBP');
  for(const noBat of [false,true]){
   const uri=bakedAssetUrl('outfit','ciclismo',pose,noBat);
   assert.match(uri,/v=0\.77\.168$/);
   const baked=readFileSync(new URL('../'+uri.split('?')[0],import.meta.url));assert.equal(baked.toString('ascii',8,12),'WEBP');
  }
  const a=anchors[pose],p=weaponPlacement(pose,0,0,448,384,'ciclismo');
  assert.equal(p.x,a.grip[0]*448);assert.equal(p.y,a.grip[1]*384);
  assert.ok(p.scale>0);assert.ok(Math.abs(batterOriginY(700,384,a)+365-700)<1e-6);
 }
 const item=OUTFIT_CATALOG.find(x=>x.id==='ciclismo');
 assert.equal(item.price,4800);assert.equal(item.bonus,15);
});
