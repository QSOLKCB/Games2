// SPDX-License-Identifier: Apache-2.0
// Run from the repository root with Node or Bun. Each pair repeats a campaign
// and a creative session, applying only ordinary game commands to fresh worlds.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGame,createWorld,decode,encode,here,step} from '../src/game.js';
import {MISSIONS,RECIPES} from '../src/missions.js';
import {playRoute} from '../../tests/forge-plan.mjs';

const seed=0x464f5247;
const digest=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
const actions=['up','left','right','down','raise','lower','turn','slice','dig','build','craft','next','scan','cycle','prev'];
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
  const {tick,score,dug,built,crafted,energy}=s;
  return {inputs,receipt:{name:MISSIONS[stage].name,tick,score,dug,built,crafted,energy,
    inputSHA256:digest(inputs),stateSHA256:digest(s)}};
}

function inventory(s){
  const counts=s.bag.slice();
  assert.equal(counts.length,13);
  assert.equal(s.cells.length,3072);
  for(let i=0;i<s.cells.length;i++){
    const v=s.cells[i];
    if(i<256)assert.equal(v,1);
    else if(v!==0){
      assert.ok(Number.isInteger(v)&&v>=2&&v<=(s.free?10:12));
      counts[v]++;
    }
  }
  return counts;
}

function checkState(s,ledger){
  const counts=inventory(s);
  for(const k of ['tick','dug','built','crafted','energy','score'])
    assert.ok(Number.isSafeInteger(s[k])&&s[k]>=0&&s[k]<=999999999);
  assert.ok(s.bag.every(n=>Number.isSafeInteger(n)&&n>=0));
  assert.ok(s.powered.length<=2816);
  assert.equal(new Set(s.powered).size,s.powered.length);
  for(const i of s.powered)assert.ok(s.cells[i]>=7);
  if(s.free){
    assert.equal(s.phase,'playing');
    assert.equal(sum(s.bag)+s.score+s.crafted+s.energy+s.powered.length+s.plan.length,0);
    return;
  }
  // Dig and build only move materials. Recipes are the sole conversion.
  assert.deepEqual(counts,ledger);
  const m=MISSIONS[s.stage];
  const index=(x,y,z)=>x+16*z+256*y;
  assert.equal(s.energy+s.dug+s.built+s.crafted,m.energy);
  assert.equal(s.done,m.plan.filter(p=>s.cells[index(p.x,p.y,p.z)]===p.id).length);
  assert.equal(s.lit,m.ends.filter(p=>s.powered.includes(index(...p))).length);
  const win=s.done===m.plan.length&&s.lit===m.ends.length;
  assert.equal(s.phase,win?'won':s.energy?'playing':'lost');
  assert.equal(s.score,win?1000*(s.stage+1)+75*s.energy:0);
}

