// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,step,inside,blocked,HZ} from '../mech-sim/src/game.js';
import {KITS,scores} from '../mech-sim/src/missions.js';
import {FixedClock} from '../mech-sim/vendor/vanillajs/modules/time/index.js';
import {playRoute} from './titan-plan.mjs';

function ticks(s,n,cmd={}){
  for(let i=0;i<n;i++)assert.ok(step(s,cmd));
  return s;
}
function empty(stage=0,kit=0){
  const s=createGame(stage,kit);
  for(const f of s.foes)f.hp=0;
  return s;
}

test('Titan Relay independent cab and leg bearings, acceleration, backing up and leg disable',()=>{
  const s=ticks(empty(),20,{drive:1,twist:1});
  const p=s.p;
  assert.equal(p.x,180);
  assert.ok(p.z<324);
  assert.equal(p.yaw,0);
  assert.equal(p.twist,1.92);
  assert.equal(p.speed,15);
  const pos=p.z;
  ticks(s,30,{center:true,drive:-1,turn:-1});
  assert.ok(p.yaw<0&&p.twist===0&&p.speed<0);
  assert.notEqual(p.z,pos);
  p.legs=25;
  ticks(s,50,{sprint:true,drive:1});
  assert.equal(p.sprint,false);
  assert.ok(p.speed>0&&p.speed<11);
  p.legs++;
  step(s,{sprint:true,drive:1});
  assert.equal(p.sprint,true);
});

test('Titan Relay loadouts change sustained speed, pulse draw and output',()=>{
  for(const [kit,k] of KITS.entries()){
    const s=empty(0,kit),f=s.foes[1];
    f.hp=f.max;f.x=s.p.x;f.z=s.p.z-60;
    step(s,{pulse:true});
    assert.equal(f.max-f.hp,k.power);
    assert.equal(100-s.p.energy,k.draw);
    assert.equal(s.p.heat,k.warm);
    f.hp=0;
    ticks(s,20,{drive:1});
    assert.equal(s.p.speed,k.speed);
    s.p.right=0;
    f.hp=f.max;f.z=s.p.z-20;
    step(s,{pulse:true});
    assert.ok(f.max-f.hp>0&&f.max-f.hp<k.power);
  }
});

test('Titan Relay ward, hit zones, exhausted armour and power starvation',()=>{
  function trial(left,ward,energy=100){
    const s=empty();
    const p=s.p;
    p.left=left;p.energy=energy;
    s.bolts.push({x:p.x,z:p.z-6,dx:0,dz:3.6,life:20,damage:18,zone:'left'});
    step(s,{ward});
    assert.equal(p.hit,16);
    assert.equal(s.bolts.length,0);
    assert.equal(p.ward,ward&&energy>=1);
    return p;
  }
  const a=trial(100,true),b=trial(100,false),c=trial(0,true),d=trial(0,false);
  assert.ok(a.hull>b.hull&&a.left>b.left&&a.energy<b.energy);
  assert.ok(c.hull<a.hull&&c.hull>d.hull);
  assert.equal(d.hull,82);
  assert.equal(c.left,0);
  assert.equal(c.right,100);
  assert.equal(trial(100,true,0).hull,b.hull);
});

test('Titan Relay charges, trips and cools on salt, water and hot ground',()=>{
  const s=empty(),p=s.p;
  p.heat=98;
  step(s,{pulse:true});
  assert.equal(p.heat,100);
  assert.ok(p.hot);
  ticks(s,14,{sprint:true,ward:true,pulse:true,drive:1});
  assert.ok(p.hot&&!p.ward&&!p.sprint);
  assert.equal(p.reload,0);
  step(s,{vent:true});
  assert.ok(!p.hot&&p.vent>0);
  const cooldown=p.vent;
  step(s,{vent:true});
  assert.equal(p.vent,cooldown-1);
  const hot=empty(2),lake=empty(2);
  for(const t of [hot,lake])t.p.heat=60;
  for(const [t,kind] of [[hot,'slag'],[lake,'water']]){
    const r=t.terrain.find(w=>w.kind===kind);
    t.p.x=r.x;t.p.z=r.z;
    ticks(t,4);
    assert.equal(t.surface,kind);
  }
  assert.ok(hot.p.heat>60&&lake.p.heat<60);
});

