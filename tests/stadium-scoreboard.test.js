import test from 'node:test';
import assert from 'node:assert/strict';
import {stadiumScoreboardParts,traceStadiumScoreboardCollision,stadiumScoreboardObscuresPoint,stadiumScoreboardMessage,drawStadium,surfaceBelowBall} from '../src/world.js';
import {BaseballGame} from '../src/game.js';
import {projectToScreen} from '../src/sprites.js';
const R=1.45,point=(x,y,z)=>({x,y,z});
test('scoreboard body, screen and support are solid and share the drawn geometry',()=>{
 const calls=[],r={setLayer(){},setMaterial(){},field(){},pole(){},add(){},ball(){},cone(){},box(...a){calls.push(a)}};
 drawStadium(r,[0,20,0],{best:298,shots:1});
 for(const p of stadiumScoreboardParts())assert.ok(calls.some(a=>[p.x,p.y,p.z,p.w,p.h,p.d,p.color].every((v,i)=>a[i]===v)));
 for(const [a,b,n] of [[point(-87,30,85),point(-87,30,125),[0,0,-1]],[point(-87,30,125),point(-87,30,85),[0,0,1]],[point(-120,30,108),point(-65,30,108),[-1,0,0]],[point(-87,55,108),point(-87,30,108),[0,1,0]],[point(-87,8,90),point(-87,8,120),[0,0,-1]]]){
  const hit=traceStadiumScoreboardCollision(a,b,R);assert.ok(hit);assert.equal(hit.material,'metal');assert.ok(hit.t>=0&&hit.t<=1);
  assert.ok(hit.normal.x*n[0]+hit.normal.y*n[1]+hit.normal.z*n[2]>.99);
 }
 assert.equal(traceStadiumScoreboardCollision(point(-87,50,80),point(-87,50,130),R),null);
 assert.equal(traceStadiumScoreboardCollision(point(-99,8,80),point(-99,8,130),R),null);
 assert.equal(traceStadiumScoreboardCollision(point(0,30,80),point(0,30,130),R),null);
 assert.equal(surfaceBelowBall(point(-87,45,108)).y,39);
});
test('scoreboard blocks the tracked ball only when it lies behind the actual solid',()=>{
 assert.equal(stadiumScoreboardObscuresPoint([ -87,30,80 ],point(-87,30,120)),true);
 assert.equal(stadiumScoreboardObscuresPoint([ -87,30,80 ],point(-87,30,100)),false);
 assert.equal(stadiumScoreboardObscuresPoint([ -87,50,80 ],point(-87,50,120)),false);
 assert.equal(stadiumScoreboardObscuresPoint([ -99,8,80 ],point(-99,8,120)),false);
});
test('a fast hit bounces against the scoreboard without crossing or inventing a reward',()=>{
 const g=Object.create(BaseballGame.prototype);g.state='flight';g.simElapsed=0;g.save={reducedEffects:true};
 g.ball={x:-87,y:30,z:99,vx:0,vy:0,vz:100,bounces:0,maxZ:99,encounters:{},impactAge:99};
 g.audio={impact(){},land(){}};g.finishShot=()=>{g.state='rest'};
 g.simulateStep(.15);
 assert.ok(g.ball.vz<0);assert.ok(g.ball.z<106.38);assert.equal(g.ball.lastCollision,'CHOQUE CON MARCADOR');
 assert.equal(g.ball.impactMaterial,'metal');assert.equal(g.state,'flight');assert.ok(!g.ball.encounters.urban&&!g.ball.encounters.roof);
});
test('scoreboard shows the active local career record and stable rotating tips',()=>{
 assert.equal(stadiumScoreboardMessage({best:298,shots:0}).record,'298 M');
 assert.equal(stadiumScoreboardMessage({best:14320,shots:1}).record,'14320 M');
 assert.notEqual(stadiumScoreboardMessage({best:298,shots:0}).tip,stadiumScoreboardMessage({best:298,shots:1}).tip);
 assert.deepEqual(stadiumScoreboardMessage({best:298,shots:1}),stadiumScoreboardMessage({best:298,shots:1}));
 assert.equal(stadiumScoreboardMessage({best:NaN}).record,'0 M');
 function glyphs(save,cam=[-87,30,70]){const calls=[],r={setLayer(){},setMaterial(){},field(){},pole(){},add(){},ball(){},cone(){},box(...a){if(a[2]===106.34||a[2]===109.66)calls.push(a)}};drawStadium(r,cam,save);return calls}
 const a=glyphs({best:298,shots:0});assert.ok(a.length>0&&a.length<350);
 assert.deepEqual(a,glyphs({best:298,shots:0}));
 assert.notDeepEqual(a,glyphs({best:299,shots:1}));
 const back=glyphs({best:298,shots:0},[-87,30,140]);
 assert.equal(back.length,a.length);
 assert.ok(a.every(p=>p[2]===106.34)&&back.every(p=>p[2]===109.66));
 for(let i=0;i<a.length;i++){
  assert.ok(Math.abs(a[i][0]+back[i][0]+174)<1e-8);
  assert.deepEqual(a[i].slice(3),back[i].slice(3));
 }
 // Verify actual on-screen reading order on both faces.
 for(const [layout,cam] of [[a,[-87,30,70]],[back,[-87,30,140]]]){
  const record=layout.filter(p=>p[6]==='#d7fba0');
  const project=p=>projectToScreen(cam,[-87,30,108],p.slice(0,3),800,600);
  assert.ok(project(record[0]).x<project(record.at(-1)).x);
 }
 assert.equal(glyphs({best:298,shots:0},[0,240,350]).length,0);
});
