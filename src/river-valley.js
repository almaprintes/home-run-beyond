// World-space, continuous river terrain. Water stays horizontal; hills
// rise around it, instead of drawing a blue rectangle on flat ground.
import {WORLD_CENTER_X,WORLD_HALF_WIDTH} from './biomes.js?v=0.77.88';
export const RIVER_HALF_WIDTH=WORLD_HALF_WIDTH,RIVER_START=1604,RIVER_END=1830,RIVER_CENTER=(RIVER_START+RIVER_END)/2;
export const VALLEY_START=1578,VALLEY_END=1850,RIVER_WATER_Y=0;
// Keep the already-approved meanders and crest profile inside the former river width.
const step=4,pi=Math.PI,bankShapeScale=280;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function rawBanks(x){
 const u=(x-WORLD_CENTER_X)/bankShapeScale;
 return [RIVER_START+16+14*Math.sin(u*5.2)+8*Math.sin(u*11),RIVER_END-22+15*Math.sin(u*4.1+.7)+7*Math.cos(u*9)];
}
// The shoreline is interpolated between the exact same vertices the mesh uses.
export function riverBanks(x){
 const i=Math.floor((x-WORLD_CENTER_X)/step),x0=WORLD_CENTER_X+i*step,t=(x-x0)/step;
 const a=rawBanks(x0),b=rawBanks(x0+step);
 return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
}
// A meandering mid-channel island divides the river into two connected arms.
// The same interpolated cross sections drive shorelines, mesh and collision.
export const RIVER_ISLAND_START=WORLD_CENTER_X+36,RIVER_ISLAND_END=WORLD_CENTER_X+188;
function rawIsland(x){
 const [a,b]=riverBanks(x),u=clamp((x-RIVER_ISLAND_START)/(RIVER_ISLAND_END-RIVER_ISLAND_START),0,1);
 const envelope=Math.sin(pi*u)**1.35;
 const center=a+(b-a)*(.30+.035*Math.sin(u*pi*2));
 const half=(b-a)*.155*envelope;
 return [center-half,center+half,8.5*envelope];
}
export function riverIslandBanks(x){
 const i=Math.floor((x-WORLD_CENTER_X)/step),x0=WORLD_CENTER_X+i*step,t=(x-x0)/step;
 const a=rawIsland(x0),b=rawIsland(x0+step);
 return a.map((v,j)=>v+(b[j]-v)*t);
}
export function riverChannels(x){
 const [a,b]=riverBanks(x),[lo,hi]=riverIslandBanks(x);
 return hi-lo>1e-8?[[a,lo],[hi,b]]:[[a,b]];
}
export function riverAt(z,x=0){
 if(Math.abs(x-WORLD_CENTER_X)>RIVER_HALF_WIDTH+1e-8)return false;
 return riverChannels(x).some(([a,b])=>z>a&&z<b);
}
function rawHeight(x,z){
 if(z<=VALLEY_START||z>=VALLEY_END)return 0;
 const [a,b]=riverBanks(x),u=(x-WORLD_CENTER_X)/bankShapeScale;
 let height=0;
 if(z<a){
  const t=(z-VALLEY_START)/(a-VALLEY_START);
  const crest=Math.min(10+4*Math.sin(u*7+.6)+3*Math.cos(u*13),Math.max(0,a-1598)*.32);
  // Keep the last urban parcels and the approach road at their old level.
  height=crest*Math.sin(pi*t)**2*smooth((z-1598)/11);
 }else if(z>b){
  const t=(VALLEY_END-z)/(VALLEY_END-b);
  const crest=Math.min(21+6*Math.sin(u*6.3+1.2)+4*Math.cos(u*12.1),(VALLEY_END-b)*.44);
  height=crest*Math.sin(pi*t)**2;
 }else{
  const [lo,hi,h]=riverIslandBanks(x);
  if(hi-lo>1e-8&&z>lo&&z<hi)height=h*Math.sin(pi*(z-lo)/(hi-lo))**1.5;
 }
 // No raised side dams: both curved shores meet the lateral world walls.
 return Math.max(0,height);
}
// Mesh rows follow the curved banks, so there are no flat steps or cracks.
function row(x){
 const [a,b]=riverBanks(x),[lo,hi]=riverIslandBanks(x),zs=[VALLEY_START];
 for(const [from,to,n] of [[VALLEY_START,a,12],[a,lo,8],[lo,hi,12],[hi,b,8],[b,VALLEY_END,12]])
  for(let i=1;i<=n;i++)zs.push(from+(to-from)*i/n);
 return zs.map(z=>[x,rawHeight(x,z),z]);
}
const left=WORLD_CENTER_X-WORLD_HALF_WIDTH,right=WORLD_CENTER_X+WORLD_HALF_WIDTH;
const rows=Array.from({length:Math.round((right-left)/step)+1},(_,i)=>row(left+i*step));
function interpolateTriangle(a,b,c,x,z){
 const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
 const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d;
 const v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;
 const w=1-u-v;
 return u>=-1e-7&&v>=-1e-7&&w>=-1e-7?u*a[1]+v*b[1]+w*c[1]:null;
}
// Physics samples the rendered triangles, not a second approximate height map.
export function riverValleyHeight(x,z){
 if(x<left-.001||x>right+.001||z<=VALLEY_START||z>=VALLEY_END)return 0;
 x=clamp(x,left,right);
 if(riverAt(z,x))return 0;
 const i=clamp(Math.floor((x-left)/step),0,rows.length-2),a=rows[i],b=rows[i+1];
 for(let j=0;j<52;j++){
  if(z<Math.min(a[j][2],b[j][2])-1e-7||z>Math.max(a[j+1][2],b[j+1][2])+1e-7)continue;
  const h=interpolateTriangle(a[j],a[j+1],b[j+1],x,z)??interpolateTriangle(a[j],b[j+1],b[j],x,z);
  if(h!==null)return Math.max(0,h);
 }
 return 0;
}
export function riverValleyGradient(x,z){
 if(z<=VALLEY_START||z>=VALLEY_END||riverAt(z,x))return {x:0,z:0};
 const e=.5;
 return {x:(riverValleyHeight(x+e,z)-riverValleyHeight(x-e,z))/(2*e),z:(riverValleyHeight(x,z+e)-riverValleyHeight(x,z-e))/(2*e)};
}
function triangle(out,a,b,c){
 const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
 let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 const len=Math.hypot(...n);if(len<1e-9)return;n=n.map(v=>v/len);
 for(const p of [a,b,c])out.push(...p,...n);
}
export function riverValleyMeshes(){
 const grass=[],shore=[],water=[];
 for(let i=0;i<rows.length-1;i++){
  const a=rows[i],b=rows[i+1];
  for(let j=0;j<52;j++){
   if((j>=12&&j<20)||(j>=32&&j<40)){
    const flat=p=>[p[0],RIVER_WATER_Y,p[2]];
    triangle(water,flat(a[j]),flat(a[j+1]),flat(b[j+1]));
    triangle(water,flat(a[j]),flat(b[j+1]),flat(b[j]));
   }else{
    const dst=(j===11||j===20||j===31||j===40)?shore:grass;
    triangle(dst,a[j],a[j+1],b[j+1]);triangle(dst,a[j],b[j+1],b[j]);
   }
  }
 }
 return {riverValley:new Float32Array(grass),riverShore:new Float32Array(shore),riverWater:new Float32Array(water)};
}
export function riverValleyObscuresPoint(cam,point){
 const a=Array.isArray(cam)?{x:cam[0],y:cam[1],z:cam[2]}:cam;
 if(!a||!point||Math.max(a.z,point.z)<VALLEY_START||Math.min(a.z,point.z)>VALLEY_END)return false;
 const n=Math.min(180,Math.max(2,Math.ceil(Math.hypot(point.x-a.x,point.z-a.z)/2)));
 for(let i=1;i<n;i++){
  const t=i/n,x=a.x+(point.x-a.x)*t,z=a.z+(point.z-a.z)*t,y=a.y+(point.y-a.y)*t;
  if(z>VALLEY_START&&z<VALLEY_END&&!riverAt(z,x)&&riverValleyHeight(x,z)>y+.12)return true;
 }
 return false;
}
