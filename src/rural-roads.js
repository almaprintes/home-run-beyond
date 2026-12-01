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
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const mound=(x,z,cx,cz,rx,rz,h)=>h*Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2));
const wetBasins=[[15,2140,72,55],[-95,2520,34,22],[105,2970,45,30],[-26,3480,66,40]];
function wetClearance(x,z){let t=1;for(const [cx,cz,rx,rz] of wetBasins)t=Math.min(t,smooth((Math.hypot((x-cx)/rx,(z-cz)/rz)-1)/.7));return t;}
export function ruralHillHeight(x,z){
 const a=Math.sin(z*.004+x*.013)*.65+Math.sin(z*.015-x*.009)*.3;
 const hills=mound(x,z,-65,2030,95,105,19)+mound(x,z,76,2300,85,110,28)+mound(x,z,-82,2595,105,125,23)+mound(x,z,48,2820,104,115,31)+mound(x,z,-45,3060,85,95,15);
 return (Math.max(0,a*4)+hills)*wetClearance(x,z)*smooth((RURAL_END-z)/70);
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

export const HIGHLAND_START=RURAL_END,HIGHLAND_END=5350,CREEK_START=3800,CREEK_END=4780,CREEK_Y=.12;
const VX=15,VZ=10,LEFT=WORLD_CENTER_X-WORLD_HALF_WIDTH;
function creekRaw(z){const t=z-CREEK_START;return [84+43*Math.sin(t*.009)+17*Math.sin(t*.018),9.5+2*Math.sin(t*.022)];}
export function valleyCreekBounds(z){
 if(z<CREEK_START||z>CREEK_END)return null;
 const a=CREEK_START+Math.floor((z-CREEK_START)/VZ)*VZ,b=Math.min(CREEK_END,a+VZ),u=b===a?0:(z-a)/(b-a);
 const row=q=>{const [x,w]=creekRaw(q),t=smooth((q-CREEK_START)/40)*smooth((CREEK_END-q)/40);return [x-w*t,x+w*t];};
 const p=row(a),q=row(b);return p.map((v,i)=>v+(q[i]-v)*u);
}
export function valleyCreekAt(x,z){const b=valleyCreekBounds(z);return !!b&&x>b[0]&&x<b[1];}
function highlandRaw(x,z){
 const edge=smooth((z-HIGHLAND_START)/85)*smooth((HIGHLAND_END-z)/130);
 const ridge=mound(x,z,-115,3340,115,120,23)+mound(x,z,130,3530,105,145,30)
 +mound(x,z,-176,3860,120,210,39)+mound(x,z,209,4060,102,180,28)
 +mound(x,z,-125,4350,130,165,25)+mound(x,z,212,4540,110,190,43)
 +mound(x,z,-130,4860,125,175,27)+mound(x,z,120,5130,120,155,15);
 const base=Math.max(0,Math.sin(x*.008+z*.008)*2+Math.cos(z*.012-x*.009)*1.5);
 const creek=valleyCreekBounds(z);
 const clearance=creek?smooth((Math.max(creek[0]-x,x-creek[1],0)-23)/55):1;
 const fade=creek?smooth((z-CREEK_START)/55)*smooth((CREEK_END-z)/55):0;
 return (ridge+base)*edge*wetClearance(x,z)*(1-fade*(1-clearance));
}
export function highlandHeight(x,z){
 if(z<HIGHLAND_START||z>HIGHLAND_END)return 0;
 const gx=Math.max(0,Math.min(40,(x-LEFT)/VX)),gz=(z-HIGHLAND_START)/VZ;
 const ix=Math.min(39,Math.floor(gx)),iz=Math.min((HIGHLAND_END-HIGHLAND_START)/VZ-1,Math.floor(gz)),u=gx-ix,v=gz-iz;
 const x0=LEFT+ix*VX,z0=HIGHLAND_START+iz*VZ;
 const a=highlandRaw(x0,z0),b=highlandRaw(x0+VX,z0),c=highlandRaw(x0+VX,z0+VZ),d=highlandRaw(x0,z0+VZ);
 return u>=v?a+(b-a)*u+(c-b)*v:a+(c-d)*u+(d-a)*v;
}
export const HIGHLAND_BANDS=Object.freeze(Array.from({length:Math.ceil((HIGHLAND_END-HIGHLAND_START)/50)},(_,i)=>{
 const z0=HIGHLAND_START+i*50;return Object.freeze({name:'highlandGround'+i,z0,z1:Math.min(HIGHLAND_END,z0+50)});
}));
export function highlandMeshes(){
 const meshes={},water=[];
 for(const band of HIGHLAND_BANDS){
  const out=[];
  for(let z=band.z0;z<band.z1;z+=VZ){
   for(let i=0;i<40;i++){const x=LEFT+i*VX,p=(a,b)=>[a,highlandRaw(a,b)-.06,b];quad(out,p(x,z),p(x+VX,z),p(x+VX,z+VZ),p(x,z+VZ));}
   const a=valleyCreekBounds(z),b=valleyCreekBounds(z+VZ);
   if(a&&b)quad(water,[a[0],CREEK_Y,z],[a[1],CREEK_Y,z],[b[1],CREEK_Y,z+VZ],[b[0],CREEK_Y,z+VZ]);
  }
  meshes[band.name]=new Float32Array(out);
 }
 meshes.valleyCreek=new Float32Array(water);return meshes;
}
