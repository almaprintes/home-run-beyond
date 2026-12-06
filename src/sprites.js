import {BALLOON_HEIGHT,balloonPose} from './balloon-event.js?v=0.77.254';
import {shadeBowling} from './bowling-volume.js?v=0.77.109';
import {shadeFootball} from './football-volume.js?v=0.77.104';
import {shadePirateSkull,skullVisibleRadius,skullSupport} from './pirate-skull.js?v=0.77.105';
import {ballShapeProfile} from './ball-shapes.js?v=0.77.254';
import {pitcherPose,PITCHER_Z,PITCH_ARM_SECONDS,PITCH_RELEASE_FRAME_SECONDS} from './pitcher.js?v=0.77.88';
import {pitchBallSpin,rotateQuaternion} from './ball-spin.js?v=0.77.88';
import {drawMomentumArc,drawClassicFocus} from './perfect-focus.js?v=0.77.254';
import {drawCinematicAccents,drawDiscoLight} from './impact-fx.js?v=0.77.254';
import {GULL_ATLAS,GULL_CELL,visibleGulls,gullFrame} from './gulls.js?v=0.77.88';
import {lookAt,perspective,mul4} from './engine.js?v=0.77.254';
import {surfaceBelowBall,riverValleyObscuresPoint,pitcherBallPosition,traceBuildingCollision,stadiumContainersObscurePoint,stadiumScoreboardObscuresPoint,championStatueObscuresPoint,farSolidObscuresPoint,buildingAt,buildingBoxes,tunnelSquirrelPose} from './world.js?v=0.77.254';
import {ballSpriteDiameter,ballShadowOpacity,ballShadowGeometry,ballGroundedScreenY,ballBounceCompression} from './ball-visuals.js?v=0.77.88';
import {COSMETICS,OUTFITS,BALL_STYLES} from './logic.js?v=0.77.254';
import {bakedAssetUrl,equippedAssetPaths,WEAPON_POSES,OUTFIT_WEAPON_POSES,OUTFIT_RENDER_SCALE,OUTFIT_FRAME_LAYOUT} from './baked-assets.js?v=0.77.254';


// Recortes 2.5D tomados de las tres láminas aprobadas. No hay re-render ni
// sustitución por otro personaje: el mismo diseño conserva su silhouette y poses.
export const BATTER_ASSETS=Object.freeze({
 ready:'./assets/batter/ready.webp',
 watch:'./assets/batter/watch.webp',
 loaded:'./assets/batter/loaded.webp',
 contact:'./assets/batter/contact.webp',
 follow:'./assets/batter/follow.webp',
 ball:'./assets/baseball.webp',
 trail:'./assets/swing-trail.webp',
 spark:'./assets/hit-spark.webp',
 gull:GULL_ATLAS,
 squirrel:'./assets/environment/squirrel-premium.webp?v=0.77.254',
 balloon:'./assets/environment/balloon-premium.webp?v=0.77.254'
});

// Six hand-registered, full-body renders from the approved personalized artwork.
// 512px cells; anchors are measured at the planted shoe (or lowest airborne shoe).
export const PITCHER_ATLAS='./assets/pitcher/personal-atlas.webp?v=0.77.88';
export const PITCHER_FRAMES=Object.freeze([
 {x:266,y:500},{x:244,y:494},{x:276,y:501},{x:261,y:489},{x:202,y:459},{x:218,y:492}
]);
export function selectPitcherFrame(game={}){
 if(game.state==='orbit'||game.worldStudio)return null;
 if(['flight','landing','rest'].includes(game.state)&&game.ball){
  const phase=pitcherPose(game).phase;
  return phase==='jump'?4:phase==='land'?5:3;
 }
 if(['pitching','aiming','swinging','whiff'].includes(game.state)){
  const elapsed=game.pitchElapsed||0;
  return elapsed< -PITCH_ARM_SECONDS?0:elapsed<0?1:elapsed<PITCH_RELEASE_FRAME_SECONDS?2:0;
 }
 return 0;
}

export function selectBatterPose({state,pitch=0,aimAngle=0,swingElapsed=0,ball=null,launchView=false,save=null}={}){
 const cricket=save?.equippedOutfit==='cricket';
 const finishPose=cricket&&swingElapsed<.16?'sweep':'follow';
 if(state==='flight'&&launchView)return swingElapsed<.073?'contact':finishPose;
 if(state==='menu'||state==='ready'||state==='rest'&&!ball)return 'ready';
 if(state==='pitching')return pitch>.72?'loaded':pitch>.12?'watch':'ready';
 if(state==='aiming')return 'loaded'; // La flecha se renderiza aparte, con pivote fijo y giro continuo.
 if(state==='swinging'||state==='whiff')return swingElapsed<.073?'contact':swingElapsed<.48?finishPose:'ready';
 return null;
}

// Misma matriz de proyección del motor WebGL. Los sprites forman parte de la
// escena física: sus pies están sobre el home y la pelota sigue sus coordenadas.
export function projectToScreen(camera,target,point,width,height,fov=62){
 const aspect=width/Math.max(1,height);
 const vp=mul4(perspective(fov*Math.PI/180,aspect,.25,2500),lookAt(camera,target));
 const v=[...point,1],p=[];
 for(let row=0;row<4;row++){
  let val=0;for(let col=0;col<4;col++)val+=vp[col*4+row]*v[col];
  p.push(val);
 }
 if(!Number.isFinite(p[3])||p[3]<=.01)return null;
 const nx=p[0]/p[3],ny=p[1]/p[3];
 return {x:(nx+1)*.5*width,y:(1-ny)*.5*height,w:p[3]};
}

// Inverse projection of the original approved baseball image onto a rotating
// sphere. Rolling uses the WORLD axis (up × ground motion), projected into the
// CURRENT camera: a forward roll cannot look like a sideways coin spin.
export const BALL_SURFACE_SIZE=96;
// Una fotografía recortada de una pelota tiene esquinas transparentes.
// Se rellena únicamente la COPIA UV en memoria, proyectando los píxeles
// vecinos del cuero hacia las esquinas; la imagen original nunca se altera.
export function opaqueBaseballPixels(data,w,h){
 const filled=new Uint8ClampedArray(data);
 const cx=(w-1)/2,cy=(h-1)/2;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const idx=(y*w+x)*4;
  if(filled[idx+3]>=250){filled[idx+3]=255;continue}
  const dx=x-cx,dy=y-cy;
  let sample=-1;
  for(let fraction=.98;fraction>=.01;fraction-=.03){
   const sx=Math.max(0,Math.min(w-1,Math.round(cx+dx*fraction)));
   const sy=Math.max(0,Math.min(h-1,Math.round(cy+dy*fraction)));
   const pos=(sy*w+sx)*4;
   if(data[pos+3]>=245){sample=pos;break}
  }
  if(sample<0)sample=(Math.round(cy)*w+Math.round(cx))*4;
  filled[idx]=data[sample];filled[idx+1]=data[sample+1];
  filled[idx+2]=data[sample+2];filled[idx+3]=255;
 }
 return filled;
}

// Remove the soft studio lighting from the leather ONCE when the sprite loads.
// Use nearby non-thread pixels to estimate the low-frequency light field.
// Thread geometry and local texture remain untouched by the smoothing pass.
export function neutralizeBaseballLighting(data,w,h,color='#ffffff'){
 const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
 const luminance=(r,g,b)=>.25*r+.65*g+.10*b;
 const expected=luminance(...rgb)||1;
 const redRatio=(rgb[0]+12)/(rgb[1]+12),blueRatio=(rgb[0]+12)/(rgb[2]+12);
 const n=12,grid=new Float32Array(n*n),weights=new Float32Array(n*n),samples=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4,r=data[i],g=data[i+1],b=data[i+2];
  if(data[i+3]<245||((r+12)/(g+12)>Math.max(1.28,redRatio*1.17)&&(r+12)/(b+12)>Math.max(1.20,blueRatio*1.13)))continue;
  const light=luminance(r,g,b),ix=Math.min(n-1,Math.floor(x*n/w)),iy=Math.min(n-1,Math.floor(y*n/h)),k=iy*n+ix;
  grid[k]+=light;weights[k]++;samples.push(light);
 }
 if(!samples.length)return opaqueBaseballPixels(data,w,h);
 samples.sort((a,b)=>a-b);
 const target=Math.min(250,Math.max(expected*.85,samples[Math.floor((samples.length-1)*.88)]));
 const field=new Float32Array(n*n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let sum=0,count=0;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const k=j*n+i,d=(i-x)**2+(j-y)**2;
   if(d>12||!weights[k])continue;
   const weight=Math.exp(-d/2.2)*Math.min(20,weights[k]);
   sum+=grid[k]/weights[k]*weight;count+=weight;
  }
  field[y*n+x]=count?sum/count:target;
 }
 const out=new Uint8ClampedArray(data);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=(y*w+x)*4;if(!data[k+3])continue;
  const u=Math.max(0,Math.min(n-1,x*n/w-.5)),v=Math.max(0,Math.min(n-1,y*n/h-.5));
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,i1=Math.min(n-1,i+1),j1=Math.min(n-1,j+1);
  const light=(field[j*n+i]*(1-a)+field[j*n+i1]*a)*(1-b)+(field[j1*n+i]*(1-a)+field[j1*n+i1]*a)*b;
  const gain=Math.max(.8,Math.min(2.0,target/Math.max(12,light)));
  for(let ch=0;ch<3;ch++)out[k+ch]=Math.min(255,Math.round(data[k+ch]*gain));
 }
 return opaqueBaseballPixels(out,w,h);
}
export function shadeRollingSurface(source,w,h,spin,camera,target,output,size=BALL_SURFACE_SIZE,fixedLight=false,textureRadius=.47,continuousPanels=false,themedLight=false){
 const view=lookAt(camera,target),qu=spin?.visualOrientation||spin?.orientation||[0,0,0,1];
 const qx=-qu[0],qy=-qu[1],qz=-qu[2],qw=qu[3];
 const xr=view[0],yr=view[4],zr=view[8],xu=view[1],yu=view[5],zu=view[9],
       xt=view[2],yt=view[6],zt=view[10];
 for(let row=0;row<size;row++){
  const screenY=1-2*(row+.5)/size;
  for(let col=0;col<size;col++){
   const screenX=2*(col+.5)/size-1;
   const rr=screenX*screenX+screenY*screenY;
   const dest=(row*size+col)*4;
   if(rr>=1){output[dest+3]=0;continue}
   const screenZ=Math.sqrt(1-rr);
   const wx=xr*screenX+xu*screenY+xt*screenZ,
         wy=yr*screenX+yu*screenY+yt*screenZ,
         wz=zr*screenX+zu*screenY+zt*screenZ;
   // Inverse quaternion rotates the visible world-facing normal to the
   // baseball's original pose (no allocations in the per-pixel loop).
   const cx=2*(qy*wz-qz*wy),cy=2*(qz*wx-qx*wz),cz=2*(qx*wy-qy*wx);
   const ox=wx+qw*cx+qy*cz-qz*cy;
   const oy=wy+qw*cy+qz*cx-qx*cz;
   const oz=wz+qw*cz+qx*cy-qy*cx;
   // Original 2D baseball supplied by the creator forms the visible half;
   // mirror it for the hidden half, keeping the approved seams/colour.
   // Continuous mirrored back for beach-ball panels: no abrupt hue flip at the equator.
   const u=.5+textureRadius*ox*(continuousPanels?1:oz<0?-1:1);
   const v=.5-textureRadius*oy;
   const ix=Math.max(0,Math.min(w-1,Math.round(u*(w-1))));
   const iy=Math.max(0,Math.min(h-1,Math.round(v*(h-1))));
   const src=(iy*w+ix)*4;
   // World-up illumination does not rotate with the texture or the seams.
   const light=themedLight?.59+.41*Math.max(0,-.40*screenX+.55*screenY+.73*screenZ):fixedLight?.91+.09*Math.max(0,Math.min(1,.70*wy+.72*screenZ)):1;
   output[dest]=source[src]*light;output[dest+1]=source[src+1]*light;
   output[dest+2]=source[src+2]*light;
   output[dest+3]=source[src+3]*Math.min(1,(1-rr)*45);
  }
 }
 return output;
}

