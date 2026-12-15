// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,step,HZ} from '../mech-sim/src/game.js';
import {KITS,MISSIONS} from '../mech-sim/src/missions.js';
import {playRoute} from './titan-plan.mjs';

function reject(s,cmd){
  const before=structuredClone(s);
  assert.equal(step(s,cmd),false);
  assert.deepEqual(s,before);
}

test('Titan Relay validates both selections and isolates the worker, route and opposing machines',()=>{
  for(const v of [null,NaN,Infinity,1.1,-1,'0',false,[],{},1n]){
    assert.throws(()=>createGame(v),RangeError);
    assert.throws(()=>createGame(0,v),RangeError);
  }
  assert.throws(()=>createGame(10),RangeError);
  assert.throws(()=>createGame(0,3),RangeError);
  const content=structuredClone([MISSIONS,KITS]);
  for(const [stage,m] of MISSIONS.entries())for(const kit of KITS.keys()){
    const s=createGame(stage,kit),twin=createGame(stage,kit);
    assert.deepEqual(s,twin);
    assert.equal(s.limit,m.limit);
    assert.equal(s.kit,kit);
    assert.equal(s.tick,0);
    assert.equal(s.done,0);
    assert.equal(s.phase,'playing');
    for(const key of ['p','goals','foes','bolts','effects','path'])assert.notEqual(s[key],twin[key]);
    const order=Object.freeze({drive:1,turn:-.25,twist:1,sprint:true,pulse:true});
    for(let i=0;i<HZ;i++)assert.ok(step(s,order));
    assert.equal(s.tick,HZ);
    assert.deepEqual(twin,createGame(stage,kit));
  }
  assert.deepEqual([MISSIONS,KITS],content);
});

test('Titan Relay rejects malformed controls without accessing getters or spending a tick',()=>{
  let reads=0;
  const getter={enumerable:true,get(){reads++;return 0;}};
  const fake={valueOf(){reads++;return 1;}};
  const invalid=[null,false,Infinity,1,0n,Symbol(),'',[],Object.create(null),Object.create({ward:true}),
    Object.assign([],{drive:.1}),{pulse:true,link:true,steer:1},{[Symbol()]:false},
    Object.defineProperty({twist:1},'link',{value:true}),
    Object.defineProperty({pulse:true},'extra',getter),
    Object.defineProperty({},'track',{enumerable:true,set(){reads++;}})];
  for(const key of ['drive','turn','twist']){
    invalid.push(Object.defineProperty({ward:true},key,getter));
    for(const v of [1.0001,-1.0001,NaN,Infinity,-Infinity,1n,true,false,null,undefined,'0',[],fake])
      invalid.push({sprint:true,link:true,[key]:v});
  }
  for(const key of ['nav','track','pulse','ward','sprint','vent','link','center']){
    invalid.push(Object.defineProperty({drive:1},key,getter));
    for(const v of [1,0,NaN,Infinity,'true',undefined,null,[],fake])
      invalid.push({twist:-1,[key]:v});
  }
  const s=createGame(9,1);
  for(let i=0;i<3*HZ;i++)assert.ok(step(s,{drive:1,nav:true,track:true,pulse:true}));
  for(const cmd of invalid)reject(s,cmd);
  assert.equal(s.tick,3*HZ);
  assert.equal(reads,0);
  assert.ok(step(s,Object.freeze({drive:-1,turn:1,twist:-1,ward:true,vent:true,center:true})));
  assert.equal(s.tick,3*HZ+1);
});

test('Titan Relay freezes the full mission and resumes on the same trajectory',()=>{
  const s=createGame(8,2);
  for(let i=0;i<4*HZ;i++)assert.ok(step(s,{drive:1,nav:true,pulse:true,track:true}));
  const control=structuredClone(s);
  for(const phase of ['briefing','paused']){
    s.phase=phase;
    for(const cmd of [{},{drive:1,turn:-1},{sprint:true,ward:true},{vent:true,link:true,pulse:true}])
      reject(s,cmd);
  }
  s.phase='playing';
  for(let i=0;i<2*HZ;i++){
    const cmd={drive:i<HZ?1:-1,turn:.25,twist:-.5,track:true,ward:i<HZ,vent:i===0};
    assert.ok(step(s,cmd));
    assert.ok(step(control,cmd));
  }
  assert.deepEqual(s,control);
});

test('Titan Relay all thirty kit and mission combinations replay serialized controls through extraction',()=>{
  assert.equal(MISSIONS.length,10);
  assert.equal(KITS.length,3);
  for(const [stage,m] of MISSIONS.entries())for(const kit of KITS.keys()){
    const {s:result,inputs}=playRoute(stage,kit);
    const s=createGame(stage,kit),wire=JSON.parse(JSON.stringify(inputs));
    assert.equal(inputs.length,result.tick);
    for(const [tick,input] of wire.entries()){
      assert.equal(s.phase,'playing');
      assert.equal(s.tick,tick);
      assert.ok(step(s,Object.freeze(input)));
      assert.ok(s.path.length<=225&&s.bolts.length<=48&&s.effects.length<=32);
      assert.ok(s.done>=0&&s.done<=m.tasks.length);
    }
    assert.deepEqual(wire,inputs);
    assert.deepEqual(s,result);
    assert.equal(s.phase,'won',m.name+' / '+KITS[kit].name);
    assert.equal(s.done,m.tasks.length);
    assert.ok(s.p.hull>0&&s.tick<=m.limit);
    assert.ok(Number.isInteger(s.score)&&s.score>0&&s.score<=99999);
    reject(s,{link:true,pulse:true,sprint:true});
    assert.deepEqual(s,result);
  }
});

test('Titan Relay settles unattended missions once and restarts from the original loadout',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const kit=stage%3,s=createGame(stage,kit),initial=structuredClone(s);
    for(let n=0;n<m.limit&&s.phase==='playing';n++)assert.ok(step(s));
    assert.equal(s.phase,'lost',m.name);
    assert.ok(s.tick>0&&s.tick<=m.limit&&m.limit<=4200);
    for(let n=0;n<8;n++)reject(s,n%2?{drive:1,pulse:true,ward:true}:{});
    assert.deepEqual(createGame(stage,kit),initial);
  }
});
