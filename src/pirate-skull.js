// One solid pirate skull for the runtime and the baked shop art.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const parts=[];
const add=(c,r,group=0,material='bone')=>parts.push({c,r,group,material});
add([0,.24,.055],[.75,.65,.65]);
add([0,.085,-.25],[.64,.43,.45]);
for(const s of [-1,1]){
 add([s*.43,-.23,-.27],[.26,.235,.36]);
 add([s*.35,-.48,.01],[.15,.29,.26]);
}
add([0,-.385,-.32],[.405,.245,.35]);
add([0,-.72,-.25],[.395,.16,.34]);
add([0,-.67,-.39],[.34,.16,.23]);
// Actual negative volumes: orbital sockets, nose, temples and mouth.
for(const s of [-1,1]){
 add([s*.30,.015,-.635],[.248,.225,.33],1,'socket');
 add([s*.105,-.23,-.655],[.085,.15,.23],1,'socket');
 add([s*.57,-.40,-.12],[.15,.17,.22],1,'socket');
}
add([0,-.57,-.59],[.365,.098,.28],1,'socket');
// Eight individually rounded teeth in each row, curved into the jaw.
// The asymmetric little gold tooth is the pirate's signature.
for(let row=0;row<2;row++)for(let i=0;i<8;i++){
 if(row===1&&i===6)continue;
 const x=(i-3.5)*.084,z=-.635+.95*x*x;
 add([x,row===0?-.49:-.638,z],[.045,.078,.073],2,row===0&&i===5?'gold':'tooth');
}
function axes(spin,camera,target){
 const z=unit(camera.map((v,i)=>v-target[i]));
 const x=unit(cross(Math.abs(z[1])>.999?[0,0,1]:[0,1,0],z)),y=cross(z,x);
 const q=spin?.visualOrientation||spin?.orientation||[0,0,0,1],a=-q[0],b=-q[1],c=-q[2],w=q[3];
 const rotate=v=>{const t=2*(b*v[2]-c*v[1]),u=2*(c*v[0]-a*v[2]),s=2*(a*v[1]-b*v[0]);return [v[0]+w*t+b*s-c*u,v[1]+w*u+c*t-a*s,v[2]+w*s+a*u-b*t]};
 return [rotate(x),rotate(y),rotate(z)];
}
export function skullSupport(up){return Math.max(...parts.filter(p=>p.group!==1).map(p=>Math.hypot(...p.r.map((r,i)=>r*up[i]))-dot(p.c,up)));}
export function skullVisibleRadius(spin,camera,target){
 const [,up]=axes(spin,camera,target);
 return skullSupport(up)/2.14;
}
export function shadePirateSkull(spin,camera,target,out,size=80){
 const [X,Y,Z]=axes(spin,camera,target),d=Z.map(v=>-v);
 const shapes=parts.map(p=>{
  const U=X.map((v,i)=>v/p.r[i]),V=Y.map((v,i)=>v/p.r[i]),D=d.map((v,i)=>v/p.r[i]),O=Z.map((v,i)=>(2*v-p.c[i])/p.r[i]);
  return {p,U,V,D,O,A:dot(D,D)};
 });
 const events=[];
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=(2*(i+.5)/size-1)*1.07,v=(1-2*(j+.5)/size)*1.07,k=(j*size+i)*4;
  events.length=0;
  if(u*u+v*v>1.08){out[k]=out[k+1]=out[k+2]=out[k+3]=0;continue;}
  for(const s of shapes){
   const {U,V,D,O,A}=s,a=O[0]+u*U[0]+v*V[0],b=O[1]+u*U[1]+v*V[1],c=O[2]+u*U[2]+v*V[2];
   const B=a*D[0]+b*D[1]+c*D[2],C=a*a+b*b+c*c-1,disc=B*B-A*C;
   if(disc<=0)continue;
   const h=Math.sqrt(disc);
   events.push({t:(-B-h)/A,s,enter:1},{t:(-B+h)/A,s,enter:-1});
  }
  events.sort((a,b)=>a.t-b.t);
  const counts=[0,0,0];let hit=null;
  for(const e of events){
   counts[e.s.p.group]+=e.enter;
   if(e.t>=0&&((counts[0]>0&&counts[1]===0)||counts[2]>0)){hit=e;break;}
  }
  if(!hit){out[k]=out[k+1]=out[k+2]=out[k+3]=0;continue;}
  const pos=X.map((a,i)=>a*u+Y[i]*v+Z[i]*(2-hit.t)),p=hit.s.p;
  const n=unit(pos.map((v,i)=>(v-p.c[i])/(p.r[i]*p.r[i])*(p.group===1?-1:1)));
  const nx=dot(n,X),ny=dot(n,Y),nz=dot(n,Z);
  const diffuse=clamp(-.52*nx+.68*ny+.52*nz);
  const bounce=clamp(.65*nx-.3*ny+.55*nz);
  const spec=Math.pow(clamp(-.29*nx+.42*ny+.86*nz),p.material==='gold'?15:25);
  const [x,y,z]=pos;
  const mottling=1+.025*Math.sin(x*39+y*55+z*28)*Math.sin(z*61-y*36)+.012*Math.sin(x*113+z*107+y*89);
  const age=clamp((.3-y)*.12+Math.max(0,Math.abs(x)-.46)*.30,0,.19);
  let rgb;
  if(p.material==='socket'){
   const cavity=.32+.68*diffuse;
   rgb=[78,52,32].map((c,i)=>c*cavity+spec*(i===0?8:4));
  }else if(p.material==='gold'){
   rgb=[241,168,53].map((c,i)=>c*(.30+.7*diffuse)+spec*[125,115,74][i]+bounce*12);
  }else{
   const base=p.material==='tooth'?[250,238,206]:[239,220,183];
   const light=(.40+.58*diffuse+.10*bounce)*(1-age)*mottling;
   rgb=base.map((c,i)=>c*light+spec*[37,34,26][i]);
   // Fine aged fissure, attached to the bone in object space.
   if(p.material==='bone'&&z<-.20&&x<-.29&&y>.20&&y<.65){
    const seam=-.40+.15*(y-.42)+.026*Math.sin(y*42);
    const line=clamp(1-Math.abs(x-seam)/.013);
    rgb=rgb.map(c=>c*(1-.46*line));
   }
  }
  for(let c=0;c<3;c++)out[k+c]=Math.round(clamp(rgb[c],0,255));out[k+3]=255;
 }
 return out;
}
