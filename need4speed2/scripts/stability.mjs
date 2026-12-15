// SPDX-License-Identifier: Apache-2.0
// Independent input-only passes through the same fixed-step simulation.
// CPU samples time a single integration, excluding replay and assertions.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {TRACKS,VEHICLES,HALF} from '../src/tracks.js';
import {createGame,step,HZ,LIMIT} from '../src/game.js';
import {drive} from '../../tests/vista-plan.mjs';

const seed=0x41504558;
function random(initial){
  let state=initial;
  return n=>{
    state^=state<<13;
    state^=state>>>17;
    state^=state<<5;
    return (state>>>0)%n;
  };
}

function decision(s,cycle,pick){
  // Hold the brakes or leave controls neutral through an entire deadline.
  if(cycle===0)return [{brake:true},60];
  if(cycle===5)return [{},60];
  const cmd=drive(s);
  if(cycle===1||cycle===4)return [cmd,1];
  const hold=3+pick(13);
  switch(cycle%5){
    case 0: break;
    case 1:
      cmd.steer*=.6+pick(401)/1000;
      if(pick(8)===0)cmd.throttle=false;
      break;
    case 2:
      cmd.brake=pick(7)===0;
      cmd.throttle=!cmd.brake;
      break;
    case 3:
      if(pick(5)===0)cmd.steer=(pick(201)-100)/100;
      if(pick(3)===0)cmd.brake=false;
      break;
    case 4:
      cmd.steer=pick(3)-1;
      cmd.brake=pick(9)===0;
      cmd.throttle=pick(6)!==0;
      break;
  }
  return [cmd,hold];
}

function memory(){
  const {rss,heapUsed}=process.memoryUsage();
  return {rss,heapUsed};
}
function sample(peak){
  const now=memory();
  for(const k in now)peak[k]=Math.max(peak[k],now[k]);
}
function percentiles(samples){
  assert.ok(samples.length);
  samples.sort((a,b)=>a-b);
  const p=n=>samples[Math.ceil(samples.length*n)-1];
  return {count:samples.length,p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)};
}
function refuse(s,cmd){
  const before=JSON.stringify(s);
  assert.equal(step(s,cmd),false);
  assert.equal(JSON.stringify(s),before);
}

function verify(s,track){
  const n=s.mode==='series'?4:1;
  const end=track.length*track.laps;
  assert.equal(s.cars.length,n);
  assert.deepEqual([...s.order].sort(),s.cars.map((_,i)=>i));
  assert.equal(new Set(s.cars.map(c=>c.id)).size,n);
  assert.equal(s.place,1+s.order.indexOf(0));
  assert.equal(s.lap,s.cars[0].distance>=track.length?2:1);
  assert.ok(Number.isInteger(s.tick)&&s.tick<=LIMIT);
  assert.equal(s.splits.length,s.sector);
  assert.ok(s.sector<=6&&s.notice>=0&&s.notice<=48);
  for(const [i,tick] of s.splits.entries()){
    assert.ok(Number.isInteger(tick)&&tick>(s.splits[i-1]??0)&&tick<=s.tick);
    assert.ok(s.cars[0].distance>=(i+1)*track.length/3-1e-8);
  }
  for(const c of s.cars){
    assert.ok(c.distance>=0&&c.distance<=end);
    assert.ok(Math.abs(c.offset)<=HALF+1.2&&Math.abs(c.steering)<=1);
    assert.ok(Math.abs(c.lateralSpeed)<=15.6&&c.slip>=0&&c.slip<=31.2);
    assert.ok(c.skid>=0&&c.skid<=1&&c.draft>=0&&c.draft<=1);
    assert.ok(Number.isInteger(c.hit)&&c.hit>=0&&c.hit<=48);
    assert.ok(Number.isInteger(c.contacts)&&c.contacts>=0&&c.contacts<=Math.ceil(s.tick/45));
    assert.ok(c.finished>=0&&c.finished<=s.tick+1e-9);
    assert.equal(Boolean(c.finished),c.distance===end);
    if(n===1)assert.equal(c.draft,0);
  }
}

// Check motion at full precision every tick, including fraction of the
// finish tick. Compare and hash complete state at one-second checkpoints.
function motion(s,replay,previous,peak){
  for(let i=0;i<s.cars.length;i++){
    const a=s.cars[i],b=replay.cars[i];
    if(a.speed!==b.speed||a.offset!==b.offset||a.distance!==b.distance||
       a.lateralSpeed!==b.lateralSpeed||a.steering!==b.steering||a.slip!==b.slip||
       a.skid!==b.skid||a.draft!==b.draft||a.finished!==b.finished||
       a.gear!==b.gear||a.rpm!==b.rpm)throw Error('Motion mismatch car '+i+' tick '+s.tick);
    const delta=a.distance-previous[i],top=VEHICLES[a.id].top;
    if(!(a.speed>=0&&a.speed<=top+8&&delta>=0&&delta<=(top+8)/HZ+1e-9))
      throw Error('Travel outside vehicle envelope');
    const ratio=a.speed*6/top,gear=Math.min(6,Math.floor(ratio)+1);
    if(a.gear!==gear||a.rpm!==Math.max(.24,Math.min(1,.24+.68*(ratio-gear+1))))
      throw Error('Transmission out of sync');
    previous[i]=a.distance;
    peak.speed=Math.max(peak.speed,a.speed);
    peak.offset=Math.max(peak.offset,Math.abs(a.offset));
    peak.draft=Math.max(peak.draft,a.draft);
    peak.skid=Math.max(peak.skid,a.skid);
  }
}

