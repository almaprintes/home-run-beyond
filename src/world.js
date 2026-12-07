import {BALLOON_RADIUS,balloonZonePoints,balloonPose} from './balloon-event.js?v=0.77.256';
import {RURAL_START,RURAL_END,RURAL_BANDS,RURAL_LANES,ruralLaneAt,ruralLaneBounds,ruralLaneSurface,RURAL_TAPER_START,ruralHeight,ruralRoadOverlaps,ruralBranchAt,ruralBranchOverlaps,BRANCH_END_B,HIGHLAND_START,HIGHLAND_END,HIGHLAND_BANDS,highlandHeight,PINE_GROUND_END,PINE_GROUND_START,PINE_GROUND_BANDS,pineGroundHeight,valleyCreekBounds,valleyCreekAt,valleyWaterY,CREEK_START,CREEK_END,CASCADE_LIP,CASCADE_FOOT,LAKE_Y} from './rural-roads.js?v=0.77.256';
import {tunnelId,drawTunnelMarker} from './tunnel-challenge.js?v=0.77.102';
import {RIVER_HALF_WIDTH,RIVER_START,RIVER_END,RIVER_CENTER,riverBanks,riverChannels,riverAt,riverValleyHeight,VALLEY_START,VALLEY_END,RIVER_WATER_Y} from './river-valley.js?v=0.77.256';
import {CHAMPION_STATUE,CHAMPION_COLLIDERS,drawChampionStatue} from './champion-statue.js?v=0.77.256';
import {lerp} from './engine.js?v=0.77.256';
import {drawGulls} from './gulls.js?v=0.77.88';
import {pitcherPose,PITCHER_Z} from './pitcher.js?v=0.77.88';
import {visibleRoadTraffic,drawProceduralTraffic,ROAD_CENTERS,TUNNEL_DEPTH,TUNNEL_HALF_WIDTH,TUNNEL_HEIGHT} from './traffic.js?v=0.77.88';
import {WORLD_CENTER_X,WORLD_HALF_WIDTH,WORLD_WIDTH,BIOMES,biomeAt,biomeTransitionAt,biomeColorAt,mixColors,boundaryProfileAt,worldHalfWidthAt,worldEdgeAt,traceSideBoundary} from './biomes.js?v=0.77.256';
// Mundo entero dibujado con primitivas low-poly, sin ningún asset externo.
const PI=Math.PI,SHOULDER_CLEARANCE=8;
export const rand=(a,b=0)=>{let n=Math.sin(a*127.1+b*311.7+26.63)*43758.5453;return n-Math.floor(n)};
const choose=(a,colors)=>colors[Math.floor(rand(a)*colors.length)];
const roofs=['#f19a6b','#e4c688','#8db3c6','#df6b68','#efb851','#7fb3b5','#dcb0c9'];
const walls=['#e8cfac','#f2dab2','#bdcdd5','#dfb9a9','#d6d8c4','#b7cdda','#f1b591'];
const treeColors=['#4e9c6c','#72bd77','#398f77','#57ab86','#9abf61'];
function line(r,ax,az,bx,bz,y,width,col){let dx=bx-ax,dz=bz-az;r.box((ax+bx)/2,y,(az+bz)/2,width,.06,Math.hypot(dx,dz),col,Math.atan2(dx,dz))}
// A mixed woodland belt introduces conifers before the biome boundary.
export function forestMixAt(z){
 const t=Math.max(0,Math.min(1,(z-4950)/500));
 return t*t*(3-2*t);
}
export function woodlandTreeProfile(x,z,seed){
 const mix=forestMixAt(z),inForest=z>=4950&&z<8435;
 const patch=.5+.5*Math.sin(x*.021+Math.sin(z*.012)*1.8)*Math.cos(z*.016+x*.009);
 const pine=inForest?rand(seed,81)<.30+.68*mix:biomeAt(z).id==='pines'||rand(seed,81)<.30;
 const density=inForest?.72+.09*mix+.22*(patch-.5)*(Math.min(1,Math.max(0,(z-4950)/130))):.72;
 const height=inForest?12+mix*(pine?2:0)+Math.min(1,(z-4950)/150)*(rand(seed,83)-.3)*(pine?15:7):12;
 return {pine,density,height,patch,mix};
}
// Three deterministic silhouettes; close trees have extra foliage, distant ones stay cheap.
export function drawLandscapeTree(r,x,z,h=7,seed=1,detail=false){
 const base=worldHeight(x,z),profile=woodlandTreeProfile(x,z,seed),pine=profile.pine,variant=rand(seed,82);
 const c=choose(seed,treeColors),shade=choose(seed+9,['#3d7950','#548c50','#6b9b52']),light=choose(seed+12,['#83ad64','#94b86c','#6fa65c']);
 r.setMaterial?.('wood');r.pole(x,base+h*.25,z,Math.max(.32,h*.052),h*.5,'#815a42');
 r.setMaterial?.('grass');
 if(pine){
  if(z>=4950&&z<8435){
   const width=h*(.22+variant*.12),lean=(rand(seed,84)-.5)*h*.075;
   const dark=choose(seed+19,['#345e43','#3d694b','#426b49','#4a7050']);
   const mid=choose(seed+29,['#487b50','#527d4d','#3f7459','#5c8250']);
   const tip=choose(seed+39,['#739258','#648b5a','#568361']);
   r.cone(x,base+h*.52,z,width,h*.49,dark);
   r.cone(x+lean*.45,base+h*.73,z,width*.77,h*.48,mid);
   if(detail)r.cone(x+lean,base+h*.94,z,width*.43,h*.34,tip);
  }else{
   r.cone(x,base+h*.57,z,h*.29,h*.57,shade);
   r.cone(x,base+h*.83,z,h*.24,h*.51,c);
   if(detail)r.cone(x,base+h*.99,z,h*.14,h*.35,light);
  }
 }else{
  const w=h*(variant<.5?.66:.51);
  r.add('ball',x,base+h*.68,z,w,h*.66,w*.86,shade);
  r.add('ball',x,base+h*.86,z,w*.74,h*.54,w*.72,c);
  if(detail){
   for(let i=0;i<3;i++){const a=i*Math.PI*2/3+variant*6.28,dx=Math.cos(a)*w*.24,dz=Math.sin(a)*w*.24;
    r.add('ball',x+dx,base+h*(.68+rand(seed,i)*.15),z+dz,w*.56,h*.37,w*.52,i===1?light:c);
   }
  }
 }
 r.setMaterial?.('plain');
}
function tree(r,x,z,h=7,seed=1){drawLandscapeTree(r,x,z,h,seed,false);}
function bush(r,x,z,s=2){r.ball(x,s*.38,z,s,'#43835e')}
export {RIVER_HALF_WIDTH,RIVER_START,RIVER_END,RIVER_CENTER,riverBanks,riverChannels,riverAt,riverValleyHeight,riverValleyGradient,riverValleyObscuresPoint,RIVER_WATER_Y} from './river-valley.js?v=0.77.256';
export function roadAt(z){return ROAD_CENTERS.some(center=>Math.abs(z-center)<14)}
export function areaAt(z){return biomeAt(z).name}
export {RURAL_LANES,ruralLaneAt};
function worldHeight(x,z){
 if(z>=RURAL_START&&z<=RURAL_END)return ruralHeight(x,z);
 if(z<1850||ROAD_CENTERS.some(c=>Math.abs(z-c)<=16))return riverValleyHeight(x,z);
 if(z>=HIGHLAND_START&&z<=HIGHLAND_END)return highlandHeight(x,z);
 return pineGroundHeight(x,z);
}
// Former wet areas are reserved only to preserve the established farm layout.
const FORMER_WET_SITES=[
 {x:15,z:2140,rx:72,rz:55,kind:'meadow'},
 {x:-95,z:2520,rx:34,rz:22,kind:'rockery'},
 {x:105,z:2970,rx:45,rz:30,kind:'hay'},
 {x:-26,z:3480,rx:66,rz:40,kind:'garden'}
];
const formerWetSite=(x,z)=>FORMER_WET_SITES.some(p=>((x-p.x)/p.rx)**2+((z-p.z)/p.rz)**2<1);
// Legacy API: the artificial puddles and swamps no longer exist.
export function wetAreaAt(){return null;}
export const FOUNTAIN_SCALE=1.5;
const FOUNTAIN_BASE=Object.freeze({x:90,z:1110,width:24,depth:20,waterY:.10});
export const FOUNTAIN=Object.freeze({...FOUNTAIN_BASE,width:24*FOUNTAIN_SCALE,depth:20*FOUNTAIN_SCALE,waterY:.10*FOUNTAIN_SCALE});
export function traceChampionStatueCollision(from,to,radius=1.45){
 if(!from||!to||Math.min(from.y,to.y)>CHAMPION_STATUE.height+radius||Math.min(from.x,to.x)>CHAMPION_STATUE.x+CHAMPION_STATUE.halfWidth+radius||Math.max(from.x,to.x)<CHAMPION_STATUE.x-CHAMPION_STATUE.halfWidth-radius||Math.min(from.z,to.z)>CHAMPION_STATUE.z+CHAMPION_STATUE.halfDepth+radius||Math.max(from.z,to.z)<CHAMPION_STATUE.z-CHAMPION_STATUE.halfDepth-radius)return null;
 let nearest=null;
 for(const box of CHAMPION_COLLIDERS){const hit=sweptSphereBox(from,to,radius,box);if(!hit)continue;const n=hit.normal;if((to.x-from.x)*n.x+(to.y-from.y)*n.y+(to.z-from.z)*n.z>=0)continue;if(!nearest||hit.t<nearest.t)nearest=hit;}
 return nearest;
}
export function championStatueObscuresPoint(cam,point){
 if(!cam||!point)return false;const from=Array.isArray(cam)?{x:cam[0],y:cam[1],z:cam[2]}:cam;
 if(Math.min(from.x,point.x)>CHAMPION_STATUE.x+CHAMPION_STATUE.halfWidth||Math.max(from.x,point.x)<CHAMPION_STATUE.x-CHAMPION_STATUE.halfWidth||Math.min(from.z,point.z)>CHAMPION_STATUE.z+CHAMPION_STATUE.halfDepth||Math.max(from.z,point.z)<CHAMPION_STATUE.z-CHAMPION_STATUE.halfDepth||Math.min(from.y,point.y)>CHAMPION_STATUE.height)return false;
 return CHAMPION_COLLIDERS.some(box=>segmentBlockedByBox(cam,point,box));
}
export function fountainWaterAt(x,z){
 return Math.abs(x-FOUNTAIN.x)<10*FOUNTAIN_SCALE&&Math.abs(z-FOUNTAIN.z)<8*FOUNTAIN_SCALE;
}
// Two elevated basins and a baseball finial, all within the original plaza.
const FOUNTAIN_BASE_TIERS=Object.freeze([
 Object.freeze({y:6.8,d:8.8,h:1.6}),
 Object.freeze({y:12.0,d:5.8,h:1.35})
]);
export const FOUNTAIN_TIERS=Object.freeze(FOUNTAIN_BASE_TIERS.map(t=>Object.freeze({y:t.y*FOUNTAIN_SCALE,d:t.d*FOUNTAIN_SCALE,h:t.h*FOUNTAIN_SCALE})));
const FOUNTAIN_RIM=[
 {x:90,z:1101,y:.95,w:24,h:1.9,d:2},
 {x:90,z:1119,y:.95,w:24,h:1.9,d:2},
 {x:79,z:1110,y:.95,w:2,h:1.9,d:16},
 {x:101,z:1110,y:.95,w:2,h:1.9,d:16}
];
// Collision strips approximate the round bowl cross-section, rather than
// using a single oversized invisible square around the entire fountain.
function fountainRoundParts(x,z,y,w,h){
 const r=w/2,parts=[];
 for(let j=0;j<9;j++){
  const a=-r+j*2*r/9,b=-r+(j+1)*2*r/9,mid=(a+b)/2;
  const half=Math.sqrt(Math.max(0,r*r-mid*mid));
  parts.push({x,z:z+mid,y,w:2*half,h,d:b-a});
 }
 return parts;
}
const FOUNTAIN_PARTS=Object.freeze([
 ...FOUNTAIN_RIM,
 {x:90,z:1110,y:.65,w:3.8,h:1.3,d:3.8},
 {x:90,z:1110,y:3.7,w:2.65,h:4.8,d:2.65},
 ...FOUNTAIN_BASE_TIERS.flatMap(t=>[
  ...fountainRoundParts(90,1110,t.y-t.h*.22,t.d*.65,t.h*.56),
  ...fountainRoundParts(90,1110,t.y+t.h*.28,t.d,t.h*.44)
 ]),
 {x:90,z:1110,y:9.4,w:2.0,h:4.1,d:2.0},
 {x:90,z:1110,y:13.7,w:1.7,h:2.3,d:1.7},
 ...fountainRoundParts(90,1110,15.45,2.6,2.6)
].map(p=>Object.freeze({...p,x:FOUNTAIN.x+(p.x-FOUNTAIN.x)*FOUNTAIN_SCALE,z:FOUNTAIN.z+(p.z-FOUNTAIN.z)*FOUNTAIN_SCALE,y:p.y*FOUNTAIN_SCALE,w:p.w*FOUNTAIN_SCALE,h:p.h*FOUNTAIN_SCALE,d:p.d*FOUNTAIN_SCALE,kind:'fountain-stone',material:'concrete'})));
export const FOUNTAIN_SOLID_TOP=Math.max(...FOUNTAIN_PARTS.map(p=>p.y+p.h/2));
export function fountainParts(){return FOUNTAIN_PARTS}
export function traceFountainCollision(from,to,radius=1.45){
 if(!from||!to||Math.min(from.y,to.y)>FOUNTAIN_SOLID_TOP+radius)return null;
 if(Math.min(from.x,to.x)>FOUNTAIN.x+FOUNTAIN.width/2+radius||Math.max(from.x,to.x)<FOUNTAIN.x-FOUNTAIN.width/2-radius||Math.min(from.z,to.z)>FOUNTAIN.z+FOUNTAIN.depth/2+radius||Math.max(from.z,to.z)<FOUNTAIN.z-FOUNTAIN.depth/2-radius)return null;
 let nearest=null;
 for(const p of FOUNTAIN_PARTS){
  const hit=sweptSphereBox(from,to,radius,{kind:p.kind,material:p.material,min:[p.x-p.w/2,p.y-p.h/2,p.z-p.d/2],max:[p.x+p.w/2,p.y+p.h/2,p.z+p.d/2]});
  if(!hit)continue;
  const n=hit.normal;
  if((to.x-from.x)*n.x+(to.y-from.y)*n.y+(to.z-from.z)*n.z>=0)continue;
  if(!nearest||hit.t<nearest.t)nearest=hit;
 }return nearest;
}
// Water is visual only: it cannot deflect the ball in mid-air.
function fountainStream(r,a,b,radius,color){
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);
 if(len<.001)return;
 r.pole((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,radius,len,color,0,
  Math.atan2(dz,dy),-Math.asin(Math.max(-1,Math.min(1,dx/len))));
}
export function drawFountain(renderer,time=0){
 // Scale every primitive about the same ground anchor as the colliders.
 const s=FOUNTAIN_SCALE,X=x=>FOUNTAIN.x+(x-FOUNTAIN.x)*s,Z=z=>FOUNTAIN.z+(z-FOUNTAIN.z)*s;
 const r={setMaterial:m=>renderer.setMaterial?.(m),box:(x,y,z,w,h,d,...rest)=>renderer.box(X(x),y*s,Z(z),w*s,h*s,d*s,...rest),add:(shape,x,y,z,w,h,d,...rest)=>renderer.add(shape,X(x),y*s,Z(z),w*s,h*s,d*s,...rest),field:(x,y,z,w,d,...rest)=>renderer.field(X(x),y*s,Z(z),w*s,d*s,...rest),ball:(x,y,z,radius,...rest)=>renderer.ball(X(x),y*s,Z(z),radius*s,...rest),pole:(x,y,z,radius,length,...rest)=>renderer.pole(X(x),y*s,Z(z),radius*s,length*s,...rest)};
 const {x,z,waterY}=FOUNTAIN_BASE,stone='#e1d6bd',gold='#e9ad35',navy='#395875';
 r.setMaterial?.('water');r.field(x,waterY,z,20,16,'#45b6d4',0,'water');
 r.setMaterial?.('plain');
 for(const p of FOUNTAIN_RIM){
  r.box(p.x,.70,p.z,p.w,1.4,p.d,'#b8b0a2');
  r.box(p.x,1.65,p.z,p.w,.5,p.d,stone);
  r.box(p.x,.43,p.z,p.w,.13,p.d,gold);
 }
 // Stone and gold pedestal, with inset blue decorative panels.
 r.box(x,.65,z,3.8,1.3,3.8,stone);
 r.box(x,1.16,z,3.8,.24,3.8,gold);
 for(const [y,w,h] of [[3.7,2.65,4.8],[9.4,2,4.1],[13.7,1.7,2.3]]){
  r.box(x,y,z,w,h,w,stone);
  for(const sign of [-1,1]){
   r.box(x+sign*(w/2-.025),y,z,.05,h*.76,w*.48,navy);
   r.box(x,y,z+sign*(w/2-.025),w*.48,h*.76,.05,navy);
  }
  r.box(x,y-h*.40,z,w,.18,w,gold);
 }
 for(const t of FOUNTAIN_BASE_TIERS){
  r.add('fountainBowl',x,t.y,z,t.d,t.h,t.d,stone);
  r.add('fountainBowl',x,t.y-t.h*.18,z,t.d*.83,t.h*.68,t.d*.83,gold);
  r.add('ball',x,t.y+t.h*.36,z,t.d*.79,.065,t.d*.79,'#37aaca');
 }
 // Baseball sculpture with visible red stitching, not the moving gameplay ball.
 const crownY=15.45;
 r.add('baseball',x,crownY,z,2.6,2.6,2.6,'#fff3d9');
 for(const side of [-1,1]){
  for(let j=0;j<14;j++){
   const a=j*Math.PI*2/14,yy=crownY+1.18*Math.sin(a),zz=z+1.18*Math.cos(a);
   const xx=x+side*(.48+.16*Math.cos(a*2));
   r.ball(xx,yy,zz,.115,'#b63c40');
  }
 }
 // Broad, flowing ribbons from each rim to the next pool. Moving highlights
 // and droplets travel down the stream; a stationary slab is never used as water.
 for(let tier=0;tier<FOUNTAIN_BASE_TIERS.length;tier++){
  const t=FOUNTAIN_BASE_TIERS[tier],startY=t.y+t.h*.43,endY=tier===0?waterY+.10:FOUNTAIN_BASE_TIERS[0].y+FOUNTAIN_BASE_TIERS[0].h*.43;
  for(let k=0;k<4;k++){
   const a=(k+.5)*Math.PI/2,ux=Math.cos(a),uz=Math.sin(a),rad=t.d*.45;
   const path=u=>[x+ux*(rad+u*(tier===0?2.1:1.25)),startY+.55*Math.sin(Math.PI*u)-(startY-endY)*u*u,z+uz*(rad+u*(tier===0?2.1:1.25))];
   for(let j=0;j<7;j++){
    const u=j/7,rr=(tier===0?.24:.19)*(1+.13*Math.sin(time*7-u*12+k));
    fountainStream(r,path(u),path((j+1)/7),rr,'#63cde6');
   }
   for(let j=0;j<5;j++){
    const u=(time*.88+j/5+k*.11)%1,p=path(u);
    r.ball(...p,.23+j*.025,'#d2f7ff');
   }
   const p=path(1);
   for(let j=0;j<3;j++){const a2=time*2+j*2.094,rr=.22+((time*.7+j/3)%1)*.52;
    r.ball(p[0]+Math.cos(a2)*rr,p[1]+.14,p[2]+Math.sin(a2)*rr,.26,'#e5fbff');}
  }
 }
 // Central jet and four outward parabolic jets above the baseball.
 const top=crownY+1.25;
 for(let i=0;i<8;i++){
  const u=(time*.85+i/8)%1;
  r.ball(x+.08*Math.sin(time*4+i),top+3.8*Math.sin(Math.PI*u),z,.22+(1-u)*.10,'#a9ecff');
 }
 for(let k=0;k<4;k++)for(let i=0;i<7;i++){
  const u=(time*.72+i/7+k*.12)%1,a=k*Math.PI/2,rad=.18+2.3*u;
  r.ball(x+Math.cos(a)*rad,top+2.9*Math.sin(Math.PI*u)-(top-12.7)*u*u,z+Math.sin(a)*rad,.18,'#d5f9ff');
 }
 r.setMaterial?.('plain');
}
export function groundAt(x,z){
 if(fountainWaterAt(x,z))return {y:FOUNTAIN.waterY,type:'water'};
 if(riverAt(z,x))return {y:RIVER_WATER_Y,type:'water'};
 if(valleyCreekAt(x,z))return {y:valleyWaterY(z),type:'water'};
 // The existing transverse road crosses the river on its flat deck.
 if(!roadAt(z)&&ruralBranchAt(x,z))return {y:RIVER_WATER_Y,type:'water'};
 if(roadAt(z))return {y:0,type:'road'};
 const laneSurface=ruralLaneSurface(x,z);if(laneSurface)return {y:0,type:laneSurface};
 return {y:worldHeight(x,z),type:pavedGroundAt(x,z)?'paving':biomeAt(z).ground};
}
// Ice is temporary, per shot, and confined to the actual water surface.
export function freezeWaterAt(ball){
 const {x,z}=ball,ground=groundAt(x,z);
 if(ground.type!=='water')return false;
 const fountain=fountainWaterAt(x,z),river=riverAt(z,x)||ruralBranchAt(x,z),creek=valleyCreekAt(x,z);
 const id=fountain?'fountain':river?'river':creek?'valley-creek':null;
 if(!id)return false;
 const areas=ball.iceAreas??=new Set(),first=!areas.has(id);areas.add(id);
 const tiles=ball.iceTiles??=new Map(),cell=6,radius=21;
 // Keep tiles flat at the local waterline; clip rectangular bodies precisely.
 const bounds=fountain?[FOUNTAIN.x-10*FOUNTAIN_SCALE,FOUNTAIN.x+10*FOUNTAIN_SCALE,FOUNTAIN.z-8*FOUNTAIN_SCALE,FOUNTAIN.z+8*FOUNTAIN_SCALE]:river?[WORLD_CENTER_X-RIVER_HALF_WIDTH,WORLD_CENTER_X+RIVER_HALF_WIDTH,RIVER_START,BRANCH_END_B]:[-300,300,CREEK_START,CREEK_END];
 const ix=Math.floor(x/cell),iz=Math.floor(z/cell);
 const centerKey=id+':'+ix+':'+iz;
 if(tiles.has(centerKey)&&!first)return false;
 for(let j=iz-4;j<=iz+4;j++)for(let i=ix-4;i<=ix+4;i++){
  const a=Math.max(i*cell,bounds[0]),b=Math.min((i+1)*cell,bounds[1]),c=Math.max(j*cell,bounds[2]),d=Math.min((j+1)*cell,bounds[3]);
  if(b<=a||d<=c)continue;
  const tx=(a+b)/2,tz=(c+d)/2;
  if(Math.hypot(tx-x,tz-z)>radius)continue;
  if(river&&![[a,c],[a,d],[b,c],[b,d]].every(([u,v])=>riverAt(v,u)||(!roadAt(v)&&ruralBranchAt(u,v))))continue;
  if(creek&&![[a,c],[a,d],[b,c],[b,d]].every(([u,v])=>valleyCreekAt(u,v)))continue;
  const key=id+':'+i+':'+j;
  if(!tiles.has(key)){
   const cuts=creek?[c,...[CASCADE_LIP,CASCADE_FOOT].filter(v=>v>c&&v<d),d]:[c,d];
   for(let k=1;k<cuts.length;k++){
    const z0=cuts[k-1],z1=cuts[k],mid=(z0+z1)/2;
    // Cuts already split the linear ramp at its lip and foot. Use its exact grade.
    const slope=creek&&z0>=CASCADE_LIP&&z1<=CASCADE_FOOT?(LAKE_Y-valleyWaterY(CASCADE_LIP))/(CASCADE_FOOT-CASCADE_LIP):0;
    tiles.set(k===1?key:key+':'+k,{x:tx,z:mid,y:groundAt(tx,mid).y,w:b-a,d:z1-z0,slope,seed:i*73+j*129});
   }
  }
 }
 return first;
}
export function drawFrozenWater(r,ball,cam){
 if(!ball?.iceTiles?.size)return;
 r.setLayer?.('solid');r.setMaterial?.('plain');
 for(const p of ball.iceTiles.values()){
  if(Math.abs(p.z-cam[2])>550||Math.abs(p.x-cam[0])>450)continue;
  const color=choose(p.seed,['#c3e8ef','#c8edf2','#bde4ec','#d0eff3']);
  if(p.slope)r.add('field',p.x,p.y+.055,p.z,p.w+.005,1,p.d*Math.hypot(1,p.slope)+.005,color,0,-Math.atan(p.slope),0,'plain');
  else r.field(p.x,p.y+.035,p.z,p.w+.005,p.d+.005,color,0,'plain');
  if(!p.slope&&rand(p.seed,5)<.42){
   const a=p.x-p.w*.41,b=p.z-p.d*.39,c=p.x+p.w*.28,d=p.z+p.d*.30;
   line(r,a,b,c,d,p.y+.076,.065,'#76b8cb');
   line(r,c,d,p.x+p.w*.44,p.z-p.d*.16,p.y+.076,.045,'#efffff');
  }
 }
 r.setLayer?.('opaque');r.setMaterial?.('plain');
}
function buildingData(i,j){
 const n=i*89+j*791,h=10+rand(n+1)*39,w=18+rand(n+2)*15,d=17+rand(n+3)*23;
 const roofMaterial=rand(n+10)<.22?'rubber':'solid';
 const original={h,w,d,color:choose(n+4,walls),roof:roofMaterial==='rubber'?'#314f55':choose(n+8,roofs),roofMaterial};
 // Keep the stadium approach as a transition; retain the established road-safe lots.
 if(j<=1)return {...original,family:'residential',lotDepth:d};
 const families=['house','residential','office','tower','commercial','warehouse','terraced','courtyard'];
 const weights=j<8?['house','house','residential','commercial','warehouse','terraced','courtyard','office']:
  j<17?['residential','office','tower','tower','commercial','terraced','courtyard','house']:
  ['warehouse','commercial','house','residential','office','terraced','courtyard','warehouse'];
 const family=weights[Math.floor(rand(n,43)*weights.length)];
 const ranges={house:[7,13,14,22,14,23],residential:[17,35,24,38,19,32],office:[24,47,23,39,21,34],tower:[44,78,15,23,16,24],commercial:[9,17,31,41,19,34],warehouse:[7,12,36,42,22,38],terraced:[20,39,26,39,22,35],courtyard:[13,27,32,42,24,36]};
 const [h0,h1,w0,w1,d0,d1]=ranges[family];
 const width=w0+(w1-w0)*rand(n,44),depth=Math.min(d,d0+(d1-d0)*rand(n,45));
 const height=h0+(h1-h0)*rand(n,46);
 const palette={house:['#e8d4ad','#f0ded0','#d6bba7','#e2d7b7'],office:['#a5b8c1','#839ea9','#d0d7d6'],tower:['#bac7ce','#cfc5b6','#8ca9b5'],commercial:['#e5bb8d','#dca7a0','#c5c4ac'],warehouse:['#8fa9a8','#b4afa4','#9ba7bd']};
 return {...original,h:height,w:width,d:depth,lotDepth:d,family,color:choose(n+47,palette[family]||walls),
 roof:family==='warehouse'?'#68838b':original.roof};
}

