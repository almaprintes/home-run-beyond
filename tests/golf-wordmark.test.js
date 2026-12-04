import test from 'node:test';
import assert from 'node:assert/strict';
import {shadeGolfSphere,golfCameraSpin} from '../src/sprites.js';
import {bakedAssetUrl} from '../src/baked-assets.js';
import {readFileSync} from 'node:fs';
test('approved golf wordmark is present and only on the front hemisphere',()=>{
 const n=96,a=new Uint8ClampedArray(n*n*4),b=new Uint8ClampedArray(a.length);
 const s={orientation:[0,0,0,1]};
 shadeGolfSphere(s,[0,0,6],[0,0,0],a,n);
 shadeGolfSphere({orientation:[0,1,0,0]},[0,0,6],[0,0,0],b,n);
 const dark=f=>{let count=0;for(let i=0;i<f.length;i+=4)if(f[i+3]===255&&f[i]<70&&f[i+1]<90)count++;return count;};
 assert.ok(dark(a)>50);assert.equal(dark(b),0);
 assert.deepEqual(a.filter((_,i)=>i%4===3),b.filter((_,i)=>i%4===3));
 assert.equal(bakedAssetUrl('ball','golf'),'./assets/baked/balls/golf.webp?v=0.77.219');
 assert.deepEqual(readFileSync(new URL('../assets/approved/balls/golf.webp',import.meta.url)),readFileSync(new URL('../assets/baked/balls/golf.webp',import.meta.url)));
});
test('golf logo faces camera upright through complete orbit, without changing physics spin',()=>{
 const n=96,base={orientation:[.6,0,0,.8],visualOrientation:[.6,0,0,.8]},before=JSON.stringify(base);
 const a=new Uint8ClampedArray(n*n*4),b=new Uint8ClampedArray(a.length);
 shadeGolfSphere(golfCameraSpin(base,[0,2,6],[0,0,0]),[0,2,6],[0,0,0],a,n);
 for(let j=0;j<=16;j++){
  const t=j*Math.PI/8,cam=[6*Math.sin(t),2,6*Math.cos(t)];
  const spin=golfCameraSpin(base,cam,[0,0,0]);shadeGolfSphere(spin,cam,[0,0,0],b,n);
  let error=0;for(let i=0;i<a.length;i++)error+=Math.abs(a[i]-b[i]);
  assert.ok(error/a.length<1.5,'orbit wordmark must not turn sideways');
 }
 assert.equal(JSON.stringify(base),before);
});
