import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {advanceFocusTime,focusWindow,focusCue,focusSlowEnabled,momentumPosition,momentumTargetOffset,momentumTimingDeltaMs,momentumWorldPoint,momentumArcPath,momentumArcPoint,drawMomentumArc,momentumBands,momentumRibbonWidth,MOMENTUM_ATLAS,MOMENTUM_REGIONS,FOCUS_RATE} from '../src/perfect-focus.js';
import {pitchTimingDeltaMs,timingQuality,initialSave,calculateShot,perfectHalfMs,pitchTimingGuide} from '../src/logic.js';
import {BaseballGame} from '../src/game.js';
import {projectToScreen} from '../src/sprites.js';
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
 g.pitchElapsed=w.center;assert.ok(Math.abs(focusCue(g).position-w.center/(1.08*1.52))<1e-12);
 assert.equal(focusCue({...g,state:'aiming'}),null);
 assert.equal(focusCue({...g,pitchElapsed:-.2}).position,0);
 assert.equal(focusCue({...g,save:{showHints:false}}),null);
 assert.equal(focusSlowEnabled({...g,save:{reducedEffects:true}}),false);
 assert.equal(focusSlowEnabled({...g,state:'whiff'}),false);
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8'),css=readFileSync(new URL('../style.css',import.meta.url),'utf8');
 assert.doesNotMatch(html,/id="momentum-meter"|halo dorado/);assert.doesNotMatch(css,/\.momentum-track/);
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
test('all moving target bands share the same scoring offset, with no change to the Swing window',()=>{
 for(const level of [1,5,20,60,1000])for(const phase of [0,.8,2,4,6]){
  const save=initialSave();save.levels.swing=level;
  const game={state:'pitching',pitchDuration:1.52,save,momentumPhase:phase};
  for(let ms=-340;ms<=340;ms+=2){
   game.pitchElapsed=focusWindow(1.52).center+ms/1000;
   const cue=focusCue(game),delta=momentumTimingDeltaMs(game);
   assert.ok(Math.abs(momentumTargetOffset(game))<=36);
   assert.ok(cue.yellowStart<=cue.excellentStart&&cue.excellentStart<=cue.greenStart&&cue.greenStart<=cue.center&&cue.center<=cue.greenEnd&&cue.greenEnd<=cue.excellentEnd&&cue.excellentEnd<=cue.yellowEnd);
   assert.equal(cue.perfect,calculateShot(save.levels,delta).quality==='perfect');
   assert.equal(cue.position>=cue.greenStart&&cue.position<=cue.greenEnd,cue.perfect);
  }
 }
});
test('world arc follows the pitch axis, has an outward curve and samples projected distance uniformly',()=>{
 const a=momentumWorldPoint(0),b=momentumWorldPoint(1),m=momentumWorldPoint(.5);
 assert.equal(a[2],20.5);assert.ok(Math.abs(b[2]+4.9)<1e-8);assert.ok(m[0]<(a[0]+b[0])/2-1.5);
 const project=p=>({x:180-p[0]*20,y:600-p[2]*8});
 const path=momentumArcPath(project);assert.ok(path.length>180);
 for(let i=0;i<=100;i++){const q=momentumArcPoint(path,i/100);assert.ok([q.x,q.y,q.tx,q.ty].every(Number.isFinite));assert.ok(Math.abs(Math.hypot(q.tx,q.ty)-1)<1e-8);}
 const strokes=[],fills=[],ctx={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){strokes.push(this.strokeStyle)},fill(){fills.push(this.fillStyle)}};
 const game={state:'pitching',pitchDuration:1.52,pitchElapsed:1.2,save:initialSave(),momentumPhase:1};
 assert.equal(drawMomentumArc(ctx,game,project),true);
 assert.ok(strokes.includes('#4de38b')&&strokes.includes('#f8d766')&&strokes.includes('#de4953'));assert.equal(fills.length,2);
 assert.equal(drawMomentumArc(ctx,{...game,state:'aiming'},project),false);
});
test('touch uses the moving target displayed at the same instant',()=>{
 const old=globalThis.document;globalThis.document={getElementById(){return {hidden:true,style:{},classList:{add(){},remove(){}},setAttribute(){},removeAttribute(){}}}};
 try{
  for(const phase of [0,1,2,3,4,5])for(let ms=-60;ms<=60;ms+=3){
   const g=Object.create(BaseballGame.prototype);Object.assign(g,{state:'pitching',pitchDuration:1.52,pitchElapsed:focusWindow(1.52).center+ms/1000,save:initialSave(),momentumPhase:phase,last:1000});
   const expected=focusCue(g).quality;g.freezeSwing(false,1010);assert.equal(g.pendingShot.quality,expected);
  }
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
});

test('generated premium atlas is the verified transparent WebP and all seven art regions are used',()=>{
 const bytes=readFileSync(new URL('../assets/environment/momentum-cartoon.webp',import.meta.url));
 assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.equal(bytes.length,70698);
 assert.equal(createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex'),'a475c897cc1de180aed1c693ed9aa17ed6dd965c');
 const calls=[],transforms=[],ctx={save(){},restore(){},translate(...a){transforms.push(a)},rotate(...a){transforms.push(a)},scale(){},transform(...a){transforms.push(a)},drawImage(...a){calls.push(a)}};
 const image={complete:true,naturalWidth:512,naturalHeight:256};
 const game={state:'pitching',pitchDuration:1.52,pitchElapsed:1.2,save:initialSave(),momentumPhase:1};
 const project=p=>({x:180-p[0]*20,y:600-p[2]*8});
 assert.equal(drawMomentumArc(ctx,game,project,1,image),true);
 assert.ok(calls.length>=40&&calls.length<150);assert.ok(calls.every(a=>a[0]===image&&a.slice(1).every(Number.isFinite)));
 assert.ok(calls.some(a=>a[1]===400&&a[2]===150&&a[3]===100&&a[4]===76));
 for(const name of ['redEarly','amberEarly','green','amberLate','redLate']){
  const [x,y,w,h]=MOMENTUM_REGIONS[name];assert.ok(calls.some(a=>a[2]===y&&a[1]>=x-1e-8&&a[1]+a[3]<=x+w+1e-6&&a[4]===h),name);
 }
 assert.equal(drawMomentumArc(ctx,{...game,state:'aiming'},project,1,image),false);
});
test('all five textured bands remain contiguous and widen only lengthwise as Swing increases',()=>{
 const save=initialSave(),g={state:'pitching',pitchDuration:1.52,pitchElapsed:1.2,save,momentumPhase:1};
 const path=momentumArcPath(p=>({x:180-p[0]*20,y:600-p[2]*8})),width=momentumRibbonWidth(path);
 let last=0;
 for(const level of [1,5,20,60,1000,10000]){
  save.levels.swing=level;const cue=focusCue(g),bands=momentumBands(cue);
  assert.equal(bands[0].from,0);assert.equal(bands.at(-1).to,1);
  for(let i=1;i<bands.length;i++)assert.equal(bands[i-1].to,bands[i].from);
  assert.ok(bands.every(b=>b.to>=b.from));
  assert.ok(bands[2].to-bands[2].from>=last-1e-10);last=bands[2].to-bands[2].from;
  assert.equal(momentumRibbonWidth(path),width);
 }
});

test('momentum needle has constant arclength speed for the entire active pitch',()=>{
 for(const duration of [1.2,1.52,1.8]){
  const center=focusWindow(duration).center;
  for(let i=0;i<100;i++){
   const a=i/100*1.08*duration,b=(i+1)/100*1.08*duration;
   assert.ok(Math.abs(momentumPosition((b-center)*1000,duration)-momentumPosition((a-center)*1000,duration)-.01)<1e-10);
  }
 }
});
test('world guide stays inside portrait safe margins and clear of batter and pitcher centers',()=>{
 const camera=[-6.7,7.5,-20.5],target=[-.8,3.5,12];
 for(const [w,h] of [[320,740],[390,844],[430,930],[512,1112],[844,390]]){
  const project=p=>projectToScreen(camera,target,p,w,h,62),path=momentumArcPath(project);
  const width=momentumRibbonWidth(path),pitcher=project([0,2.5,20.5]),batter=project([-2.3,4,-5]);
  assert.ok(path);
  for(const p of path.points){
   assert.ok(p.x-width/2>0&&p.x+width*1.7<w,'arc must stay inside screen');
   assert.ok(p.x>Math.min(pitcher.x,batter.x)+width,'arc on free side of the actors');
  }
  assert.ok(path.points[0].x>pitcher.x+width);
  assert.ok(path.points.at(-1).x>batter.x+width*2);
 }
});

test('cartoon arrow preserves its proportions and aligns its tip to the scored arclength',()=>{
 const calls=[],transforms=[],ctx={save(){},restore(){},translate(...a){transforms.push(['translate',...a])},rotate(...a){transforms.push(['rotate',...a])},scale(){},transform(){},drawImage(...a){calls.push(a)}};
 const image={complete:true,naturalWidth:512,naturalHeight:256},game={state:'pitching',pitchDuration:1.52,pitchElapsed:1.2,save:initialSave(),momentumPhase:1};
 const project=p=>({x:180-p[0]*20,y:600-p[2]*8});const path=momentumArcPath(project),width=momentumRibbonWidth(path),p=momentumArcPoint(path,focusCue(game).position);
 assert.equal(drawMomentumArc(ctx,game,project,1,image),true);
 const a=calls.at(-1),tr=transforms.filter(x=>x[0]==='translate').at(-1);
 assert.equal(a[1],400);assert.equal(a[2],150);assert.ok(Math.abs(a[7]/a[8]-100/76)<1e-10);
 assert.ok(Math.abs(tr[1]-(p.x+p.ty*width*.36))<1e-8);assert.ok(Math.abs(tr[2]-(p.y-p.tx*width*.36))<1e-8);
});