// One deterministic urban plan shared by rendering, physics and World Studio.
export const BUILDING_PAVING_MARGIN=9; // 8 m beyond the 1 m roof overhang.
export const ROAD_LOT_GAP=6;
export function buildingParcel(b){
 return {x:b.x,z:b.z,w:b.w+2*BUILDING_PAVING_MARGIN,d:b.d+2*BUILDING_PAVING_MARGIN,material:'paving',color:'#b5b0a1',offset:-.038};
}
function civicSpace(i,j){
 if((j===8||j===9)&&(i===-2||i===-1))return 'park';
 if(j===14&&(i===1||i===2))return 'plaza';
 if(j===5&&i===3)return 'vacant';
 return null;
}
function urbanClear(z,halfDepth=0,gap=0){
 return z-halfDepth-gap>=150&&z+halfDepth+gap<=1603&&ROAD_CENTERS.every(center=>Math.abs(z-center)>=14+halfDepth+gap);
}
export function buildingAt(i,j){
 if(!Number.isInteger(i)||!Number.isInteger(j)||i< -4||i>4||j<0||j>24)return null;
 const x=i*60,z=270+j*60,n=i*11+j*191;
 const b={x,z,i,j,...buildingData(i,j)};
 if(civicSpace(i,j)||rand(n)<.08||!urbanClear(z,b.lotDepth/2+BUILDING_PAVING_MARGIN,ROAD_LOT_GAP))return null;
 // Offset only within each parcel's clearance, so neither roads nor neighbours
 // can acquire overlapping solid geometry. Fixed seed across all sessions.
 if(j>1){
  const ox=Math.max(0,Math.min(8,(60-b.w-18)/2));
  const oz=Math.max(0,Math.min(7,(b.lotDepth-b.d)/2));
  b.x+=(rand(n,51)*2-1)*ox;b.z+=(rand(n,52)*2-1)*oz;
 }
 return b;
}
// Main hollow shell plus optional low wing; bounding parcel is unchanged.
export function buildingCore(b){
 if(b.family!=='courtyard')return b;
 const w=b.w*.67;
 return {...b,x:b.x-(b.w-w)/2,w};
}
function volume(kind,material,x,z,w,d,bottom,top,color){
 return {kind,material,min:[x-w/2,bottom,z-d/2],max:[x+w/2,top,z+d/2],color};
}
export function buildingBoxes(b){
 const c=buildingCore(b),family=b.family;
 const roof=volume('roof',b.roofMaterial,c.x,c.z,c.w+2,c.d+2,c.h,c.h+1.4,b.roof);
 const parts=[volume('wall','concrete',c.x,c.z,c.w,c.d,0,c.h,b.color),roof];
 if(family==='courtyard'){
  const w=b.w-c.w,d=b.d*.55,x=b.x+b.w/2-w/2,z=b.z+b.d/2-d/2,h=b.h*.43;
  parts.push(volume('wall','concrete',x,z,w,d,0,h,b.color),volume('roof',b.roofMaterial,x,z,w,d,h,h+1.4,b.roof));
 }
 if(family==='terraced'||family==='tower'){
  const w=c.w*.60,d=c.d*.68;
  parts.push(volume('vent','solid',c.x,c.z,w,d,c.h+1.4,c.h+5.2,b.color));
  parts.push(volume('roof',b.roofMaterial,c.x,c.z,w+.5,d+.5,c.h+5.2,c.h+5.8,b.roof));
 }else if(family!=='house'&&family!=='warehouse'){
  parts.push(volume('vent','solid',c.x,c.z,c.w*.36,c.d*.25,c.h+1,c.h+3,'#a4d7d4'));
 }
 return parts;
}
// Residential shells: render and collision share the actual openings.
const facadeCache=new Map();
export function windowAppearance(id){
 let seed=0;for(const ch of id)seed=(Math.imul(seed,31)+ch.charCodeAt(0))|0;
 const roll=rand(seed,52),tone=rand(seed,19);
 const category=roll<.70?'cool':roll<.90?'neutral':'warm';
 const colors=category==='cool'?['#578da7','#629cb8','#719fb0','#48778e']:category==='neutral'?['#7c929a','#657b86','#889da3']:['#d6b27e','#e6c786','#c49b68'];
 return {category,color:colors[Math.floor(tone*colors.length)]};
}
export function buildingFacade(building){
 const b=buildingCore(building),key=b.i+':'+b.j;
 if(facadeCache.has(key))return facadeCache.get(key);
 const walls=[],windows=[],floors=[],levels=Math.max(1,Math.floor(b.h/(b.family==='warehouse'?12:b.family==='office'?6.2:b.family==='house'?5.5:7))),height=b.h/levels,thick=.64;
 for(const axis of ['z','x'])for(const side of [-1,1]){
  const half=(axis==='z'?b.w:b.d)/2,span=2*half;
  const center=axis==='z'?b.x:b.z,plane=axis==='z'?b.z+side*b.d/2:b.x+side*b.w/2;
  const n0=Math.min(plane,plane-side*thick),n1=Math.max(plane,plane-side*thick);
  const cols=b.family==='warehouse'?1:b.family==='office'?Math.max(2,Math.min(5,Math.floor(span/7))):b.family==='commercial'?Math.max(2,Math.floor(span/10)):span>29?4:2,cell=span/cols;
  const rect=(target,kind,material,u0,y0,u1,y1,extra={})=>{
   const a=center+u0,c=center+u1;
   const [v0,v1]=kind==='glass'?[plane-side*.18-.045,plane-side*.18+.045]:[n0,n1];
   const min=axis==='z'?[a,y0,v0]:[v0,y0,a],max=axis==='z'?[c,y1,v1]:[v1,y1,c];
   target.push({kind,material,min,max,...extra});
  };
  if(b.family==='courtyard'&&axis==='x'&&side===1){rect(walls,'wall','concrete',-half,0,half,b.h);continue}
  for(let row=0;row<levels;row++){
   const bottom=row*height,top=(row+1)*height,low=bottom+(b.family==='commercial'?.75:1.05),high=top-(b.family==='office'?.65:1.1);
   rect(walls,'wall','concrete',-half,bottom,half,low);
   rect(walls,'wall','concrete',-half,high,half,top);
   for(let col=0;col<cols;col++){
    const left=-half+col*cell,right=left+cell,margin=Math.min(1.35,cell*.17);
    rect(walls,'wall','concrete',left,low,left+margin,high);
    rect(walls,'wall','concrete',right-margin,low,right,high);
    const id=key+':'+axis+':'+side+':'+row+':'+col;
    rect(windows,'glass','glass',left+margin,low,right-margin,high,{id,axis,side,...windowAppearance(id)});
   }
  }
 }
 for(let row=1;row<levels;row++)floors.push({kind:'interior-floor',material:'solid',min:[b.x-b.w/2+thick,row*height-.18,b.z-b.d/2+thick],max:[b.x+b.w/2-thick,row*height+.18,b.z+b.d/2-thick]});
 const result={walls,windows,floors,roof:buildingBoxes(building).slice(1)};
 facadeCache.set(key,result);return result;
}
export function buildingCollisionParts(b,brokenWindows){
 const f=buildingFacade(b);
 return [...f.walls,...f.floors,...f.roof,...f.windows.filter(w=>!brokenWindows?.has(w.id))];
}
// Los contenedores de las gradas son sólidos, con la misma posición y
// giro que la malla visible. Una fuente de datos para render, física y sombras.
const STADIUM_CONTAINERS=Object.freeze(Array.from({length:20},(_,n)=>{
 const i=n*2,a=-1.52+i*3.04/38;
 return Object.freeze({id:i,x:137*Math.sin(a),z:137*Math.cos(a),yaw:a});
}));
export function stadiumContainers(){return STADIUM_CONTAINERS;}
// Misma geometría para la valla visible, su barrido y su material.
const STADIUM_FENCE=Object.freeze(Array.from({length:39},(_,i)=>{
 const a=-1.52+i*3.04/38,x=121*Math.sin(a),z=121*Math.cos(a);
 const post=Object.freeze({id:i,kind:'stadium-fence-post',material:'metal',x,z,y:3.9,w:1.3,h:8,d:1.3,yaw:0,color:'#2a6572'});
 if(i===38)return [post];
 const b=-1.52+(i+1)*3.04/38,nx=121*Math.sin(b),nz=121*Math.cos(b),dx=nx-x,dz=nz-z;
 return [post,Object.freeze({id:i,kind:'stadium-fence-rail',material:'metal',x:(x+nx)/2,z:(z+nz)/2,y:2,w:1.9,h:.06,d:Math.hypot(dx,dz),yaw:Math.atan2(dx,dz),color:i%5===0?'#ff9b52':'#285d67'})];
}).flat());
export function stadiumFenceParts(){return STADIUM_FENCE;}
export function traceStadiumFenceCollision(from,to,radius=1.45){
 if(!from||!to||Math.min(from.y,to.y)>7.9+radius)return null;
 const xMin=Math.min(from.x,to.x)-radius,xMax=Math.max(from.x,to.x)+radius;
 const zMin=Math.min(from.z,to.z)-radius,zMax=Math.max(from.z,to.z)+radius;
 if(zMin>123||zMax<0||xMin>123||xMax< -123)return null;
 let nearest=null;
 for(const part of STADIUM_FENCE){
  const extent=Math.hypot(part.w,part.d)/2;
  if(part.x+extent<xMin||part.x-extent>xMax||part.z+extent<zMin||part.z-extent>zMax)continue;
  const hit=sweptSphereBox(containerLocal(from,part),containerLocal(to,part),radius,containerPartBox(part));
  if(!hit)continue;
  const normal=containerNormal(hit.normal,part);
  const dot=(to.x-from.x)*normal.x+(to.y-from.y)*normal.y+(to.z-from.z)*normal.z;
  if(dot>=0)continue;
  if(!nearest||hit.t<nearest.t)nearest={...hit,point:containerWorld(hit.point,part),normal};
 }
 return nearest;
}
// One solid scoreboard model: visible parts, collision, support and occlusion.
const STADIUM_SCOREBOARD=Object.freeze([
 Object.freeze({kind:'stadium-scoreboard-post',material:'metal',x:-87,y:17,z:108,w:2.6,h:35,d:2.6,color:'#e7e6d8'}),
 Object.freeze({kind:'stadium-scoreboard-body',material:'metal',x:-87,y:30,z:108,w:33,h:18,d:2.8,color:'#e9e3d3'}),
 Object.freeze({kind:'stadium-scoreboard-screen',material:'metal',x:-87,y:30,z:106.48,w:30.5,h:15.5,d:.20,color:'#173a36'}),
 Object.freeze({kind:'stadium-scoreboard-screen-back',material:'metal',x:-87,y:30,z:109.52,w:30.5,h:15.5,d:.20,color:'#173a36'})
]);
export function stadiumScoreboardParts(){return STADIUM_SCOREBOARD;}
function scoreboardBox(p){return {kind:p.kind,material:p.material,min:[p.x-p.w/2,p.y-p.h/2,p.z-p.d/2],max:[p.x+p.w/2,p.y+p.h/2,p.z+p.d/2]};}
const SCOREBOARD_BOXES=Object.freeze(STADIUM_SCOREBOARD.map(scoreboardBox));
export function traceStadiumScoreboardCollision(from,to,radius=1.45){
 if(!from||!to||Math.min(from.x,to.x)-radius>-70.5||Math.max(from.x,to.x)+radius< -103.5||
    Math.min(from.z,to.z)-radius>109.62||Math.max(from.z,to.z)+radius<106.38||
    Math.min(from.y,to.y)-radius>39||Math.max(from.y,to.y)+radius<-.5)return null;
 let first=null;
 for(const box of SCOREBOARD_BOXES){
  const broad=sweptSphereBox(from,to,radius,box);
  const hit=roundedWallContact(from,to,radius,box,broad);
  if(!hit)continue;
  const n=hit.normal,dot=(to.x-from.x)*n.x+(to.y-from.y)*n.y+(to.z-from.z)*n.z;
  if(dot>=0)continue;
  if(!first||hit.t<first.t)first=hit;
 }
 return first;
}
export function stadiumScoreboardObscuresPoint(camera,point){
 return SCOREBOARD_BOXES.some(box=>segmentBlockedByBox(camera,point,box));
}
const SCOREBOARD_TIPS=Object.freeze(['POTENCIA Y SWING','BUSCA EL VERDE','APUNTA AL CENTRO','MEJORA EL SWING','AHORRA MONEDAS']);
export function stadiumScoreboardMessage(save){
 const best=Number(save?.best),shots=Number(save?.shots);
 const distance=Number.isFinite(best)?Math.max(0,Math.floor(best)):0;
 const index=Number.isFinite(shots)?Math.max(0,Math.floor(shots))%SCOREBOARD_TIPS.length:0;
 return {heading:'RECORD PERSONAL',record:distance+' M',tip:SCOREBOARD_TIPS[index]};
}
// Low-cost dot-matrix lettering. Merge adjacent lit pixels into one box;
// cache the layout per message, so no canvas uploads or font work per frame.
const SCORE_GLYPHS={
 A:'010101111101101',B:'110101110101110',C:'111100100100111',D:'110101101101110',
 E:'111100110100111',F:'111100110100100',G:'111100101101111',H:'101101111101101',
 I:'111010010010111',J:'001001001101111',K:'101101110101101',L:'100100100100111',
 M:'101111111101101',N:'101111111111101',O:'111101101101111',P:'111101111100100',
 Q:'111101101111001',R:'110101110101101',S:'111100111001111',T:'111010010010010',
 U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',
 Y:'101101010010010',Z:'111001010100111',
 '0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111',
 '4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010',
 '8':'111101111101111','9':'111101111001111'
};
let scoreLayoutKey='',scoreLayout=[];
function scoreboardText(save,front){
 const message=stadiumScoreboardMessage(save),key=message.heading+'|'+message.record+'|'+message.tip;
 if(key===scoreLayoutKey)return scoreLayout[front?0:1];
 scoreLayoutKey=key;scoreLayout=[[],[]];
 for(const [text,cy,preferred,color] of [[message.heading,35.4,.43,'#ffcb64'],[message.record,30.5,.98,'#d7fba0'],[message.tip,24.8,.40,'#d7e9c9']]){
  const unit=Math.min(preferred,28/Math.max(1,text.length*4-1)),left=-87-(text.length*4-1)*unit/2;
  for(let i=0;i<text.length;i++){
   const glyph=SCORE_GLYPHS[text[i]];if(!glyph)continue;
   for(let row=0;row<5;row++)for(let col=0;col<3;){
    if(glyph[row*3+col]!=='1'){col++;continue;}
    const start=col;while(col<3&&glyph[row*3+col]==='1')col++;
    const x=left+(i*4+(start+col)/2)*unit,y=cy+(2-row)*unit,w=(col-start)*unit*.94,h=unit*.85;
    // Looking toward +Z, screen-right is world -X: reflect each glyph stroke.
    scoreLayout[0].push([-174-x,y,106.34,w,h,.06,color]);
    scoreLayout[1].push([x,y,109.66,w,h,.06,color]);
   }
  }
 }
 return scoreLayout[front?0:1];
}

