import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {advanceFocusTime,focusWindow,focusCue,focusSlowEnabled,momentumPosition,FOCUS_RATE} from '../src/perfect-focus.js';
import {pitchTimingDeltaMs,timingQuality,initialSave,calculateShot,perfectHalfMs,pitchTimingGuide} from '../src/logic.js';
import {BaseballGame} from '../src/game.js';
test('the pitch clock never slows down, regardless of FPS, precision or accessibility settings',()=>{
 assert.equal(FOCUS_RATE,1);
 for(const precision of [0,.15,.25])for(const dt of [1/30,1/60,1/120]){
  let t=-.6,wall=0;
  while(wall<3-1e-9){const step=Math.min(dt,3-wall);t=advanceFocusTime(t,step,1.52,precision,true);wall+=step;}
  assert.ok(Math.abs(t-2.4)<1e-8);
 }
});
test('continuous momentum needle and green boundaries match scored timing, including windup and late contact',()=>{
 const save=initialSave(),g={state:'pitching',pitchDuration:1.52,save},w=focusWindow(1.52,0);
 let previous=-1;
 for(let i=-500;i<=1650;i++){
  g.pitchElapsed=i*.001;
  const c=focusCue(g),q=timingQuality(pitchTimingDeltaMs(g.pitchElapsed,1.52));
  assert.equal(c.perfect,q==='perfect');assert.ok(c.position>=previous-1e-10);previous=c.position;
  if(Math.abs(g.pitchElapsed-w.start)>1e-8&&Math.abs(g.pitchElapsed-w.end)>1e-8)
   assert.equal(c.position>=c.greenStart&&c.position<=c.greenEnd,c.perfect);
 }
 g.pitchElapsed=w.center;assert.equal(focusCue(g).position,.5);
 assert.equal(focusCue({...g,state:'aiming'}),null);
 assert.equal(focusCue({...g,pitchElapsed:-.2}).position,0);
 assert.equal(focusCue({...g,save:{showHints:false}}),null);
 assert.equal(focusSlowEnabled({...g,save:{reducedEffects:true}}),false);
 assert.equal(focusSlowEnabled({...g,state:'whiff'}),false);
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
 assert.match(html,/id="momentum-meter"/);assert.match(css,/left:var\(--needle\)/);
 assert.match(css,/var\(--green-start\)/);assert.doesNotMatch(html,/halo dorado/);
});
test('input locks the visible pitch frame; whole screen remains the input surface',()=>{
 const g=Object.create(BaseballGame.prototype),nodes=new Map(),old=globalThis.document;
 globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{hidden:true,style:{},classList:{add(){},remove(){}}});return nodes.get(id)}};
 try{
  const w=focusWindow(1.52,0);
  Object.assign(g,{state:'pitching',pitchDuration:1.52,pitchElapsed:w.center,last:1000,save:initialSave()});
  g.freezeSwing(false,1012);
  assert.equal(g.state,'aiming');assert.equal(g.pendingShot.quality,'perfect');
  assert.equal(g.pitchElapsed,w.center);
  assert.equal(g.aimElapsed,-.012);
  assert.ok(advanceFocusTime(w.center,.012,1.52)>w.center);
  assert.ok(Math.abs(g.pendingShot.deltaMs-pitchTimingDeltaMs(g.pitchElapsed,1.52))<1e-9);
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
 const css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
 assert.match(css,/\.pitch-surface\{[^}]*inset:0;[^}]*pointer-events:auto/);
 assert.match(css,/\.pitch-touch-label\[data-timing\]\{display:none;\}/);
 assert.doesNotMatch(css,/--pitch-progress/);
});

