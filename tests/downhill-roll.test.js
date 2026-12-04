import test from 'node:test';
import assert from 'node:assert/strict';
import {BaseballGame,terrainSlopeAt,terrainRollAcceleration,slowSlopeResistance,groundRollRetention,STEEP_GRADE,BEACH_STEEP_GRADE,terrainContactNormal,terrainBounceVelocity} from '../src/game.js';
import {groundAt,riverBanks,surfaceBelowBall,traceFarSolidCollision} from '../src/world.js';
import {forwardDistance,BALL_STYLES} from '../src/logic.js';
import {ballShapeProfile} from '../src/ball-shapes.js';
function game(x,z,vx=0,vz=0){
 const g=Object.create(BaseballGame.prototype),y=groundAt(x,z).y+1.45;
 Object.assign(g,{state:'flight',ball:{x,y,z,vx,vy:0,vz,bounces:0,maxZ:z},simElapsed:0,save:{reducedEffects:true},audio:{impact(){}}});
 g.finishShot=()=>{g.state='rest'};return g;
}
function step(g,seconds,dt){for(let i=0;i<Math.ceil(seconds/dt)&&g.state==='flight';i++)g.simulateStep(dt);}
function hill(){
 for(let z=2250;z<3500;z+=5)for(let x=-35;x<=35;x+=5){
  const ground=groundAt(x,z),a=terrainRollAcceleration(x,z,ground);
  if(ground.type!=='grass'||a.z>=-.18||Math.abs(a.x)>.25||ground.y<.3)continue;
  const end={x:x+a.x*5,z:z+a.z*5,y:ground.y+1.45};
  if(surfaceBelowBall({x,y:ground.y+1.45,z}).y!==ground.y||traceFarSolidCollision({x,y:ground.y+1.45,z},end))continue;
  return {x,z,a};
 }
 throw Error('missing open uphill terrain');
}
test('stationary or uphill-moving ball reverses under gravity in the green hills before settling',()=>{
 const {x,z,a}=hill();
 for(const dt of [1/60,1/120,1/240]){
  const g=game(x,z,-a.x*.15,-a.z*.15),initial=groundAt(x,z).y;
  g.simulateStep(dt);assert.equal(g.state,'flight');
  step(g,5,dt);
  assert.ok(g.ball.z<z-.08,'must roll backward rather than finish uphill');
  assert.ok(groundAt(g.ball.x,g.ball.z).y<initial);
  assert.ok(g.ball.vz<0||g.state==='rest');
  assert.ok(forwardDistance(g.ball)<Math.floor(z)+1);
  assert.ok(Math.abs(g.ball.y-groundAt(g.ball.x,g.ball.z).y-1.45)<.04);
 }
});
test('river slope rolls a stationary ball downhill at every timestep, with no new bounce',()=>{
 const x=-200,z=riverBanks(x)[1]+5,a=terrainRollAcceleration(x,z);
 assert.ok(Math.hypot(a.x,a.z)>.1);
 for(const dt of [1/60,1/120,1/240]){
  const g=game(x,z),y=g.ball.y;
  g.simulateStep(dt);assert.equal(g.state,'flight');
  step(g,1,dt);
  assert.ok(g.ball.y<y-.03);
  assert.ok(g.ball.z<z);assert.equal(g.ball.bounces,0);
 }
});
test('flat terrain, roads, water and solid support do not acquire a downhill acceleration',()=>{
 const g=game(0,80);g.simulateStep(1/60);assert.equal(g.state,'rest');
 for(const [x,z] of [[0,80],[0,665],[0,1680]])assert.deepEqual(terrainRollAcceleration(x,z),{x:0,z:0});
 const {x,z,a}=hill(),len=Math.hypot(a.x,a.z);
 const blocked=terrainRollAcceleration(x,z,groundAt(x,z),{x:-a.x/len,y:0,z:-a.z/len});
 assert.ok(Math.hypot(blocked.x,blocked.z)<1e-9);
 const s=terrainSlopeAt(x,z);assert.ok(s.x*a.x+s.z*a.z<0);
});

