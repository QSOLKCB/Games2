// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../tacticalresponse/src/game.js';
import {MISSIONS,HZ} from '../tacticalresponse/src/missions.js';
import {playRoute} from './entry-plan.mjs';

const all=Object.freeze({drive:1,turn:-.5,strafe:.75,pip:true,swap:true,lune:true,map:true,fire:true});

test('Entry Protocol admits only valid trial numbers and never shares mutable state across restarts',()=>{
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
    assert.ok(s.limit>0&&s.limit<=4000);
    assert.deepEqual(s,other);
    assert.notEqual(s.exit,other.exit);
    for(const k of ['rooms','crew','cast']){
      assert.notEqual(s[k],other[k]);
      for(const [i,p] of s[k].entries()){
        assert.notEqual(p,other[k][i]);
        assert.notEqual(p,m[k]?.[i]);
      }
    }
    assert.notEqual(s.grid,other.grid);
    for(const [i,r] of s.rooms.entries()){
      assert.notEqual(r.seal,other.rooms[i].seal);
      for(const [j,p] of r.marks.entries())assert.notEqual(p,other.rooms[i].marks[j]);
      if(r.door)assert.notEqual(r.door,other.rooms[i].door);
    }
    for(let i=0;i<20;i++)step(s,all);
    assert.deepEqual(other,createGame(stage));
  }
  assert.deepEqual(MISSIONS,source);
});

test('Entry Protocol rejects malformed samples atomically, before simulation or coercion',()=>{
  let reads=0;
  const getter={enumerable:true,get(){reads++;return 1;}};
  const fake={valueOf(){reads++;return 1;}};
  const invalid=[null,false,true,1,1n,Symbol(),'turn',[],Object.create(null),
    Object.create({drive:1}),Object.assign([],{drive:1}),{turn:1,x:2},
    {[Symbol()]:1},{fire:true,[Symbol()]:false},{Drive:1},{constructor:1},
    Object.defineProperty({},'turn',getter),
    Object.defineProperty({},'pip',{value:true}),
    Object.defineProperty({drive:1},'x',getter),
    Object.defineProperty({fire:true},'z',{value:1}),
    Object.defineProperty({},'fire',{enumerable:true,set(){reads++;}})];
  for(const key of ['turn','drive','strafe'])
    for(const v of [1+Number.EPSILON,-1-Number.EPSILON,NaN,Infinity,-Infinity,true,'1',null,undefined,[1],0n,Symbol(),fake])
      invalid.push({...all,[key]:v});
  for(const key of ['fire','pip','lune','swap','map'])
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

test('Entry Protocol freezes active clocks and held input on pause, then resumes the same trajectory',()=>{
  for(const stage of [0,5,9]){
    const s=createGame(stage);
    step(s,all);
    assert.ok(s.crew.every(d=>d.order==='post'&&d.path.length)&&s.shot);
    const twin=structuredClone(s);
    s.phase='paused';
    frozen(s);
    s.phase='playing';
    for(let i=0;i<8*HZ;i++){
      step(s);
      step(twin,{});
      assert.deepEqual(s,twin);
    }
    assert.equal(s.tick,8*HZ+1);
    assert.equal(s.map,false);
    assert.ok(s.crew.every(d=>d.posted)&&!s.shot&&!s.fireWait);
  }
});

test('Entry Protocol records each film just once and restores both helpers to follow on a win',()=>{
  let films=0,puppets=0;
  for(const [stage,m] of MISSIONS.entries()){
    const {s:goal,inputs}=playRoute(stage);
    const s=createGame(stage),wire=JSON.parse(JSON.stringify(inputs));
    assert.equal(inputs.length,goal.tick);
    const rows=m.grid.map(row=>Array.from(row));
    let quiet=0;
    for(const [tick,cmd] of wire.entries()){
      assert.equal(s.tick,tick);
      assert.equal(s.phase,'playing');
      const room=s.films;
      assert.equal(step(s,Object.freeze(cmd)),s);
      assert.equal(s.cast.length+s.calmed,m.cast.length);
      if(room===s.quota)continue;
      const {seal,door}=m.rooms[room];
      const completed=s.films!==room;
      const posed=completed||s.crew.every((d,i)=>
        d.posted&&d.x===m.rooms[room].marks[i].x&&d.z===m.rooms[room].marks[i].z);
      const eligible=posed&&Math.hypot(s.x-seal.x,s.z-seal.z)<=.65&&s.cast.every(a=>a.room>room);
      quiet=eligible?quiet+1:0;
      assert.equal(s.rooms[room].progress,quiet);
      assert.equal(completed,quiet===20);
      if(completed){
        assert.equal(s.films,room+1);
        assert.ok(s.crew.every(d=>d.order==='follow'&&!d.path.length&&!d.posted));
        if(door)rows[Math.floor(door.z)][Math.floor(door.x)]='.';
        quiet=0;
        films++;
      }
      assert.deepEqual(s.grid,rows.map(row=>row.join('')));
    }
    assert.deepEqual(s,goal);
    assert.equal(s.phase,'won',m.name);
    assert.equal(s.calmed,m.cast.length);
    assert.equal(s.films,m.rooms.length);
    assert.equal(s.orders,2*m.rooms.length);
    assert.equal(s.misses,0);
    assert.equal(s.score,1000*(stage+1)+500*s.films+150*s.calmed+6*s.hp+m.limit-s.tick+500);
    assert.ok(s.hp>0&&Math.hypot(s.x-m.exit.x,s.z-m.exit.z)<=.72);
    puppets+=s.calmed;
    frozen(s);
    assert.equal(createGame(stage).score,0);
  }
  assert.equal(films,35);
  assert.equal(puppets,79);
});

test('Entry Protocol loses on focus or the clock and fully restarts every trial',()=>{
  const idle=[1700,623,2100,2153,359,1291,641,389,463,399];
  for(const [stage,m] of MISSIONS.entries()){
    for(const cmd of [{},{fire:true}]){
      const s=createGame(stage),before=structuredClone(s);
      while(s.phase==='playing'){
        assert.ok(s.tick<m.limit);
        step(s,cmd);
      }
      assert.equal(s.phase,'lost');
      assert.equal(s.score,0);
      assert.equal(s.films,0);
      if(!cmd.fire){
        assert.equal(s.tick,idle[stage]);
        assert.equal(s.misses,0);
      }else assert.ok(s.misses>0);
      if(!cmd.fire&&[0,2].includes(stage)){
        assert.equal(s.tick,m.limit);
        assert.equal(s.hp,stage?68:34);
      }else assert.ok(!s.hp&&s.tick<m.limit);
      frozen(s);
      assert.deepEqual(createGame(stage),before);
    }
  }
});

test('Entry Protocol lets the last film expire without free orders or an unearned win',()=>{
  const s=createGame();
  for(const cmd of playRoute(0).inputs){
    step(s,cmd);
    if(s.films===s.quota)break;
  }
  const {orders,grid}=s;
  step(s,{pip:true,lune:true});
  assert.equal(s.event,'blocked');
  assert.equal(s.orders,orders);
  while(s.tick<s.limit&&s.phase==='playing')step(s);
  assert.deepEqual(s.grid,grid);
  assert.equal(s.tick,s.limit);
  assert.equal(s.hp,100);
  assert.equal(s.phase,'lost');
  assert.equal(s.score,0);
  frozen(s);
});
