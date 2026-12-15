// SPDX-License-Identifier: Apache-2.0
// Opt in with Node or Bun. Each side uses ordinary orders and the same stock,
// power and production rules. No injected entities, damage or shortcuts.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {army,createGame,home,order,step} from '../src/game.js';
import {HOME,MAPS,SIZE,WIDTH,col,d2,mirror,pad,solid,valid} from '../src/maps.js';
import {CAPACITY,CAPS,DATA,RATE,SEAM,STORE,STYLES,TILE,UNITS} from '../src/rules.js';
import {landing} from '../src/spatial.js';
import {think} from '../src/ai.js';

const memory = () => {
  const {rss,heapUsed} = process.memoryUsage();
  return {rss,heapUsed};
};
function sample(peak) {
  const point=memory();
  for(const k in point) peak[k]=Math.max(peak[k],point[k]);
}
const peaks = () => ({liveUnits:0,reservedPerSide:0,buildingsPerSide:0,queue:0,shots:0,effects:0,wrecks:0});
const bounded = (n,max=Number.MAX_SAFE_INTEGER) => assert.ok(Number.isInteger(n)&&n>=0&&n<=max);

// Re-check footprints whenever the world grid changes, including a new
// construction site that has yet to draw power.
function footprint(s) {
  const map=MAPS[s.stage], used=new Set();
  for(const b of s.buildings) {
    assert.ok(col(b.cell)<WIDTH-1);
    for(const at of pad(b.cell)) {
      assert.ok(valid(at)&&!solid(map.tiles[at])&&!used.has(at),'invalid building site');
      used.add(at);
    }
  }
  for(const u of s.units) assert.ok(!used.has(u.cell)&&!used.has(u.next));
}

function auditor(s,high) {
  const initialOre=s.sides.map(f=>f.ore);
  const seams=MAPS[s.stage].seams.length*SEAM;
  let previous=s.units, wreckCount=0, recoverable=0, revision=-1;
  return function audit() {
    if(s.revision!==revision) {
      footprint(s);
      revision=s.revision;
    }
    // At resolution, fallen vehicles create wrecks up to the field cap.
    // Service crews then transfer that same stock to one side's warehouse.
    if(previous!==s.units) {
      const ids=new Set(s.units.map(u=>u.id));
      for(const u of previous) if(!ids.has(u.id)&&wreckCount<CAPS.wrecks) {
        recoverable+=Math.floor(DATA[u.kind].cost/3);
        wreckCount++;
      }
      previous=s.units;
    }
    wreckCount=s.wrecks.length;
    let steel=s.sides[0].salvaged+s.sides[1].salvaged;
    for(const w of s.wrecks) {
      assert.ok(valid(w.cell));
      bounded(w.steel);
      steel+=w.steel;
    }
    assert.equal(steel,recoverable,'invalid recovery transfer');

    let raw=0;
    const population=[0,0], buildings=[0,0], reserve=[0,0], supply=[0,0], demand=[0,0], draw=[0,0];
    for(const v of s.seams) {
      bounded(v.left,SEAM);
      raw+=v.left;
    }
    for(const u of s.units) {
      population[u.side]++;
      assert.ok(u.hp>0&&u.hp<=u.max&&valid(u.cell)&&valid(u.destination));
      assert.ok(Number.isFinite(u.facing));
      if(u.job!==null) assert.ok(s.buildings.some(b=>b.id===u.job&&b.side===u.side));
      if(u.next!==null) assert.equal(d2(u.cell,u.next),1);
      bounded(u.progress,TILE-1);
      bounded(u.path.length,SIZE-1);
      bounded(u.ammo,DATA[u.kind].ammo??0);
      bounded(u.cargo,u.kind==='hauler'?CAPACITY:0);
      raw+=u.cargo;
    }
    for(const b of s.buildings) {
      const i=b.side;
      buildings[i]++;
      assert.ok(b.hp>0&&b.hp<=b.max);
      bounded(b.ore,b.kind==='drill'?STORE:0);
      raw+=b.ore;
      const power=DATA[b.kind].power;
      if(b.build) assert.ok(!b.powered);
      else if(power>0) supply[i]+=power;
      else if(!b.off) demand[i]-=power;
      if(power<0&&b.powered) {
        assert.ok(!b.off);
        draw[i]-=power;
      }
      high.queue=Math.max(high.queue,b.queue.length);
      for(const j of b.queue) {
        population[i]++;
        assert.ok(DATA[b.kind].produces.includes(j.kind));
        assert.equal(j.cost,UNITS[j.kind].cost);
        assert.equal(j.total,UNITS[j.kind].time);
        assert.ok(j.left>0&&j.left<=j.total);
        reserve[i]+=Math.floor(j.cost*j.left/j.total);
      }
    }
    for(let i=0;i<2;i++) {
      const f=s.sides[i];
      assert.equal(f.supply,supply[i]);
      assert.equal(f.demand,demand[i]);
      assert.ok(draw[i]<=supply[i]);
      bounded(f.ore,CAPS.ore);
      bounded(f.steel,CAPS.steel-reserve[i]);
      bounded(f.forged);
      bounded(f.delivered);
      bounded(f.spilled);
      bounded(f.paid);
      bounded(f.refunds,f.paid);
      bounded(f.salvaged);
      bounded(f.spentService,f.paid);
      assert.equal(f.ore+f.forged,initialOre[i]+f.delivered,'ore warehouse mismatch');
      assert.equal(f.steel+f.paid,f.initial+f.forged+f.salvaged+f.refunds,'steel mismatch');
      raw+=f.delivered+f.spilled;
    }
    assert.equal(raw,seams,'missing or duplicated ore');
    high.liveUnits=Math.max(high.liveUnits,s.units.length);
    high.reservedPerSide=Math.max(high.reservedPerSide,...population);
    high.buildingsPerSide=Math.max(high.buildingsPerSide,...buildings);
    high.shots=Math.max(high.shots,s.shots.length);
    high.effects=Math.max(high.effects,s.effects.length);
    high.wrecks=Math.max(high.wrecks,wreckCount);
    assert.ok(high.reservedPerSide<=CAPS.units&&high.buildingsPerSide<=CAPS.buildings);
    assert.ok(high.queue<=CAPS.queue&&high.shots<=CAPS.shots&&high.effects<=CAPS.effects&&high.wrecks<=CAPS.wrecks);
    for(const p of s.shots) {
      assert.ok(valid(p.from)&&valid(p.at)&&p.life>0);
      assert.ok(s.units.some(u=>u.id===p.target)||s.buildings.some(b=>b.id===p.target));
    }
    for(const id of s.selected)
      assert.ok(s.units.some(u=>!u.side&&u.id===id)||s.buildings.some(b=>!b.side&&b.id===id));
  };
}

