// SPDX-License-Identifier: Apache-2.0
// Opt in with Node or Bun. Replay serialized orders against a fresh case.
// A pair includes rejected inputs, final settlement and a clean restart.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {CASES,CAST} from '../src/cases.js';
import {audit,complete,createGame,fieldOrders,quote,step} from '../src/game.js';
import {plan} from '../../tests/cipher-plan.mjs';

const seed=0x56454c41;
function random(initial) {
  let state=initial;
  return n=>{
    state^=state<<13;
    state^=state>>>17;
    state^=state<<5;
    return (state>>>0)%n;
  };
}

function report(answer,pick,conflict,type='file') {
  const events=answer.events.slice();
  let who=answer.who;
  if(conflict==='courier')who=(who+1+pick(CAST.length-1))%CAST.length;
  if(conflict==='timeline') {
    const a=pick(events.length), b=(a+1+pick(events.length-1))%events.length;
    [events[a],events[b]]=[events[b],events[a]];
  }
  return {type,who,events};
}

function fare(m,a,b) {
  return m.edges.find(([x,y])=>(a===x&&b===y)||(a===y&&b===x))[2];
}

// Use the ordinary route as a starting point. Insert one round trip at a
// random stop if the budget allows. No simulation state is set directly.
function detour(s,orders,pick) {
  const m=CASES[s.stage], start=s.at, path=orders.filter(c=>c.type==='go');
  const total=orders.length-path.length+
    path.reduce((sum,c,i)=>sum+fare(m,i?path[i-1].to:start,c.to),0);
  const extra=s.time-total;
  const options=[];
  let at=start;
  for(const [i,c] of orders.entries()) {
    for(const [a,b,cost] of m.edges) {
      if(2*cost<=extra&&(a===at||b===at))options.push([i,at,a===at?b:a]);
    }
    if(c.type==='go')at=c.to;
  }
  if(!options.length)return false;
  const [i,from,to]=options[pick(options.length)];
  orders.splice(i,0,{type:'go',to},{type:'go',to:from});
  return true;
}

function memory() {
  const {rss,heapUsed}=process.memoryUsage();
  return {rss,heapUsed};
}
function percentiles(samples) {
  assert.ok(samples.length);
  samples.sort((a,b)=>a-b);
  const p=n=>samples[Math.ceil(samples.length*n)-1];
  return {count:samples.length,p50:p(.5),p95:p(.95),p99:p(.99),max:p(1)};
}

