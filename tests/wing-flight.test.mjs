// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,step,selected,screened} from '../wing-squadron/src/game.js';
import {MISSIONS,routes} from '../wing-squadron/src/missions.js';
import {FixedClock} from '../wing-squadron/vendor/vanillajs/modules/time/index.js';
import {playRoute} from './wing-plan.mjs';

function advance(s,n,cmd={}){
  for(let i=0;i<n;i++)assert.ok(step(s,cmd));
  return s;
}
test('Solstice Wing has a real heading, vertical travel, bounded boost and inertial braking',()=>{
  const s=advance(createGame(),16,{yaw:.65,pitch:.7,boost:true}),p=s.ship;
  assert.ok(p.position[0]>0&&p.position[1]>0&&p.position[2]<0&&p.bank>0);
  assert.ok(Math.abs(Math.hypot(...p.orientation)-1)<1e-6);
  assert.ok(Math.hypot(...p.velocity)>100);
  assert.equal(p.charge,84);
  advance(s,84,{boost:true});
  assert.equal(p.charge,0);
  step(s,{boost:true});
  assert.equal(p.boost,false);
  assert.equal(p.charge,0);
  advance(s,30,{brake:true,boost:true});
  assert.ok(Math.hypot(...p.velocity)<.01);
  advance(s,10);
  assert.equal(p.charge,5);
});

test('Solstice Wing matches at 24, 60 and 144 presentation frames per second and caps catch-up',()=>{
  const {inputs}=playRoute(9,1);
  const run=rate=>{
    const clock=new FixedClock({step:1/30,maxFrame:.2,maxSteps:6}),s=createGame(9);
    for(let frame=0;frame<rate*16;frame++)clock.advance(1/rate,()=>step(s,inputs[s.tick]));
    assert.equal(s.tick,480);
    clock.setPaused(true);
    clock.advance(3,()=>assert.fail('paused step'));
    clock.setPaused(false);
    const result=clock.advance(7,()=>step(s,inputs[s.tick]));
    assert.equal(result.steps,6);
    assert.ok(result.dropped>=6.8);
    return s;
  };
  assert.deepEqual(run(24),run(60));
  assert.deepEqual(run(144),run(60));
});

test('Solstice Wing orders change formation and damage and never resurrect a downed escort',()=>{
  const a=createGame(),b=createGame(),c=createGame();
  step(a);step(b,{wing:true});step(c,{wing:true});
  step(a);step(b);step(c,{wing:true});
  for(const s of [a,b,c])advance(s,68);
  assert.deepEqual([a.wing,b.wing,c.wing],['Cover','Strike','Guard']);
  assert.deepEqual([a,b,c].map(s=>s.foes.map(f=>f.hp)),[[22,42,62],[17,42,62],[21,35,62]]);
  assert.notDeepEqual(b.friends[1].position,c.friends[1].position);
  assert.notDeepEqual(a.friends[0].position,c.friends[0].position);
  c.friends[0].hp=0;
  const old=structuredClone(c.friends[0]);
  advance(c,10,{track:true});
  assert.deepEqual(c.friends[0],old);
  step(c,{wing:true});
  assert.equal(c.wing,'Cover');
});

test('Solstice Wing shields absorb only their balance and a flare can save the ferry',()=>{
  const s=createGame();
  s.ship.shield=4;
  s.convoy.hp=8;
  // Same-tick impacts, starting 3 m outside the moving boxes.
  s.bolts=[s.ship,s.convoy].map(a=>({
    position:a.position.map((x,i)=>i===0?x+a.radius+3:x),dir:[-1,0,0],damage:10,speed:280,life:20,
  }));
  const protectedRun=structuredClone(s);
  step(s);
  assert.equal(s.ship.hull,94);
  assert.equal(s.ship.shield,0);
  assert.equal(s.phase,'lost');
  assert.equal(s.reason,'Lark was lost');
  step(protectedRun,{flare:true});
  assert.equal(protectedRun.bolts.length,0);
  assert.equal(protectedRun.convoy.hp,8);
  assert.equal(protectedRun.ship.shield,4);
  assert.equal(protectedRun.ship.flare,165);
  step(protectedRun,{flare:true});
  assert.equal(protectedRun.ship.flare,164);
  const eclipse=createGame(6);
  eclipse.ship.shield=0;
  advance(eclipse,18);
  assert.equal(eclipse.ship.shield,0);
});