// Inflatable beach ball: six longitude panels meet at two white valve caps.
 // No photograph, mirrored back, baked highlights, or fabric texture on the
 // rotating material. The screen-space normal determines light and silhouette.
 // Same seven curved colour bands as the approved rainbow artwork.
 const RAINBOW_BANDS=[[235,55,88],[255,144,43],[251,224,73],[60,196,108],[53,160,235],[133,78,230],[219,71,184]];
 const BEACH_PANELS=[[246,84,93],[246,213,81],[78,181,222],[95,206,133],[245,245,240],[154,102,205]];
 // Wordmark masks extracted from the approved HOME RUN / BEYOND logo.
 const GOLF_WORDMARK=[
  {w:96,h:14,x:-.64,y:.21,width:1.28,height:.187,ink:[12,37,52],rows:[
'1540054006a4005540055455554005555005500550540054',
'2fd01fe06fff80bfc00ff8bfffe00bfffd0bf40fe1fc02fc',
'2fd01fe1ffffe0bfd01ff8bfffe00bffff4bf40fe1fe01fc',
'2fd01fe3fe6ff4bfe02ff8bfaa900bf9bfcbf40fe1ff81fc',
'2fd01fd7f807f8bff03ff8bf40000bf02fcbf40fe1ffd2fc',
'2fe56fd7f402fcbff47ff8bf95400bf02fcbf40fe1fff5fc',
'2fffffdbf402fc7eb8baf8bfffd00bf5bfcbf40fe1fffefc',
'2fffffdbf402fc7e7df6f8bfffd00bffff4bf40fe1fdfffc',
'2fe56fd7f402fcbe3ef2f8bf95400bfffd0bf40fe1fc7ffc',
'2fd01fd7f807f8be2ff2f8bf40000bf5fe0bf41fe1fc2ffc',
'2fd01fe3fe6ff4be1fe2f8bfaa900bf0ff47fe7fd1fc0ffc',
'2fd01fe1ffffe0be0fd2f8bfffe00bf4bf82ffffc1fc07fc',
'2fd01fe06fff80be0b82f8bfffe00bf43fd0bffe01fc01fc',
'1540054006a40055014154555550055015401aa400540054']},
  {w:68,h:10,x:-.64,y:-.04,width:.89,height:.131,ink:[204,150,49],rows:[
'0000000000000000001400000000000000',
'2ff800bff40781e002fe400b41e007fe40',
'3ebe00bff403d2e00befd00bd2e00bffd0',
'3d2e00b80001e7c01f43e00bf1e00b82e0',
'3eb800bea000ff801f02e00bfae00b81f0',
'3fbd00bff0007f001f02f00bbfe00b81f0',
'3d1f40b800003e001f42e00b5fe00b82e0',
'3e6f40bea0002e000fdbd00b47e00bebd0',
'3ffd00bff4002e0006ff400b42e00bff80',
'1550005550001400005500050050015400']}
 ].map(m=>({...m,pixels:Uint8Array.from(m.rows.flatMap(row=>Array.from({length:m.w},(_,x)=>(parseInt(row.slice((x>>2)*2,(x>>2)*2+2),16)>>(6-2*(x&3)))&3)))}));
 function golfInk(x,y,z){
  if(z<=0)return null;
  for(const m of GOLF_WORDMARK){
   const u=(x-m.x)/m.width*m.w-.5,v=(m.y-y)/m.height*m.h-.5;
   if(u<-.5||v<-.5||u>=m.w-.5||v>=m.h-.5)continue;
   const ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy;
   const sample=(a,b)=>a<0||b<0||a>=m.w||b>=m.h?0:m.pixels[b*m.w+a]/3;
   const alpha=(sample(ix,iy)*(1-fx)+sample(ix+1,iy)*fx)*(1-fy)+(sample(ix,iy+1)*(1-fx)+sample(ix+1,iy+1)*fx)*fy;
   if(alpha>0)return {alpha,ink:m.ink};
  }
  return null;
 }
 // Staggered spherical dimple rows. The pattern is fixed to the ball,
 // never a front-only decal duplicated onto the rear hemisphere.
 const GOLF_ROWS=Array.from({length:15},(_,i)=>{
  const lat=-Math.PI/2+(i+.5)*Math.PI/15;
  return {lat,sin:Math.sin(lat),cos:Math.cos(lat),n:Math.max(3,Math.round(30*Math.cos(lat))),offset:i%2*.5};
 });
 function shadeRoundMaterial(spin,camera,target,output,size=BALL_SURFACE_SIZE,material='beach'){
 const view=lookAt(camera,target),q=spin?.visualOrientation||spin?.orientation||[0,0,0,1];
 const qx=-q[0],qy=-q[1],qz=-q[2],qw=q[3];
 const xr=view[0],yr=view[4],zr=view[8],xu=view[1],yu=view[5],zu=view[9],
       xt=view[2],yt=view[6],zt=view[10];
 const tau=2*Math.PI;
 for(let row=0;row<size;row++){
  const sy=1-2*(row+.5)/size;
  for(let col=0;col<size;col++){
   const sx=2*(col+.5)/size-1,rr=sx*sx+sy*sy,k=(row*size+col)*4;
   if(rr>=1){output[k]=output[k+1]=output[k+2]=output[k+3]=0;continue}
   const sz=Math.sqrt(1-rr);
   const wx=xr*sx+xu*sy+xt*sz,wy=yr*sx+yu*sy+yt*sz,wz=zr*sx+zu*sy+zt*sz;
   const cx=2*(qy*wz-qz*wy),cy=2*(qz*wx-qx*wz),cz=2*(qx*wy-qy*wx);
   const ox=wx+qw*cx+qy*cz-qz*cy,oy=wy+qw*cy+qz*cx-qx*cz,oz=wz+qw*cz+qx*cy-qy*cx;
   if(material==='disco'){
    // Each mirror belongs to the sphere, not the flat screen. Latitude rows
    // use fewer tiles near the poles to keep their aspect close to square.
    const lat=Math.asin(Math.max(-1,Math.min(1,oy))),rowF=(lat/Math.PI+.5)*7;
    const rowIndex=Math.min(6,Math.floor(rowF)),phi=((rowIndex+.5)/7-.5)*Math.PI;
    const count=Math.max(3,Math.round(14*Math.cos(phi)));
    const lonF=(Math.atan2(oz,ox)/tau+.5)*count,idx=Math.min(count-1,Math.floor(lonF));
    const theta=((idx+.5)/count-.5)*tau;
    const nx=Math.cos(phi)*Math.cos(theta),ny=Math.sin(phi),nz=Math.cos(phi)*Math.sin(theta);
    // Rotate the individual flat mirror normal back to world coordinates.
    const ax=-2*(qy*nz-qz*ny),ay=-2*(qz*nx-qx*nz),az=-2*(qx*ny-qy*nx);
    const fx=nx+qw*ax-qy*az+qz*ay,fy=ny+qw*ay-qz*ax+qx*az,fz=nz+qw*az-qx*ay+qy*ax;
    const vx=xr*fx+yr*fy+zr*fz,vy=xu*fx+yu*fy+zu*fz,vz=xt*fx+yt*fy+zt*fz;
    // Reflected studio lights and cool coloured cards. Specular highlights
    // move between physical mirrors as the orientation changes.
    const lit=Math.max(0,-.38*vx+.55*vy+.74*vz);
    const shine=115*Math.max(0,-.34*vx+.43*vy+.837*vz)**18;
    const cool=90*Math.max(0,.64*vx+.23*vy+.73*vz)**7;
    const lilac=82*Math.max(0,-.65*vx-.34*vy+.68*vz)**8;
    const amber=68*Math.max(0,.37*vx-.62*vy+.69*vz)**8;
    const flicker=.88+.12*(.5+.5*Math.sin(rowIndex*17.3+idx*91.7));
    const edge=Math.min(rowF%1,1-rowF%1,lonF%1,1-lonF%1);
    const grout=Math.max(0,Math.min(1,(edge-.025)*size*.7+.25));
    const bevel=Math.max(0,1-Math.abs(edge-.075)/.05)*24;
    const body=(118+95*lit+38*Math.max(0,vz))*flicker;
    const glint=shine+bevel;
    const colors=[body+glint+cool*.13+lilac+amber,body+glint+cool*.85+lilac*.22+amber*.72,body+glint+cool+lilac*.84+amber*.14];
    for(let i=0;i<3;i++)output[k+i]=Math.min(255,(colors[i]*grout+(58+i*9)*(1-grout))*(.76+.24*sz));
    output[k+3]=255*Math.min(1,(1-Math.sqrt(rr))*size*.5);
    continue;
   }
   if(material==='golf'){
    const lat=Math.asin(Math.max(-1,Math.min(1,oy))),lon=Math.atan2(oz,ox);
    const rowIndex=Math.max(0,Math.min(14,Math.floor((lat+Math.PI/2)/Math.PI*15)));
    let best=-1,nx=0,ny=0,nz=0;
    for(let j=Math.max(0,rowIndex-1);j<=Math.min(14,rowIndex+1);j++){
     const r=GOLF_ROWS[j],theta=(Math.round(lon/tau*r.n-r.offset)+r.offset)*tau/r.n;
     const x=r.cos*Math.cos(theta),z=r.cos*Math.sin(theta),dot=x*ox+r.sin*oy+z*oz;
     if(dot>best){best=dot;nx=x;ny=r.sin;nz=z;}
    }
    const distance=Math.sqrt(Math.max(0,2-2*best)),depth=Math.max(0,1-(distance/.092)**2);
    // Perturb the actual surface normal, so recessed cups respond to light.
    const strength=depth>0?5.0*depth:0;
    let dx=ox-(ox-nx)*strength,dy=oy-(oy-ny)*strength,dz=oz-(oz-nz)*strength;
    const len=Math.hypot(dx,dy,dz)||1;dx/=len;dy/=len;dz/=len;
    const ax=-2*(qy*dz-qz*dy),ay=-2*(qz*dx-qx*dz),az=-2*(qx*dy-qy*dx);
    const fx=dx+qw*ax-qy*az+qz*ay,fy=dy+qw*ay-qz*ax+qx*az,fz=dz+qw*az-qx*ay+qy*ax;
    const lx=xr*fx+yr*fy+zr*fz,ly=xu*fx+yu*fy+zu*fz,lz=xt*fx+yt*fy+zt*fz;
    const light=.59+.41*Math.max(0,-.34*lx+.48*ly+.81*lz);
    const gleam=28*Math.max(0,-.28*lx+.38*ly+.88*lz)**20;
    const ink=golfInk(ox,oy,oz);
    const base=[244,246,250],alpha=ink?.alpha||0;
    for(let k0=0;k0<3;k0++)output[k+k0]=Math.min(255,(base[k0]+((ink?.ink[k0]??base[k0])-base[k0])*alpha)*light+gleam*(1-alpha*.8));
    output[k+3]=255*Math.min(1,(1-Math.sqrt(rr))*size*.5);
    continue;
   }
   if(material==='candy'){
    // Continuous twisted sugar ribbons on the sphere; poles softly merge.
    const rad=Math.hypot(ox,oy),angle=Math.atan2(oy,ox);
    const twist=angle*5+4.4*oz+1.6*rad;
    const wave=Math.cos(twist);
    const t=Math.max(0,Math.min(1,(wave+.13)*4)),pole=Math.min(1,rad*14);
    const stripe=t*t*(3-2*t)*pole+.5*(1-pole);
    const rose=[249,58,139],cream=[255,240,229];
    const lit=.56+.44*Math.max(0,-.38*sx+.48*sy+.79*sz);
    const rim=.18*Math.pow(1-sz,2);
    const gloss=130*Math.max(0,-.30*sx+.38*sy+.875*sz)**44+35*Math.max(0,.64*sx+.26*sy+.72*sz)**26;
    const sugar=.98+.02*Math.sin(ox*183+oy*121)*Math.sin(oz*157-oy*109);
    for(let i=0;i<3;i++)output[k+i]=Math.min(255,(rose[i]+(cream[i]-rose[i])*stripe)*lit*sugar+gloss+rim*[255,115,155][i]);
    output[k+3]=255*Math.min(1,(1-Math.sqrt(rr))*size*.5);
    continue;
   }
   if(material==='eyeball'){
    // A single iris on the anterior hemisphere, not a mirrored billboard.
    const irisRadius=.53,pupilRadius=.225,rad=Math.hypot(ox,oy),angle=Math.atan2(oy,ox);
    const diffuse=.57+.43*Math.max(0,-.35*sx+.48*sy+.805*sz);
    const grain=.5+.5*Math.sin(ox*119+oy*87+oz*37)*Math.sin(oy*79-oz*55);
    let rgb;
    if(oz>0&&rad<irisRadius){
     if(rad<pupilRadius)rgb=[9+grain*5,13+grain*4,17+grain*5];
     else{
      const t=(rad-pupilRadius)/(irisRadius-pupilRadius),fibers=.5+.5*Math.sin(angle*69+Math.sin(rad*42+angle*11)*2.1);
      const finer=.5+.5*Math.sin(angle*127+rad*31+Math.sin(angle*17));
      const rim=1-.70*Math.pow(t,9),inner=Math.exp(-(((t-.18)*5)**2));
      rgb=[(28+51*fibers+24*finer+35*inner)*rim,(91+83*fibers+28*finer+22*inner)*rim,(104+81*fibers+20*finer)*rim];
     }
    }else{
     // Fine branching capillaries continue over the back of the sclera.
     const a=Math.atan2(oy,ox),lat=Math.acos(Math.max(-1,Math.min(1,oz)));
     const vessel=Math.abs(Math.sin(a*7+Math.sin(lat*13+a*3)*.65+lat*1.7));
     const branch=Math.abs(Math.sin(a*13+lat*8+Math.sin(a*5-lat*9)));
     const veins=(.42*Math.exp(-((vessel/.057)**2))+.12*Math.exp(-((branch/.039)**2)))*Math.min(1,Math.max(0,(lat-.59)*2.7));
     rgb=[243-13*grain-36*veins,232-12*grain-133*veins,223-9*grain-122*veins];
    }
    const gloss=150*Math.max(0,-.32*sx+.40*sy+.859*sz)**55+26*Math.max(0,.61*sx+.27*sy+.745*sz)**34;
    for(let i=0;i<3;i++)output[k+i]=Math.min(255,rgb[i]*diffuse+gloss);
    output[k+3]=255*Math.min(1,(1-Math.sqrt(rr))*size*.5);
    continue;
   }
   if(material==='bouncy'){
    // Fluorescent, flowing marbling in object coordinates, continuous across the sphere.
    const palette=[[255,28,185],[255,144,15],[234,255,24],[85,255,36],[16,224,255],[126,58,250]];
    const wave=Math.max(0,Math.min(5.999,(oy+.22*Math.sin(ox*5+oz*3)+.15*Math.sin(oz*7-ox*3)+1.4)/2.8*6));
    const i=Math.floor(wave),f=wave-i,t=f*f*(3-2*f),a=palette[i],b=palette[Math.min(i+1,5)];
    const spot=Math.sin(ox*22+oz*8)*Math.sin(oy*24-oz*9);
    const ink=spot>.88?.55:1,light=.67+.33*Math.max(0,-.4*sx+.55*sy+.73*sz);
    const gloss=95*Math.pow(Math.max(0,-.30*sx+.42*sy+.856*sz),28);
    for(let c=0;c<3;c++)output[k+c]=Math.min(255,(a[c]+(b[c]-a[c])*t)*ink*light+gloss);
    output[k+3]=255*Math.min(1,(1-Math.sqrt(rr))*size*.5);
    continue;
   }
   if(material==='rainbow'){
    // Latitudinal bands around a tilted object-space axis; continuous at
    // all longitudes, including the invisible side of the original artwork.
    const band=Math.max(0,Math.min(6.999,(1+(.38*ox-.83*oy+.40*oz)/Math.hypot(.38,.83,.40))*3.5));
    const index=Math.floor(band),fraction=band-index;
    const base=RAINBOW_BANDS[index];
    const edge=Math.min(fraction,1-fraction);
    const seam=1-.10*Math.exp(-Math.pow(edge/.035,2));
    const diffuse=.58+.42*Math.max(0,-.40*sx+.55*sy+.73*sz);
    const gloss=.25*Math.pow(Math.max(0,-.28*sx+.37*sy+.885*sz),24);
    for(let i=0;i<3;i++)output[k+i]=Math.min(255,base[i]*seam*diffuse+255*gloss);
    output[k+3]=255*Math.min(1,(1-Math.sqrt(rr))*size*.5);
    continue;
   }
   if(material==='billiard'){
    // Two antipodal inlaid ivory number discs. The figure follows object
    // normals; studio reflections remain fixed to the lighting, not the print.
    const radial=Math.hypot(ox,oy);
    const edge=Math.max(0,Math.min(1,(.48-radial)*size*.65+.5));
    const ellipse=(x,y,rx,ry)=>Math.hypot(x/rx,y/ry);
    const loop=(cy,rx,ry)=>{
     const outer=Math.max(0,Math.min(1,(1-ellipse(ox,oy-cy,rx,ry))*size*.06+.5));
     const hole=Math.max(0,Math.min(1,(1-ellipse(ox,oy-cy,rx*.48,ry*.51))*size*.04+.5));
     return outer*(1-hole);
    };
    const ink=Math.max(loop(.105,.107,.128),loop(-.105,.126,.143));
    const white=edge*(1-ink);
    const lit=Math.max(0,-.38*sx+.47*sy+.795*sz);
    const shine=Math.max(0,-.39*sx+.48*sy+.785*sz);
    const gloss=185*shine**72+26*shine**9;
    const rim=27*Math.max(0,1-sz)**2*Math.max(0,.35+.65*sy);
    const dark=[12,17,24],ivory=[248,246,233];
    for(let i=0;i<3;i++){
     const pigment=dark[i]*(1-white)+ivory[i]*white;
     output[k+i]=Math.min(255,pigment*(.52+.48*lit)+gloss+rim*(i===2?1.2:1));
    }
    output[k+3]=255*Math.min(1,(1-Math.sqrt(rr))*size*.5);
    continue;
   }
   if(material==='tennis'){
    // A single closed, undulating seam around the sphere in object space.
    // The groove joins smoothly at every longitude, including the far side.
    // Rotate the pattern's axis slightly so the characteristic opposing
    // curved arcs are legible from the rear batting camera.
    const tx=.8660254*ox+.5*oy,ty=-.5*ox+.8660254*oy;
    const longitude=Math.atan2(oz,ty);
    const wave=.56*Math.cos(2*longitude);
    const distance=Math.abs(tx-wave)/Math.sqrt(1+1.2544*Math.sin(2*longitude)**2);
    const groove=Math.max(0,Math.min(1,(.061-distance)*size*.85+.5));
    const edge=Math.exp(-Math.pow((distance-.070)/.026,2));
    // Fine, deterministic felt fibers move with the shell; matte lighting
    // is evaluated in view space, never baked into the rotating texture.
    const grain=Math.sin(ox*93+Math.sin(oy*67))*Math.sin(oy*109+oz*41)*Math.sin(oz*103+ox*29);
    const fuzz=.045*grain+.018*Math.sin(ox*31+oy*23+oz*17);
    const diffuse=.55+.45*Math.max(0,-.40*sx+.55*sy+.73*sz);
    const felt=[201,230,78],white=[249,250,232];
    for(let i=0;i<3;i++){
     const pigment=felt[i]*(1-groove)*(1+fuzz-.11*edge)+white[i]*groove;
     output[k+i]=Math.min(255,pigment*diffuse);
    }
    output[k+3]=255*Math.min(1,(1-Math.sqrt(rr))*size*.5);
    continue;
   }
   if(material==='orange'){
    // Small peel pores and the calyx are fixed to the object's 3D normals.
    // Lighting stays outside that rotation, so the fruit never rolls like a coin.
    const longitude=Math.atan2(oz,ox);
    const pores=Math.pow(Math.max(0,Math.sin(ox*87+Math.sin(oy*29))*Math.sin(oy*91+Math.sin(oz*31))*Math.sin(oz*83+Math.sin(ox*27))),3);
    const mottling=Math.sin(ox*17+oy*11)*Math.sin(oz*19-oy*13);
    const cap=oy>.975+.009*Math.cos(longitude*5);
    const diffuse=.58+.42*Math.max(0,-.40*sx+.55*sy+.73*sz);
    const gloss=.12*Math.pow(Math.max(0,-.28*sx+.37*sy+.885*sz),18);
    const tone=1+.045*mottling-.19*pores;
    const r=cap?(oy>.997?96:65):245,g=cap?(oy>.997?65:112):137,b=cap?39:29;
    output[k]=Math.min(255,r*tone*diffuse+255*gloss);
    output[k+1]=Math.min(255,g*tone*diffuse+255*gloss);
    output[k+2]=Math.min(255,b*tone*diffuse+255*gloss);
    output[k+3]=255*Math.min(1,(1-Math.sqrt(rr))*size*.5);
    continue;
   }
   // Longitude is continuous around the full sphere. Small welded seams
   // follow the meridians, independent of camera and highlight.
   const u=((Math.atan2(oz,ox)/tau+1.0833333333333333)%1)*6;
   const panel=BEACH_PANELS[Math.floor(u)%6],f=u-Math.floor(u);
   const cap=Math.abs(oy)>.982,base=cap?[250,249,233]:panel;
   const seam=cap?1:1-.10*Math.exp(-Math.pow(Math.min(f,1-f)*Math.sqrt(Math.max(.02,1-oy*oy))*90,2));
   const diffuse=.58+.42*Math.max(0,-.40*sx+.55*sy+.73*sz);
   const gloss=.29*Math.pow(Math.max(0,-.28*sx+.37*sy+.885*sz),30);
   for(let i=0;i<3;i++)output[k+i]=Math.min(255,base[i]*seam*diffuse+255*gloss);
   output[k+3]=255*Math.min(1,(1-Math.sqrt(rr))*size*.5);
  }
 }
 return output;
}
export function shadeBeachSphere(spin,camera,target,output,size=BALL_SURFACE_SIZE){return shadeRoundMaterial(spin,camera,target,output,size,'beach')}
export function shadeDiscoSphere(spin,camera,target,output,size=BALL_SURFACE_SIZE){return shadeRoundMaterial(spin,camera,target,output,size,'disco')}
// Effects only: do not alter motion, collisions, rewards, or spherical contact.
export function discoLightAllowed(ball,camera,brokenWindows=null){
 if(!ball||ball.waterState||ball.tunnelEntry||!camera)return false;
 if(riverValleyObscuresPoint(camera,ball)||stadiumContainersObscurePoint(camera,ball)||stadiumScoreboardObscuresPoint(camera,ball)||championStatueObscuresPoint(camera,ball)||farSolidObscuresPoint(camera,ball))return false;
 // The camera can reveal an interior via ghost walls; light must still turn off.
 if(ball.z>=220&&ball.z<=1750){
  const i=Math.round(ball.x/60),j=Math.round((ball.z-270)/60);
  for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
   const building=buildingAt(i+di,j+dj);if(!building)continue;
   if(buildingBoxes(building).some(v=>ball.x>v.min[0]&&ball.x<v.max[0]&&ball.y>v.min[1]&&ball.y<v.max[1]&&ball.z>v.min[2]&&ball.z<v.max[2]))return false;
  }
 }
 const from={x:camera[0],y:camera[1],z:camera[2]};
 const hit=traceBuildingCollision(from,ball,.025,brokenWindows);
 return !hit||hit.t>=.98;
}
export function shadeGolfSphere(spin,camera,target,output,size=BALL_SURFACE_SIZE){return shadeRoundMaterial(spin,camera,target,output,size,'golf')}
export function shadeCandySphere(spin,camera,target,output,size=BALL_SURFACE_SIZE){return shadeRoundMaterial(spin,camera,target,output,size,'candy')}
export function shadeEyeballSphere(spin,camera,target,output,size=BALL_SURFACE_SIZE){return shadeRoundMaterial(spin,camera,target,output,size,'eyeball')}
export function shadeBouncySphere(spin,camera,target,output,size=BALL_SURFACE_SIZE){return shadeRoundMaterial(spin,camera,target,output,size,'bouncy')}
export function shadeRainbowSphere(spin,camera,target,output,size=BALL_SURFACE_SIZE){return shadeRoundMaterial(spin,camera,target,output,size,'rainbow')}
export function shadeBilliardSphere(spin,camera,target,output,size=BALL_SURFACE_SIZE){return shadeRoundMaterial(spin,camera,target,output,size,'billiard')}
export function shadeTennisSphere(spin,camera,target,output,size=BALL_SURFACE_SIZE){return shadeRoundMaterial(spin,camera,target,output,size,'tennis')}
export function shadeOrangeSphere(spin,camera,target,output,size=BALL_SURFACE_SIZE){return shadeRoundMaterial(spin,camera,target,output,size,'orange')}
// Ten actual ellipsoidal lobes, curved stalk and leaves, all in object space.
const pumpkinDot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const pumpkinUnit=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)};
function pumpkinShape(c,axis,r,part){
 const a=pumpkinUnit(axis),b=pumpkinUnit([-a[1],a[0],0]),z=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 return {c,axes:[a,b,z],r,part};
}
const PUMPKIN_PARTS=(()=>{
 const parts=[];
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,cs=Math.cos(a),sn=Math.sin(a);
  parts.push({c:[.25*cs,-.14,.25*sn],axes:[[cs,0,sn],[-sn,0,cs],[0,1,0]],r:[.66,.39,.69],part:0});
 }
 parts.push(pumpkinShape([-.025,.56,0],[.12,1,0],[.22,.105,.105],1));
 parts.push(pumpkinShape([.06,.72,0],[.75,1,0],[.19,.084,.085],1));
 parts.push(pumpkinShape([.20,.83,0],[1,.15,0],[.17,.071,.074],1));
 parts.push(pumpkinShape([.32,.79,0],[.2,-1,0],[.10,.066,.071],1));
 parts.push(pumpkinShape([-.24,.53,.025],[-1,.32,0],[.25,.046,.16],2));
 parts.push(pumpkinShape([-.16,.52,-.13],[-.65,.35,0],[.19,.046,.11],2));
 return parts;
})();
// Compacted snow keeps a continuous, slightly irregular rounded silhouette.
const snowPart=(c,r,part=0)=>({c,axes:[[1,0,0],[0,1,0],[0,0,1]],r,part});
// A single compacted snow mass: gently oblong, never separate snow knobs.
// Fine compression marks and crystals belong to its continuous surface.
const SNOW_PARTS=[snowPart([-.012,-.015,.008],[.925,.95,.89])];
const METEOR_PARTS=[
 snowPart([0,0,0],[.86,.79,.80]),
 snowPart([.43,.34,.18],[.47,.40,.42],1),
 snowPart([-.46,-.32,-.16],[.44,.45,.43],1),
 snowPart([-.20,.50,-.40],[.38,.36,.38],1),
 snowPart([.15,-.43,.45],[.42,.39,.39],1)
];
const BOMB_PARTS=[
 snowPart([0,-.08,0],[.85,.85,.85]),
 snowPart([0,.72,0],[.21,.15,.20],1),
 pumpkinShape([.11,.84,0],[1,.65,0],[.23,.057,.058],2),
 snowPart([.32,.94,0],[.085,.085,.085],3)
];
const LOBED_PARTS={pumpkin:PUMPKIN_PARTS,snow:SNOW_PARTS,meteor:METEOR_PARTS,bomb:BOMB_PARTS};
// Support distances are taken from the same shapes used by the renderer.
const CRYSTAL_VERTICES=[];
for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==j)for(const a of [-1,1])for(const b of [-1,1]){
 const p=[0,0,0];p[i]=a*.67;p[j]=b*.41;CRYSTAL_VERTICES.push(p);
}
// Hexagonal solid with chamfered ends. The through-bore is subtracted in the raycast.
const NUT_PLANES=[],NUT_VERTICES=[];
for(let i=0;i<6;i++){
 const a=i*Math.PI/3,n=[Math.cos(a),0,Math.sin(a)];
 NUT_PLANES.push([n,.82,0]);
 for(const side of [-1,1])NUT_PLANES.push([[n[0],side,n[2]],1.06,2]);
 const angle=a+Math.PI/6;
 for(const side of [-1,1])for(const [ap,h] of [[.82,.24],[.72,.34]])NUT_VERTICES.push([ap/Math.cos(Math.PI/6)*Math.cos(angle),side*h,ap/Math.cos(Math.PI/6)*Math.sin(angle)]);
}
NUT_PLANES.push([[0,1,0],.34,1],[[0,-1,0],.34,1]);
export function equipmentSupport(kind,up){
 if(kind==='skull')return skullSupport(up);
 if(LOBED_PARTS[kind])return Math.max(...LOBED_PARTS[kind].map(p=>Math.hypot(...p.axes.map((a,i)=>pumpkinDot(a,up)*p.r[i]))-pumpkinDot(p.c,up)));
 const [x,y,z]=up,radial=Math.hypot(x,z);
 if(kind==='nut')return Math.max(...NUT_VERTICES.map(p=>-pumpkinDot(p,up)));
 if(kind==='puck')return .91*radial+.24*Math.abs(y);
 if(kind==='donut')return .59*radial+.29;
 if(kind==='dice')return .52*(Math.abs(x)+Math.abs(y)+Math.abs(z));
 if(kind==='crystal')return Math.max(...CRYSTAL_VERTICES.map(p=>-pumpkinDot(p,up)));
 if(kind==='saturn')return Math.max(.59,.96*radial+.025*Math.abs(y));
 throw Error('Missing support geometry for '+kind);
}
// Place the rendered solid's lowest world-space support on the ground.
 // Screen-bottom anchoring is incorrect for a flat object seen from above.
 export function nutGroundedScreenY(centerY,groundY,diameter,clearance,spin,camera,target,normal=[0,1,0]){
 if(![centerY,groundY,diameter,clearance].every(Number.isFinite)||clearance<-.18||clearance>=2.9)return centerY;
 const q=spin?.visualOrientation||spin?.orientation||[0,0,0,1];
 const local=rotateQuaternion([-q[0],-q[1],-q[2],q[3]],normal);
 const h=equipmentSupport('nut',local)/Math.max(.25,normal[1]);
 const cameraUp=lookAt(camera,target)[5];
 const grounded=groundY-diameter/2.14*h*cameraUp;
 const t=Math.max(0,Math.min(1,(clearance-.12)/2.78)),weight=1-t*t*(3-2*t);
 return centerY+(grounded-centerY)*weight;
 }
 export function equipmentVisibleRadius(kind,spin,camera,target){
 const [,up]=pumpkinView(spin,camera,target);return equipmentSupport(kind,up)/2.14;
}
function pumpkinView(spin,camera,target){
 const m=lookAt(camera,target),q=spin?.visualOrientation||spin?.orientation||[0,0,0,1],x=-q[0],y=-q[1],z=-q[2],w=q[3];
 const rotate=v=>{const a=2*(y*v[2]-z*v[1]),b=2*(z*v[0]-x*v[2]),c=2*(x*v[1]-y*v[0]);return [v[0]+w*a+y*c-z*b,v[1]+w*b+z*a-x*c,v[2]+w*c+x*b-y*a]};
 return [rotate([m[0],m[4],m[8]]),rotate([m[1],m[5],m[9]]),rotate([m[2],m[6],m[10]])];
}
// Presentation only: keep actual lower silhouette on the existing contact point.
export function pumpkinVisibleRadius(spin,camera,target,kind='pumpkin'){
 const [,up]=pumpkinView(spin,camera,target);
 let bottom=0;
 for(const p of LOBED_PARTS[kind]||PUMPKIN_PARTS){
  const extent=Math.hypot(...p.axes.map((a,i)=>pumpkinDot(a,up)*p.r[i]));
  bottom=Math.max(bottom,extent-pumpkinDot(p.c,up));
 }
 return bottom/2.14;
}
const PUMPKIN_EYE=[[.12,.12],[.50,.34],[.65,.10],[.52,.025],[.32,.035]];
const PUMPKIN_NOSE=[[-.10,-.18],[0,.015],[.10,-.18]];
const PUMPKIN_MOUTH=[[-.64,-.21],[-.43,-.33],[-.31,-.23],[-.15,-.40],[.02,-.26],[.18,-.38],[.34,-.23],[.48,-.32],[.64,-.20],[.52,-.49],[.35,-.53],[.18,-.46],[.02,-.60],[-.15,-.48],[-.32,-.55],[-.52,-.46]];
function pumpkinCarving(x,y,poly){
 let inside=false,edge=Infinity;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[j],[c,d]=poly[i],dx=c-a,dy=d-b;
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
  const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
  edge=Math.min(edge,Math.hypot(x-a-t*dx,y-b-t*dy));
 }
 return inside?edge:-edge;
}
export function shadePumpkinVolume(spin,camera,target,output,size=80){return shadeLobedVolume(spin,camera,target,output,size,'pumpkin');}
export function shadeSnowVolume(spin,camera,target,output,size=80){return shadeLobedVolume(spin,camera,target,output,size,'snow');}
function shadeLobedVolume(spin,camera,target,output,size,kind){
 const [X,Y,Z]=pumpkinView(spin,camera,target),d=Z.map(v=>-v);
 const shapes=LOBED_PARTS[kind].map(p=>{
  const project=v=>p.axes.map((a,i)=>pumpkinDot(a,v)/p.r[i]);
  const U=project(X),V=project(Y),D=project(d),O=project(Z.map((v,i)=>2*v-p.c[i]));
  return {p,U,V,D,O,A:pumpkinDot(D,D)};
 });
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=(2*(i+.5)/size-1)*1.07,v=(1-2*(j+.5)/size)*1.07,k=(j*size+i)*4;
  let hit=Infinity,best=null,aa=0,bb=0,cc=0;
  for(const s of shapes){
   const {U,V,D,O,A}=s,a=O[0]+u*U[0]+v*V[0],b=O[1]+u*U[1]+v*V[1],c=O[2]+u*U[2]+v*V[2];
   const B=a*D[0]+b*D[1]+c*D[2],C=a*a+b*b+c*c-1,disc=B*B-A*C;
   if(disc<0)continue;
   const t=(-B-Math.sqrt(disc))/A;
   if(t>=0&&t<hit){hit=t;best=s;aa=a+t*D[0];bb=b+t*D[1];cc=c+t*D[2];}
  }
  if(!best){output[k]=output[k+1]=output[k+2]=output[k+3]=0;continue;}
  const {p}=best,coords=[aa/p.r[0],bb/p.r[1],cc/p.r[2]],n=pumpkinUnit([0,1,2].map(a=>p.axes[0][a]*coords[0]+p.axes[1][a]*coords[1]+p.axes[2][a]*coords[2]));
  const nx=pumpkinDot(n,X),ny=pumpkinDot(n,Y),nz=pumpkinDot(n,Z);
  const x=X[0]*u+Y[0]*v+Z[0]*(2-hit),y=X[1]*u+Y[1]*v+Z[1]*(2-hit),z=X[2]*u+Y[2]*v+Z[2]*(2-hit);
  const light=.39+.61*Math.max(0,-.43*nx+.61*ny+.67*nz);
  const sheen=Math.pow(Math.max(0,-.28*nx+.38*ny+.88*nz),21)*.24;
  let rgb;
  if(kind==='snow'){
   // Object-space compressed snow texture, with subtle diffuse relief.
   // No detached lumps, craters, or hard shiny ice highlights.
   const coarse=Math.sin(x*17+y*23-z*12)*Math.sin(z*21-x*13+y*8);
   const fine=Math.sin(x*117-y*79+z*53)*Math.sin(z*139+x*61-y*97);
   const fleck=Math.sin(x*191+y*143+z*97)*Math.sin(x*127-y*173+z*211);
   const grain=.968+.023*coarse+.032*fine+.013*fleck;
   const shade=.60+.40*Math.max(0,-.42*nx+.61*ny+.67*nz);
   const crystal=Math.max(0,fleck-.83)*24;
   rgb=[247*shade,249*shade+4,253*shade+13].map(c=>c*grain+crystal);
  }else if(kind==='meteor'){
   const noise=.85+.12*Math.sin(x*19+y*11)*Math.cos(z*17-x*13);
   rgb=[142,118,92].map(c=>c*light*noise);
  }else if(kind==='bomb'){
   rgb=(p.part===0?[65,66,80]:p.part===1?[116,98,63]:p.part===2?[223,187,94]:[255,199,53]).map(c=>c*light+255*sheen*.6);
  }else if(p.part!==0){
   const veins=.87+.13*Math.sin(x*63+z*28+y*7);
   rgb=(p.part===1?[82,117,34]:[115,153,41]).map(c=>c*light*veins+255*sheen*.65);
  }else{
   const theta=Math.atan2(z,x),rib=(1+Math.cos(theta*10))/2;
   const grain=1+.025*Math.sin(theta*52+y*27)*Math.sin(y*91+x*39);
   const tone=(.89+.11*rib)*grain;
   rgb=[243,116,22].map((c,i)=>c*light*tone+255*sheen*(i===0?1:i===1?.79:.45));
   // Emissive carved face with dark bevels: attached to one side only.
   if(z<-.30){
    const edge=Math.max(pumpkinCarving(Math.abs(x),y,PUMPKIN_EYE),pumpkinCarving(x,y,PUMPKIN_NOSE),pumpkinCarving(x,y,PUMPKIN_MOUTH));
    if(edge>0){
     const glow=Math.min(1,edge/.052),floor=.60+.40*Math.max(0,1-Math.abs(y+.19)*1.5);
     rgb=[255,155+95*glow*floor,15+155*glow*floor].map(c=>c*(.82+.18*glow));
    }else if(edge>-.027){
     const rim=.54+.46*Math.min(1,-edge/.027);rgb=rgb.map(c=>c*rim);
    }
   }
  }
  for(let c=0;c<3;c++)output[k+c]=Math.round(rgb[c]);output[k+3]=255;
 }
 return output;
}

