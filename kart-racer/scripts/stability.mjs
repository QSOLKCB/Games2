// SPDX-License-Identifier: Apache-2.0
// Opt-in simulation gate for Node and Bun. Only the first driver makes
// decisions. The replay sees serialized controls held for the same ticks.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {drive} from '../../tests/kart-plan.mjs';
import {HZ,LIMIT,createGame,startScores,standings,step} from '../src/game.js';
import {DRIVERS,HALF,TRACKS} from '../src/tracks.js';

const seed=0x4b415254;
function random(initial) {
  let state=initial;
  return n=>{
    state^=state<<13;
    state^=state>>>17;
    state^=state<<5;
    return (state>>>0)%n;
  };
}

function decision(s,cycle,pick) {
  if(cycle===0)return [{brake:true},60];
  if(cycle===1)return [{},60];
  const cmd=drive(s), hold=3+pick(13);
  // Vary the response delay, steering precision, defensive use of the
  // brake and the choice of when to spend an item.
  switch(cycle%5) {
    case 0: break;
    case 1:
      cmd.steer*=.55+pick(451)/1000;
      cmd.drift=cmd.drift&&pick(8)!==0;
      break;
    case 2:
      cmd.brake=pick(24)===0;
      cmd.use=cmd.use&&pick(3)===0;
      break;
    case 3:
      if(pick(4)===0)cmd.steer=(pick(201)-100)/100;
      cmd.drift=pick(2)===0;
      break;
    case 4:
      cmd.steer=pick(3)-1;
      cmd.brake=pick(16)===0;
      cmd.use=pick(2)===0;
      break;
  }
  return [cmd,hold];
}

function memory() {
  const {rss,heapUsed}=process.memoryUsage();
  return {rss,heapUsed};
}
function sample(peak) {
  const now=memory();
  for(const k in now)peak[k]=Math.max(peak[k],now[k]);
}
function percentiles(samples) {
  assert.ok(samples.length);
  samples.sort((a,b)=>a-b);
  const p=n=>samples[Math.ceil(samples.length*n)-1];
  return {count:samples.length,p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)};
}

function refuse(s,cmd) {
  const before=JSON.stringify(s);
  assert.equal(step(s,cmd),false);
  assert.equal(JSON.stringify(s),before);
}

function verify(s,track,peak) {
  const end=track.road.length*track.laps;
  assert.equal(s.cars.length,6);
  assert.equal(s.order.length,6);
  assert.equal(new Set(s.order).size,6);
  assert.equal(s.place,1+s.order.indexOf(0));
  assert.equal(s.lap,Math.min(2,1+Math.floor(s.cars[0].distance/track.road.length)));
  assert.ok(Number.isInteger(s.tick)&&s.tick<=LIMIT);
  const gifts=track.laps*track.features.filter(f=>f.kind==='gift').length;
  for(const c of s.cars) {
    assert.ok(c.distance>=0&&c.distance<=end);
    assert.ok(Math.abs(c.offset)<=HALF+2&&c.speed>=0&&c.speed<=62);
    assert.ok(Math.abs(c.lateralSpeed)<=13.2&&Math.abs(c.steering)<=1&&c.slip>=0&&c.slip<=26.4);
    assert.ok(['','bubble','breeze','nectar'].includes(c.item));
    assert.ok(c.finished>=0&&c.finished<=s.tick+1e-9);
    assert.equal(Boolean(c.finished),c.distance===end);
    for(const [field,limit] of [['boost',90],['guard',360],['slow',48],['bump',30],['drift',90],['pickups',gifts]])
      assert.ok(Number.isInteger(c[field])&&c[field]>=0&&c[field]<=limit,field);
    for(const field of ['pickups','boosts','speed','drift'])peak[field]=Math.max(peak[field],c[field]);
  }
  peak.tick=Math.max(peak.tick,s.tick);
}

// Direct comparisons preserve the full numeric precision of motion. In
// addition, compare every state field at one-second checkpoints and at
// the finish. Neither pass rounds vehicle state to presentation units.
function motion(a,b,previous) {
  for(let i=0;i<6;i++) {
    const p=a.cars[i],q=b.cars[i];
    if(p.distance!==q.distance||p.speed!==q.speed||p.offset!==q.offset||
       p.lateralSpeed!==q.lateralSpeed||p.steering!==q.steering||p.slip!==q.slip||
       p.finished!==q.finished)throw Error('Motion mismatch for kart '+i+' at tick '+a.tick);
    const delta=p.distance-previous[i];
    if(!(delta>=0&&delta<=62/HZ+1e-9))throw Error('Distance outside step bound');
    previous[i]=p.distance;
  }
}

