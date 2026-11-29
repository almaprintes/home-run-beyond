import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {championFigureMesh} from '../src/champion-figure.js';
import {RIVER_START,RIVER_END,RIVER_CENTER,RIVER_HALF_WIDTH,riverBanks,riverAt,groundAt,drawTerrain,farSolidProps,traceFarSolidCollision,farSolidObscuresPoint,surfaceBelowBall} from '../src/world.js';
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
 assert.match(engine,/const order=\[[^\]]*'championFigure'/);
});
test('river has variable banks and matching physical and drawn water surfaces',()=>{
 assert.equal(RIVER_END-RIVER_START,226);assert.equal(RIVER_HALF_WIDTH*2,560);
 for(const x of [WORLD_CENTER_X-276,WORLD_CENTER_X,WORLD_CENTER_X+276]){const [a,b]=riverBanks(x);assert.equal(groundAt(x,(a+b)/2).type,'water');assert.equal(riverAt(a-1,x),false);assert.equal(riverAt(b+1,x),false);}
 assert.equal(riverAt(RIVER_END+1),false);assert.equal(riverAt(RIVER_START-1),false);assert.equal(riverAt(RIVER_CENTER,WORLD_CENTER_X+281),false);
 const calls=[],r={field(...a){calls.push(a)},box(){},add(){},ball(){},pole(){},cone(){},setLayer(){},setMaterial(){}};
 drawTerrain(r,RIVER_CENTER,0,60,0,null);
 const water=calls.filter(a=>a[7]==='water');
 assert.equal(water.length,70);assert.ok(new Set(water.map(a=>a[4])).size>10);for(const a of water){const [lo,hi]=riverBanks(a[0]);assert.ok(Math.abs(a[2]-(lo+hi)/2)<1e-8);assert.ok(Math.abs(a[4]-(hi-lo))<1e-8);assert.equal(groundAt(a[0],a[2]).type,'water');}
});
test('rocks, ice and port blocks have swept rotated collision boxes and block sight',()=>{
 let checked=0;
 for(let j=36;j<1200;j+=3)for(const p of farSolidProps(j)){
  const c=Math.cos(p.ry),s=Math.sin(p.ry),distance=p.w/2+12;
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
