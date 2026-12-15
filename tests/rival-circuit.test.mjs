// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {CREW,COURTS,BAR,MAX,LIMIT,SESSION,TRACK,UNIT as U,MAX_RINGS,kit,law}
  from '../street-duel/src/league.js';
import {newDuel,step,pause,boxes,command,phase,readyCounter,free,KEY as K}
  from '../street-duel/src/duel.js';
import {route} from './rival-driver.mjs';
import {Buttons,padMask} from '../street-duel/src/controls.js';
import {headAtlas} from '../street-duel/src/heads.js';
import {track} from '../street-duel/src/score.js';

// Position and boundary fixtures are confined to isolated rule tests. Complete
// championships below always begin at a public constructor with normal controls.
const vs=(gap=40,options={})=>{
  const s=newDuel({mode:'versus',...options});
  s.players[1].x=s.players[0].x+gap*U;
  return s;
};
function run(s,n,a=0,b=0) {
  for(let i=0;i<n;i++) step(s,a,b);
}

test('distinct couriers, cast families, courts, tactical spacing and reaction intervals',()=>{
  assert.equal(CREW.length,10);
  assert.equal(COURTS.length,10);
  for(const key of ['name','kind','cast','technique']) assert.equal(new Set(CREW.map(c=>c[key])).size,10);
  for(const key of ['rival','law','name']) assert.equal(new Set(COURTS.map(c=>c[key])).size,10);
  for(const [i,c] of COURTS.entries()) {
    if (i) assert.ok(c.react<COURTS[i-1].react);
    assert.equal(newDuel({stage:i,p2:4}).players[1].id,c.rival);
    assert.ok(Object.isFrozen(CREW[i].moves.step.spec));
  }
});

test('invalid options and masks are rejected atomically without evaluating accessors',()=>{
  for(const bad of [NaN,-1,.25,10,Infinity,0n,'0',null]) {
    for(const key of ['p1','p2','stage','drill']) assert.throws(()=>newDuel({[key]:bad}));
  }
  for(const options of [{mode:'test'},{seed:2**32},{tick:1},[],Object.create({}),null]) assert.throws(()=>newDuel(options));
  let calls=0;
  assert.throws(()=>newDuel({get stage(){calls++;return 0;}}));
  assert.equal(calls,0);
  const s=vs(),before=structuredClone(s);
  for(const bad of [-1,512,.5,NaN,Infinity,[],true,'1',null]) {
    assert.throws(()=>step(s,K.cast,bad));
    assert.throws(()=>step(s,bad,0));
  }
  assert.deepEqual(s,before);
});

test('double tap, reverse dash, crouch, jump, fast fall and an aerial cross-up',()=>{
  const s=vs(95), [a,b]=s.players;
  step(s,K.left);step(s);step(s,K.left);
  assert.equal(a.action,'dash'); assert.ok(a.vx<0);
  run(s,12);
  step(s,K.down);
  assert.equal(a.action,'duck');
  assert.equal(boxes(a).hurt.maxY,35*U);
  const airborne=vs(64);
  step(airborne,K.up|K.right);
  run(airborne,18,K.right);
  const float=structuredClone(airborne);
  run(float,5,K.right);
  run(airborne,5,K.right|K.down);
  assert.ok(airborne.players[0].y<float.players[0].y);
  run(airborne,40,K.right);
  const [left,right]=airborne.players;
  assert.ok(left.x>right.x);
  assert.equal(left.face,-1);assert.equal(left.y,0);
  assert.equal(right.face,1);
  assert.ok(a.x<b.x);
});

