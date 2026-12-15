// SPDX-License-Identifier: Apache-2.0
// Node or Bun, opt in. The two games in a pair receive the same ordinary
// printer commands. Both resolve every moth turn and event independently.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {MAPS} from '../src/scenarios.js';
import {CELLS, W, cells, decode, distance, encode, validCell} from '../src/format.js';
import {createGame, danger, moves, printArea, step} from '../src/game.js';

const seed=0x72415e;
function random(initial) {
  let value=initial;
  return n=>{
    value^=value<<13;
    value^=value>>>17;
    value^=value<<5;
    return (value>>>0)%n;
  };
}

// Keep the source plate's topology and objectives. Vary reflections, pools,
// event schedules and turn limits through the same editor export/import path.
function variation(source,index,pick) {
  const flip=pick(2);
  const rows=source.rows.map(row=>{
    const line=[...row].map(c=>'.~'.includes(c)&&pick(6)===0?(c==='.'?'~':'.'):c);
    if(flip)line.reverse();
    return line.join('');
  });
  if(pick(2))rows.reverse();
  const rounds=8+pick(13);
  return decode(encode({...source,name:'Proof '+index,rows,rounds,
    event:['calm','gust','flood','hatch'][pick(4)],period:2+pick(5),
    quota:source.goal==='hold'?1+pick(rounds):1}));
}

const memory=()=>{
  const {rss,heapUsed}=process.memoryUsage();
  return {rss,heapUsed};
};
function sample(peak) {
  const point=memory();
  for(const k in point)peak[k]=Math.max(peak[k],point[k]);
}
function percentiles(ms) {
  assert.ok(ms.length);
  ms.sort((a,b)=>a-b);
  const p=n=>ms[Math.ceil(ms.length*n)-1];
  return {count:ms.length,p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)};
}

const bounded=(n,max)=>assert.ok(Number.isInteger(n)&&n>=0&&n<=max);
const count=(text,c)=>text.split(c).length-1;
function audit(s,map) {
  const tiles=map.rows.join('');
  assert.equal(s.board.length,CELLS);
  assert.equal(s.ink.length,CELLS);
  assert.equal(s.goal,map.goal);
  assert.equal(s.rounds,map.rounds);
  bounded(s.tick,4*map.rounds);
  bounded(s.round-1,map.rounds-1);
  for(const colour of s.ink)bounded(colour,2);
  assert.equal(s.nests.length,count(tiles,'M'));
  bounded(s.moths.length,s.nests.length);
  assert.ok(s.flash.length<=CELLS&&s.flash.every(validCell));
  bounded(s.crew.length,3);
  assert.equal(new Set(s.crew.map(u=>u.role)).size,s.crew.length);
  const occupied=new Set();
  for(const u of [...s.crew.filter(u=>u.hp>0),...s.moths]) {
    assert.ok(validCell(u.at)&&tiles[u.at]!=='#');
    assert.ok(!occupied.has(u.at),'two actors on one cell');
    occupied.add(u.at);
  }
  for(const u of s.crew) {
    assert.ok(['H','S','B'].includes(u.role));
    bounded(u.hp,u.max);
    if(!u.hp || u.done)assert.equal(moves(s,u).length,0);
  }
  for(const cell of s.parcels)assert.ok(validCell(cell)&&tiles[cell]!=='#');
  const carried=s.crew.filter(u=>u.carrying).length;
  const delivered=map.goal==='parcel'?s.score:0;
  assert.equal(s.parcels.length+carried+delivered,count(tiles,'$'),'mail conservation');
  const target=map.goal==='hold'?map.quota:count(tiles,map.goal==='stamp'?'o':'$');
  bounded(s.score,target);
  assert.equal(s.need,target);
  if(map.goal==='stamp')assert.equal(s.score,s.seals.filter(i=>s.ink[i]===1).length);
  if(s.phase==='won')assert.equal(s.score,target);
}

function refused(s,cmd) {
  const before=JSON.stringify(s);
  assert.equal(step(s,cmd),false);
  assert.equal(JSON.stringify(s),before,'rejected command changed the board');
}

function settled(s) {
  assert.ok(s.reason&&(s.phase==='won'||s.phase==='lost'));
  refused(s,{type:'pass'});
  for(const {role,at} of s.crew)refused(s,{type:'move',role,cell:at});
}

// Mix exploratory moves with a short-sighted printer. No campaign solution
// data or injected positions. Every choice comes from the live move list.
function choose(s,pick) {
  const ready=s.crew.filter(u=>u.hp&&!u.done);
  if(!ready.length||pick(13)===0)return {type:'pass'};
  const u=ready[pick(ready.length)], legal=moves(s,u);
  let targets=s.seals.filter(i=>s.ink[i]!==1);
  if(s.goal==='parcel')targets=u.carrying?[s.board.indexOf('>')]:s.parcels;
  if(!s.open)targets=targets.concat(cells.filter(i=>s.board[i]==='+'));
  const rank=i=>{
    const area=printArea(s,u.role,i);
    const marks=s.goal==='hold'?area.filter(c=>targets.includes(c)).length:Number(targets.includes(i));
    const hits=s.moths.filter(m=>area.includes(m.at)).length;
    const nearest=Math.min(12,...targets.map(c=>distance(c,i)));
    return 9*marks+5*hits-nearest+pick(5);
  };
  let cell=legal[pick(legal.length)];
  if(pick(4)) {
    let best=-Infinity;
    for(const i of legal) {
      const value=rank(i);
      if(value>best){cell=i;best=value;}
    }
  }
  return {type:'move',role:u.role,cell};
}

