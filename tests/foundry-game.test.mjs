// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame, danger, due, held, majority, moves, printArea, step} from '../scenario-foundry/src/game.js';
import {MAPS} from '../scenario-foundry/src/scenarios.js';

// These little plates go through the same admission and orders as a player.
// All coordinates are zero-based from the top left. Blank rows are paper.
const at=(x,y)=>9*y+x;
const printer=(s,role)=>s.crew.find(u=>u.role===role);
const move=(role,cell)=>({type:'move',role,cell});
const pass={type:'pass'};
function plate(rows,options={}) {
  return createGame({version:1,name:'Proof',goal:'stamp',rounds:10,quota:1,event:'calm',
    period:2,rows:rows.concat(Array(7-rows.length).fill('.........')),...options});
}
function send(s,cmd) {
  const tick=s.tick;
  assert.ok(step(s,cmd),JSON.stringify(cmd));
  assert.equal(s.tick,tick+1);
}
function refuse(s,cmd) {
  const before=structuredClone(s);
  assert.equal(step(s,cmd),false);
  assert.deepEqual(s,before);
}
function settled(s,phase) {
  assert.equal(s.phase,phase);
  assert.ok(s.reason);
  for(let i=0;i<3;i++)refuse(s,pass);
  for(const u of s.crew) {
    assert.deepEqual(moves(s,u),[]);
    refuse(s,move(u.role,u.at));
  }
}

// Enumerate all affordable walks, including routes through another printer.
// This oracle uses grid coordinates and fatigue, independent of game paths.
function walk(s,u) {
  const reachable=new Set();
  function visit(x,y,budget) {
    const here=at(x,y);
    if(!s.crew.some(p=>p!==u&&p.hp&&p.at===here))reachable.add(here);
    for(const [i,j] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]) {
      if(i<0||j<0||i>8||j>6)continue;
      const cell=at(i,j),tile=s.board[cell];
      if(tile==='#'||(!s.open&&tile==='=')||s.moths.some(m=>m.at===cell))continue;
      const cost=(s.ink[cell]===2||(tile==='~'&&u.role!=='B'))?2:1;
      if(cost<=budget)visit(i,j,budget-cost);
    }
  }
  visit(u.at%9,Math.floor(u.at/9),u.role==='H'?4:2);
  return reachable;
}

test('all opening destinations agree with independent walks on every plate',()=>{
  let probes=0;
  for(const map of MAPS) {
    const s=createGame(map),start=structuredClone(s);
    for(const u of s.crew) {
      const possible=walk(s,u);
      assert.deepEqual(new Set(moves(s,u)),possible);
      for(let cell=0;cell<63;cell++) {
        const copy=structuredClone(s),cmd=move(u.role,cell);
        if(possible.has(cell)) {
          send(copy,cmd);
          assert.equal(printer(copy,u.role).at,cell);
          assert.equal(printer(copy,u.role).done,true);
          assert.deepEqual(moves(copy,printer(copy,u.role)),[]);
          refuse(copy,cmd);
        } else refuse(copy,cmd);
        probes++;
      }
    }
    assert.deepEqual(s,start);
  }
  const printers=MAPS.reduce((n,m)=>n+m.rows.join('').match(/[HSB]/g).length,0);
  assert.equal(probes,printers*63);
});

test('friends allow passage, moths block it, and only Bear ignores the cost of pools',()=>{
  const s=plate(['HS...M..o']);
  assert.ok(moves(s,printer(s,'H')).includes(4));
  refuse(s,move('H',1));
  send(s,move('H',4));
  assert.deepEqual(s.ink.slice(0,5),[1,1,1,1,1]);
  const blocked=plate(['H.M.....o']);
  refuse(blocked,move('H',2));
  refuse(blocked,move('H',3)); // Going around would take five steps.
  const pools=plate(['S~~.....o','.........','B~~.....M']);
  refuse(pools,move('S',2));
  send(pools,move('S',1));
  send(pools,move('B',at(2,2)));
  const wet=plate(['B.M.H..o.']);
  send(wet,pass);
  assert.equal(wet.moths[0].at,3);
  assert.equal(wet.ink[2],2);
  refuse(wet,move('B',2));
  send(wet,move('B',1));
  assert.equal(wet.ink[2],1);
});

test('a key must be landed on and opens all gates before ink spreads',()=>{
  const s=plate(['S.+==M..o','...=.....','H........']);
  assert.deepEqual(printArea(s,'S',1).sort((a,b)=>a-b),[0,1,2,10,19,28]);
  refuse(s,move('S',3));
  send(s,move('H',at(2,1)));
  assert.equal(s.ink[2],1);
  assert.equal(s.open,false,'ink triggered a key');
  send(s,move('S',2));
  assert.equal(s.open,true);
  assert.ok(s.flash.includes(3)&&s.flash.includes(4)&&s.flash.includes(5));
  assert.equal(s.moths[0].stunned,true);
  send(s,pass);
  send(s,move('H',at(3,1)));
  assert.equal(s.open,true);
});

