import test from 'node:test';
import assert from 'node:assert/strict';
import {ballSpriteDiameter,ballShadowOpacity,ballImpactOpacity,ballShadowGeometry,ballGroundedScreenY,ballBounceCompression} from '../src/ball-visuals.js';
import {buildingAt,surfaceBelowBall,groundAt} from '../src/world.js';
import {readFileSync} from 'node:fs';

test('la pelota nunca se convierte en una esfera gigante al volver hacia cámara',()=>{
 const sizes=[0,1,5,15,35,80,300,1200,100000].map(v=>ballSpriteDiameter(v,390));
 assert.ok(sizes.every(s=>s>=16&&s<=46));
 assert.ok(sizes.every((s,i)=>i===0||s>=sizes[i-1]));
 assert.ok(ballSpriteDiameter(10000,430)<=46);
 assert.ok(ballSpriteDiameter(200,320)<=46);
 assert.ok(ballSpriteDiameter(Infinity)<=46);
});

test('sombra se desvanece con la altura y destello de golpe es temporal',()=>{
 assert.ok(ballShadowOpacity(1)>ballShadowOpacity(20));
 assert.ok(ballShadowOpacity(20)>ballShadowOpacity(200));
 assert.ok(ballImpactOpacity(0)>ballImpactOpacity(.2));
 assert.equal(ballImpactOpacity(.4),0);
 assert.equal(ballImpactOpacity(-1),0);
});

test('la sombra usa el tejado cuando la pelota vuela encima de un edificio',()=>{
 let building=null;
 for(let j=0;j<=24&&!building;j++)for(let i=-5;i<=5&&!building;i++)building=buildingAt(i,j);
 assert.ok(building);
 const b=building,x=b.x+b.w*.33,z=b.z;
 const surface=surfaceBelowBall({x,y:b.h+12,z});
 assert.equal(surface.type,'roof');
 assert.ok(Math.abs(surface.y-(b.h+1.4))<.02);
 const floor=surfaceBelowBall({x,y:1.5,z});
 assert.ok(floor.y<=surface.y);
 const grass=surfaceBelowBall({x:999,y:60,z:60});
 assert.equal(grass.type,groundAt(999,60).type);
});

test('el sprite dibuja sombra, estela tenue y anillo de contacto sin alterar físicas',()=>{
 const code=readFileSync(new URL('../src/sprites.js',import.meta.url),'utf8');
 const game=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
 assert.match(code,/const normalSize=ballSpriteDiameter\(radiusPx,width\)/);
 assert.ok(code.includes("const showcase=game.save?.equippedBall==='golf'&&game.state==='orbit'"),'only golf final orbit has a cosmetic size exception');
 assert.match(code,/const surface=surfaceBelowBall\(b\)/);
 assert.doesNotMatch(code,/const impact=ballImpactOpacity\(b\.impactAge\)/);
 assert.doesNotMatch(code,/createLinearGradient/);
 assert.match(game,/b\.impactAge=0/);
 assert.doesNotMatch(code,/Math\.min\(118/);
});

test('shadow follows visible diameter, never oversized and only slightly expands with height',()=>{
 for(const d of [16,22,32,46]){
  for(const h of [0,1.45,20,200]){
   const s=ballShadowGeometry(d,h);
   assert.ok(2*s.rx>=.70*d&&2*s.rx<=.80*d);
   assert.ok(s.ry/s.rx>=.35&&s.ry/s.rx<=.45);
   assert.ok(s.blur<=4);
  }
 }
 assert.ok(ballShadowOpacity(0)<=.26);
 const code=readFileSync(new URL('../src/sprites.js',import.meta.url),'utf8');
 assert.match(code,/ballShadowGeometry\(size,altitude\)/);
});

test('contact uses the visible lower edge at every sprite size and compression',()=>{
 for(const size of [16,28,46])for(const radius of [.47,.5])for(const bounce of [0,1]){
  const y=ballGroundedScreenY(640,700,size,0,bounce,radius);
  assert.ok(Math.abs(y+size*radius*(1-.11*bounce)-700)<1e-9);
 }
 assert.equal(ballGroundedScreenY(640,700,40,3),640);
 assert.equal(ballGroundedScreenY(640,700,40,-1),640);
 const mid=ballGroundedScreenY(640,700,40,1.5);
 assert.ok(mid>640&&mid<680);
 const code=readFileSync(new URL('../src/sprites.js',import.meta.url),'utf8');
 assert.match(code,/const groundedY=diameter=>!support\?p\.y:item\.design==='nut'/);
 assert.match(code,/const visualY=groundedY\(size\),drawnY=departureSize===size\?visualY:groundedY\(departureSize\)/);
 assert.match(code,/ctx\.translate\(p\.x,visualY\)/);
});

test('only compliant balls squash on impact; all rigid balls remain undeformed',()=>{
 for(const id of ['classic','sky','sun','mint','lilac','negra','dorada','rosa','arcoiris','luna','tierra','marte','saturno','billar8','golf','sandia','naranja','meteorito','disco','bomba','calabaza','bolos','dado','caramelo','cristal','future_skin']){
  for(const b of [0,.1,.5,1,2])assert.equal(ballBounceCompression(id,b),0,id);
 }
 for(const id of ['playa','sol'])assert.equal(ballBounceCompression(id,1),1);
 for(const id of ['futbol','tenis','ojo','donut','nieve']){
  const b=ballBounceCompression(id,1);assert.ok(b>0&&b<1,id);
  assert.equal(ballBounceCompression(id,.5),b*.5);
 }
 for(const id of ['playa','sol','futbol'])for(const state of ['rest','orbit'])assert.equal(ballBounceCompression(id,1,state),0);
 assert.equal(ballBounceCompression('playa',NaN),0);
 const code=readFileSync(new URL('../src/sprites.js',import.meta.url),'utf8');
 assert.match(code,/const bounce=ballBounceCompression\(item.id,b.bounceVisual\|\|0,game.state\)/);
 assert.match(code,/ballGroundedScreenY\(p\.y,support\.y,diameter,clearance,bounce,visibleRadius\)/);
 assert.match(code,/nutGroundedScreenY\(p\.y,support\.y,diameter,clearance,b\.spin,camera,target,/);
 assert.match(code,/if\(bounce\)ctx.scale\(1\+\.08\*bounce,1-\.11\*bounce\)/);
});
