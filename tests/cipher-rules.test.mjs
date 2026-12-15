// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {CASES,CAST} from '../future-detective/src/cases.js';
import {audit,available,complete,cost,createGame,fieldOrders,quote,step} from '../future-detective/src/game.js';
import {plan} from './cipher-plan.mjs';

const search = {type:'search'}, check = {type:'check'};
const go = to => ({type:'go',to});
const file = (who=3,events=[3,0,1,4]) => ({type:'file',who,events});
const review = (...args) => ({...file(...args),type:'review'});

function refused(s,c) {
  const before = structuredClone(s);
  assert.equal(quote(s,c),-1);
  assert.equal(step(s,c),false);
  assert.deepEqual(s,before);
}
function accept(s,c,price=1) {
  const before = structuredClone(s);
  assert.equal(quote(s,c),price);
  assert.deepEqual(s,before);
  assert.equal(step(s,c),true);
  assert.equal(s.tick,before.tick+1);
  assert.equal(s.time,before.time-price);
  assert.deepEqual(s.last,c);
  assert.equal(audit(s),true);
}
function settled(s,phase) {
  assert.equal(s.phase,phase);
  assert.ok(s.reason);
  assert.deepEqual(fieldOrders(s),[]);
  const answer = plan(s.stage).at(-1);
  for(const c of [search,check,go(1),answer,{...answer,type:'review'}])refused(s,c);
}
function gathered() {
  const s=createGame(0);
  for(const c of plan(0).slice(0,-1))accept(s,c);
  assert.ok(complete(s));
  return s;
}

const badNumbers=[NaN,Infinity,-Infinity,-1,.25,Number.MAX_SAFE_INTEGER+1,'1',true,null,
  undefined,1n,Symbol(),[1],{},new Number(1)];
test('Cipher Atlas starts each case with separate collections and an exact hour budget',()=>{
  for (const stage of [...badNumbers,10])assert.throws(()=>createGame(stage),RangeError);
  for(const [stage,m] of CASES.entries()) {
    const a=createGame(stage), b=createGame(stage);
    assert.deepEqual(a,{stage,time:m.limit,at:m.start,visited:[m.start],found:[],checked:false,
      tick:0,phase:'playing',reason:'',reviews:0,tip:'',last:null});
    assert.deepEqual(a,b);
    assert.notEqual(a.found,b.found);
    assert.notEqual(a.visited,b.visited);
    assert.equal(audit(a),true);
    assert.equal(complete(a),false);
    assert.equal(available(a,m.start),true);
    accept(a,search);
    assert.deepEqual(b,createGame(stage));
    refused(a,search);
  }
});

test('Cipher Atlas rejects inherited, hidden, surplus or computed commands without reading getters',()=>{
  const s=createGame(0);
  let reads=0;
  const getter={enumerable:true,get(){reads++;return 1;}};
  const coerce={valueOf(){reads++;return 1;},toString(){reads++;return 'search';}};
  for (const c of [null,undefined,0,false,'search',[],{},new Date(0),Object.create(search),
    Object.assign(Object.create(null),search),{type:'constructor'},{type:'__proto__'},
    {type:['search']},{type:coerce},{type:'go'},{...search,to:0},{...go(1),time:0},
    Object.defineProperty({},'type',{value:'search'}),
    Object.defineProperty({...search},'extra',{value:true}),{...search,[Symbol()]:true},
    Object.defineProperty({},'type',getter),Object.defineProperty({type:'go'},'to',getter),
    Object.defineProperty({...search},'extra',getter)])refused(s,c);
  for (const value of [...badNumbers,coerce,0,6])refused(s,go(value));
  assert.equal(reads,0);
  accept(s,Object.freeze(go(1)));
  assert.deepEqual(s.visited,[0,1]);
});

