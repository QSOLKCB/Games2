// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {STAGES,newRun,step,FLOOR,MAX_HP,MAX_CHARGES,MAX_SHOTS,CAPTURE_TIME,RELEASE_TIME,LIMIT} from '../bubble-rescue/src/world.js';
import {drive} from './cloudbound-driver.mjs';
const run=(stage=0)=>Object.assign(newRun(stage),{phase:'playing'});
const advance=(s,n,i={})=>{for(let t=0;t<n;t++)step(s,i);};
const pose=(s,x,deck=0)=>Object.assign(s.p,{x,y:STAGES[s.stage].rooms[s.room].decks[deck].y,deck,vx:0,vy:0});
const shot=(props={})=>({x:100,y:FLOOR-14,vx:100,ttl:3,...props});
const quiet=(s)=>s.creatures.forEach(e=>{e.stun=999;});
test('10 missions, 72 roosts, 263 creatures, 61 crown wisps and 46 gust roosts: input-only campaign and exact replay',()=>{
 const rooms=STAGES.flatMap(s=>s.rooms),creatures=rooms.flatMap(r=>r.creatures);
 assert.equal(STAGES.length,10);assert.equal(rooms.length,72);assert.equal(creatures.length,263);assert.equal(creatures.filter(e=>e.type==='W').length,61);assert.equal(rooms.filter(r=>r.gust).length,46);
 for(let n=0;n<10;n++){
  const a=run(n),b=run(n),tape=[];
  while(a.phase==='playing'){const i=drive(a);tape.push(i);step(a,i);}
  assert.equal(a.phase,'won',STAGES[n].name);assert.equal(a.roomsCleared,STAGES[n].rooms.length);assert.equal(a.rescued,STAGES[n].rooms.reduce((sum,r)=>sum+r.creatures.length,0));assert.ok(a.tick<8000&&a.jumps&&a.landings&&a.drops&&a.pickups>=a.rescued);
  assert.ok(a.p.hp<=MAX_HP&&a.p.charges<=MAX_CHARGES);
  for(const i of tape)step(b,i);assert.deepEqual(a,b);
 }
});
test('jump crosses one-way deck upwards and lands on its top; drop crosses down',()=>{
 const s=run();quiet(s);pose(s,250);step(s,{jump:true});assert.equal(s.p.deck,null);assert.ok(s.p.y<FLOOR);
 advance(s,30,{jump:true});assert.equal(s.p.deck,1);assert.equal(s.p.y,FLOOR-68);assert.equal(s.jumps,1);
 step(s,{drop:true});assert.equal(s.p.deck,null);assert.ok(s.p.y>FLOOR-68);advance(s,20,{drop:true});assert.equal(s.p.deck,0);
 assert.equal(s.drops,1);assert.equal(s.p.y,FLOOR);
});
test('platform ends and bounds are physical, airborne gust is finite and directional',()=>{
 const s=run();quiet(s);pose(s,396,1);advance(s,5,{right:true});assert.equal(s.p.deck,null);advance(s,30,{right:true});assert.equal(s.p.deck,0);
 advance(s,150,{right:true});assert.equal(s.p.x,623);assert.equal(s.p.y,FLOOR);
 const g=run(1);quiet(g);pose(g,465);step(g,{jump:true});assert.equal(g.gustTicks,1);assert.equal(g.p.x,464);
});
test('first swept creature contact by rational fraction, stable id tie, no other deck hits',()=>{
 const s=run();quiet(s);pose(s,30);const [a,b]=s.creatures;
 Object.assign(a,{x:180,y:FLOOR});Object.assign(b,{x:145,y:FLOOR});s.shots=[shot()];
 step(s);assert.equal(a.mode,'free');assert.equal(b.mode,'bubble');assert.equal(s.shots.length,0);
 b.mode='free';b.shell=1;b.x=a.x=170;s.creatures.reverse();s.shots=[shot()];step(s);assert.equal(a.mode,'bubble');assert.equal(b.mode,'free');
 b.y=FLOOR-68;s.shots=[shot()];step(s);assert.equal(b.mode,'free');
});
test('armored creature needs multiple pulses; no score for casting or capturing',()=>{
 const s=run();quiet(s);pose(s,30);const a=s.creatures[0];Object.assign(a,{x:160,y:FLOOR,armor:3,shell:3});
 for(let i=0;i<3;i++){s.shots=[shot()];step(s);assert.equal(a.shell,2-i);assert.equal(s.score,0);assert.equal(a.mode,i===2?'bubble':'free');}
 assert.equal(s.captures,1);assert.equal(a.timer,CAPTURE_TIME);assert.equal(s.rescued,0);
});
test('capsule expires; repeated captures restore armor and cannot farm score',()=>{
 const s=run();quiet(s);pose(s,30);const e=s.creatures[0];Object.assign(e,{x:200,mode:'bubble',timer:1,shell:0,armor:2});
 step(s);assert.equal(e.mode,'free');assert.equal(e.shell,2);assert.equal(s.escapes,1);assert.equal(s.score,0);
});
test('carry one, require ground and uninterrupted hold at real dock; settle score and progress once',()=>{
 const s=run();quiet(s);const dock=STAGES[0].rooms[0].dock,[a,b]=s.creatures;
 Object.assign(a,{mode:'bubble',timer:CAPTURE_TIME,x:200,y:FLOOR});Object.assign(b,{mode:'bubble',timer:CAPTURE_TIME,x:200,y:FLOOR});
 pose(s,200);step(s,{release:true});assert.equal(s.carry,a.id);assert.equal(b.mode,'bubble');assert.equal(s.rescued,0);
 advance(s,RELEASE_TIME+1,{release:true});assert.equal(s.rescued,0);
 pose(s,dock);advance(s,RELEASE_TIME-1,{release:true});assert.equal(s.rescued,0);step(s);assert.equal(s.releaseHold,0);
 advance(s,RELEASE_TIME,{release:true});assert.equal(a.mode,'rescued');assert.equal(s.score,100);assert.equal(s.rescued,1);assert.equal(s.carry,null);
 advance(s,RELEASE_TIME+2,{release:true});assert.equal(s.rescued,1);
 pose(s,200);step(s);assert.equal(s.carry,b.id);pose(s,dock);advance(s,RELEASE_TIME,{release:true});assert.equal(s.roomsCleared,1);assert.ok(s.roomClear);
 advance(s,36);assert.equal(s.room,1);assert.equal(s.creatures.length,3);assert.equal(s.score,200);
});
test('injury returns carried creature safely; invulnerability prevents repeated loss',()=>{
 const s=run();quiet(s);const [a,b]=s.creatures;
 Object.assign(a,{mode:'bubble',timer:CAPTURE_TIME,x:200,y:FLOOR});pose(s,200);step(s);assert.equal(s.carry,a.id);
 s.p.inv=0;Object.assign(b,{x:200,y:FLOOR,stun:0,deck:0,mode:'free'});step(s);
 assert.equal(s.p.hp,MAX_HP-1);assert.equal(s.carry,null);assert.equal(a.mode,'free');assert.equal(a.x,a.homeX);assert.equal(s.cargoDrops,1);
 advance(s,10);assert.equal(s.p.hp,MAX_HP-1);
});
test('charges regenerate, held cast cannot fire again, caps and exhaustion do not spend',()=>{
 const s=run();quiet(s);step(s,{cast:true});assert.equal(s.p.charges,MAX_CHARGES-1);advance(s,60,{cast:true});assert.equal(s.casts,1);assert.equal(s.p.charges,MAX_CHARGES);
 step(s);s.p.charges=0;s.p.regen=0;step(s,{cast:true});assert.equal(s.casts,1);
 step(s);s.p.charges=2;s.shots=Array.from({length:MAX_SHOTS},()=>shot({x:30,y:45,vx:1,ttl:10}));step(s,{cast:true});assert.equal(s.casts,1);assert.equal(s.shots.length,MAX_SHOTS);assert.equal(s.p.charges,2);
});
test('input rejection atomic and paused/terminal state freezes; vitality/timeout loss and fresh restart',()=>{
 const s=run(),before=structuredClone(s);
 for(const bad of [null,[],{left:1},{unknown:true}]){assert.throws(()=>step(s,bad),TypeError);assert.deepEqual(s,before);}
 s.phase='paused';const paused=structuredClone(s);step(s,{cast:true});assert.deepEqual(s,paused);
 s.phase='playing';s.tick=LIMIT-1;step(s);assert.equal(s.phase,'lost');const loss=structuredClone(s);step(s,{left:true});assert.deepEqual(s,loss);
 const t=run();t.p.hp=1;t.p.inv=0;Object.assign(t.creatures[0],{x:t.p.x+1,y:t.p.y,deck:0});step(t);assert.equal(t.phase,'lost');
 assert.equal(newRun().p.hp,MAX_HP);assert.throws(()=>newRun(-1),RangeError);assert.throws(()=>newRun(10),RangeError);
});