function downhillSample(axis,sign){
 for(let z=2250;z<3500;z+=5)for(let x=-35;x<=35;x+=5){
  const ground=groundAt(x,z),a=terrainRollAcceleration(x,z,ground),other=axis==='x'?'z':'x';
  if(ground.type!=='grass'||a[axis]*sign<.18||Math.abs(a[other])>.25||ground.y<.3)continue;
  const start={x,y:ground.y+1.45,z};
  const end={x:x+a.x*5,z:z+a.z*5,y:ground.y+1.45};
  if(surfaceBelowBall(start).y!==ground.y||traceFarSolidCollision(start,end))continue;
  return {x,z,a};
 }
 throw Error('missing open downhill terrain '+axis+' '+sign);
}
test('downhill gravity advances the score or rolls sideways, even from zero speed',()=>{
 for(const [axis,sign] of [['z',1],['x',1],['x',-1]]){
  const p=downhillSample(axis,sign),height=groundAt(p.x,p.z).y;
  for(const dt of [1/60,1/120,1/240]){
   const g=game(p.x,p.z);g.simulateStep(dt);
   assert.equal(g.state,'flight');
   assert.ok(g.ball['v'+axis]*sign>0);
   step(g,3,dt);
   assert.ok((g.ball[axis]-p[axis])*sign>.05,'downhill displacement '+axis+' '+sign);
   assert.ok(groundAt(g.ball.x,g.ball.z).y<height);
   if(axis==='z')assert.ok(forwardDistance(g.ball)>p.z,'forward slope increases actual distance');
   assert.ok(Math.abs(g.ball.y-groundAt(g.ball.x,g.ball.z).y-1.45)<.04);
  }
 }
});