test('Cipher Atlas requires exactly the case records in a dense data-only report',()=>{
  const s=gathered();
  const {events}=file();
  let reads=0;
  const getter={enumerable:true,get(){reads++;return 3;}};
  const sparse=events.slice();
  delete sparse[0];
  const hidden=Object.defineProperty(events.slice(),0,{enumerable:false});
  for(const make of [review,file]) {
    for(const who of [...badNumbers,CAST.length])refused(s,{...make(),who});
    for(const invalid of [null,undefined,{},'3014',new Uint8Array(events),events.slice(1),[...events,2],
      new Array(1_000_000),sparse,hidden,[3,0,1,1],[3,0,1,2],[3,0,1,6],
      Object.setPrototypeOf(events.slice(),null),
      Object.defineProperty(events.slice(),0,getter),
      Object.defineProperty(events.slice(),'slice',getter),
      Object.assign(events.slice(),{[Symbol()]:true}),
      ...badNumbers.map(n=>[3,0,n,4])])refused(s,{...make(),events:invalid});
    for(const key of ['who','events']) {
      refused(s,Object.defineProperty(make(),key,getter));
      const missing=make();
      delete missing[key];
      refused(s,missing);
    }
    refused(s,{...make(),price:0});
  }
  assert.equal(reads,0);
  accept(s,Object.freeze(review(3,Object.freeze(events))));
  assert.notEqual(s.last.events,events);
  assert.equal(s.reviews,1);
});

test('Cipher Atlas prices direct rides, blocks closed lines and remembers a stop only once',()=>{
  const s=createGame(9), m=CASES[s.stage];
  assert.equal(cost(m,1,4),0);
  refused(s,go(4));
  assert.deepEqual(fieldOrders(s),[search,go(0),go(2)]);
  accept(s,go(2),2);
  accept(s,go(5),3);
  accept(s,go(2),3);
  accept(s,go(1),2);
  assert.deepEqual(s.visited,[1,2,5]);
  assert.equal(s.time,m.limit-10);
  assert.equal(s.tick,4);
  assert.deepEqual(s.found,[]);
});

test('Cipher Atlas requires finding each prerequisite, even if the station has already been visited',()=>{
  const s=createGame(9);
  assert.equal(available(s,2),false);
  accept(s,go(2),2);
  refused(s,search);
  accept(s,go(5),3);
  assert.equal(available(s,2),false);
  accept(s,search);
  assert.equal(available(s,2),true);
  assert.equal(available(s,3),false);
  accept(s,go(2),3);
  accept(s,search);
  assert.equal(available(s,2),false);
  assert.equal(available(s,3),true);
  accept(s,go(4));
  assert.equal(available(s,0),false);
  accept(s,search);
  assert.equal(available(s,0),true);
  assert.deepEqual(s.found,[5,2,4]);
  assert.deepEqual(s.visited,[1,2,5,4]);
});

test('Cipher Atlas withholds filing until all evidence and the local tip check are complete',()=>{
  const s=createGame(0);
  refused(s,file());
  refused(s,review());
  refused(s,check);
  accept(s,search);
  accept(s,go(3));
  refused(s,check);
  accept(s,search);
  accept(s,go(4));
  refused(s,check);
  accept(s,search);
  accept(s,go(1));
  accept(s,search);
  assert.equal(s.found.length,CASES[0].cards.length);
  assert.equal(complete(s),false);
  refused(s,check);
  refused(s,file());
  refused(s,review());
  accept(s,go(4));
  accept(s,go(3));
  assert.ok(fieldOrders(s).some(c=>c.type==='check'));
  accept(s,check);
  assert.equal(complete(s),true);
  assert.deepEqual(fieldOrders(s),[]);
  for(const c of [go(0),check,search])refused(s,c);
  accept(s,file(),0);
  settled(s,'won');
});

test('Cipher Atlas lets an early verification stand but refuses a duplicate or incomplete account',()=>{
  const s=createGame(0);
  for(const c of [go(3),search,check])accept(s,c);
  assert.equal(s.checked,true);
  refused(s,check);
  refused(s,file());
  refused(s,review());
  accept(s,go(0));
  assert.equal(s.checked,true);
  assert.equal(complete(s),false);
  // A station without a case record still permits travel.
  accept(s,go(1));
  accept(s,go(2));
  refused(s,search);
  assert.ok(fieldOrders(s).every(c=>c.type==='go'));
});

