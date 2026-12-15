// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {at} from '../mech-rts/src/maps.js';
import {BASES, BLUEPRINTS, FRAMES, KITS, LIMITS, MODS, RATE, VENT_COST, price, validDesign} from '../mech-rts/src/rules.js';
import {baseAt, canPlace, createGame, inReach, keep, online, order, owned, population, step} from '../mech-rts/src/game.js';

const build = (type,x,y) => ({kind:'build',type,cell:at(x,y)});
const train = (base,design=BLUEPRINTS[0]) => ({kind:'train',id:base.id,design});
const cancel = base => ({kind:'cancel',id:base.id});
const refit = (u,design) => ({kind:'refit',ids:[u.id],design});

// Include both banks, including AI purchases, and independently account for
// recoverable work. No full or partial refund may overflow a glass store.
function audit(s) {
  for (const [side,t] of s.teams.entries()) {
    const sites=s.bases.filter(b=>b.side===side);
    const jobs=sites.flatMap(b=>b.queue);
    const frames=s.units.filter(u=>u.side===side).length+jobs.length;
    assert.equal(population(s,side),frames);
    assert.ok(frames<=LIMITS.frames && sites.length<=LIMITS.bases);
    assert.ok(sites.every(b=>b.queue.length<=LIMITS.queue));
    for (const v of [t.initial,t.glass,t.spent,t.income,t.returned]) assert.ok(Number.isSafeInteger(v)&&v>=0);
    assert.equal(t.initial+t.income+t.returned,t.glass+t.spent);
    let refund=0;
    for (const job of jobs) {
      assert.ok(Number.isSafeInteger(job.left)&&job.left>=0&&job.left<=job.work);
      assert.equal(job.work,FRAMES[job.design[0]].work);
      assert.equal(job.cost,price(job.design));
      refund+=Math.floor(job.cost*job.left/job.work);
    }
    assert.ok(t.glass+refund<=LIMITS.glass);
  }
}
function send(s,a,side=0) {
  assert.equal(order(s,side,a),true,JSON.stringify(a));
  audit(s);
}
function reject(s,a,side=0) {
  const before=structuredClone(s);
  assert.equal(order(s,side,a),false);
  assert.deepEqual(s,before);
}
function advance(s,n) {
  for(let i=0;i<n;i++) {
    assert.ok(step(s));
    audit(s);
  }
}
// Isolate store boundaries without waiting for a full campaign's income.
function stock(s,glass=LIMITS.glass) {
  Object.assign(s.teams[0],{initial:glass,glass});
  audit(s);
}

test('all 27 loadouts cost the sum of their parts, copy inputs and consume one slot for either side',()=>{
  const s=createGame();
  for (const side of [0,1]) {
    const b=keep(s,side), t=s.teams[side], initial=t.glass;
    let count=0;
    for (const frame of Object.keys(FRAMES)) for (const kit of Object.keys(KITS)) for (const mod of Object.keys(MODS)) {
      const design=[frame,kit,mod], cost=FRAMES[frame].cost+KITS[kit].cost+MODS[mod].cost;
      assert.ok(validDesign(design));
      assert.equal(price(design),cost);
      send(s,train(b,design),side);
      design[0]='changed';
      assert.deepEqual(b.queue[0].design,[frame,kit,mod]);
      assert.equal(t.glass,initial-cost);
      assert.equal(population(s,side),3);
      send(s,cancel(b),side);
      assert.equal(t.glass,initial);
      assert.equal(population(s,side),2);
      count++;
    }
    assert.equal(count,27);
    assert.equal(t.spent,t.returned);
    reject(s,cancel(b),side);
  }
});

test('queue limits, tail cancellation and proportional refunds stay exact at the glass ceiling',()=>{
  const s=createGame(), b=keep(s,0), t=s.teams[0];
  stock(s);
  for (const d of BLUEPRINTS.slice(0,3)) send(s,train(b,d));
  assert.equal(b.queue.length,LIMITS.queue);
  reject(s,train(b));
  advance(s,RATE);
  assert.deepEqual(b.queue.map(q=>q.left),[35,78,64]);
  const before=t.glass;
  send(s,cancel(b));
  assert.equal(t.glass-before,price(BLUEPRINTS[2]));
  send(s,cancel(b));
  assert.equal(t.glass,LIMITS.glass-48);
  const partial=Math.floor(48*35/45);
  send(s,cancel(b));
  assert.equal(t.glass,LIMITS.glass-48+partial);
  reject(s,cancel(b));
  advance(s,RATE*7);
  assert.equal(t.glass,LIMITS.glass);
  assert.equal(t.income,48-partial);
});

