// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../boomer/src/game.js';
import {MISSIONS,HZ} from '../boomer/src/missions.js';
import {playRoute} from './rift-plan.mjs';

const all=Object.freeze({drive:1,turn:-.5,strafe:.75,dash:true,swap:true,map:true,fire:true});

test('Rift Blast admits only valid keep numbers and never shares mutable state across restarts',()=>{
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
    assert.ok(s.limit>0&&s.limit<=4800);
    assert.deepEqual(s,other);
    assert.notEqual(s.exit,other.exit);
    for(const k of ['enemies','items','bolts','bursts']){
      assert.notEqual(s[k],other[k]);
      for(const [i,p] of s[k].entries()){
        assert.notEqual(p,other[k][i]);
        assert.notEqual(p,m[k]?.[i]);
      }
    }
    assert.notEqual(s.grid,other.grid);
    for(let i=0;i<20;i++)step(s,all);
    assert.deepEqual(other,createGame(stage));
  }
  assert.deepEqual(MISSIONS,source);
});

test('Rift Blast rejects malformed samples atomically, before simulation or coercion',()=>{
  let reads=0;
  const getter={enumerable:true,get(){reads++;return 1;}};
  const fake={valueOf(){reads++;return 1;}};
  const invalid=[null,false,true,1,1n,Symbol(),'turn',[],Object.create(null),
    Object.create({drive:1}),Object.assign([],{drive:1}),{turn:1,x:2},
    {[Symbol()]:1},{fire:true,[Symbol()]:false},{Drive:1},{constructor:1},
    Object.defineProperty({},'turn',getter),
    Object.defineProperty({},'dash',{value:true}),
    Object.defineProperty({drive:1},'x',getter),
    Object.defineProperty({fire:true},'z',{value:1}),
    Object.defineProperty({},'fire',{enumerable:true,set(){reads++;}})];
  for(const key of ['turn','drive','strafe'])
    for(const v of [1+Number.EPSILON,-1-Number.EPSILON,NaN,Infinity,-Infinity,true,'1',null,undefined,[1],0n,Symbol(),fake])
      invalid.push({...all,[key]:v});
  for(const key of ['fire','dash','swap','map'])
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

test('Rift Blast freezes active clocks and held input on pause, then resumes the same trajectory',()=>{
  for(const stage of [0,5,9]){
    const s=createGame(stage);
    step(s,all);
    assert.ok(s.dash&&s.cool&&s.shot);
    const twin=structuredClone(s);
    s.phase='paused';
    frozen(s);
    s.phase='playing';
    for(let i=0;i<8*HZ;i++){
      step(s);
      step(twin,{});
      assert.deepEqual(s,twin);
    }
    // The opening diagonal in the last keep ends on lava.
    assert.equal(s.tick,stage===9?158:8*HZ+1);
    assert.equal(s.phase,stage===9?'lost':'playing');
    assert.equal(s.hp,stage===9?0:79);
    assert.equal(s.map,false);
    assert.ok(!s.dash&&!s.cool&&!s.shot&&!s.fireWait);
  }
});

test('Rift Blast accounts for each keeper, both vaults and the chain bonus on every ordinary route',()=>{
  let keys=0,relics=0;
  for(const [stage,m] of MISSIONS.entries()){
    const {s:goal,inputs}=playRoute(stage);
    const s=createGame(stage),wire=JSON.parse(JSON.stringify(inputs));
    assert.equal(inputs.length,goal.tick);
    const holders=m.enemies.filter(e=>e.kind==='idol'||e.kind==='titan').map(e=>e.id);
    const collected=new Set();
    let chain=0,best=0,last=-Infinity;
    for(const [tick,cmd] of wire.entries()){
      assert.equal(s.tick,tick);
      assert.equal(s.phase,'playing');
      const kills=s.kills;
      assert.equal(step(s,Object.freeze(cmd)),s);
      if(s.kills>kills){
        chain=(s.tick-last<60?chain:0)+s.kills-kills;
        last=s.tick;
        best=Math.max(best,chain);
      }
      assert.equal(s.best,best);
      assert.equal(s.enemies.length+s.kills,m.enemies.length);
      for(const id of holders){
        const held=s.enemies.some(e=>e.id===id);
        const dropped=s.items.filter(p=>p.kind==='key'&&p.id===id+m.items.length);
        if(!held&&!dropped.length)collected.add(id);
        assert.equal(Number(held)+dropped.length+Number(collected.has(id)),1);
      }
      assert.equal(s.keys,collected.size);
      assert.equal(s.items.filter(p=>p.kind==='relic').length+s.secrets,2);
    }
    assert.deepEqual(s,goal);
    assert.equal(s.phase,'won',m.name);
    assert.equal(s.keys,m.quota);
    assert.equal(s.secrets,2);
    assert.ok(!s.grid.some(row=>row.includes('R')));
    assert.equal(s.score,1000*(stage+1)+500*s.keys+120*s.kills+2000+100*best+5*s.hp+m.limit-s.tick);
    assert.ok(s.hp>0&&Math.hypot(s.x-m.exit.x,s.z-m.exit.z)<=.8);
    keys+=s.keys;
    relics+=s.secrets;
    frozen(s);
    assert.equal(createGame(stage).score,0);
  }
  assert.equal(keys,60);
  assert.equal(relics,20);
});

test('Rift Blast loses to damage in each keep and resets on restart',()=>{
  const idle=[662,662,234,662,434,662,234,662,234,434];
  for(const [stage,m] of MISSIONS.entries()){
    const s=createGame(stage),before=structuredClone(s);
    while(s.phase==='playing'){
      assert.ok(s.tick<m.limit);
      step(s);
    }
    assert.equal(s.phase,'lost');
    assert.equal(s.score,0);
    assert.equal(s.tick,idle[stage]);
    assert.equal(s.hp,0);
    assert.equal(s.keys,0);
    frozen(s);
    assert.deepEqual(createGame(stage),before);
  }
});

test('Rift Blast lets a dropped key expire without an unearned victory',()=>{
  const s=createGame();
  for(let i=0;i<=20;i++)step(s,{fire:true});
  const drops=()=>s.items.filter(p=>p.kind==='key');
  assert.equal(drops().length,1);
  while(s.tick<s.limit&&s.phase==='playing')step(s);
  assert.equal(s.tick,s.limit);
  assert.equal(s.hp,100);
  assert.equal(s.phase,'lost');
  assert.equal(s.score,0);
  assert.equal(s.keys,0);
  assert.equal(drops().length,1);
  frozen(s);
});
