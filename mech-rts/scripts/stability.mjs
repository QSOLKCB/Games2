// SPDX-License-Identifier: Apache-2.0
// Opt-in Node/Bun simulation gate. Only issue ordinary jade orders. Both
// simulations run the coral AI independently, with no scenario shortcuts.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {activeBells, createGame, keep, online, order, owned, step} from '../src/game.js';
import {MAPS, N, at, valid, dist, hearth} from '../src/maps.js';
import {BASES, BLUEPRINTS, FRAMES, KITS, LIMITS, MODS, POLICIES, RATE, VENT_COST,
  price, refitCost} from '../src/rules.js';

const memory = () => {
  const {rss, heapUsed} = process.memoryUsage();
  return {rss, heapUsed};
};
function sample(peak) {
  const bytes = memory();
  for (const k in bytes) peak[k] = Math.max(peak[k], bytes[k]);
}
const peaks = () => ({live:0, reservedPerSide:0, basesPerSide:0, queue:0, fx:0, glass:0});
const bounded = (n, max=Number.MAX_SAFE_INTEGER) => assert.ok(Number.isInteger(n) && n>=0 && n<=max);

function audit(s, high) {
  const sites = new Set(), units = [0,0], queued = [0,0], bases = [0,0], escrow = [0,0];
  for (const b of s.bases) {
    assert.ok(valid(b.cell) && !sites.has(b.cell));
    sites.add(b.cell);
    assert.ok(b.hp>0 && b.hp<=BASES[b.kind].hp);
    bounded(b.building, BASES[b.kind].work);
    bases[b.side]++;
    queued[b.side] += b.queue.length;
    high.queue = Math.max(high.queue, b.queue.length);
    for (const job of b.queue) {
      assert.ok(b.kind==='keep' || b.kind==='bay');
      assert.equal(job.cost, price(job.design));
      assert.equal(job.work, FRAMES[job.design[0]].work);
      bounded(job.left, job.work);
      escrow[b.side] += job.cost;
    }
  }
  for (const u of s.units) {
    units[u.side]++;
    assert.ok(u.hp>0 && u.hp<=FRAMES[u.frame].hp);
    bounded(u.shield, MODS[u.mod].shield);
    bounded(u.heat, 100);
    bounded(u.travel, u.pace-1);
    bounded(u.lock, 22);
    bounded(u.cool, Math.max(RATE, KITS[u.kit].reload));
    bounded(u.path.length, N-1);
    assert.ok(valid(u.cell) && valid(u.dest) && !sites.has(u.cell));
    if (u.path.length) assert.equal(dist(u.path[0], u.cell), 1);
    if (u.target) assert.ok(s.bases.some(b=>b.id===u.target && b.side!==u.side));
  }
  for (const [i,t] of s.teams.entries()) {
    for (const ids of [t.ids,...t.wings])
      for (const id of ids) assert.ok(s.units.some(u=>u.id===id && u.side===i));
    bounded(t.glass, LIMITS.glass-escrow[i]);
    bounded(t.income);
    bounded(t.spent);
    bounded(t.returned, t.spent);
    assert.equal(t.glass+t.spent, t.initial+t.income+t.returned, 'glass conservation');
    high.glass = Math.max(high.glass, t.glass);
    high.reservedPerSide = Math.max(high.reservedPerSide, units[i]+queued[i]);
    high.basesPerSide = Math.max(high.basesPerSide, bases[i]);
  }
  for (const f of s.fx) assert.ok(valid(f.from) && valid(f.to) && f.left>0 && f.left<=6);
  high.fx = Math.max(high.fx, s.fx.length);
  high.live = Math.max(high.live, s.units.length);
  assert.ok(high.reservedPerSide<=LIMITS.frames && high.basesPerSide<=LIMITS.bases);
  assert.ok(high.queue<=LIMITS.queue && high.fx<=LIMITS.fx);
}

function settled(s) {
  assert.ok(s.reason && (s.phase==='won' || s.phase==='lost') && s.tick<=s.limit);
  const [a,b] = s.teams.map(t=>t.notes), map = MAPS[s.stage];
  if (!keep(s,0) || !keep(s,1)) assert.equal(s.phase, keep(s,0) ? 'won' : 'lost');
  else if (map.mode!=='breach' && Math.max(a,b)>=map.goal && a!==b)
    assert.equal(s.phase, a>b ? 'won' : 'lost');
  else {
    assert.equal(s.tick, s.limit);
    assert.equal(s.phase, 'lost');
  }
  const final = JSON.stringify(s);
  for (let i=0; i<RATE; i++) assert.equal(step(s, ()=>assert.fail('late cue')), false);
  for (const side of [0,1]) assert.equal(order(s,side,{kind:'select',ids:[]}), false);
  assert.equal(JSON.stringify(s), final, 'settled world changed');
}