// Raycast actual 3D volume for non-spherical cosmetics.
export function shadeSolidEquipment(spin,camera,target,output,size,kind){
 if(kind==='skull')return shadePirateSkull(spin,camera,target,output,size);
 if(LOBED_PARTS[kind])return shadeLobedVolume(spin,camera,target,output,size,kind);
 if(!['puck','donut','dice','crystal','saturn','nut'].includes(kind))throw Error('Missing volumetric geometry for '+kind);
 const view=lookAt(camera,target),q=spin?.visualOrientation||spin?.orientation||[0,0,0,1],inv=[-q[0],-q[1],-q[2],q[3]];
 const rot=(v,qq)=>{const [x,y,z,w]=qq,[a,b,c]=v,t=[2*(y*c-z*b),2*(z*a-x*c),2*(x*b-y*a)];return [a+w*t[0]+y*t[2]-z*t[1],b+w*t[1]+z*t[0]-x*t[2],c+w*t[2]+x*t[1]-y*t[0]]};
 const X=rot([view[0],view[4],view[8]],inv),Y=rot([view[1],view[5],view[9]],inv),Z=rot([view[2],view[6],view[10]],inv),d=Z.map(v=>-v);
 const norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=(2*(i+.5)/size-1)*1.07,v=(1-2*(j+.5)/size)*1.07,k=(j*size+i)*4,o=X.map((x,k)=>x*u+Y[k]*v+Z[k]*2);
  let hit=Infinity,normal=null,part=0;
  const set=(t,n,p)=>{if(t>=0&&t<hit){hit=t;normal=n;part=p}};
  if(kind==='dice'||kind==='crystal'){
   // Intersect convex planes to retain real edges and faces at every angle.
   const planes=[];
   for(let axis=0;axis<3;axis++)for(const side of [-1,1]){
    const n=[0,0,0];n[axis]=side;planes.push([n,kind==='dice'?.52:.67]);
   }
   if(kind==='crystal')for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1])planes.push([[a,b,c],1.08]);
   let near=-Infinity,far=Infinity,N=null;
   for(const [n,b] of planes){
    const den=pumpkinDot(n,d),gap=b-pumpkinDot(n,o);
    if(Math.abs(den)<1e-8){if(gap<0){far=-Infinity;break;}continue;}
    const t=gap/den;
    if(den<0&&t>near){near=t;N=n;}else if(den>0)far=Math.min(far,t);
   }
   if(N&&near<=far&&near>=0)set(near,norm(N),0);
  }else if(kind==='saturn'){
   const R=.59,B=pumpkinDot(o,d),C=pumpkinDot(o,o)-R*R,D=B*B-C;
   if(D>=0){const t=-B-Math.sqrt(D);set(t,norm(o.map((v,i)=>v+t*d[i])),0);}
   // A real annular disc, not a fixed ellipse painted around the sphere.
   if(Math.abs(d[1])>1e-8)for(const side of [-1,1]){
    const t=(side*.025-o[1])/d[1],x=o[0]+t*d[0],z=o[2]+t*d[2],r=Math.hypot(x,z);
    if(r>=.64&&r<=.96)set(t,[0,side,0],1);
   }
   const A=d[0]**2+d[2]**2;
   if(A>1e-8)for(const r of [.64,.96]){
    const B=o[0]*d[0]+o[2]*d[2],C=o[0]**2+o[2]**2-r*r,D=B*B-A*C;
    if(D>=0)for(const t of [(-B-Math.sqrt(D))/A,(-B+Math.sqrt(D))/A]){
     if(Math.abs(o[1]+t*d[1])<=.025){const sign=r>.8?1:-1;set(t,norm([sign*(o[0]+t*d[0]),0,sign*(o[2]+t*d[2])]),1);}
    }
   }
  }else if(kind==='nut'){
   let near=-Infinity,far=Infinity,N=null,P=0;
   for(const [n,b,p] of NUT_PLANES){
    const den=pumpkinDot(n,d),gap=b-pumpkinDot(n,o);
    if(Math.abs(den)<1e-8){if(gap<0){far=-Infinity;break;}continue;}
    const t=gap/den;
    if(den<0&&t>near){near=t;N=n;P=p;}else if(den>0)far=Math.min(far,t);
   }
   if(N&&near<=far&&near>=0){
    const r=.39,x=o[0]+near*d[0],z=o[2]+near*d[2];
    if(x*x+z*z>=r*r)set(near,norm(N),P);
    else{
     const A=d[0]**2+d[2]**2,B=o[0]*d[0]+o[2]*d[2],C=o[0]**2+o[2]**2-r*r,D=B*B-A*C;
     if(A>1e-9&&D>=0){const t=(-B+Math.sqrt(D))/A;if(t>=near-1e-8&&t<=far)set(t,norm([-o[0]-t*d[0],0,-o[2]-t*d[2]]),3);}
    }
   }
  }else if(kind==='puck'){
   const h=.24,R=.91,A=d[0]**2+d[2]**2,B=2*(o[0]*d[0]+o[2]*d[2]),C=o[0]**2+o[2]**2-R*R,D=B*B-4*A*C;
   if(A>1e-9&&D>=0)for(const t of [(-B-Math.sqrt(D))/(2*A),(-B+Math.sqrt(D))/(2*A)]){const y=o[1]+t*d[1];if(Math.abs(y)<=h)set(t,norm([o[0]+t*d[0],0,o[2]+t*d[2]]),0);}
   if(Math.abs(d[1])>1e-9)for(const side of [-1,1]){const t=(side*h-o[1])/d[1],x=o[0]+t*d[0],z=o[2]+t*d[2];if(x*x+z*z<=R*R)set(t,[0,side,0],1);}
  }else if(kind==='donut'){
   // Signed distance to a torus, with its icing on the upper half.
   // Orthographic rays advance safely through the hole and curved body.
   const major=.59,minor=.29;
   for(let t=.8,step=0;step<38&&t<3.2;step++){
    const x=o[0]+t*d[0],y=o[1]+t*d[1],z=o[2]+t*d[2];
    const radial=Math.hypot(x,z),distance=Math.hypot(radial-major,y)-minor;
    if(distance<.006){const a=(radial-major)/Math.max(.001,radial);set(t,norm([x*a,y,z*a]),0);break;}
    t+=Math.max(.008,distance*.9);
   }
  }
  if(!normal){output[k]=output[k+1]=output[k+2]=output[k+3]=0;continue;}
  const [x,y,z]=o.map((a,i)=>a+hit*d[i]),n=rot(normal,q),light=.40+.60*Math.max(0,-.35*n[0]+.78*n[1]+.52*n[2]);
  let rgb;
  if(kind==='dice'){
   const axis=normal.findIndex(v=>Math.abs(v)>.9),sign=normal[axis]>0,other=[0,1,2].filter(v=>v!==axis),u=[x,y,z][other[0]],v=[x,y,z][other[1]];
   const num=axis===0?(sign?1:6):axis===1?(sign?2:5):(sign?3:4);
   const dots=[];
   if(num%2)dots.push([0,0]);
   if(num>=2)dots.push([-.25,-.25],[.25,.25]);
   if(num>=4)dots.push([-.25,.25],[.25,-.25]);
   if(num===6)dots.push([-.25,0],[.25,0]);
   rgb=(dots.some(p=>Math.hypot(u-p[0],v-p[1])<.085)?[203,68,57]:[240,228,203]).map(c=>c*light);
  }else if(kind==='crystal'){
   rgb=[133,216,237].map((c,i)=>Math.min(255,c*(.70+.55*light)+(i===2?12:0)));
  }else if(kind==='saturn'){
   const stripe=.92+.08*Math.sin(y*42),ring=.82+.18*Math.sin(Math.hypot(x,z)*110);
   rgb=(part===1?[238,220,171]:[219,193,142]).map(c=>c*light*(part===1?ring:stripe));
  }else if(kind==='nut'){
   // Chrome with broad studio reflection bands, thin bright bevels and darker threaded bore.
   const rad=Math.hypot(x,z),world=rot([x,y,z],q),band=.5+.5*Math.sin(5.2*n[1]+3.1*world[0]-2.7*world[2]);
   const shine=120*Math.max(0,-.35*n[0]+.65*n[1]+.67*n[2])**7;
   const rim=part===1?Math.max(0,1-Math.abs(rad-.43)/.045)*65:part===2?55:0;
   const thread=part===3?25*Math.cos(y*110-Math.atan2(z,x)*2):0;
   const chrome=(part===3?68:96)+100*band+shine+rim+thread;
   rgb=[chrome*.91,chrome*.98,chrome*1.07].map(c=>Math.min(255,c)/light);
  }else if(kind==='puck'){
   const rad=Math.hypot(x,z),angle=Math.atan2(z,x),mark=part===1&&Math.abs(rad-.53)<.018,grooves=part===0?.89+.11*Math.sin(angle*100):1;
   rgb=(mark?[110,118,126]:part===1?[62,67,73]:[44,48,53]).map(v=>v*grooves);
  }else if(kind==='donut'){
   // Object-space torus material inspired by the approved pink-glazed art.
   const a=Math.atan2(z,x),rad=Math.hypot(x,z);
   const phi=Math.atan2(y,rad-.59);
   const icing=y>-.032+.048*Math.sin(a*7)+.018*Math.cos(a*13);
   // Stable colored capsule-like sprinkles on the upper surface: they rotate with the dough.
   const row=Math.min(2,Math.max(0,Math.floor((phi+.12)/.98)));
   const around=(a+Math.PI)/(2*Math.PI)*11+row*.43;
   const cell=Math.floor(around),u=around-cell-.5;
   const v=(phi+.12)-row*.98-.49;
   const slant=Math.sin((cell+row*11)*2.399)*.65;
   const su=u+v*slant,sv=v-u*slant;
   const sprinkle=icing&&Math.hypot(Math.max(0,Math.abs(su)-.12)/.075,sv/.115)<1;
   const palette=[[250,218,49],[35,206,237],[255,246,233],[179,72,244],[250,67,133]];
   const grain=.97+.035*Math.sin(x*193+y*151+z*87)*Math.cos(z*133-x*79);
   const gloss=icing?Math.pow(Math.max(0,-.35*n[0]+.78*n[1]+.52*n[2]),14)*56:0;
   const dough=[244,159,61].map(c=>c*grain*(.90+.10*Math.cos(phi*3)));
   const glaze=[255,85,157].map(c=>c+gloss);
   rgb=sprinkle?palette[(cell+row*3)%palette.length]:icing?glaze:dough;
  }
  for(let c=0;c<3;c++)output[k+c]=Math.round(rgb[c]*light);output[k+3]=255;
 }
 return output;
}
export function drawSpinningBaseball(ctx,image,size,spin,camera=null,target=null,cache=null){
 const radius=size*.5;
 if(spin?.orientation&&camera&&target&&cache&&typeof document!=='undefined'&&
    (image?.naturalWidth||image?.width)>0){
  try{
   if(cache.image!==image||cache.mode!==cache.loadedMode){
    const srcCanvas=document.createElement('canvas');
    srcCanvas.width=image.naturalWidth||image.width;srcCanvas.height=image.naturalHeight||image.height;
    const srcCtx=srcCanvas.getContext('2d',{willReadFrequently:true});
    srcCtx.drawImage(image,0,0);
    const outCanvas=document.createElement('canvas');
    outCanvas.width=BALL_SURFACE_SIZE;outCanvas.height=BALL_SURFACE_SIZE;
    const outCtx=outCanvas.getContext('2d');
    cache.image=image;cache.loadedMode=cache.mode;
    const sourceImage=['beach','orange','rainbow','billiard','tennis','disco','bouncy','eyeball','candy','golf'].includes(cache.mode)?null:srcCtx.getImageData(0,0,srcCanvas.width,srcCanvas.height);
    cache.source=['beach','orange','rainbow','billiard','tennis','disco','bouncy','eyeball','candy','golf'].includes(cache.mode)?null:{width:sourceImage.width,height:sourceImage.height,
     data:cache.leatherColor?neutralizeBaseballLighting(sourceImage.data,sourceImage.width,sourceImage.height,cache.leatherColor):opaqueBaseballPixels(sourceImage.data,sourceImage.width,sourceImage.height)};
    cache.canvas=outCanvas;cache.context=outCtx;
    cache.frame=outCtx.createImageData(BALL_SURFACE_SIZE,BALL_SURFACE_SIZE);
   }
   if(cache.mode==='disco')shadeDiscoSphere(spin,camera,target,cache.frame.data,BALL_SURFACE_SIZE);
   else if(cache.mode==='beach')shadeBeachSphere(spin,camera,target,cache.frame.data,BALL_SURFACE_SIZE);
   else if(cache.mode==='tennis')shadeTennisSphere(spin,camera,target,cache.frame.data,BALL_SURFACE_SIZE);
   else if(cache.mode==='orange')shadeOrangeSphere(spin,camera,target,cache.frame.data,BALL_SURFACE_SIZE);
   else if(cache.mode==='billiard')shadeBilliardSphere(spin,camera,target,cache.frame.data,BALL_SURFACE_SIZE);
   else if(cache.mode==='golf')shadeGolfSphere(spin,camera,target,cache.frame.data,BALL_SURFACE_SIZE);
   else if(cache.mode==='candy')shadeCandySphere(spin,camera,target,cache.frame.data,BALL_SURFACE_SIZE);
   else if(cache.mode==='eyeball')shadeEyeballSphere(spin,camera,target,cache.frame.data,BALL_SURFACE_SIZE);
   else if(cache.mode==='bouncy')shadeBouncySphere(spin,camera,target,cache.frame.data,BALL_SURFACE_SIZE);
   else if(cache.mode==='rainbow')shadeRainbowSphere(spin,camera,target,cache.frame.data,BALL_SURFACE_SIZE);
   else shadeRollingSurface(cache.source.data,cache.source.width,cache.source.height,
    spin,camera,target,cache.frame.data,BALL_SURFACE_SIZE,!!cache.leatherColor,cache.textureRadius??.47,cache.mode==='snow'||cache.mode==='themed',cache.mode==='themed');
   cache.context.putImageData(cache.frame,0,0);
   ctx.drawImage(cache.canvas,-radius,-radius,size,size);
   return;
  }catch(error){
   // Unsupported/read-protected canvas still shows the original baseball.
   if(!cache.warned){console.warn('Sprite esférico no disponible',error);cache.warned=true}
  }
 }
 ctx.drawImage(image,-radius,-radius,size,size);
}

