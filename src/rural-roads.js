import {WORLD_CENTER_X,WORLD_HALF_WIDTH} from './biomes.js?v=0.77.88';
import {ROAD_CENTERS} from './traffic.js?v=0.77.88';
export const RURAL_START=1850,RURAL_END=3210,RURAL_STEP=2,SHOULDER=8;
function rawBounds(z,i){
 const t=z-RURAL_START,x=(i?145:-145)+Math.sin(t*.008+i*2)*32+Math.sin(t*.003+i)*18,w=32+9*Math.sin(t*.011+i);
 return [x-w/2,x+w/2];
}
// Physics and mesh share the same interpolated edge; no tile snapping.
export function ruralLaneBounds(z,i){
 const t=Math.max(RURAL_START,Math.min(RURAL_END,z)),a=RURAL_START+Math.floor((t-RURAL_START)/RURAL_STEP)*RURAL_STEP,b=Math.min(RURAL_END,a+RURAL_STEP),u=b===a?0:(t-a)/(b-a);
 const p=rawBounds(a,i),q=rawBounds(b,i);
 return p.map((v,k)=>v+(q[k]-v)*u);
}
export function ruralLaneAt(x,z){
 if(z<RURAL_START||z>RURAL_END)return false;
 return [0,1].some(i=>{const [a,b]=ruralLaneBounds(z,i);return x>=a&&x<=b;});
}
// Conservative small bounds for decoration exclusion, never for drawing.
export const RURAL_LANES=Object.freeze(Array.from({length:2},(_,i)=>Array.from({length:68},(_,j)=>{
 const z0=RURAL_START+j*20,z1=z0+20,rows=Array.from({length:11},(_,k)=>ruralLaneBounds(z0+k*2,i));
 const a=Math.min(...rows.map(p=>p[0])),b=Math.max(...rows.map(p=>p[1]));
 return Object.freeze({x:(a+b)/2,w:b-a,z0,z1});
})).flat());
export function ruralHillHeight(x,z){
 const a=Math.sin(z*.004+x*.013)*.65+Math.sin(z*.015-x*.009)*.3;
 return Math.max(0,a*4);
}
export function ruralHeight(x,z){
 let d=Infinity;
 for(let i=0;i<2;i++){const [a,b]=ruralLaneBounds(z,i);d=Math.min(d,Math.max(a-x,x-b,0));}
 for(const c of ROAD_CENTERS)d=Math.min(d,Math.max(0,Math.abs(z-c)-16));
 const t=Math.min(1,d/SHOULDER),edge=Math.min(1,Math.max(0,(z-RURAL_START)/8));
 return ruralHillHeight(x,z)*t*t*(3-2*t)*edge;
}
export function ruralRoadOverlaps(x0,x1,z0,z1,pad=0){
 return RURAL_LANES.some(l=>z0<l.z1&&z1>l.z0&&x0<l.x+l.w/2+pad&&x1>l.x-l.w/2-pad);
}
// 50m bands preserve the existing progressive biome palette. Geometry is
// generated once, then reused by WebGL in one instance per visible band.
export const RURAL_BANDS=Object.freeze(Array.from({length:Math.ceil((RURAL_END-RURAL_START)/50)},(_,i)=>{
 const z0=RURAL_START+i*50;return Object.freeze({name:'ruralGround'+i,z0,z1:Math.min(RURAL_END,z0+50)});
}));
function tri(out,a,b,c){
 const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 const len=Math.hypot(...n)||1;
 for(const p of [a,b,c])out.push(...p,...n.map(x=>x/len));
}
function quad(out,a,b,c,d){tri(out,a,c,b);tri(out,a,d,c);}
function crossSection(z){
 const [a,b]=ruralLaneBounds(z,0),[c,d]=ruralLaneBounds(z,1);
 return [WORLD_CENTER_X-WORLD_HALF_WIDTH,a-SHOULDER,a,b,b+SHOULDER,c-SHOULDER,c,d,d+SHOULDER,WORLD_CENTER_X+WORLD_HALF_WIDTH];
}
const roadIntervals=new Set([2,6]);
// Fixed subdivisions keep adjacent rows watertight and limit vertex work on mobile.
const crossColumns=[6,2,1,2,12,2,1,2,6];
export function ruralRoadMeshes(){
 const meshes={},asphalt=[];
 for(const band of RURAL_BANDS){
  const grass=[],cuts=[band.z0,band.z1];
  for(let z=band.z0+RURAL_STEP;z<band.z1;z+=RURAL_STEP)cuts.push(z);
  for(const c of ROAD_CENTERS)for(const z of [c-14,c+14])if(z>band.z0&&z<band.z1)cuts.push(z);
  const zs=[...new Set(cuts)].sort((a,b)=>a-b);
  for(let i=1;i<zs.length;i++){
   const z0=zs[i-1],z1=zs[i],mid=(z0+z1)/2;
   if(ROAD_CENTERS.some(c=>Math.abs(mid-c)<14))continue;
   const a=crossSection(z0),b=crossSection(z1);
   for(let j=0;j<a.length-1;j++){
    const road=roadIntervals.has(j),out=road?asphalt:grass;
    const cols=crossColumns[j];
    for(let k=0;k<cols;k++){
     const x=(r,t)=>r[j]+(r[j+1]-r[j])*t;
     const point=(r,z,t)=>{const xx=x(r,t);return [xx,road?.08:ruralHeight(xx,z)-.06,z];};
     quad(out,point(a,z0,k/cols),point(a,z0,(k+1)/cols),point(b,z1,(k+1)/cols),point(b,z1,k/cols));
    }
   }
  }
  meshes[band.name]=new Float32Array(grass);
 }
 meshes.ruralAsphalt=new Float32Array(asphalt);
 return meshes;
}
