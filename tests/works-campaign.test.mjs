// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {MAPS} from '../combined-arms-rts/src/maps.js';
import {createGame,home,order,score,step} from '../combined-arms-rts/src/game.js';
import {CAPS} from '../combined-arms-rts/src/rules.js';
import {PERIOD,plan} from './works-plan.mjs';

const digest=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
const reasons={rail:'Timetable complete',outpost:'Forward base online',forge:'Contract filled',siege:'Works shut down'};
function terminal(s,outcome) {
  assert.equal(s.phase,outcome);
  assert.equal(s.winner,outcome==='won'?0:1);
  const end=digest(s);
  for(let i=0;i<150;i++)step(s,()=>assert.fail('audio after result'));
  assert.equal(order(s,0,{kind:'select',ids:[]}),false);
  assert.equal(order(s,0,{kind:'pause'}),false);
  assert.equal(order(s,1,{kind:'train',producer:home(s,1)?.id,type:'crew'}),false);
  assert.equal(digest(s),end);
}
function check(s) {
  for(const f of s.sides) {
    assert.equal(f.steel,f.initial+f.forged+f.refunds+f.salvaged-f.paid);
    assert.equal(f.ore,20+f.delivered-f.forged);
    assert.ok(f.steel>=0&&f.steel<=CAPS.steel);
    assert.ok(f.ore>=0&&f.ore<=CAPS.ore);
  }
  assert.ok(s.units.every(u=>u.job===null||s.buildings.some(b=>b.side===u.side&&b.id===u.job)));
  assert.ok(s.units.every(u=>u.hp>0&&u.hp<=u.max));
  assert.ok(s.buildings.every(b=>b.hp>0&&b.hp<=b.max));
}
for(const [stage,map] of MAPS.entries()) {
  test(map.name+' wins on contract through ordinary commands with complete replay',()=>{
    const s=createGame(stage),copy=createGame(stage),initial=digest(s);
    const orders=[];
    while(s.phase==='playing'&&s.tick<s.limit) {
      for(const cmd of plan(s)) {
        orders.push({tick:s.tick,cmd});
        assert.ok(order(copy,0,structuredClone(cmd)));
      }
      for(let j=0;j<PERIOD&&s.phase==='playing';j++){step(s);step(copy);check(s);}
      assert.equal(digest(s),digest(copy));
    }
    assert.ok(orders.length>0);
    terminal(s,'won');
    assert.equal(s.reason,reasons[map.mission]);
    assert.ok(map.mission==='siege'?!home(s,1):score(s,0)>=map.goal);
    if(map.mission==='outpost')assert.ok(orders.some(o=>o.cmd.type==='depot'));
    if(map.mission==='forge')assert.ok(orders.some(o=>o.cmd.type==='drill'));
    assert.ok(s.sides[1].paid>0&&s.sides[1].delivered>0&&s.sides[1].forged>0);
    assert.equal(initial,digest(createGame(stage)));
  });
  test(map.name+' idle defeat settles once under an independent rival',()=>{
    const s=createGame(stage);
    while(s.phase==='playing'&&s.tick<s.limit)step(s);
    terminal(s,'lost');
    assert.ok(s.tick<s.limit);
    assert.ok(s.sides[1].paid>0&&s.sides[1].delivered>0);
  });
}
for(const [style,stock,opening,count] of [['builder',170,'standard',5],['column',420,'convoy',8],['raider',260,'motor',6]]) {
  test('symmetric '+style+' skirmish with '+opening+' opening',()=>{
    const opts={mode:'skirmish',style,stock,opening},s=createGame(0,opts);
    assert.equal(s.mission,'siege');
    for(const side of [0,1]){
      assert.equal(s.sides[side].steel,stock);
      assert.equal(s.units.filter(u=>u.side===side).length,count);
      assert.equal(s.buildings.filter(b=>b.side===side&&b.kind==='garage').length,Number(opening==='motor'));
    }
    while(s.phase==='playing'&&s.tick<s.limit){
      if(s.tick%PERIOD===0)plan(s);
      step(s);
      check(s);
    }
    if(style==='column')assert.equal(s.phase,'won');
    terminal(s,s.winner===0?'won':'lost');
    assert.equal(createGame(0).mode,'campaign');
  });
}
test('campaign and skirmish reject malformed or out-of-contract starts',()=>{
  for(const v of [null,1,[],{mode:'co-op'},{style:'raider'},{stock:420},{opening:'motor'},
    {mode:'skirmish',style:'constructor'},{mode:'skirmish',stock:NaN},{mode:'skirmish',opening:'proto'}])
    assert.throws(()=>createGame(0,v),RangeError);
  for(const n of [-1,10,1.2,'1',null,NaN])assert.throws(()=>createGame(n),RangeError);
});
