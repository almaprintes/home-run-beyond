import {WORLD_CENTER_X,WORLD_HALF_WIDTH} from './biomes.js?v=0.77.255';
export const BALLOON_RADIUS=25,BALLOON_HEIGHT=25,BALLOON_CHANCE=.50,BALLOON_CAPTURE_HEIGHT=5;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
export function rollBalloonSites(sites,random=Math.random,factor=1){
 const chance=clamp(BALLOON_CHANCE*factor,0,1);
 return sites.filter(()=>random()<chance).map(s=>({...s,tripRoll:random(),distanceRoll:random(),lateralRoll:random()}));
}
export function balloonTravelDistance(t,r){
 r=clamp(r,0,1);return t<.60?700+300*r:t<.95?1000+500*r:1500+1000*r;
}
export function planBalloon(ball,sites,groundAt){
 if(!ball||ball.balloonUsed||ball.tunnelEntry||ball.waterState||!sites?.length||![ball.x,ball.y,ball.z].every(Number.isFinite))return null;
 const site=sites.find(p=>Math.hypot(p.x-ball.x,p.z-ball.z)<=(p.radius??BALLOON_RADIUS)+1e-8);
 if(!site)return null;
 const g=groundAt(ball.x,ball.z),clearance=ball.y-g.y-1.45;
 if(!['grass','sand','snow'].includes(g.type)||clearance<-.16||clearance>BALLOON_CAPTURE_HEIGHT+1e-8)return null;
 const distance=balloonTravelDistance(site.tripRoll,site.distanceRoll);
 const endZ=ball.z+distance,endX=clamp(site.x+(site.lateralRoll-.5)*140,WORLD_CENTER_X-200,WORLD_CENTER_X+200);
 let peak=Math.max(site.y,groundAt(endX,endZ).y);
 for(let i=0;i<=40;i++)peak=Math.max(peak,groundAt(mix(site.x,endX,i/40),mix(site.z,endZ,i/40)).y);
 const cruise=peak+105,release=groundAt(endX,endZ).y+44;
 const capture=1.35,lift=2.2,travel=7+distance/280;
 return {site:{...site},landing:{x:ball.x,y:ball.y,z:ball.z},endX,endZ,distance,cruise,release,capture,lift,travel,total:capture+lift+travel,elapsed:0};
}
export function balloonPose(p,time=p.elapsed){
 const t=clamp(time,0,p.total),s=p.site;
 if(t<p.capture){
  const u=smooth(t/p.capture),curl=Math.sin(u*Math.PI)*3.2;
  return {x:s.x,y:s.y,z:s.z,sway:0,phase:'capture',done:false,ball:{x:mix(p.landing.x,s.x,u)+curl,y:mix(p.landing.y,s.y+3.1,u)+Math.sin(u*Math.PI)*2.8,z:mix(p.landing.z,s.z,u)}};
 }
 let x=s.x,y=s.y,z=s.z,phase='lift';
 if(t<p.capture+p.lift)y=mix(s.y,p.cruise,smooth((t-p.capture)/p.lift));
 else{
  phase='travel';const u=clamp((t-p.capture-p.lift)/p.travel,0,1),v=smooth(u);
  x=mix(s.x,p.endX,v)+Math.sin(u*Math.PI*2)*8;z=mix(s.z,p.endZ,v);
  y=mix(p.cruise,p.release,smooth((u-.83)/.17))+Math.sin(u*Math.PI*4)*2;
 }
 return {x,y,z,phase,sway:Math.sin(t*1.6)*.035,done:t>=p.total,ball:{x,y:y+3.1,z}};
}
export function balloonZonePoints(site,groundAt,segments=40){
 return Array.from({length:segments+1},(_,i)=>{const a=i/segments*Math.PI*2,x=site.x+Math.cos(a)*(site.radius??BALLOON_RADIUS),z=site.z+Math.sin(a)*(site.radius??BALLOON_RADIUS);return {x,y:groundAt(x,z).y+.13,z};});
}