test('gentle grass slopes cannot keep a nearly stopped ball creeping for minutes',()=>{
 let site=null;
 for(let z=2660;z<=2700&&!site;z+=2)for(let x=-100;x<=100;x+=2){
  const g=groundAt(x,z),s=terrainSlopeAt(x,z,g),grade=Math.hypot(s.x,s.z);
  if(g.type!=='grass'||grade<.035||grade>.085||s.z<.02)continue;
  const p={x,y:g.y+1.45,z};
  if(surfaceBelowBall(p).y!==g.y||traceFarSolidCollision(p,{...p,z:z-3}))continue;
  site={x,z};break;
 }
 assert.ok(site,'gentle regression slope near reported 2680 m');
 for(const id of BALL_STYLES.map(ball=>ball.id))for(const dt of [1/60,1/120,1/240]){
  const g=game(site.x,site.z,0,-.35);g.save.equippedBall=id;
  step(g,12,dt);
  assert.equal(g.state,'rest',id+' must settle instead of creeping');
  assert.ok(Math.hypot(g.ball.x-site.x,g.ball.z-site.z)<2);
  assert.equal(Math.hypot(g.ball.vx,g.ball.vz),0);
 }
});
test('resistance builds on gentle ground but never cancels gravity on a pronounced grade',()=>{
 for(const dt of [1/60,1/120,1/240]){
  let time=0,result;
  for(let i=0;i<Math.ceil(2.2/dt);i++){result=slowSlopeResistance(.06,.3,.45,time,dt);time=result.time;}
  assert.equal(result.blend,1);
  assert.deepEqual(slowSlopeResistance(.25,.3,1,time,dt),{time:0,blend:0});
  assert.deepEqual(slowSlopeResistance(.60,0,2,time,dt),{time:0,blend:0});
  assert.deepEqual(slowSlopeResistance(.06,3,.45,time,dt),{time:0,blend:0});
  assert.equal(slowSlopeResistance(.14,.3,1.8,time,dt).blend,1);
 }
});
test('light beach ball stops creeping on moderate slopes',()=>{
 const profile=ballShapeProfile({design:'beach'}),sites=[];
 for(let z=2250;z<5200&&sites.length<3;z+=10)for(let x=-250;x<=250&&sites.length<3;x+=10){
  const g=groundAt(x,z),s=terrainSlopeAt(x,z,g),grade=Math.hypot(s.x,s.z);
  if(g.type!=='grass'||grade<.19||grade>.24||sites.some(p=>Math.hypot(x-p.x,z-p.z)<75))continue;
  const a=terrainRollAcceleration(x,z,g,null,profile,null,.3),len=Math.hypot(a.x,a.z);
  if(len<.1)continue;
  const p={x,y:g.y+1.45,z};
  if(surfaceBelowBall(p).y!==g.y||traceFarSolidCollision(p,{x:x+a.x/len*4,y:p.y,z:z+a.z/len*4}))continue;
  // Require a continuous moderate slope, not a sample that immediately becomes steep.
  let moderate=true;
  for(let d=0;d<=4;d+=.25){const xx=x+a.x/len*d,zz=z+a.z/len*d,f=groundAt(xx,zz),s=terrainSlopeAt(xx,zz,f);if(f.type!=='grass'||Math.hypot(s.x,s.z)>=STEEP_GRADE){moderate=false;break;}}
  if(!moderate)continue;
  sites.push({x,z,a,len});
 }
 assert.ok(sites.length>=1,'real hillside samples');
 for(const {x,z,a,len} of sites)for(const dt of [1/60,1/120,1/240]){
  const g=game(x,z,a.x/len*.35,a.z/len*.35);g.save.equippedBall='playa';
  step(g,.5,dt);assert.equal(g.state,'flight');assert.ok(Math.hypot(g.ball.x-x,g.ball.z-z)>.03,'still rolls downhill first');
  step(g,5,dt);assert.equal(g.state,'rest','slow beach ball must stop on the hill');
  assert.equal(Math.hypot(g.ball.vx,g.ball.vz),0);
 }
});
test('shared low-speed resistance preserves fast rolling and has hysteresis near the threshold',()=>{
 for(const dt of [1/60,1/120,1/240]){
  let time=0,result;
  for(let i=0;i<Math.ceil(2.2/dt);i++){result=slowSlopeResistance(.20,.35,.45,time,dt);time=result.time;}
  assert.equal(result.blend,1);
  assert.equal(slowSlopeResistance(.20,1.30,.45,time,dt).blend,1);
  assert.deepEqual(slowSlopeResistance(.20,1.30,.45,0,dt),{time:0,blend:0});
  assert.deepEqual(slowSlopeResistance(.20,2,.45,time,dt),{time:0,blend:0});
 }
});
test('all catalog balls settle on representative moderate slopes in rural hills and the great valley',()=>{
 const sites=[];
 for(const [lo,hi] of [[2250,3200],[3300,5200]]){
  let site=null;
  for(let z=lo;z<hi&&!site;z+=10)for(let x=-250;x<=250;x+=10){
   const g=groundAt(x,z),s=terrainSlopeAt(x,z,g),grade=Math.hypot(s.x,s.z);
   if(g.type!=='grass'||grade<.18||grade>.20)continue;
   const dx=-s.x/grade,dz=-s.z/grade,p={x,y:g.y+1.45,z};
   let clear=true;
   for(let j=0;j<=8;j++){
    const q={x:x+dx*j,z:z+dz*j},floor=groundAt(q.x,q.z);
    const v={...q,y:floor.y+1.45};
    if(floor.type!=='grass'||surfaceBelowBall(v).y!==floor.y||traceFarSolidCollision(p,v)){clear=false;break;}
   }
   if(clear){site={x,z,dx,dz};break;}
  }
  assert.ok(site,'open moderate slope in '+lo+'–'+hi);sites.push(site);
 }
 for(const item of BALL_STYLES)for(const {x,z,dx,dz} of sites){
  const g=game(x,z,dx*.35,dz*.35);g.save.equippedBall=item.id;
  step(g,12,1/120);
  assert.equal(g.state,'rest',item.id+' at '+x+','+z+' must settle');
  assert.equal(Math.hypot(g.ball.vx,g.ball.vz),0);
  assert.ok(Math.hypot(g.ball.x-x,g.ball.z-z)<8,item.id+' slow roll distance');
 }
});
test('a fast descent and airborne ball never acquire low-speed settling resistance',()=>{
 const p=downhillSample('z',1),g=game(p.x,p.z,0,7);g.save.equippedBall='nieve';
 step(g,.25,1/120);assert.equal(g.state,'flight');assert.equal(g.ball.slowSlopeTime,0);
 const airborne=game(p.x,p.z,0,.1);airborne.save.equippedBall='nieve';airborne.ball.y+=30;airborne.ball.slowSlopeTime=2;
 airborne.simulateStep(1/120);assert.equal(airborne.state,'flight');assert.equal(airborne.ball.slowSlopeTime,0);
});

