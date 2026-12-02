import test from 'node:test';
import assert from 'node:assert/strict';
import {initialSave,sanitizeSave,swingPerfectHalfMs,perfectHalfMs,calculateShot,pitchTimingGuide,pitchTimingDeltaMs,upgradeCost,coinRewardBreakdown} from '../src/logic.js';
import {focusCue,classicFocusCue,classicFocusWindow,momentumTimingDeltaMs,classicFocusSlowEnabled} from '../src/perfect-focus.js';
import {BaseballGame} from '../src/game.js';
import {equipmentBonuses} from '../src/cosmetic-catalog.js';
test('the 333 power / 37 swing playtest has a roughly 10 ms base window instead of 73-80 ms',()=>{
 for(const control of ['classic','momentum']){
  const half=swingPerfectHalfMs(37,control,333);
  assert.ok(half>4.9&&half<5.2);
  assert.ok(swingPerfectHalfMs(100,control,333)>half*1.5);
  assert.ok(swingPerfectHalfMs(167,control,333)>half*2);
  assert.ok(swingPerfectHalfMs(37,control,246)>half);
  assert.equal(calculateShot({power:333,swing:37},6,{},control).quality,'excellent');
  assert.equal(calculateShot({power:333,swing:37},0,{},control).quality,'perfect');
 }
});
test('both indicators and actual scored shot share power pressure, including outfit bonuses',()=>{
 for(const control of ['classic','momentum'])for(const power of [1,50,100,246,333,500,1000])for(const swing of [1,37,100,167]){
  const save=initialSave();save.levels.power=power;save.levels.swing=swing;save.battingControl=control;save.ownedOutfits.push('robot');save.equippedOutfit='robot';
  const bonuses=equipmentBonuses(save),g={state:'pitching',save,pitchDuration:1.52,momentumPhase:2};
  const w=classicFocusWindow(1.52,bonuses.precision,swing,power);
  for(let ms=-150;ms<=150;ms+=3){
   g.pitchElapsed=w.center+ms/1000;
   const delta=control==='classic'?pitchTimingDeltaMs(g.pitchElapsed,1.52):momentumTimingDeltaMs(g);
   const expected=calculateShot(save.levels,delta,bonuses,control).quality;
   if(control==='classic'){
    assert.equal(!!classicFocusCue(g)?.perfect,expected==='perfect');
    assert.equal(pitchTimingGuide(g.pitchElapsed,1.52,bonuses.precision,swing,control,power).quality,expected);
   }else assert.equal(focusCue(g).quality,expected);
  }
  if(power>50)assert.equal(classicFocusSlowEnabled(g),false);
 }
});
test('existing levels, records, inventory and currency survive the rebalance',()=>{
 const s=initialSave();s.levels={power:333,swing:37,multiplier:51};s.coins=46052;s.best=12385;s.shots=836;s.totalMeters=1786662;
 const a=sanitizeSave(s);assert.deepEqual(a.levels,s.levels);for(const k of ['coins','best','shots','totalMeters'])assert.equal(a[k],s[k]);
 assert.equal(coinRewardBreakdown(12385,a.levels,.20).total,33436);
 assert.equal(upgradeCost(333,'power'),130825);
});

test('sub-frame contact at advanced power uses the actual input timestamp',()=>{
 const old=globalThis.document;
 globalThis.document={getElementById(){return {hidden:true,style:{},classList:{add(){},remove(){}},setAttribute(){},removeAttribute(){}}}};
 try{
  for(const control of ['classic','momentum'])for(const fps of [30,60,120]){
   const save=initialSave();save.levels.power=333;save.levels.swing=37;save.battingControl=control;
   const center=classicFocusWindow(1.52,0,37,333).center;
   // With no momentumPhase the arc target is the fixed contact center.
   const elapsed=center-.5/fps;
   const g=Object.create(BaseballGame.prototype);
   Object.assign(g,{state:'pitching',save,pitchElapsed:elapsed,pitchDuration:1.52,last:1000});
   g.freezeSwing(false,1000+500/fps);
   assert.equal(g.pendingShot.quality,'perfect');
   assert.ok(Math.abs(g.pendingShot.deltaMs)<1e-7);
  }
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
});
