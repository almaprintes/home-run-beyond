import test from 'node:test';
import assert from 'node:assert/strict';
import {shadeGolfSphere,golfPrintAngle} from '../src/sprites.js';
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
test('final orbit only turns visible printing in place, never the sphere or hidden logo',()=>{
 const n=96,base={orientation:[0,0,Math.sin(.6),Math.cos(.6)]},before=JSON.stringify(base);
 const a=new Uint8ClampedArray(n*n*4),b=new Uint8ClampedArray(a.length);
 assert.ok(Math.abs(golfPrintAngle(base,[0,0,6],[0,0,0],1)+1.2)<1e-6);
 assert.equal(golfPrintAngle(base,[0,0,6],[0,0,0],0),0);
 for(let j=0;j<=16;j++){
  const t=j*Math.PI/8,cam=[6*Math.sin(t),2,6*Math.cos(t)];
  shadeGolfSphere(base,cam,[0,0,0],a,n,0);
  shadeGolfSphere(base,cam,[0,0,0],b,n,1);
  assert.deepEqual(a.filter((_,i)=>i%4===3),b.filter((_,i)=>i%4===3));
  if(cam[2]<=0)assert.deepEqual(a,b,'hidden print cannot be pulled toward camera');

 }
 // For a frontal camera the screen radius equals the local print radius.
 // Elevated orbit views shift the projected decal, so the former screen-space
 // bound was incorrect. Check the exact frontal footprint independently.
 shadeGolfSphere(base,[0,0,6],[0,0,0],a,n,0);
 shadeGolfSphere(base,[0,0,6],[0,0,0],b,n,1);
 assert.notDeepEqual(a,b,'visible printing actually turns');
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  if(Math.hypot((x+.5)*2/n-1,(y+.5)*2/n-1)>.70){
   const i=(y*n+x)*4;assert.deepEqual(a.slice(i,i+4),b.slice(i,i+4));
  }
 }

 assert.equal(JSON.stringify(base),before);
 // Logo pointing into the ground cannot be lifted into sight.
 const down={orientation:[Math.SQRT1_2,0,0,Math.SQRT1_2]};
 assert.equal(golfPrintAngle(down,[0,4,0],[0,0,0],1),0);
 const code=readFileSync(new URL('../src/sprites.js',import.meta.url),'utf8');
 assert.ok(code.includes('const size=ballSpriteDiameter(radiusPx,width);'));
 assert.ok(!code.includes('golfCameraSpin'));
 assert.ok(!code.includes('const showcase='));
});
