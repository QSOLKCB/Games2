// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {ACTIONS,CAP,HISTORY,MAX_UNITS,adjacent,alive,allied,audit,createGame,
  income,inspect,legal,offer,score,step} from '../worldconquest/src/game.js';

const pass={type:'pass'};
const pact={type:'pact',with:1};
const move=(from,to,n)=>({type:'move',from,to,n});

function accepted(s,cmd) {
  const tick=s.tick;
  assert.ok(inspect(s,0,cmd),JSON.stringify(cmd));
  assert.equal(step(s,cmd),true);
  assert.equal(s.tick,tick+1);
  assert.equal(audit(s),true);
}
function rejected(s,cmd) {
  const before=JSON.stringify(s);
  assert.equal(inspect(s,0,cmd),null);
  assert.equal(step(s,cmd),false);
  assert.equal(JSON.stringify(s),before,'rejected order changed the simulation');
}
function settled(s,phase,winner) {
  assert.equal(s.phase,phase);
  assert.equal(s.winner,winner);
  assert.ok(s.reason);
  for(const t of s.teams)assert.deepEqual(legal(s,t.id),[]);
  rejected(s,pass);
  rejected(s,{type:'buy'});
}

// Focused fixtures start from an actual chart with a few provinces or
// stock balances adjusted. Include the change in opening population or
// earnings so every subsequent order must still balance the books.
function position(stage,edits) {
  const s=createGame(stage);
  for(const [id,owner,units] of edits) {
    const land=s.lands[id];
    land.owner=owner;
    if(units) {
      s.population+=units-land.units;
      land.units=units;
    }
  }
  assert.ok(audit(s));
  return s;
}
function stock(s,id,gold,grain) {
  const t=s.teams[id];
  t.earned[0]+=gold-t.gold;
  t.earned[1]+=grain-t.grain;
  t.gold=gold;
  t.grain=grain;
  assert.ok(audit(s));
}

test('Worldlines admits exact command records without reading getters or mutating on rejection',()=>{
  const s=createGame(0);
  let reads=0;
  const getter={enumerable:true,get(){reads++;return 'pass';}};
  for(const cmd of [null,undefined,'pass',1,[],{},Object.create(pass),Object.assign(Object.create(null),pass),
    new String('pass'),{type:'constructor'},{type:'__proto__'},{type:['pass']},{...pass,at:6},
    {...pass,[Symbol()]:0},Object.defineProperty({...pass},'extra',{value:true}),
    Object.defineProperty({},'type',getter),Object.defineProperty({type:'fort'},'at',getter),
    {type:'move',from:6,to:7},{type:'move',from:6,to:7,n:1,seed:1}])rejected(s,cmd);
  for(const value of [NaN,Infinity,-Infinity,.5,null,true,-1,24,'6',{},[6],6n,Symbol()]){
    for(const cmd of [{type:'market',at:value},{type:'pact',with:value},move(value,7,1),
      move(6,value,1),move(6,7,value)])rejected(s,cmd);
  }
  assert.equal(reads,0);
  assert.equal(s.tick,0);
  accepted(s,Object.freeze({type:'recruit',at:6}));
});

test('Worldlines rejects occupied, distant and empty orders and stops at the turn budget',()=>{
  const s=createGame(0);
  for(const cmd of [move(6,7,0),move(6,7,6),move(6,6,2),move(6,0,2),
    move(6,11,2),move(7,6,1),move(11,10,3),{type:'recruit',at:11},
    {type:'market',at:0},{type:'fort',at:7},{type:'pact',with:0},{type:'pact',with:2}])
    rejected(s,cmd);
  const t=s.teams[0];
  accepted(s,{type:'market',at:6});
  rejected(s,{type:'fort',at:6});
  rejected(s,{type:'market',at:6});
  accepted(s,{type:'recruit',at:6});
  assert.equal(t.gold,0);
  assert.equal(t.grain,5);
  rejected(s,{type:'buy'});
  rejected(s,pact);
  accepted(s,{type:'sell'});
  assert.equal(t.actions,0);
  assert.deepEqual(legal(s,0),[pass]);
  rejected(s,move(6,7,1));
  assert.deepEqual([t.gold,t.grain,t.spent,t.earned],[2,1,[8,6],[2,0]]);
  assert.deepEqual(income(s,0),{gold:5,grain:2,seals:3});
  accepted(s,pass);
  assert.deepEqual([t.gold,t.grain,t.actions,t.earned],[7,3,ACTIONS,[7,2]]);
  accepted(s,{type:'buy'});
  assert.deepEqual([t.gold,t.grain,t.spent,t.earned],[4,7,[11,6],[7,6]]);
  assert.equal(t.prestige,0,'guild seals only accrue on guild charts');
});

