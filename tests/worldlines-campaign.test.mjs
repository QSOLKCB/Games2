// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {MAPS,NAMES,TERRAINS,neighbors} from '../worldconquest/src/maps.js';
import {adjacent,alive,allied,audit,createGame,inspect,legal,odds,owned,score,step}
  from '../worldconquest/src/game.js';
import {decide} from '../worldconquest/src/ai.js';
import {center,hit} from '../worldconquest/src/render.js';
import {plan} from './worldlines-plan.mjs';

const pass={type:'pass'};
const options=seed=>({seed,style:'normal'});

// Use actual first rolls to collect a skirmish seed for each ordered pair.
// The test does not implement or replace the game's random stream.
function rollSeeds() {
  const seeds=new Map();
  for(let seed=1;seeds.size<64&&seed<=4096;seed++) {
    const s=createGame(0,options(seed));
    assert.ok(step(s,{type:'move',from:6,to:7,n:5}));
    const [a,b]=s.last.faces;
    assert.ok(a>=1&&a<=8&&b>=1&&b<=8);
    seeds.set(a+','+b,seed);
  }
  assert.equal(seeds.size,64);
  return seeds;
}

// Isolated contests use the final chart's central ridge or plain. At the
// theoretical upper bound of 16, place a capital on the fortified ridge.
// Use three supporting neighbours at strength 13 to exercise the cap.
function contest(attack,guard,seed) {
  const s=createGame(9,options(seed));
  const ridge=guard===13||guard>=15, fort=guard>=14, crown=guard===16;
  const [from,to]=ridge?[14,13]:[13,14];
  const n=Math.min(11,attack), support=attack-n;
  const origin=s.lands[from],dest=s.lands[to];
  origin.owner=0;
  origin.units=12;
  dest.owner=1;
  dest.units=Math.min(12,guard);
  if(fort)dest.building='fort';
  if(crown) {
    s.lands[23].seat=-1;
    dest.seat=1;
    s.teams[1].home=to;
  }
  for(const i of [7,19,ridge?12:8].slice(0,support===2?3:support))s.lands[i].owner=0;
  s.population=s.lands.reduce((sum,l)=>sum+l.units,0);
  const cmd={type:'move',from,to,n};
  return {s,cmd,origin,dest,support,ridge:Number(ridge),fort:fort?2:0,crown:Number(crown)};
}

test('Worldlines forecasts and resolves every ordered roll across the attack and guard ranges',()=>{
  const seeds=rollSeeds();
  let outcomes=0,ties=0;
  for(let attack=1;attack<=13;attack++)for(let guard=1;guard<=16;guard++) {
    let wins=0;
    for(let a=1;a<=8;a++)for(let b=1;b<=8;b++)wins+=Number(a+attack>b+guard);
    assert.equal(odds(attack,guard),wins);
    let observed=0;
    for(let a=1;a<=8;a++)for(let b=1;b<=8;b++) {
      const seed=seeds.get(a+','+b);
      const {s,cmd,origin,dest,support,ridge,fort,crown}=contest(attack,guard,seed);
      const {n}=cmd, defenders=dest.units;
      const occupy=Math.max(1,n-Math.floor(defenders/3));
      const retreat=Math.ceil(n/2),defended=Math.max(1,defenders-Math.floor(n/3));
      const before=JSON.stringify(s);
      assert.deepEqual(inspect(s,0,cmd),{gold:0,grain:1,contest:{
        attack,guard,support,ridge,fort,crown,wins,occupy,retreat,defended}});
      assert.equal(JSON.stringify(s),before,'preview consumed a roll or changed state');
      assert.equal(step(s,cmd),true);
      const won=a+attack>b+guard;
      assert.deepEqual(s.last.faces,[a,b]);
      assert.equal(s.last.won,won);
      assert.equal(s.draws,1);
      assert.equal(s.teams[0].grain,6);
      assert.equal(dest.owner,won?0:1);
      assert.equal(dest.units,won?occupy:defended);
      assert.equal(origin.units,12-(won?n:retreat));
      assert.equal(s.removed,won?defenders+n-occupy:retreat+defenders-defended);
      assert.ok(audit(s));
      if(a+attack===b+guard){assert.equal(s.last.won,false);ties++;}
      observed+=Number(s.last.won);
      outcomes++;
    }
    assert.equal(observed,wins);
  }
  assert.ok(ties>0);
  assert.equal(outcomes,13312);
});

