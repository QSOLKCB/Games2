// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS} from '../scenario-foundry/src/scenarios.js';
import {createGame,step} from '../scenario-foundry/src/game.js';
import {MAX_TEXT,encode,decode,validate} from '../scenario-foundry/src/format.js';
import {plan} from './foundry-plan.mjs';

const first=MAPS[0];
const blank=(...rows)=>[...rows,...Array(7-rows.length).fill('.........')];

test('all ten charts round-trip and reproduce every accepted order through settlement',()=>{
  assert.equal(MAPS.length,10);
  assert.equal(new Set(MAPS.map(m=>m.name)).size,10);
  let commands=0;
  for(const [stage,map] of MAPS.entries()){
    const copy=decode(encode(map));
    assert.deepEqual(copy,map);
    assert.ok(Object.isFrozen(copy)&&Object.isFrozen(copy.rows));
    assert.notEqual(copy.rows,map.rows);
    const original=createGame(map), imported=createGame(copy);
    for(const cmd of plan(stage)){
      assert.equal(original.phase,'playing');
      assert.ok(step(original,cmd));
      assert.ok(step(imported,cmd));
      assert.deepEqual(imported,original);
      commands++;
    }
    assert.equal(original.phase,'won');
    assert.equal(original.score,original.need);
    assert.equal(step(original,{type:'pass'}),false);
    assert.deepEqual(original,imported);
    const idle=createGame(map);
    while(idle.phase==='playing'){
      assert.ok(idle.tick<map.rounds);
      assert.ok(step(idle,{type:'pass'}));
    }
    assert.equal(idle.phase,'lost');
  }
  assert.equal(commands,255);
});

test('flat v1, bounded text, no unknown fields or duplicate keys even after escaping',()=>{
  const raw=encode(first);
  assert.deepEqual(decode(raw.padEnd(MAX_TEXT)),first);
  for(const input of [false,3,null,{},[],undefined,'','{','null',raw.padEnd(MAX_TEXT+1),
    raw.replace('{','{"name":0,'),raw.replace('{',String.raw`{"\u0067oal":"stamp",`),
    raw.replace('{','{"__proto__":{},'),raw.replace('{','{"bonus":[],'),raw.replace('[','[[')]){
    assert.throws(()=>decode(input),RangeError);
  }
  assert.equal(encode(first),raw);
});

test('malformed numbers, enums, names, versions and non-data properties fail before admission',()=>{
  for(const [key,values] of Object.entries({
    version:[0,2,'1',null],goal:[['stamp'],'__proto__','other',null],
    name:['',' a','end ','x'.repeat(33),{},'text\n','<','a"b'],
    rounds:[2,21,4.5,'4',null,NaN],event:[{},'constructor','tide',false],
    period:[1,7,'2',3.1],quota:[0,2,'1',-Infinity],
  }))for(const value of values)assert.throws(()=>validate({...first,[key]:value}),RangeError);
  const rows=first.rows.slice();
  let observed=false;
  const getter={enumerable:true,get(){observed=true;return 1;}};
  const bad=Object.defineProperty({...first},'version',getter);
  Object.defineProperty(rows,'1',getter);
  for(const input of [bad,{...first,rows},{...first,[Symbol()]:0},Object.create(first)]){
    assert.throws(()=>validate(input),RangeError);
  }
  assert.equal(observed,false);
  assert.throws(()=>validate({...first,event:'gust',period:4,rounds:3}),RangeError);
  assert.throws(()=>validate({...MAPS[2],quota:8}),RangeError);
});

test('reject ragged grids, invalid actors, disconnected pockets and keys behind their own gates',()=>{
  const sparse=first.rows.slice();
  delete sparse[2];
  for(const rows of [null,sparse,[],[...first.rows,'.........'],blank('HoM....x.'),
    blank('HoM.......'),blank('HoM.....'),blank('HHoM.....'),blank('H.o......'),
    blank('o.M......'),blank('HoMMMMMMM','..MM.....'),blank('H+oM.....'),
    blank('H=oM.....'),blank('H=o+M....','#########','.........'),
    blank('H=.+oM...','.#.......','.#.......','.#.......','.#.......','.#.......','.#.......')]){
    assert.throws(()=>validate({...first,rows}),RangeError);
  }
  const opened=blank('H+=.oM...','.#.......','.#.......','.#.......','.#.......','.#.......','.#.......');
  assert.deepEqual(validate({...first,rows:opened}).rows,opened);
});

test('structural admission enforces goal fixtures without claiming to solve arbitrary boards',()=>{
  for(const [goal,line] of [['stamp','HM.$>....'],['hold','HMo......'],['hold','HMooo..$.'],
    ['parcel','HM...>...'],['parcel','H.M$.>>..'],['parcel','H.M$$$$$>'],['parcel','HM..$..o>']]){
    assert.throws(()=>validate({...first,goal,rows:blank(line)}),RangeError);
  }
  assert.throws(()=>validate({...first,rounds:3,rows:blank('HMo.ooo..')}),RangeError);
  const custom=validate({...MAPS[8],rounds:20,quota:20});
  const s=createGame(custom);
  assert.ok(step(s,{type:'pass'}));
  assert.equal(s.phase,'lost');
  assert.match(s.reason,/Too few/);
});
