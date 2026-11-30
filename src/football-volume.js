// Traditional 32-panel football: truncated icosahedron projected onto a
// spherical leather surface. Every panel is defined in object space.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const phi=(1+Math.sqrt(5))/2;
const vertices=[];
for(const a of [-1,1])for(const b of [-1,1])vertices.push(unit([0,a,b*phi]),unit([a,b*phi,0]),unit([b*phi,0,a]));
const adjacent=(a,b)=>Math.abs(dot(a,b)-1/Math.sqrt(5))<1e-8;
const faces=vertices.map((v,id)=>({id,black:true,n:v,d:(2+1/Math.sqrt(5))/3}));
for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++){
 const a=vertices[i],b=vertices[j],c=vertices[k];
 if(adjacent(a,b)&&adjacent(a,c)&&adjacent(b,c)){
  const n=unit(a.map((x,t)=>x+b[t]+c[t]));
  faces.push({id:faces.length,black:false,n,d:dot(n,a)});
 }
}
export const FOOTBALL_PANELS=Object.freeze(faces.map(p=>Object.freeze({...p,n:Object.freeze(p.n)})));
const planes=faces.map(p=>p.n.map(v=>v/p.d));
// Greatest normalized plane score is the first face hit by a ray from
// the centre. This is the exact truncated-icosahedron panel topology.
export function footballPanel(direction){
 let first=-Infinity,second=-Infinity,id=0;
 for(let i=0;i<planes.length;i++){
  const p=planes[i],s=dot(p,direction);
  if(s>first){second=first;first=s;id=i;}else if(s>second)second=s;
 }
 return {id,black:faces[id].black,edge:first-second};
}
export function shadeFootball(spin,camera,target,out,size=80){
 const Z=unit(camera.map((v,i)=>v-target[i]));
 const X=unit(cross(Math.abs(Z[1])>.999?[0,0,1]:[0,1,0],Z)),Y=cross(Z,X);
 const q=spin?.visualOrientation||spin?.orientation||[0,0,0,1],a=-q[0],b=-q[1],c=-q[2],w=q[3];
 const rotate=v=>{const t=2*(b*v[2]-c*v[1]),u=2*(c*v[0]-a*v[2]),s=2*(a*v[1]-b*v[0]);return [v[0]+w*t+b*s-c*u,v[1]+w*u+c*t-a*s,v[2]+w*s+a*u-b*t]};
 const U=rotate(X),V=rotate(Y),W=rotate(Z),radius=.47*size;
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=(i+.5-size/2)/radius,v=(size/2-j-.5)/radius,k=(j*size+i)*4,r2=u*u+v*v;
  if(r2>=1){out[k]=out[k+1]=out[k+2]=out[k+3]=0;continue;}
  const z=Math.sqrt(1-r2),p=[U[0]*u+V[0]*v+W[0]*z,U[1]*u+V[1]*v+W[1]*z,U[2]*u+V[2]*v+W[2]*z];
  const panel=footballPanel(p),edge=panel.edge;
  // Narrow recessed seams and softly rounded leather panel edges.
  const groove=Math.exp(-((edge/.010)**2)),bevel=Math.exp(-(((edge-.018)/.011)**2));
  const lambert=clamp(-.45*u+.63*v+.63*z);
  const fill=clamp(.65*u-.2*v+.53*z);
  const shine=Math.pow(clamp(-.25*u+.35*v+.90*z),24);
  const [x,y,t]=p;
  const grain=1+.022*Math.sin(x*147+y*83+t*37)*Math.sin(t*129-y*107)+.012*Math.cos(x*61-t*93);
  const shade=(.48+.49*lambert+.11*fill)*grain*(1-.43*groove+.08*bevel);
  const base=panel.black?[38,44,51]:[241,239,230];
  for(let l=0;l<3;l++)out[k+l]=Math.round(clamp(base[l]*shade+shine*(panel.black?45:33)*(1-.70*groove)+bevel*(panel.black?6:1),0,255));
  out[k+3]=255;
 }
 return out;
}