const ids=Array.from({length:24},(_,i)=>i);
function distance(i,j) {
  // Convert the offset layout to axial coordinates independently.
  const row=Math.floor(i/6),other=Math.floor(j/6);
  const dx=i%6-Math.floor(row/2)-j%6+Math.floor(other/2),dy=row-other;
  return (Math.abs(dx)+Math.abs(dy)+Math.abs(dx+dy))/2;
}
function graph(map,storm) {
  const tiles=map.rows.join('');
  const links=ids.map(i=>ids.filter(j=>tiles[i]!=='.'&&tiles[j]!=='.'&&distance(i,j)===1));
  for(const [lane,[a,b]] of map.lanes.entries()) {
    assert.ok(ids.includes(a)&&ids.includes(b)&&a!==b);
    assert.ok(tiles[a]!=='.'&&tiles[b]!=='.'&&!links[a].includes(b));
    if(lane!==storm){links[a].push(b);links[b].push(a);}
  }
  return links;
}
function reach(links,home,open) {
  const seen=new Set(open(home)?[home]:[]);
  for(const i of seen)for(const j of links[i])if(open(j))seen.add(j);
  return seen.size;
}

test('Worldlines coordinates pick their own hex and every chart stays connected under each lane closure',()=>{
  assert.equal(MAPS.length,10);
  assert.equal(new Set(MAPS.map(m=>m.name)).size,10);
  assert.equal(new Set(NAMES).size,24);
  for(const id of ids) {
    const {x,y}=center(id);
    for(const [dx,dy] of [[0,0],[65,0],[-65,0],[0,-75],[0,75]])
      assert.equal(hit(x+dx,y+dy),id);
    assert.deepEqual(new Set(neighbors(id)),new Set(ids.filter(j=>distance(id,j)===1)));
  }
  for(const [x,y] of [[0,0],[1040,684],[-1,260],[NaN,400]])assert.equal(hit(x,y),-1);
  let closures=0;
  for(const [stage,map] of MAPS.entries()) {
    const s=createGame(stage);
    assert.equal(map.rows.length,4);
    assert.ok(map.rows.every(row=>/^[PFGR.]{6}$/.test(row)));
    const lands=s.lands.filter(Boolean);
    assert.equal(new Set(lands.map(l=>l.name)).size,lands.length);
    assert.equal(map.rivals.length,map.seats.length-1);
    assert.equal(new Set(map.seats).size,map.seats.length);
    for(const l of lands) {
      assert.ok(NAMES.includes(l.name));
      assert.equal(l.terrain,TERRAINS[map.rows.join('')[l.id]]);
      assert.equal(l.seat,map.seats.indexOf(l.id));
      assert.equal(l.owner,l.seat);
    }
    for(const id of [...map.seats,...map.marks])assert.ok(s.lands[id]);
    for(let storm=-1;storm<map.lanes.length;storm++){
      const links=graph(map,storm);
      s.storm=storm;
      for(const id of ids) {
        const actual=adjacent(s,id);
        assert.equal(actual.length,links[id].length);
        assert.deepEqual(new Set(actual),new Set(links[id]));
      }
      for(const home of map.seats)assert.equal(reach(links,home,i=>!!s.lands[i]),lands.length);
      if(storm>=0)closures++;
    }
  }
  assert.equal(closures,24);
});

test('Worldlines chain score follows every owned subset on Selkie Reach in calm and each closure',()=>{
  const stage=MAPS.findIndex(m=>m.goal==='chain'), s=createGame(stage);
  const lands=s.lands.filter(Boolean);
  assert.equal(lands.length,16);
  for(let storm=-1;storm<s.lanes.length;storm++){
    s.storm=storm;
    const links=graph(MAPS[stage],storm);
    for(let mask=0;mask<2**lands.length;mask++) {
      for(let i=0;i<lands.length;i++)lands[i].owner=mask&(1<<i)?0:-1;
      const expected=reach(links,s.teams[0].home,i=>s.lands[i].owner===0);
      assert.equal(score(s,0),expected);
    }
  }
});

