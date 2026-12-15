// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../immersive-fps/src/game.js';
import {MISSIONS,actions,HZ} from '../immersive-fps/src/missions.js';
import {ray} from '../immersive-fps/src/world.js';
import {playRoute} from './chime-plan.mjs';

test('Chime Deep admits only valid deck indices and builds independent worlds',()=>{
  let reads=0;
  const fake={valueOf(){reads++;return 1;}};
  for(const v of [null,NaN,Infinity,-Infinity,1.5,-1,10,'0',false,[],{},0n,Symbol(),fake])
    assert.throws(()=>createGame(v),RangeError);
  assert.equal(reads,0);
  const sheets=structuredClone(MISSIONS);
  assert.equal(sheets.length,10);
  for(const [stage,m] of MISSIONS.entries()){
    const s=createGame(stage),other=createGame(stage);
    assert.equal(s.stage,stage);
    assert.equal(s.phase,'playing');
    assert.equal(s.tick+s.turn,0);
    assert.equal(s.limit,m.limit);
    assert.deepEqual(s,other);
    for(const k of ['grid','prev','seen','enemies'])assert.notEqual(s[k],other[k]);
    for(const [i,e] of s.enemies.entries())assert.notEqual(e,other.enemies[i]);
    step(s,Object.freeze({op:'fire'}));
    assert.equal(s.turn,1);
    assert.deepEqual(other,createGame(stage));
  }
  assert.deepEqual(MISSIONS,sheets);
});

test('Chime Deep rejects malformed commands before moving, charging machines or invoking getters',()=>{
  let reads=0;
  const getter={enumerable:true,get(){reads++;return 'up';}};
  const fake={toString(){reads++;return 'up';}};
  const invalid=[null,false,true,1,1n,Symbol(),'up',[],Object.create(null),
    Object.create({op:'fire'}),Object.assign([],{op:'up'}),{op:'up',x:2},
    {[Symbol()]:1},{op:'wait',[Symbol()]:1},{op:'UP'},{op:'turn'},
    {op:'__proto__'},{op:'constructor'},{op:['up']},{op:fake},{op:''},
    {op:null},{op:0},{op:false},{op:undefined},{op:Symbol()},{op:Infinity},
    Object.defineProperty({},'op',getter),
    Object.defineProperty({},'op',{value:'up'}),
    Object.defineProperty({op:'up'},'y',getter),
    Object.defineProperty({op:'up'},'z',{value:1}),
    Object.defineProperty({},'op',{enumerable:true,set(){reads++;}})];
  for(const stage of [0,9]){
    const s=createGame(stage);
    for(const next of [{op:'up'},{},{},{op:'wait'}]){
      const before=structuredClone(s);
      for(const cmd of invalid){
        assert.throws(()=>step(s,cmd),TypeError);
        assert.deepEqual(s,before);
      }
      assert.equal(step(s,Object.freeze(next)),s);
    }
  }
  assert.equal(reads,0);
});

test('Chime Deep sight lines match a geometric first contact reference on every deck',()=>{
  let tested=0;
  for(const [stage,{rows}] of MISSIONS.entries()){
    assert.ok(rows.length<=15&&rows.every(row=>row.length===rows[0].length&&row.length<=21));
    const w=rows[0].length,h=rows.length,flat=rows.join('');
    assert.ok(/^#+$/.test(rows[0])&&/^#+$/.test(rows.at(-1)));
    assert.ok(rows.every(row=>row.startsWith('#')&&row.endsWith('#')));
    for(const unlocked of [false,true]){
      const s=createGame(stage),surfaces=[];
      // A separate fixture opens both kinds of doors simultaneously.
      if(unlocked)s.grid=s.grid.map(row=>row.replace(/[DL]/g,'.'));
      for(const [index,c] of [...flat].entries())
        if(/[1-4#]/.test(c)||!unlocked&&/[DL]/.test(c))
          surfaces.push({x:index%w,y:Math.floor(index/w),machine:/[1-4]/.test(c)});
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
        if(surfaces.some(p=>p.x===x&&p.y===y))continue;
        for(const [d,[dx,dy]] of [[0,-1],[1,0],[0,1],[-1,0]].entries()){
          let best=Infinity,first;
          for(const p of surfaces){
            const u=p.x-x,v=p.y-y,length=dx*u+dy*v;
            if(dx*v===dy*u&&length>0&&length<best){best=length;first=p;}
          }
          assert.ok(first);
          const actual=ray({...s,x,y},d);
          if(first.machine){
            assert.ok(actual);
            assert.equal(actual.x,first.x);
            assert.equal(actual.y,first.y);
          }else assert.equal(actual,undefined);
          tested++;
        }
      }
    }
  }
  assert.ok(tested>5000);
});

function frozen(s){
  const before=structuredClone(s);
  for(const cmd of [{},...actions.map(op=>({op}))]){
    assert.equal(step(s,cmd),s);
    assert.deepEqual(s,before);
  }
}

test('Chime Deep idle, cooldown and pause never advance the tide or enemy clocks',()=>{
  for(const stage of [0,5,9]){
    const s=createGame(stage);
    const before=structuredClone(s);
    for(let n=0;n<60*HZ;n++)step(s);
    assert.deepEqual(s,{...before,tick:60*HZ});
    step(s,{op:'right'});
    assert.equal(s.turn,1);
    const paused=structuredClone(s);
    s.phase='paused';
    frozen(s);
    s.phase='playing';
    assert.deepEqual(s,paused);
    for(const op of ['fire','mend']){
      step(s,{op});
      step(paused);
      assert.deepEqual(s,paused);
    }
    step(s,{op:'left'});
    assert.equal(s.turn,2);
    assert.equal(s.dir,before.dir);
  }
});

test('Chime Deep plays every serialized route to a single immutable victory',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const {s:goal,inputs}=playRoute(stage);
    const s=createGame(stage),wire=JSON.parse(JSON.stringify(inputs));
    assert.equal(inputs.length,goal.tick);
    for(const [tick,cmd] of wire.entries()){
      assert.equal(s.tick,tick);
      assert.equal(s.phase,'playing');
      assert.equal(step(s,Object.freeze(cmd)),s);
      assert.equal(s.turn,s.history.length);
      assert.ok(s.turn<=s.limit);
      assert.equal(s.enemies.length+s.kills,m.rows.join('').match(/[1-4]/g).length);
    }
    assert.deepEqual(wire,inputs);
    assert.deepEqual(s,goal);
    assert.equal(s.phase,'won',m.name);
    assert.ok(s.tuned&&s.hp>0);
    assert.equal(s.pitches,m.target);
    assert.equal(s.chimes,s.quota);
    assert.equal(s.grid[s.y][s.x],'X');
    assert.equal(s.score,1000*(1+stage)+4*s.hp+5*(m.limit-s.turn)+500*s.logs+30*s.kills);
    frozen(s);
    assert.equal(createGame(stage).history,'');
  }
});

test('Chime Deep wait orders can lose every deck, then a fresh start restores all possessions',()=>{
  const losses=new Set();
  for(const [stage,m] of MISSIONS.entries()){
    const s=createGame(stage),before=structuredClone(s);
    while(s.phase==='playing'){
      assert.ok(s.tick<3*m.limit);
      step(s,{op:'wait'});
    }
    assert.equal(s.phase,'lost');
    assert.equal(s.score,0);
    assert.ok(!s.hp||s.turn===m.limit);
    losses.add(s.hp?'tide':'hull');
    frozen(s);
    assert.deepEqual(createGame(stage),before);
  }
  assert.deepEqual([...losses].sort(),['hull','tide']);
});