test('Swing and outfit precision widen exactly the same timing window in scoring and meter',()=>{
 for(const level of [1,2,10,50,100,1000,10000]){
  const save=initialSave();save.levels.swing=level;
  for(const precision of [0,.25]){
   if(precision){save.ownedOutfits.push('robot');save.equippedOutfit='robot'}
   const w=focusWindow(1.52,precision,level);
   assert.ok(Math.abs(w.half*1000-perfectHalfMs(level,precision))<1e-9);
   for(let ms=-160;ms<=160;ms++){
    const t=w.center+ms/1000,g={state:'pitching',pitchElapsed:t,pitchDuration:1.52,save};
    const q=calculateShot(save.levels,pitchTimingDeltaMs(t,1.52),{precision}).quality;
    assert.equal(!!focusCue(g)?.perfect,q==='perfect');
    assert.equal(pitchTimingGuide(t,1.52,precision,level).quality,q);
   }
   assert.ok(Math.abs(advanceFocusTime(w.start,2*w.half)-w.end)<1e-9);
  }
 }
});

test('visible green zone and touch result agree across frame intervals, both window edges and equipment levels',()=>{
 const old=globalThis.document,nodes=new Map();
 globalThis.document={getElementById(id){if(!nodes.has(id))nodes.set(id,{hidden:true,style:{},classList:{add(){},remove(){}}});return nodes.get(id)}};
 try{
  for(const level of [1,5,20,50])for(const precision of [0,.25])for(const reducedEffects of [false,true])for(const fps of [30,60,120]){
   const save=initialSave();save.levels.swing=level;save.reducedEffects=reducedEffects;
   if(precision){save.ownedOutfits.push('robot');save.equippedOutfit='robot';}
   const w=focusWindow(1.52,precision,level);
   for(const elapsed of [w.start-.001,w.start+.001,w.center,w.end-.001,w.end+.001]){
    for(const fraction of [0,.5,.99]){
     const g=Object.create(BaseballGame.prototype);
     Object.assign(g,{state:'pitching',pitchDuration:1.52,pitchElapsed:elapsed,last:1000,save});
     const visible=!!focusCue(g)?.perfect;
     const expected=calculateShot(save.levels,pitchTimingDeltaMs(elapsed,1.52),{precision}).quality;
     g.freezeSwing(false,1000+1000/fps*fraction);
     assert.equal(g.pendingShot.quality,expected);
     assert.equal(g.pendingShot.quality==='perfect',visible);
     assert.equal(g.pitchElapsed,elapsed);
    }
   }
  }
  const g=Object.create(BaseballGame.prototype),save=initialSave();save.showHints=false;
  Object.assign(g,{state:'pitching',pitchDuration:1.52,pitchElapsed:focusWindow(1.52).center,last:1000,save});
  assert.equal(focusCue(g),null);g.freezeSwing(false,1032);assert.equal(g.pendingShot.quality,'perfect');
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
});

test('at 60 and 120 fps a perfect window is visible without slow motion or enlarged scoring',()=>{
 for(const fps of [60,120])for(let phase=0;phase<20;phase++){
  const save=initialSave(),g={state:'pitching',pitchDuration:1.52,save,pitchElapsed:-.6-phase/(20*fps)};
  let perfectFrames=0;
  for(let i=0;i<5*fps&&g.pitchElapsed<1.6;i++){
   if(focusCue(g).perfect)perfectFrames++;
   g.pitchElapsed=advanceFocusTime(g.pitchElapsed,1/fps);
  }
  assert.ok(perfectFrames>=1&&perfectFrames<=Math.ceil(.018*fps));
 }
});
test('DOM needle uses the exact scored frame and hides when aiming',()=>{
 const old=globalThis.document,nodes=new Map();
 globalThis.document={getElementById(id){
  if(!nodes.has(id))nodes.set(id,{style:{setProperty(k,v){this[k]=v}},setAttribute(){},removeAttribute(){}});
  return nodes.get(id);
 }};
 try{
  const g=Object.create(BaseballGame.prototype),save=initialSave();
  Object.assign(g,{state:'pitching',pitchDuration:1.52,pitchElapsed:focusWindow(1.52).center,save});
  g.updatePitchGuide();const meter=nodes.get('momentum-meter');
  assert.equal(meter.hidden,false);assert.ok(Math.abs(parseFloat(meter.style['--needle'])-50)<1e-8);
  assert.ok(parseFloat(meter.style['--green-start'])<50&&parseFloat(meter.style['--green-end'])>50);
  g.state='aiming';g.updatePitchGuide();assert.equal(meter.hidden,true);
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
});