function settled(s,phase) {
  assert.equal(s.phase,phase);
  assert.equal(s.winner===0,phase==='won');
  const terminal=JSON.stringify(s);
  assert.ok(s.reason);
  assert.equal(step(s,pass),false);
  assert.equal(step(s,{type:'recruit',at:s.teams[0].home}),false);
  assert.equal(JSON.stringify(s),terminal);
}

for(const [stage,map] of MAPS.entries())test('Worldlines replays '+map.name+', idle defeat and restart',()=>{
  const s=createGame(stage),twin=createGame(stage),initial=JSON.stringify(s);
  const route=plan(stage);
  assert.ok(route.length&&route.length<=map.limit*4);
  for(const [i,cmd] of route.entries()) {
    assert.equal(s.phase,'playing');
    assert.ok(legal(s,0).some(c=>isDeepStrictEqual(c,cmd)));
    assert.ok(step(s,cmd));
    assert.ok(step(twin,{...cmd}));
    assert.equal(s.tick,i+1);
    assert.equal(JSON.stringify(s),JSON.stringify(twin));
    assert.ok(audit(s));
  }
  assert.ok(score(s,0)>=map.need);
  settled(s,'won');
  settled(twin,'won');
  const idle=createGame(stage);
  assert.equal(JSON.stringify(idle),initial);
  while(idle.phase==='playing') {
    assert.ok(idle.tick<map.limit);
    assert.ok(step(idle,pass));
    assert.ok(audit(idle));
  }
  settled(idle,'lost');
  assert.equal(JSON.stringify(createGame(stage)),initial);
});

test('Worldlines skirmish settings require a bounded seed and an explicit known style',()=>{
  for(const stage of [-1,10,.5,'0',undefined,NaN])assert.throws(()=>createGame(stage),RangeError);
  const valid=options(1);
  for(const bad of [null,1,[],{},Object.create(valid),{seed:1},{style:'bold'},
    {...valid,extra:1},{...valid,[Symbol()]:0},{...valid,style:'unknown'},
    {...valid,style:['normal']},{...valid,get seed(){throw Error('accessed getter');}},
    ...[-1,0,1.1,NaN,Infinity,0x100000000,'1',true,1n].map(options)])
    assert.throws(()=>createGame(0,bad),RangeError);
  for(const style of ['calm','normal','bold'])for(const seed of [1,0xffffffff]) {
    const s=createGame(0,{style,seed});
    assert.deepEqual([s.skirmish,s.style,s.seed,s.random],[true,style,seed,seed]);
  }
});

const api={inspect,adjacent,score,owned,allied};
test('Worldlines rival policies use only visible information and propose legal orders',()=>{
  const policies=new Set();
  for(const style of ['calm','normal','bold'])for(const [stage,map] of MAPS.entries()){
    const s=createGame(stage,{style,seed:map.seed+stage});
    while(s.phase==='playing') {
      const before=JSON.stringify(s);
      const visible={...s};
      for(const name of ['seed','random','draws'])Object.defineProperty(visible,name,{
        get(){throw Error('rival read '+name);}
      });
      let rivals=0;
      for(const team of s.teams.slice(1))if(alive(s,team.id)) {
        rivals++;
        const cmd=decide(visible,team.id,api);
        if(!cmd)continue;
        if(cmd.type!=='pass')policies.add(team.policy);
        assert.ok(inspect(s,team.id,cmd));
        assert.ok(legal(s,team.id).some(c=>isDeepStrictEqual(c,cmd)));
      }
      assert.equal(JSON.stringify(s),before,'policy mutated the board');
      const count=s.orders;
      assert.ok(step(s,pass));
      assert.ok(s.orders-count<=rivals*(style==='calm'?2:3));
      assert.ok(audit(s));
    }
  }
  assert.deepEqual(policies,new Set(['merchant','sailor','keeper','conqueror']));
});
