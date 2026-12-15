// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {cornerSpeed,createGame,HZ,LIMIT,step} from '../need4speed2/src/game.js';
import {TRACKS,VEHICLES,HALF} from '../need4speed2/src/tracks.js';
import {drive} from './vista-plan.mjs';

const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-9,actual+' vs '+expected);
function checkGear(c){
  const ratio=c.speed*6/VEHICLES[c.id].top;
  const gear=Math.min(6,Math.floor(ratio)+1);
  assert.equal(c.gear,gear);
  close(c.rpm,Math.max(.24,Math.min(1,.24+.68*(ratio-gear+1))));
}

test('Apex Vista ordinary driving resolves slipstream, contact, shifts and passes in order',()=>{
  const s=createGame(),p=s.cars[0],events=[];
  while(s.tick<360){
    const before=s.place;
    assert.ok(step(s,drive(s)));
    for(const c of s.cars)checkGear(c);
    if(s.event==='draft')assert.equal(p.draft,1);
    if(s.event==='hit'){
      assert.equal(p.draft,0);
      assert.equal(s.note,'Contact');
      assert.equal(p.hit,48);
    }
    if(s.event==='pass')assert.ok(s.place<before);
    if(['draft','hit','pass'].includes(s.event))events.push(s.event);
    // The original edge case was a collision after moving on tick 134.
    if(s.tick===134){
      assert.equal(p.contacts,1);
      assert.equal(p.hit,48);
      assert.equal(p.gear,4);
    }
  }
  assert.deepEqual(events,['draft','hit','pass','pass','pass']);
  assert.equal(s.place,1);
});

test('Apex Vista distinguishes launches, braking, lift and top speed across the four cars',()=>{
  const launch=[],stopping=[];
  for(const [id,v] of VEHICLES.entries()){
    const s=createGame(0,id,'trial');
    for(let tick=0;tick<120;tick++)step(s,{throttle:true});
    const p=s.cars[0];
    launch.push(p.speed);
    assert.ok(p.distance>0&&p.speed<v.top&&p.gear>1);
    assert.equal(p.draft,0);
    // Equal entry speed for all braking comparisons.
    function after(cmd){
      const t=createGame(0,id,'trial');
      t.cars[0].speed=48;
      for(let tick=0;tick<30;tick++)step(t,cmd);
      return t.cars[0];
    }
    const brake=after({brake:true}),coast=after({}),power=after({throttle:true});
    assert.ok(brake.speed<coast.speed&&coast.speed<48&&power.speed>48);
    assert.ok(brake.distance<coast.distance&&coast.distance<power.distance);
    assert.ok(brake.brake&&!coast.brake&&!power.brake);
    assert.deepEqual(brake,after({brake:true,throttle:true}));
    stopping.push(brake.speed);
    for(let i=0;i<360;i++)step(s,{brake:true});
    assert.equal(p.speed,0);
    assert.equal(p.gear,1);
    const distance=p.distance;
    step(s,{brake:true,steer:-1});
    assert.equal(p.distance,distance);
    assert.equal(cornerSpeed(0,id,0),v.top+8);
  }
  assert.ok(launch[3]>launch[1]&&launch[1]>launch[0]&&launch[0]>launch[2]);
  assert.ok(stopping[1]<stopping[0]&&stopping[0]<stopping[3]&&stopping[3]<stopping[2]);
  assert.equal(Math.max(...VEHICLES.map(v=>v.top)),VEHICLES[2].top);
});

