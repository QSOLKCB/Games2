// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {accepted,createGame,createWorld,decode,encode,HZ,step} from '../voxel-sandbox/src/game.js';
import {MISSIONS} from '../voxel-sandbox/src/missions.js';
import {playRoute} from './forge-plan.mjs';

function reject(s,cmd){
  const before=structuredClone(s);
  assert.equal(step(s,cmd),false);
  assert.deepEqual(s,before);
}

test('Forge Frontier isolates fresh charts, seeded islands and control records',()=>{
  let reads=0;
  const fake={valueOf(){reads++;return 1;}};
  for(const v of [null,NaN,Infinity,1.2,-1,'1',false,[],{},1n,Symbol(),fake]){
    assert.throws(()=>createGame(v),RangeError);
    assert.throws(()=>createWorld(v),RangeError);
  }
  assert.equal(reads,0);
  assert.throws(()=>createGame(10),RangeError);
  for(const v of [0,1000000])assert.throws(()=>createWorld(v),RangeError);
  const charts=structuredClone(MISSIONS);
  for(const [stage,m] of MISSIONS.entries()){
    const s=createGame(stage),other=createGame(stage);
    assert.deepEqual(s,other);
    assert.equal(s.energy,m.energy);
    assert.equal(s.free,false);
    assert.equal(s.phase,'playing');
    assert.equal(s.plan.length,m.plan.length);
    for(const key of ['cells','bag','powered','plan'])assert.notEqual(s[key],other[key]);
    assert.notEqual(s.plan[0],other.plan[0]);
    const cmd=Object.freeze({op:'dig'});
    assert.ok(step(s,cmd));
    assert.equal(s.dug,1);
    assert.deepEqual(other,createGame(stage));
  }
  assert.deepEqual(MISSIONS,charts);
});

test('Forge Frontier rejects malformed commands atomically without invoking accessors or coercion',()=>{
  let reads=0;
  const getter={enumerable:true,get(){reads++;return 2;}};
  const fake={valueOf(){reads++;return 2;}};
  const invalid=[null,false,1,0n,Symbol(),'',[],Object.create(null),Object.create({op:'dig'}),
    Object.assign([],{op:'turn'}),{op:'move'},{op:'dig',id:7},{[Symbol()]:false},
    {op:'select'},{op:'select',id:7,extra:true},{op:'point'},{op:'point',z:5},
    {op:'point',x:0,y:4,z:0},{op:['scan']},{op:fake},{op:'start'},{toString:null},
    Object.defineProperty({},'op',getter),
    Object.defineProperty({op:'dig'},'x',{value:1}),
    Object.defineProperty({op:'point',x:0},'z',getter),
    Object.defineProperty({op:'select'},'id',getter),
    Object.defineProperty({},'op',{enumerable:true,set(){reads++;}})];
  for(const v of [-1,1.01,16,NaN,Infinity,-Infinity,2n,true,false,null,undefined,'2',[],fake])
    invalid.push({op:'select',id:v},{op:'point',x:v,z:4},{op:'point',x:5,z:v});
  for(const id of [0,1,11,12])invalid.push({op:'select',id});
  const s=createGame(9),w=createWorld(1);
  for(const cmd of invalid){
    assert.equal(accepted(cmd),false);
    reject(s,cmd);
    reject(w,cmd);
  }
  assert.equal(reads,0);
  assert.ok(accepted(Object.freeze({op:'point',z:15,x:0})));
  assert.ok(accepted({}));
});

test('Forge Frontier pauses both modes, keeps idle time free and distinguishes blocked actions from invalid input',()=>{
  for(const s of [createGame(8),createWorld(999999)]){
    const before=structuredClone(s);
    for(let i=0;i<120*HZ;i++)assert.ok(step(s));
    assert.deepEqual(s,{...before,tick:120*HZ});
    assert.ok(step(s,{op:'build'}));
    assert.equal(s.event,'error');
    assert.deepEqual(s.cells,before.cells);
    assert.equal(s.energy,before.energy);
    const control=structuredClone(s);
    s.phase='paused';
    for(const cmd of [{},{op:'dig'},{op:'point',x:0,z:0},{op:'turn'}])reject(s,cmd);
    s.phase='playing';
    for(const op of ['dig','next','turn','cycle','slice']){
      assert.ok(step(s,{op}));
      assert.ok(step(control,{op}));
    }
    assert.deepEqual(s,control);
  }
});

