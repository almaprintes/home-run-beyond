import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {bakedAssetUrl} from '../src/baked-assets.js';
import {BALL_CATALOG} from '../src/cosmetic-catalog.js';
test('approved golf artwork is preserved in the baked asset and offline cache',()=>{
 const source=readFileSync(new URL('../assets/approved/balls/golf.webp',import.meta.url));
 const baked=readFileSync(new URL('../assets/baked/balls/golf.webp',import.meta.url));
 assert.deepEqual(baked,source);
 assert.equal(createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex'),'eea5aba8cffe838bd378bf60ec54c3e98470a6e2');
 assert.equal(source.toString('ascii',8,12),'WEBP');
 assert.equal(bakedAssetUrl('ball','golf'),'./assets/baked/balls/golf.webp?v=0.77.164');
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 assert.ok(sw.includes("p.includes('/balls/golf.webp')?'?v=0.77.164'"));
 const item=BALL_CATALOG.find(x=>x.id==='golf');
 assert.equal(item.price,3700);assert.equal(item.design,'golf');assert.equal(item.bonus,10);
});
