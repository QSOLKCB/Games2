// SPDX-License-Identifier: Apache-2.0
// Each pair starts two fresh copies of a rescue chart and a Wild expedition.
// Only admitted game commands, pause cancellation and journal loads affect play.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createGame,createWild,decode,encode,here,step,stop,tasks} from '../src/game.js';
import {MISSIONS,actions,recipes} from '../src/missions.js';
import {playRoute} from '../../tests/farland-plan.mjs';

const seed=0x4641524c;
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
  const {tick,score,hp,hour,gathered,crafted,rescued}=s;
  return {inputs,receipt:{name:MISSIONS[stage].name,tick,score,hp,hour,gathered,crafted,rescued,
    inputSHA256:digest(inputs),stateSHA256:digest(s)}};
}

function durable(s){
  const {tick,event,note,path,delay,phase,...state}=s;
  return state;
}
function checkState(s){
  assert.equal(s.cells.length,220);
  assert.equal(s.floor.length,220);
  assert.equal(s.seen.length,220);
  assert.ok(s.seen.every(v=>typeof v==='boolean'));
  assert.ok(s.seen[s.x+20*s.z]);
  assert.ok(s.beasts.length<=5&&s.path.length<220&&s.fires.length<=220&&s.growth.length<=220);
  assert.equal(s.beasts.length,MISSIONS[s.stage].beasts);
  assert.equal(new Set(s.beasts.map(b=>b.x+b.z*20)).size,s.beasts.length);
  assert.equal(s.cells.filter(t=>t==='shelter').length,s.camps);
  assert.equal(s.cells.filter(t=>t==='fire').length,s.fires.length);
  assert.equal(new Set(s.sites).size,s.signals);
  assert.equal(new Set(s.growth.map(g=>g.i)).size,s.growth.length);
  for(const f of s.fires)assert.ok(s.hour<f.until&&f.until<=s.hour+18);
  for(const k of ['tick','gathered','crafted','rescued','hour','score'])
    assert.ok(Number.isSafeInteger(s[k])&&s[k]>=0&&s[k]<=999999999);
  assert.ok(s.history.length<=s.hour&&s.hour<=s.limit&&s.limit<=720);
  if(s.free)assert.equal(s.rescued+s.bag.part,0);
  else{
    assert.equal(s.rescued+s.cells.filter(c=>c==='survivor').length,MISSIONS[s.stage].people);
    assert.equal(s.bag.part+s.cells.filter(c=>c==='wreck').length,MISSIONS[s.stage].parts);
  }
  if(s.phase==='won'){
    assert.deepEqual(tasks(s),[]);
    assert.ok(s.hp>0);
    if(s.free)assert.equal(s.hour,720);
    else assert.equal(here(s),'dock');
    assert.equal(s.score,s.free?30000+s.hp*10+20*s.seen.filter(Boolean).length:
      (s.stage+1)*1000+s.hp*3+5*(s.limit-s.hour));
  }else{
    assert.equal(s.score,0);
    assert.equal(s.phase,!s.hp||s.hour===s.limit?'lost':'playing');
  }
}

const harvest={tree:['wood',3],reed:['reed',3],fruit:['fruit',3],herb:['herb',2]};
function account(s,before,op){
  const {hour,history,bag,cell}=before;
  const elapsed=s.hour-hour;
  assert.ok(elapsed>=0&&elapsed<=6);
  assert.equal(s.history.length,history+Number(elapsed>0));
  if(elapsed){
    if(!op||['left','right','up','down'].includes(op)){
      assert.equal(Math.abs(s.x-before.x)+Math.abs(s.z-before.z),1);
      if(before.cells[s.x+20*s.z]==='water')bag.raft--;
    }else if(Object.hasOwn(recipes,op)){
      for(const [k,n] of Object.entries(recipes[op]))bag[k]-=n;
      if(op==='kit'||op==='raft')bag[op]++;
    }else if(op==='use'){
      if(harvest[cell]){
        const [k,n]=harvest[cell];
        bag[k]=Math.min(12,bag[k]+n);
      }else if(cell==='spring')bag.flask=3;
      else if(cell==='survivor')bag.kit--;
      else if(cell==='wreck')bag.part++;
      else assert.equal(cell,'dock');
    }else if(op==='drink')bag.flask--;
    else if(op==='eat')bag.fruit--;
  }
  for(const k in bag){
    assert.equal(s.bag[k],bag[k]);
    assert.ok(Number.isInteger(bag[k])&&bag[k]>=0&&bag[k]<=12);
  }
}

