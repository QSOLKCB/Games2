// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step,sight,sheltered,defenders,weather} from '../futureshock/src/game.js';
import {scores} from '../futureshock/src/missions.js';
import {contact,ground,impact,distance} from '../futureshock/src/world.js';

function ticks(s,n,cmd){
  for(let i=0;i<n;i++)step(s,cmd);
}
const empty=()=>({...createGame(),enemies:[],ruins:[],pads:[]});
function park(s,p){
  s.x=p.x;s.z=p.z;s.y=ground(s.stage,s.x,s.z)+2.5;
}
const bolt=s=>({x:s.x,y:s.y,z:s.z+2,vx:0,vy:0,vz:-1.5,life:60,kind:'tower'});

test('Sentinel Wastes normalizes boost and preserves hull clearance at speed',()=>{
  const s=empty(),drive={drive:1,strafe:1,boost:true};
  step(s,drive);
  assert.ok(Math.abs(distance(s,createGame())-1)<1e-7);
  assert.equal(s.energy,99);
  s.ruins=[{x:90,z:25,w:30,d:10,h:20}];
  ticks(s,10,{drive:1,boost:true});
  assert.ok(s.z>=23.999&&s.z<=24);
  const x=s.x;
  ticks(s,5,drive);
  assert.ok(s.z<=24&&s.x>x+3);
  ticks(s,100,{drive:-1});
  assert.equal(s.z,1);
});

test('Sentinel Wastes budgets Guard before Boost, requiring a release to recharge',()=>{
  const s=empty();s.energy=36;
  step(s,{boost:true,drive:1,guard:true});
  assert.deepEqual([s.z,s.shield,s.guards,s.energy],[21,60,1,0]);
  step(s,{boost:true,drive:1,guard:true});
  assert.deepEqual([s.z,s.shield,s.guards,s.energy],[21.5,59,1,0]);
  ticks(s,58);assert.equal(s.shield,1);assert.equal(s.energy,29);
  step(s,{guard:true});assert.equal(s.shield,0);assert.equal(s.guards,1);
  ticks(s,11);assert.equal(s.energy,35);
  step(s,{guard:true});assert.equal(s.guards,2);assert.equal(s.energy,0);
  ticks(s,202);assert.equal(s.energy,100);
});

test('Sentinel Wastes only Scan exposes silver Mirrors, then they close during recharge',()=>{
  const s=createGame();
  const a=s.enemies[0];a.kind='mirror';a.hp=a.max=8;
  step(s,{fire:true});assert.equal(a.hp,8);assert.equal(s.event,'deflect');
  ticks(s,3);step(s,{fire:true,scan:true});assert.equal(a.hp,6);
  assert.equal(s.scan,140);assert.equal(s.scans,1);
  ticks(s,139);assert.equal(s.scan,1);
  step(s,{fire:true,scan:true});
  assert.deepEqual([s.scan,s.scans,s.pulseWait,a.hp],[0,1,40,6]);
  ticks(s,39);step(s,{fire:true,scan:true});
  assert.deepEqual([s.scan,s.scans,s.pulseWait,a.hp],[140,2,180,4]);
});

test('Sentinel Wastes a full coil disables new shots until the fiftieth cooling tick',()=>{
  const s=empty();ticks(s,45,{fire:true});
  assert.deepEqual([s.heat,s.hot,s.fireWait],[100,true,4]);
  ticks(s,49,{fire:true});
  assert.deepEqual([s.heat,s.hot,s.shot],[2,true,null]);
  step(s,{fire:true});assert.equal(s.hot,false);assert.equal(s.heat,12);assert.ok(s.shot);
});

test('Sentinel Wastes elevation assist respects nearer machines, terrain and structures',()=>{
  const s=createGame(),t=s.enemies[0];
  assert.equal(sight(s).target,t);
  const closer={...t,z:60,y:ground(0,100,60)+6};
  s.enemies.push(closer);
  assert.equal(sight(s).target,closer);
  s.ruins=[{x:98,z:40,w:5,d:3,h:12}];
  assert.equal(sight(s).target,null);
  assert.equal(sight(s).z,40);
  assert.equal(contact(s,s,closer),.5);
  ticks(s,80,{fire:true});
  assert.equal(s.hp,100);assert.equal(closer.hp,6);
  const hill=createGame(2);
  hill.ruins=[];
  assert.ok(contact(hill,hill,hill.enemies[0])<1);
  assert.equal(sight(hill).target,null);
});

test('Sentinel Wastes moving Kites close their orbit and active Titans respect the global spark limit',()=>{
  const sky=createGame(),kite=sky.enemies[1],start={...kite};
  ticks(sky,45);assert.ok(distance(start,kite)>5);
  ticks(sky,135);assert.deepEqual([kite.x,kite.y,kite.z],[start.x,start.y,start.z]);
  const s=createGame();s.enemies=[s.enemies[0]];
  const t=s.enemies[0];t.kind='titan';t.cool=1;
  step(s);assert.equal(s.bolts.length,3);
  assert.ok(s.bolts[0].vx>0&&s.bolts[2].vx<0);
  s.bolts=Array.from({length:63},()=>({...bolt(s),y:ground(0,100,55)+5,z:55,life:2}));
  t.cool=1;step(s);assert.equal(s.bolts.length,64);
  step(s);assert.equal(s.bolts.length,1);
});

