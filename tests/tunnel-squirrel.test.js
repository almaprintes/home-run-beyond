import test from 'node:test';
import assert from 'node:assert/strict';
import {planTunnelSquirrel,tryTunnelSquirrel,inspectTunnelSquirrel,squirrelZonePoints,drawTunnelSquirrelZone,squirrelDiagnosticText,SQUIRREL_RADIUS,SQUIRREL_MAX_ELIGIBLE_ATTEMPTS,tunnelSquirrelPose,drawTunnelSquirrel,groundAt} from '../src/world.js';
import {WORLD_CENTER_X,WORLD_HALF_WIDTH} from '../src/biomes.js';
import {tunnelId,TUNNEL_REWARD} from '../src/tunnel-challenge.js';
import {BaseballGame} from '../src/game.js';
import {initialSave,sanitizeSave,settleShot} from '../src/logic.js';
function sample(side=1){const edge=WORLD_CENTER_X+side*WORLD_HALF_WIDTH,x=edge-side*12,z=665;return {x,y:groundAt(x,z).y+1.45,z,vx:0,vy:0,vz:0};}
test('exactly thirty-three percent of eligible red tunnel stops, one draw, never for a green tunnel',()=>{
 for(const side of [-1,1]){
  const b=sample(side),id=tunnelId(665,side);let n=0,calls=0;
  for(let i=0;i<100;i++)if(planTunnelSquirrel(b,[],()=>{calls++;return (i+.5)/100}))n++;
  assert.equal(calls,100);assert.equal(n,33);
  assert.equal(planTunnelSquirrel(b,[id],()=>{throw Error('green must not roll')}),null);
  assert.equal(planTunnelSquirrel({...b,x:0},[],()=>0),null);
  assert.equal(planTunnelSquirrel({...b,y:20},[],()=>0),null);
  assert.equal(planTunnelSquirrel({...b,waterState:{}},[],()=>0),null);
 }
});
test('approach, pickup and delivery occur in order, and reward is credited once without changing distance',()=>{
 const b=sample(),p=planTunnelSquirrel(b,[],()=>0);assert.ok(p);
 assert.equal(tunnelSquirrelPose(p,0).phase,'approach');
 assert.equal(tunnelSquirrelPose(p,p.approach+.1).phase,'pickup');
 assert.equal(tunnelSquirrelPose(p,p.total-.1).phase,'carry');
 assert.equal(tunnelSquirrelPose(p,p.total).done,true);
 const shapes=[];drawTunnelSquirrel({add(...a){shapes.push(a)}},tunnelSquirrelPose(p,.3));assert.ok(shapes.length>18);
 const g=Object.create(BaseballGame.prototype),save=initialSave(),start=save.coins;
 Object.assign(g,{state:'squirrel',ball:{...b,squirrelPlan:p,squirrelLandingZ:b.z,squirrelChecked:true},save});
 let finishes=0;g.finishShot=()=>{finishes++;assert.equal(g.state,'flight');const r=settleShot(save,g.ball.squirrelLandingZ,{tunnels:[g.ball.tunnelEntry.id]});assert.equal(r.tunnelCoins,TUNNEL_REWARD);assert.equal(r.meters,b.z);g.state='rest';};
 g.advanceTunnelSquirrel(p.total/2);assert.equal(save.coins,start);assert.equal(finishes,0);
 g.advanceTunnelSquirrel(p.total);g.advanceTunnelSquirrel(1);assert.equal(finishes,1);assert.equal(g.ball.squirrelAssisted,true);
 assert.equal(save.completedTunnels.includes(p.id),true);assert.equal(settleShot(save,0,{tunnels:[p.id]}).coins,0);
});