test('short flat tail does not shorten the verified gravity reversal window',()=>{
 for(const dt of [1/60,1/120,1/240]){
  let flat=0,slope=0,a,b;
  for(let i=0;i<Math.ceil(1.2/dt);i++){
   a=slowSlopeResistance(0,.35,0,flat,dt);flat=a.time;
   b=slowSlopeResistance(.06,.35,.4,slope,dt);slope=b.time;
  }
  assert.equal(a.blend,1);assert.equal(b.blend,0);
 }
});

test('pronounced grades preserve downhill gravity and reduce rolling drag',()=>{
 assert.equal(STEEP_GRADE,.25);
 for(const dt of [1/60,1/120,1/240]){
  assert.ok(groundRollRetention('grass',dt,.5)>groundRollRetention('grass',dt,.1));
  assert.equal(groundRollRetention('road',dt,.5),groundRollRetention('road',dt));
  for(const grade of [.25,.4,.7])assert.deepEqual(slowSlopeResistance(grade,.05,.5,20,dt),{time:0,blend:0});
 }
});
test('all catalog balls descend an unobstructed steep river slope instead of starting the final orbit',()=>{
 let site=null;
 for(let x=-250;x<=50&&!site;x+=5){
  const [a,b]=riverBanks(x);
  for(let z=b+3;z<Math.min(b+35,1845);z+=1){
   const floor=groundAt(x,z),s=terrainSlopeAt(x,z,floor),grade=Math.hypot(s.x,s.z);
   if(floor.type!=='grass'||grade<.40||grade>.85)continue;
   const dx=-s.x/grade,dz=-s.z/grade,p={x,y:floor.y+1.45,z};
   let clear=true;
   for(let j=0;j<=4;j++){
    const q={x:x+dx*j,z:z+dz*j},g=groundAt(q.x,q.z),sl=terrainSlopeAt(q.x,q.z,g);
    const v={...q,y:g.y+1.45};
    if(g.type!=='grass'||Math.hypot(sl.x,sl.z)<.32||surfaceBelowBall(v).y!==g.y||traceFarSolidCollision(p,v)){clear=false;break;}
   }
   if(clear){site={x,z,dx,dz};break;}
  }
 }
 assert.ok(site,'steep continuous bank sample');
 for(const item of BALL_STYLES)for(const dt of [1/60,1/120,1/240]){
  const {x,z,dx,dz}=site,g=game(x,z,-dx*.12,-dz*.12);g.save.equippedBall=item.id;
  g.ball.slowSlopeTime=3;step(g,1.4,dt);
  assert.equal(g.state,'flight',item.id+' cannot rest on a steep bank');
  assert.ok((g.ball.x-x)*dx+(g.ball.z-z)*dz>.45,item.id+' descends');
  assert.ok(groundAt(g.ball.x,g.ball.z).y<groundAt(x,z).y,item.id+' loses height');
  assert.equal(g.ball.slowSlopeTime,0);
 }
});

test('slope bounce resolves the actual surface normal, preserving flat-ground behavior and dissipating energy',()=>{
 const incoming={x:4,y:-12,z:7};
 const flat=terrainBounceVelocity(incoming,terrainContactNormal({x:0,z:0}),.39,.7);
 assert.deepEqual(flat,{x:4*.7,y:12*.39,z:7*.7,impact:12});
 for(const slope of [{x:.5,z:0},{x:-.5,z:0},{x:0,z:.5},{x:0,z:-.5},{x:.3,z:-.4}]){
  const n=terrainContactNormal(slope),v={x:0,y:-20,z:0},r=terrainBounceVelocity(v,n,.39,.7);
  assert.ok(r.x*slope.x+r.z*slope.z<0,'vertical impact deflects downhill');
  assert.ok(r.x*n.x+r.y*n.y+r.z*n.z>0,'outward normal component');
  assert.ok(Math.hypot(r.x,r.y,r.z)<20,'no invented kinetic energy');
  const separating={x:n.x*4,y:n.y*4,z:n.z*4};
  assert.deepEqual(terrainBounceVelocity(separating,n,.39,.7),{...separating,impact:0});
 }
});
test('a real hillside deflects a falling ball downhill at the first contact',()=>{
 const {x,z}=hill(),floor=groundAt(x,z),slope=terrainSlopeAt(x,z,floor);
 for(const dt of [1/60,1/120,1/240]){
  const g=game(x,z);g.ball.y+=.02;g.ball.vy=-15;
  g.simulateStep(dt);
  assert.equal(g.ball.bounces,1);
  assert.ok(g.ball.vx*slope.x+g.ball.vz*slope.z<0,'first impact redirected downhill');
  assert.ok(g.ball.vy>0);
 }
});

