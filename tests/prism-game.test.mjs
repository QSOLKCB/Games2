// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,step} from '../cyber-fps/src/game.js';
import {scores} from '../cyber-fps/src/missions.js';
import {distance,sight,impact,contact,visible} from '../cyber-fps/src/world.js';

function ticks(s,n,cmd){
  for(let i=0;i<n;i++)step(s,cmd);
}
const wall=(kind='block')=>({kind,h:4,x:5,z:6,w:20,d:1});
const empty=()=>({...createGame(),walls:[],enemies:[],packs:[]});
const guard=(z=10,x=15,kind='eye')=>({...createGame().enemies[0],x,z,kind,cool:1});
const spark=(s,life=5)=>({x:s.x,z:s.z+.6,vx:0,vz:-.35,life,kind:'eye'});

test('Prism Debt normalizes diagonal travel, slides along a wall and limits sustained turning',()=>{
  const s=empty();
  step(s,{drive:1,strafe:1});
  assert.ok(Math.abs(distance(s,createGame())-.25)<1e-7);
  s.walls.push(wall());
  ticks(s,20,{drive:1});
  assert.ok(s.z>=5.649&&s.z<=5.65);
  const x=s.x;
  ticks(s,15,{drive:1,strafe:1});
  assert.ok(s.x>x+2.6&&s.z<=5.65);
  for(let i=0;i<256;i++){
    step(s,{turn:-1,drive:1});
    assert.ok(s.yaw>=-Math.PI&&s.yaw<Math.PI);
    assert.ok(s.x>=.35&&s.z>=.35&&s.z<=5.65);
  }
});

test('Prism Debt aligns sight with the active curtain and respects pursuit range and obstructions',()=>{
  const s=empty(),a=guard(10),b=guard(12);
  s.enemies.push(b,a,guard(1),guard(9,18));
  s.walls.push(wall('gold'));
  assert.deepEqual(sight(s),{x:15,z:6,target:null});
  assert.equal(contact(s,s,a),3.5/7.5);
  step(s,{fire:true});
  assert.equal(s.shot.hit,false);
  assert.equal(s.bolts.length,1);assert.equal(s.bolts[0].z,1.35); // Guard behind the player.
  step(s,{shift:true});
  assert.equal(sight(s).target,a);
  ticks(s,2,{fire:true});
  assert.equal(a.hp,3);
  step(s,{fire:true});assert.equal(a.hp,2);
  ticks(s,8,{fire:true});
  assert.equal(s.kills,1);assert.equal(sight(s).target,b);
  assert.equal(b.hp,3);
  b.z=s.z+26;assert.equal(sight(s).target,b);
  b.z+=.001;assert.equal(sight(s).target,null);
});

test('Prism Debt a shift inside glass fails, crossing a toll requires the last uninterrupted matching tick',()=>{
  const s=empty();
  s.z=6.5;
  s.walls=[wall('mint'),{...wall('lock'),z:10,need:1},{...wall('lock'),z:12,need:2}];
  step(s,{shift:true});
  assert.equal(s.shifts,0);assert.equal(s.event,'blocked');
  ticks(s,4,{drive:1});
  assert.equal(s.nodes[0].progress,5);
  step(s,{shift:true});assert.equal(s.nodes[0].progress,0);
  step(s,{shift:true});ticks(s,13);
  assert.equal(s.nodes[0].progress,14);
  s.z+=1.61;step(s);assert.equal(s.nodes[0].progress,0);
  s.z=7.5;ticks(s,14);assert.equal(s.walls.length,3);
  step(s);
  assert.deepEqual([s.collected,s.shifts,s.nodes.length,s.walls.length,s.walls[1].need],[1,2,1,2,2]);
});

test('Prism Debt cannot collect, heal or leave through opaque glass',()=>{
  const s=empty();
  s.z=5.6;s.hp=40;
  s.walls=[wall('gold')];
  s.packs=[{x:15,z:7.1}];
  s.nodes[0].z=7.1;
  ticks(s,16);assert.equal(s.nodes[0].progress,0);assert.equal(s.hp,40);
  s.exit=s.packs[0];s.nodes=[];step(s);
  assert.equal(s.ready,true);assert.equal(s.phase,'playing');
  step(s,{shift:true});
  assert.equal(s.hp,75);assert.equal(s.packs.length,0);assert.equal(s.phase,'won');
});

