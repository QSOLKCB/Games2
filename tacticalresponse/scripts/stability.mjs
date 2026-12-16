// SPDX-License-Identifier: Apache-2.0
// Separate from routine CI. Compare each trial against a fresh copy
// consuming only JSON input. No orders or recordings are injected.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGame,step} from '../src/game.js';
import {MISSIONS,HZ} from '../src/missions.js';
import {radius} from '../src/world.js';
import {playRoute} from '../../tests/entry-plan.mjs';

const seed=0x504950;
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
  const {tick,score,hp,films,calmed,orders,misses}=s;
  return {inputs,receipt:{name:MISSIONS[stage].name,tick,score,hp,films,calmed,orders,misses,
    inputSHA256:digest(inputs),stateSHA256:digest(s)}};
}
function bounded(n,top){
  assert.ok(Number.isInteger(n)&&n>=0&&n<=top);
}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const cell=(s,p)=>s.grid[Math.floor(p.z)][Math.floor(p.x)];

function checkState(s){
  const m=MISSIONS[s.stage];
  for(const k of ['width','depth','limit'])assert.equal(s[k],m[k]);
  bounded(s.limit,4000);
  bounded(s.tick,s.limit);
  bounded(s.score,99999);
  bounded(s.hurt,10);
  bounded(s.fireWait,5);
  bounded(s.notice,32);
  bounded(s.orders,2*s.tick);
  bounded(s.switches,s.tick);
  bounded(s.misses,s.casts);
  bounded(s.casts,Math.ceil(s.tick/5));
  assert.equal(s.tone,s.switches%2);
  assert.equal(s.quota,m.rooms.length);
  assert.equal(s.rooms.length,s.quota);
  assert.deepEqual(s.exit,m.exit);
  const rows=m.grid.map(row=>Array.from(row));
  for(const [i,room] of s.rooms.entries()){
    const {marks,door,seal}=m.rooms[i];
    assert.equal(room.id,i);
    assert.equal(room.done,i<s.films);
    assert.deepEqual(room.marks,marks);
    assert.deepEqual(room.door,door);
    assert.deepEqual(room.seal,seal);
    bounded(room.progress,HZ);
    assert.equal(room.progress===HZ,room.done);
    if(room.done&&door)rows[Math.floor(door.z)][Math.floor(door.x)]='.';
    if(!room.done&&room.progress){
      assert.equal(i,s.films);
      assert.ok(gap(s,seal)<=.65&&s.crew.every(d=>d.posted));
      assert.ok(s.cast.every(a=>a.room>i));
    }
  }
  assert.deepEqual(s.grid,rows.map(row=>row.join('')));
  assert.equal(new Set(s.cast.map(a=>a.id)).size,s.cast.length);
  for(const a of s.cast){
    const home=m.cast[a.id];
    assert.equal(a.kind,home.kind);
    assert.equal(a.room,home.room);
    assert.ok(a.room>=s.films);
    assert.ok(a.hp&&a.cool);
    bounded(a.hp,a.max);
    bounded(a.cool,125);
    bounded(a.flash,4);
    bounded(a.tone,1);
    if(a.room>s.films){
      assert.equal(a.hp,a.max);
      assert.equal(a.tone,home.tone);
      assert.equal(a.cool,95+a.id%4*10);
    }
    const moving=s.tick&&a.kind==='whirl'&&a.room===s.films&&a.cool!==95+a.id%4*10;
    const drift=gap(a,home);
    if(moving)assert.ok(Math.abs(drift-.38)<1e-7);
    else if(a.kind!=='whirl'||a.room>s.films)assert.equal(drift,0);
  }
  for(const [i,d] of s.crew.entries()){
    assert.equal(d.id,i);
    assert.ok(d.order==='post'||d.order==='follow');
    assert.equal(d.posted,d.order==='post'&&!d.path.length);
    for(const p of d.path)assert.equal(cell(s,p),'.');
    if(d.order==='post')assert.equal(gap(d.path.at(-1)??d,m.rooms[s.films].marks[i]),0);
    else assert.ok(d.path.length<=1);
  }
  if(s.shot){
    const {x,z,life,tone}=s.shot;
    assert.ok(life>0&&life<=4&&x>=0&&x<=m.width&&z>=0&&z<=m.depth);
    assert.equal(life,s.fireWait-1);
    bounded(tone,1);
  }
  if(s.phase==='won'){
    assert.ok(s.films===s.quota&&s.hp&&gap(s,m.exit)<=.72);
    assert.equal(s.score,1000*(1+s.stage)+500*s.films+150*s.calmed+6*s.hp+
      m.limit-s.tick+50*Math.max(0,10-s.misses));
  }else{
    assert.equal(s.score,0);
    assert.equal(s.phase,!s.hp||s.tick===s.limit?'lost':'playing');
  }
}