test('both teams pay full costs and cannot spend, refit or cancel another team’s work',()=>{
  for (const side of [0,1]) {
    const s=createGame(0,{skirmish:true,stock:120});
    const own=keep(s,side), other=keep(s,1-side);
    const unit=owned(s,1-side)[0];
    send(s,train(own,BLUEPRINTS[4]),side);
    assert.equal(s.teams[side].glass,31);
    reject(s,train(own),side);
    reject(s,build('tap',side?15:3,2),side);
    reject(s,train(other),side);
    reject(s,cancel(own),1-side);
    reject(s,refit(unit,['swift','mend','sink']),side);
    send(s,cancel(own),side);
    send(s,build('tap',side?15:3,2),side);
    assert.equal(s.teams[side].glass,120-BASES.tap.cost);
    assert.equal(s.teams[1-side].glass,120);
  }
});

test('queued units across all factories share the live frame cap, even on the launch tick',()=>{
  const s=createGame(), b=keep(s,0);
  stock(s);
  for (const [x,y] of [[2,2],[3,4],[3,6]]) send(s,build('bay',x,y));
  const bays=s.bases.filter(f=>f.side===0&&f.kind==='bay');
  advance(s,BASES.bay.work-1);
  reject(s,train(bays[0]));
  advance(s,1);
  assert.ok(bays.every(online));
  for (const f of [b,...bays]) while(f.queue.length<LIMITS.queue && population(s,0)<LIMITS.frames) send(s,train(f));
  assert.equal(population(s,0),12);
  assert.equal(owned(s,0).length,2);
  const tail=bays.at(-1);
  assert.ok(tail.queue.length<LIMITS.queue);
  reject(s,train(tail));
  advance(s,22);
  assert.equal(owned(s,0).length,2);
  advance(s,1);
  assert.equal(owned(s,0).length,5);
  assert.equal(new Set(owned(s,0).map(u=>u.cell)).size,5);
  assert.equal(b.queue[0].left,22);
  reject(s,train(tail));
  send(s,cancel(b));
  send(s,train(tail));
  advance(s,22);
  assert.equal(owned(s,0).length,6);
  assert.equal(population(s,0),LIMITS.frames);
  reject(s,train(b));
});

test('a frame launches once when the apron is occupied, without stacking or entering a reserved step',()=>{
  const s=createGame(), b=keep(s,0);
  send(s,train(b));
  advance(s,44);
  const before=owned(s,0);
  // Fixture occupies three cardinal launch cells with the fourth reserved.
  before[0].cell=before[0].dest=at(0,5);
  before[1].cell=before[1].dest=at(1,4);
  s.units.push({...before[0],id:s.next++,cell:at(1,6),dest:at(1,6)});
  s.units.push({...before[1],id:s.next++,cell:at(3,5),dest:at(3,5)});
  const moving=s.units.at(-1);
  send(s,{kind:'march',ids:[moving.id],cell:at(2,5)});
  const excluded=new Set(s.units.flatMap(u=>[u.cell,...u.path.slice(0,1)]));
  const id=s.next;
  advance(s,1);
  const fresh=s.units.find(u=>u.id===id);
  assert.ok(fresh && !excluded.has(fresh.cell));
  assert.equal(fresh.frame,'swift');
  assert.equal(b.queue.length,0);
  advance(s,1);
  assert.equal(owned(s,0).length,5);
});

test('incomplete taps produce no glass or reach, then power a remote bay at double production speed',()=>{
  const s=createGame(), t=s.teams[0];
  send(s,build('tap',3,2));
  const tap=baseAt(s,at(3,2));
  assert.ok(tap.linked && !online(tap));
  advance(s,33);
  assert.equal(t.income,6);
  assert.equal(inReach(s,0,at(6,2)),false);
  reject(s,build('bay',6,2));
  advance(s,1);
  assert.ok(online(tap));
  send(s,build('bay',6,2));
  const bay=baseAt(s,at(6,2));
  reject(s,train(tap));
  advance(s,61);
  assert.equal(t.income,36);
  assert.ok(online(bay));
  send(s,train(bay));
  send(s,train(bay));
  // Stage one isolated link failure. The regular exchange removes the tap.
  const rival=owned(s,1)[0];
  rival.cell=rival.dest=at(4,1);
  tap.hp=1;
  advance(s,1);
  rival.cell=rival.dest=at(15,5);
  assert.equal(baseAt(s,at(3,2)),undefined);
  assert.equal(online(bay),false);
  assert.equal(inReach(s,0,at(8,2)),false);
  assert.equal(bay.queue[0].left,43);
  advance(s,4);
  assert.equal(t.income,38);
  assert.equal(bay.queue[0].left,43);
  send(s,cancel(bay));
  assert.equal(t.returned,48);
  reject(s,train(bay));
  assert.ok(canPlace(s,0,'tap',at(3,2)));
  send(s,build('tap',3,2));
  advance(s,34);
  assert.ok(online(bay));
  assert.equal(bay.queue[0].left,43);
  advance(s,21);
  assert.equal(bay.queue[0].left,1);
  advance(s,1);
  assert.equal(bay.queue.length,0);
  assert.equal(owned(s,0).length,3);
});

