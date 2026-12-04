import test from 'node:test';
import assert from 'node:assert/strict';
import {shadeEyeballSphere} from '../src/sprites.js';
import {bakedAssetUrl} from '../src/baked-assets.js';
import {readFileSync} from 'node:fs';
test('eye has a detailed iris, opaque sclera and a genuine back hemisphere',()=>{
 const n=96,a=new Uint8ClampedArray(n*n*4),b=new Uint8ClampedArray(a.length);
 shadeEyeballSphere({orientation:[0,0,0,1]},[0,0,6],[0,0,0],a,n);
 shadeEyeballSphere({orientation:[0,1,0,0]},[0,0,6],[0,0,0],b,n);
 const mid=(48*n+48)*4;
 assert.equal(a[mid+3],255);assert.equal(a[3],0);assert.ok(a[mid]<70&&b[mid]>150);
 assert.deepEqual(a.filter((_,i)=>i%4===3),b.filter((_,i)=>i%4===3));
 const colors=new Set();for(let i=0;i<a.length;i+=4)if(a[i+3]===255)colors.add(a.slice(i,i+3).join(','));
 assert.ok(colors.size>500);
 assert.equal(bakedAssetUrl('ball','ojo'),'./assets/baked/balls/ojo.webp?v=0.77.217');
 assert.equal(readFileSync(new URL('../assets/baked/balls/ojo.webp',import.meta.url)).subarray(8,12).toString(),'WEBP');
});
