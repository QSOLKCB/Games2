// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {accepted,createGame,createWild,decode,encode,HZ,step,stop,tasks} from '../survival-frontier/src/game.js';
import {MISSIONS} from '../survival-frontier/src/missions.js';
import {playRoute} from './farland-plan.mjs';

function reject(s,cmd){
  const before=structuredClone(s);
  assert.equal(step(s,cmd),false);
  assert.deepEqual(s,before);
}

test('Farland validates route and seed before creating independent expedition states',()=>{
  let reads=0;
  const fake={valueOf(){reads++;return 1;}};
  for(const v of [null,NaN,Infinity,1.2,-1,'1',false,[],{},1n,Symbol(),fake]){
    assert.throws(()=>createGame(v),RangeError);
    assert.throws(()=>createWild(v),RangeError);
  }
  assert.equal(reads,0);
  assert.throws(()=>createGame(10),RangeError);
  for(const v of [0,1000000])assert.throws(()=>createWild(v),RangeError);
  assert.deepEqual(createWild(),createWild(1));
  const charts=structuredClone(MISSIONS);
  for(const [stage,m] of MISSIONS.entries()){
    const s=createGame(stage),other=createGame(stage);
    assert.deepEqual(s,other);
    assert.equal(s.limit,m.limit);
    assert.equal(s.free,false);
    assert.equal(s.phase,'playing');
    for(const key of ['cells','floor','bag','growth','seen','beasts','path','sites','fires'])
      assert.notEqual(s[key],other[key]);
    const cmd=Object.freeze({op:'use'});
    assert.ok(step(s,cmd));
    assert.equal(s.bag.wood,3);
    assert.deepEqual(other,createGame(stage));
  }
  assert.deepEqual(MISSIONS,charts);
});

test('Farland rejects malformed commands without accessing getters, spending time or losing a pending route',()=>{
  let reads=0;
  const getter={enumerable:true,get(){reads++;return 2;}};
  const fake={valueOf(){reads++;return 2;}};
  const invalid=[null,false,1,0n,Symbol(),'',[],Object.create(null),Object.create({op:'use'}),
    Object.assign([],{op:'walk'}),{op:'move'},{op:'use',id:7},{[Symbol()]:false},
    {op:'eat',extra:true},{op:'point'},{op:'point',z:5},{op:'point',x:0,z:11},
    {op:'point',x:0,y:4,z:0},{op:['kit']},{op:fake},{op:'start'},{toString:null},
    Object.defineProperty({},'op',getter),
    Object.defineProperty({op:'wait'},'x',{value:1}),
    Object.defineProperty({op:'point',x:0},'z',getter),
    Object.defineProperty({op:'point',z:0},'x',{value:1}),
    Object.defineProperty({},'op',{enumerable:true,set(){reads++;}})];
  for(const v of [-1,1.01,20,NaN,Infinity,-Infinity,2n,true,false,null,undefined,'2',[],fake])
    invalid.push({op:'point',x:v,z:4},{op:'point',x:5,z:v});
  for(const s of [createGame(9),createWild(1)]){
    assert.ok(step(s,Object.freeze({op:'point',x:5,z:5})));
    assert.ok(s.path.length>0);
    for(const cmd of invalid){
      assert.equal(accepted(cmd),false);
      reject(s,cmd);
    }
  }
  assert.equal(reads,0);
  assert.ok(accepted(Object.freeze({op:'point',z:10,x:19})));
  assert.ok(accepted({}));
});

test('Farland idle frames and blocked actions preserve survival time, pauses freeze all activity',()=>{
  for(const s of [createGame(8),createWild(999999)]){
    const before=structuredClone(s);
    for(let i=0;i<120*HZ;i++)assert.ok(step(s));
    assert.deepEqual(s,{...before,tick:120*HZ});
    assert.ok(step(s,{op:'camp'}));
    assert.equal(s.event,'error');
    for(const key of ['hour','hp','food','water','cells','history','bag'])assert.deepEqual(s[key],before[key]);
    const control=structuredClone(s);
    stop(s);
    s.phase='paused';
    for(const cmd of [{},{op:'use'},{op:'point',x:3,z:5},{op:'wait'}])reject(s,cmd);
    s.phase='playing';
    for(const op of ['use','right','use','camp','rest']){
      assert.ok(step(s,{op}));
      assert.ok(step(control,{op}));
    }
    assert.deepEqual(s,control);
    assert.equal(s.camps,1);
    assert.equal(s.bag.wood,1);
    assert.equal(s.bag.reed,2);
  }
});