// Coloca el asset completo en el lienzo global, NO en el recorte del bateador.
// El plano se pinta detrás del personaje; los brazos tapan la empuñadura.
// Register visible soles, rather than the transparent canvas edge.
export function batterOriginY(groundY,heightPx,registration){return groundY-heightPx*(registration?.footY??1)}
export function batterFrameHeight(referenceHeight,outfitId,registration,pose='ready'){return referenceHeight*(registration?(OUTFIT_FRAME_LAYOUT[outfitId]?.[pose]?.scale??OUTFIT_RENDER_SCALE[outfitId]??1):1)}
export function batterRegistration(outfitId,pose,isBaked){
 if(!isBaked)return null;
 const anchor=OUTFIT_WEAPON_POSES[outfitId]?.[pose]||WEAPON_POSES[pose]||WEAPON_POSES.ready;
 const frame=OUTFIT_FRAME_LAYOUT[outfitId]?.[pose];
 return {...anchor,foot:anchor.foot??.47,footY:frame?.footY??anchor.footY??1};
}
// Visual only: scale around the registered hand, not around the canvas center.
// The registered tip determines direction only. Its distance varies with
// the artwork crop and must not determine the size of the equipped weapon.
// Reference dimensions describe the opaque classic-bat canvas as a fallback.
export const WEAPON_REFERENCE_BOUNDS=Object.freeze({left:0,top:0,right:310,bottom:116});
export const WEAPON_LENGTH_RATIO=Object.freeze({microfono:.50,llave:.56,sarten:.56,guitarra:.60});
export function weaponAlphaBounds(data,width,height){
 let left=width,top=height,right=0,bottom=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]>=32){
  left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);
 }
 return right>left&&bottom>top&&right>18?{left,top,right,bottom}:WEAPON_REFERENCE_BOUNDS;
}
function measureWeaponBounds(image){
 try{
  const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
  if(w!==320||h!==116)return WEAPON_REFERENCE_BOUNDS;
  const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):globalThis.document?.createElement?.('canvas');
  if(!canvas)return WEAPON_REFERENCE_BOUNDS;
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d',{willReadFrequently:true});if(!c)return WEAPON_REFERENCE_BOUNDS;
  c.drawImage(image,0,0);
  return weaponAlphaBounds(c.getImageData(0,0,w,h).data,w,h);
 }catch{return WEAPON_REFERENCE_BOUNDS;}
}
export function weaponRenderScale(placement,height,batId,pose,outfitId,bounds=WEAPON_REFERENCE_BOUNDS,referenceHeight=height,sole){
 const a=OUTFIT_WEAPON_POSES[outfitId]?.[pose]||WEAPON_POSES[pose]||WEAPON_POSES.ready;
 const target=referenceHeight*(WEAPON_LENGTH_RATIO[batId]??.64);
 const reach=Math.max(32,bounds.right-18);
 // Keep the approved aspect ratio, and prevent wide heads dominating the skin.
 let scale=Math.min(target/reach,referenceHeight*.24/Math.max(1,bounds.bottom-bounds.top));
 const sn=Math.sin(placement.angle),cs=Math.cos(placement.angle);
 // Downward stances (cricket, goalkeeper) must not put the bat through the floor.
 if(sn>.08){
  const down=Math.max(...[bounds.left-18,bounds.right-18].flatMap(x=>[bounds.top-58,bounds.bottom-58].map(y=>x*sn+y*cs)));
  const clearance=height*((sole??a.footY??1)-a.grip[1]-.015);
  if(down>0&&clearance>0)scale=Math.min(scale,clearance/down);
 }
 return {x:scale,y:scale};
}
// Legacy registered tip scale, retained for metadata/placement compatibility.