const STADIUM_CONTAINER_PARTS=Object.freeze([
 Object.freeze({kind:'stadium-container-body',material:'metal',y:4.2,w:13,h:7,d:10,color:'#315b71'}),
 Object.freeze({kind:'stadium-container-trim',material:'metal',y:7.9,w:14,h:1.2,d:11,color:'#e6a95c'}),
 Object.freeze({kind:'stadium-container-top',material:'metal',y:10,w:13,h:1.3,d:12,color:'#264259'})
]);
export function stadiumContainerParts(){return STADIUM_CONTAINER_PARTS;}
function containerLocal(p,c){
 const co=Math.cos(c.yaw),si=Math.sin(c.yaw);
 const dx=p.x-c.x,dz=p.z-c.z;
 return {x:co*dx-si*dz,y:p.y,z:si*dx+co*dz};
}
function containerWorld(p,c){
 const co=Math.cos(c.yaw),si=Math.sin(c.yaw);
 return {x:c.x+co*p.x+si*p.z,y:p.y,z:c.z-si*p.x+co*p.z};
}
function containerNormal(n,c){
 const co=Math.cos(c.yaw),si=Math.sin(c.yaw);
 return {x:co*n.x+si*n.z,y:n.y,z:-si*n.x+co*n.z};
}
function containerPartBox(part){
 return {kind:part.kind,material:part.material,
  min:[-part.w/2,part.y-part.h/2,-part.d/2],
  max:[part.w/2,part.y+part.h/2,part.d/2]};
}
// Visual line of sight uses the actual rotated opaque parts, not an
// inflated physics radius or the collision normal of an incoming ball.
export function stadiumContainersObscurePoint(camera,point){
 if(!camera||!point)return false;
 const from=Array.isArray(camera)?{x:camera[0],y:camera[1],z:camera[2]}:camera;
 if(![from.x,from.y,from.z,point.x,point.y,point.z].every(Number.isFinite))return false;
 if(Math.min(from.y,point.y)>10.65||Math.max(from.y,point.y)<.7)return false;
 const xMin=Math.min(from.x,point.x),xMax=Math.max(from.x,point.x);
 const zMin=Math.min(from.z,point.z),zMax=Math.max(from.z,point.z);
 for(const c of STADIUM_CONTAINERS){
  if(c.x+11<xMin||c.x-11>xMax||c.z+11<zMin||c.z-11>zMax)continue;
  const a=containerLocal(from,c),b=containerLocal(point,c);
  if(stadiumContainerParts().some(part=>segmentBlockedByBox(a,b,containerPartBox(part))))return true;
 }
 return false;
}
export function traceStadiumContainerCollision(from,to,radius=1.45){
 if(!from||!to)return null;
 const xMin=Math.min(from.x,to.x)-radius,xMax=Math.max(from.x,to.x)+radius;
 const zMin=Math.min(from.z,to.z)-radius,zMax=Math.max(from.z,to.z)+radius;
 let nearest=null;
 for(const container of STADIUM_CONTAINERS){
  // 11 unidades cubren los cuatro vértices y el radio del balón.
  if(container.x+11<xMin||container.x-11>xMax||
     container.z+11<zMin||container.z-11>zMax)continue;
  const start=containerLocal(from,container),end=containerLocal(to,container);
  for(const part of stadiumContainerParts()){
   const hit=sweptSphereBox(start,end,radius,containerPartBox(part));
   if(!hit)continue;
   const normal=containerNormal(hit.normal,container);
   const dot=(to.x-from.x)*normal.x+(to.y-from.y)*normal.y+
     (to.z-from.z)*normal.z;
   if(hit.t>0&&dot>=0)continue;
   if(!nearest||hit.t<nearest.t-1e-8||
      (Math.abs(hit.t-nearest.t)<1e-8&&normal.y>nearest.normal.y)){
    nearest={...hit,point:containerWorld(hit.point,container),
     normal,containerId:container.id};
   }
  }
 }
 return nearest;
}

function sweptSphereBox(start,end,radius,box){
 const d=[end.x-start.x,end.y-start.y,end.z-start.z],p=[start.x,start.y,start.z];
 let enter=-Infinity,exit=Infinity,axis=-1,sign=0;
 for(let a=0;a<3;a++){
  const low=box.min[a]-radius,high=box.max[a]+radius;
  if(Math.abs(d[a])<1e-9){if(p[a]<low||p[a]>high)return null;continue;}
  const t1=(low-p[a])/d[a],t2=(high-p[a])/d[a],near=Math.min(t1,t2),far=Math.max(t1,t2);
  if(near>enter){enter=near;axis=a;sign=d[a]>0?-1:1}
  exit=Math.min(exit,far);
  if(exit<enter)return null;
 }
 if(exit<0||enter>1)return null;
 let t=Math.max(0,enter),point={x:p[0]+d[0]*t,y:p[1]+d[1]*t,z:p[2]+d[2]*t};
 let normal=[0,0,0];
 if(enter>=0){normal[axis]=sign;}
 else{
  // Recuperación segura si ya se encuentra solapando el sólido.
  const faces=[];for(let a=0;a<3;a++){
   faces.push({axis:a,sign:-1,dist:p[a]-(box.min[a]-radius),boundary:box.min[a]-radius});
   faces.push({axis:a,sign:1,dist:box.max[a]+radius-p[a],boundary:box.max[a]+radius});
  }
  faces.sort((a,b)=>a.dist-b.dist);
  const f=faces[0];normal[f.axis]=f.sign;
  const coords=[point.x,point.y,point.z];coords[f.axis]=f.boundary;
  point={x:coords[0],y:coords[1],z:coords[2]};
 }
 return {t,point,normal:{x:normal[0],y:normal[1],z:normal[2]},kind:box.kind,material:box.material};
}
// Exact rounded sphere-versus-wall contact. The old expanded AABB is
// a broad phase only: its square corners created invisible ledges near windows.
function roundedWallContact(start,end,radius,box,broad){
 if(!broad)return null;
 const p=[start.x,start.y,start.z],d=[end.x-start.x,end.y-start.y,end.z-start.z];
 const sample=t=>{
  const c=p.map((v,i)=>v+d[i]*t),offset=c.map((v,i)=>v-Math.max(box.min[i],Math.min(box.max[i],v)));
  return {c,offset,dist:offset.reduce((s,v)=>s+v*v,0),derivative:offset.reduce((s,v,i)=>s+v*d[i],0)};
 };
 const rr=radius*radius,first=sample(0);
 let t=0,contact=first;
 if(first.dist>rr+1e-8){
  let lo=0,hi=1;
  for(let i=0;i<24;i++){const m=(lo+hi)/2;if(sample(m).derivative<0)lo=m;else hi=m;}
  const atMin=(lo+hi)/2;
  if(sample(atMin).dist>rr+1e-8)return null;
  lo=0;hi=atMin;
  for(let i=0;i<25;i++){const m=(lo+hi)/2;if(sample(m).dist>rr)lo=m;else hi=m;}
  t=hi;contact=sample(t);
 }
 const len=Math.sqrt(contact.dist);
 if(len<1e-8)return broad; // centre actually inside masonry: use depenetration
 const n=contact.offset.map(v=>v/len);
 const c=contact.c.map((v,i)=>v+n[i]*Math.max(0,radius-len));
 return {...broad,t,point:{x:c[0],y:c[1],z:c[2]},normal:{x:n[0],y:n[1],z:n[2]}};
}
export function traceBuildingCollision(from,to,radius=1.45,brokenWindows=null){
 if(!from||!to)return null;
 const xMin=Math.min(from.x,to.x)-radius-2,xMax=Math.max(from.x,to.x)+radius+2;
 const zMin=Math.min(from.z,to.z)-radius-2,zMax=Math.max(from.z,to.z)+radius+2;
 // Iteramos las celdas cruzadas, no solo el edificio más cercano al punto final.
 const iMin=Math.max(-5,Math.floor(xMin/60)-1),iMax=Math.min(5,Math.ceil(xMax/60)+1);
 const jMin=Math.max(0,Math.floor((zMin-270)/60)-1),jMax=Math.min(24,Math.ceil((zMax-270)/60)+1);
 let nearest=null;
 for(let j=jMin;j<=jMax;j++)for(let i=iMin;i<=iMax;i++){
  const b=buildingAt(i,j);if(!b)continue;
  if(b.x+b.w/2+radius+2<xMin||b.x-b.w/2-radius-2>xMax||b.z+b.d/2+radius+2<zMin||b.z-b.d/2-radius-2>zMax)continue;
  for(const box of buildingCollisionParts(b,brokenWindows)){
   const broad=sweptSphereBox(from,to,radius,box);
   const hit=box.kind==='wall'?roundedWallContact(from,to,radius,box,broad):broad;
   if(!hit)continue;
   const dot=(to.x-from.x)*hit.normal.x+(to.y-from.y)*hit.normal.y+(to.z-from.z)*hit.normal.z;
   if(dot>=-1e-9)continue;
   const tie=nearest&&Math.abs(hit.t-nearest.t)<1e-8;
   if(!nearest||hit.t<nearest.t-1e-8||(tie&&((nearest.kind==='glass'&&hit.kind!=='glass')||(hit.kind!=='glass'&&hit.normal.y>nearest.normal.y)))){
    nearest={...hit,building:b,windowId:box.id};
   }
  }
 }
 return nearest;
}
// Altura de la superficie visible situada debajo de la pelota. Misma geometría
// de cubiertas y casetas que se utiliza para las colisiones, nunca sombras flotantes.
export function surfaceBelowBall(ball){
 const x=Number(ball?.x),z=Number(ball?.z),y=Number(ball?.y);
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(y))return {y:0,type:'grass'};
 let floor=groundAt(x,z);
 const imin=Math.max(-5,Math.floor(x/60)-1),imax=Math.min(5,Math.ceil(x/60)+1);
 const jmin=Math.max(0,Math.floor((z-270)/60)-1),jmax=Math.min(24,Math.ceil((z-270)/60)+1);
 for(let j=jmin;j<=jmax;j++)for(let i=imin;i<=imax;i++){
  const building=buildingAt(i,j);if(!building)continue;
  // Hollow facades have real intermediate slabs; their outer bounding box is not a floor.
  const f=buildingFacade(building);
  // Window frames and shards are decoration; only structural masonry may
  // support the sphere. A sill is valid only directly below its centre.
  for(const box of [...f.roof,...f.floors,...f.walls]){
   if(x<box.min[0]||x>box.max[0]||z<box.min[2]||z>box.max[2])continue;
   const top=box.max[1];
   if(top<=(box.kind==='wall'?y-1.45+.12:y+1.5)&&top>floor.y)floor={y:top,type:box.kind==='interior-floor'?'interior-floor':box.kind==='roof'?'roof':box.kind==='vent'?'concrete':'building'};
  }
 }
 for(const p of FOUNTAIN_PARTS){
  const top=p.y+p.h/2;
  if(Math.abs(x-p.x)<=p.w/2&&Math.abs(z-p.z)<=p.d/2&&top<=y+1.5&&top>floor.y)floor={y:top,type:'concrete'};
 }
 for(const box of CHAMPION_COLLIDERS){
  if(x>=box.min[0]&&x<=box.max[0]&&z>=box.min[2]&&z<=box.max[2]&&box.max[1]<=y+1.5&&box.max[1]>floor.y)floor={y:box.max[1],type:box.material};
 }
 if(z>=1440)for(const p of farPropsNear({x,y:0,z},{x,y:0,z})){const q=farLocal(p,{x,y,z}),top=p.y+p.h/2;if(Math.abs(q.x)<=p.w/2&&Math.abs(q.z)<=p.d/2&&top<=y+1.5&&top>floor.y)floor={y:top,type:p.material};}
 for(const p of STADIUM_SCOREBOARD){
  const top=p.y+p.h/2;
  if(Math.abs(x-p.x)<=p.w/2&&Math.abs(z-p.z)<=p.d/2&&top<=y+1.5&&top>floor.y)floor={y:top,type:'stadium-scoreboard'};
 }
 // Las cubiertas de estos contenedores reciben las sombras a su altura.
 if(z>-15&&z<155)for(const container of STADIUM_CONTAINERS){
  if(Math.abs(x-container.x)>11||Math.abs(z-container.z)>11)continue;
  const p=containerLocal({x,y,z},container);
  for(const part of stadiumContainerParts()){
   if(Math.abs(p.x)>part.w/2||Math.abs(p.z)>part.d/2)continue;
   const top=part.y+part.h/2;
   if(top<=y+1.5&&top>floor.y)floor={y:top,type:'stadium-container'};
  }
 }
 return floor;
}
// API de compatibilidad: solo devuelve un edificio realmente existente.
export function collideBuilding(pos){
 if(!pos)return null;
 for(let j=Math.max(0,Math.floor((pos.z-270)/60)-1);j<=Math.min(24,Math.ceil((pos.z-270)/60)+1);j++)
  for(let i=Math.max(-5,Math.floor(pos.x/60)-1);i<=Math.min(5,Math.ceil(pos.x/60)+1);i++){
   const b=buildingAt(i,j);if(!b)continue;
   for(const box of buildingBoxes(b))
    if(pos.x>=box.min[0]&&pos.x<=box.max[0]&&pos.y>=box.min[1]&&pos.y<=box.max[1]&&pos.z>=box.min[2]&&pos.z<=box.max[2])
     return {x:b.x,z:b.z,h:b.h,kind:box.kind};
  }
 return null;
}
// Segmento cámara → pelota; válido incluso si la cámara nace dentro del obstáculo.
export function segmentBlockedByBox(cam,ball,box){
 if(!cam||!ball||!box)return false;
 const p=Array.isArray(cam)?cam:[cam.x,cam.y,cam.z],q=[ball.x,ball.y,ball.z];
 let tMin=0,tMax=1;
 for(let a=0;a<3;a++){
  const dir=q[a]-p[a];
  if(!Number.isFinite(dir)||!Number.isFinite(p[a]))return false;
  if(Math.abs(dir)<1e-9){if(p[a]<box.min[a]||p[a]>box.max[a])return false;continue}
  const t0=(box.min[a]-p[a])/dir,t1=(box.max[a]-p[a])/dir;
  tMin=Math.max(tMin,Math.min(t0,t1));
  tMax=Math.min(tMax,Math.max(t0,t1));
  if(tMin>tMax)return false;
 }
 return tMin<=1&&tMax>=0;
}
export function buildingObscuresBall(cam,ball,building){
 return !!(ball&&building&&buildingBoxes(building).some(box=>segmentBlockedByBox(cam,ball,box)));
}
function treeObscuresBall(cam,ball,x,z,h){
 const radius=Math.max(4,h*.35);
 const base=worldHeight(x,z);
 return segmentBlockedByBox(cam,ball,{min:[x-radius,base,z-radius],max:[x+radius,base+h*1.48,z+radius]});
}
export const GLASS_INTERIOR_DISTANCE=190;
// Render-only jagged remnants; the original collision box stays removed.
export function drawBrokenWindow(r,w,ghost=false){
 const along=w.axis==='z'?0:2,normal=w.axis==='z'?2:0;
 const lo=w.min[along],hi=w.max[along],bottom=w.min[1],top=w.max[1];
 const width=hi-lo,height=top-bottom,plane=(w.min[normal]+w.max[normal])/2;
 const ry=w.axis==='z'?0:-Math.PI/2;
 const pos=(u,y)=>w.axis==='z'?[u,y,plane]:[plane,y,u];
 const frame=Math.min(.12,width*.045,height*.055),fc=w.category==='warm'?'#665644':'#384b53';
 r.setLayer?.(ghost?'ghost':'opaque');r.setMaterial?.('plain');
 for(const y of [bottom+frame/2,top-frame/2])r.box(...pos((lo+hi)/2,y),width,frame,.12,fc,ry);
 for(const u of [lo+frame/2,hi-frame/2])r.box(...pos(u,(bottom+top)/2),frame,height,.12,fc,ry);
 let seed=0;for(const ch of w.id)seed=(Math.imul(seed,31)+ch.charCodeAt(0))|0;
 r.setLayer?.(ghost?'ghost':'glass');
 const colors=['#9acddd','#c6eaf2',w.color];
 const tooth=(u,y,base,depth,angle,i)=>r.add?.('windowShard',...pos(u,y),base,depth,.025,colors[i%3],ry,0,angle,'plain');
 for(let edge=0;edge<4;edge++){
  const horizontal=edge<2,span=horizontal?width:height,count=edge===0?3:2;
  for(let i=0;i<count;i++){
   const t=(i+.32+.36*rand(seed+edge*71,i+13))/count;
   const base=span*(.12+.075*rand(seed+edge*91,i+31));
   const depth=Math.min(width,height)*(.13+.13*rand(seed+edge*19,i+43));
   if(edge===0)tooth(lo+span*t,bottom+frame+depth/2,base,depth,0,i+edge);
   if(edge===1)tooth(lo+span*t,top-frame-depth/2,base,depth,Math.PI,i+edge);
   if(edge===2)tooth(lo+frame+depth/2,bottom+span*t,base,depth,-Math.PI/2,i+edge);
   if(edge===3)tooth(hi-frame-depth/2,bottom+span*t,base,depth,Math.PI/2,i+edge);
  }
 }
 r.setMaterial?.('glass');r.setLayer?.(ghost?'ghost':'glass');
}
// Keep façade material independent of collision surfaces and stable across LOD.
export function urbanFacadeMaterial(b){
 const chance={house:.38,residential:.52,office:.12,tower:.16,commercial:.24,warehouse:.68,terraced:.60,courtyard:.38}[b.family]??.40;
 return rand(b.i*17,b.j*13)<chance?'brick':'plaster';
}
// The neighborhood keeps its exact physical layout and glazing apertures.
export function neighborhoodStyle(b){
 if(!b||b.z<150||b.z>=500)return null;
 const n=b.i*89+b.j*791;
 const walls=['#f5e6ca','#e9d8b8','#f4e8d8','#e7c7aa','#f1dcb7','#d6e5df'];
 const roofs=['#c53c32','#3179b9','#d8902b','#a84b37','#267d91'];
 const trim=['#fff2dc','#fff5e4','#f4ecda'];
 return {wall:choose(n+48,walls),roof:b.roofMaterial==='rubber'?'#41515a':choose(n+81,roofs),trim:choose(n+62,trim)};
}
export function neighborhoodGroundColor(color,material,z){
 if(z<150||z>=500)return color;
 const blend=Math.min(1,(500-z)/45);
 const target=material==='grass'? '#82b447':material==='paving'?'#c5c1b1':material==='dirt'?'#c4a06b':color;
 return mixColors(color,target,blend*.80);
}
// Window accents are paint-thin and wholly outside the physical opening.
// They do not cover the glass or create false obstacles.
export function drawNeighborhoodFrame(r,w,style){
 const along=w.axis==='z'?0:2,normal=w.axis==='z'?2:0;
 const lo=w.min[along],hi=w.max[along],bottom=w.min[1],top=w.max[1];
 const plane=(w.min[normal]+w.max[normal])/2+w.side*.245;
 const ry=w.axis==='z'?0:-Math.PI/2;
 const pos=(u,y)=>w.axis==='z'?[u,y,plane]:[plane,y,u];
 const width=hi-lo,height=top-bottom,t=.24;
 r.setMaterial?.('plain');
 for(const y of [bottom-t/2,top+t/2])r.box(...pos((lo+hi)/2,y),width+2*t,t,.11,style.trim,ry);
 for(const u of [lo-t/2,hi+t/2])r.box(...pos(u,(bottom+top)/2),t,height,.11,style.trim,ry);
}
function drawNeighborhoodRoof(r,p,style,detail){
 // Paint and panel highlights sit on existing roof slab; no new roof volume.
 if(p.kind!=='roof'||!detail)return;
 const [a,c,d]=p.min,[e,g,h]=p.max,w=e-a,depth=h-d;
 if(w<4||depth<4)return;
 r.setMaterial?.('plain');
 const dark=mixColors(style.roof,'#263d46',.25),light=mixColors(style.roof,'#ffffff',.24);
 r.field((a+e)/2,g+.018,(d+h)/2,w*.90,depth*.90,dark,0,'plain');
 r.field((a+e)/2,g+.035,(d+h)/2,w*.84,depth*.84,style.roof,0,'plain');
 for(let k=1;k<=3;k++)r.field(a+w*k/4,g+.05,(d+h)/2,.16,depth*.82,light,0,'plain');
}
// Downtown and dock buildings share the miniature style, with separate
// palettes for offices, towers, low-rise blocks and industrial warehouses.
export function miniatureUrbanStyle(b){
 if(!b||b.z<500||b.z>=2000)return null;
 const n=b.i*89+b.j*791,port=b.z>=1500;
 const office=b.family==='office'||b.family==='tower';
 const industrial=b.family==='warehouse'||port;
 const walls=industrial?['#c8d1cc','#e2d5b9','#d5a77c','#a8c3c6']:
  office?['#b9d1da','#d4e4e6','#9ebdcf','#e3dfd1']:
  ['#f2dfbd','#e4cbb4','#e9e5d7','#bdd0cd','#e5b3a0'];
 const roofs=industrial?['#267f96','#cb4d37','#d5a240','#416d88']:
  office?['#46778e','#42616e','#809ca8','#d0b38c']:
  ['#b74636','#d09c3c','#427daf','#b56b4a'];
 return {wall:choose(n+48,walls),roof:b.roofMaterial==='rubber'?'#41515a':choose(n+81,roofs),
  trim:office?'#f0f3e8':'#fff0d6',glass:office?'#3f7699':'#5f91a7',port};
}
export function miniatureUrbanGround(color,material,z){
 if(z<500||z>=2000)return color;
 const blend=Math.min(1,(z-500)/45,(2000-z)/60),port=z>=1500;
 const target=material==='grass'?(port?'#8eb05a':'#82b44f'):material==='paving'?(port?'#b9b8a9':'#c6c2b5'):material==='dirt'?'#c5a374':color;
 return mixColors(color,target,blend*.78);
}
function drawMiniatureUrbanBands(r,core,facade,style){
 // A small number of continuous painted cornices, placed only in the
 // solid band below window openings. No extra physics or obscured glass.
 r.setMaterial?.('plain');
 const dark=mixColors(style.wall,'#3c5664',.36);
 for(const axis of ['x','z'])for(const side of [-1,1]){
  const face=facade.windows.filter(w=>w.axis===axis&&w.side===side);
  if(!face.length)continue;
  const levels=[...new Set(face.map(w=>w.min[1]))].sort((a,b)=>a-b);
  const step=Math.max(1,Math.ceil(levels.length/5));
  const plane=axis==='x'?core.x+side*(core.w/2+.026):core.z+side*(core.d/2+.026);
  for(let i=0;i<levels.length;i+=step){
   const y=levels[i]-.24,span=axis==='x'?core.d:core.w;
   if(axis==='x')r.box(plane,y,core.z,.052,.25,span-.10,i===0?dark:style.trim);
   else r.box(core.x,y,plane,span-.10,.25,.052,i===0?dark:style.trim);
  }
  const y=core.h-.25,span=axis==='x'?core.d:core.w;
  if(axis==='x')r.box(plane,y,core.z,.052,.29,span-.1,style.trim);
  else r.box(core.x,y,plane,span-.1,.29,.052,style.trim);
 }
}
function city(r,x,z,idx,row,lod,ghost=false,brokenWindows=null,focusBall=null,cam=null){
 const b=buildingAt(idx,row);if(!b)return;
 if(ghost)r.setLayer?.('ghost');
 const core=buildingCore(b);x=core.x;z=core.z;
 const style=neighborhoodStyle(b),urban=miniatureUrbanStyle(b),paint=style?.wall||urban?.wall||b.color;const y=b.h*.5;const col=paint;
 r.setMaterial?.(style?'plain':urbanFacadeMaterial(b));
 const f=buildingFacade(b),nearBall=focusBall&&Math.hypot(focusBall.x-x,focusBall.z-z)<75;
 const damaged=f.windows.some(w=>brokenWindows?.has(w.id));
 const nearCamera=cam&&Math.hypot(cam[0]-x,Math.max(0,cam[1]-b.h),cam[2]-z)<=GLASS_INTERIOR_DISTANCE;
 const detailed=!!(nearBall||damaged||nearCamera); // Real openings wherever glass is transparent.
 const drawPart=(p,color)=>{const [a,c,d]=p.min,[e,g,h]=p.max;r.box((a+e)/2,(c+g)/2,(d+h)/2,e-a,g-c,h-d,color)};
 if(detailed){for(const p of f.walls)drawPart(p,col);r.setMaterial?.('concrete');for(const p of f.floors)drawPart(p,'#8d8c81')}
 else r.box(x,y,z,core.w,b.h,core.d,col);
 for(const p of f.roof){
  r.setMaterial?.(p.kind==='roof'?(p.material==='rubber'?'rubber':style?'plain':'roof'):p.kind==='wall'?(style?'plain':'plaster'):'plain');
  const art=style||urban;
  drawPart(p,art?(p.kind==='roof'?art.roof:p.kind==='wall'?art.wall:p.color||b.roof):p.color||b.roof);
  if(art&&p.material!=='rubber')drawNeighborhoodRoof(r,p,art,lod===1);
 }
 if(style&&lod===1){
  // Decorative base and pale window surrounds stay outside openings.
  r.setMaterial?.('plain');
  const base=mixColors(style.wall,'#63746a',.26);
  for(const side of [-1,1]){
   r.box(x,.37,z+side*(core.d/2+.025),core.w,.60,.05,base);
   r.box(x+side*(core.w/2+.025),.37,z,.05,.60,core.d,base);
  }
  for(const w of f.windows)drawNeighborhoodFrame(r,w,style);
 }
 if(urban&&lod===1)drawMiniatureUrbanBands(r,core,f,urban);
 r.setMaterial?.('glass');
 if(detailed&&!ghost)r.setLayer?.('glass');
 for(const w of f.windows){
  if(brokenWindows?.has(w.id)){drawBrokenWindow(r,w,ghost);continue;}
  if(!detailed&&lod>=2&&Number(w.id.split(':').at(-1))%2!==0)continue;
  const [a,c,d]=w.min,[e,g,h]=w.max;
  const shift=detailed?0:w.side*.31;
  const xx=(a+e)/2+(w.axis==='x'?shift:0),zz=(d+h)/2+(w.axis==='z'?shift:0);
  r.box(xx,(c+g)/2,zz,e-a,g-c,h-d,urban&&w.category!=='warm'?mixColors(w.color,urban.glass,.55):w.color);
 }
 r.setMaterial?.('plain');
 r.setLayer?.('opaque');
}
function road(r,x,z,w,d){
 r.setMaterial?.('asphalt');r.box(x,.035,z,w,.09,d,z>=150&&z<2000?'#46515b':'#364f5c');
 r.setMaterial?.('plain');r.box(x,.19,z-d*.47,w,.035,.16,'#dfe4dc');r.box(x,.19,z+d*.47,w,.035,.16,'#dfe4dc');
 // Painted curb strip stays on the asphalt footprint, not a new collider.
 // The rural road mesh owns the transition from 1850 m onward.
 if(z>=150&&z+d/2<=RURAL_START)for(const side of [-1,1])r.field(x,.087,z+side*d*.485,w,d*.025,'#e8e1cf',0,'plain');
}
// El suelo se extiende más allá del horizonte visible. Los edificios y vehículos
// siguen usando un radio corto para mantener los FPS de la PWA en iPhone.
export function terrainCoverage(viewZ,viewY=0){
 const h=Math.max(0,Number(viewY)||0);
 return {
  detail:viewZ<3000?370:700,
  behind:Math.max(750,Math.min(2000,650+h*2.5)),
  ahead:Math.max(1900,Math.min(4400,1550+h*5.5))
 };
}
// Material de cada solar: parches grandes, sin líneas finas ni brillo repetitivo.
// Coordenadas ancladas al mundo: al mover la cámara no se desliza la textura.
export function terrainPatchMaterial(chunk,index){
 const n=Math.floor(rand(chunk*37+index*91,chunk*11+index*3)*10);
 if(chunk>=1&&chunk<=7)return n<3?'paving':n<5?'dirt':'grass';
 return n<2?'dirt':'grass';
}
// Shared geometry for visible urban paving and the physical surface query.
// Cache the seven fixed urban chunks, never camera-dependent.
const urbanParcels=new Map();
export function terrainParcels(chunk){
 if(urbanParcels.has(chunk))return urbanParcels.get(chunk);
 const mid=chunk*200+100,parcels=[];
 if(chunk>=1&&chunk<=8){
  for(let j=0;j<=24;j++)for(let i=-4;i<=4;i++){
   const b=buildingAt(i,j);
   if(b&&Math.floor(b.z/200)===chunk)parcels.push(buildingParcel(b));
  }
  // Deliberately reserved public square and unbuilt lot, never random slabs.
  if(chunk===5)parcels.push({x:90,z:1110,w:92,d:40,material:'paving',color:'#c3bcb0',offset:-.038});
  if(chunk===2)parcels.push({x:180,z:570,w:36,d:32,material:'dirt',color:'#ac9877',offset:-.065});
  urbanParcels.set(chunk,parcels);
  return parcels;
 }
 for(let i=-2;i<=2;i++){
  const seed=chunk*61+i*131,originalMat=terrainPatchMaterial(chunk,i);
  const material=mid>5500?groundVisualMaterial(mid):originalMat;
  const color=mid>5500?mixColors(terrainBaseColor(mid),rand(seed,9)<.5?'#dde2d6':'#53554e',.13):
   originalMat==='paving'?'#afa894':originalMat==='dirt'?'#ab926d':rand(seed,9)<.5?'#5e9a60':'#82b079';
  const xx=WORLD_CENTER_X+i*114+rand(seed,2)*25-12,z=mid+rand(seed,3)*95-47.5;
  const w=95+rand(seed,4)*50,d=46+rand(seed,5)*64;
  const x=Math.max(WORLD_CENTER_X-WORLD_HALF_WIDTH+w/2,Math.min(WORLD_CENTER_X+WORLD_HALF_WIDTH-w/2,xx));
  parcels.push({x,z,w,d,color,material,offset:-.065});
 }
 return parcels;
}
// Resolve urban ground once, in world space, into non-overlapping rectangles.
// Rendering and physics consume the same tiles, independent of camera/LOD.
const URBAN_FIRST=3,URBAN_LAST=32,urbanTileCache=new Map();
const bounds=p=>({x0:p.x-p.w/2,x1:p.x+p.w/2,z0:p.z-p.d/2,z1:p.z+p.d/2});
function intersection(a,b){
 const r={x0:Math.max(a.x0,b.x0),x1:Math.min(a.x1,b.x1),z0:Math.max(a.z0,b.z0),z1:Math.min(a.z1,b.z1)};
 return r.x1-r.x0>1e-7&&r.z1-r.z0>1e-7?r:null;
}
function subtractRect(a,b){
 const cut=intersection(a,b);if(!cut)return [a];
 return [
  {x0:a.x0,x1:cut.x0,z0:a.z0,z1:a.z1},
  {x0:cut.x1,x1:a.x1,z0:a.z0,z1:a.z1},
  {x0:cut.x0,x1:cut.x1,z0:a.z0,z1:cut.z0},
  {x0:cut.x0,x1:cut.x1,z0:cut.z1,z1:a.z1}
 ].filter(r=>r.x1-r.x0>1e-7&&r.z1-r.z0>1e-7);
}
export function urbanGroundTiles(band){
 if(!Number.isInteger(band)||band<URBAN_FIRST||band>URBAN_LAST)return [];
 if(urbanTileCache.has(band))return urbanTileCache.get(band);
 const z0=band*50,z1=z0+50,mid=z0+25;
 const area={x0:WORLD_CENTER_X-WORLD_HALF_WIDTH,x1:WORLD_CENTER_X+WORLD_HALF_WIDTH,z0,z1};
 const candidates=[];
 // Roads and river banks keep their established physical priority.
 for(let c=Math.max(0,Math.floor(z0/200)-1);c<=Math.min(8,Math.floor(z1/200)+1);c++){
  if(riverAt(c*200+100))continue;
  for(const p of terrainParcels(c)){
   const priority=p.offset>-.035?40:p.material==='paving'?30:p.material==='dirt'?20:10;
   candidates.push({...p,priority});
  }
 }
 candidates.sort((a,b)=>b.priority-a.priority);
 const protectedRects=[];
 for(const z of ROAD_CENTERS){
  if(z+14>z0&&z-14<z1)protectedRects.push({...area,z0:z-14,z1:z+14});
 }
 // Do not draw paving through the existing river/bank overlay.
 protectedRects.push({...area,z0:RIVER_START,z1:RIVER_END});
 const tiles=[],covered=[];
 const emit=(rect,p)=>tiles.push({...rect,x:(rect.x0+rect.x1)/2,z:(rect.z0+rect.z1)/2,
  w:rect.x1-rect.x0,d:rect.z1-rect.z0,material:p.material,color:p.color});
 for(const p of candidates){
  const rect=intersection(bounds(p),area);if(!rect)continue;
  let pieces=[rect];
  for(const cut of [...protectedRects,...covered])pieces=pieces.flatMap(r=>subtractRect(r,cut));
  for(const piece of pieces){emit(piece,p);covered.push(piece);}
 }
 // Fill every remaining part of the band with base ground, never underneath
 // another tile at the same depth. All tiles have exactly one material.
 let empty=[area];for(const cut of covered)empty=empty.flatMap(r=>subtractRect(r,cut));
 for(const rect of empty)emit(rect,{material:groundVisualMaterial(mid),color:terrainBaseColor(mid)});
 urbanTileCache.set(band,tiles);
 return tiles;
}
function pavedGroundAt(x,z){
 if(z<URBAN_FIRST*50||z>=(URBAN_LAST+1)*50)return false;
 const tiles=urbanGroundTiles(Math.floor(z/50));
 return tiles.some(p=>p.material==='paving'&&x>=p.x0&&x<p.x1&&z>=p.z0&&z<p.z1);
}
export function terrainBaseColor(z){return biomeColorAt(z)}
export function groundVisualMaterial(z){
 const blend=biomeTransitionAt(z);
 const selected=blend.active&&rand(Math.floor(z/20),72)<blend.t?blend.to:blend.from;
 return selected.ground==='sand'?'dirt':selected.ground==='rock'?'concrete':
        selected.ground==='snow'?'plain':'grass';
}
// The solid boundary remains the fallback; traceTunnelPortal opens fitting entrances.
export function tunnelWallSections(z,depth=32){
 const lo=z-depth/2,hi=z+depth/2,parts=[];
 let cursor=lo;
 for(const roadZ of ROAD_CENTERS){
  const a=Math.max(lo,roadZ-TUNNEL_HALF_WIDTH),b=Math.min(hi,roadZ+TUNNEL_HALF_WIDTH);
  if(b<=a)continue;
  if(a>cursor)parts.push({z:(cursor+a)/2,d:a-cursor,bottom:0});
  parts.push({z:(a+b)/2,d:b-a,bottom:TUNNEL_HEIGHT});
  cursor=b;
 }
 if(cursor<hi)parts.push({z:(cursor+hi)/2,d:hi-cursor,bottom:0});
 return parts;
}
// Interior lining sits inside the portal aperture; no coplanar wall faces.
export function drawRoadTunnel(r,roadZ,side,faded=false){
 const edge=WORLD_CENTER_X+side*WORLD_HALF_WIDTH,depth=TUNNEL_DEPTH,half=TUNNEL_HALF_WIDTH,h=TUNNEL_HEIGHT;
 const x=edge+side*depth/2;
 // The asphalt is never faded: its seam meets the corridor at the same level.
 r.setLayer?.('solid');r.setMaterial?.('asphalt');
 r.box(x,.035,roadZ,depth,.09,28,'#364f5c');
 r.setMaterial?.('plain');r.box(x,.16,roadZ,depth,.06,1.1,'#d1b88a');
 r.setLayer?.(faded?'ghost':'solid');
 const ceiling=h-.56,sideWidth=.64,insideHalf=half-sideWidth;
 // Roof bottom is below the wall opening; jambs meet it without sharing faces.
 r.box(x,h+.10,roadZ,depth-.08,1.32,half*2-.16,'#303e46');
 for(const k of [-1,1]){
  r.box(x,ceiling/2,roadZ+k*(half-sideWidth/2+.04),depth-.12,ceiling-.04,sideWidth,'#47545b');
 }
 // Rear face sits independently of the surrounding wall and side lining.
 r.box(edge+side*(depth-.32),ceiling/2,roadZ,.48,ceiling-.08,insideHalf*2-.10,'#141b22');
 r.setMaterial?.('concrete');
 // The front frame is in front of the wall, not sharing its x-plane.
 const face=edge-side*.74,post=1.48;
 for(const k of [-1,1])r.box(face,(h+.02)/2,roadZ+k*(half+post/2),1.38,h+.02,post,'#c1c4bd');
 r.box(face,h+.65,roadZ,1.38,1.26,half*2+post*2,'#b9bdb8');
 r.setMaterial?.('plain');
 r.box(face-side*.06,h+1.44,roadZ,1.50,.26,half*2+post*2+.35,'#516672');
 // Lights hang below the lining ceiling; their upper faces do not coincide.
 for(const k of [-1,1]){
  r.box(edge+side*2,ceiling-.17,roadZ+k*6.0,2,.18,2.4,'#fff0b5');
  r.box(edge+side*9,ceiling-.17,roadZ+k*6.0,2,.18,2.4,'#fff0b5');
 }
 r.setLayer?.('opaque');r.setMaterial?.('plain');
}
// Only the nearby side that the final camera is crossing becomes translucent.
// A modest lead-in avoids the frame flicker when the camera is on the wall plane.
export function orbitBoundaryFade(cam,ball,side,z,depth=32){
 if(!cam||!ball||!Number.isFinite(ball.x)||!Number.isFinite(ball.z))return false;
 const edge=worldEdgeAt(ball.z,side);
 const gap=side*(edge-ball.x),cameraSide=side*(cam[0]-worldEdgeAt(cam[2],side));
 if(gap<-.01||gap>65||cameraSide< -4)return false;
 const dx=cam[0]-ball.x;
 const t=Math.abs(dx)>1e-8?Math.max(0,Math.min(1,(edge-ball.x)/dx)):0;
 const hit=traceSideBoundary(ball,{x:cam[0],y:cam[1],z:cam[2]},0);
 const crossZ=hit?.side===side?hit.point.z:ball.z+(cam[2]-ball.z)*t;
 // Keep the whole local obstruction coherent, including caps, tunnel and trim.
 return Math.abs(z-crossZ)<=64+depth/2||Math.abs(z-ball.z)<=48+depth/2;
}
// Each segment follows the same widening curve as the physical boundary.
export function drawSideBoundaries(r,viewZ,viewY=0,orbitView=null,completedTunnels=null,viewX=0){
 const coverage=terrainCoverage(viewZ,viewY);
 const first=Math.floor((viewZ-coverage.behind-50)/32);
 const last=Math.ceil((viewZ+coverage.ahead+50)/32);
 for(let j=Math.max(-4,first);j<=last;j++){
  const z=j*32+16;
  for(const side of [-1,1]){
   const profile=boundaryProfileAt(z,side);
   const edge=worldEdgeAt(z,side),h=profile.height;
   const faded=orbitView&&orbitBoundaryFade(orbitView.cam,orbitView.ball,side,z);
   r.setLayer?.(faded?'ghost':'opaque');
   function wall(cz,depth,y,height,thickness,color,faceThickness=thickness){
    const a=worldEdgeAt(cz-depth/2,side),b=worldEdgeAt(cz+depth/2,side),dx=b-a;
    const length=Math.hypot(depth,dx),yaw=Math.atan2(dx,depth);
    const offset=side*faceThickness/2;
    r.box((a+b)/2+offset*Math.cos(yaw),y,cz-offset*Math.sin(yaw),thickness,height,length,color,yaw);
   }
   r.setMaterial?.(profile.material);
   for(const p of tunnelWallSections(z)){if(h>p.bottom)wall(p.z,p.d,(h+p.bottom)/2,h-p.bottom,profile.thickness,profile.color);}
   r.setMaterial?.('plain');
   wall(z,32,h+.65,1.15,profile.thickness+1,profile.trim,profile.thickness);
   const x=edge+side*profile.thickness/2;
   if(Math.abs(z-viewZ)>coverage.detail+170||ROAD_CENTERS.some(roadZ=>Math.abs(z-roadZ)<30))continue;
   // Alternar detalles viejos/nuevos en la transición evita un corte decorativo.
   const decor=rand(j*13,side*73)<profile.blend?profile.decorTo:profile.decorFrom;
   if(decor==='stands')r.box(x,h*.75,z,profile.thickness+3,4,23,'#385668');
   else if(decor==='urban'||decor==='city'){
    for(const shift of [-8,9])r.box(x-side*(profile.thickness*.26),h*.66,z+shift,1.4,6,7,'#bcd9de');
   }else if(decor==='port'){
    for(const k of [-9,0,9])r.box(x-side*(profile.thickness*.31),h*.47,z+k,2.5,5,8.5,'#d6a564');
   }else if(decor==='forest'){
    const xx=edge-side*9;
    tree(r,xx,z,10+rand(j,side)*9,j*37+side);
   }else if(decor==='cliff')r.box(x-side*(profile.thickness*.22),h*.46,z+8,6,h*.22,14,profile.trim);
  }
 }
 for(const roadZ of ROAD_CENTERS)if(roadZ>=first*32-32&&roadZ<=last*32+64)for(const side of [-1,1]){
  drawRoadTunnel(r,roadZ,side,!!orbitView&&orbitBoundaryFade(orbitView.cam,orbitView.ball,side,roadZ,28));
  if(completedTunnels){
   const done=completedTunnels.includes(tunnelId(roadZ,side));
   drawTunnelMarker(r,roadZ,side,done);
   if(!done&&Math.abs(roadZ-viewZ)<=coverage.detail+45&&Math.abs(WORLD_CENTER_X+side*WORLD_HALF_WIDTH-viewX)<=coverage.detail+60)
    drawTunnelSquirrelZone(r,roadZ,side);
  }
 }
 r.setLayer?.('opaque');r.setMaterial?.('plain');
}
// Deterministic solid scenery. The same rotated boxes drive rendering,
 // swept impacts and support queries independently of camera/LOD.
