// SPDX-License-Identifier: Apache-2.0
// Separate from routine CI. Compare each keep against a fresh copy
// consuming only JSON input. No pickups or scores are injected.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGame,step} from '../src/game.js';
import {MISSIONS,HZ} from '../src/missions.js';
import {radius} from '../src/world.js';
import {playRoute} from '../../tests/rift-plan.mjs';

const seed=0x52494654;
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
  const {tick,score,hp,keys,kills,secrets,dashes}=s;
  return {inputs,receipt:{name:MISSIONS[stage].name,tick,score,hp,keys,kills,secrets,dashes,
    inputSHA256:digest(inputs),stateSHA256:digest(s)}};
}
function bounded(n,top){
  assert.ok(Number.isInteger(n)&&n>=0&&n<=top);
}
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const cell=(s,p)=>s.grid[Math.floor(p.z)]?.[Math.floor(p.x)];
const open=c=>c==='.'||c==='~';
const keeper=e=>e.kind==='idol'||e.kind==='titan';
const cost=[0,20,35];

function checkState(s){
  const m=MISSIONS[s.stage];
  for(const k of ['width','depth','limit','quota'])assert.equal(s[k],m[k]);
  bounded(s.limit,4800);
  bounded(s.tick,s.limit);
  bounded(s.score,99999);
  bounded(s.hurt,8);
  bounded(s.fireWait,15);
  bounded(s.notice,28);
  bounded(s.chain,60);
  bounded(s.cool,40);
  assert.equal(s.dash,Math.max(0,s.cool-35));
  bounded(s.dashes,Math.ceil(s.tick/40));
  bounded(s.switches,s.tick);
  bounded(s.hits,s.shots);
  bounded(s.shots,Math.ceil(s.tick/5));
  bounded(s.combo,s.best);
  bounded(s.best,s.kills);
  bounded(s.keys,s.quota);
  bounded(s.secrets,2);
  assert.deepEqual(s.exit,m.exit);
  let opened=0;
  for(const [z,row] of s.grid.entries()){
    if(row===m.grid[z])continue;
    assert.equal(row.length,m.width);
    for(let x=0;x<m.width;x++)if(row[x]!==m.grid[z][x]){
      assert.equal(m.grid[z][x],'R');
      assert.equal(row[x],'.');
      opened++;
    }
  }
  assert.ok(opened>=s.secrets&&opened<=2);
  const live=new Set(s.enemies.map(e=>e.id));
  assert.equal(live.size,s.enemies.length);
  for(const e of s.enemies){
    const home=m.enemies[e.id];
    assert.equal(e.kind,home.kind);
    assert.ok(open(cell(s,e))&&e.hp>0);
    bounded(e.hp,e.max);
    bounded(e.cool,54);
    bounded(e.frost,40);
    bounded(e.flash,4);
    if(keeper(e))assert.ok(!e.frost&&!gap(e,home));
    if(e.kind==='wisp')assert.ok(gap(e,home)<=.440001);
    if(e.next){
      assert.equal(e.kind,'hound');
      assert.ok(open(cell(s,e.next))&&gap(e,e.next)<=1);
    }
  }
  assert.equal(new Set(s.items.map(p=>p.id)).size,s.items.length);
  assert.equal(s.items.filter(p=>p.kind==='relic').length+s.secrets,2);
  for(const p of s.items){
    if(p.kind==='key'){
      const home=m.enemies[p.id-m.items.length];
      assert.ok(keeper(home)&&!live.has(home.id)&&!gap(p,home));
    }else assert.deepEqual(p,m.items[p.id]);
    assert.ok(open(cell(s,p)));
  }
  for(const b of s.bolts){
    assert.ok(b.life>0&&open(cell(s,b)));
    assert.ok(Math.abs(Math.hypot(b.vx,b.vz)-.235)<1e-7);
    bounded(b.life,75);
  }
  for(const p of s.bursts){
    assert.ok(['shatter','frost','break'].includes(p.kind)&&p.life>0);
    assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z));
    bounded(p.life,8);
  }
  if(s.shot){
    const {x,z,life,spell}=s.shot;
    assert.ok(life>0&&life<=4&&x>=0&&x<=m.width&&z>=0&&z<=m.depth);
    bounded(spell,2);
  }
  if(s.phase==='won'){
    assert.ok(s.keys===s.quota&&s.hp&&gap(s,m.exit)<=.8);
    assert.equal(s.score,1000*(1+s.stage)+500*s.keys+120*s.kills+1000*s.secrets+
      100*s.best+5*s.hp+m.limit-s.tick);
  }else{
    assert.equal(s.score,0);
    assert.equal(s.phase,!s.hp||s.tick===s.limit?'lost':'playing');
  }
}

function explore(send,s,pick){
  const axis=()=>pick(4)?(pick(17)-8)/8:0;
  const duration=5*HZ+pick(7*HZ+1);
  while(s.phase==='playing'&&s.tick<duration){
    const cmd={drive:axis(),strafe:axis(),turn:axis(),map:!pick(8),fire:!!pick(3)};
    const end=Math.min(duration,s.tick+3+pick(16));
    send({...cmd,dash:!pick(4),swap:!pick(3)});
    while(s.phase==='playing'&&s.tick<end)send(cmd);
  }
}

