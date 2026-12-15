// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {HZ,LIMIT,createGame,standings,startScores,step} from '../kart-racer/src/game.js';
import {HALF,TRACKS} from '../kart-racer/src/tracks.js';
import {drive} from './kart-plan.mjs';

test('Circuit Critters refuses malformed controls before advancing any car or reading getters',()=>{
  const s=createGame(8,3);
  for(let i=0;i<180;i++)assert.equal(step(s,drive(s)),true);
  const before=structuredClone(s);
  let reads=0;
  const getter={enumerable:true,get(){reads++;return reads===1 ? .5 : 2;}};
  const cases=[null,false,[],Object.create({steer:1}),Object.create(null),new Date(0),
    2n,'brake',{throttle:false},{speed:0},{boost:true},{[Symbol()]:1},
    Object.defineProperty({},'steer',{value:2}),Object.defineProperty({},'steer',getter),
    Object.defineProperty({use:true},'drift',getter),
    Object.defineProperty({},'brake',{value:true}),
    Object.defineProperty({steer:1},'use',{set(){reads++;},enumerable:true})];
  for(const steer of [true,null,undefined,'0',NaN,Infinity,-Infinity,1+Number.EPSILON,-1.001,1n,
    new Number(.5),{valueOf(){reads++;return 0;}}])cases.push({steer});
  for(const key of ['brake','drift','use'])
    for(const value of [0,1,undefined,null,'true',{},[]])cases.push({[key]:value});
  for(const cmd of cases) {
    assert.equal(step(s,cmd),false);
    assert.deepEqual(s,before);
  }
  assert.equal(reads,0);
  assert.equal(step(s,Object.freeze({steer:-1,drift:true,brake:false,use:true})),true);
  assert.equal(s.tick,before.tick+1);
});

test('Circuit Critters validates six prior scores without invoking getters, copy methods or iterators',()=>{
  const s=createGame();
  while(s.phase==='racing') {
    assert.ok(s.tick<LIMIT);
    assert.ok(step(s,drive(s)));
  }
  const before=structuredClone(s);
  let reads=0;
  const sparse=new Array(6);
  sparse[Symbol.iterator]=function*(){reads++;for(let i=0;i<6;i++)yield 0;};
  const getter=Object.defineProperty(startScores(),3,{enumerable:true,get(){reads++;return 0;}});
  const copy=Object.assign(startScores(),{slice(){reads++;return startScores();}});
  const invalid=[sparse,getter,copy,undefined,null,new Uint8Array(6),[],new Array(6),[0,0,0,0,0,0,0]];
  for(const n of [NaN,Infinity,-1,.5,41,true,'4',null,undefined,3n])
    invalid.push([0,1,2,3,4,n]);
  for(const prior of invalid) {
    assert.throws(()=>standings(s,prior),RangeError);
    assert.deepEqual(s,before);
  }
  assert.equal(reads,0);
  const prior=Object.freeze([40,30,20,10,0,0]);
  const a=standings(s,prior),b=standings(s,prior);
  assert.deepEqual(a,b);
  assert.notEqual(a.scores,b.scores);
  assert.equal(a.scores.reduce((sum,n)=>sum+n),128);
  assert.deepEqual(s,before);
});

test('Circuit Critters curvature is periodic, bounded and continuous through every segment seam',()=>{
  for(const {road} of TRACKS) {
    const {segmentLength,length}=road;
    assert.ok(Number.isInteger(length/segmentLength));
    for(let at=0;at<length;at+=segmentLength) {
      const a=road.sample(at),b=road.sample(at+segmentLength);
      for(const f of [0,1/7,.5,.99,1]) {
        const x=at+f*segmentLength;
        const value=road.sample(x);
        assert.ok(value>=Math.min(a,b)-1e-14 && value<=Math.max(a,b)+1e-14);
        assert.ok(Math.abs(value)<=.05);
        assert.ok(Math.abs(road.sample(x+length)-value)<1e-14);
      }
      const edge=at+segmentLength;
      assert.ok(Math.abs(road.sample(edge-1e-4)-road.sample(edge+1e-4))<1e-10);
    }
    assert.equal(road.sample(0),road.sample(length));
    for(const bad of [-1,NaN,Infinity,1e9+1])assert.throws(()=>road.sample(bad),RangeError);
  }
});

test('Circuit Critters resolves fractional finishes before using driver order as a tie break',()=>{
  // Synthetic same-tick arrivals separated by a tenth of a micrometre.
  const end=TRACKS[0].road.length*TRACKS[0].laps;
  for(const lead of [-1e-7,0,1e-7]) {
    const s=createGame();
    s.tick=LIMIT-1;
    s.lap=2;
    const a=s.cars[0],b=s.cars[1];
    a.distance=end-.15;
    b.distance=a.distance+lead;
    a.speed=b.speed=30;
    const from=[a.distance,b.distance];
    assert.equal(step(s,{}),true);
    assert.equal(s.tick,LIMIT);
    assert.equal(s.phase,'won');
    assert.equal(s.place,lead>0?2:1);
    for(const [i,c] of [a,b].entries()) {
      assert.equal(c.distance,end);
      assert.ok(c.finished>LIMIT-1&&c.finished<LIMIT);
      const fraction=c.finished-(LIMIT-1);
      assert.ok(Math.abs(fraction*c.speed/HZ-(end-from[i]))<1e-10);
    }
    const settled=structuredClone(s);
    assert.equal(step(s,{brake:true}),false);
    assert.deepEqual(s,settled);
  }
});

test('Circuit Critters replays serialized analog controls across every car without rounding physics',()=>{
  const s=createGame(9,5),replay=createGame(9,5);
  const initial=structuredClone(s);
  while(s.phase==='racing') {
    const cmd=drive(s);
    cmd.steer*=.875;
    cmd.brake=s.tick%127===0;
    const packet=JSON.stringify(cmd);
    const other=JSON.parse(packet);
    for(let j=0;j<7&&s.phase==='racing';j++) {
      assert.ok(s.tick<LIMIT);
      assert.equal(step(s,cmd),true);
      assert.equal(step(replay,other),true);
      for(const c of s.cars) {
        assert.ok(c.speed>=0&&c.speed<=62);
        assert.ok(Math.abs(c.offset)<=HALF+2);
        assert.ok(Number.isFinite(c.distance)&&Number.isFinite(c.slip));
      }
    }
    assert.equal(JSON.stringify(cmd),packet);
    assert.deepEqual(s,replay);
  }
  assert.ok(s.tick>1200);
  assert.ok(s.cars[0].finished);
  assert.deepEqual(createGame(9,5),initial);
});
