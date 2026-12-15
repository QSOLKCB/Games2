// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,order,owned,keep,step,activeBells,control,protectedKeep,tide} from '../mech-rts/src/game.js';
import {MAPS,at,hearth,objective} from '../mech-rts/src/maps.js';
import {POLICIES} from '../mech-rts/src/rules.js';
import {position} from '../mech-rts/src/render.js';
import {play} from './citadel-plan.mjs';

function advance(s,n) {
  for(let j=0;j<n;j++)assert.ok(step(s));
}
function end(s,phase) {
  assert.equal(s.phase,phase);
  const state=structuredClone(s);
  assert.equal(step(s,()=>assert.fail('late sound')),false);
  assert.equal(order(s,0,{kind:'select',ids:[]}),false);
  assert.deepEqual(s,state);
}
for(const [index,m] of MAPS.entries()){
  test(m.name+' wins by its primary objective and all orders replay to the identical final tick',()=>{
    const {orders,s}=play(index);
    end(s,'won');
    assert.ok(orders.length>5);
    if(m.mode==='breach'){
      assert.equal(keep(s,1),undefined);
      assert.ok(!protectedKeep(s,1));
    }else assert.ok(s.teams[0].notes>=m.goal && s.teams[0].notes>s.teams[1].notes);
    const replay=createGame(index),fresh=structuredClone(replay);
    for(const {tick,a} of orders){
      advance(replay,tick-replay.tick);
      assert.ok(order(replay,0,a));
    }
    advance(replay,s.tick-replay.tick);
    assert.deepEqual(replay,s);
    const idle=createGame(index);
    let purchase=false,launch=false;
    while(idle.tick<idle.limit&&step(idle)){
      if(idle.bases.some(b=>b.side&&b.queue.length))purchase=true;
      if(owned(idle,1).length>(index>1?3:2))launch=true;
    }
    end(idle,'lost');
    assert.ok(purchase&&launch&&idle.teams[1].spent>0&&idle.teams[1].income>0);
    assert.ok(idle.teams[1].notes>=m.goal);
    assert.deepEqual(createGame(index),fresh);
  });
}
test('configuration rejects malformed input and preserves ten original, distinct islands',()=>{
  for(const bad of [1.1,-1,'0',10,null,Infinity,NaN])assert.throws(()=>createGame(bad),RangeError);
  for(const settings of [{style:'warden'},{skirmish:1},{stock:120},{skirmish:true,style:'user'},
    {skirmish:true,stock:1},{skirmish:true,stock:'260'}])assert.throws(()=>createGame(0,settings),RangeError);
  assert.equal(new Set(MAPS.map(m=>m.name)).size,10);
  assert.equal(new Set(MAPS.map(m=>m.tiles.join(''))).size,10);
  assert.match(MAPS[3].story,/five notes/);assert.match(objective(MAPS[3]),/5 notes/);
});
test('equal skirmish budgets produce distinct legal rival openings and both outcomes',()=>{
  const outcomes=new Set(),plans=new Set();
  for(const style of POLICIES)for(const stock of [120,180,260]){
    const settings={skirmish:true,style,stock};
    const s=createGame(0,settings);
    assert.deepEqual(s.teams[0],s.teams[1]);
    assert.equal(s.teams[0].glass,stock);
    advance(s,180);
    const t=s.teams[1];
    assert.equal(t.glass+t.spent,t.initial+t.income+t.returned);
    assert.ok(s.bases.some(b=>b.side&&b.kind==='tap'&&b.linked));
    plans.add(JSON.stringify([t.spent,owned(s,1).map(u=>[u.frame,u.kit,u.mod])]));
    const game=play(0,settings).s;
    assert.ok(game.skirmish);
    outcomes.add(game.phase);
  }
  assert.ok(plans.size>=4);
  assert.deepEqual([...outcomes].sort(),['lost','won']);
});
test('a hot machine and a tied occupation cannot score, a chord rewards simultaneous control',()=>{
  const s=createGame(2);
  s.tick=s.period-1;
  const [a,b]=activeBells(s),[first,second,third]=owned(s,0),[rival]=owned(s,1);
  first.cell=a;second.cell=b;rival.cell=b;
  assert.equal(control(s,b),-1);
  first.lock=2;
  assert.equal(control(s,a),-1);
  step(s);
  assert.equal(s.teams[0].notes,0);
  s.tick=s.period*2-1;
  third.cell=b;step(s);
  assert.equal(s.teams[0].notes,3);
});
test('equal scores at the target go to the next lead and only the light scores in a round',()=>{
  const s=createGame(1);
  const [a,b]=MAPS[1].pads;
  for(const t of s.teams)t.notes=MAPS[1].goal;
  s.tick=s.period*2-1;s.beat=1;
  s.units[0].cell=b;
  assert.deepEqual(activeBells(s),[a]);
  step(s);assert.equal(s.phase,'playing');
  assert.deepEqual(activeBells(s),[b]);
  s.tick=s.period*3-1;step(s);end(s,'won');
});
test('breach shields block early damage but not a properly unlocked assault',()=>{
  const s=createGame(3);
  const [u]=owned(s,0),b=keep(s,1);
  u.cell=at(16,5);u.target=b.id;
  const health=b.hp;
  step(s);assert.equal(b.hp,health);
  u.cool=0;s.teams[0].notes=MAPS[3].goal;
  step(s);assert.ok(b.hp<health);
});
test('simultaneous exchanges remove both victims and purge selected and saved wing orders',()=>{
  const s=createGame(0);
  const [a]=owned(s,0),[b]=owned(s,1);
  a.cell=at(8,5);b.cell=at(9,5);
  for(const u of [a,b]){
    u.hp=1;
    for(const kind of ['select','assign'])assert.ok(order(s,u.side,{kind,ids:[u.id],wing:0}));
  }
  step(s);
  for(const u of [a,b]){
    assert.ok(!s.units.includes(u));
    assert.deepEqual(s.teams[u.side].ids,[]);
    assert.deepEqual(s.teams[u.side].wings,[[],[]]);
    const before=structuredClone(s);
    assert.equal(order(s,u.side,{kind:'march',ids:[u.id],cell:hearth(0)}),false);
    assert.deepEqual(s,before);
  }
});
test('refitting mid-step never projects a machine past the next tile',()=>{
  const s=createGame(),u=owned(s,0)[1];
  assert.ok(order(s,0,{kind:'march',ids:[u.id],cell:at(3,4)}));
  advance(s,8);
  assert.equal(u.travel,8);
  assert.ok(order(s,0,{kind:'refit',ids:[u.id],design:['atlas','arc','jets']}));
  assert.equal(u.travel,6);assert.ok(position(u).x<210);
  step(s);assert.equal(position(u).x,210);
});
test('heat tides arrive after scoring, lock frames and respect cooling surfaces',()=>{
  const s=createGame(4),u=s.units[0];
  s.tick=s.period-1;
  u.cell=at(tide(s),5);u.heat=80;
  step(s);assert.equal(u.lock,22);assert.equal(u.heat,100);
  const normal=structuredClone(s);
  u.cell=at(8,6);step(s);step(normal);
  assert.equal(normal.units[0].heat-u.heat,3);
});
test('a pause stops clocks and orders, a timeout settles once',()=>{
  const s=createGame();s.phase='paused';
  const before=structuredClone(s);
  assert.equal(order(s,0,{kind:'hold',ids:[s.units[0].id]}),false);
  assert.equal(step(s),false);assert.deepEqual(s,before);
  s.phase='playing';s.tick=s.limit-1;step(s);end(s,'lost');
});
