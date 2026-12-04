import test from 'node:test';
import assert from 'node:assert/strict';
import {shadeGolfSphere} from '../src/sprites.js';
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
test('golf print is fixed to physical spin for every camera angle, with no final orbit override',()=>{
 const n=96,spin={orientation:[0,0,Math.sin(.6),Math.cos(.6)]},before=JSON.stringify(spin);
 const a=new Uint8ClampedArray(n*n*4),b=new Uint8ClampedArray(a.length);
 const target=[0,0,0],front=[0,0,6],back=[0,0,-6];
 shadeGolfSphere(spin,front,target,a,n);
 shadeGolfSphere(spin,back,target,b,n);
 const dark=f=>{let count=0;for(let i=0;i<f.length;i+=4)if(f[i+3]===255&&f[i]<70&&f[i+1]<90)count++;return count;};
 assert.ok(dark(a)>50);assert.equal(dark(b),0);
 const start=a.slice();
 for(let j=0;j<=16;j++){
  const t=j*Math.PI/8,cam=[6*Math.sin(t),2,6*Math.cos(t)];
  shadeGolfSphere(spin,cam,target,a,n);
  shadeGolfSphere(spin,cam,target,b,n);
  assert.deepEqual(a,b);
 }
 shadeGolfSphere(spin,front,target,a,n);
 assert.deepEqual(a,start,'orbit cannot change the final orientation');
 assert.equal(JSON.stringify(spin),before);
 const code=readFileSync(new URL('../src/sprites.js',import.meta.url),'utf8');
 const branch=code.slice(code.indexOf("if(item.id==='golf'&&camera"),code.indexOf("if(item.id==='caramelo'&&camera"));
 assert.ok(branch.includes('drawSpinningBaseball(ctx,image,size,spin||'));
 assert.doesNotMatch(branch,/orbit|rest|game.state|visualOrientation/);
 assert.ok(code.includes('const ink=golfInk(ox,oy,oz);'));
 assert.ok(code.includes('const size=ballSpriteDiameter(radiusPx,width);'));
 assert.doesNotMatch(code,/golfCameraSpin|golfPrintAngle|golfPrintBlend|const showcase=/);
 assert.ok(code.includes("if(item.id==='ojo'&&camera&&target)"));
 assert.ok(code.includes('eyeSpin={...eyeSpin,visualOrientation:mix.map(v=>v/n)}'));
});
