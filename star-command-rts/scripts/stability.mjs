// SPDX-License-Identifier: Apache-2.0
// Opt in with Node or Bun. All sides spend their actual stock through order().
// The harness never writes world state, reveals fog or supplies extra units.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {army, base, createGame, order, step} from '../src/game.js';
import {MAPS, SIZE, d2, valid, pad} from '../src/maps.js';
import {CAPS, RATE, TILE, UNITS, DATA, cargoLimit} from '../src/rules.js';
import {landing} from '../src/spatial.js';
import {think} from '../src/ai.js';

const memory = () => {
  const {rss, heapUsed} = process.memoryUsage();
  return {rss, heapUsed};
};
const peaks = () => ({liveUnits:0, reservedPerSide:0, buildingsPerSide:0, queue:0, shots:0, effects:0});
const mineral = n => assert.ok(Number.isSafeInteger(n) && n >= 0, 'invalid crystal count');
const reserves = s => s.ore.reduce((sum,v) => sum + v.left, 0);

// Check the stock accounts against total mineral removed from the map.
// A destroyed skimmer takes its carried crystal out of circulation.
function audit(s, initial, high) {
  const units = s.sides.map(() => 0), buildings = s.sides.map(() => 0);
  let total = 0;
  for (const vein of s.ore) {
    mineral(vein.left);
    total += vein.left;
  }
  for (const f of s.sides) {
    mineral(f.bank);
    mineral(f.spent);
    mineral(f.refunded);
    mineral(f.delivered);
    mineral(f.discarded);
    assert.ok(f.refunded <= f.spent);
    assert.equal(f.bank, f.initial + f.delivered + f.refunded - f.spent);
    total += f.delivered + f.discarded;
  }
  for (const u of s.units) {
    units[u.side]++;
    assert.ok(s.sides[u.side].alive && u.hp > 0 && u.hp <= u.max);
    assert.ok(valid(u.cell) && (u.next === null || valid(u.next)));
    assert.ok(u.progress >= 0 && u.progress < TILE && u.path.length < SIZE);
    mineral(u.cargo);
    assert.ok(u.cargo <= (u.kind === 'harvester' ? cargoLimit(s.sides[u.side]) : 0));
    total += u.cargo;
  }
  assert.equal(total, initial, 'crystal missing or duplicated');
  for (const b of s.buildings) {
    buildings[b.side]++;
    assert.ok(s.sides[b.side].alive && b.hp > 0 && b.hp <= b.max);
    high.queue = Math.max(high.queue, b.queue.length);
    for (const job of b.queue) {
      if (Object.hasOwn(UNITS,job.kind)) units[b.side]++;
      assert.equal(job.cost, DATA[job.kind].cost);
      assert.ok(job.left > 0 && job.left <= job.total);
    }
  }
  high.liveUnits = Math.max(high.liveUnits, s.units.length);
  high.reservedPerSide = Math.max(high.reservedPerSide, ...units);
  high.buildingsPerSide = Math.max(high.buildingsPerSide, ...buildings);
  high.shots = Math.max(high.shots, s.shots.length);
  high.effects = Math.max(high.effects, s.effects.length);
  assert.ok(high.reservedPerSide <= CAPS.units && high.buildingsPerSide <= CAPS.buildings);
  assert.ok(high.queue <= CAPS.queue && high.shots <= CAPS.shots && high.effects <= CAPS.effects);
  for (const shot of s.shots) assert.ok(shot.life > 0 && valid(shot.from) && valid(shot.at));
  for (const id of s.selected) assert.ok(s.units.some(u => u.id===id) || s.buildings.some(b => b.id===id));
}

function footprint(s) {
  const occupied = new Set(MAPS[s.stage].walls);
  for (const b of s.buildings) {
    for (const site of pad(b.cell)) {
      assert.ok(valid(site) && !occupied.has(site), 'building overlap');
      occupied.add(site);
    }
  }
}

// Encode every field. Both visibility maps are byte arrays, so store their
// exact contents in hex instead of serialising thousands of property names.
function snapshot(s) {
  return JSON.stringify({...s, sides:s.sides.map(f => ({...f,
    visible:Buffer.from(f.visible).toString('hex'), explored:Buffer.from(f.explored).toString('hex')
  }))});
}

