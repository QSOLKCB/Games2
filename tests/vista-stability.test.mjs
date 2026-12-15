// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {accepted,createGame,HZ,LIMIT,step} from '../need4speed2/src/game.js';
import {TRACKS,VEHICLES,HALF} from '../need4speed2/src/tracks.js';
import {drive} from './vista-plan.mjs';

test('Apex Vista validates event selection and creates independent grids',()=>{
  assert.deepEqual(createGame(),createGame(0,0,'series'));
  for(const invalid of [-1,.5,NaN,Infinity,false,null,1n,'1',{},[]]){
    assert.throws(()=>createGame(invalid),RangeError);
    assert.throws(()=>createGame(0,invalid),RangeError);
    assert.throws(()=>createGame(0,0,invalid),RangeError);
  }
  assert.throws(()=>createGame(10),RangeError);
  assert.throws(()=>createGame(0,4),RangeError);
  assert.throws(()=>createGame(0,0,'tour'),RangeError);
  for(const [stage] of TRACKS.entries())for(const [id] of VEHICLES.entries()){
    const a=createGame(stage,id),b=createGame(stage,id),trial=createGame(stage,id,'trial');
    assert.deepEqual(a,b);
    assert.deepEqual(a.order,[3,2,1,0]);
    assert.equal(a.place,4);
    assert.equal(new Set(a.cars.map(c=>c.id)).size,4);
    assert.equal(trial.cars.length,1);
    assert.equal(trial.cars[0].id,id);
    assert.deepEqual(trial.cars[0],a.cars[0]);
    assert.ok(step(a,{throttle:true}));
    assert.ok(a.cars.every(c=>c.speed>0));
    assert.ok(b.cars.every(c=>c.speed===0));
    assert.equal(trial.cars[0].speed,0);
  }
});

test('Apex Vista rejects malformed controls without reading getters or partially moving a field',()=>{
  const s=createGame(8,2);
  for(let i=0;i<180;i++)assert.ok(step(s,drive(s)));
  const before=structuredClone(s);
  let reads=0;
  const getter={enumerable:true,get(){reads++;return true;}};
  const cases=[null,true,[],Object.create(null),Object.create({brake:true}),new Date(0),
    1n,'steer',new Number(1),{[Symbol()]:true},{boost:true},{speed:130},{gear:6},{steering:0},
    Object.defineProperty({steer:1},'brake',getter),Object.defineProperty({},'steer',getter),
    Object.defineProperty({brake:true},'throttle',getter),Object.defineProperty({},'steer',{value:.5}),
    Object.defineProperty({},'throttle',{set(){reads++;},enumerable:true})];
  for(const steer of [NaN,Infinity,-Infinity,-1.01,1+Number.EPSILON,1n,false,undefined,null,
    '0',new Number(.1),{valueOf(){reads++;return 0;}}])cases.push({steer});
  for(const key of ['throttle','brake'])
    for(const value of [0,1,undefined,null,'true',[],{}])cases.push({[key]:value});
  for(const cmd of cases){
    assert.equal(accepted(cmd),false);
    assert.equal(step(s,cmd),false);
    assert.deepEqual(s,before);
  }
  assert.equal(reads,0);
  assert.ok(step(s,Object.freeze({steer:-1,throttle:true,brake:false})));
  assert.equal(s.tick,before.tick+1);
});

test('Apex Vista road stations, unit vectors and steering curvature agree across lap seams',()=>{
  const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-9);
  for(const track of TRACKS){
    const {nodes,length,sample,bend}=track;
    assert.equal(nodes[0].d,0);
    assert.equal(nodes.at(-1).d,length);
    for(const [key,v] of Object.entries(nodes[0]))
      if(typeof v==='number'&&key!=='d')near(nodes.at(-1)[key],v);
    for(let i=0;i<nodes.length-1;i++){
      const left=nodes[i],right=nodes[i+1];
      assert.ok(right.d>left.d);
      for(const t of [0,.25,.5,.99]){
        const d=left.d+(right.d-left.d)*t;
        const p=sample(d);
        near(Math.hypot(p.dx,p.dy,p.dz),1);
        near(Math.hypot(p.rx,p.ry,p.rz),1);
        for(const axis of ['x','y','z','curve'])near(p[axis],left[axis]+(right[axis]-left[axis])*t);
        assert.ok(Math.abs(bend(d))<=.05);
        for(const wraps of [-1,1,2]){
          near(bend(d+length*wraps),p.curve);
          const next=sample(d+length*wraps);
          for(const k of ['x','y','z','dx','dy','dz','rx','ry','rz'])near(next[k],p[k]);
        }
      }
    }
    for(const input of [null,NaN,'1',Infinity,-Infinity]){
      assert.throws(()=>bend(input),RangeError);
      assert.throws(()=>sample(input),RangeError);
    }
  }
});

test('Apex Vista matches serialized steering and braking at full precision in both event modes',()=>{
  for(const mode of ['series','trial']){
    const fresh=()=>createGame(9,2,mode);
    const s=fresh(),replay=fresh(),before=structuredClone(s);
    let moving=0,braking=0;
    while(s.phase==='racing'){
      const cmd=drive(s);
      cmd.steer*=.875;
      const packet=JSON.stringify(cmd),copy=JSON.parse(packet);
      for(let i=0;i<6&&s.phase==='racing';i++){
        assert.ok(s.tick<LIMIT);
        assert.ok(step(s,cmd));
        assert.ok(step(replay,copy));
        for(const c of s.cars){
          assert.ok(c.speed>=0&&c.speed<=VEHICLES[c.id].top+8);
          assert.ok(Math.abs(c.offset)<=HALF+1.2&&Math.abs(c.steering)<=1);
          assert.ok(Number.isFinite(c.distance)&&Number.isFinite(c.slip));
        }
        if(cmd.steer)moving++;
        if(cmd.brake)braking++;
      }
      assert.equal(JSON.stringify(cmd),packet);
      assert.deepEqual(s,replay);
    }
    assert.ok(s.cars[0].finished&&s.tick>1200&&braking>0&&moving>0);
    assert.deepEqual(fresh(),before);
    const end=structuredClone(s);
    assert.equal(step(s,{throttle:true}),false);
    assert.deepEqual(s,end);
  }
});

test('Apex Vista times out a stationary car once after exactly two minutes',()=>{
  for(const mode of ['series','trial']){
    const s=createGame(0,0,mode);
    assert.equal(LIMIT,120*HZ);
    for(let tick=0;tick<LIMIT;tick++){
      assert.equal(s.phase,'racing');
      assert.ok(step(s,{}));
    }
    assert.equal(s.cars[0].distance,0);
    assert.equal(s.phase,'lost');
    assert.equal(s.note,'Out of time');
    assert.equal(s.tick,LIMIT);
    assert.equal(s.place,s.cars.length);
    assert.deepEqual(s.splits,[]);
    const end=structuredClone(s);
    for(let i=0;i<100;i++)assert.equal(step(s,{throttle:true}),false);
    assert.deepEqual(s,end);
  }
});
