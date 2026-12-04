import {WORLD_CENTER_X,WORLD_HALF_WIDTH} from './biomes.js?v=0.77.222';
import {ROAD_CENTERS,TUNNEL_HALF_WIDTH,TUNNEL_HEIGHT} from './traffic.js?v=0.77.88';
export const TUNNEL_REWARD=2500;
export const TUNNEL_IDS=Object.freeze(ROAD_CENTERS.flatMap(z=>[-1,1].map(side=>tunnelId(z,side))));
export function tunnelId(z,side){return z+':'+(side<0?'L':'R');}
export function sanitizeTunnels(ids){return Array.isArray(ids)?[...new Set(ids.filter(id=>TUNNEL_IDS.includes(id)))]:[];}
function pointAt(a,b,t){return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};}
// Test the entire sphere against the real lined aperture. An approach is
// traversable only while it fits; crossing the mouth with its centre ends
// the shot. Solid boundary collision remains the fallback everywhere else.
export function traceTunnelPortal(from,to,radius=1.45){
 if(!from||!to)return null;
 for(const side of [-1,1]){
  const edge=WORLD_CENTER_X+side*WORLD_HALF_WIDTH;
  const a=side*(from.x-edge),b=side*(to.x-edge);
  if(Math.max(a,b)<-radius||a>1e-6)continue;
  const t0=a>=-radius?0:(-radius-a)/(b-a);
  const t1=b>=0&&b>a?(0-a)/(b-a):b< -radius&&b<a?(-radius-a)/(b-a):1;
  if(t0<0||t0>1||t1<t0||t1>1)continue;
  const start=pointAt(from,to,t0),end=pointAt(from,to,t1);
  // Ground solver corrects the small downward step of a rolling ball.
  const fits=(p,z)=>p.y>=0&&p.y+radius<=TUNNEL_HEIGHT-.56&&Math.abs(p.z-z)+radius<=TUNNEL_HALF_WIDTH-.64;
  const roadZ=ROAD_CENTERS.find(z=>fits(start,z)&&fits(end,z));
  if(roadZ===undefined)continue;
  const id=tunnelId(roadZ,side);
  return {id,side,roadZ,entry:b>=0&&b>a?{kind:'tunnel-entry',t:t1,point:end,id,side,roadZ}:null};
 }
 return null;
}
export function tunnelCameraPose(entry){
 const edge=WORLD_CENTER_X+entry.side*WORLD_HALF_WIDTH;
 return {camera:[edge-entry.side*30,14,entry.roadZ-16],target:[edge,4,entry.roadZ],zoom:58};
}
export function tunnelCameraX(x){return Math.max(WORLD_CENTER_X-WORLD_HALF_WIDTH+5,Math.min(WORLD_CENTER_X+WORLD_HALF_WIDTH-5,x));}
// Marker is on the interior-facing fascia above each opening, not a HUD
// floating over unrelated buildings. It has no collision.
export function drawTunnelMarker(r,z,side,done){
 const x=WORLD_CENTER_X+side*(WORLD_HALF_WIDTH-2),y=TUNNEL_HEIGHT+4.0;
 r.setLayer?.('opaque');r.setMaterial?.('plain');
 r.box(x,y,z,.36,4.6,4.6,'#223541');
 const line=(a,b,c,d,color)=>{
  a*=side;c*=side;
  const dz=c-a,dy=d-b,len=Math.hypot(dz,dy);
  r.box(x-side*.23,y+(b+d)/2,z+(a+c)/2,.26,len,.62,color,0,Math.atan2(dz,dy),0);
 };
 if(done){
  line(-1.48,-.10,-.42,-1.20,'#47e486');line(-.42,-1.20,1.52,1.30,'#47e486');
 }else{
  line(-1.32,-1.32,1.32,1.32,'#f34849');line(-1.32,1.32,1.32,-1.32,'#f34849');
 }
}
