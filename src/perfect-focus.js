import {pitchTimingDeltaMs,timingQuality,batSpeedMs,clamp,perfectHalfMs} from './logic.js?v=0.77.178';
import {equipmentBonuses} from './cosmetic-catalog.js?v=0.77.178';

// Momentum: one simulation clock for the visible needle and scored contact.
// No slow motion or reaction cue: the green zone is the actual scoring window.
export const FOCUS_RATE=1;
export function focusWindow(duration=1.52,precision=0,swingLevel=1,power=1){
 const center=.91*duration-batSpeedMs()/1000,half=perfectHalfMs(swingLevel,precision,'momentum',power)/1000;
 return {center,half,start:center-half,end:center+half};
}
export function focusEnabled(game){return game?.save?.showHints!==false}
export function focusSlowEnabled(){return false}
export function advanceFocusTime(elapsed,dt){return elapsed+Math.max(0,dt)}
// Uniform projected arclength per second, from release to strike.
 // A shift of the timing target changes its position, never the needle speed.
export function momentumPosition(deltaMs,duration=1.52,precision=0){
 const center=focusWindow(duration).center;
 return clamp((center+deltaMs/1000)/(1.08*duration),0,1);
}
// The whole target moves together; the scoring samples the same live target.
export function momentumTargetOffset(game,elapsed=game.pitchElapsed||0){
 if(!Number.isFinite(game.momentumPhase))return 0;
 return 36*Math.sin(game.momentumPhase+Math.max(0,elapsed)*3.1);
}
export function momentumTimingDeltaMs(game,elapsed=game.pitchElapsed||0){
 return pitchTimingDeltaMs(elapsed,game.pitchDuration||1.52)-momentumTargetOffset(game,elapsed);
}
export function focusCue(game){
 if(game?.save?.battingControl==='classic'||game?.state!=='pitching'||game.strikeCalled||!focusEnabled(game))return null;
 const duration=game.pitchDuration||1.52,precision=equipmentBonuses(game.save).precision,swingLevel=game.save?.levels?.swing||1;
 const t=game.pitchElapsed||0,half=perfectHalfMs(swingLevel,precision,'momentum',game.save?.levels?.power),raw=pitchTimingDeltaMs(t,duration),shift=momentumTargetOffset(game,t);
 const position=momentumPosition(raw,duration,precision);
 const boundary=ms=>momentumPosition(shift+ms,duration,precision),factor=1+clamp(precision||0,0,.25);
 const quality=timingQuality(raw-shift,{precision,swingLevel,power:game.save?.levels?.power});
 return {position,greenStart:boundary(-half),greenEnd:boundary(half),center:boundary(0),yellowStart:boundary(-280*factor),yellowEnd:boundary(280*factor),excellentStart:boundary(-132*factor),excellentEnd:boundary(132*factor),quality,perfect:quality==='perfect',active:t>=0};
}
// World coordinates beside the pitch line. The ribbon bows away from the ball
// and returns towards the strike point; perspective comes from the active camera.
export function momentumWorldPoint(t){
 const p=clamp(t,0,1);
 return [-4.5*p-2.6-1.75*Math.sin(Math.PI*p)+1.7*p*p,2.6-2*p,20.5-25.4*p];
}
export function momentumArcPath(project){
 const points=[];
 for(let i=0;i<=40;i++){
  const p=project(momentumWorldPoint(i/40));
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
  const last=points.at(-1),s=last?last.s+Math.hypot(p.x-last.x,p.y-last.y):0;
  points.push({...p,s});
 }
 const length=points.at(-1).s;if(length<12)return null;
 return {points,length};
}
export function momentumArcPoint(path,t){
 const s=clamp(t,0,1)*path.length,p=path.points;
 let i=1;while(i<p.length-1&&p[i].s<s)i++;
 const a=p[i-1],b=p[i],f=(s-a.s)/Math.max(1e-8,b.s-a.s);
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
 return {x:a.x+dx*f,y:a.y+dy*f,tx:dx/len,ty:dy/len};
}
function drawMomentumFallback(ctx,game,project,scale=1){
 const cue=focusCue(game);
 if(!cue||!ctx?.beginPath||!ctx?.moveTo||!ctx?.lineTo||!ctx?.stroke||!ctx?.fill||!ctx?.save||!ctx?.restore)return false;
 const path=momentumArcPath(project);if(!path)return false;
 const w=Math.max(9,Math.min(15,path.length*.055))*scale;
 const trace=(a,b)=>{
  ctx.beginPath();const start=momentumArcPoint(path,a);ctx.moveTo(start.x,start.y);
  const steps=Math.max(1,Math.ceil((b-a)*40));
  for(let i=1;i<=steps;i++){const p=momentumArcPoint(path,a+(b-a)*i/steps);ctx.lineTo(p.x,p.y);}
 };
 const stroke=(a,b,color,width)=>{if(b-a<1e-8)return;trace(a,b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();};
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 // Outline and narrow metallic light rail, with a continuous colour ribbon.
 stroke(0,1,'rgba(8,24,33,.88)',w+7);
 stroke(0,1,'rgba(205,235,237,.82)',w+3);
 ctx.lineCap='butt';
 const stops=[[0,cue.yellowStart,'#de4953'],[cue.yellowStart,cue.excellentStart,'#ef9950'],[cue.excellentStart,cue.greenStart,'#f8d766'],[cue.greenStart,cue.greenEnd,'#4de38b'],[cue.greenEnd,cue.excellentEnd,'#f8d766'],[cue.excellentEnd,cue.yellowEnd,'#ef9950'],[cue.yellowEnd,1,'#de4953']];
 for(const [a,b,color] of stops)stroke(a,b,color,w);
 // The marker is the only full-white travelling element. It does not flash,
 // enlarge the target or obscure the ball. Arrow aligned to the local tangent.
 const p=momentumArcPoint(path,cue.position),n=[-p.ty,p.tx],l=w*.85;
 const poly=(points,fill)=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath?.();ctx.fillStyle=fill;ctx.fill();};
 const vertex=(along,across)=>[p.x+p.tx*along+n[0]*across,p.y+p.ty*along+n[1]*across];
 // The arrow tip, not its center or leading glow, is the scored instant.
 poly([vertex(0,0),vertex(-l*1.9,l*.78),vertex(-l*1.45,0),vertex(-l*1.9,-l*.78)],'#102a38');
 poly([vertex(0,0),vertex(-l*1.68,l*.52),vertex(-l*1.28,0),vertex(-l*1.68,-l*.52)],'#fff9e8');
 ctx.beginPath();ctx.moveTo(p.x+n[0]*w*.6,p.y+n[1]*w*.6);ctx.lineTo(p.x-n[0]*w*.6,p.y-n[1]*w*.6);ctx.strokeStyle='#fff9e8';ctx.lineWidth=1.5;ctx.stroke();
 const center=momentumArcPoint(path,cue.center);
 ctx.lineCap='butt';ctx.beginPath();ctx.moveTo(center.x-center.ty*(w*.55),center.y+center.tx*(w*.55));ctx.lineTo(center.x+center.ty*(w*.55),center.y-center.tx*(w*.55));ctx.strokeStyle='rgba(255,255,255,.92)';ctx.lineWidth=1.2;ctx.stroke();
 ctx.restore();return true;
}