test('Solstice Wing cooling, cutout, target selection and screened capital surge',()=>{
  const thermal=advance(createGame(4),36,{fire:true});
  assert.ok(thermal.ship.cutout);
  const hot=thermal.ship.heat;
  advance(thermal,6,{fire:true});
  assert.equal(thermal.ship.heat,hot-12);
  advance(thermal,44);
  assert.equal(thermal.ship.cutout,false);
  assert.equal(thermal.ship.heat,0);
  const c=createGame(6),carrier=c.foes[0];
  c.friends.forEach(w=>{w.hp=0;}); // Isolate player damage from Cover volleys.
  assert.ok(screened(c,carrier));
  assert.notEqual(selected(c),carrier);
  step(c,{next:true});
  assert.equal(selected(c),c.foes[2]);
  carrier.position=[0,0,-380];
  c.target=carrier.id;
  step(c,{fire:true});
  assert.equal(carrier.hp,carrier.max-3);
  c.foes.slice(1).forEach(f=>{f.hp=0;});
  assert.equal(screened(c,carrier),false);
  carrier.hp=carrier.max/2+1;
  advance(c,7,{fire:true});
  assert.equal(carrier.hp,carrier.max/2-12);
  assert.equal(carrier.surge,true);
  assert.equal(c.bolts.length,3);
});

test('Solstice Wing crosses the actual gate and carries damage and losses through the jump',()=>{
  for(const route of [0,1]){
    const s=createGame();
    for(const cmd of playRoute(0,route).inputs){
      step(s,cmd);
      if(s.leg==='fork'){
        s.ship.hull=35;s.ship.shield=5;
        s.friends[0].hp=0;
        s.convoy.hp=95;
        s.target=20+(1-route); // Fly into the gate even with the other gate selected.
        if(s.gates.some(g=>Math.hypot(...g.position.map((x,i)=>x-s.ship.position[i]))<94)){
          for(let i=0;i<8&&s.leg==='fork';i++)step(s,{boost:true});
          break;
        }
        s.target=20+route;
      }
      if(s.leg==='strike')break;
    }
    assert.equal(s.route,route);
    assert.equal(s.leg,'strike');
    assert.equal(s.gates.length,0);
    assert.equal(s.ship.hull,route?35:85);
    assert.ok(route?s.ship.shield===100:s.ship.shield<8);
    assert.equal(s.friends[0].hp,0);
    assert.equal(s.convoy.hp,95);
    assert.equal(s.foes.length,MISSIONS[0].routes[route].group.length);
  }
});

test('Solstice Wing honors the last tick and prioritizes crew loss over a clear',()=>{
  const {inputs}=playRoute(2),s=createGame(2);
  for(const cmd of inputs.slice(0,-1))step(s,cmd);
  s.limit=s.tick+1;
  const doomed=structuredClone(s);
  doomed.bolts.push({position:[...doomed.convoy.position],dir:[1,0,0],damage:500,speed:280,life:1});
  step(s,inputs.at(-1));
  assert.equal(s.phase,'won');
  step(doomed,{...inputs.at(-1),flare:false});
  assert.equal(doomed.phase,'lost');
  assert.equal(doomed.reason,'Lark was lost');
  assert.equal(doomed.kills,s.kills);
  assert.ok(doomed.score<s.score);
});

test('Solstice Wing merges independent route flags, ignores corrupt progress and recovers from quota',()=>{
  let raw='01',fail=false;
  const a=routes(()=>({getItem(){return raw;},setItem(k,v){if(fail)throw Error();raw=v;}}));
  for(const value of ['01','0','1e0','1\n','4','',null,1,true]){
    raw=value;
    assert.equal(a.read(0),0);
  }
  raw='1';
  a.save({phase:'lost',stage:0,route:1});
  assert.equal(raw,'1');
  fail=true;
  a.save(playRoute(0,1).s);
  assert.equal(a.read(0),3);
  assert.equal(raw,'1');
  assert.ok(a.temporary);
  fail=false;
  a.save(playRoute(0).s);
  assert.equal(raw,'3');
});