function stability() {
  const start=performance.now(),before=memory(),sampledPeak={...before};
  const commandHash=createHash('sha256'),stateHash=createHash('sha256');
  const result={seed,matched:0,guided:0,detours:0,exploratory:0,won:0,lost:0,
    stops:0,unspentStops:0,courierErrors:0,timelineErrors:0,lastHourFilings:0,
    checkpoints:0,rejected:0,afterSettlement:0,commands:{go:0,search:0,check:0,review:0,file:0}};
  const peak={tick:0,visited:0,found:0,reviews:0};
  const stages=CASES.flatMap((m,i)=>m.cards.length===6?[i]:[]);
  const dense={stages,pairs:0};
  const timings={go:[],search:[],check:[],review:[],won:[],wrongFile:[],stop:[],refusal:[],settled:[]};
  const unique=new Set();
  assert.equal(CASES.length,10);
  assert.equal(stages.length,5);
  for(let i=0;i<1000;i++) {
    const stage=i%CASES.length, policy=Math.floor(i/CASES.length)%10;
    const pick=random(seed+i), busy=stages.includes(stage);
    const s=createGame(stage), m=CASES[stage], initial=JSON.stringify(s);
    const commands=plan(stage), answer=commands.pop();
    const trace=[];
    let charged=0;
    if(busy)dense.pairs++;
    function checkpoint() {
      assert.equal(audit(s),true);
      assert.equal(s.time,m.limit-charged);
      assert.ok(s.tick<=m.limit+1 && s.time>=0 && s.visited.length<=6 && s.found.length<=m.cards.length);
      assert.equal(complete(s),s.checked&&s.found.length===m.cards.length);
      for(const key of ['visited','found'])peak[key]=Math.max(peak[key],s[key].length);
      for(const key of ['reviews','tick'])peak[key]=Math.max(peak[key],s[key]);
      const snapshot=JSON.stringify(s);
      stateHash.update(snapshot);
      result.checkpoints++;
      return snapshot;
    }
    let previous=checkpoint();
    function issue(cmd,expected=true) {
      const serialized=JSON.stringify(cmd), tick=s.tick, from=s.at, playing=s.phase==='playing';
      const price=quote(s,cmd);
      assert.equal(price>=0,expected,serialized);
      assert.equal(JSON.stringify(s),previous,'price inquiry mutated the case');
      // Time only the primary command, excluding plan choice, quote, replay,
      // serialization, assertions and audit. Deadline stops include the last order.
      const t=busy?performance.now():0;
      const accepted=step(s,cmd);
      const elapsed=busy?performance.now()-t:0;
      assert.equal(accepted,expected,serialized);
      assert.equal(JSON.stringify(cmd),serialized);
      assert.equal(s.tick,tick+Number(accepted));
      let bucket;
      if(!accepted) {
        bucket=playing?'refusal':'settled';
        result.rejected++;
        if(!playing)result.afterSettlement++;
        assert.equal(JSON.stringify(s),previous,'refusal changed state');
      } else {
        assert.ok(playing&&Object.hasOwn(result.commands,cmd.type));
        result.commands[cmd.type]++;
        assert.equal(price,cmd.type==='file'?0:cmd.type==='go'?fare(m,from,cmd.to):1);
        if(cmd.type==='go')assert.ok(price>=1&&price<=3&&s.at===cmd.to);
        charged+=price;
        bucket=cmd.type;
        if(cmd.type==='file') {
          bucket=s.phase==='won'?'won':'wrongFile';
          if(!s.time)result.lastHourFilings++;
        } else if(s.phase==='lost') {
          bucket='stop';
          result.stops++;
          if(s.time)result.unspentStops++;
          assert.equal(complete(s),false);
        }
      }
      if(busy)timings[bucket].push(elapsed);
      previous=checkpoint();
      trace.push({serialized,accepted,snapshot:previous});
    }
    issue(answer,false);
    issue({type:'go',to:s.at},false);
    issue({type:'check'},false);
    if(policy<7) {
      result.guided++;
      if(policy===1||policy===4)result.detours+=Number(detour(s,commands,pick));
      for(const cmd of commands)issue(cmd);
      assert.ok(complete(s));
    } else {
      result.exploratory++;
      // One policy prefers research, another spends its hours riding
      // trams. The third explores uniformly among admitted field orders.
      while(s.phase==='playing'&&!complete(s)) {
        const choices=fieldOrders(s);
        const preferred=choices.filter(c=>policy===7?c.type!=='go':policy===8?c.type==='go':true);
        const options=preferred.length?preferred:choices;
        assert.ok(options.length);
        issue(options[pick(options.length)]);
      }
    }
    if(complete(s)) {
      assert.deepEqual(fieldOrders(s),[]);
      issue({type:'search'},false);
      issue({...answer,events:answer.events.map(()=>answer.events[0])},false);
      const reviews=policy===0?0:policy===2?s.time:pick(s.time+1);
      for(let j=0;j<reviews;j++)issue(report(answer,pick,['courier','timeline','correct'][pick(3)],'review'));
      assert.equal(s.reviews,reviews);
      if(!s.time)issue({...answer,type:'review'},false);
      const conflict=policy===3||policy===5?'courier':policy===4||policy===6?'timeline':'correct';
      issue(report(answer,pick,conflict));
      assert.equal(s.phase,conflict==='correct'?'won':'lost');
      if(conflict!=='correct')result[conflict+'Errors']++;
    }
    assert.ok(s.reason && (s.phase==='won'||s.phase==='lost'));
    assert.deepEqual(fieldOrders(s),[]);
    for(const cmd of [answer,{...answer,type:'review'},{type:'go',to:m.start}])issue(cmd,false);

    const replay=createGame(stage);
    assert.equal(JSON.stringify(replay),initial);
    const inputs=JSON.stringify([stage,trace.map(row=>JSON.parse(row.serialized))]);
    unique.add(inputs);
    commandHash.update(inputs);
    for(const {serialized,accepted,snapshot} of trace) {
      assert.equal(step(replay,JSON.parse(serialized)),accepted);
      assert.equal(JSON.stringify(replay),snapshot,'state diverged in pair '+i);
    }
    assert.equal(JSON.stringify(createGame(stage)),initial,'dirty restart');
    result[s.phase]++;
    result.matched++;
    const now=memory();
    for(const k in now)sampledPeak[k]=Math.max(sampledPeak[k],now[k]);
  }
  assert.equal(result.matched,1000);
  assert.equal(dense.pairs,500);
  assert.equal(result.lost,result.stops+result.courierErrors+result.timelineErrors);
  assert.equal(result.won+result.lost,result.matched);
  assert.ok(result.detours&&result.lastHourFilings&&result.unspentStops);
  for(const [name,samples] of Object.entries(timings))dense[name+'Ms']=percentiles(samples);
  return {...result,distinctInputs:unique.size,peak,commandSHA256:commandHash.digest('hex'),
    stateSHA256:stateHash.digest('hex'),dense,wallMs:performance.now()-start,
    processBytes:{before,sampledPeak,after:memory(),samplePeriodCycles:1}};
}
console.log(JSON.stringify({runtime:process.versions.bun?'Bun '+process.versions.bun:'Node '+process.versions.node,
  stability:stability(),processMaxRSSKiB:process.resourceUsage().maxRSS},null,2));