test('real finishShot presents result immediately after squirrel delivery without orbit',()=>{
 const oldDocument=globalThis.document,oldRandom=Math.random,els=new Map();
 globalThis.document={getElementById(id){if(!els.has(id))els.set(id,{hidden:true,textContent:'',classList:{add(){},remove(){}}});return els.get(id)}};
 Math.random=()=>0;
 try{
  const b={...sample(),z:669};b.y=groundAt(b.x,b.z).y+1.45;b.maxZ=710;b.hitGulls=new Set(['gull1','gull2']);b.hitCars=new Set(['car1']);b.encounters={gull:true};
  const g=Object.create(BaseballGame.prototype),save=initialSave();
  Object.assign(g,{state:'flight',save,ball:b,brokenWindows:new Set(['glass1','glass2']),camera:[b.x-15,18,b.z-20],target:[b.x,2,b.z],pendingShot:{quality:'good'},clearTransientToast(){},clearEncounterReward(){},renderEncounterRewards(){},showDiscoveries(){},drawUI(){},toast(){},audio:{cash(){},record(){}},persist(){this.writes=(this.writes||0)+1}});
  let presented=0,deliveredReward;
  g.presentShotResult=function(){presented++;deliveredReward=this.pendingResult.reward;return BaseballGame.prototype.presentShotResult.call(this);};
  assert.equal(save.cinematicCamera,true);
  g.finishShot();assert.equal(g.state,'squirrel');assert.equal(save.shots,0);assert.equal(save.completedTunnels.length,0);assert.equal(presented,0);
  assert.ok(!g.shotOrbit);const p=b.squirrelPlan;
  g.advanceTunnelSquirrel(p.total/2);assert.equal(save.shots,0);assert.equal(presented,0);
  g.advanceTunnelSquirrel(p.total);assert.equal(g.state,'rest');assert.equal(save.shots,1);assert.equal(g.writes,1);assert.equal(presented,1);
  assert.ok(!g.shotOrbit);assert.equal(g.pendingResult,null);assert.equal(els.get('result').hidden,false);assert.equal(els.get('orbit-skip').hidden,true);
  assert.match(els.get('reward-note').textContent,/ARDILLA CONSIGUIÓ EL TÚNEL/);
  assert.equal(deliveredReward.tunnelCoins,2500);assert.equal(deliveredReward.meters,669);
  assert.equal(deliveredReward.gullCount,2);assert.equal(deliveredReward.carCount,1);assert.equal(deliveredReward.glassCount,2);assert.equal(save.best,669);assert.equal(save.totalMeters,669);
  g.completeShotOrbit();g.advanceTunnelSquirrel(1);g.finishShot();assert.equal(g.state,'rest');assert.equal(save.shots,1);assert.equal(g.writes,1);assert.equal(presented,1);
 }finally{Math.random=oldRandom;if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;}
});

test('invalid or incomplete ball coordinates never trigger a squirrel or consume a random roll',()=>{
 const b=sample(),random=()=>{throw Error('invalid position must not roll')};
 for(const k of ['x','y','z'])for(const v of [undefined,NaN,Infinity,-Infinity,null])assert.equal(planTunnelSquirrel({...b,[k]:v},[],random),null);
 assert.equal(planTunnelSquirrel({z:45,maxZ:45,encounters:{}},[],random),null);
});

test('unlucky player is guaranteed a squirrel by the tenth eligible stop, even after reloading',()=>{
 let save=initialSave(),calls=0;const b=sample(),random=()=>{calls++;return .99};
 for(let i=1;i<SQUIRREL_MAX_ELIGIBLE_ATTEMPTS;i++){
  assert.equal(tryTunnelSquirrel(b,save,random),null);assert.equal(save.squirrelMisses,i);
  save=sanitizeSave(JSON.parse(JSON.stringify(save)));
 }
 const p=tryTunnelSquirrel(b,save,random);assert.ok(p);assert.equal(calls,10);assert.equal(save.squirrelMisses,0);
 assert.equal(tryTunnelSquirrel(b,save,random),null);assert.equal(save.squirrelMisses,1);
 assert.ok(tryTunnelSquirrel(b,save,()=>.05));assert.equal(save.squirrelMisses,0);
});
test('ineligible stops do not consume a chance or progress the squirrel guarantee',()=>{
 const b=sample(),save=initialSave();save.squirrelMisses=9;
 const noRoll=()=>{throw Error('ineligible stop must not draw')};
 assert.equal(tryTunnelSquirrel({...b,x:0},save,noRoll),null);
 assert.equal(tryTunnelSquirrel({...b,y:20},save,noRoll),null);
 assert.equal(tryTunnelSquirrel({...b,waterState:{}},save,noRoll),null);
 assert.equal(tryTunnelSquirrel({...b,x:undefined},save,noRoll),null);
 save.completedTunnels.push(tunnelId(665,1));
 assert.equal(tryTunnelSquirrel(b,save,noRoll),null);
 assert.equal(save.squirrelMisses,9);
 assert.ok(tryTunnelSquirrel(sample(-1),save,()=>.99));
 assert.equal(save.squirrelMisses,0);
 assert.equal(sanitizeSave({squirrelMisses:999}).squirrelMisses,9);
 assert.equal(sanitizeSave({}).squirrelMisses,0);
});

