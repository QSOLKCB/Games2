// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,save,restore} from '../immersive-fps/src/game.js';
import {MISSIONS,scores} from '../immersive-fps/src/missions.js';
import {tile,lanes} from '../immersive-fps/src/world.js';
import {playRoute} from './chime-plan.mjs';

function send(s,...orders){
  for(const op of orders){
    while(s.phase==='playing'&&s.since<2)step(s);
    step(s,{op});
  }
}
function stand(s,marker){
  const y=s.grid.findIndex(row=>row.includes(marker));
  assert.ok(y>=0,marker);
  s.x=s.grid[y].indexOf(marker);s.y=y;
}

test('Chime Deep dials cycle exactly as marked and always admit a unique chord',()=>{
  for(const [stage,{target,links}] of MISSIONS.entries()){
    const s=createGame(stage);
    s.enemies=[];
    for(const [index,line] of links.entries()){
      stand(s,'ABC'[index]);
      for(let i=1;i<=3;i++){
        // A new test target prevents locking during this individual dial cycle.
        s.target='-';
        send(s,'use');
        assert.equal(s.pitches,[...target].map((_,j)=>line.includes('ABC'[j])?i%3:0).join(''));
      }
    }
    const solutions=[];
    for(let v=0;v<3**links.length;v++){
      const turns=links.map((_,i)=>Math.floor(v/3**i)%3);
      const result=[...target].map((_,j)=>links.reduce((sum,line,k)=>
        sum+(line.includes('ABC'[j])?turns[k]:0),0)%3).join('');
      if(result===target)solutions.push(turns);
    }
    assert.equal(solutions.length,1);
    s.target=target;
    assert.ok(s.grid.join('').includes('D'));
    for(const [i,n] of solutions[0].entries()){
      stand(s,'ABC'[i]);
      for(let j=0;j<n;j++)send(s,'use');
    }
    assert.ok(s.tuned);
    assert.equal(s.grid.join('').includes('D'),false);
    const beat=s.turn;
    send(s,'use');assert.equal(s.turn,beat);assert.equal(s.pitches,target);
  }
});

test('Chime Deep denies premature exits and checks damage before the last lift beat',()=>{
  const s=createGame();
  s.enemies=[];
  stand(s,'X');send(s,'use');
  assert.equal(s.turn,0);assert.match(s.note,/chord/);
  stand(s,'A');send(s,'use','use');
  stand(s,'X');send(s,'use');
  assert.equal(s.turn,2);assert.match(s.note,/chime/);
  s.chimes=1;
  s.turn=s.limit-1;
  const last=structuredClone(s);
  last.enemies=[{x:10,y:3,kind:'mite',hp:2,max:2,charge:1}];last.hp=9;
  send(s,'use');send(last,'use');
  assert.equal(s.turn,s.limit);assert.equal(s.phase,'won');
  assert.equal(last.turn,last.limit);assert.equal(last.phase,'lost');
  assert.equal(last.score,0);assert.equal(last.hp,0);
});

test('Chime Deep a cleared lane exposes the next machine and cover resets the countdown',()=>{
  const s=createGame();
  s.enemies.unshift({x:3,y:3,kind:'choir',hp:2,max:3,charge:2});
  const [choir,mite]=s.enemies;
  send(s,'fire');assert.deepEqual(lanes(s),[choir]);
  assert.equal(choir.hp,1);assert.equal(mite.charge,3);
  send(s,'fire');assert.deepEqual(lanes(s),[mite]);
  assert.equal(mite.charge,2);assert.equal(s.kills,1);
  send(s,'port');
  assert.equal(mite.charge,3);assert.equal(lanes(s).length,0);
  send(s,'starboard','up','up');
  assert.equal(s.hp,91);assert.equal(s.patches,1);
  send(s,'down','mend');assert.equal(s.hp,100);assert.equal(s.patches,0);
  const beat=s.turn;
  send(s,'mend','surge','use','map','map');
  assert.equal(s.turn,beat);assert.equal(s.hp,100);assert.equal(s.patches,0);
});

test('Chime Deep choir acceleration and surge use four first contacts with one cell',()=>{
  const s=createGame();
  s.enemies.push({x:1,y:1,kind:'choir',hp:3,max:3,charge:4},
    {x:1,y:5,kind:'warden',hp:6,max:6,charge:3});
  s.cells=1;
  send(s,'wait');
  assert.deepEqual(s.enemies.map(e=>e.charge),[1,3,1]);
  send(s,'surge');
  assert.equal(s.kills,2);assert.equal(s.cells,0);
  assert.equal(s.enemies.length,1);assert.equal(s.enemies[0].hp,2);
  assert.equal(s.hp,78);
  send(s,'surge');assert.equal(s.turn,2);
  send(s,'right','fire','fire');
  assert.equal(s.hp,78);assert.equal(s.kills,3);
});

test('Chime Deep steam persists through idle ticks and stops permanently at the valve',()=>{
  const s=createGame(2);
  s.enemies=[];
  stand(s,'~');
  for(let i=0;i<100;i++)step(s);
  assert.equal(s.hp,100);
  send(s,'left','wait');
  assert.equal(s.hp,76);
  stand(s,'v');send(s,'use');
  assert.equal(tile(s),'.');
  assert.doesNotMatch(s.grid.join(''),/[~v]/);
  assert.equal(s.hp,76);
});

test('Chime Deep restores only spent orders from an unlocked nonterminal dive',()=>{
  function fixture(stage,history){
    let check=2166136261;
    for(const c of stage+'/'+history)check=Math.imul(check^c.charCodeAt(0),16777619);
    return JSON.stringify({chime:1,stage,history,check:check>>>0});
  }
  const s=createGame();
  assert.throws(()=>save(s));
  for(const data of [fixture(undefined,''),fixture(10,''),fixture(1,''),fixture(0,'?'),fixture(0,'G'),
    fixture(0,'K'),fixture(0,'L'.repeat(36)),fixture(0,playRoute(0).s.history),
    fixture(0,'L'.repeat(90)),fixture(0,'').replace('1','2'),null,'{}','{','x'.repeat(321)])
    assert.throws(()=>restore(data,0));
  for(const [stage] of MISSIONS.entries()){
    const {s:goal,inputs}=playRoute(stage);
    let current=createGame(stage);
    for(const cmd of inputs){
      if(cmd.op){
        const raw=save({...current,phase:'paused'});
        const resumed=restore(raw,stage);
        for(const k of ['x','y','dir','turn','hp','pitches','tuned','history','cells','chimes','keys','patches',
          'logs','kills','seen','grid','enemies'])assert.deepEqual(resumed[k],current[k]);
        current=resumed;
      }
      step(current,cmd);
    }
    assert.deepEqual(current,goal);
  }
});

test('Chime Deep best scores ignore damaged records and never replace a higher result',()=>{
  const vault=new Map();
  const log=scores(()=>({getItem:k=>vault.get(k),setItem:(k,v)=>vault.set(k,v)}));
  const key='games2.immersive-fps.best.v1.0';
  for(const v of ['NaN','-1',' 3','2.1','03','100000']){
    vault.set(key,v);assert.equal(log.read(0),0);
  }
  const {s}=playRoute(0);
  log.save(s);log.save({...s,score:1});log.save({...s,phase:'lost',score:99999});
  assert.equal(vault.get(key),String(s.score));
  const temp=scores(()=>{throw Error('blocked');});
  temp.save(s);assert.equal(temp.read(0),s.score);assert.ok(temp.temporary);
})
