// SPDX-License-Identifier: Apache-2.0
// This optional gate drives two fresh ships exclusively through the public
// command and clock APIs. No state edits, UI clock or persistence.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGame,denied,order,step,COST,EFFECT_LIMIT} from '../src/game.js';
import {MISSIONS,HZ} from '../src/missions.js';
import {playRoute} from '../../tests/watch-plan.mjs';

const seed=0x54494445;
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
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

const ops=['course','hold','scan','ping','pulse','ward','patch','equal','lock','next','goal','plot','focus','select','track'];
function extra(pick,mission){
  const op=ops[pick(ops.length)];
  if(op==='plot')return {op,x:pick(961),y:pick(541)};
  if(op==='focus')return {op,id:pick(4)};
  if(op==='select')return {op,id:pick(mission.sites.length+1)};
  if(op==='track')return {op,id:pick(mission.foes.length)};
  return {op};
}

// One exact route and one idle watch per sector, then seeded departures,
// missed orders, interleaving and finally unrestricted command bursts.
function schedule(cycle,inputs,pick,mission){
  let index=0,next=pick(HZ);
  const delay=cycle<2?0:1+pick(5*HZ);
  return (tick,issue)=>{
    if(cycle===1)return;
    if(cycle<70){
      while(index<inputs.length&&inputs[index].tick+delay===tick){
        const {cmd}=inputs[index++];
        if(cycle<30||pick(6)!==0)issue(cmd);
      }
    }
    if(cycle>=50&&tick===next){
      const burst=cycle>=70?1+pick(4):1;
      for(let j=0;j<burst;j++)issue(extra(pick,mission));
      next=tick+1+pick(cycle>=70?2*HZ:7*HZ);
    }
  };
}
function observe(s,peak){
  assert.ok(s.log.length<=6&&s.effects.length<=EFFECT_LIMIT);
  assert.ok(s.charge>=0&&s.charge<=100&&s.ship.speed>=0&&s.ship.speed<=100);
  peak.effects=Math.max(peak.effects,s.effects.length);
  peak.speed=Math.max(peak.speed,s.ship.speed);
}
function checkState(s,mission,peak){
  observe(s,peak);
  assert.ok(Number.isInteger(s.tick)&&s.tick>=0&&s.tick<=s.limit);
  assert.ok(s.limit===mission.limit&&s.limit<=3600);
  assert.equal(s.power.length,4);
  assert.ok(s.power.every(v=>Number.isInteger(v)&&v>=1&&v<=4));
  assert.equal(s.power.reduce((a,b)=>a+b),8);
  assert.ok(s.foes.length===mission.foes.length&&s.foes.length<=10);
  assert.equal(s.sites.length,mission.sites.length+1);
  assert.ok(s.lock===-1||s.foes[s.lock]?.hp>0);
  assert.ok(s.target>=0&&s.target<s.sites.length&&s.course>=-2&&s.course<s.sites.length);
  assert.ok(s.effects.every(e=>e.life>0&&e.life<=1));
  assert.ok(s.field>=0&&s.field<=4*HZ&&s.cool.ward>=0&&s.cool.ward<=11*HZ);
  assert.ok(s.cool.patch>=0&&s.cool.patch<=10*HZ&&s.cool.pulse>=0&&s.cool.pulse<=21);
  assert.ok(s.goal>=0&&s.goal<s.sites.length);
  const {x,y,hull,shield,angle}=s.ship;
  assert.ok(x>=0&&x<=960&&y>=0&&y<=540&&Number.isFinite(angle));
  assert.ok(hull>=0&&hull<=100&&shield>=0&&shield<=100);
  let destroyed=0;
  for(const f of s.foes){
    assert.ok(f.hp>=0&&f.hp<=f.max&&Number.isFinite(f.x)&&Number.isFinite(f.y));
    if(f.hp===0)destroyed++;
  }
  assert.equal(destroyed,s.kills);
  const complete=s.sites.slice(0,-1).filter(site=>site.done);
  const count=kind=>complete.filter(site=>site.kind===kind).length;
  assert.equal(complete.length,s.goal+Number(s.phase==='won'));
  assert.equal(count('haven')+count('ark'),s.saved);
  assert.equal(count('wreck')-count('haven'),Number(s.tow));
  const bonus=s.phase==='won'?Math.floor(3*hull+5*(s.limit-s.tick)/HZ):0;
  assert.equal(s.score,200*complete.length+450*Number(s.sites.at(-1).done)+80*destroyed+bonus);
  peak.tick=Math.max(peak.tick,s.tick);
  peak.foes=Math.max(peak.foes,s.foes.length);
  peak.sites=Math.max(peak.sites,s.sites.length);
  peak.score=Math.max(peak.score,s.score);
}

function refuse(s,cmd){
  const before=JSON.stringify(s);
  assert.equal(order(s,cmd),false);
  assert.equal(JSON.stringify(s),before);
}
function route(stage){
  const {s,inputs}=playRoute(stage);
  assert.equal(s.phase,'won');
  assert.ok(inputs.length>0);
  for(const [i,{tick}] of inputs.entries())
    assert.ok(Number.isInteger(tick)&&tick>=(inputs[i-1]?.tick??0)&&tick<s.tick);
  const {tick,score,saved,kills}=s,{hull,shield}=s.ship;
  return {inputs,receipt:{name:MISSIONS[stage].name,tick,hull,shield,score,saved,kills,orders:inputs.length,
    inputSHA256:digest(inputs),stateSHA256:digest(s)}};
}

