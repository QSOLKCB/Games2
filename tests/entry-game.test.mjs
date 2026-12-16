// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,grade,posted,sight,step} from '../tacticalresponse/src/game.js';
import {MISSIONS,scores} from '../tacticalresponse/src/missions.js';
import {tile} from '../tacticalresponse/src/world.js';
import {playRoute} from './entry-plan.mjs';

function hold(s,n,cmd={}){
  for(let i=0;i<n;i++)step(s,cmd);
}
function prefix(stage,n){
  const s=createGame(stage);
  for(const cmd of playRoute(stage).inputs.slice(0,n))step(s,cmd);
  return s;
}

test('Entry Protocol Box Seats never gives the cast to a puppet behind or beside the player',()=>{
  for(const ticks of [7,8,9,10,11]){
    const s=createGame(4);
    hold(s,15,{drive:1});
    hold(s,ticks,{strafe:1});
    hold(s,15,{turn:-1});
    const id=ticks>10?1:2;
    assert.equal(sight(s).target?.id,id,'slide '+ticks);
    step(s,{fire:true,swap:id===1});
    assert.equal(s.misses,0);
    assert.equal(s.cast[id].hp,s.cast[id].max-1);
  }
});

test('Entry Protocol a near puppet outside the picture cannot receive a cast',()=>{
  const s=createGame();
  hold(s,24,{drive:1});
  hold(s,10,{turn:1});
  assert.equal(sight(s).target,null);
  step(s,{fire:true});
  assert.equal(s.hp,98);
  assert.equal(s.misses,1);
  assert.equal(s.shot.hit,false);
});

test('Entry Protocol crew strength applies only at the matching mark and a held cast respects its cooldown',()=>{
  for(const cmd of [{},{pip:true},{lune:true},{pip:true,lune:true}]){
    const s=createGame();
    step(s,cmd);
    hold(s,39);
    const idle=structuredClone(s.cast[1]);
    step(s,{fire:true});
    assert.equal(s.calmed,Number(!!cmd.pip));
    assert.ok(s.shot.hit);
    hold(s,4,{fire:true});
    assert.equal(s.shot,null);
    assert.equal(s.casts,1);
    if(!cmd.pip)step(s,{fire:true});
    assert.equal(s.calmed,1);
    assert.deepEqual(s.cast,[idle]);
    assert.equal(sight(s).target,null);
    assert.equal(sight(s).z,8);
    assert.equal(tile(s,4,8),'D');
    assert.equal(s.films,0);
  }
});

test('Entry Protocol recall on the final recording tick cancels only the unfinished film',()=>{
  const s=prefix(0,59),room=s.rooms[0];
  assert.equal(room.progress,19);
  step(s,{pip:true});
  assert.equal(room.progress,0);
  assert.equal(posted(s),1);
  assert.equal(s.films,0);
  hold(s,5);
  step(s,{pip:true});
  while(posted(s)<2&&s.tick<110)step(s);
  assert.equal(room.progress,1);
  hold(s,18);
  assert.equal(tile(s,4,8),'D');
  assert.equal(s.films,0);
  step(s);
  assert.equal(tile(s,4,8),'.');
  assert.equal(s.films,1);
  assert.equal(posted(s),0);
  step(s,{pip:true,lune:true});
  hold(s,66);
  assert.equal(posted(s),2);
  for(const d of s.crew)assert.deepEqual({x:d.x,z:d.z},s.rooms[1].marks[d.id]);
  assert.equal(s.films,1);
  assert.equal(room.progress,20);
});

test('Entry Protocol Maestro ignores lone crew and changes only on admitted tones',()=>{
  const s=createGame(5);
  step(s,{pip:true,swap:true});
  hold(s,39);
  const a=s.cast[0];
  assert.equal(a.kind,'maestro');
  step(s,{fire:true});
  assert.equal(s.note,'Maestro needs both marks');
  assert.deepEqual([a.hp,a.tone,s.misses,s.hp],[6,1,1,95]);
  step(s,{lune:true});
  hold(s,35);
  assert.equal(posted(s),2);
  step(s,{fire:true});
  assert.deepEqual([a.hp,a.tone],[4,0]);
  hold(s,5,{fire:true});
  assert.deepEqual([a.hp,a.tone,s.misses,s.hp],[4,0,2,90]);
  for(const hp of [2,0]){
    hold(s,4);step(s,{swap:true,fire:true});
    assert.equal(a.hp,hp);
  }
  assert.deepEqual([s.calmed,s.casts,s.misses,s.hp],[1,5,2,96]);
});

