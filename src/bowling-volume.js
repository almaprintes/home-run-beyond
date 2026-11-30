// Polished bowling resin with three finite radial bores cut into the sphere.
// Both the preview and the flight use the same object-space geometry.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const BOWLING_BORES=Object.freeze([
 {axis:unit([-.21,.22,-1]),radius:.105,base:.70},
 {axis:unit([.21,.22,-1]),radius:.105,base:.70},
 {axis:unit([0,-.27,-1]),radius:.135,base:.64}
]);
// Intersect the inward ray with the cylindrical wall or flat bottom.
// A rounded countersunk lip is part of the continuous outer resin.
export function bowlingSurface(p,d){
 for(const h of BOWLING_BORES){
  const axial=dot(p,h.axis),rad=p.map((v,i)=>v-axial*h.axis[i]),r=Math.hypot(...rad);
  if(axial<h.base||r>h.radius+.019)continue;
  if(r>=h.radius){
   const t=clamp((r-h.radius)/.019),inward=unit(rad).map(v=>-v);
   return {normal:unit(p.map((v,i)=>v*t+inward[i]*(1-t))),depth:0,lip:1-t};
  }
  const ad=dot(d,h.axis),dv=d.map((v,i)=>v-ad*h.axis[i]);
  const A=dot(dv,dv),B=dot(rad,dv),C=dot(rad,rad)-h.radius*h.radius;
  const wall=A>1e-10?(-B+Math.sqrt(Math.max(0,B*B-A*C)))/A:Infinity;
  const bottom=ad< -1e-10?(h.base-axial)/ad:Infinity;
  const t=Math.min(wall,bottom);
  if(t>0&&Number.isFinite(t)){
   const n=bottom<=wall?h.axis:unit(rad.map((v,i)=>-v-t*dv[i]));
   return {normal:n,depth:t,lip:0,bore:true};
  }
 }
 return {normal:p,depth:0,lip:0};
}
export function shadeBowling(spin,camera,target,out,size=80){
 const Z=unit(camera.map((v,i)=>v-target[i]));
 const X=unit(cross(Math.abs(Z[1])>.999?[0,0,1]:[0,1,0],Z)),Y=cross(Z,X);
 const q=spin?.visualOrientation||spin?.orientation||[0,0,0,1],a=-q[0],b=-q[1],c=-q[2],w=q[3];
 const rotate=v=>{const t=2*(b*v[2]-c*v[1]),u=2*(c*v[0]-a*v[2]),s=2*(a*v[1]-b*v[0]);return [v[0]+w*t+b*s-c*u,v[1]+w*u+c*t-a*s,v[2]+w*s+a*u-b*t]};
 const U=rotate(X),V=rotate(Y),W=rotate(Z),d=W.map(v=>-v),radius=.47*size;
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=(i+.5-size/2)/radius,v=(size/2-j-.5)/radius,k=(j*size+i)*4,r2=u*u+v*v;
  if(r2>=1){out[k]=out[k+1]=out[k+2]=out[k+3]=0;continue;}
  const z=Math.sqrt(1-r2),p=U.map((a,i)=>a*u+V[i]*v+W[i]*z);
  const h=bowlingSurface(p,d),n=h.normal,nx=dot(n,U),ny=dot(n,V),nz=dot(n,W);
  const light=clamp(-.48*nx+.61*ny+.63*nz),fill=clamp(.65*nx-.3*ny+.52*nz);
  const [x,y,t]=p;
  const swirl=Math.sin(9*x+7*y+5*t+1.5*Math.sin(5*y-4*t)+.85*Math.sin(10*t+3*x));
  const vein=Math.pow(.5+.5*swirl,3);
  const pearly=.5+.5*Math.sin(20*x-12*y+8*t+2*Math.sin(7*x+5*t));
  const base=[60+66*vein+12*pearly,34+32*vein+9*pearly,105+73*vein+13*pearly];
  const broad=Math.exp(-((nx+.32)**2/.085+(ny-.48)**2/.095+(nz-.82)**2/.28));
  const spec=Math.pow(clamp(-.31*nx+.44*ny+.842*nz),72);
  const rim=Math.pow(1-Math.max(0,nz),2)*.22;
  let rgb;
  if(h.bore){
   const cavity=.09+.26*light*Math.exp(-h.depth*6)+.045*fill;
   rgb=base.map(c=>c*cavity+3);
  }else{
   const diffuse=(.40+.56*light+.16*fill)*(1-.36*h.lip);
   rgb=base.map((c,i)=>c*diffuse+(i===2?95:75)*broad+155*spec+rim*[32,37,60][i]);
  }
  for(let l=0;l<3;l++)out[k+l]=Math.round(clamp(rgb[l],0,255));out[k+3]=255;
 }
 return out;
}