test('relative directional input selects distinct moves after crossing, including aerial attacks',()=>{
  const f=vs().players[0];
  for (const face of [1,-1]) {
    f.face=face;
    assert.equal(command(f,{action:'palm',dir:face}),'step');
    assert.equal(command(f,{action:'palm',dir:-face}),'palm');
    assert.equal(command(f,{action:'palm',up:true}),'rise');
    assert.equal(command(f,{action:'palm',down:true}),'low');
    assert.equal(command(f,{action:'kick',dir:face}),'axe');
    assert.equal(command(f,{action:'kick',down:true}),'sweep');
    f.y=10*U;
    assert.equal(command(f,{action:'palm'}),'air');
    assert.equal(command(f,{action:'kick'}),'fly');
    assert.equal(command(f,{action:'kick',down:true}),'dive');
    f.y=0;
  }
});

test('frame data, closed-edge contact, one-hit windows and atomic hit stop',()=>{
  const s=vs(52), [a,b]=s.players;
  run(s,4,K.palm);
  assert.equal(phase(a),'windup');
  assert.equal(boxes(a).hit,null);
  step(s,K.palm);
  assert.equal(boxes(a).hit.maxX,boxes(b).hurt.minX);
  assert.equal(b.hp,kit(b).hp-7);
  const age=a.age,time=s.time;
  run(s,s.freeze);
  assert.equal(a.age,age);assert.equal(s.time,time);
  run(s,3);
  assert.equal(phase(a),'recover');
  assert.equal(s.stats[0].hits,1);
  const miss=vs(52);
  miss.players[1].x++;
  run(miss,18,K.palm);
  assert.equal(miss.stats[0].hits,0);
  assert.ok(free(miss.players[0]));
});

test('standing and low defence, air launch, simultaneous trade and counter-hit bonus',()=>{
  for (const [attack,guard,blocked] of [
    [K.palm,K.right,true], [K.down|K.palm,K.right,false],
    [K.down|K.palm,K.right|K.down,true], [K.right|K.kick,K.right|K.down,false],
    [K.right|K.kick,K.right,true],
  ]) {
    const s=vs(29);
    run(s,17,attack,guard);
    assert.equal(s.stats[1].blocks,Number(blocked));
    assert.equal(s.stats[0].hits,Number(!blocked));
  }
  const upper=vs();
  run(upper,16,K.up|K.palm);
  assert.ok(upper.players[1].y>0);
  const tie=vs(40,{p2:0});
  run(tie,5,K.palm,K.palm);
  assert.deepEqual(tie.stats.map(r=>r.hits),[1,1]);
  assert.equal(tie.players[0].hp,tie.players[1].hp);
  const interrupt=vs();
  run(interrupt,5,K.palm,K.kick);
  assert.equal(interrupt.stats[0].clean,1);
  assert.equal(interrupt.stats[0].damage,11);
});

test('confirm into a higher rank and a cast, apply scaling, forbid block and whiff cancels',()=>{
  const s=vs(45), [a,b]=s.players;
  run(s,5,K.palm);
  step(s,K.kick);
  run(s,s.freeze+1);
  assert.equal(a.action,'kick');
  run(s,9);
  assert.equal(a.link,2);
  step(s,K.cast);
  run(s,22);
  assert.equal(b.chain,3);
  assert.equal(b.chainDamage,7+11+9);
  assert.equal(s.stats[0].best,3);
  assert.equal(s.stats[0].rings,1);
  for(const gap of [29,130]) {
    const denied=vs(gap);
    run(denied,5,K.palm,K.right);
    step(denied,K.kick);
    run(denied,4);
    assert.equal(denied.players[0].action,'palm');
    assert.equal(denied.players[0].link,0);
  }
});

test('deflect has five live ticks, staggers melee and exposes late recovery',()=>{
  const s=vs();
  step(s,K.counter);
  assert.equal(readyCounter(s.players[0]),false);
  for(let i=1;i<=6;i++) {step(s);assert.equal(readyCounter(s.players[0]),i<=5);}
  run(s,5,0,K.palm);
  assert.equal(s.stats[1].hits,1);
  const timed=vs();
  run(timed,5,K.counter,K.palm);
  assert.equal(timed.stats[0].counters,1);
  assert.equal(timed.players[1].action,'stun');
  assert.equal(timed.players[0].meter,BAR+19);
  assert.equal(timed.players[0].hp,kit(timed.players[0]).hp);
});