test('Cipher Atlas reviews identify a conflict, preserve evidence and copy the proposed sequence',()=>{
  const s=gathered(), before=structuredClone(s);
  const identity=review(7);
  accept(s,identity);
  assert.ok(s.tip.includes(CAST[7]) && s.tip.includes(CASES[0].clues[0].statement));
  identity.who=0;
  identity.events.fill(1);
  assert.deepEqual(s.last,review(7));
  accept(s,review(3,[0,3,1,4]));
  assert.match(s.tip,/Timeline conflict/);
  accept(s,review());
  assert.match(s.tip,/fits every record/);
  assert.deepEqual(s.found,before.found);
  assert.deepEqual(s.visited,before.visited);
  assert.equal(s.phase,'playing');
  assert.equal(s.reviews,3);
  assert.equal(s.time,before.time-3);
  const report=file();
  accept(s,report,0);
  report.events.reverse();
  assert.deepEqual(s.last,file());
  assert.ok(s.reason.includes(CAST[3]) && s.reason.includes(CASES[0].end));
  settled(s,'won');
});

test('Cipher Atlas settles on the filed account even if a different draft passed review',()=>{
  for(const [c,reason] of [[file(0),/conflicts with/],[file(3,[3,1,0,4]),/Timeline conflict/]]) {
    const s=gathered();
    accept(s,review());
    accept(s,c,0);
    assert.match(s.reason,reason);
    assert.ok(s.time>0);
    settled(s,'lost');
    assert.deepEqual(createGame(0).found,[]);
    assert.equal(createGame(0).tip,'');
  }
});

test('Cipher Atlas admits one last filing when the final search or review uses the last hour',()=>{
  for(const detours of [0,3]) {
    const s=createGame(0);
    for(let i=0;i<detours;i++) {
      accept(s,go(1));
      accept(s,go(0));
    }
    for(const c of plan(0).slice(0,-1))accept(s,c);
    const remaining=6-2*detours;
    assert.equal(s.time,remaining);
    for(let i=0;i<remaining;i++)accept(s,review());
    assert.equal(s.time,0);
    assert.equal(s.tick,CASES[0].limit);
    assert.equal(s.phase,'playing');
    refused(s,review());
    accept(s,file(),0);
    assert.equal(s.tick,CASES[0].limit+1);
    settled(s,'won');
  }
});

test('Cipher Atlas ends unfinished cases on exhaustion or when no affordable action remains',()=>{
  const a=createGame(0);
  for(let i=0;i<14;i++)accept(a,go(i%2?0:1));
  assert.equal(a.time,0);
  settled(a,'lost');
  const b=createGame(9);
  accept(b,search);
  for(let i=0;i<10;i++)accept(b,go(i%2?1:0),2);
  assert.equal(b.time,1);
  assert.equal(b.at,1);
  assert.ok(CASES[9].edges.filter(e=>e.slice(0,2).includes(1)).every(e=>e[2]>b.time));
  settled(b,'lost');
  assert.equal(a.reason,b.reason);
});

test('Cipher Atlas replays accepted and refused commands from clean starts without carrying prior tips',()=>{
  const actions=[go(5),check,...plan(0).slice(0,-1),review(2),search,review(),file(),file(7)];
  function replay() {
    const s=createGame(0), trace=[];
    for(const command of actions) {
      const c=JSON.parse(JSON.stringify(command));
      const accepted=step(s,c);
      assert.equal(audit(s),true);
      trace.push({accepted,s:structuredClone(s)});
    }
    settled(s,'won');
    return trace;
  }
  const run=replay();
  assert.equal(run.filter(r=>!r.accepted).length,4);
  assert.deepEqual(replay(),run);
});
