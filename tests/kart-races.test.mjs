// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {CUPS,DRIVERS,HALF,TRACKS} from '../kart-racer/src/tracks.js';
import {CHARGE,HZ,LIMIT,createGame,standings,startScores,step} from '../kart-racer/src/game.js';
import {drive} from './kart-plan.mjs';

const points=[10,7,5,3,2,1];
const items=['nectar','bubble','breeze'];
const interval=HZ/10;

function distances(s) {
  const end=TRACKS[s.stage].road.length*2;
  assert.equal(s.cars.length,6);
  assert.equal(s.place,s.order.indexOf(0)+1);
  assert.deepEqual([...s.order].sort(),[0,1,2,3,4,5]);
  for(const c of s.cars) {
    assert.ok(c.distance>=0&&c.distance<=end);
    assert.equal(Boolean(c.finished),c.distance===end);
    assert.ok(Math.abs(c.offset)<=HALF+2&&c.speed>=0&&c.speed<=62);
    assert.ok(c.item===''||items.includes(c.item));
  }
}

// Ordinary races enter through createGame. Hold a digital input for
// 100 ms by default, using the same decisions as the browser harness.
function race(stage,driver,hold=interval,decide=drive) {
  const s=createGame(stage,driver);
  const events=new Set(),laps=[];
  let decisions=0;
  while(s.phase==='racing') {
    assert.ok(s.tick<LIMIT);
    const cmd=decide(s);
    assert.ok([-1,0,1].includes(cmd.steer??0));
    decisions++;
    for(let j=0;j<hold&&s.phase==='racing';j++) {
      const before=s.lap;
      assert.equal(step(s,cmd),true);
      if(s.event)events.add(s.event);
      if(s.lap!==before)laps.push(s.lap);
    }
    if(s.tick%HZ===0)distances(s);
  }
  distances(s);
  assert.equal(decisions,Math.ceil(s.tick/hold));
  assert.equal(s.phase,s.place<=3?'won':'lost');
  assert.equal(s.event,s.phase);
  const settled=structuredClone(s);
  for(const cmd of [{},{steer:1},{use:true}])assert.equal(step(s,cmd),false);
  assert.deepEqual(s,settled);
  return {s,events,laps};
}

// Compute the points from physical order independently of s.order. A lap
// is travelled distance. An earlier sub-tick arrival wins at equal distance.
function score(s,prior) {
  const order=[...s.cars].sort((a,b)=>b.distance-a.distance||a.finished-b.finished);
  const expected=[...prior];
  for(const [i,c] of order.entries())expected[c.id]+=points[i];
  const before=[...prior];
  const table=standings(s,prior);
  assert.deepEqual(prior,before);
  assert.deepEqual(table.scores,expected);
  assert.deepEqual(table,standings(s,prior));
  assert.equal(table.rank,1+expected.filter(x=>x>expected[s.cars[0].id]).length);
  return table;
}

test('Circuit Critters has ten distinct closed courses with traversable, unambiguous feature lanes',()=>{
  assert.equal(HZ,60);
  assert.equal(LIMIT,120*HZ);
  assert.equal(TRACKS.length,10);
  assert.equal(new Set(TRACKS.map(t=>t.name)).size,10);
  assert.equal(new Set(CUPS).size,2);
  assert.equal(new Set(DRIVERS.map(d=>d.name)).size,6);
  assert.equal(new Set(DRIVERS.map(d=>d.animal)).size,6);
  const shapes=new Set(), layouts=new Set();
  for(const [i,{road,laps,features}] of TRACKS.entries()) {
    assert.equal(laps,2);
    const segments=road.length/road.segmentLength;
    assert.ok(Number.isInteger(segments)&&segments>=10);
    const bends=Array.from({length:segments},(_,j)=>road.sample(j*road.segmentLength));
    assert.ok(Math.max(...bends)>.01 && Math.min(...bends)<-.01);
    shapes.add(JSON.stringify(bends));
    layouts.add(JSON.stringify(features));
    for(const [j,f] of features.entries()) {
      assert.ok(['gift','pad','mud'].includes(f.kind));
      assert.ok(f.at>62/HZ&&f.at<road.length-62/HZ);
      assert.ok(f.width>0&&Math.abs(f.x)+f.width/2<=HALF);
      // A full-speed step cannot skip a second line. Split strips at
      // one distance have disjoint spans, including the mud between.
      for(const earlier of features.slice(0,j)) {
        if(earlier.at===f.at)assert.ok(Math.abs(earlier.x-f.x)>(earlier.width+f.width)/2);
        else assert.ok(f.at-earlier.at>62/HZ);
      }
    }
    for(const kind of ['pad','gift'])assert.ok(features.filter(f=>f.kind===kind).length>=3);
    assert.equal(features.some(f=>f.kind==='mud'),i>0);
  }
  assert.equal(shapes.size,10);
  assert.equal(layouts.size,10);
  for(const bad of [-1,NaN,.5,'0',null,10])assert.throws(()=>createGame(bad),RangeError);
  for(const bad of [-1,NaN,.5,'0',null,6])assert.throws(()=>createGame(0,bad),RangeError);
});