test('every technique releases its own bounded ring, including delayed and paired casts',()=>{
  for(const [p1,k] of CREW.entries()) {
    const s=vs(260,{p1});
    run(s,14,K.cast);
    assert.equal(s.rings.length,k.cast==='pair'?2:1);
    const r=s.rings[0];
    assert.equal(r.type,k.cast);
    if (r.type==='delay') assert.equal(r.x,s.players[0].x+14*U);
    if (r.type==='skim') assert.equal(r.y,9*U);
    if (r.type==='arc') assert.ok(r.vy>0);
    if (r.type==='surge') assert.ok(r.vx>k.speed);
    if (r.type==='cut') assert.equal(r.strength,2);
    const before=s.stats[0].casts;
    run(s,20,K.cast);
    assert.equal(s.stats[0].casts,before);
    run(s,180);
    assert.equal(s.rings.length,0);
  }
});

test('ducking avoids a level cast, sweeping and aerial rings make contact, return reverses ownership',()=>{
  const duck=vs(160,{p1:1}), hit=vs(160,{p1:1});
  run(duck,60,K.cast,K.down);
  run(hit,60,K.cast);
  assert.equal(duck.stats[0].rings,0);
  assert.equal(hit.stats[0].rings,1);
  const low=vs(160,{p1:2});
  run(low,60,K.cast,K.down);
  assert.equal(low.stats[0].rings,1);
  const reflect=vs(160,{p1:1,stage:5});
  run(reflect,29,K.cast);
  assert.equal(reflect.rings.length,1);
  run(reflect,6,0,K.counter);
  assert.equal(reflect.stats[1].reflects,1);
  assert.equal(reflect.rings[0].side,1);
  assert.ok(reflect.rings[0].vx<0);
  assert.equal(reflect.players[1].meter,2*BAR);
  run(reflect,35);
  assert.equal(reflect.stats[1].rings,1);
  assert.equal(reflect.stats[1].damage,17);
  const air=vs(130,{p1:1});
  step(air,K.up);step(air,K.cast);
  assert.equal(air.players[0].action,'cast');
  run(air,11);
  assert.ok(air.rings[0].y>48*U);
});

test('continuous contact catches a complete traversal and resolves opposing rings by strength',()=>{
  const s=vs(90,{p1:1});
  run(s,11,K.cast);
  const r=s.rings[0];
  r.x=s.players[1].x-25*U;
  r.vx=63*U;
  step(s,0,K.right);
  assert.equal(s.stats[1].blocks,1);
  assert.equal(s.rings.length,0);
  const twin=vs(180,{p1:1,p2:1});
  run(twin,50,K.cast,K.cast);
  assert.equal(twin.stats[0].hits+twin.stats[1].hits,0);
  assert.equal(twin.rings.length,0);
  const strong=vs(180,{p1:9,p2:1});
  run(strong,52,K.cast,K.cast);
  assert.equal(strong.stats[0].rings,1);
  assert.equal(strong.stats[1].rings,0);
});

test('meter costs, insufficient charge, defensive break and full-gauge Nova',()=>{
  const s=vs(130);
  step(s,K.down|K.cast);
  assert.equal(s.players[0].meter,0);
  assert.equal(s.stats[0].spent,BAR);
  run(s,80);
  step(s,K.down|K.cast);
  assert.equal(s.stats[0].casts,1);
  assert.ok(free(s.players[0]));
  const trapped=vs();
  trapped.players[0].meter=MAX;
  run(trapped,5,0,K.palm);
  assert.equal(trapped.players[0].action,'stun');
  step(trapped,K.burst);
  run(trapped,trapped.freeze+1);
  assert.equal(trapped.players[0].action,'escape');
  assert.equal(trapped.players[1].action,'recoil');
  assert.equal(trapped.players[0].meter,BAR);
  assert.equal(trapped.stats[0].breaks,1);
  const full=vs(120,{stage:8});
  run(full,26,K.burst);
  assert.equal(full.stats[0].spent,MAX);
  assert.equal(full.stats[0].damage,32);
});

