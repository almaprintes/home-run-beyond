import {rotateQuaternion,spinQuaternion} from './ball-spin.js?v=0.77.88';
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Approximate mass distribution, in the coordinates of the rendered solid.
// Light stems and rims do not move the centre of mass to their tip.
export const REST_CENTRES=Object.freeze({
 skull:[0,.13,.025],pumpkin:[0,-.12,0],snow:[-.012,-.015,.008],
 meteor:[0,.035,0],bomb:[0,-.075,0],puck:[0,0,0],donut:[0,0,0],
 nut:[0,0,0],dice:[0,0,0],crystal:[0,0,0],saturn:[0,0,0]
});
export function restEnergy(kind,q,support,normal=[0,1,0]){
 const local=rotateQuaternion([-q[0],-q[1],-q[2],q[3]],normal);
 const com=REST_CENTRES[kind];if(!com)throw Error('Missing rest centre for '+kind);
 return support(kind,local)+dot(com,local);
}
function turned(q,axis,angle){const holder={orientation:q};spinQuaternion(holder,axis,angle);return holder.orientation;}
function axes(normal){
 const a=norm(cross(normal,Math.abs(normal[0])<.8?[1,0,0]:[0,0,1])),b=cross(normal,a);
 return Array.from({length:16},(_,i)=>a.map((v,j)=>v*Math.cos(i*Math.PI/8)+b[j]*Math.sin(i*Math.PI/8)));
}
// Follow a descending path in support height, from the last visible pose.
// Search in all tangent directions, including exact unstable equilibria.
// Do not force a global preferred face: different rolls can rest differently.
// A heavy hex nut must finish on a broad face, not balance on a side.
 // Accelerate into the ground and dissipate the remaining rotation on impact.
 export function planNutRest(orientation,support,normal=[0,1,0]){
 const up=norm(normal),start=norm(orientation),face=rotateQuaternion(start,[0,1,0]);
 const sign=dot(face,up)>=0?1:-1,from=face.map(v=>v*sign);
 const total=Math.acos(Math.max(-1,Math.min(1,dot(from,up))));
 const end=total<1e-8?start:turned(start,cross(from,up),total);
 const energy=restEnergy('nut',end,support,up);
 if(total<1e-8)return {path:[{q:end,angle:0}],total:0,elapsed:0,timeline:[{angle:0,time:0,speed:0}],duration:.01,maxRate:0,energy,normal:up,hardLanding:true};
 // A short, accelerating tip with a non-zero contact speed: no ease-out.
 const duration=Math.max(.055,Math.min(.30,Math.sqrt(2*total/36)));
 const impactRate=2*total/duration;
 return {path:[{q:start,angle:0},{q:end,angle:total}],total,elapsed:0,
  timeline:[{angle:0,time:0,speed:0},{angle:total,time:duration,speed:impactRate}],
  duration,maxRate:impactRate,energy,normal:up,hardLanding:true};
 }
 // The nut is a polygonal wheel, not a sphere. On dry ground its bore
