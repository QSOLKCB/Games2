// SPDX-License-Identifier: Apache-2.0
// Run two fresh copies of each dive. One consumes ordinary orders, the
// other consumes JSON round-tripped orders. Tests never reposition a diver.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGame,step,save,restore} from '../src/game.js';
import {actions,MISSIONS} from '../src/missions.js';
import {machines,lanes} from '../src/world.js';
import {playRoute} from '../../tests/chime-plan.mjs';

const seed=0x44454550;
const digest=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
const sum=xs=>xs.reduce((a,b)=>a+b,0);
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
  const {tick,score,hp,turn,chimes,kills,logs}=s;
  return {inputs,receipt:{name:MISSIONS[stage].name,tick,score,hp,turn,chimes,kills,logs,
    inputSHA256:digest(inputs),stateSHA256:digest(s)}};
}
function durable(s){
  const {tick,prev,phase,since,event,note,hurt,hit,fired,blast,map,...rest}=s;
  return rest;
}
const count=(text,key)=>text.split(key).length-1;
const used=(s,op)=>count(s.history,String.fromCharCode(65+actions.indexOf(op)));

function checkState(s){
  const m=MISSIONS[s.stage],w=m.rows[0].length,h=m.rows.length;
  assert.ok(w<=21&&h<=15);
  assert.equal(s.grid.length,h);
  assert.ok(s.grid.every(row=>row.length===w));
  assert.equal(s.seen.length,w*h);
  assert.ok(s.seen.every(b=>typeof b==='boolean'));
  assert.ok(s.seen[s.y*w+s.x]);
  assert.equal(s.limit,m.limit);
  assert.equal(s.turn,s.history.length);
  assert.ok(s.turn<=s.limit&&s.limit<=300);
  assert.ok(/^[A-L]*$/.test(s.history));
  assert.equal(s.target,m.target);
  assert.equal(s.pitches.length,m.target.length);
  assert.ok(/^[0-2]{1,3}$/.test(s.pitches));
  assert.equal(s.pitches===s.target,s.tuned);
  const original=m.rows.join(''),grid=s.grid.join('');
  assert.equal(count(grid,'D'),s.tuned?0:count(original,'D'));
  assert.equal(count(grid,'L'),s.keys?0:count(original,'L'));
  assert.equal(count(grid,'~'),grid.includes('v')?count(original,'~'):0);
  assert.equal(s.quota,count(original,'t'));
  assert.equal(s.chimes+count(grid,'t'),s.quota);
  assert.equal(s.logs+count(grid,'n'),count(original,'n'));
  assert.equal(s.keys+count(grid,'k'),count(original,'k'));
  assert.equal(s.patches+used(s,'mend')+count(grid,'m'),count(original,'m'));
  assert.equal(s.cells+used(s,'surge')+count(grid,'p'),Number(s.stage>=3)+count(original,'p'));
  assert.equal(s.kills+s.enemies.length,original.match(/[1-4]/g).length);
  assert.ok(s.enemies.length<=24);
  assert.equal(new Set(s.enemies.map(e=>e.x+e.y*w)).size,s.enemies.length);
  for(const e of s.enemies){
    const m=machines[e.kind];
    assert.equal(m.hp,e.max);
    assert.ok(Number.isInteger(e.hp)&&e.hp>0&&e.hp<=m.hp);
    assert.ok(Number.isInteger(e.charge)&&e.charge>0&&e.charge<=m.delay);
    assert.ok(/[1-4]/.test(original[e.y*w+e.x]));
    assert.ok(s.x!==e.x||s.y!==e.y);
  }
  if(s.phase==='won'){
    assert.ok(s.tuned&&s.chimes===s.quota&&s.hp>0);
    assert.equal(s.grid[s.y][s.x],'X');
    assert.equal(s.score,1000*(s.stage+1)+4*s.hp+5*(s.limit-s.turn)+30*s.kills+500*s.logs);
  }else{
    assert.equal(s.score,0);
    assert.equal(s.phase,!s.hp||s.turn===s.limit?'lost':'playing');
  }
}