function stability() {
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const states=createHash('sha256'),commands=createHash('sha256'),custom=new Set();
  const result={seed,campaign:0,custom:0,won:0,lost:0,matched:0,checkpoints:0,
    moves:0,passes:0,rejected:0,goals:{stamp:0,parcel:0,hold:0},events:{calm:0,gust:0,flood:0,hatch:0}};
  for(let index=0;index<1000;index++) {
    const pick=random(seed+index),base=MAPS[Math.floor(index/2)%MAPS.length];
    const map=index%2?variation(base,index,pick):base;
    if(index%2)custom.add(encode({...map,name:'Custom'}));
    result[index%2?'custom':'campaign']++;
    result.goals[map.goal]++;
    result.events[map.event]++;
    const s=createGame(map), twin=createGame(decode(encode(map))), initial=JSON.stringify(s);
    function checkpoint() {
      const snapshot=JSON.stringify(s);
      assert.equal(JSON.stringify(twin),snapshot,'divergent replay on '+map.name+' tick '+s.tick);
      states.update(snapshot);
      result.checkpoints++;
      audit(s,map);
    }
    checkpoint();
    for(const cmd of [null,{type:'pass',cell:0},{type:'move',role:'M',cell:0},
      {type:'move',role:s.crew[0].role,cell:CELLS},{type:'move',role:s.crew[0].role,cell:'0'}]) {
      refused(s,cmd);
      result.rejected++;
    }
    while(s.phase==='playing') {
      const cmd=choose(s,pick), tick=s.tick, round=s.round, score=s.score;
      const pass=cmd.type==='pass';
      const risk=pass?danger(s):[];
      const hp=s.crew.map(u=>u.hp);
      assert.ok(tick<4*map.rounds,'turn limit');
      commands.update(JSON.stringify(cmd));
      assert.ok(step(s,cmd));
      assert.ok(step(twin,cmd));
      assert.equal(s.tick,tick+1);
      assert.equal(s.round,round+Number(pass&&s.phase==='playing'));
      assert.ok(s.score>=score&&s.score<=score+1);
      for(const [i,u] of s.crew.entries())if(u.hp<hp[i])assert.ok(risk.includes(u.at),'unmarked damage');
      if(!pass&&s.phase==='playing') {
        refused(s,cmd); // A spent printer cannot act twice.
        result.rejected++;
      }
      result[pass?'passes':'moves']++;
      checkpoint();
    }
    settled(s);
    settled(twin);
    assert.equal(JSON.stringify(createGame(map)),initial,'dirty restart');
    result[s.phase]++;
    result.matched++;
    sample(sampledPeak);
  }
  assert.equal(custom.size,500,'repeated custom rules and board');
  assert.ok(result.won&&result.lost);
  return {...result,commandSHA256:commands.digest('hex'),stateSHA256:states.digest('hex'),
    wallMs:performance.now()-start,processBytes:{before,sampledPeak,after:memory(),samplePeriodCycles:1}};
}

// Moth Parliament has all three printers, nine seals and eight nests.
// Profile ordinary moves and end-of-round processing separately. Measure
// step() only while all eleven actors are present. Keep input generation,
// validation, danger overlays, rendering and audio outside this interval.
function dense() {
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const moveMs=[],passMs=[],pulseMs=[];
  const cycles=200;
  // The alternate layout puts the nine plates in Squid's opening reach.
  // This keeps a perfect guard possible until the first scheduled event.
  const quay=['..o...M.M','..o.#.M..','.Bo.#...M','.Sooo.M..',
    '.Ho.#...M','..o.#.M..','..o...M..'];
  let peakTick=0;
  for(let i=0;i<cycles;i++) {
    const alternate=i%4>=2;
    const map=decode(encode({...MAPS[8],rows:alternate?quay:MAPS[8].rows,
      rounds:20,quota:20,event:i%2?'hatch':'gust',period:2}));
    const s=createGame(map),pick=random(seed*2+i);
    assert.equal(s.nests.length,8);
    assert.equal(s.seals.length,9);
    assert.equal(s.crew.length,3);
    while(s.phase==='playing') {
      const cmd=alternate&&!s.tick?{type:'move',role:'S',cell:3*W+2}:choose(s,pick);
      const busy=s.crew.every(u=>u.hp>0)&&s.moths.length===8;
      const pass=cmd.type==='pass', event=pass&&s.round%map.period===0;
      const t=performance.now();
      const ok=step(s,cmd);
      const elapsed=performance.now()-t;
      assert.ok(ok);
      if(busy) {
        (pass?passMs:moveMs).push(elapsed);
        if(event)pulseMs.push(elapsed);
      }
      audit(s,map);
    }
    settled(s);
    peakTick=Math.max(peakTick,s.tick);
    sample(sampledPeak);
  }
  return {cycles,actors:11,peakTick,stepMs:percentiles(moveMs.concat(passMs)),
    moveMs:percentiles(moveMs),passMs:percentiles(passMs),
    eventPassMs:percentiles(pulseMs),wallMs:performance.now()-start,
    processBytes:{before,sampledPeak,after:memory(),samplePeriodCycles:1}};
}

console.log(JSON.stringify({
  runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  stability:stability(),dense:dense(),processMaxRSSKiB:process.resourceUsage().maxRSS
},null,2));