// becomes the axle, then its six faces successively support its weight.
// The physical collider stays conservative; the projected height follows
// the exact chamfered hexagon. The last lateral tip starts before creep.
export const NUT_TIP_SPEED=1.25,NUT_LEAN_SPEED=3.0;
export function advanceNutGroundRoll(ball,previous,dt,support,normal=[0,1,0]){
 const spin=ball.spin;if(!spin||spin.frozen||!(dt>0))return;
 const speed=Math.hypot(ball.vx,ball.vz),up=norm(normal);
 const dx=ball.x-previous.x,dz=ball.z-previous.z;
 const distance=Math.min(Math.hypot(dx,dz),(speed+3)*dt*1.5);
 let q=norm(spin.visualOrientation||spin.orientation);
 if(speed>NUT_TIP_SPEED){
  const axle=norm(cross(up,[ball.vx,0,ball.vz]));
  const face=rotateQuaternion(q,[0,1,0]);
  const sign=dot(face,axle)>=0?1:-1,from=face.map(v=>v*sign);
  const leanSide=dot(from,up)<-1e-6?-1:1;
  const lean=.38*Math.max(0,Math.min(1,(NUT_LEAN_SPEED-speed)/(NUT_LEAN_SPEED-NUT_TIP_SPEED)));
  const desired=norm(axle.map((v,i)=>v*Math.cos(lean)+up[i]*Math.sin(lean)*leanSide));
  const error=Math.acos(Math.max(-1,Math.min(1,dot(from,desired))));
  if(error>1e-6)q=turned(q,cross(from,desired),error*(1-Math.exp(-11*dt)));
  const axis=rotateQuaternion(q,[0,1,0]).map(v=>v*sign);
  const localUp=rotateQuaternion([-q[0],-q[1],-q[2],q[3]],up);
  // With the fixed bore axle the support height repeats every 60 degrees.
  // Use that height to roll on each flat face/vertex instead of a round tyre.
  const radius=Math.max(.45,support('nut',localUp)*1.45/1.07);
  const angle=distance/radius;
  if(angle>0)q=turned(q,axis,angle);
  spin.visualRate=angle/dt;
 }else spin.visualRate=0;
 spin.visualOrientation=q;spin.orientation=q.slice();
 spin.rate=spin.visualRate;ball.nutRolling=true;ball.nutRollNormal=up;
}
export function planBallRest(kind,orientation,support,normal=[0,1,0],rollingRate=0){
 if(kind==='nut')return planNutRest(orientation,support,normal);
 const up=norm(normal),directions=axes(up),start=norm(orientation),path=[{q:start,angle:0}];
 let q=start,energy=restEnergy(kind,q,support,up),total=0;
 for(const step of [.16,.045,.012,.003,.0008]){
  for(let iter=0;iter<48;iter++){
   let best=q,low=energy;
   for(const axis of directions){
    const candidate=turned(q,axis,step),value=restEnergy(kind,candidate,support,up);
    if(value<low-1e-8){best=candidate;low=value;}
   }
   if(best===q)break;
   q=best;energy=low;total+=step;path.push({q,angle:total});
  }
 }
 // Sample the actual potential-energy curve along the planned roll.
 // The support function changes as a jaw, cheekbone, lobe or edge takes over.
 const samples=[{angle:0,energy:restEnergy(kind,start,support,up)}];
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],n=Math.ceil((b.angle-a.angle)/.012);
  for(let j=1;j<=n;j++){
   const t=j/n;
   samples.push({angle:a.angle+(b.angle-a.angle)*t,energy:restEnergy(kind,slerp(a.q,b.q,t),support,up)});
  }
 }
 const timing=buildRestTiming(samples,rollingRate);
 return {path,total,elapsed:0,...timing,energy,normal:up};
}
function slerp(a,b,t){
 let d=dot(a,b);if(d<0){b=b.map(x=>-x);d=-d;}
 if(d>.9995)return norm(a.map((x,i)=>x+(b[i]-x)*t));
 const angle=Math.acos(Math.min(1,d)),s=Math.sin(angle);
 return a.map((x,i)=>(Math.sin((1-t)*angle)*x+Math.sin(t*angle)*b[i])/s);
}
// Gravity accelerates the solid according to the loss of centre-of-mass
// height per radian. Damping dissipates energy; a new support feature and
// the final stable pose absorb angular momentum. No constant-speed cruise.
export const REST_MAX_RATE=1.55;
export function buildRestTiming(samples,rollingRate=0){
 if(samples.length<2)return {timeline:[{angle:0,time:0,speed:0}],duration:.12,maxRate:0};
 // Split even a very short tilt so it can accelerate and then stop.
 if(samples.length===2){
  const [a,b]=samples;samples=[a,{angle:(a.angle+b.angle)/2,energy:(a.energy+b.energy)/2},b];
 }
 const n=samples.length,grade=[],speed=new Array(n).fill(0);
 for(let i=1;i<n;i++)grade.push((samples[i-1].energy-samples[i].energy)/(samples[i].angle-samples[i-1].angle));
 // A short spatial average avoids a numerical jerk when an ellipsoid
 // becomes the lowest support point. The slope remains shape-dependent.
 const slope=grade.map((v,i)=>.5*v+.25*(grade[i-1]??v)+.25*(grade[i+1]??v));
 for(let i=1;i<n;i++){
  const ds=samples[i].angle-samples[i-1].angle,fall=Math.max(0,slope[i-1]);
  const lead=Math.min(.18,Math.abs(rollingRate)*.25)*Math.exp(-samples[i-1].angle/.12);
  const accel=.22+lead+5.0*fall-1.6*speed[i-1]**2;
  const nextGrade=slope[i]??slope[i-1];
  const contact=Math.max(0,slope[i-1]-nextGrade);
  const cap=REST_MAX_RATE/(1+1.6*contact);
  speed[i]=Math.min(cap,Math.sqrt(Math.max(.015**2,speed[i-1]**2+2*accel*ds)));
 }
 speed[n-1]=0;
 for(let i=n-2;i>=0;i--){
  const ds=samples[i+1].angle-samples[i].angle;
  // Decelerate before support is reached, instead of snapping to it.
  speed[i]=Math.min(speed[i],Math.sqrt(speed[i+1]**2+2*1.9*ds));
 }
 const timeline=[{angle:0,time:0,speed:0}];let time=0;
 for(let i=1;i<n;i++){
  const ds=samples[i].angle-samples[i-1].angle;
  time+=2*ds/Math.max(1e-8,speed[i]+speed[i-1]);
  timeline.push({angle:samples[i].angle,time,speed:speed[i]});
 }
 // Tiny adjustments also deserve a visible soft contact.
 const stretch=Math.max(1,.22/time);
 for(const p of timeline){p.time*=stretch;p.speed/=stretch;}
 return {timeline,duration:time*stretch,maxRate:Math.max(...speed)/stretch};
}
export function restTravel(p,time){
 const t=Math.max(0,Math.min(p.duration,time)),nodes=p.timeline;
 if(t<=0||nodes.length<2)return 0;
 if(t>=p.duration)return p.total;
 let lo=0,hi=nodes.length-1;
 while(hi-lo>1){const m=(lo+hi)>>1;if(nodes[m].time<=t)lo=m;else hi=m;}
 const a=nodes[lo],b=nodes[hi],dt=t-a.time,span=b.time-a.time;
 return Math.min(b.angle,Math.max(a.angle,a.angle+a.speed*dt+.5*(b.speed-a.speed)*dt*dt/span));
}
export function advanceBallRest(ball,dt){
 const p=ball.shapeRest;if(!p)return true;
 p.elapsed=Math.min(p.duration,p.elapsed+Math.max(0,dt));
 const t=p.elapsed/p.duration,distance=restTravel(p,p.elapsed);
 let i=1;while(i<p.path.length&&p.path[i].angle<distance)i++;
 const a=p.path[Math.max(0,i-1)],b=p.path[Math.min(i,p.path.length-1)];
 const q=t===1?p.path.at(-1).q:slerp(a.q,b.q,b.angle>a.angle?(distance-a.angle)/(b.angle-a.angle):0);
 ball.spin.orientation=q.slice();ball.spin.visualOrientation=q.slice();
 ball.spin.rate=0;ball.spin.visualRate=0;ball.bounceVisual=0;
 return t===1;
}
