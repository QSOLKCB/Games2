// SPDX-License-Identifier: Apache-2.0
// Opt in with Node or Bun. The tests choose only public human orders.
// Rivals, storms and contests resolve independently in each replay.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {MAPS} from '../src/maps.js';
import {audit,createGame,inspect,legal,step} from '../src/game.js';

const seed=0x4d4354;
const styles=['calm','normal','bold'];
const actions=['buy','sell','recruit','fort','market','pact','move','pass'];
function random(initial) {
  let state=initial;
  return n=>{
    state^=state<<13;
    state^=state>>>17;
    state^=state<<5;
    return (state>>>0)%n;
  };
}

// The policy varies between economic investment, frontier expansion and
// random exploration. It has no campaign scripts or access to future rolls.
function choose(s,pick) {
  const choices=legal(s,0);
  assert.ok(choices.some(c=>c.type==='pass'));
  if(pick(4)===0)return choices[pick(choices.length)];
  let winner, best=-Infinity;
  for(const cmd of choices) {
    let score=pick(16);
    if(cmd.type==='move') {
      const dest=s.lands[cmd.to];
      if(dest.owner!==0)score+=cmd.n+4-dest.units;
    }
    if(cmd.type==='recruit'||cmd.type==='market')score+=6;
    if(cmd.type==='pass')score-=5;
    if(score>best){winner=cmd;best=score;}
  }
  return winner;
}

const bounded=(n,min,max)=>assert.ok(Number.isSafeInteger(n)&&n>=min&&n<=max);
function verify(s,map,peak) {
  assert.equal(audit(s),true);
  bounded(s.round,1,map.limit);
  bounded(s.tick,0,4*map.limit);
  bounded(s.orders,0,3*s.teams.length*s.round);
  bounded(s.draws,0,s.orders);
  bounded(s.log.length,0,24);
  assert.equal(s.lands.length,24);
  assert.equal(s.teams.length,map.seats.length);
  bounded(s.storm,-1,map.lanes.length-1);
  let units=0;
  for(const [id,land] of s.lands.entries()) {
    const tile=map.rows[Math.floor(id/6)][id%6];
    if(tile==='.'){assert.equal(land,null);continue;}
    assert.equal(land.id,id);
    bounded(land.units,1,12);
    bounded(land.owner,-1,s.teams.length-1);
    units+=land.units;
  }
  for(const team of s.teams) {
    bounded(team.actions,0,3);
    for(const field of ['gold','grain','prestige']){
      bounded(team[field],0,field==='prestige'?Number.MAX_SAFE_INTEGER:99);
      peak[field]=Math.max(peak[field],team[field]);
    }
  }
  assert.equal(units,s.population+s.recruited-s.removed);
  peak.orders=Math.max(peak.orders,s.orders);
  peak.units=Math.max(peak.units,units);
  peak.tick=Math.max(peak.tick,s.tick);
}

function refused(s,cmd) {
  const before=JSON.stringify(s);
  assert.equal(step(s,cmd),false);
  assert.equal(JSON.stringify(s),before,'changed state on rejection of '+JSON.stringify(cmd));
}

function memory() {
  const {rss,heapUsed}=process.memoryUsage();
  return {rss,heapUsed};
}
function sample(peak) {
  const now=memory();
  for(const key in now)peak[key]=Math.max(peak[key],now[key]);
}
function percentiles(samples) {
  assert.ok(samples.length);
  samples.sort((a,b)=>a-b);
  const p=n=>samples[Math.ceil(samples.length*n)-1];
  return {count:samples.length,p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)};
}