// Full silhouette extracted from the approved in-game illustration.
// No procedural reconstruction or longitudinal stretching: one similarity
// transform places the intact sculpture beside the pitch in screen space.
export const MOMENTUM_ATLAS='./assets/environment/momentum-sculpted.webp?v=0.77.178';
export const MOMENTUM_REGIONS=Object.freeze({
 rail:[0,0,255,545],redEarly:[0,0,255,545],redLate:[0,0,255,545],
 amberEarly:[256,0,255,545],amberLate:[256,0,255,545],
 green:[512,0,255,545],arrow:[0,548,74,72]
});
let art=null;
export function preloadMomentumArt(){
 if(!art&&typeof Image!=='undefined'){art=new Image();art.src=MOMENTUM_ATLAS;}
 return art;
}
export function momentumBands(cue){
 return [
  {from:0,to:cue.yellowStart,art:'redEarly'},
  {from:cue.yellowStart,to:cue.greenStart,art:'amberEarly'},
  {from:cue.greenStart,to:cue.greenEnd,art:'green'},
  {from:cue.greenEnd,to:cue.yellowEnd,art:'amberLate'},
  {from:cue.yellowEnd,to:1,art:'redLate'}
 ];
}
// Retain the old width helper for fallback geometry, not for the sculpted art.
export function momentumRibbonWidth(path,scale=1){
 return Math.max(16*scale,Math.min(26*scale,path.length*.085));
}
// Measured centerline and horizontal half-widths in approved source pixels.
// Endpoint caps remain tapered; the broad middle and painted rails are native.
const SOURCE_ROWS=[
 [43,40,4],[57.04,55,34],[70.52,70,44],[92.10,90,49],
 [116.47,115,49],[135.08,140,48],[148.92,165,47],
 [158.92,190,47],[165.25,215,47],[168.25,240,47.5],
 [168.58,265,47.5],[166.43,290,48],[161.17,315,48],
 [154.01,340,47],[145.57,365,45],[134.74,390,47],
 [121.57,415,46],[106.18,440,44],[88.19,465,43],
 [68.13,490,37],[54.18,509,24],[47,525,3]
];
const SOURCE_PATH={points:[],length:0};
for(const [x,y,half] of SOURCE_ROWS){
 const last=SOURCE_PATH.points.at(-1),s=last?last.s+Math.hypot(x-last.x,y-last.y):0;
 SOURCE_PATH.points.push({x,y,half,s});SOURCE_PATH.length=s;
}
export function momentumSculptedPoint(t){
 const s=clamp(t,0,1)*SOURCE_PATH.length,p=SOURCE_PATH.points;
 let i=1;while(i<p.length-1&&p[i].s<s)i++;
 const a=p[i-1],b=p[i],f=(s-a.s)/Math.max(1e-8,b.s-a.s);
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
 const tx=dx/len,ty=dy/len;
 return {x:a.x+dx*f,y:a.y+dy*f,tx,ty,half:(a.half+(b.half-a.half)*f)*Math.abs(ty)};
}
export function momentumSpriteLayout(project){
 const a=project(momentumWorldPoint(0)),b=project(momentumWorldPoint(1));
 if(!a||!b||![a.x,a.y,b.x,b.y].every(Number.isFinite))return null;
 const first=SOURCE_PATH.points[0],last=SOURCE_PATH.points.at(-1);
 const sx=last.x-first.x,sy=last.y-first.y,dx=b.x-a.x,dy=b.y-a.y;
 const length=Math.hypot(dx,dy);if(length<12)return null;
 const scale=length/Math.hypot(sx,sy);
 const angle=Math.atan2(dy,dx)-Math.atan2(sy,sx);
 const co=Math.cos(angle)*scale,si=Math.sin(angle)*scale;
 return {scale,angle,a:co,b:si,c:-si,d:co,x:a.x-co*first.x+si*first.y,y:a.y-si*first.x-co*first.y};
}
// Clip a longitudinal strip along the measured source curve. The image is
// unchanged underneath; only visibility of the two pigment overlays varies.
// The masks never include the blue/white rail or the lateral trail pixels.
function clipPigment(ctx,from,to){
 if(to-from<=1e-8)return false;
 const n=Math.max(2,Math.ceil((to-from)*64)),outer=[],inner=[];
 for(let i=0;i<=n;i++){
  const p=momentumSculptedPoint(from+(to-from)*i/n),r=Math.max(12,p.half+16);
  outer.push([p.x+p.ty*r,p.y-p.tx*r]);inner.push([p.x-p.ty*r,p.y+p.tx*r]);
 }
 ctx.beginPath();
 const polygon=outer.concat(inner.reverse());polygon.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
 ctx.closePath();ctx.clip();return true;
}
export function drawMomentumArc(ctx,game,project,scale=1,image=preloadMomentumArt()){
 const cue=focusCue(game);if(!cue)return false;
 if(!image||!image.complete||image.naturalWidth!==768||image.naturalHeight!==624||
    !ctx?.drawImage||!ctx?.transform||!ctx?.translate||!ctx?.rotate||!ctx?.clip||!ctx?.closePath||
    !ctx?.beginPath||!ctx?.moveTo||!ctx?.lineTo)
  return drawMomentumFallback(ctx,game,project,scale);
 const layout=momentumSpriteLayout(project);if(!layout)return false;
 const draw=(region)=>ctx.drawImage(image,...region,0,0,255,545);
 ctx.save();ctx.transform(layout.a,layout.b,layout.c,layout.d,layout.x,layout.y);
 // One draw for the intact, tapered red sculpture and both approved trails.
 draw(MOMENTUM_REGIONS.rail);
 // Two full-resolution transparent pigment overlays, with exact time masks.
 for(const [from,to,region] of [[cue.yellowStart,cue.yellowEnd,MOMENTUM_REGIONS.amberEarly],[cue.greenStart,cue.greenEnd,MOMENTUM_REGIONS.green]]){
  ctx.save();if(clipPigment(ctx,from,to))draw(region);ctx.restore();
 }
 // The separate original white/blue pointer is rotated as a rigid sprite.
 // Its left tip, rather than its center, marks the sampled instant.
 const p=momentumSculptedPoint(cue.position),nx=p.ty,ny=-p.tx;
 ctx.save();ctx.translate(p.x+nx*p.half*.48,p.y+ny*p.half*.48);
 ctx.rotate(Math.atan2(-ny,-nx)-Math.PI);
 ctx.drawImage(image,...MOMENTUM_REGIONS.arrow,-2,-33,74,72);
 ctx.restore();ctx.restore();return true;
}

