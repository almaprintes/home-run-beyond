import {BALLOON_RADIUS,BALLOON_CAPTURE_HEIGHT,rollBalloonSites,planBalloon,balloonPose} from './balloon-event.js?v=0.77.257';
import {planBallRest,advanceBallRest,advanceNutGroundRoll,NUT_TIP_SPEED} from './ball-settle.js?v=0.77.257';
import {traceTunnelPortal,tunnelCameraPose,tunnelCameraX} from './tunnel-challenge.js?v=0.77.102';
import {ballShapeProfile,ballSlopeBarrier} from './ball-shapes.js?v=0.77.257';
import {equipmentBonuses,EQUIPMENT_PACKS,packPieces,activeEquipmentPack,cosmeticItem,packAimFactor,packBalloonFactor,packBalloonChanceFactor,packBonusLabel} from './cosmetic-catalog.js?v=0.77.257';
import {Renderer,CanvasRenderer,lerp} from './engine.js?v=0.77.257';
import {drawWorld,groundAt,riverValleyHeight,freezeWaterAt,surfaceBelowBall,areaAt,traceBuildingCollision,traceFountainCollision,traceChampionStatueCollision,traceFarSolidCollision,traceStadiumContainerCollision,traceStadiumFenceCollision,traceStadiumScoreboardCollision,tryTunnelSquirrel,tunnelSquirrelPose,dryDecorAt,balloonLaunchSites} from './world.js?v=0.77.257';
import {traceSideBoundary,WORLD_CENTER_X,worldHalfWidthAt,worldHalfWidthSlopeAt,clampWorldX} from './biomes.js?v=0.77.257';
import {CAR_REWARD,GULL_REWARD,GLASS_COST,SAVE_KEY,sanitizeSave,initialSave,createCatalogTestSave,formatInt,upgradeCost,upgrade,bonusCredits,bonusProgress,BONUS_EVERY,claimBonus,skillMaxLevel,calculateShot,pitchTimingDeltaMs,pitchTimingGuide,swingPerfectHalfMs,settleShot,recordCareerHit,recordCareerStrike,careerSummary,forwardDistance,coinMultiplier,MILESTONES,COSMETICS,OUTFITS,BALL_STYLES,SHOP_SECTIONS,equipCosmetic,equipPack,qualityNames,clamp} from './logic.js?v=0.77.257';
import {recordDiscoveryShot,discoveredCount,nextDiscoveryHint,isDiscovered,discoveryRegion} from './discoveries.js?v=0.77.257';
import {GameAudio} from './audio.js?v=0.77.88';
import {hasRewardedAds,showRewardedAd} from './rewarded.js?v=0.77.88';
import {preciseAim,redirectShot,aimDegrees,aimCompassRotation,aimDirection,aimSweepPeriod} from './aiming.js?v=0.77.257';
import {BatterSprites,equipmentSupport} from './sprites.js?v=0.77.257';
import {cosmeticPreviewUrl} from './baked-assets.js?v=0.77.257';
import {ImpactEffects,hitStopDuration} from './impact-fx.js?v=0.77.257';
import {pitchBallSpin,initBallSpin,onSpinImpact,integratePhysicalSpin,advanceVisualSpin,freezeBallSpin} from './ball-spin.js?v=0.77.88';
import {traceTrafficCollision,trafficDeflection,registerTrafficHit} from './traffic.js?v=0.77.88';
import {advanceFocusTime,focusCue,momentumTimingDeltaMs,preloadMomentumArt,advanceClassicFocusTime,classicFocusWindow,classicFocusSlowEnabled,focusEnabled} from './perfect-focus.js?v=0.77.257';
import {pitcherReactionPlan,PITCH_WINDUP_SECONDS} from './pitcher.js?v=0.77.88';
import {traceAirTraffic,gullDeflection} from './gulls.js?v=0.77.88';
const el=id=>document.getElementById(id);
export const CAREER_SHARE_URL='https://almaprintes.github.io/home-run-beyond/';
export function careerShareText(stat){
 return ['HOME RUN BEYOND',stat.label+': '+stat.value,stat.note,CAREER_SHARE_URL].filter(Boolean).join('\n');
}
export function paintCareerShareCard(canvas,stat){
 canvas.width=1080;canvas.height=1080;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
 const space=stat.theme==='space';
 // The exported PNG uses the same stadium, gold border and red ribbon as
 // the approved unlock dialog; Canvas keeps the image available offline.
 const gradient=(x0,y0,x1,y1,stops)=>{const g=ctx.createLinearGradient(x0,y0,x1,y1);for(const [at,color] of stops)g.addColorStop(at,color);return g};
 const poly=(points,color)=>{ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.lineTo(...points[0]);ctx.fill()};
 const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
 const medal=(x,y,rx,ry,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()};
 rect(0,0,1080,1080,gradient(0,0,0,1080,[[0,'#062342'],[.46,'#0872b6'],[.72,'#39b2d6'],[1,'#0e3c39']]));
 const halo=ctx.createRadialGradient(540,370,0,540,370,500);halo.addColorStop(0,'#9ef7ffbd');halo.addColorStop(.45,'#26bfff60');halo.addColorStop(1,'#0c6ac000');rect(0,0,1080,1080,halo);
 for(let i=0;i<9;i++){const x=-130+i*160;poly([[540,350],[x,0],[x+65,0]],'#b9eaff12')}
 poly([[0,560],[90,510],[180,550],[300,490],[430,557],[590,515],[740,550],[875,500],[1080,555],[1080,710],[0,710]],'#245c59');
 for(const [x,y] of [[85,445],[995,445]]){
  const light=ctx.createRadialGradient(x,y,0,x,y,120);light.addColorStop(0,'#faffffda');light.addColorStop(1,'#c1f7ff00');rect(x-120,y-120,240,240,light);
  rect(x-4,y,8,210,'#647c88');for(let j=0;j<2;j++)for(let k=0;k<3;k++)rect(x-39+k*27,y-22+j*26,22,22,'#fffdf0');
 }
 rect(0,600,1080,88,'#163d45');
 for(let i=0;i<180;i++){const x=(i*113)%1080,y=607+(i*29)%65;medal(x,y,3,3,i%4?'#7facbf':'#e2c482')}
 rect(0,681,1080,9,'#e0b75b');
 rect(0,690,1080,390,gradient(0,690,0,1080,[[0,'#82bd35'],[.26,'#3d741b'],[.76,'#194532'],[1,'#437e14']]));
 for(let i=0;i<12;i++)poly([[i*112-220,690],[i*112-164,690],[i*112+40,1080],[i*112-16,1080]],'#d2ed7311');
 rect(0,688,1080,392,gradient(0,688,0,1080,[[0,'#071e3400'],[.42,'#071e34dd'],[1,'#082536b0']]));
 // Ribbons and plaques have the same red/gold and dark green palette.
 const gold=gradient(0,75,0,230,[[0,'#fff0a3'],[.45,'#d7952a'],[.85,'#ffdd7d'],[1,'#a96914']]);
 const red=gradient(0,82,0,235,[[0,'#ff5737'],[.35,'#d51217'],[.84,'#9f0814'],[1,'#ed3620']]);
 poly([[80,98],[270,116],[270,226],[80,245],[115,172]],gold);
 poly([[810,116],[1000,98],[965,172],[1000,245],[810,226]],gold);
 poly([[86,104],[264,122],[264,220],[88,237],[123,172]],red);
 poly([[816,122],[994,104],[957,172],[994,237],[816,220]],red);
 rect(150,76,780,157,gold);rect(157,83,766,143,red);
 const plaque=(top,bottom)=>{poly([[151,top],[929,top],[975,(top+bottom)/2],[929,bottom],[151,bottom],[105,(top+bottom)/2]],gradient(0,top,0,bottom,[[0,'#fff0a3'],[.45,'#d7952a'],[.85,'#ffdd7d'],[1,'#a96914']]));poly([[155,top+7],[925,top+7],[965,(top+bottom)/2],[925,bottom-7],[155,bottom-7],[115,(top+bottom)/2]],gradient(0,top,0,bottom,[[0,'#23605a'],[.65,'#0a3538'],[1,'#0b4541']]))};
 plaque(395,555);
 // Large value remains the main visual focus.
 rect(104,568,872,185,gradient(0,568,0,753,[[0,'#092e4cbb'],[1,'#07182be8']]));
 rect(105,761,870,137,gradient(0,761,0,898,[[0,'#173d66dd'],[1,'#172441ee']]));
 // Gold laurels frame the original baseball / astronomical emblem.
 for(const sign of [-1,1]){
  ctx.strokeStyle='#e5ad39';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(540+sign*50,383);ctx.quadraticCurveTo(540+sign*160,327,540+sign*110,258);ctx.stroke();
  for(let i=0;i<6;i++){const y=270+i*19,x=540+sign*(116+Math.sin(i*.65)*16-i*5);ctx.fillStyle=gold;ctx.beginPath();ctx.ellipse(x+sign*13,y,8,20,sign*.67,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(x-sign*13,y+8,7,17,-sign*.74,0,Math.PI*2);ctx.fill()}
 }
 ctx.strokeStyle='#e6ad42';ctx.lineWidth=12;ctx.strokeRect(12,12,1056,1056);ctx.strokeStyle='#fff0a5';ctx.lineWidth=2;ctx.strokeRect(24,24,1032,1032);
 // Explicit left-origin positioning avoids WebKit's mixed emoji/text centering
 // inconsistency. Every line is independently measured and constrained.
 ctx.textAlign='left';ctx.textBaseline='middle';ctx.direction='ltr';
 const font=(size,weight=900)=>{ctx.font=weight+' '+size+'px system-ui, sans-serif'};
 const metrics=t=>{
  const m=ctx.measureText(t),width=m.width||0;
  const left=Number.isFinite(m.actualBoundingBoxLeft)?Math.max(0,m.actualBoundingBoxLeft):0;
  const right=Number.isFinite(m.actualBoundingBoxRight)?Math.max(width,m.actualBoundingBoxRight):width;
  return {left,right,width:left+right};
 };
 const line=(t,y,size,color,weight=900,maxWidth=860)=>{
  font(size,weight);ctx.textAlign='left';ctx.direction='ltr';ctx.fillStyle=color;
  let m=metrics(t);
  while(m.width>maxWidth&&size>8){font(--size,weight);m=metrics(t)}
  // maxWidth remains a final Canvas guard even if a browser reports unusual metrics.
  const available=Math.min(maxWidth,m.width),scale=m.width?available/m.width:1;
  const x=540-available/2+m.left*scale;
  ctx.fillText(t,x,y,Math.max(1,maxWidth-m.left*scale));
 };
 const wrap=(t,size,maxWidth,maxHeight,maxLines=3)=>{
  const words=String(t||'').trim().split(/\s+/).filter(Boolean);
  for(let px=size;px>=8;px--){font(px);const lines=[];let current='';
   const fits=s=>metrics(s).width<=maxWidth;
   for(const word of words){
    const next=current?current+' '+word:word;
    if(fits(next)){current=next;continue}
    if(current){lines.push(current);current=''}
    if(fits(word)){current=word;continue}
    // Unbroken tokens are split by grapheme, not UTF-16 code units.
    const chars=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(word),x=>x.segment):Array.from(word);
    for(const ch of chars){if(current&&!fits(current+ch)){lines.push(current);current=''}current+=ch}
   }
   if(current)lines.push(current);
   if(lines.length<=maxLines&&lines.every(fits)&&lines.length*px*1.25<=maxHeight)return {lines,size:px};
  }
  // Real catalog fields never reach this branch; preserve the full string with
  // a bounded final draw instead of allowing an overflow or silent truncation.
  return {lines:[String(t||'')],size:8};
 };
 const block=(t,y,size,color,maxWidth,maxHeight,maxLines=3)=>{
  const a=wrap(t,size,maxWidth,maxHeight,maxLines);
  a.lines.forEach((v,i)=>line(v,y+(i-(a.lines.length-1)/2)*a.size*1.25,a.size,color,900,maxWidth));
 };
 line('HOME RUN',125,70,'#fff4c9');line('B E Y O N D',199,46,'#ffdc80');
 // Original baseball emblem, no external art or network dependency.
 ctx.save();ctx.translate(540,330);
 if(space){ctx.strokeStyle='#c1c6f599';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,0,125,39,-.42,0,Math.PI*2);ctx.stroke();const planet=ctx.createRadialGradient(-22,-25,2,0,0,63);planet.addColorStop(0,'#e1edff');planet.addColorStop(.42,'#789ce3');planet.addColorStop(1,'#263f92');ctx.fillStyle=planet;ctx.beginPath();ctx.arc(0,0,62,0,Math.PI*2);ctx.fill();}
 else {const ball=ctx.createRadialGradient(-20,-25,0,0,0,58);ball.addColorStop(0,'#fffdf2');ball.addColorStop(1,'#c7c0ad');ctx.fillStyle=ball;ctx.beginPath();ctx.arc(0,0,58,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#b63232';ctx.lineWidth=4;for(const sign of [-1,1]){ctx.beginPath();ctx.moveTo(sign*31,-43);ctx.quadraticCurveTo(sign*4,0,sign*31,43);ctx.stroke();for(let j=-3;j<=3;j++){const y=j*11,x=sign*(17+Math.abs(j)*3);ctx.beginPath();ctx.moveTo(x-6,y-3);ctx.lineTo(x+6,y+3);ctx.stroke()}}}
 ctx.restore();
 block(stat.label,478,48,'#fff6e3',840,130,3);
 block(stat.value,655,112,'#ffdc80',860,172,3);
 if(stat.note)block(stat.note,834,30,'#fff6e3',850,120,4);
 ctx.fillStyle='#e7b958';ctx.fillRect(210,925,660,2);
 line('¿PUEDES SUPERARME?',958,34,'#fff4c9');
 line('almaprintes.github.io/home-run-beyond/',1000,23,'#d4e4ee',800,860);
 return canvas;
}
export function careerSharePayload(stat,file,nav){
 const text=careerShareText(stat);
 const withFile={title:'Home Run Beyond',text,files:file?[file]:[]};
 if(file&&typeof nav?.canShare==='function'){try{if(nav.canShare(withFile))return withFile}catch{}}
 return {title:'Home Run Beyond',text};
}

// Rozamiento continuo por segundo: una cola de rodadura algo más larga,
// independiente de los FPS, sin alterar el vuelo ni la pérdida al rebotar.
// Preserve flat-ground balance; progressively reduce viscous drag on steep terrain.
export const STEEP_GRADE=.25,BEACH_STEEP_GRADE=.32,SNOW_STEEP_GRADE=.30;
const snowProfile=profile=>profile?.shape==='lumpy'&&profile.weight===.72;
const settleGrade=profile=>snowProfile(profile)?SNOW_STEEP_GRADE:beachProfile(profile)?BEACH_STEEP_GRADE:STEEP_GRADE;
const beachProfile=profile=>profile?.shape==='sphere'&&profile.weight===.22;
const steepBlend=grade=>clamp((grade-STEEP_GRADE)/.25,0,1);
export function groundRollRetention(type,dt,grade=0){
 const friction=type==='road'?1.05:type==='paving'?1.25:2.05;
 const scale=naturalGround(type)?1-.70*steepBlend(grade):1;
 return Math.exp(-friction*scale*Math.max(0,Number(dt)||0));
}
// Sample the same dry terrain height as the contact solver. Do not treat
// discontinuities at roads, puddles, or solid objects as artificial slopes.
const naturalGround=type=>['grass','rock','sand','snow'].includes(type);
const slopeThreshold=type=>type==='sand'?.045:type==='snow'?.035:.025;
export function terrainSlopeAt(x,z,ground=groundAt(x,z)){
 if(z<1578||!naturalGround(ground.type))return {x:0,z:0};
 const e=.35;
 const derivative=(a,b)=>{
  const left=a.type===ground.type,right=b.type===ground.type;
  return left&&right?(b.y-a.y)/(2*e):left?(ground.y-a.y)/e:right?(b.y-ground.y)/e:0;
 };
 return {x:derivative(groundAt(x-e,z),groundAt(x+e,z)),z:derivative(groundAt(x,z-e),groundAt(x,z+e))};
}
// Resolve the incoming velocity into normal and tangential components.
export function terrainContactNormal(slope){
 const d=Math.hypot(slope.x,1,slope.z);
 return {x:-slope.x/d,y:1/d,z:-slope.z/d};
}
export function terrainBounceVelocity(velocity,normal,restitution,retention){
 const dot=velocity.x*normal.x+velocity.y*normal.y+velocity.z*normal.z;
 if(dot>=0)return {...velocity,impact:0};
 return {
  x:(velocity.x-dot*normal.x)*retention-dot*restitution*normal.x,
  y:(velocity.y-dot*normal.y)*retention-dot*restitution*normal.y,
  z:(velocity.z-dot*normal.z)*retention-dot*restitution*normal.z,
  impact:-dot
 };
}
// High-risk rubber ball: preserve impact energy, never create it.
export function bouncyImpactCoefficients(material,bounces=0){
 const soft=['grass','dirt','sand','snow','rubber','wood'].includes(material);
 const decay=Math.min(.18,Math.max(0,bounces-8)*.003);
 return {restitution:(soft?(material==='sand'||material==='snow'?.72:.87):.95)-decay,retention:(soft?.86:.95)-decay*.5};
}
export function bouncyGroundBounce(velocity,normal,material,ball){
 const {restitution,retention}=bouncyImpactCoefficients(material,ball.bounces||0);
 const v=terrainBounceVelocity(velocity,normal,restitution,retention);
 // Only a genuine, energetic impact can produce a wild directional change.
 // Rotate around the contact normal, preserving speed and separating velocity.
 const dot=v.x*normal.x+v.y*normal.y+v.z*normal.z;
 const t={x:v.x-dot*normal.x,y:v.y-dot*normal.y,z:v.z-dot*normal.z};
 if(v.impact<4||Math.hypot(t.x,t.y,t.z)<5)return v;
 const seed=Math.sin(Math.floor(ball.x*4)*12.9898+Math.floor(ball.z*4)*78.233+(ball.bounces||0)*37.719)*43758.5453;
 const u=seed-Math.floor(seed),angle=u<.20?(u<.10?-1:1)*(Math.PI*(.73+.24*(u% .10)/.10)):(u-.60)*1.5;
 const c=Math.cos(angle),s=Math.sin(angle);
 const cross={x:normal.y*t.z-normal.z*t.y,y:normal.z*t.x-normal.x*t.z,z:normal.x*t.y-normal.y*t.x};
 return {x:t.x*c+cross.x*s+dot*normal.x,y:t.y*c+cross.y*s+dot*normal.y,z:t.z*c+cross.z*s+dot*normal.z,impact:v.impact};
}
export function terrainRollAcceleration(x,z,ground=groundAt(x,z),normal=null,profile=ballShapeProfile(),spin=null,speed=0){
 const s=terrainSlopeAt(x,z,ground),grade=Math.hypot(s.x,s.z);
 if(grade<STEEP_GRADE&&grade<=slopeThreshold(ground.type)/profile.weight+ballSlopeBarrier(profile,spin,speed))return {x:0,z:0};
 // Tangential gravity, including the inertia of a rolling solid sphere.
 const gravityBlend=clamp((grade-STEEP_GRADE)/(beachProfile(profile)?BEACH_STEEP_GRADE-STEEP_GRADE:.10),0,1),weight=profile.weight+(1-profile.weight)*gravityBlend;
 const factor=-(5/7)*9.81*weight/(1+grade*grade);
 let ax=s.x*factor,az=s.z*factor;
 const side=Math.sign(x-WORLD_CENTER_X);
 if(Math.abs(x-WORLD_CENTER_X)>=worldHalfWidthAt(z)-1.46){
  const slope=worldHalfWidthSlopeAt(z),outward=side*ax-slope*az;
  if(outward>0){const t=outward/(1+slope*slope);ax-=side*t;az+=slope*t;}
 }
 // An actual blocking wall can support the ball; retain downhill motion
 // parallel to the obstacle, rather than endlessly pushing into it.
 if(normal&&Math.abs(normal.y)<.5){
  const length=normal.x**2+normal.z**2,dot=ax*normal.x+az*normal.z;
  if(length>1e-8&&dot<0){ax-=dot*normal.x/length;az-=dot*normal.z/length;}
 }
 return {x:ax,z:az};
}
// Low-speed settling applies to gentle ground only. A pronounced, unblocked
// descent must never have gravity cancelled by the timer.
export const SLOW_SLOPE_SECONDS=.80,SLOW_SLOPE_BLEND=.35,SLOW_ROLL_ENTER=1.25,SLOW_ROLL_EXIT=1.35;
export const FINAL_REST_SPEED=.35,MAX_FINAL_TILT_SECONDS=1.1;
export function slowSlopeResistance(grade,speed,acceleration,elapsed,dt,profile=null){
 if(grade>=settleGrade(profile)&&acceleration>1e-5)return {time:0,blend:0};
 const prior=Math.max(0,Number(elapsed)||0);
 const eligible=Number.isFinite(grade)&&Number.isFinite(acceleration)&&Number.isFinite(speed)&&speed>=0&&speed<=(prior>0?SLOW_ROLL_EXIT:SLOW_ROLL_ENTER);
 const time=eligible?prior+Math.max(0,dt):0;
 // Keep the verified downhill window before applying resistance; a flat
 // surface needs no extra time for gravity to reverse an uphill roll.
 const slope=grade>.001;
 const wait=slope?(snowProfile(profile)?1.05:1.4):SLOW_SLOPE_SECONDS;
 const blend=slope?(snowProfile(profile)?.45:.6):SLOW_SLOPE_BLEND;
 const t=Math.max(0,Math.min(1,(time-wait)/blend));
 return {time,blend:t*t*(3-2*t)};
}
// Keep the launch composition while the ball departs in real simulation time.
export const LAUNCH_VIEW_SECONDS=.65;
export function flightTimeScale(speed,launchView=false){return launchView?1:clamp(speed/58,1,22)}
export const ICE_SLOW_SECONDS=2,ICE_SLOW_RATE=.28,SNOW_TICK=1/120;
// Wall-time presentation only. The snowball's physics ticks remain identical.
export function snowPresentationDelta(ball,dt,enabled=true){
 if(!enabled||!(ball?.iceSlowRemaining>0))return dt;
 const slow=Math.min(dt,ball.iceSlowRemaining);
 ball.iceSlowRemaining=Math.max(0,ball.iceSlowRemaining-slow);
 return dt-slow+slow*ICE_SLOW_RATE;
}
export const SHOT_ORBIT_SECONDS=4;
export function createShotOrbit(ball,camera,target){
 const angle=Math.atan2(camera[0]-ball.x,camera[2]-ball.z);
 const radius=40;
 // Find a safe height around the entire orbit, not just its first point.
 // Existing obstruction fading keeps the ball visible behind nearby facades.
 let height=ball.y+22;
 for(let i=0;i<72;i++){
  const a=i*Math.PI/36;
  const x=ball.x+Math.sin(a)*radius,z=ball.z+Math.cos(a)*radius;
  height=Math.max(height,surfaceBelowBall({x,y:1e6,z}).y+7);
 }
 return {elapsed:0,angle,radius,height,origin:[...camera],originTarget:[...target],ball:{x:ball.x,y:ball.y,z:ball.z}};
}
export function shotOrbitPose(orbit,elapsed){
 const t=clamp(elapsed/SHOT_ORBIT_SECONDS,0,1),a=orbit.angle+t*Math.PI*2,b=orbit.ball;
 const blend=clamp(elapsed/.40,0,1);
 const initialRadius=Math.hypot(orbit.origin[0]-b.x,orbit.origin[2]-b.z);
 const radius=lerp(initialRadius,orbit.radius,blend);
 const height=lerp(orbit.origin[1],orbit.height,blend)+4*Math.sin(Math.PI*t);
 const destination=elapsed<=0?[...orbit.origin]:[b.x+Math.sin(a)*radius,height,b.z+Math.cos(a)*radius];
 return {camera:destination,
  target:[b.x,b.y,b.z].map((v,i)=>lerp(orbit.originTarget[i],v,blend)),zoom:58};
}
export class BaseballGame{
 constructor(){this.state='menu';this.shopSection='bat';this.musicClock=0;this.lastRender=0;this.pitch=0;this.swing=0;this.pitchElapsed=0;this.swingElapsed=0;this.pitchDuration=1.52;this.simElapsed=0;this.distance=0;this.ball=null;this.pendingShot=null;this.activePointer=null;this.flightPointer=null;this.aimElapsed=0;this.aimAngle=0;this.camera=[-6.7,7.5,-20.5];this.target=[-.8,3.5,12];this.clock=0;this.last=0;this.fpsClock=0;this.frames=0;this.fps=60;this.qualityClock=0;this.stopped=false;this.toastTimer=0;this.toastText='';this.shake=0;this.audio=new GameAudio();this.impactFX=new ImpactEffects();this.contactHold=0;this.visualSwingElapsed=0;this.fxCamera=null;this.rewardPending=false;this.strikeCalled=false;
 try{this.save=sanitizeSave(JSON.parse(localStorage.getItem(SAVE_KEY)))}catch{this.save=initialSave()}
 this.audio.enabled=this.save.sound;this.audio.voiceEnabled=this.save.voice;this.batColor=COSMETICS.find(c=>c.id===this.save.equipped)?.color||'#e7b56e';
 try{this.renderer=new Renderer(el('world'))}catch(e){console.warn('WebGL2 no disponible; utilizando reserva gráfica 2D',e);const oldCanvas=el('world'),freshCanvas=oldCanvas.cloneNode(false);oldCanvas.replaceWith(freshCanvas);this.renderer=new CanvasRenderer(freshCanvas)}this.renderer.game=this;
 preloadMomentumArt();this.spriteReady=false;this.sprites=new BatterSprites(el('character-overlay'));
 this.sprites.load().then(ok=>{
  this.spriteReady=ok;
  this.sprites.prepareEquipment(this.save);
  if(typeof document!=='undefined'&&!el('shop')?.hidden)this.renderShop();
 }).catch(err=>console.warn('Bateador 2.5D no disponible',err));
 this.initUI();this.applySettings();this.drawUI();this.showMenu();requestAnimationFrame(now=>this.frame(now));}
 persist(){if(this.catalogTestOriginal)return;try{localStorage.setItem(SAVE_KEY,JSON.stringify(this.save))}catch(e){if(e?.name!=='SecurityError')console.warn('No se pudo guardar el progreso',e)}}
 get catalogTestActive(){return !!this.catalogTestOriginal}
 setCatalogTestMode(active){
  if(!['menu','ready','rest'].includes(this.state)||this.rewardPending)return false;
  if(Boolean(active)===this.catalogTestActive)return true;
  if(active){
   this.catalogTestOriginal=this.save;
   this.save=createCatalogTestSave(this.catalogTestOriginal);
  }else{
   this.save=this.catalogTestOriginal;
   this.catalogTestOriginal=null;
  }
  this.batColor=COSMETICS.find(c=>c.id===this.save.equipped)?.color||'#e7b56e';
  this.closeItemPreview(false);el('shop').hidden=true;el('settings').hidden=true;
  this.applySettings();this.showMenu();
  this.sprites?.prepareEquipment?.(this.save);
  return true;
 }
 // A fresh pointer, separate from the batting gesture, controls playback only.
 beginFlightHold(e){
  if(this.state!=='flight'||!this.ball||this.flightPointer!=null||this.stopped||this.worldStudio)return false;
  if(e.pointerType==='mouse'&&e.button!==0)return false;
  if(e.target?.closest?.('button,a,input,select,textarea,[role="button"],.brand,.menu-brand'))return false;
  this.flightPointer=e.pointerId;
  e.preventDefault?.();
  try{e.currentTarget?.setPointerCapture?.(e.pointerId)}catch{}
  this.updateFlightPlaybackIndicator();return true;
 }
 endFlightHold(e=null){
  if(e&&e.pointerId!==this.flightPointer)return false;
  if(this.flightPointer==null)return false;
  this.flightPointer=null;this.updateFlightPlaybackIndicator();return true;
 }
 flightPlaybackRate(){return this.state==='flight'&&this.flightPointer!=null?2:1;}
 flightPlaybackDelta(dt){
  const virtual=Math.max(0,Number(dt)||0)*this.flightPlaybackRate();
  return this.state==='flight'&&this.save?.equippedBall==='nieve'?snowPresentationDelta(this.ball,virtual,!this.save?.reducedEffects):virtual;
 }
 updateFlightPlaybackIndicator(){
  if(typeof document==='undefined')return;
  const label=el('flight-playback');if(!label)return;
  const active=this.flightPlaybackRate()===2;
  const visible=this.state==='flight'&&(active||this.save?.showHints!==false);
  if(label.hidden===visible)label.hidden=!visible;
  const text=active?'⏩ ×2 · SUELTA PARA VOLVER A 1×':'Mantén pulsado para avanzar ×2';
  if(label.textContent!==text)label.textContent=text;
  label.classList?.toggle?.('accelerated',active);
 }
 initUI(){const click=(id,fn)=>el(id).addEventListener('click',e=>{e.preventDefault();fn(e)});
 const pitchSurface=el('pitch-surface'),action=el('action');
 // A single control path regardless of where the finger starts on iPhone.
 // The pointer stays captured while aiming; only its matching release fires.
 const beginHold=e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  if(this.state==='ready'){e.preventDefault();this.onAction();return}
  if(this.state!=='pitching'||this.strikeCalled||this.activePointer!==null||this.pitchElapsed<0)return;
  e.preventDefault();
  this.activePointer=e.pointerId;
  try{e.currentTarget.setPointerCapture?.(e.pointerId)}catch{}
  this.onAction(e.timeStamp);
 };
 action.addEventListener('pointerdown',beginHold);
 pitchSurface.addEventListener('pointerdown',beginHold);
 const flightSurface=el('app');
 flightSurface.addEventListener('pointerdown',e=>this.beginFlightHold(e));
 flightSurface.addEventListener('lostpointercapture',e=>this.endFlightHold(e));
 const release=e=>{
  this.endFlightHold(e);
  if(this.activePointer===null||e.pointerId!==this.activePointer)return;
  this.activePointer=null;
  if(this.state==='aiming'){e.preventDefault?.();this.swingBat(false,e.timeStamp)}
 };
 for(const target of [pitchSurface,action]){
  target.addEventListener('pointerup',release);
  target.addEventListener('pointercancel',release);
  target.addEventListener('lostpointercapture',release);
 }
 window.addEventListener('pointerup',release);
 window.addEventListener('pointercancel',release);
 window.addEventListener('blur',()=>this.endFlightHold());
 click('again',()=>this.resetAndPitch());
 click('orbit-skip',()=>this.completeShotOrbit());
 click('start',()=>{this.save.seenIntro=true;this.persist();el('welcome').hidden=true;this.playFromMenu()});
 click('guide-close',()=>{el('welcome').hidden=true;this.showMenu()});
 click('menu-play',()=>this.playFromMenu());
 click('menu-shop',()=>this.openShop());
 click('discovery-close',()=>this.closeDiscovery());
 click('discovery-dismiss',()=>this.advanceDiscovery());
 click('discovery-shop',()=>{
  if(this.latestDiscoveryCategory)this.shopSection=this.latestDiscoveryCategory;
  this.closeDiscovery();this.openShop();
 });
 click('menu-settings',()=>this.openSettings());
 click('menu-career',()=>this.openCareerStats());
 click('career-close',()=>this.closeCareerStats());
 click('career-back',()=>this.closeCareerStats());
 click('career-share-close',()=>this.closeCareerShare());
 click('career-share-send',()=>this.sendCareerShare());
 click('career-share-copy',()=>this.copyCareerShare());
 click('career-share-save',()=>this.saveCareerShare());
 click('menu-return',()=>this.showMenu());
 click('settings-close',()=>this.closeSettings());
 click('settings-guide',()=>{this.closeSettings();el('welcome').hidden=false});
 click('settings-reset',()=>this.resetProgress());
 for(const category of [...Object.keys(SHOP_SECTIONS),'pack'])click('shop-tab-'+category,()=>{this.shopSection=category;el('shop-scroll').scrollTop=0;this.renderShop()});
 for(const key of ['sound','voice','music','vibration','showHints','reducedEffects','batterySaver','cinematicCamera'])
  click('settings-'+key,()=>this.toggleSetting(key));
 el('settings-battingControl').addEventListener('change',event=>{
   this.setBattingControl(event.target.value);
  });
  el('settings-graphics').addEventListener('change',event=>{
  this.save.graphics=['auto','high','low'].includes(event.target.value)?event.target.value:'auto';
  this.persist();this.applySettings();this.renderSettings();
 });
 click('shop-open',()=>this.openShop());click('shop-close',()=>this.closeShop());
 click('item-preview-close',()=>this.closeItemPreview());click('item-preview-back',()=>this.closeItemPreview());
 click('item-preview-retry',()=>{if(this.itemPreview)this.loadItemPreview(this.itemPreview)});
 el('item-preview').addEventListener('click',e=>{if(e.target===el('item-preview'))this.closeItemPreview()});click('sound',()=>this.toggleSetting('sound'));
 for(const key of ['power','swing','multiplier'])click('up-'+key,()=>this.buyUpgrade(key));
 document.addEventListener('keydown',e=>{
  if(this.state==='squirrel'||this.state==='balloon')return;
  if(this.state==='orbit'){if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();this.completeShotOrbit()}return}
  if(this.itemPreview&&!el('item-preview').hidden){
   if(e.key==='Escape'){e.preventDefault();this.closeItemPreview();return}
   if(e.key==='Tab'){
    const buttons=['item-preview-close','item-preview-retry','item-preview-back'].map(el).filter(b=>b&&!b.hidden&&!b.disabled);
    const i=buttons.indexOf(document.activeElement),next=e.shiftKey?(i<=0?buttons.length-1:i-1):(i+1)%buttons.length;
    e.preventDefault();buttons[next]?.focus?.();
   }
   return;
  }
  if(e.key==='Escape'){
   if(this.careerShareSelection){this.closeCareerShare();return}
   if(this.careerStatsOpen){this.closeCareerStats();return}
   if(!el('discovery-banner').hidden){this.closeDiscovery();return}
   if(!el('welcome').hidden){el('welcome').hidden=true;this.showMenu();return}
   if(!el('settings').hidden){this.closeSettings();return}
   if(!el('shop').hidden){this.closeShop();return}
   if(this.state==='rest'){this.showMenu();return}
  }
  if(e.code==='Space'||e.code==='Enter'){
   if(e.repeat||this.careerStatsOpen||!el('welcome').hidden||!el('shop').hidden||!el('discovery-banner').hidden||!el('settings').hidden||!el('main-menu').hidden)return;
   if(['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement?.tagName))return;
   e.preventDefault();if(this.state==='rest')this.resetAndPitch();else this.onAction(e.timeStamp);
  }
 });
 document.addEventListener('keyup',e=>{if((e.code==='Space'||e.code==='Enter')&&this.state==='aiming'&&this.activePointer===null){e.preventDefault();this.swingBat(false,e.timeStamp)}});
 document.addEventListener('visibilitychange',()=>{this.last=0;this.stopped=document.hidden;if(document.hidden){this.endFlightHold();this.audio?.stopFlightWind?.()}});
 document.addEventListener('contextmenu',e=>e.preventDefault());
 this.debug=new URLSearchParams(location.search).has('debug');if(this.debug)el('quality').classList.remove('low');
 }
 showMenu(){
  this.endFlightHold();
  this.audio?.stopFlightWind?.();this.launchView=false;this.launchCamera=null;this.shotOrbit=null;this.pendingResult=null;if(el('orbit-skip'))el('orbit-skip').hidden=true;
  this.closeCareerStats(false);this.closeDiscovery();this.clearTransientToast();this.clearEncounterReward?.();
  this.state='menu';this.activePointer=null;this.ball=null;this.pendingShot=null;
  this.impactFX?.clear();this.shake=0;this.camera=[-6.7,7.5,-20.5];this.target=[-.8,3.5,12];
  el('main-menu').hidden=false;el('hud').hidden=true;el('controls').hidden=true;
  el('run-info').hidden=true;el('region').hidden=true;el('result').hidden=true;this.updateBiomeIndicator();
  el('upgrades').hidden=true;el('pitch-surface').hidden=true;el('aim-feedback').hidden=true;
  el('aim').hidden=true;el('welcome').hidden=true;el('menu-return').hidden=true;
  this.musicClock=0;this.drawUI();
 }
 playFromMenu(){
  if(this.careerStatsOpen||!el('shop').hidden||!el('settings').hidden||!el('discovery-banner').hidden)return;
  const start=()=>{
   el('menu-play').disabled=false;
   el('menu-play').querySelector('strong').textContent='JUGAR';
   el('main-menu').hidden=true;el('hud').hidden=false;
   this.state='ready';this.resetAndPitch();
  };
  const tasks=[];
  // Desbloquear WebAudio dentro del gesto y precargar el golpe real antes del pitcher.
  if(this.audio?.enabled&&this.audio?.prepareRecorded)tasks.push(this.audio.prepareRecorded('bat'));
  if(this.sprites?.prepareEquipment)tasks.push(this.sprites.prepareEquipment(this.save));
  if(tasks.length){
   el('menu-play').disabled=true;
   el('menu-play').querySelector('strong').textContent='PREPARANDO...';
   Promise.allSettled(tasks).then(start);
  }else start();
 }
 openCareerStats(){
  if(this.state!=='menu'||this.careerStatsOpen)return;
  const panel=el('career-stats');if(!panel)return;
  this.renderCareerStats();this.careerStatsOpen=true;panel.hidden=false;el('career-close')?.focus?.();
 }
 closeCareerStats(restoreFocus=true){
  this.closeCareerShare(false);
  const wasOpen=this.careerStatsOpen;this.careerStatsOpen=false;
  const panel=el('career-stats');if(panel)panel.hidden=true;
  if(wasOpen&&restoreFocus)el('menu-career')?.focus?.();
 }
 renderCareerStats(){
  const c=careerSummary(this.catalogTestOriginal||this.save),s=c.tracked,f=n=>formatInt(n);
  const metres=n=>f(n)+' m',decimal=(n,d=2)=>n.toLocaleString('es-ES',{maximumFractionDigits:d});
  const set=(id,value)=>{const node=el('career-'+id);if(node)node.textContent=String(value)};
  set('best',metres(c.best));set('distance',decimal(c.meters/1000,3)+' km');
  for(const k of ['shots','perfect','precise','streak','records','tunnels'])set(k,f(c[k]));
  set('average',metres(c.average));set('furthest',metres(c.furthest));set('owned',c.owned+' / '+c.catalogSize);
  set('tracked',f(s.hits)+' batazos registrados · '+f(s.strikes)+' strikes');
  for(const k of ['bounces','maxBounces','cars','gulls','glass','glassCoins','water','roof','road','swamp','squirrel','balloon'])set(k,f(s[k]));
  set('balloonMeters',metres(s.balloonMeters));set('maxCoins',s.hits?f(s.maxCoins)+' monedas':'—');set('maxFlightMs',s.maxFlightMs?decimal(s.maxFlightMs/1000,1)+' s':'—');set('maxRetreat',s.hits?metres(s.maxRetreat):'—');set('maxSpeedKmh',s.maxSpeedKmh?f(s.maxSpeedKmh)+' km/h':'—');
  const astro=el('career-astral-list');if(astro){
   astro.replaceChildren();
   for(const a of c.astral){
    const row=document.createElement('div');row.className='career-astral-row';
    const title=document.createElement('strong');title.textContent=a.icon+' '+a.name;
    const value=document.createElement('b');value.textContent=a.ratio>=1?decimal(a.ratio,3)+' veces':a.ratio>0&&a.ratio*100<.0001?'< 0,0001 %':decimal(a.ratio*100,4)+' %';
    const track=document.createElement('div');track.className='career-astral-track';const fill=document.createElement('span');fill.style.width=Math.min(100,a.ratio*100)+'%';track.append(fill);
    const note=document.createElement('small');note.textContent=decimal(a.km,1)+' km · '+a.note;row.append(title,value,track,note);
    this.addCareerShareButton(row,{label:title.textContent,value:value.textContent,note:decimal(c.meters/1000,3)+' km acumulados · '+note.textContent,theme:'space'});astro.append(row);
   }
  }
  for(const category of ['bat','outfit','ball']){
   const item=c.favorites[category];set('favorite-'+category,item?item.name+(item.ties>1?' (empate)':''):'Aún sin datos');
   set('uses-'+category,item?f(item.count)+' batazos':'—');
  }
  const list=el('career-ball-list');if(list){
   list.replaceChildren();
   if(!c.balls.length){const p=document.createElement('p');p.className='career-empty';p.textContent='Tus marcas por pelota aparecerán al jugar.';list.append(p)}
   for(const item of c.balls){const row=document.createElement('div');row.className='career-ball-row';const name=document.createElement('span'),count=document.createElement('small'),best=document.createElement('strong');name.textContent=item.name;count.textContent=f(item.count)+' golpes';best.textContent=metres(item.best);row.append(name,count,best);this.addCareerShareButton(row,{label:'Mi récord con '+item.name,value:best.textContent,note:count.textContent+' registrados desde la versión 0.77.223'});list.append(row)}
  }
  const panel=el('career-stats');
  if(panel?.querySelectorAll){
   for(const row of panel.querySelectorAll('.career-stat,.career-hero')){
    const label=row.querySelector('span')?.textContent,value=row.querySelector('strong')?.textContent,id=row.querySelector('strong')?.id;
    const historical=['career-best','career-distance','career-shots','career-average','career-furthest','career-perfect','career-precise','career-streak','career-records','career-tunnels','career-owned'].includes(id);
    this.addCareerShareButton(row,{label,value,note:historical?'Mi trayectoria en Home Run Beyond':'Registrado desde la versión 0.77.223',theme:id==='career-distance'?'space':'stadium'});
   }
   for(const row of panel.querySelectorAll('.career-favorite')){
    const label=row.querySelector('span')?.textContent,value=row.querySelector('strong')?.textContent,note=row.querySelector('small')?.textContent;
    this.addCareerShareButton(row,{label:label+' más utilizado',value,note:note+' · desde la versión 0.77.223'});
   }
   const tracking=panel.querySelector('.career-tracking');if(tracking){
    this.addCareerShareButton(tracking,{label:'Batazos y strikes registrados',value:el('career-tracked').textContent,note:'Desde la versión 0.77.223'});
   }
  }
 }
 addCareerShareButton(row,stat){
  if(!row||!stat.label||!stat.value)return;
  row.querySelector?.('.career-share-icon')?.remove();
  const button=document.createElement('button');button.type='button';button.className='career-share-icon';
  button.setAttribute('aria-label','Compartir '+stat.label);button.title='Compartir '+stat.label;
  button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M5 11H3v10h18V11h-2"/></svg>';
  button.disabled=stat.value==='—'||stat.value==='Aún sin datos';
  button.addEventListener('click',()=>this.openCareerShare(stat,button));row.append(button);
 }
 openCareerShare(stat,trigger){
  if(!this.careerStatsOpen)return;
  const panel=el('career-share'),canvas=el('career-share-canvas');
  if(!panel||!canvas)return;
  const selection={stat:{...stat},trigger,file:null,blob:null};this.careerShareSelection=selection;
  el('career-share-description').textContent=stat.label+': '+stat.value;el('career-share-status').textContent='';el('career-share-text').hidden=true;
  const send=el('career-share-send'),save=el('career-share-save');send.disabled=true;save.disabled=true;
  const nav=globalThis.navigator;send.hidden=typeof nav?.share!=='function';
  panel.hidden=false;el('career-share-close')?.focus?.();
  const done=blob=>{if(this.careerShareSelection!==selection)return;
   selection.blob=blob||null;
   if(blob&&typeof File==='function')selection.file=new File([blob],'home-run-beyond-stats.png',{type:'image/png'});
   save.disabled=!blob;send.disabled=false;
   if(!blob)el('career-share-status').textContent='Puedes compartir o copiar el dato como texto.';
  };
  try{paintCareerShareCard(canvas,selection.stat);canvas.toBlob(done,'image/png')}catch{done(null)}
 }
 closeCareerShare(restoreFocus=true){
  const selection=this.careerShareSelection;this.careerShareSelection=null;
  const panel=el('career-share');if(panel)panel.hidden=true;
  if(restoreFocus)selection?.trigger?.focus?.();
 }
 async sendCareerShare(){
  const selection=this.careerShareSelection,nav=globalThis.navigator;if(!selection||typeof nav?.share!=='function')return;
  const btn=el('career-share-send');if(btn.disabled)return;btn.disabled=true;
  try{await nav.share(careerSharePayload(selection.stat,selection.file,nav));if(this.careerShareSelection===selection)el('career-share-status').textContent='Compartido.'}
  catch(err){if(this.careerShareSelection===selection&&err?.name!=='AbortError')el('career-share-status').textContent='No se pudo compartir. Puedes guardar la imagen o copiar el texto.'}
  finally{if(this.careerShareSelection===selection)btn.disabled=false}
 }
 async copyCareerShare(){
  const selection=this.careerShareSelection;if(!selection)return;
  const value=careerShareText(selection.stat);const status=el('career-share-status');
  try{if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(value);if(this.careerShareSelection===selection)status.textContent='Texto copiado.'}
  catch{if(this.careerShareSelection===selection){const text=el('career-share-text');text.hidden=false;text.value=value;text.focus();text.select();status.textContent='Selecciona y copia el texto.'}}
 }
 saveCareerShare(){
  const selection=this.careerShareSelection;if(!selection?.blob)return;
  const url=URL.createObjectURL(selection.blob),a=document.createElement('a');a.href=url;a.download='home-run-beyond-stats.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 openSettings(){
  if(!['menu','ready','rest'].includes(this.state))return;
  this.renderSettings();el('settings').hidden=false;
 }
 closeSettings(){el('settings').hidden=true;this.drawUI()}
 toggleSetting(key){
  if(!['sound','voice','music','vibration','showHints','reducedEffects','batterySaver','cinematicCamera'].includes(key))return;
  this.save[key]=!this.save[key];this.persist();this.applySettings();this.renderSettings();this.drawUI();
  if(key==='music'&&this.save.music&&this.state==='menu'){this.audio.init();this.musicClock=0}
 }
 applySettings(){
  this.audio.enabled=this.save.sound;
  this.audio.voiceEnabled=this.save.voice;
  el('app').classList.toggle('hide-help',!this.save.showHints);
  const low=this.save.batterySaver||this.save.graphics==='low';
  if(this.renderer?.setQuality){
   if(low)this.renderer.setQuality(false);
   else if(this.save.graphics==='high')this.renderer.setQuality(true);
   else if(this.lastGraphicsWasLow||this.lastGraphicsWasHigh)this.renderer.setQuality(true);
  }
  this.lastGraphicsWasLow=low;this.lastGraphicsWasHigh=this.save.graphics==='high';
 }
 setBattingControl(value){
  if(!['menu','ready','rest'].includes(this.state))return false;
  this.save.battingControl=value==='classic'?'classic':'momentum';this.persist();this.renderSettings();this.drawUI();return true;
 }
 renderSettings(){
  for(const key of ['sound','voice','music','vibration','showHints','reducedEffects','batterySaver','cinematicCamera']){
   const button=el('settings-'+key);
   button.setAttribute('aria-pressed',String(Boolean(this.save[key])));
   button.querySelector('.setting-status').textContent=this.save[key]?'SÍ':'NO';
  }
  el('settings-graphics').value=this.save.graphics;
  el('settings-battingControl').value=this.save.battingControl==='classic'?'classic':'momentum';
 }
 resetProgress(){
  if(this.catalogTestActive){this.toast('SAL DEL MODO PRUEBAS PARA REINICIAR TU PARTIDA');return;}
  if(typeof window==='undefined'||!window.confirm?.('¿Borrar todas las monedas, mejoras, ropa, bates, pelotas y récords de este dispositivo? No se puede deshacer.'))return;
  this.save=initialSave();this.batColor=COSMETICS[0].color;
  this.persist();this.applySettings();this.renderSettings();this.drawUI();
  this.toast('PARTIDA LOCAL REINICIADA');
 }
 // Viewing is deliberately read-only: no equipCosmetic, no persist.
 openItemPreview(kind,id,trigger=null){
  const category=SHOP_SECTIONS[kind],item=category?.items.find(x=>x.id===id);
  if(!item||el('shop').hidden||!isDiscovered(this.save,kind,id))return false;
  const owned=this.save[category.owned].includes(id),equipped=this.save[category.equipped]===id;
  this.itemPreview={kind,id,trigger,scroll:el('shop-scroll').scrollTop||0};
  el('item-preview-title').textContent=item.name;
  el('item-preview-rarity').textContent=item.rarity;
  el('item-preview-description').textContent=item.description+' · '+discoveryRegion(kind,item.id).label;
  el('item-preview-ownership').textContent=equipped?'EQUIPADO':owned?'EN TU COLECCIÓN':'NO ADQUIRIDO';
  el('item-preview-price').textContent=owned?'':'✦ '+formatInt(item.price);
  el('item-preview-stage').setAttribute('data-category',kind);
  el('item-preview').hidden=false;el('shop').inert=true;
  this.loadItemPreview(this.itemPreview);el('item-preview-close').focus?.();
  return true;
 }
 loadItemPreview(preview){
  const img=el('item-preview-image'),status=el('item-preview-loading'),retry=el('item-preview-retry');
  const item=SHOP_SECTIONS[preview.kind].items.find(x=>x.id===preview.id);
  const url=cosmeticPreviewUrl(preview.kind,preview.id);
  const token={};this.itemPreviewLoad=token;
  let fallback=false;
  img.hidden=true;status.hidden=false;status.textContent='Cargando imagen…';retry.hidden=true;
  img.alt=item.name;
  img.onload=()=>{if(this.itemPreviewLoad!==token)return;img.hidden=false;status.hidden=true;retry.hidden=true};
  img.onerror=()=>{
   if(this.itemPreviewLoad!==token)return;
   if(!fallback){fallback=true;img.src=url.split('?')[0];return}
   img.hidden=true;status.hidden=false;status.textContent='Imagen no disponible';retry.hidden=false;
  };
  img.src=url;
 }
 closeItemPreview(restore=true){
  if(!this.itemPreview)return;
  const previous=this.itemPreview;this.itemPreview=null;this.itemPreviewLoad=null;
  el('item-preview').hidden=true;el('shop').inert=false;
  const img=el('item-preview-image');img.onload=null;img.onerror=null;img.removeAttribute?.('src');
  if(restore){
   el('shop-scroll').scrollTop=previous.scroll;
   if(previous.trigger?.isConnected)previous.trigger.focus?.({preventScroll:true});
   else el('shop-scroll').focus?.({preventScroll:true});
  }
 }
 closeShop(){this.closeItemPreview(false);el('shop').hidden=true;this.drawUI()}
 openShop(){
  if(!['menu','ready','rest'].includes(this.state))return;
  this.closeDiscovery();
  this.shopSection=this.shopSection||'bat';
  el('shop').hidden=false;el('shop-scroll').scrollTop=0;this.renderShop();
 }
 renderShop(){
  const category=SHOP_SECTIONS[this.shopSection]||SHOP_SECTIONS.bat;
  el('shop-money').textContent='✦ '+formatInt(this.save.coins);
  for(const key of [...Object.keys(SHOP_SECTIONS),'pack']){
   const tab=el('shop-tab-'+key),active=key===this.shopSection;
   tab.classList.toggle('active',active);tab.setAttribute('aria-pressed',String(active));
  }
  if(this.shopSection==='pack'){this.renderPacks();return;}
  el('shop-discovery-info').hidden=false;
  const count=discoveredCount(this.save,this.shopSection);
  el('shop-discovery-count').textContent=category.label.toUpperCase()+': '+count.found+'/'+count.total+' DESCUBIERTOS';
  el('shop-discovery-next').textContent=this.catalogTestActive?'MODO PRUEBAS · TODO ADQUIRIDO · NO SE GUARDA':nextDiscoveryHint(this.save,this.shopSection);
  el('shop-discovery-bar').style.width=(100*count.found/count.total).toFixed(1)+'%';
  const container=el('shop-items');container.replaceChildren();
  for(const item of [...category.items].sort((a,b)=>discoveryRegion(this.shopSection,a.id).at-discoveryRegion(this.shopSection,b.id).at||a.price-b.price)){
   if(!isDiscovered(this.save,this.shopSection,item.id))continue;
   const owned=this.save[category.owned].includes(item.id);
   const equipped=this.save[category.equipped]===item.id;
   const row=document.createElement('div');row.className='shop-item'+(equipped?' selected':'');
   const preview=document.createElement('button');preview.type='button';preview.className='shop-preview shop-preview-art';
   preview.setAttribute('aria-label','Ampliar '+item.name);preview.setAttribute('aria-haspopup','dialog');
   const img=document.createElement('img');
   img.loading='eager';img.decoding='async';
   img.alt='Aspecto real de '+item.name;
   const url=cosmeticPreviewUrl(this.shopSection,item.id);
   const status=document.createElement('span');status.className='shop-preview-status';status.textContent='Cargando…';
   img.hidden=true;
   let retry=false;
   img.onload=()=>{img.hidden=false;status.hidden=true};
   img.onerror=()=>{
    if(!retry){retry=true;img.src=url.split('?')[0];return}
    console.warn('Vista previa no disponible',url);
    img.hidden=true;status.hidden=false;status.textContent='Ver detalle';
   };
   const zoom=document.createElement('span');zoom.className='shop-zoom-icon';zoom.setAttribute('aria-hidden','true');zoom.textContent='⌕';
   preview.append(img,status,zoom);
   img.src=cosmeticPreviewUrl(this.shopSection,item.id);
   const detail=document.createElement('div');detail.className='shop-detail';
   const strong=document.createElement('strong');strong.textContent=item.name;
   const small=document.createElement('small');
   small.textContent=item.rarity+' · '+item.description+' · '+discoveryRegion(this.shopSection,item.id).label;
   detail.append(strong,small);
   const btn=document.createElement('button');btn.type='button';btn.className='shop-buy';
   btn.textContent=equipped?'EQUIPADO':owned?'EQUIPAR':'✦ '+formatInt(item.price);
   btn.disabled=equipped||(!owned&&this.save.coins<item.price);
   btn.setAttribute('aria-label',(equipped?'Equipado ':owned?'Equipar ':'Comprar ')+item.name);
   const kind=this.shopSection;
   row.addEventListener('click',()=>this.openItemPreview(kind,item.id,preview));
   btn.addEventListener('click',e=>{
    e.stopPropagation();
    const status=equipCosmetic(this.save,this.shopSection,item.id);
    if(status==='invalid'||status==='insufficient'||status==='locked')return;
    if(status==='purchased')this.audio.cash();
    this.batColor=COSMETICS.find(c=>c.id===this.save.equipped)?.color||'#e7b56e';
    this.persist();this.drawUI();this.renderShop();
    this.sprites?.prepareEquipment?.(this.save);
   });
   row.append(preview,detail,btn);container.append(row);
  }
 }
 renderPacks(){
  el('shop-discovery-info').hidden=true;
  const container=el('shop-items');container.replaceChildren();
  const active=activeEquipmentPack(this.save);
  for(const pack of EQUIPMENT_PACKS){
   const pieces=packPieces(pack,this.save),owned=pieces.filter(p=>p.owned).length;
   const card=document.createElement('article');card.className='equipment-pack'+(active?.id===pack.id?' selected':'');
   const head=document.createElement('strong');head.textContent=pack.icon+' '+pack.name+' · '+owned+'/3';
   const bonus=document.createElement('small');bonus.textContent=packBonusLabel(pack)+' · '+(active?.id===pack.id?'ACTIVO':'Equipa las tres piezas');
   const items=document.createElement('div');items.className='pack-pieces';
   for(const p of pieces){
    const piece=document.createElement('div');piece.className='pack-piece'+(p.owned?' owned':'');
    const discovered=p.owned||isDiscovered(this.save,p.category,p.id);
    const text=document.createElement('small');
    const item=cosmeticItem(p.category,p.id);
    if(discovered){
     const img=document.createElement('img');img.alt='';img.src=cosmeticPreviewUrl(p.category,p.id);piece.append(img);
     text.textContent=(p.owned?'✓ ':'')+item.name;
    }else{text.textContent='🔒 Por descubrir';}
    piece.append(text);
    if(discovered&&!p.owned){
     const buy=document.createElement('button');buy.type='button';buy.className='shop-buy pack-piece-buy';
     buy.textContent='✦ '+formatInt(item.price);
     buy.disabled=this.save.coins<item.price;
     buy.setAttribute('aria-label','Comprar '+item.name+' por '+formatInt(item.price)+' monedas');
     if(buy.disabled)buy.title='Monedas insuficientes';
     buy.addEventListener('click',e=>{
      e.stopPropagation();
      // Buying a piece for the collection does not disturb the active loadout.
      if(equipCosmetic(this.save,p.category,p.id,{equip:false})!=='purchased')return;
      this.audio?.cash?.();this.persist();this.drawUI();this.renderShop();
     });
     piece.append(buy);
    }else if(p.owned){
     const purchased=document.createElement('span');purchased.className='pack-piece-status';purchased.textContent='ADQUIRIDO';piece.append(purchased);
    }
    items.append(piece);
   }
   const btn=document.createElement('button');btn.type='button';btn.className='shop-buy pack-equip';
   btn.disabled=owned!==3||active?.id===pack.id;
   btn.textContent=active?.id===pack.id?'PACK ACTIVO':owned===3?'EQUIPAR PACK':'FALTAN '+(3-owned)+' PIEZAS';
   btn.addEventListener('click',()=>{if(!equipPack(this.save,pack.id))return;
    this.batColor=cosmeticItem('bat',pack.bat).color;this.persist();this.drawUI();this.renderShop();this.sprites?.prepareEquipment?.(this.save);});
   card.append(head,bonus,items,btn);container.append(card);
  }
 }
 closeDiscovery(){
  const panel=el('discovery-banner');if(panel)panel.hidden=true;
  this.discoveryQueue=[];this.discoveryIndex=0;this.discoveryTotal=0;
 }
 advanceDiscovery(){
  const pending=this.discoveryQueue||[];
  if(pending.length>1){this.showDiscoveries(pending.slice(1),this.discoveryIndex+1,this.discoveryTotal);return}
  this.closeDiscovery();
 }
 showDiscoveries(newItems=[],position=0,total=newItems.length){
  const panel=el('discovery-banner');if(!panel)return;
  if(!newItems.length){this.closeDiscovery();return}
  this.discoveryQueue=newItems.slice();this.discoveryIndex=position;this.discoveryTotal=total;
  const {category,item}=newItems[0];
  this.latestDiscoveryCategory=category;
  const items=el('discovery-items');items.replaceChildren();
  const rarityClass={'COMÚN':'common','POCO COMÚN':'uncommon','RARO':'rare','ÉPICO':'epic','LEYENDA':'legend'}[item.rarity]||'common';
  const card=document.createElement('div');card.className='discovery-item discovery-'+category+' discovery-'+rarityClass;
  const art=document.createElement('img');art.className='discovery-art';art.alt=item.name;art.decoding='async';
  const url=cosmeticPreviewUrl(category,item.id);let retried=false;
  art.onerror=()=>{if(!retried){retried=true;art.src=url.split('?')[0]}else art.hidden=true};
  art.src=url;
  const name=document.createElement('strong');name.className='discovery-name';name.textContent=item.name;
  const rarity=document.createElement('span');rarity.className='discovery-rarity';rarity.textContent=item.rarity;
  const bonus=document.createElement('small');bonus.className='discovery-bonus';
  const icon=document.createElement('span');icon.className='discovery-bonus-icon';icon.textContent=item.bonus===0?'★':category==='ball'?'🪙':category==='bat'||item.id==='astronauta'?'⚡':'🎯';
  icon.setAttribute?.('aria-hidden','true');
  const label=document.createElement('span');label.className='discovery-bonus-label';
  const match=String(item.description).match(/^(\+\d+%)\s+(.+)$/);
  if(match){const value=document.createElement('b');value.textContent=match[1];const detail=document.createElement('span');detail.textContent=' '+match[2];label.append(value,detail)}
  else label.textContent=item.description;
  bonus.append(icon,label);card.append(art,name,rarity,bonus);items.append(card);
  const progress=el('discovery-progress');if(progress){progress.hidden=total<=1;progress.textContent=total>1?(position+1)+' / '+total:''}
  el('discovery-caption').textContent='¡NUEVO DESBLOQUEO!';
  el('discovery-dismiss').textContent='CONTINUAR';
  panel.hidden=false;el('discovery-close').focus?.();
 }
 buyUpgrade(key){
  if(this.state==='pitching'||this.state==='aiming'||this.state==='swinging'||this.state==='flight'||this.state==='orbit'||this.state==='squirrel'||this.state==='balloon'||this.rewardPending)return;
  if(!['power','swing','multiplier'].includes(key))return;
  // Nunca cobrar monedas ni mostrar un anuncio por un nivel sin beneficio.
  if(this.save.levels[key]>=skillMaxLevel(key)){this.toast('MÁXIMO ALCANZADO');return;}
  if(!this.catalogTestActive&&bonusCredits(this.save)>0&&hasRewardedAds()){
   this.rewardPending=true;this.drawUI();
   showRewardedAd().then(rewarded=>{if(rewarded)this.applyBonus(key);else this.toast('VÍDEO NO COMPLETADO · CONSERVAS EL BONO')})
    .finally(()=>{this.rewardPending=false;this.drawUI()});
   return;
  }
  // Sin anuncios, las compras de pago pueden seguir. El bono queda pendiente.
  if(upgrade(this.save,key)){
   this.audio.cash();this.persist();this.drawUI();
   if(bonusCredits(this.save)>0)this.toast('🎁 ¡BONUS EXTRA DESBLOQUEADO!');
   else this.toast({power:'¡MÁS POTENCIA!',swing:'¡MÁS PRECISIÓN Y CONTROL!',multiplier:'¡MÁS MONEDAS POR METRO!'}[key]);
  }else this.toast('TE FALTAN MONEDAS');
 }
 applyBonus(key){if(claimBonus(this.save,key)){this.audio.cash();this.persist();this.drawUI();this.toast('🎁 NIVEL EXTRA POR ANUNCIO')}}
 drawUI(){
  el('app').classList.toggle('catalog-test-active',this.catalogTestActive);
  el('money').textContent=formatInt(this.save.coins);el('best-hud').textContent=formatInt(this.save.best)+' m';
  el('menu-money').textContent=formatInt(this.save.coins);
  el('menu-best').textContent=formatInt(this.save.best)+' m';
  el('menu-shots').textContent=formatInt(this.save.shots);
  el('menu-region').textContent=areaAt(Math.max(this.save.best,0));
  const bat=COSMETICS.find(item=>item.id===this.save.equipped)||COSMETICS[0];
  const outfit=OUTFITS.find(item=>item.id===this.save.equippedOutfit)||OUTFITS[0];
  const ball=BALL_STYLES.find(item=>item.id===this.save.equippedBall)||BALL_STYLES[0];
  this.ballStyleColor=ball.color;
  el('menu-equipment').textContent='🏏 '+bat.name+'  ·  👕 '+outfit.name+'  ·  ⚾ '+ball.name;
  el('shots-hud').textContent=formatInt(this.save.shots);el('region-hud').textContent=areaAt(Math.max(this.save.best,0));
  el('sound').textContent=this.save.sound?'♫':'♩';
  const bonus=bonusCredits(this.save)>0,hasAds=!this.catalogTestActive&&hasRewardedAds(),progress=bonusProgress(this.save);
  el('bonus-track').classList.toggle('ready',bonus);
  el('bonus-text').textContent=bonus?(hasAds?'BONO DISPONIBLE · VER ANUNCIO':'BONO PENDIENTE · SIN ANUNCIOS'):'MEJORA EXTRA CADA '+BONUS_EVERY+' COMPRAS';
  el('bonus-progress').textContent=bonus?(hasAds?'ELIGE SKILL':'EN ESPERA'):progress+'/'+BONUS_EVERY;
  for(const key of ['power','swing','multiplier']){
   const lvl=this.save.levels[key],maxed=lvl>=skillMaxLevel(key),cost=upgradeCost(lvl,key),affordable=!maxed&&cost<=this.save.coins;
   const button=el('up-'+key),free=!maxed&&bonus&&hasAds&&!this.rewardPending;
   el('level-'+key).textContent='NIV. '+formatInt(lvl);
   if(key==='swing'){
    const current=2*swingPerfectHalfMs(lvl,this.save.battingControl,this.save.levels.power),next=2*swingPerfectHalfMs(Math.min(lvl+1,skillMaxLevel(key)),this.save.battingControl,this.save.levels.power);
    const display=n=>n.toFixed(1).replace('.',',')+' ms';
    if(el('swing-current'))el('swing-current').textContent=display(current);
    if(el('swing-next'))el('swing-next').textContent=maxed?'MÁXIMO':'SIG. '+display(next);
   }
   if(key==='multiplier'){
    // Mismo cálculo que se utiliza al pagar monedas tras el batazo.
    const current=coinMultiplier(lvl),upcoming=coinMultiplier(lvl+1);
    const display=n=>'×'+n.toFixed(2).replace('.',',');
    el('multiplier-current').textContent=display(current);
    el('multiplier-next').textContent=upcoming>current?'SIG. '+display(upcoming):'MÁXIMO';
   }
   el('cost-'+key).textContent=maxed?'—':free?'+1 NIVEL':formatInt(cost);
   el('buy-label-'+key).textContent=maxed?'MÁXIMO':this.rewardPending?'ESPERA':free?'VER ANUNCIO':affordable?'MEJORAR':'SIN MONEDAS';
   button.classList.toggle('is-affordable',!free&&affordable&&!this.rewardPending);
   button.classList.toggle('is-bonus',free);
   button.classList.toggle('is-locked',maxed||(!free&&!affordable));
   button.disabled=maxed||this.rewardPending||(!free&&!affordable);
   const multiplierInfo=key==='multiplier'?', multiplicador actual por '+coinMultiplier(lvl).toFixed(2)+(maxed?', máximo alcanzado':', siguiente por '+coinMultiplier(lvl+1).toFixed(2)):'';
   const swingInfo=key==='swing'?', ventana perfecta base '+(2*swingPerfectHalfMs(lvl,this.save.battingControl,this.save.levels.power)).toFixed(1)+' ms, ciclo de brújula '+(aimSweepPeriod(lvl,this.save.battingControl,this.save.levels.power)*packAimFactor(this.save)).toFixed(2)+' s':'';
   button.setAttribute('aria-label',key+' nivel '+lvl+multiplierInfo+swingInfo+', '+(maxed?'máximo alcanzado':free?'mejora extra con anuncio':affordable?'mejorar por '+cost+' monedas':'faltan monedas'));
  }
 }
 clearTransientToast(){
  el('toast').classList.remove('show');
  el('toast').textContent='';
  const subtitle=el('upgrades-subtitle');
  subtitle.classList.remove('is-feedback');
  subtitle.textContent='Sube habilidades antes del siguiente batazo';
  this.toastTimer=0;this.toastText='';this.toastPlacement='';
 }
 toast(s){
  this.clearTransientToast();
  // En descanso no existen carteles flotantes detrás del resultado.
  // El feedback de habilidades y logros se muestra en su propio panel.
  if(this.state==='rest'){
   const subtitle=el('upgrades-subtitle');
   subtitle.textContent=s;subtitle.classList.add('is-feedback');
   this.toastPlacement='upgrades';
  }else{
   el('toast').textContent=s;el('toast').classList.add('show');
   this.toastPlacement='floating';
  }
  this.toastTimer=1.85;this.toastText=s;
 }
 // Sample the fraction between the last draw and the actual input event.
 inputRemainder(time){return Number.isFinite(time)&&Number.isFinite(this.last)&&this.last>0?clamp((time-this.last)/1000,0,.048):0}
 onAction(time){if(!el('welcome').hidden||!el('shop').hidden||!el('settings').hidden||!el('main-menu').hidden)return;this.audio.init();if(this.state==='ready')this.startPitch();else if(this.state==='pitching')this.freezeSwing(false,time);}

 startPitch(){
  this.audio?.stopFlightWind?.();this.launchView=false;this.launchCamera=null;this.shotOrbit=null;this.pendingResult=null;if(el('orbit-skip'))el('orbit-skip').hidden=true;
  this.brokenWindows=new Set();this.gullHits??=new Map();
  this.clearEncounterReward?.();this.renderEncounterRewards?.();
  this.clearTransientToast();
  this.audio?.prepareGameEffects?.();
  this.audio?.prepareStrike?.();
  this.endFlightHold();this.state='pitching';this.activePointer=null;this.aimElapsed=0;this.aimAngle=0;
  this.strikeCalled=false;this.swingElapsed=0;this.visualSwingElapsed=0;
  el('app').classList.remove('resting','aiming');el('again').hidden=true;
  el('pitch-surface').hidden=false;el('aim-feedback').hidden=true;
  el('pitch-touch-label').textContent='MANTÉN PULSADO PARA BATEAR';
  el('region').hidden=true;this.pitch=0;this.swing=0;this.pitchElapsed=-PITCH_WINDUP_SECONDS;this.momentumPhase=0;this.focusSoundPlayed=false;
  this.ball=null;this.distance=0;this.pendingShot=null;
  const balloonFactor=packBalloonFactor(this.save);
  this.balloonSites=rollBalloonSites(balloonLaunchSites(BALLOON_RADIUS*balloonFactor),Math.random,packBalloonChanceFactor(this.save));
  this.updatePitchGuide();
  el('result').hidden=true;el('record-badge').hidden=true;
  el('impact').textContent='';el('distance').textContent='0';el('controls').hidden=true;
  el('run-info').hidden=true;el('upgrades').hidden=true;
  el('action-title').textContent='¡BATEA!';
  el('action-sub').textContent='MANTÉN PARA APUNTAR';el('action-icon').textContent='⚾';
  el('action').classList.add('pitch');
  el('status-pill').textContent='⚾ VIENE EL LANZAMIENTO';
  el('tip').textContent=this.save.battingControl==='classic'?'Mantén al llegar la pelota y suelta para lanzar':'Mantén en la zona verde y suelta para dirigir';
  el('pitch-surface').setAttribute?.('aria-label',this.save.battingControl==='classic'?'Mantén pulsado cuando aparezca ¡AHORA! y suelta para fijar la dirección':'Mantén pulsado cuando la flecha alcance la zona verde y suelta para fijar la dirección');
  el('region').textContent='ESTADIO · 0 KM';this.updateBiomeIndicator();
  this.audio.tone(420,.12,'sine',.065,0,-140);
 }
 updateBiomeIndicator(){
   if(typeof document==='undefined')return;
   const banner=el('biome-banner'),name=el('biome-name');
   if(!banner||!name)return;
   const hidden=this.state==='menu';
   if(banner.hidden!==hidden)banner.hidden=hidden;
   if(hidden)return;
   const biome=areaAt(Number.isFinite(this.ball?.z)?this.ball.z:0);
   if(name.textContent!==biome)name.textContent=biome;
  }
  updatePitchGuide(){
  const label=el('pitch-touch-label'),cue=focusCue(this);
  if(!label)return;
  if(this.save?.battingControl==='classic'&&this.state==='pitching'&&!this.strikeCalled&&this.save.showHints!==false){
   const guide=pitchTimingGuide(this.pitchElapsed,this.pitchDuration,equipmentBonuses(this.save).precision,this.save?.levels?.swing||1,'classic',this.save?.levels?.power);
   label.textContent=this.pitchElapsed<0?'ESPERA · PREPARANDO LANZAMIENTO':{wait:'ESPERA · OBSERVA LA PELOTA',ready:'¡PREPÁRATE!',perfect:'¡AHORA! MANTÉN PULSADO',late:'¡BATEA!'}[guide.phase];
   label.setAttribute?.('data-timing',guide.phase);return;
  }
  if(cue)label.setAttribute?.('data-timing','arc');
  else{
   label.removeAttribute?.('data-timing');
   if(this.state==='pitching')label.textContent=this.strikeCalled?'¡STRIKE!':'MANTÉN PULSADO PARA BATEAR';
  }
 }
 freezeSwing(auto=false,time){
  if(this.state!=='pitching'||this.strikeCalled||this.pitchElapsed<0)return;
  const extra=this.inputRemainder(time);
  // Early game keeps the visible-frame lock. Advanced narrow windows use
  // the actual input timestamp so 30/60 Hz screens cannot skip a valid hit.
  // Classic slow motion is already disabled at these power levels.
  const sampled=this.pitchElapsed+(this.save.levels.power>150?extra:0);
  this.pitchElapsed=sampled;this.pitch=clamp(sampled/this.pitchDuration,0,1);
  const deltaMs=this.save.battingControl==='classic'?pitchTimingDeltaMs(sampled,this.pitchDuration):momentumTimingDeltaMs(this,sampled);
  this.pendingShot=calculateShot(this.save.levels,auto?999:deltaMs,equipmentBonuses(this.save),this.save.battingControl);
  this.pendingShot.deltaMs=deltaMs;
  this.state='aiming';this.aimElapsed=-extra;this.aimAngle=preciseAim(0,this.save.levels.swing,this.save.battingControl,this.save.levels.power);this.swing=.42;
  this.updatePitchGuide();
  el('app').classList.add('aiming');el('aim-feedback').hidden=false;
  el('locked-quality').textContent=qualityNames[this.pendingShot.quality];
  this.updateAimCompass();
  el('pitch-touch-label').removeAttribute?.('data-timing');
  el('pitch-touch-label').textContent='SUELTA PARA FIJAR DIRECCIÓN';
  el('aim').hidden=true;el('region').hidden=false;el('region').textContent='DIRECCIÓN DEL BATAZO';
 }
 updateAimCompass(){
  el('aim-heading').textContent=aimDegrees(this.aimAngle);
  el('aim-direction').textContent=aimDirection(this.aimAngle);
  el('aim-needle')?.setAttribute?.('transform','rotate('+aimCompassRotation(this.aimAngle)+' 120 92)');
 }
 swingBat(auto=false,time){
  if(this.state==='pitching')this.freezeSwing(auto,time);
  if(this.state!=='aiming')return;
  const elapsed=Math.max(0,this.aimElapsed+this.inputRemainder(time));
  this.aimAngle=preciseAim(elapsed/packAimFactor(this.save),this.save.levels.swing,this.save.battingControl,this.save.levels.power);
  this.pendingShot=redirectShot(this.pendingShot,auto?0:this.aimAngle);
  this.state='swinging';el('pitch-surface').hidden=true;el('aim-feedback').hidden=true;
  el('app').classList.remove('aiming');
  this.swingElapsed=0;this.visualSwingElapsed=0;this.contactHold=hitStopDuration(this.pendingShot.quality);this.swing=.42;
  el('action').classList.remove('pitch');el('controls').hidden=true;el('aim').hidden=true;
  // No reproducir ruido de movimiento: solo el contacto real en launch().
 }
 // Una bola no tocada nunca se convierte en un batazo lento.
 resolveSwing(){
  if(this.pendingShot?.quality==='miss'){
   this.state='whiff';this.swing=1;
   el('region').hidden=false;el('region').textContent='SWING AL AIRE';
   return;
  }
  this.launch();
 }
 // La bola sin contacto cruza el home y continúa detrás del bateador.
 advancePitch(dt){
  if(this.state!=='pitching'&&this.state!=='whiff')return;
  if(this.save?.battingControl==='classic'){
   const prev=this.pitchElapsed,precision=equipmentBonuses(this.save).precision,swingLevel=this.save?.levels?.swing||1;
   this.pitchElapsed=advanceClassicFocusTime(prev,dt,this.pitchDuration,precision,classicFocusSlowEnabled(this),swingLevel,this.save?.levels?.power);
   const {start}=classicFocusWindow(this.pitchDuration,precision,swingLevel,this.save?.levels?.power);
   if(this.state==='pitching'&&focusEnabled(this)&&!this.focusSoundPlayed&&prev<start&&this.pitchElapsed>=start){this.focusSoundPlayed=true;this.audio?.tone?.(1050,.055,'sine',.035,0,-180);}
  }else this.pitchElapsed=advanceFocusTime(this.pitchElapsed,dt);
  const progress=this.pitchElapsed/this.pitchDuration;
  this.pitch=clamp(progress,0,1);
  if(progress>=1.08&&!this.strikeCalled){
   this.strikeCalled=true;this.audio?.strike?.();
   el('status-pill').textContent='⚾ ¡STRIKE!';
   el('region').hidden=false;el('region').textContent='¡STRIKE!';
   this.updatePitchGuide();
  }
  if(progress>=1.26)this.finishStrike();
 }
 finishStrike(){
  if(this.state!=='pitching'&&this.state!=='whiff')return;
  this.clearTransientToast();
  this.state='rest';this.activePointer=null;this.ball=null;this.distance=0;
  el('app').classList.add('resting');el('app').classList.remove('aiming');
  el('pitch-surface').hidden=true;el('aim-feedback').hidden=true;el('again').hidden=false;
  el('result').hidden=false;el('upgrades').hidden=false;el('controls').hidden=true;
  el('run-info').hidden=true;el('region').hidden=true;el('aim').hidden=true;
  el('record-badge').hidden=true;el('menu-return').hidden=false;el('result-quality').textContent='¡STRIKE!';
  el('result-meters').textContent='0';el('result-coins').textContent='+0';el('coin-breakdown').textContent='SIN CONTACTO · x0';if(el('glass-breakdown'))el('glass-breakdown').hidden=true;if(el('net-reward'))el('net-reward').hidden=true;
  el('best-label').textContent='MEJOR MARCA: '+formatInt(this.save.best)+' M';el('result-total-meters').textContent=formatInt(this.save.totalMeters||0)+' m';
  el('reward-note').textContent='SIN CONTACTO · SIN MONEDAS';
  if(this.save&&!this.catalogTestActive){recordCareerStrike(this.save);this.persist();}
  this.showDiscoveries([]);this.drawUI();
 }
 launch(){this.endFlightHold();const hit=this.pendingShot;this.pitcherReaction=pitcherReactionPlan(hit);this.pitcherReactionStartedAt=this.clock||0;this.state='flight';this.launchView=true;this.launchCamera={camera:[...(this.camera||[-6.7,7.5,-20.5])],target:[...(this.target||[-.8,3.5,12])]};el('run-info').hidden=false;this.simElapsed=0;this.liveSeconds=0;this.shake=this.save?.reducedEffects?0:hit.quality==='perfect'?.32:hit.quality==='excellent'?.18:.08;const b={x:-4.5+(hit.contactOffsetMm||0)/1000,y:2.5,z:-4.7,vx:hit.vx,vy:hit.vy,vz:hit.vz,bounces:0,freeze:0,lastCollision:'',impactAge:99,impactMaterial:'grass',maxZ:0,encounters:{road:false,roof:false,water:false,swamp:false}};this.ball=b;b.flightTickClock=this.clock||0;b.flightTickElapsed=0;b.flightAccumulator=0;b.flightDeparture=!!this.launchCamera;
  // Reserve the random encounter roll at launch, not at a frame-dependent time.
  b.squirrelRoll=Math.random();initBallSpin(b);const incomingSpin=pitchBallSpin(this.pitchElapsed);b.spin.orientation=incomingSpin.orientation.slice();b.spin.visualOrientation=incomingSpin.orientation.slice();b.spin.angle=incomingSpin.angle;this.gullHits??=new Map();this.distance=0;this.audio.hit(hit.quality);el('impact').textContent=qualityNames[hit.quality];el('impact').style.color=hit.quality==='perfect'?'#ffe38c':'#ffffff';if(this.save?.vibration!==false&&typeof navigator!=='undefined'&&navigator.vibrate)navigator.vibrate(hit.quality==='perfect'?[30,20,50]:25);}

 showEncounterReward(kind,count){
  if(typeof document==='undefined')return;
  const pop=el('encounter-pop');if(!pop)return;
  const gull=kind==='gull',glass=kind==='glass',amount=glass?GLASS_COST:(gull?GULL_REWARD:CAR_REWARD)*count;
  const icon=el('encounter-icon'),title=el('encounter-title'),value=el('encounter-amount');
  icon.textContent=glass?'🪟':gull?'🪽':'🚗';
  title.textContent=glass?'¡CRISTAL ROTO!':gull?(count===1?'¡GAVIOTA GOLPEADA!':count+' GAVIOTAS GOLPEADAS'):(count===1?'¡COCHE GOLPEADO!':count+' COCHES GOLPEADOS');
  value.textContent=(glass?'−':'+')+formatInt(amount)+' MONEDAS';
  pop.classList.toggle('is-glass',glass);pop.classList.toggle('is-gull',gull);pop.classList.toggle('reduced',!!this.save?.reducedEffects);
  pop.hidden=false;pop.classList.remove('reward-pop-in');void pop.offsetWidth;pop.classList.add('reward-pop-in');
  this.encounterTimer=glass?2.4:gull?2.5:1.65;
  if(!glass)this.audio?.cash?.();
  if(!glass&&this.save?.vibration!==false&&typeof navigator!=='undefined')navigator.vibrate?.(gull?[45,55,60]:35);
 }
 clearEncounterReward(){
  this.encounterTimer=0;
  if(typeof document!=='undefined'){const pop=el('encounter-pop');if(pop)pop.hidden=true}
 }
 renderEncounterRewards(reward={}){
  if(typeof document==='undefined')return;
  const box=el('encounter-rewards');if(!box)return;
  const cars=reward.carCount||0,gulls=reward.gullCount||0;
  const tunnels=reward.tunnelCount||0,tunnelLine=el('tunnel-reward');
  box.hidden=!cars&&!gulls&&!tunnels;el('result')?.classList.toggle('has-encounter',!box.hidden);
  el('car-reward').hidden=!cars;el('gull-reward').hidden=!gulls;
  if(tunnelLine){tunnelLine.hidden=!tunnels;if(tunnels)el('tunnel-reward-amount').textContent='+'+formatInt(reward.tunnelCoins);}
  if(cars){el('car-reward-title').textContent=cars===1?'¡COCHE GOLPEADO!':cars+' COCHES GOLPEADOS';el('car-reward-amount').textContent='+'+formatInt(reward.carCoins)}
  if(gulls){el('gull-reward-title').textContent=gulls===1?'¡GAVIOTA GOLPEADA!':gulls+' GAVIOTAS GOLPEADAS';el('gull-reward-amount').textContent='+'+formatInt(reward.eventCoins)}
 }
 emitCollision(material,point,strength,normal={x:0,y:1,z:0}){
  if(!Number.isFinite(strength)||strength<1.2)return;
  if(!this.save?.reducedEffects)this.impactFX?.spawn({x:point.x,y:point.y,z:point.z,material,strength,normal,ballId:this.save?.equippedBall});
  if(this.audio?.impact)this.audio.impact(material==='ice'?'road':material,strength);
  else this.audio?.land?.();
  if(this.save?.equippedBall==='saltarina'&&strength>=4&&!['water','swamp','puddle'].includes(material))this.audio?.bouncyImpact?.(strength);
  if(!this.save?.reducedEffects)this.shake=Math.max(this.shake||0,Math.min(.13,.025+strength*.00085));
 }
 simulateStep(dt,trafficStart=this.clock||0,trafficEnd=trafficStart+dt){
  const b=this.ball;
  if(!b||this.state!=='flight')return;
  const radius=1.45,prev={x:b.x,y:b.y,z:b.z};
  const item=cosmeticItem('ball',this.save?.equippedBall),profile=ballShapeProfile(item),bouncy=item?.id==='saltarina';
  if(b.shapeRest){
   // The pose and energy path are unchanged; shorten only the final visible tip.
   const settleRate=b.shapeRest.hardLanding?1:Math.max(1.7,b.shapeRest.duration/MAX_FINAL_TILT_SECONDS);
   if(!advanceBallRest(b,dt*settleRate))return;
   const plan=b.shapeRest;delete b.shapeRest;
   if(plan.hardLanding){b.nutRestNormal=plan.normal;this.audio?.impact?.('metal',Math.max(4,Math.min(14,plan.maxRate*1.6)));}
   const ground=groundAt(b.x,b.z);
   // A changed pose may release a ball previously caught on a slope.
   const slope=plan.natural?terrainSlopeAt(b.x,b.z,ground):{x:0,z:0};
   const a=plan.natural&&(!plan.creepSettled||Math.hypot(slope.x,slope.z)>=settleGrade(profile))?terrainRollAcceleration(b.x,b.z,ground,plan.wallNormal,profile,b.spin,0):{x:0,z:0};
   if(Math.hypot(a.x,a.z)>1e-5){delete b.nutRestNormal;b.vx=a.x*dt;b.vz=a.z*dt;b.restTime=0;return;}
   this.finishShot();return;
  }
  if(item?.design==='nut'){b.nutRolling=false;delete b.nutRollNormal;}
  b.impactAge=(b.impactAge??99)+dt;
  if(b.waterState){this.advanceWaterBall(dt);return;}
  // A slow rolling ball follows a continuous slope instead of losing
  // contact each time the ground falls away by a few millimetres.
  const priorGround=b.z>=1578?groundAt(b.x,b.z):null;
  const followTerrain=priorGround&&naturalGround(priorGround.type)&&Math.abs(b.y-radius-priorGround.y)<=.018&&Math.abs(b.vy)<=.25&&Math.hypot(b.vx,b.vz)<=8;
  b.vy-=9.81*dt;
  const next={x:b.x+b.vx*dt,y:b.y+b.vy*dt,z:b.z+b.vz*dt};
  let followingSlope=false;
  if(followTerrain){
   const nextGround=groundAt(next.x,next.z),delta=nextGround.y-priorGround.y;
   const travel=Math.hypot(next.x-b.x,next.z-b.z);
   if(nextGround.type===priorGround.type&&Math.abs(delta)>1e-7&&Math.abs(delta)<=.025+travel*2){
    next.y=nextGround.y+radius;followingSlope=true;
   }
  }
  const buildingHit=traceBuildingCollision(prev,next,radius,this.brokenWindows);
  const fountainHit=traceFountainCollision(prev,next,radius);
  const statueHit=traceChampionStatueCollision(prev,next,radius);
  const rockHit=traceFarSolidCollision(prev,next,radius);
  const portal=traceTunnelPortal(prev,next,radius);
  const boundaryHit=portal?portal.entry:traceSideBoundary(prev,next,radius);
  const containerHit=traceStadiumContainerCollision(prev,next,radius);
  const fenceHit=traceStadiumFenceCollision(prev,next,radius);
   const scoreboardHit=traceStadiumScoreboardCollision(prev,next,radius);
  const carHit=traceTrafficCollision(prev,next,trafficStart,trafficEnd,radius,dt);
  const gullHit=traceAirTraffic(prev,next,trafficStart,trafficEnd,radius,this.gullHits,b.hitGulls);
  // Resolver el primer contacto real de la trayectoria, no un solapamiento
  // del siguiente fotograma: edificios, muros y contenedores compiten por t.
  const hit=[buildingHit,fountainHit,statueHit,rockHit,boundaryHit,containerHit,fenceHit,scoreboardHit,carHit,gullHit].filter(Boolean)
   .reduce((first,candidate)=>!first||candidate.t<first.t?candidate:first,null);
  let touching=false,rollingAcceleration=null;
  if(hit?.kind==='tunnel-entry'){
   Object.assign(b,hit.point,{vx:0,vy:0,vz:0,tunnelEntry:{id:hit.id,side:hit.side,roadZ:hit.roadZ}});
   b.maxZ=Math.max(b.maxZ||0,b.z);this.shotOrbit=null;
   if(this.camera?.length===3)this.camera[0]=tunnelCameraX(this.camera[0]);
   this.shake=0;this.finishShot();return;
  }else if(hit?.kind==='gull'){
   (this.gullHits??=new Map()).set(hit.bird.id,hit.at);
   const gulls=b.hitGulls??=new Set(),newGull=!gulls.has(hit.bird.id);gulls.add(hit.bird.id);
   if(newGull)this.showEncounterReward?.('gull',gulls.size);
   Object.assign(b,gullDeflection(b,hit));
   b.x=hit.point.x;b.y=hit.point.y;b.z=hit.point.z;
   b.lastCollision='¡GAVIOTA!';(b.encounters??={}).gull=true;
   // Soft contact and a startled escape; no blood or falling bird.
   onSpinImpact(b,hit.normal,'rubber');
  }else if(hit?.kind==='glass'){
   // Break only the struck pane. Keep the direction; lose 8% speed.
   const n=hit.normal,inward=Math.max(0,-(b.vx*n.x+b.vy*n.y+b.vz*n.z));
   const panes=this.brokenWindows??=new Set(),before=panes.size;
   panes.add(hit.windowId);
   if(panes.size>before)this.showEncounterReward?.('glass',panes.size);
   b.x=hit.point.x-n.x*.045;b.y=hit.point.y-n.y*.045;b.z=hit.point.z-n.z*.045;
   b.vx*=.92;b.vy*=.92;b.vz*=.92;
   b.lastCollision='¡CRISTAL ROTO!';b.impactAge=0;b.impactMaterial='glass';
   this.emitCollision('glass',{x:b.x-n.x*radius,y:b.y-n.y*radius,z:b.z-n.z*radius},Math.max(3,inward),{x:-n.x,y:-n.y,z:-n.z});
   if(!this.save?.reducedEffects)this.impactFX?.spawnGlassShards?.(hit,Math.max(3,inward));
   // Stop at contact for this substep so the next wall/pane cannot be skipped.
  }else if(hit?.kind?.startsWith('traffic-')){
   const n=hit.normal,mat=hit.material,response=trafficDeflection(b,hit);
   if(response){
    if(registerTrafficHit(b,hit))this.showEncounterReward?.('car',b.hitCars.size);
    const remaining=Math.max(0,1-hit.t)*dt;
    Object.assign(b,{vx:response.vx,vy:response.vy,vz:response.vz});
    // Move outside the car at its contact position; advance the remaining
    // fraction in the outgoing direction without trapping the ball under it.
    b.x=hit.point.x+n.x*.09+b.vx*remaining;
    b.y=hit.point.y+n.y*.09+b.vy*remaining;
    b.z=hit.point.z+n.z*.09+b.vz*remaining;
    b.lastCollision=hit.kind==='traffic-wheel'?'¡NEUMÁTICO!':'¡CHOQUE CON COCHE!';
    (b.encounters??={}).road=true;b.impactAge=0;b.impactMaterial=mat;b.bounces++;
    onSpinImpact(b,n,mat);this.emitCollision(mat,{x:b.x,y:b.y,z:b.z},response.inward,n);
   }else{b.x=next.x;b.y=next.y;b.z=next.z;}
  }else if(hit){
   // El material determina el rebote; ningún número de impactos termina la partida.
   const n=hit.normal,mat=hit.material||'concrete';
   const sideHit=hit.kind==='side-boundary';
   if(buildingHit===hit||containerHit===hit||fenceHit===hit||fountainHit===hit||statueHit===hit||['far-container','far-building','far-fence','far-pole','far-bridge','far-lamp'].includes(hit.kind))(b.encounters??={}).urban=true;
   const roofTop=hit.kind==='roof'&&n.y>.5;
   const interiorTop=hit.kind==='interior-floor'&&n.y>.5;
   const normalSpeed=b.vx*n.x+b.vy*n.y+b.vz*n.z;
   const inward=Math.max(0,-normalSpeed);
   const roofRolling=roofTop&&inward<=.9;
   const interiorRolling=interiorTop&&inward<=1.5;
   const wallRolling=hit.kind==='wall'&&n.y>.02&&inward<=1.5;
   const wallTop=wallRolling&&n.y>.995;
   const slabRolling=roofRolling||interiorRolling;
   // Rubber roofs remain softer than rigid roofs, but are not adhesive.
   const special=bouncy&&inward>1.5&&!slabRolling&&!wallRolling?bouncyImpactCoefficients(mat,b.bounces):null;
   const restitution=special?.restitution??(roofTop?(mat==='rubber'?.58:.80):interiorTop?.55:sideHit?.26:mat==='rubber'?.16:mat==='solid'?.80:.71);
   const tangentRetention=special?.retention??(slabRolling?1:interiorTop?.78:roofTop?(mat==='rubber'?.86:.92):sideHit?.64:mat==='rubber'?.48:mat==='solid'?.92:.86);
   b.x=hit.point.x+n.x*.075;
   b.y=hit.point.y+n.y*.075;
   b.z=hit.point.z+n.z*.075;
   if(inward>0){
    const nx=n.x,ny=n.y,nz=n.z;
    // Velocidad perpendicular reflejada y tangencial frenada según el material.
    b.vx=(b.vx-normalSpeed*nx)*tangentRetention+inward*(wallRolling?0:restitution)*nx;
    b.vy=(b.vy-normalSpeed*ny)*tangentRetention+inward*(wallRolling?0:restitution)*ny;
    b.vz=(b.vz-normalSpeed*nz)*tangentRetention+inward*(wallRolling?0:restitution)*nz;
   }else{
    // Corrección de penetración previa: sin inyectar energía en el sólido.
    b.vx*=.84;b.vy*=.84;b.vz*=.84;
   }
   if(slabRolling){
    // Persistent support is not a new impact. Apply friction per second,
    // then consume the remaining horizontal travel without crossing a vent.
    b.vy=0;b.y=hit.point.y+.0001;
    const drag=Math.exp(-(interiorRolling?2.2:mat==='rubber'?1.8:1.05)*dt);
    b.vx*=drag;b.vz*=drag;
    const remaining=Math.max(0,1-hit.t)*dt;
    const end={x:b.x+b.vx*remaining,y:b.y,z:b.z+b.vz*remaining};
    const obstruction=traceBuildingCollision(b,end,radius,this.brokenWindows);
    if(obstruction){
     b.x=obstruction.point.x+obstruction.normal.x*.001;
     b.z=obstruction.point.z+obstruction.normal.z*.001;
    }else{b.x=end.x;b.z=end.z;}
    const floor=surfaceBelowBall(b);
    touching=Math.abs(b.y-radius-floor.y)<=.12;
   }else if(wallRolling){
    // Rounded sill edges deflect along the tangent; they cannot create a
    // false horizontal shelf outside the masonry. Only a genuine top holds.
    b.x=hit.point.x+n.x*.0001;b.y=hit.point.y+n.y*.0001;b.z=hit.point.z+n.z*.0001;
    if(wallTop){b.vy=0;const drag=Math.exp(-1.6*dt);b.vx*=drag;b.vz*=drag;touching=true;}
   }else if(!roofTop&&n.y>.5&&inward<1.5){
    // Other surfaces keep their existing contact response.
    b.vy=0;b.y=hit.point.y+.0001;
    const rollingDrag=Math.exp(-(mat==='rubber'?4.8:.85)*dt);
    b.vx*=rollingDrag;b.vz*=rollingDrag;
    touching=true;
   }
   const stadiumHit=hit.kind?.startsWith('stadium-container-');
   b.lastCollision=stadiumHit?(n.y>.5?'REBOTE EN CONTENEDOR':'CHOQUE CON CONTENEDOR'):
    hit.kind?.startsWith('stadium-fence-')?'CHOQUE CON VALLA':
    hit.kind?.startsWith('stadium-scoreboard-')?'CHOQUE CON MARCADOR':
    hit.kind==='fountain-stone'?'CHOQUE CON FUENTE':
    hit.kind==='champion-statue'?'CHOQUE CON ESTATUA':
    hit.kind==='far-rock'?'CHOQUE CON ROCA':hit.kind==='far-container'?'CHOQUE CON CONTENEDOR':
    sideHit?'CHOQUE CON '+hit.obstacle.toUpperCase():
    hit.kind==='interior-floor'?'REBOTE EN SUELO INTERIOR':
    n.y>.5?(mat==='rubber'?'TEJADO DE GOMA':'REBOTE EN TEJADO'):
    hit.kind==='vent'?'CASETA DE AZOTEA':'CHOQUE CON FACHADA';
   if(!slabRolling&&!wallRolling&&inward>(roofTop?.9:1)){
    if(roofTop||bouncy)b.bounceVisual=1;
    if(!sideHit&&hit.kind!=='fountain-stone'&&hit.kind!=='champion-statue'&&!hit.kind?.startsWith('far-')&&hit.kind!=='interior-floor'&&!hit.kind?.startsWith('stadium-fence-')&&!hit.kind?.startsWith('stadium-scoreboard-')&&n.y>.5)(b.encounters??={}).roof=true;
    b.impactAge=0;b.impactMaterial=mat;
    b.bounces++;
    onSpinImpact(b,n,mat);
    this.emitCollision(mat,{x:b.x,y:b.y,z:b.z},inward,n);
   }
  }else{
   b.x=next.x;b.y=next.y;b.z=next.z;
   if(followingSlope)b.vy=0;
  }
  // A fitting ball can approach the mouth up to the crossing plane.
  const allowance=portal&&!hit?0:radius;
  b.x=clampWorldX(b.x,b.z,allowance);
   b.maxZ=Math.max(b.maxZ,b.z);
  this.simElapsed+=dt;
  let ground=groundAt(b.x,b.z);
  // A fast ball may cross a narrow slab during a single physics substep.
  // Classify the first touchdown, not the point after crossing its edge.
  if(!hit&&b.y<=ground.y+radius&&prev.y>ground.y+radius&&b.vy<0){
   const t=clamp((prev.y-ground.y-radius)/(prev.y-b.y),0,1);
   const x=prev.x+(b.x-prev.x)*t,z=prev.z+(b.z-prev.z)*t;
   const contact=groundAt(x,z);
   if(contact.type!==ground.type&&(contact.type==='paving'||ground.type==='paving')&&Math.abs(contact.y-ground.y)<1e-6){
    b.x=x;b.z=z;ground=contact;
   }
  }
  // The marked circle catches low passes as well as bounces and rolling balls.
  if(b.y>ground.y+radius&&b.y<=ground.y+radius+BALLOON_CAPTURE_HEIGHT&&this.tryBalloonCapture())return;
  let iceContact=false,slowSlopeContact=false,creepSettled=false,naturalSlopeContact=false;
  if(b.y<=ground.y+radius){
   b.y=ground.y+radius;
   if(this.tryBalloonCapture())return;
   // Keep the legacy discovery flag obtainable through a visit to a dry rural site.
   if(!(b.encounters?.swamp)&&dryDecorAt(b.x,b.z))(b.encounters??={}).swamp=true;
   iceContact=this.save?.equippedBall==='nieve'&&['water','swamp','puddle'].includes(ground.type);
   if(iceContact){
    const first=freezeWaterAt(b);
    (b.encounters??={}).water=true;
    if(ground.type==='swamp')b.encounters.swamp=true;
    if(first&&!this.save?.reducedEffects)b.iceSlowRemaining=ICE_SLOW_SECONDS;
    b.wetTime=0;b.waterContact=false;
   }
   const type=iceContact?'road':ground.type;
   const wet=type==='water'||type==='swamp'||type==='puddle';
   const incomingSpeed=Math.hypot(b.vx,b.vy,b.vz);
   if(type==='water'){
    this.enterDeepWater(ground,dt,incomingSpeed);return;
   }
   if(wet){
    (b.encounters??={}).water=true;
    if(type==='swamp')(b.encounters??={}).swamp=true;
    // El agua absorbe casi todo el impulso, pero no para de forma artificial al tocar.
    const retention=type==='water'?.035:type==='swamp'?.12:.20;
    b.vx*=retention;b.vz*=retention;
    b.vy=Math.max(0,b.vy)*.04;
    b.lastCollision=type==='water'?'¡AL AGUA!':type==='swamp'?'¡PANTANO!':'¡CHARCO!';
    if(!(b.wetTime>0)){
     b.impactAge=0;b.impactMaterial=type;
     onSpinImpact(b,{x:0,y:1,z:0},type);
     this.emitCollision(type,{x:b.x,y:b.y,z:b.z},incomingSpeed,{x:0,y:1,z:0});
    }
    b.wetTime=(b.wetTime||0)+dt;
    touching=true;
   }else{
    const slope=!iceContact&&naturalGround(type)?terrainSlopeAt(b.x,b.z,ground):{x:0,z:0};
    const normal=terrainContactNormal(slope);
    const restitution=type==='road'?.78:type==='paving'?.74:.39;
    const retention=type==='road'?.92:type==='paving'?.89:.70;
    const velocity={x:b.vx,y:b.vy,z:b.vz};
    const bounce=bouncy&&!iceContact?bouncyGroundBounce(velocity,normal,type,b):terrainBounceVelocity(velocity,normal,restitution,retention);
    // Continuous rolling contacts are not new impacts.
    const normalImpact=followingSlope&&!hit?0:bounce.impact;
    if(normalImpact>.9){
     if(type==='road'&&!iceContact)(b.encounters??={}).road=true;
     b.vx=bounce.x;b.vy=bounce.y;b.vz=bounce.z;
     b.impactAge=0;b.impactMaterial=type;
     b.bounces++;
     // Compresión visual breve, independiente de la física acelerada.
     b.bounceVisual=1;
     onSpinImpact(b,normal,type);
     this.emitCollision(iceContact?'ice':type,{x:b.x,y:iceContact?ground.y+.08:b.y,z:b.z},normalImpact,normal);
    }else{
     b.vy=0;
     const speed=Math.hypot(b.vx,b.vz);
     const grade=Math.hypot(slope.x,slope.z);
     const drag=groundRollRetention(type,dt,grade)*Math.exp(-(!iceContact&&profile.pin&&speed<.8?profile.pin*5*(1-speed/.8)*(1-steepBlend(grade)):0)*dt);
     b.vz*=drag;b.vx*=drag;
     rollingAcceleration=terrainRollAcceleration(b.x,b.z,ground,hit?.normal,profile,b.spin,speed);
     if(!iceContact&&naturalGround(type)){
      naturalSlopeContact=grade>.001;
      const resistance=slowSlopeResistance(grade,speed,Math.hypot(rollingAcceleration.x,rollingAcceleration.z),b.slowSlopeTime,dt,profile);
      b.slowSlopeTime=resistance.time;slowSlopeContact=resistance.time>0;
      if(resistance.blend>0){
       const damping=Math.exp(-(snowProfile(profile)?8:naturalSlopeContact?4.5:7)*resistance.blend*dt);
       b.vx*=damping;b.vz*=damping;
       rollingAcceleration={x:rollingAcceleration.x*(1-resistance.blend),z:rollingAcceleration.z*(1-resistance.blend)};
       creepSettled=resistance.blend>=1;
      }
     }
     b.vx+=rollingAcceleration.x*dt;b.vz+=rollingAcceleration.z*dt;
     touching=true;
    }
    if(hit?.kind!=='glass'&&!hit?.kind?.startsWith('traffic-'))b.lastCollision=iceContact?'¡AGUA CONGELADA!':type==='road'?'ASFALTO':type==='paving'?'ADOQUINES':'CÉSPED';
   }
  }
  if(!slowSlopeContact)b.slowSlopeTime=0;
  // Dry flat surfaces and solid supports need not spend a long time in
  // the exponential tail of rolling friction. Only act after real contact,
  // and do not alter ice, water, fast rolls or an uphill turning point.
  if(touching&&!iceContact&&!['water','swamp','puddle'].includes(ground.type)){
   const v=Math.hypot(b.vx,b.vz),flatOrSolid=Math.abs(b.y-radius-ground.y)>.02||!naturalGround(ground.type)||Math.hypot(rollingAcceleration?.x||0,rollingAcceleration?.z||0)<1e-5;
   if(flatOrSolid&&!naturalSlopeContact&&v<.85){
    const t=Math.max(0,1-v/.85),damp=Math.exp(-4*t*t*dt);
    b.vx*=damp;b.vz*=damp;
   }
  }
  b.spinContact=touching;
  integratePhysicalSpin(b,prev,dt,touching,hit?.material||(iceContact?'road':groundAt(b.x,b.z).type));
  // A hex nut rolls on its own six-sided rim and tips while it still
  // has a little forward momentum. Never initiate the tip in midair.
  const planarSpeed=Math.hypot(b.vx,b.vz);
  let nutFloor=null;
  if(item?.design==='nut'&&!b.waterState&&Math.abs(b.vy)<.65){
   const floor=surfaceBelowBall(b),gap=b.y-radius-floor.y;
   if(!['water','swamp','puddle'].includes(floor.type)&&(touching||gap>=-.02&&gap<=.055)){
    nutFloor=floor;
    const slope=Math.abs(floor.y-ground.y)<=.02&&naturalGround(ground.type)?terrainSlopeAt(b.x,b.z,ground):{x:0,z:0};
    advanceNutGroundRoll(b,prev,dt,equipmentSupport,[-slope.x,1,-slope.z]);
   }
  }
  // No time, distance or bounce-count cap. Confirm actual surface support.
  const planarMoved=Math.hypot(b.x-prev.x,b.z-prev.z);
  // Tiny vertical solver corrections on a roof are not airborne flight.
  // Check an actual supporting surface, and only when nearly stationary.
  let support=null;
  if(nutFloor&&planarSpeed<=NUT_TIP_SPEED)support=nutFloor.y;
  else if(planarSpeed<(naturalSlopeContact?.20:FINAL_REST_SPEED)&&Math.abs(b.vy)<(naturalSlopeContact?1.5:.65)&&planarMoved<=(naturalSlopeContact?.25:.45)*dt+.001){
   if(touching)support=b.y-radius;
   else{
    const floor=surfaceBelowBall(b);
    const gap=b.y-radius-floor.y;
    if(gap>=-.02&&gap<=.12)support=floor.y;
   }
  }
  // Zero speed on a slope is a turning point, not the end of the shot.
  // Also cover near-ground rest detection between solver contacts.
  if(support!==null&&Math.abs(support-ground.y)<=.02&&naturalGround(ground.type)){
   const a=rollingAcceleration||terrainRollAcceleration(b.x,b.z,ground,hit?.normal,profile,b.spin,planarSpeed);
   if(Math.hypot(a.x,a.z)>1e-5)support=null;
  }
  if(support!==null){
   b.restTime=(b.restTime||0)+dt;
   // Supported, nearly stationary contact needs no artificial waiting.
   if(touching||nutFloor&&planarSpeed<=NUT_TIP_SPEED||b.restTime>=.10){
    b.y=support+radius;b.vx=0;b.vy=0;b.vz=0;
    if(profile.renderMode==='volume'&&!b.waterState&&!b.tunnelEntry){
     const natural=Math.abs(support-ground.y)<=.02&&naturalGround(ground.type),slope=natural?terrainSlopeAt(b.x,b.z,ground):{x:0,z:0};
     const spin=b.spin||initBallSpin(b),plan=planBallRest(item.design,spin.visualOrientation||spin.orientation,equipmentSupport,[-slope.x,1,-slope.z],spin.slowRollReference||spin.visualRate||0);
     if(plan.total>.002){b.shapeRest={...plan,natural,creepSettled,wallNormal:hit?.normal};return;}
     if(plan.hardLanding)b.nutRestNormal=plan.normal;
     spin.orientation=plan.path.at(-1).q.slice();spin.visualOrientation=spin.orientation.slice();
    }
    this.finishShot();return;
   }
  }else b.restTime=0;
 }
 // Deep water: preserve special buoyancy and allow one glancing skip for ordinary balls.
 // Heavy balls penetrate continuously, without the half-submerged pause.
 enterDeepWater(ground,dt,incomingSpeed){
  const b=this.ball,r=1.45,beach=this.save?.equippedBall==='playa',solar=this.save?.equippedBall==='sol';
  const inward=Math.max(0,-b.vy),horizontal=Math.hypot(b.vx,b.vz);
  const weight=ballShapeProfile(cosmeticItem('ball',this.save?.equippedBall)).weight;
  const golf=this.save?.equippedBall==='golf';
  const heavy=!beach&&weight>=1.30;
  const fastSink=heavy||golf;
  const glancing=!beach&&!b.waterSkipped&&inward>.10&&horizontal>=(golf?24:16)&&inward/horizontal<=.14;
  (b.encounters??={}).water=true;b.lastCollision='¡AL AGUA!';b.impactMaterial='water';b.impactAge=0;
  if(inward>1.2||!b.waterContact){
   onSpinImpact(b,{x:0,y:1,z:0},'water');
   this.emitCollision('water',{x:b.x,y:ground.y+.05,z:b.z},Math.max(2,incomingSpeed),{x:0,y:1,z:0});
  }
  b.waterContact=true;
  if(beach&&inward>2){
   b.vx*=.79;b.vz*=.79;b.vy=Math.min(15,inward*.53);b.y=ground.y+r+.001;
   b.bounces++;b.bounceVisual=1;b.wetTime=0;b.spinContact=false;return;
  }
  if(glancing){
   // A shallow impact (about eight degrees or less) may ricochet ONCE.
   // Consume most of the horizontal speed and make a short, low hop.
   b.waterSkipped=true;b.waterContact=false;b.wetTime=0;b.spinContact=false;
   const skipRetention=golf?.45:.28;
   b.vx*=skipRetention;b.vz*=skipRetention;b.vy=golf?clamp(inward*.38+horizontal*.018,.8,2.2):clamp(inward*.65+horizontal*.025,1.1,3.2);
   b.y=ground.y+r+.001;b.bounces++;b.bounceVisual=1;b.lastCollision='¡REBOTE EN EL AGUA!';return;
  }
  // Golf penetrates immediately, but retains momentum on a shallow approach.
  const golfGlide=golf?clamp((horizontal-8)/16,0,1)*clamp(1-inward/Math.max(1,horizontal)/.65,0,1):0;
  const entryRetention=beach?.75:.035+.40*golfGlide;
  b.vx*=entryRetention;b.vz*=entryRetention;b.vy=0;
  const sinkDuration=golf?.25+.15*golfGlide:heavy?clamp(.36-(weight-1.30)*.4,.22,.36):2.4;
  b.waterState={mode:beach?'float':'sink',surface:ground.y,age:0,steamClock:0,submerged:false,fastSink,sinkDuration};
  b.wetTime=dt;b.spinContact=true;
  if(!beach)b.y=ground.y+(fastSink?r:0);
  if(solar)b.lastCollision='¡MINI SOL AL AGUA!';
 }
 advanceWaterBall(dt){
  const b=this.ball,w=b.waterState,r=1.45,prev={x:b.x,y:b.y,z:b.z},floating=w.mode==='float';
  w.age+=dt;b.wetTime=(b.wetTime||0)+dt;this.simElapsed=(this.simElapsed||0)+dt;
  // Floating balls follow the falling water; dry land exits water mode.
  if(floating&&groundAt(b.x,b.z).type==='water'&&groundAt(b.x,b.z+1).type==='water'){
   const drop=groundAt(b.x,b.z).y-groundAt(b.x,b.z+1).y;
   if(drop>.05)b.vz+=9.81*Math.min(1,drop)*dt;
  }
  const speed=Math.hypot(b.vx,b.vz);
  // Preserve the long floating glide at speed, then dissipate its last slow tail.
  const drag=floating?1.75+2.5*clamp((.9-speed)/.7,0,1):4.2,ret=Math.exp(-drag*dt),travel=(1-ret)/drag;
  const z=b.z+b.vz*travel,next={x:clampWorldX(b.x+b.vx*travel,z,r),y:b.y,z};
  const obstacle=traceFountainCollision(prev,next,r)||traceChampionStatueCollision(prev,next,r);
  if(obstacle){b.vx=0;b.vz=0;}else{b.x=next.x;b.z=next.z;b.vx*=ret;b.vz*=ret;}
  const ground=groundAt(b.x,b.z);
  if(ground.type!=='water'){
   b.waterState=null;b.wetTime=0;b.waterContact=false;b.y=Math.max(b.y,ground.y+r);b.vy=0;return;
  }
  w.surface=ground.y;
  if(floating){
   b.y=w.surface+r*(.56+.44*Math.exp(-w.age*4))+.065*Math.sin(w.age*6)*Math.exp(-w.age);
   b.vy=0;b.lastCollision='¡FLOTANDO!';
  }else{
   if(w.fastSink){
    // Start at first surface contact; penetrate immediately, decelerating under water.
    const progress=clamp(w.age/w.sinkDuration,0,1),ease=1-Math.pow(1-progress,1.5);
    b.y=w.surface+r-(2*r+.12)*ease;
   }else{
    // Ordinary compact balls retain the short half-submerged splash hold.
    const progress=clamp((w.age-.40)/2.0,0,1),ease=progress*progress*(3-2*progress);
    b.y=w.surface-(r+.12)*ease;
   }
   b.vy=0;w.submerged=b.y+r<=w.surface;
   if(this.save?.equippedBall==='sol'&&!this.save?.reducedEffects){
    w.steamClock+=dt;if(w.steamClock>=.14){w.steamClock%=.14;this.impactFX?.spawnSteam?.({x:b.x,y:w.surface+.05,z:b.z,strength:16,count:3});}
   }
  }
  b.maxZ=Math.max(b.maxZ||0,b.z);b.spinContact=true;integratePhysicalSpin(b,prev,dt,true,'water');
  if((floating?w.age>=.55&&Math.hypot(b.vx,b.vz)<.30:w.submerged&&w.age>=(w.sinkDuration??2.4))){
   b.vx=b.vy=b.vz=0;this.finishShot();
  }
 }
 tryBalloonCapture(){
  if(this.state!=='flight')return false;
  const b=this.ball,p=planBalloon(b,this.balloonSites,groundAt);if(!p)return false;
  b.balloonUsed=true;b.balloonPlan=p;b.vx=b.vy=b.vz=0;b.restTime=0;b.bounceVisual=0;
  freezeBallSpin(b);this.state='balloon';this.launchView=false;this.launchCamera=null;this.endFlightHold();this.audio?.stopFlightWind?.();this.shake=0;
  (b.encounters??={}).balloon=true;this.toast?.('🎈 ¡VIAJE EN GLOBO!');return true;
 }
 advanceBalloon(dt){
  const b=this.ball,p=b?.balloonPlan;if(this.state!=='balloon'||!p)return;
  p.elapsed=Math.min(p.total,p.elapsed+Math.max(0,dt));const pose=balloonPose(p);Object.assign(b,pose.ball);b.maxZ=Math.max(b.maxZ||0,b.z);
  if(pose.phase==='capture'&&b.spin){const q=b.spin.visualOrientation||[0,0,0,1],a=dt*2.3,c=Math.cos(a/2),s=Math.sin(a/2);b.spin.visualOrientation=[c*q[0]+s*q[2],c*q[1]+s*q[3],c*q[2]-s*q[0],c*q[3]-s*q[1]];b.spin.orientation=b.spin.visualOrientation.slice();}
  if(!pose.done)return;
  delete b.balloonPlan;b.balloonBonusDistance=p.distance;b.vx=0;b.vy=-2;b.vz=16;b.restTime=0;b.flightAccumulator=0;b.flightTickClock=this.clock||0;b.flightDeparture=false;b.spinContact=false;b.waterContact=false;b.wetTime=0;
  delete b.shapeRest;delete b.nutRestNormal;delete b.nutRollNormal;if(b.spin){b.spin.frozen=false;b.spin.groundEngaged=false;b.spin.contact=false;}this.state='flight';
 }
 finishShot(){if(this.state!=='flight')return;this.clearTransientToast();this.endFlightHold();this.audio?.stopFlightWind?.();this.launchView=false;this.launchCamera=null;this.clearEncounterReward?.();const b=this.ball;
 if(!b.squirrelChecked){
  b.squirrelChecked=true;
  const plan=tryTunnelSquirrel(b,this.save,Number.isFinite(b.squirrelRoll)?()=>b.squirrelRoll:Math.random);
  if(plan){freezeBallSpin(b);b.squirrelPlan=plan;b.squirrelLandingZ=b.z;this.state='squirrel';this.shake=0;el('pitch-surface').hidden=true;return;}
 }
 freezeBallSpin(b);this.state='rest';el('pitch-surface').hidden=true;const reward=settleShot(this.save,b.squirrelLandingZ??forwardDistance(b),{gull:b.encounters?.gull===true,gulls:b.hitGulls?.size||0,cars:b.hitCars?.size||0,glass:this.brokenWindows?.size||0,tunnels:b.tunnelEntry?[b.tunnelEntry.id]:[],urbanHit:!!b.encounters?.urban,waterHit:!!b.encounters?.water});
 if(!this.catalogTestActive)recordCareerHit(this.save,reward,{bounces:b.bounces||0,seconds:this.simElapsed||0,peakZ:b.maxZ||0,initialSpeed:this.pendingShot?.initialSpeed||0,road:!!b.encounters?.road,roof:!!b.encounters?.roof,water:!!b.encounters?.water,swamp:!!b.encounters?.swamp,squirrel:!!b.squirrelAssisted,balloon:!!b.balloonBonusDistance,balloonMeters:b.balloonBonusDistance||0});
 const newly=recordDiscoveryShot(this.save,{quality:this.pendingShot?.quality,record:reward.record,
  peakZ:b.maxZ||0,road:!!b.encounters?.road,roof:!!b.encounters?.roof,
  water:!!b.encounters?.water,swamp:!!b.encounters?.swamp});
 const milestone=MILESTONES.filter(m=>reward.meters>=m.at&&!this.save.achievements.includes(m.label));
 for(const m of milestone)this.save.achievements.push(m.label);
 this.persist();
 this.pendingResult={reward,newly,milestone};
 if(!b.tunnelEntry&&!b.squirrelAssisted&&this.save.cinematicCamera===true&&this.camera?.length===3&&this.target?.length===3){
  const center=b;
  this.shotOrbit=createShotOrbit(center,this.camera,this.target);this.state='orbit';this.shake=0;
  for(const id of ['hud','result','upgrades','again','menu-return','controls','run-info','region','aim','aim-feedback'])el(id).hidden=true;
  el('orbit-skip').hidden=false;return;
 }
 this.presentShotResult();
 }
 advanceTunnelSquirrel(dt){
  const b=this.ball,p=b?.squirrelPlan;if(this.state!=='squirrel'||!p)return;
  p.elapsed=Math.min(p.total,p.elapsed+dt);const pose=tunnelSquirrelPose(p);
  if(pose.lift>0)Object.assign(b,pose.ball);
  if(!pose.done)return;
  // The actual shot distance stays frozen at the resting point. Reward only
  // after delivery, through the same one-time tunnel accounting as a hit.
  Object.assign(b,{x:p.edge,y:1.45,z:p.roadZ,vx:0,vy:0,vz:0,tunnelEntry:{id:p.id,side:p.side,roadZ:p.roadZ},squirrelAssisted:true});
  delete b.squirrelPlan;this.state='flight';this.finishShot();
 }
 completeShotOrbit(){
  if(this.state!=='orbit'||!this.pendingResult)return;
  this.state='rest';this.presentShotResult();
 }
 presentShotResult(){
  if(!this.pendingResult)return;
  const {reward,newly,milestone}=this.pendingResult;this.pendingResult=null;
  if(el('orbit-skip'))el('orbit-skip').hidden=true;
  el('hud').hidden=false;el('app').classList.add('resting');el('again').hidden=false;
  this.renderEncounterRewards?.(reward);
  this.showDiscoveries(newly);this.audio.cash();if(reward.record)this.audio.record();el('result-quality').textContent=qualityNames[this.pendingShot.quality];el('result-meters').textContent=formatInt(reward.meters);el('result-coins').textContent='+'+formatInt(reward.coins);
 el('coin-breakdown').textContent='BASE '+formatInt(reward.baseCoins)+' · BONO +'+formatInt(reward.bonusCoins)+' · x'+reward.multiplier.toFixed(2)+(reward.nutBonusCoins?' · TUERCA +'+formatInt(reward.nutBonusCoins):'')+(reward.packName?' · '+reward.packName.toUpperCase()+(reward.packBonusCoins?' +'+formatInt(reward.packBonusCoins):' ACTIVO'):'');
 const glassLine=el('glass-breakdown');if(glassLine){glassLine.hidden=!reward.glassCount;glassLine.textContent=reward.glassCount?'CRISTALES '+reward.glassCount+' × '+GLASS_COST+' · −'+formatInt(reward.glassDeduction)+' MONEDAS':'';}
 const net=el('net-reward');if(net){net.hidden=!reward.glassCount;net.textContent='TOTAL +'+formatInt(reward.coins);}el('best-label').textContent='MEJOR MARCA: '+formatInt(this.save.best)+' M';el('result-total-meters').textContent=formatInt(this.save.totalMeters||0)+' m';el('record-badge').hidden=!reward.record;el('reward-note').textContent=reward.tunnelCoins?(this.ball?.squirrelAssisted?'🐿️ ¡LA ARDILLA CONSIGUIÓ EL TÚNEL!':'✓ ¡TÚNEL CONSEGUIDO!'):this.ball?.tunnelEntry?'✓ TÚNEL YA CONSEGUIDO':this.ball?.balloonBonusDistance?'🎈 VIAJE EN GLOBO · +'+formatInt(this.ball.balloonBonusDistance)+' M':reward.eventCoins?'🏅 ENCUENTRO CON GAVIOTA':reward.record?'🏆 NUEVO RÉCORD':reward.carCoins?'🚗 '+reward.carCount+' '+(reward.carCount===1?'COCHE':'COCHES')+' · +'+formatInt(reward.carCoins):'RECOMPENSA GANADA';el('result').hidden=false;el('upgrades').hidden=false;el('menu-return').hidden=false;el('controls').hidden=true;el('run-info').hidden=true;el('region').hidden=true;el('aim').hidden=true;
 this.drawUI();if(milestone.length)this.toast('🏅 '+milestone[milestone.length-1].at+' M · '+milestone[milestone.length-1].label); }
 resetAndPitch(){this.showDiscoveries([]);el('result').hidden=true;el('menu-return').hidden=true;this.impactFX?.clear();this.camera=[-6.7,7.5,-20.5];this.target=[-.8,3.5,12];this.startPitch()}
 // All cosmetics share the same 120 Hz virtual presentation clock.
 // 1x and 2x consume identical ticks, with identical physics substeps,
 // traffic timestamps, visual rolling state and encounter decisions.
 advanceFlight(dt){
  const b=this.ball;if(!b||this.state!=='flight')return;
  b.flightTickClock??=(this.clock||0)-dt;b.flightTickElapsed??=0;
  b.flightDeparture??=!!this.launchCamera;
  b.flightAccumulator=(b.flightAccumulator||0)+dt;
  while(b.flightAccumulator+1e-10>=SNOW_TICK&&this.state==='flight'){
   const start=b.flightTickClock,departure=b.flightDeparture&&b.flightTickElapsed<LAUNCH_VIEW_SECONDS-1e-10;
   const total=SNOW_TICK*flightTimeScale(Math.hypot(b.vx,b.vz),departure),steps=Math.ceil(total/.026);
   if(departure){
    this.swingElapsed=(this.swingElapsed||0)+SNOW_TICK;
    this.visualSwingElapsed=Math.max(.05,this.swingElapsed-(this.contactHold||0));
    this.swing=.42+.58*clamp(this.visualSwingElapsed/.17,0,1);
   }
   for(let i=0;i<steps&&this.state==='flight';i++)this.simulateStep(total/steps,start+SNOW_TICK*i/steps,start+SNOW_TICK*(i+1)/steps);
   b.flightTickClock+=SNOW_TICK;b.flightTickElapsed+=SNOW_TICK;
   b.flightAccumulator=Math.max(0,b.flightAccumulator-SNOW_TICK);
   this.liveSeconds=b.flightTickElapsed;
   b.bounceVisual=Math.max(0,(b.bounceVisual||0)-SNOW_TICK*5.5);
   // Rest planning uses visualOrientation and slowRollReference. Advance
   // these in the same fixed sequence too, never once per screen refresh.
   if(this.state==='flight'&&!b.shapeRest&&!b.nutRolling){
    const spin=advanceVisualSpin(b,SNOW_TICK),speed=Math.hypot(b.vx,b.vz);
    if(spin?.groundEngaged&&speed>=.35&&speed<=1.2&&Math.abs(spin.visualRate)>.05)spin.slowRollReference=Math.abs(spin.visualRate);
   }
  }
 }
 advanceSnowFlight(dt){this.advanceFlight(dt)}
 update(dt){
  const realDt=dt;
  if(this.state==='flight')dt=this.flightPlaybackDelta(dt);
  else this.endFlightHold();
  this.clock+=dt;
  if(this.state==='menu'&&this.save.music&&this.save.sound){
   this.musicClock=(this.musicClock||0)-dt;
   if(this.musicClock<=0){this.audio?.menuMusic?.();this.musicClock=6.2}
  }
  if(this.encounterTimer>0){this.encounterTimer-=dt;if(this.encounterTimer<=0)this.clearEncounterReward?.()}
  if(!this.save?.reducedEffects)this.impactFX?.update(dt,()=>this.audio?.sound?.('glass',.026),this.state==='orbit');if(this.toastTimer>0){this.toastTimer-=dt;if(this.toastTimer<=0)this.clearTransientToast()}
 if(this.state==='pitching'||this.state==='whiff')this.advancePitch(dt);
 if(this.state==='pitching'){
  el('aim').hidden=true;
  this.updatePitchGuide();
  if(!this.strikeCalled)el('status-pill').textContent=this.pitchElapsed<0?'⚾ LANZADOR PREPARÁNDOSE':'⚾ VIENE EL LANZAMIENTO';
 }
 if(this.state==='whiff'){
  this.swingElapsed+=dt;this.visualSwingElapsed=this.swingElapsed;
  this.swing=.42+.58*clamp(this.swingElapsed/.17,0,1);
 }
 if(this.state==='aiming'){
   // La calidad y el instante del lanzamiento no cambian hasta que el dedo se suelta.
   this.aimElapsed+=dt;
   this.aimAngle=preciseAim(Math.max(0,this.aimElapsed)/packAimFactor(this.save),this.save.levels.swing,this.save.battingControl,this.save.levels.power);
   this.updateAimCompass();
 }
 if(this.state==='swinging'){
   this.swingElapsed+=dt;
   const hold=this.contactHold||0;
   this.visualSwingElapsed=this.swingElapsed<=.05?this.swingElapsed:Math.max(.05,this.swingElapsed-hold);
   this.swing=.42+.58*clamp(this.visualSwingElapsed/.17,0,1);
   // Never delay a released hit because of a cosmetic hit-stop.
   if(this.swingElapsed>=.09)this.resolveSwing();
 }
 if(this.state==='flight'){
   const flightBall=this.ball;
   this.advanceFlight(dt);
   // Rendering traffic and collision traffic use the same virtual clock.
   if(Number.isFinite(flightBall.flightTickClock))this.clock=flightBall.flightTickClock;
   if(this.state==='flight'){
    if(this.save?.equippedBall==='sol'&&!this.ball.waterState&&!this.save?.reducedEffects)this.impactFX?.spawnSolarTrail(this.ball,dt);
    if(this.save?.equippedBall==='nieve'&&!this.save?.reducedEffects)this.impactFX?.spawnSnowTrail(this.ball,dt);
   }
   this.launchView=this.state==='flight'&&!!this.launchCamera&&this.liveSeconds<LAUNCH_VIEW_SECONDS-1e-10;
   if(this.state==='flight')this.audio?.flightWind?.(Math.hypot(this.ball.vx,this.ball.vy,this.ball.vz),this.launchView||this.save?.reducedEffects?0:1);
   this.distance=forwardDistance(this.ball);el('distance').textContent=formatInt(this.distance);el('region').textContent=areaAt(this.distance)+' · '+(this.distance/1000).toFixed(2)+' KM';
   // The display clock is telemetry only; simulateStep decides physical rest.
 }
 // The final squirrel encounter and 360-degree celebration retain 1x speed.
 if(this.state!=='flight')dt=realDt;
 this.updateFlightPlaybackIndicator();
 if(this.state==='squirrel')this.advanceTunnelSquirrel(dt);
 if(this.state==='balloon'){this.advanceBalloon(dt);this.distance=forwardDistance(this.ball);el('distance').textContent=formatInt(this.distance);el('region').textContent=areaAt(this.distance)+' · '+(this.distance/1000).toFixed(2)+' KM';}
 this.updateBiomeIndicator();
 const flight=this.state==='flight'||this.state==='rest'||this.state==='orbit'||this.state==='squirrel'||this.state==='balloon';let desiredCam,desiredTarget,zoom;
 const departure=this.state==='flight'&&this.launchView&&!!this.launchCamera;
 const cutToFlight=this.state==='flight'&&!departure&&!!this.launchCamera;
 if(departure){
  desiredCam=this.launchCamera.camera;desiredTarget=this.launchCamera.target;zoom=62;
 }else if(this.state==='balloon'&&this.ball?.balloonPlan){
  const p=balloonPose(this.ball.balloonPlan);desiredCam=[p.x+19,p.y+18,p.z-46];desiredTarget=[p.x,p.y+10,p.z+5];zoom=57;
 }else if(this.state==='squirrel'&&this.ball?.squirrelPlan){
  const p=this.ball.squirrelPlan,pose=tunnelSquirrelPose(p),side=p.side;
  desiredCam=[tunnelCameraX(pose.x-side*15),pose.y+7,pose.z-12];desiredTarget=[(pose.x+this.ball.x)/2,pose.y+2.1,(pose.z+this.ball.z)/2];zoom=56;
 }else if(this.ball?.tunnelEntry&&this.state==='rest'&&!this.shotOrbit){
  const pose=tunnelCameraPose(this.ball.tunnelEntry);desiredCam=pose.camera;desiredTarget=pose.target;zoom=pose.zoom;
 }else if(this.shotOrbit&&['orbit','rest'].includes(this.state)){
  if(this.state==='orbit')this.shotOrbit.elapsed=Math.min(SHOT_ORBIT_SECONDS,this.shotOrbit.elapsed+dt);
  const pose=shotOrbitPose(this.shotOrbit,this.shotOrbit.elapsed);desiredCam=pose.camera;desiredTarget=pose.target;zoom=pose.zoom;
  if(this.state==='orbit'&&this.shotOrbit.elapsed>=SHOT_ORBIT_SECONDS)this.completeShotOrbit();
 }else if(flight&&this.ball){const b=this.ball;const speed=Math.hypot(b.vz,b.vx);desiredCam=[b.x+clamp(b.y*.035,9,50),b.y+Math.min(120,16+b.y*.18),b.z-clamp(18+speed*.42,32,310)];desiredTarget=[b.x,b.y*.54,b.z+clamp(speed*.14,14,65)];zoom=58;
 }
 else{
  // Freeze camera bob throughout the aiming interaction: the arc must not drift.
  const bob=['pitching','aiming','swinging'].includes(this.state)?0:Math.sin(this.clock*.4)*.10;
  if(this.state==='aiming'){
   desiredCam=[-6.7,7.5+bob,-20.5];desiredTarget=[-.8,3.5,12];zoom=62;
  }else{
   desiredCam=[-6.7,7.5+bob,-20.5];desiredTarget=[-.8,3.5,12];zoom=62;
  }
 }
 if(flight&&this.ball&&!departure&&this.state!=='orbit'&&!this.shotOrbit){desiredCam[0]=clampWorldX(desiredCam[0],desiredCam[2],5);}
 if(flight&&this.ball){desiredCam[1]=Math.max(desiredCam[1],groundAt(desiredCam[0],desiredCam[2]).y+7);}
 const smooth=departure||cutToFlight||['pitching','aiming'].includes(this.state)||this.shotOrbit&&['orbit','rest'].includes(this.state)?1:1-Math.exp(-dt*(this.state==='balloon'?9:flight?3.6:this.state==='aiming'?7.5:2.8));for(let i=0;i<3;i++){this.camera[i]=lerp(this.camera[i],desiredCam[i],smooth);this.target[i]=lerp(this.target[i],desiredTarget[i],smooth)}
 if(this.ball?.tunnelEntry&&this.state==='rest')this.camera[0]=tunnelCameraX(this.camera[0]);
 if(cutToFlight)this.launchCamera=null;
 this.renderer.fogDistance=flight&&this.camera[1]>350?1700:580;
 const cameraFrame=[...this.camera];
 if(this.shake>0){
  this.shake=Math.max(0,this.shake-dt);
  const jitter=Math.min(.5,this.shake*1.55);
  cameraFrame[0]+=Math.sin(this.clock*93)*jitter;
  cameraFrame[1]+=Math.cos(this.clock*111)*jitter*.4;
 }
 this.fxCamera=cameraFrame;
 drawWorld(this.renderer,cameraFrame,this);
 this.renderer.render(cameraFrame,this.target,zoom);this.sprites?.draw(this,zoom);
 }
 frame(now){if(this.stopped){this.last=now;requestAnimationFrame(t=>this.frame(t));return}
  if(this.save.batterySaver&&this.lastRender&&now-this.lastRender<32){
   requestAnimationFrame(t=>this.frame(t));return;
  }
  this.lastRender=now;
  const dt=this.last?clamp((now-this.last)/1000,0,.048):.016;this.last=now;this.frames++;this.fpsClock+=dt;this.qualityClock+=dt;
 if(this.fpsClock>1.4){this.fps=Math.round(this.frames/this.fpsClock);el('fps').textContent=this.fps+' FPS';this.fpsClock=0;this.frames=0}
 if(this.qualityClock>9){if(this.save.graphics==='auto'&&!this.save.batterySaver&&this.fps<31&&this.renderer.dpr>1.3){this.renderer.setQuality(false);this.toast('MODO RENDIMIENTO ACTIVADO')}this.qualityClock=0}
 try{this.update(dt)}catch(e){console.error('Render/update error',e);this.stopped=true;el('status-pill').textContent='ERROR 3D — REINICIA LA APLICACIÓN';}
 requestAnimationFrame(t=>this.frame(t));}
}