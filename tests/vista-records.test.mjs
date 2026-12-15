// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,HZ,LIMIT} from '../need4speed2/src/game.js';
import {TRACKS} from '../need4speed2/src/tracks.js';
import {capture,restore,records,finishKey,trialKey,TARGET} from '../need4speed2/src/records.js';
import {createTour} from '../need4speed2/src/tour.js';
import {drive} from './vista-plan.mjs';

const progress='games2.need4speed2.cleared.v1';
function memory(){
  const values=new Map();
  return {values,getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
}

// Drive through the public event API. Recording starts at the grid and
// continues for every tick, including neutral controls before a late start.
function run(stage,mode,delay=0,id=0,analog=false){
  const s=createGame(stage,id,mode),trace=[],positions=[];
  const record=()=>positions.push([s.cars[0].distance,s.cars[0].offset]);
  record();
  while(s.phase==='racing'){
    assert.ok(s.tick<LIMIT);
    const cmd=s.tick<delay?{}:drive(s);
    if(analog&&cmd.steer)cmd.steer*=.857;
    if(mode==='trial')capture(trace,cmd);
    assert.equal(step(s,cmd),true);
    record();
  }
  const data={format:1,stage,id,ticks:s.tick,trace};
  return {s,trace,positions,data,raw:JSON.stringify(data)};
}
function compare(ghost,race){
  const {s,positions}=race;
  assert.equal(ghost.ticks,s.tick);
  assert.equal(ghost.id,s.cars[0].id);
  assert.deepEqual(ghost.splits,s.splits);
  for(let tick=0;tick<=s.tick;tick++){
    const pose=ghost.at(tick);
    assert.equal(pose.id,ghost.id);
    assert.equal(pose.distance,positions[tick][0]);
    assert.equal(pose.offset,positions[tick][1]);
  }
}

test('Apex Vista admits ten input-only time trials and replays every ghost sample after reload',()=>{
  const store=memory(),book=records(()=>store);
  for(const [stage,t] of TRACKS.entries()){
    const trial=run(stage,'trial');
    const {s,trace,raw}=trial;
    assert.equal(s.phase,'won',t.name);
    assert.ok(s.tick<=t.trial*HZ);
    assert.ok(trace.length<s.tick&&raw.length<=65536);
    assert.equal(trace.reduce((sum,n)=>sum+Math.floor(n/1024),0),s.tick);
    assert.equal(book.best(stage),null);
    assert.ok(book.settle(s,trace));
    assert.equal(book.settle(s,trace),false);
    assert.equal(store.getItem(trialKey(stage)),raw);
    assert.equal(store.getItem(finishKey(stage)),null);
    const ghost=records(()=>store).best(stage);
    compare(ghost,trial);
    assert.equal(ghost.at(s.tick).distance,t.length*2);
    for(const bad of [-1,s.tick+1,.5,Infinity,null,'0',NaN])assert.equal(ghost.at(bad),null);
  }
  assert.equal(store.values.size,10);
  assert.equal(store.getItem(progress),null);
  assert.equal(book.league(0).points,0);
  assert.equal(book.league(9).points,0);
});

test('Apex Vista ghost steering uses the same quantization as every car and returns owned poses',()=>{
  for(let id=0;id<4;id++){
    const trial=run(2,'trial',17,id,true);
    const ghost=restore(trial.raw,2);
    compare(ghost,trial);
    ghost.at(165).offset=500;
    assert.equal(ghost.at(165).offset,trial.positions[165][1]);
    ghost.splits[0]=0;
    assert.deepEqual(restore(trial.raw,2).splits,trial.s.splits);
  }
  const compact=[];
  for(const steer of [-1,-.996,-.99,.998,1])capture(compact,{steer,throttle:true});
  assert.deepEqual(compact,[2*1024+256,1024+257,2*1024+456]);
  let reads=0;
  const getter=Object.defineProperty({},'throttle',{enumerable:true,get(){reads++;return true;}});
  const before=[...compact];
  for(const cmd of [getter,null,{brake:0},{steer:NaN},{steer:1.1},{speed:80}]){
    assert.throws(()=>capture(compact,cmd),RangeError);
    assert.deepEqual(compact,before);
  }
  assert.equal(reads,0);
  assert.throws(()=>capture(new Array(LIMIT).fill(1124),{}),RangeError);
});

test('Apex Vista ignores incompatible, nonnumeric, truncated and noncanonical ghost data',()=>{
  const trial=run(0,'trial');
  const {data,raw}=trial;
  const bad=['{"format":1,"stage":0,"id":0,"ticks":1,"trace":[{"toString":null}]}',
    null,undefined,1,{},'','{','[]','null',raw+' '.repeat(65537)];
  for(const changes of [{format:0},{format:'1'},{stage:1},{stage:'0'},{id:4},{id:-1},{id:.5},
    {ticks:0},{ticks:1.1},{ticks:LIMIT+1},{ticks:data.ticks-1},{ticks:data.ticks+1},
    {ghost:{}},{trace:null},{trace:undefined},{trace:{}},{trace:[]},{trace:[...data.trace,1024]},
    {trace:data.trace.slice(0,-1)},{trace:[data.ticks*1024+100]}])
    bad.push(JSON.stringify({...data,...changes}));
  for(const sample of [0,-100,1.5,1023,1024+201,1024+255,1024+767,(LIMIT+1)*1024,
    Number.MAX_SAFE_INTEGER+1,'1124',true,false,null,[],{},[1124],{valueOf:null}]){
    bad.push(JSON.stringify({...data,trace:[sample,...data.trace.slice(1)]}));
  }
  const split=[...data.trace];
  const index=split.findIndex(v=>v>=2048);
  assert.ok(index>=0);
  const n=split[index];
  split.splice(index,1,1024+n%1024,n-1024);
  bad.push(JSON.stringify({...data,trace:split}));
  const store=memory(),book=records(()=>store);
  for(const input of bad){
    assert.equal(restore(input,0),null);
    store.setItem(trialKey(0),input);
    assert.equal(book.best(0),null);
    assert.equal(store.values.get(trialKey(0)),input);
  }
  assert.equal(restore(raw,1),null);
  assert.ok(book.settle(trial.s,trial.trace));
  assert.equal(store.getItem(trialKey(0)),raw);
});

test('Apex Vista records a completed over-par trial and only replaces it with a faster finish',()=>{
  const store=memory(),book=records(()=>store);
  const later=run(0,'trial',1000),earlier=run(0,'trial');
  assert.equal(later.s.phase,'lost');
  assert.equal(later.s.note,'Over par');
  assert.equal(book.settle(later.s,later.trace),true);
  compare(book.best(0),later);
  assert.equal(book.settle(earlier.s,earlier.trace.slice(1)),false);
  assert.equal(store.getItem(trialKey(0)),later.raw);
  assert.equal(book.settle(earlier.s,earlier.trace),true);
  assert.equal(book.settle(later.s,later.trace),false);
  assert.equal(store.getItem(trialKey(0)),earlier.raw);
  store.setItem(trialKey(0),'bad');
  compare(book.best(0),earlier);
  assert.equal(records(()=>store).best(0),null);
});

test('Apex Vista unfinished races and timeouts cannot replace a best result',()=>{
  const store=memory(),book=records(()=>store);
  for(const mode of ['series','trial']){
    const {s,trace}=run(0,mode);
    assert.ok(book.settle(s,trace));
    const current=createGame(0,0,mode),before=[...store.values];
    assert.equal(book.settle(current,[]),false);
    while(current.phase==='racing')step(current,{brake:true});
    assert.equal(current.note,'Out of time');
    assert.equal(book.settle(current,[]),false);
    assert.deepEqual([...store.values],before);
  }
});

test('Apex Vista stores best series placements, rejects fourth and isolates each division',()=>{
  const store=memory(),book=records(()=>store);
  for(const [delay,place,improved] of [[1100,4,false],[800,3,true],[500,2,true],[800,3,false],[0,1,true]]){
    const {s}=run(0,'series',delay);
    assert.equal(s.place,place);
    assert.equal(book.settle(s,[]),improved);
    assert.equal(book.settle(s,[]),false);
    const best=delay===800&&!improved?2:place;
    assert.equal(store.getItem(finishKey(0)),best===4?null:String(best));
    assert.equal(records(()=>store).league(4).places[0],best);
    assert.equal(book.league(9).points,0);
  }
  assert.equal(store.getItem(trialKey(0)),null);
  assert.equal(store.getItem(progress),null);
  assert.equal(store.values.size,1);
});

test('Apex Vista requires both 34 points and five valid podiums to win a league',()=>{
  assert.equal(TARGET,34);
  const store=memory(),book=records(()=>store);
  for(const entry of ['','4','0','+1',' 1','01','2\n','3.0','3e0','true',null,1]){
    store.setItem(finishKey(0),entry);
    assert.equal(book.league(0).places[0],4);
  }
  for(const [places,points,champion] of [
    [[1,1,1,1,4],40,false],[[2,2,2,2,3],33,false],[[1,2,2,3,3],34,true],[[1,1,1,1,1],50,true],
  ]){
    places.forEach((v,i)=>store.setItem(finishKey(i),String(v)));
    assert.deepEqual(book.league(4),{places,points,champion});
    assert.equal(book.league(5).points,0);
  }
});

test('Apex Vista keeps best results in session on blocked storage, quota failure and stale reads',()=>{
  for(const failure of ['access','read','write']){
    const store=memory(),block=()=>{throw Error(failure);};
    const book=records(failure==='access'?block:()=>({
      getItem:failure==='read'?block:store.getItem,setItem:failure==='write'?block:store.setItem,
    }));
    const trial=run(0,'trial'),series=run(0,'series');
    assert.ok(book.settle(trial.s,trial.trace));
    assert.ok(book.settle(series.s,[]));
    assert.equal(book.temporary,true);
    compare(book.best(0),trial);
    assert.equal(book.league(0).points,10);
    if(failure!=='read')assert.equal(store.values.size,0);
  }
  const store=memory(),book=records(()=>store);
  const slower=run(0,'trial',200),faster=run(0,'trial');
  assert.ok(book.settle(slower.s,slower.trace));
  store.setItem(trialKey(0),faster.raw);
  compare(book.best(0),faster);
  assert.equal(book.settle(slower.s,slower.trace),false);
  assert.equal(store.getItem(trialKey(0)),faster.raw);
});

// The menu adapter reads these four DOM controls. These stand-ins allow
// exercising host storage failure and reload without a browser dependency.
async function menu(store,check,hash=''){
  const picker={options:[],add(option){option.index=this.options.length;this.options.push(option);}};
  const advance={},progressLine={},objective={},choices=[];
  const nodes={'#stage-choice':picker,'#advance':advance,'#progress':progressLine,'#objective':objective};
  for(const node of [picker,advance])node.addEventListener=(name,callback)=>{node[name]=callback;};
  const fields={document:{querySelector:key=>nodes[key]},location:{hash},localStorage:store,
    Option:class{constructor(text,value){Object.assign(this,{text,value});}}};
  const saved=Object.fromEntries(Object.keys(fields).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  try {
    for(const [key,value] of Object.entries(fields))
      Object.defineProperty(globalThis,key,{value,configurable:true});
    const update=createTour('need4speed2',TRACKS,t=>t.name,(...choice)=>choices.push(choice));
    await Promise.resolve();
    await check({picker,advance,line:progressLine,choices,update});
  } finally {
    for(const key of Object.keys(fields)){
      if(saved[key])Object.defineProperty(globalThis,key,saved[key]);
      else delete globalThis[key];
    }
  }
}

test('Apex Vista completes the tour in order through ten real series races and retains both titles',async()=>{
  const store=memory(),book=records(()=>store);
  await menu(store,({picker,advance,line,choices,update})=>{
    for(const [stage] of TRACKS.entries()){
      update(stage,'grid',false);
      assert.equal(picker.options.filter(o=>!o.disabled).length,stage+1);
      picker.selectedIndex=stage+1;
      picker.change();
      assert.equal(choices.length,stage);
      for(const phase of ['playing','paused']){
        update(stage,phase,false);
        assert.equal(picker.disabled,true);
        assert.equal(advance.hidden,true);
      }
      const {s}=run(stage,'series');
      assert.equal(s.phase,'won');
      assert.ok(book.settle(s,[]));
      update(stage,s.phase,true);
      update(stage,s.phase,true);
      assert.equal(store.getItem(progress),String(stage+1));
      assert.equal(advance.hidden,stage===9);
      if(stage!==9){
        advance.click();
        assert.deepEqual(choices.at(-1),[stage+1,true]);
      }
    }
    assert.match(line.textContent,/Complete/);
  });
  const reloaded=records(()=>store);
  assert.ok(reloaded.league(0).champion);
  assert.ok(reloaded.league(9).champion);
  await menu(store,({choices,picker,update})=>{
    assert.deepEqual(choices,[]);
    update(0,'grid',false);
    assert.ok(picker.options.every(o=>!o.disabled));
  },'#campaign');
});

test('Apex Vista menu resumes a partial campaign and retains a session unlock on failed writes',async()=>{
  const store=memory();
  store.setItem(progress,'4');
  await menu(store,({choices,update,picker,advance})=>{
    assert.deepEqual(choices,[[4,false]]);
    update(1,'lost',false);
    assert.equal(advance.value,'4');
    assert.equal(picker.options[5].disabled,true);
    update(1,'won',true);
    assert.equal(store.getItem(progress),'4');
  },'#campaign');
  const blocked=()=>{throw Error('blocked');};
  await menu({getItem:blocked,setItem:blocked},({line,picker,update})=>{
    update(0,'won',true);
    assert.match(line.textContent,/1\/10 cleared · session only/);
    update(1,'lost',false);
    assert.equal(picker.options[1].disabled,false);
    assert.equal(picker.options[2].disabled,true);
  });
  for(const bad of ['-1','0','3e0','3.0','11','09','+4','1\n','{}']){
    store.setItem(progress,bad);
    await menu(store,({update,choices,picker})=>{
      assert.deepEqual(choices,[]);
      update(0,'grid',false);
      assert.equal(picker.options.filter(o=>!o.disabled).length,1);
    },'#campaign');
  }
});
