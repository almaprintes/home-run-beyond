import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CRICKET_POSES,OUTFIT_WEAPON_POSES,bakedAssetUrl,equippedAssetPaths} from '../src/baked-assets.js';
import {selectBatterPose,weaponPlacement} from '../src/sprites.js';
import {OUTFIT_CATALOG,BAT_CATALOG} from '../src/cosmetic-catalog.js';
test('Cricket uses all five original drawings in correct chronological order, with a dedicated sweep',()=>{
 const save={equippedOutfit:'cricket'};
 assert.equal(selectBatterPose({state:'ready',save}),'ready');
 assert.equal(selectBatterPose({state:'pitching',pitch:.3,save}),'watch');
 assert.equal(selectBatterPose({state:'aiming',save}),'loaded');
 assert.equal(selectBatterPose({state:'swinging',swingElapsed:.04,save}),'contact');
 assert.equal(selectBatterPose({state:'swinging',swingElapsed:.11,save}),'sweep');
 assert.equal(selectBatterPose({state:'swinging',swingElapsed:.2,save}),'follow');
 assert.equal(selectBatterPose({state:'swinging',swingElapsed:.11}),'follow');
 assert.equal(OUTFIT_CATALOG.find(x=>x.id==='cricket').price,4200);
});
test('Cricket uses approved transparent bodies and independent weapon anchors',()=>{
 const read=p=>readFileSync(new URL('../assets/'+p,import.meta.url));
 const anchors=JSON.parse(read('approved/outfits/cricket/anchors.json'));
 assert.deepEqual(anchors,OUTFIT_WEAPON_POSES.cricket);
 for(const pose of CRICKET_POSES){
  const source=read('approved/outfits/cricket/'+pose+'-nobat.webp');
  const no=read('baked/outfits/cricket/'+pose+'-nobat.webp');
  const bat=read('baked/outfits/cricket/'+pose+'.webp');
  for(const b of [source,no,bat]){assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>2500);}
  assert.notDeepEqual(no,bat);
  assert.match(bakedAssetUrl('outfit','cricket',pose),/v=0\.77\.92$/);
  for(const item of BAT_CATALOG){const p=weaponPlacement(pose,10,20,384,384,'cricket',item.id);assert.ok(Number.isFinite(p.angle)&&p.scale>0);}
 }
 assert.deepEqual(equippedAssetPaths('cricket','classic','classic'),[...CRICKET_POSES.map(pose=>bakedAssetUrl('outfit','cricket',pose)),...CRICKET_POSES.map(pose=>bakedAssetUrl('outfit','cricket',pose,true)),bakedAssetUrl('bat','classic'),bakedAssetUrl('ball','classic')]);
 assert.equal(equippedAssetPaths('cricket','gold','classic').length,14);
 assert.throws(()=>bakedAssetUrl('outfit','red','sweep'));
 const unique=new Set(CRICKET_POSES.map(p=>read('approved/outfits/cricket/'+p+'-nobat.webp').toString('base64')));
 assert.equal(unique.size,5);
});