function farPropCount(j){
 return 3+2*Math.min(3,Math.max(0,Math.floor((worldHalfWidthAt(j*40+20)-230)/150)));
}
function farPropSite(j,k){
 const z=j*40+20,transition=biomeTransitionAt(z);
 const biome=transition.active&&rand(j*17+k*29,11)<transition.t?transition.to:transition.from;
 const lanes=(farPropCount(j)-3)/2;
 const outer=k<3?0:1+Math.floor((k-3)/2);
 const side=k%2===1?-1:1;
 const lateral=outer?side*(230+(worldHalfWidthAt(z)-275)*outer/lanes):-185+k*185;
 const x=WORLD_CENTER_X+lateral+rand(j*17+k*29,3)*30-15;
 const n=j*59+k*197,h=worldHeight(x,z);
 return {x,z,n,h,biome};
}
// Fixed, recognisable farm groups on both sides of the usual batting line.
const ruralLandmarks=[];
const ruralDimensions={mill:[15,26,15],barn:[30,13,22],house:[22,10,17],silo:[10,19,10]};
function ruralOverlaps(p,x,z,w,d,pad=0){
 return Math.abs(p.x-x)<(p.w+w)/2+pad&&Math.abs(p.z-z)<(p.d+d)/2+pad;
}
function addRuralLandmark(x,z,kind){
 const [w,h,d]=ruralDimensions[kind];
 if(Math.abs(x-WORLD_CENTER_X)+w/2>WORLD_HALF_WIDTH-8||
    z+d/2>RIVER_START&&z-d/2<RIVER_END||
    ROAD_CENTERS.some(c=>Math.abs(c-z)<14+d/2+6)||
    RURAL_LANES.some(l=>z+d/2+5>l.z0&&z-d/2-5<l.z1&&Math.abs(x-l.x)<(l.w+w)/2+5)||
    ruralBranchOverlaps(x-w/2,x+w/2,z-d/2,z+d/2,8)||
    ruralLandmarks.some(p=>ruralOverlaps(p,x,z,w,d,14)))return false;
 for(const dx of [-w/2,0,w/2])for(const dz of [-d/2,0,d/2])
  if(formerWetSite(x+dx,z+dz)||valleyCreekAt(x+dx,z+dz))return false;
 if(z<1603)for(let j=0;j<=24;j++)for(let i=-4;i<=4;i++){
  const b=buildingAt(i,j);if(b&&ruralOverlaps(buildingParcel(b),x,z,w,d,5))return false;
 }
 ruralLandmarks.push(Object.freeze({x,z,y:worldHeight(x,z)+h/2,w,h,d,ry:0,
  color:kind==='mill'?'#eee3cc':kind==='barn'?'#a64535':kind==='silo'?'#b3b6ac':z>=3600?'#aaa397':'#e3c7a3',
  material:kind==='barn'?'wood':kind==='silo'?'metal':'concrete',kind:'far-rural-'+kind}));
 return true;
}
function placeRural(x,z,kind){
 for(const dz of [0,16,-16,32,-32,48,-48])for(const dx of [0,18,-18,36,-36])
  if(addRuralLandmark(x+dx,z+dz,kind))return;
}
// Small approach landmark before the river; then recognisable, spaced farm
// clusters through the green hills and valley, not a uniform row of buildings.
placeRural(-75,1550,'mill');
for(let n=0;n<15;n++){
 const z=1920+n*215+(n%3)*13,s=n%2===0?1:-1;
 placeRural(-s*(42+n%3*12),z,'mill');
 placeRural(s*(56+n%4*8),z+43,'barn');
 placeRural(s*(87+n%3*6),z+83,'house');
 if(n%2===0)placeRural(s*48,z+111,'silo');
}
for(const [x,z] of [[-45,4020],[-78,4050],[-120,4025],[-95,4080]])placeRural(x,z,'house');
export function ruralLandmarkSites(){return ruralLandmarks.slice();}
// Place four modest dry gardens/landmarks near the old water locations.
// Conservative road bounds and actual farm footprints keep the full sites clear.
const drySites=[];
for(const p of FORMER_WET_SITES){
 const w=p.kind==='meadow'?38:p.kind==='garden'?30:24,d=p.kind==='meadow'?30:p.kind==='garden'?24:20;
 const candidates=[];
 for(let dz=-60;dz<=60;dz+=10)for(let dx=-100;dx<=100;dx+=10)candidates.push({x:p.x+dx,z:p.z+dz,cost:dx*dx+dz*dz});
 candidates.sort((a,b)=>a.cost-b.cost);
 let best=null,score=Infinity;
 for(const {x,z,cost} of candidates){
  if(Math.abs(x-WORLD_CENTER_X)+w/2>WORLD_HALF_WIDTH-12||z-d/2<2000||z+d/2>3600||
    ruralRoadOverlaps(x-w/2,x+w/2,z-d/2,z+d/2,8)||
    ruralBranchOverlaps(x-w/2,x+w/2,z-d/2,z+d/2,6)||
    ROAD_CENTERS.some(c=>Math.abs(c-z)<14+d/2+8)||
    ruralLandmarks.some(q=>ruralOverlaps(q,x,z,w,d,12))||
    drySites.some(q=>ruralOverlaps(q,x,z,w,d,12)))continue;
  const heights=[worldHeight(x,z)];
  for(const dx of [-w/2,w/2])for(const dz of [-d/2,d/2])heights.push(worldHeight(x+dx,z+dz));
  const relief=Math.max(...heights)-Math.min(...heights);
  const rank=cost+relief*relief*60;
  if(rank<score){score=rank;best={x,z,w,d,kind:p.kind};}
 }
 if(!best)throw Error('Missing dry decoration site: '+p.kind);
 drySites.push(Object.freeze(best));
}
export function dryDecorSites(){return drySites.slice();}
export function dryDecorAt(x,z){return z>=2000&&z<=3600?drySites.find(p=>Math.abs(x-p.x)<=p.w/2&&Math.abs(z-p.z)<=p.d/2)||null:null;}
const drySolids=[];
for(const p of drySites){
 const parts=p.kind==='rockery'?[[-5,-3,5,3.2,4,.2], [2,3,6,3.8,5,-.4],[6,-4,3.4,2.4,3,.6]]:
  p.kind==='hay'?[[-5,-3,4,2.8,3,0],[1,-3,4,2.8,3,0],[4,4,3,2.5,3,.15]]:[];
 for(let i=0;i<parts.length;i++){
  const [dx,dz,w,h,d,ry]=parts[i],x=p.x+dx,z=p.z+dz,base=worldHeight(x,z);
  const rock=p.kind==='rockery',crate=p.kind==='hay'&&i===2;
  drySolids.push(Object.freeze({x,z,y:base+h/2,w,h,d,ry,kind:rock?'far-dry-rock':crate?'far-dry-crate':'far-dry-hay',material:rock?'concrete':'wood',color:rock?['#8d8a77','#9a9884','#777e72'][i]:crate?'#997044':'#d6b35c'}));
 }
}
// Real hay bales, using the existing solid model, scattered in irregular
// farm clusters. Fixed positions keep physics independent of the camera.
const hayFields=[],hayByBand=new Map();
export function ruralHaySites(){return hayFields.slice();}
function hayFits(p,group){
 const radius=Math.hypot(p.w,p.d)/2,x=p.x,z=p.z;
 if(z-radius<2000||z+radius>5150||Math.abs(x-WORLD_CENTER_X)+radius>worldHalfWidthAt(z-radius)-12||
    ruralRoadOverlaps(x-radius,x+radius,z-radius,z+radius,7)||
    ruralBranchOverlaps(x-radius,x+radius,z-radius,z+radius,7)||
    ROAD_CENTERS.some(c=>Math.abs(c-z)<14+radius+7)||
    ruralLandmarks.some(q=>ruralOverlaps(q,x,z,2*radius,2*radius,8))||
    drySites.some(q=>ruralOverlaps(q,x,z,2*radius,2*radius,5))||
    [...hayFields,...group].some(q=>Math.hypot(q.x-x,q.z-z)<Math.hypot(q.w,q.d)/2+radius+.65))return false;
 const heights=[];
 for(const dx of [-radius,0,radius])for(const dz of [-radius,0,radius]){
  if(groundAt(x+dx,z+dz).type!=='grass'||valleyCreekAt(x+dx,z+dz)||
     valleyCreekAt(x+dx,z+dz-4)||valleyCreekAt(x+dx,z+dz+4))return false;
  heights.push(worldHeight(x+dx,z+dz));
 }
 if(Math.max(...heights)-Math.min(...heights)>.8)return false;
 // Keep the existing procedural rocks and buildings, too.
 for(let j=Math.floor((z-35)/40);j<=Math.floor((z+35)/40);j++)for(let k=0;k<farPropCount(j);k++){
  const q=farPropSite(j,k);
  if(Math.abs(q.x-x)<radius+11&&(Math.abs(q.z-z)<radius+9||Math.abs(q.z+14-z)<radius+7))return false;
 }
 return true;
}
for(let n=0;n<18;n++){
 const targetZ=2040+n*170+rand(n,708)*45,side=n%2===0?-1:1;
 const count=3+Math.floor(rand(n,709)*4);
 let placed=false;
 for(const dz of [0,20,-20,40,-40,60,-60]){
  if(placed)break;
  for(const dx of [0,24,-24,48,-48,72,-72]){
   const cx=WORLD_CENTER_X+side*(135+rand(n,710)*85+dx),cz=targetZ+dz,group=[];
   for(let k=0;k<count;k++){
    const seed=n*101+k*37,angle=k*2.399+rand(n,711)*6.28,spread=k===0?0:6+Math.sqrt(k)*4;
    const x=cx+Math.cos(angle)*spread,z=cz+Math.sin(angle)*spread;
    const scale=.86+rand(seed,712)*.32,w=4*scale,h=2.8*scale,d=3*scale,ry=(rand(seed,713)-.5)*1.25;
    const p={x,z,w,h,d,ry,y:worldHeight(x,z)+h/2,kind:'far-dry-hay',material:'wood',color:'#d6b35c'};
    if(hayFits(p,group))group.push(Object.freeze(p));
   }
   if(group.length<3)continue;
   for(const p of group){hayFields.push(p);const j=Math.floor(p.z/40);if(!hayByBand.has(j))hayByBand.set(j,[]);hayByBand.get(j).push(p);}
   placed=true;break;
  }
 }
}
export function drawDryDecor(r,viewZ,viewX,detail){
 r.setLayer?.('opaque');r.setMaterial?.('plain');
 for(const p of drySites){
  if(Math.abs(p.z-viewZ)>detail+30||Math.abs(p.x-viewX)>detail+40)continue;
  if(p.kind==='meadow'){
   for(let i=0;i<76;i++){
    const a=rand(i,181)*Math.PI*2,rad=Math.sqrt(rand(i,182)),x=p.x+Math.cos(a)*p.w*.48*rad,z=p.z+Math.sin(a)*p.d*.48*rad,y=worldHeight(x,z);
    const col=choose(i+58,['#ffc82f','#fff0ad','#fff9ec','#c88cdb','#ec886a']);
    r.add('ball',x,y+.16,z,2.4,.34,2.0,'#83a34a',0,0,0,'grass');
    r.add('ball',x,y+.42,z,1.8+rand(i,183)*.65,.55,1.65,col);
    if(Math.abs(p.z-viewZ)<180){for(let k=0;k<3;k++){
     const a=k*Math.PI*2/3+i,xx=x+Math.cos(a)*.64,zz=z+Math.sin(a)*.64;
     r.ball(xx,worldHeight(xx,zz)+.53,zz,.52,col);
    }}

   }
  }else if(p.kind==='garden'){
   // Short rows conform to the real slope, no floating slabs or z-fighting.
   for(let row=0;row<5;row++)for(let j=0;j<8;j++){
    const x=p.x+(row-2)*4.9,z=p.z+(j-3.5)*2.8,y=worldHeight(x,z);
    r.add('ball',x,y+.15,z,4.0,.62,3.0,'#94613a',0,0,0,'dirt');
    r.add('ball',x,y+.56,z,2.5,1.0,2.6,row%2?'#b4ce55':'#416f32');
    if(Math.abs(p.z-viewZ)<210)r.ball(x,y+1.02,z,.65,row%2?'#e1d56b':'#8cb64e');
   }
  }else if(p.kind==='rockery'){
   for(const [dx,dz] of [[-8,5],[5,7],[-2,-7],[-9,-7],[9,4]]){const x=p.x+dx,z=p.z+dz;r.add('ball',x,worldHeight(x,z)+.45,z,3.3,1.1,2.9,'#94aa58');}
  }else if(p.kind==='hay'){
   for(let i=0;i<18;i++){
    const x=p.x+(rand(i,701)-.5)*20,z=p.z+(rand(i,702)-.5)*16;
    r.add('ball',x,worldHeight(x,z)+.06,z,2.8,.22,1.6,'#cfb067',0,0,0,'dirt');
   }
  }
 }
 r.setMaterial?.('plain');
}
function ruralClearForTree(x,z){
 return !ruralBranchOverlaps(x,x,z,z,5)&&!dryDecorAt(x,z)&&!(hayByBand.get(Math.floor(z/40))||[]).some(p=>Math.hypot(p.x-x,p.z-z)<7)&&!ruralLandmarks.some(p=>ruralOverlaps(p,x,z,0,0,p.kind==='far-rural-mill'?24:12));
}
const PORT_CONTAINER_COLORS=Object.freeze(['#297eb1','#cf4939','#e4b43c','#398e76','#8097a4','#dc8238']);
function containerTint(color,factor){
 return '#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(color.slice(i,i+2),16)*factor))).toString(16).padStart(2,'0')).join('');
}
export function portContainerUnits(p){
 const rows=p.rows||1,columns=p.columns||1,w=p.w/columns,h=p.h/rows,out=[];
 for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
  const color=row===0&&col===0?p.color:choose((p.seed||0)+row*53+col*17,PORT_CONTAINER_COLORS);
  out.push({x:p.x-p.w/2+w*(col+.5),y:p.y-p.h/2+h*(row+.5),z:p.z,w,h,d:p.d,color,seed:(p.seed||0)+row*53+col*17});
 }
 return out;
}
// Structural rails define the existing collision envelope. Decorative
// steel ribs and door hardware never become separate colliders.
export function drawPortContainer(r,p,detailed=true){
 r.setLayer?.('solid');r.setMaterial?.('metal');
 for(const u of portContainerUnits(p)){
  const {x,y,z,w,h,d,color,seed}=u;
  const dark=containerTint(color,.64),light=containerTint(color,1.22),rail=containerTint(color,.82);
  const B=(dx,dy,dz,sx,sy,sz,c)=>r.box(x+dx,y+dy,z+dz,sx,sy,sz,c,0);
  if(!detailed){
   B(0,0,0,w-.06,h-.66,d-.06,color);
   B(0,h/2-.16,0,w,.32,d,rail);B(0,-h/2+.16,0,w,.32,d,rail);
   continue;
  }
  B(0,0,0,w-.34,h-.38,d-.34,color);
  for(const s of [-1,1]){
   const count=15,span=d-1.1;
   for(let i=0;i<count;i++){
    const zz=-span/2+span*(i+.5)/count;
    B(s*(w/2-.085),0,zz,.17,h-.92,.28,light);
    B(s*(w/2-.147),0,zz+.39,.05,h-.97,.11,dark);
   }
   for(const t of [-1,1]){
    B(s*(w/2-.19),t*(h/2-.19),0,.38,.38,d-1.04,rail);
    B(0,t*(h/2-.19),s*(d/2-.19),w-1.04,.38,.38,rail);
   }
   for(const t of [-1,1]){
    B(s*(w/2-.23),0,t*(d/2-.23),.46,h-1.12,.46,rail);
    for(const v of [-1,1])B(s*(w/2-.26),v*(h/2-.28),t*(d/2-.26),.52,.56,.52,dark);
   }
  }
  const rearCount=Math.max(5,Math.round(w*1.25));
  for(let i=0;i<rearCount;i++)B((w-1.1)*((i+.5)/rearCount-.5),0,d/2-.085,.29,h-.98,.17,light);
  B(0,h/2-.14,0,w-.92,.20,d-1.0,rail);
  for(let i=0;i<11;i++)B(0,h/2-.045,(d-1.1)*((i+.5)/11-.5),w-1.12,.09,.19,light);
  const doorW=(w-1.20)/2,face=-d/2;
  for(const s of [-1,1]){
   const cx=s*(doorW/2+.045);
   B(cx,0,face+.15,doorW-.11,h-1.05,.24,rail);
   B(cx,0,face+.071,doorW-.42,h-1.50,.12,color);
   for(const t of [-1,1]){
    const xx=cx+t*doorW*.27;
    B(xx,0,face+.032,.13,h-1.34,.064,'#788585');
    for(const dy of [-h*.32,h*.32])B(xx,dy,face+.035,.32,.30,.07,dark);
    B(xx+t*.21,-h*.19,face+.028,.50,.13,.056,'#a6aaa2');
   }
   for(const dy of [-h*.28,0,h*.28])B(s*(w/2-.63),dy,face+.055,.40,.22,.11,dark);
  }
  B(0,0,face+.022,.075,h-1.02,.044,dark);
  B(-w*.26,h*.22,face+.014,Math.min(1.7,w*.23),.68,.028,'#d7d1b6');
  for(let i=0;i<4;i++)B(-w*.26+(i-1.5)*.24,h*.22,face+.006,.085,.38,.012,'#445050');
  B(w*.25,h*.25,face+.012,.65,.52,.024,'#b9a268');
  for(const s of [-1,1]){
   // Placards and rust lie on the valleys between the raised ribs.
   B(s*(w/2-.16),h*.20,-d*.20,.025,.65,2.2,'#d1cbb5');
   for(let i=0;i<4;i++){
    const zz=(rand(seed+i*31,s*9)-.5)*(d-2),hh=.12+rand(seed+i,8)*.26;
    B(s*(w/2-.155),-h*.38+hh/2,zz,.023,hh,.30+rand(seed+i,7)*.55,'#87573d');
   }
  }
 }
 r.setLayer?.('opaque');r.setMaterial?.('plain');
}
export function farSolidProps(j){
 if(j<36)return [];
 const out=[];
 for(const z of [4140,4520])if(Math.floor(z/40)===j){const b=valleyCreekBounds(z);out.push({x:(b[0]+b[1])/2,y:1.1,z,w:56,h:2.2,d:11,ry:0,material:'concrete',color:'#9b9589',kind:'far-bridge'});}
 for(const p of ruralLandmarks)if(Math.floor(p.z/40)===j)out.push(p);
 for(const p of drySolids)if(Math.floor(p.z/40)===j)out.push(p);
 out.push(...(hayByBand.get(j)||[]));
 for(let k=0;k<farPropCount(j);k++){
  const {x,z,n,h,biome}=farPropSite(j,k);let p=null;
  if(['hills','valley','pines'].includes(biome.id)&&rand(n,5)>.70)p={x,y:worldHeight(x,z+14)+2,z:z+14,w:8,h:4,d:8,color:'#8d987e',ry:0,material:'concrete',kind:'far-rock'};
  else if(biome.id!=='port'&&z>1890&&z<3600&&rand(n,19)>.76&&!wetAreaAt(x,z))p={x,y:h+3.5,z,w:10+rand(n)*5,h:7,d:10,color:choose(n,walls),ry:0,material:'concrete',kind:'far-building'};
  else if(biome.id==='port'){
   const rows=(j+2*k)%4===0?2:1,columns=(j+k)%3===0?2:1,height=8*rows;
   p={x,y:h+height/2,z,w:15,h:height,d:19,color:choose(n,PORT_CONTAINER_COLORS),ry:0,material:'metal',kind:'far-container',rows,columns,seed:n};
  }
  else if(['mountain','volcano','canyon'].includes(biome.id)){const height=12+rand(n,2)*15;p={x,y:h+height/2-.3,z,w:16+rand(n)*16,h:height,d:19,color:biome.id==='volcano'?'#444345':biome.id==='canyon'?'#bd7560':'#969b97',ry:rand(n,1),material:'concrete',kind:'far-rock'};}
  else if(['tundra','glacier'].includes(biome.id))p={x,y:h+4.5,z,w:13,h:9,d:14,color:biome.id==='glacier'?'#b6dfed':'#d1d9d7',ry:rand(n,1),material:'concrete',kind:'far-rock'};
  if(!p||valleyCreekAt(p.x,p.z)||ruralBranchOverlaps(p.x-p.w/2,p.x+p.w/2,p.z-p.d/2,p.z+p.d/2,5)||drySites.some(q=>ruralOverlaps(q,p.x,p.z,p.w,p.d,4))||ruralLandmarks.some(q=>ruralOverlaps(q,p.x,p.z,p.w,p.d,12))||RURAL_LANES.some(l=>p.z>=l.z0-20&&p.z<=l.z1+20&&Math.abs(p.x-l.x)<l.w/2+p.w/2+5))continue;
  const halfZ=Math.abs(Math.sin(p.ry))*p.w/2+Math.abs(Math.cos(p.ry))*p.d/2;
  if(p.z+halfZ>RIVER_START&&p.z-halfZ<RIVER_END||ROAD_CENTERS.some(r=>Math.abs(r-p.z)<14+halfZ))continue;
  out.push(p);
 }
 return out;
}
function farLocal(p,v){
 const x=v.x-p.x,z=v.z-p.z,c=Math.cos(p.ry),s=Math.sin(p.ry);
 return {x:c*x-s*z,y:v.y,z:s*x+c*z};
}
function farBox(p){return {kind:p.kind,material:p.material,min:[-p.w/2,p.y-p.h/2,-p.d/2],max:[p.w/2,p.y+p.h/2,p.d/2]};}
function farPropsNear(a,b,radius=0){
 const out=[];
 for(let j=Math.max(36,Math.floor((Math.min(a.z,b.z)-42-radius)/40));j<=Math.floor((Math.max(a.z,b.z)+42+radius)/40);j++)
  for(const p of farSolidProps(j)){
   const extent=Math.hypot(p.w,p.d)/2+radius;
   if(p.x+extent<Math.min(a.x,b.x)||p.x-extent>Math.max(a.x,b.x)||p.y+p.h/2+radius<Math.min(a.y,b.y))continue;
   out.push(p);
  }
 return out;
}
export function traceFarSolidCollision(from,to,radius=1.45){
 if(!from||!to||Math.max(from.z,to.z)<1440)return null;
 let first=null;
 for(const p of farPropsNear(from,to,radius)){
  const a=farLocal(p,from),b=farLocal(p,to),hit=sweptSphereBox(a,b,radius,farBox(p));
  if(!hit)continue;
  const n=hit.normal;if((b.x-a.x)*n.x+(b.y-a.y)*n.y+(b.z-a.z)*n.z>=0)continue;
  const c=Math.cos(p.ry),s=Math.sin(p.ry),v=hit.point;
  hit.point={x:p.x+c*v.x+s*v.z,y:v.y,z:p.z-s*v.x+c*v.z};
  hit.normal={x:c*n.x+s*n.z,y:n.y,z:-s*n.x+c*n.z};
  if(!first||hit.t<first.t)first=hit;
 }
 return first;
}
export function farSolidObscuresPoint(cam,point){
 if(!cam||!point)return false;
 const from=Array.isArray(cam)?{x:cam[0],y:cam[1],z:cam[2]}:cam;
 return farPropsNear(from,point).some(p=>segmentBlockedByBox(farLocal(p,from),farLocal(p,point),farBox(p)));
}
function drawFarBiomeProps(r,viewZ,viewY,focusBall,drawTree,time=0,viewX=0){
 const coverage=terrainCoverage(viewZ,viewY);
 const first=Math.max(36,Math.floor((viewZ-coverage.detail-150)/40));
 const last=Math.floor((viewZ+coverage.detail+150)/40);
 for(let j=first;j<=last;j++){
  for(const p of farSolidProps(j)){
   if(worldHalfWidthAt(p.z)>WORLD_HALF_WIDTH&&Math.abs(p.x-viewX)>coverage.detail+230&&(!focusBall||Math.abs(p.x-focusBall.x)>230))continue;
   if(p.kind==='far-container'){
    drawPortContainer(r,p,Math.abs(p.z-viewZ)<290||!!focusBall&&Math.abs(p.z-focusBall.z)<150);
    continue;
   }
   r.setLayer?.('solid');r.setMaterial?.(p.material);
   const top=p.y+p.h/2,front=p.z-p.d/2-.08;
   // The flat roof occupies the top 40 cm of the original collider rather
   // than covering a second coplanar top face (depth-buffer z-fighting).
   if(p.kind==='far-building')r.box(p.x,p.y-.20,p.z,p.w,p.h-.40,p.d,p.color,p.ry);
   else r.box(p.x,p.y,p.z,p.w,p.h,p.d,p.color,p.ry);
   if(p.kind==='far-dry-hay'||p.kind==='far-dry-crate'){
    // All details stay on or inside the actual collider.
    const hay=p.kind==='far-dry-hay',co=Math.cos(p.ry),si=Math.sin(p.ry);
    const local=(u,v)=>[p.x+co*u+si*v,p.z-si*u+co*v];
    for(const s of [-1,1]){
     const [xx,zz]=local(s*p.w*.26,0);
     r.box(xx,top-.02,zz,.20,.045,p.d*.98,hay?'#91612d':'#694329',p.ry);
     for(const face of [-1,1]){
      const [fx,fz]=local(s*p.w*.26,face*(p.d/2-.022));
      r.box(fx,p.y,fz,.20,p.h*.98,.045,hay?'#91612d':'#694329',p.ry);
     }
    }
    if(hay)for(let k=0;k<6;k++){
     const [xx,zz]=local(0,(k-2.5)*p.d/7);
     r.box(xx,top-.01,zz,p.w*.92,.025,.085,'#efd38a',p.ry);
    }
   }else if(p.kind==='far-dry-rock'){
    // Variegated stone cap, inside the existing solid dimensions.
    r.box(p.x,top-.07,p.z,p.w*.74,.15,p.d*.71,'#b8b2a1',p.ry);

   }else if(p.kind==='far-rural-mill'){
    r.setMaterial?.('roof');r.cone(p.x,top+2.5,p.z,p.w*.59,5,'#55483b');
    const hub=top-4,face=front-.5;
    r.setMaterial?.('wood');r.ball(p.x,hub,face,1.8,'#694a32');
    for(let a=0;a<4;a++){
     const angle=time*.65+a*Math.PI/2,dx=Math.cos(angle),dy=Math.sin(angle);
     r.box(p.x+dx*8,hub+dy*8,face,16,.85,.8,'#674b32',0,0,angle);
     r.box(p.x+dx*11.7,hub+dy*11.7,face-.25,8,3.3,.55,'#efe6ca',0,0,angle);
     for(let k=0;k<3;k++){const d=8.6+k*2.5;r.box(p.x+dx*d,hub+dy*d,face-.6,.26,3.4,.25,'#8b6c49',0,0,angle);}
    }
    r.box(p.x,p.y-p.h/2+2.5,front,3.4,5,.2,'#694a32');
    r.box(p.x,p.y+2,front,2,3,.2,'#527083');
   }else if(p.kind==='far-rural-silo'){
    r.setMaterial?.('metal');r.cone(p.x,top+2,p.z,p.w*.7,4,'#92988d');
    for(let k=1;k<5;k++)r.box(p.x,p.y-p.h/2+k*p.h/5,front,p.w,.24,.15,'#777d73');
   }else if(p.kind.startsWith('far-rural-')){
    const barn=p.kind==='far-rural-barn',roof=barn?'#713b30':p.z>=3600?'#5e6057':'#a34c36';
    // Single continuous gable, no intersecting roof panels or duplicated ridge.
    // The existing body is still the physical collider.
    const rise=p.w*.24+.50;
    r.setMaterial?.('roof');
    r.add('ruralGableRoof',p.x,top+rise/2-.12,p.z,p.w*1.13+.43,rise,p.d+2,roof,0,0,0,'roof');
    r.setMaterial?.('wood');
    r.box(p.x,p.y-p.h/2+(barn?3.8:2.3),front,barn?9:3,barn?7.6:4.6,.22,'#684d38');
    if(barn){
     for(const s of [-1,1])r.box(p.x,p.y-p.h/2+3.8,front-.15,8,.35,.18,'#e8d6b9',0,0,s*.72);
     for(const s of [-1,1])r.box(p.x+s*10,p.y+1,front,4,2.8,.18,'#eddac1');
     for(let k=0;k<7;k++)r.box(p.x-p.w/2+3+k*4,top-1.2,front,.22,2,.1,'#ce9273');
    }else{
     for(const s of [-1,1]){r.box(p.x+s*6,p.y+1,front,3.6,3,.2,'#f3e4cf');r.box(p.x+s*6,p.y+1,front-.15,2.8,2.2,.15,'#54798b');}
     r.box(p.x+6,top+3,p.z+2,1.7,5,1.7,'#90604d');
    }
   }else if(p.kind==='far-bridge'){
    for(let k=0;k<8;k++)r.box(p.x-p.w/2+3.5+k*7,top+.035,p.z,6.8,.07,p.d,'#b2aa9b');
   }else if(p.kind==='far-building'){
    r.setMaterial?.('roof');
    r.box(p.x,top-.20,p.z,p.w+.3,.40,p.d+.3,'#a65f4b',p.ry);
    // Keep the window in front of the wall, not coplanar with it.
    r.setMaterial?.('plain');
    r.box(p.x,p.y,p.z-p.d/2-.045,2.4,2.1,.04,'#54798b');
   }
   r.setLayer?.('opaque');r.setMaterial?.('plain');
  }
  for(let k=0;k<farPropCount(j);k++){
   const {x,z,n,h,biome}=farPropSite(j,k);
   if(worldHalfWidthAt(z)>WORLD_HALF_WIDTH&&Math.abs(x-viewX)>coverage.detail+230&&(!focusBall||Math.abs(x-focusBall.x)>230))continue;
   if(riverAt(z,x)||valleyCreekAt(x,z)||roadAt(z)||ruralLaneAt(x,z))continue;
   if(z>1840&&z<3600){
    for(let q=0;q<3;q++){const tx=x+(rand(n,q+20)-.5)*100,tz=z+(rand(n,q+30)-.5)*28;
     if(Math.abs(tx-WORLD_CENTER_X)<worldHalfWidthAt(tz)-12&&!riverAt(tz,tx)&&!ROAD_CENTERS.some(c=>Math.abs(tz-c)<22)&&!wetAreaAt(tx,tz)&&!ruralLaneAt(tx,tz))drawTree(tx,tz,6+rand(n,q+40)*8,n+q);}
   }
   if(['hills','valley','pines'].includes(biome.id)){
     const p=woodlandTreeProfile(x,z,n);
     if(rand(n,7)>1-p.density)drawTree(x,z,z>=4950&&z<8435?p.height:biome.id==='pines'?19:12,n);
    }
   else if(biome.id==='desert'){
    r.setMaterial?.('dirt');r.cone(x,h+3,z,11,6,'#d8b47c');
    if(rand(n,4)>.5){r.pole(x+12,h+3,z,1.1,6,'#65936e');r.ball(x+12,h+7,z,2,'#65936e')}
    r.setMaterial?.('plain');
   }
  }
 }
}
// Small deterministic flocks: local closed routes, no frame-dependent simulation
// or state tied to the camera. The complete grazing loop is checked once.
const SHEEP_SITES=Object.freeze([{x:-120,z:4230,count:5},{x:42,z:4920,count:6}]);
const sheepRoutes=new Map();
const sheepSmooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function sheepPastureClear(x,z){
 if(z<3605||z>5195||Math.abs(x-WORLD_CENTER_X)>worldHalfWidthAt(z)-8)return false;
 const creek=valleyCreekBounds(z);
 if(creek&&x>creek[0]-4&&x<creek[1]+4)return false;
 if(roadAt(z-4)||roadAt(z+4)||roadAt(z)||ruralLaneAt(x,z)||ruralBranchAt(x,z)||riverAt(z,x)||!ruralClearForTree(x,z))return false;
 const y=worldHeight(x,z);
 return Math.abs(worldHeight(x+1.5,z)-y)<.9&&Math.abs(worldHeight(x,z+1.5)-y)<.9;
}
function sheepRoute(index){
 if(sheepRoutes.has(index))return sheepRoutes.get(index);
 const site=SHEEP_SITES[index],members=Array.from({length:site.count},(_,i)=>({
  dx:(i%3-1)*5.5+(Math.floor(i/3)-.5)*1.6,
  dz:(Math.floor(i/3)-.5)*5.9,
  phase:(rand(i,index+77)-.5)*1.6,
  walk:10.4+rand(i,index+104)*1.2,
  size:.60+rand(i,index+132)*.13,
  shade:rand(i,index+150)
 }));
 let route=null;
 // Search compact pastures near the original sites, not on paths or streams.
 for(const radius of [8,6,4]){
  for(let ring=0;ring<=5&&!route;ring++){
   const candidates=ring===0?1:12;
   for(let j=0;j<candidates&&!route;j++){
    const a=2*PI*j/candidates,x=site.x+ring*12*Math.cos(a),z=site.z+ring*12*Math.sin(a);
    if(members.every(m=>Array.from({length:64},(_,k)=>k*2*PI/64).every(t=>sheepPastureClear(x+m.dx+radius*Math.cos(t),z+m.dz+radius*Math.sin(t)))))
     route={x,z,radius,members};
   }
  }
  if(route)break;
 }
 sheepRoutes.set(index,route);
 return route;
}
export function sheepFlockAt(index,time=0){
 if(!SHEEP_SITES[index])return [];
 const route=sheepRoute(index);if(!route)return [];
 const safeTime=Number.isFinite(time)?time:0;
 return route.members.map((m,i)=>{
  // Same overall rhythm keeps the flock together; individualized pauses and
  // positions make each animal start, stop and graze independently.
  const t=((safeTime+index*11+m.phase)%72+72)%72,segment=Math.floor(t/18),local=t-segment*18;
  const progress=sheepSmooth(local/m.walk);
  const a=(segment+progress)*PI/2+index*.8;
  const speed=local<m.walk?Math.sin(PI*Math.min(1,local/m.walk)):0;
  const grazing=sheepSmooth((local-m.walk-.35)/.8)*sheepSmooth((18-local-.35)/.8);
  const x=route.x+m.dx+route.radius*Math.cos(a),z=route.z+m.dz+route.radius*Math.sin(a);
  const heading=-a+Math.sin(local*.9+i)*.16*grazing;
  return {x,z,y:worldHeight(x,z),heading,speed,grazing,state:speed>.04?'walk':grazing>.05?'graze':'idle',size:m.size,shade:m.shade,step:safeTime*5.2+i*1.7};
 });
}
export function drawSheepFlocks(r,viewX,viewZ,viewY,time,coverage){
 for(let group=0;group<SHEEP_SITES.length;group++){
  const site=SHEEP_SITES[group];
  if(Math.abs(site.z-viewZ)>coverage+85||Math.abs(site.x-viewX)>coverage+85)continue;
  for(const p of sheepFlockAt(group,time)){
   if(Math.hypot(p.x-viewX,p.z-viewZ)>coverage+55)continue;
   const {x,y,z,heading:h,size:s,grazing:g,speed,step,shade}=p;
   const near=Math.hypot(x-viewX,z-viewZ)<150&&viewY<100;
   const sn=Math.sin(h),cs=Math.cos(h);
   const pos=(dx,dz)=>[x+(dx*cs+dz*sn)*s,z+(-dx*sn+dz*cs)*s];
   const bob=Math.sin(step*2)*.045*s*speed;
   const wool=shade<.33?'#ddd7c8':shade<.67?'#f0ebdd':'#e7e2d5',skin='#514942';
   const ell=(dx,dy,dz,sx,sy,sz,col,rx=0)=>{const [px,pz]=pos(dx,dz);r.add('ball',px,y+dy*s+bob,pz,sx*s,sy*s,sz*s,col,h,rx);};
   r.setMaterial?.('plain');
   ell(0,1.48,0,2.1,1.85,3.55,wool);
   if(near){
    for(const [dx,dz] of [[-.48,-.75],[.48,-.75],[-.50,.6],[.50,.6]])ell(dx,1.85,dz,1.14,1.06,1.45,wool);
    ell(0,1.52,-1.7,.58,.67,.67,wool);
   }
   const headY=1.65-1.10*g,headZ=1.65+.42*g;
   ell(0,1.48-.45*g,1.24,.94,1.05,1.2,wool,.48*g);
   ell(0,headY,headZ,1.05,1.15,1.31,skin,.60*g);
   if(near){
    for(const side of [-1,1])ell(side*.56,headY+.12,headZ-.08,.68,.26,.38,skin);
    ell(0,headY+.39,headZ-.17,.94,.46,.83,wool);
    ell(0,headY-.26,headZ+.43,.75,.49,.63,'#71665d',.5*g);
   }
   for(const dx of [-.65,.65])for(const dz of [-1.03,1.03]){
    const stride=Math.sin(step+(dx*dz>0?0:PI))*.25*speed,[px,pz]=pos(dx,dz+stride);
    const ground=worldHeight(px,pz),lift=near?Math.max(0,Math.sin(step+(dx*dz>0?0:PI)))*.12*s*speed:0;
    const top=y+1.02*s+bob,foot=ground+lift,height=Math.max(.22*s,top-foot);
    r.box(px,foot+height/2,pz,.26*s,height,.28*s,skin,h);
    if(near)r.box(px,foot+.09*s,pz,.35*s,.18*s,.37*s,'#393532',h);
   }
  }
 }
}

