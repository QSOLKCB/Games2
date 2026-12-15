// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,step,order,barred,demand,range,distance,denied} from '../bridge-command/src/game.js';
import {HZ,MISSIONS,logbook} from '../bridge-command/src/missions.js';
import {playRoute} from './watch-plan.mjs';

function send(s,op,extra={}){
  const cmd={op,...extra};
  assert.equal(order(s,cmd),true,op+' at tick '+s.tick);
}
function advance(s,ticks){
  for(let i=0;i<ticks;i++)assert.ok(step(s));
}

// Small local fixtures isolate link, damage and navigation boundaries.
// The public campaign and all of its settlements are tested separately.
function here(stage,i=0){
  const s=createGame(stage);
  s.target=s.goal=i;
  s.foes=[];
  s.zones=[];
  s.ship.x=s.sites[i].x;
  s.ship.y=s.sites[i].y;
  return s;
}
test('Every reachable power distribution conserves eight cells with no bank empty',()=>{
  const todo=[[2,2,2,2]],seen=new Set();
  for(const power of todo){
    const key=power.join();
    if(seen.has(key))continue;
    seen.add(key);
    assert.equal(power.reduce((n,v)=>n+v,0),8);
    assert.ok(power.every(v=>v>=1&&v<=4));
    for(let id=0;id<4;id++){
      const s=createGame();
      s.power=power.slice();
      assert.equal(order(s,{op:'focus',id}),power[id]<4);
      if(power[id]<4){
        assert.equal(s.power[id],power[id]+1);
        const from=power.findIndex((v,i)=>s.power[i]<v);
        assert.equal(power[from],Math.max(...power.filter((_,i)=>i!==id)));
        todo.push(s.power.slice());
      }
      send(s,'equal');
      assert.deepEqual(s.power,[2,2,2,2]);
    }
  }
  assert.ok(seen.size>=10);
});

test('Moving rendezvous and link interruptions preserve completed work',()=>{
  const s=here(3);
  send(s,'course');
  assert.equal(demand(s),3);
  assert.match(denied(s,{op:'scan'}),/engineering/);
  send(s,'focus',{id:3});send(s,'scan');
  advance(s,HZ);
  const ark=s.sites[0],initial=ark.work;
  assert.ok(ark.x!==381+82&&initial>0);
  send(s,'equal');
  advance(s,HZ);
  assert.equal(ark.work,initial);
  send(s,'focus',{id:3});
  send(s,'plot',{x:110,y:490});
  advance(s,3*HZ);
  const partial=ark.work;
  assert.ok(partial>initial);
  advance(s,HZ);
  assert.equal(ark.work,partial);
  send(s,'course');
  advance(s,18*HZ);
  assert.ok(ark.done&&distance(ark,s.ship)<15);
  assert.equal(s.saved,1);
  assert.equal(s.goal,1);
  assert.equal(s.target,1);
  assert.equal(s.score,200);
});

test('A sample surge crosses at 50% once and an active Ward absorbs it',()=>{
  const a=here(2),b=here(2);
  for(const s of [a,b]){
    send(s,'focus',{id:1});send(s,'scan');
    advance(s,47);
    assert.equal(s.sites[0].progress,48);
  }
  send(b,'ward');
  advance(a,1);advance(b,1);
  assert.equal(a.ship.shield,62);
  assert.equal(b.ship.shield,100);
  advance(a,48);
  assert.ok(a.sites[0].done&&a.ship.shield>62&&a.ship.shield<70);
});

test('Escort Ward protects at the range boundary and the ark can be lost independently',()=>{
  const s=here(3);
  const a=s.sites[0],f=createGame(3).foes[0];
  a.orbit=null;
  s.foes.push(f);
  f.x=a.x;f.y=a.y;f.cool=0;
  send(s,'focus',{id:3});send(s,'scan');send(s,'ward');
  s.ship.x=a.x-110;
  step(s);
  assert.equal(a.health,100);
  s.ship.x-=.1;
  f.cool=0;a.health=10;
  step(s);
  assert.equal(s.phase,'lost');
  assert.equal(a.health,0);
  assert.equal(s.ship.hull,100);
  assert.equal(s.saved,0);
});

