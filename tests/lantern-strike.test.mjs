// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {newRun,step,STAGES,MAX_HP,MAX_CHARGES,MAX_SHOTS,LIMIT} from '../ninja-combat/src/world.js';
import {drive} from './lantern-strike-driver.mjs';
const run=(stage=0)=>Object.assign(newRun(stage),{phase:'playing'});
const advance=(s,n,i={})=>{for(let t=0;t<n;t++)step(s,i);};
const foe=(s,i,props)=>Object.assign(s.foes[i],{wait:999,speed:0,windup:0,...props});
const pose=(s,x,y,z=0)=>{s.p.body={...s.p.body,x,y};s.p.z=z;s.p.vz=z?1:0;};
const shot=(props={})=>({id:99,x:100,y:274,z:18,vx:100,team:'hero',kind:'throw',damage:2,ttl:5,...props});
test('all 10 authored missions, 79 arenas, 181 adversaries, 31 wardens; dual input-only routes replay exactly',()=>{
 assert.equal(STAGES.length,10);
 const rooms=STAGES.flatMap(s=>s.rooms),posts=rooms.flatMap(r=>r.posts);
 assert.equal(rooms.length,79);assert.equal(posts.length,181);assert.equal(posts.filter(e=>e.type==='W').length,31);
 for(const mixed of [true,false])for(let n=0;n<10;n++){
  const a=run(n),b=run(n),inputs=[];
  while(a.phase==='playing'){const i=drive(a,mixed);inputs.push(i);step(a,i);}
  assert.equal(a.phase,'won',STAGES[n].name);assert.ok(a.tick<4000);assert.equal(a.lanterns,STAGES[n].rooms.length);
  assert.equal(a.kills,STAGES[n].rooms.flatMap(r=>r.posts).length);assert.ok(a.airHits>0);assert.equal(a.beamTrips,0);
  assert.equal(a.beamAvoids,STAGES[n].rooms.filter(r=>r.beam!==null).length);
  assert.equal(a.throws>0,mixed);assert.ok(a.p.charges<=MAX_CHARGES);
  for(const i of inputs)step(b,i);assert.deepEqual(a,b);
 }
});
test('swept projectile consumes on nearest target despite array order; ties use stable id',()=>{
 const s=run();pose(s,42,224);const a=foe(s,0,{x:175,y:274}),b=foe(s,1,{x:145,y:274});s.shots=[shot()];
 step(s);assert.equal(a.hp,3);assert.equal(b.hp,1);assert.equal(s.shots.length,0);
 a.x=b.x=175;a.hp=b.hp=3;s.foes.reverse();s.shots=[shot()];step(s);assert.equal(a.hp,1);assert.equal(b.hp,3);
});
test('height filters grounded slash and throw; jumping slash hits kite',()=>{
 const s=run();pose(s,100,274);const a=foe(s,0,{x:140,y:274,z:44,type:'K'});foe(s,1,{hp:0});
 step(s,{slash:true,throw:true});advance(s,6);assert.equal(a.hp,3);
 s.p.slashCD=0;pose(s,100,274,30);step(s,{slash:true});assert.equal(a.hp,0);assert.equal(s.airHits,1);
});
test('ward blocks frontal attacks; airborne cut breaks it and rear hit works',()=>{
 const s=run();pose(s,100,274);const a=foe(s,0,{x:140,y:274,type:'G',hp:7,face:-1});foe(s,1,{hp:0});
 step(s,{slash:true});assert.equal(a.hp,7);
 s.p.slashCD=0;pose(s,100,274,30);step(s,{slash:true});assert.equal(a.hp,4);
 s.p.slashCD=0;pose(s,162,274);s.p.face=-1;a.face=-1;a.stun=0;step(s,{slash:true});assert.equal(a.hp,2);
});
test('early guard reflects one hostile shot; later guard only absorbs; rear contact hurts',()=>{
 const s=run();pose(s,100,274);foe(s,0,{x:180,y:274});foe(s,1,{hp:0});
 s.shots=[shot({x:130,vx:-20,team:'enemy',damage:1,kind:'bolt'})];step(s,{guard:true});assert.equal(s.reflections,1);assert.equal(s.shots[0].team,'hero');assert.equal(s.p.hp,MAX_HP);
 advance(s,4,{guard:true});assert.equal(s.foes[0].hp,0);advance(s,12,{guard:true});
 s.shots=[shot({x:130,vx:-20,team:'enemy',damage:1})];step(s,{guard:true});assert.equal(s.blocks,1);assert.equal(s.p.hp,MAX_HP);
 s.shots=[shot({x:70,vx:20,team:'enemy',damage:1})];step(s,{guard:true});assert.equal(s.p.hp,MAX_HP-1);
});
test('throw edge, capacity, empty and charge budget',()=>{
 const s=run();step(s,{throw:true});advance(s,50,{throw:true});assert.equal(s.throws,1);assert.equal(s.p.charges,5);
 step(s);s.p.charges=0;step(s,{throw:true});assert.equal(s.throws,1);assert.equal(s.event,'empty');
 step(s);s.p.charges=2;s.shots=Array.from({length:MAX_SHOTS},(_,i)=>shot({id:i,x:20,vx:1,ttl:20,y:224}));step(s,{throw:true});assert.equal(s.p.charges,2);assert.equal(s.shots.length,MAX_SHOTS);
});
test('low beam distinguishes airborne crossing and ground contact once',()=>{
 for(const airborne of [true,false]){
  const s=run(2),r=STAGES[2].rooms[1]; // reach beam room through actual gameplay
  while(s.phase==='playing'&&s.room<1)step(s,drive(s));
  assert.equal(s.room,1);assert.ok(r.beam!==null);
  pose(s,r.beam-2,274,airborne?32:0);step(s,{right:true});
  assert.equal(s.beamAvoids,Number(airborne));assert.equal(s.beamTrips,Number(!airborne));
  const hp=s.p.hp;pose(s,r.beam-2,274);step(s,{right:true});assert.equal(s.p.hp,hp);
 }
});
test('gate cannot be bypassed, light requires 24 consecutive grounded ticks, restores once',()=>{
 const s=run(),r=STAGES[0].rooms[0];pose(s,r.gate-18,r.lantern.y);advance(s,20,{right:true,light:true});assert.equal(s.room,0);assert.equal(s.lit,false);
 s.foes.forEach(e=>e.hp=0);pose(s,r.lantern.x,r.lantern.y);s.p.hp=5;s.p.charges=1;
 advance(s,23,{light:true});assert.equal(s.lit,false);step(s);assert.equal(s.hold,0);
 advance(s,24,{light:true});assert.equal(s.lit,true);assert.equal(s.p.hp,8);assert.equal(s.p.charges,3);
 advance(s,30,{light:true});assert.equal(s.lanterns,1);assert.equal(s.p.charges,3);
 pose(s,r.gate-18,r.lantern.y);step(s,{right:true});assert.equal(s.room,1);assert.equal(s.shots.length,0);
});
test('committed enemy telegraph hits ground, misses high jump; invulnerability prevents duplicate hits',()=>{
 for(const air of [false,true]){
  const s=run();pose(s,100,274,air?40:0);const e=foe(s,0,{x:130,y:274,windup:1,aim:{x:130,y:274,face:-1,kind:'sweep'}});foe(s,1,{hp:0});
  step(s);assert.equal(s.p.hp,MAX_HP-Number(!air));assert.equal(e.aim,null);
  if(!air){s.shots=[shot({x:130,vx:-20,team:'enemy',damage:2})];step(s);assert.equal(s.p.hp,MAX_HP-1);}
 }
});
test('invalid input atomic; pause and terminal states freeze; timeout and damage lose',()=>{
 const s=run(),before=structuredClone(s);
 for(const bad of [null,[],{jump:1},{other:true}]){assert.throws(()=>step(s,bad),TypeError);assert.deepEqual(s,before);}
 s.phase='paused';const paused=structuredClone(s);step(s,{right:true});assert.deepEqual(s,paused);
 s.phase='playing';s.tick=LIMIT-1;step(s);assert.equal(s.phase,'lost');const lost=structuredClone(s);step(s,{right:true});assert.deepEqual(s,lost);
 const t=run();t.p.hp=1;pose(t,100,274);t.shots=[shot({x:130,vx:-20,team:'enemy',damage:1})];step(t);assert.equal(t.phase,'lost');
 assert.throws(()=>newRun(-1),RangeError);assert.throws(()=>newRun(10),RangeError);
});