test('all six drivers can finish the Tour and win each five-race cup with ordinary digital controls',()=>{
  const baseline=[], cues=new Set(), places=new Set();
  for(let driver=0;driver<6;driver++) {
    let prior;
    for(let stage=0;stage<10;stage++) {
      if(stage%5===0)prior=startScores();
      const {s,events,laps}=race(stage,driver);
      const p=s.cars[0],track=TRACKS[stage];
      assert.equal(p.id,driver);
      assert.equal(new Set(s.cars.map(c=>c.id)).size,6);
      assert.deepEqual(laps,[2]);
      assert.equal(s.phase,'won',track.name);
      assert.ok(s.tick<LIMIT&&s.tick>=Math.ceil(2*track.road.length*HZ/62));
      assert.ok(p.finished&&p.pickups&&p.boosts);
      assert.ok(p.pickups<=2*track.features.filter(f=>f.kind==='gift').length);
      assert.ok(s.cars.slice(1).every(c=>c.distance>track.road.length));
      assert.ok(s.cars.slice(1).some(c=>c.pickups>0&&c.boosts>0));
      const table=score(s,prior);
      prior=table.scores;
      assert.equal(prior.reduce((a,b)=>a+b),28*(stage%5+1));
      if(stage%5===4)assert.equal(table.rank,1,CUPS[stage<5?0:1]);
      for(const event of events)cues.add(event);
      places.add(s.place);
      const stats=[s.tick,s.place,p.finished,p.pickups,p.boosts];
      if(driver===0)baseline.push(stats);
      else assert.deepEqual(stats,baseline[stage],'driver choice changed handling');
    }
  }
  assert.ok(places.size>1,'the route should encounter competitive rivals');
  for(const event of ['boost','drift','bump','hit','shield','breeze','pickup','lap','won'])
    assert.ok(cues.has(event),event);
});

test('slower decisions can tie a cup or lose it, and retry scores only the chosen attempt',()=>{
  const results=[];
  for(const first of [0,5]) {
    let prior=startScores(), table;
    for(let stage=first;stage<first+5;stage++) {
      const {s}=race(stage,2,30);
      table=score(s,prior);
      prior=table.scores;
    }
    results.push(table);
  }
  const [orchard,lantern]=results;
  assert.equal(orchard.rank,1);
  assert.ok(orchard.scores.filter(x=>x===orchard.scores[2]).length>1);
  assert.ok(lantern.rank>1);
  const prior=startScores(), slow=race(0,2,60,()=>({})).s;
  assert.equal(slow.phase,'lost');
  assert.ok(slow.cars[0].finished,'loss is by position');
  assert.ok(score(slow,prior).scores[2]<5);
  const retry=race(0,2).s;
  const table=score(retry,prior);
  assert.equal(table.scores[2],10);
  assert.equal(table.scores.reduce((a,b)=>a+b),28);
  assert.deepEqual(prior,startScores());
});