test('a locked wall stops moths and danger until a key changes the route',()=>{
  const s=plate(['H.+=.M..o',...Array(6).fill('...#.....')]);
  assert.ok(!danger(s).includes(3));
  send(s,pass);
  assert.equal(s.moths[0].at,5);
  send(s,move('H',2));
  assert.ok(danger(s).includes(3));
  send(s,pass);
  assert.equal(s.moths[0].at,4);
  send(s,pass);
  assert.equal(s.moths[0].at,3);
  assert.equal(printer(s,'H').hp,1);
});

test('cross, line and corner prints respect walls, edges and the diagonal corner rule',()=>{
  const s=plate(['..#...M..','.#B..o...','...S.#...','..H......']);
  const area=(role,cell)=>new Set(printArea(s,role,cell));
  assert.deepEqual(area('B',at(2,1)),new Set([3,11,12,19,20,21]));
  assert.deepEqual(area('H',at(2,3)),new Set([29,28,30,20,38]));
  assert.deepEqual(area('S',at(3,2)),new Set([21,20,19,18,22,12,3,30,39,48]));
  assert.deepEqual(area('S',at(0,0)),new Set([0,1,9,18,27]));
  assert.deepEqual(area('S',at(8,6)),new Set([62,61,60,59,53,44,35]));
});

test('route seals count only landings, stay permanent under moths and pay once',()=>{
  const s=plate(['Ho...M..o']);
  send(s,move('H',2));
  assert.equal(s.ink[1],0);
  assert.equal(s.score,0);
  send(s,pass);
  send(s,move('H',1));
  assert.equal(s.last,'stamp');
  assert.equal(s.score,1);
  send(s,pass);
  send(s,move('H',1));
  assert.equal(s.score,1);
  send(s,pass);
  send(s,move('H',0));
  send(s,pass);
  assert.equal(s.moths[0].at,1);
  assert.equal(s.ink[1],1);
  assert.equal(s.score,1);
  const win=plate(['Ho......M']);
  send(win,move('H',1));
  assert.equal(win.tick,1);
  settled(win,'won');
});

test('one tag costs the moth a turn, two in one round clear it, fresh ink blocks hatching',()=>{
  const s=plate(['.H.M.S..o'],{event:'hatch'});
  send(s,move('H',2));
  assert.equal(s.tags,1);
  assert.deepEqual(danger(s),[]);
  send(s,pass);
  assert.equal(printer(s,'H').hp,2);
  assert.deepEqual(s.moths,[{at:3,stunned:false}]);
  send(s,move('H',2));
  assert.equal(s.moths.length,1);
  send(s,move('S',5));
  assert.equal(s.tags,3);
  assert.equal(s.moths.length,0);
  assert.equal(s.ink[3],1);
  assert.ok(due(s));
  send(s,pass);
  assert.equal(s.moths.length,0);
});

test('a free plum nest can hatch one replacement which waits for the next moth turn',()=>{
  const s=plate(['.H..M...o','.........','..B......'],{event:'hatch'});
  send(s,pass);
  assert.equal(s.moths[0].at,3);
  send(s,move('H',2));
  send(s,move('B',at(2,1)));
  assert.equal(s.moths.length,0);
  assert.equal(s.ink[4],2);
  send(s,pass);
  assert.deepEqual(s.moths,[{at:4,stunned:false}]);
  assert.equal(printer(s,'H').hp,2);
  send(s,pass);
  assert.equal(printer(s,'H').hp,1);
  send(s,pass);
  assert.equal(s.moths.length,1);
});

test('moths prefer couriers, then low HP, and defeated printers stay out of play',()=>{
  const s=plate(['HMB.....o']);
  send(s,pass);
  assert.deepEqual(s.crew.map(u=>u.hp),[1,4]);
  send(s,pass);
  assert.deepEqual(s.crew.map(u=>u.hp),[0,4]);
  refuse(s,move('H',0));
  assert.deepEqual(moves(s,printer(s,'H')),[]);
  send(s,pass);
  assert.deepEqual(s.crew.map(u=>u.hp),[0,3]);
  const mail=plate(['HM$B....>'],{goal:'parcel'});
  send(mail,move('B',2));
  assert.equal(printer(mail,'B').carrying,true);
  send(mail,pass);
  send(mail,pass);
  assert.deepEqual(mail.crew.map(u=>u.hp),[2,3]);
});

test('a courier carries one package, drops it on defeat and can be relieved by a teammate',()=>{
  const s=plate(['H$M......','>B.......'],{goal:'parcel'});
  send(s,move('H',1));
  assert.equal(s.last,'pickup');
  assert.equal(s.parcels.length,0);
  for(let i=0;i<3;i++)send(s,pass);
  assert.equal(printer(s,'H').hp,0);
  assert.equal(printer(s,'H').carrying,false);
  assert.deepEqual(s.parcels,[1]);
  send(s,move('B',1));
  assert.deepEqual(s.parcels,[]);
  assert.ok(printer(s,'B').carrying);
  send(s,pass);
  send(s,move('B',9));
  assert.equal(s.last,'deliver');
  assert.equal(s.score,1);
  assert.equal(printer(s,'B').carrying,false);
  settled(s,'won');

  const two=plate(['H$$>....M'],{goal:'parcel'});
  send(two,move('H',2));
  assert.deepEqual(two.parcels,[1]);
  send(two,pass);
  send(two,move('H',1));
  assert.deepEqual(two.parcels,[1]);
  send(two,pass);
  send(two,move('H',3));
  assert.equal(two.score,1);
  assert.equal(two.phase,'playing');
  assert.deepEqual(two.parcels,[1]);
});

