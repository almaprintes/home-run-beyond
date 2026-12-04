import {WORLD_RENDER_ORDER} from '../src/engine.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {championFigureMesh} from '../src/champion-figure.js';
import {RIVER_START,RIVER_END,RIVER_CENTER,RIVER_HALF_WIDTH,riverBanks,riverAt,groundAt,drawTerrain,farSolidProps,traceFarSolidCollision,farSolidObscuresPoint,surfaceBelowBall,dryDecorSites} from '../src/world.js';
import {WORLD_CENTER_X} from '../src/biomes.js';
test('champion has the reference silhouette, closed front/back geometry and an actual WebP texture',()=>{
 const mesh=championFigureMesh();assert.ok(mesh.length>100000&&mesh.length%18===0);
 let minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity,front=0,back=0;
 for(let i=0;i<mesh.length;i+=6){assert.ok(mesh.slice(i,i+6).every(Number.isFinite));minY=Math.min(minY,mesh[i+1]);maxY=Math.max(maxY,mesh[i+1]);minZ=Math.min(minZ,mesh[i+2]);maxZ=Math.max(maxZ,mesh[i+2]);if(mesh[i+5]<-.2)front++;if(mesh[i+5]>.2)back++;}
 assert.ok(minY-.1<=2.26&&maxY>15&&minZ<-1&&maxZ>.8&&front>1000&&back>1000);
 const texture=readFileSync(new URL('../assets/environment/champion-bronze.webp',import.meta.url));
 assert.equal(texture.toString('ascii',8,12),'WEBP');
 const engine=readFileSync(new URL('../src/engine.js',import.meta.url),'utf8');
 assert.match(engine,/championFigure:championFigureMesh\(\)/);
 assert.ok(WORLD_RENDER_ORDER.includes('championFigure'));
 assert.match(engine,/const order=WORLD_RENDER_ORDER;/);
});
test('river has variable banks and matching physical and drawn water surfaces',()=>{
 assert.equal(RIVER_END-RIVER_START,226);assert.equal(RIVER_HALF_WIDTH*2,600);
 for(const x of [WORLD_CENTER_X-276,WORLD_CENTER_X-100,WORLD_CENTER_X+50]){const [a,b]=riverBanks(x);assert.equal(groundAt(x,(a+b)/2).type,'water');assert.equal(riverAt(a-1,x),false);assert.equal(riverAt(b+1,x),false);}
 assert.equal(riverAt(RIVER_END+1,WORLD_CENTER_X-100),false);assert.equal(riverAt(RIVER_START-1),false);assert.equal(riverAt(RIVER_CENTER,WORLD_CENTER_X+281),false);
 const calls=[],r={field(){},box(){},add(...a){calls.push(a)},ball(){},pole(){},cone(){},setLayer(){},setMaterial(){}};
 drawTerrain(r,RIVER_CENTER,0,60,0,null);
 assert.equal(calls.filter(a=>a[0]==='riverWater'&&a[11]==='water').length,1);
 assert.equal(calls.filter(a=>a[0]==='riverShore'&&a[11]==='dirt').length,1);
 assert.equal(calls.filter(a=>a[0]==='riverValley'&&a[11]==='grass').length,1);
});
test('rocks, ice and port blocks have swept rotated collision boxes and block sight',()=>{
 let checked=0;
 for(let j=36;j<1200;j++)for(const p of farSolidProps(j)){
  const dry=p.kind.startsWith('far-dry-');if(j%3!==0&&!dry)continue;
  // Close-range face test for every clustered prop; retain long rays for existing scenery.
  const c=Math.cos(p.ry),s=Math.sin(p.ry),distance=p.w/2+(dry?1.7:12);
  const a={x:p.x-c*distance,y:p.y,z:p.z+s*distance},b={x:p.x,y:p.y,z:p.z};
  const hit=traceFarSolidCollision(a,b);
  assert.ok(hit,p.kind+' '+p.z);assert.ok(hit.kind.startsWith('far-'));
  assert.ok(hit.normal.x*c-hit.normal.z*s<-.99);
  assert.ok(farSolidObscuresPoint([a.x,a.y,a.z],b));
  assert.ok(surfaceBelowBall({...b,y:p.y+p.h/2+4}).y>=p.y+p.h/2-1e-6);
  checked++;
 }
 assert.ok(checked>50);
});

test('a clustered rockery returns the first intervening rock, not the intended target behind it',()=>{
 const site=dryDecorSites().find(p=>p.kind==='rockery'),j=Math.floor(site.z/40);
 const rocks=[j-1,j,j+1].flatMap(farSolidProps).filter(p=>p.kind==='far-dry-rock').sort((a,b)=>a.x-b.x);
 assert.equal(rocks.length,3);
 const [near,far]=rocks,c=Math.cos(far.ry),s=Math.sin(far.ry),d=far.w/2+12;
 const a={x:far.x-c*d,y:far.y,z:far.z+s*d},b={x:far.x,y:far.y,z:far.z};
 const hit=traceFarSolidCollision(a,b);assert.ok(hit);assert.equal(hit.kind,'far-dry-rock');
 assert.ok(hit.normal.x*Math.cos(near.ry)-hit.normal.z*Math.sin(near.ry)<-.99);
 assert.ok(hit.t<(12-1.45)/d,'first rock must intercept before the target');
});
