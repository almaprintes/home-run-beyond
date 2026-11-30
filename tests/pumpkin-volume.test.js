import test from 'node:test';
import assert from 'node:assert/strict';
import {BatterSprites,shadePumpkinVolume,shadeSolidEquipment,pumpkinVisibleRadius} from '../src/sprites.js';
import {initBallSpin,advanceVisualSpin,freezeBallSpin} from '../src/ball-spin.js';
const n=80,cam=[0,0,-40],target=[0,0,0],identity=[0,0,0,1];
const render=q=>shadePumpkinVolume({orientation:q},cam,target,new Uint8ClampedArray(n*n*4),n);
const green=(r,g,b,a)=>a===255&&g>r*1.12&&g>b*1.15;
const glow=(r,g,b,a)=>a===255&&r>=205&&g>=155&&b<190;
function count(frame,fn){let n=0;for(let i=0;i<frame.length;i+=4)if(fn(...frame.slice(i,i+4)))n++;return n}
function box(frame,fn){const xs=[],ys=[];for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4;if(fn(...frame.slice(i,i+4))){xs.push(x);ys.push(y)}}return {w:Math.max(...xs)-Math.min(...xs)+1,h:Math.max(...ys)-Math.min(...ys)+1,bottom:Math.max(...ys)}}
test('pumpkin is a lobed squat body with a green stem and one glowing face',()=>{
 const front=render(identity),back=render([0,1,0,0]),side=render([0,Math.SQRT1_2,0,Math.SQRT1_2]);
 const body=box(front,(r,g,b,a)=>a===255&&r>g*1.25);
 assert.ok(body.w>body.h*1.12);
 assert.ok(count(front,green)>35&&count(back,green)>35&&count(side,green)>20);
 assert.ok(count(front,glow)>count(back,glow)+80);
 assert.notDeepEqual(front,side);
 assert.deepEqual(front,shadeSolidEquipment({orientation:identity},cam,target,new Uint8ClampedArray(n*n*4),n,'pumpkin'));
 const top=shadePumpkinVolume({orientation:identity},[0,40,.01],target,new Uint8ClampedArray(n*n*4),n);
 const radii=[];
 for(let i=0;i<120;i++){const a=i*Math.PI/60;let radius=0;for(let r=1;r<39;r++){const x=Math.round(39.5+Math.cos(a)*r),y=Math.round(39.5+Math.sin(a)*r);if(top[(y*n+x)*4+3])radius=r;}radii.push(radius)}
 assert.ok(Math.max(...radii)-Math.min(...radii)>=2);
});
test('tumble changes silhouette, rest freezes orientation, ground anchor follows the actual lower edge',()=>{
 const a=render(identity),q=[Math.sin(.7),0,0,Math.cos(.7)],b=render(q);
 assert.notDeepEqual(a.filter((_,i)=>i%4===3),b.filter((_,i)=>i%4===3));
 for(const rot of [identity,q,[0,0,1,0]]){
  const actual=box(render(rot),(r,g,b,a)=>a>0).bottom;
  const projected=n*(.5+pumpkinVisibleRadius({orientation:rot},cam,target))-.5;
  assert.ok(Math.abs(actual-projected)<1.6);
 }
 const ball={vx:3,vy:1,vz:15};initBallSpin(ball);advanceVisualSpin(ball,.03);freezeBallSpin(ball);
 const image=render(ball.spin.visualOrientation);advanceVisualSpin(ball,.05);assert.deepEqual(render(ball.spin.visualOrientation),image);
});
test('equipped pumpkin uses volume in browser, and never flat rotation as fallback',()=>{
 const old=globalThis.document;let painted=0,flat=0,frame=null;
 const c={createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(f){frame=f}};
 globalThis.document={createElement(){return {getContext(){return c}}}};
 try{
  const s=new BatterSprites({getContext(){return null}});s.getStyledBall=()=>({width:160,height:160});
  s.drawEquippedBall({drawImage(){painted++},rotate(){flat++}},{save:{equippedBall:'calabaza'}},32,{orientation:identity},cam,target);
  assert.equal(painted,1);assert.equal(flat,0);assert.ok(count(frame.data,green)>35);
 }finally{if(old===undefined)delete globalThis.document;else globalThis.document=old}
});