test('high tide hurts Hare and Squid in pools only on the event round',()=>{
  const s=plate(['H~.S~.B~o',...Array(5).fill('.........'),'.......M.'],{event:'flood'});
  for(const [role,cell] of [['H',1],['S',4],['B',7]])send(s,move(role,cell));
  assert.equal(due(s),false);
  assert.ok(!danger(s).includes(1));
  send(s,pass);
  assert.deepEqual(s.crew.map(u=>u.hp),[2,3,4]);
  assert.ok(due(s)&&danger(s).includes(1)&&danger(s).includes(4));
  send(s,pass);
  assert.deepEqual(s.crew.map(u=>u.hp),[1,2,4]);
  assert.equal(s.last,'tide');
  assert.equal(due(s),false);
});

test('tailwinds extend the danger overlay, paint two steps and deal a single hit',()=>{
  const s=plate(['H...M...o'],{event:'gust'});
  assert.ok(!danger(s).includes(0));
  send(s,pass);
  assert.equal(s.moths[0].at,3);
  assert.ok(danger(s).includes(0));
  send(s,pass);
  assert.equal(s.moths[0].at,1);
  assert.deepEqual(s.ink.slice(1,5),[2,2,2,2]);
  assert.equal(printer(s,'H').hp,1);
  send(s,pass);
  assert.equal(s.round,3);
  settled(s,'lost');
});

test('guard checks occur after moths, with majority, quota and early impossibility',()=>{
  const s=plate(['.oHo.M..o'],{goal:'hold',quota:2});
  assert.equal(majority(s),2);
  send(s,move('H',2));
  assert.equal(held(s),2);
  assert.equal(s.score,0);
  send(s,pass);
  assert.equal(s.score,1);
  send(s,pass);
  assert.equal(held(s),1);
  assert.equal(s.score,1,'a lost majority erased earlier credit');
  send(s,move('H',2));
  send(s,pass);
  assert.equal(s.score,2);
  settled(s,'won');

  const contested=plate(['.oHoM...o'],{goal:'hold',rounds:3,quota:3});
  send(contested,move('H',2));
  assert.equal(held(contested),2);
  send(contested,pass);
  assert.equal(held(contested),1);
  assert.equal(contested.score,0);
  assert.equal(contested.round,1);
  settled(contested,'lost');
});

test('twenty full three-printer rounds terminate at exactly eighty accepted orders',()=>{
  const s=plate(['.H.M.S..o','....B....'],{rounds:20});
  for(let round=1;round<=20;round++) {
    assert.equal(s.round,round);
    for(const [role,cell] of [['H',2],['S',5],['B',13]]) {
      send(s,move(role,cell));
      refuse(s,move(role,cell));
    }
    assert.equal(s.moths.length,0);
    assert.equal(s.phase,'playing');
    send(s,pass);
  }
  assert.equal(s.tick,80);
  assert.equal(s.score,0);
  settled(s,'lost');
});

test('malformed, extra, unavailable and spent orders fail atomically',()=>{
  const s=plate(['H#..o...M']);
  const external=structuredClone(s.crew[0]);
  assert.deepEqual(moves(s,external),[]);
  const hidden=Object.defineProperty({},'type',{value:'pass'});
  const trap=Object.defineProperty(move('H',0),'cell',{get(){throw Error('unexpected read');}});
  for(const cmd of [undefined,null,false,3,'pass',[],{},Object.create(pass),hidden,trap,
    {type:'pass',cell:0},{...pass,[Symbol()]:true},{type:'move',role:'H'},move('H',1),move('S',0),
    move('__proto__',0),move('constructor',0),move(['H'],0),{...move('H',0),spent:false}])refuse(s,cmd);
  for(const cell of [null,false,-1,63,NaN,Infinity,.5,'0',{},[0],8])refuse(s,move('H',cell));
  send(s,move('H',0));
  refuse(s,move('H',9));
  send(s,pass);
  send(s,move('H',9));
});

test('tailwind continues across a plum seal but stops at a fresh capture',()=>{
  const s=createGame(MAPS[8]);
  for(let i=0;i<3;i++)send(s,pass);
  assert.equal(s.ink[60],2);
  assert.equal(printer(s,'B').hp,2);
  assert.ok(s.moths.some(m=>m.at===61));
  send(s,pass);
  assert.ok(s.moths.some(m=>m.at===59));
  settled(s,'lost');

  const fresh=plate(['H.o.M..oo'],{goal:'hold',event:'gust'});
  send(fresh,pass);
  assert.equal(fresh.moths[0].at,3);
  send(fresh,pass);
  assert.equal(fresh.ink[2],2);
  assert.equal(fresh.moths[0].at,2);
});
