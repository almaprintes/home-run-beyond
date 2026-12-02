import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {bakedAssetUrl} from '../src/baked-assets.js';
import {BAT_CATALOG} from '../src/cosmetic-catalog.js';
test('glacier bat uses the approved transparent sprite and its own cache key',()=>{
 const source=readFileSync(new URL('../assets/approved/bats/hielo.webp',import.meta.url));
 const baked=readFileSync(new URL('../assets/baked/bats/hielo.webp',import.meta.url));
 assert.deepEqual(baked,source);
 assert.equal(createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex'),'9f4efb78b51eaf966719ec4e222959bfaa6fd268');
 assert.equal(bakedAssetUrl('bat','hielo'),'./assets/baked/bats/hielo.webp?v=0.77.171');
 assert.ok(readFileSync(new URL('../sw.js',import.meta.url),'utf8').includes("p.includes('/bats/hielo.webp')?'?v=0.77.171'"));
 const item=BAT_CATALOG.find(x=>x.id==='hielo');assert.equal(item.price,3900);assert.equal(item.bonus,4);assert.equal(item.rarity,'RARO');
});