function explore(send,s,pick){
  const axis=()=>pick(4)?(pick(17)-8)/8:0;
  const duration=5*HZ+pick(7*HZ+1);
  while(s.phase==='playing'&&s.tick<duration){
    const cmd={drive:axis(),strafe:axis(),turn:axis(),map:!pick(8),fire:!pick(2)};
    const end=Math.min(duration,s.tick+3+pick(16));
    send({...cmd,pip:!pick(3),lune:!pick(3),swap:!pick(5)});
    while(s.phase==='playing'&&s.tick<end)send(cmd);
  }
}

function stability(){
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const pick=random(),commands=createHash('sha256'),states=createHash('sha256');
  const plans=MISSIONS.map((_,stage)=>plan(stage));
  const controls={drive:0,strafe:0,turn:0,map:0,fire:0,pip:0,lune:0,swap:0,idle:0};
  const samples=[],ordered=[],recorded=[],final=[];
  const peak={tick:0,score:0,calmed:0,cast:0,films:0,path:0,orders:0};
  const result={seed,matched:0,won:0,lost:0,active:0,checkpoints:0,ticksPerPass:0,rejected:0,
    focusLosses:0,deadlineLosses:0,films:0,calmed:0,orders:0,recalls:0,casts:0,misses:0,
    pairedTicks:0,switches:0,stages:Array(10).fill(0),controls};

  for(let i=0;i<1000;i++){
    const stage=i%10,cycle=Math.floor(i/10),{inputs,receipt}=plans[stage];
    const m=MISSIONS[stage],s=createGame(stage),twin=createGame(stage),initial=JSON.stringify(s);
    assert.notEqual(s.crew,twin.crew);
    commands.update(JSON.stringify({stage,cycle}));
    result.stages[stage]++;
    function checkpoint(){
      assert.deepEqual(s,twin);
      checkState(s);
      states.update(JSON.stringify(s));
      result.checkpoints++;
    }
    function send(cmd){
      const wire=JSON.stringify(cmd),{tick,x,z,films,orders,casts,fireWait,switches}=s;
      const crew=s.crew.map(d=>({x:d.x,z:d.z,order:d.order}));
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
      assert.ok(gap(s,{x,z})<=4/HZ+1e-6);
      assert.ok(Math.abs(s.yaw)<=Math.PI+1e-7);
      for(const dx of [-radius+1e-7,radius-1e-7])for(const dz of [-radius+1e-7,radius-1e-7])
        assert.equal(cell(s,{x:s.x+dx,z:s.z+dz}),'.');
      bounded(s.hp,100);
      bounded(s.films-films,1);
      assert.equal(s.crew.length,2);
      assert.equal(s.cast.length+s.calmed,m.cast.length);
      assert.equal(s.switches,switches+Number(!!cmd.swap));
      assert.equal(s.casts,casts+Number(!!cmd.fire&&fireWait<=1));
      const keys=[cmd.pip,cmd.lune];
      assert.equal(s.orders,orders+(films<s.quota?keys.filter(Boolean).length:0));
      for(const [j,d] of s.crew.entries()){
        assert.equal(cell(s,d),'.');
        assert.ok(gap(d,crew[j])<=.250001);
        assert.ok(d.path.length<=m.width*m.depth);
        peak.path=Math.max(peak.path,d.path.length);
        if(crew[j].order==='post'&&keys[j])result.recalls++;
        if(s.films!==films||s.films===s.quota){
          assert.equal(d.order,'follow');
          assert.equal(d.posted,false);
        }else{
          assert.equal(d.order==='post',(crew[j].order==='post')!==!!keys[j]);
          if(d.posted)assert.equal(gap(d,m.rooms[s.films].marks[j]),0);
        }
      }
      if(s.crew.every(d=>d.posted))result.pairedTicks++;
      for(const k of ['phase','tick','score','x','z','yaw','event','hp','films','calmed','orders','misses'])
        assert.equal(s[k],twin[k]);
      if(stage>=8){
        samples.push(elapsed);
        if(orders!==s.orders)ordered.push(elapsed);
        if(films!==s.films)recorded.push(elapsed);
        if(stage===9)final.push(elapsed);
      }
      for(const k of ['tick','score','calmed','films','orders'])peak[k]=Math.max(peak[k],s[k]);
      peak.cast=Math.max(peak.cast,s.cast.length);
      result.ticksPerPass++;
      if(s.tick%50===0||s.films!==films)checkpoint();
      if(result.ticksPerPass%512===0)sample(sampledPeak);
    }
    checkpoint();
    for(const invalid of [null,[],{turn:NaN},{drive:1.1},{strafe:-2},{pip:1},{fire:null},
      {lune:'true'},{swap:true,extra:0},{map:undefined}]){
      assert.throws(()=>step(s,invalid),TypeError);
      assert.equal(JSON.stringify(s),initial);
      result.rejected++;
    }

    if(cycle<10){
      for(const cmd of inputs)send(cmd);
      assert.equal(s.phase,'won');
      assert.equal(digest(s),receipt.stateSHA256);
    }else if(cycle<15){
      // Replay to the last film and wait at the seal instead of leaving.
      for(const cmd of inputs){
        send(cmd);
        if(s.films===s.quota)break;
      }
      while(s.phase==='playing')send({});
      assert.ok(s.phase==='lost'&&s.hp&&s.tick===s.limit);
    }else if(cycle<20){
      // Two unattended shows and three persistent casting errors per trial.
      const cmd=cycle<17?{}:{fire:true};
      while(s.phase==='playing')send(cmd);
      assert.equal(s.phase,'lost');
      if(cmd.fire)assert.ok(!s.hp&&s.misses>0&&s.tick<s.limit);
    }else explore(send,s,pick);
    checkpoint();
    for(const k of ['orders','casts','misses','switches','calmed','films'])result[k]+=s[k];
    if(s.phase==='playing')result.active++;
    else{
      result[s.phase]++;
      if(s.phase==='lost')result[s.hp?'deadlineLosses':'focusLosses']++;
      for(const cmd of [{},{pip:true,lune:true,drive:1,fire:true}]){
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
  assert.ok(result.won>=100&&result.focusLosses>=46&&result.deadlineLosses>=54);
  assert.ok(result.recalls>0&&result.pairedTicks>0&&result.casts>result.misses);
  assert.ok(Object.values(controls).every(n=>n>0));
  return {...result,peak,routes:plans.map(p=>p.receipt),
    commandSHA256:commands.digest('hex'),stateSHA256:states.digest('hex'),
    dense:{stages:[8,9],pairs:200,periodTicks:1,stepMs:percentiles(samples),
      orderMs:percentiles(ordered),recordMs:percentiles(recorded),finalMs:percentiles(final)},
    wallMs:performance.now()-start,processBytes:{before,sampledPeak,after:memory(),samplePeriodTicks:512}};
}
console.log(JSON.stringify({runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS},null,2));
