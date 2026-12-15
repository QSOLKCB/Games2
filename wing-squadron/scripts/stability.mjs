// SPDX-License-Identifier: Apache-2.0
// Standalone flight qualification. Use only the public controls, a fresh
// launch for each ship and an independent replay of the encoded inputs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGame,step} from '../src/game.js';
import {MISSIONS,HZ} from '../src/missions.js';
import {playRoute} from '../../tests/wing-plan.mjs';

const seed=0x534f4c53;
const digest=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
const buttons=['boost','brake','track','fire','next','wing','flare'];
function random(initial){
  let state=initial;
  return n=>{
    state^=state<<13;
    state^=state>>>17;
    state^=state<<5;
    return (state>>>0)%n;
  };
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
  const p=n=>samples[Math.ceil(n*samples.length)-1];
  return {count:samples.length,p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)};
}

function plan(stage,route){
  const {s,inputs}=playRoute(stage,route);
  assert.equal(s.phase,'won');
  assert.equal(s.route,route);
  assert.equal(inputs.length,s.tick);
  const {tick,score,kills}=s,{hull,shield}=s.ship;
  return {inputs,receipt:{name:MISSIONS[stage].name,route,tick,hull,shield,convoy:s.convoy.hp,score,kills,
    inputSHA256:digest(inputs),stateSHA256:digest(s)}};
}

// Fifty pairs start from each of the twenty reference flights. After
// an exact replay and an idle run, vary the pilot's timing, drop inputs,
// interrupt with manual turns, then fly wholly independent stick paths.
function pilot(cycle,inputs,pick){
  const delay=cycle<2||cycle>=10?0:1+pick(2*HZ);
  let change=pick(HZ),held={};
  return tick=>{
    const cmd=inputs[tick-delay]??{};
    if(cycle===1)return {};
    if(cycle<10)return cmd;
    if(cycle<20)return pick(25)?cmd:{};
    if(tick===change){
      const boost=!pick(3);
      held={yaw:(pick(17)-8)/8,pitch:(pick(17)-8)/8,boost,brake:!boost&&!pick(4),
        track:!pick(2),fire:!!pick(4)};
      change=tick+3+pick(2*HZ);
      return {...held,next:!pick(3),wing:!pick(3),flare:!pick(4)};
    }
    if(cycle<30)return change-tick>HZ?held:cmd;
    return held;
  };
}

function refuse(s,cmd){
  const before=JSON.stringify(s);
  assert.equal(step(s,cmd),false);
  assert.equal(JSON.stringify(s),before);
}
function vector(v,n=3){
  assert.equal(v.length,n);
  for(const x of v)assert.ok(Number.isFinite(x));
}
function observe(s,peak){
  const p=s.ship;
  assert.ok(p.hull>=0&&p.hull<=100&&p.shield>=0&&p.shield<=100&&p.heat>=0&&p.heat<=100);
  assert.ok(s.bolts.length<=64&&s.effects.length<=48&&s.foes.length<=9&&s.gates.length<=2);
  assert.equal(s.friends.length,2);
  assert.ok(p.charge>=0&&p.charge<=100&&Math.abs(p.bank)<=1);
  const speed=Math.hypot(...p.velocity);
  assert.ok(speed<=225.001);
  peak.speed=Math.max(peak.speed,speed);
  peak.tick=Math.max(peak.tick,s.tick);
  peak.foes=Math.max(peak.foes,s.foes.length);
  peak.bolts=Math.max(peak.bolts,s.bolts.length);
  peak.effects=Math.max(peak.effects,s.effects.length);
  peak.heat=Math.max(peak.heat,p.heat);
  peak.kills=Math.max(peak.kills,s.kills);
}
function checkState(s,mission){
  const p=s.ship;
  assert.ok(Number.isInteger(s.tick)&&s.tick>=0&&s.tick<=mission.limit&&s.limit===mission.limit&&s.limit<=4500);
  assert.ok(Number.isInteger(s.score)&&s.score>=0&&Number.isInteger(s.kills)&&s.kills>=0);
  assert.ok(['scramble','fork','strike'].includes(s.leg));
  assert.ok(s.leg==='strike'?s.route===0||s.route===1:s.route===-1);
  vector(p.position);vector(p.velocity);vector(p.orientation,4);
  assert.ok(Math.abs(Math.hypot(...p.orientation)-1)<.00001);
  assert.ok(Number.isFinite(p.bank));
  const targets=s.leg==='fork'?s.gates:s.foes.filter(a=>a.hp>0);
  assert.ok(targets.length?targets.some(a=>a.id===s.target):s.target===-1);
  assert.equal(s.gates.length,s.leg==='fork'?2:0);
  for(const body of [...s.foes,...s.friends,s.convoy]){
    vector(body.position);
    assert.ok(body.hp>=0&&body.hp<=body.max);
  }
  for(const gate of s.gates)vector(gate.position);
  for(const bolt of s.bolts){
    vector(bolt.position);
    vector(bolt.dir);
    assert.ok(bolt.life>0&&bolt.life<=90);
  }
  for(const e of s.effects){
    vector(e.from);vector(e.to);
    assert.ok(e.life>0&&e.life<=1);
  }
  const prior=s.leg==='strike'?mission.scramble:'';
  const destroyed=s.foes.filter(a=>a.hp===0);
  const carriers=destroyed.filter(a=>a.kind==='citadel').length+Array.from(prior).filter(k=>k==='C').length;
  assert.equal(s.kills,prior.length+destroyed.length);
  const bonus=s.phase==='won'?Math.floor((s.limit-s.tick)/3)+p.hull+s.convoy.hp+
    150*s.friends.filter(a=>a.hp>0).length:0;
  assert.equal(s.score,150*s.kills+600*carriers+bonus);
  if(s.phase==='won'){
    assert.ok(p.hull>0&&s.convoy.hp>0&&s.leg==='strike');
    assert.equal(s.kills,mission.scramble.length+mission.routes[s.route].group.length);
  }
}