// Queue two or three orders, cancel the untouched tail, then cancel the
// partly completed frame. Every opening includes a failed admission probe.
function opening(s, send) {
  const id = keep(s,0).id, ids = owned(s,0).map(u=>u.id);
  assert.ok(send({kind:'select',ids}));
  assert.ok(send({kind:'assign',ids,wing:0}));
  assert.ok(!send({kind:'build',type:'tap',cell:hearth(0)}));
  const job = {kind:'train',id,design:BLUEPRINTS[0]};
  const count = Math.min(LIMITS.queue, Math.floor(s.stock/price(job.design)));
  for (let j=0; j<count; j++) assert.ok(send(job));
  assert.ok(!send(job));
  for (let j=1; j<count; j++) assert.ok(send({kind:'cancel',id}));
  assert.equal(s.teams[0].returned, (count-1)*price(job.design));
}

function director(s, send, seed) {
  function pick(n) {
    seed ^= seed<<13;
    seed ^= seed>>>17;
    seed ^= seed<<5;
    return (seed>>>0)%n;
  }
  const wait = 1+pick(23), interval = 23+pick(29), strategy = pick(3);
  return () => {
    if (s.tick<wait || (s.tick-wait)%interval) return;
    const home = keep(s,0), pieces = owned(s,0);
    if (s.tick===wait) {
      const q = home.queue[0], before = s.teams[0].returned;
      assert.ok(send({kind:'cancel',id:home.id}));
      assert.equal(s.teams[0].returned-before, Math.floor(q.cost*(q.work-wait)/q.work));
      if (pick(2)) send({kind:'refit',ids:[pieces[0].id],design:['swift','beam','sink']});
    }
    const sites = s.bases.filter(b=>!b.side);
    if (!sites.some(b=>b.kind==='tap')) send({kind:'build',type:'tap',cell:at(3,2)});
    else if (s.teams[0].glass>=95) {
      const [type,cell] = [['tap',at(3,2)],['tap',at(3,8)],['bay',at(3,4)],
        ['aegis',at(4,6)],['prism',at(5,5)]].find(([,c])=>!sites.some(b=>b.cell===c)) ?? [];
      if (type) send({kind:'build',type,cell});
    }
    const factory = sites.find(b=>b.kind==='bay' && online(b)) ?? home;
    if (!factory.queue.length) {
      const design = BLUEPRINTS[pick(3) ? pick(BLUEPRINTS.length) : 0];
      if (!send({kind:'train',id:factory.id,design}) && design!==BLUEPRINTS[0])
        send({kind:'train',id:factory.id,design:BLUEPRINTS[0]});
    }
    if (!pieces.length) return;
    const ids = pieces.map(u=>u.id);
    if (pieces.some(u=>u.lock) && !s.teams[0].vent) send({kind:'vent',ids});
    if (!pick(7)) send({kind:'hold',ids:[ids[0]]});
    const bells = activeBells(s);
    const groups = strategy===2 && ids.length>=4 ? [ids.slice(0,2),ids.slice(2)] : [ids];
    groups.forEach((ids,wing) => {
      send({kind:'assign',ids,wing});
      const cell = strategy===1 || (MAPS[s.stage].mode==='breach' && s.teams[0].notes>=MAPS[s.stage].goal)
        ? hearth(1) : bells[(wing+pick(bells.length))%bells.length];
      send({kind:pick(5) ? 'march' : 'rush',ids,cell});
    });
  };
}

