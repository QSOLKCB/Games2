// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,createWorld,encode,decode,step,here} from '../voxel-sandbox/src/game.js';
import {MISSIONS,RECIPES,scores} from '../voxel-sandbox/src/missions.js';
import {index,point,circuit} from '../voxel-sandbox/src/world.js';
import {pick} from '../voxel-sandbox/src/art.js';
import {playRoute} from './forge-plan.mjs';

test('Sunworks conserves raw deposits, recovered plates, batches and charge after every command',()=>{
  const counts=s=>{
    const a=s.bag.slice();
    for(const id of s.cells)a[id]++;
    return a;
  };
  for(const [stage,m] of MISSIONS.entries()){
    const s=createGame(stage);
    const expected=counts(s);
    for(const cmd of playRoute(stage).inputs){
      step(s,cmd);
      if(cmd.op==='craft'){
        expected[s.id]+=2;
        for(const i of RECIPES[s.id])expected[i]--;
      }
      assert.deepEqual(counts(s).slice(1),expected.slice(1));
      assert.equal(s.energy,m.energy-s.dug-s.crafted-s.built);
      assert.ok(s.bag.every(v=>Number.isInteger(v)&&v>=0));
    }
    assert.equal(s.phase,'won');
  }
});

test('Six-face power never wraps, cuts a corner or crosses raw mineral',()=>{
  const cells=new Array(3072).fill(0),core=[15,4,15],i=index(...core);
  cells[i]=11;
  for(const n of [i+1,i+16,i-17,i+255,i-257])cells[n]=7;
  cells[i-16]=4;
  assert.deepEqual(circuit(cells,core),[i]);
  cells[i-16]=10;
  assert.equal(circuit(cells,core).length,3);
  cells.fill(8,256);cells[i]=11;
  const power=circuit(cells,core);
  assert.equal(power.length,16*16*11);
  assert.equal(new Set(power).size,power.length);
});

test('Unmarked bridges, buried sockets and alternate conductors matter',()=>{
  const s=createGame(4);
  for(const cmd of playRoute(4).inputs){
    if(s.done===s.plan.length)break;
    step(s,cmd);
  }
  assert.equal(s.phase,'playing');assert.equal(s.lit,0);
  assert.ok(s.dug>0);
  const before=s.energy;
  step(s,{op:'dig'});
  assert.equal(s.done,s.plan.length-1);
  step(s,{op:'build'});
  assert.equal(s.done,s.plan.length);
  assert.equal(s.energy,before-2);
  const first=createGame(0);
  for(const op of ['dig','craft','next','build','next'])step(first,{op});
  const clone=structuredClone(first);
  step(first,{op:'build'});assert.equal(first.phase,'won');
  // A wrong material cannot satisfy the plate inscription even if powered.
  clone.bag[8]=1;
  step(clone,{op:'select',id:8});step(clone,{op:'build'});
  assert.equal(clone.phase,'playing');assert.equal(clone.lit,1);assert.equal(clone.done,1);
});

test('Imported geometry cannot alter progression, smuggle a terminal or lose the foundation',()=>{
  const w=createWorld(5),raw=encode(w);
  assert.equal(encode(decode(raw)),raw);
  assert.throws(()=>encode(createGame()));
  for(const v of [null,undefined,5,{},'','.',' '.repeat(3601),raw+' ',raw.slice(0,-1),raw.replace('forge','unknown')])
    assert.throws(()=>decode(v));
  // Recompute the checksum independently to exercise validation beyond it.
  const copy=changes=>{
    const {check,...data}=JSON.parse(raw);
    Object.assign(data,changes);
    let h=2166136261;
    for(const c of JSON.stringify(data))h=Math.imul(h^c.charCodeAt(0),16777619);
    return JSON.stringify({...data,check:h>>>0});
  };
  const {map}=JSON.parse(raw);
  assert.equal(copy({}),raw);
  for(const change of [{map:'0'+map.slice(1)},{map:map.slice(0,-1)+'1'},{map:map.slice(0,-1)+'b'},
    {map:map.slice(1)},{id:11},{y:0},{x:16},{z:-1},{seed:0},{rotation:4},{full:0},{forge:2},
    {cleared:10},{score:500},{free:false},{phase:'won'},{constructor:{}}])
    assert.throws(()=>decode(copy(change)));
  delete w.cells[260];w.cells.note=1;
  assert.throws(()=>encode(w));
});

test('Every cell round-trips through index, rotation and the screen picking plane',()=>{
  for(let i=0;i<3072;i++){
    const {x,y,z}=point(i);
    assert.equal(index(x,y,z),i);
    let u=x,v=z;
    for(let rotation=0;rotation<4;rotation++){
      assert.deepEqual(pick({y,rotation},480+27*(u-v),236+9*(u+v)-16*y),{x,z});
      [u,v]=[15-v,u];
    }
  }
  assert.equal(pick(createGame(),NaN,100),null);
  assert.equal(pick(createGame(),12,10),null);
});

test('Creative excavation reaches the lowest editable layer and recovers a completely hollow column',()=>{
  const w=createWorld(7183);
  for(let j=0;j<11;j++)step(w,{op:'raise'});
  for(let j=0;j<11;j++){step(w,{op:'dig'});step(w,{op:'lower'});}
  step(w,{op:'next'});assert.equal(w.y,1);
  assert.equal(w.cells[here(w)],0);
  assert.equal(w.cells[here(w)-256],1);
  for(let j=0;j<11;j++){step(w,{op:'build'});step(w,{op:'raise'});}
  assert.equal(w.y,11);assert.equal(w.built,11);
  assert.deepEqual(decode(encode(w)).cells,w.cells);
  assert.equal(w.score,0);assert.equal(w.phase,'playing');
});

test('A locked terminal does not spend charge, and a score cannot be forged by creative play',()=>{
  const s=createGame(),m=MISSIONS[0];
  const [x,y,z]=m.core;
  step(s,{op:'point',x,z});
  while(s.y<y)step(s,{op:'raise'});
  for(const op of ['dig','build','craft']){
    step(s,{op});
    assert.equal(s.event,'error');assert.equal(s.energy,m.energy);
  }
  const store=new Map(),log=scores(()=>({getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}));
  log.save(createWorld(17));log.save(s);assert.equal(store.size,0);
  const win=playRoute(0).s;
  log.save(win);log.save({...win,score:1});assert.equal(log.read(0),win.score);
})
