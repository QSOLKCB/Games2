// SPDX-License-Identifier: Apache-2.0
// Separate from routine CI. Compare each basin against a fresh copy
// consuming only JSON input. No movement or contacts are injected.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGame,step,weather,sheltered} from '../src/game.js';
import {MISSIONS,HZ} from '../src/missions.js';
import {radius,ground} from '../src/world.js';
import {playRoute} from '../../tests/wastes-plan.mjs';

const seed=0x5241494e;
const digest=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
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

function plan(stage){
  const {s,inputs}=playRoute(stage);
  assert.equal(s.phase,'won');
  assert.equal(inputs.length,s.tick);
  const {tick,score,hp,restored,kills,scans,seeds}=s;
  return {inputs,receipt:{name:MISSIONS[stage].name,tick,score,hp,restored,kills,scans,seeds,
    inputSHA256:digest(inputs),stateSHA256:digest(s)}};
}
function bounded(n,top){
  assert.ok(Number.isInteger(n)&&n>=0&&n<=top);
}

const altitude={tower:3,mirror:3,kite:6,titan:5};
const speed={tower:1.5,mirror:1.65,kite:1.35,titan:1.6};
function checkState(s){
  const m=MISSIONS[s.stage];
  assert.equal(s.width,m.width);
  assert.equal(s.depth,m.depth);
  assert.equal(s.limit,m.limit);
  bounded(s.limit,4800);
  bounded(s.tick,s.limit);
  bounded(s.score,99999);
  bounded(s.scan,140);
  bounded(s.pulseWait,180);
  assert.equal(s.scan,Math.max(0,s.pulseWait-40));
  bounded(s.shield,60);
  bounded(s.fireWait,4);
  bounded(s.scans,Math.ceil(s.tick/180));
  bounded(s.guards,Math.ceil(s.tick/60));
  assert.deepEqual(s.ruins,m.ruins);
  assert.equal(s.quota,m.sites.length);
  assert.equal(s.sites.length,s.quota);
  assert.equal(s.sites.filter(a=>a.online).length,s.restored);
  for(const [i,a] of s.sites.entries()){
    assert.equal(a.id,i);
    assert.equal(a.x,m.sites[i].x);
    assert.equal(a.z,m.sites[i].z);
    bounded(a.progress,40);
    assert.equal(a.progress===40,a.online);
    if(a.progress){
      assert.ok(s.enemies.every(e=>e.site!==i));
      if(!a.online&&s.hp)assert.ok(Math.hypot(a.x-s.x,a.z-s.z)<=7);
    }
  }
  assert.equal(sheltered(s),s.sites.some(a=>a.online&&(s.x-a.x)**2+(s.z-a.z)**2<=196));
  assert.equal(new Set(s.enemies.map(e=>e.id)).size,s.enemies.length);
  for(const e of s.enemies){
    const home=m.guards[e.id];
    assert.equal(e.kind,home.kind);
    assert.equal(e.site,home.site);
    const drift=Math.hypot(e.x-home.x,e.z-home.z);
    assert.ok(Math.abs(drift-(e.kind==='kite'?4:0))<1e-7);
    assert.ok(Math.abs(e.y-ground(s.stage,e.x,e.z)-altitude[e.kind])<1e-7);
    assert.ok(Math.abs(e.yaw)<=Math.PI+1e-7);
    bounded(e.hp,e.max);
    bounded(e.cool,56);
    assert.ok(e.hp&&e.cool);
    bounded(e.flash,3);
  }
  for(const b of s.bolts){
    assert.ok(b.x>=0&&b.x<=s.width&&b.z>=0&&b.z<=s.depth);
    assert.ok(b.y>=ground(s.stage,b.x,b.z)-1e-7);
    assert.ok(Math.abs(Math.hypot(b.vx,b.vy,b.vz)-speed[b.kind])<1e-7);
    bounded(b.life,80);
    assert.ok(b.life);
  }
  if(s.shot){
    const {x,y,z,life}=s.shot;
    assert.ok(Number.isFinite(y)&&x>=0&&x<=s.width&&z>=0&&z<=s.depth);
    bounded(life,3);
    assert.ok(life);
  }
  if(s.phase==='won'){
    assert.ok(s.restored===s.quota&&s.hp&&Math.hypot(s.x-m.exit.x,s.z-m.exit.z)<=7);
    assert.equal(s.score,1000*(1+s.stage)+8*s.hp+2*s.energy+m.limit-s.tick+500*s.restored+100*s.kills+350*s.seeds);
  }else{
    assert.equal(s.score,0);
    assert.equal(s.phase,!s.hp||s.tick===s.limit?'lost':'playing');
  }
}