test('changing courts affect movement, charge, launch height, air dashes and the final relay',()=>{
  const open=vs(200), long=vs(200,{stage:1});
  for(const s of [open,long]) {
    step(s,K.right);step(s);step(s,K.right);run(s,16);
  }
  assert.ok(long.players[0].x>open.players[0].x);
  const high=vs(200,{stage:2});
  step(open,K.up);step(high,K.up);run(open,18);run(high,18);
  assert.ok(high.players[0].y>open.players[0].y);
  const pad=vs(95,{stage:6});
  pad.players[0].x=240*U;
  pad.players[1].x=360*U;
  run(pad,13);
  assert.equal(pad.players[0].meter,BAR+3);
  assert.equal(pad.players[1].meter,BAR);
  const air=vs(200,{stage:7});
  step(air,K.up);step(air,K.right);step(air);step(air,K.right);
  assert.equal(air.players[0].airDash,true);
  step(air);step(air,K.right);run(air,10);
  assert.equal(air.stats[0].dashes,1);
  const final=vs(200,{stage:9});
  for(const expected of ['Long dash','Mirror bonus','High jump','Air dash']) {
    assert.equal(law(final),expected);
    run(final,720);
  }
});

test('pause clears held motion, queued links, both tap windows and clock progress',()=>{
  const s=vs();
  run(s,5,K.palm);
  step(s,K.right|K.kick,K.left);
  assert.ok(s.players[0].request);
  pause(s,true);
  const parked=structuredClone(s);
  run(s,120,511,511);
  assert.deepEqual(s,parked);
  for(const f of s.players) {
    assert.equal(f.tapTTL,0);assert.equal(f.last,0);assert.equal(f.request,null);
  }
  pause(s,false);run(s,15);
  assert.notEqual(s.players[0].action,'kick');
});

test('idle defeat, exact retry, time by health fraction and finite draws',()=>{
  const lost=newDuel();
  run(lost,4000);
  assert.equal(lost.phase,'lost');assert.deepEqual(lost.score,[0,2]);
  const tick=lost.tick, retry=newDuel();
  run(lost,120,511,511);
  assert.equal(lost.tick,tick);
  run(retry,tick);
  assert.deepEqual(retry,lost);
  const close=vs(180,{p1:8,p2:4});
  close.players[1].hp--;
  run(close,LIMIT);
  assert.equal(close.winner,0);
  assert.equal(close.decision,'time');
  const tie=vs(220);
  run(tie,2*LIMIT+84);
  assert.equal(tie.phase,'draw');
  assert.deepEqual(tie.score,[2,2]);
});

test('practice ignores the round clock, resets after a KO and ends at the session limit',()=>{
  const s=newDuel({mode:'practice'});
  run(s,LIMIT);
  assert.equal(s.time,LIMIT);
  assert.equal(s.players[0].meter,MAX);
  for(let tick=0;!s.rest&&tick<3500;tick++) {
    const [a,b]=s.players;
    const go=a.x<b.x?K.right:K.left;
    step(s,Math.abs(a.x-b.x)>56*U?go:tick%5===0?K.kick:0);
  }
  assert.equal(s.rest,54);
  run(s,54);
  assert.equal(s.players[1].hp,kit(s.players[1]).hp);
  assert.equal(s.beat,0);
  assert.deepEqual(s.score,[0,0]);
  s.tick=SESSION-1;
  step(s);
  assert.equal(s.phase,'drilled');
});

