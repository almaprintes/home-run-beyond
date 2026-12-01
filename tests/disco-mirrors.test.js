import test from 'node:test';
import assert from 'node:assert/strict';
import {shadeDiscoSphere} from '../src/sprites.js';
import {bakedAssetUrl} from '../src/baked-assets.js';
import {readFileSync} from 'node:fs';
test('mirror tiles follow 3D spin with opaque spherical core and changing reflections',()=>{
 const n=96,a=new Uint8ClampedArray(n*n*4),b=new Uint8ClampedArray(a.length);
 const eye=[.3,.2,-6],target=[0,0,0];
 shadeDiscoSphere({orientation:[0,0,0,1]},eye,target,a,n);
 shadeDiscoSphere({orientation:[0,Math.sin(.3),0,Math.cos(.3)]},eye,target,b,n);
 let dark=0,light=0,different=0;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4;
  if(Math.hypot(x-n/2,y-n/2)<n*.4)assert.equal(a[i+3],255);
  if(a[i+3]===255){if(a[i]<80)dark++;if(a[i]>200)light++;if(Math.abs(a[i]-b[i])>15)different++;}
 }
 assert.equal(a[3],0);assert.ok(dark>100&&light>100&&different>300);
 assert.match(bakedAssetUrl('ball','disco'),/disco\.webp\?v=0\.77\.114/);
 assert.match(readFileSync(new URL('../tools/ball_art.py',import.meta.url),'utf8'),/render_disco\.mjs/);
});