test('Worldlines respects storage caps for trades, pact receipts and passive overflow',()=>{
  const s=createGame(0);
  stock(s,0,CAP,CAP);
  rejected(s,{type:'buy'});
  rejected(s,{type:'sell'});
  accepted(s,pass);
  const t=s.teams[0];
  assert.deepEqual([t.gold,t.grain,t.overflow],[CAP,CAP,[3,2]]);
  accepted(s,{type:'fort',at:6});
  rejected(s,{type:'buy'});
  accepted(s,{type:'sell'});
  accepted(s,{type:'buy'});
  assert.deepEqual([t.gold,t.grain],[CAP-5,CAP-1]);
  const full=createGame(0);
  stock(full,1,CAP-2,7);
  rejected(full,pact);
  const exact=createGame(0);
  stock(exact,1,CAP-3,7);
  accepted(exact,pact);
  assert.equal(exact.teams[1].gold,CAP);
});

test('Worldlines permits exact-cap transfers and recruitment while preserving a garrison',()=>{
  const s=position(0,[[7,0,MAX_UNITS-2]]);
  const start=s.population;
  rejected(s,move(6,7,3));
  accepted(s,move(6,7,2));
  assert.equal(s.lands[7].units,MAX_UNITS);
  assert.equal(s.lands[6].units,4);
  assert.equal(s.teams[0].grain,7);
  assert.equal(s.draws,0);
  assert.equal(s.population,start);
  rejected(s,move(6,7,1));
  rejected(s,{type:'recruit',at:7});
  accepted(s,move(7,6,2));
  accepted(s,{type:'recruit',at:7});
  assert.equal(s.lands[7].units,MAX_UNITS);
  assert.deepEqual([s.recruited,s.removed],[2,0]);
});

test('Worldlines transfers pact gold, grants two harvests and requires a quiet round before renewal',()=>{
  const s=createGame(0);
  assert.deepEqual(offer(s,0,1),{price:3,left:0,wait:0});
  accepted(s,pact);
  assert.deepEqual(s.teams.map(t=>[t.gold,t.paid,t.received]),[[5,3,0],[11,0,3]]);
  for(const left of [2,1]){
    assert.ok(allied(s,0,1)&&allied(s,1,0));
    assert.equal(offer(s,1,0).left,left);
    rejected(s,pact);
    assert.deepEqual(income(s,0),{gold:5,grain:2,seals:3});
    accepted(s,pass);
  }
  assert.equal(s.teams[0].gold,15);
  assert.equal(allied(s,0,1),false);
  assert.equal(offer(s,0,1).wait,1);
  assert.deepEqual(income(s,0),{gold:3,grain:2,seals:1});
  rejected(s,pact);
  accepted(s,pass);
  assert.equal(offer(s,0,1).wait,0);
  accepted(s,pact);
});

test('Worldlines forbids incidents in either direction during a pact and embargoes talks after contact',()=>{
  const truce=position(0,[[7,1,2]]);
  accepted(truce,pact);
  rejected(truce,move(6,7,1));
  assert.equal(inspect(truce,1,move(7,6,1)),null);
  const border=position(0,[[7,1]]);
  accepted(border,move(6,7,5));
  for(const wait of [2,1]){
    assert.equal(offer(border,0,1).wait,wait);
    assert.equal(offer(border,1,0).wait,wait);
    rejected(border,pact);
    accepted(border,pass);
  }
  assert.equal(offer(border,0,1).wait,0);
  accepted(border,pact);
});

test('Worldlines closes both directions of a storm lane and restores it next round',()=>{
  const s=createGame(1),cross=move(1,4,1);
  accepted(s,move(0,1,5));
  assert.ok(inspect(s,0,cross));
  accepted(s,pass);
  assert.ok(inspect(s,0,cross));
  accepted(s,pass);
  assert.deepEqual([s.round,s.storm],[3,0]);
  assert.ok(!adjacent(s,1).includes(4)&&!adjacent(s,4).includes(1));
  rejected(s,cross);
  assert.ok(!legal(s,0).some(c=>c.from===1&&c.to===4));
  accepted(s,pass);
  assert.ok(adjacent(s,1).includes(4)&&adjacent(s,4).includes(1));
  accepted(s,cross);
});