function stability() {
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const stateHash=createHash('sha256'),commandHash=createHash('sha256');
  const peak={tick:0,orders:0,units:0,gold:0,grain:0,prestige:0};
  const result={seed,matched:0,campaign:0,skirmish:0,calm:0,normal:0,bold:0,
    won:0,lost:0,contests:0,checkpoints:0,rejected:0,stormTurns:0,
    commands:Object.fromEntries(actions.map(name=>[name,0]))};
  const dense={stage:9,lands:24,teams:4,pairs:0};
  const orderMs=[],roundMs=[];
  assert.equal(MAPS.length,10);
  for(let i=0;i<1000;i++) {
    const stage=Math.floor(i/2)%MAPS.length,map=MAPS[stage];
    const pick=random(seed+i);
    const options=i%2 ? {style:styles[i%3],seed:i===1?1:i===3?0xffffffff:1+pick(0xffffffff)} : undefined;
    const fresh=()=>options?createGame(stage,{...options}):createGame(stage);
    const s=fresh(), twin=fresh(), initial=JSON.stringify(s);
    if(options) {result.skirmish++;result[options.style]++;}
    else result.campaign++;
    if(stage===dense.stage)dense.pairs++;
    commandHash.update(JSON.stringify({stage,options}));
    function checkpoint() {
      const snapshot=JSON.stringify(s);
      assert.equal(JSON.stringify(twin),snapshot,'replay mismatch in pair '+i+' at tick '+s.tick);
      stateHash.update(snapshot);
      verify(s,map,peak);
      result.checkpoints++;
    }
    checkpoint();
    for(const invalid of [null,{type:'pass',at:0},{type:'pact',with:0},{type:'fort',at:24},
      {type:'recruit',at:-1},{type:'move',from:0,to:1,n:0}]) {
      refused(s,invalid);
      result.rejected++;
    }
    while(s.phase==='playing') {
      const cmd=choose(s,pick), tick=s.tick, round=s.round;
      const pass=cmd.type==='pass';
      const {gold,grain,actions:remaining}=s.teams[0], draws=s.draws;
      const quote=inspect(s,0,cmd);
      assert.ok(quote);
      assert.ok(tick<4*map.limit,'too many actions');
      assert.ok(Object.hasOwn(result.commands,cmd.type));
      if(pass&&s.storm>=0)result.stormTurns++;
      result.commands[cmd.type]++;
      commandHash.update(JSON.stringify(cmd));
      // Measure the primary step only on the complete continent while all
      // four leagues retain provinces. A pass includes the entire AI turn.
      const busy=stage===dense.stage&&s.teams.every((_,id)=>s.lands.some(l=>l.owner===id));
      const t=busy?performance.now():0;
      const accepted=step(s,cmd);
      if(busy)(pass?roundMs:orderMs).push(performance.now()-t);
      assert.equal(accepted,true,'legal order rejected '+JSON.stringify(cmd));
      assert.equal(step(twin,{...cmd}),true);
      if(!pass){
        assert.equal(s.teams[0].actions,remaining-1);
        assert.equal(s.teams[0].gold,gold-quote.gold+(cmd.type==='sell'?2:0));
        assert.equal(s.teams[0].grain,grain-quote.grain+(cmd.type==='buy'?4:0));
        assert.equal(s.draws,draws+Number(Boolean(quote.contest)));
        if(quote.contest) {
          const {attack,guard,wins}=quote.contest;
          const [left,right]=s.last.faces;
          let expected=0;
          for(let a=1;a<=8;a++)for(let b=1;b<=8;b++)expected+=Number(attack+a>guard+b);
          assert.equal(wins,expected);
          assert.equal(s.last.won,attack+left>guard+right);
          assert.equal(s.lands[cmd.to].owner===0,s.last.won);
          result.contests++;
        }
      }
      assert.equal(s.tick,tick+1);
      assert.equal(s.round,round+Number(pass&&s.phase==='playing'));
      checkpoint();
    }
    assert.ok(s.phase==='won'||s.phase==='lost');
    assert.ok(s.reason);
    assert.equal(s.winner===0,s.phase==='won');
    for(const settled of [s,twin]) {
      assert.deepEqual(legal(settled,0),[]);
      refused(settled,{type:'pass'});
      refused(settled,{type:'recruit',at:map.seats[0]});
      result.rejected+=2;
    }
    assert.equal(JSON.stringify(fresh()),initial,'dirty restart');
    result[s.phase]++;
    result.matched++;
    sample(sampledPeak);
  }
  assert.equal(result.matched,1000);
  assert.ok(result.won&&result.lost&&result.stormTurns&&result.contests);
  for(const type of actions)assert.ok(result.commands[type],type+' was not exercised');
  assert.equal(dense.pairs,100);
  return {...result,peak,commandSHA256:commandHash.digest('hex'),stateSHA256:stateHash.digest('hex'),
    dense:{...dense,orderMs:percentiles(orderMs),passMs:percentiles(roundMs)},
    wallMs:performance.now()-start,processBytes:{before,sampledPeak,after:memory(),samplePeriodCycles:1}};
}

console.log(JSON.stringify({runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS},null,2));
