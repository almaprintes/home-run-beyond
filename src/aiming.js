export const SWEEP_MAX_RAD=52*Math.PI/180;
// Angular velocity is inversely proportional to effective Swing, with diminishing returns.
export function aimSwingFactor(swingLevel=1){return 1+.12*Math.log2(Math.max(1,Math.min(10000,Number(swingLevel)||1)))}
// A three-level minimum buffer allows alternating purchases, and a 15%
// relative buffer protects balanced advanced builds. Both controls share it.
export function swingImbalance(swingLevel=1,power=1){
 const n=Math.max(1,Math.min(10000,Number(swingLevel)||1)),p=Math.max(1,Math.min(10000,Number(power)||1));
 return Math.max(0,p-n-Math.max(3,.15*n))/Math.max(12,.65*n);
}
export function aimSweepPeriod(swingLevel=1,control='momentum',power=1){
 const base=(control==='classic'?3.5:3.2)*aimSwingFactor(swingLevel);
 return Math.max(.30,base/(1+Math.pow(swingImbalance(swingLevel,power),.95)));
}
export function aimBarPosition(elapsedSeconds,swingLevel=1,control='momentum',power=1){
 if(!Number.isFinite(elapsedSeconds))return -1;
 const phase=((elapsedSeconds/aimSweepPeriod(swingLevel,control,power))%1+1)%1;
 return phase<.5?-1+4*phase:3-4*phase;
}
// Constant angular speed throughout the entire sector. No central assistance,
 // timing offset, or power-dependent compression: the selected heading is exact.
export function aimSweep(elapsedSeconds,swingLevel=1,control='momentum',power=1){
 return -SWEEP_MAX_RAD*aimBarPosition(elapsedSeconds,swingLevel,control,power);
}
export function preciseAim(elapsed,swing=1,control='momentum',power=1){return aimSweep(elapsed,swing,control,power)}
export function aimCompassRotation(angle){return -(Number.isFinite(angle)?angle:0)*180/Math.PI}
export function aimDirection(angle){
 const d=aimCompassRotation(angle);
 return Math.abs(d)<.05?'RECTO':d<0?'IZQUIERDA':'DERECHA';
}
export function aimDegrees(angle){
 const degrees=Math.round((Number.isFinite(angle)?angle:0)*1800/Math.PI)/10;
 return (degrees>0?'+':'')+degrees+'°';
}
export function redirectShot(shot,angle){
 if(!shot)throw Error('Falta el impacto congelado');
 const heading=Number.isFinite(angle)?Math.max(-SWEEP_MAX_RAD,Math.min(SWEEP_MAX_RAD,angle)):0;
 const horizontal=Math.hypot(shot.vx,shot.vz);
 return {...shot,vx:horizontal*Math.sin(heading),vz:horizontal*Math.cos(heading),direction:heading};
}
