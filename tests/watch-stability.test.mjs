// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,denied,order,step,COST,EFFECT_LIMIT} from '../bridge-command/src/game.js';
import {MISSIONS,HZ} from '../bridge-command/src/missions.js';
import {playRoute} from './watch-plan.mjs';

function reject(s,cmd){
  const before=structuredClone(s);
  assert.ok(denied(s,cmd));
  assert.deepEqual(s,before);
  assert.equal(order(s,cmd),false);
  assert.deepEqual(s,before);
}

test('Deepwatch Bridge validates sectors and owns the mutable contents of every new watch',()=>{
  for(const stage of [-1,10,Infinity,NaN,.5,false,null,[],{},'1',1n])
    assert.throws(()=>createGame(stage),RangeError);
  const initial=structuredClone(MISSIONS);
  for(const [stage,sector] of MISSIONS.entries()){
    const a=createGame(stage),b=createGame(stage);
    assert.deepEqual(a,b);
    assert.equal(a.limit,sector.limit);
    assert.ok(a.limit<=3600);
    assert.ok(order(a,{op:'course'}));
    assert.ok(order(a,{op:'ward'}));
    for(let i=0;i<30;i++)assert.ok(step(a));
    assert.deepEqual(b,createGame(stage));
    assert.notDeepEqual(a,b);
    for(const key of ['ship','sites','foes','zones','power','cool','log','effects'])
      assert.notEqual(a[key],b[key]);
    for(let i=0;i<a.sites.length;i++){
      assert.notEqual(a.sites[i],b.sites[i]);
      if(a.sites[i].orbit)assert.notEqual(a.sites[i].orbit,b.sites[i].orbit);
    }
  }
  assert.deepEqual(MISSIONS,initial);
});

test('Deepwatch Bridge rejects malformed orders atomically without reading getters',()=>{
  const s=createGame(9);
  assert.ok(order(s,{op:'course'}));
  for(let i=0;i<HZ;i++)step(s);
  let reads=0;
  const getter={enumerable:true,get(){reads++;return 2;}};
  const bad=[null,undefined,0,true,[],{},'hold',Symbol(),3n,{op:'__proto__'},
    Object.create(null),Object.create({op:'hold'}),Object.assign(['hold'],{op:'hold'}),
    {op:'course',id:0},{op:'ward',cost:0},{op:'lock',[Symbol()]:0},
    Object.defineProperty({},'op',{value:'hold'}),
    Object.defineProperty({},'op',{enumerable:true,get(){reads++;return 'hold';}}),
    Object.defineProperty({op:'plot',y:1},'x',getter),
    Object.defineProperty({op:'focus'},'id',getter),
    Object.defineProperty({op:'ward'},'x',{enumerable:true,set(){reads++;}}),
    {op:'focus',id:4},{op:'track',id:s.foes.length},{op:'select',id:s.sites.length},
    {op:'plot',x:961,y:1},{op:'plot',x:1,y:541},{op:'plot',x:2},
    {op:'plot',x:1,y:2,z:3},{op:'plot',x:1,r:2},{op:'focus',index:0}];
  for(const value of [-1,NaN,-Infinity,Infinity,3.7,2n,true,false,null,undefined,'0',[],{},
    {valueOf(){reads++;return 0;}}]){
    for(const op of ['focus','track','select'])bad.push({op,id:value});
    bad.push({op:'plot',x:value,y:1},{op:'plot',x:1,y:value});
  }
  for(const cmd of bad)reject(s,cmd);
  assert.equal(reads,0);
  assert.equal(order(s,Object.freeze({op:'hold'})),true);
  assert.equal(s.tick,HZ);
});

test('Deepwatch Bridge validates a query without charging for it and prevents replaying a cost',()=>{
  const s=createGame();
  const cmd=Object.freeze({op:'ward'});
  const initial=structuredClone(s);
  for(let i=0;i<500;i++)assert.equal(denied(s,cmd),'');
  assert.deepEqual(s,initial);
  assert.ok(order(s,cmd));
  assert.equal(s.charge,initial.charge-COST.ward);
  assert.equal(s.field,4*HZ);
  assert.equal(s.cool.ward,11*HZ);
  reject(s,cmd);
  for(let n=1;n<11*HZ;n++){
    assert.ok(step(s));
    assert.equal(s.field,Math.max(0,4*HZ-n));
    assert.equal(s.cool.ward,11*HZ-n);
    assert.ok(denied(s,cmd));
  }
  assert.ok(step(s));
  assert.equal(s.charge,100);
  assert.ok(order(s,cmd));
  assert.equal(s.charge,100-COST.ward);
});