test('Farland all ten serialised rescue routes replay from fresh state and settle exactly once',()=>{
  assert.equal(MISSIONS.length,10);
  for(const [stage,m] of MISSIONS.entries()){
    const {s:result,inputs}=playRoute(stage);
    const s=createGame(stage),wire=JSON.parse(JSON.stringify(inputs));
    assert.equal(inputs.length,result.tick);
    for(const [tick,cmd] of wire.entries()){
      assert.equal(s.phase,'playing');
      assert.equal(s.tick,tick);
      assert.ok(step(s,Object.freeze(cmd)));
      assert.ok(s.hour>=0&&s.hour<=m.limit);
      assert.ok(Object.values(s.bag).every(n=>Number.isSafeInteger(n)&&n>=0&&n<=12));
    }
    assert.deepEqual(wire,inputs);
    assert.deepEqual(s,result);
    assert.equal(s.phase,'won',m.name);
    assert.deepEqual(tasks(s),[]);
    assert.equal(s.rescued,m.people);
    assert.equal(s.bag.part,m.parts);
    assert.ok(s.hp>0&&s.score>0);
    reject(s,{});
    reject(s,{op:'wait'});
  }
});

test('Farland wait orders cause a terminal loss, then a fresh start restores the original world',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const s=createGame(stage),initial=structuredClone(s);
    while(s.phase==='playing'){
      assert.ok(s.tick<m.limit);
      assert.ok(step(s,{op:'wait'}));
    }
    assert.equal(s.phase,'lost',m.name);
    assert.ok(!s.hp||s.hour>=m.limit);
    reject(s,{op:'eat'});
    reject(s,{op:'drink'});
    assert.deepEqual(createGame(stage),initial);
  }
});

function durable(s){
  const {tick,event,note,path,delay,phase,...fields}=s;
  return fields;
}
test('Farland journals resume actual movement, discard queued steps and preserve the whole ecology',()=>{
  for(const seed of [1,731,8105,999999]){
    const s=createWild(seed),initial=encode(s);
    assert.ok(step(s,{op:'point',x:5,z:5}));
    assert.equal(encode(s),initial);
    assert.ok(step(s));
    assert.equal(s.x,3);
    assert.ok(s.path.length);
    const raw=encode(s);
    stop(s);
    s.phase='paused';
    assert.equal(encode(s),raw);
    const restored=decode(raw);
    assert.equal(restored.phase,'playing');
    assert.deepEqual(restored.path,[]);
    assert.equal(restored.delay,0);
    assert.deepEqual(durable(s),durable(restored));
    assert.notEqual(restored.cells,s.cells);
    assert.notEqual(restored.bag,s.bag);
    assert.equal(encode(restored),raw);
    s.phase='playing';
    for(const op of ['use','left','use','camp','rest','rest','drink','rest','rest','eat']){
      assert.ok(step(restored,{op}));
      assert.ok(step(s,{op}));
      assert.deepEqual(durable(s),durable(restored));
      assert.equal(encode(s),encode(restored));
    }
    assert.equal(encode(createWild(seed)),initial);
  }
});

test('Farland full thirty-day Wild expeditions resume mid-journey, win once and cannot save a settled state',()=>{
  for(let biome=0;biome<10;biome++){
    let s=createWild(10+biome),loaded=false;
    assert.equal(s.stage,biome);
    for(const op of ['use','right','use','camp'])assert.ok(step(s,{op}));
    while(s.phase==='playing'){
      assert.ok(s.tick<720);
      for(const op of ['right','use','right','use','left','left','eat','rest','rest','rest','rest']){
        if(s.phase!=='playing')break;
        assert.ok(step(s,{op}));
        assert.notEqual(s.event,'error',s.note);
        if(!loaded&&s.hour>=360){
          const raw=encode(s),fresh=decode(raw);
          assert.deepEqual(durable(fresh),durable(s));
          s=fresh;
          loaded=true;
        }
      }
    }
    assert.ok(loaded);
    assert.equal(s.hour,720);
    assert.equal(s.phase,'won');
    assert.equal(s.score,30000+s.hp*10+20*s.seen.filter(Boolean).length);
    reject(s,{op:'wait'});
    assert.throws(()=>encode(s),RangeError);
  }
});
