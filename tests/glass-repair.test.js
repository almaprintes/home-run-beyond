import test from 'node:test';
import assert from 'node:assert/strict';
import {initialSave,settleShot,GLASS_COST} from '../src/logic.js';
import {readFileSync} from 'node:fs';
test('repair cost is fixed at two coins per distinct pane and not multiplied by upgrades',()=>{
 for(const multiplier of [1,12,100]){
  const a=initialSave(),b=initialSave();a.levels.multiplier=b.levels.multiplier=multiplier;
  const start=b.coins,earned=b.earnedCoins||0;
  const gross=settleShot(a,1000,{cars:2,gulls:1}),net=settleShot(b,1000,{cars:2,gulls:1,glass:5});
  assert.equal(GLASS_COST,2);assert.equal(net.glassCount,5);assert.equal(net.glassCost,10);assert.equal(net.glassDeduction,10);
  assert.equal(net.coins,gross.coins-10);assert.equal(b.coins,start+net.coins);assert.equal(b.earnedCoins,earned+net.coins);
  assert.equal(net.carCoins,gross.carCoins);assert.equal(net.eventCoins,gross.eventCoins);assert.equal(net.meters,gross.meters);
 }
});
test('repair cannot remove existing savings; a clean shot retains its original reward',()=>{
 const a=initialSave(),start=a.coins;
 const r=settleShot(a,0,{glass:500});
 assert.equal(r.coins,0);assert.equal(a.coins,start);
 for(const glass of [0,-2,NaN,1.5]){const s=initialSave(),r=settleShot(s,100,{glass});assert.equal(r.glassCount,undefined);}
});
test('only newly broken windows trigger cumulative repair feedback and settlement uses the unique set',()=>{
 const source=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
 assert.match(source,/panes\.add\(hit\.windowId\);\s*if\(panes\.size>before\)this\.showEncounterReward\?\.\('glass',panes\.size\)/);
 assert.match(source,/glass:this\.brokenWindows\?\.size\|\|0/);
 assert.match(source,/CRISTALES '\+reward\.glassCount/);
 assert.match(source,/this\.brokenWindows=new Set\(\)/);
});
