// SPDX-License-Identifier: Apache-2.0
// Run from the repository root with Node or Bun. Two independent fresh
// deployments per pair. Only admitted control records affect either rig.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGame,step,HZ} from '../src/game.js';
import {KITS,MISSIONS,CELL,SIDE} from '../src/missions.js';
import {playRoute} from '../../tests/titan-plan.mjs';

const seed=0x54494445;
const digest=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
const fields=['drive','turn','twist','nav','track','pulse','ward','sprint','vent','link','center'];
const zones=['left','right','legs','hull'];
function random(){
  let n=seed;
  return size=>{
    n^=n<<13;n^=n>>>17;n^=n<<5;
    return (n>>>0)%size;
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
function percentiles(series){
  assert.ok(series.length);
  series.sort((a,b)=>a-b);
  const p=n=>series[Math.ceil(n*series.length)-1];
  return {count:series.length,p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)};
}

function plan(stage,kit){
  const {s,inputs}=playRoute(stage,kit);
  assert.equal(s.phase,'won');
  assert.equal(s.kit,kit);
  assert.equal(inputs.length,s.tick);
  const {tick,score,kills,done}=s;
  return {inputs,receipt:{name:MISSIONS[stage].name,kit,tick,hull:s.p.hull,done,score,kills,
    inputSHA256:digest(inputs),stateSHA256:digest(s)}};
}

// Every mission and kit gets its reference run, a stationary run,
// delays at launch, dropped controls, interruptions and manual drives.
function pilot(cycle,inputs,pick){
  const delay=cycle>=2&&cycle<7?1+pick(2*HZ):0;
  const rest={};
  let change=pick(HZ),swap=false,held=rest;
  return tick=>{
    if(cycle===1)return rest;
    const plan=inputs[tick-delay]??rest;
    if(cycle<7)return plan;
    if(cycle<13)return pick(30)?plan:rest;
    if(tick===change){
      change+=4+pick(2*HZ);
      swap=cycle>=20||!pick(7);
      if(!swap)return plan;
      held={drive:(pick(17)-8)/8,turn:(pick(17)-8)/8,twist:(pick(17)-8)/8,
        center:!pick(4),nav:!pick(3),track:!pick(2),pulse:!pick(2),ward:!pick(3),
        sprint:!pick(2),link:!pick(4)};
      if(!pick(4))return {...held,vent:true};
    }
    return swap?held:plan;
  };
}

function refuse(s,cmd){
  const before=JSON.stringify(s);
  assert.equal(step(s,cmd),false);
  assert.equal(JSON.stringify(s),before);
}
function observe(s,peak){
  const p=s.p;
  assert.ok(s.foes.length<=12&&s.bolts.length<=48&&s.effects.length<=32&&s.path.length<=225);
  assert.ok(p.speed>=-9&&p.speed<=22&&Math.abs(p.twist)<=1.92&&Math.abs(p.yaw)<=3.141593);
  assert.ok(p.heat>=0&&p.heat<=100&&p.energy>=0&&p.energy<=100);
  for(const k of zones)assert.ok(Number.isInteger(p[k])&&p[k]>=0&&p[k]<=100);
  peak.tick=Math.max(peak.tick,s.tick);
  peak.speed=Math.max(peak.speed,p.speed);
  peak.reverse=Math.min(peak.reverse,p.speed);
  peak.foes=Math.max(peak.foes,s.foes.length);
  peak.bolts=Math.max(peak.bolts,s.bolts.length);
  peak.effects=Math.max(peak.effects,s.effects.length);
  peak.path=Math.max(peak.path,s.path.length);
  peak.heat=Math.max(peak.heat,p.heat);
  peak.kills=Math.max(peak.kills,s.kills);
  peak.score=Math.max(peak.score,s.score);
}

function checkState(s,mission){
  const p=s.p;
  assert.ok(Number.isInteger(s.tick)&&s.tick>=0&&s.tick<=mission.limit&&s.limit===mission.limit&&s.limit<=4200);
  assert.ok(Number.isInteger(s.score)&&s.score>=0&&s.score<=99999);
  assert.equal(s.done,s.goal);
  assert.ok(s.done>=0&&s.done<=mission.tasks.length);
  assert.equal(s.goals.length,mission.tasks.length);
  assert.equal(s.foes.length,mission.bots.length);
  assert.ok(s.target===-1||s.foes[s.target].hp>0);
  for(const [i,g] of s.goals.entries()){
    assert.ok(Number.isInteger(g.progress)&&g.progress>=0&&g.progress<=g.need);
    assert.equal(g.kind,mission.tasks[i].kind);
    assert.equal(g.progress===g.need,i<s.done);
    if(i>s.done)assert.equal(g.progress,0);
    if(g.kind==='core'&&g.progress)assert.equal(s.foes[g.guard].hp,0);
  }
  assert.equal(s.crew,mission.tasks.slice(0,s.done).filter(g=>g.kind==='rescue').length);
  const span=CELL*SIDE;
  for(const a of [p,...s.foes]){
    assert.ok(a.x>0&&a.z>0&&a.x<span&&a.z<span);
    assert.ok(Number.isFinite(a.yaw)&&a.gait>=0&&a.gait<=6.283186);
    // Match the 3.8 m stance with a small margin for coordinate rounding.
    for(const b of s.blocks){
      assert.ok(Math.abs(a.x-b.x)>=b.w/2+3.79999||Math.abs(a.z-b.z)>=b.d/2+3.79999);
    }
  }
  for(const f of s.foes)assert.ok(Number.isInteger(f.hp)&&f.hp>=0&&f.hp<=f.max);
  for(const [x,z] of s.path)assert.ok(x>0&&z>0&&x<span&&z<span);
  for(const b of s.bolts)assert.ok([b.x,b.z,b.dx,b.dz].every(Number.isFinite)&&b.life>0&&b.life<=44);
  for(const e of s.effects)assert.ok(e.life>0&&e.life<=1&&e.from.every(Number.isFinite)&&e.to.every(Number.isFinite));
  const down=s.foes.filter(f=>!f.hp);
  assert.equal(s.kills,down.length);
  const tech=down.reduce((sum,f)=>sum+(f.kind==='colossus'?500:180),0);
  const bonus=s.phase==='won'?s.limit-s.tick+p.hull*5+p.left+p.right+p.legs:0;
  assert.equal(s.score,s.done*400+s.salvage.filter(c=>c.used).length*100+tech+bonus);
  if(s.phase==='won')assert.ok(s.done===s.goals.length&&p.hull>0);
  if(s.phase==='lost')assert.ok(!p.hull||s.tick===s.limit);
}

function stability(){
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const pick=random(),commands=createHash('sha256'),states=createHash('sha256');
  const plans=KITS.map((_,kit)=>MISSIONS.map((_,stage)=>plan(stage,kit)));
  const controls=Object.fromEntries(fields.map(k=>[k,0]));
  const peak={tick:0,speed:0,reverse:0,foes:0,bolts:0,effects:0,path:0,heat:0,kills:0,score:0};
  const samples=[],busy=[];
  const result={seed,matched:0,won:0,lost:0,checkpoints:0,ticksPerPass:0,rejected:0,
    stages:Array(10).fill(0),kits:[0,0,0],kitWins:KITS.map(()=>Array(10).fill(0)),
    losses:{hull:0,tide:0},terrain:{water:0,slag:0,salt:0},contact:0,hot:0,controls};
  for(let i=0;i<1000;i++){
    const stage=i%10,round=Math.floor(i/10),kit=(round+stage)%3,cycle=Math.floor(round/3);
    const mission=MISSIONS[stage],{inputs,receipt}=plans[kit][stage];
    const input=pilot(cycle,inputs,pick);
    const s=createGame(stage,kit),twin=createGame(stage,kit),initial=JSON.stringify(s);
    commands.update(JSON.stringify({stage,kit,cycle}));
    result.stages[stage]++;
    result.kits[kit]++;
    function checkpoint(){
      checkState(s,mission);
      assert.deepEqual(twin,s);
      states.update(JSON.stringify(s));
      result.checkpoints++;
    }
    checkpoint();
    for(const cmd of [null,{drive:1.01},{turn:NaN},{twist:false},{ward:1},{pulse:true,advance:true}]){
      refuse(s,cmd);
      result.rejected++;
    }
    while(s.phase==='playing'){
      const tick=s.tick;
      assert.ok(tick<s.limit);
      const cmd=input(tick),packet=JSON.stringify(cmd);
      commands.update(packet);
      for(const key in cmd)if(cmd[key])controls[key]++;
      const timed=stage>=8&&tick%5===0;
      const crowded=timed&&s.foes.filter(f=>f.hp>0).length>=7;
      const t=timed?performance.now():0;
      const ok=step(s,cmd);
      if(timed){
        const ms=performance.now()-t;
        samples.push(ms);
        if(crowded)busy.push(ms);
      }
      assert.ok(ok);
      assert.equal(s.tick,tick+1);
      assert.ok(step(twin,JSON.parse(packet)));
      observe(s,peak);
      result.terrain[s.surface]++;
      if(s.p.hot)result.hot++;
      if(s.contact)result.contact++;
      const p=s.p,twinP=twin.p;
      if(s.tick!==twin.tick||s.phase!==twin.phase||s.score!==twin.score||s.done!==twin.done||
         s.kills!==twin.kills||s.target!==twin.target||s.bolts.length!==twin.bolts.length||
         p.x!==twinP.x||p.z!==twinP.z||p.yaw!==twinP.yaw||p.twist!==twinP.twist||p.speed!==twinP.speed||
         p.hull!==twinP.hull||p.heat!==twinP.heat||p.energy!==twinP.energy)
        throw Error('Deployment mismatch at pair '+i+' tick '+s.tick);
      if(s.tick%HZ===0||s.phase!=='playing')checkpoint();
      if(s.tick%(10*HZ)===0)sample(sampledPeak);
    }
    assert.ok(['won','lost'].includes(s.phase));
    if(cycle===0)assert.equal(digest(s),receipt.stateSHA256);
    if(cycle===1)assert.equal(s.phase,'lost');
    result[s.phase]++;
    if(s.phase==='won')result.kitWins[kit][stage]++;
    else result.losses[s.p.hull?'tide':'hull']++;
    result.ticksPerPass+=s.tick;
    for(const state of [s,twin]){
      refuse(state,{});
      refuse(state,{drive:1,link:true,pulse:true});
      result.rejected+=2;
    }
    assert.equal(JSON.stringify(createGame(stage,kit)),initial);
    result.matched++;
  }
  assert.equal(result.matched,1000);
  assert.equal(result.won+result.lost,1000);
  assert.equal(result.rejected,10000);
  assert.ok(result.kitWins.flat().every(n=>n>0));
  assert.ok(Object.values(controls).every(n=>n>0));
  assert.equal(Object.values(result.terrain).reduce((a,b)=>a+b),result.ticksPerPass);
  return {...result,peak,routes:plans.map(rows=>rows.map(p=>p.receipt)),
    commandSHA256:commands.digest('hex'),stateSHA256:states.digest('hex'),
    dense:{stages:[8,9],pairs:200,periodTicks:5,stepMs:percentiles(samples),busyMs:percentiles(busy)},
    wallMs:performance.now()-start,processBytes:{before,sampledPeak,after:memory(),samplePeriodTicks:HZ*10}};
}
console.log(JSON.stringify({runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS},null,2));
