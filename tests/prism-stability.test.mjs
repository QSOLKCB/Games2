// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../cyber-fps/src/game.js';
import {MISSIONS,HZ} from '../cyber-fps/src/missions.js';
import {playRoute} from './prism-plan.mjs';

const all=Object.freeze({drive:1,turn:-.5,strafe:.75,shift:true,lure:true,slow:true,map:true,fire:true});

test('Prism Debt admits only valid district numbers and never shares mutable state across restarts',()=>{
  let reads=0;
  const fake={valueOf(){reads++;return 1;}};
  for(const v of [null,NaN,Infinity,-Infinity,1.5,-1,10,'0',false,[],{},0n,Symbol(),fake])
    assert.throws(()=>createGame(v),RangeError);
  assert.equal(reads,0);
  const source=structuredClone(MISSIONS);
  assert.equal(MISSIONS.length,10);
  assert.equal(HZ,20);
  for(const [stage,m] of MISSIONS.entries()){
    const s=createGame(stage),other=createGame(stage);
    assert.equal(s.stage,stage);
    assert.equal(s.phase,'playing');
    assert.equal(s.tick,0);
    assert.equal(s.limit,m.limit);
    assert.ok(s.limit>0&&s.limit<=2900);
    assert.deepEqual(s,other);
    assert.notEqual(s.exit,other.exit);
    for(const k of ['walls','packs','nodes','bolts','enemies']){
      assert.notEqual(s[k],other[k]);
      for(const [i,p] of s[k].entries()){
        assert.notEqual(p,other[k][i]);
        assert.notEqual(p,m[k]?.[i]);
      }
    }
    for(let i=0;i<20;i++)step(s,all);
    assert.deepEqual(other,createGame(stage));
  }
  assert.deepEqual(MISSIONS,source);
});

test('Prism Debt rejects malformed samples atomically, before simulation or coercion',()=>{
  let reads=0;
  const getter={enumerable:true,get(){reads++;return 1;}};
  const fake={valueOf(){reads++;return 1;}};
  const invalid=[null,false,true,1,1n,Symbol(),'turn',[],Object.create(null),
    Object.create({drive:1}),Object.assign([],{drive:1}),{turn:1,x:2},
    {[Symbol()]:1},{fire:true,[Symbol()]:false},{Drive:1},{constructor:1},
    Object.defineProperty({},'turn',getter),
    Object.defineProperty({},'shift',{value:true}),
    Object.defineProperty({drive:1},'x',getter),
    Object.defineProperty({fire:true},'z',{value:1}),
    Object.defineProperty({},'fire',{enumerable:true,set(){reads++;}})];
  for(const key of ['turn','drive','strafe'])
    for(const v of [1+Number.EPSILON,-1-Number.EPSILON,NaN,Infinity,-Infinity,true,'1',null,undefined,[1],0n,Symbol(),fake])
      invalid.push({...all,[key]:v});
  for(const key of ['fire','shift','slow','lure','map'])
    for(const v of [1,0,null,undefined,[],fake,'false'])
      invalid.push({...all,[key]:v});
  const s=createGame(9);
  for(const next of [all,{},all]){
    const before=structuredClone(s);
    for(const cmd of invalid){
      assert.throws(()=>step(s,cmd),TypeError);
      assert.deepEqual(s,before);
    }
    assert.equal(step(s,next),s);
  }
  assert.equal(reads,0);
});

function frozen(s){
  const before=structuredClone(s);
  for(const cmd of [{},null,all,{turn:NaN},all,{}]){
    assert.equal(step(s,cmd),s);
    assert.deepEqual(s,before);
  }
}

test('Prism Debt freezes active clocks and held input on pause, then resumes the same trajectory',()=>{
  for(const stage of [0,5,9]){
    const s=createGame(stage);
    step(s,all);
    assert.ok(s.slow&&s.decoy&&s.shot);
    const twin=structuredClone(s);
    s.phase='paused';
    frozen(s);
    s.phase='playing';
    for(let i=0;i<6*HZ;i++){
      step(s);
      step(twin,{});
      assert.deepEqual(s,twin);
    }
    assert.equal(s.tick,6*HZ+1);
    assert.equal(s.map,false);
    assert.ok(!s.slow&&!s.decoy&&!s.shot);
  }
});

test('Prism Debt preserves every serialized courier route through one immutable victory',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const {s:goal,inputs}=playRoute(stage);
    const s=createGame(stage),wire=JSON.parse(JSON.stringify(inputs));
    assert.equal(inputs.length,goal.tick);
    for(const [tick,cmd] of wire.entries()){
      assert.equal(s.tick,tick);
      assert.equal(s.phase,'playing');
      assert.equal(step(s,Object.freeze(cmd)),s);
      assert.equal(s.nodes.length+s.collected,m.nodes.length);
      assert.equal(s.enemies.length+s.kills,m.patrols.length);
      assert.equal(s.ready,!s.nodes.length&&!s.enemies.some(e=>e.kind==='crown'));
    }
    assert.deepEqual(s,goal);
    assert.equal(s.phase,'won',m.name);
    assert.ok(s.ready&&s.hp>0);
    assert.ok(Math.hypot(s.x-m.exit.x,s.z-m.exit.z)<=1.6);
    assert.equal(s.score,1000*(1+stage)+5*s.hp+2*s.energy+m.limit-s.tick+300*m.nodes.length+75*s.enemies.length);
    frozen(s);
    assert.equal(createGame(stage).score,0);
  }
});

test('Prism Debt can lose by damage or expiry without input, then restart with a full lease',()=>{
  const losses=new Set();
  for(const [stage,m] of MISSIONS.entries()){
    const s=createGame(stage),before=structuredClone(s);
    while(s.phase==='playing'){
      assert.ok(s.tick<m.limit);
      step(s);
    }
    assert.equal(s.phase,'lost');
    assert.equal(s.score,0);
    assert.ok(!s.hp||s.tick===m.limit);
    losses.add(s.hp?'deadline':'damage');
    frozen(s);
    assert.deepEqual(createGame(stage),before);
  }
  assert.deepEqual([...losses].sort(),['damage','deadline']);
});