function stability(){
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const pick=random(),commands=createHash('sha256'),states=createHash('sha256');
  const plans=MISSIONS.map((_,stage)=>plan(stage));
  const controls={drive:0,strafe:0,turn:0,map:0,fire:0,dash:0,swap:0,idle:0};
  const samples=[],busy=[],hunting=[],final=[];
  const peak={tick:0,score:0,kills:0,best:0,enemies:0,bolts:0,bursts:0,items:0};
  const result={seed,matched:0,won:0,lost:0,active:0,checkpoints:0,ticksPerPass:0,rejected:0,
    damageLosses:0,deadlineLosses:0,keys:0,kills:0,secrets:0,dashes:0,shots:0,hits:0,
    casts:[0,0,0],lavaTicks:0,dashOnLava:0,freezeTicks:0,opened:0,refills:0,
    switches:0,stages:Array(10).fill(0),controls};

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
      const wire=JSON.stringify(cmd);
      const {tick,x,z,hp,mana,cool,dashes,spell,shots,hits,kills,chain,combo,items,grid,keys}=s;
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
      assert.equal(s.dashes,dashes+Number(!!cmd.dash&&cool<=1));
      if(s.dash)assert.ok(s.hp>=hp);
      assert.ok(gap(s,{x,z})<=(s.dash?16:8)/HZ+1e-6);
      assert.ok(Math.abs(s.yaw)<=Math.PI+1e-7);
      for(const dx of [-radius+1e-7,radius-1e-7])for(const dz of [-radius+1e-7,radius-1e-7])
        assert.ok(open(cell(s,{x:s.x+dx,z:s.z+dz})));
      bounded(s.hp,100);
      bounded(s.mana,100);
      bounded(s.shots-shots,1);
      bounded(s.spell,2);
      assert.equal(s.enemies.length+s.kills,m.enemies.length);
      assert.equal(s.keys+s.enemies.filter(keeper).length+s.items.filter(p=>p.kind==='key').length,s.quota);
      assert.ok(s.bolts.length<=96&&s.bursts.length<=32&&s.enemies.length<=27);
      assert.ok(s.items.length<=m.items.length+m.quota);
      assert.equal(s.combo,(chain>1?combo:0)+s.kills-kills);
      assert.equal(s.chain,s.kills>kills?60:Math.max(0,chain-1));
      let charge=Math.min(100,mana+Number(s.tick%3===0));
      let selected=(spell+Number(!!cmd.swap))%3;
      if(s.shots>shots){
        if(cost[selected]>charge)selected=0;
        assert.ok(cmd.fire&&s.shot.spell===selected);
        result.casts[selected]++;
        charge-=cost[selected];
      }
      assert.equal(s.spell,selected);
      assert.equal(s.hits,hits+Number(s.shots>shots&&s.shot.hit));
      charge=Math.min(100,charge+40*(s.keys-keys));
      if(items.some(p=>(p.kind==='well'||p.kind==='relic')&&!s.items.includes(p))){
        charge=100;result.refills++;
      }
      assert.equal(s.mana,charge);
      if(cell(s,s)==='~'){
        result.lavaTicks++;
        if(s.dash)result.dashOnLava++;
      }
      if(s.enemies.some(e=>e.frost>0))result.freezeTicks++;
      if(s.grid!==grid)result.opened++;
      for(const k of ['phase','tick','score','x','z','yaw','event','hp','mana','keys','kills','secrets','best'])
        assert.equal(s[k],twin[k]);
      if(stage>=8){
        samples.push(elapsed);
        if(s.bolts.length>=8)busy.push(elapsed);
        if(s.enemies.some(e=>e.kind==='hound'&&e.awake&&!e.frost))hunting.push(elapsed);
        if(stage===9)final.push(elapsed);
      }
      for(const k of ['tick','score','kills','best'])peak[k]=Math.max(peak[k],s[k]);
      for(const k of ['enemies','bolts','bursts','items'])peak[k]=Math.max(peak[k],s[k].length);
      result.ticksPerPass++;
      if(s.tick%50===0||s.grid!==grid)checkpoint();
      if(result.ticksPerPass%512===0)sample(sampledPeak);
    }
    checkpoint();
    for(const invalid of [null,[],{turn:NaN},{drive:1.1},{strafe:-2},{dash:1},{fire:null},
      {swap:'true'},{swap:true,extra:0},{map:undefined}]){
      assert.throws(()=>step(s,invalid),TypeError);
      assert.equal(JSON.stringify(s),initial);
      result.rejected++;
    }

    if(cycle<10){
      for(const cmd of inputs)send(cmd);
      assert.equal(s.phase,'won');
      assert.equal(digest(s),receipt.stateSHA256);
    }else if(cycle<20){
      // Five unattended runs and five held casts at the entrance.
      // Without a nearby pursuer the second run can expire in place.
      while(s.phase==='playing')send(cycle>=15&&s.tick<21?{fire:true}:{});
      assert.equal(s.phase,'lost');
    }else explore(send,s,pick);
    checkpoint();
    for(const k of ['keys','kills','secrets','dashes','switches','shots','hits'])result[k]+=s[k];
    if(s.phase==='playing')result.active++;
    else{
      result[s.phase]++;
      if(s.phase==='lost')result[s.hp?'deadlineLosses':'damageLosses']++;
      for(const cmd of [{},{dash:true,swap:true,drive:1,fire:true}]){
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
  assert.ok(result.won>=100&&result.damageLosses>0&&result.deadlineLosses>0);
  assert.ok(result.opened>=result.secrets&&result.secrets>=200);
  assert.ok(result.freezeTicks&&result.dashOnLava&&result.casts.every(n=>n>0));
  assert.ok(Object.values(controls).every(n=>n>0));
  return {...result,peak,routes:plans.map(p=>p.receipt),
    commandSHA256:commands.digest('hex'),stateSHA256:states.digest('hex'),
    dense:{stages:[8,9],pairs:200,periodTicks:1,stepMs:percentiles(samples),
      busyMs:percentiles(busy),huntMs:percentiles(hunting),finalMs:percentiles(final)},
    wallMs:performance.now()-start,processBytes:{before,sampledPeak,after:memory(),samplePeriodTicks:512}};
}
console.log(JSON.stringify({runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS},null,2));
