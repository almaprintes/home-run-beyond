// Silhouette sampled from the supplied Champion reference photograph.
// Mesh is closed and volumetric. Front texture uses actual source pixels;
// sides and reverse are reconstructed bronze, not a camera-facing billboard.
export const CHAMPION_PROFILE={"w":55,"h":136,"runs":[[],[24,30],[22,32],[21,33],[20,34],[20,34],[20,35],[20,35],[20,35],[20,34],[20,34],[20,34],[20,35],[20,35],[20,35],[21,34],[21,34],[21,35],[20,37],[17,38],[15,40],[15,42],[14,44],[13,45],[13,46],[12,46],[12,47],[12,47],[12,48],[11,49],[11,49],[11,50],[10,50],[9,51],[9,52],[8,52],[6,53],[6,53],[5,53],[5,53],[4,54],[4,54],[4,54],[4,53],[3,53],[4,53],[4,53],[4,53],[4,52],[4,51],[5,51],[6,49],[7,48],[8,47],[9,47],[9,47],[9,47],[10,47],[10,47],[10,47],[10,47],[10,48],[9,48],[9,48],[9,48],[9,49],[9,49],[8,49],[8,49],[8,50],[7,50],[7,50],[7,50],[6,51],[6,51],[5,51],[5,51],[5,52],[4,52],[4,52],[4,52],[3,52],[3,53],[3,53],[2,53],[2,53],[2,54],[2,54],[1,54],[1,54],[2,54],[3,54],[4,53],[6,51],[7,49],[9,48],[11,46],[11,44],[11,21,24,44],[11,21,27,43],[11,20,33,43],[10,20,33,44],[10,20,34,44],[10,20,34,44],[11,20,34,45],[11,20,35,45],[11,20,35,45],[11,19,36,46],[10,19,36,46],[10,19,36,46],[10,18,37,46],[10,18,37,46],[10,18,37,46],[9,18,37,46],[9,18,37,46],[9,17,37,46],[9,17,38,46],[9,17,38,47],[9,16,38,47],[9,16,39,47],[9,16,39,47],[9,16,39,48],[9,16,39,48],[8,16,39,48],[8,17,39,48],[7,17,39,48],[7,17,39,49],[6,17,39,49],[5,17,40,49],[4,17,40,50],[3,17,40,51],[2,17,40,51],[2,16,40,51],[2,15,40,51],[3,13,41,50],[43,48]]};
export function championFigureMesh(){
 const {w,h,runs}=CHAMPION_PROFILE,mask=runs.map(row=>Array.from({length:w},(_,x)=>row.some((a,i)=>i%2===0&&x>=a&&x<row[i+1])));
 const cells=(x,y)=>!!mask[y]?.[x];
 const inside=(x,y)=>cells(x-1,y-1)||cells(x,y-1)||cells(x-1,y)||cells(x,y);
 function vertex(x,y,front){
  const row=Math.max(0,Math.min(h-1,y===h?y-1:y)),r=runs[row];
  let width=1,dist=0;
  for(let i=0;i<r.length;i+=2)if(x>=r[i]-1&&x<=r[i+1]+1){width=r[i+1]-r[i];dist=Math.max(0,Math.min(x-r[i],r[i+1]-x));break}
  const round=Math.sqrt(Math.max(0,1-Math.pow(1-2*dist/Math.max(1,width),2)));
  const q=y/h;
  // A head, broad shoulders, raised gloves, robe and separate legs.
  const half=q<.14?.82:q<.32?1.10:q<.71?1.20:.63;
  const depth=(.10+half*round)*(front?1: .86);
  const relief=front&&q>.14&&q<.34?.22*Math.exp(-Math.pow((x/w-.28)*8,2))+.22*Math.exp(-Math.pow((x/w-.72)*8,2)):0;
  return [(.5-x/w)*5.72, (1-y/h)*14.0+2.23,front?-depth-relief:depth];
 }
 const out=[];
 function tri(a,c,b){
  const u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
  for(const p of [a,b,c])out.push(...p,...n.map(v=>v/l));
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(cells(x,y)){
  const a=vertex(x,y,true),b=vertex(x+1,y,true),c=vertex(x+1,y+1,true),d=vertex(x,y+1,true),A=vertex(x,y,false),B=vertex(x+1,y,false),C=vertex(x+1,y+1,false),D=vertex(x,y+1,false);
  tri(a,b,c);tri(a,c,d);tri(A,C,B);tri(A,D,C);
  if(!cells(x,y-1)){tri(a,A,B);tri(a,B,b)}
  if(!cells(x+1,y)){tri(b,B,C);tri(b,C,c)}
  if(!cells(x,y+1)){tri(c,C,D);tri(c,D,d)}
  if(!cells(x-1,y)){tri(d,D,A);tri(d,A,a)}
 }
 return new Float32Array(out);
}
