// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,step} from '../wing-squadron/src/game.js';
import {MISSIONS,HZ} from '../wing-squadron/src/missions.js';
import {playRoute} from './wing-plan.mjs';

function reject(s,cmd){
  const before=structuredClone(s);
  assert.equal(step(s,cmd),false);
  assert.deepEqual(s,before);
}

test('Solstice Wing validates the sector and owns every new flight',()=>{
  for(const value of [-1,10,NaN,Infinity,1.5,'0',false,null,[],{},0n])
    assert.throws(()=>createGame(value),RangeError);
  const initial=structuredClone(MISSIONS);
  for(const [stage,m] of MISSIONS.entries()){
    const a=createGame(stage),b=createGame(stage);
    assert.deepEqual(a,b);
    assert.equal(a.stage,stage);
    assert.equal(a.limit,m.limit);
    assert.equal(a.phase,'playing');
    assert.equal(a.tick,0);
    assert.equal(a.leg,'scramble');
    assert.equal(a.route,-1);
    for(const key of ['ship','convoy','foes','friends','gates','bolts','effects'])
      assert.notEqual(a[key],b[key]);
    const cmd=Object.freeze({boost:true,fire:true,yaw:1,pitch:-1});
    for(let n=0;n<HZ;n++)assert.ok(step(a,cmd));
    assert.equal(a.tick,HZ);
    assert.deepEqual(b,createGame(stage));
  }
  assert.deepEqual(MISSIONS,initial);
});

test('Solstice Wing admits plain flight controls atomically and never reads command getters',()=>{
  let reads=0;
  const getter={enumerable:true,get(){reads++;return 0;}};
  const invalid=[null,false,Infinity,1,0n,Symbol(),'',[],Object.create(null),Object.create({fire:true}),
    Object.assign(['go'],{yaw:.1}),{boost:true,arm:true},{[Symbol()]:0},
    Object.defineProperty({},'pitch',{value:0}),Object.defineProperty({fire:true},'yaw',getter),
    Object.defineProperty({flare:true},'extra',getter),
    Object.defineProperty({},'track',{enumerable:true,set(){reads++;}})];
  const object={valueOf(){reads++;return 1;}};
  for(const k of ['yaw','pitch']){
    for(const value of [1.00001,-1.00001,NaN,Infinity,-Infinity,1n,true,false,null,undefined,'0',[],object])
      invalid.push({boost:true,wing:true,[k]:value});
  }
  for(const k of ['brake','boost','fire','track','next','wing','flare']){
    invalid.push(Object.defineProperty({pitch:1},k,getter));
    for(const value of [1,0,NaN,Infinity,'true',undefined,null,[],object])
      invalid.push({yaw:-1,[k]:value});
  }
  const s=createGame(9);
  for(let i=0;i<35;i++)assert.ok(step(s,{yaw:.25,fire:true,track:true}));
  for(const cmd of invalid)reject(s,cmd);
  assert.equal(s.tick,35);
  assert.equal(reads,0);
  assert.ok(step(s,Object.freeze({yaw:-1,pitch:1,brake:true,flare:true,wing:true,next:true})));
  assert.equal(s.tick,36);
});

test('Solstice Wing stops all action while paused and resumes on the same trajectory',()=>{
  const s=createGame(8);
  for(let n=0;n<48;n++)
    assert.ok(step(s,{pitch:.25,fire:true,track:true,boost:true,wing:n===0}));
  const uninterrupted=structuredClone(s);
  s.phase='paused'; // Mirror the presentation layer.
  for(const cmd of [{},{yaw:-1,fire:true},{boost:true,track:true},{flare:true,wing:true,next:true}])
    reject(s,cmd);
  s.phase='playing';
  for(let n=0;n<HZ;n++){
    const cmd={track:true,fire:true,brake:n<10};
    assert.ok(step(s,cmd));
    assert.ok(step(uninterrupted,cmd));
  }
  assert.deepEqual(s,uninterrupted);
});

test('Solstice Wing replays all Dawn and Dusk routes from serialized tick inputs',()=>{
  assert.equal(MISSIONS.length,10);
  for(const [stage,m] of MISSIONS.entries()){
    for(const route of [0,1]){
      const {s:expected,inputs}=playRoute(stage,route);
      const replay=createGame(stage),wire=JSON.parse(JSON.stringify(inputs));
      assert.equal(inputs.length,expected.tick);
      for(const [tick,cmd] of wire.entries()){
        assert.equal(replay.phase,'playing');
        assert.equal(replay.tick,tick);
        assert.ok(step(replay,Object.freeze(cmd)));
        assert.ok(replay.bolts.length<=64&&replay.effects.length<=48);
        assert.ok(replay.foes.length<=9&&replay.gates.length<=2);
      }
      assert.deepEqual(wire,inputs);
      assert.deepEqual(replay,expected);
      assert.equal(replay.phase,'won',m.name);
      assert.equal(replay.route,route);
      assert.ok(replay.ship.hull>0&&replay.convoy.hp>0);
      reject(replay,{fire:true,next:true,wing:true});
      assert.deepEqual(replay,expected);
    }
  }
});

test('Solstice Wing settles unattended flights once and permits a clean restart',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const s=createGame(stage),initial=structuredClone(s);
    for(let n=0;n<m.limit&&s.phase==='playing';n++)assert.ok(step(s));
    assert.equal(s.phase,'lost',m.name);
    assert.ok(s.tick>0&&s.tick<=m.limit&&m.limit<=4500);
    for(let n=0;n<20;n++)reject(s,n%2?{boost:true}:{});
    assert.deepEqual(createGame(stage),initial);
  }
});
