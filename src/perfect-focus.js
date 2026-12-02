import {pitchTimingDeltaMs,timingQuality,batSpeedMs,clamp,perfectHalfMs} from './logic.js?v=0.77.156';
import {equipmentBonuses} from './cosmetic-catalog.js?v=0.77.156';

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
 if(game?.state!=='pitching'||game.strikeCalled||!focusEnabled(game))return null;
 const duration=game.pitchDuration||1.52,precision=equipmentBonuses(game.save).precision,swingLevel=game.save?.levels?.swing||1;
 const t=game.pitchElapsed||0,half=perfectHalfMs(swingLevel,precision),raw=pitchTimingDeltaMs(t,duration),shift=momentumTargetOffset(game,t);
 const position=momentumPosition(raw,duration,precision);
 const boundary=ms=>momentumPosition(shift+ms,duration,precision),factor=1+clamp(precision||0,0,.25);
 const quality=timingQuality(raw-shift,{precision,swingLevel});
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

// Approved Home Run Beyond cartoon asset sheet, unwrapped offline into a 512x256 atlas.
// Runtime geometry moves the artwork; it never redraws the bevels or lights.
export const MOMENTUM_ATLAS='./assets/environment/momentum-cartoon.webp?v=0.77.156';
export const MOMENTUM_REGIONS=Object.freeze({
 rail:[0,0,512,64],redEarly:[0,64,160,40],amberEarly:[160,64,160,40],
 green:[320,64,160,40],amberLate:[0,104,160,40],redLate:[160,104,160,40],
 arrow:[400,150,100,76]
});
let art=null;
export function preloadMomentumArt(){
 if(!art&&typeof Image!=='undefined'){
  art=new Image();art.src=MOMENTUM_ATLAS;
 }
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
export function momentumRibbonWidth(path,scale=1){
 return Math.max(16*scale,Math.min(26*scale,path.length*.085));
}
// Affine texture slices follow projected arclength. The transverse scale is
// independent of Swing; longitudinal samples repeat at a fixed pixel density.
// The channel narrows only at the two original tapered end caps.
function texturedBand(ctx,img,path,region,from,to,width,rail=false){
 if(to-from<=1e-8)return;
 const [sx,sy,sw,sh]=region;
 const total=path.length,unit=width/sh;
 let t=from;
 while(t<to-1e-9){
  // Split at the next small projected step, and at a mirrored texture seam.
  const u=(t*total)/unit,block=Math.floor(u/sw+1e-9),local=Math.max(0,Math.min(sw,u-block*sw));
  const seam=(block+1)*sw*unit/total;
  const end=Math.min(to,t+1/48,rail?to:Math.max(t+1e-8,seam));
  const a=momentumArcPoint(path,t),b=momentumArcPoint(path,end);
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  if(len>1e-6){
   const mid=(t+end)*.5,taper=Math.min(1,.08+Math.min(mid,1-mid)*17);
   const h=rail?width:width*taper;
   const sourceLen=rail?(end-t)*sw:Math.min(sw-local,(end-t)*total/unit);
   const reverse=!rail&&block%2===1;
   const sourceStart=rail?sx+t*sw:sx+(reverse?sw-local-sourceLen:local);
   if(sourceLen>1e-7){
    ctx.save();ctx.transform(dx/len,dy/len,-dy/len,dx/len,a.x,a.y);
    // Tiny internal overlap prevents hairline cracks, never cross a colour join.
    const destLen=len+(end<to-1e-9?.28:0);
    if(reverse){ctx.translate(destLen,0);ctx.scale(-1,1);}
    ctx.drawImage(img,sourceStart,sy,sourceLen,sh,0,-h/2,destLen,h);
    ctx.restore();
   }
  }
  t=end;
 }
}
export function drawMomentumArc(ctx,game,project,scale=1,image=preloadMomentumArt()){
 const cue=focusCue(game);
 if(!cue)return false;
 if(!image||!image.complete||image.naturalWidth!==512||image.naturalHeight!==256||!ctx?.drawImage||!ctx?.transform||!ctx?.translate||!ctx?.rotate||!ctx?.scale)
  return drawMomentumFallback(ctx,game,project,scale);
 const path=momentumArcPath(project);if(!path)return false;
 const width=momentumRibbonWidth(path,scale);
 ctx.save();
 texturedBand(ctx,image,path,MOMENTUM_REGIONS.rail,0,1,width,true);
 for(const band of momentumBands(cue))
  texturedBand(ctx,image,path,MOMENTUM_REGIONS[band.art],band.from,band.to,width*.70);
 // The arrow is a separate original sprite. Its exact tip is anchored to the
 // same arc parameter used to evaluate the touch. No enlargement of the target.
 const p=momentumArcPoint(path,cue.position),arrowScale=width/108;
 // Marker stays on the exterior, pointing ACROSS the channel at the exact
 // scored arclength. The entire green interval remains visible.
 const nx=p.ty,ny=-p.tx;
 ctx.save();ctx.translate(p.x+nx*width*.36,p.y+ny*width*.36);
 // The new white/blue cartoon sprite has its tip at bottom center.
 ctx.rotate(Math.atan2(-ny,-nx)-Math.PI/2);
 const [x,y,w,h]=MOMENTUM_REGIONS.arrow;
 ctx.drawImage(image,x,y,w,h,-w*.5*arrowScale,-(h-1)*arrowScale,w*arrowScale,h*arrowScale);
 ctx.restore();
 // A hairline across the band marks the exact sampled instant, without glow.
 if(ctx.beginPath&&ctx.moveTo&&ctx.lineTo&&ctx.stroke){
  ctx.beginPath();ctx.moveTo(p.x+nx*width*.34,p.y+ny*width*.34);
  ctx.lineTo(p.x-nx*width*.34,p.y-ny*width*.34);
  ctx.strokeStyle='#fff9e8';ctx.lineWidth=1.25*scale;ctx.stroke();
 }
 ctx.restore();return true;
}
