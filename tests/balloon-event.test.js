import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BALLOON_RADIUS,BALLOON_CHANCE,rollBalloonSites,balloonTravelDistance,planBalloon,balloonPose,balloonZonePoints} from '../src/balloon-event.js';
import {balloonLaunchSites,drawBalloonZone,groundAt,surfaceBelowBall} from '../src/world.js';
import {BaseballGame} from '../src/game.js';
import {BATTER_ASSETS,BatterSprites} from '../src/sprites.js';
import {initialSave} from '../src/logic.js';
test('thirty fixed clear balloon sites in six biomes; active sites are selected before launch',()=>{
 const sites=balloonLaunchSites();assert.equal(sites.length,30);
 assert.equal(new Set(sites.map(s=>s.biome)).size,6);
 assert.equal(new Set(sites.map(s=>s.id)).size,30);
 for(const biome of new Set(sites.map(s=>s.biome)))assert.ok(sites.filter(s=>s.biome===biome).length>=3,'missing biome coverage: '+biome);
 for(let i=0;i<sites.length;i++)for(let j=i+1;j<sites.length;j++)assert.ok(Math.hypot(sites[i].x-sites[j].x,sites[i].z-sites[j].z)>=65);
 assert.equal(rollBalloonSites(sites,()=>.50).length,0);
 assert.equal(rollBalloonSites(sites,()=>.499).length,30);
 assert.equal(BALLOON_CHANCE,.50);
 for(const site of sites)for(let radius=0;radius<=25;radius+=5)for(let k=0;k<32;k++){
  const x=site.x+radius*Math.cos(k*Math.PI/16),z=site.z+radius*Math.sin(k*Math.PI/16),g=groundAt(x,z);
  assert.ok(['grass','sand','snow'].includes(g.type));assert.ok(Math.abs(g.y-site.y)<=2.1);
  assert.ok(surfaceBelowBall({x,y:g.y+100,z}).y<=g.y+.1);
 }
});
test('magnetic circle has exactly 50m diameter, and landing is guaranteed inside an active circle',()=>{
 const site=rollBalloonSites(balloonLaunchSites(),()=>.1)[0],points=balloonZonePoints(site,groundAt);
 assert.equal(BALLOON_RADIUS,25);assert.equal(points.length,41);
 for(const p of points)assert.ok(Math.abs(Math.hypot(p.x-site.x,p.z-site.z)-25)<1e-8);
 const calls=[];drawBalloonZone({box(...a){calls.push(a)}},site);assert.equal(calls.length,40);
 for(const d of [0,24.999,25,25.001]){
  const x=site.x+d,z=site.z,y=groundAt(x,z).y+1.45;
  assert.equal(!!planBalloon({x,y,z},[site],groundAt),d<=25);
  assert.equal(!!planBalloon({x,y:y+4.99,z},[site],groundAt),d<=25);
  assert.equal(!!planBalloon({x,y:y+5,z},[site],groundAt),d<=25);
  assert.equal(planBalloon({x,y:y+5.01,z},[site],groundAt),null);
  assert.equal(planBalloon({x,y:y+8,z},[site],groundAt),null);
  assert.equal(planBalloon({x,y,z,balloonUsed:true},[site],groundAt),null);
  assert.equal(planBalloon({x,y,z},[],groundAt),null);
 }
});
test('weighted journeys reach 700 to 2500 meters forward and release the equipped ball once',()=>{
 assert.equal(balloonTravelDistance(0,0),700);assert.equal(balloonTravelDistance(.599,1),1000);
 assert.equal(balloonTravelDistance(.6,0),1000);assert.equal(balloonTravelDistance(.949,1),1500);
 assert.equal(balloonTravelDistance(.95,0),1500);assert.equal(balloonTravelDistance(.99,1),2500);
 for(const site of balloonLaunchSites())for(const tr of [.3,.7,.98])for(const dr of [0,.5,1]){
  const active={...site,tripRoll:tr,distanceRoll:dr,lateralRoll:.8},b={x:site.x,y:site.y+1.45,z:site.z};
  const p=planBalloon(b,[active],groundAt);assert.ok(p);let z=-Infinity;
  for(let i=0;i<=200;i++){const t=i*p.total/200,q=balloonPose(p,t);if(t>=p.capture)assert.ok(q.z>=z-1e-8);z=q.z;assert.ok(Object.values(q.ball).every(Number.isFinite));}
  assert.ok(p.endZ-b.z>=700&&p.endZ-b.z<=2500);assert.equal(balloonPose(p,p.total).done,true);
 }
 const site=rollBalloonSites(balloonLaunchSites(),()=>.1)[0],g=Object.create(BaseballGame.prototype),save=initialSave();save.equippedBall='tuerca';
 Object.assign(g,{state:'flight',save,clock:50,balloonSites:[site],ball:{x:site.x,y:site.y+1.45,z:site.z,vx:3,vy:-2,vz:6},endFlightHold(){},toast(){}});
 assert.equal(g.tryBalloonCapture(),true);assert.equal(g.state,'balloon');const plan=g.ball.balloonPlan;
 g.advanceBalloon(plan.total/2);assert.equal(g.state,'balloon');
 g.advanceBalloon(plan.total);assert.equal(g.state,'flight');assert.equal(g.ball.balloonUsed,true);assert.equal(g.ball.balloonPlan,undefined);
 assert.ok(g.ball.z>=site.z+700&&g.ball.vy<0&&g.ball.vz>0);assert.equal(g.save.equippedBall,'tuerca');assert.equal(g.ball.spin.frozen,false);assert.equal(g.tryBalloonCapture(),false);
});
test('original approved transparent balloon art is included and cached',()=>{
 const data=readFileSync(new URL('../assets/environment/balloon-premium.webp',import.meta.url));
 assert.equal(data.length,89758);assert.equal(data.toString('ascii',8,12),'WEBP');
 assert.equal(createHash('sha1').update('blob '+data.length+String.fromCharCode(0)).update(data).digest('hex'),'b8ab2f6b5f589f7c914bef6af1e755bd07905c20');
 assert.match(BATTER_ASSETS.balloon,/balloon-premium\.webp/);
 assert.ok(readFileSync(new URL('../sw.js',import.meta.url),'utf8').includes(BATTER_ASSETS.balloon));
});