test('four-hit Duet combo and protection at the five-hit ceiling',()=>{
  const s=vs(32,{p1:5});
  const [a,b]=s.players;
  for(let tick=0;tick<150 && b.chain<4;tick++) {
    step(s,tick===0?K.palm:a.link===1?K.kick:a.link===2?K.cast:0);
  }
  assert.equal(b.chain,4);
  assert.equal(s.stats[0].rings,2);
  assert.equal(s.stats[0].best,4);
  // Isolate the fifth-hit boundary exactly. The opponent is already in
  // hit stun when the next ordinary active frame connects.
  const limit=vs(36);
  run(limit,4,K.palm);
  Object.assign(limit.players[1],{action:'stun',age:1,duration:12,chain:4,chainDamage:45});
  step(limit);
  const target=limit.players[1];
  assert.equal(target.chain,5);assert.equal(target.shield,24);
  const hp=target.hp;
  run(limit,limit.freeze);
  step(limit,K.kick);
  run(limit,12);
  assert.equal(target.hp,hp);
  assert.equal(limit.stats[0].best,5);
});

test('CPU acts on published state and a single rhythm cannot win the last three courts',()=>{
  for (const stage of COURTS.keys()) {
    const a=newDuel({stage}), b=newDuel({stage});
    step(a,K.cast);step(b,K.counter);
    assert.deepEqual(a.cpu,b.cpu); assert.equal(a.random,b.random);
  }
  for (const stage of [7,8,9]) for (const mask of [K.kick,K.cast,K.palm,K.palm|K.right,K.kick|K.down]) {
    const s=newDuel({stage});
    while (s.phase==='playing' && s.tick<14000) step(s,s.tick%6===0?mask:0);
    assert.equal(s.phase,'lost');
  }
});

test('adversarial controls stay in bounds with airborne crossing and independent shot lifetimes',()=>{
  let seed=745;
  const bits=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>23;};
  for(const stage of COURTS.keys()) {
    const s=newDuel({mode:'versus',stage,p1:stage,p2:9-stage});
    for(let n=0;n<6500 && s.phase==='playing';n++) {
      step(s,bits(),bits());
      const [a,b]=s.players;
      if (Math.abs(a.y-b.y)<48*U) assert.ok(Math.abs(a.x-b.x)>=28*U);
      assert.ok(s.rings.length<=MAX_RINGS && s.fx.length<=16);
      for(const r of s.rings) {
        assert.ok(r.age<159 && r.turns<=2 && r.y>=r.radius && r.y<=184*U);
        assert.ok(Number.isSafeInteger(r.x) && Number.isSafeInteger(r.y));
      }
      for(const f of s.players) {
        assert.ok(Number.isSafeInteger(f.x) && f.x>=TRACK.minX && f.x<=TRACK.maxX);
        assert.ok(Number.isSafeInteger(f.y) && f.y>=0 && f.y<=TRACK.maxY);
        assert.ok(f.hp>=0 && f.hp<=kit(f).hp && f.meter>=0 && f.meter<=MAX && f.chain<=5);
      }
    }
  }
});

for(const [p1,cadence] of [[0,4],[5,6]]) {
  test(CREW[p1].name+' wins all ten courts with buttons and replays exactly at cadence '+cadence,()=>{
    const totals={};
    for(const [stage,court] of COURTS.entries()) {
      const s=newDuel({p1,stage});
      const tape=route(s,step,cadence);
      assert.equal(s.phase,'won',court.name);
      assert.equal(s.score[0],2);
      assert.ok(s.stats[0].best>=2);
      const replay=newDuel({p1,stage});
      for(const keys of tape) step(replay,keys);
      assert.deepEqual(replay,s);
      for(const [k,v] of Object.entries(s.stats[0])) totals[k]=(totals[k]??0)+v;
    }
    for(const k of ['jumps','casts','rings','reflects','blocks','counters','spent','clean','breaks'])
      assert.ok(totals[k]>0,k);
  });
}