test('beach ball does not creep indefinitely at the old steep-grade threshold',()=>{
 const profile=ballShapeProfile({design:'beach'});
 for(const dt of [1/60,1/120,1/240]){
  let time=0,result;
  for(let i=0;i<Math.ceil(2.2/dt);i++){result=slowSlopeResistance(.27,.35,.60,time,dt,profile);time=result.time;}
  assert.equal(result.blend,1);
  assert.deepEqual(slowSlopeResistance(BEACH_STEEP_GRADE,.2,1.8,time,dt,profile),{time:0,blend:0});
  assert.deepEqual(slowSlopeResistance(.27,3,.6,time,dt,profile),{time:0,blend:0});
 }
 let site=null;
 for(let z=2250;z<5200&&!site;z+=5)for(let x=-250;x<=250;x+=5){
  const floor=groundAt(x,z),s=terrainSlopeAt(x,z,floor),grade=Math.hypot(s.x,s.z);
  if(floor.type!=='grass'||grade<.26||grade>.29)continue;
  const dx=-s.x/grade,dz=-s.z/grade,p={x,y:floor.y+1.45,z};
  let clear=true;
  for(let j=0;j<=4;j+=.25){
   const q={x:x+dx*j,z:z+dz*j},f=groundAt(q.x,q.z),sl=terrainSlopeAt(q.x,q.z,f),v={...q,y:f.y+1.45};
   if(f.type!=='grass'||Math.hypot(sl.x,sl.z)>=BEACH_STEEP_GRADE||surfaceBelowBall(v).y!==f.y||traceFarSolidCollision(p,v)){clear=false;break;}
  }
  if(clear){site={x,z,dx,dz};break;}
 }
 assert.ok(site,'continuous slope above old cutoff');
 for(const dt of [1/60,1/120,1/240]){
  const {x,z,dx,dz}=site,g=game(x,z,dx*.35,dz*.35);g.save.equippedBall='playa';
  step(g,.5,dt);assert.equal(g.state,'flight');assert.ok(Math.hypot(g.ball.x-x,g.ball.z-z)>.04);
  step(g,4,dt);assert.equal(g.state,'rest');assert.equal(Math.hypot(g.ball.vx,g.ball.vz),0);
 }
});

test('snowball settles on moderate slopes without restarting after its final tilt',()=>{
 const profile=ballShapeProfile({design:'snow'});
 for(const dt of [1/60,1/120,1/240]){
  let time=0,result;
  for(let i=0;i<Math.ceil(1.7/dt);i++){result=slowSlopeResistance(.27,.35,.8,time,dt,profile);time=result.time;}
  assert.equal(result.blend,1);
  assert.deepEqual(slowSlopeResistance(.4,.35,1,time,dt,profile),{time:0,blend:0});
 }
 let site=null;
 for(let z=2250;z<5200&&!site;z+=5)for(let x=-250;x<=250;x+=5){
  const floor=groundAt(x,z),s=terrainSlopeAt(x,z,floor),grade=Math.hypot(s.x,s.z);
  if(floor.type!=='grass'||grade<.26||grade>.28)continue;
  const dx=-s.x/grade,dz=-s.z/grade,p={x,y:floor.y+1.45,z};
  let clear=true;
  for(let j=0;j<=4;j+=.25){
   const q={x:x+dx*j,z:z+dz*j},f=groundAt(q.x,q.z),sl=terrainSlopeAt(q.x,q.z,f),v={...q,y:f.y+1.45};
   if(f.type!=='grass'||Math.hypot(sl.x,sl.z)>=.30||surfaceBelowBall(v).y!==f.y||traceFarSolidCollision(p,v)){clear=false;break;}
  }
  if(clear){site={x,z,dx,dz};break;}
 }
 assert.ok(site);
 for(const dt of [1/60,1/120,1/240]){
  const {x,z,dx,dz}=site,g=game(x,z,dx*.35,dz*.35);g.save.equippedBall='nieve';
  step(g,.5,dt);assert.equal(g.state,'flight');
  step(g,5,dt);assert.equal(g.state,'rest');assert.equal(Math.hypot(g.ball.vx,g.ball.vz),0);
 }
});