test('Worldlines counts only the open home component and checks the chain at round close',()=>{
  const s=position(5,[[1,0],[7,0],[8,0],[4,0],[5,0]]);
  assert.equal(score(s,0),6);
  accepted(s,pass);
  assert.equal(s.storm,0);
  assert.equal(score(s,0),4);
  const separated=position(5,[[0,1],[1,0],[7,0],[8,0]]);
  assert.equal(score(separated,0),0);
  const ready=position(5,[[1,0,9],[7,0,9],[8,0,9],[4,0,9],[5,0,9],[6,0,9]]);
  assert.equal(score(ready,0),ready.need);
  accepted(ready,{type:'market',at:0});
  assert.equal(ready.phase,'playing');
  accepted(ready,pass);
  settled(ready,'won',0);
});

test('Worldlines settles domain, ports, stars and capitals on the decisive action',()=>{
  for(const [stage,from,to,extras] of [[0,6,7,[1,2,4]],[1,1,7,[15,16]],
    [3,13,14,[2,16]],[4,3,4,[]]]) {
    const s=position(stage,[[from,0,12],...extras.map(id=>[id,0]),[to,stage===4?1:-1,1]]);
    assert.equal(score(s,0),s.need-1);
    accepted(s,move(from,to,11));
    assert.equal(score(s,0),s.need);
    assert.equal(s.tick,1);
    assert.equal(s.round,1);
    settled(s,'won',0);
  }
});

test('Worldlines counts guild seals after all rivals act and awards only a unique lead',()=>{
  const baseline=createGame(2);
  accepted(baseline,pass);
  // Set the opening totals one harvest short of a tie or one seal apart.
  for(const margin of [-1,0,1]) {
    const s=createGame(2);
    s.teams[0].prestige=s.need-baseline.teams[0].prestige;
    s.teams[1].prestige=s.need-baseline.teams[1].prestige+margin;
    accepted(s,pass);
    assert.equal(score(s,0),s.need);
    assert.equal(score(s,1),s.need+margin);
    if(!margin) {
      assert.equal(s.round,2);
      assert.equal(s.phase,'playing');
      assert.equal(s.winner,-1);
    }else settled(s,margin<0?'won':'lost',margin<0?0:1);
  }
});

test('Worldlines excludes eliminated leagues from actions, agreements and income',()=>{
  const s=position(2,[[11,-1],[7,1,1],[6,0,12]]);
  const pact12=s.accords.find(p=>p.a===1&&p.b===2);
  pact12.until=3;
  pact12.blocked=4;
  assert.ok(allied(s,1,2));
  accepted(s,move(6,7,11));
  assert.equal(s.phase,'playing');
  assert.equal(alive(s,1),false);
  assert.equal(allied(s,1,2),false);
  assert.equal(offer(s,0,1),null);
  assert.deepEqual(legal(s,1),[]);
  assert.deepEqual(income(s,1),{gold:0,grain:0,seals:0});
  rejected(s,pact);
  const gone=s.teams[1];
  const balance=[gone.gold,gone.grain,gone.prestige];
  accepted(s,pass);
  assert.equal(gone.actions,0);
  assert.deepEqual([gone.gold,gone.grain,gone.prestige],balance);
  const final=position(0,[[11,-1],[7,1,1],[6,0,12]]);
  accepted(final,move(6,7,11));
  assert.ok(score(final,0)<final.need,'eliminated the final rival below the charter threshold');
  settled(final,'won',0);
});

test('Worldlines ends an AI turn immediately on loss of the last human province',()=>{
  const s=position(9,[[0,0,1],[1,1,12]]);
  const waiting=structuredClone(s.teams.slice(2));
  accepted(s,pass);
  settled(s,'lost',1);
  assert.equal(alive(s,0),false);
  assert.equal(s.orders,1);
  assert.equal(s.teams[1].grain,6);
  assert.deepEqual(s.teams.slice(2),waiting,'no further rivals or income after settlement');
});

test('Worldlines bounds history and ends a stalled charter without granting a winner',()=>{
  const s=createGame(3);
  for(let i=0;i<s.limit;i++)accepted(s,pass);
  assert.equal(s.tick,s.limit);
  assert.equal(s.round,s.limit);
  assert.equal(s.log.length,HISTORY);
  assert.equal(s.log[0],s.reason);
  settled(s,'lost',-1);
});

test('Worldlines accounting catches independent population, stock, transfer and action discrepancies',()=>{
  for(const corrupt of [
    s=>s.lands[6].units++, s=>s.teams[0].gold--, s=>s.teams[1].grain++,
    s=>s.teams[1].overflow[0]++, s=>s.teams[1].received++, s=>s.teams[0].actions++,
    s=>s.lands[6].owner=2, s=>s.log.length=HISTORY+1,
  ]) {
    const s=createGame(0);
    assert.ok(audit(s));
    corrupt(s);
    assert.equal(audit(s),false);
  }
});
