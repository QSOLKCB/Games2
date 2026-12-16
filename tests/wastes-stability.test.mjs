// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../futureshock/src/game.js';
import {MISSIONS,HZ} from '../futureshock/src/missions.js';
import {terrain} from '../futureshock/src/world.js';
import {playRoute} from './wastes-plan.mjs';

const all=Object.freeze({drive:1,turn:-.5,strafe:.75,scan:true,guard:true,boost:true,map:true,fire:true});

test('Sentinel Wastes admits only valid basin numbers and never shares mutable state across restarts',()=>{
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
    for(const k of ['ruins','pads','sites','bolts','enemies']){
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

test('Sentinel Wastes rejects malformed samples atomically, before simulation or coercion',()=>{
  let reads=0;
  const getter={enumerable:true,get(){reads++;return 1;}};
  const fake={valueOf(){reads++;return 1;}};
  const invalid=[null,false,true,1,1n,Symbol(),'turn',[],Object.create(null),
    Object.create({drive:1}),Object.assign([],{drive:1}),{turn:1,x:2},
    {[Symbol()]:1},{fire:true,[Symbol()]:false},{Drive:1},{constructor:1},
    Object.defineProperty({},'turn',getter),
    Object.defineProperty({},'scan',{value:true}),
    Object.defineProperty({drive:1},'x',getter),
    Object.defineProperty({fire:true},'z',{value:1}),
    Object.defineProperty({},'fire',{enumerable:true,set(){reads++;}})];
  for(const key of ['turn','drive','strafe'])
    for(const v of [1+Number.EPSILON,-1-Number.EPSILON,NaN,Infinity,-Infinity,true,'1',null,undefined,[1],0n,Symbol(),fake])
      invalid.push({...all,[key]:v});
  for(const key of ['fire','scan','boost','guard','map'])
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

test('Sentinel Wastes freezes active clocks and held input on pause, then resumes the same trajectory',()=>{
  for(const stage of [0,5,9]){
    const s=createGame(stage);
    step(s,all);
    assert.ok(s.scan&&s.shield&&s.shot);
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
    assert.ok(!s.scan&&!s.shield&&!s.shot&&!s.boosted);
  }
});


// Independent altitude check from the rendered triangles. Signed subareas
// recover barycentric weights without calling the game's ground sampler.
function altitude({stage,x,y,z}){
  const field=terrain(stage),size=field.cellSize;
  const i=Math.floor(x/size),j=Math.floor(z/size);
  const split=x+z>(i+j+1)*size;
  const [a,b,c]=field.triangleAt(i,j)[Number(split)];
  const area=(u,v)=>(u[0]-x)*(v[2]-z)-(v[0]-x)*(u[2]-z);
  const height=-(a[1]*area(b,c)+b[1]*area(c,a)+c[1]*area(a,b))/(size*size);
  assert.ok(Math.abs(y-height-2.5)<1e-7);
}

test('Sentinel Wastes keeps the skimmer above the surveyed triangles through every serialized victory',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const {s:goal,inputs}=playRoute(stage);
    const s=createGame(stage),wire=JSON.parse(JSON.stringify(inputs));
    assert.equal(inputs.length,goal.tick);
    let low=s.y,high=s.y;
    altitude(s);
    for(const [tick,cmd] of wire.entries()){
      assert.equal(s.tick,tick);
      assert.equal(s.phase,'playing');
      assert.equal(step(s,Object.freeze(cmd)),s);
      altitude(s);
      low=Math.min(low,s.y);high=Math.max(high,s.y);
      assert.equal(s.pads.length+s.seeds,m.pads.length);
      assert.equal(s.enemies.length+s.kills,m.guards.length);
      assert.equal(s.restored,s.sites.filter(a=>a.online).length);
    }
    assert.ok(high-low>1,m.name);
    assert.deepEqual(s,goal);
    assert.equal(s.phase,'won',m.name);
    assert.ok(s.restored===m.sites.length&&s.hp>0);
    assert.ok(s.enemies.every(e=>e.site===-1));
    assert.ok(Math.hypot(s.x-m.exit.x,s.z-m.exit.z)<=7);
    assert.equal(s.score,1000*(1+stage)+8*s.hp+2*s.energy+m.limit-s.tick+500*s.restored+100*s.kills+350*s.seeds);
    frozen(s);
    assert.equal(createGame(stage).score,0);
  }
});

test('Sentinel Wastes loses every unattended basin, then restores the starting survey',()=>{
  for(const [stage,m] of MISSIONS.entries()){
    const s=createGame(stage),before=structuredClone(s);
    while(s.phase==='playing'){
      assert.ok(s.tick<m.limit);
      step(s);
    }
    assert.equal(s.phase,'lost');
    assert.equal(s.score,0);
    assert.equal(s.hp,0);
    assert.ok(s.tick<m.limit);
    frozen(s);
    assert.deepEqual(createGame(stage),before);
  }
});

test('Sentinel Wastes can expire at full health while sheltered after an ordinary restoration',()=>{
  const s=createGame();
  for(let i=0;i<140;i++)step(s,{drive:1,fire:i<25});
  for(let i=140;i<s.limit;i++)step(s);
  assert.equal(s.restored,1);
  assert.equal(s.hp,100);
  assert.equal(s.tick,s.limit);
  assert.equal(s.phase,'lost');
  assert.equal(s.score,0);
  frozen(s);
});
