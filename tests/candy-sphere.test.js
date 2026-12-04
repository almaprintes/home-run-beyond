import test from 'node:test';
import assert from 'node:assert/strict';
import {shadeCandySphere} from '../src/sprites.js';
import {bakedAssetUrl} from '../src/baked-assets.js';
import {cosmeticItem} from '../src/cosmetic-catalog.js';
import {readFileSync} from 'node:fs';
test('candy is a shaded opaque sphere with rotating spiral ribbons and preserved economy',()=>{
 const n=96,a=new Uint8ClampedArray(n*n*4),b=new Uint8ClampedArray(a.length);
 shadeCandySphere({orientation:[0,0,0,1]},[0,0,6],[0,0,0],a,n);
 shadeCandySphere({orientation:[.6,0,0,.8]},[0,0,6],[0,0,0],b,n);
 assert.notDeepEqual(a,b);assert.equal(a[3],0);assert.equal(a[(48*n+48)*4+3],255);
 assert.deepEqual(a.filter((_,i)=>i%4===3),b.filter((_,i)=>i%4===3));
 const colors=new Set();for(let i=0;i<a.length;i+=4)if(a[i+3]===255)colors.add(a.slice(i,i+3).join(','));
 assert.ok(colors.size>500);
 const item=cosmeticItem('ball','caramelo');assert.equal(item.price,9400);assert.equal(item.bonus,20);
 assert.equal(bakedAssetUrl('ball','caramelo'),'./assets/baked/balls/caramelo.webp?v=0.77.218');
 assert.equal(readFileSync(new URL('../assets/baked/balls/caramelo.webp',import.meta.url)).subarray(8,12).toString(),'WEBP');
});