test('Deepwatch Bridge bounds the journal and ship destinations through command bursts',()=>{
  const s=createGame(9);
  for(let i=0;i<1000;i++){
    const x=(i%2)*960,y=(i%3===0?540:0);
    assert.ok(order(s,{op:'plot',x,y}));
    assert.deepEqual(s.waypoint,{x:x?942:18,y:y?522:18});
    assert.ok(order(s,{op:'select',id:i%s.sites.length}));
    assert.ok(order(s,{op:'track',id:i%s.foes.length}));
    assert.equal(s.target,i%s.sites.length);
    assert.equal(s.lock,i%s.foes.length);
    assert.ok(s.log.length<=6&&s.effects.length<=EFFECT_LIMIT);
  }
  assert.equal(s.tick,0);
  assert.equal(s.charge,100);
  assert.equal(s.log.length,6);
  assert.ok(s.log.every(([tick])=>tick===0));
  assert.ok(step(s));
  assert.equal(s.tick,1);
});

test('Deepwatch Bridge freezes the clock, motion, costs and journal through a pause',()=>{
  const s=createGame(8);
  assert.ok(order(s,{op:'course'}));
  for(let i=0;i<40;i++)assert.ok(step(s));
  assert.ok(order(s,{op:'ward'}));
  const uninterrupted=structuredClone(s);
  s.phase='paused'; // Same phase transition as the presentation layer.
  const parked=structuredClone(s);
  for(const cmd of [{op:'course'},{op:'hold'},{op:'focus',id:3},{op:'ward'},{op:'plot',x:0,y:0}]){
    assert.equal(step(s),false);
    reject(s,cmd);
  }
  assert.deepEqual(s,parked);
  s.phase='playing';
  for(let i=0;i<HZ;i++){
    assert.ok(step(s));
    assert.ok(step(uninterrupted));
  }
  assert.deepEqual(s,uninterrupted);
});

test('Deepwatch Bridge replays serialized orders at their exact ticks and seals all ten outcomes',()=>{
  for(const [stage] of MISSIONS.entries()){
    const {s:expected,inputs}=playRoute(stage);
    const wire=JSON.parse(JSON.stringify(inputs));
    const s=createGame(stage);
    let index=0;
    while(s.phase==='playing'){
      assert.ok(s.tick<s.limit);
      while(wire[index]?.tick===s.tick){
        const {cmd}=wire[index++];
        const before=structuredClone(s);
        assert.equal(denied(s,cmd),'');
        assert.deepEqual(s,before);
        assert.ok(order(s,Object.freeze(cmd)));
        assert.equal(s.tick,before.tick);
      }
      assert.ok(step(s));
      assert.ok(s.effects.length<=EFFECT_LIMIT&&s.log.length<=6);
      assert.ok(s.ship.hull>=0&&s.ship.shield>=0&&s.charge>=0&&s.charge<=100);
      assert.equal(s.kills,s.foes.filter(f=>!f.hp).length);
    }
    assert.equal(index,inputs.length);
    assert.deepEqual(wire,inputs);
    assert.deepEqual(s,expected);
    assert.equal(s.phase,'won');
    assert.ok(s.sites.slice(0,-1).every(site=>site.done));
    assert.equal(s.ship.speed,0);
    reject(s,{op:'equal'});
    assert.equal(step(s),false);
    assert.deepEqual(s,expected);
  }
});

test('Deepwatch Bridge idle watches terminate once and restart with an independent crew',()=>{
  for(const [stage] of MISSIONS.entries()){
    const s=createGame(stage),before=structuredClone(s);
    for(let i=0;i<s.limit&&s.phase==='playing';i++)assert.ok(step(s));
    assert.equal(s.phase,'lost');
    assert.equal(s.ship.speed,0);
    assert.equal(s.score,0);
    assert.equal(s.link,false);
    const end=structuredClone(s);
    for(let i=0;i<32;i++){
      assert.equal(step(s),false);
      assert.equal(order(s,{op:'course'}),false);
    }
    assert.deepEqual(s,end);
    assert.deepEqual(createGame(stage),before);
  }
});
