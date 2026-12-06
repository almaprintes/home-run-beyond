import test from 'node:test';
import assert from 'node:assert/strict';
import {initialSave,sanitizeSave,calculateShot,pitchTimingDeltaMs,pitchTimingGuide,swingPerfectHalfMs} from '../src/logic.js';
import {focusCue,classicFocusCue,classicFocusWindow,advanceClassicFocusTime,classicFocusSlowEnabled,momentumTimingDeltaMs} from '../src/perfect-focus.js';
import {aimSweepPeriod} from '../src/aiming.js';
import {BaseballGame} from '../src/game.js';
test('classic control is opt-in and saved without modifying progress',()=>{
 const old={coins:1234,levels:{power:50,swing:20,multiplier:3}};
 assert.equal(sanitizeSave(old).battingControl,'momentum');
 const classic=sanitizeSave({...old,battingControl:'classic'});
 assert.equal(sanitizeSave(JSON.parse(JSON.stringify(classic))).battingControl,'classic');
 assert.equal(classic.coins,1234);assert.equal(classic.levels.power,50);
 assert.equal(sanitizeSave({...old,battingControl:'bad'}).battingControl,'momentum');
});
test('classic cue, contact quality and restored difficulty use the same fixed clock',()=>{
 const save=initialSave();save.battingControl='classic';save.levels.swing=20;
 const g={state:'pitching',save,pitchDuration:1.52,momentumPhase:2};
 const w=classicFocusWindow(1.52,0,20);
 for(const t of [w.start-.001,w.start+.001,w.center,w.end-.001,w.end+.001]){
  g.pitchElapsed=t;const d=pitchTimingDeltaMs(t,1.52);
  assert.equal(!!classicFocusCue(g)?.perfect,calculateShot(save.levels,d,{},'classic').quality==='perfect');
  assert.equal(pitchTimingGuide(t,1.52,0,20,'classic').quality,calculateShot(save.levels,d,{},'classic').quality);
  assert.equal(focusCue(g),null);
 }
 assert.equal(classicFocusSlowEnabled(g),true);
 assert.ok(advanceClassicFocusTime(w.start,.01,1.52,0,true,20)<w.start+.01);
 assert.equal(aimSweepPeriod(1,'classic'),3.5);assert.equal(aimSweepPeriod(1),3.2);
 assert.ok(swingPerfectHalfMs(20,'classic')>swingPerfectHalfMs(20));
 save.battingControl='momentum';assert.equal(classicFocusCue(g),null);assert.ok(focusCue(g));assert.equal(classicFocusSlowEnabled(g),false);
});
test('switches persist and cannot change an active shot',()=>{
 const g=Object.create(BaseballGame.prototype);g.state='menu';g.save=initialSave();let writes=0;
 g.persist=()=>writes++;g.renderSettings=()=>{};g.drawUI=()=>{};
 assert.equal(g.setBattingControl('classic'),true);assert.equal(g.save.battingControl,'classic');
 g.state='pitching';assert.equal(g.setBattingControl('momentum'),false);assert.equal(g.save.battingControl,'classic');
 g.state='rest';assert.equal(g.setBattingControl('momentum'),true);assert.equal(writes,2);
});
test('classic strike samples the visible frame, independent of obsolete momentum phase',()=>{
 const previous=globalThis.document;const nodes=new Map();
 globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{hidden:true,classList:{add(){},remove(){}}});return nodes.get(id)}};
 try{
  const g=Object.create(BaseballGame.prototype),save=initialSave();save.battingControl='classic';
  const t=classicFocusWindow(1.52).center;
  Object.assign(g,{state:'pitching',save,pitchDuration:1.52,pitchElapsed:t,last:1000,momentumPhase:Math.PI/2-t*3.1});
  assert.ok(Math.abs(momentumTimingDeltaMs(g))<1e-8);g.freezeSwing(false,1012);
  assert.equal(g.pendingShot.quality,'perfect');assert.ok(Math.abs(g.pendingShot.deltaMs)<1e-8);
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});