// Encode both byte maps in hex. Include every other field as-is so two
// otherwise equal outcomes with divergent fog, orders or routes fail.
function snapshot(s) {
  return JSON.stringify({...s,sides:s.sides.map(f=>({...f,
    visible:Buffer.from(f.visible).toString('hex'),explored:Buffer.from(f.explored).toString('hex')
  }))});
}
function settled(s) {
  assert.ok(s.phase==='won'||s.phase==='lost','no outcome on '+MAPS[s.stage].name);
  assert.equal(s.winner,s.phase==='won'?0:1);
  assert.ok(s.tick<=s.limit&&s.reason);
  const final=snapshot(s);
  for(let i=0;i<RATE;i++) step(s,()=>assert.fail('cue after settlement'));
  assert.equal(order(s,0,{kind:'pause'}),false);
  assert.equal(snapshot(s),final,'settled state changed');
}

function muster(s,send,start) {
  const hq=home(s,0);
  if(!hq.queue.length) {
    const trucks=s.units.filter(u=>!u.side&&u.kind==='hauler').length;
    send({kind:'train',producer:hq.id,type:trucks<2?'hauler':'crew'});
  }
  if(s.tick>=start && s.tick%120===0) {
    const ids=army(s,0).map(u=>u.id);
    if(ids.length) send({kind:'attack',ids,cell:landing(s,mirror(HOME,2))});
  }
}