import {squirrelSpriteFrame,SQUIRREL_CELL,BATTER_ASSETS} from '../src/sprites.js';
import {readFileSync} from 'node:fs';
test('premium squirrel atlas is cached and includes independent run, sniff, grip and escape poses',()=>{
 const asset=readFileSync(new URL('../assets/environment/squirrel-premium.webp',import.meta.url));
 assert.equal(asset.length,71064);assert.equal(asset.toString('ascii',0,4),'RIFF');assert.equal(asset.toString('ascii',8,12),'WEBP');
 assert.equal(SQUIRREL_CELL,144);assert.match(BATTER_ASSETS.squirrel,/squirrel-premium\.webp/);
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');assert.ok(sw.includes(BATTER_ASSETS.squirrel));
 const p=planTunnelSquirrel(sample(),[],()=>0);
 const frames=Array.from({length:Math.ceil(p.total*120)},(_,i)=>squirrelSpriteFrame(tunnelSquirrelPose(p,i/120)));
 for(const i of [0,1,2,3,4,5,6,7,8,9,10,11])assert.ok(frames.includes(i),'frame '+i);
 const sniff=tunnelSquirrelPose(p,p.approach+.65);assert.equal(sniff.stage,'sniff');assert.equal(sniff.lift,0);assert.deepEqual(sniff.ball,p.landing);
 const grip=tunnelSquirrelPose(p,p.approach+1.5);assert.ok(grip.lift>0);
 const carry=tunnelSquirrelPose(p,p.approach+p.pickup+.2);assert.equal(carry.stage,'escape');assert.equal(carry.lift,1);
 assert.ok(p.pickup>1.5);assert.equal(tunnelSquirrelPose(p,p.total).done,true);
});

test('visible semicircle has exactly the same 30 m radius as the eligibility check on both sides',()=>{
 for(const side of [-1,1]){
  const b=sample(side),edge=WORLD_CENTER_X+side*WORLD_HALF_WIDTH,pts=squirrelZonePoints(665,side);
  assert.equal(pts.length,37);
  for(const p of pts){assert.ok(Math.abs(Math.hypot(p.x-edge,p.z-665)-SQUIRREL_RADIUS)<1e-8);assert.ok((p.x-edge)*side<1e-8);assert.ok(p.y>groundAt(p.x,p.z).y);}
  const draws=[];drawTunnelSquirrelZone({box(...args){draws.push(args)}},665,side);assert.equal(draws.length,36);
  const outside={...b,x:edge-side*30.01};outside.y=groundAt(outside.x,outside.z).y+1.45;
  assert.equal(inspectTunnelSquirrel(outside).reason,'outside');
  const inside={...b,x:edge-side*29.99};inside.y=groundAt(inside.x,inside.z).y+1.45;
  assert.ok(inspectTunnelSquirrel(inside).distance<SQUIRREL_RADIUS);
  assert.equal(inspectTunnelSquirrel(b,[tunnelId(665,side)]).reason,'completed');
 }
});
test('diagnostic reports the actual single draw and persistent eligible attempt count',()=>{
 const b=sample(),save=initialSave();let d,calls=0;
 const report=x=>{d=x;};
 assert.equal(tryTunnelSquirrel(b,save,()=>{calls++;return .99},report),null);
 assert.equal(calls,1);assert.equal(d.reason,'miss');assert.equal(d.attempt,1);assert.equal(d.remaining,9);
 assert.match(squirrelDiagnosticText(d),/SÍ.*INTENTO 1\/10/);
 assert.equal(tryTunnelSquirrel({...b,x:0},save,()=>{throw Error('no draw')},report),null);
 assert.equal(d.reason,'outside');assert.equal(save.squirrelMisses,1);assert.match(squirrelDiagnosticText(d),/NO.*FUERA/);
 save.squirrelMisses=9;assert.ok(tryTunnelSquirrel(b,save,()=>.99,report));assert.equal(d.reason,'found');assert.equal(d.attempt,10);assert.equal(save.squirrelMisses,0);
 assert.match(squirrelDiagnosticText(d),/¡ARDILLA!/);
});

test('temporary squirrel distance notice is absent from the game HUD',()=>{
 for(const path of ['../index.html','../style.css','../src/game.js']){
  const source=readFileSync(new URL(path,import.meta.url),'utf8');
  assert.doesNotMatch(source,/squirrel-debug|squirrelDiagnosticAt/);
 }
 assert.equal(SQUIRREL_RADIUS,30);
});
