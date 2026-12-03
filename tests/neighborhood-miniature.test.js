import test from 'node:test';
import assert from 'node:assert/strict';
import {buildingAt,buildingFacade,buildingCollisionParts,neighborhoodStyle,neighborhoodGroundColor,drawNeighborhoodFrame,drawTerrain} from '../src/world.js';
test('neighborhood palette is deterministic and limited to the second biome',()=>{
 const roofs=new Set();let count=0;
 for(let j=0;j<=24;j++)for(let i=-4;i<=4;i++){
  const b=buildingAt(i,j);if(!b)continue;
  const style=neighborhoodStyle(b);
  if(b.z>=150&&b.z<500){assert.ok(style);assert.deepEqual(style,neighborhoodStyle(b));roofs.add(style.roof);count++;}
  else assert.equal(style,null);
 }
 assert.ok(count>5&&roofs.size>=3);
 assert.equal(neighborhoodGroundColor('#659c63','grass',500),'#659c63');
 assert.equal(neighborhoodGroundColor('#659c63','grass',149),'#659c63');
 assert.notEqual(neighborhoodGroundColor('#659c63','grass',300),'#659c63');
});
test('window frames never cover the physical glass opening',()=>{
 for(let j=0;j<=3;j++)for(let i=-4;i<=4;i++){
  const b=buildingAt(i,j);if(!b||!neighborhoodStyle(b))continue;
  for(const w of buildingFacade(b).windows){
   const boxes=[];drawNeighborhoodFrame({box(...a){boxes.push(a)}},w,neighborhoodStyle(b));
   assert.equal(boxes.length,4);
   const along=w.axis==='z'?0:2,lo=w.min[along],hi=w.max[along];
   for(const a of boxes){
    const u=a[along],y=a[1],width=a[3],height=a[4];
    const overlap=Math.min(hi,u+width/2)-Math.max(lo,u-width/2);
    const vertical=Math.min(w.max[1],y+height/2)-Math.max(w.min[1],y-height/2);
    assert.ok(overlap<1e-8||vertical<1e-8);
   }
   assert.ok(buildingCollisionParts(b).includes(w));
   assert.ok(!buildingCollisionParts(b,new Set([w.id])).includes(w));
  }
 }
});