test('Prism Debt caps healing and gives ten ticks of damage grace with no banked hits',()=>{
  const s=empty();
  s.packs.push({x:s.x,z:s.z});
  step(s);assert.equal(s.packs.length,1);
  s.bolts=[spark(s),spark(s)];step(s);
  assert.equal(s.hp,100);assert.equal(s.packs.length,0);
  assert.equal(s.hurt,10);assert.equal(s.bolts.length,0);
  for(let i=0;i<9;i++){s.bolts.push(spark(s));step(s);}
  assert.equal(s.hp,100);assert.equal(s.hurt,1);
  s.bolts.push(spark(s));step(s);assert.equal(s.hp,88);
  const a={x:1,z:1},b={x:3,z:1};
  assert.equal(impact(a,b,{x:2,z:2},1),.5);
  assert.equal(impact(a,b,{x:2,z:2.01},1),Infinity);
  assert.equal(impact(a,a,a,.5),0);
});

test('Prism Debt a closing curtain catches sparks and blocks drone aim in the same tick',()=>{
  const s=empty();
  s.walls=[wall('mint')];
  s.bolts=[{...spark(s),z:6.4}];
  s.enemies=[guard()];
  assert.equal(visible(s,s,s.enemies[0]),true);
  step(s,{shift:true});
  assert.equal(s.bolts.length,0);
  assert.equal(s.enemies[0].cool,13);
  step(s,{shift:true});ticks(s,11);
  assert.equal(s.bolts.length,0);step(s);assert.equal(s.bolts.length,1);
});

test('Prism Debt echo holds its cast position, expires after five seconds and never overdrafts',()=>{
  const s=empty();
  s.enemies=[guard()];
  step(s,{lure:true,strafe:1});
  assert.equal(s.decoy.x,15);
  assert.equal(s.x,15.25);
  assert.equal(s.bolts[0].vx,0);
  assert.equal(s.energy,70);
  step(s,{lure:true});assert.equal(s.energy,70);
  ticks(s,98);assert.equal(s.decoy.life,1);
  step(s);assert.equal(s.decoy,null);assert.equal(s.energy,95);
  s.energy=29;
  step(s,{lure:true,slow:true});
  assert.equal(s.energy,29);assert.equal(s.lures,1);assert.equal(s.slows,0);
  s.energy=50;step(s,{lure:true,slow:true});
  assert.equal(s.energy,20);assert.equal(s.lures,2);assert.equal(s.slows,0);
});

test('Prism Debt dilation grants exactly 15 machine actions in 60 courier ticks',()=>{
  const s=empty();
  s.enemies=[{...guard(),cool:100}];
  s.bolts=[{...spark(s,80),x:2,z:28}];
  step(s,{slow:true});step(s,{slow:true});ticks(s,58);
  assert.deepEqual([s.tick,s.slows,s.energy,s.slow,s.enemies[0].cool,s.bolts[0].life],[60,1,65,0,85,65]);
  step(s);assert.equal(s.enemies[0].cool,84);
});

test('Prism Debt choir fans, Crown pairs and the shared spark cap remain bounded',()=>{
  const s=empty();
  const choir=guard(12,15,'choir'),crown=guard(14,15,'crown');
  s.enemies=[choir,crown];step(s);
  assert.deepEqual(s.bolts.map(b=>b.kind),['choir','choir','choir','crown']);
  assert.ok(s.bolts[0].vx>0&&s.bolts[2].vx<0);
  ticks(s,6);assert.equal(s.bolts.length,4);
  step(s);assert.equal(s.bolts.length,5);assert.equal(crown.cool,27);
  s.bolts=Array.from({length:63},()=>({...spark(s,2),x:1,z:9}));
  choir.cool=crown.cool=1;
  step(s);assert.equal(s.bolts.length,64);
  step(s);assert.equal(s.bolts.length,1);
});

test('Prism Debt requires every Crown and settles a last-tick lift once, with a preservation bonus',()=>{
  const s=empty();
  s.exit={x:s.x,z:s.z};s.nodes=[];s.collected=s.quota;
  s.enemies=[{...guard(12,15,'crown'),hp:1},guard(9,21)];
  step(s);assert.equal(s.ready,false);
  s.tick=s.limit-1;
  step(s,{fire:true});assert.equal(s.phase,'won');
  assert.equal(s.score,1000+500+200+600+75);
  const win=structuredClone(s);
  step(s,{lure:true});assert.deepEqual(s,win);
  const t=empty();
  t.nodes=[];t.exit={x:t.x,z:t.z};t.hp=9;
  t.packs=[t.exit];t.bolts=[spark(t)];
  step(t);assert.equal(t.phase,'lost');assert.equal(t.score,0);assert.equal(t.hp,0);
});

test('Prism Debt best scores validate records, retain higher results and survive storage failure in session',()=>{
  const db=new Map(),key='games2.cyber-fps.best.v1.3';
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