function stability(){
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const commands=createHash('sha256'),states=createHash('sha256');
  const plans=[0,1].map(route=>MISSIONS.map((_,stage)=>plan(stage,route)));
  const controls=Object.fromEntries(['yaw','pitch',...buttons].map(k=>[k,0]));
  const flights=['scramble','fork','strike'];
  const result={seed,matched:0,won:0,lost:0,checkpoints:0,ticksPerPass:0,rejected:0,
    stages:MISSIONS.map(()=>0),losses:{},routeWins:[MISSIONS.map(()=>0),MISSIONS.map(()=>0)],
    legs:Object.fromEntries(flights.map(k=>[k,0])),controls};
  const peak={tick:0,speed:0,foes:0,bolts:0,effects:0,heat:0,kills:0};
  const samples=[],busy=[];
  assert.equal(MISSIONS.length,10);
  for(let i=0;i<1000;i++){
    const stage=i%10,route=Math.floor(i/10)%2,cycle=Math.floor(i/20),mission=MISSIONS[stage];
    const {inputs,receipt}=plans[route][stage];
    const input=pilot(cycle,inputs,random(seed+i));
    const s=createGame(stage),twin=createGame(stage),initial=JSON.stringify(s);
    commands.update(JSON.stringify({stage,route,cycle}));
    result.stages[stage]++;
    function checkpoint(){
      checkState(s,mission);
      assert.deepEqual(twin,s);
      states.update(JSON.stringify(s));
      result.checkpoints++;
    }
    checkpoint();
    for(const cmd of [null,{pitch:-1.01},{yaw:NaN},{boost:1},{wing:'yes'},{track:false,x:0}]){
      refuse(s,cmd);
      result.rejected++;
    }
    while(s.phase==='playing'){
      const tick=s.tick;
      assert.ok(tick<s.limit);
      const cmd=input(tick),packet=JSON.stringify(cmd);
      commands.update(packet);
      for(const key in cmd)if(cmd[key])controls[key]++;
      result.legs[s.leg]++;
      const timed=stage>=8&&tick%5===0;
      const crowded=timed&&s.foes.filter(f=>f.hp>0).length>=6;
      const sampleStart=timed?performance.now():0;
      const ok=step(s,cmd);
      if(timed){
        const ms=performance.now()-sampleStart;
        samples.push(ms);
        if(crowded)busy.push(ms);
      }
      assert.ok(ok);
      assert.equal(s.tick,tick+1);
      assert.ok(step(twin,JSON.parse(packet)));
      observe(s,peak);
      const a=s.ship,b=twin.ship;
      if(s.tick!==twin.tick||s.phase!==twin.phase||s.leg!==twin.leg||s.route!==twin.route||
         s.kills!==twin.kills||s.score!==twin.score||a.orientation[3]!==b.orientation[3]||
         a.hull!==b.hull||a.shield!==b.shield||
         a.heat!==b.heat||s.convoy.hp!==twin.convoy.hp||s.bolts.length!==twin.bolts.length)
        throw Error('Flight mismatch at pair '+i+' tick '+s.tick);
      for(let j=0;j<3;j++)if(a.position[j]!==b.position[j]||a.velocity[j]!==b.velocity[j]||
        a.orientation[j]!==b.orientation[j])throw Error('Pose mismatch at pair '+i+' tick '+s.tick);
      if(s.tick%HZ===0||s.phase!=='playing')checkpoint();
      if(s.tick%(HZ*10)===0)sample(sampledPeak);
    }
    assert.ok(['won','lost'].includes(s.phase));
    if(cycle===0)assert.equal(digest(s),receipt.stateSHA256);
    if(cycle===1)assert.equal(s.phase,'lost');
    result[s.phase]++;
    if(s.phase==='won')result.routeWins[s.route][stage]++;
    else result.losses[s.reason]=(result.losses[s.reason]??0)+1;
    result.ticksPerPass+=s.tick;
    for(const state of [s,twin]){
      refuse(state,{});
      refuse(state,{fire:true,boost:true});
      result.rejected+=2;
    }
    assert.equal(JSON.stringify(createGame(stage)),initial);
    result.matched++;
  }
  assert.equal(result.matched,1000);
  assert.equal(result.won+result.lost,1000);
  assert.equal(result.rejected,10000);
  assert.ok(result.routeWins.flat().every(n=>n>0));
  assert.ok(Object.values(controls).every(n=>n>0));
  assert.equal(Object.values(result.legs).reduce((a,b)=>a+b),result.ticksPerPass);
  return {...result,peak,routes:plans.map(rows=>rows.map(p=>p.receipt)),
    commandSHA256:commands.digest('hex'),stateSHA256:states.digest('hex'),
    dense:{stages:[8,9],pairs:200,periodTicks:5,stepMs:percentiles(samples),busyMs:percentiles(busy)},
    wallMs:performance.now()-start,processBytes:{before,sampledPeak,after:memory(),samplePeriodTicks:HZ*10}};
}
console.log(JSON.stringify({runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS},null,2));
