import test from 'node:test';
import assert from 'node:assert/strict';
import {swingPerfectHalfMs,perfectHalfMs,calculateShot,timingQuality,pitchTimingGuide} from '../src/logic.js';
import {FOCUS_RATE,focusWindow,advanceFocusTime} from '../src/perfect-focus.js';
test('early scoring window is accessible and preserves anticipation',()=>{
 assert.equal(2*swingPerfectHalfMs(1),140);
 assert.ok(2*perfectHalfMs(5,.25)>175);
 assert.equal(2*perfectHalfMs(1,.25),175);
 assert.equal(FOCUS_RATE,1);
 assert.equal(2*perfectHalfMs(1,0)/FOCUS_RATE,140);
 assert.equal(timingQuality(110,{swingLevel:5,precision:.25}),'excellent');
 assert.equal(timingQuality(-110,{swingLevel:5,precision:.25}),'excellent');
});
test('swing widens the timing window at fixed power',()=>{
 for(const level of [1,5,10,20,60,100,1000,10000]){
  const half=swingPerfectHalfMs(level,'momentum',60);
  assert.ok(half>=9&&half<=108);
  if(level>1)assert.ok(half>=swingPerfectHalfMs(level-1,'momentum',60));
  assert.equal(timingQuality(half-.01,{swingLevel:level,power:60}),'perfect');
  assert.notEqual(timingQuality(half+.01,{swingLevel:level,power:60}),'perfect');
  assert.equal(calculateShot({power:60,swing:level},half+.01).quality,'excellent');
 }
 assert.ok(swingPerfectHalfMs(60)>swingPerfectHalfMs(5)*1.1);
 assert.equal(calculateShot({power:60,swing:1},35).quality,'excellent');
 assert.equal(calculateShot({power:60,swing:60},35).quality,'perfect');
 assert.deepEqual(calculateShot({power:60,swing:1},0),calculateShot({power:60,swing:60},0));
});
test('the real clock, meter and scoring share the actual window at different frame rates',()=>{
 for(const level of [1,5,20,60])for(const precision of [0,.25]){
  const w=focusWindow(1.52,precision,level);
  assert.ok(Math.abs(advanceFocusTime(w.start,2*w.half,1.52,precision,true,level)-w.end)<1e-8);
  for(const ms of [-1,-.01,1]){
   const t=w.center+(w.half*1000+ms)/1000;
   assert.equal(pitchTimingGuide(t,1.52,precision,level).quality,timingQuality((t-w.center)*1000,{swingLevel:level,precision}));
  }
 }
});

test('balanced power and swing keep a useful perfect window across the entire career',()=>{
 for(const control of ['momentum','classic']){
 let previous=0;
 for(let level=1;level<=10000;level++){
 const half=swingPerfectHalfMs(level,control,level);
 assert.ok(half>=70&&half>=previous-1e-8,`${control} balanced level ${level}: ${half} vs ${previous}`);
 previous=half;
 assert.equal(timingQuality(half-.01,{swingLevel:level,power:level,control}),'perfect');
 }
 assert.ok(swingPerfectHalfMs(100,control,100)>=90);
 assert.ok(swingPerfectHalfMs(333,control,333)>swingPerfectHalfMs(37,control,333)*8);
 }
});

test('difficulty is driven only by excess power, with purchase buffer and immediate recovery',()=>{
 for(const control of ['momentum','classic']){
  for(const n of [1,4,10,20,50,100,333,1000,8000]){
   const base=swingPerfectHalfMs(n,control,n);
   assert.equal(swingPerfectHalfMs(n,control,Math.min(10000,n+Math.floor(Math.max(3,.15*n)))),base);
   assert.equal(swingPerfectHalfMs(n,control,1),base);
   let last=base;
   for(const p of [n,Math.min(10000,n*2+4),Math.min(10000,n*4+10),10000]){
    const value=swingPerfectHalfMs(n,control,p);assert.ok(value<=last+1e-9);last=value;
   }
  }
  assert.ok(swingPerfectHalfMs(1,control,10)<swingPerfectHalfMs(1,control,1));
  assert.ok(swingPerfectHalfMs(10,control,10)>=70);
 }
});