// Two new simulations for each input stream. Player orders are computed
// once and replayed into the twin. The opponent decides independently.
function cycle(index,high,trace) {
  const stage=index%MAPS.length, round=Math.floor(index/MAPS.length), n=Math.floor(round/2);
  const options=round%2?{mode:'skirmish',style:Object.keys(STYLES)[n%3],
    opening:['standard','motor','convoy'][Math.floor(n/3)%3],stock:[170,260,420][Math.floor(n/9)%3]}:{};
  const s=createGame(stage,options), twin=createGame(stage,options);
  const initial=snapshot(s), audit=auditor(s,high);
  function check() {
    const state=snapshot(s);
    assert.equal(snapshot(twin),state,'replay mismatch at cycle '+index+', tick '+s.tick);
    trace.update(state);
  }
  function send(cmd) {
    const ok=order(s,0,cmd);
    assert.equal(order(twin,0,cmd),ok);
    return ok;
  }
  function refused(cmd) {
    const before=snapshot(s);
    assert.equal(send(cmd),false);
    assert.equal(snapshot(s),before,'rejected command mutated world');
    check();
  }
  audit();
  check();
  const producer=home(s,0).id, ids=army(s,0).map(u=>u.id);
  const type=['crew','hauler','scout','engineer'][(round+stage)%4];
  const wait=1+(round*17+stage)%35;
  const extra={kind:'train',producer,type:'crew'};
  assert.ok(send({kind:'select',ids}));
  assert.ok(send({kind:'train',type,producer}));
  for(let j=1;j<CAPS.queue;j++) assert.ok(send(extra));
  refused(extra);
  for(let i=0;i<s.limit&&s.phase==='playing';i++) {
    if(i===wait) {
      assert.ok(send({kind:'pause'}));
      const paused=snapshot(s);
      step(s);
      step(twin);
      assert.equal(snapshot(s),paused);
      refused({kind:'cancel',producer});
      assert.ok(send({kind:'resume'}));
      for(let j=1;j<CAPS.queue;j++) assert.ok(send({kind:'cancel',producer}));
      const tail=(CAPS.queue-1)*UNITS.crew.cost;
      assert.equal(s.sides[0].refunds,tail);
      assert.ok(send({kind:'cancel',producer}));
      const {cost,time}=UNITS[type];
      assert.equal(s.sides[0].refunds,tail+Math.floor(cost*(time-wait)/time));
      refused({kind:'build',type:'mill',cell:HOME});
      const power={kind:'power',producer:s.buildings.find(b=>!b.side&&b.kind==='mill').id};
      assert.ok(send(power));
      audit();
      check();
      assert.ok(send(power));
      const cell=s.stops[round%s.stops.length].cell;
      assert.ok(send({kind:['move','patrol','attack'][round%3],ids,cell}));
      check();
    } else if(i>wait) {
      if(n%3===0) think(s,0,(_world,_side,cmd)=>send(cmd));
      else if(i%RATE===0) muster(s,send,120*(1+n%6));
    }
    step(s);
    step(twin);
    audit();
    if(s.tick%300===0) check();
  }
  check();
  settled(s);
  settled(twin);
  assert.equal(snapshot(createGame(stage,options)),initial,'dirty restart');
  return s;
}

function stability() {
  const high=peaks(), trace=createHash('sha256');
  const before=memory(),sampledPeak={...before},start=performance.now();
  const modes={campaign:0,skirmish:0};
  let won=0,lost=0,ticks=0;
  for(let i=0;i<1000;i++) {
    const s=cycle(i,high,trace);
    modes[s.mode]++;
    ticks+=s.tick;
    if(s.phase==='won') won++;
    else lost++;
    sample(sampledPeak);
  }
  assert.ok(won&&lost);
  return {cycles:won+lost,matchedReplays:won+lost,modes,won,lost,ticksPerPass:ticks,peaks:high,
    traceSHA256:trace.digest('hex'),wallMs:performance.now()-start,
    processBytes:{before,sampledPeak,after:memory(),samplePeriodCycles:1}};
}

// Profile the ordinary simulation step only. Exclude orchestration, audits,
// checkpointing, rendering and ticks with too few concurrent units.
function battles() {
  const before=memory(),sampledPeak={...before},start=performance.now();
  const matches=[],times=[],minimumLiveUnits=40;
  const options={mode:'skirmish',stock:420,style:'builder'};
  let withShots=0;
  for(const [stage,map] of MAPS.entries()) for(const opening of ['convoy','motor']) {
    const s=createGame(stage,{...options,opening}), high=peaks(), audit=auditor(s,high);
    const send=cmd=>order(s,0,cmd);
    let samples=0;
    for(let i=0;i<s.limit&&s.phase==='playing';i++) {
      if(s.tick%RATE===0) muster(s,send,720);
      if(s.units.length>=minimumLiveUnits) {
        const t=performance.now();
        step(s);
        times.push(performance.now()-t);
        samples++;
        if(s.shots.length) withShots++;
      } else step(s);
      audit();
      if(s.tick%64===0) sample(sampledPeak);
    }
    settled(s);
    matches.push({map:map.name,opening,ticks:s.tick,phase:s.phase,samples,peaks:high});
  }
  assert.ok(withShots>=1000,'only '+withShots+' crowded ticks with projectiles');
  times.sort((a,b)=>a-b);
  const p=n=>times[Math.ceil(n*times.length)-1];
  return {options,matches,wallMs:performance.now()-start,
    stepMs:{minimumLiveUnits,samples:times.length,withShots,median:p(.5),p95:p(.95),p99:p(.99),max:p(1)},
    processBytes:{before,sampledPeak,after:memory(),samplePeriodTicks:64}};
}

console.log(JSON.stringify({
  runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  rate:RATE,caps:CAPS,battles:battles(),stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS,
},null,2));