test('holding the brake reaches the two-minute deadline, freezes the results and permits a clean restart',()=>{
  for(const stage of [0,9]) {
    const initial=createGame(stage,4);
    assert.throws(()=>standings(initial,startScores()),RangeError);
    const {s,laps}=race(stage,4,HZ,()=>({brake:true}));
    assert.deepEqual(laps,[]);
    assert.equal(s.cars[0].finished,0);
    assert.equal(s.cars[0].distance,0);
    assert.equal(s.tick,120*HZ);
    assert.equal(s.place,6);
    assert.equal(s.phase,'lost');
    assert.equal(s.message,'Time expired');
    assert.equal(score(s,startScores()).scores[4],1);
    assert.deepEqual(createGame(stage,4),initial);
  }
});

// The remaining local fixtures move cars near interactions to isolate
// individual ticks. These positions never contribute to campaign results.
function fixture(stage=0) {
  const s=createGame(stage);
  for(const [i,c] of s.cars.entries()) {
    c.distance=100+i*90;
    c.speed=30;
  }
  return s;
}
function crossing(stage,kind,lap=0) {
  const s=fixture(stage);
  const track=TRACKS[stage], feature=track.features.find(f=>f.kind===kind);
  s.cars[0].distance=lap*track.road.length+feature.at-.1;
  s.cars[0].offset=feature.x;
  s.lap=lap+1;
  return s;
}

test('boxes fill a single slot on crossing and require a fresh press to spend the new item',()=>{
  for(let stage=0;stage<10;stage++)for(const lap of [0,1]) {
    const s=crossing(stage,'gift',lap), p=s.cars[0];
    assert.equal(step(s,{use:true}),true);
    assert.equal(p.item,items[stage%3]);
    assert.equal(p.pickups,1);
    assert.equal(s.event,'pickup');
    step(s,{use:true});
    assert.equal(p.item,items[stage%3]);
    step(s,{use:false});
    step(s,{use:true});
    assert.equal(p.item,'');
    assert.equal(p.pickups,1);
  }
  const occupied=crossing(0,'gift');
  occupied.cars[0].item='bubble';
  step(occupied);
  assert.equal(occupied.cars[0].item,'bubble');
  assert.equal(occupied.cars[0].pickups,0);
  const missed=crossing(0,'gift');
  missed.cars[0].offset=4;
  step(missed);
  assert.equal(missed.cars[0].item,'');
});

test('a trailing rival and the player can collect the same box independently',()=>{
  const s=crossing(0,'gift'), [p,rival]=s.cars;
  rival.distance=p.distance-4;
  rival.offset=p.offset;
  step(s);
  assert.equal(p.item,'nectar');
  assert.equal(rival.item,'');
  for(let i=0;i<12;i++)step(s);
  assert.equal(rival.item,'nectar');
  assert.equal(p.item,'nectar');
  assert.equal(p.pickups,1);
  assert.equal(rival.pickups,1);
});

test('Breeze targets the nearest unfinished kart ahead or supplies a tailwind',()=>{
  for(const guard of [0,25]) {
    const s=fixture(), [p,far,near,behind]=s.cars;
    p.item='breeze';
    far.distance=p.distance+80;
    near.distance=p.distance+25;
    behind.distance=p.distance-5;
    near.boost=12;
    near.guard=guard;
    step(s,{use:true});
    assert.equal(s.event,'breeze');
    assert.equal(p.item,'');
    assert.equal(near.guard,0);
    assert.equal(near.slow,guard?0:48);
    assert.equal(near.boost,guard?11:0);
    assert.equal(far.slow,0);
    assert.equal(behind.slow,0);
  }
  const s=fixture();
  s.cars[0].item='breeze';
  s.cars[1].distance=s.cars[0].distance+96;
  step(s,{use:true});
  assert.equal(s.cars[0].boost,48);
  assert.ok(s.cars.every(c=>!c.slow));
});