test('balloon hunter doubles appearance probability and increases exact visible radius by 50 percent',()=>{
 const sites=balloonLaunchSites(37.5);assert.equal(sites.length,30);
 assert.equal(new Set(sites.map(s=>s.biome)).size,6);
 assert.equal(new Set(sites.map(s=>s.id)).size,30);
 assert.equal(rollBalloonSites(sites,()=>.999,2).length,sites.length);
 assert.equal(rollBalloonSites(sites,()=>.50,2).length,sites.length);
 assert.equal(rollBalloonSites(sites,()=>.50).length,0);
 for(const site of sites){assert.equal(site.radius,37.5);const active={...site,tripRoll:.2,distanceRoll:.5,lateralRoll:.5};
  for(const p of balloonZonePoints(site,groundAt))assert.ok(Math.abs(Math.hypot(p.x-site.x,p.z-site.z)-37.5)<1e-8);
  for(const d of [25.01,37.49,37.51]){const x=site.x+d,z=site.z,y=groundAt(x,z).y+1.45;assert.equal(!!planBalloon({x,y,z},[active],groundAt),d<=37.5);}
 }
 assert.equal(balloonLaunchSites().length,30);
});

test('a low airborne pass triggers capture through the actual simulation step',()=>{
 const site=rollBalloonSites(balloonLaunchSites(),()=>.1)[0],g=Object.create(BaseballGame.prototype);
 Object.assign(g,{state:'flight',save:initialSave(),clock:1,balloonSites:[site],ball:{x:site.x,y:site.y+1.45+3,z:site.z,vx:0,vy:-2,vz:3,maxZ:site.z,bounces:0},endFlightHold(){},toast(){}});
 g.simulateStep(1/120);assert.equal(g.state,'balloon');assert.ok(g.ball.balloonPlan);
});
