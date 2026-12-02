import test from 'node:test';
import assert from 'node:assert/strict';
import {swingPerfectHalfMs,perfectHalfMs,calculateShot,timingQuality,pitchTimingGuide} from '../src/logic.js';
import {FOCUS_RATE,focusWindow,advanceFocusTime} from '../src/perfect-focus.js';
test('early scoring window is narrow but the visible approach allows anticipation',()=>{
 assert.equal(2*swingPerfectHalfMs(1),18);
 assert.ok(2*perfectHalfMs(5,.25)<50);
 assert.ok(2*perfectHalfMs(1,.25)<=25);
 assert.equal(FOCUS_RATE,1);
 assert.equal(2*perfectHalfMs(1,0)/FOCUS_RATE,18);
 assert.equal(timingQuality(25,{swingLevel:5,precision:.25}),'excellent');
 assert.equal(timingQuality(-25,{swingLevel:5,precision:.25}),'excellent');
});
test('swing is a substantial investment: power does not widen the timing window',()=>{
 for(const level of [1,5,10,20,60,100,1000,10000]){
  const half=swingPerfectHalfMs(level,'momentum',60);
  assert.ok(half>=9&&half<=108);
  if(level>1)assert.ok(half>=swingPerfectHalfMs(level-1));
  assert.equal(timingQuality(half-.01,{swingLevel:level,power:60}),'perfect');
  assert.notEqual(timingQuality(half+.01,{swingLevel:level,power:60}),'perfect');
  assert.equal(calculateShot({power:60,swing:level},half+.01).quality,'excellent');
 }
 assert.ok(swingPerfectHalfMs(60)>swingPerfectHalfMs(5)*2.5);
 assert.equal(calculateShot({power:60,swing:1},35).quality,'excellent');
 assert.equal(calculateShot({power:60,swing:60},35).quality,'perfect');
 assert.deepEqual(calculateShot({power:60,swing:1},0),calculateShot({power:60,swing:60},0));
});
test('the real clock, meter and scoring share the narrow window at different frame rates',()=>{
 for(const level of [1,5,20,60])for(const precision of [0,.25]){
  const w=focusWindow(1.52,precision,level);
  assert.ok(Math.abs(advanceFocusTime(w.start,2*w.half,1.52,precision,true,level)-w.end)<1e-8);
  for(const ms of [-1,-.01,1]){
   const t=w.center+(w.half*1000+ms)/1000;
   assert.equal(pitchTimingGuide(t,1.52,precision,level).quality,timingQuality((t-w.center)*1000,{swingLevel:level,precision}));
  }
 }
});