function stability(){
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const commands=createHash('sha256'),states=createHash('sha256');
  const totals=()=>({won:0,lost:0,expired:0});
  const result={seed,matched:0,ticksPerPass:0,decisions:0,...totals(),checkpoints:0,rejected:0,
    series:totals(),trial:totals(),vehicles:VEHICLES.map(()=>0),stages:TRACKS.map(()=>0),
    contacts:0,brakingTicks:0,events:{}};
  const peak={tick:0,speed:0,offset:0,draft:0,skid:0};
  const all=[],close=[];
  assert.equal(TRACKS.length,10);
  assert.equal(VEHICLES.length,4);
  for(let i=0;i<1000;i++){
    const cycle=Math.floor(i/10),stage=i%10,vehicle=cycle%4,track=TRACKS[stage];
    const mode=(Math.floor(cycle/4)+stage)%2?'trial':'series';
    const pick=random(seed+i),fresh=()=>createGame(stage,vehicle,mode);
    const s=fresh(),replay=fresh(),initial=JSON.stringify(s);
    const previous=s.cars.map(c=>c.distance);
    result.stages[stage]++;
    result.vehicles[vehicle]++;
    commands.update(JSON.stringify({stage,vehicle,mode}));
    function checkpoint(){
      verify(s,track);
      assert.deepEqual(replay,s);
      states.update(JSON.stringify(s));
      result.checkpoints++;
    }
    checkpoint();
    for(const invalid of [null,{steer:1.001},{brake:0},{throttle:null},{speed:60},{gear:2}]){
      refuse(s,invalid);
      result.rejected++;
    }
    let cmd,copy,remaining=0;
    while(s.phase==='racing'){
      if(remaining===0){
        [cmd,remaining]=decision(s,cycle,pick);
        const packet=JSON.stringify([cmd,remaining]);
        commands.update(packet);
        copy=JSON.parse(packet)[0];
        result.decisions++;
      }
      const tick=s.tick;
      assert.ok(tick<LIMIT);
      const timed=mode==='series'&&stage>=8&&tick%6===0&&s.cars.every(c=>!c.finished);
      const pack=timed&&s.cars[s.order[0]].distance-s.cars[s.order[3]].distance<=25;
      const t=timed?performance.now():0;
      const accepted=step(s,cmd);
      if(timed){
        const ms=performance.now()-t;
        all.push(ms);
        if(pack)close.push(ms);
      }
      assert.equal(accepted,true);
      assert.equal(s.tick,tick+1);
      assert.ok(step(replay,copy));
      motion(s,replay,previous,peak);
      remaining--;
      if(s.cars[0].brake)result.brakingTicks++;
      if(s.event)result.events[s.event]=(result.events[s.event]||0)+1;
      if(s.tick%HZ===0||s.phase!=='racing')checkpoint();
      if(s.tick%300===0)sample(sampledPeak);
    }
    const qualified=mode==='trial'?s.tick<=track.trial*HZ:s.place<=3;
    assert.equal(s.phase,s.cars[0].finished&&qualified?'won':'lost');
    if(!s.cars[0].finished){
      assert.equal(s.tick,LIMIT);
      assert.equal(s.note,'Out of time');
      result.expired++;
      result[mode].expired++;
    }else assert.equal(s.splits.length,6);
    peak.tick=Math.max(peak.tick,s.tick);
    result.contacts+=s.cars[0].contacts;
    result[s.phase]++;
    result[mode][s.phase]++;
    result.ticksPerPass+=s.tick;
    for(const settled of [s,replay]){
      refuse(settled,{});
      refuse(settled,{throttle:true});
      result.rejected+=2;
    }
    assert.equal(JSON.stringify(fresh()),initial);
    result.matched++;
  }
  assert.equal(result.matched,1000);
  for(const {won,lost,expired} of [result.trial,result.series]){
    assert.equal(won+lost,500);
    assert.ok(won>0&&expired>0&&expired<lost);
  }
  assert.equal(result.rejected,10000);
  assert.deepEqual(result.vehicles,[250,250,250,250]);
  assert.ok(result.contacts>0&&result.brakingTicks>0);
  for(const kind of ['shift','draft','pass','hit','split','lap','won','lost'])
    assert.ok(result.events[kind]>0,kind);
  return {...result,peak,commandSHA256:commands.digest('hex'),stateSHA256:states.digest('hex'),
    dense:{stages:[8,9],pairs:100,periodTicks:6,stepMs:percentiles(all),packMs:percentiles(close)},
    wallMs:performance.now()-start,processBytes:{before,sampledPeak,after:memory(),samplePeriodTicks:300}};
}

console.log(JSON.stringify({runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS},null,2));