function stability(){
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const commands=createHash('sha256'),states=createHash('sha256');
  const result={seed,matched:0,ticksPerPass:0,won:0,lost:0,checkpoints:0,accepted:0,declined:0,
    rejected:0,stages:MISSIONS.map(()=>0),wins:MISSIONS.map(()=>0),commands:{},losses:{}};
  const peak={tick:0,speed:0,foes:0,sites:0,score:0,effects:0};
  const samples=[],busy=[];
  assert.equal(MISSIONS.length,10);
  const plans=MISSIONS.map((_,stage)=>route(stage));
  for(let i=0;i<1000;i++){
    const cycle=Math.floor(i/10),stage=i%10,mission=MISSIONS[stage];
    const {inputs,receipt}=plans[stage];
    const dispatch=schedule(cycle,inputs,random(seed+i),mission);
    const s=createGame(stage),replay=createGame(stage),initial=JSON.stringify(s);
    result.stages[stage]++;
    commands.update(JSON.stringify({stage,cycle}));
    function checkpoint(){
      checkState(s,mission,peak);
      assert.deepEqual(replay,s);
      states.update(JSON.stringify(s));
      result.checkpoints++;
    }
    checkpoint();
    for(const invalid of [null,{op:'bogus'},{op:'focus',id:4},{op:'hold',extra:1},
      {op:'plot',x:961,y:1},{op:'plot',x:0,y:1.5}]){
      refuse(s,invalid);
      result.rejected++;
    }
    function issue(cmd){
      const tick=s.tick, charge=s.charge, packet=JSON.stringify({tick,cmd});
      commands.update(packet);
      const reason=denied(s,cmd);
      const ok=order(s,cmd);
      assert.equal(ok,!reason);
      if(!ok)assert.deepEqual(s,replay);
      assert.equal(order(replay,JSON.parse(packet).cmd),ok);
      assert.equal(s.tick,tick);
      if(ok){
        const expected=cmd.op==='ping'?100:Math.round((charge-(COST[cmd.op]??0))*1000)/1000;
        assert.equal(s.charge,expected);
        observe(s,peak);
        result.accepted++;
        result.commands[cmd.op]=(result.commands[cmd.op]??0)+1;
      }else result.declined++;
    }
    while(s.phase==='playing'){
      const tick=s.tick;
      assert.ok(tick<s.limit);
      dispatch(tick,issue);
      // Measure one simulation tick in five on the two final maps.
      // Keep the seven-to-ten living contact sample separate.
      const timed=stage>=8&&tick%5===0;
      const crowded=timed&&s.foes.filter(f=>f.hp>0).length>=7;
      const t=timed?performance.now():0;
      const ok=step(s);
      if(timed){
        const ms=performance.now()-t;
        samples.push(ms);
        if(crowded)busy.push(ms);
      }
      assert.ok(ok);
      assert.equal(s.tick,tick+1);
      assert.ok(step(replay));
      observe(s,peak);
      const a=s.ship,b=replay.ship;
      if(a.x!==b.x||a.y!==b.y||a.speed!==b.speed||a.angle!==b.angle||
         a.hull!==b.hull||a.shield!==b.shield||s.charge!==replay.charge||s.goal!==replay.goal||
         s.phase!==replay.phase)throw Error('Ship mismatch at pair '+i+' tick '+s.tick);
      for(let j=0;j<s.foes.length;j++){
        const f=s.foes[j],other=replay.foes[j];
        if(f.x!==other.x||f.y!==other.y||f.angle!==other.angle||f.hp!==other.hp)
          throw Error('Drone mismatch at pair '+i+' tick '+s.tick);
      }
      if(s.tick%HZ===0||s.phase!=='playing')checkpoint();
      if(s.tick%(HZ*10)===0)sample(sampledPeak);
    }
    assert.ok(['won','lost'].includes(s.phase));
    if(cycle===0)assert.equal(digest(s),receipt.stateSHA256);
    if(cycle===1)assert.equal(s.phase,'lost');
    if(s.phase==='won'){
      assert.ok(s.ship.hull>0);
      result.wins[stage]++;
    }else result.losses[s.note]=(result.losses[s.note]??0)+1;
    result[s.phase]++;
    result.ticksPerPass+=s.tick;
    for(const settled of [s,replay]){
      const final=JSON.stringify(settled);
      refuse(settled,{op:'course'});
      assert.equal(step(settled),false);
      assert.equal(JSON.stringify(settled),final);
      result.rejected+=2;
    }
    assert.equal(JSON.stringify(createGame(stage)),initial);
    result.matched++;
  }
  assert.equal(result.matched,1000);
  assert.equal(result.won+result.lost,1000);
  assert.ok(result.wins.every(n=>n>0&&n<100));
  assert.equal(result.rejected,10000);
  assert.ok(result.declined>0);
  assert.ok(ops.every(op=>result.commands[op]>0));
  return {...result,peak,routes:plans.map(p=>p.receipt),
    commandSHA256:commands.digest('hex'),stateSHA256:states.digest('hex'),
    dense:{stages:[8,9],pairs:200,periodTicks:5,stepMs:percentiles(samples),busyMs:percentiles(busy)},
    wallMs:performance.now()-start,processBytes:{before,sampledPeak,after:memory(),samplePeriodTicks:HZ*10}};
}
console.log(JSON.stringify({runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS},null,2));