export const WEAPON_HAND_SCALE=Object.freeze({llave:1.22,sarten:1.28,guitarra:1.32,microfono:1.28});
export function weaponPlacement(pose,originX,originY,width,height,outfitId,batId){
 const anchor=OUTFIT_WEAPON_POSES[outfitId]?.[pose]||WEAPON_POSES[pose]||WEAPON_POSES.ready;
 const [gx,gy]=anchor.grip,[tx,ty]=anchor.tip;
 const dx=(tx-gx)*width,dy=(ty-gy)*height;
 return {x:originX+gx*width,y:originY+gy*height,
  angle:Math.atan2(dy,dx),scale:Math.hypot(dx,dy)/292*(Object.hasOwn(WEAPON_HAND_SCALE,batId)?WEAPON_HAND_SCALE[batId]:1)};
}

export const SQUIRREL_CELL=144;
export function squirrelSpriteFrame(p){
 if(p.stage==='run')return Math.floor(p.clock*12)%4;
 if(p.stage==='alert')return 4;
 if(p.stage==='sniff')return [5,6,5,6,7][Math.min(4,Math.floor(Math.max(0,p.local-.22)*6))];
 if(p.stage==='reach')return 8;
 if(p.stage==='grab'||p.stage==='turn')return 9;
 if(p.stage==='escape')return [10,11,10,9][Math.floor(p.clock*15)%4];
 return 4;
}
export class BatterSprites{
 constructor(canvas){
  this.canvas=canvas;
  this.ctx=canvas?.getContext?.('2d',{alpha:true})||null;
  this.images={};this.ready=false;this.ballLoaded=false;
  this.lastWidth=0;this.lastHeight=0;this.lastRatio=0;this.ballSurfaceCache={};this.styledPoses=new Map();this.styledBalls=new Map();this.bakedImages=new Map();this.bakedRequests=new Map();this.weaponBounds=new Map();this.equipmentReady=false;
 }
 load(){
  if(!this.ctx||typeof Image==='undefined')return Promise.resolve(false);
  const loaders=Object.entries({...BATTER_ASSETS,pitcher:PITCHER_ATLAS}).map(([key,url])=>new Promise(resolve=>{
   const picture=new Image();
   picture.onload=()=>{this.images[key]=picture;resolve(true)};
   picture.onerror=()=>{console.warn('Asset no disponible',url);resolve(false)};
   picture.src=url;
  }));
  return Promise.all(loaders).then(()=>{
   this.ready=!!this.images.ready;
   this.ballLoaded=!!this.images.ball;
   return this.ready;
  });
 }
 // Dynamic image loader with cached failures, so missing files never trigger
 // repeated network requests in the 60 FPS renderer.
 loadBaked(url){
  if(this.bakedImages.has(url))return Promise.resolve(this.bakedImages.get(url));
  if(this.bakedRequests.has(url))return this.bakedRequests.get(url);
  if(typeof Image==='undefined')return Promise.resolve(null);
  const pending=new Promise(resolve=>{
   const image=new Image();
   image.decoding='async';
   image.onload=()=>{if(url.includes('/baked/bats/'))this.weaponBounds.set(url,measureWeaponBounds(image));this.bakedImages.set(url,image);resolve(image)};
   image.onerror=()=>{this.bakedImages.set(url,null);resolve(null)};
   image.src=url;
  }).then(result=>{this.bakedRequests.delete(url);return result});
  this.bakedRequests.set(url,pending);
  return pending;
 }
 prepareEquipment(save){
  if(!save)return Promise.resolve(false);
  const outfit=OUTFITS.some(x=>x.id===save.equippedOutfit)?save.equippedOutfit:'red';
  const bat=COSMETICS.some(x=>x.id===save.equipped)?save.equipped:'classic';
  const ball=BALL_STYLES.some(x=>x.id===save.equippedBall)?save.equippedBall:'classic';
  const key=[outfit,bat,ball].join('/');
  if(key===this.equipmentKey&&this.equipmentReady)return Promise.resolve(true);
  this.equipmentKey=key;this.equipmentReady=false;
  const paths=equippedAssetPaths(outfit,bat,ball);
  return Promise.all(paths.map(p=>this.loadBaked(p))).then(assets=>{
   const success=assets.every(Boolean);
   if(this.equipmentKey===key){this.equipmentReady=success;this.styledPoses.clear();this.ballSurfaceCache={}}
   return success;
  });
 }
 getStyledPose(pose,save){
  const original=this.images[pose==='sweep'?'follow':pose];
  if(!original||!save)return original;
  const outfit=OUTFITS.find(i=>i.id===save.equippedOutfit)||OUTFITS[0];
  const bat=COSMETICS.find(i=>i.id===save.equipped)||COSMETICS[0];
  const key=[pose,outfit.id,bat.id].join('/');
  if(this.styledPoses.has(key))return this.styledPoses.get(key);
  const dressed=this.bakedImages.get(bakedAssetUrl('outfit',outfit.id,pose));
  if(!dressed)return original;
  const batless=this.bakedImages.get(bakedAssetUrl('outfit',outfit.id,pose,true));
  const weapon=this.bakedImages.get(bakedAssetUrl('bat',bat.id));
  // Antes se componía todo en un canvas del tamaño del personaje: al salir
  // del borde el bate se RECORTABA. La capa principal lo dibuja entero detrás.
  if(!batless||!weapon)return dressed;
  this.styledPoses.set(key,batless);
  return batless;
 }
 getStyledBall(save){
  const item=BALL_STYLES.find(i=>i.id===save?.equippedBall)||BALL_STYLES[0];
  return this.bakedImages.get(bakedAssetUrl('ball',item.id))||this.images.ball;
 }
 // El mismo dibujo equipado se usa desde el lanzamiento del pitcher hasta
 // el último rebote. Nunca aparece una pelota blanca que se transforma al batear.
 drawEquippedBall(ctx,game,size,spin,camera,target){
  const image=this.getStyledBall(game.save);
  if(!image)return;
  const item=BALL_STYLES.find(ball=>ball.id===game.save?.equippedBall)||BALL_STYLES[0];
  // La misma pelota aprobada se proyecta como esfera desde el golpe:
  // backspin en vuelo y topspin tras el primer bote, sin girar como moneda.
  // Su copia UV se rellena internamente, SIN alterar el dibujo original.
  // Keep the same spherical projection even at zero speed: no texture snap.
  if(item.id==='sol'&&spin?.orientation&&camera&&target){
   // Corona is hot plasma, not a rigid painted wheel. Keep the approved
   // silhouette and reproject the central photosphere using world-space spin.
   ctx.drawImage(image,-size*.5,-size*.5,size,size);
   this.ballSurfaceCache.mode='solar';
   this.ballSurfaceCache.leatherColor=null;
   this.ballSurfaceCache.textureRadius=.35;
   drawSpinningBaseball(ctx,image,size*.72,spin,camera,target,this.ballSurfaceCache);
   return;
  }
  if(item.id==='disco'&&camera&&target){
   this.ballSurfaceCache.mode='disco';this.ballSurfaceCache.leatherColor=null;
   this.ballSurfaceCache.textureRadius=.47;
   drawSpinningBaseball(ctx,image,size,spin||{orientation:[0,0,0,1]},camera,target,this.ballSurfaceCache);
   return;
  }
  if(item.id==='golf'&&camera&&target){
   this.ballSurfaceCache.mode='golf';this.ballSurfaceCache.leatherColor=null;this.ballSurfaceCache.textureRadius=.47;
   drawSpinningBaseball(ctx,image,size,spin||{orientation:[0,0,0,1]},camera,target,this.ballSurfaceCache);return;
  }
  if(item.id==='caramelo'&&camera&&target){
   this.ballSurfaceCache.mode='candy';this.ballSurfaceCache.leatherColor=null;this.ballSurfaceCache.textureRadius=.47;
   drawSpinningBaseball(ctx,image,size,spin||{orientation:[0,0,0,1]},camera,target,this.ballSurfaceCache);return;
  }
  if(item.id==='ojo'&&camera&&target){
   this.ballSurfaceCache.mode='eyeball';this.ballSurfaceCache.leatherColor=null;this.ballSurfaceCache.textureRadius=.47;
   let eyeSpin=spin||{orientation:[0,0,0,1]};
   // Final cinematic gaze is visual only, never modifies physical spin.
   if(game.state==='orbit'||game.state==='rest'){
    const d=camera.map((v,i)=>v-(game.ball?[game.ball.x,game.ball.y,game.ball.z][i]:target[i])),len=Math.hypot(...d)||1;
    const [x,y,z]=d.map(v=>v/len);
    const desired=z<-.99999?[0,1,0,0]:[-y,x,0,1+z],norm=Math.hypot(...desired)||1;
    const q=desired.map(v=>v/norm),from=eyeSpin.visualOrientation||eyeSpin.orientation;
    const t=game.state==='orbit'?Math.min(1,(game.shotOrbit?.elapsed||0)/.85):1;
    const smooth=t*t*(3-2*t),sign=from.reduce((s,v,i)=>s+v*q[i],0)<0?-1:1;
    const mix=from.map((v,i)=>v*(1-smooth)+q[i]*sign*smooth),n=Math.hypot(...mix)||1;
    eyeSpin={...eyeSpin,visualOrientation:mix.map(v=>v/n)};
   }
   drawSpinningBaseball(ctx,image,size,eyeSpin,camera,target,this.ballSurfaceCache);return;
  }
  if(item.id==='saltarina'&&camera&&target){
   this.ballSurfaceCache.mode='bouncy';this.ballSurfaceCache.leatherColor=null;this.ballSurfaceCache.textureRadius=.47;
   drawSpinningBaseball(ctx,image,size,spin||{orientation:[0,0,0,1]},camera,target,this.ballSurfaceCache);return;
  }
  if(item.id==='arcoiris'&&camera&&target){
   this.ballSurfaceCache.mode='rainbow';
   this.ballSurfaceCache.leatherColor=null;
   this.ballSurfaceCache.textureRadius=.47;
   drawSpinningBaseball(ctx,image,size,spin||{orientation:[0,0,0,1]},camera,target,this.ballSurfaceCache);
   return;
  }
  if(item.id==='tenis'&&camera&&target){
   this.ballSurfaceCache.mode='tennis';
   this.ballSurfaceCache.leatherColor=null;
   this.ballSurfaceCache.textureRadius=.47;
   drawSpinningBaseball(ctx,image,size,spin?.orientation?spin:{orientation:[0,0,0,1]},camera,target,this.ballSurfaceCache);
   return;
  }
  if(item.id==='naranja'&&camera&&target){
   this.ballSurfaceCache.mode='orange';
   this.ballSurfaceCache.leatherColor=null;
   this.ballSurfaceCache.textureRadius=.47;
   drawSpinningBaseball(ctx,image,size,spin||{orientation:[0,0,0,1]},camera,target,this.ballSurfaceCache);
   return;
  }
  if(item.id==='billar8'&&camera&&target){
   this.ballSurfaceCache.mode='billiard';
   this.ballSurfaceCache.leatherColor=null;
   this.ballSurfaceCache.textureRadius=.47;
   drawSpinningBaseball(ctx,image,size,spin||{orientation:[0,0,0,1]},camera,target,this.ballSurfaceCache);
   return;
  }
  if(item.id==='playa'&&camera&&target){
   // Use the approved panel art on a spherical surface rather than rotating
   // the entire billboard about the camera axis. Preserve the same visual
   // quaternion and backspin-to-topspin transition as the standard ball.
   this.ballSurfaceCache.mode='beach';
   this.ballSurfaceCache.leatherColor=null;
   this.ballSurfaceCache.textureRadius=.47;
   drawSpinningBaseball(ctx,image,size,spin||{orientation:[0,0,0,1]},camera,target,this.ballSurfaceCache);
   return;
  }
  if(item.design==='baseball'&&spin?.orientation&&camera&&target){
   this.ballSurfaceCache.mode='baseball';
   this.ballSurfaceCache.textureRadius=.47;
   // Metallic gold has deliberate reflections; ordinary leather is de-lit.
   this.ballSurfaceCache.leatherColor=item.id==='dorada'?null:item.color;
   drawSpinningBaseball(ctx,image,size,spin,camera,target,this.ballSurfaceCache);
   return;
  }
  if((['soccer','bowling'].includes(item.design)||ballShapeProfile(item).renderMode==='volume')&&camera&&target&&typeof document!=='undefined'){
   try{
    const cache=this.solidBallCache??={};const n=80;
    if(!cache.canvas){cache.canvas=document.createElement('canvas');cache.canvas.width=cache.canvas.height=n;cache.ctx=cache.canvas.getContext('2d');cache.frame=cache.ctx.createImageData(n,n);}
    if(item.design==='bowling')shadeBowling(spin,camera,target,cache.frame.data,n);
    else if(item.design==='soccer')shadeFootball(spin,camera,target,cache.frame.data,n);
    else shadeSolidEquipment(spin,camera,target,cache.frame.data,n,item.design);
    cache.ctx.putImageData(cache.frame,0,0);ctx.drawImage(cache.canvas,-size*.5,-size*.5,size,size);return;
   }catch(error){/* original artwork is safe fallback */}
  }
  if(!['baseball','soccer','bowling'].includes(item.design)&&ballShapeProfile(item).renderMode==='sphere'&&camera&&target){
   this.ballSurfaceCache.mode='themed';this.ballSurfaceCache.leatherColor=item.color;this.ballSurfaceCache.textureRadius=.39;
   drawSpinningBaseball(ctx,image,size,spin||{orientation:[0,0,0,1]},camera,target,this.ballSurfaceCache);return;
  }
  // If a canvas is unavailable, the approved preview is static; never
  // rotate an entire flat card. Every production design is declared in 3D.

  ctx.drawImage(image,-size*.5,-size*.5,size,size);
 }
 resize(pitching=false){
  const canvas=this.canvas,ctx=this.ctx;
  if(!ctx||!canvas)return null;
  const width=canvas.clientWidth||window.innerWidth,height=canvas.clientHeight||window.innerHeight;
  const ratio=Math.min(window.devicePixelRatio||1,pitching?3:2);
  if(width!==this.lastWidth||height!==this.lastHeight||ratio!==this.lastRatio){
   canvas.width=Math.ceil(width*ratio);canvas.height=Math.ceil(height*ratio);
   this.lastWidth=width;this.lastHeight=height;this.lastRatio=ratio;
  }
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,width,height);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  return {width,height};
 }
 drawPremiumSquirrel(game,camera,target,width,height,zoom){
  const atlas=this.images.squirrel,plan=game.ball?.squirrelPlan,ctx=this.ctx;
  if(!atlas||!plan||game.state!=='squirrel')return false;
  const p=tunnelSquirrelPose(plan);if(p.done)return true;
  // Hide the billboard behind the actual mouth, never paint over the wall.
  const inside=(p.x-p.edge)*p.side;
  if(inside>-.15)return p.lift>0;
  const point={x:p.x,y:p.y+1.55,z:p.z};
  if(farSolidObscuresPoint(camera,point)||stadiumContainersObscurePoint(camera,point)||stadiumScoreboardObscuresPoint(camera,point)||championStatueObscuresPoint(camera,point))return p.lift>0;
  const hit=traceBuildingCollision({x:camera[0],y:camera[1],z:camera[2]},point,.05,game.brokenWindows);
  if(hit&&hit.t<.98)return p.lift>0;
  const foot=projectToScreen(camera,target,[p.x,p.y,p.z],width,height,zoom),
   top=projectToScreen(camera,target,[p.x,p.y+4.4,p.z],width,height,zoom),
   front=projectToScreen(camera,target,[p.x+p.fx*2,p.y,p.z+p.fz*2],width,height,zoom);
  if(!foot||!top||!front)return p.lift>0;
  const size=Math.max(22,Math.min(180,Math.abs(top.y-foot.y)*1.32));
  const frame=squirrelSpriteFrame(p),flip=front.x<foot.x?-1:1;
  ctx.save();ctx.globalAlpha=.22;ctx.fillStyle='#19241b';ctx.beginPath();ctx.ellipse(foot.x,foot.y,size*.26,size*.075,0,0,Math.PI*2);ctx.fill();ctx.restore();
  ctx.save();ctx.translate(foot.x,foot.y);ctx.scale(flip,1);
  ctx.drawImage(atlas,(frame%4)*SQUIRREL_CELL,Math.floor(frame/4)*SQUIRREL_CELL,SQUIRREL_CELL,SQUIRREL_CELL,-size*.56,-size*.965,size,size);
  ctx.restore();
  // Ball remains a separate equipped asset. Blend to the chest as the
  // reaching pose becomes a grip, then follow that grip through the run.
  if(p.lift>0&&this.ballLoaded){
   const landing=projectToScreen(camera,target,[plan.landing.x,plan.landing.y,plan.landing.z],width,height,zoom);
   const handX=foot.x+flip*size*.18,handY=foot.y-size*.40;
   const mix=p.lift,px=landing?landing.x+(handX-landing.x)*mix:handX,py=landing?landing.y+(handY-landing.y)*mix:handY;
   ctx.save();ctx.translate(px,py);
   this.drawEquippedBall(ctx,game,Math.max(14,size*.36),game.ball.spin,camera,target);ctx.restore();
  }
  return p.lift>0;
 }
 drawPremiumBalloons(game,camera,target,width,height,zoom){
  const art=this.images.balloon,ctx=this.ctx;if(!art||!camera||!target||game.state==='menu')return;
  const plan=game.ball?.balloonPlan,poses=plan?[balloonPose(plan)]:game.ball?.balloonUsed?[]:game.balloonSites||[];
  for(const p of poses){
   if(Math.abs(p.z-camera[2])>800||Math.abs(p.x-camera[0])>450)continue;
   const foot=projectToScreen(camera,target,[p.x,p.y,p.z],width,height,zoom),top=projectToScreen(camera,target,[p.x,p.y+BALLOON_HEIGHT,p.z],width,height,zoom);
   if(!foot||!top)continue;
   const h=Math.abs(top.y-foot.y),w=h*art.naturalWidth/art.naturalHeight;if(h<2||foot.x< -w||foot.x>width+w||foot.y< -h||top.y>height+h)continue;
   if(farSolidObscuresPoint(camera,{x:p.x,y:p.y+BALLOON_HEIGHT*.5,z:p.z})||riverValleyObscuresPoint(camera,{x:p.x,y:p.y+BALLOON_HEIGHT*.5,z:p.z}))continue;
   ctx.save();ctx.translate(foot.x,foot.y);ctx.rotate(p.sway||0);ctx.drawImage(art,-w*.5,-h,w,h);ctx.restore();
   if(plan&&p.phase==='capture'&&!game.save?.reducedEffects&&ctx.arc){
    const from=projectToScreen(camera,target,[game.ball.x,game.ball.y,game.ball.z],width,height,zoom),to=projectToScreen(camera,target,[p.x,p.y+3.1,p.z],width,height,zoom);
    if(from&&to){ctx.save();ctx.fillStyle='#ffdc75';for(let i=0;i<9;i++){const u=(i/9+(game.clock||0)*1.8)%1;ctx.globalAlpha=(1-u)*.85;ctx.beginPath();ctx.arc(from.x+(to.x-from.x)*u+Math.sin(u*Math.PI*3)*4,from.y+(to.y-from.y)*u,1.4+2*u,0,Math.PI*2);ctx.fill();}ctx.restore();}
   }
  }
 }
 draw(game,zoom=62){
  const ctx=this.ctx,dimensions=this.resize(game.state==='pitching'&&!game.save?.batterySaver);
  if(!ctx||!dimensions)return;
  const {width,height}=dimensions;
  const camera=game.fxCamera||game.camera,target=game.target;
  if(this.images.gull&&game.state!=='menu'&&camera&&target){
   const t=game.clock||0,atlas=this.images.gull;
   for(const bird of visibleGulls(t,camera,game.gullHits)){
    const p=projectToScreen(camera,target,[bird.x,bird.y,bird.z],width,height,zoom);
    if(!p||p.x< -40||p.x>width+40||p.y< -40||p.y>height+40)continue;
    const edge=projectToScreen(camera,target,[bird.x+2.8,bird.y,bird.z],width,height,zoom);
    const size=Math.max(10,Math.min(150,edge?Math.abs(edge.x-p.x)*2:14));
    const from={x:camera[0],y:camera[1],z:camera[2]},to={x:bird.x,y:bird.y,z:bird.z};
    const blocked=traceBuildingCollision(from,to,.05,game.brokenWindows);
    if(blocked&&blocked.t<.98)continue;
    const frame=gullFrame(t,bird),flip=edge&&((edge.x-p.x)*bird.dir<0);
    ctx.save();ctx.translate(p.x,p.y);if(flip)ctx.scale(-1,1);
    ctx.drawImage(atlas,(frame%3)*GULL_CELL,Math.floor(frame/3)*GULL_CELL,GULL_CELL,GULL_CELL,-size/2,-size/2,size,size);
    ctx.restore();
   }
  }
  this.drawPremiumBalloons(game,camera,target,width,height,zoom);
  const squirrelHoldsBall=this.drawPremiumSquirrel(game,camera,target,width,height,zoom);
  // Draw behind the batter and the independent pitch/flight ball.
  const pitcherFrame=selectPitcherFrame(game),pitcherAtlas=this.images.pitcher;
  if(pitcherAtlas&&pitcherFrame!==null&&camera&&target&&camera[2]<PITCHER_Z+4&&camera[1]<100){
   const pp=pitcherPose(game),anchor=PITCHER_FRAMES[pitcherFrame];
   const shift=(pitcherFrame===4||pitcherFrame===5)?pp.shift||0:0;
   const lift=pitcherFrame===4?Math.max(.7,pp.lift||0):0;
   const foot=projectToScreen(camera,target,[shift,.76+lift,PITCHER_Z],width,height,zoom);
   const top=projectToScreen(camera,target,[shift,6.7+lift,PITCHER_Z],width,height,zoom);
   const ground=projectToScreen(camera,target,[shift,.78,PITCHER_Z],width,height,zoom);
   if(foot&&top&&ground&&foot.w>0&&foot.x>-width&&foot.x<2*width){
    const scale=Math.min(height*1.25,Math.abs(foot.y-top.y))/478;
    if(scale>.012){
     ctx.save();
     ctx.fillStyle='rgba(37,25,15,.22)';ctx.beginPath();ctx.ellipse(ground.x,ground.y,Math.max(2,94*scale),Math.max(1,16*scale),0,0,Math.PI*2);ctx.fill();
     ctx.drawImage(pitcherAtlas,(pitcherFrame%3)*512,Math.floor(pitcherFrame/3)*512,512,512,foot.x-anchor.x*scale,foot.y-anchor.y*scale,512*scale,512*scale);
     ctx.restore();
    }
   }
  }
  drawCinematicAccents(ctx,game,camera,target,width,height,zoom);
  const pose=selectBatterPose({...game,swingElapsed:game.visualSwingElapsed??game.swingElapsed});
  const sprite=this.getStyledPose(pose,game.save);
  if(this.ready&&sprite){
   const foot=projectToScreen(camera,target,[-2.3,.10,-5],width,height,zoom);
   const crown=projectToScreen(camera,target,[-2.3,8.2,-5],width,height,zoom);
   if(foot&&crown){
    const referenceHeight=Math.max(180,Math.min(height*.60,Math.abs(foot.y-crown.y)*.78));
    const outfitId=OUTFITS.find(o=>o.id===game.save?.equippedOutfit)?.id??OUTFITS[0].id;
    const registration=batterRegistration(outfitId,pose,sprite!==this.images[pose==='sweep'?'follow':pose]);
    const heightPx=batterFrameHeight(referenceHeight,outfitId,registration,pose);
    const widthPx=heightPx*((sprite.naturalWidth||sprite.width)/(sprite.naturalHeight||sprite.height));
    const originX=foot.x-widthPx*(registration?.foot??.47);
    const originY=batterOriginY(foot.y,heightPx,registration);
    ctx.save();
    // Una sombra mínima bajo el sprite lo integra en el estadio 3D.
    ctx.fillStyle='rgba(4,22,31,.26)';
    ctx.beginPath();ctx.ellipse(foot.x,foot.y+2,widthPx*.26,Math.max(5,heightPx*.022),0,0,Math.PI*2);ctx.fill();
    if(!game.save?.reducedEffects&&game.state==='swinging'&&this.images.trail){
     ctx.globalAlpha=Math.max(0,.78-(game.visualSwingElapsed??game.swingElapsed??0)*5);
     ctx.drawImage(this.images.trail,originX-18,originY+heightPx*.23,widthPx*1.7,heightPx*.54);
     ctx.globalAlpha=1;
    }
    // Arma por detrás del cuerpo sobre el canvas COMPLETO de pantalla.
    // No hay límite de recorte a la silueta de la pose.
    const selectedBat=COSMETICS.find(c=>c.id===game.save?.equipped)||COSMETICS[0];
    const selectedOutfit=OUTFITS.find(c=>c.id===game.save?.equippedOutfit)||OUTFITS[0];
    if(pose){
     const weapon=this.bakedImages.get(bakedAssetUrl('bat',selectedBat.id));
     const withoutBat=this.bakedImages.get(bakedAssetUrl('outfit',selectedOutfit.id,pose,true));
     if(weapon&&withoutBat&&sprite===withoutBat){
      const p=weaponPlacement(pose,originX,originY,widthPx,heightPx,selectedOutfit.id,selectedBat.id);
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);
      const size=weaponRenderScale(p,heightPx,selectedBat.id,pose,selectedOutfit.id,this.weaponBounds.get(bakedAssetUrl('bat',selectedBat.id)),referenceHeight,registration?.footY);
      ctx.scale(size.x,size.y);
      ctx.drawImage(weapon,-18,-58);
      ctx.restore();
     }
    }
    // Las manos y el cuerpo se pintan encima de la empuñadura.
    ctx.drawImage(sprite,originX,originY,widthPx,heightPx);
    if(!game.save?.reducedEffects&&game.state==='swinging'&&game.pendingShot?.quality!=='miss'&&(game.visualSwingElapsed??game.swingElapsed??0)<.085&&this.images.spark){
     const alpha=Math.max(0,1-(game.visualSwingElapsed??game.swingElapsed??0)*11);
     ctx.globalAlpha=alpha;
     ctx.drawImage(this.images.spark,originX+widthPx*.75,originY+heightPx*.39,Math.min(100,widthPx*.58),Math.min(100,widthPx*.58));
    }
    ctx.restore();
   }
  }
  if(!game.save?.reducedEffects)game.impactFX?.draw?.(ctx,camera,target,width,height,zoom);
  // Pelota del pitcher, dibujada en el mismo overlay 2D y con el mismo
  // equipamiento que la pelota física del batazo.
  if(game.state==='pitching'&&camera&&target)drawMomentumArc(ctx,game,p=>projectToScreen(camera,target,p,width,height,zoom));
  const pitchPosition=this.ballLoaded&&['pitching','aiming','swinging','whiff'].includes(game.state)
   ?pitcherBallPosition((game.pitchElapsed||0)/(game.pitchDuration||1.52)):null;
  if(pitchPosition){
   const p=projectToScreen(camera,target,[pitchPosition.x,pitchPosition.y,pitchPosition.z],width,height,zoom);
   if(p&&p.x>-90&&p.x<width+90&&p.y>-90&&p.y<height+90){
    const edge=projectToScreen(camera,target,[pitchPosition.x+.72,pitchPosition.y,pitchPosition.z],width,height,zoom);
    const projected=edge?Math.hypot(edge.x-p.x,edge.y-p.y):12;
    const size=Math.max(11,Math.min(36,ballSpriteDiameter(projected,width)*.78));
    if(game.save?.equippedBall==='disco'&&discoLightAllowed(pitchPosition,camera,game.brokenWindows))drawDiscoLight(ctx,p.x,p.y,size,game.clock,game.save?.reducedEffects);
    ctx.save();ctx.translate(p.x,p.y);
    this.drawEquippedBall(ctx,game,size,pitchBallSpin(game.pitchElapsed),camera,target);
    ctx.restore();
    drawClassicFocus(ctx,p.x,p.y,size,game);
   }
  }
  if(!squirrelHoldsBall&&this.ballLoaded&&game.ball&&['flight','landing','rest','orbit','squirrel','balloon'].includes(game.state)){
   const b=game.ball;
   if(b.tunnelEntry||b.waterState?.submerged)return;
   const p=projectToScreen(camera,target,[b.x,b.y,b.z],width,height,zoom);
   if(p&&p.x>-160&&p.x<width+160&&p.y>-160&&p.y<height+160){
    const edge=projectToScreen(camera,target,[b.x+1.45,b.y,b.z],width,height,zoom);
    const radiusPx=edge?Math.hypot(edge.x-p.x,edge.y-p.y):15;
    const size=ballSpriteDiameter(radiusPx,width);
    const departureSize=['squirrel','balloon'].includes(game.state)?Math.max(12,Math.min(46,radiusPx*2)):game.launchView&&game.state==='flight'?Math.max(2,Math.min(36,radiusPx*2)):size;
    // The departure shot uses natural perspective, not the follow camera's
    // minimum cinematic size, so the ball visibly recedes from the batter.

    // Sombra proyectada sobre la superficie física: hierba, asfalto, tejado o agua.
    const surface=surfaceBelowBall(b);
    const clearance=b.y-1.45-surface.y;
    const item=BALL_STYLES.find(ball=>ball.id===game.save?.equippedBall)||BALL_STYLES[0];
    const bounce=ballBounceCompression(item.id,b.bounceVisual||0,game.state);
    // The special-ball artwork has a slight transparent rim; the projected
    // baseball sphere fills its canvas. Correct only near actual support.
    const visibleRadius=ballShapeProfile(item).renderMode==='volume'?equipmentVisibleRadius(item.design,b.spin,camera,target):item.design==='baseball'||['playa','naranja','arcoiris','tenis','disco'].includes(item.id)?.5:.47;
    const support=!(game.state==='squirrel'&&b.squirrelPlan?.elapsed>=b.squirrelPlan?.approach)&&!b.waterState&&clearance>=-.18&&clearance<2.9
     ?projectToScreen(camera,target,[b.x,Math.max(surface.y,b.y-1.45),b.z],width,height,zoom):null;
    const groundedY=diameter=>!support?p.y:item.design==='nut'
     ?nutGroundedScreenY(p.y,support.y,diameter,clearance,b.spin,camera,target,b.shapeRest?.normal||b.nutRestNormal||b.nutRollNormal||[0,1,0])
     :ballGroundedScreenY(p.y,support.y,diameter,clearance,bounce,visibleRadius);
    const visualY=groundedY(size),drawnY=departureSize===size?visualY:groundedY(departureSize);
    const shadow=projectToScreen(camera,target,[b.x,surface.y+.08,b.z],width,height,zoom);
    if(shadow&&!b.waterState&&!riverValleyObscuresPoint(camera,{x:b.x,y:surface.y+.08,z:b.z})&&!farSolidObscuresPoint(camera,{x:b.x,y:surface.y+.08,z:b.z})&&!championStatueObscuresPoint(camera,{x:b.x,y:surface.y+.08,z:b.z})&&!stadiumContainersObscurePoint(camera,{x:b.x,y:surface.y+.08,z:b.z})&&!stadiumScoreboardObscuresPoint(camera,{x:b.x,y:surface.y+.08,z:b.z})&&shadow.x>-80&&shadow.x<width+80&&shadow.y>-80&&shadow.y<height+80){
     const altitude=item.design==='nut'?Math.max(0,clearance):Math.max(0,b.y-surface.y);
     ctx.save();
     ctx.globalAlpha=ballShadowOpacity(altitude);
     ctx.fillStyle=surface.type==='water'||surface.type==='swamp'||surface.type==='puddle'?'#d4f4e7':'#071820';
     const shape=departureSize===size?ballShadowGeometry(size,altitude):ballShadowGeometry(departureSize,altitude);
     ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=shape.blur;
     ctx.beginPath();ctx.ellipse(shadow.x,shadow.y,shape.rx,shape.ry,0,0,Math.PI*2);ctx.fill();
     ctx.restore();
    }
    // Containers remain opaque even though the tracked ball is a canvas overlay.
    if(riverValleyObscuresPoint(camera,b)||stadiumContainersObscurePoint(camera,b)||stadiumScoreboardObscuresPoint(camera,b)||championStatueObscuresPoint(camera,b)||farSolidObscuresPoint(camera,b))return;
    if(game.save?.equippedBall==='sol'&&!b.waterState&&game.state==='flight'&&!game.save?.reducedEffects&&ctx.createRadialGradient){
     const speed=Math.hypot(b.vx||0,b.vy||0,b.vz||0);
     if(speed>.35){
      const glow=ctx.createRadialGradient(p.x,drawnY,departureSize*.30,p.x,drawnY,departureSize*.86);
      glow.addColorStop(0,'rgba(255,184,42,.25)');glow.addColorStop(1,'rgba(255,102,20,0)');
      ctx.save();ctx.globalAlpha=Math.min(1,speed/8);ctx.fillStyle=glow;
      ctx.beginPath();ctx.arc(p.x,drawnY,departureSize*.86,0,Math.PI*2);ctx.fill();ctx.restore();
     }
    }
    if(item.id==='disco'&&discoLightAllowed(b,camera,game.brokenWindows))drawDiscoLight(ctx,p.x,drawnY,departureSize,game.clock,game.save?.reducedEffects);
    ctx.save();ctx.translate(p.x,visualY);
    if(drawnY!==visualY)ctx.translate(0,drawnY-visualY);
    if(b.waterState&&ctx.rect&&ctx.clip){
     const fraction=Math.max(0,Math.min(1,(b.y+1.45-b.waterState.surface)/2.9));
     ctx.beginPath();ctx.rect(-departureSize,-departureSize,departureSize*2,departureSize*(.5+fraction));ctx.clip();
    }
    if(bounce)ctx.scale(1+.08*bounce,1-.11*bounce);
    this.drawEquippedBall(ctx,game,departureSize,b.spin,camera,target);
    ctx.restore();

   }
  }
 }
}
