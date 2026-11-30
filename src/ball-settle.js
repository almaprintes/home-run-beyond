import {rotateQuaternion,spinQuaternion} from './ball-spin.js?v=0.77.88';
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Approximate mass distribution, in the coordinates of the rendered solid.
// Light stems and rims do not move the centre of mass to their tip.
export const REST_CENTRES=Object.freeze({
 skull:[0,.13,.025],pumpkin:[0,-.12,0],snow:[-.02,.055,0],
 meteor:[0,.035,0],bomb:[0,-.075,0],puck:[0,0,0],donut:[0,0,0],
 dice:[0,0,0],crystal:[0,0,0],saturn:[0,0,0]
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
export function planBallRest(kind,orientation,support,normal=[0,1,0],rollingRate=0){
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
 // Match the preceding slow roll where possible. A tiny gravitational
 // tip from absolute rest is allowed, but never a fast corrective spin.
 const limit=Math.min(.32,Math.max(.18,Math.abs(rollingRate)||.24));
 const duration=Math.max(.50,total/limit+.40),ramp=Math.min(.40,duration/2);
 return {path,total,elapsed:0,duration,ramp,maxRate:total/(duration-ramp),energy,normal:up};
}
function slerp(a,b,t){
 let d=dot(a,b);if(d<0){b=b.map(x=>-x);d=-d;}
 if(d>.9995)return norm(a.map((x,i)=>x+(b[i]-x)*t));
 const angle=Math.acos(Math.min(1,d)),s=Math.sin(angle);
 return a.map((x,i)=>(Math.sin((1-t)*angle)*x+Math.sin(t*angle)*b[i])/s);
}
// Integrate a cosine acceleration/deceleration ramp with a bounded cruise
// velocity. Both endpoints have zero angular velocity and acceleration.
export function restTravel(p,time){
 const t=Math.max(0,Math.min(p.duration,time)),r=p.ramp,v=p.maxRate;
 const rampTravel=x=>v*(x/2-r/(2*Math.PI)*Math.sin(Math.PI*x/r));
 if(t<r)return rampTravel(t);
 if(t>p.duration-r)return p.total-rampTravel(p.duration-t);
 return v*(t-r/2);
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