test('Pip reaches but never exceeds terminal velocity on a high-court heel dive',()=>{
  const s=newDuel({mode:'versus',p1:8,stage:2}),f=s.players[0];
  const fall=[];
  for(let i=0;i<=35;i++) {
    step(s,i===0?K.up:i===22?K.kick|K.down:0);
    assert.ok(f.vy>=-92);
    if(i>=30)fall.push(f.vy);
  }
  assert.deepEqual(fall,[-91,-92,-92,-92,-92,0]);
  assert.equal(f.y,0);
});

test('independent devices, cancelled edges, burst ninth bit and axis dead zones',()=>{
  const b=new Buttons();
  b.press('key',0,K.palm);b.press(1,0,K.palm);b.press(2,1,K.burst);
  b.press(3,0,K.kick);b.cancel(3);
  assert.deepEqual(b.read(),[K.palm,K.burst]);
  b.release('key');b.release(2);
  assert.deepEqual(b.read(),[K.palm,0]);
  b.cancel(1);
  b.press(4,1,K.down);b.release(4);
  assert.deepEqual(b.read(),[0,K.down]);
  assert.deepEqual(b.read(),[0,0]);
  b.press(8,1,K.cast);b.clear();assert.deepEqual(b.read(),[0,0]);
  const pad={connected:true,mapping:'standard',axes:[-.42,.48],buttons:[]};
  assert.equal(padMask(pad),0);
  pad.buttons[5]={pressed:true};pad.axes=[.6,-.5];
  assert.equal(padMask(pad),K.right|K.up|K.burst);
  for(const bad of [null,{}, {...pad,axes:[NaN]}, {...pad,axes:[0,2]}, {...pad,mapping:''}])
    assert.equal(padMask(bad),null);
});

test('all twenty authored face frames have bounded opaque masks and distinct pixels',()=>{
  const digests=new Set();
  for(const id of CREW.keys()) {
    const {metadata,rgba}=headAtlas(id);
    assert.equal(metadata.name,CREW[id].name);
    assert.equal(metadata.width,64);assert.equal(metadata.height,32);
    assert.equal(metadata.frames.length,2);assert.equal(rgba.length,64*32*4);
    for(const frame of metadata.frames) {
      const digest=createHash('sha256');
      let solid=0;
      for(let y=0;y<32;y++)for(let x=0;x<32;x++) {
        const offset=(y*64+frame.x+x)*4;
        assert.equal(rgba[offset+3],frame.mask[y*32+x]*255);
        solid+=frame.mask[y*32+x];
        digest.update(rgba.subarray(offset,offset+4));
      }
      assert.ok(solid>256 && solid<900);digests.add(digest.digest('hex'));
    }
  }
  assert.equal(digests.size,20);
});

test('original PCM loops and cues are bounded, deterministic and independently seekable',()=>{
  const hashes=[
    '7ee620dba0851d6b63fc973505b6b20314d4b6ae2c3d5d4810b52ef36284260c',
    'f31f1014936cb5b1eceeb7de8a5c28cbefdac63673676b9d5577a0b742e39afc',
    'ee2efecd470bcf11bab3232aef6ba7cb2e8441bab747360c043c15831b6782e0',
  ];
  for(const [i,hash] of hashes.entries()) {
    const score=track(i);
    assert.equal(createHash('sha256').update(score.wav()).digest('hex'),hash);
    assert.deepEqual(score.renderRange(90,100),score.renderRange(0,190).slice(180));
  }
  assert.throws(()=>track('__proto__'));
  for(const id of ['jump','dash','bell','cast','hit','ring','interrupt','clash','reflect',
    'counter','burst','block','nova','round','won','lost','draw','select']) {
    const voice=track(id),samples=voice.renderAll();
    assert.ok(samples.every(s=>Math.abs(s)<32767));
    assert.ok(samples.some(s=>s>1000)&&samples.some(s=>s<-1000));
  }
});
