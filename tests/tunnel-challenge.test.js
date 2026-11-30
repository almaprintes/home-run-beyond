import test from 'node:test';
import assert from 'node:assert/strict';
import {TUNNEL_IDS,TUNNEL_REWARD,tunnelId,traceTunnelPortal,tunnelCameraPose,tunnelCameraX,drawTunnelMarker} from '../src/tunnel-challenge.js';
import {WORLD_CENTER_X,WORLD_HALF_WIDTH,traceSideBoundary} from '../src/biomes.js';
import {ROAD_CENTERS} from '../src/traffic.js';
import {initialSave,sanitizeSave,settleShot} from '../src/logic.js';
import {BaseballGame} from '../src/game.js';
test('all 16 openings can be entered, not the surrounding wall or roof',()=>{
 assert.equal(TUNNEL_IDS.length,16);
 for(const z of ROAD_CENTERS)for(const side of [-1,1]){
  const edge=WORLD_CENTER_X+side*WORLD_HALF_WIDTH,a={x:edge-side*5,y:1.45,z};
  const approaching=traceTunnelPortal(a,{...a,x:edge-side*.5});
  assert.equal(approaching.id,tunnelId(z,side));assert.equal(approaching.entry,null);
  assert.equal(traceTunnelPortal({...a,x:edge-side*.5},a).entry,null);
  const hit=traceTunnelPortal(a,{...a,x:edge+side*5}).entry;
  assert.equal(hit.id,tunnelId(z,side));assert.equal(hit.point.x,edge);
  assert.equal(traceTunnelPortal({...a,y:9},{x:edge+side*5,y:9,z}),null);
  assert.equal(traceTunnelPortal({...a,z:z+11.5},{x:edge+side*5,y:1.45,z:z+11.5}),null);
  assert.ok(traceSideBoundary(a,{...a,x:edge+side*5}));
  const pose=tunnelCameraPose(hit);assert.ok(Math.abs(pose.camera[0]-WORLD_CENTER_X)<WORLD_HALF_WIDTH);assert.equal(pose.target[0],edge);
  assert.ok(Math.abs(tunnelCameraX(edge+side*100)-WORLD_CENTER_X)<WORLD_HALF_WIDTH);
 }
});
test('a tunnel is worth exactly 2500 coins once and survives save reload',()=>{
 const s=initialSave(),id=TUNNEL_IDS[0],other=TUNNEL_IDS[1],before=s.coins;
 const r=settleShot(s,0,{tunnels:[id,id,'invalid']});
 assert.equal(r.coins,TUNNEL_REWARD);assert.equal(s.coins,before+2500);
 const restored=sanitizeSave(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(restored.completedTunnels,[id]);
 assert.equal(settleShot(restored,0,{tunnels:[id]}).coins,0);
 assert.equal(settleShot(restored,0,{tunnels:[other]}).coins,2500);
 assert.deepEqual(sanitizeSave({}).completedTunnels,[]);
});
test('entry ends physics immediately, marks ball hidden and keeps camera inside',()=>{
 for(const side of [-1,1]){
  const z=665,edge=WORLD_CENTER_X+side*WORLD_HALF_WIDTH;
  const g=Object.create(BaseballGame.prototype);
  Object.assign(g,{state:'flight',ball:{x:edge-side*.5,y:2,z,vx:side*20,vy:0,vz:0,maxZ:z},camera:[edge+side*3,12,z-25],save:initialSave(),clock:0,simElapsed:0});
  let finished=0;g.finishShot=()=>{finished++;g.state='rest';settleShot(g.save,z,{tunnels:[g.ball.tunnelEntry.id]});};
  // This is the actual swept simulation, rather than a synthetic scoring hit.
  g.simulateStep(.05);
  assert.equal(finished,1);assert.equal(g.ball.tunnelEntry.id,tunnelId(z,side));
  assert.equal(g.ball.vx,0);assert.equal(g.shotOrbit,null);
  assert.ok(Math.abs(g.camera[0]-WORLD_CENTER_X)<WORLD_HALF_WIDTH);
 }
});
test('each physical portal has a red cross or green check, never both',()=>{
 const draw=(done,side=1)=>{const a=[];drawTunnelMarker({box(...p){a.push(p)}},665,side,done);return a;};
 assert.equal(draw(false).filter(a=>a[6]==='#f34849').length,2);
 assert.equal(draw(true).filter(a=>a[6]==='#47e486').length,2);
 assert.ok(!draw(true).some(a=>a[6]==='#f34849'));
 assert.equal(draw(true,-1)[1][2]-665,-(draw(true,1)[1][2]-665));
});