test('Entry Protocol posted crew damp the right chorus, followers recover nearby focus',()=>{
  for(const cmd of [{},{pip:true},{lune:true},{pip:true,lune:true}]){
    const s=createGame();
    step(s,cmd);
    hold(s,93);
    assert.equal(s.hp,100);
    assert.equal(s.cast[0].cool,1);
    step(s);
    const hit=cmd.pip?94:88;
    assert.equal(s.hp,hit);
    assert.equal(s.event,'noise');
    hold(s,5);
    assert.equal(s.hp,hit+2-posted(s));
    assert.equal(s.cast[1].cool,105);
  }
  const s=createGame();
  step(s,{pip:true});
  hold(s,93);
  step(s,{fire:true});
  assert.deepEqual([s.calmed,s.hp,s.hurt],[1,100,0]);
});

test('Entry Protocol all ten trials admit a half second of hesitation before every hold',()=>{
  const exact=[4918,6238,8063,9273,10808,12328,13853,15368,17288,18928];
  for(const [i,m] of MISSIONS.entries()){
    const {holds,s:fast}=playRoute(i),s=createGame(i);
    assert.equal(fast.score,exact[i]);
    assert.equal(grade(fast),'Gold lantern');
    for(const {cmd,ticks} of holds){
      hold(s,10);
      step(s,cmd);
      hold(s,ticks-1,{...cmd,pip:false,lune:false,swap:false});
    }
    assert.equal(s.phase,'won',m.name);
    assert.equal(s.tick,fast.tick+10*holds.length);
    assert.equal(grade(s),'Gold lantern');
    assert.ok(s.score<fast.score);
  }
});

test('Entry Protocol reaching the exit on the last tick wins exactly once',()=>{
  const {s:winner,inputs}=playRoute(0);
  const s=prefix(0,inputs.length-1);
  assert.equal(s.phase,'playing');
  hold(s,s.limit-s.tick-1);
  const copy=structuredClone(s);
  step(s,inputs.at(-1));
  assert.equal(s.phase,'won');
  assert.equal(s.tick,s.limit);
  assert.equal(s.score,winner.score-winner.limit+winner.tick);
  const before=structuredClone(s);
  step(s,{fire:true});
  assert.deepEqual(s,before);
  step(copy);
  step(copy,inputs.at(-1));
  assert.equal(copy.phase,'lost');
  assert.equal(copy.score,0);
  assert.equal(grade(copy),'Rehearsal');
});

test('Entry Protocol debrief grades and high scores survive retries and denied storage',()=>{
  const {s}=playRoute(0),db=new Map();
  const key='games2.tacticalresponse.best.v1.0';
  const storage=()=>({getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)});
  const log=scores(storage);
  for(const bad of ['-1','1.2','010','1e4','999999',' 100',5000,null]){
    db.set(key,bad);
    assert.equal(log.read(0),0);
  }
  for(const score of [-1,1.3,NaN,Infinity,0,100000,'1']){
    log.save({...s,score});
    assert.equal(log.read(0),0);
  }
  log.save(s);
  log.save({...s,score:9});
  log.save({...s,phase:'lost',score:55555});
  assert.equal(scores(storage).read(0),s.score);
  assert.equal(log.read(1),0);
  assert.equal(grade({...s,misses:2}),'Silver lantern');
  assert.equal(grade({...s,misses:3}),'Bronze lantern');
  const denied=scores(()=>{throw Error('Unavailable');});
  denied.save(s);
  assert.equal(denied.temporary,true);
  assert.equal(denied.read(0),s.score);
});