export function drawTerrain(r,viewZ,viewX=0,viewY=0,time=0,focusBall=null,brokenWindows=null,orbitView=null,completedTunnels=null,balloonSites=[]){
 const cam=[viewX,viewY,viewZ];
 const drawTree=(x,z,h,seed)=>{
  if(balloonSites.some(p=>Math.hypot(x-p.x,z-p.z)<(p.radius??BALLOON_RADIUS)+6)||!ruralClearForTree(x,z)||valleyCreekAt(x,z))return;
  if(focusBall&&treeObscuresBall(cam,focusBall,x,z,h))r.setLayer?.('ghost');
  const detail=Math.hypot(x-viewX,z-viewZ)<190&&viewY<130;
  if(z>=150&&z<2000)stadiumMiniTree(r,x,z,h,seed,detail);else drawLandscapeTree(r,x,z,h,seed,detail);
  r.setLayer?.('opaque');
 };
 const coverage=terrainCoverage(viewZ,viewY);
 if(viewZ+coverage.ahead>=RURAL_START&&viewZ-coverage.behind<=RURAL_END){
  // The three geometric spans share one continuous world-space material.
  for(const name of ['ruralAsphalt','ruralGravel','ruralDirt'])
   r.add(name,0,0,0,1,1,1,'#364f5c',0,0,0,'wornRoad');
  if(viewZ-coverage.behind<=BRANCH_END_B)r.add('ruralRiver',0,0,0,1,1,1,'#3d9ab4',0,0,0,'water');
  for(const band of RURAL_BANDS)if(band.z1>=viewZ-coverage.behind&&band.z0<=viewZ+coverage.ahead)
   r.add(band.name,0,0,0,1,1,1,terrainBaseColor((band.z0+band.z1)/2),0,0,0,'grass');
 }
 if(viewZ+coverage.ahead>=HIGHLAND_START&&viewZ-coverage.behind<=HIGHLAND_END){
  for(const band of HIGHLAND_BANDS)if(band.z1>=viewZ-coverage.behind&&band.z0<=viewZ+coverage.ahead)r.add(band.name,0,0,0,1,1,1,terrainBaseColor((band.z0+band.z1)/2),0,0,0,'grass');
  if(viewZ+coverage.ahead>=CREEK_START&&viewZ-coverage.behind<=CREEK_END){
   r.add('valleyCreek',0,0,0,1,1,1,'#5897ae',0,0,0,'water');
   if(viewZ+coverage.ahead>=CASCADE_LIP&&viewZ-coverage.behind<=CASCADE_FOOT+25)r.add('valleyCascadeFoam',0,0,0,1,1,1,'#f5fcff',0,0,0,'plain');
  }
 }
 if(viewZ+coverage.ahead>=PINE_GROUND_START&&viewZ-coverage.behind<=PINE_GROUND_END){
  for(const band of PINE_GROUND_BANDS)if(band.z1>=viewZ-coverage.behind&&band.z0<=viewZ+coverage.ahead)
   r.add(band.name,0,0,0,1,1,1,terrainBaseColor((band.z0+band.z1)/2),0,0,0,'grass');
 }
 // The underlying flat terrain stays below the new mesh; never raise a
 // whole 600 m band into the river just because its centre is on a hill.
 const baseHeight=(x,z)=>z>VALLEY_START&&z<VALLEY_END||z>=HIGHLAND_START&&z<=HIGHLAND_END?0:worldHeight(x,z);
 const start=Math.max(0,Math.floor((viewZ-coverage.behind)/200)-1);
 const end=Math.floor((viewZ+coverage.ahead)/200)+1;
 // Una sola capa verde de seguridad debajo de todas las calles y edificios:
 // nunca debe verse el color cian del framebuffer como si fuera suelo.
 // Do not let the emergency flat underlay cover the real lowered lake.
 const lakeInView=viewZ+coverage.ahead>=CASCADE_LIP&&viewZ-coverage.behind<=CREEK_END;
 r.field(WORLD_CENTER_X,lakeInView?LAKE_Y-2:-.60,viewZ+500,WORLD_WIDTH,9000,terrainBaseColor(viewZ),0,'grass');
 for(let chunk=start;chunk<=end;chunk++){
   const mid=chunk*200+100;
   if(mid>0){
    const h=worldHeight(WORLD_CENTER_X,mid);
    for(let band=0;band<4;band++){
     const zz=chunk*200+band*50+25;
     const urbanBand=chunk*4+band;
     if(urbanBand>=URBAN_FIRST&&urbanBand<=URBAN_LAST&&(Math.abs(zz-viewZ)<=coverage.detail+25||(focusBall&&Math.abs(zz-focusBall.z)<=coverage.detail+25))){
      for(const p of urbanGroundTiles(urbanBand))r.field(p.x,-.18,p.z,p.w,p.d,miniatureUrbanGround(neighborhoodGroundColor(p.color,p.material,p.z),p.material,p.z),0,p.material);
      }else{
      const bandRect={x0:WORLD_CENTER_X-WORLD_HALF_WIDTH,x1:WORLD_CENTER_X+WORLD_HALF_WIDTH,z0:zz-25,z1:zz+25};
      let pieces=[bandRect];
      for(const c of ROAD_CENTERS)pieces=pieces.flatMap(p=>subtractRect(p,{...bandRect,z0:c-14,z1:c+14}));
      // The mesh owns this entire stretch. Flat bands cannot overlap it.
      pieces=pieces.flatMap(p=>subtractRect(p,{...bandRect,z0:RURAL_START,z1:PINE_GROUND_END}));
      for(const p of pieces){const mz=(p.z0+p.z1)/2;
       r.field(WORLD_CENTER_X,baseHeight(WORLD_CENTER_X,mz)-.18,mz,2*worldHalfWidthAt(p.z1),p.z1-p.z0,mz<150?stadiumGroundColor(mz):miniatureUrbanGround(neighborhoodGroundColor(terrainBaseColor(mz),groundVisualMaterial(mz),mz),groundVisualMaterial(mz),mz),0,groundVisualMaterial(mz));
      }
     }
    }
    // Cerca de la cámara, el césped alterna tierra seca y solares pavimentados.
    // Pocas parcelas grandes: más legibles que cientos de puntitos con shimmer.
    if(Math.abs(mid-viewZ)<coverage.detail+320 && !riverAt(mid)){
     if(chunk>=9)for(const p of terrainParcels(chunk)){
      const rect=bounds(p);let pieces=[rect];
      for(const c of ROAD_CENTERS)pieces=pieces.flatMap(q=>subtractRect(q,{...rect,z0:c-14,z1:c+14}));
      pieces=pieces.flatMap(q=>subtractRect(q,{...rect,z0:VALLEY_START,z1:VALLEY_END}));
      // Rectangular decorative fields cannot protrude through the curved asphalt.
      pieces=pieces.filter(q=>!ruralRoadOverlaps(q.x0,q.x1,q.z0,q.z1,SHOULDER_CLEARANCE));
      pieces=pieces.flatMap(q=>subtractRect(q,{...rect,z0:RURAL_START,z1:PINE_GROUND_END}));
      for(const q of pieces){const mz=(q.z0+q.z1)/2;r.field((q.x0+q.x1)/2,worldHeight(WORLD_CENTER_X,mz)+p.offset,mz,q.x1-q.x0,q.z1-q.z0,p.color,0,p.material);}
     }
     else if(chunk===0)for(const p of terrainParcels(chunk)){
      const clipped=intersection(bounds(p),{x0:WORLD_CENTER_X-WORLD_HALF_WIDTH,x1:WORLD_CENTER_X+WORLD_HALF_WIDTH,z0:0,z1:150});
      if(clipped)r.field((clipped.x0+clipped.x1)/2,h+p.offset,(clipped.z0+clipped.z1)/2,clipped.x1-clipped.x0,clipped.z1-clipped.z0,p.color,0,p.material);
     }
    }
   }
   // One continuous mesh per material, shared with the physical terrain.
   if(chunk===Math.floor(RIVER_CENTER/200)){
    r.add('riverValley',0,0,0,1,1,1,'#88b34c',0,0,0,'grass');
    r.add('riverShore',0,0,0,1,1,1,'#c7ab78',0,0,0,'dirt');
    r.add('riverWater',0,0,0,1,1,1,'#38a9c5',0,0,0,'water');
   }
   if(Math.abs(mid-viewZ)>coverage.detail+160){
    if(chunk>0&&roadAt(chunk*200+65))road(r,WORLD_CENTER_X,chunk*200+65,WORLD_WIDTH,28);
    continue;
   }
   if(chunk===Math.floor(RIVER_CENTER/200)){
    for(let i=0;i<4;i++){
     const x=WORLD_CENTER_X-250+i*82+Math.sin(time*.32+i)*16,channels=riverChannels(x);if(!channels.length)continue;
     const [a,b]=channels[0],z=a+(b-a)*(.30+i*.12),dir=i%2?-1:1;
     r.setMaterial?.('plain');
     const hull=i%2?'#d54d37':'#2e79ad';
     r.add('ball',x,.45,z,14,1.7,5.4,hull);
     r.box(x,.95,z,11,.28,4.2,'#fff0d9');
     r.box(x+dir*3,1.10,z,3.3,.25,3.25,'#d9b780');
     r.box(x-dir*1.8,1.9,z,4.5,1.7,3.5,'#f4f0dd');
     for(const side of [-1,1])for(let q=-1;q<=1;q++)
      r.box(x-dir*1.8+q*1.05,2.25,z+side*1.76,.86,.75,.08,'#365c75');
     r.box(x-dir*1.8,2.85,z,5,.24,3.9,hull);
     r.pole(x-dir*3,3.7,z,.10,2.2,'#e8e8d8');
     r.box(x-dir*3+.55,4.53,z,1.15,.66,.08,i%2?'#e7b53c':'#d34a3c');
     for(let k=0;k<3;k++){const wx=x-dir*(9+k*3.5);r.add('ball',wx,.045,z,3.5,.025,1.2+k*.8,'#85c6d1');}
    }
   }
   if(chunk>0&&roadAt(chunk*200+65)){road(r,WORLD_CENTER_X,chunk*200+65,WORLD_WIDTH,28);for(let x=WORLD_CENTER_X-WORLD_HALF_WIDTH+8;x<WORLD_CENTER_X+WORLD_HALF_WIDTH-7;x+=32)r.box(x,.16,chunk*200+65,13,.06,1.5,'#f5cf92');
    // Los coches 3D se dibujan después del terreno y comparten su prueba de profundidad.
   }
 }
 if(viewZ<2800){const lo=Math.max(0,Math.floor((viewZ-400-270)/60)),hi=Math.min(24,Math.floor((viewZ+400-270)/60));for(let j=lo;j<=hi;j++){const z=270+j*60;if(riverAt(z)||roadAt(z))continue;for(let i=-4;i<=4;i++){const x=i*60;if(Math.abs(x-viewX)>450)continue;const n=i*11+j*191;const lod=Math.abs(z-viewZ)>210?2:1;const b=buildingAt(i,j);
 if(!b){
  if(civicSpace(i,j)==='plaza'||civicSpace(i,j)==='vacant')continue;
  if(urbanClear(z,4,2)&&!pavedGroundAt(x,z))drawTree(x,z,8+rand(n+5)*6,n);
  if(urbanClear(z+12,4,2)&&!pavedGroundAt(x+15,z+12))drawTree(x+15,z+12,5+rand(n+7)*6,n+32);
 }
 else city(r,b.x,b.z,i,j,lod,buildingObscuresBall(cam,focusBall,b),brokenWindows,focusBall,cam);}}}
 // Sparse irregular clumps, never a row of equally spaced spheres.
 if(Math.abs(viewZ-RURAL_END)<coverage.detail+140){
  r.setMaterial?.('plain');
  for(let lane=0;lane<2;lane++)for(const side of [-1,1])for(let group=0;group<2;group++){
   const seed=lane*101+side*23+group*47;
   const z0=RURAL_TAPER_START+32+group*49+rand(seed,81)*14;
   for(let k=0;k<3;k++){
    const z=z0+(rand(seed,k+12)-.5)*17,edges=ruralLaneBounds(z,lane);
    const x=edges[side<0?0:1]+side*(8+rand(seed,k+26)*13);
    if(ruralLaneAt(x,z)||!ruralClearForTree(x,z)||ruralBranchAt(x,z))continue;
    const y=worldHeight(x,z),size=1.6+rand(seed,k+42)*2.8;
    r.add('ball',x,y+size*.22,z,size*1.35,size*.54,size*.88,choose(seed+k,['#52793e','#72964d','#608746']));
    r.add('ball',x+side*size*.24,y+size*.33,z-.5,size*.72,size*.48,size*.67,'#82a45b');
   }
  }
  r.setMaterial?.('plain');
 }
 drawDryDecor(r,viewZ,viewX,coverage.detail);
 if(viewZ>1800&&viewZ<5700){let startJ=Math.max(0,Math.floor((viewZ-500-1900)/70)),endJ=Math.floor((viewZ+500-1900)/70);for(let j=startJ;j<=endJ;j++){const z=1900+j*70;if(z>5200)continue;for(let i=-3;i<=3;i++){const x=i*80+(rand(i*13,j*7)-.5)*48,zz=z+(rand(i*17,j*11)-.5)*40;const y=worldHeight(x,zz);if(ruralLaneAt(x,zz)||riverAt(zz,x)||roadAt(zz)||wetAreaAt(x,zz))continue;if(rand(i,j)>.28)drawTree(x,zz,zz>3600?12:8,i*99+j);
 if(zz>HIGHLAND_END&&rand(i*31,j*19)>.87&&!ruralRoadOverlaps(x-19,x+19,zz-16,zz+16,2)){
  if(focusBall&&treeObscuresBall(cam,focusBall,x,z,32))r.setLayer?.('ghost');
  r.add('ball',x,y-1,zz,38,14,32,'#879a74');r.setLayer?.('opaque');
 }}}}
 for(const [cx,cz,sheep] of [[-88,3720,false],[-75,4660,false]])if(Math.abs(cz-viewZ)<coverage.detail){
  for(let i=0;i<6;i++){const x=cx+(rand(i,cz)-.5)*45,z=cz+(rand(i+8,cz)-.5)*36;if(valleyCreekAt(x,z)||!ruralClearForTree(x,z))continue;const y=worldHeight(x,z),s=sheep?.65:1,col=sheep?'#e7e2d5':'#ece9e1';
   r.setMaterial?.('plain');r.add('ball',x,y+1.5*s,z,2.1*s,1.8*s,3.8*s,col);r.add('ball',x,y+1.65*s,z+1.95*s,1.4*s,1.3*s,1.5*s,sheep?'#6b6258':'#3c3836');
   for(const dx of [-.65,.65])for(const dz of [-1.1,1.1])r.box(x+dx*s,y+.55*s,z+dz*s,.25*s,1.1*s,.27*s,'#5b514a');
   if(!sheep)r.add('ball',x+.85,y+1.7,z-.5,.30,1.2,1.5,'#3c3836');
  }
 }
 drawSheepFlocks(r,viewX,viewZ,viewY,time,coverage.detail);
 if(Math.abs(viewZ-FOUNTAIN.z)<coverage.detail+160){drawFountain(r,time);drawChampionStatue(r);}
 drawFarBiomeProps(r,viewZ,viewY,focusBall,drawTree,time,viewX);
 drawSideBoundaries(r,viewZ,viewY,orbitView,completedTunnels,viewX);
 // Una vista al horizonte no tiene por qué cargar el mundo completo.
}
function sky(r,camZ,camX,camY){if(camY>240) return;for(let i=0;i<11;i++){const z=camZ-230+((i*107+700)%900),x=camX+((i*193)%800)-400,y=100+(i%4)*22;const a=12+(i%3)*8;r.ball(x,y,z,a,'#f5faff');r.ball(x+10,y+3,z-3,a*.72,'#ffffff');r.ball(x-12,y-2,z+2,a*.85,'#e7f6ff')}}
// Miniature stadium: visual geometry only. Existing fence/container colliders
// and pitch dimensions are unchanged. Keep all accents on existing surfaces.
function stadiumGroundColor(z){
 const t=Math.max(0,Math.min(1,(150-z)/35));
 return mixColors(terrainBaseColor(z),'#79ad3e',t);
}
function stadiumMiniTree(r,x,z,h,seed,detail){
 const base=worldHeight(x,z),turn=rand(seed,24)*.22-.11;
 const colors=['#28652d','#398b32','#55a23a','#77bd43'];
 r.setMaterial?.('plain');
 r.add('ball',x,base+.022,z,h*.65,.045,h*.56,'#4e7e34');
 r.box(x,base+h*.19,z,h*.13,h*.38,h*.13,'#805332',turn);
 const tiers=detail?4:3;
 for(let k=0;k<tiers;k++){
  const t=k/(tiers-1),w=h*(.55-.40*t),y=base+h*(.38+.53*t);
  r.box(x,y,z,w,h*(detail?.23:.31),w,colors[Math.min(3,Math.round(t*3))],turn);
 }
}
export function drawStadium(r,cam=[0,20,0],save=null){
 const near=(x,z)=>Math.hypot(x-cam[0],z-cam[2])<235&&cam[1]<170;
 // Exact original footprint and elevations, with a warmer miniature palette.
 r.field(0,-.02,38,285,290,'#448e60');
 r.field(0,-.01,21.5,285,257,'#75ae40');
 for(let i=0;i<11;i++){
  const z=-40+i*24;
  r.field(0,.15,z,285,11,z+5.5<=150?(i%2?'#8ec34e':'#82b847'):(i%2?'#559e70':'#4c9368'));
 }
 // Low-frequency lawn bands, not dense tiles that shimmer on phones.
 // The existing stripe planes remain above these accents.
 for(let z=-100;z<150;z+=24){
  const end=Math.min(150,z+24);
  for(const side of [-1,1])r.field(side*111,.012,(z+end)/2,58,end-z,(Math.floor((z+100)/24)%2)?'#83b547':'#78ad40');
 }

 r.field(0,.13,18,54,54,'#be8145',PI/4,'dirt');r.field(0,.16,18,43,43,'#e1ac68',PI/4,'dirt');r.field(0,.19,18,29,29,'#83ba48',PI/4,'grass');
 line(r,0,0,29,25,.21,.35,'#f5f0d6');line(r,0,0,-29,25,.21,.35,'#f5f0d6');line(r,29,25,0,50,.21,.28,'#f5f0d6');line(r,-29,25,0,50,.21,.28,'#f5f0d6');
 for(const [x,z] of [[0,0],[29,25],[-29,25],[0,50]])r.box(x,.26,z,2,.11,2,'#f9faf4',PI/4);
 r.setMaterial?.('dirt');r.pole(0,.6,21,4,1.1,'#be865a');r.setMaterial?.('plain');r.field(0,.75,21,2.2,1,'#f6f3e8');
 // Vallas siempre sólidas: nunca participan en la pasada de obstáculos fantasma.
 r.setLayer?.('solid');
 for(const part of stadiumFenceParts()){
  if(part.kind==='stadium-fence-post')r.pole(part.x,part.y,part.z,part.w/2,part.h,part.color);
  else r.box(part.x,part.y,part.z,part.w,part.h,part.d,part.color,part.yaw);
 }
 r.setLayer?.('solid');
 // Contenedores: exactamente los mismos prismas en escena y colisiones.
 for(const container of stadiumContainers())for(const part of stadiumContainerParts()){
  r.setMaterial?.('plain');
  r.box(container.x,part.y,container.z,part.w,part.h,part.d,part.color,container.yaw);
  if(part.kind==='stadium-container-body'&&near(container.x,container.z)){
   // Thin painted ribs, inside the existing collider to within paint thickness.
   const co=Math.cos(container.yaw),si=Math.sin(container.yaw);
   for(const side of [-1,1])for(let k=-2;k<=2;k++){
    const u=k*2.35,v=side*(part.d/2+.012);
    r.box(container.x+co*u+si*v,part.y,container.z-si*u+co*v,.19,part.h*.87,.036,'#6b96a3',container.yaw);
   }
  }
 }
 r.setLayer?.('opaque');r.setMaterial?.('plain');
 // Stepped red-and-ivory miniature grandstands on their existing footprint.
 for(let k=0;k<7;k++)for(const side of [-1,1]){
  const x=side*(18+k*8),z=-32-k*5,y=4+k*.9,h=7+k*1.8,yaw=side*-.28;
  const co=Math.cos(yaw),si=Math.sin(yaw),top=8.1+k*1.8;
  const local=(u,v)=>[x+co*u+si*v,z-si*u+co*v];
  const box=(u,yy,v,w,hh,d,color)=>{const [xx,zz]=local(u,v);r.box(xx,yy,zz,w,hh,d,color,yaw);};
  r.field(x,.025,z,9,17,'#557e34',yaw);
  // Four real ascending terraces, facing the diamond (+Z). Their
  // footprint stays within the former body; no new obstacle is added.
  const bottom=y-h/2,crest=top+.35,plinth=h*.30;
  box(0,bottom+plinth/2,0,7,plinth,15,'#d7d4c3');
  const rows=near(x,z)?4:2;
  for(let j=0;j<rows;j++){
   const depth=15/rows,center=7.5-depth*(j+.5);
   const upper=bottom+plinth+(crest-bottom-plinth)*(j+1)/rows;
   const bodyHeight=upper-bottom-plinth;
   const masonry=bodyHeight-.36;
   box(0,bottom+plinth+masonry/2,center,7,masonry,depth,'#e7e1d3');
   if(rows===4){
    for(const u of [-1.70,1.70])box(u,upper-.18,center,2.56,.36,depth-.24,j%2?'#dc343c':'#bd2330');
   }else box(0,upper-.18,center,6.1,.36,depth-.24,j%2?'#dc343c':'#bd2330');
   if(rows===4){
    // Pale nosing and a darker inset aisle give the rows visible relief.
    for(const u of [-1.70,1.70])box(u,upper-.065,center+depth/2-.14,2.56,.16,.20,'#ffb3a0');
    for(const u of [-3.23,3.23])box(u,upper-.20,center,.46,.40,depth,'#f8f2e7');
    box(0,upper-.18,center,.68,.36,depth-.30,'#a5aaa2');
   }
  }
 }
 // Solid scoreboard, with its record and per-shot tip in the actual screen plane.
 r.setLayer?.('solid');
 for(const p of STADIUM_SCOREBOARD)r.box(p.x,p.y,p.z,p.w,p.h,p.d,p.color);
 if(save&&near(-87,108)){
  // Render only the face visible from the camera, with independent orientation.
  if(cam[2]<106.38||cam[2]>109.62){
   for(const glyph of scoreboardText(save,cam[2]<106.38))r.box(...glyph);
  }
 }
 r.setLayer?.('opaque');
 // Focos.
 for(const [x,z] of [[-116,32],[116,32],[-75,-65],[75,-65]]){
  r.pole(x,18,z,1.35,36,'#d5ddda');r.box(x,36,z,13,4,3,'#eae6d8');
  r.box(x,36,z-1.51,12.2,3.5,.12,'#5b6d6c');
  for(let d=-1;d<=1;d++)r.box(x+d*4,36,z-1.64,3.3,2.75,.15,'#fff6d0');
 }
 // Stadium-owned perimeter trees transition into the existing neighborhood.
 for(let i=-7;i<8;i++){if(i===0)continue;const x=i*35,z=150+Math.abs(i)*7;stadiumMiniTree(r,x,z,7+rand(i)*5,i,near(x,z));}
 r.setMaterial?.('plain');r.setLayer?.('opaque');
}
// Personalized articulated pitcher: shaved head, salt-and-pepper beard and blue sports sunglasses.
export function drawPitcher(r,pose=pitcherPose()){
 const x=pose.shift||0,z=PITCHER_Z,base=.76+(pose.lift||0)-(pose.phase==='land'?.20:0);
 const side=pose.side||0,reach=pose.reach||0,throwing=pose.throw||0,step=pose.step||0;
 const lean=pose.lean||0,skin='#d9a07e',jersey='#f5f5f2',pants='#e5e9ed',navy='#193a70',trim='#2866a5',leather='#94582e';
 r.setMaterial?.('plain');
 r.add('ball',x,.78,z,2.6,.045,1.65,'#845e41');
 const body=(u,v,w)=>[x+u+lean*Math.max(0,v-1.8),base+v,z+w];
 for(const s of [-1,1]){
  const hip=body(s*.47,2.16,0),knee=body(s*(.52+.38*step),1.23+(s===1?.38*step:0),s===1?-.35*step:.20*step);
  const ankle=body(s*(.64+.30*step),.32+(s===1?.55*step:0),s===1?-.67*step:.28*step);
  limb(r,hip,knee,.39,pants);r.ball(...knee,.70,pants);limb(r,knee,ankle,.31,pants);
  limb(r,[ankle[0],ankle[1]-.05,ankle[2]],[ankle[0],ankle[1]+.39,ankle[2]],.30,navy);
  r.add('ball',ankle[0],ankle[1]-.14,ankle[2]-.24,.82,.39,1.30,navy);
  r.box(ankle[0],ankle[1]-.30,ankle[2]-.24,.70,.10,1.05,'#15202d');
  for(const stud of [-1,1])r.box(ankle[0]+stud*.20,ankle[1]-.36,ankle[2]-.43,.12,.09,.13,'#a6b4c2');
 }
 const waist=body(0,2.32,0),chest=body(0,3.49,.05*throwing);
 r.add('ball',...waist,1.65,.72,1.10,pants);
 r.add('ball',...chest,2.19,2.18,1.44,jersey,0,0,-lean*.30);
 r.box(...body(0,2.37,-.48),1.58,.19,.18,navy);
 r.box(...body(0,2.37,-.60),.30,.20,.10,'#a9b5c2');
 // Jersey front is toward the batter (negative Z).
 for(const s of [-1,1]){
  limb(r,body(s*.19,2.57,-.59),body(s*.30,4.16,-.58),.045,trim);
 }
 for(let i=0;i<4;i++)r.ball(...body(0,2.73+i*.30,-.65),.10,'#9daab8');
 r.box(...body(-.55,3.76,-.60),.36,.33,.07,navy);
 r.box(...body(-.55,3.76,-.65),.18,.18,.05,trim);
 const neck=body(0,4.49,0);r.pole(...neck,.34,.48,skin);
 // Bald cartoon head, full salt-and-pepper beard, blue wraparound glasses.
 const head=body((pose.look||0)*.13,5.13,-.04),[hx,hy,hz]=head;
 r.add('ball',hx,hy,hz,1.91,2.03,1.69,skin);
 r.add('ball',hx,hy+.43,hz-.08,1.68,1.12,1.48,'#e3ad8c');
 r.add('ball',hx,hy-.57,hz-.28,1.74,1.18,1.45,'#777978');
 r.add('ball',hx,hy-.72,hz-.54,1.26,.78,1.03,'#a9a8a1');
 for(const side of [-1,1]){
  r.add('ball',hx+side*.74,hy-.34,hz-.30,.44,.82,.85,'#858582');
  r.add('ball',hx+side*.31,hy-.37,hz-.86,.57,.23,.21,'#575957',0,0,side*.14);
  r.add('ball',hx+side*.86,hy-.03,hz,.28,.45,.31,skin);
  r.add('ball',hx+side*.90,hy-.03,hz-.10,.11,.22,.12,'#b97b65');
  r.add('ball',hx+side*.45,hy+.14,hz-.77,.95,.65,.35,'#1464a1',0,side*.13,0);
  r.add('ball',hx+side*.45,hy+.14,hz-.91,.79,.49,.19,'#101c2b',0,side*.13,0);
  r.add('ball',hx+side*.47,hy+.30,hz-1.00,.51,.075,.035,'#5a8bab',0,side*.13,0);
  limb(r,[hx+side*.84,hy+.18,hz-.70],[hx+side*.93,hy+.16,hz+.16],.062,'#143853');
  for(let i=0;i<5;i++){
   const bx=hx+side*(.16+i*.125),by=hy-.84+i*.058,bz=hz-.94+i*.053;
   limb(r,[bx,by+.10,bz],[bx+side*.035,by-.035,bz+.015],.024,i%2?'#c7c4bd':'#92938f');
  }
 }
 r.add('ball',hx,hy+.18,hz-.91,.30,.13,.15,'#1c5d93');
 r.add('ball',hx,hy-.12,hz-.92,.39,.42,.43,skin);
 r.add('ball',hx,hy-.48,hz-.91,.36,.085,.12,'#7b4e46');
 const gloveSide=1; // Left glove stays on the same hand throughout the animation.
 const glove=body(gloveSide*.57+side*reach*1.30,3.05+reach*(1.35+1.62*(pose.reachHeight||0)),-.86+reach*.63);
 const gloveElbow=body(gloveSide*1.16+side*reach*.13,3.32+reach*.82,-.24);
 const throwingHand=body(-gloveSide*(.57+throwing*1.53+reach*.38),3.08+throwing*.95+reach*.43,-.75-throwing*.95);
 const throwingElbow=body(-gloveSide*1.28,3.38+throwing*.92,-.15);
 for(const [s,elbow,hand] of [[gloveSide,gloveElbow,glove],[-gloveSide,throwingElbow,throwingHand]]){
  const shoulder=body(s*.82,4.01,0);
  const cuff=shoulder.map((v,i)=>v+(elbow[i]-v)*.47);
  limb(r,shoulder,cuff,.46,navy);r.ball(...cuff,.77,navy);
  limb(r,cuff,elbow,.29,skin);limb(r,elbow,hand,.25,skin);
  r.ball(...hand,.53,skin);
 }
 // Open mitt and stitched webbing; reaches but never contacts the simulation.
 r.add('ball',glove[0],glove[1],glove[2]-.19,.98,1.12,.58,leather);
 r.add('ball',glove[0],glove[1]+.10,glove[2]-.46,.70,.75,.13,'#63391f');
 for(let i=0;i<4;i++)r.ball(glove[0]-.30+i*.20,glove[1]+.41,glove[2]-.28,.25,'#b97942');
 for(const s of [-1,1])limb(r,[glove[0]+s*.29,glove[1]-.30,glove[2]-.43],[glove[0]+s*.34,glove[1]+.27,glove[2]-.42],.045,'#e4b37a');
}
// Cilindro orientado entre dos puntos: brazos y bate procedurales de perfil.
function limb(r,a,b,radius,color){
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);
 if(len<1e-5)return;
 const rx=Math.atan2(dz,dy),rz=-Math.asin(Math.max(-1,Math.min(1,dx/len)));
 r.pole((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,radius,len,color,0,rx,rz);
}
export function drawBatter(r,x=-2.3,z=-5,phase=0,batColor='#e7b56e'){
 const p=Math.max(0,Math.min(1,phase)),s=p*p*(3-2*p),skin='#bc815f';
 const shirt='#feaa45',cap='#152e50',pants='#fcf7e8';
 // Postura lateral de bateo: piernas abiertas, rodillas flexionadas y hombros girados.
 r.add('ball',x,.06,z,3.1,.08,2.2,'#285a4b');
 for(const side of [-1,1]){
  const fx=x+side*1.04,fz=z+side*.43;
  limb(r,[x+side*.6,2.03,z],[fx,1.0,fz],.34,pants);
  limb(r,[fx,1.0,fz],[fx+side*.22,.33,fz+.13],.30,pants);
  r.box(fx+side*.30,.24,fz+.33,1.2,.46,1.55,'#1d344e',.25);
 }
 r.box(x,2.5,z,2.35,.33,1.45,'#203c55',.70);
 r.box(x,3.25,z,2.40,2.25,1.55,shirt,.78);
 r.box(x+.83,3.23,z+.18,.21,.8,.75,'#fff0d4',.78);
 r.ball(x,5.03,z,1.90,skin);
 r.add('ball',x,5.70,z,2.06,.43,2.03,cap);
 r.box(x+.72,5.57,z+.58,1.57,.20,1.1,cap,.55);
 // Cara y gorra apuntadas al costado del campo para verse desde la cámara diagonal.
 r.ball(x-.81,5.04,z+.38,.15,'#202638');
 r.ball(x-.87,5.04,z-.26,.12,'#202638');
 r.box(x-.91,4.74,z+.05,.10,.12,.48,'#9d6147');
 const hand=[x+.92-.44*s,4.32-.14*s,z-1.0+1.04*s];
 const leftShoulder=[x-.84,4.03,z+.12],rightShoulder=[x+.90,4.15,z+.26];
 const leftElbow=[x-.15,3.80,z-1.12+.44*s];
 const rightElbow=[x+1.39-.35*s,3.94,z-.48+.58*s];
 limb(r,leftShoulder,leftElbow,.31,skin);limb(r,leftElbow,hand,.28,skin);
 limb(r,rightShoulder,rightElbow,.32,skin);
 limb(r,rightElbow,[hand[0]+.08,hand[1]-.12,hand[2]-.08],.26,skin);
 r.ball(hand[0],hand[1],hand[2],.58,'#e8b588');
 // Bate largo alzado detrás del hombro, visible durante la espera y el golpe.
 const tip=[x+1.5-1.75*s,8.10-3.4*s,z-1.25+5.8*s];
 const shaft=[hand[0]+(tip[0]-hand[0])*.34,
              hand[1]+(tip[1]-hand[1])*.34,
              hand[2]+(tip[2]-hand[2])*.34];
 limb(r,hand,shaft,.18,'#44352d');
 limb(r,shaft,tip,.47,batColor);
 r.ball(hand[0],hand[1],hand[2],.36,'#f3d6a5');
 r.ball(tip[0],tip[1],tip[2],.71,batColor);
 r.box(hand[0],hand[1]-.13,hand[2],.46,.19,.46,'#d8b484');
}
// Posición única para la pelota que lanza el pitcher; la consumen tanto
// el mundo 3D (reserva) como el sprite equipado (WebGL y Canvas).
export function pitcherBallPosition(throwProgress){
 const t=Number(throwProgress);
 if(!Number.isFinite(t)||t<=0||t>=1.26)return null;
 return {x:-4.5*t,y:2.5+.35*Math.sin(Math.min(t,1)*PI),z:20.5-25.4*t};
}
export function drawActors(r,throwProgress=0,swingProgress=0,batColor='#e7b56e',hideBatter=false,hidePitchBall=false,pitchBallColor='#fffefa',pose=pitcherPose({state:'pitching',pitchElapsed:throwProgress,pitchDuration:1}),hidePitcher=false){
 if(!hideBatter)drawBatter(r,-2.3,-5,swingProgress,batColor);
 if(!hidePitcher)drawPitcher(r,pose);
 const ball=pitcherBallPosition(throwProgress);
 if(ball&&!hidePitchBall){
  r.ball(ball.x,ball.y,ball.z,.72,pitchBallColor);
  r.add('ball',ball.x,ball.y,ball.z,.77,.77,.77,pitchBallColor);
 }
}
export function drawBaseball(r,x,y,z,spin=0){
 // Pelota de béisbol inequívoca: esfera blanca suave, costuras rojas y puntadas.
 // Su propia pasada de profundidad mantiene el balón visible tras los obstáculos.
 r.setLayer?.('overlay');
 r.add('baseball',x,y,z,3.35,3.35,3.35,'#fffdf5');
 const radius=1.74,segments=15;
 for(const meridian of [-.83,.83,2.31,3.97]){
  const seam=(theta,offset=0)=>{
   const phi=meridian+.19*Math.sin(theta*2)+offset+spin;
   const st=Math.sin(theta);
   return [x+radius*st*Math.cos(phi),y+radius*Math.cos(theta),z+radius*st*Math.sin(phi)];
  };
  let prev=seam(.2);
  for(let i=1;i<=segments;i++){
   const theta=.2+(Math.PI-.4)*i/segments,next=seam(theta);
   limb(r,prev,next,.068,'#b52f38');prev=next;
  }
  for(let i=2;i<=segments-2;i+=2){
   const theta=.2+(Math.PI-.4)*i/segments;
   limb(r,seam(theta,-.105),seam(theta,.105),.050,'#df4549');
  }
 }
 r.setLayer?.('opaque');
}
// A rare, cosmetic assist at the end of a shot. The nearest physical portal
// determines eligibility; a green portal never triggers a squirrel.
export const SQUIRREL_RADIUS=30,SQUIRREL_CHANCE=.33,SQUIRREL_MAX_ELIGIBLE_ATTEMPTS=10;
export function squirrelTunnelMouth(roadZ,side){
 return {id:tunnelId(roadZ,side),roadZ,side,edge:WORLD_CENTER_X+side*WORLD_HALF_WIDTH};
}
export function squirrelZonePoints(roadZ,side,segments=36){
 const {edge}=squirrelTunnelMouth(roadZ,side);
 return Array.from({length:segments+1},(_,i)=>{
  const angle=-Math.PI/2+Math.PI*i/segments;
  const x=edge-side*SQUIRREL_RADIUS*Math.cos(angle),z=roadZ+SQUIRREL_RADIUS*Math.sin(angle);
  return {x,z,y:groundAt(x,z).y+.20};
 });
}
export function drawTunnelSquirrelZone(r,roadZ,side){
 const pts=squirrelZonePoints(roadZ,side);
 r.setLayer?.('opaque');r.setMaterial?.('plain');
 for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,run=Math.hypot(dx,dz);
  r.box((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,.72,.10,Math.hypot(run,dy)+.06,'#ffb82e',Math.atan2(dx,dz),-Math.atan2(dy,run),0,'plain');
 }
}
export function inspectTunnelSquirrel(ball,completed=[]){
 if(!ball||![ball.x,ball.y,ball.z].every(Number.isFinite))return {eligible:false,reason:'invalid',distance:null};
 let nearest=null;
 for(const roadZ of ROAD_CENTERS)for(const side of [-1,1]){
  const mouth=squirrelTunnelMouth(roadZ,side),distance=Math.hypot(ball.x-mouth.edge,ball.z-roadZ);
  if(!nearest||distance<nearest.distance)nearest={...mouth,distance};
 }
 const status=(reason,eligible=false)=>({...nearest,eligible,reason});
 if(ball.tunnelEntry)return status('direct');
 if(!nearest||nearest.distance>SQUIRREL_RADIUS)return status('outside');
 if(completed.includes(nearest.id))return status('completed');
 const land=groundAt(ball.x,ball.z);
 if(ball.waterState||['water','swamp','puddle'].includes(land.type))return status('water');
 if(ball.shapeRest||Math.abs(ball.y-1.45-land.y)>.15)return status('not-ground');
 const {edge,side,roadZ}=nearest,inside={x:edge-side*1.6,y:1.45,z:roadZ},end={x:ball.x,y:ball.y,z:ball.z};
 for(let i=0;i<=Math.ceil(nearest.distance);i++){
  const t=i/Math.max(1,Math.ceil(nearest.distance)),x=inside.x+(end.x-inside.x)*t,z=inside.z+(end.z-inside.z)*t;
  const ground=groundAt(x,z),p={x,y:ground.y+1.45,z};
  if(['water','swamp','puddle'].includes(ground.type))return status('path-water');
  if(Math.abs(surfaceBelowBall(p).y-ground.y)>.12)return status('blocked');
 }
 if(traceBuildingCollision(inside,end,.8)||traceFarSolidCollision(inside,end,.8)||traceChampionStatueCollision(inside,end,.8)||traceFountainCollision(inside,end,.8))return status('blocked');
 return status('eligible',true);
}
export function planTunnelSquirrel(ball,completed=[],random=Math.random,report=()=>{}){
 const check=inspectTunnelSquirrel(ball,completed);
 if(!check.eligible){report(check);return null;}
 if(!(random()<SQUIRREL_CHANCE)){report({...check,reason:'miss'});return null;}
 report({...check,reason:'found'});
 const {edge,side,roadZ}=check,portal={x:edge+side*2,y:1.45,z:roadZ},end={x:ball.x,y:ball.y,z:ball.z};
 const length=Math.hypot(portal.x-end.x,portal.z-end.z);
 const approach=Math.max(.65,length/12),pickup=1.85,carry=Math.max(.8,length/17);
 return {...check,portal,landing:end,elapsed:0,approach,pickup,carry,total:approach+pickup+carry};
}
export function tryTunnelSquirrel(ball,save,random=Math.random,report=()=>{}){
 const misses=Number.isSafeInteger(save?.squirrelMisses)?Math.max(0,Math.min(SQUIRREL_MAX_ELIGIBLE_ATTEMPTS-1,save.squirrelMisses)):0;
 let diagnostic=null;
 const plan=planTunnelSquirrel(ball,save?.completedTunnels||[],()=>{
  const roll=random();return misses>=SQUIRREL_MAX_ELIGIBLE_ATTEMPTS-1?0:roll;
 },check=>{diagnostic=check;});
 if(diagnostic?.eligible&&save)save.squirrelMisses=plan?0:Math.min(SQUIRREL_MAX_ELIGIBLE_ATTEMPTS-1,misses+1);
 if(diagnostic)report({...diagnostic,attempt:diagnostic.eligible?misses+1:null,remaining:diagnostic.eligible&&!plan?SQUIRREL_MAX_ELIGIBLE_ATTEMPTS-misses-1:null});
 return plan;
}
export function squirrelDiagnosticText(d){
 if(!d)return '';
 const distance=Number.isFinite(d.distance)?d.distance.toFixed(1).replace('.',',')+' m':'—';
 const reasons={outside:'FUERA DE 30 M',completed:'TÚNEL VERDE',water:'PELOTA EN AGUA','not-ground':'NO ESTÁ EN EL SUELO','path-water':'CAMINO CON AGUA',blocked:'CAMINO BLOQUEADO',direct:'TÚNEL ALCANZADO',invalid:'POSICIÓN NO VÁLIDA'};
 if(d.reason==='found')return 'ZONA ARDILLA: SÍ · '+distance+' · ¡ARDILLA!';
 if(d.reason==='miss')return 'ZONA ARDILLA: SÍ · '+distance+' · INTENTO '+d.attempt+'/10 · SIN SUERTE';
 return 'ZONA ARDILLA: NO · '+distance+' · '+(reasons[d.reason]||'NO VÁLIDO');
}
// Cinematic sequence: run out, investigate without moving the ball,
 // lift it, turn around and sprint into the real tunnel.
 export function tunnelSquirrelPose(plan,elapsed=plan.elapsed){
 const t=Math.max(0,Math.min(plan.total,elapsed)),a=plan.portal,b=plan.landing;
 const phase=t<plan.approach?'approach':t<plan.approach+plan.pickup?'pickup':'carry';
 const local=t-plan.approach,dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1;
 const fx0=dx/len,fz0=dz/len,stand=Math.max(0,len-2.0);
 const u=phase==='approach'?t/plan.approach:phase==='pickup'?1:1-(local-plan.pickup)/plan.carry;
 const x=a.x+fx0*stand*u,z=a.z+fz0*stand*u,y=groundAt(x,z).y;
 const lift=phase==='approach'?0:phase==='carry'?1:Math.max(0,Math.min(1,(local-1.20)/.32));
 const turn=phase==='carry'?Math.PI:Math.PI*Math.max(0,Math.min(1,(local-1.55)/.30));
 const fx=fx0*Math.cos(turn)-fz0*Math.sin(turn),fz=fx0*Math.sin(turn)+fz0*Math.cos(turn);
 const stage=phase==='approach'?'run':phase==='carry'?'escape':local<.22?'alert':local<1.12?'sniff':local<1.45?'reach':local<1.55?'grab':'turn';
 const ball=lift===0?{...b}:{x:b.x+(x+fx*1.25-b.x)*lift,y:b.y+(y+2.35-b.y)*lift,z:b.z+(z+fz*1.25-b.z)*lift};
 return {x,z,y,fx,fz,phase,stage,lift,clock:t,local,done:t>=plan.total,ball,portal:plan.portal,edge:plan.edge,side:plan.side};
 }
 export function drawTunnelSquirrel(r,pose){
 if(!pose||pose.done)return;
 // Volumetric russet squirrel: articulated legs, paws, snout, ears and
 // a tall curled bushy tail. The equipped ball remains the real game sprite.
 const {fx,fz,phase,lift,clock}=pose,rx=fz,rz=-fx;
 const gait=phase==='pickup'?0:Math.sin(clock*20);
 const offset=0;
 const x=pose.x+fx*offset,z=pose.z+fz*offset,y=groundAt(x,z).y+Math.abs(gait)*.16;
 const angle=Math.atan2(fx,fz),fur='#a7592c',light='#db9555',dark='#743d25',cream='#f1d1a2';
 const part=(f,h,side,w,hh,d,color)=>r.add('ball',x+fx*f+rx*side,y+h,z+fz*f+rz*side,w,hh,d,color,angle);
 r.setLayer?.('solid');r.setMaterial?.('plain');
 part(-.32,1.35,0,1.52,1.85,2.1,fur);
 part(.29,1.48,0,1.05,1.52,1.0,cream);
 part(.66,2.23,0,1.35,1.32,1.4,light);
 part(1.19,2.03,0,.79,.64,.77,cream);
 part(1.56,2.18,0,.27,.25,.25,'#392820');
 for(const side of [-1,1]){
  part(.48,2.99,side*.4,.39,.86,.43,fur);
  part(.56,3.04,side*.4,.22,.52,.25,'#dc9c7c');
  part(.94,2.38,side*.51,.20,.25,.20,'#251d18');
  part(1.00,2.43,side*.54,.075,.075,.075,'#fff5db');
  const step=gait*side*.35;
  part(-.53+step,.43,side*.53,.52,.82,.86,dark);
  part(.56-step,lift>0?1.85:.47,side*.55,.36,.78,.62,light);
 }
 // Overlapping tapered segments make a curved three-dimensional fluffy tail.
 for(let i=0;i<8;i++){
  const u=i/7,back=-1.05-1.6*Math.sin(u*Math.PI*.85),h=1.1+3.0*Math.sin(u*Math.PI*.66);
  const width=1.08+Math.sin(u*Math.PI)*.52-u*.45;
  part(back,h,.16*Math.sin(clock*5+u*2),width,1.38,width*1.04,i%3===0?dark:fur);
 }
 r.setLayer?.('opaque');
}
const balloonSiteCache=new Map();
export function balloonLaunchSites(radius=BALLOON_RADIUS){
 if(balloonSiteCache.has(radius))return balloonSiteCache.get(radius);
 const clearance=radius+6;
 const sites=[],compatible=['port','hills','valley','pines','desert','tundra'],propCache=new Map();
 const propsAt=j=>{if(!propCache.has(j))propCache.set(j,farSolidProps(j));return propCache.get(j);};
 // Search the finer grid only if the preferred near-centre positions are blocked.
 const preferred=i=>[(-1)**i*45,-((-1)**i)*45,0,(-1)**i*75,-((-1)**i)*75,110,-110,145,-145,175,-175,205,-205,235,-235,260,-260];
 const extra=Array.from({length:80},(_,i)=>(i+1)*5).flatMap(x=>[x,-x]);
 const biomes=BIOMES.filter(b=>compatible.includes(b.id));
 const placeSite=(biome,i,fraction)=>{
  const nominal=biome.start+(biome.end-biome.start)*fraction;
  let selected=null;
  for(const fine of [false,true]){
  if(selected)break;
  const xs=fine?[...new Set([...preferred(i),...extra])]:preferred(i);
  for(let dz=0;dz<=(fine?Math.min(1200,biome.end-biome.start):300)&&!selected;dz+=fine?5:10)for(const sign of [1,-1]){
   const z=Math.round(nominal+sign*dz),margin=Math.max(35,radius+3);if(z<biome.start+margin||z>biome.end-margin||ROAD_CENTERS.some(c=>Math.abs(c-z)<radius+17))continue;
   for(const x of xs){
    if(Math.abs(x-WORLD_CENTER_X)+clearance>worldHalfWidthAt(z-radius-3))continue;
    if(sites.some(s=>Math.hypot(x-s.x,z-s.z)<Math.max(65,2*radius+8))||ruralRoadOverlaps(x-clearance,x+clearance,z-clearance,z+clearance,3)||ruralBranchOverlaps(x-clearance,x+clearance,z-clearance,z+clearance,3)||drySites.some(q=>ruralOverlaps(q,x,z,clearance*2,clearance*2,5)))continue;
    const g=groundAt(x,z);if(!['grass','sand','snow'].includes(g.type))continue;
    let valid=true;
    for(let k=0;k<16;k++){
     const a=k*Math.PI/8,xx=x+Math.cos(a)*(radius+3),zz=z+Math.sin(a)*(radius+3),gg=groundAt(xx,zz);
     if(gg.type!==g.type||Math.abs(gg.y-g.y)>2.0){valid=false;break;}
    }
    if(!valid)continue;
    // Check the whole capture disk, not just the outer ring, before exposing a larger zone.
    for(let d=5;d<=radius+1e-8&&valid;d+=5)for(let k=0;k<32;k++){
     const a=k*Math.PI/16,xx=x+Math.cos(a)*d,zz=z+Math.sin(a)*d,gg=groundAt(xx,zz);
     if(gg.type!==g.type||Math.abs(gg.y-g.y)>2.0){valid=false;break;}
    }
    if(!valid)continue;
    const props=[];for(let j=Math.floor((z-radius-35)/40);j<=Math.floor((z+radius+35)/40);j++)props.push(...propsAt(j));
    // True distance to the rotated collision footprint, including the safety margin.
    if(props.some(q=>{const p=farLocal(q,{x,z,y:g.y});return Math.hypot(Math.max(0,Math.abs(p.x)-q.w/2),Math.max(0,Math.abs(p.z)-q.d/2))<radius+7;}))continue;
    if(z<1800){for(let d=0;d<=radius&&valid;d+=5)for(let k=0;k<32;k++){
     const a=k*Math.PI/16,xx=x+Math.cos(a)*d,zz=z+Math.sin(a)*d,gg=groundAt(xx,zz);
     if(surfaceBelowBall({x:xx,y:gg.y+100,z:zz}).y>gg.y+.1){valid=false;break;}
    }if(!valid)continue;}
    selected={id:biome.id+'-'+i,biome:biome.id,x,y:g.y,z,radius};break;
   }
   if(selected)break;
  }
  }
  if(selected)sites.push(Object.freeze(selected));
 };
 // Target five sites per biome. If a tight biome cannot safely fit its full
 // quota, redistribute its missing sites to other clear terrain, prioritising
 // the earlier biomes instead of silently lowering the total encounter count.
 for(const biome of biomes)for(let i=0;i<5;i++)placeSite(biome,i,[.20,.50,.80,.35,.65][i]);
 for(const [j,fraction] of [.10,.90,.27,.43,.57,.73,.15,.85].entries()){
  if(sites.length>=30)break;
  for(const biome of biomes){if(sites.length>=30)break;placeSite(biome,5+j,fraction);}
 }
 const result=Object.freeze(sites);balloonSiteCache.set(radius,result);return result;
}
export function drawBalloonZone(r,site){
 const pts=balloonZonePoints(site,groundAt);
 r.setLayer?.('opaque');r.setMaterial?.('plain');
 for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,run=Math.hypot(dx,dz);
  r.box((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,.48,.10,Math.hypot(run,dy)+.05,'#ffb82e',Math.atan2(dx,dz),-Math.atan2(dy,run),0,'plain');
 }
}
export function drawWorld(r,cam,game){
 const z=cam[2],x=cam[0];r.fogDistance=cam[1]>250?1300:540;r.begin();
 if(!game.worldStudio)sky(r,z,x,cam[1]);
 if(!game.worldStudio&&game.state!=='menu'&&!game.sprites?.images?.gull)drawGulls(r,cam,game);
 drawTerrain(r,z,x,game.worldStudio?200:cam[1],game.clock||0,(['flight','landing','rest'].includes(game.state)||game.state==='orbit')?game.ball:null,game.brokenWindows,!game.worldStudio&&game.ball&&!game.ball.tunnelEntry&&['orbit','rest'].includes(game.state)?{cam,ball:game.ball}:null,game.worldStudio?null:game.save?.completedTunnels||[],game.balloonSites||[]);
 if(!game.worldStudio&&game.state!=='menu'&&!game.ball?.balloonUsed)for(const site of game.balloonSites||[])if(Math.abs(site.z-z)<650&&Math.abs(site.x-x)<420)drawBalloonZone(r,site);
 if(!game.worldStudio)drawFrozenWater(r,game.ball,cam);
 if(game.state==='squirrel'&&game.ball?.squirrelPlan&&!game.sprites?.images?.squirrel)drawTunnelSquirrel(r,tunnelSquirrelPose(game.ball.squirrelPlan));
 if(!game.worldStudio&&!game.save?.reducedEffects)game.impactFX?.drawGlassShards?.(r,cam);
 // Tráfico volumétrico: misma matriz, misma profundidad, 4 ruedas por coche.
 if(game.state!=='menu')drawProceduralTraffic(r,visibleRoadTraffic(z,game.clock||0,410),cam);if(z<460&&(game.worldStudio||cam[1]<340)){drawStadium(r,cam,game.worldStudio?null:game.save);if(!game.worldStudio){if(game.state==='flight'&&game.launchView)drawActors(r,(game.pitchElapsed||0)/(game.pitchDuration||1.52),game.swing||0,game.batColor,!!game.spriteReady,true,game.ballStyleColor||'#fffefa',pitcherPose(game),!!(game.sprites?.images?.pitcher&&game.sprites?.ctx));
 else if(game.state!=='flight'&&game.state!=='landing'&&game.state!=='orbit'&&game.state!=='squirrel'&&game.state!=='balloon'&&!(game.state==='rest'&&game.ball))drawActors(r,(game.pitchElapsed||0)/(game.pitchDuration||1.52),game.swing||0,game.batColor,!!game.spriteReady,
  !!(game.sprites?.ballLoaded&&game.sprites?.ctx),game.ballStyleColor||'#fffefa',pitcherPose(game),!!(game.sprites?.images?.pitcher&&game.sprites?.ctx));
 else if(!(game.sprites?.images?.pitcher&&game.sprites?.ctx))drawPitcher(r,pitcherPose(game));}
 // El apuntado se dibuja en la brújula del HUD: no hay flechas en el estadio.
 }
 if(game.ball&&['flight','landing','rest'].includes(game.state)||game.ball&&['orbit','squirrel','balloon'].includes(game.state)){const b=game.ball;
  if(!b.tunnelEntry&&!game.sprites?.ballLoaded&&!stadiumContainersObscurePoint(cam,b)&&!stadiumScoreboardObscuresPoint(cam,b)&&!championStatueObscuresPoint(cam,b)&&!farSolidObscuresPoint(cam,b)&&!b.waterState?.submerged)drawBaseball(r,b.x,b.y,b.z,b.spin?.angle||0);
 }
}