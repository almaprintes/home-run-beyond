import test from 'node:test';
import assert from 'node:assert/strict';
import {BIOMES,biomeAt} from '../src/biomes.js';
import {highlandHeight,highlandMeshes,HIGHLAND_BANDS,valleyCreekBounds,valleyCreekAt,CREEK_Y,ruralHillHeight} from '../src/rural-roads.js';
import {groundAt,farSolidProps,freezeWaterAt,drawTerrain} from '../src/world.js';
test('the valley is 1600 m and the forest starts 800 m earlier',()=>{
 assert.equal(BIOMES.find(b=>b.id==='valley').end,5200);
 assert.equal(biomeAt(5199).id,'valley');assert.equal(biomeAt(5200).id,'pines');
});
test('varied continuous terrain shares collision heights and contains a real stream',()=>{
 const mesh=highlandMeshes();let max=0,vertices=0;
 for(const band of HIGHLAND_BANDS){const a=mesh[band.name];vertices+=a.length/6;
  for(let i=0;i<a.length;i+=6){max=Math.max(max,a[i+1]);assert.ok(Math.abs(highlandHeight(a[i],a[i+2])-a[i+1]-.06)<.01);}
 }
 assert.ok(max>25&&vertices<60000);assert.ok(ruralHillHeight(76,2300)>20);
 const z=4200,b=valleyCreekBounds(z),x=(b[0]+b[1])/2;
 assert.ok(valleyCreekAt(x,z));assert.deepEqual(groundAt(x,z),{y:CREEK_Y,type:'water'});
 assert.ok(mesh.valleyCreek.length>1000);assert.ok(freezeWaterAt({x,z}));
 assert.ok(farSolidProps(Math.floor(4140/40)).some(p=>p.kind==='far-bridge'));
 const names=[],r={setLayer(){},setMaterial(){},field(){},box(){},ball(){},pole(){},cone(){},add(n){names.push(n);}};
 drawTerrain(r,4300,0,60);assert.ok(names.includes('valleyCreek'));assert.ok(names.some(n=>n.startsWith('highlandGround')));
});
import {CASCADE_LIP,CASCADE_FOOT,CREEK_START,CREEK_END,LAKE_Y,valleyWaterY} from '../src/rural-roads.js';
import {BaseballGame} from '../src/game.js';
import {WORLD_RENDER_ORDER} from '../src/engine.js';
import {ImpactEffects} from '../src/impact-fx.js';

test('cascade descends into a real lake with water geometry and collision sharing the same height',()=>{
 const mesh=highlandMeshes(),water=mesh.valleyCreek;
 assert.equal(valleyWaterY(CASCADE_LIP),CREEK_Y);
 assert.equal(valleyWaterY(CASCADE_FOOT),LAKE_Y);
 assert.equal(CREEK_Y-LAKE_Y,24);
 assert.ok(mesh.valleyCascadeFoam.length>0&&WORLD_RENDER_ORDER.includes('valleyCascadeFoam'));
 for(let z=CREEK_START+.25;z<CREEK_END;z+=.75){
  const [l,r]=valleyCreekBounds(z),y=valleyWaterY(z);
  for(const t of [.02,.2,.5,.8,.98]){
   const x=l+(r-l)*t;
   assert.deepEqual(groundAt(x,z),{y,type:'water'});
   assert.ok(Math.abs(highlandHeight(x,z)-y)<1e-6,'grass above water at '+x+'/'+z);
  }
  for(const x of [l-.02,r+.02])assert.equal(groundAt(x,z).type,'grass');
 }
 for(let i=0;i<water.length;i+=6){
  const [x,y,z]=water.slice(i,i+3);
  assert.ok(Math.abs(y-valleyWaterY(z))<1e-5);
  assert.ok(Math.abs(highlandHeight(x,z)-y)<.001);
 }
 const w=z=>{const b=valleyCreekBounds(z);return b[1]-b[0]};
 assert.ok(w(4810)>65);assert.ok(w(4810)>w(4700)*3);assert.equal(w(CREEK_END),0);
 const end=valleyCreekBounds(CREEK_END)[0];
 for(let z=CREEK_END;z<CREEK_END+150;z+=.5){
  assert.equal(groundAt(end,z).type,'grass');
  assert.ok(Math.abs(highlandHeight(end,z+.1)-highlandHeight(end,z))<.2);
 }
 const fields=[],names=[],r={setLayer(){},setMaterial(){},field(...a){fields.push(a)},box(){},ball(){},pole(){},cone(){},add(n){names.push(n);}};
 drawTerrain(r,4800,0,60);
 assert.ok(names.includes('valleyCascadeFoam')&&names.includes('valleyCreek'));
 assert.ok(fields.find(a=>a[4]===9000)[1]<LAKE_Y);
});