test('Apex Vista wet bends lower the safe speed and lifting recovers grip faster',()=>{
  const bend=.032;
  assert.ok(cornerSpeed(8,0,bend)<cornerSpeed(0,0,bend));
  assert.ok(cornerSpeed(8,1,bend)>cornerSpeed(8,2,bend));
  assert.equal(cornerSpeed(0,0,bend),cornerSpeed(0,0,-bend));
  const t=TRACKS[8],apex=t.nodes.reduce((a,b)=>Math.abs(a.curve)>Math.abs(b.curve)?a:b);
  const safe=cornerSpeed(8,0,t.bend(apex.d));
  function cross(extra){
    const s=createGame(8,0,'trial'),p=s.cars[0];
    p.distance=apex.d;
    p.speed=safe+extra;
    step(s,{throttle:true});
    return p.skid;
  }
  assert.equal(cross(-1),0);
  close(cross(9.5),.5);
  assert.equal(cross(20),1);
  function recover(cmd){
    const s=createGame(8,0,'trial'),p=s.cars[0];
    p.speed=45;
    p.skid=1;
    for(let i=0;i<20;i++)step(s,{...cmd,steer:1});
    return p;
  }
  const coast=recover({}),power=recover({throttle:true}),brake=recover({brake:true});
  assert.ok(coast.skid<power.skid&&brake.skid<power.skid);
  assert.ok(coast.steering>power.steering&&brake.steering>power.steering);
});

// Synthetic pairs isolate wake and contact geometry. The other two
// opponents continue driving well away from the pair.
function pair(gap,lane,speed=40,seam=false){
  const s=createGame(),[a,b,c,d]=s.cars;
  a.speed=40;
  a.distance=seam?TRACKS[0].length-gap:0;
  b.speed=speed;
  b.offset=lane;
  b.distance=seam?0:gap;
  c.distance=180;
  d.distance=280;
  return s;
}

test('Apex Vista wakes respect gap, lane, pace, lap wrap and retirement',()=>{
  function tow(gap,lane,speed=40,seam=false){
    const s=pair(gap,lane,speed,seam);
    assert.ok(step(s,{throttle:true}));
    return s.cars[0];
  }
  const wake=tow(12,0),solo=tow(12,2);
  close(wake.draft,1/40);
  close(tow(12,0,40,true).draft,wake.draft);
  assert.ok(wake.speed>solo.speed);
  assert.equal(solo.draft,0);
  assert.equal(tow(39,0).draft,0);
  assert.equal(tow(12,1.95).draft,0);
  assert.equal(tow(12,0,24.99).draft,0);
  assert.ok(tow(38.99,1.94,25).draft>0);
  const s=pair(20,0),[p,lead]=s.cars;
  p.draft=.99;
  step(s,{throttle:true});
  assert.equal(p.draft,1);
  assert.equal(s.event,'draft');
  lead.offset=4;
  step(s,{throttle:true});
  close(p.draft,1-1/85);
  // A finished car physically wraps onto the start line but has no wake.
  const done=pair(8,0,40,true);
  Object.assign(done.cars[1],{distance:TRACKS[0].length*2,finished:100});
  done.tick=200;
  step(done,{throttle:true});
  assert.equal(done.cars[0].draft,0);
});

test('Apex Vista contact slows the trailing car more and grants separation time across the seam',()=>{
  for(const seam of [false,true]){
    const s=pair(3,.4,40,seam),[a,b]=s.cars;
    const from=[a.distance,b.distance];
    a.draft=.75;
    step(s,{throttle:true});
    assert.equal(a.contacts,1);
    assert.equal(b.contacts,1);
    assert.equal(a.hit,48);
    assert.equal(b.hit,48);
    assert.equal(a.draft,0);
    assert.equal(b.draft,0);
    assert.ok(b.offset-a.offset>1.9);
    close(a.speed,(a.distance-from[0])*HZ*.81);
    close(b.speed,(b.distance-from[1])*HZ*.975);
    checkGear(a);
    checkGear(b);
    for(let n=1;n<48;n++){
      step(s,{throttle:true});
      assert.equal(a.contacts,1);
      assert.equal(a.hit,48-n);
    }
  }
  for(const s of [pair(5,0),pair(3,2.2)]){
    step(s,{throttle:true});
    assert.equal(s.cars[0].contacts,0);
  }
});

