// Explicit shape registry. New ball designs must declare a 3D rendering path
// and their arcade rolling weight. These are balance coefficients, not kg.
const sphere=(weight=1)=>Object.freeze({renderMode:'sphere',shape:'sphere',weight,pin:0});
const volume=(shape,weight,pin)=>Object.freeze({renderMode:'volume',shape,weight,pin});
export const BALL_SHAPE_PROFILES=Object.freeze({
 baseball:sphere(),rainbow:sphere(.95),sun:sphere(1.05),moon:sphere(1.25),earth:sphere(1.3),mars:sphere(1.2),
 billiard:sphere(1.45),tennis:sphere(.65),golf:sphere(.9),beach:sphere(.22),bouncy:sphere(.88),watermelon:sphere(1.3),
 orange:sphere(1.05),eyeball:sphere(.9),disco:sphere(1.18),bowling:sphere(1.65),candy:sphere(1.05),soccer:sphere(.7),
 pumpkin:volume('lobed',1.18,.075),snow:volume('lumpy',.72,.085),skull:volume('irregular',1.08,.12),
 nut:volume('hexnut',1.65,.24),puck:volume('disc',1.4,.15),donut:volume('torus',.78,.13),dice:volume('cube',1.2,.22),
 meteor:volume('lumpy',1.6,.11),crystal:volume('faceted',1.5,.20),saturn:volume('ringed',1.1,.18),bomb:volume('fused',1.35,.09)
});
const gold=Object.freeze({...BALL_SHAPE_PROFILES.baseball,weight:1.55});
export function ballShapeProfile(item){
 if(item?.id==='dorada')return gold;
 const p=BALL_SHAPE_PROFILES[item?.design??'baseball'];
 if(!p)throw Error('Missing 3D ball shape profile: '+item?.design);
 return p;
}
// An uneven body has a higher barrier when an edge or lobe is underneath.
// At low speed it can balance against a protrusion; steep slopes still win.
export function ballSlopeBarrier(profile,spin,speed){
 if(!profile.pin||speed>=.8)return 0;
 const q=spin?.orientation||[0,0,0,1],x=q[0],y=q[1],z=q[2],w=q[3];
 const up=[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)];
 const face=profile.shape==='cube'||profile.shape==='faceted'?Math.max(...up.map(Math.abs)):Math.abs(up[1]);
 return profile.pin*(.40+.60*face)*Math.max(0,1-speed/.8);
}