test('Sentinel Wastes continuous spark contact accounts for elevation, guard and damage grace',()=>{
  const s=empty(),a={x:0,y:1,z:0},b={x:4,y:1,z:0};
  assert.equal(impact(a,b,{x:2,y:2,z:0},1),.5);
  assert.equal(impact(a,b,{x:2,y:2.1,z:0},1),Infinity);
  assert.equal(impact(a,a,a,1),0);
  s.bolts=[bolt(s),bolt(s)];step(s);
  assert.deepEqual([s.bolts.length,s.hp,s.hurt],[0,90,12]);
  for(let i=0;i<11;i++){s.bolts.push(bolt(s));step(s);}
  assert.equal(s.hp,90);assert.equal(s.hurt,1);
  s.bolts.push(bolt(s));step(s,{guard:true});assert.equal(s.hp,90);
  ticks(s,59);s.bolts.push(bolt(s));step(s);assert.equal(s.hp,80);
  s.bolts=[{...bolt(s),z:.25},{...bolt(s),z:55,y:ground(0,100,55)-1}];step(s);assert.equal(s.bolts.length,0);
});

test('Sentinel Wastes the first squall warns, strikes four times, then clears',()=>{
  const s=empty();
  assert.deepEqual(weather(s),{period:800,active:false,until:800});
  ticks(s,740);assert.equal(s.event,'storm');assert.equal(weather(s).until,60);
  ticks(s,59);assert.equal(s.hp,100);
  step(s);assert.equal(s.hp,95);assert.equal(weather(s).active,true);
  ticks(s,39);assert.equal(s.hp,80);assert.equal(weather(s).active,true);
  step(s);assert.equal(weather(s).active,false);assert.equal(weather(s).until,760);
  for(const kind of ['guard','shelter']){
    const r=empty();
    park(r,r.sites[0]);ticks(r,40);
    r.z+=14;assert.ok(sheltered(r));
    if(kind==='guard'){r.z+=.01;assert.ok(!sheltered(r));}
    r.tick=799;step(r,{guard:kind==='guard'});ticks(r,39);
    assert.equal(r.hp,100);
  }
});

test('Sentinel Wastes a linked guardian prevents restoration and leaving the ring interrupts it',()=>{
  const s=createGame(),site=s.sites[0];park(s,site);
  ticks(s,5);assert.equal(defenders(s,site),1);assert.equal(site.progress,0);
  ticks(s,10,{fire:true,scan:true});assert.equal(defenders(s,site),0);
  assert.equal(s.enemies.length,1);assert.equal(s.enemies[0].site,-1);
  ticks(s,15,{drive:-1});assert.equal(site.progress,0);
  s.hp=55;step(s,{drive:1});ticks(s,38);
  assert.equal(site.progress,39);assert.equal(s.restored,0);
  step(s);assert.equal(s.restored,1);assert.equal(s.hp,70);
  ticks(s,50);assert.equal(s.restored,1);assert.equal(s.hp,70);
});

test('Sentinel Wastes seed supplies are finite and cannot rescue a collapsed hull',()=>{
  const s=empty();s.pads=[{x:100,z:20}];s.hp=40;s.energy=0;
  ticks(s,2);assert.deepEqual([s.hp,s.energy,s.seeds,s.pads.length],[72,100,1,0]);
  const t=empty();t.pads=[{x:100,z:20}];t.hp=10;t.bolts.push(bolt(t));
  step(t);assert.equal(t.phase,'lost');assert.equal(t.seeds,0);assert.equal(t.score,0);
});

test('Sentinel Wastes the arch requires every engine, accepts the last tick, and pays once',()=>{
  const s=empty();park(s,s.exit);step(s);assert.equal(s.phase,'playing');
  park(s,s.sites[0]);ticks(s,40);assert.equal(s.restored,1);
  park(s,s.exit);s.tick=s.limit-1;step(s);
  assert.equal(s.phase,'won');assert.equal(s.score,1000+800+200+500);
  const record=structuredClone(s);
  step(s,{drive:1,fire:true});assert.deepEqual(s,record);
});

test('Sentinel Wastes best scores validate records, retain higher results and survive storage failure in session',()=>{
  const db=new Map(),key='games2.futureshock.best.v1.3';
  const log=scores(()=>({getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}));
  for(const bad of ['01','1.0','100000','12e2','-3','1\n','NaN',null]){
    db.set(key,bad);assert.equal(log.read(3),0);
  }
  const win={phase:'won',stage:3,score:6000};
  log.save({...win,phase:'lost'});assert.equal(db.get(key),null);
  log.save(win);log.save({...win,score:100});
  assert.equal(db.get(key),'6000');
  db.set(key,'6900');assert.equal(log.read(3),6900);
  const offline=scores(()=>{throw Error('Denied');});
  offline.save(win);assert.equal(offline.read(3),6000);assert.equal(offline.temporary,true);
});
