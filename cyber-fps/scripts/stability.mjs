// SPDX-License-Identifier: Apache-2.0
// Separate from routine CI. Compare each district against a fresh copy
// consuming only JSON input. No movement or contacts are injected.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGame,step} from '../src/game.js';
import {MISSIONS,HZ} from '../src/missions.js';
import {radius} from '../src/world.js';
import {playRoute} from '../../tests/prism-plan.mjs';

const seed=0x50524953;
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
  const {tick,score,hp,collected,kills,shifts,lures}=s;
  return {inputs,receipt:{name:MISSIONS[stage].name,tick,score,hp,collected,kills,shifts,lures,
    inputSHA256:digest(inputs),stateSHA256:digest(s)}};
}
function bounded(n,top){
  assert.ok(Number.isInteger(n)&&n>=0&&n<=top);
}

function checkState(s){
  const m=MISSIONS[s.stage];
  assert.equal(s.width,m.width);
  assert.equal(s.depth,m.depth);
  assert.equal(s.limit,m.limit);
  bounded(s.limit,2900);
  bounded(s.tick,s.limit);
  bounded(s.score,99999);
  bounded(s.slow,60);
  bounded(s.fireWait,4);
  for(const k of ['lures','slows','shifts'])bounded(s[k],s.tick);
  assert.equal(s.channel,s.shifts%2?'gold':'mint');
  assert.deepEqual(s.walls,m.walls.filter(w=>w.kind!=='lock'||w.need>s.collected));
  assert.equal(s.ready,!s.nodes.length&&!s.enemies.some(e=>e.kind==='crown'));
  assert.equal(s.quota,m.nodes.length);
  assert.equal(new Set(s.nodes.map(n=>n.id)).size,s.nodes.length);
  for(const {progress,...n} of s.nodes){
    bounded(progress,14);
    assert.deepEqual({...n,progress:0},m.nodes[n.id-1]);
  }
  assert.equal(new Set(s.enemies.map(e=>e.id)).size,s.enemies.length);
  for(const e of s.enemies){
    const {kind,from,to}=m.patrols[e.id];
    assert.equal(e.kind,kind);
    for(const k of ['x','z'])assert.ok(e[k]>=Math.min(from[k],to[k])&&e[k]<=Math.max(from[k],to[k]));
    assert.ok(Number.isFinite(e.yaw)&&Math.abs(e.yaw)<=Math.PI+1e-7);
    bounded(e.hp,e.max);
    bounded(e.cool,48);
    assert.ok(e.hp&&e.cool);
    bounded(e.flash,3);
  }
  for(const b of s.bolts){
    assert.ok(b.x>=0&&b.x<=s.width&&b.z>=0&&b.z<=s.depth);
    const speed=Math.hypot(b.vx,b.vz);
    assert.ok(Math.abs(speed-(b.kind==='crown'?.43:.35))<1e-6);
    bounded(b.life,80);
    assert.ok(b.life);
  }
  for(const obj of [s.shot,s.decoy]){
    if(!obj)continue;
    assert.ok(Number.isFinite(obj.x)&&Number.isFinite(obj.z));
    bounded(obj.life,obj===s.shot?3:100);
    assert.ok(obj.life);
  }
  if(s.phase==='won'){
    assert.ok(s.ready&&s.hp&&Math.hypot(s.x-m.exit.x,s.z-m.exit.z)<=1.6);
    assert.equal(s.score,1000*(1+s.stage)+5*s.hp+2*s.energy+m.limit-s.tick+300*s.collected+75*s.enemies.length);
  }else{
    assert.equal(s.score,0);
    assert.equal(s.phase,!s.hp||s.tick===s.limit?'lost':'playing');
  }
}

// Vary stick vectors in short holds. Augments are single-tick presses.
function explore(send,s,pick){
  const axis=()=>pick(4)?(pick(17)-8)/8:0;
  const duration=5*HZ+pick(7*HZ+1);
  while(s.phase==='playing'&&s.tick<duration){
    const cmd={drive:axis(),strafe:axis(),turn:axis(),map:!pick(8),fire:!!pick(3)};
    const pulse={shift:!pick(5),lure:!pick(7),slow:!pick(9)};
    const end=Math.min(duration,s.tick+3+pick(16));
    send({...cmd,...pulse});
    while(s.phase==='playing'&&s.tick<end)send(cmd);
  }
}