test('dry continuation beyond lake supports every ball and clears stale water state',()=>{
 const x=valleyCreekBounds(CREEK_END)[0],z=CREEK_END+12,ground=groundAt(x,z);
 assert.equal(ground.type,'grass');assert.equal(freezeWaterAt({x,z}),false);
 for(const id of ['classic','playa','nieve','golf','tuerca']){
  const g=Object.create(BaseballGame.prototype);
  g.state='flight';g.save={equippedBall:id};g.simElapsed=0;g.audio={impact(){}};g.impactFX=new ImpactEffects();g.finishShot=()=>{g.state='rest'};
  g.ball={x,z,y:LAKE_Y-1,vx:0,vy:0,vz:0,bounces:0,maxZ:z,waterState:{mode:'sink',surface:LAKE_Y,age:1,submerged:false}};
  g.advanceWaterBall(1/120);
  assert.equal(g.ball.waterState,null);assert.ok(g.ball.y>=ground.y+1.45-1e-9);
  for(let i=0;i<240&&g.state==='flight';i++)g.simulateStep(1/120);
  assert.ok(!g.ball.waterState,'dry ball submerged: '+id);
  assert.equal(groundAt(g.ball.x,g.ball.z).type,'grass');
 }
});

test('snow freezes only the visible cascade and lake, including inclined tiles',()=>{
 const z=(CASCADE_LIP+CASCADE_FOOT)/2,b=valleyCreekBounds(z),x=(b[0]+b[1])/2,ball={x,z};
 assert.ok(freezeWaterAt(ball));assert.ok(ball.iceTiles.size>0);
 assert.ok([...ball.iceTiles.values()].some(t=>t.slope<0));
 for(const tile of ball.iceTiles.values()){
  assert.equal(groundAt(tile.x,tile.z).type,'water');
  assert.ok(Math.abs(tile.y-valleyWaterY(tile.z))<1e-8);
  const expectedSlope=tile.z>=CASCADE_LIP&&tile.z<=CASCADE_FOOT?(LAKE_Y-CREEK_Y)/(CASCADE_FOOT-CASCADE_LIP):0;
  assert.equal(tile.slope||0,expectedSlope);
  assert.ok(Math.abs((tile.slope||0)*tile.d-(valleyWaterY(tile.z+tile.d/2)-valleyWaterY(tile.z-tile.d/2)))<1e-9);
 }
});

test('deep basin and broad visible foam are real rendered geometry, not only collision metadata',()=>{
 const m=highlandMeshes(),z=4810,[l,r]=valleyCreekBounds(z);
 assert.ok(highlandHeight(l-65,z)-LAKE_Y>20);
 assert.ok(highlandHeight(r+65,z)-LAKE_Y>20);
 assert.ok(highlandHeight(l-25,z)-LAKE_Y>8);
 assert.ok(highlandHeight(r+25,z)-LAKE_Y>8);
 const mid=(CASCADE_LIP+CASCADE_FOOT)/2,[a,b]=valleyCreekBounds(mid);
 assert.ok(b-a>25);
 const foam=m.valleyCascadeFoam;
 let minY=Infinity,maxY=-Infinity,apron=0;
 for(let i=0;i<foam.length;i+=6){
  const y=foam[i+1],q=foam[i+2];
  assert.ok(Math.abs(y-valleyWaterY(q))<.2);
  minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  if(q>CASCADE_FOOT+10)apron++;
 }
 assert.ok(maxY-minY>23&&apron>20);
});
