import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {bakedAssetUrl} from '../src/baked-assets.js';
import {BALL_CATALOG,EQUIPMENT_PACKS} from '../src/cosmetic-catalog.js';
import {shadeSolidEquipment} from '../src/sprites.js';
test('approved donut asset is retained with a fresh cache key and unchanged economy',()=>{
 const source=readFileSync(new URL('../assets/approved/balls/donut.webp',import.meta.url));
 const baked=readFileSync(new URL('../assets/baked/balls/donut.webp',import.meta.url));
 assert.deepEqual(baked,source);
 assert.equal(createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex'),'689d620d12694181c2a638cb169245f69f35fb9b');
 assert.equal(bakedAssetUrl('ball','donut'),'./assets/baked/balls/donut.webp?v=0.77.169');
 assert.ok(readFileSync(new URL('../sw.js',import.meta.url),'utf8').includes("p.includes('/balls/donut.webp')?'?v=0.77.169'"));
 const item=BALL_CATALOG.find(x=>x.id==='donut');assert.equal(item.price,9100);assert.equal(item.bonus,20);
 assert.equal(EQUIPMENT_PACKS.find(x=>x.id==='chef').ball,'donut');
});
test('donut retains a real transparent hole and rotating volumetric silhouette',()=>{
 const render=q=>shadeSolidEquipment({orientation:q},[0,40,0.01],[0,0,0],new Uint8ClampedArray(64*64*4),64,'donut');
 const top=render([0,0,0,1]),tilt=render([Math.sin(.6),0,0,Math.cos(.6)]);
 assert.equal(top[(32*64+32)*4+3],0);
 assert.ok(top.some((v,i)=>i%4===3&&v===255));
 assert.notDeepEqual(top,tilt);
});
