import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {bakedAssetUrl} from '../src/baked-assets.js';
import {BAT_CATALOG,OUTFIT_CATALOG} from '../src/cosmetic-catalog.js';
import {weaponPlacement} from '../src/sprites.js';
test('approved garden shovel artwork is preserved in the baked asset and offline cache',()=>{
 const source=readFileSync(new URL('../assets/approved/bats/pala.webp',import.meta.url));
 const baked=readFileSync(new URL('../assets/baked/bats/pala.webp',import.meta.url));
 assert.deepEqual(baked,source);
 assert.equal(createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex'),'5baa0f00b3bafc25085b7f76f83792411424d784');
 assert.equal(source.toString('ascii',8,12),'WEBP');
 assert.equal(bakedAssetUrl('bat','pala'),'./assets/baked/bats/pala.webp?v=0.77.165');
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 assert.ok(sw.includes("p.includes('/bats/pala.webp')?'?v=0.77.165'"));
 const item=BAT_CATALOG.find(x=>x.id==='pala');
 assert.equal(item.price,4300);assert.equal(item.design,'shovel');assert.equal(item.bonus,7);assert.equal(item.rarity,'ÉPICO');
 for(const outfit of OUTFIT_CATALOG)for(const pose of ['ready','watch','loaded','contact','follow']){
  assert.deepEqual(weaponPlacement(pose,100,200,300,400,outfit.id,'pala'),weaponPlacement(pose,100,200,300,400,outfit.id,'classic'));
 }
});