// Original 0.77.151 contact cue and its timing assistance, isolated from Momentum.
export const CLASSIC_FOCUS_RATE=.90;
export function classicFocusWindow(duration=1.52,precision=0,swingLevel=1,power=1){
 const center=.91*duration-batSpeedMs()/1000,half=perfectHalfMs(swingLevel,precision,'classic',power)/1000;
 return {center,half,start:center-half,end:center+half};
}
export function classicFocusSlowEnabled(game){return game?.save?.battingControl==='classic'&&game.state==='pitching'&&focusEnabled(game)&&!game.save?.reducedEffects&&(game.save?.levels?.power||1)<=50;}
export function advanceClassicFocusTime(elapsed,dt,duration=1.52,precision=0,slow=true,swingLevel=1,power=1){
 let t=elapsed,remaining=Math.max(0,dt);
 if(!slow)return t+remaining;
 const {start,end}=classicFocusWindow(duration,precision,swingLevel,power);
 if(t<start){const step=Math.min(remaining,start-t);t+=step;remaining-=step;}
 if(t<end&&remaining>0){const step=Math.min(remaining,(end-t)/CLASSIC_FOCUS_RATE);t+=step*CLASSIC_FOCUS_RATE;remaining-=step;}
 return t+remaining;
}
export function classicFocusCue(game){
 if(game?.save?.battingControl!=='classic'||game?.state!=='pitching'||game.strikeCalled||!focusEnabled(game)||!(game.pitchElapsed>0))return null;
 const duration=game.pitchDuration||1.52,precision=equipmentBonuses(game.save).precision,swingLevel=game.save?.levels?.swing||1;
 const {start,end,half}=classicFocusWindow(duration,precision,swingLevel,game.save?.levels?.power),t=game.pitchElapsed;
 if(t<start-.38||t>end)return null;
 const quality=timingQuality(pitchTimingDeltaMs(t,duration),{precision,swingLevel,control:'classic',power:game.save?.levels?.power});
 const perfect=quality==='perfect',approach=clamp((t-(start-.38))/.38,0,1);
 return {perfect,approach,phase:perfect?clamp((t-start)/(2*half),0,1):0};
}
// An open reticle never covers the ball or the batter; no hit area or DOM control.
export function drawClassicFocus(ctx,x,y,diameter,game){
 const cue=classicFocusCue(game);
 if(!cue||!ctx?.arc||!ctx?.stroke||!ctx?.save||!ctx?.restore||!ctx?.beginPath)return false;
 const {perfect,approach,phase}=cue,base=Math.max(10,diameter*.5);
 const r=base+(perfect?9:10+(1-approach)*31);
 const reduced=!!game.save?.reducedEffects;
 ctx.save();
 ctx.globalAlpha=perfect?1:.32+approach*.55;
 ctx.strokeStyle=perfect?'#ffe18b':'#b4edff';
 ctx.lineWidth=perfect?2.8:1.6;
 if(!reduced){ctx.shadowColor=perfect?'#ffbf47':'#8de3ff';ctx.shadowBlur=perfect?10:4;}
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2+Math.PI/10;
  ctx.beginPath();ctx.arc(x,y,r,a,a+Math.PI*.30);ctx.stroke();
 }
 if(perfect){
  ctx.shadowBlur=0;
  ctx.globalAlpha=reduced?.72:Math.max(.12,.70*(1-phase));
  ctx.strokeStyle='#fff5d1';ctx.lineWidth=1.25;
  ctx.beginPath();ctx.arc(x,y,r+(reduced?5:4+phase*14),0,Math.PI*2);ctx.stroke();
  if(ctx.fillText){
   ctx.globalAlpha=1;ctx.fillStyle='#fff3ce';ctx.font='900 12px system-ui, sans-serif';ctx.textAlign='center';
   if(ctx.strokeText){ctx.lineWidth=3;ctx.strokeStyle='#13283a';ctx.strokeText('¡AHORA!',x,y-r-10);}
   ctx.fillText('¡AHORA!',x,y-r-10);
  }
 }
 ctx.restore();return true;
}