test('Apex Vista rebounds from a guardrail and records one contact',()=>{
  for(const sign of [-1,1]){
    const s=createGame(0,1,'trial'),p=s.cars[0];
    Object.assign(p,{offset:sign*(HALF+1.19),speed:48,steering:sign,lateralSpeed:sign*9});
    step(s,{throttle:true,steer:sign});
    assert.equal(s.note,'Guardrail');
    assert.equal(p.contacts,1);
    assert.equal(p.hit,45);
    assert.ok(p.speed<48*.68&&sign*p.offset>HALF&&sign*p.offset<HALF+1.2);
    assert.equal(sign*p.lateralSpeed,-4);
    for(let n=0;n<44;n++)step(s,{throttle:true,steer:sign});
    assert.equal(p.contacts,1);
    assert.equal(p.hit,1);
  }
});

// Set up the final fraction of a lap to hit exact par, timeout and tie
// boundaries without changing the command path used by a real finish.
function finish(mode,tick){
  const s=createGame(0,0,mode);
  Object.assign(s,{tick:tick-1,lap:2,sector:5,splits:[300,600,900,1200,1500]});
  Object.assign(s.cars[0],{distance:2*TRACKS[0].length-.15,speed:50});
  return s;
}

test('Apex Vista fractional finishes outrank car order with a stable tie break at the deadline',()=>{
  const end=2*TRACKS[0].length;
  for(const lead of [-1e-7,0,1e-7]){
    const s=finish('series',LIMIT),[a,b]=s.cars;
    Object.assign(b,{distance:a.distance+lead,speed:50});
    const from=[a.distance,b.distance];
    assert.ok(step(s,{}));
    assert.equal(s.tick,LIMIT);
    assert.equal(s.phase,'won');
    assert.equal(s.place,lead>0?2:1);
    for(const [i,c] of [a,b].entries()){
      assert.equal(c.distance,end);
      assert.ok(c.finished>LIMIT-1&&c.finished<LIMIT);
      close((c.finished-LIMIT+1)*c.speed/HZ,end-from[i]);
    }
    assert.equal(s.sector,6);
    assert.equal(s.splits.at(-1),LIMIT);
    const settled=structuredClone(s);
    assert.equal(step(s,{brake:true}),false);
    assert.deepEqual(s,settled);
  }
});

test('Apex Vista requires a podium in series and a finish on or before par in trials',()=>{
  for(const ahead of [2,3]){
    const s=finish('series',3000);
    for(let i=1;i<=ahead;i++)Object.assign(s.cars[i],{distance:2*TRACKS[0].length,finished:2400+i});
    step(s,{});
    assert.equal(s.place,ahead+1);
    assert.equal(s.phase,ahead===2?'won':'lost');
    assert.equal(s.note,ahead===2?'Qualified':'Off podium');
  }
  const par=TRACKS[0].trial*HZ;
  for(const offset of [-1,0,1]){
    const s=finish('trial',par+offset);
    step(s,{});
    assert.equal(s.place,1);
    assert.equal(s.splits.length,6);
    assert.equal(s.phase,offset<=0?'won':'lost');
    assert.equal(s.note,offset<=0?'Qualified':'Over par');
  }
});

test('Apex Vista splits settle once per sector and AI cars stay parked after finishing',()=>{
  const s=createGame();
  for(let tick=0;tick<1700;tick++)step(s,{brake:true});
  const parked=new Map();
  while(s.phase==='racing'){
    const prior=s.sector;
    assert.ok(step(s,drive(s)));
    if(s.sector!==prior){
      assert.equal(s.sector,prior+1);
      assert.equal(s.splits.length,s.sector);
      assert.equal(s.splits.at(-1),s.tick);
      if(s.sector===3){
        assert.equal(s.lap,2);
        assert.equal(s.event,'lap');
      }
    }
    for(const car of s.cars.slice(1)){
      if(parked.has(car.id))assert.deepEqual(car,parked.get(car.id));
      else if(car.finished)parked.set(car.id,structuredClone(car));
    }
  }
  assert.equal(parked.size,3);
  assert.equal(s.phase,'lost');
  assert.equal(s.note,'Off podium');
  assert.equal(s.splits.length,6);
});