function stability(){
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const pick=random(),commands=createHash('sha256'),states=createHash('sha256');
  const plans=MISSIONS.map((_,stage)=>plan(stage));
  const controls=Object.fromEntries([...actions,'select','point','idle'].map(k=>[k,0]));
  const samples=[],edits=[],restores=[],seeds=new Set();
  const peak={tick:0,score:0,bag:0,powered:0,saveBytes:0,occupied:0};
  const creative={worlds:0,ticks:0,dug:0,built:0,saves:0,biomes:Array(10).fill(0)};
  const result={seed,matched:0,won:0,lost:0,checkpoints:0,ticksPerPass:0,rejected:0,
    stages:Array(10).fill(0),controls,creative};

  function pair(fresh){
    let s=fresh(),twin=fresh();
    const initial=JSON.stringify(s),ledger=inventory(s);
    assert.notEqual(s.cells,twin.cells);
    commands.update(JSON.stringify({stage:s.stage,seed:s.seed,free:s.free}));
    function checkpoint(){
      checkState(s,ledger);
      assert.deepEqual(s,twin);
      states.update(JSON.stringify(s));
      result.checkpoints++;
    }
    function reject(cmd){
      const before=JSON.stringify(s);
      assert.equal(step(s,cmd),false);
      assert.equal(JSON.stringify(s),before);
      result.rejected++;
    }
    function send(cmd){
      const wire=JSON.stringify(cmd),tick=s.tick,crafted=s.crafted,dug=s.dug,built=s.built;
      commands.update(wire);
      controls[cmd.op??'idle']++;
      const timed=s.free?cmd.op==='dig'||cmd.op==='build':s.stage>=8;
      const t=timed?performance.now():0;
      const ok=step(s,cmd);
      if(timed)(s.free?edits:samples).push(performance.now()-t);
      assert.ok(ok);
      assert.ok(step(twin,JSON.parse(wire)));
      assert.equal(s.tick,tick+1);
      assert.ok(Number.isInteger(s.id)&&s.id>=2&&s.id<=10);
      assert.ok(Number.isInteger(s.rotation)&&s.rotation>=0&&s.rotation<4);
      assert.ok(Number.isInteger(s.x)&&s.x>=0&&s.x<16);
      assert.ok(Number.isInteger(s.z)&&s.z>=0&&s.z<16);
      assert.ok(Number.isInteger(s.y)&&s.y>=1&&s.y<12);
      assert.equal(s.phase,twin.phase);
      assert.equal(s.tick,twin.tick);
      assert.equal(s.energy,twin.energy);
      assert.equal(s.event,twin.event);
      assert.equal(here(s),here(twin));
      assert.equal(s.cells[here(s)],twin.cells[here(twin)]);
      if(s.crafted>crafted){
        assert.equal(cmd.op,'craft');
        for(const id of RECIPES[s.id])ledger[id]--;
        ledger[s.id]+=2;
      }
      if(s.free){
        creative.ticks++;
        creative.dug+=s.dug-dug;
        creative.built+=s.built-built;
      }else{
        assert.equal(s.energy+s.dug+s.built+s.crafted,MISSIONS[s.stage].energy);
        peak.bag=Math.max(peak.bag,sum(s.bag));
        peak.powered=Math.max(peak.powered,s.powered.length);
        peak.score=Math.max(peak.score,s.score);
      }
      peak.tick=Math.max(peak.tick,s.tick);
      result.ticksPerPass++;
      if(s.tick%32===0)checkpoint();
      if(result.ticksPerPass%512===0)sample(sampledPeak);
    }
    function restore(){
      checkpoint();
      const text=encode(s),other=encode(twin);
      assert.equal(text,other);
      assert.ok(text.length<=3600);
      commands.update('restore');
      states.update(text);
      const t=performance.now(),loaded=decode(text);
      restores.push(performance.now()-t);
      for(const k of ['seed','x','y','z','rotation','full','id','cells'])assert.deepEqual(loaded[k],s[k]);
      assert.notEqual(loaded.cells,s.cells);
      assert.equal(encode(loaded),text);
      assert.equal(loaded.tick+loaded.built+loaded.dug,0);
      peak.occupied=Math.max(peak.occupied,s.cells.filter(Boolean).length);
      peak.saveBytes=Math.max(peak.saveBytes,Buffer.byteLength(text));
      creative.saves++;
      s=loaded;
      twin=decode(other);
      checkpoint();
    }
    checkpoint();
    for(const cmd of [null,{op:'select',id:11},{op:'point',x:16,z:0},{op:'dig',extra:1}])reject(cmd);
    return {send,reject,restore,get state(){return s;},finish(){
      checkpoint();
      assert.equal(JSON.stringify(fresh()),initial);
    }};
  }

  for(let i=0;i<1000;i++){
    const stage=i%10,cycle=Math.floor(i/10),{inputs,receipt}=plans[stage];
    const mission=pair(()=>createGame(stage));
    result.stages[stage]++;
    if(cycle){
      // Explore with the camera, then return to the initial viewpoint.
      for(let n=1+pick(24);n>0;n--)mission.send(pick(2)?{op:'point',x:pick(16),z:pick(16)}:{});
      mission.send({op:'point',x:2,z:4});
      for(let n=0;n<4;n++)mission.send({op:'turn'});
    }
    if(cycle%2===0){
      for(const cmd of inputs)mission.send(cmd);
      assert.equal(mission.state.phase,'won');
      if(!cycle)assert.equal(digest(mission.state),receipt.stateSHA256);
    }else{
      // Repeated excavation and replacement of the starting amber drains
      // the finite energy budget without ever completing a circuit.
      mission.send({op:'select',id:4});
      for(let j=0;j<MISSIONS[stage].energy;j++)mission.send({op:j%2?'build':'dig'});
      assert.equal(mission.state.phase,'lost');
    }
    result[mission.state.phase]++;
    mission.reject({});
    mission.reject({op:'dig'});
    mission.finish();

    // Include the largest admitted seed while preserving 100 seeds per biome.
    const key=i===994?999999:1+i*997;
    assert.ok(!seeds.has(key));
    seeds.add(key);
    const world=pair(()=>createWorld(key));
    creative.biomes[world.state.biome]++;
    for(let pass=0;pass<2;pass++){
      for(let j=0;j<16;j++){
        world.send({op:'point',x:pick(16),z:pick(16)});
        world.send({op:'next'});
        world.send({op:'dig'});
        world.send({op:'select',id:2+pick(9)});
        world.send({op:'build'});
        world.send({op:actions[pick(actions.length)]});
      }
      // Fill every remaining air cell once for a maximum-occupancy save.
      if(i===999&&pass===1){
        while(world.state.y>1)world.send({op:'lower'});
        for(let y=1;y<=11;y++){
          if(y>1)world.send({op:'raise'});
          for(let z=0;z<16;z++)for(let x=0;x<16;x++){
            world.send({op:'point',x,z});
            if(!world.state.cells[here(world.state)])world.send({op:'build'});
          }
        }
        assert.ok(world.state.cells.every(Boolean));
      }
      world.restore();
    }
    world.finish();
    creative.worlds++;
    result.matched++;
  }
  assert.equal(result.matched,1000);
  assert.equal(result.won,500);
  assert.equal(result.lost,500);
  assert.equal(result.rejected,10000);
  assert.equal(creative.saves,2000);
  assert.ok(creative.biomes.every(n=>n===100));
  assert.equal(seeds.size,1000);
  assert.equal(peak.occupied,3072);
  assert.equal(sum(Object.values(controls)),result.ticksPerPass);
  assert.ok(Object.values(controls).every(n=>n>0));
  return {...result,peak,routes:plans.map(p=>p.receipt),
    commandSHA256:commands.digest('hex'),stateSHA256:states.digest('hex'),
    dense:{stages:[8,9],pairs:200,periodTicks:1,stepMs:percentiles(samples),
      editMs:percentiles(edits),restoreMs:percentiles(restores)},
    wallMs:performance.now()-start,processBytes:{before,sampledPeak,after:memory(),samplePeriodTicks:512}};
}
console.log(JSON.stringify({runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS},null,2));