function stability(){
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const pick=random(),commands=createHash('sha256'),states=createHash('sha256');
  const plans=MISSIONS.map((_,stage)=>plan(stage));
  const controls=Object.fromEntries([...actions,'idle'].map(k=>[k,0]));
  const samples=[],busy=[],restores=[];
  const peak={tick:0,turn:0,score:0,kills:0,enemies:0,visible:0,saveBytes:0};
  const result={seed,matched:0,won:0,lost:0,checkpoints:0,ticksPerPass:0,rejected:0,
    saves:0,blocked:0,damage:0,contacts:0,orders:0,tuned:0,hullLosses:0,tideLosses:0,
    stages:Array(10).fill(0),controls};

  for(let i=0;i<1000;i++){
    const stage=i%10,cycle=Math.floor(i/10),{inputs,receipt}=plans[stage];
    const s=createGame(stage),twin=createGame(stage),initial=JSON.stringify(s);
    assert.notEqual(s.enemies,twin.enemies);
    commands.update(JSON.stringify({stage,cycle}));
    result.stages[stage]++;
    function checkpoint(){
      assert.deepEqual(s,twin);
      checkState(s);
      states.update(JSON.stringify(s));
      result.checkpoints++;
    }
    function bookmark(){
      checkpoint();
      s.phase='paused';
      const text=save(s);
      s.phase='playing';
      const time=performance.now(),loaded=restore(text,s.stage);
      restores.push(performance.now()-time);
      assert.equal(loaded.phase,'playing');
      assert.deepEqual(durable(s),durable(loaded));
      assert.notEqual(loaded.grid,s.grid);
      assert.ok(text.length<=320);
      states.update(text);
      peak.saveBytes=Math.max(peak.saveBytes,Buffer.byteLength(text));
      result.saves++;
    }
    function send(cmd){
      const wire=JSON.stringify(cmd),tick=s.tick,turn=s.turn;
      commands.update(wire);
      controls[cmd.op??'idle']++;
      const time=stage>=8?performance.now():0;
      step(s,cmd);
      const elapsed=stage>=8?performance.now()-time:0;
      if(stage>=8)samples.push(elapsed);
      step(twin,JSON.parse(wire));
      assert.equal(s.tick,tick+1);
      assert.ok(s.tick<2000);
      assert.ok(s.turn===turn||s.turn===turn+1);
      assert.ok(Number.isInteger(s.x)&&Number.isInteger(s.y));
      assert.ok(!'#DL'.includes(s.grid[s.y][s.x]));
      assert.ok(Number.isInteger(s.dir)&&s.dir>=0&&s.dir<4);
      assert.ok(Number.isInteger(s.hp)&&s.hp>=0&&s.hp<=100);
      for(const k of ['score','kills','keys','patches','cells','logs','chimes'])
        assert.ok(Number.isInteger(s[k])&&s[k]>=0&&s[k]<=99999);
      for(const k of ['phase','tick','turn','score','x','y','dir','event','hp','history','pitches'])
        assert.equal(s[k],twin[k]);
      if(s.turn!==turn){
        result.orders++;
        const visible=lanes(s).length;
        assert.ok(visible<=4);
        if(visible){
          result.contacts++;
          if(stage>=8)busy.push(elapsed);
        }
        if(s.hurt)result.damage++;
        peak.visible=Math.max(peak.visible,visible);
      }
      if(!s.since&&s.event==='bump')result.blocked++;
      for(const k of ['tick','turn','score','kills'])peak[k]=Math.max(peak[k],s[k]);
      peak.enemies=Math.max(peak.enemies,s.enemies.length);
      result.ticksPerPass++;
      if(s.tick%25===0)checkpoint();
      if(result.ticksPerPass%512===0)sample(sampledPeak);
    }
    checkpoint();
    for(const invalid of [null,'wait',[],{op:3},{op:'fire',x:0},{op:['up']},{op:'quit'},{op:null}]){
      assert.throws(()=>step(s,invalid),TypeError);
      assert.equal(JSON.stringify(s),initial);
      result.rejected++;
    }

    if(cycle%2===0){
      // Space out a known route without spending additional turns.
      for(const [index,cmd] of inputs.entries()){
        if(index===Math.floor(inputs.length/2))bookmark();
        if(cycle&&cmd.op)for(let n=pick(4);n>0;n--)send({});
        send(cmd);
      }
      assert.equal(s.phase,'won');
      if(!cycle)assert.equal(digest(s),receipt.stateSHA256);
    }else{
      // Explore under random input, including overlapping orders during
      // movement cooldown. Eventually wait for the tide or a hull loss.
      for(let j=0;j<20;j++)send({op:actions[pick(actions.length)]});
      bookmark();
      for(let j=pick(180);j>0&&s.phase==='playing';j--)
        send(pick(5)?{op:actions[pick(actions.length)]}:{});
      while(s.phase==='playing')send(s.since<2?{}:{op:'wait'});
      assert.equal(s.phase,'lost');
      if(s.hp)result.tideLosses++;
      else result.hullLosses++;
    }
    if(s.tuned)result.tuned++;
    result[s.phase]++;
    for(const cmd of [{},{op:'use'}]){
      step(s,cmd);
      assert.deepEqual(s,twin);
      result.rejected++;
    }
    checkpoint();
    assert.equal(JSON.stringify(createGame(stage)),initial);
    result.matched++;
  }
  assert.equal(result.matched,1000);
  assert.equal(result.saves,1000);
  assert.equal(result.rejected,10000);
  assert.equal(result.won,500);
  assert.equal(result.lost,500);
  assert.ok(result.hullLosses>0&&result.tideLosses>0);
  assert.ok(result.damage>0&&result.blocked>0);
  assert.equal(sum(Object.values(controls)),result.ticksPerPass);
  assert.ok(Object.values(controls).every(n=>n>0));
  return {...result,peak,routes:plans.map(p=>p.receipt),
    commandSHA256:commands.digest('hex'),stateSHA256:states.digest('hex'),
    dense:{stages:[8,9],pairs:200,periodTicks:1,stepMs:percentiles(samples),
      busyMs:percentiles(busy),restoreMs:percentiles(restores)},
    wallMs:performance.now()-start,processBytes:{before,sampledPeak,after:memory(),samplePeriodTicks:512}};
}
console.log(JSON.stringify({runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS},null,2));