function explore(send,s,pick){
  const axis=()=>pick(4)?(pick(17)-8)/8:0;
  const duration=5*HZ+pick(7*HZ+1);
  while(s.phase==='playing'&&s.tick<duration){
    const cmd={drive:axis(),strafe:axis(),turn:axis(),map:!pick(8),fire:!!pick(3),boost:!pick(3)};
    const end=Math.min(duration,s.tick+3+pick(16));
    send({...cmd,scan:!pick(6),guard:!pick(8)});
    while(s.phase==='playing'&&s.tick<end)send(cmd);
  }
}

function stability(){
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const pick=random(),commands=createHash('sha256'),states=createHash('sha256');
  const plans=MISSIONS.map((_,stage)=>plan(stage));
  const controls={drive:0,strafe:0,turn:0,map:0,fire:0,scan:0,guard:0,boost:0,idle:0};
  const samples=[],busy=[],final=[],storm=[];
  const peak={tick:0,score:0,kills:0,enemies:0,bolts:0,ruins:0,sites:0};
  const result={seed,matched:0,won:0,lost:0,active:0,checkpoints:0,ticksPerPass:0,rejected:0,
    damageLosses:0,deadlineLosses:0,hits:0,boosted:0,overheats:0,stormTicks:0,shelterTicks:0,
    guardedTicks:0,restored:0,seeds:0,scans:0,guards:0,stages:Array(10).fill(0),controls};

  for(let i=0;i<1000;i++){
    const stage=i%10,cycle=Math.floor(i/10),{inputs,receipt}=plans[stage];
    const m=MISSIONS[stage],s=createGame(stage),twin=createGame(stage),initial=JSON.stringify(s);
    assert.notEqual(s.enemies,twin.enemies);
    commands.update(JSON.stringify({stage,cycle}));
    result.stages[stage]++;
    function checkpoint(){
      assert.deepEqual(s,twin);
      checkState(s);
      states.update(JSON.stringify(s));
      result.checkpoints++;
    }
    function send(cmd){
      const wire=JSON.stringify(cmd),{tick,x,z,hp,energy,guards,seeds,hot}=s;
      commands.update(wire);
      let idle=true;
      for(const k in cmd)if(cmd[k]){controls[k]++;idle=false;}
      if(idle)controls.idle++;
      const t=stage>=8?performance.now():0;
      step(s,cmd);
      const elapsed=stage>=8?performance.now()-t:0;
      step(twin,JSON.parse(wire));
      assert.equal(s.tick,tick+1);
      assert.ok(s.tick<=m.limit);
      assert.ok(s.x>=radius&&s.z>=radius&&s.x<=m.width-radius&&s.z<=m.depth-radius);
      assert.ok(Math.hypot(s.x-x,s.z-z)<=(s.boosted?20:10)/HZ+1e-6);
      assert.ok(Math.abs(s.y-ground(stage,s.x,s.z)-2.5)<1e-7);
      assert.ok(Math.abs(s.yaw)<=Math.PI+1e-7);
      for(const r of s.ruins)
        assert.ok(s.x+radius<=r.x+1e-6||s.x-radius>=r.x+r.w-1e-6||
          s.z+radius<=r.z+1e-6||s.z-radius>=r.z+r.d-1e-6);
      bounded(s.hp,100);
      bounded(s.energy,100);
      bounded(s.heat,100);
      const charge=energy-35*(s.guards-guards)-Number(s.boosted)+Number(!cmd.boost&&s.tick%2===0);
      assert.equal(s.energy,s.seeds===seeds?Math.min(100,charge):100);
      assert.equal(s.enemies.length+s.kills,m.guards.length);
      assert.equal(s.pads.length+s.seeds,m.pads.length);
      assert.ok(s.bolts.length<=64&&s.ruins.length<=15&&s.enemies.length<=13);
      for(const k of ['phase','tick','score','x','y','z','yaw','event','hp','heat','energy','kills','restored'])
        assert.equal(s[k],twin[k]);
      const {period,active,until}=weather(s);
      assert.equal(period,m.period);
      assert.equal(active,s.tick>=period&&s.tick%period<40);
      assert.equal(until,active?0:period-s.tick%period);
      if(stage>=8){
        samples.push(elapsed);
        if(s.bolts.length>=3)busy.push(elapsed);
        if(active)storm.push(elapsed);
        if(stage===9)final.push(elapsed);
      }
      if(active){
        result.stormTicks++;
        if(sheltered(s))result.shelterTicks++;
        if(s.shield)result.guardedTicks++;
      }
      if(s.boosted)result.boosted++;
      if(s.hot&&!hot)result.overheats++;
      if(s.hp<hp)result.hits++;
      for(const k of ['tick','score','kills'])peak[k]=Math.max(peak[k],s[k]);
      for(const k of ['enemies','bolts','ruins','sites'])peak[k]=Math.max(peak[k],s[k].length);
      result.ticksPerPass++;
      if(s.tick%50===0)checkpoint();
      if(result.ticksPerPass%512===0)sample(sampledPeak);
    }
    checkpoint();
    for(const invalid of [null,[],{turn:NaN},{drive:1.1},{strafe:-2},{scan:1},{fire:null},
      {boost:'true'},{guard:true,extra:0},{map:undefined}]){
      assert.throws(()=>step(s,invalid),TypeError);
      assert.equal(JSON.stringify(s),initial);
      result.rejected++;
    }

    if(cycle<10){
      for(const cmd of inputs)send(cmd);
      assert.equal(s.phase,'won');
      assert.equal(digest(s),receipt.stateSHA256);
    }else if(cycle<20){
      // Either leave the skimmer unattended or stop at the last
      // restored engine. Shelter excludes storms but not patrols.
      if(cycle>=15){
        for(const cmd of inputs){
          send(cmd);
          if(s.restored===s.quota)break;
        }
        assert.ok(sheltered(s));
      }
      while(s.phase==='playing')send({});
      assert.equal(s.phase,'lost');
    }else explore(send,s,pick);
    checkpoint();
    for(const k of ['scans','guards','seeds','restored'])result[k]+=s[k];
    if(s.phase==='playing')result.active++;
    else{
      result[s.phase]++;
      if(s.phase==='lost')result[s.hp?'deadlineLosses':'damageLosses']++;
      for(const cmd of [{},{scan:true,guard:true,drive:1,fire:true}]){
        assert.equal(step(s,cmd),s);
        assert.deepEqual(s,twin);
      }
    }
    assert.equal(JSON.stringify(createGame(stage)),initial);
    result.matched++;
  }
  assert.equal(result.matched,1000);
  assert.equal(result.won+result.lost+result.active,1000);
  assert.equal(result.rejected,10000);
  assert.ok(result.won>=100&&result.lost>=100);
  assert.ok(result.damageLosses>0&&result.deadlineLosses>0);
  assert.ok(result.shelterTicks>0&&result.guardedTicks>0&&result.hits>0&&result.overheats>0);
  assert.ok(Object.values(controls).every(n=>n>0));
  return {...result,peak,routes:plans.map(p=>p.receipt),
    commandSHA256:commands.digest('hex'),stateSHA256:states.digest('hex'),
    dense:{stages:[8,9],pairs:200,periodTicks:1,stepMs:percentiles(samples),
      busyMs:percentiles(busy),stormMs:percentiles(storm),finalMs:percentiles(final)},
    wallMs:performance.now()-start,processBytes:{before,sampledPeak,after:memory(),samplePeriodTicks:512}};
}
console.log(JSON.stringify({runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS},null,2));
