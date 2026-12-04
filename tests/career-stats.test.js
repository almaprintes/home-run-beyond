import test from 'node:test';
import assert from 'node:assert/strict';
import {initialSave,sanitizeSave,settleShot,recordCareerHit,recordCareerStrike,careerSummary,astralProgress} from '../src/logic.js';
import {readFileSync} from 'node:fs';
import {recordDiscoveryShot} from '../src/discoveries.js';
test('old saves keep known totals without fabricated career details',()=>{
 const s=sanitizeSave({version:3,shots:20,totalMeters:400000,best:50000,coins:900,discoveryStats:{perfectHits:3,preciseHits:4}});
 const c=careerSummary(s);assert.equal(c.shots,20);assert.equal(c.meters,400000);assert.equal(c.best,50000);assert.equal(c.tracked.hits,0);assert.equal(c.favorites.ball,null);
 assert.equal(c.astral[0].ratio,1);
 assert.deepEqual(sanitizeSave(JSON.parse(JSON.stringify(s))),s);
});
test('career counters record actual rewards, strikes, favorites and per-ball records',()=>{
 const s=initialSave();let reward=settleShot(s,100,{cars:2,gulls:1,glass:4});
 recordCareerHit(s,reward,{bounces:9,seconds:4.2,peakZ:120,initialSpeed:30,water:true,balloon:true,balloonMeters:10});recordDiscoveryShot(s,{quality:'good',record:reward.record,peakZ:120,water:true});
 recordCareerStrike(s);reward=settleShot(s,200);recordCareerHit(s,reward,{bounces:2});recordDiscoveryShot(s,{quality:'good',record:reward.record,peakZ:200});
 const c=careerSummary(s),t=c.tracked;assert.equal(c.shots,2);assert.equal(c.average,150);assert.equal(t.hits,2);assert.equal(t.strikes,1);assert.equal(t.bounces,11);assert.equal(t.maxBounces,9);assert.equal(t.cars,2);assert.equal(t.gulls,1);assert.equal(t.glass,4);assert.equal(t.glassCoins,8);assert.equal(t.maxRetreat,20);assert.equal(t.maxSpeedKmh,108);assert.equal(t.maxFlightMs,4200);assert.equal(t.water,1);assert.equal(t.balloonMeters,10);assert.equal(c.favorites.ball.count,2);assert.equal(c.balls[0].best,200);
 assert.deepEqual(sanitizeSave(JSON.parse(JSON.stringify(s))),s);
});
test('astral comparisons use fixed documented approximate distances and handle zero',()=>{
 assert.ok(astralProgress(0).every(x=>x.ratio===0));
 assert.equal(astralProgress(40075000)[1].ratio,1);
 assert.equal(astralProgress(384400000)[2].ratio,1);
 assert.equal(astralProgress(149597870700)[3].ratio,1);
 const game=readFileSync(new URL('../src/game.js',import.meta.url),'utf8'),html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(game,/if\(!this.catalogTestActive\)recordCareerHit/);assert.match(game,/this.catalogTestOriginal\|\|this.save/);
 for(const id of ['menu-career','career-stats','career-astral-list','career-close','career-back'])assert.ok(html.includes('id="'+id+'"'));
});
