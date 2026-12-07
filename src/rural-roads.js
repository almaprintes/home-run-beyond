import {WORLD_CENTER_X,WORLD_HALF_WIDTH,worldEdgeAt,worldHalfWidthAt} from './biomes.js?v=0.77.256';
import {RIVER_MOUTH_LEFT,RIVER_MOUTH_RIGHT} from './river-valley.js?v=0.77.256';
import {ROAD_CENTERS} from './traffic.js?v=0.77.88';
export const RURAL_START=1850,RURAL_END=3210,RURAL_STEP=2,SHOULDER=8;
export const RURAL_TAPER_START=3110,RURAL_GRAVEL_START=3150,RURAL_DIRT_START=3180;
function originalBounds(z,i){
 const t=z-RURAL_START,x=(i?145:-145)+Math.sin(t*.008+i*2)*32+Math.sin(t*.003+i)*18,w=32+9*Math.sin(t*.011+i);
 return [x-w/2,x+w/2];
}
// Keep the original route and progressively reduce its width to zero.
function rawBounds(z,i){
 const [a,b]=originalBounds(z,i),center=(a+b)/2;
 const t=Math.max(0,Math.min(1,(RURAL_END-z)/(RURAL_END-RURAL_TAPER_START)));
 const half=(b-a)/2*t*(2-t);
 return [center-half,center+half];
}
export function ruralLaneSurface(x,z){
 if(!ruralLaneAt(x,z))return null;
 return z<RURAL_GRAVEL_START?'road':'dirt';
}
// Physics and mesh share the same interpolated edge; no tile snapping.
export function ruralLaneBounds(z,i){
 const t=Math.max(RURAL_START,Math.min(RURAL_END,z)),a=RURAL_START+Math.floor((t-RURAL_START)/RURAL_STEP)*RURAL_STEP,b=Math.min(RURAL_END,a+RURAL_STEP),u=b===a?0:(t-a)/(b-a);
 const p=rawBounds(a,i),q=rawBounds(b,i);
 return p.map((v,k)=>v+(q[k]-v)*u);
}
export function ruralLaneAt(x,z){
 if(z<RURAL_START||z>=RURAL_END)return false;
 return [0,1].some(i=>{const [a,b]=ruralLaneBounds(z,i);return x>=a&&x<=b;});
}
// Conservative small bounds for decoration exclusion, never for drawing.
export const RURAL_LANES=Object.freeze(Array.from({length:2},(_,i)=>Array.from({length:68},(_,j)=>{
 const z0=RURAL_START+j*20,z1=z0+20,rows=Array.from({length:11},(_,k)=>originalBounds(z0+k*2,i));
 const a=Math.min(...rows.map(p=>p[0])),b=Math.max(...rows.map(p=>p[1]));
 return Object.freeze({x:(a+b)/2,w:b-a,z0,z1});
})).flat());
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const mound=(x,z,cx,cz,rx,rz,h)=>h*Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2));
export function ruralHillHeight(x,z){
 const a=Math.sin(z*.004+x*.013)*.65+Math.sin(z*.015-x*.009)*.3;
 const hills=mound(x,z,-65,2030,95,105,19)+mound(x,z,76,2300,85,110,28)+mound(x,z,-82,2595,105,125,23)+mound(x,z,48,2820,104,115,31)+mound(x,z,-45,3060,85,95,15);
 return (Math.max(0,a*4)+hills)*smooth((RURAL_END-z)/70);
}
// A longitudinal river with two separate tapered headwaters, between the
// existing roads. Its banks are sampled on the same 2m rows as the mesh.
export const BRANCH_FORK=2220,BRANCH_END_A=2780,BRANCH_END_B=3070;
function rawBranches(z){
 const t=z-RURAL_START,f=smooth((z-BRANCH_FORK)/180),aFade=1-smooth((z-BRANCH_END_A+100)/100),bFade=1-smooth((z-BRANCH_END_B+130)/130);
 const center=(RIVER_MOUTH_LEFT+RIVER_MOUTH_RIGHT)/2+17*Math.sin(t*.008)-35*f;
 const half=(24-9*f+3*Math.sin(t*.012))*aFade;
 const a=center-half,b=center+half;
 const c=b+f*(24+5*Math.sin(t*.009));
 const d=c+f*(24+5*Math.sin(t*.011))*bFade;
 return [a,b,c,d];
}
export function ruralBranchBounds(z){
 if(z<RURAL_START||z>RURAL_END)return null;
 const a=RURAL_START+Math.floor((z-RURAL_START)/RURAL_STEP)*RURAL_STEP,b=Math.min(RURAL_END,a+RURAL_STEP),u=b===a?0:(z-a)/(b-a);
 const p=rawBranches(a),q=rawBranches(b);
 return p.map((v,i)=>v+(q[i]-v)*u);
}
export function ruralBranchAt(x,z){
 const p=ruralBranchBounds(z);
 return !!p&&((x>p[0]&&x<p[1])||(x>p[2]&&x<p[3]));
}
export function ruralBranchOverlaps(x0,x1,z0,z1,pad=0){
 if(z1<RURAL_START||z0>BRANCH_END_B)return false;
 const a=Math.max(RURAL_START,z0-pad),b=Math.min(BRANCH_END_B,z1+pad);
 for(let z=a;z<=b+RURAL_STEP;z+=RURAL_STEP){
  const p=ruralBranchBounds(Math.min(z,b));if(!p)continue;
  for(const [l,r] of [[p[0],p[1]],[p[2],p[3]]])if(r-l>1e-8&&x0<r+pad&&x1>l-pad)return true;
 }
 return false;
}
export function ruralHeight(x,z){
 let d=Infinity;
 for(let i=0;i<2;i++){const [a,b]=ruralLaneBounds(z,i);d=Math.min(d,Math.max(a-x,x-b,0));}
 for(const c of ROAD_CENTERS)d=Math.min(d,Math.max(0,Math.abs(z-c)-16));
 const p=ruralBranchBounds(z);
 if(p)for(const [a,b] of [[p[0],p[1]],[p[2],p[3]]])if(b-a>1e-8)d=Math.min(d,Math.max(a-x,x-b,0)*SHOULDER/14);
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
 const len=Math.hypot(...n);if(len<1e-10)return;
 for(const p of [a,b,c])out.push(...p,...n.map(x=>x/len));
}
function quad(out,a,b,c,d){tri(out,a,c,b);tri(out,a,d,c);}
function crossSection(z){
 const [a,b]=ruralLaneBounds(z,0),[c,d]=ruralLaneBounds(z,1);
 const [l,m,n,o]=ruralBranchBounds(z);
 return [worldEdgeAt(z,-1),a-SHOULDER,a,b,b+SHOULDER,l,m,n,o,c-SHOULDER,c,d,d+SHOULDER,worldEdgeAt(z,1)];
}
const roadIntervals=new Set([2,10]);
// Fixed subdivisions keep adjacent rows watertight and limit vertex work on mobile.
const crossColumns=[6,2,1,2,3,2,2,2,3,2,1,2,6];
export function ruralRoadMeshes(){
 const meshes={},asphalt=[],gravel=[],dirt=[],water=[];
 for(const band of RURAL_BANDS){
  const grass=[],cuts=[band.z0,band.z1];
  for(const z of [RURAL_TAPER_START,RURAL_GRAVEL_START,RURAL_DIRT_START])if(z>band.z0&&z<band.z1)cuts.push(z);
  for(let z=band.z0+RURAL_STEP;z<band.z1;z+=RURAL_STEP)cuts.push(z);
  for(const c of ROAD_CENTERS)for(const z of [c-14,c+14])if(z>band.z0&&z<band.z1)cuts.push(z);
  const zs=[...new Set(cuts)].sort((a,b)=>a-b);
  for(let i=1;i<zs.length;i++){
   const z0=zs[i-1],z1=zs[i],mid=(z0+z1)/2;
   if(ROAD_CENTERS.some(c=>Math.abs(mid-c)<14))continue;
   const a=crossSection(z0),b=crossSection(z1);
   for(const j of [5,7])if(a[j+1]-a[j]>1e-8||b[j+1]-b[j]>1e-8)quad(water,[a[j],0,z0],[a[j+1],0,z0],[b[j+1],0,z1],[b[j],0,z1]);
   for(let j=0;j<a.length-1;j++){
    const road=roadIntervals.has(j),out=road?(mid<RURAL_GRAVEL_START?asphalt:mid<RURAL_DIRT_START?gravel:dirt):grass;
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
 meshes.ruralAsphalt=new Float32Array(asphalt);meshes.ruralGravel=new Float32Array(gravel);meshes.ruralDirt=new Float32Array(dirt);meshes.ruralRiver=new Float32Array(water);
 return meshes;
}

export const HIGHLAND_START=RURAL_END,HIGHLAND_END=5350,CREEK_START=3800,CASCADE_LIP=4730,CASCADE_FOOT=4750,CREEK_END=4880,CREEK_Y=.12,LAKE_Y=CREEK_Y-24;
const VX=15,VZ=10,LEFT=WORLD_CENTER_X-WORLD_HALF_WIDTH;
const WING_DX=36,HIGHLAND_EXTRA_COLUMNS=Math.ceil((worldHalfWidthAt(HIGHLAND_END)-WORLD_HALF_WIDTH)/WING_DX);
const HIGHLAND_X=Array.from({length:41+HIGHLAND_EXTRA_COLUMNS*2},(_,i)=>{
 const offset=i-HIGHLAND_EXTRA_COLUMNS;
 return LEFT+(offset<0?offset*WING_DX:offset>40?40*VX+(offset-40)*WING_DX:offset*VX);
});
function highlandColumn(x){
 const local=x<LEFT?(x-LEFT)/WING_DX:x>LEFT+40*VX?40+(x-LEFT-40*VX)/WING_DX:(x-LEFT)/VX;
 return Math.max(0,Math.min(HIGHLAND_X.length-1,local+HIGHLAND_EXTRA_COLUMNS));
}
function creekRaw(z){const t=z-CREEK_START;return [84+43*Math.sin(t*.009)+17*Math.sin(t*.018),9.5+2*Math.sin(t*.022)];}
function waterRow(z){
 let [x,w]=creekRaw(z);
 // Widen the actual channel approaching the lip so the falls read from the flight camera.
 w*=1+.65*smooth((z-CASCADE_LIP+20)/20);
 if(z>=CASCADE_FOOT){
  const t=Math.max(0,Math.min(1,(z-CASCADE_FOOT)/(CREEK_END-CASCADE_FOOT))),[c,h]=creekRaw(CASCADE_FOOT);
  x=c+13*Math.sin(t*Math.PI/2);
  w=1.65*h*(1-smooth(t))+48*Math.pow(Math.sin(Math.PI*t),1.25);
 }
 w*=smooth((z-CREEK_START)/40);
 if(z===CREEK_END)w=0;
 return [x-w,x+w];
}
export function valleyCreekBounds(z){
 if(z<CREEK_START||z>CREEK_END)return null;
 const a=CREEK_START+Math.floor((z-CREEK_START)/VZ)*VZ,b=Math.min(CREEK_END,a+VZ),u=b===a?0:(z-a)/(b-a);
 const p=waterRow(a),q=waterRow(b);return p.map((v,i)=>v+(q[i]-v)*u);
}
export function valleyCreekAt(x,z){const b=valleyCreekBounds(z);return !!b&&x>b[0]&&x<b[1];}
export function valleyWaterY(z){
 return CREEK_Y+(LAKE_Y-CREEK_Y)*Math.max(0,Math.min(1,(z-CASCADE_LIP)/(CASCADE_FOOT-CASCADE_LIP)));
}
function highlandRaw(x,z){
 const edge=smooth((z-HIGHLAND_START)/85)*smooth((HIGHLAND_END-z)/130);
 const ridge=mound(x,z,-115,3340,115,120,23)+mound(x,z,130,3530,105,145,30)
 +mound(x,z,-176,3860,120,210,39)+mound(x,z,209,4060,102,180,28)
 +mound(x,z,-125,4350,130,165,25)+mound(x,z,212,4540,110,190,43)
 +mound(x,z,-130,4860,125,175,27)+mound(x,z,120,5130,120,155,15);
 const base=Math.max(0,Math.sin(x*.008+z*.008)*2+Math.cos(z*.012-x*.009)*1.5);
 const natural=(ridge+base)*edge;
 const q=Math.max(CREEK_START,Math.min(CREEK_END,z)),fade=1-smooth(Math.abs(z-q)/60);
 if(fade<=0)return natural;
 const [l,r]=waterRow(q),d=Math.max(l-x,x-r,0),y=valleyWaterY(q);
 // A real depression at the foot of the falls. The banks meet the
 // waterline exactly and gently rejoin the original hills beyond it.
 const depth=smooth((q-CASCADE_LIP)/(CASCADE_FOOT-CASCADE_LIP));
 // The lake is a genuine broad basin, with exposed sloping banks rising well above the water.
 const bank=y+(1.4+9*depth)*smooth(d/18);
 const carved=bank+(natural-bank)*smooth(d/(45+25*depth));
 return natural+(carved-natural)*fade;
}
// Pin two columns to the exact water edges. Rendering and height queries
// interpolate the very same triangles, including the tapered lake tip.
const PIN=[-62,53,113,233].map(x=>Math.round(highlandColumn(x)));
function highlandRow(z){
 const xs=HIGHLAND_X.slice(),b=valleyCreekBounds(z);
 if(b){
  const values=[xs[PIN[0]],b[0],b[1],xs[PIN[3]]];
  for(let k=0;k<3;k++)for(let i=PIN[k];i<=PIN[k+1];i++){
   const t=(i-PIN[k])/(PIN[k+1]-PIN[k]);xs[i]=values[k]+(values[k+1]-values[k])*t;
  }
 }
 return xs.map(x=>[x,highlandRaw(x,z),z]);
}
const highlandRows=Array.from({length:Math.round((HIGHLAND_END-HIGHLAND_START)/VZ)+1},(_,i)=>highlandRow(HIGHLAND_START+i*VZ));
export function highlandHeight(x,z){
 if(z<HIGHLAND_START||z>HIGHLAND_END)return 0;
 const gz=(z-HIGHLAND_START)/VZ,iz=Math.min(highlandRows.length-2,Math.floor(gz)),t=gz-iz,a=highlandRows[iz],b=highlandRows[iz+1];
 const at=(p,q,k)=>p[k]+(q[k]-p[k])*t;
 let lo=0,hi=a.length-1;
 while(hi-lo>1){const m=(lo+hi)>>1;if(at(a[m],b[m],0)<=x)lo=m;else hi=m;}
 const lx=at(a[lo],b[lo],0),rx=at(a[hi],b[hi],0),dx=at(a[lo],b[hi],0);
 const ly=at(a[lo],b[lo],1),ry=at(a[hi],b[hi],1),dy=at(a[lo],b[hi],1);
 x=Math.max(lx,Math.min(rx,x));
 if(x<=dx&&dx-lx>1e-9)return ly+(dy-ly)*(x-lx)/(dx-lx);
 if(rx-dx>1e-9)return dy+(ry-dy)*(x-dx)/(rx-dx);
 return ry;
}
export const HIGHLAND_BANDS=Object.freeze(Array.from({length:Math.ceil((HIGHLAND_END-HIGHLAND_START)/50)},(_,i)=>{
 const z0=HIGHLAND_START+i*50;return Object.freeze({name:'highlandGround'+i,z0,z1:Math.min(HIGHLAND_END,z0+50)});
}));
export function highlandMeshes(){
 const meshes={},water=[],foam=[];
 for(const band of HIGHLAND_BANDS){
  const out=[];
  for(let z=band.z0;z<band.z1;z+=VZ){
   const iz=Math.round((z-HIGHLAND_START)/VZ),a=highlandRows[iz],b=highlandRows[iz+1];
   const half=worldHalfWidthAt(z+VZ),low=Math.floor(highlandColumn(WORLD_CENTER_X-half)),high=Math.ceil(highlandColumn(WORLD_CENTER_X+half));
   const p=v=>[v[0],v[1]-.06,v[2]];
   for(let i=low;i<high;i++)quad(out,p(a[i]),p(a[i+1]),p(b[i+1]),p(b[i]));
   const l=valleyCreekBounds(z),r=valleyCreekBounds(z+VZ);
   if(l&&r)quad(water,[l[0],valleyWaterY(z),z],[l[1],valleyWaterY(z),z],[r[1],valleyWaterY(z+VZ),z+VZ],[r[0],valleyWaterY(z+VZ),z+VZ]);
  }
  meshes[band.name]=new Float32Array(out);
 }
 // White ribbons and broken foam at the base read as falling water.
 // Non-colliding decoration follows the same water surface.
 for(let i=0;i<14;i++){
  const t=(i+.12)/14,w=.035+(i%3)*.009,z0=CASCADE_LIP-(i%3)*1.4,z1=CASCADE_FOOT+5+(i%5)*2.1;
  for(let z=z0;z<z1;){
   const e=Math.min(z1,z+2,z<CASCADE_LIP?CASCADE_LIP:z<CASCADE_FOOT?CASCADE_FOOT:z1),a=valleyCreekBounds(z),b=valleyCreekBounds(e);
   const p=(r,q,u)=>[r[0]+(r[1]-r[0])*u,valleyWaterY(q)+.14,q];
   quad(foam,p(a,z,t),p(a,z,t+w),p(b,e,t+w),p(b,e,t));z=e;
  }
 }
 // Broad broken foam apron marks the impact on the lake, not an isolated white line.
 for(let i=0;i<7;i++){
  const z=CASCADE_FOOT+2+i*2.7,e=z+1.1,a=valleyCreekBounds(z),b=valleyCreekBounds(e);
  const t=.16+i*.028,w=.68-i*.067,p=(r,q,u)=>[r[0]+(r[1]-r[0])*u,valleyWaterY(q)+.13,q];
  quad(foam,p(a,z,t),p(a,z,t+w),p(b,e,t+w),p(b,e,t));
 }
 meshes.valleyCreek=new Float32Array(water);meshes.valleyCascadeFoam=new Float32Array(foam);return meshes;
}


// The pine woodland is one tessellated ground surface, with a continuous
// world-space texture. Every band shares the exact same boundary vertices.
export const PINE_GROUND_START=HIGHLAND_END,PINE_GROUND_END=8500;
export function pineGroundHeight(x,z){
 return Math.max(0,(Math.sin(x*.009+z*.004)+Math.sin(x*.004-z*.007))*.8)*Math.min(1,Math.max(0,(z-HIGHLAND_END)/100));
}
export const PINE_GROUND_BANDS=Object.freeze(Array.from({length:Math.ceil((PINE_GROUND_END-PINE_GROUND_START)/50)},(_,i)=>{
 const z0=PINE_GROUND_START+i*50;return Object.freeze({name:'pineGround'+i,z0,z1:Math.min(PINE_GROUND_END,z0+50)});
}));
export function pineGroundMeshes(){
 const meshes={},columns=40,step=10;
 // Fixed column indices, with edge positions following the widening world.
 const p=(i,z)=>{
  const left=worldEdgeAt(z,-1),right=worldEdgeAt(z,1);
  const x=left+(right-left)*i/columns;
  return [x,pineGroundHeight(x,z)-.06,z];
 };
 for(const band of PINE_GROUND_BANDS){
  const out=[];
  for(let z=band.z0;z<band.z1;z+=step){
   const next=Math.min(z+step,band.z1);
   for(let i=0;i<columns;i++)quad(out,p(i,z),p(i+1,z),p(i+1,next),p(i,next));
  }
  meshes[band.name]=new Float32Array(out);
 }
 return meshes;
}