test('Guarded exits lock at 195 km, power extends Pulse and dead targets cannot cost charge',()=>{
  const s=here(4,2),f=createGame(4).foes[0];
  s.foes.push(f);
  f.x=s.ship.x-195; f.y=s.ship.y;
  send(s,'track',{id:0});
  assert.ok(barred(s));
  assert.equal(range(s),182);
  assert.equal(order(s,{op:'pulse'}),false);
  assert.equal(s.charge,100);
  send(s,'focus',{id:2});
  assert.equal(range(s),210);
  assert.match(denied(s,{op:'scan'}),/195/);
  send(s,'pulse');
  assert.equal(f.hp,25);
  assert.equal(s.charge,90);
  assert.equal(order(s,{op:'pulse'}),false);
  assert.ok(barred(s));
  advance(s,s.cool.pulse);
  send(s,'pulse');
  assert.equal(f.hp,0);
  assert.equal(s.lock,-1);
  assert.equal(s.kills,1);
  assert.equal(s.charge,84.5);
  assert.equal(order(s,{op:'track',id:0}),false);
  assert.equal(s.charge,84.5);
  assert.ok(!barred(s));
  send(s,'scan');
  s.tick=s.limit-2*HZ;
  advance(s,2*HZ);
  assert.equal(s.phase,'won','a crossing at the exact limit counts');
});

test('Storm, rift and shoal differ, and Repairs cannot be charged twice',()=>{
  function enter(kind){
    const s=createGame();
    s.zones=[{kind,x:s.ship.x,y:s.ship.y,r:110}];
    send(s,'course');advance(s,HZ);
    return s;
  }
  const a=enter('storm'),b=enter('rift'),c=enter('shoal');
  assert.equal(a.ship.shield,89);
  assert.equal(b.charge,91);
  assert.ok(c.ship.speed<a.ship.speed);
  assert.equal(c.ship.shield,100);
  assert.equal(c.charge,100);
  a.ship.hull=50;
  send(a,'patch');
  assert.equal(a.ship.hull,74);
  assert.equal(a.ship.shield,100);
  assert.equal(order(a,{op:'patch'}),false);
  assert.equal(a.charge,76);
});

test('Each passenger group leaves the ship at its own haven even at repeated coordinates',()=>{
  const {inputs}=playRoute(5),s=createGame(5);
  const visits=[];
  while(s.phase==='playing'){
    const prior=s.goal;
    for(const {tick,cmd} of inputs)if(tick===s.tick)assert.ok(order(s,cmd));
    step(s);
    if(s.goal!==prior)visits.push([s.tow,s.saved]);
  }
  assert.equal(s.phase,'won');
  assert.deepEqual(visits,[[true,0],[false,1],[true,1],[false,2]]);
});

test('Echo discovery is optional and single-use. Best scores and discoveries merge independently',()=>{
  const s=here(0),echo=s.sites.at(-1);
  assert.equal(order(s,{op:'ping'}),false);
  s.ship.x=echo.x-165;s.ship.y=echo.y;
  send(s,'ping');
  assert.equal(s.score,450);
  assert.equal(order(s,{op:'ping'}),false);
  assert.equal(s.goal,0);
  const data=new Map(),store=()=>({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)});
  const book=logbook(store);
  book.save(s);
  assert.equal(data.size,0);
  const {s:won}=playRoute(0);
  book.save(won);
  const {key}=book.read(0);
  data.set(key,'1:1');
  book.save(won);
  assert.deepEqual(logbook(store).read(0),{best:won.score,echo:true,key});
  data.set(key,'3500:0');
  const discovered=structuredClone(won);
  discovered.sites.at(-1).done=true;
  book.save(discovered);
  assert.deepEqual(logbook(store).read(0),{best:3500,echo:true,key});
  for(const bad of ['0:1','2e2:0',' 1:1','01:1','9999:0','2:3','-4:1','2:1\n',{},null]){
    data.set(key,bad);
    assert.deepEqual(logbook(store).read(0),{best:0,echo:false,key});
  }
  const blocked=logbook(()=>{throw Error('denied');});
  blocked.save(won);
  assert.equal(blocked.read(0).best,won.score);
  assert.equal(blocked.temporary,true);
});

test('All ten charts can be crossed with ordinary orders at multiple decision intervals',()=>{
  for(let stage=0;stage<MISSIONS.length;stage++){
    for(const interval of [4,10,14]){
      const {s}=playRoute(stage,interval);
      assert.equal(s.phase,'won',MISSIONS[stage].name);
      const expected=s.sites.filter(site=>site.kind==='ark'||site.kind==='haven').length;
      assert.equal(s.saved,expected);
      assert.equal(s.score,s.goal*200+200+s.kills*80+(s.sites.at(-1).done?450:0)+
        Math.floor(3*s.ship.hull+(s.limit-s.tick)/HZ*5));
    }
  }
});