test('destroying a paid factory removes its queue and reservations without a second refund',()=>{
  const s=createGame(), t=s.teams[0];
  stock(s);
  send(s,build('bay',4,3));
  advance(s,BASES.bay.work);
  const bay=baseAt(s,at(4,3));
  send(s,train(bay));
  send(s,train(bay));
  const paid=t.glass;
  const rival=owned(s,1)[0];
  rival.cell=rival.dest=at(5,2);
  bay.hp=1;
  advance(s,1);
  assert.equal(baseAt(s,bay.cell),undefined);
  assert.equal(t.glass,paid);
  assert.equal(t.returned,0);
  assert.equal(population(s,0),2);
  reject(s,cancel(bay));
  reject(s,train(bay));
});

test('refit keeps the frame, health and cooling debt, charges for kit and module, and requires a close factory',()=>{
  const s=createGame(), t=s.teams[0], [u,v]=owned(s,0);
  const design=['swift','beam','veil'];
  Object.assign(u,{hp:51,heat:72,cool:16});
  reject(s,refit(u,BLUEPRINTS[0]));
  reject(s,refit(u,BLUEPRINTS[1]));
  reject(s,{kind:'refit',ids:[u.id,v.id],design});
  send(s,refit(u,design));
  assert.equal(t.spent,21+11+5);
  assert.deepEqual([u.kit,u.mod,u.hp,u.max,u.heat,u.cool,u.shield,u.reach,u.pace],['beam','veil',51,104,72,16,55,4,5]);
  reject(s,refit(u,design));
  send(s,refit(v,['atlas','arc','jets']));
  assert.equal(v.cool,RATE);
  assert.equal(v.shield,0);
  assert.equal(v.pace,7);
  send(s,{kind:'march',ids:[u.id],cell:at(4,5)});
  advance(s,u.pace);
  assert.equal(u.cell,at(4,5));
  reject(s,refit(u,BLUEPRINTS[0]));
});

test('one vent charge serves a group, respects cooldown and cannot spend an empty or insufficient bank',()=>{
  const s=createGame(), t=s.teams[0], [a,b]=owned(s,0), vent={kind:'vent',ids:[a.id,b.id]};
  stock(s,VENT_COST);
  reject(s,vent);
  a.heat=63;b.heat=100;b.lock=8;
  reject(s,refit(a,['swift','beam','veil']));
  send(s,vent);
  assert.deepEqual([a.heat,b.heat,b.lock,t.glass,t.vent],[0,0,0,0,9*RATE]);
  a.heat=20;
  reject(s,vent);
  advance(s,9*RATE-1);
  a.heat=20;
  reject(s,vent);
  advance(s,1);
  send(s,vent);
  assert.equal(t.spent,VENT_COST*2);
});

test('bad record prototypes, sparse arrays, callable shadows, getters and custom iterators never reach spending',()=>{
  const s=createGame(), b=keep(s,0), u=owned(s,0)[0];
  const unexpected=()=>assert.fail('command evaluated executable input');
  const accessor=(a,key)=>Object.defineProperty(a,key,{get:unexpected,enumerable:true});
  const inherited=['swift',,'jets'];
  Object.setPrototypeOf(inherited,Object.assign(Object.create(Array.prototype),{1:'arc'}));
  const design=['swift','beam','sink'];
  for (const bad of [null,{},[],new Array(3),['swift',,'jets'],inherited,
    ['__proto__','arc','jets'],['swift','constructor','jets'],['swift','arc','toString'],
    ['swift','arc',1],['swift','arc','jets','extra'],Object.assign([...design],{every:1}),
    Object.assign([...design],{[Symbol.iterator]:unexpected}),accessor([...design],1)]) {
    assert.equal(validDesign(bad),false);
    reject(s,{kind:'train',id:b.id,design:bad});
    reject(s,refit(u,bad));
  }
  send(s,{kind:'select',ids:[u.id]});
  for (const bad of [[,u.id],[u.id,u.id],[u.id,owned(s,1)[0].id],new Array(LIMITS.frames+1),
    Object.assign([u.id],{includes:unexpected}),Object.assign([u.id],{[Symbol.iterator]:unexpected}),accessor([u.id],0)]) {
    reject(s,{kind:'select',ids:bad});
    reject(s,{kind:'refit',ids:bad,design});
  }
  for (const bad of [null,false,[],Object.create(train(b)),accessor(train(b),'kind'),accessor(train(b),'design'),
    {kind:'__proto__'},build('toString',2,2),build('constructor',1,3),build('__proto__',3,3)]) reject(s,bad);
  for (const side of [2,-1,null,'0',false,NaN]) reject(s,train(b),side);
});