function stability() {
  const start = performance.now(), before = memory(), sampledPeak = {...before};
  const seed = 0x61cda1, cycles = 1000, high = peaks(), trace = createHash('sha256');
  const result = {cycles,seed,campaign:0,skirmish:0,won:0,lost:0,ticksPerPass:0,matchedReplays:0,
    checkpoints:0,accepted:{},refused:0,peaks:high};
  for (let index=0; index<cycles; index++) {
    const stage = index%MAPS.length, round = Math.floor(index/MAPS.length), n = Math.floor(round/2);
    const options = round%2 ? {skirmish:true,style:POLICIES[n%3],stock:[120,180,260][Math.floor(n/3)%3]} : {};
    const s = createGame(stage,options), twin = createGame(stage,options), initial = JSON.stringify(s);
    function checkpoint() {
      const snapshot = JSON.stringify(s);
      assert.equal(JSON.stringify(twin), snapshot, 'replay divergence in cycle '+index+' tick '+s.tick);
      trace.update(snapshot);
      result.checkpoints++;
    }
    function send(a) {
      const t = s.teams[0], glass = t.glass;
      const ok = order(s,0,a);
      if (!ok) {
        assert.equal(JSON.stringify(s), JSON.stringify(twin), 'rejected command mutated state');
        result.refused++;
      } else {
        result.accepted[a.kind] = (result.accepted[a.kind] ?? 0)+1;
        const cost = a.kind==='build' ? BASES[a.type].cost : a.kind==='train' ? price(a.design) :
          a.kind==='refit' ? refitCost(a.design) : a.kind==='vent' ? VENT_COST : 0;
        if (a.kind!=='cancel') assert.equal(glass-t.glass, cost);
        audit(s,high);
      }
      assert.equal(order(twin,0,a), ok);
      return ok;
    }
    checkpoint();
    opening(s,send);
    checkpoint();
    const direct = director(s,send,seed+index);
    for (let i=0; i<s.limit && s.phase==='playing'; i++) {
      direct();
      assert.ok(step(s) && step(twin));
      audit(s,high);
      if (s.tick%100===0) checkpoint();
    }
    checkpoint();
    settled(s);
    settled(twin);
    assert.equal(JSON.stringify(createGame(stage,options)), initial, 'dirty restart');
    result[s.skirmish ? 'skirmish' : 'campaign']++;
    result[s.phase]++;
    result.ticksPerPass += s.tick;
    result.matchedReplays++;
    sample(sampledPeak);
  }
  assert.ok(result.won && result.lost && result.campaign===500 && result.skirmish===500);
  return {...result,traceSHA256:trace.digest('hex'),wallMs:performance.now()-start,
    processBytes:{before,sampledPeak,after:memory(),samplePeriodCycles:1}};
}

// Mass a low-cost reserve, then contest the bell before the island's
// victory threshold. Only time step(), including AI and excluding audits,
// external inputs, snapshots, rendering, sound and memory measurements.
function battles() {
  const start = performance.now(), before = memory(), sampledPeak = {...before};
  const launchTicks = [440,500,362,380,495,430,570,425,510,445];
  const minimumLive = 18, times = [], exchanges = [], matches = [];
  for (const [stage,map] of MAPS.entries()) for (const style of ['weaver','lancer']) {
    const s = createGame(stage,{skirmish:true,stock:260,style}), high = peaks();
    const send = a=>order(s,0,a);
    const launch = launchTicks[stage], first = times.length, active = exchanges.length;
    assert.ok(send({kind:'build',type:'tap',cell:at(3,2)}));
    if (stage<5) assert.ok(send({kind:'build',type:'tap',cell:at(3,8)}));
    for (let i=0; i<s.limit && s.phase==='playing'; i++) {
      const home = keep(s,0);
      if (i%RATE===0 && home.queue.length<=1) send({kind:'train',id:home.id,design:BLUEPRINTS[0]});
      if (i>=launch && (i-launch)%(5*RATE)===0) {
        const ids = owned(s,0).map(u=>u.id);
        if (ids.length) assert.ok(send({kind:'march',ids,cell:activeBells(s)[0]}));
      }
      if (s.units.length>=minimumLive) {
        const at = performance.now();
        step(s);
        const ms = performance.now()-at;
        times.push(ms);
        if (s.fx.some(f=>f.left===3 && (f.kind==='arc' || f.kind==='beam'))) exchanges.push(ms);
      } else step(s);
      audit(s,high);
      if (s.tick%50===0) sample(sampledPeak);
    }
    settled(s);
    assert.ok(times.length>first && exchanges.length>active, 'no crowded exchange on '+map.name);
    matches.push({island:map.name,style,launch,phase:s.phase,ticks:s.tick,
      samples:times.length-first,exchanges:exchanges.length-active,peaks:high});
  }
  function timing(list) {
    list.sort((a,b)=>a-b);
    const p = n=>list[Math.ceil(list.length*n)-1];
    return {samples:list.length,p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)};
  }
  return {matches,stock:260,minimumLive,stepMs:timing(times),exchangeStepMs:timing(exchanges),
    wallMs:performance.now()-start,processBytes:{before,sampledPeak,after:memory(),samplePeriodTicks:50}};
}

console.log(JSON.stringify({
  runtime:process.versions.bun ? 'Bun '+process.versions.bun : 'Node '+process.versions.node,
  rate:RATE,limits:LIMITS,battles:battles(),stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS
},null,2));
