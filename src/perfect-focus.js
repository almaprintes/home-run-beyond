import {pitchTimingDeltaMs,timingQuality,batSpeedMs,clamp,perfectHalfMs} from './logic.js?v=0.77.152';
import {equipmentBonuses} from './cosmetic-catalog.js?v=0.77.152';

// Momentum: one simulation clock for the visible needle and scored contact.
// No slow motion or reaction cue: the green zone is the actual scoring window.
export const FOCUS_RATE=1;
export function focusWindow(duration=1.52,precision=0,swingLevel=1){
 const center=.91*duration-batSpeedMs()/1000,half=perfectHalfMs(swingLevel,precision)/1000;
 return {center,half,start:center-half,end:center+half};
}
export function focusEnabled(game){return game?.save?.showHints!==false}
export function focusSlowEnabled(){return false}
export function advanceFocusTime(elapsed,dt){return elapsed+Math.max(0,dt)}
// Expand the important center of the scale, preserving monotonic position.
// All boundaries use the same normalized error as timingQuality.
export function momentumPosition(deltaMs,duration=1.52,precision=0){
 const factor=1+clamp(precision||0,0,.25),center=focusWindow(duration).center;
 const d=deltaMs/factor;
 const knots=[[-Math.max(281,center*1000/factor),0],[-280,.12],[-132,.23],[0,.5],[132,.77],[280,.88],[Math.max(281,(1.08*duration-center)*1000/factor),1]];
 if(d<=knots[0][0])return 0;
 for(let i=1;i<knots.length;i++){
  const [a,p]=knots[i-1],[b,q]=knots[i];
  if(d<=b)return p+(q-p)*(d-a)/(b-a);
 }
 return 1;
}
export function focusCue(game){
 if(game?.state!=='pitching'||game.strikeCalled||!focusEnabled(game))return null;
 const duration=game.pitchDuration||1.52,precision=equipmentBonuses(game.save).precision,swingLevel=game.save?.levels?.swing||1;
 const t=game.pitchElapsed||0,half=perfectHalfMs(swingLevel,precision),delta=pitchTimingDeltaMs(t,duration);
 const quality=timingQuality(delta,{precision,swingLevel});
 return {position:momentumPosition(delta,duration,precision),greenStart:momentumPosition(-half,duration,precision),greenEnd:momentumPosition(half,duration,precision),quality,perfect:quality==='perfect',active:t>=0};
}