function settled(s) {
  assert.ok(s.phase === 'won' || s.phase === 'lost', 'battle did not settle in ' + MAPS[s.stage].name);
  assert.equal(s.phase === 'won', s.winner === 0);
  const state = snapshot(s);
  for (let i=0; i<RATE; i++) step(s, () => assert.fail('cue after settlement'));
  assert.equal(order(s,0,{kind:'pause'}), false);
  assert.equal(snapshot(s), state, 'terminal state changed');
}

// Play two fresh worlds in lockstep. Only the first computes player orders.
// Each rival independently runs its normal controller in both worlds.
function cycle(index, high, trace) {
  const stage = index % MAPS.length, round = Math.floor(index/MAPS.length);
  const options = {doctrine:round % 2 ? 'tide' : 'lumen'};
  const variant = Math.floor(round/4);
  if (round % 4 >= 2) Object.assign(options, {
    mode:'skirmish', foes:1 + variant % 3, level:['cadet','line','ace'][Math.floor(variant/3)%3],
    stock:[200,320,520][Math.floor(variant/9)%3]
  });
  const s = createGame(stage,options), twin = createGame(stage,options);
  const initial = snapshot(s), stock = reserves(s), home = base(s,0);
  function checkpoint() {
    const actual = snapshot(s);
    assert.equal(snapshot(twin), actual, 'replay mismatch at cycle ' + index + ', tick ' + s.tick);
    trace.update(actual);
    footprint(s);
  }
  function send(cmd) {
    const ok = order(s,0,cmd);
    assert.equal(order(twin,0,cmd), ok);
    return ok;
  }
  checkpoint();
  const type = (index + round) % 2 ? 'harvester' : 'scout';
  const producer = home.id;
  const force = army(s,0).map(u => u.id);
  const wait = 1 + (round*17 + stage) % 40;
  assert.ok(send({kind:'select',ids:force}));
  assert.ok(send({kind:'train',type,producer}));
  // Fill the tail, then try one overflow. Only the head should consume
  // work time while the player waits to issue a series of cancellation orders.
  const extra = {kind:'train',type:'scout',producer};
  for (let j=1; j<CAPS.queue; j++) assert.ok(send(extra));
  const full = snapshot(s);
  assert.equal(send(extra),false);
  assert.equal(snapshot(s),full);
  for (let i=0; i<12000 && s.phase==='playing'; i++) {
    if (i === wait) {
      assert.ok(send({kind:'pause'}));
      const parked = snapshot(s);
      step(s);
      step(twin);
      assert.equal(send({kind:'cancel',producer}), false);
      assert.equal(snapshot(s), parked);
      checkpoint();
      assert.ok(send({kind:'resume'}));
      for (let j=1; j<CAPS.queue; j++) assert.ok(send({kind:'cancel',producer}));
      const tail = (CAPS.queue-1)*UNITS.scout.cost;
      assert.equal(s.sides[0].refunded, tail);
      assert.ok(send({kind:'cancel',producer}));
      const {cost,time} = DATA[type];
      assert.equal(s.sides[0].refunded, tail + Math.floor(cost*(time-wait)/time));
      const map = MAPS[stage], cell = map.beacons[round % map.beacons.length];
      assert.ok(send({kind:['patrol','attack','move'][round%3],ids:force,cell}));
      checkpoint();
    } else if (i > wait) {
      if (variant % 4 === 0) {
        think(s,0,(_world,_side,cmd) => send(cmd));
      } else if ((i-wait) % 120 === 1) {
        const fighters = army(s,0);
        const next = ['scout','ranger','harvester'][(round + fighters.length) % 3];
        if (s.sides[0].bank >= DATA[next].cost) send({kind:'train',producer,type:next});
        if (fighters.length) {
          const map = MAPS[stage];
          const target = map.starts.find((_,n) => n && s.sides[n]?.alive);
          const cell = i < 400 ? map.beacons[0] : landing(s,target);
          send({kind:'attack',ids:fighters.map(u=>u.id),cell});
        }
      }
    }
    step(s);
    step(twin);
    audit(s,stock,high);
    if (s.tick % 300 === 0) checkpoint();
  }
  checkpoint();
  settled(s);
  settled(twin);
  assert.equal(snapshot(createGame(stage,options)), initial, 'dirty restart');
  return s;
}