test('Titan Relay overheated and moving walkers cannot link or collect a duplicate cache',()=>{
  const s=empty(),p=s.p,g=s.goals[0];
  const box=s.salvage[0];
  p.hull=22;p.left=48;p.x=box.x;p.z=box.z;
  step(s);
  assert.equal(s.score,100);
  assert.equal(p.hull,57);
  assert.equal(p.left,83);
  step(s);
  assert.ok(box.used);
  assert.equal(p.hull,57);
  assert.equal(s.score,100);
  p.x=g.x;p.z=g.z;p.hot=true;p.heat=90;
  assert.ok(inside(s));
  step(s,{link:true});
  assert.equal(g.progress,0);
  p.heat=20;p.hot=false;p.speed=5;
  step(s,{link:true});
  assert.equal(g.progress,0);
  p.speed=0;
  ticks(s,6,{link:true});ticks(s,3);
  assert.equal(g.progress,6);
  ticks(s,g.need-6,{link:true});
  assert.equal(s.done,1);
  assert.equal(s.score,500);
  assert.equal(p.energy,100);
});

test('Titan Relay wardens hold cores, rescue adds load, and stationary cover blocks pulses',()=>{
  const s=createGame(4),g=s.goals[0],w=s.foes[g.guard];
  assert.equal(w.kind,'warden');
  s.p.x=g.x;s.p.z=g.z;
  assert.ok(blocked(s));
  ticks(s,5,{link:true});
  assert.equal(g.progress,0);
  w.hp=0;
  assert.ok(!blocked(s));
  step(s,{link:true});
  assert.equal(g.progress,1);
  const rescue=empty(1),crew=rescue.goals[0];
  rescue.p.x=crew.x;rescue.p.z=crew.z;rescue.p.legs=20;
  ticks(rescue,crew.need,{link:true});
  assert.equal(rescue.crew,1);
  assert.equal(rescue.p.legs,55);
  const covered=empty(),f=covered.foes[0];
  // East of the pier is a two-cell-wide building, with a lane beyond.
  covered.p.z=11.5*24;covered.p.yaw=Math.PI/2;
  f.hp=f.max;f.x=12.5*24;f.z=covered.p.z;
  step(covered,{pulse:true,track:true});
  assert.equal(covered.target,-1);
  assert.equal(f.hp,f.max);
  assert.ok(covered.effects.some(e=>e.kind==='pulse'&&e.to[0]===240));
});

test('Titan Relay produces identical steps across presentation schedules and bounds catch-up',()=>{
  const {inputs}=playRoute(8,1);
  function simulate(fps){
    const s=createGame(8,1);
    const clock=new FixedClock({step:1/HZ,maxSteps:5,maxFrame:.25});
    for(let i=0;i<fps*18;i++)clock.advance(1/fps,()=>step(s,inputs[s.tick]));
    assert.equal(s.tick,360);
    clock.setPaused(true);
    clock.advance(2,()=>assert.fail('paused step'));
    clock.setPaused(false);
    const result=clock.advance(12,()=>step(s,inputs[s.tick]));
    assert.equal(result.steps,5);
    assert.equal(result.dropped,11.75);
    return s;
  }
  assert.deepEqual(simulate(24),simulate(60));
  assert.deepEqual(simulate(144),simulate(60));
});

test('Titan Relay resolves extraction once at the deadline and gives hull loss priority',()=>{
  const s=empty(),g=s.goals.at(-1);
  s.done=s.goal=s.goals.length-1;
  s.p.x=g.x;s.p.z=g.z;s.tick=s.limit-1;g.progress=g.need-1;
  const doomed=structuredClone(s);
  doomed.p.hull=1;
  doomed.bolts.push({x:g.x,z:g.z,dx:0,dz:3.6,damage:20,life:1,zone:'right'});
  step(doomed,{link:true});
  assert.equal(doomed.phase,'lost');
  assert.equal(doomed.score,0);
  step(s,{link:true});
  assert.equal(s.phase,'won');
  assert.equal(s.score,1200);
  assert.equal(step(s,{link:true}),false);
  assert.equal(s.score,1200);
});

test('Titan Relay best score resists malformed records, failed saves and stale tabs',()=>{
  let raw='01',quota=false;
  const a=scores(()=>({getItem:()=>raw,setItem(k,v){if(quota)throw Error();raw=v;}}));
  for(const v of [5,true,null,'500\n','01','0','-22','100000','1e4']){
    raw=v;assert.equal(a.read(2),0);
  }
  raw='20';
  a.save({phase:'lost',stage:2,score:300});
  assert.equal(raw,'20');
  quota=true;
  a.save({phase:'won',stage:2,score:40});
  assert.ok(a.temporary);
  assert.equal(a.read(2),40);
  quota=false;raw='60';
  a.save({phase:'won',stage:2,score:45});
  assert.equal(raw,'60');
});