function stability(){
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const pick=random(),commands=createHash('sha256'),states=createHash('sha256');
  const plans=MISSIONS.map((_,stage)=>plan(stage));
  const controls=Object.fromEntries([...actions,'point','idle'].map(k=>[k,0]));
  const samples=[],paths=[],restores=[],seeds=new Set();
  const peak={tick:0,score:0,beasts:0,path:0,history:0,saveBytes:0,hour:0,fires:0,growth:0};
  const wild={worlds:0,ticks:0,won:0,lost:0,saves:0,biomes:Array(10).fill(0),survivals:Array(10).fill(0)};
  const result={seed,matched:0,won:0,lost:0,checkpoints:0,ticksPerPass:0,rejected:0,
    autoSteps:0,blocked:0,night:0,damage:0,stages:Array(10).fill(0),controls,wild};

  function pair(fresh){
    let s=fresh(),twin=fresh();
    const initial=JSON.stringify(s);
    assert.notEqual(s.cells,twin.cells);
    commands.update(JSON.stringify({stage:s.stage,seed:s.seed,free:s.free}));
    function checkpoint(){
      checkState(s);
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
      const wire=JSON.stringify(cmd),tick=s.tick;
      const prior={x:s.x,z:s.z,cell:here(s),bag:{...s.bag},history:s.history.length,
        hour:s.hour,hp:s.hp,cells:s.cells.slice()};
      commands.update(wire);
      controls[cmd.op??'idle']++;
      const late=!s.free&&s.stage>=8,point=cmd.op==='point';
      const t=late||point?performance.now():0;
      const ok=step(s,cmd);
      if(late||point){
        const ms=performance.now()-t;
        if(late)samples.push(ms);
        if(point)paths.push(ms);
      }
      assert.ok(ok);
      assert.ok(step(twin,JSON.parse(wire)));
      assert.equal(s.tick,tick+1);
      assert.ok(Number.isInteger(s.x)&&s.x>=0&&s.x<20&&Number.isInteger(s.z)&&s.z>=0&&s.z<11);
      assert.ok(here(s)!=='rock'&&here(s)!=='water');
      for(const k of ['hp','food','water'])assert.ok(Number.isInteger(s[k])&&s[k]>=0&&s[k]<=100);
      account(s,prior,cmd.op);
      for(const k of ['phase','tick','hour','score','x','z','event','history','hp','water','food'])
        assert.equal(twin[k],s[k]);
      if(s.free)wild.ticks++;
      if(s.event==='error')result.blocked++;
      if(!cmd.op&&s.hour>prior.hour)result.autoSteps++;
      if(s.night&&s.hour>prior.hour)result.night++;
      if(s.hp<prior.hp)result.damage++;
      for(const k of ['tick','hour','score'])peak[k]=Math.max(peak[k],s[k]);
      for(const k of ['path','history','beasts','fires','growth'])peak[k]=Math.max(peak[k],s[k].length);
      result.ticksPerPass++;
      if(s.tick%25===0)checkpoint();
      if(result.ticksPerPass%512===0)sample(sampledPeak);
      assert.ok(s.tick<1500);
    }
    function restore(){
      checkpoint();
      const text=encode(s),other=encode(twin);
      assert.equal(text,other);
      assert.ok(text.length<=840);
      stop(s);stop(twin);
      commands.update('restore');
      states.update(text);
      const t=performance.now(),loaded=decode(text);
      restores.push(performance.now()-t);
      assert.deepEqual(durable(loaded),durable(s));
      assert.notEqual(loaded.cells,s.cells);
      assert.equal(encode(loaded),text);
      assert.equal(loaded.phase,'playing');
      assert.equal(loaded.path.length+loaded.delay,0);
      peak.saveBytes=Math.max(peak.saveBytes,Buffer.byteLength(text));
      wild.saves++;
      s=loaded;
      twin=decode(other);
      checkpoint();
    }
    checkpoint();
    for(const cmd of [null,{op:'point',x:0,z:11},{op:'point',x:20,z:0},{op:'eat',extra:1}])reject(cmd);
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
      for(let j=pick(16);j>0;j--)mission.send({});
      mission.send({op:'point',x:5,z:5});
      mission.send({op:'stop'});
    }
    if(cycle%2===0){
      for(const cmd of inputs)mission.send(cmd);
      assert.equal(mission.state.phase,'won');
      if(!cycle)assert.equal(digest(mission.state),receipt.stateSHA256);
    }else{
      while(mission.state.phase==='playing')mission.send({op:'wait'});
      assert.equal(mission.state.phase,'lost');
    }
    result[mission.state.phase]++;
    mission.reject({});
    mission.reject({op:'use'});
    mission.finish();

    // Include both extreme seeds while preserving 100 islands per biome.
    const key=i===994?999999:1+i*997;
    assert.ok(!seeds.has(key));
    seeds.add(key);
    const world=pair(()=>createWild(key)),send=world.send;
    wild.biomes[world.state.stage]++;
    if(i<100){
      // A full month in camp. Harvest from the neighbouring fruit patch,
      // refill at the spring and return for the night as plants regrow.
      for(const op of ['use','right','use','camp'])send({op});
      world.restore();
      let midway=false;
      while(world.state.phase==='playing'){
        for(const op of ['right','use','right','use','left','left','eat','rest','rest','rest','rest']){
          if(world.state.phase!=='playing')break;
          send({op});
          if(!midway&&world.state.hour>=360){world.restore();midway=true;}
        }
      }
      assert.equal(world.state.phase,'won');
      wild.survivals[world.state.stage]++;
    }else{
      // Save midway through a walk. Then vary the next destination, harvest
      // or craft, and eventually wait without further food or water.
      send({op:'point',x:5,z:5});
      send({});
      assert.ok(world.state.path.length);
      world.restore();
      for(let n=0;n<90&&world.state.phase==='playing';n++){
        const choice=pick(24);
        if(choice<actions.length)send({op:actions[choice]});
        else if(choice<19)send({op:'point',x:pick(20),z:pick(11)});
        else send({});
        if(n===8)world.restore();
      }
      while(world.state.phase==='playing')send({op:'wait'});
      assert.equal(world.state.phase,'lost');
    }
    wild[world.state.phase]++;
    world.finish();
    wild.worlds++;
    result.matched++;
  }
  assert.equal(result.matched,1000);
  assert.equal(result.won,500);
  assert.equal(result.lost,500);
  assert.equal(result.rejected,10000);
  assert.equal(wild.saves,2000);
  assert.equal(wild.won,100);
  assert.equal(wild.lost,900);
  assert.ok(wild.biomes.every(n=>n===100));
  assert.ok(wild.survivals.every(n=>n===10));
  assert.equal(seeds.size,1000);
  assert.equal(sum(Object.values(controls)),result.ticksPerPass);
  assert.ok(Object.values(controls).every(n=>n>0));
  return {...result,peak,routes:plans.map(p=>p.receipt),
    commandSHA256:commands.digest('hex'),stateSHA256:states.digest('hex'),
    dense:{stages:[8,9],pairs:200,periodTicks:1,stepMs:percentiles(samples),
      pointMs:percentiles(paths),restoreMs:percentiles(restores)},
    wallMs:performance.now()-start,processBytes:{before,sampledPeak,after:memory(),samplePeriodTicks:512}};
}
console.log(JSON.stringify({runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS},null,2));