function stability() {
  const high = peaks(), trace = createHash('sha256'), before = memory(), start = performance.now();
  let ticks = 0, won = 0, lost = 0;
  for (let i=0; i<1000; i++) {
    const s = cycle(i,high,trace);
    ticks += s.tick;
    if (s.phase==='won') won++;
    else lost++;
  }
  assert.ok(won && lost);
  return {cycles:won+lost, matchedReplays:won+lost, won, lost, ticksPerPass:ticks, peaks:high,
    traceSHA256:trace.digest('hex'), wallMs:performance.now()-start, processBytes:{before,after:memory()}};
}

// Accumulate a reserve at home, then send it towards the rival colonies.
// The only extra controller is for the player. Rival AI runs unchanged.
function reserve(s, sites, foundries, miners) {
  const own = s.buildings.filter(b => b.side === 0);
  const workers = s.units.filter(u => !u.side && u.kind==='harvester').length;
  if (own.length <= foundries) sites.some(cell => order(s,0,{kind:'build',type:'foundry',cell}));
  for (const b of own) if (!b.queue.length) {
    const type = b.kind==='nexus' ? (workers<miners ? 'harvester' : 'scout') : 'ranger';
    order(s,0,{kind:'train',producer:b.id,type});
  }
  if (s.tick >= 2100 && s.tick % 60===0) {
    const target = MAPS[s.stage].starts.find((_,i) => i && s.sides[i]?.alive);
    order(s,0,{kind:'attack',cell:landing(s,target),ids:army(s,0).map(u=>u.id)});
  }
}

function battles() {
  const before = memory(), sampledPeak = {...before}, start = performance.now();
  const options = {doctrine:'tide',mode:'skirmish',foes:3,stock:520,level:'ace'};
  const matches = [], timings = [];
  for (const stage of [1,4,9]) for (const miners of [6,8]) for (const foundries of [3,4,5]) {
    const s = createGame(stage, options), home = base(s,0), high = peaks(), stock = reserves(s);
    const sites = Array.from({length:SIZE},(_,i)=>i).filter(i => d2(home.cell,i)>7 && d2(home.cell,i)<=32)
      .sort((a,b) => d2(home.cell,a)-d2(home.cell,b));
    let samples = 0;
    for (let i=0; i<12000 && s.phase==='playing'; i++) {
      if (s.tick % RATE === 0) reserve(s,sites,foundries,miners);
      if (s.units.length >= 60) {
        const t = performance.now();
        step(s);
        timings.push(performance.now()-t);
        samples++;
      } else step(s);
      audit(s,stock,high);
      if (s.tick%64 === 0) {
        const point = memory();
        for (const key in point) sampledPeak[key] = Math.max(sampledPeak[key],point[key]);
      }
    }
    settled(s);
    matches.push({map:MAPS[stage].name,targetFoundries:foundries,targetWorkers:miners,
      ticks:s.tick,phase:s.phase,samples,peaks:high});
  }
  assert.ok(timings.length >= 1000, 'only ' + timings.length + ' ticks with at least 60 live units');
  timings.sort((a,b)=>a-b);
  const p = n => timings[Math.ceil(n*timings.length)-1];
  return {options,matches,wallMs:performance.now()-start,
    stepMs:{minimumLiveUnits:60,samples:timings.length,median:p(.5),p95:p(.95),p99:p(.99),max:p(1)},
    processBytes:{before,sampledPeak,after:memory(),samplePeriodTicks:64}};
}

console.log(JSON.stringify({
  runtime:process.versions.bun ? 'Bun '+process.versions.bun : 'Node '+process.versions.node,
  rate:RATE,caps:CAPS,battles:battles(),stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS,
}, null, 2));