test('Forge Frontier all ten recorded campaigns survive serialization and settle exactly once',()=>{
  assert.equal(MISSIONS.length,10);
  for(const [stage,m] of MISSIONS.entries()){
    const {s:result,inputs}=playRoute(stage);
    const s=createGame(stage),wire=JSON.parse(JSON.stringify(inputs));
    assert.equal(inputs.length,result.tick);
    for(const [tick,cmd] of wire.entries()){
      assert.equal(s.phase,'playing');
      assert.equal(s.tick,tick);
      assert.ok(step(s,Object.freeze(cmd)));
      assert.equal(s.energy+s.dug+s.built+s.crafted,m.energy);
      assert.ok(s.energy>=0);
      assert.ok(s.bag.every(n=>Number.isSafeInteger(n)&&n>=0));
    }
    assert.deepEqual(wire,inputs);
    assert.deepEqual(s,result);
    assert.equal(s.phase,'won',m.name);
    assert.equal(s.lit,m.ends.length);
    assert.equal(s.done,m.plan.length);
    assert.equal(s.score,1000*(stage+1)+75*s.energy);
    reject(s,{});
    reject(s,{op:'dig'});
  }
});

test('Forge Frontier depletion loses on the last charge unless that edit closes the circuit',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const s=createGame(stage),initial=structuredClone(s);
    assert.ok(step(s,{op:'select',id:4}));
    for(let j=0;j<m.energy;j++){
      assert.equal(s.phase,'playing');
      assert.ok(step(s,{op:j%2?'build':'dig'}));
      assert.equal(s.energy,m.energy-j-1);
    }
    assert.equal(s.phase,'lost');
    assert.equal(s.score,0);
    reject(s,{op:'build'});
    reject(s,{op:'craft'});
    assert.deepEqual(createGame(stage),initial);
  }
  const s=createGame(),{s:fast,inputs}=playRoute(0);
  assert.ok(step(s,{op:'select',id:4}));
  for(let i=0;i<fast.energy;i++)assert.ok(step(s,{op:i%2?'build':'dig'}));
  for(const cmd of inputs)assert.ok(step(s,cmd));
  assert.equal(s.energy,0);
  assert.equal(s.phase,'won');
  assert.equal(s.score,1000);
});

test('Forge Frontier creative snapshots retain the entire scene and controls, resume edits and reset transient state',()=>{
  const worlds=new Set();
  for(const seed of [1,93,15902,999999]){
    const s=createWorld(seed),twin=createWorld(seed),start=encode(s);
    worlds.add(start);
    assert.equal(start,encode(twin));
    for(const cmd of [{op:'dig'},{op:'select',id:10},{op:'build'},{op:'turn'},
      {op:'point',x:15,z:0},{op:'raise'},{op:'raise'}])assert.ok(step(s,cmd));
    assert.equal(s.built,1);
    assert.equal(s.dug,1);
    assert.equal(encode(twin),start);
    const raw=encode(s),restored=decode(raw);
    assert.notEqual(raw,start);
    assert.equal(encode(restored),raw);
    assert.notEqual(restored.cells,s.cells);
    for(const k of ['seed','cells','x','y','z','rotation','full','id'])assert.deepEqual(restored[k],s[k]);
    for(const k of ['tick','energy','built','dug','crafted','score','done','lit'])assert.equal(restored[k],0);
    assert.equal(restored.phase,'playing');
    for(const op of ['next','dig','build','turn','slice']){
      assert.ok(step(restored,{op}));
      assert.ok(step(s,{op}));
      assert.equal(encode(restored),encode(s));
    }
    assert.equal(encode(createWorld(seed)),start);
  }
  assert.equal(worlds.size,4);
});