test('a rival can deploy a bubble on the same tick as a player gust',()=>{
  // Find the competitor's next item input without embedding its cadence.
  let activation;
  for(let tick=0;tick<180;tick++) {
    const s=fixture();
    s.cars[1].item='bubble';
    s.tick=tick;
    step(s);
    if(s.cars[1].guard) {activation=tick;break;}
  }
  assert.ok(Number.isInteger(activation));
  const s=fixture();
  s.cars[0].item='breeze';
  s.cars[1].item='bubble';
  s.tick=activation;
  step(s,{use:true});
  assert.ok(s.cars.slice(0,2).every(c=>!c.item&&!c.guard&&!c.slow));
  assert.equal(s.cars[0].boost,0);
});

test('strip, nectar and mud effects respect speed limits and expire on fixed ticks',()=>{
  const pad=crossing(0,'pad');
  step(pad);
  assert.equal(pad.cars[0].boost,50);
  assert.equal(pad.cars[0].boosts,1);
  const slow=crossing(0,'pad');
  slow.cars[0].slow=5;
  step(slow);
  assert.equal(slow.cars[0].boost,0);
  const nectar=fixture(), p=nectar.cars[0];
  p.item='nectar';
  p.distance=18;
  step(nectar,{use:true});
  assert.equal(p.boost,90);
  for(let i=0;i<90;i++)step(nectar);
  assert.equal(p.boost,0);
  assert.ok(p.speed>44&&p.speed<=62);
  for(const guarded of [false,true]) {
    const mud=crossing(1,'mud'), c=mud.cars[0];
    c.item=guarded?'bubble':'';
    c.boost=60;
    step(mud,{use:true});
    assert.equal(c.guard,0);
    assert.equal(c.slow,guarded?0:48);
    assert.equal(c.boost,guarded?59:0);
    assert.equal(mud.event,guarded?'shield':'hit');
    for(let i=0;i<48;i++)step(mud);
    assert.equal(c.slow,0);
  }
});

test('drift requires turning into the bend, charges to a cap and releases once',()=>{
  const bend=()=>{
    const s=fixture();
    s.cars[0].distance=130;
    return s;
  };
  for(const cmd of [{steer:-1,drift:true},{steer:0,drift:true},{steer:1,drift:true,brake:true}]) {
    const s=bend();
    step(s,cmd);
    assert.equal(s.cars[0].drift,0);
  }
  const s=bend(),p=s.cars[0];
  for(let i=1;i<=CHARGE;i++) {
    step(s,{steer:1,drift:true});
    assert.equal(p.drift,i);
  }
  step(s,{steer:0});
  assert.equal(p.boost,24+Math.floor(CHARGE*.6));
  assert.equal(p.drift,0);
  assert.equal(s.event,'drift');
  step(s);
  assert.equal(p.boosts,1);
  const short=bend();
  short.cars[0].drift=CHARGE-1;
  step(short);
  assert.equal(short.cars[0].boost,0);
  const full=bend();
  full.cars[0].drift=90;
  step(full,{steer:1,drift:true});
  assert.equal(full.cars[0].drift,90);
  step(full,{brake:true});
  assert.equal(full.cars[0].drift,0);
  assert.equal(full.cars[0].boost,0);
});

test('wheel contact across the lap seam applies one bounded nudge and a cooldown',()=>{
  const s=fixture(), [p,b]=s.cars;
  p.distance=TRACKS[0].road.length-.75;
  b.distance=.25;
  p.offset=0;
  b.offset=.1;
  step(s);
  assert.equal(s.event,'bump');
  assert.equal(p.bump,30);
  assert.equal(b.bump,30);
  assert.ok(p.offset<-.5&&b.offset>.5);
  assert.ok(p.speed<30&&b.speed<30);
  step(s);
  assert.equal(p.bump,29);
  assert.equal(b.bump,29);
  const edge=fixture(),c=edge.cars[0];
  c.offset=HALF+2;
  c.drift=CHARGE;
  c.speed=44;
  step(edge,{steer:1});
  assert.ok(c.speed<44&&Math.abs(c.offset)<=HALF+2);
  assert.equal(c.drift,0);
  assert.equal(c.boost,0);
});