function stability(){
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const pick=random(),commands=createHash('sha256'),states=createHash('sha256');
  const plans=MISSIONS.map((_,stage)=>plan(stage));
  const controls={drive:0,strafe:0,turn:0,map:0,fire:0,shift:0,lure:0,slow:0,idle:0};
  const samples=[],busy=[],final=[];
  const peak={tick:0,score:0,kills:0,enemies:0,bolts:0,walls:0};
  const result={seed,matched:0,won:0,lost:0,active:0,checkpoints:0,ticksPerPass:0,rejected:0,
    damageLosses:0,deadlineLosses:0,closed:0,heals:0,hits:0,shifts:0,lures:0,slows:0,
    stages:Array(10).fill(0),controls};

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
      const wire=JSON.stringify(cmd),{tick,x,z,hp,energy,lures,slows,shifts}=s;
      commands.update(wire);
      let idle=true;
      for(const k in cmd)if(cmd[k]){controls[k]++;idle=false;}
      if(idle)controls.idle++;
      const t=stage>=8?performance.now():0;
      step(s,cmd);
      if(stage>=8){
        const elapsed=performance.now()-t;
        samples.push(elapsed);
        if(s.bolts.length>=3)busy.push(elapsed);
        if(stage===9)final.push(elapsed);
      }
      step(twin,JSON.parse(wire));
      assert.equal(s.tick,tick+1);
      assert.ok(s.tick<=m.limit);
      assert.ok(s.x>=radius&&s.z>=radius&&s.x<=m.width-radius&&s.z<=m.depth-radius);
      assert.ok(Math.hypot(s.x-x,s.z-z)<=5/HZ+1e-6);
      assert.ok(Math.abs(s.yaw)<=Math.PI+1e-7);
      for(const w of s.walls)if(w.kind!==s.channel)
        assert.ok(s.x+radius<=w.x+1e-6||s.x-radius>=w.x+w.w-1e-6||
          s.z+radius<=w.z+1e-6||s.z-radius>=w.z+w.d-1e-6);
      bounded(s.hp,100);
      bounded(s.energy,100);
      assert.equal(s.energy,Math.min(100,energy+Number(s.tick%4===0))-30*(s.lures-lures)-50*(s.slows-slows));
      assert.equal(s.enemies.length+s.kills,m.patrols.length);
      assert.equal(s.nodes.length+s.collected,m.nodes.length);
      assert.ok(s.bolts.length<=64&&s.walls.length<=48&&s.enemies.length<=16);
      for(const k of ['phase','tick','score','x','z','yaw','event','hp','energy','channel','kills','collected'])
        assert.equal(s[k],twin[k]);
      if(cmd.shift&&s.shifts===shifts)result.closed++;
      if(s.hp>hp)result.heals++;
      if(s.hp<hp)result.hits++;
      for(const k of ['tick','score','kills'])peak[k]=Math.max(peak[k],s[k]);
      for(const k of ['enemies','bolts','walls'])peak[k]=Math.max(peak[k],s[k].length);
      result.ticksPerPass++;
      if(s.tick%50===0)checkpoint();
      if(result.ticksPerPass%512===0)sample(sampledPeak);
    }
    checkpoint();
    for(const invalid of [null,[],{turn:NaN},{drive:1.1},{strafe:-2},{shift:1},{fire:null},
      {slow:'true'},{lure:true,extra:0},{map:undefined}]){
      assert.throws(()=>step(s,invalid),TypeError);
      assert.equal(JSON.stringify(s),initial);
      result.rejected++;
    }

    if(cycle<10){
      for(const cmd of inputs)send(cmd);
      assert.equal(s.phase,'won');
      assert.equal(digest(s),receipt.stateSHA256);
    }else if(cycle<20){
      const cmd=cycle===10?{}:{turn:(cycle-15)/4,map:!!(cycle%2)};
      while(s.phase==='playing')send(cmd);
      assert.equal(s.phase,'lost');
    }else explore(send,s,pick);
    checkpoint();
    for(const k of ['shifts','lures','slows'])result[k]+=s[k];
    if(s.phase==='playing')result.active++;
    else{
      result[s.phase]++;
      if(s.phase==='lost')result[s.hp?'deadlineLosses':'damageLosses']++;
      for(const cmd of [{},{lure:true,shift:true,drive:1,fire:true}]){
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
  assert.ok(result.closed>0&&result.hits>0);
  assert.ok(Object.values(controls).every(n=>n>0));
  return {...result,peak,routes:plans.map(p=>p.receipt),
    commandSHA256:commands.digest('hex'),stateSHA256:states.digest('hex'),
    dense:{stages:[8,9],pairs:200,periodTicks:1,stepMs:percentiles(samples),
      busyMs:percentiles(busy),finalMs:percentiles(final)},
    wallMs:performance.now()-start,processBytes:{before,sampledPeak,after:memory(),samplePeriodTicks:512}};
}
console.log(JSON.stringify({runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS},null,2));