function stability() {
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const commands=createHash('sha256'),states=createHash('sha256');
  const result={seed,matched:0,ticksPerPass:0,decisions:0,won:0,lost:0,expired:0,
    checkpoints:0,rejected:0,cups:0,drivers:DRIVERS.map(()=>0),stages:TRACKS.map(()=>0),events:{}};
  const peak={tick:0,pickups:0,boosts:0,speed:0,drift:0};
  const all=[],close=[];
  assert.equal(TRACKS.length,10);
  assert.equal(DRIVERS.length,6);
  let scores;
  for(let i=0;i<1000;i++) {
    const cycle=Math.floor(i/10),stage=i%10,driver=cycle%6,track=TRACKS[stage];
    const pick=random(seed+i), fresh=()=>createGame(stage,driver);
    const s=fresh(), replay=fresh(), initial=JSON.stringify(s);
    if(i%5===0)scores=startScores();
    const previous=s.cars.map(c=>c.distance);
    result.stages[stage]++;
    result.drivers[driver]++;
    commands.update(JSON.stringify({stage,driver}));
    function checkpoint() {
      verify(s,track,peak);
      assert.deepEqual(replay,s);
      states.update(JSON.stringify(s));
      result.checkpoints++;
    }
    checkpoint();
    for(const invalid of [null,{steer:1.001},{drift:1},{brake:0},{use:null},{speed:44}]) {
      refuse(s,invalid);
      result.rejected++;
    }
    let cmd,copy,remaining=0;
    while(s.phase==='racing') {
      if(remaining===0) {
        [cmd,remaining]=decision(s,cycle,pick);
        const packet=JSON.stringify([cmd,remaining]);
        commands.update(packet);
        copy=JSON.parse(packet)[0];
        result.decisions++;
      }
      const tick=s.tick;
      assert.ok(tick<LIMIT);
      // Sample one tick in six on the final two tracks, before any racer
      // finishes. A second series focuses on packs spanning at most 25 m.
      const timed=stage>=8&&tick%6===0&&s.cars.every(c=>!c.finished);
      const pack=timed&&s.cars[s.order[0]].distance-s.cars[s.order[5]].distance<=25;
      const t=timed?performance.now():0;
      const accepted=step(s,cmd);
      if(timed) {
        const ms=performance.now()-t;
        all.push(ms);
        if(pack)close.push(ms);
      }
      assert.equal(accepted,true);
      assert.equal(s.tick,tick+1);
      assert.equal(step(replay,copy),true);
      motion(s,replay,previous);
      remaining--;
      if(s.event)result.events[s.event]=(result.events[s.event]||0)+1;
      if(s.tick%HZ===0||s.phase!=='racing')checkpoint();
      if(s.tick%300===0)sample(sampledPeak);
    }
    assert.equal(s.phase,s.place<=3?'won':'lost');
    if(!s.cars[0].finished) {
      assert.equal(s.tick,LIMIT);
      assert.equal(s.place,6);
      result.expired++;
    }
    result[s.phase]++;
    result.ticksPerPass+=s.tick;
    for(const settled of [s,replay]) {
      refuse(settled,{});
      refuse(settled,{use:true});
      result.rejected+=2;
    }
    const table=standings(s,scores);
    assert.deepEqual(table,standings(replay,scores));
    assert.equal(table.scores.reduce((a,b)=>a+b),28*(stage%5+1));
    assert.equal(table.rank,1+table.scores.filter(v=>v>table.scores[driver]).length);
    scores=table.scores;
    states.update(JSON.stringify(table));
    if(stage%5===4)result.cups++;
    assert.equal(JSON.stringify(fresh()),initial);
    result.matched++;
    sample(sampledPeak);
  }
  assert.equal(result.matched,1000);
  assert.equal(result.cups,200);
  assert.equal(result.won+result.lost,1000);
  assert.ok(result.expired>0&&result.expired<result.lost);
  for(const kind of ['won','lost','boost','breeze','lap','pickup','shield','bump','hit','drift'])
    assert.ok(result.events[kind]>0,kind);
  return {...result,peak,commandSHA256:commands.digest('hex'),stateSHA256:states.digest('hex'),
    dense:{stages:[8,9],pairs:200,periodTicks:6,stepMs:percentiles(all),packMs:percentiles(close)},
    wallMs:performance.now()-start,processBytes:{before,sampledPeak,after:memory(),samplePeriodTicks:300}};
}

console.log(JSON.stringify({runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS},null,2));
